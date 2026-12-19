// user-zebra-hover (pedido del usuario, 19-dic-2026): con «Vista en zebra» activada, la franja se distingue también
// bajo el cursor: la fila sin franja usa el hover normal (--c-row-hover) y la fila con franja un escalón más abajo
// que la franja (--c-zebra-hover), en tema claro y oscuro; la primera columna fija hereda el fondo de la fila; la
// fila en vista previa y la seleccionada siguen ganando al hover. Las bases visuales no cambian: la zebra viene
// apagada por defecto. Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const LISTS = ['contacts', 'companies', 'deals', 'tickets', 'tasks'];
// Los tokens (DESIGN.md §1, con el ajuste aprobado el 19-dic-2026, 59085d0: la fila sin franja usa --c-zebra-row-hover
// = --c-soft y la franja con hover --c-zebra-hover = --c-soft-2): claro --c-head / #eaf0f6 / #e6ebf0; oscuro velo 4 % /
// #2a3542 / #2e3947.
const T = {
  light: { franja: 'rgb(245, 248, 250)', hover: 'rgb(234, 240, 246)', franjaHover: 'rgb(230, 235, 240)', previa: 'rgb(245, 248, 250)' },
  dark: { franja: 'rgba(255, 255, 255, 0.04)', hover: 'rgb(42, 53, 66)', franjaHover: 'rgb(46, 57, 71)', previa: 'rgb(35, 45, 56)' },
};
const bg = (loc) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);
const openGear = async (page, action) => {
  await page.locator('.menu:has(#vsettings-menu) > button').click();
  await page.locator(`#vsettings-menu [data-action="${action}"]`).click();
  await page.waitForTimeout(200);
};
const openList = async (page, type) => {
  await page.goto(`/${type}/`);
  await expect(page.locator('#rows tr[data-id]').nth(3)).toBeVisible();
  await openGear(page, 'toggle-zebra');
  await expect(page.locator('#table')).toHaveClass(/table--zebra/);
};

for (const theme of ['light', 'dark']) {
  test.describe(`Vista en zebra con hover (tema ${theme})`, () => {
    test.beforeEach(async ({ page }) => { await page.addInitScript((t) => { localStorage.setItem('omni:theme', t); }, theme); });

    test('en las cinco listas la fila con franja bajo el cursor es un escalón más oscura que la franja y distinta del hover de las filas sin franja', async ({ page }) => {
      const t = T[theme];
      for (const type of LISTS) {
        await openList(page, type);
        const rows = page.locator('#rows tr[data-id]');
        await page.mouse.move(2, 2);
        expect(await bg(rows.nth(0)), `${type}: fila sin franja en reposo`).toBe('rgba(0, 0, 0, 0)');
        expect(await bg(rows.nth(1)), `${type}: franja`).toBe(t.franja);
        await rows.nth(1).locator('td').nth(1).hover();
        expect(await bg(rows.nth(1)), `${type}: franja con hover`).toBe(t.franjaHover);
        expect(await bg(rows.nth(0)), `${type}: la fila vecina sin franja no cambia`).toBe('rgba(0, 0, 0, 0)');
        await rows.nth(0).locator('td').nth(1).hover();
        expect(await bg(rows.nth(0)), `${type}: fila sin franja con hover`).toBe(t.hover);
        expect(await bg(rows.nth(1)), `${type}: la franja vecina vuelve a su tono`).toBe(t.franja);
        // Tres tonos distintos: franja, franja con hover y hover sin franja.
        expect(new Set([t.franja, t.franjaHover, t.hover]).size).toBe(3);
      }
    });

    test('la primera columna fija hereda el fondo de la fila (franja, franja con hover y hover sin franja); vista previa y selección siguen ganando', async ({ page }) => {
      const t = T[theme];
      await openList(page, 'contacts');
      await openGear(page, 'toggle-freeze');
      await expect(page.locator('#table')).toHaveClass(/table--frozen/);
      await expect(page.locator('#table-wrap')).toHaveClass(/is-overflowing/);
      const rows = page.locator('#rows tr[data-id]');
      const first = (i) => rows.nth(i).locator('td.table__check');
      expect(await first(1).evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
      await page.mouse.move(2, 2);
      expect(await bg(first(1)), 'celda fija de la franja').toBe(t.franja);
      await rows.nth(1).locator('td').nth(2).hover();
      expect(await bg(first(1)), 'celda fija de la franja con hover').toBe(t.franjaHover);
      await rows.nth(0).locator('td').nth(2).hover();
      expect(await bg(first(0)), 'celda fija de la fila sin franja con hover').toBe(t.hover);
      // Vista previa de una fila con franja: sus celdas llevan --c-head aunque esté bajo el cursor.
      await rows.nth(1).hover();
      await rows.nth(1).locator('.preview-btn').click();
      await expect(rows.nth(1)).toHaveClass(/is-previewing/);
      await rows.nth(1).locator('td').nth(2).hover();
      expect(await bg(rows.nth(1).locator('td').nth(2)), 'vista previa gana al hover').toBe(t.previa);
      await page.keyboard.press('Escape');
      // Selección de una fila con franja: --c-tag-new (y --c-teal-soft con hover), como hasta ahora.
      await rows.nth(3).locator('td.table__check input').check();
      await expect(rows.nth(3)).toHaveClass(/is-selected/);
      await page.mouse.move(2, 2);
      expect(await bg(rows.nth(3).locator('td').nth(2))).toBe(theme === 'light' ? 'rgb(229, 245, 248)' : 'rgb(29, 58, 64)');
    });
  });
}
