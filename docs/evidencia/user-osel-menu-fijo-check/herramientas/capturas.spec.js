// Capturas (FASE=antes|despues) del menú del selector de propietario en celda y de las palomitas, modo demo, 1440 y 1280:
//   1) /tasks/: abrir la celda «Asignada a» (menú fijo), medir panel vs campo; hacer scroll vertical de la página y
//      volver a medir (antes: el menú se queda donde estaba; después: sigue anclado bajo el campo); scroll hasta que la
//      celda salga de la vista (después: se cierra).
//   2) zoom de la opción elegida del selector de propietario (✓ de texto vs icono «check») y del selector de propiedad.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-osel-menu-fijo-check';
const MED = `/tmp/omf-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const box = async (loc) => { const b = await loc.boundingBox(); return b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 } : null; };
const shot = async (page, name, clip, full = false) => { if (!clip && !full) { console.log(`[captura ${name}] sin zona visible`); return; } try { await page.screenshot({ path: `${OUT}/${FASE}-${name}.png`, ...(clip ? { clip } : {}), fullPage: full }); } catch (e) { console.log(`[captura ${name}] ${e.message.split('\n')[0]}`); } };
const clipOf = (b, pad = 8, maxH = 900) => (b && b.w > 0 && b.h > 0 ? { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.w + 2 * pad, height: Math.min(b.h + 2 * pad, maxH) } : null);
const union = (a, b, pad = 8) => { if (!a) return clipOf(b, pad); if (!b) return clipOf(a, pad); const x = Math.min(a.x, b.x) - pad; const y = Math.min(a.y, b.y) - pad; return { x: Math.max(0, x), y: Math.max(0, y), width: Math.max(a.x + a.w, b.x + b.w) + pad - Math.max(0, x), height: Math.max(a.y + a.h, b.y + b.h) + pad - Math.max(0, y) }; };
const geom = (page) => page.evaluate(() => {
  const btn = document.querySelector('.osel--cell .osel__btn');
  const panel = document.querySelector('.osel--cell .osel__panel');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) }; };
  const b = r(btn); const p = r(panel);
  return { btn: b, panel: p, open: Boolean(panel && !panel.hidden), gap: b && p ? p.y - b.bottom : null, scrollY: Math.round(window.scrollY), check: document.querySelector('.osel--cell .osel__opt.is-selected .osel__check')?.innerHTML.trim().slice(0, 40) };
});

test.describe.configure({ mode: 'serial' });

test(`${FASE}: menú del propietario en celda y scroll`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  await page.goto('/tasks/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  const m = { fase: FASE, w, scrollable: await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight) };
  // la celda «Asignada a» de la 3.ª fila: clic en el relleno de la celda (no en el avatar ni el nombre)
  const td = page.locator('#rows tr[data-id]').nth(2).locator('td[data-key="owner"]');
  await td.click({ position: { x: 4, y: 24 } });
  await page.locator('.osel--cell .osel__panel:not([hidden])').waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  m.abierto = await geom(page);
  await shot(page, `celda-menu-${w}`, union(m.abierto.btn, m.abierto.panel, 24));
  const opt = page.locator('.osel--cell .osel__opt.is-selected');
  if (await opt.count()) await shot(page, `palomita-propietario-${w}`, clipOf(await box(opt), 6, 80));
  // scroll vertical de la página con el menú abierto
  await page.mouse.wheel(0, 160);
  await page.waitForTimeout(400);
  m.trasScroll = await geom(page);
  await shot(page, `celda-menu-tras-scroll-${w}`, m.trasScroll.panel ? union(m.trasScroll.btn, m.trasScroll.panel, 24) : null);
  // scroll hasta que la celda salga por arriba
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(400);
  m.fueraDeVista = await geom(page);
  m.celdaSigueAbierta = await page.locator('.osel--cell').count();
  await shot(page, `celda-menu-fuera-${w}`, null, false);
  await page.screenshot({ path: `${OUT}/${FASE}-celda-menu-fuera-${w}.png` });
  fs.writeFileSync(`${MED}/celda-${w}.json`, JSON.stringify(m, null, 2));
  console.log(`[${FASE} celda ${w}]`, JSON.stringify(m));
});

test(`${FASE}: palomita del selector de propiedad`, async ({ page }) => {
  test.setTimeout(120000);
  const w = page.viewportSize().width;
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  // filtros avanzados: la primera fila de condición lleva el selector de propiedad
  await page.locator('[data-action="advanced"]').first().click();
  const trigger = page.locator('.psel__btn').first();
  await trigger.waitFor({ state: 'visible' });
  await trigger.click();
  let panel = page.locator('.psel.is-open .psel__panel').first();
  await panel.waitFor({ state: 'visible' });
  // elegir la primera propiedad y reabrir: la elegida lleva la palomita
  await page.locator('.psel.is-open .psel__opt').first().click();
  await page.waitForTimeout(200);
  await trigger.click();
  panel = page.locator('.psel.is-open .psel__panel').first();
  await panel.waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  const m = { fase: FASE, w };
  m.psel = await page.evaluate(() => { const on = document.querySelector('.psel.is-open .psel__opt.is-selected'); const c = on && on.querySelector('.psel__check'); return { selected: on ? on.textContent.trim().slice(0, 40) : null, check: c ? c.innerHTML.trim().slice(0, 40) : null, checkBox: c ? (() => { const b = c.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; })() : null, color: c ? getComputedStyle(c).color : null }; });
  const on = page.locator('.psel.is-open .psel__opt.is-selected').first();
  if (await on.count()) { await on.scrollIntoViewIfNeeded(); await shot(page, `palomita-propiedad-${w}`, clipOf(await box(on), 6, 80)); }
  await shot(page, `selector-propiedad-${w}`, clipOf(await box(panel), 12, 500));
  fs.writeFileSync(`${MED}/psel-${w}.json`, JSON.stringify(m, null, 2));
  console.log(`[${FASE} psel ${w}]`, JSON.stringify(m));
});
