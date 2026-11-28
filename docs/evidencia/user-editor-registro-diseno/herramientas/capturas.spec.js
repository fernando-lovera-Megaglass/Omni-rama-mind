// Temporal, fuera del repo. Tarea user-editor-registro-diseno. FASE=antes|despues.
// Capturas de evidencia del editor /layout/?type=contacts (completo + recortes) y medidas de sus controles.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-editor-registro-diseno';
const OUT = `/tmp/edr-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

test('editor de diseño del registro', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/layout/?type=contacts');
  await page.locator('.lcard').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 }; };
    const cs = (el, props) => { if (!el) return null; const s = getComputedStyle(el); return Object.fromEntries(props.map((p) => [p, s.getPropertyValue(p)])); };
    const one = (sel, props = []) => { const el = document.querySelector(sel); return el ? { text: el.textContent.trim().slice(0, 40), ...box(el), ...cs(el, props) } : null; };
    const all = (sel, props = []) => [...document.querySelectorAll(sel)].map((el) => ({ text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60), cls: el.className, ...box(el), ...cs(el, props) }));
    const cards = [...document.querySelectorAll('.lcard')].map((c) => { const t = c.querySelector('.lcard__title'); const d = c.querySelector('.lcard__desc'); return { title: t?.textContent.trim(), desc: d?.textContent.trim(), ...box(c), radius: getComputedStyle(c).borderRadius, padding: getComputedStyle(c).padding, titleFont: t ? `${getComputedStyle(t).fontSize}/${getComputedStyle(t).fontWeight}` : null, descFont: d ? getComputedStyle(d).fontSize : null, descCut: d ? d.scrollWidth > d.clientWidth + 1 : null }; });
    const chars = [...document.querySelectorAll('button, a')].map((b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('')).filter((t) => /^[^\w\s]{1,2}$/.test(t));
    return {
      bar: one('.ledit__bar', ['height', 'background-color', 'padding']),
      sub: one('.ledit__sub', ['height', 'background-color']),
      title: one('.ledit__title', ['font-size', 'font-weight']),
      headerButtons: all('.ledit__bar a, .ledit__bar button', ['height', 'border-radius', 'background-color', 'font-size']),
      subButtons: all('.ledit__sub button, .ledit__sub .tag, .ledit__status', ['height', 'border-radius', 'background-color', 'font-size']),
      tabs: all('.ledit__tabs button, .ledit__sub .rtabs__tab', ['height', 'font-size', 'border-bottom-width', 'background-color']),
      ltabs: all('.ltabs button', ['height', 'font-size']),
      cards,
      cardTools: all('.lcard__tools button', ['width', 'height']),
      glyphButtons: chars,
      english: [...document.querySelectorAll('.lcard__title, .lcard__desc')].map((e) => e.textContent).filter((t) => /\b(Record|Recent|Sentiment|Challenges|Positive|Missing|Duplicate|Data|interactions|insights|summary|feedback)\b/.test(t)),
      overflowX: document.documentElement.scrollWidth > innerWidth,
    };
  });
  fs.writeFileSync(`${OUT}/editor-contactos-${W}.json`, JSON.stringify(m, null, 1));
  await page.screenshot({ path: `${EVID}/${FASE}-editor-${W}.png`, animations: 'disabled', caret: 'hide' });
  await page.screenshot({ path: `${EVID}/${FASE}-editor-completo-${W}.png`, fullPage: true, animations: 'disabled', caret: 'hide' });
  await page.locator('.ledit__bar').screenshot({ path: `${EVID}/${FASE}-cabecera-recorte-${W}.png`, animations: 'disabled' });
  await page.locator('.ledit__sub').screenshot({ path: `${EVID}/${FASE}-subcabecera-recorte-${W}.png`, animations: 'disabled' });
  await page.locator('.ledit__col--middle').screenshot({ path: `${EVID}/${FASE}-columna-central-recorte-${W}.png`, animations: 'disabled' });
  await page.locator('.lcard').first().screenshot({ path: `${EVID}/${FASE}-tarjeta-recorte-${W}.png`, animations: 'disabled' });
  // tarjeta con el ratón encima (asa de arrastre)
  await page.locator('.lcard').first().hover();
  await page.waitForTimeout(150);
  await page.locator('.lcard').first().screenshot({ path: `${EVID}/${FASE}-tarjeta-hover-recorte-${W}.png`, animations: 'disabled' });
  // pestaña Configuración
  await page.locator('[data-lc="page"][data-page="config"]').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${EVID}/${FASE}-configuracion-${W}.png`, animations: 'disabled', caret: 'hide' });
  expect(m.cards.length).toBeGreaterThan(0);
});
