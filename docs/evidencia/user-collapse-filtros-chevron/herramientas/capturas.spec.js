// Capturas (FASE=antes|despues) del botón circular «Mostrar u ocultar filtros» (#collapse-btn) de la lista de Negocios en
// ambos estados (filtros visibles / ocultos), a 1440 y 1280, tema claro y oscuro, a escala 2 con un recorte ampliado del
// botón para ver el centrado del glifo / icono dentro del círculo. Mide el glifo (caja de texto) o el svg frente al
// centro del botón. Guarda PNG en la evidencia y JSON en /tmp/ccf-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-collapse-filtros-chevron';
const MED = `/tmp/ccf-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const geom = (page) => page.evaluate(() => {
  const btn = document.getElementById('collapse-btn');
  const ico = document.getElementById('collapse-ico');
  const r = (b) => ({ x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 });
  const bb = btn.getBoundingClientRect();
  const svg = ico && ico.querySelector('svg');
  let glyph = null; let kind = null;
  if (svg) { glyph = svg.getBoundingClientRect(); kind = 'svg'; }
  else if (ico && ico.firstChild && ico.firstChild.nodeType === 3) { const range = document.createRange(); range.selectNodeContents(ico); glyph = range.getBoundingClientRect(); kind = 'texto'; }
  const cs = getComputedStyle(btn);
  const ics = ico ? getComputedStyle(svg || ico) : null;
  return {
    theme: document.documentElement.dataset.theme, text: ico ? ico.textContent.trim() : null, kind, btn: r(bb), glyph: glyph ? r(glyph) : null,
    dx: glyph ? Math.round(((glyph.x + glyph.width / 2) - (bb.x + bb.width / 2)) * 10) / 10 : null,
    dy: glyph ? Math.round(((glyph.y + glyph.height / 2) - (bb.y + bb.height / 2)) * 10) / 10 : null,
    btnColor: cs.color, icoColor: ics && ics.color, icoSize: ics && [ics.width, ics.height].join('×'), tip: document.getElementById('collapse-tip')?.textContent.trim(), filtersHidden: document.getElementById('quickbar')?.hidden,
  };
});

for (const theme of ['light', 'dark']) {
  test(`${FASE}: botón de filtros en ambos estados, tema ${theme}`, async ({ page }) => {
    test.setTimeout(180000);
    const w = page.viewportSize().width;
    await page.addInitScript((th) => { localStorage.setItem('omni:theme', th); }, theme);
    await page.goto('/deals/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const btn = page.locator('#collapse-btn');
    await expect(btn).toBeVisible();
    const m = { fase: FASE, w, theme, abierto: await geom(page) };
    const b = m.abierto.btn;
    await page.screenshot({ path: `${OUT}/${FASE}-${theme}-abierto-zoom-${w}.png`, clip: { x: b.x - 12, y: b.y - 12, width: b.w + 24, height: b.h + 24 } });
    await page.screenshot({ path: `${OUT}/${FASE}-${theme}-abierto-barra-${w}.png`, clip: { x: Math.max(0, b.x - 420), y: Math.max(0, b.y - 20), width: Math.min(w, b.w + 460), height: b.h + 40 } });
    await btn.click();
    await page.waitForTimeout(250);
    m.cerrado = await geom(page);
    const c = m.cerrado.btn;
    await page.screenshot({ path: `${OUT}/${FASE}-${theme}-cerrado-zoom-${w}.png`, clip: { x: c.x - 12, y: c.y - 12, width: c.w + 24, height: c.h + 24 } });
    await page.screenshot({ path: `${OUT}/${FASE}-${theme}-cerrado-barra-${w}.png`, clip: { x: Math.max(0, c.x - 420), y: Math.max(0, c.y - 20), width: Math.min(w, c.w + 460), height: c.h + 40 } });
    fs.writeFileSync(`${MED}/${theme}-${w}.json`, JSON.stringify(m, null, 2));
    console.log(`[${FASE} ${theme} ${w}]`, JSON.stringify(m));
  });
}
