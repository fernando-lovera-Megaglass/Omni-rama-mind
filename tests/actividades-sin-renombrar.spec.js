// Editor de diseño del registro: las pestañas FIJAS no se renombran ni se eliminan (tarea
// user-actividades-sin-renombrar, aprobada por el usuario 30-nov-2026; DESIGN.md §2 fila «Editor de diseño del
// registro»): el menú ▾ de «Actividades» (y de las demás fijas: Descripción, Información avanzada) no ofrece
// «Cambiar nombre» ni «Eliminar pestaña», solo la nota «Pestaña fija»; «Información destacada» (no fija, pero no
// eliminable) sigue ofreciendo «Cambiar nombre»; las pestañas creadas ofrecen las dos acciones.
// Modo demo, 1440 y 1280 (proyectos de playwright.config.js).
import { test, expect } from './fixtures.js';

const open = async (page) => {
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
};
// La pestaña puede estar plegada en «Más» (a 1280): se trae a la vista.
const show = async (page, id) => {
  const t = page.locator(`.ltab[data-tab="${id}"]`);
  if (await t.evaluate((el) => el.hidden)) {
    await page.locator('.ltabs__more > button').click();
    await page.locator(`.ltabs__more [data-tab="${id}"]`).click();
  }
  await expect(page.locator(`.ltab[data-tab="${id}"]`)).toBeVisible();
};

test('las pestañas fijas solo muestran la nota «Pestaña fija»; las demás conservan sus acciones', async ({ page }) => {
  await open(page);
  for (const id of ['activity', 'description', 'advanced']) {
    await show(page, id);
    const t = page.locator(`.ltab[data-tab="${id}"]`);
    await t.locator('.ltab__caret').click();
    await expect(t.locator('.ltab__menu')).toHaveClass(/is-open/);
    await expect(t.locator('.menu__item')).toHaveCount(0);
    await expect(t.locator('[data-lc="rename-tab"]')).toHaveCount(0);
    await expect(t.locator('[data-lc="remove-tab"]')).toHaveCount(0);
    await expect(t.locator('.menu__note')).toContainText('Pestaña fija');
    await page.keyboard.press('Escape');
  }
  // «Información destacada»: no es fija (sus tarjetas se diseñan), solo no se elimina
  await show(page, 'overview');
  const ov = page.locator('.ltab[data-tab="overview"]');
  await ov.locator('.ltab__caret').click();
  await expect(ov.locator('.menu__item')).toHaveText(['Cambiar nombre']);
  await page.keyboard.press('Escape');
  // una pestaña creada ofrece cambiar el nombre y eliminar
  await page.locator('[data-lc="add-tab"]').click();
  await page.locator('#l-prompt').fill('Pruebas');
  await page.locator('#l-ok').click();
  const nueva = page.locator('.ltab.is-active');
  await expect(nueva.locator('.rtabs__tab')).toHaveText('Pruebas');
  await nueva.locator('.ltab__caret').click();
  await expect(nueva.locator('.menu__item')).toHaveText(['Cambiar nombre', 'Eliminar pestaña']);
  await page.keyboard.press('Escape');
  // el aviso de contenido fijo de «Actividades» ya no promete cambiar el nombre
  await show(page, 'activity');
  await page.locator('.ltab[data-tab="activity"] .rtabs__tab').click();
  await expect(page.locator('.lfixed')).toBeVisible();
  await expect(page.locator('.lfixed')).not.toContainText('cambiarle el nombre');
  await expect(page.locator('.lfixed')).toContainText('Pestaña fija');
});
