// Temporal, fuera del repo. user-vistas-registro-por-equipo. FASE=antes|despues.
// Capturas de evidencia: lista de vistas (Ajustes › Objetos › Contactos › Personalización de registros), editor con una
// vista de equipo, ficha de contacto; y medidas (ancho del contenido de Ajustes, alto de filas de la tabla).
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-vistas-registro-por-equipo';
const OUT = `/tmp/vre-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

const shot = (page, name, W) => page.screenshot({ path: `${EVID}/${FASE}-${name}-${W}.png`, animations: 'disabled', caret: 'hide' });

test('lista de vistas de registro (Ajustes)', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/settings/#obj-contacts:record');
  await page.locator('main').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), x: Math.round(b.left) }; };
    const main = document.querySelector('.settings__main, .smain, main .scontent, main');
    const table = document.querySelector('.rvtable, table');
    const rows = table ? [...table.querySelectorAll('tbody tr')].map((tr) => Math.round(tr.getBoundingClientRect().height)) : [];
    const create = document.querySelector('#rv-new, [data-act="new-recordview"]');
    return { main: box(main), table: box(table), tableClass: table ? table.className : null, rows, create: create ? { cls: create.className, ...box(create), font: getComputedStyle(create).fontSize + '/' + getComputedStyle(create).fontWeight } : null, search: box(document.querySelector('#rv-q')), scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
  });
  fs.writeFileSync(`${OUT}/lista-${W}.json`, JSON.stringify(m, null, 1));
  await shot(page, 'lista-vistas', W);
  const tbl = page.locator('.rvtable, table').first();
  if (await tbl.count()) await tbl.screenshot({ path: `${EVID}/${FASE}-lista-vistas-tabla-recorte-${W}.png`, animations: 'disabled' });
  expect(m.rows.length).toBeGreaterThan(0);
});

test('editor con una vista de equipo', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/layout/?type=contacts&view=Vista%20de%20ventas');
  await page.locator('.ledit__bar').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const title = await page.locator('.ledit__title').first().innerText();
  fs.writeFileSync(`${OUT}/editor-${W}.json`, JSON.stringify({ title }, null, 1));
  await shot(page, 'editor-vista-equipo', W);
  await page.locator('.ledit__bar').first().screenshot({ path: `${EVID}/${FASE}-editor-cabecera-recorte-${W}.png`, animations: 'disabled' });
});

test('ficha de contacto', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/contacts/record/?id=1');
  await page.locator('h1').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await shot(page, 'ficha-contacto', W);
});
