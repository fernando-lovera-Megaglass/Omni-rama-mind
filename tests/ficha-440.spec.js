// user-ficha-440 (aprobado por el usuario, 15-dic-2026, tras un preview; pantallas de 27 pulgadas o más): la cuadrícula
// de la ficha de registro (.record) pone laterales de 440px a partir de 1920px de ventana, con el centro flexible
// (mínimo 560px) y una lateral plegada de 44px; por debajo de 1920 sigue la regla de 340px (≥ 1440) y 300px.
// Las cinco fichas (contacto, empresa, negocio, ticket, tarea) se miden a 1920 y 2560 cambiando el tamaño de la
// ventana dentro de la prueba; las capturas base a 1440/1280 no cambian (la regla nueva no actúa ahí).
import { test, expect } from './fixtures.js';

const FICHAS = ['contacts', 'companies', 'deals', 'tickets', 'tasks'];
const NAV = 72; // --nav-w
const MARGENES = 64; // .content: relleno 32px a cada lado

const grid = (page) => page.evaluate(() => {
  const g = document.querySelector('.record');
  const cs = getComputedStyle(g);
  const w = (el) => Math.round(el.getBoundingClientRect().width);
  const quick = [...document.querySelectorAll('.record__quick .quick')];
  const cut = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent.trim().slice(0, 40));
  return {
    cols: cs.gridTemplateColumns.split(' ').map((v) => Math.round(parseFloat(v))),
    gap: Math.round(parseFloat(cs.columnGap)),
    left: w(document.querySelector('.record__left')), right: w(document.querySelector('.record__right')), center: w(g.children[1]),
    gridRight: Math.round(g.getBoundingClientRect().right), vw: window.innerWidth,
    quickFilas: new Set(quick.map((q) => Math.round(q.getBoundingClientRect().top))).size, quickN: quick.length,
    recortados: [...cut('.record__mail'), ...cut('.assoc-card__val'), ...cut('.record__left .props dd')],
  };
});
const openRecord = async (page, type) => {
  await page.goto(`/${type}/record/?id=1`);
  await expect(page.locator('h1:visible').first()).toBeVisible();
  await expect(page.locator('.record')).toBeVisible();
  await page.waitForTimeout(300); // la transición de la cuadrícula (0.25 s)
};

test.describe('Ficha: laterales de 440px en pantallas grandes', () => {
  for (const width of [1920, 2560]) {
    test(`a ${width}px las cinco fichas miden 440 / flexible / 440 con separación de la densidad Grande, plegadas a 44, botones en una fila y textos largos sin recortar`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 1920 ? 1080 : 1440 });
      for (const type of FICHAS) {
        await openRecord(page, type);
        const g = await grid(page);
        expect(g.cols, `${type}: columnas`).toHaveLength(3);
        expect([g.cols[0], g.cols[2]], `${type}: laterales`).toEqual([440, 440]);
        expect([g.left, g.right], `${type}: ancho real de las laterales`).toEqual([440, 440]);
        expect(g.gap, `${type}: separación --sp-16 en la densidad Grande`).toBe(20);
        // El centro toma todo lo que sobra: 864 a 1920 y 1504 a 2560.
        const esperado = width - NAV - MARGENES - 2 * 440 - 2 * g.gap;
        expect(g.cols[1], `${type}: centro flexible`).toBe(esperado);
        expect(g.cols[1]).toBeGreaterThanOrEqual(560);
        expect(g.gridRight, `${type}: la cuadrícula cabe en la ventana`).toBeLessThanOrEqual(g.vw);
        // Los seis botones de acción siguen en una sola fila; nada largo (correo, dominio, valores) se recorta.
        expect(g.quickN).toBe(6);
        expect(g.quickFilas).toBe(1);
        expect(g.recortados, `${type}: textos recortados`).toEqual([]);
        // Laterales plegadas: 44px, el centro crece; ambas plegadas 44 / 44.
        await page.locator('#col-toggle-left').click();
        await page.waitForTimeout(300);
        expect((await grid(page)).cols).toEqual([44, esperado + 396, 440]);
        await page.locator('#col-toggle-right').click();
        await page.waitForTimeout(300);
        expect((await grid(page)).cols).toEqual([44, esperado + 792, 44]);
        await page.locator('#col-toggle-left').click();
        await page.waitForTimeout(300);
        expect((await grid(page)).cols).toEqual([440, esperado + 396, 44]);
        await page.locator('#col-toggle-right').click();
        await page.waitForTimeout(300);
        expect((await grid(page)).cols).toEqual([440, esperado, 440]);
      }
    });
  }

  test('el corte está en 1920: a 1919 siguen las laterales de 340 y el ancho de la prueba (1440 / 1280) no cambia', async ({ page }) => {
    const base = page.viewportSize().width;
    await openRecord(page, 'contacts');
    const g0 = await grid(page);
    // A 1440: 340 / 592 / 340. A 1280: izquierda de 300 y la derecha plegada sola la primera vez (riel de 44) o apilada.
    if (base >= 1440) expect([g0.cols[0], g0.cols[2]]).toEqual([340, 340]); else { expect(g0.cols[0]).toBe(300); expect(g0.cols[2] === undefined || g0.cols[2] === 44).toBe(true); }
    // Con la derecha plegada (a 1280 se pliega sola) se abre antes de medir las tres columnas a lo ancho.
    if (await page.locator('.record.is-right-collapsed').count()) { await page.locator('#col-toggle-right').click(); await page.waitForTimeout(300); }
    await page.setViewportSize({ width: 1919, height: 1080 });
    await page.waitForTimeout(300);
    const g1 = await grid(page);
    expect([g1.cols[0], g1.cols[2]]).toEqual([340, 340]);
    expect(g1.gap).toBe(16);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(300);
    const g2 = await grid(page);
    expect([g2.cols[0], g2.cols[2]]).toEqual([440, 440]);
    expect(g2.cols[1]).toBe(864);
  });
});
