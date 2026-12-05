// Propietario editado sobre la misma celda de la lista (tarea user-propietario-celda-inline, pedido por el usuario
// 4-dic-2026): al hacer clic en la celda Propietario de Contactos, la propia celda se convierte en el selector de
// propietario (.osel con borde, DESIGN.md «Selector de propietario») con el menú abierto bajo ella — sin el panel
// flotante .cellpop, sin título ni Guardar/Cancelar —; elegir una persona guarda al instante (celda y cronología del
// registro), Esc o un clic fuera cancela sin guardar; las demás propiedades conservan el editor de celda.
// Modo demo, 1440 y 1280, sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const TAG_NEW = 'rgb(229, 245, 248)'; // --c-tag-new
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; });
const ownerOf = (td) => td.evaluate((el) => (el.querySelector('.owner__name') || el).textContent.replace(/\s*✎$/, '').trim());

test('Contactos: la celda Propietario edita sobre sí misma, guarda al elegir y Esc cancela', async ({ page }) => {
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  const tr = page.locator('#rows tr[data-id]').first();
  const id = await tr.getAttribute('data-id');
  const td = tr.locator('td[data-key="owner"]');
  const before = await ownerOf(td);
  await td.click();
  // el selector vive dentro de la celda, con el menú ya abierto; nada de panel flotante
  const osel = td.locator('.osel');
  await expect(osel).toHaveClass(/osel--cell/);
  await expect(page.locator('#cellpop')).toBeHidden();
  await expect(page.getByText('Editar Propietario del contacto')).toHaveCount(0);
  const btn = osel.locator('.osel__btn');
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(btn).toHaveCSS('border-top-width', '1px');
  await expect(btn).toHaveCSS('border-top-color', 'rgb(0, 97, 98)'); // --c-link abierto
  expect((await box(btn)).h).toBe(40);
  expect((await box(td)).h).toBe(48);
  const panel = osel.locator('.osel__panel');
  await expect(panel).toBeVisible();
  const b = await box(btn);
  const p = await box(panel);
  expect(Math.abs(p.y - (b.bottom + 4))).toBeLessThanOrEqual(1);
  expect(Math.abs(p.x - b.x)).toBeLessThanOrEqual(1);
  expect(p.w).toBeGreaterThanOrEqual(240);
  await expect(panel.locator('.osel__opt').first()).toContainText('Sin asignar');
  const selected = panel.locator('.osel__opt.is-selected');
  await expect(selected).toHaveCount(1);
  await expect(selected).toContainText(before);
  await expect(selected).toHaveCSS('background-color', TAG_NEW);
  await expect(osel.locator('.osel__search')).toHaveCount(0); // 5 personas: sin buscador
  // elegir otra persona guarda al instante y la celda vuelve a reposo con el propietario nuevo
  const other = (await panel.locator('.osel__opt').allTextContents()).map((t) => t.trim()).find((t) => !t.includes(before) && !/Sin asignar/.test(t));
  const otherName = other.replace(/^[A-ZÁÉÍÓÚ]{1,2}/, '').replace(/✓$/, '').trim();
  await panel.locator('.osel__opt', { hasText: otherName }).first().click();
  await expect(page.locator('#toast')).toHaveText('"Propietario del contacto" actualizado');
  const tdAfter = page.locator(`#rows tr[data-id="${id}"] td[data-key="owner"]`);
  await expect(tdAfter.locator('.osel')).toHaveCount(0);
  expect(await ownerOf(tdAfter)).toBe(otherName);
  await expect(tdAfter.locator('.owner .avatar')).toBeVisible();
  // Esc cancela sin guardar
  await tdAfter.click();
  await expect(tdAfter.locator('.osel__panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator(`#rows tr[data-id="${id}"] td[data-key="owner"] .osel`)).toHaveCount(0);
  expect(await ownerOf(page.locator(`#rows tr[data-id="${id}"] td[data-key="owner"]`))).toBe(otherName);
  // clic fuera cancela sin guardar
  await page.locator(`#rows tr[data-id="${id}"] td[data-key="owner"]`).click();
  await expect(page.locator(`#rows tr[data-id="${id}"] td[data-key="owner"] .osel__panel`)).toBeVisible();
  await page.locator('#total-pill').click(); // un sitio neutro (el título es un disparador de menú)
  await expect(page.locator(`#rows tr[data-id="${id}"] td[data-key="owner"] .osel`)).toHaveCount(0);
  // la cronología del registro tiene la actividad
  await page.goto(`/contacts/record/?id=${id}`);
  await expect(page.locator('h1#rec-name')).toBeVisible();
  await page.locator('[data-tab="activity"]').click();
  await expect(page.locator('#rec-timeline .tl__item', { hasText: 'Propiedad "Propietario del contacto" actualizada' }).first()).toBeVisible();
});

test('Contactos: las demás propiedades conservan el editor de celda flotante', async ({ page }) => {
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  const td = page.locator('#rows tr[data-id]').first().locator('td[data-key="phone"].cell--editable');
  await expect(td).toHaveCount(1);
  await td.click({ position: { x: 4, y: 24 } }); // en el relleno de la celda, fuera del enlace tel:
  await expect(page.locator('#cellpop')).toBeVisible();
  await expect(page.locator('#cellpop-title')).toContainText('Editar');
  await expect(td.locator('.osel')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#cellpop')).toBeHidden();
});
