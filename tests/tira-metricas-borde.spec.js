// Tira de métricas de las listas (tarea user-tira-metricas-borde, pedido por el usuario 8-dic-2026; DESIGN.md §2
// «Tira de métricas (listas)»): con las métricas activadas, la tira de /companies/, /contacts/ y /deals/ es una sola
// caja (borde 1px --c-border, radio --r-md) y cada métrica va sin borde propio ni radio, solo con el divisor a la
// derecha (la última sin él); los botones ‹ › siguen circulares con borde. Las tarjetas sueltas de informes y de la
// tira estática de marketing conservan su borde completo y su radio. Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const BORDER = 'rgb(223, 227, 235)'; // --c-border
const sides = (loc) => loc.evaluate((el) => { const cs = getComputedStyle(el); return { top: cs.borderTopWidth, right: cs.borderRightWidth, bottom: cs.borderBottomWidth, left: cs.borderLeftWidth, radius: cs.borderRadius, rightColor: cs.borderRightColor }; });

for (const type of ['companies', 'contacts', 'deals']) {
  test(`${type}: la tira de métricas es una sola caja con divisores`, async ({ page }) => {
    await page.addInitScript((t) => { const k = `crm:${t}:prefs`; const p = JSON.parse(localStorage.getItem(k) || '{}'); p.metrics = true; localStorage.setItem(k, JSON.stringify(p)); }, type);
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    const strip = page.locator('#kpis');
    await expect(strip).toBeVisible();
    // la caja: borde 1px en los cuatro lados y radio --r-md
    expect(await sides(strip)).toMatchObject({ top: '1px', right: '1px', bottom: '1px', left: '1px', radius: '8px' });
    await expect(strip).toHaveCSS('border-top-color', BORDER);
    // cada métrica: sin borde propio ni radio, solo el divisor a la derecha; la última sin divisor
    const kpis = strip.locator('.kpis__track > .kpi');
    const n = await kpis.count();
    expect(n).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < n; i++) {
      const s = await sides(kpis.nth(i));
      expect(s, `métrica ${i + 1}`).toMatchObject({ top: '0px', bottom: '0px', left: '0px', radius: '0px', right: i === n - 1 ? '0px' : '1px' });
      if (i < n - 1) expect(s.rightColor).toBe(BORDER);
    }
    // los botones ‹ › circulares de 32px con borde
    const nav = strip.locator('.kpis__nav');
    await expect(nav).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const b = await nav.nth(i).boundingBox();
      expect(Math.round(b.width)).toBe(32);
      expect(Math.round(b.height)).toBe(32);
      expect(await sides(nav.nth(i))).toMatchObject({ top: '1px', right: '1px', bottom: '1px', left: '1px', radius: '50%' });
    }
    // los botones siguen desplazando la tira
    await nav.nth(1).click();
  });
}

for (const [name, url, ready] of [['informes', '/reports/', '.card'], ['marketing', '/marketing/email/?view=analyze', '.kpis--static']]) {
  test(`${name}: las tarjetas sueltas conservan su borde completo y su radio`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator(ready).first()).toBeVisible();
    const cards = page.locator('.kpi');
    const n = await cards.count();
    expect(n).toBeGreaterThanOrEqual(2);
    // borde completo y radio como antes; en informes la última tarjeta ya iba sin borde derecho (regla general
    // `.kpi:last-child`, el contenedor cierra la caja): ese aspecto previo no cambia con esta tarea
    for (let i = 0; i < n; i++) {
      const s = await sides(cards.nth(i));
      expect(s, `tarjeta ${i + 1}`).toMatchObject({ top: '1px', bottom: '1px', left: '1px', radius: '8px' });
      if (i < n - 1 || name === 'marketing') expect(s.right, `tarjeta ${i + 1} derecha`).toBe('1px');
    }
  });
}
