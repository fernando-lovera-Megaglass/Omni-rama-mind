// Botón de opción (radio) del sistema (tarea user-radio-crear-vista, aprobada por el usuario 3-dic-2026; DESIGN.md §2):
// en el cajón «Crear vista» de las listas, los radios de «Compartir con» miden 16 × 16 (ya no heredan los 40px de
// .field input) con el punto del color de enlace, siguen eligiéndose y el cajón sigue creando la vista; las casillas
// de «es cualquiera de» del panel de filtros avanzados tampoco se deforman (.advc input). Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: Math.round(r.width), h: Math.round(r.height), accent: cs.accentColor }; });
const LINK = 'rgb(0, 97, 98)'; // --c-link

for (const type of ['contacts', 'companies', 'deals']) {
  test(`«Crear vista» de ${type}: radios de 16px con el color de enlace, se eligen y la vista se crea`, async ({ page }) => {
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.locator('[data-action="view-create"]').first().evaluate((b) => b.click());
    const dlg = page.locator('#view-dialog');
    await expect(dlg).toHaveClass(/is-open/);
    const radios = dlg.locator('#view-share input[type="radio"]');
    await expect(radios).toHaveCount(3);
    for (let i = 0; i < 3; i += 1) expect(await box(radios.nth(i)), `radio ${i}`).toEqual({ w: 16, h: 16, accent: LINK });
    await expect(radios.nth(0)).toBeChecked(); // «Privada»
    // ningún radio ni casilla del cajón queda con la altura de los campos de texto
    expect(await dlg.locator('.field input[type="radio"], .field input[type="checkbox"]').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)).filter((h) => h > 24))).toEqual([]);
    // el campo de texto sí mide 40
    expect((await box(dlg.locator('input[name="name"]'))).h).toBe(40);
    // elegir «Mi equipo» pulsando su etiqueta
    await dlg.locator('#view-share label.radio').nth(1).click();
    await expect(radios.nth(1)).toBeChecked();
    await expect(dlg.locator('#view-share label.radio').nth(1)).toHaveCSS('border-color', LINK);
    // y la vista se crea
    const name = `Vista radio ${type}`;
    await dlg.locator('input[name="name"]').fill(name);
    await dlg.locator('#view-dialog-ok').click();
    await expect(dlg).not.toHaveClass(/is-open/);
    await expect(page.locator('.views__tab', { hasText: name }).first()).toBeVisible();
  });
}

test('panel «Todos los filtros» de Contactos: las casillas de «es cualquiera de» no se deforman', async ({ page }) => {
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
  await page.locator('#adv-drawer .advc [data-k="key"]').first().selectOption('pais');
  await page.locator('#adv-drawer .advc .vsel__btn').first().click(); // el selector de valores flota (21-dic-2026)
  const boxes = page.locator('#adv-drawer .advc [data-multi]');
  await boxes.first().waitFor({ state: 'visible' });
  const sizes = await boxes.evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  expect(sizes.length).toBeGreaterThan(0);
  for (const [w, h] of sizes) { expect(Math.abs(w - h)).toBeLessThanOrEqual(2); expect(h).toBeLessThanOrEqual(24); }
  // los campos de texto de la condición siguen a 36
  await page.locator('#adv-drawer .advc [data-k="key"]').first().selectOption('phone');
  const txt = page.locator('#adv-drawer .advc input[data-k="value"]').first();
  await txt.waitFor({ state: 'visible' });
  expect((await box(txt)).h).toBe(36);
});
