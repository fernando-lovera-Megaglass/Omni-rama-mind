// user-pantallas-27 (pedido del usuario, 15-dic-2026; pantallas de 27 pulgadas o más): a partir de 1920px de ventana
// Configuración ensancha su columna de formularios a 720px, la Bandeja pone el panel derecho a 400px y centra el hilo
// hasta 1400px, el editor de diseño sigue a la ficha con laterales de 440px y el asistente de importación crece a
// 1200px. Por debajo de 1920 (1919, 1440, 1280) nada cambia. Se mide cambiando el tamaño de la ventana dentro de la
// prueba (los proyectos corren a 1440 y 1280; las capturas base no cambian). DESIGN.md §1 «Reglas por ancho de ventana».
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures.js';

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'fixtures', 'import');
const NAV = 72;
const w = (loc) => loc.evaluate((el) => Math.round(el.getBoundingClientRect().width));
const x = (loc) => loc.evaluate((el) => Math.round(el.getBoundingClientRect().left));
const cols = (loc) => loc.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').map((v) => Math.round(parseFloat(v))));
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const settle = (page) => page.waitForTimeout(250);

const openSettings = async (page) => { await page.goto('/settings/#prefs-general'); await expect(page.locator('.gform').first()).toBeVisible(); await settle(page); };
const openInbox = async (page) => {
  await page.goto('/inbox/');
  await page.locator('.inbox__itembtn').first().click();
  await expect(page.locator('.inbox__messages .msg').first()).toBeVisible();
  await settle(page);
};
const openEditor = async (page) => { await page.goto('/layout/?type=contacts'); await expect(page.locator('.ledit__cols')).toBeVisible(); await settle(page); };
const openImport = async (page) => { await page.goto('/data/import/'); await expect(page.locator('.imp__body')).toBeVisible(); await settle(page); };

// Lo que debe medir cada pantalla según el ancho de la ventana (la regla de DESIGN.md).
const expected = (vw) => (vw >= 1920
  ? { gform: 720, inboxRight: 400, hilo: Math.min(1400, vw - NAV - 340 - 400), ledit: 440, imp: 1200 }
  : { gform: 580, inboxRight: 300, hilo: vw - NAV - 340 - 300, ledit: 340, imp: 1040 });

async function checkAll(page, vw) {
  const e = expected(vw);
  // 1) Configuración: la columna de formularios y sus campos; nunca a lo ancho de la ventana.
  await openSettings(page);
  expect(await w(page.locator('.gform').first()), `gform a ${vw}`).toBe(e.gform);
  expect(await w(page.locator('.ginput').first()), `ginput a ${vw}`).toBe(e.gform);
  expect(await page.locator('.ginput').first().evaluate((el) => getComputedStyle(el).height)).toBe('40px'); // §5.6: campos 40 base (antes 48, migrado 30-dic-2026)
  expect(await noOverflow(page)).toBe(true);
  // 2) Bandeja: columnas, hilo (cabecera, mensajes y editor) y panel derecho.
  await openInbox(page);
  const c = await cols(page.locator('.inbox'));
  expect([c[0], c[2]], `columnas de la bandeja a ${vw}`).toEqual([340, e.inboxRight]);
  expect(await w(page.locator('.inbox__side')), `panel derecho a ${vw}`).toBe(e.inboxRight);
  expect(await w(page.locator('.inbox__thread')), `hilo a ${vw}`).toBe(e.hilo);
  expect(await w(page.locator('.inbox__threadhead'))).toBe(e.hilo);
  expect(await w(page.locator('.inbox__messages'))).toBe(e.hilo);
  expect(await w(page.locator('.inbox__reply'))).toBe(e.hilo);
  // Centrado en su columna solo cuando el tope de 1400 actúa; si no, pegado a la lista.
  const threadX = await x(page.locator('.inbox__thread'));
  const colX = NAV + 340;
  const colW = vw - NAV - 340 - e.inboxRight;
  expect(threadX, `posición del hilo a ${vw}`).toBe(e.hilo < colW ? colX + Math.round((colW - e.hilo) / 2) : colX);
  // Sin desplazamiento nuevo: el único con scroll sigue siendo la lista de mensajes (vertical) y la ventana no desborda.
  expect(await page.locator('.inbox__messages').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.locator('.inbox__thread').evaluate((el) => getComputedStyle(el).overflowX)).not.toBe('scroll');
  expect(await noOverflow(page)).toBe(true);
  // 3) Editor de diseño: espejo de la ficha.
  await openEditor(page);
  const l = await cols(page.locator('.ledit__cols'));
  expect([l[0], l[2]], `editor a ${vw}`).toEqual([e.ledit, e.ledit]);
  expect(l[1]).toBeGreaterThanOrEqual(560);
  expect(await noOverflow(page)).toBe(true);
  // 4) Importación: el cuerpo del asistente en el paso 1 y en el mapeo; la tabla de mapeo cabe en su tarjeta.
  await openImport(page);
  expect(await w(page.locator('.imp__body')), `importación a ${vw}`).toBe(e.imp);
  expect(await x(page.locator('.imp__body'))).toBe(NAV + Math.round((vw - NAV - e.imp) / 2));
  await page.locator('input[name="flow"][value="advanced"]').check();
  await page.locator('#imp-object').selectOption('companies');
  await page.locator('#imp-file').setInputFiles(`${FIX}/empresas-dominios.csv`);
  await page.locator('[data-act="next1"]').click();
  await expect(page.locator('.imp__summary')).toBeVisible();
  await settle(page);
  expect(await w(page.locator('.imp__body'))).toBe(e.imp);
  const geo = await page.evaluate(() => { const t = document.querySelector('.imp__map'); const card = t.closest('.imp__card'); return { inside: t.getBoundingClientRect().right <= card.getBoundingClientRect().right + 0.5, scroll: t.parentElement.scrollWidth > t.parentElement.clientWidth + 1 }; });
  expect(geo.inside).toBe(true);
  expect(geo.scroll).toBe(false);
  expect(await noOverflow(page)).toBe(true);
}

test.describe('Pantallas de 27 pulgadas (≥ 1920px)', () => {
  for (const vw of [1920, 2560]) {
    test(`a ${vw}px: Configuración 720, Bandeja 400 + hilo de hasta 1400 centrado, editor 440 e importación 1200`, async ({ page }) => {
      await page.setViewportSize({ width: vw, height: vw === 1920 ? 1080 : 1440 });
      await checkAll(page, vw);
    });
  }

  test('a 1919px y al ancho de la prueba (1440 / 1280) nada cambia: 580, 300 + hilo a toda su columna, 340 y 1040', async ({ page }) => {
    await checkAll(page, page.viewportSize().width);
    await page.setViewportSize({ width: 1919, height: 1080 });
    await checkAll(page, 1919);
  });

  test('las listas conservan su desplazamiento horizontal a 2560', async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto('/contacts/');
    await expect(page.locator('#rows tr[data-id]').first()).toBeVisible();
    expect(await page.locator('#table-wrap').evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
  });
});
