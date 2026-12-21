// user-quitar-mas-y-punto-rojo (pedido del usuario, 21-dic-2026): la barra de vistas de las listas (y de Llamadas) ya
// no lleva el botón «+» de crear vista, y la entrada «Bandeja de entrada» del menú lateral (y el icono de CRM del
// riel) ya no llevan el badge rojo de no leídos, en claro y oscuro. Las vistas se siguen creando desde «Todas las
// vistas» y desde el engrane («Guardar como nueva vista»); el «+» de la cabecera de la tabla (añadir columna) sigue;
// la bandeja conserva sus no leídos. Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const LISTS = ['contacts', 'companies', 'deals', 'tickets', 'tasks'];

for (const theme of ['light', 'dark']) {
  test.describe(`Sin «+» en la barra de vistas ni punto rojo en Bandeja (tema ${theme})`, () => {
    test.beforeEach(async ({ page }) => { await page.addInitScript((t) => { localStorage.setItem('omni:theme', t); }, theme); });

    test('las cinco listas y Llamadas: sin «+» en la barra de vistas; «Todas las vistas» y el «+» de añadir columna siguen; crear vista desde el engrane', async ({ page }) => {
      for (const type of LISTS) {
        await page.goto(`/${type}/`);
        await expect(page.locator('#rows tr[data-id]').nth(1)).toBeVisible();
        await expect(page.locator('.views__add, .views__addwrap, .views__add--icon')).toHaveCount(0);
        await expect(page.locator('.views__all')).toBeVisible();
        await expect(page.locator('.table__add-btn .ico--plus')).toHaveCount(1);
        // Una sola fila: las pestañas visibles y «Todas las vistas» comparten la línea base.
        const geo = await page.evaluate(() => {
          const bottom = (el) => Math.round(el.getBoundingClientRect().bottom);
          const vis = [...document.querySelectorAll('#view-tabs .views__tabwrap')].filter((t) => !t.hidden);
          const b = [...vis.map(bottom), bottom(document.querySelector('.views__all'))];
          return { spread: Math.max(...b) - Math.min(...b), barH: Math.round(document.querySelector('#views-bar').getBoundingClientRect().height) };
        });
        expect(geo.spread).toBeLessThanOrEqual(4);
        expect(geo.barH).toBeLessThanOrEqual(50);
      }
      // Crear vista sigue disponible: «Todas las vistas» (Crear vista) y el engrane («Guardar como nueva vista»).
      await page.goto('/contacts/');
      await expect(page.locator('#rows tr[data-id]').nth(1)).toBeVisible();
      await page.locator('.menu:has(#vsettings-menu) > button').click();
      await page.locator('#vsettings-menu [data-action="view-saveas"]').click();
      await expect(page.locator('#view-dialog')).toHaveClass(/is-open/);
      await page.keyboard.press('Escape');
      await expect(page.locator('#view-dialog')).not.toHaveClass(/is-open/);
      await page.locator('[data-action="allviews"]').click();
      await expect(page.locator('#allviews-drawer')).toHaveClass(/is-open/);
      await expect(page.locator('#allviews-drawer [data-action="view-create"]')).toBeVisible();
      await page.keyboard.press('Escape');
      // Llamadas: su barra tampoco lleva «+»; una vista nueva nace con «Duplicar» del menú de la vista.
      await page.goto('/calls/');
      await expect(page.locator('.calls__viewsbar')).toBeVisible();
      await expect(page.locator('.calls__viewsbar .views__add, [data-calls-view="add"]')).toHaveCount(0);
      await expect(page.locator('[data-calls-view="clone"]')).toHaveCount(1);
    });

    test('menú lateral: «Bandeja de entrada» y el icono de CRM del riel sin badge rojo; la bandeja conserva sus no leídos', async ({ page }) => {
      await page.goto('/contacts/');
      await expect(page.locator('#rows tr[data-id]').nth(1)).toBeVisible();
      await page.waitForTimeout(500); // margen para cualquier pintado diferido del contador
      await expect(page.locator('[data-nav-badge], .sidenav__badge, .sidenav__railbadge')).toHaveCount(0);
      await page.locator('.sidenav__item[href$="contacts/"]').hover();
      const entry = page.locator('.sidenav__fly:visible .sidenav__sub', { hasText: 'Bandeja de entrada' }).first();
      await expect(entry).toBeVisible();
      await expect(entry.locator('.sidenav__badge, [data-nav-badge]')).toHaveCount(0);
      expect(/^Bandeja de entrada\b/.test((await entry.textContent()).trim())).toBe(true);
      expect(/\d/.test(await entry.textContent())).toBe(false); // sin contador
      await page.goto('/inbox/');
      await expect(page.locator('.inbox__item.is-unread').first()).toBeVisible();
      await expect(page.locator('[data-nav-badge], .sidenav__badge, .sidenav__railbadge')).toHaveCount(0);
    });
  });
}
