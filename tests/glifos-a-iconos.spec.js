// user-glifos-a-iconos (pedido del usuario, 19-dic-2026; DESIGN.md §3 regla 1): los glifos de texto que seguían
// usándose como icono («↑ ↓ ⇅ ↕» orden, «⋯» más opciones, «+» añadir, «↗» enlace externo, «⋮» menú de columna y
// acciones de actividad, «✦» asistente) son iconos del catálogo (SVG 24×24 de trazo 1.8 o máscaras .ico). Se
// comprueba en las cinco listas, una ficha y la bandeja, en tema claro y oscuro: no queda ningún glifo pintado como
// icono (las asas «⋮⋮» y los enlaces de texto «+ Agregar…» no son iconos), el indicador de orden mide 13px y va
// centrado con la etiqueta de la cabecera, y los botones de menú llevan su SVG de 16px.
import { test, expect } from './fixtures.js';

const LISTS = ['contacts', 'companies', 'deals', 'tickets', 'tasks'];
// Glifos pintados como icono: texto directo de botones, enlaces, spans cortos y cabeceras (sin las asas «⋮⋮»).
const glyphs = (page) => page.evaluate(() => {
  const re = /[↑↓⇅⋯↗⋮✦↕]/;
  const out = [];
  document.querySelectorAll('button, span, a, summary, th, small, b, h3').forEach((el) => {
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (own && own.length <= 60 && re.test(own) && own !== '⋮⋮') out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}:${own.slice(0, 30)}`);
  });
  return out;
});
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cy: r.y + r.height / 2 }; });

for (const theme of ['light', 'dark']) {
  test.describe(`Iconos en lugar de glifos (tema ${theme})`, () => {
    test.beforeEach(async ({ page }) => { await page.addInitScript((t) => { localStorage.setItem('omni:theme', t); }, theme); });

    test('las cinco listas: sin glifos; orden de 13px centrado en la cabecera; menús de columna, acciones, «+» y «↗» con icono', async ({ page }) => {
      for (const type of LISTS) {
        await page.goto(`/${type}/`);
        await expect(page.locator('#rows tr[data-id]').nth(1)).toBeVisible();
        expect(await glyphs(page), `${type}: glifos como icono`).toEqual([]);
        // Cabecera: el indicador de orden (sort-asc / sort-desc en la ordenada, sort-none en las demás) es un SVG de
        // 13px centrado verticalmente con la etiqueta.
        const sorted = page.locator('#table thead th.th.is-sorted').first();
        await expect(sorted.locator('.th__sorticon svg')).toHaveCount(1);
        const ico = await box(sorted.locator('.th__sorticon svg'));
        const label = await box(sorted.locator('.th__label'));
        expect(Math.round(ico.w)).toBe(13);
        expect(Math.round(ico.h)).toBe(13);
        expect(Math.abs(ico.cy - label.cy), `${type}: icono de orden centrado con la etiqueta`).toBeLessThanOrEqual(1.5);
        const other = page.locator('#table thead th.th:not(.is-sorted)').first();
        await other.hover();
        await expect(other.locator('.th__sorticon svg')).toHaveCount(1);
        // Menú de columna «⋮» (16px) y «+» de añadir columna.
        const more = other.locator('.th__more svg');
        await expect(more).toBeVisible();
        expect(Math.round((await box(more)).w)).toBe(16);
        await expect(page.locator('.table__add-btn .ico.ico--plus')).toHaveCount(1);
        // Barra de filtros: «Ordenar por» con su icono y el «+» de añadir filtro; menú de acciones con icono.
        await expect(page.locator('#sort-pill .ico-13 svg').first()).toBeVisible();
        await expect(page.locator('[data-action="advanced"] .ico--plus')).toHaveCount(1);
        // El botón redondo «Más opciones» (listas que lo tienen, p. ej. Negocios y Tareas) lleva el SVG more-v.
        const moreBtn = page.locator('.icon-btn--round[aria-label="Más opciones"]');
        if (await moreBtn.count()) await expect(moreBtn.first().locator('svg')).toBeVisible();
        // Enlaces externos del menú de vistas: icono .ico--ext de 13px.
        await expect(page.locator('.ext.ico--ext').first()).toHaveCount(1);
      }
    });

    test('ficha y bandeja: sin glifos; «⋯», «↑ Ordenar», «⋮» de actividad, «✦» y «↗» con icono', async ({ page }) => {
      await page.goto('/contacts/record/?id=1');
      await expect(page.locator('h1:visible').first()).toBeVisible();
      expect(await glyphs(page)).toEqual([]);
      // «↑ Ordenar» de la tarjeta de asociación (a 1280 la columna derecha viene plegada: basta con que esté en el DOM).
      expect(await page.locator('.pill--xs .ico-13 svg').count()).toBeGreaterThan(0);
      await expect(page.locator('.tl__actions summary svg').first()).toHaveCount(1);
      await expect(page.locator('.topbar__assistant .ai-spark svg')).toHaveCount(1);
      expect(Math.round((await box(page.locator('.topbar__assistant .ai-spark svg'))).w)).toBe(16);
      await expect(page.locator('.record__mail .ext.ico--ext').first()).toBeVisible();
      await page.goto('/inbox/');
      await page.locator('.inbox__itembtn').first().click();
      await expect(page.locator('.inbox__messages .msg').first()).toBeVisible();
      expect(await glyphs(page)).toEqual([]);
      await expect(page.locator('.inbox__side .ext.ico--ext')).toHaveCount(1);
    });
  });
}
