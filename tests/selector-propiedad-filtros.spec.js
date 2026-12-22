// Selector de propiedad de los filtros (.psel, src/property-select.js; DESIGN.md §2 «Selector de propiedad (filtros)»,
// pedido por el usuario 3-dic-2026): en cada fila de condición del cajón «Todos los filtros» (propiedad propia, de
// registro asociado) y en «+ Agregar filtro» de Negocios, y en el editor de segmentos, un botón real de 36px con el
// icono de tipo abre un menú anclado con buscador siempre arriba, categorías, iconos de tipo en --c-link, la elegida
// marcada; escribir filtra, Enter elige la primera, Esc cierra; el <select> nativo oculto sigue siendo la fuente de
// verdad. El editor de columnas lleva el mismo icono de tipo. Modo demo, 1440 y 1280, sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const LINK = 'rgb(0, 97, 98)'; // --c-link
const TAG_NEW = 'rgb(229, 245, 248)'; // --c-tag-new
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; });

const openFilters = async (page) => {
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
  await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
  return page.locator('#adv-drawer .advc').first();
};
const expectMenu = async (psel) => {
  const btn = psel.locator('.psel__btn, button[aria-haspopup="listbox"]').first();
  const panel = psel.locator('.psel__panel');
  await expect(panel).toBeVisible();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  const b = await box(btn);
  const p = await box(panel);
  // anclado 4px bajo el trigger o, dentro del panel con scroll y sin sitio debajo, 4px encima (flota sobre el panel, 21-dic-2026)
  expect(Math.min(Math.abs(p.y - (b.bottom + 4)), Math.abs(p.bottom - (b.y - 4)))).toBeLessThanOrEqual(1);
  expect(Math.abs(p.x - b.x)).toBeLessThanOrEqual(1);
  expect(p.w).toBeGreaterThanOrEqual(260);
  expect(p.h).toBeLessThanOrEqual(340);
  await expect(panel).toHaveCSS('border-radius', '8px');
  const search = panel.locator('.psel__search input');
  await expect(search).toBeVisible();
  await expect(search).toHaveAttribute('placeholder', 'Buscar propiedades…');
  await expect(search).toBeFocused();
  expect(await panel.locator('.psel__cat').count()).toBeGreaterThanOrEqual(2);
  const opt = panel.locator('.psel__opt').first();
  expect((await box(opt)).h).toBe(36);
  const ico = opt.locator('.psel__ico svg');
  expect(await box(ico)).toMatchObject({ w: 16, h: 16 });
  await expect(opt.locator('.psel__ico')).toHaveCSS('color', LINK);
  return panel;
};

test('Negocios › Todos los filtros: la fila de condición abre el selector con buscador e iconos y elige con Enter', async ({ page }) => {
  const row = await openFilters(page);
  const psel = row.locator('.psel');
  const btn = psel.locator('.psel__btn');
  // trigger de 36px con borde --c-border, placeholder «Propiedad…»; el select nativo sigue debajo como fuente de verdad
  await expect(btn).toHaveAttribute('aria-haspopup', 'listbox');
  expect((await box(btn)).h).toBe(36);
  await expect(btn).toHaveCSS('border-top-color', 'rgb(223, 227, 235)');
  await expect(btn).toContainText('Propiedad…');
  await expect(row.locator('select[data-k="key"]')).toHaveValue('');
  expect(await row.locator('select[data-k="key"] option').count()).toBeGreaterThan(70);
  await btn.click();
  const panel = await expectMenu(psel);
  await expect(btn).toHaveCSS('border-top-color', LINK);
  // escribir filtra por etiqueta y por clave; Enter elige la primera coincidencia
  await panel.locator('.psel__search input').fill('impor');
  const found = panel.locator('.psel__opt');
  await expect(found.first()).toHaveAttribute('data-value', 'amount');
  await panel.locator('.psel__search input').press('Enter');
  const row2 = page.locator('#adv-drawer .advc').first();
  await expect(row2.locator('select[data-k="key"]')).toHaveValue('amount');
  await expect(row2.locator('.psel__btn')).toContainText('Importe');
  expect(await box(row2.locator('.psel__btn .psel__ico svg'))).toMatchObject({ w: 15, h: 15 });
  await expect(row2.locator('select[data-k="op"]')).toBeEnabled();
  await expect(row2.locator('[data-k="value"]')).toHaveAttribute('type', 'number');
  // reabrir: la elegida con fondo --c-tag-new, 600 y ✓; «sin resultados» honesto; Esc cierra
  await row2.locator('.psel__btn').click();
  const panel2 = row2.locator('.psel__panel');
  await expect(panel2).toBeVisible();
  const chosen = panel2.locator('.psel__opt.is-selected');
  await expect(chosen).toHaveCount(1);
  await expect(chosen).toHaveAttribute('data-value', 'amount');
  await expect(chosen).toHaveCSS('background-color', TAG_NEW);
  await expect(chosen).toHaveCSS('font-weight', '600');
  await expect(chosen.locator('.psel__check')).toBeVisible();
  await panel2.locator('.psel__search input').fill('zzzz');
  await expect(panel2.locator('.psel__empty')).toHaveText('Ninguna propiedad coincide con la búsqueda.');
  await page.keyboard.press('Escape');
  await expect(panel2).toBeHidden();
  await expect(row2.locator('.psel__btn')).toHaveAttribute('aria-expanded', 'false');
});

test('Negocios › propiedad de un registro asociado y «+ Agregar filtro» usan el mismo selector', async ({ page }) => {
  const row = await openFilters(page);
  await row.locator('[data-k="assoc"]').selectOption('contacts');
  const row2 = page.locator('#adv-drawer .advc').first();
  await expect(row2).toHaveClass(/advc--assoc/);
  await row2.locator('.psel__btn').click();
  const panel = await expectMenu(row2.locator('.psel'));
  await panel.locator('.psel__opt[data-value="email"]').click();
  await expect(page.locator('#adv-drawer .advc').first().locator('select[data-k="key"]')).toHaveValue('email');
  await expect(page.locator('#adv-drawer .advc').first().locator('.psel__btn')).toContainText('Correo');
  // «+ Agregar filtro»: el botón existente es el trigger; elegir crea la condición en el último grupo
  const add = page.locator('#allf-add');
  await add.scrollIntoViewIfNeeded();
  await add.click();
  const wrap = page.locator('.allf__addwrap');
  await expect(wrap).toHaveClass(/psel--pop/);
  const pop = await expectMenu(wrap);
  await pop.locator('.psel__search input').fill('etapa');
  await pop.locator('.psel__opt[data-value="stage"]').click();
  await expect(pop).toBeHidden();
  const rows = page.locator('#adv-drawer .advc');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1).locator('select[data-k="key"]')).toHaveValue('stage');
  await expect(rows.nth(1).locator('.psel__btn')).toContainText('Etapa');
  await expect(page.locator('#allf-prop')).toHaveValue('');
});

test('Editor de segmentos de negocios: la misma fila de condición con el selector', async ({ page }) => {
  await page.goto('/segments/editor/?object=deals');
  const row = page.locator('#sedit-groups .advc').first();
  await expect(row).toBeVisible();
  await row.locator('.psel__btn').click();
  const panel = await expectMenu(row.locator('.psel'));
  await panel.locator('.psel__search input').fill('propietario');
  await panel.locator('.psel__opt[data-value="owner"]').click();
  await expect(page.locator('#sedit-groups .advc').first().locator('select[data-k="key"]')).toHaveValue('owner');
  await expect(page.locator('#sedit-groups .advc').first().locator('.psel__btn')).toContainText('Propietario');
});

test('Editor de columnas de negocios: icono de tipo de 16px en --c-link delante de cada propiedad', async ({ page }) => {
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.locator('.table__add-btn[data-action="columns"]').first().click();
  await expect(page.locator('#columns-drawer')).toHaveClass(/is-open/);
  await page.locator('#col-groups .colgrp__head').first().click();
  const opts = page.locator('#col-groups .colgrp.is-open .colopt');
  expect(await opts.count()).toBeGreaterThan(0);
  const ico = opts.first().locator('.psel__ico svg');
  expect(await box(ico)).toMatchObject({ w: 16, h: 16 });
  await expect(opts.first().locator('.psel__ico')).toHaveCSS('color', LINK);
  expect(await page.locator('#col-groups .colopt').count()).toBe(await page.locator('#col-groups .colopt .psel__ico').count());
});
