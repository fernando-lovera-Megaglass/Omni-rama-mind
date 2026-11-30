// Editor de diseño del registro: tres mejoras aprobadas por el usuario (30-nov-2026; tarea user-editor-tres-mejoras).
// 1) deshacer / rehacer con los iconos de línea `undo` / `redo` del catálogo en .icon-btn de 32px (sin glifos de
// texto); 2) la subcabecera «Editar diseño / Configuración» es exactamente la barra de pestañas de ficha (.rtabs:
// 52px, --c-head / activa --c-white, separadores 1px --c-border, --r-md, --fs-xs, sin sombras ni cajas); 3) la
// pestaña «Actividades» (contenido fijo) no aparece en el editor, pero sigue en la vista guardada y en la ficha.
// Regla general de DESIGN.md §2: ningún botón fuera de la tabla (alturas 40 / 32 / 26; pestañas 52).
import { test, expect } from './fixtures.js';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
const token = (page, name) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
const rgb = (hex) => { const m = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16)); return `rgb(${m.join(', ')})`; };
const open = async (page) => {
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
};

test.describe('Editor de diseño del registro — tres mejoras', () => {
  test('deshacer / rehacer con iconos del catálogo; ningún botón fuera de la tabla', async ({ page }) => {
    await open(page);
    for (const a of ['undo', 'redo']) {
      const b = page.locator(`[data-lc="${a}"]`);
      await expect(b).toHaveClass(/\bicon-btn\b/);
      expect((await b.boundingBox()).height).toBe(32);
      await expect(b.locator('svg')).toHaveCount(1);
      expect(await css(b.locator('svg'), 'width')).toBe('16px');
      expect(await css(b.locator('svg'), 'stroke-width')).toBe('1.8px');
      expect(await b.evaluate((el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(''))).toBe('');
    }
    // ningún carácter suelto como icono en botones del editor (el «×» del drawer es del componente compartido)
    const glyphs = await page.locator('button:not(.drawer__close), a').evaluateAll((els) => els
      .map((b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(''))
      .filter((t) => /^[^\w\s]{1,2}$/.test(t)));
    expect(glyphs).toEqual([]);
    // alturas de la tabla de componentes: 40 / 32 / 26 (botones), 52 (pestañas) y 18 (botón enlace .link-btn, «alto
    // del texto» según DESIGN.md §2: «Agregar sección»)
    const heights = await page.locator('.ledit__bar button, .ledit__bar a, .ledit__sub button, .ledit__sub a, .ltabs button, .lfloat button, .lcard__tools button, .lsection__head button, .ladd__btn').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => Math.round(e.getBoundingClientRect().height)));
    expect(heights.length).toBeGreaterThan(8);
    expect(heights.filter((h) => ![40, 32, 26, 52, 18].includes(h))).toEqual([]);
    // deshacer / rehacer siguen funcionando con el icono
    const right = page.locator('.lcard[data-zone="right"]');
    const n = await right.count();
    await right.last().locator('.lcard__tools .menu > button').click();
    await right.last().locator('[data-lc="remove"]').evaluate((b) => b.click());
    await expect(page.locator('.lcard[data-zone="right"]')).toHaveCount(n - 1);
    await page.locator('[data-lc="undo"]').click();
    await expect(page.locator('.lcard[data-zone="right"]')).toHaveCount(n);
    await page.locator('[data-lc="redo"]').click();
    await expect(page.locator('.lcard[data-zone="right"]')).toHaveCount(n - 1);
  });

  test('la subcabecera «Editar diseño / Configuración» es exactamente la barra de pestañas de ficha', async ({ page }) => {
    await open(page);
    const bar = page.locator('.ledit__sub .rtabs');
    const border = await token(page, '--c-border');
    const head = await token(page, '--c-head');
    const white = await token(page, '--c-white');
    expect(await css(bar, 'border-top-width')).toBe('1px');
    expect(await css(bar, 'border-top-color')).toBe(rgb(border));
    expect(await css(bar, 'border-radius')).toBe('8px');
    expect(await css(bar, 'box-shadow')).toBe('none');
    expect((await bar.boundingBox()).height).toBe(54); // 52 + los dos bordes
    const tabs = page.locator('.ledit__sub .rtabs__tab');
    await expect(tabs).toHaveText(['Editar diseño', 'Configuración']);
    for (let i = 0; i < 2; i++) {
      const t = tabs.nth(i);
      expect((await t.boundingBox()).height).toBe(52);
      expect(await css(t, 'font-size')).toBe('12.8px');
      expect(await css(t, 'box-shadow')).toBe('none');
      expect(await css(t, 'border-top-width')).toBe('0px');
      expect(await css(t, 'border-left-width')).toBe('0px');
      expect(await css(t, 'border-bottom-width')).toBe('0px');
      expect(await css(t, 'outline-style')).toBe('none');
    }
    // separador 1px --c-border entre las dos; ninguno al final (ahí va el borde de la barra, no uno doble)
    expect(await css(tabs.nth(0), 'border-right-width')).toBe('1px');
    expect(await css(tabs.nth(0), 'border-right-color')).toBe(rgb(border));
    expect(await css(tabs.nth(1), 'border-right-width')).toBe('0px');
    // activa en blanco, la otra en --c-head; al cambiar, se invierte
    expect(await css(tabs.nth(0), 'background-color')).toBe(rgb(white));
    expect(await css(tabs.nth(1), 'background-color')).toBe(rgb(head));
    await tabs.nth(1).click();
    await expect(page.locator('.ledit__sub .rtabs__tab').nth(1)).toHaveClass(/is-active/);
    expect(await css(page.locator('.ledit__sub .rtabs__tab').nth(1), 'background-color')).toBe(rgb(white));
    expect(await css(page.locator('.ledit__sub .rtabs__tab').nth(0), 'background-color')).toBe(rgb(head));
    await expect(page.locator('.lconfig')).toBeVisible();
  });

  test('«Actividades» no se diseña en el editor, pero sigue en la vista guardada y en la ficha', async ({ page }) => {
    await open(page);
    const labels = await page.locator('.ltabs .ltab .rtabs__tab').allTextContents();
    expect(labels.map((t) => t.trim())).toEqual(['Información destacada', 'Descripción', 'Información avanzada']);
    await expect(page.locator('.ltabs__more .menu__item', { hasText: 'Actividades' })).toHaveCount(0);
    // reordenar tampoco la ofrece
    await page.locator('[data-lc="reorder-tabs"]').click();
    await expect(page.locator('#l-tabs .col-item')).toHaveCount(3);
    await expect(page.locator('#l-tabs .col-item', { hasText: 'Actividades' })).toHaveCount(0);
    await page.locator('#l-modal [data-close]').first().click();
    // el cambio de pestaña sigue funcionando
    await page.locator('.ltabs .ltab').nth(1).locator('.rtabs__tab').click();
    await expect(page.locator('.ltabs .ltab').nth(1)).toHaveClass(/is-active/);
    await expect(page.locator('.lfixed')).toBeVisible();
    // guardar conserva la pestaña Actividades en la vista (la ficha la sigue mostrando)
    await page.locator('.ltabs .ltab').nth(0).locator('.rtabs__tab').click();
    const right = page.locator('.lcard[data-zone="right"]');
    await right.last().locator('.lcard__tools .menu > button').click();
    await right.last().locator('[data-lc="remove"]').evaluate((b) => b.click());
    await page.locator('[data-lc="save"]').click();
    await expect(page.locator('.ledit__status')).toHaveText('Guardado');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('crm:contacts:layout') || 'null'));
    expect(saved && saved.tabs.map((t) => t.id)).toEqual(['overview', 'description', 'activity', 'advanced']);
    await page.goto('/contacts/record/?id=1');
    await page.locator('#rec-tabs .rtabs__tab').first().waitFor({ state: 'visible' });
    await expect(page.locator('#rec-tabs .rtabs__tab', { hasText: 'Actividades' })).toHaveCount(1);
  });
});
