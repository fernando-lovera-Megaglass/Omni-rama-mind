// Tira de métricas pegajosa y con barra de desplazamiento (tarea user-kpis-sticky-scroll, pedido del usuario
// 11-dic-2026; DESIGN.md §2 «Tira de métricas (listas)»): en las cinco listas, con las métricas activadas, la tira
// #kpis queda fija bajo la barra superior al desplazar la tabla (position: sticky, top = --topbar-h, z 24 bajo la barra
// superior 40 y la barra masiva 25), con fondo --c-white y la tabla pasando por debajo; la pista .kpis__track muestra
// una barra horizontal fina (--sp-8) que se puede arrastrar, y las flechas ‹ › siguen funcionando. Modo demo, 1440 y
// 1280; sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const WHITE = 'rgb(255, 255, 255)';
const enableMetrics = (page, type) => page.addInitScript((t) => { const k = `crm:${t}:prefs`; const p = JSON.parse(localStorage.getItem(k) || '{}'); p.metrics = true; localStorage.setItem(k, JSON.stringify(p)); }, type);
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; });

for (const type of ['contacts', 'companies', 'deals', 'tickets', 'tasks']) {
  test(`${type}: la tira queda fija bajo la barra superior al hacer scroll y la tabla pasa por debajo`, async ({ page }) => {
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
    const before = await rect(kpis);
    expect(before.h).toBe(84);
    // scroll: la tira se queda pegada justo bajo la barra superior, entera y por encima de la tabla
    await page.mouse.wheel(0, 500);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
    const topbar = await rect(page.locator('.topbar'));
    await expect.poll(async () => (await rect(kpis)).y).toBe(topbar.bottom);
    const after = await rect(kpis);
    expect(after.h).toBe(before.h);
    expect(after.x).toBe(before.x);
    const under = await page.evaluate(() => { const b = document.getElementById('kpis').getBoundingClientRect(); const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return el && el.closest('#kpis') ? 'kpis' : (el ? el.tagName : null); });
    expect(under).toBe('kpis');
    // las bandas de los márgenes también tapan las filas: justo debajo de la tira (margen --sp-16) sigue siendo la
    // tira, y justo encima (margen --sp-8) la tira o la barra superior pegada a ella, nunca una fila
    const bands = await page.evaluate(() => { const b = document.getElementById('kpis').getBoundingClientRect(); const at = (y) => { const el = document.elementFromPoint(b.x + b.width / 2, y); return el && el.closest('#kpis') ? 'kpis' : el && el.closest('.topbar') ? 'topbar' : (el ? el.tagName : null); }; return [at(b.y - 4), at(b.bottom + 8)]; });
    expect(['kpis', 'topbar']).toContain(bands[0]);
    expect(bands[1]).toBe('kpis');
    // las flechas siguen desplazando la pista estando pegada
    const track = page.locator('#kpis-track');
    await page.locator('#kpis [data-action="kpis-next"]').click();
    await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeGreaterThan(0);
  });
}

test('la pista muestra una barra horizontal fina y arrastrable bajo las métricas', async ({ page }) => {
  await enableMetrics(page, 'contacts');
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  const track = page.locator('#kpis-track');
  const bar = page.locator('#kpis-bar');
  const thumb = bar.locator('.kpis__thumb');
  expect(await track.evaluate((t) => t.scrollWidth > t.clientWidth)).toBe(true);
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute('role', 'scrollbar');
  await expect(bar).toHaveAttribute('aria-valuenow', '0');
  const b = await rect(bar);
  const th = await rect(thumb);
  expect(b.h).toBe(8); // --sp-8
  expect(th.h).toBe(4); // --sp-4
  expect(th.w).toBeLessThan(b.w); // pulgar proporcional
  expect(th.x).toBe(b.x);
  await expect(thumb).toHaveCSS('background-color', 'rgb(223, 227, 235)'); // --c-border
  expect((await rect(page.locator('#kpis-track'))).h).toBe(74); // la pista no cambia; la barra va debajo
  // arrastrar el pulgar desplaza las métricas y el pulgar acompaña
  await page.mouse.move(th.x + th.w / 2, th.y + 2);
  await page.mouse.down();
  await page.mouse.move(th.x + th.w / 2 + 200, th.y + 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeGreaterThan(50);
  expect((await rect(thumb)).x).toBeGreaterThan(th.x + 100);
  expect(Number(await bar.getAttribute('aria-valuenow'))).toBeGreaterThan(0);
  // un clic en la pista (lejos del pulgar) salta; ← → con el foco también desplazan
  const before = await track.evaluate((t) => t.scrollLeft);
  await page.mouse.click(b.x + b.w - 10, b.y + 4);
  await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeGreaterThan(before);
  await bar.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeLessThan(await track.evaluate((t) => t.scrollWidth - t.clientWidth));
  // y la tira no se deforma: sigue de 84px con sus dos flechas de 32
  expect((await rect(page.locator('#kpis'))).h).toBe(84);
  const nav = page.locator('#kpis .kpis__nav');
  await expect(nav).toHaveCount(2);
  expect(await rect(nav.first())).toMatchObject({ w: 32, h: 32 });
});

test('la tira estática de marketing no es pegajosa', async ({ page }) => {
  await page.goto('/marketing/email/?view=analyze');
  const strip = page.locator('.kpis--static').first();
  await expect(strip).toBeVisible();
  await expect(strip).not.toHaveCSS('position', 'sticky');
});
