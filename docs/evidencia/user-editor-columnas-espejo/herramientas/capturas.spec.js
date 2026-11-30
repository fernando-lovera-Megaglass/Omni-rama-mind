// Temporal, fuera del repo. Tarea user-editor-columnas-espejo. FASE=antes|despues.
// Mide la cuadrícula del editor (columnas, separación, ancho del centro, descripciones que envuelven sin partir
// palabras) y toma las capturas de evidencia a 1440, 1280 y 1200 (por debajo del mínimo del centro).
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-editor-columnas-espejo';
const OUT = `/tmp/ece-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

for (const type of ['contacts', 'deals']) {
  test(`editor ${type}`, async ({ page }, testInfo) => {
    const W = testInfo.project.use.viewport.width;
    await page.goto(`/layout/?type=${type}`);
    await page.locator('.lcard').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width * 10) / 10, h: Math.round(b.height) }; };
      const cols = document.querySelector('.ledit__cols');
      const cs = getComputedStyle(cols);
      const ctx = document.createElement('canvas').getContext('2d');
      const descs = [...document.querySelectorAll('.lcard__desc')].map((d) => {
        const s = getComputedStyle(d);
        ctx.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        const longest = d.textContent.trim().split(/\s+/).reduce((a, b) => (ctx.measureText(b).width > ctx.measureText(a).width ? b : a), '');
        return { text: d.textContent.trim().slice(0, 50), width: Math.round(d.clientWidth), longestWord: longest, longestWordPx: Math.round(ctx.measureText(longest).width), cut: d.scrollWidth > d.clientWidth + 1, lines: Math.round(d.getBoundingClientRect().height / parseFloat(s.lineHeight)) };
      });
      return {
        viewport: innerWidth,
        grid: cs.gridTemplateColumns, gap: cs.gap, padding: cs.padding,
        cols: [...cols.children].map((c) => ({ cls: c.className, ...box(c), padding: getComputedStyle(c).padding })),
        overflowX: document.documentElement.scrollWidth > innerWidth,
        descs,
        brokenWords: descs.filter((d) => d.longestWordPx > d.width).length,
        cutDescs: descs.filter((d) => d.cut).length,
      };
    });
    fs.writeFileSync(`${OUT}/${type}-${W}.json`, JSON.stringify(m, null, 1));
    if (type === 'contacts') {
      await page.screenshot({ path: `${EVID}/${FASE}-editor-${W}.png`, animations: 'disabled', caret: 'hide' });
      await page.locator('.ledit__cols').screenshot({ path: `${EVID}/${FASE}-columnas-recorte-${W}.png`, animations: 'disabled' });
      await page.locator('.ledit__col--middle').screenshot({ path: `${EVID}/${FASE}-columna-central-recorte-${W}.png`, animations: 'disabled' });
    }
    expect(m.cols.length).toBe(3);
  });
}
