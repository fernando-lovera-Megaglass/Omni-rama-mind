// Desplegables de valor estilo HubSpot (pedido del usuario 22-dic-2026, luz verde 29-dic; user-select-valor-buscador):
// al editar un valor desplegable no se abre la lista nativa sino una tarjeta flotante anclada al campo, con el
// buscador siempre visible arriba, las opciones debajo y la palomita del catálogo en la elegida. El <select> sigue
// siendo la fuente de verdad (valor, change, formularios). Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const card = (page) => page.locator('.dsel__panel');
// Anclada 4px bajo el campo (o 4px por encima cuando abajo no cabe), con el borde izquierdo del campo y al menos su ancho.
// Solo se desplaza a la IZQUIERDA lo justo para no salirse de la ventana (columnas pegadas al borde derecho).
const anchored = async (page, sel) => {
  const s = await sel.boundingBox();
  const c = await card(page).boundingBox();
  expect(await card(page).evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
  const below = Math.abs(c.y - (s.y + s.height + 4));
  const above = Math.abs(c.y + c.height - (s.y - 4));
  expect(Math.min(below, above)).toBeLessThanOrEqual(2);
  const vw = await page.evaluate(() => window.innerWidth);
  expect(c.x).toBeLessThanOrEqual(s.x + 2); // nunca se abre a la derecha del campo
  expect(c.x).toBeGreaterThanOrEqual(7);
  expect(c.x + c.width).toBeLessThanOrEqual(vw - 6); // dentro de la ventana
  expect(c.width).toBeGreaterThanOrEqual(Math.min(220, s.width) - 1);
};
const optionLabels = (sel) => sel.evaluate((el) => [...el.options].filter((o) => !o.disabled && !o.hidden).map((o) => o.textContent.trim()));

// Editor de celda desplegable (pedido del usuario, 29-dic-2026, como HubSpot): al hacer clic en la celda el campo
// ocupa el lugar de la propia celda y la tarjeta con buscador se abre AL MOMENTO bajo él, sobre la misma columna;
// elegir una opción guarda y cierra todo, y Escape o un clic fuera sin elegir cancela sin guardar.
test('editor de celda de la lista: la tarjeta abre sobre la misma columna, con buscador, palomita, filtro, teclado, Escape y clic fuera', async ({ page }) => {
  await page.goto('/contacts/');
  const tr = page.locator('#rows tr[data-id]').first();
  await tr.waitFor({ state: 'visible' });
  const tdStatus = () => tr.locator('td[data-key="status"]');
  await tdStatus().click();
  const pop = page.locator('#cellpop');
  await expect(pop).toBeVisible();
  await expect(pop).toHaveClass(/cellpop--inline/);
  const sel = pop.locator('#cp-value');
  expect(await sel.evaluate((el) => el.tagName)).toBe('SELECT');
  // 1) La tarjeta sale al momento, sin otro clic: el campo va sobre la misma columna (su borde izquierdo es el de
  //    la celda) y la tarjeta cuelga bajo él, con el buscador enfocado y todas las opciones.
  await expect(card(page)).toBeVisible();
  const tdBox = await tdStatus().boundingBox();
  const selBox = await sel.boundingBox();
  expect(Math.abs(selBox.x - tdBox.x)).toBeLessThanOrEqual(12); // sobre la misma columna
  await anchored(page, sel);
  await expect(card(page).locator('.dsel__search input')).toBeFocused();
  await expect(sel).toHaveClass(/is-dsel-open/);
  const labels = await optionLabels(sel);
  await expect(card(page).locator('.dsel__opt')).toHaveCount(labels.length);
  expect(await card(page).locator('.dsel__opt').allTextContents()).toEqual(labels);
  // 2) La opción elegida lleva la palomita del catálogo (svg) y el fondo de seleccionada.
  const chosen = card(page).locator('.dsel__opt.is-selected');
  await expect(chosen).toHaveCount(1);
  await expect(chosen.locator('.dsel__check svg')).toHaveCount(1);
  expect(await chosen.textContent()).toBe(await sel.evaluate((el) => el.selectedOptions[0].textContent.trim()));
  // 3) El buscador filtra (sin acentos ni mayúsculas) y Enter elige la resaltada: guarda al momento y la celda
  //    queda con el valor nuevo (el editor se cierra solo, como HubSpot).
  await card(page).locator('.dsel__search input').fill('CONECT');
  await expect(card(page).locator('.dsel__opt')).toHaveCount(1);
  await expect(card(page).locator('.dsel__opt')).toHaveText('Conectado');
  await page.keyboard.press('Enter');
  await expect(card(page)).toBeHidden();
  await expect(pop).toBeHidden();
  await expect(tdStatus()).toContainText('Conectado');
  // 4) Teclado: la tarjeta vuelve a abrir al hacer clic en la celda, ↓ mueve el resaltado y Enter elige y guarda.
  await tdStatus().click();
  await expect(card(page)).toBeVisible();
  await expect(card(page).locator('.dsel__opt.is-active')).toHaveText('Conectado');
  await page.keyboard.press('ArrowDown');
  const next = (await card(page).locator('.dsel__opt.is-active').textContent()).trim();
  expect(next).not.toBe('Conectado');
  await page.keyboard.press('Enter');
  await expect(card(page)).toBeHidden();
  await expect(pop).toBeHidden();
  await expect(tdStatus()).toContainText(next);
  // 5) Escape sin elegir cancela sin guardar (tarjeta y editor se cierran); clic fuera hace lo mismo.
  const kept = (await tdStatus().textContent()).trim();
  await tdStatus().click();
  await expect(card(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
  await expect(pop).toBeHidden();
  await expect(tdStatus()).toContainText(kept);
  await tdStatus().click();
  await expect(card(page)).toBeVisible();
  await page.mouse.click(8, 300);
  await expect(card(page)).toBeHidden();
  await expect(pop).toBeHidden();
  await expect(tdStatus()).toContainText(kept);
});

test('ficha: el editor de una propiedad desplegable abre la tarjeta y guardar aplica el valor elegido', async ({ page }) => {
  await page.goto('/contacts/record/?id=1');
  await expect(page.locator('h1#rec-name')).toBeVisible();
  const row = page.locator('#rec-props .props__row[data-key="status"]');
  await row.locator('.props__edit').click();
  const sel = row.locator('.props__form select[data-edit="status"]');
  await expect(sel).toBeVisible();
  await sel.click();
  await expect(card(page)).toBeVisible();
  await anchored(page, sel);
  // Elegir con el ratón: el select cambia, el formulario sigue abierto (el foco vuelve al campo) y Guardar aplica.
  const other = card(page).locator('.dsel__opt:not(.is-selected)').first();
  const label = (await other.textContent()).trim();
  await other.click();
  await expect(card(page)).toBeHidden();
  expect(await sel.evaluate((el) => el.selectedOptions[0].textContent.trim())).toBe(label);
  await expect(row.locator('.props__form')).toBeVisible();
  await row.locator('.props__form button[type="submit"]').click();
  await expect(row.locator('.props__form')).toHaveCount(0);
  await expect(row.locator('dd')).toContainText(label);
});

test('crear negocio: los selects del panel lateral (con transform) abren la tarjeta bien anclada; Escape cierra solo la tarjeta', async ({ page }) => {
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.locator('button[data-action="create"]').click();
  await expect(page.locator('#cd-form')).toBeVisible();
  const sel = page.locator('#cd-form select[name="pipeline"]');
  await sel.click();
  await expect(card(page)).toBeVisible();
  await anchored(page, sel);
  const chosen = await card(page).locator('.dsel__opt.is-selected').textContent();
  expect(chosen.trim()).toBe(await sel.evaluate((el) => el.selectedOptions[0].textContent.trim()));
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
  await expect(page.locator('#cd-form')).toBeVisible();
  // Elegir otro pipeline recarga las etapas, como antes (el change del select sigue llegando al formulario).
  await sel.click();
  const other = card(page).locator('.dsel__opt:not(.is-selected)').first();
  if (await other.count()) {
    const label = (await other.textContent()).trim();
    await other.click();
    await expect(sel).toHaveValue(label);
    expect(await page.locator('#cd-form select[name="stage"] option').count()).toBeGreaterThan(0);
  } else await page.keyboard.press('Escape');
});

test('tarjeta de etapa de lead y Configuración: también abren la tarjeta y guardan por el select', async ({ page }) => {
  await page.goto('/contacts/record/?id=1');
  await expect(page.locator('h1#rec-name')).toBeVisible();
  if (!(await page.locator('.record__right .card').first().isVisible().catch(() => false))) await page.locator('.record__right .record__colbar button').first().click();
  const lead = page.locator('#lead-box select[data-lead="lead_stage"]');
  await expect(lead).toBeVisible();
  await lead.click();
  await expect(card(page)).toBeVisible();
  await anchored(page, lead);
  await card(page).locator('.dsel__search input').fill('conect');
  await page.keyboard.press('Enter');
  await expect(lead).toHaveValue('Conectado');
  await page.reload();
  await expect(page.locator('h1#rec-name')).toBeVisible();
  await expect(page.locator('#lead-box select[data-lead="lead_stage"]')).toHaveValue('Conectado');
  // Configuración › Preferencias: el selector de idioma.
  await page.goto('/settings/#prefs-general');
  const lang = page.locator('#pf-lang');
  await expect(lang).toBeVisible();
  await lang.click();
  await expect(card(page)).toBeVisible();
  await anchored(page, lang);
  await expect(card(page).locator('.dsel__opt')).toHaveCount(await lang.locator('option').count());
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
});
