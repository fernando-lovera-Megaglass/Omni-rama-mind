// Temporal, fuera del repo. Tarea user-listfoot-iconos-catalogo. FASE=antes|despues.
// Mide los 4 botones del pie de lista (Actualizar, Exportar, deshacer columnas, Clonar vista) en Contactos y
// Empresas y captura el pie con zoom (recorte) y la lista entera.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-listfoot-iconos-catalogo';
const OUT = `/tmp/lf-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

for (const type of ['contacts', 'companies']) {
  test(`pie de lista de ${type}`, async ({ page }, testInfo) => {
    const W = testInfo.project.use.viewport.width;
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => [...document.querySelectorAll('.listfoot__right button')].map((b) => {
      const bb = b.getBoundingClientRect();
      const svg = b.querySelector('svg');
      const sb = svg ? svg.getBoundingClientRect() : null;
      const text = [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
      return { action: b.dataset.action, aria: b.getAttribute('aria-label'), title: b.getAttribute('title'), disabled: b.disabled, cls: b.className, text, w: Math.round(bb.width), h: Math.round(bb.height), svg: sb ? { w: Math.round(sb.width * 10) / 10, h: Math.round(sb.height * 10) / 10, dx: Math.round(((sb.left + sb.width / 2) - (bb.left + bb.width / 2)) * 10) / 10, dy: Math.round(((sb.top + sb.height / 2) - (bb.top + bb.height / 2)) * 10) / 10 } : null };
    }));
    fs.writeFileSync(`${OUT}/${type}-${W}.json`, JSON.stringify(m, null, 1));
    await page.locator('.listfoot').scrollIntoViewIfNeeded();
    await page.locator('.listfoot').screenshot({ path: `${EVID}/${FASE}-pie-${type}-${W}.png`, animations: 'disabled' });
    await page.locator('.listfoot__right').screenshot({ path: `${EVID}/${FASE}-pie-${type}-zoom-${W}.png`, animations: 'disabled', scale: 'device' });
    if (type === 'contacts') await page.screenshot({ path: `${EVID}/${FASE}-lista-${type}-${W}.png`, animations: 'disabled', caret: 'hide', fullPage: true });
    expect(m.length).toBe(4);
  });
}
