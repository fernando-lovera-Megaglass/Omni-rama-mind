// Temporal, fuera del repo. Tarea user-editor-tabs-barra-completa. FASE=antes|despues.
// Mide la barra de pestañas de la página en edición (.ltabs) y toma las capturas: barra completa y menú de una
// pestaña abierto, a 1440 y 1280.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-editor-tabs-barra-completa';
const OUT = `/tmp/etb-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

test('barra de pestañas del editor', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const measure = () => page.evaluate(() => {
    const box = (el) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.left), w: Math.round(b.width * 10) / 10, h: Math.round(b.height) }; };
    const bar = document.querySelector('.ltabs');
    const tabs = [...bar.querySelectorAll('.ltab')].map((t) => { const b = t.querySelector('button'); return { text: b.textContent.trim(), ...box(t), btn: box(b), caret: Boolean(b.querySelector('.caret')), flex: getComputedStyle(t).flex, active: t.classList.contains('is-active'), menuItems: [...t.querySelectorAll('.menu__item')].map((i) => i.textContent.trim()) }; });
    const fixed = [...bar.querySelectorAll(':scope > button')].map((b) => ({ label: b.getAttribute('aria-label'), ...box(b), flex: getComputedStyle(b).flex }));
    const used = tabs.reduce((a, t) => a + t.w, 0) + fixed.reduce((a, b) => a + b.w, 0);
    return { bar: box(bar), tabs, fixed, used: Math.round(used), empty: Math.round(bar.getBoundingClientRect().width - used), overflow: bar.scrollWidth > bar.clientWidth + 1 };
  });
  const m = await measure();
  fs.writeFileSync(`${OUT}/ltabs-${W}.json`, JSON.stringify(m, null, 1));
  await page.locator('.ltabs').screenshot({ path: `${EVID}/${FASE}-barra-pestanas-${W}.png`, animations: 'disabled' });
  await page.locator('.ledit__col--middle').screenshot({ path: `${EVID}/${FASE}-columna-central-${W}.png`, animations: 'disabled' });
  // menú de una pestaña (la segunda, que no es la activa)
  const second = page.locator('.ltab:not([hidden])').nth(1);
  const caret = second.locator('.ltab__caret');
  if (await caret.count()) await caret.click(); else await second.locator('button').first().click();
  await page.waitForTimeout(250);
  await page.locator('.ledit__col--middle').screenshot({ path: `${EVID}/${FASE}-menu-pestana-abierto-${W}.png`, animations: 'disabled' });
  const menuState = await page.evaluate(() => [...document.querySelectorAll('.ltab')].map((t) => ({ text: t.querySelector('button').textContent.trim(), open: t.classList.contains('is-open'), visibleItems: [...t.querySelectorAll('.menu__item')].filter((i) => i.offsetParent !== null).map((i) => i.textContent.trim()) })));
  fs.writeFileSync(`${OUT}/ltabs-menu-${W}.json`, JSON.stringify(menuState, null, 1));
  expect(m.tabs.length).toBeGreaterThan(1);
});
