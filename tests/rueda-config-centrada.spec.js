// Botones de icono redondos con el glifo centrado (tarea user-rueda-config-centrada, aprobada por el usuario
// 30-nov-2026; DESIGN.md §2 «Botón de icono redondo» y «Botón de icono pequeño»): el botón es inline-flex con
// align-items + justify-content: center y el glifo queda centrado; 16px en el botón de 40px, 15px en la variante
// --sm (32px). Se comprueba en el panel de vista previa de las cuatro listas, la barra de herramientas de las
// listas, los engranajes de las tarjetas de asociación de la ficha y el «Agregar tarjeta» del editor.
// Modo demo, 1440 y 1280 (proyectos de playwright.config.js).
import { test, expect } from './fixtures.js';

const settle = async (page) => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(250); };
// Cada botón redondo visible del ámbito: display, alineación, tamaño del glifo y descentrado respecto al botón.
const roundButtons = (page, scope) => page.evaluate((scope) => {
  const root = document.querySelector(scope) || document.body;
  return [...root.querySelectorAll('.icon-btn--round, .icon-btn--sm')].filter((b) => b.offsetParent !== null).map((b) => {
    const bb = b.getBoundingClientRect();
    const g = b.querySelector('svg, .ico');
    const gb = g ? g.getBoundingClientRect() : null;
    const cs = getComputedStyle(b);
    return {
      label: b.getAttribute('aria-label') || b.textContent.trim(), sm: b.classList.contains('icon-btn--sm'),
      display: cs.display, align: cs.alignItems, justify: cs.justifyContent, w: Math.round(bb.width), h: Math.round(bb.height),
      glyph: g ? { w: Math.round(gb.width * 10) / 10, h: Math.round(gb.height * 10) / 10, dx: Math.round(((gb.left + gb.width / 2) - (bb.left + bb.width / 2)) * 10) / 10, dy: Math.round(((gb.top + gb.height / 2) - (bb.top + bb.height / 2)) * 10) / 10 } : null,
    };
  });
}, scope);
const expectCentered = (buttons, where) => {
  expect(buttons.length, `${where}: hay botones redondos`).toBeGreaterThan(0);
  for (const b of buttons) {
    // inline-flex; dentro de un contenedor flex (cabeceras de tarjeta, panel) el navegador lo computa como flex
    expect(b.display, `${where} · ${b.label}: inline-flex`).toMatch(/^(inline-)?flex$/);
    expect(b.align, `${where} · ${b.label}: align`).toBe('center');
    expect(b.justify, `${where} · ${b.label}: justify`).toBe('center');
    if (b.glyph) {
      const size = b.sm ? 15 : 16;
      expect(b.glyph.w, `${where} · ${b.label}: glifo ${size}px`).toBe(size);
      expect(b.glyph.h, `${where} · ${b.label}: glifo ${size}px`).toBe(size);
      expect(Math.abs(b.glyph.dx), `${where} · ${b.label}: centrado en x (dx=${b.glyph.dx})`).toBeLessThanOrEqual(0.5);
      expect(Math.abs(b.glyph.dy), `${where} · ${b.label}: centrado en y (dy=${b.glyph.dy})`).toBeLessThanOrEqual(0.5);
    }
  }
};

test.describe('Botones de icono redondos: glifo centrado', () => {
  for (const type of ['contacts', 'companies', 'deals', 'tickets']) {
    test(`lista y panel de vista previa de ${type}`, async ({ page }) => {
      await page.goto(`/${type}/`);
      await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
      await settle(page);
      expectCentered(await roundButtons(page, '.lpage'), `barra de ${type}`);
      await page.locator('#rows tr[data-id] .preview-btn').first().evaluate((b) => b.click());
      await expect(page.locator('#preview.is-open')).toBeVisible();
      await settle(page);
      const panel = await roundButtons(page, '#preview');
      expectCentered(panel, `panel de ${type}`);
      const gear = panel.find((b) => /Personalizar/.test(b.label));
      expect(gear, 'el engranaje «Personalizar» del panel').toBeTruthy();
      expect(gear.w).toBe(32);
      expect(gear.glyph.w).toBe(15);
    });
  }

  test('ficha de contacto: engranajes de «Acerca de» y de las tarjetas de asociación', async ({ page }) => {
    await page.goto('/contacts/record/?id=1');
    await page.locator('h1').first().waitFor({ state: 'visible' });
    await settle(page);
    const buttons = await roundButtons(page, '.record');
    expectCentered(buttons, 'ficha');
    // «Personalizar la tarjeta» (Acerca de) siempre; los engranajes de las tarjetas de asociación solo con la columna
    // derecha abierta (a 1280 la ficha la pliega al cargar)
    expect(buttons.filter((b) => /tarjeta/i.test(b.label)).length).toBeGreaterThanOrEqual(page.viewportSize().width >= 1440 ? 2 : 1);
  });

  test('editor de diseño: «Agregar tarjeta»', async ({ page }) => {
    await page.goto('/layout/?type=contacts');
    await page.locator('.lcard').first().waitFor({ state: 'visible' });
    await settle(page);
    const buttons = await roundButtons(page, '.ledit__cols');
    expectCentered(buttons, 'editor');
    const add = buttons.filter((b) => b.label === 'Agregar tarjeta');
    expect(add.length).toBeGreaterThanOrEqual(2);
    for (const b of add) { expect(b.w).toBe(40); expect(b.glyph.w).toBe(16); }
  });
});
