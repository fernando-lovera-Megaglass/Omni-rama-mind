// Tira de métricas de las listas: pegajosa, sin scroll horizontal y con el recuadro completo (tareas
// user-kpis-sticky-scroll, 11-dic-2026, y su corrección user-kpis-sin-scroll-completa, 14-dic-2026; DESIGN.md §2 «Tira
// de métricas (listas)»): en las cinco listas, con las métricas activadas, la tira #kpis queda fija bajo la barra
// superior al desplazar la tabla (position: sticky, top = --topbar-h, z 24 bajo la barra superior 40 y la barra masiva
// 25) con la tabla pasando por debajo; la pista no desborda nunca (sin flechas ni barra): las métricas flexan con un
// mínimo de 180px y, si hace falta, envuelven en dos filas repartidas por igual; el recuadro (borde 1px --c-border,
// radio --r-md) se ve completo a 1440, 1280 y 880, en tema claro y oscuro. Modo demo; sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const WHITE = 'rgb(255, 255, 255)';
const enableMetrics = (page, type, theme = 'light') => page.addInitScript(([t, th]) => { const k = `crm:${t}:prefs`; const p = JSON.parse(localStorage.getItem(k) || '{}'); p.metrics = true; localStorage.setItem(k, JSON.stringify(p)); localStorage.setItem('omni:theme', th); }, [type, theme]);
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; });
// Geometría de la tira: recuadro dentro del panel y de la ventana, métricas dentro del recuadro, filas, desbordamiento.
const strip = (page) => page.evaluate(() => {
  const k = document.getElementById('kpis');
  const t = document.getElementById('kpis-track');
  const panel = document.querySelector('.panel--list');
  const r = (el) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }; };
  const kb = r(k); const pb = r(panel);
  const kpis = [...t.querySelectorAll('.kpi')].map(r);
  const rowsY = [...new Set(kpis.map((b) => b.y))].sort((a, b) => a - b);
  const perRow = rowsY.map((y) => kpis.filter((b) => b.y === y).length);
  const cs = getComputedStyle(k);
  return {
    kpis: kb, panel: pb, n: kpis.length, rows: rowsY.length, perRow, minW: Math.min(...kpis.map((b) => b.w)), kpiH: kpis[0].h,
    allInside: kpis.every((b) => b.x >= kb.x && b.right <= kb.right && b.y >= kb.y && b.bottom <= kb.bottom),
    valueCut: [...t.querySelectorAll('.kpi')].some((k) => { const v = k.querySelector('.kpi__value'); if (!v) return false; const range = document.createRange(); range.selectNodeContents(v); const tw = range.getBoundingClientRect().width; const cs = getComputedStyle(k); return tw + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) > k.getBoundingClientRect().width + 0.5; }),
    overflow: t.scrollWidth - t.clientWidth, cols: t.style.getPropertyValue('--kpi-cols'),
    complete: kb.x >= pb.x && kb.right <= pb.right && kb.x >= 0 && kb.right <= window.innerWidth,
    borders: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth], radius: cs.borderRadius, overflowCss: cs.overflow,
    nav: document.querySelectorAll('#kpis .kpis__nav, #kpis .kpis__bar').length,
  };
});
const expectStripOk = (g) => {
  expect(g.nav).toBe(0);
  expect(g.overflow).toBeLessThanOrEqual(0);
  expect(g.complete).toBe(true);
  expect(g.allInside).toBe(true);
  expect(g.borders).toEqual(['1px', '1px', '1px', '1px']);
  expect(g.radius).toBe('8px');
  expect(g.minW).toBeGreaterThanOrEqual(180);
  expect(g.valueCut).toBe(false); // ningún valor se corta: la columna mide al menos lo que ocupa el valor más largo
  // filas repartidas por igual: todas con las mismas columnas salvo la última, que puede quedar más corta
  for (let i = 1; i < g.rows - 1; i += 1) expect(g.perRow[i]).toBe(g.perRow[0]);
  if (g.rows > 1) expect(g.perRow[g.rows - 1]).toBeLessThanOrEqual(g.perRow[0]);
  expect(g.kpis.h).toBe(g.rows * g.kpiH + (g.rows - 1) + 2); // métricas + divisor de 1px entre filas + bordes
};

for (const type of ['contacts', 'companies', 'deals', 'tickets', 'tasks']) {
  test(`${type}: la tira cabe entera sin scroll, queda fija bajo la barra superior y la tabla pasa por debajo`, async ({ page }) => {
    await enableMetrics(page, type);
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    const kpis = page.locator('#kpis');
    await expect(kpis).toBeVisible();
    await expect(kpis).toHaveCSS('position', 'sticky');
    await expect(kpis).toHaveCSS('background-color', WHITE);
    const z = Number(await kpis.evaluate((el) => getComputedStyle(el).zIndex));
    const topbarZ = Number(await page.locator('.topbar').evaluate((el) => getComputedStyle(el).zIndex));
    const bulkZ = Number(await page.locator('#bulk').evaluate((el) => getComputedStyle(el).zIndex));
    expect(z).toBeGreaterThan(4); // columnas fijas de la tabla (z 4) y «+» de la cabecera (z 3)
    expect(z).toBeLessThan(topbarZ);
    expect(z).toBeLessThan(bulkZ);
    const g0 = await strip(page);
    expectStripOk(g0);
    expect(g0.kpiH).toBe(74);
    // scroll: la tira se queda pegada justo bajo la barra superior, entera y por encima de la tabla
    await page.mouse.wheel(0, 500);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
    const topbar = await rect(page.locator('.topbar'));
    await expect.poll(async () => (await rect(kpis)).y).toBe(topbar.bottom);
    const g1 = await strip(page);
    expectStripOk(g1);
    expect(g1.kpis.h).toBe(g0.kpis.h);
    expect(g1.kpis.x).toBe(g0.kpis.x);
    const under = await page.evaluate(() => { const b = document.getElementById('kpis').getBoundingClientRect(); const at = (y) => { const el = document.elementFromPoint(b.x + b.width / 2, y); return el && el.closest('#kpis') ? 'kpis' : el && el.closest('.topbar') ? 'topbar' : (el ? el.tagName : null); }; return [at(b.y + b.height / 2), at(b.y - 4)]; });
    expect(under[0]).toBe('kpis'); // la tabla pasa por debajo
    expect(['kpis', 'topbar']).toContain(under[1]); // margen superior: la tira o la barra superior pegada a ella
    // los márgenes los cubre el anillo blanco de --sp-16 (pintado, no interactivo: elementFromPoint no lo ve)
    expect(await kpis.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(/rgb\(255, 255, 255\) 0px 0px 0px 16px/);
  });
}

for (const theme of ['light', 'dark']) {
  test(`a 880px de ancho (tema ${theme}) las métricas envuelven en varias filas y el recuadro sigue completo`, async ({ page }) => {
    await page.setViewportSize({ width: 880, height: 800 });
    await enableMetrics(page, 'deals', theme);
    await page.goto('/deals/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const g0 = await strip(page);
    expectStripOk(g0);
    expect(g0.n).toBe(7);
    // 7 métricas de negocios: el valor más largo («$148.09 mil») pide ~206px, así que caben 3 por fila → 3 + 3 + 1
    expect(g0.rows).toBe(3);
    expect(g0.perRow).toEqual([3, 3, 1]);
    await expect(page.locator('#kpis')).toHaveCSS('border-top-color', theme === 'dark' ? 'rgb(49, 61, 75)' : 'rgb(223, 227, 235)'); // --c-border
    await page.mouse.wheel(0, 500);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
    const topbar = await rect(page.locator('.topbar'));
    await expect.poll(async () => (await rect(page.locator('#kpis'))).y).toBe(topbar.bottom);
    expectStripOk(await strip(page));
  });
}

test('al cambiar el ancho de la ventana las filas se recalculan sin desbordar', async ({ page }) => {
  await enableMetrics(page, 'contacts');
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  const wide = await strip(page);
  expectStripOk(wide);
  await page.setViewportSize({ width: 880, height: 800 });
  // (en espera: el reparto de columnas se recalcula en el siguiente frame tras el cambio de ancho)
  await expect.poll(async () => (await strip(page)).perRow).toEqual([3, 3]);
  expectStripOk(await strip(page));
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(async () => (await strip(page)).perRow).toEqual(wide.perRow);
  expectStripOk(await strip(page));
});

test('la tira estática de marketing no es pegajosa ni cambia', async ({ page }) => {
  // La vista Analizar se rediseñó como HubSpot (commit c3acb07, pedido del usuario): las métricas viven
  // en tarjetas .mk-metrics (no en la tira .kpis--static, que ya no existe). La intención se mantiene:
  // las métricas de marketing son estáticas (nada de sticky) y conservan sus bordes.
  await page.goto('/marketing/email/?view=analyze');
  const strip = page.locator('.mk-metrics').first();
  await expect(strip).toBeVisible();
  await expect(strip).not.toHaveCSS('position', 'sticky');
  await expect(strip.locator('.mk-metric').first()).toHaveCSS('border-left-width', '0px');
  await expect(strip.locator('.mk-metric').nth(1)).toHaveCSS('border-left-width', '1px');
});
