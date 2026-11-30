// Temporal, fuera del repo. FASE=antes|despues. Dos tareas:
//  - user-rueda-config-centrada: mide los .icon-btn--round / --sm de panel de vista previa (4 listas), barra de
//    listas, engranajes de .assoc-card en la ficha y «Agregar tarjeta» del editor: display, caja, glifo y descentrado.
//  - user-actividades-sin-renombrar: el menú ▾ de las pestañas fijas del editor.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const E1 = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-rueda-config-centrada';
const E2 = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-actividades-sin-renombrar';
const OUT = `/tmp/rc-w/medidas/${FASE}`;
for (const d of [OUT, E1, E2]) fs.mkdirSync(d, { recursive: true });

const measureRound = (page, scope = 'body') => page.evaluate((scope) => {
  const root = document.querySelector(scope) || document.body;
  return [...root.querySelectorAll('.icon-btn--round, .icon-btn--sm')].filter((b) => b.offsetParent !== null).map((b) => {
    const bb = b.getBoundingClientRect();
    const g = b.querySelector('svg, .ico') || b;
    const gb = g.getBoundingClientRect();
    const cs = getComputedStyle(b);
    return {
      label: b.getAttribute('aria-label') || b.textContent.trim(), cls: b.className.replace(/\s+/g, ' '),
      display: cs.display, w: Math.round(bb.width), h: Math.round(bb.height),
      glyph: g === b ? 'texto' : g.tagName.toLowerCase() + (typeof g.className === 'string' ? '.' + g.className.trim().split(/\s+/).join('.') : ''),
      gw: Math.round(gb.width * 10) / 10, gh: Math.round(gb.height * 10) / 10,
      dx: Math.round(((gb.left + gb.width / 2) - (bb.left + bb.width / 2)) * 10) / 10,
      dy: Math.round(((gb.top + gb.height / 2) - (bb.top + bb.height / 2)) * 10) / 10,
    };
  });
}, scope);
const settle = async (page) => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(250); };
const shot = async (loc, path) => { try { await loc.screenshot({ path, animations: 'disabled', timeout: 5000 }); } catch {} };
const save = (name, W, data) => { let all = {}; try { all = JSON.parse(fs.readFileSync(`${OUT}/redondos-${W}.json`, 'utf8')); } catch {} all[name] = data; fs.writeFileSync(`${OUT}/redondos-${W}.json`, JSON.stringify(all, null, 1)); };

for (const type of ['contacts', 'companies', 'deals', 'tickets']) {
  test(`redondos: lista y panel de ${type}`, async ({ page }, testInfo) => {
    const W = testInfo.project.use.viewport.width;
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await settle(page);
    save(`lista-${type}`, W, await measureRound(page, '.lpage'));
    if (type === 'contacts') await shot(page.locator('#vsettings-btn'), `${E1}/${FASE}-lista-contactos-engranaje-boton-${W}.png`);
    await page.locator('#rows tr[data-id] .preview-btn').first().evaluate((b) => b.click());
    await expect(page.locator('#preview.is-open')).toBeVisible();
    await settle(page);
    save(`panel-${type}`, W, await measureRound(page, '#preview'));
    if (type === 'companies') {
      await shot(page.locator('#pv-customize'), `${E1}/${FASE}-panel-empresas-engranaje-boton-${W}.png`);
      await shot(page.locator('#preview .preview__about-head'), `${E1}/${FASE}-panel-empresas-acerca-de-${W}.png`);
      await page.screenshot({ path: `${E1}/${FASE}-lista-empresas-con-panel-${W}.png`, animations: 'disabled', caret: 'hide' });
    }
  });
}

test('redondos: ficha y editor', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/contacts/record/?id=1');
  await page.locator('h1').first().waitFor({ state: 'visible' });
  await settle(page);
  save('ficha-contacto', W, await measureRound(page, '.record'));
  await shot(page.locator('.record__right .card__head').first(), `${E1}/${FASE}-ficha-tarjeta-asociacion-cabecera-${W}.png`);
  await shot(page.locator('.record__right .icon-btn--round').first(), `${E1}/${FASE}-ficha-engranaje-boton-${W}.png`);
  await shot(page.locator('.record__left .card__head--about, .record__left .card__head').first(), `${E1}/${FASE}-ficha-acerca-de-cabecera-${W}.png`);
  await page.goto('/layout/?type=contacts');
  await page.locator('.lcard').first().waitFor({ state: 'visible' });
  await settle(page);
  save('editor', W, await measureRound(page, '.ledit__cols'));
  await shot(page.locator('.ladd__btn').first(), `${E1}/${FASE}-editor-agregar-tarjeta-${W}.png`);
  await shot(page.locator('.ledit__col--right .ladd-row').first(), `${E1}/${FASE}-editor-agregar-tarjeta-zona-${W}.png`);
});

test('menú de las pestañas fijas del editor', async ({ page }, testInfo) => {
  test.setTimeout(180000);
  const W = testInfo.project.use.viewport.width;
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible' });
  await settle(page);
  const menus = {};
  for (const id of ['overview', 'description', 'activity', 'advanced']) {
    const t = page.locator(`.ltab[data-tab="${id}"]`);
    if (!(await t.count())) continue;
    if (await t.evaluate((el) => el.hidden)) {
      const more = page.locator('.ltabs__more');
      if (await more.evaluate((m) => !m.hidden)) { await more.locator('> button').click({ timeout: 5000 }); await more.locator(`[data-tab="${id}"]`).click({ timeout: 5000 }); await settle(page); }
    }
    await page.locator(`.ltab[data-tab="${id}"] .ltab__caret`).click({ timeout: 5000 });
    await page.waitForTimeout(200);
    menus[id] = await page.evaluate((id) => { const t = document.querySelector(`.ltab[data-tab="${id}"]`); return { items: [...t.querySelectorAll('.menu__item')].map((i) => i.textContent.trim()), notes: [...t.querySelectorAll('.menu__note')].map((i) => i.textContent.trim()), open: t.querySelector('.ltab__menu').classList.contains('is-open') }; }, id);
    if (id === 'activity') await shot(page.locator('.ledit__col--middle'), `${E2}/${FASE}-actividades-menu-${W}.png`);
    if (id === 'description') await shot(page.locator('.ledit__col--middle'), `${E2}/${FASE}-descripcion-menu-${W}.png`);
    await page.keyboard.press('Escape');
  }
  if (menus.activity) { await page.locator('.ltab[data-tab="activity"] .rtabs__tab').click(); await settle(page); await shot(page.locator('.ledit__col--middle'), `${E2}/${FASE}-actividades-contenido-fijo-${W}.png`); menus.fixedNotice = await page.locator('.lfixed').first().textContent().catch(() => null); }
  fs.writeFileSync(`${OUT}/menus-${W}.json`, JSON.stringify(menus, null, 1));
  expect(Object.keys(menus).length).toBeGreaterThan(0);
});
