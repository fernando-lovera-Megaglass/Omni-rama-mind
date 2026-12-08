// Capturas y medidas (FASE=antes|despues) de la tira de métricas de las listas (/companies/, /contacts/, /deals/ con las
// métricas activadas por localStorage) y de las tarjetas sueltas de /reports/: estilos calculados de .kpis y .kpi
// (bordes por lado y radio) y recortes de la tira (y zoom a la unión de las dos primeras métricas).
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-tira-metricas-borde';
const MED = `/tmp/tmb-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
async function clipShot(page, name, rect, pad = 12) {
  const vw = page.viewportSize().width; const vh = page.viewportSize().height;
  const x = Math.max(0, rect.x - pad); const y = Math.max(0, rect.y - pad);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y, width: Math.min(rect.w + 2 * pad, vw - x), height: Math.min(rect.h + 2 * pad, vh - y) } });
}
const styles = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].slice(0, 3).map((el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: cs.borderTopWidth, right: cs.borderRightWidth, bottom: cs.borderBottomWidth, left: cs.borderLeftWidth, radius: cs.borderRadius, bg: cs.backgroundColor, display: cs.display, padding: cs.padding }; }), sel);

test.describe.configure({ mode: 'serial' });

for (const type of ['companies', 'contacts', 'deals']) {
  test(`${FASE}: tira de métricas de ${type}`, async ({ page }) => {
    test.setTimeout(180000);
    const w = page.viewportSize().width;
    await page.addInitScript((t) => { try { const k = `crm:${t}:prefs`; const p = JSON.parse(localStorage.getItem(k) || '{}'); p.metrics = true; localStorage.setItem(k, JSON.stringify(p)); } catch {} }, type);
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    const strip = page.locator('#kpis');
    await expect(strip).toBeVisible();
    const med = { type, kpis: await styles(page, '#kpis'), kpi: await styles(page, '#kpis .kpi'), last: await page.evaluate(() => { const els = document.querySelectorAll('#kpis .kpi'); const cs = getComputedStyle(els[els.length - 1]); return { right: cs.borderRightWidth, left: cs.borderLeftWidth }; }), nav: await styles(page, '#kpis .kpis__nav'), count: await page.locator('#kpis .kpi').count() };
    await clipShot(page, `${FASE}-tira-${type}-${w}`, await box(strip));
    const first = await box(page.locator('#kpis .kpi').first());
    const second = await box(page.locator('#kpis .kpi').nth(1));
    await clipShot(page, `${FASE}-tira-${type}-zoom-${w}`, { x: second.x - 60, y: first.y - 6, w: 120, h: first.h + 12 }, 0);
    fs.writeFileSync(`${MED}/${type}-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
    console.log(`[${FASE} ${type} ${w}]`, JSON.stringify(med));
  });
}

for (const [id, url, ready] of [['marketing', '/marketing/email/?view=analyze', '.kpis--static'], ['ajustes-calidad', '/settings/#data-quality', '.kpis']]) {
  test(`${FASE}: tarjetas sueltas de ${id}`, async ({ page }) => {
    test.setTimeout(180000);
    const w = page.viewportSize().width;
    await page.goto(url);
    await expect(page.locator(ready).first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const cards = page.locator('.kpi');
    const n = await cards.count();
    const med = { id, count: n, kpis: n ? await styles(page, '.kpis') : [], kpi: n ? await styles(page, '.kpi') : [] };
    if (n) {
      const first = await box(cards.first());
      const last = await box(cards.nth(n - 1));
      await clipShot(page, `${FASE}-${id}-tarjetas-${w}`, { x: Math.min(first.x, last.x), y: first.y, w: Math.max(last.x + last.w, first.x + first.w) - Math.min(first.x, last.x), h: Math.max(last.y + last.h, first.y + first.h) - first.y });
    }
    fs.writeFileSync(`${MED}/${id}-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
    console.log(`[${FASE} ${id} ${w}]`, JSON.stringify(med));
  });
}

test(`${FASE}: tarjetas sueltas de informes`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  await page.goto('/reports/');
  await expect(page.locator('.card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const cards = page.locator('.kpi');
  const n = await cards.count();
  const med = { count: n, kpis: n ? await styles(page, '.kpis') : [], kpi: n ? await styles(page, '.kpi') : [] };
  if (n) {
    const first = await box(cards.first());
    const last = await box(cards.nth(n - 1));
    await clipShot(page, `${FASE}-informes-tarjetas-${w}`, { x: first.x, y: first.y, w: last.x + last.w - first.x, h: Math.max(first.h, last.h) });
  }
  fs.writeFileSync(`${MED}/informes-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
  console.log(`[${FASE} informes ${w}]`, JSON.stringify(med));
});
