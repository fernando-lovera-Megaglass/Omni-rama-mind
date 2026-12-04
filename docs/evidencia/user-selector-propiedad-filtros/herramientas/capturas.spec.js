// Capturas y medidas (FASE=antes|despues) del selector de propiedad de los filtros: cajón «Todos los filtros» de
// Negocios (fila de condición, menú abierto con buscador e iconos, propiedad de registro asociado, «+ Agregar
// filtro»), editor de segmentos y editor de columnas. PNG en la evidencia, JSON en /tmp/spf-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-selector-propiedad-filtros';
const MED = `/tmp/spf-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });
const NEW = FASE === 'despues';

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, bottom: Math.round(r.bottom) }; });
const union = (a, b) => { const x = Math.min(a.x, b.x); const y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
async function clipShot(page, name, rect, pad = 12) {
  const vw = page.viewportSize().width; const vh = page.viewportSize().height;
  const x = Math.max(0, rect.x - pad); const y = Math.max(0, rect.y - pad);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y, width: Math.min(rect.w + 2 * pad, vw - x), height: Math.min(rect.h + 2 * pad, vh - y) } });
}
const measureRow = (page) => page.evaluate(() => {
  const row = document.querySelector('#adv-drawer .advc');
  const sel = row.querySelector('[data-k="key"]');
  const psel = row.querySelector('.psel');
  const btn = psel && psel.querySelector('.psel__btn');
  const panel = psel && psel.querySelector('.psel__panel');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, x: Math.round(b.x), y: Math.round(b.y), border: cs.borderTopColor, bg: cs.backgroundColor, radius: cs.borderRadius }; };
  const opts = panel ? [...panel.querySelectorAll('.psel__opt')] : [];
  const icons = panel ? [...panel.querySelectorAll('.psel__opt .psel__ico svg')] : [];
  return {
    nativeVisible: sel ? getComputedStyle(sel).opacity !== '0' && sel.offsetParent !== null : null,
    native: r(sel), value: sel && sel.value, options: sel ? sel.options.length : 0,
    trigger: r(btn), triggerIcon: btn ? r(btn.querySelector('.psel__ico svg')) : null, triggerLabel: btn ? btn.textContent.trim() : null,
    panel: r(panel), panelHidden: panel ? panel.hidden : null, search: panel ? Boolean(panel.querySelector('.psel__search input')) : null,
    cats: panel ? panel.querySelectorAll('.psel__cat').length : 0, opts: opts.length, optH: opts[0] ? Math.round(opts[0].getBoundingClientRect().height) : null,
    iconSize: icons[0] ? Math.round(icons[0].getBoundingClientRect().width) : null, iconColor: icons[0] ? getComputedStyle(icons[0].parentElement).color : null,
    selected: panel ? [...panel.querySelectorAll('.psel__opt.is-selected')].map((o) => o.dataset.value) : [],
  };
});

test.describe.configure({ mode: 'serial' });

test(`${FASE}: cajón Todos los filtros de Negocios, propiedad asociada, + Agregar filtro, segmentos y columnas`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  const med = {};
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
  await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
  await page.waitForTimeout(300);
  const row = page.locator('#adv-drawer .advc').first();
  await page.screenshot({ path: `${OUT}/${FASE}-editar-filtros-deals-${w}.png` });
  med.filaVacia = await measureRow(page);
  await clipShot(page, `${FASE}-fila-condicion-${w}`, await box(row));
  if (NEW) {
    // menú abierto: buscador arriba, categorías e iconos de tipo
    await row.locator('.psel__btn').click();
    const panel = row.locator('.psel__panel');
    await expect(panel).toBeVisible();
    await page.waitForTimeout(200);
    med.menuAbierto = await measureRow(page);
    await page.screenshot({ path: `${OUT}/${FASE}-menu-abierto-${w}.png` });
    await clipShot(page, `${FASE}-menu-zoom-${w}`, union(await box(row.locator('.psel__btn')), await box(panel)));
    await panel.locator('.psel__search input').fill('impor');
    await page.waitForTimeout(150);
    med.busqueda = await measureRow(page);
    await clipShot(page, `${FASE}-menu-busqueda-${w}`, union(await box(row.locator('.psel__btn')), await box(panel)));
    await panel.locator('.psel__search input').press('Enter');
    await page.waitForTimeout(250);
  } else {
    await row.locator('[data-k="key"]').selectOption('amount');
    await page.waitForTimeout(250);
  }
  med.filaImporte = await measureRow(page);
  await clipShot(page, `${FASE}-fila-importe-${w}`, await box(page.locator('#adv-drawer .advc').first()));
  if (NEW) {
    // reabrir: la elegida marcada
    const row2 = page.locator('#adv-drawer .advc').first();
    await row2.locator('.psel__btn').click();
    await expect(row2.locator('.psel__panel')).toBeVisible();
    await page.waitForTimeout(150);
    med.reabierto = await measureRow(page);
    await clipShot(page, `${FASE}-menu-elegida-${w}`, union(await box(row2.locator('.psel__btn')), await box(row2.locator('.psel__panel'))));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }
  // propiedad de un registro asociado (contactos)
  await page.locator('#adv-drawer .advc [data-k="assoc"]').first().selectOption('contacts');
  await page.waitForTimeout(300);
  const row3 = page.locator('#adv-drawer .advc').first();
  if (NEW) {
    await row3.locator('.psel__btn').click();
    await expect(row3.locator('.psel__panel')).toBeVisible();
    await page.waitForTimeout(150);
    med.asociada = await measureRow(page);
    await clipShot(page, `${FASE}-propiedad-asociada-${w}`, union(await box(row3), await box(row3.locator('.psel__panel'))));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  } else {
    med.asociada = await measureRow(page);
    await clipShot(page, `${FASE}-propiedad-asociada-${w}`, await box(row3));
  }
  // «+ Agregar filtro»
  const add = page.locator('#allf-add');
  await add.scrollIntoViewIfNeeded();
  await add.click();
  const pop = NEW ? page.locator('.allf__addwrap .psel__panel') : page.locator('#allf-pop');
  await expect(pop).toBeVisible();
  await page.waitForTimeout(200);
  med.agregar = await page.evaluate((isNew) => {
    const pop = document.querySelector(isNew ? '.allf__addwrap .psel__panel' : '#allf-pop');
    const b = pop.getBoundingClientRect();
    return { w: Math.round(b.width), h: Math.round(b.height), search: Boolean(pop.querySelector('input[type="search"]')), cats: pop.querySelectorAll(isNew ? '.psel__cat' : '.allf__cat').length, opts: pop.querySelectorAll(isNew ? '.psel__opt' : '.allf__prop').length, icons: pop.querySelectorAll(isNew ? '.psel__ico svg' : '.allf__ico svg').length };
  }, NEW);
  await page.screenshot({ path: `${OUT}/${FASE}-agregar-filtro-${w}.png` });
  await clipShot(page, `${FASE}-agregar-filtro-zoom-${w}`, union(await box(add), await box(pop)));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  // editor de segmentos (negocios): la misma fila de condición
  await page.goto('/segments/editor/?object=deals');
  await page.locator('#sedit-groups .advc').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  const srow = page.locator('#sedit-groups .advc').first();
  if (NEW) {
    await srow.locator('.psel__btn').click();
    await expect(srow.locator('.psel__panel')).toBeVisible();
    await page.waitForTimeout(200);
  }
  await page.screenshot({ path: `${OUT}/${FASE}-segmentos-${w}.png` });
  await clipShot(page, `${FASE}-segmentos-zoom-${w}`, NEW ? union(await box(srow), await box(srow.locator('.psel__panel'))) : await box(srow));
  med.segmentos = await page.evaluate(() => { const row = document.querySelector('#sedit-groups .advc'); const btn = row.querySelector('.psel__btn'); const panel = row.querySelector('.psel__panel'); return { psel: Boolean(btn), triggerH: btn ? Math.round(btn.getBoundingClientRect().height) : null, panelVisible: panel ? !panel.hidden : null, opts: panel ? panel.querySelectorAll('.psel__opt').length : 0 }; });
  if (NEW) await page.keyboard.press('Escape');
  // editor de columnas de negocios: iconos de tipo en las filas
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.locator('.table__add-btn[data-action="columns"]').first().click();
  await expect(page.locator('#columns-drawer')).toHaveClass(/is-open/);
  await page.waitForTimeout(300);
  await page.locator('#col-groups .colgrp__head').first().click();
  await page.waitForTimeout(200);
  med.columnas = await page.evaluate(() => { const items = [...document.querySelectorAll('#col-groups .colopt')]; const icons = items.map((l) => l.querySelector('.psel__ico svg')).filter(Boolean); return { filas: items.length, conIcono: icons.length, iconSize: icons[0] ? Math.round(icons[0].getBoundingClientRect().width) : null, iconColor: icons[0] ? getComputedStyle(icons[0].parentElement).color : null }; });
  await clipShot(page, `${FASE}-editor-columnas-${w}`, await box(page.locator('#columns-drawer .coled__left')));
  fs.writeFileSync(`${MED}/negocios-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
  console.log(`[${FASE} ${w}]`, JSON.stringify(med));
});
