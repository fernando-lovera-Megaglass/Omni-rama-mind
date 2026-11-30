// Editor de diseño del registro: barra de pestañas de la página en edición (tarea user-editor-tabs-barra-completa,
// aprobada por el usuario 30-nov-2026). Las pestañas se estiran a llenar la barra; cada una lleva su chevron que
// abre el menú de acciones de esa pestaña (Cambiar nombre; Eliminar solo en las no fijas); la pestaña cambia de
// pestaña; «+» y reordenar quedan fijos al final; las que no caben pasan a «Más» como en la ficha.
// Modo demo, 1440 y 1280 (proyectos de playwright.config.js).
import { test, expect } from './fixtures.js';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
const open = async (page) => {
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
};
const barState = (page) => page.evaluate(() => {
  const bar = document.querySelector('.ltabs');
  const w = (el) => el.getBoundingClientRect().width;
  const visible = [...bar.querySelectorAll(':scope > .ltab')].filter((t) => !t.hidden);
  const more = bar.querySelector('.ltabs__more');
  const fixed = [...bar.querySelectorAll(':scope > .icon-btn')];
  const used = visible.reduce((a, t) => a + w(t), 0) + (more.hidden ? 0 : w(more)) + fixed.reduce((a, b) => a + w(b), 0) + fixed.length * 8;
  return { bar: w(bar), used, empty: w(bar) - used, overflow: bar.scrollWidth > bar.clientWidth + 1, visible: visible.map((t) => t.querySelector('.rtabs__tab').textContent.trim()), folded: more.hidden ? [] : [...more.querySelectorAll('.menu__item')].map((i) => i.textContent.trim()), fixedLast: bar.lastElementChild === fixed[fixed.length - 1] };
});

test.describe('Editor de diseño del registro — barra de pestañas completa', () => {
  test('las pestañas estiran a llenar la barra, cada una con su chevron; «+» y reordenar fijos al final', async ({ page }) => {
    await open(page);
    const s = await barState(page);
    expect(s.overflow).toBe(false);
    expect(s.empty).toBeLessThanOrEqual(2); // sin barra medio vacía
    expect(s.fixedLast).toBe(true);
    for (const sel of ['[data-lc="add-tab"]', '[data-lc="reorder-tabs"]']) expect(await css(page.locator(sel), 'flex-grow')).toBe('0');
    const tabs = page.locator('.ltab:not([hidden])');
    const n = await tabs.count();
    expect(n).toBeGreaterThan(1);
    for (let i = 0; i < n; i++) {
      const t = tabs.nth(i);
      expect(await css(t, 'flex-grow')).toBe('1');
      await expect(t.locator('.ltab__caret .caret')).toHaveCount(1);
      expect((await t.locator('.ltab__caret').boundingBox()).height).toBe(52);
      expect((await t.locator('.rtabs__tab').boundingBox()).height).toBe(52);
    }
    // cuatro pestañas (Información destacada, Descripción, Actividades —fija, aclarado por el usuario el
    // 30-nov-2026— e Información avanzada): entre visibles y plegadas en «Más» siempre son cuatro; a 1280 no caben
    // todas y alguna pasa a «Más», a 1440 caben todas
    expect(s.visible.length + s.folded.length).toBe(4);
    expect(s.visible.concat(s.folded)).toContain('Actividades');
    if (page.viewportSize().width >= 1440) expect(s.folded).toEqual([]);
    else expect(s.folded.length).toBeGreaterThan(0);
  });

  test('el chevron abre el menú de ESA pestaña; la pestaña cambia de pestaña; «Eliminar» solo en las no fijas', async ({ page }) => {
    await open(page);
    const first = page.locator('.ltab').nth(0); // Información destacada (fija)
    const second = page.locator('.ltab').nth(1); // Descripción (fija)
    // chevron → menú de esa pestaña, sin cambiar la activa
    await second.locator('.ltab__caret').click();
    await expect(second.locator('.ltab__menu')).toHaveClass(/is-open/);
    await expect(first.locator('.ltab__menu')).not.toHaveClass(/is-open/);
    // «Descripción» es fija: desde el 30-nov-2026 su menú no ofrece acciones, solo la nota «Pestaña fija»
    await expect(second.locator('.menu__item')).toHaveCount(0);
    await expect(second.locator('.menu__note')).toContainText('Pestaña fija');
    await expect(first).toHaveClass(/is-active/);
    await page.keyboard.press('Escape');
    await expect(second.locator('.ltab__menu')).not.toHaveClass(/is-open/);
    // la pestaña cambia de pestaña (y no abre el menú)
    await second.locator('.rtabs__tab').click();
    await expect(page.locator('.ltab').nth(1)).toHaveClass(/is-active/);
    await expect(page.locator('.ltab').nth(0)).not.toHaveClass(/is-active/);
    await expect(page.locator('.ltab__menu.is-open')).toHaveCount(0);
    // una pestaña nueva (no fija) sí ofrece «Eliminar pestaña», y eliminarla la quita
    await page.locator('[data-lc="add-tab"]').click();
    await page.locator('#l-prompt').fill('Pruebas');
    await page.locator('#l-ok').click();
    const nueva = page.locator('.ltab', { has: page.locator('.rtabs__tab', { hasText: 'Pruebas' }) });
    await expect(nueva).toHaveCount(1);
    await expect(nueva).toHaveClass(/is-active/);
    if ((await barState(page)).folded.length) { /* a 1280 pudo plegarse otra; la nueva es la activa y queda a la vista */ }
    await nueva.locator('.ltab__caret').click();
    await expect(nueva.locator('.menu__item')).toHaveText(['Cambiar nombre', 'Eliminar pestaña']);
    await nueva.locator('[data-lc="rename-tab"]').click();
    await page.locator('#l-prompt').fill('Pruebas 2');
    await page.locator('#l-ok').click();
    await expect(page.locator('.ltab.is-active .rtabs__tab')).toHaveText('Pruebas 2');
    await page.locator('.ltab.is-active .ltab__caret').click();
    await page.locator('.ltab.is-active [data-lc="remove-tab"]').click();
    await expect(page.locator('.ltab', { has: page.locator('.rtabs__tab', { hasText: 'Pruebas 2' }) })).toHaveCount(0);
    await expect(page.locator('.ltab').nth(0)).toHaveClass(/is-active/);
    // «Más» (cuando hay pestañas plegadas) abre la plegada
    const s = await barState(page);
    if (s.folded.length) {
      await page.locator('.ltabs__more > button').click();
      await page.locator('.ltabs__more .menu__item').first().click();
      await expect(page.locator('.ltab.is-active .rtabs__tab')).toHaveText(s.folded[0]);
      expect((await barState(page)).overflow).toBe(false);
    }
  });
});
