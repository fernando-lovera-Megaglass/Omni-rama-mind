// Temporal, fuera del repo. Tarea user-editor-tres-mejoras. FASE=antes|despues.
// Mide y captura: barra superior (deshacer/rehacer), subcabecera (Editar diseño / Configuración), barra de
// pestañas de la página en edición (sin «Actividades» después), a 1440 y 1280.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-editor-tres-mejoras';
const OUT = `/tmp/e3m-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

test('editor: barra superior, subcabecera y pestañas', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const m = await page.evaluate(() => {
    const cs = (el, p) => getComputedStyle(el).getPropertyValue(p);
    const box = (el) => { const b = el.getBoundingClientRect(); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height) }; };
    const hist = ['undo', 'redo'].map((a) => { const b = document.querySelector(`[data-lc="${a}"]`); return { a, text: [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(''), svg: Boolean(b.querySelector('svg')), svgW: b.querySelector('svg') ? cs(b.querySelector('svg'), 'width') : null, ...box(b), cls: b.className }; });
    const subTabs = [...document.querySelectorAll('.ledit__sub .rtabs__tab')].map((t) => ({ text: t.textContent.trim(), ...box(t), bg: cs(t, 'background-color'), font: cs(t, 'font-size'), borderRight: cs(t, 'border-right-width') + ' ' + cs(t, 'border-right-style'), borderLeft: cs(t, 'border-left-width'), borderTop: cs(t, 'border-top-width'), shadow: cs(t, 'box-shadow'), radius: cs(t, 'border-radius'), outline: cs(t, 'outline-width') }));
    const bar = document.querySelector('.ledit__sub .rtabs');
    const subBar = bar ? { ...box(bar), border: cs(bar, 'border-top-width') + ' ' + cs(bar, 'border-top-style') + ' ' + cs(bar, 'border-top-color'), radius: cs(bar, 'border-radius'), shadow: cs(bar, 'box-shadow'), bg: cs(bar, 'background-color') } : null;
    const ltabs = [...document.querySelectorAll('.ltabs .ltab')].map((t) => ({ text: t.querySelector('.rtabs__tab').textContent.trim(), hidden: t.hidden }));
    const more = document.querySelector('.ltabs__more');
    const folded = more && !more.hidden ? [...more.querySelectorAll('.menu__item')].map((i) => i.textContent.trim()) : [];
    const glyphButtons = [...document.querySelectorAll('button:not(.drawer__close), a')].map((b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('')).filter((t) => /^[^\w\s]{1,2}$/.test(t));
    const buttonHeights = [...document.querySelectorAll('.ledit__bar button, .ledit__bar a, .ledit__sub button, .ledit__sub a')].map((b) => ({ t: (b.textContent.trim() || b.getAttribute('aria-label') || '').slice(0, 24), h: Math.round(b.getBoundingClientRect().height) }));
    return { hist, subBar, subTabs, ltabs, folded, glyphButtons, buttonHeights };
  });
  fs.writeFileSync(`${OUT}/editor-${W}.json`, JSON.stringify(m, null, 1));
  await page.locator('.ledit__bar').screenshot({ path: `${EVID}/${FASE}-barra-superior-${W}.png`, animations: 'disabled' });
  await page.locator('.ledit__sub').screenshot({ path: `${EVID}/${FASE}-subcabecera-${W}.png`, animations: 'disabled' });
  await page.locator('.ltabs').screenshot({ path: `${EVID}/${FASE}-barra-pestanas-${W}.png`, animations: 'disabled' });
  await page.screenshot({ path: `${EVID}/${FASE}-editor-${W}.png`, animations: 'disabled', caret: 'hide' });
  expect(m.subTabs.length).toBe(2);
});
