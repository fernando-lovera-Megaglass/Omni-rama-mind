// «Mostrar u ocultar filtros» con los chevrons del catálogo (tarea user-collapse-filtros-chevron, pedido del usuario
// 14-dic-2026): el botón circular #collapse-btn de las listas lleva chevron-up / chevron-down (SVG 24×24, trazo 1.8,
// 16px, --c-muted) centrados en el círculo en vez del glifo de texto ︿ / ﹀; el estado abierto/cerrado alterna el
// chevron, oculta o muestra la barra de filtros y conserva aria-label y tooltip; ningún ︿ / ﹀ queda como icono.
// Modo demo, 1440 y 1280, tema claro y oscuro; sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
const centerOffset = async (page) => page.evaluate(() => {
  const b = document.getElementById('collapse-btn').getBoundingClientRect();
  const s = document.querySelector('#collapse-ico svg').getBoundingClientRect();
  return { dx: Math.round(((s.x + s.width / 2) - (b.x + b.width / 2)) * 10) / 10, dy: Math.round(((s.y + s.height / 2) - (b.y + b.height / 2)) * 10) / 10, w: Math.round(s.width), h: Math.round(s.height) };
});
const pathOf = (page) => page.locator('#collapse-ico svg path').getAttribute('d');

for (const [type, theme] of [['deals', 'light'], ['contacts', 'light'], ['deals', 'dark'], ['tasks', 'dark']]) {
  test(`${type} (tema ${theme}): el botón de filtros lleva el chevron centrado y alterna al pulsarlo`, async ({ page }) => {
    await page.addInitScript((th) => { localStorage.setItem('omni:theme', th); }, theme);
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const btn = page.locator('#collapse-btn');
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute('aria-label', 'Mostrar u ocultar filtros');
    expect(await rect(btn)).toMatchObject({ w: 40, h: 40 }); // botón de icono redondo (DESIGN.md)
    await expect(btn).toHaveCSS('border-radius', '50%');
    // el icono: SVG del catálogo de 16px, trazo 1.8, en --c-muted, centrado en el círculo
    const ico = page.locator('#collapse-ico');
    await expect(ico.locator('svg')).toHaveCount(1);
    expect((await ico.evaluate((el) => el.textContent)).trim()).toBe('');
    await expect(ico.locator('svg')).toHaveAttribute('stroke-width', '1.8');
    const muted = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-muted').trim());
    const icoColor = await ico.evaluate((el) => getComputedStyle(el).color);
    const mutedRgb = await page.evaluate((c) => { const d = document.createElement('div'); d.style.color = c; document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v; }, muted);
    expect(icoColor).toBe(mutedRgb);
    const up = await centerOffset(page);
    expect(up).toMatchObject({ w: 16, h: 16 });
    expect(Math.abs(up.dx)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(up.dy)).toBeLessThanOrEqual(0.5);
    const upPath = await pathOf(page);
    await expect(page.locator('#collapse-tip')).toHaveText('Ocultar filtros');
    await expect(page.locator('#quickbar')).toBeVisible();
    // pulsar: oculta los filtros y pasa a chevron-down, igual de centrado
    await btn.click();
    await expect(page.locator('#quickbar')).toBeHidden();
    await expect(page.locator('#collapse-tip')).toHaveText('Mostrar filtros');
    const downPath = await pathOf(page);
    expect(downPath).not.toBe(upPath);
    const down = await centerOffset(page);
    expect(down).toMatchObject({ w: 16, h: 16 });
    expect(Math.abs(down.dx)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(down.dy)).toBeLessThanOrEqual(0.5);
    // y vuelve
    await btn.click();
    await expect(page.locator('#quickbar')).toBeVisible();
    expect(await pathOf(page)).toBe(upPath);
    // ningún ︿ / ﹀ queda como icono en la página
    expect(await page.evaluate(() => [...document.querySelectorAll('button, a, span')].filter((el) => /[︿﹀]/.test(el.textContent)).length)).toBe(0);
  });
}
