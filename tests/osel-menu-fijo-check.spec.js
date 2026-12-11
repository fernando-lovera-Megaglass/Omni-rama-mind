// Menú fijo anclado y palomita del catálogo (tarea user-osel-menu-fijo-check, pedido del usuario 11-dic-2026):
//   1) el menú del selector de propietario en celda (.osel--cell .osel__panel, position: fixed) sigue anclado bajo su
//      campo al hacer scroll de la página y de la tabla, y se cierra si la celda sale de la vista; lo mismo para el
//      editor de celda (.cellpop) y el menú ⋮ de la cabecera (src/fixed-anchor.js);
//   2) la opción elegida de los selectores de propietario y de propiedad lleva el icono «check» del catálogo (SVG de
//      16px en --c-link), no el glifo «✓».
// Modo demo, 1440 y 1280; sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const LINK = 'rgb(0, 97, 98)'; // --c-link
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; });
const openOwnerCell = async (page, rowIndex = 2) => {
  const td = page.locator('#rows tr[data-id]').nth(rowIndex).locator('td[data-key="owner"]');
  await td.click({ position: { x: 4, y: 24 } });
  const panel = page.locator('.osel--cell .osel__panel');
  await expect(panel).toBeVisible();
  return { td, btn: page.locator('.osel--cell .osel__btn'), panel };
};

test.describe('Menú fijo del propietario en celda', () => {
  test('sigue anclado bajo su campo al hacer scroll y se cierra si la celda sale de la vista', async ({ page }) => {
    await page.goto('/tasks/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeGreaterThan(300);
    const { btn, panel } = await openOwnerCell(page);
    let b = await rect(btn);
    let p = await rect(panel);
    expect(p.y - b.bottom).toBe(4);
    expect(p.x).toBe(b.x);
    // scroll de la página: el campo sube y el menú con él
    await page.mouse.wheel(0, 160);
    await expect.poll(async () => (await rect(btn)).y).toBeLessThan(b.y - 100);
    await expect.poll(async () => { const bb = await rect(btn); const pp = await rect(panel); return pp.y - bb.bottom; }).toBe(4);
    b = await rect(btn); p = await rect(panel);
    expect(p.x).toBe(b.x);
    await expect(panel).toBeVisible();
    // scroll horizontal de la tabla: el menú sigue al campo también en x
    const moved = await page.locator('#table-wrap').evaluate((el) => { const before = el.scrollLeft; el.scrollLeft = 120; return el.scrollLeft - before; });
    if (moved > 0) {
      await expect.poll(async () => { const bb = await rect(btn); const pp = await rect(panel); return pp.x - bb.x; }).toBe(0);
      await page.locator('#table-wrap').evaluate((el) => { el.scrollLeft = 0; });
    }
    // la celda sale de la vista: el menú y la edición se cierran sin guardar
    await page.mouse.wheel(0, 2000);
    await expect(page.locator('.osel--cell')).toHaveCount(0);
    await expect(page.locator('#rows tr[data-id]').nth(2).locator('td[data-key="owner"]')).not.toHaveClass(/is-editing/);
  });

  test('el editor de celda y el menú ⋮ de la cabecera siguen a su ancla al hacer scroll', async ({ page }) => {
    await page.goto('/tasks/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    // editor de celda (.cellpop) de la 3.ª fila
    const td = page.locator('#rows tr[data-id]').nth(2).locator('td.cell--editable').filter({ hasNot: page.locator('[data-key="owner"]') }).first();
    await td.click({ position: { x: 4, y: 24 } });
    const pop = page.locator('#cellpop');
    await expect(pop).toBeVisible();
    const t0 = await rect(td); const p0 = await rect(pop);
    await page.mouse.wheel(0, 120);
    await expect.poll(async () => (await rect(td)).y).toBeLessThan(t0.y - 80);
    await expect.poll(async () => { const tt = await rect(td); const pp = await rect(pop); return (pp.y - tt.y) - (p0.y - t0.y); }).toBe(0);
    await page.mouse.wheel(0, 3000);
    await expect(pop).toBeHidden();
    // menú ⋮ de la cabecera
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    const more = page.locator('.th__more').first();
    await more.click();
    const menu = more.locator('xpath=..').locator('.menu__panel');
    await expect(menu).toBeVisible();
    // (en espera: si la página aún se desplaza al abrir, el menú se recoloca en el siguiente frame)
    await expect.poll(async () => { const mm = await rect(more); const nn = await rect(menu); return nn.y - mm.bottom; }).toBe(4);
    const m0 = await rect(more);
    await page.mouse.wheel(0, 100);
    await expect.poll(async () => (await rect(more)).y).toBeLessThan(m0.y - 60);
    await expect.poll(async () => { const mm = await rect(more); const nn = await rect(menu); return nn.y - mm.bottom; }).toBe(4);
    await page.mouse.wheel(0, 3000);
    await expect(menu).toBeHidden();
  });
});

test.describe('Palomita del catálogo en los selectores', () => {
  test('selector de propietario: la opción elegida lleva el icono «check» a 16px en --c-link', async ({ page }) => {
    await page.goto('/tasks/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await openOwnerCell(page);
    const on = page.locator('.osel--cell .osel__opt.is-selected');
    await expect(on).toHaveCount(1);
    const check = on.locator('.osel__check');
    await expect(check).toBeVisible();
    await expect(check.locator('svg')).toHaveCount(1);
    expect(await check.evaluate((el) => el.textContent.trim())).toBe('');
    expect(await rect(check.locator('svg'))).toMatchObject({ w: 16, h: 16 });
    await expect(check).toHaveCSS('color', LINK);
    await expect(check.locator('svg')).toHaveAttribute('stroke-width', '1.8');
    // las no elegidas no la muestran
    await expect(page.locator('.osel--cell .osel__opt:not(.is-selected) .osel__check').first()).toBeHidden();
  });

  test('selector de propiedad: la misma palomita del catálogo', async ({ page }) => {
    await page.goto('/contacts/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.locator('[data-action="advanced"]').first().click();
    const trigger = page.locator('.psel__btn').first();
    await trigger.click();
    await page.locator('.psel.is-open .psel__opt').first().click();
    await trigger.click();
    const on = page.locator('.psel.is-open .psel__opt.is-selected').first();
    await expect(on).toBeVisible();
    const check = on.locator('.psel__check');
    await expect(check.locator('svg')).toHaveCount(1);
    expect(await check.evaluate((el) => el.textContent.trim())).toBe('');
    expect(await rect(check.locator('svg'))).toMatchObject({ w: 16, h: 16 });
    await expect(check).toHaveCSS('color', LINK);
    expect(await page.evaluate(() => [...document.querySelectorAll('.psel__check, .osel__check')].filter((el) => el.textContent.includes('✓')).length)).toBe(0);
  });
});
