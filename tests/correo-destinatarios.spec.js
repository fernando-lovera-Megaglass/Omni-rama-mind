// Correo (pedido del usuario, 22-dic-2026): en el compositor abierto desde la ficha de un contacto, «Para» llega
// prellenado con el contacto como píldora y, al teclear, se abre un buscador flotante con hasta 8 sugerencias de
// contactos de toda la base (nombre + correo); Enter / clic crean la píldora, un correo libre también se admite,
// «Sin resultados» cuando nadie coincide, ↑ ↓ / Enter / Escape por teclado, Backspace con el campo vacío quita la
// última píldora, y CC / Cco funcionan igual. Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const openComposer = async (page) => {
  await page.goto('/contacts/record/?id=1');
  await expect(page.locator('h1:visible').first()).toBeVisible();
  await page.locator('.quick[data-action="email"]').click();
  const box = page.locator('#compose');
  await expect(box).toBeVisible();
  return box;
};
const chips = (page, field = 'to') => page.locator(`#cmp-${field}-chips .chip-to`);

test('«Para» prellenado con el contacto de la ficha, buscador con nombre y correo, píldoras y teclado', async ({ page }) => {
  await openComposer(page);
  // 1) El contacto de la ficha como primera píldora (nombre visible, correo en el tooltip) y se puede quitar.
  await expect(chips(page)).toHaveCount(1);
  await expect(chips(page).first()).toContainText('Ana Ruiz');
  await expect(chips(page).first()).toHaveAttribute('title', /Se enviará a: ana\.ruiz@/);
  // 2) Teclear abre el buscador flotante con sugerencias (nombre en primer plano, correo debajo), sin la ya elegida.
  const input = page.locator('#cmp-to');
  await input.fill('ru');
  const ac = page.locator('.snipac.recip-ac');
  await expect(ac).toBeVisible();
  expect(await ac.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
  const items = ac.locator('.recip-ac__item');
  const n = await items.count();
  expect(n).toBeGreaterThanOrEqual(2);
  expect(n).toBeLessThanOrEqual(8);
  await expect(items.first().locator('strong')).toBeVisible();
  await expect(items.first().locator('span')).toContainText('@');
  expect(await items.evaluateAll((els) => els.map((e) => e.textContent))).not.toContainEqual(expect.stringContaining('ana.ruiz@'));
  // Anclado bajo el campo.
  const i = await input.boundingBox(); const a = await ac.boundingBox();
  expect(Math.abs(a.y - (i.y + i.height + 2))).toBeLessThanOrEqual(2);
  // 3) ↓ + Enter elige la segunda sugerencia → píldora con su nombre; el campo queda vacío y el buscador cerrado.
  const second = await items.nth(1).locator('strong').textContent();
  await input.press('ArrowDown');
  await expect(items.nth(1)).toHaveClass(/is-active/);
  await input.press('Enter');
  await expect(ac).toBeHidden();
  await expect(chips(page)).toHaveCount(2);
  await expect(chips(page).nth(1)).toContainText(second.trim());
  await expect(page.locator('#cmp-to')).toHaveValue('');
  // 4) Clic en una sugerencia también crea la píldora.
  await page.locator('#cmp-to').fill('prieto');
  await expect(page.locator('.snipac.recip-ac .recip-ac__item').first()).toBeVisible();
  const third = await page.locator('.snipac.recip-ac .recip-ac__item').first().locator('strong').textContent();
  await page.locator('.snipac.recip-ac .recip-ac__item').first().click();
  await expect(chips(page)).toHaveCount(3);
  await expect(chips(page).nth(2)).toContainText(third.trim());
  // 5) Sin resultados: la nota; un correo libre se ofrece y Enter lo añade como píldora.
  await page.locator('#cmp-to').fill('zzzz');
  await expect(page.locator('.snipac.recip-ac .snipac__empty')).toContainText("Sin resultados para 'zzzz'");
  await expect(page.locator('.snipac.recip-ac .recip-ac__item')).toHaveCount(0);
  await page.locator('#cmp-to').fill('nuevo@ejemplo.com');
  await expect(page.locator('.snipac.recip-ac .recip-ac__free')).toContainText('Usar «nuevo@ejemplo.com» como correo');
  await page.locator('#cmp-to').press('Enter');
  await expect(chips(page)).toHaveCount(4);
  await expect(chips(page).nth(3)).toContainText('nuevo@ejemplo.com');
  // 6) Escape cierra el buscador sin tocar el compositor; Backspace con el campo vacío quita la última píldora.
  await page.locator('#cmp-to').fill('ru');
  await expect(page.locator('.snipac.recip-ac')).toBeVisible();
  await page.locator('#cmp-to').press('Escape');
  await expect(page.locator('.snipac.recip-ac')).toBeHidden();
  await expect(page.locator('#compose')).toBeVisible();
  await page.locator('#cmp-to').fill('');
  await page.locator('#cmp-to').press('Backspace');
  await expect(chips(page)).toHaveCount(3);
  // 7) La primera píldora (el contacto de la ficha) también se quita con su ×.
  await chips(page).first().locator('[data-rm]').click();
  await expect(chips(page)).toHaveCount(2);
  await expect(chips(page).first()).not.toContainText('Ana Ruiz');
});

test('CC y Cco: las mismas píldoras con buscador; al enviar van los correos y la cronología muestra los nombres', async ({ page }) => {
  await openComposer(page);
  await page.locator('[data-cm="cc"]').click();
  await expect(page.locator('#cmp-cc')).toBeVisible();
  await page.locator('#cmp-cc').fill('serrano');
  const ac = page.locator('.snipac.recip-ac');
  await expect(ac).toBeVisible();
  await expect(ac.locator('.recip-ac__item').first().locator('span')).toContainText('@');
  await ac.locator('.recip-ac__item').first().click();
  await expect(chips(page, 'cc')).toHaveCount(1);
  await expect(chips(page, 'cc').first()).toHaveAttribute('title', /Se enviará a: .+@/);
  await page.locator('[data-cm="bcc"]').click();
  await page.locator('#cmp-bcc').fill('oculto@ejemplo.com');
  await page.locator('#cmp-bcc').press(',');
  await expect(chips(page, 'bcc')).toHaveCount(1);
  await expect(chips(page, 'bcc').first()).toContainText('oculto@ejemplo.com');
  // Un correo que ya es destinatario («Para») no vuelve a sugerirse en CC.
  await page.locator('#cmp-cc').fill('ana.ruiz');
  await expect(page.locator('.snipac.recip-ac')).toBeVisible();
  expect(await page.locator('.snipac.recip-ac .recip-ac__item span').evaluateAll((els) => els.map((e) => e.textContent.trim()))).not.toContain('ana.ruiz@cristalesnorte.com');
  await page.locator('#cmp-cc').press('Escape');
  // Enviar (cuenta simulada): la cronología registra el correo con los nombres de los destinatarios.
  await page.locator('#cmp-subject').fill('Prueba de destinatarios');
  await page.locator('[data-cm="send"]').click();
  await expect(page.locator('#compose')).toBeHidden();
  await expect(page.locator('.tl .tl__item', { hasText: 'Prueba de destinatarios' }).first()).toBeVisible(); // tarjeta «Actividades recientes»
  // La cronología completa (pestaña Actividades): la entrada desplegada lleva los nombres de los destinatarios.
  await page.locator('.rtabs__tab', { hasText: 'Actividades' }).first().click();
  const entry = page.locator('#rec-timeline .tl__item', { hasText: 'Prueba de destinatarios' }).first();
  await expect(entry).toBeVisible();
  await entry.locator('.tl__head').click();
  await expect(entry.locator('.tl__text')).toContainText(/a Ana Ruiz/);
});
