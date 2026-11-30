// Editor de diseño del registro alineado a DESIGN.md (pedido del usuario, 28-nov-2026; tarea
// user-editor-registro-diseno). Modo demo, 1440 y 1280 (proyectos de playwright.config.js).
//  - textos de las tarjetas en español y sin cortes;
//  - tarjeta del sistema (radio --r-md, relleno 16px 20px, título 16px/600, asa .card__grip al pasar el ratón);
//  - iconos del catálogo en los botones (ningún carácter suelto, salvo deshacer/rehacer, sin icono aprobado);
//  - cabecera con botones del sistema (40px; deshacer/rehacer 32px; «Guardar y salir» píldora primaria --c-link);
//  - pestañas «Editar diseño / Configuración» = barra de pestañas de ficha (.rtabs, 52px, --fs-xs);
//  - estado de guardado = etiqueta del sistema (.tag--done «Guardado» / .tag--open «Sin guardar»);
//  - cada botón responde (quitar tarjeta, deshacer, pestaña Configuración) y la página no desborda.
import { test, expect } from './fixtures.js';

const box = async (loc) => { const b = await loc.boundingBox(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe('Editor de diseño del registro — DESIGN.md', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/layout/?type=contacts');
    await page.locator('.lcard').first().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
  });

  test('textos de las tarjetas en español, con el nombre real y sin cortes', async ({ page }) => {
    const texts = await page.locator('.lcard__title, .lcard__desc').allTextContents();
    expect(texts.length).toBeGreaterThan(10);
    for (const t of texts) expect(t).not.toMatch(/\b(Record|Recent|Sentiment|Challenges|Positive|Missing|Duplicate|Data highlights|interactions|insights|summary|feedback)\b/);
    expect(await page.locator('.lcard__title', { hasText: 'Resumen de contactos' }).count()).toBe(1);
    expect(await page.locator('.lcard__title', { hasText: 'Actividades recientes' }).count()).toBe(1);
    const cut = await page.locator('.lcard__desc').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
    expect(cut).toBe(0);
    expect(await css(page.locator('.lcard__desc').first(), 'text-overflow')).not.toBe('ellipsis');
  });

  test('tarjetas, cabecera, pestañas y estado de guardado con los componentes del sistema', async ({ page }) => {
    const card = page.locator('.lcard').first();
    await expect(card).toHaveClass(/\bcard\b/);
    expect(await css(card, 'border-radius')).toBe('8px');
    expect(await css(card, 'padding')).toBe('16px 20px');
    expect(await css(card.locator('.lcard__title'), 'font-size')).toBe('16px');
    expect(await css(card.locator('.lcard__title'), 'font-weight')).toBe('600');
    // asa de arrastre documentada: oculta en reposo, visible al pasar el ratón
    const grip = card.locator('.card__grip');
    expect(await css(grip, 'opacity')).toBe('0');
    await card.hover();
    await expect.poll(() => css(grip, 'opacity')).toBe('1');
    // iconos del catálogo: ningún botón o enlace con un carácter suelto (deshacer/rehacer no tienen icono aprobado;
    // el «×» del cierre del drawer es del componente compartido .drawer, fuera de esta tarea)
    const glyphs = await page.locator('button:not(.drawer__close), a').evaluateAll((els) => els
      .map((b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(''))
      .filter((t) => /^[^\w\s]{1,2}$/.test(t)));
    expect(glyphs).toEqual([]); // deshacer / rehacer ya son iconos del catálogo (30-nov-2026)
    expect(await card.locator('.lcard__tools .icon-btn svg').count()).toBeGreaterThanOrEqual(1);
    expect(await page.locator('.ladd__btn .ico--plus').count()).toBeGreaterThanOrEqual(2);
    // cabecera: botones del sistema sobre la barra oscura
    expect(await css(page.locator('.ledit__bar'), 'background-color')).toBe('rgb(45, 62, 80)');
    for (const sel of ['[data-lc="exit"]', '[data-lc="save"]', '[data-lc="save-exit"]']) expect((await box(page.locator(sel))).h, sel).toBe(40);
    for (const sel of ['[data-lc="undo"]', '[data-lc="redo"]']) expect((await box(page.locator(sel))).h, sel).toBe(32);
    await expect(page.locator('[data-lc="save-exit"]')).toHaveClass(/btn--primary/);
    expect(await css(page.locator('[data-lc="save-exit"]'), 'background-color')).toBe('rgb(0, 97, 98)');
    expect(await css(page.locator('.ledit__title'), 'font-size')).toBe('22px');
    // pestañas de la subcabecera y de la página en edición: barra de pestañas de ficha
    const tabs = page.locator('.ledit__sub .rtabs__tab');
    expect(await tabs.count()).toBe(2);
    expect((await box(tabs.first())).h).toBe(52);
    expect(await css(tabs.first(), 'font-size')).toBe('12.8px');
    expect((await box(page.locator('.ltabs .rtabs__tab').first())).h).toBe(52);
    // estado de guardado y «Asignar equipos»
    const status = page.locator('.ledit__status');
    await expect(status).toHaveClass(/tag--done/);
    await expect(status).toHaveText('Guardado');
    expect((await box(status)).h).toBe(24);
    expect((await box(page.locator('[data-lc="teams"]'))).h).toBe(32);
    // un cambio deja «Sin guardar» y activa deshacer; deshacer lo revierte
    await expect(page.locator('[data-lc="undo"]')).toBeDisabled();
    const right = page.locator('.lcard[data-zone="right"]');
    const n = await right.count();
    await right.last().locator('.lcard__tools .menu > button').click();
    await right.last().locator('[data-lc="remove"]').evaluate((b) => b.click());
    await expect(page.locator('.lcard[data-zone="right"]')).toHaveCount(n - 1);
    await expect(page.locator('.ledit__status')).toHaveClass(/tag--open/);
    await expect(page.locator('.ledit__status')).toHaveText('Sin guardar');
    await page.locator('[data-lc="undo"]').click();
    await expect(page.locator('.lcard[data-zone="right"]')).toHaveCount(n);
    await expect(page.locator('.ledit__status')).toHaveClass(/tag--done/);
    // pestaña Configuración con botones del sistema
    await page.locator('[data-lc="page"][data-page="config"]').click();
    await expect(page.locator('[data-lc="apply-config"]')).toHaveClass(/btn--primary/);
    expect((await box(page.locator('[data-lc="reset-layout"]'))).h).toBe(40);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
