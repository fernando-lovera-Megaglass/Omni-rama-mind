// Tira de métricas de las listas (tarea user-tira-metricas-borde, pedido por el usuario 8-dic-2026; DESIGN.md §2
// «Tira de métricas (listas)»): con las métricas activadas, la tira de /companies/, /contacts/ y /deals/ es una sola
// caja (borde 1px --c-border, radio --r-md) y cada métrica va sin borde propio ni radio, solo con el divisor a la
// derecha (la última sin él); los botones ‹ › siguen circulares con borde. Las tarjetas sueltas de informes
// conservan su borde completo y su radio, y en marketing (vista Analizar rediseñada, commit c3acb07) las tarjetas
// .card conservan el suyo mientras sus .mk-metric solo llevan el divisor a la izquierda. Modo demo, 1440 y 1280.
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
    // sin flechas ni barra: la tira no tiene scroll horizontal (corrección del usuario, 14-dic-2026)
    await expect(strip.locator('.kpis__nav, .kpis__bar')).toHaveCount(0);
    expect(await strip.locator('.kpis__track').evaluate((t) => t.scrollWidth - t.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('informes: las tarjetas sueltas conservan su borde completo y su radio', async ({ page }) => {
  await page.goto('/reports/');
  await expect(page.locator('.card').first()).toBeVisible();
  const cards = page.locator('.kpi');
  const n = await cards.count();
  expect(n).toBeGreaterThanOrEqual(2);
  // borde completo y radio como antes; la última tarjeta ya iba sin borde derecho (regla general
  // `.kpi:last-child`, el contenedor cierra la caja): ese aspecto previo no cambia con esta tarea
  for (let i = 0; i < n; i++) {
    const s = await sides(cards.nth(i));
    expect(s, `tarjeta ${i + 1}`).toMatchObject({ top: '1px', bottom: '1px', left: '1px', radius: '8px' });
    if (i < n - 1) expect(s.right, `tarjeta ${i + 1} derecha`).toBe('1px');
  }
});

// Marketing — vista Analizar (rediseño aprobado c3acb07): las métricas ya no son tarjetas .kpi sueltas; viven
// dentro de tarjetas .card, que conservan su borde completo y su radio, y cada .mk-metric va sin borde propio
// salvo el divisor a la izquierda (la primera sin él). Misma intención: la caja cierra, las piezas dividen.
test('marketing: las tarjetas conservan su borde completo y su radio; las métricas solo el divisor', async ({ page }) => {
  await page.goto('/marketing/email/?view=analyze');
  const cards = page.locator('.mk-an__card');
  await expect(cards.first()).toBeVisible();
  const n = await cards.count();
  expect(n).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < n; i++) {
    const s = await sides(cards.nth(i));
    expect(s, `tarjeta ${i + 1}`).toMatchObject({ top: '1px', right: '1px', bottom: '1px', left: '1px', radius: '8px' });
  }
  const metrics = cards.first().locator('.mk-metric');
  const m = await metrics.count();
  expect(m).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < m; i++) {
    const s = await sides(metrics.nth(i));
    expect(s, `métrica ${i + 1}`).toMatchObject({ top: '0px', right: '0px', bottom: '0px', radius: '0px', left: i === 0 ? '0px' : '1px' });
  }
});
