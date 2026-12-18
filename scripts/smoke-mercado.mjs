// Prueba del Mercado de Omni (marketplace/): pestañas, buscador, tarjetas y que cada enlace lleve a algo que existe.
// Hecho por Orlando Genaro Flores (16-dic-2026). Run: node scripts/smoke-mercado.mjs
import { JSDOM } from 'jsdom';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[mercado]', ...a);
const fail = (msg) => { console.error(`[mercado] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body><nav id="sidenav"></nav><header id="topbar" class="topbar"></header><main id="market-root"></main></body>', { url: 'http://localhost/marketplace/', pretendToBeVisual: true });
for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'Node']) globalThis[k] = k === 'window' ? dom.window : dom.window[k];
globalThis.matchMedia = dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
const wait = (ms = 50) => new Promise((r) => setTimeout(r, ms));

await import(resolve(here, '../src/marketplace.js'));
await wait();
const root = document.getElementById('market-root');
const cards = () => [...root.querySelectorAll('.wfc__card')];
const titles = () => [...root.querySelectorAll('.mkt__section h2')].map((x) => x.textContent).join('|');
const go = async (tab) => { root.querySelector(`[data-tab="${tab}"]`).click(); await wait(); };

if (titles() !== 'Aplicaciones|Plantillas de workflow|Plantillas de mensaje|Plantillas de correo de marketing|Secuencias preelaboradas') fail(`secciones: ${titles()}`);
if (/{{|undefined/.test(root.textContent)) fail('hay códigos sin resolver en las tarjetas');
const seen = new Set();
const totals = {};
for (const tab of ['aplicaciones', 'workflows', 'plantillas', 'secuencias']) {
  await go(tab);
  if (!root.querySelector(`[data-tab="${tab}"].is-active`)) fail(`pestaña ${tab}`);
  totals[tab] = cards().length;
  cards().forEach((c) => seen.add(c.getAttribute('href')));
}
if (JSON.stringify(totals) !== '{"aplicaciones":3,"workflows":4,"plantillas":11,"secuencias":7}') fail(`tarjetas: ${JSON.stringify(totals)}`);
[...root.querySelectorAll('.menu__item')].forEach((a) => seen.add(a.getAttribute('href')));
for (const href of seen) {
  const path = new URL(href, 'http://localhost/marketplace/').pathname;
  if (!existsSync(resolve(here, `..${path}index.html`))) fail(`enlace sin página: ${href}`);
}
log(`tarjetas: ${JSON.stringify(totals)}; ${seen.size} enlaces con página`);

await go('aplicaciones');
root.querySelector('[data-app="twilio"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
if (mem['crm:apps:recent'] !== '["twilio"]') fail('abrir una aplicación cuenta como visita');
await go('inicio');
const q = root.querySelector('#market-q');
const search = (v) => { q.value = v; q.dispatchEvent(new dom.window.Event('input', { bubbles: true })); };
search('cotizacion');
if (!cards().length || !cards().some((c) => /Envío de cotización/.test(c.textContent))) fail('el buscador ignora acentos');
search('zzz');
if (!/No hay resultados para «zzz»/.test(root.textContent)) fail('sin resultados');
search('');
if (cards().length !== 19) fail(`inicio completo: ${cards().length}`);
log('visita, buscador y vacío');
log('OK');
process.exit(0);
