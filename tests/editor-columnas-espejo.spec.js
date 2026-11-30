// Editor de diseño del registro con la misma cuadrícula de la ficha (tarea user-editor-columnas-espejo, aprobada
// por el usuario 29-nov-2026): laterales de 340px, centro minmax(560px, 1fr), separación --sp-16; las descripciones
// de las tarjetas envuelven sin cortarse ni partir palabras; por debajo del ancho en que el centro toca sus 560px
// (2 × 340 + 2 × 16 + 560 = 1272px) la columna derecha se apila bajo el centro, como en la ficha.
// Modo demo, 1440 y 1280 (proyectos de playwright.config.js) y 1200 fijado en la prueba del apilado.
import { test, expect } from './fixtures.js';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
const open = async (page, url) => {
  await page.goto(url);
  await page.locator('.lcard, .record').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
};
// Descripciones cortadas con «…» o con alguna palabra más ancha que su caja (se partiría por letras).
const badDescs = (page) => page.locator('.lcard__desc').evaluateAll((els) => {
  const ctx = document.createElement('canvas').getContext('2d');
  return els.filter((d) => {
    const s = getComputedStyle(d);
    ctx.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const words = d.textContent.trim().split(/\s+/);
    return d.scrollWidth > d.clientWidth + 1 || words.some((w) => ctx.measureText(w).width > d.clientWidth);
  }).map((d) => d.textContent.trim().slice(0, 40));
});

test.describe('Editor de diseño del registro — la cuadrícula de la ficha', () => {
  test('columnas 340 / mín. 560 / 340 con separación 16px, como la ficha, y descripciones enteras', async ({ page }) => {
    await open(page, '/layout/?type=contacts');
    const cols = page.locator('.ledit__cols');
    const parts = (await css(cols, 'grid-template-columns')).split(' ').map(parseFloat);
    expect(parts.length).toBe(3);
    expect(parts[0]).toBe(340);
    expect(parts[2]).toBe(340);
    expect(parts[1]).toBeGreaterThanOrEqual(560);
    expect(await css(cols, 'column-gap')).toBe('16px');
    expect(await css(page.locator('.ledit__col').first(), 'padding-left')).toBe('16px');
    expect(await badDescs(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // la ficha de registro usa la misma cuadrícula (laterales de 340 y separación 16) a partir de 1440px; por debajo
    // la ficha ya apila su derecha (300px + 44px plegada), así que solo se compara la separación
    await open(page, '/contacts/record/?id=1');
    const rec = (await css(page.locator('.record'), 'grid-template-columns')).split(' ').map(parseFloat);
    if (page.viewportSize().width >= 1440) { expect(rec.length).toBe(3); expect(rec[0]).toBe(340); expect(rec[2]).toBe(340); }
    expect(await css(page.locator('.record'), 'column-gap')).toBe('16px');
  });

  test('por debajo del mínimo del centro (1200px) la columna derecha se apila bajo el centro, como en la ficha', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await open(page, '/layout/?type=contacts');
    const cols = page.locator('.ledit__cols');
    expect((await css(cols, 'grid-template-columns')).split(' ').length).toBe(2);
    const boxes = await page.evaluate(() => [...document.querySelector('.ledit__cols').children].map((c) => { const b = c.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width) }; }));
    expect(boxes[1].w).toBeGreaterThanOrEqual(560);
    expect(boxes[2].y).toBeGreaterThan(boxes[1].y);
    expect(boxes[2].x).toBe(boxes[0].x);
    expect(await badDescs(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
