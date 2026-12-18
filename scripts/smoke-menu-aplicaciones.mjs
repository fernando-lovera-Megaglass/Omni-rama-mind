// Prueba del menú de aplicaciones de la barra superior (ícono de la tienda): «Aplicaciones conectadas» y el
// estado de cada conexión, más las opciones pedidas por el usuario. Hecho por Orlando Genaro Flores (16-dic-2026).
// Run: node scripts/smoke-menu-aplicaciones.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[menu-aplicaciones]', ...a);
const fail = (msg) => { console.error(`[menu-aplicaciones] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body><nav id="sidenav"></nav><header id="topbar" class="topbar"></header></body>', { url: 'http://localhost/tasks/', pretendToBeVisual: true });
for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'MouseEvent', 'CustomEvent']) globalThis[k] = k === 'window' ? dom.window : dom.window[k];
globalThis.matchMedia = dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

const I = await import(resolve(here, '../src/settings-integrations.js'));
const shell = await import(resolve(here, '../src/shell.js'));
const fake = (tables, user = { id: 'u1' }) => ({
  auth: { getUser: async () => ({ data: { user }, error: null }) },
  from: (t) => { const q = { select: () => q, eq: () => q, then: (ok) => ok({ data: tables[t] || [], error: null }) }; return q; },
});

// 1) Estado corto por conexión.
const ok = await I.connectionSummary(fake({ connected_accounts: [{ id: 1, status: 'active' }] }));
if (ok.map((r) => `${r.name}:${r.status}`).join() !== 'Gmail:Conectada,Twilio:No conectada') fail(`estado: ${JSON.stringify(ok)}`);
const bad = await I.connectionSummary(fake({ connected_accounts: [{ id: 1, status: 'error' }] }));
if (bad[0].status !== 'Error') fail('una conexión con fallo se marca «Error»');
const out = await I.connectionSummary(fake({}, null));
if (!out.every((r) => /Inicia sesión/.test(r.error))) fail('sin sesión lo dice');
log('estado: Gmail conectada, Twilio no conectada; con fallo «Error»; sin sesión avisa');

// 2) La barra superior: las opciones del menú, sus enlaces y las aplicaciones visitadas.
shell.mountShell({ root: '../', active: 'crm' });
const btn = document.getElementById('apps-btn');
const panel = document.getElementById('apps-panel');
if (!btn || !panel) fail('el ícono tiene su menú');
if (document.querySelector('.topbar [data-soon="Marketplace"]')) fail('el ícono ya no abre «en construcción»');
const labels = [...panel.querySelectorAll('.menu__item:not([data-app])')].map((x) => x.textContent.trim()).join('|');
if (labels !== 'Mercado de Omni|Aplicaciones conectadas|Descargas del mercado|Agentes agregados|Ver todo') fail(`opciones: ${labels}`);
const hrefs = [...panel.querySelectorAll('a.menu__item')].map((x) => x.getAttribute('href')).join('|');
if (hrefs !== '../marketplace/|../settings/#int-connected|../settings/#account-marketplace|../settings/#int-connected') fail(`enlaces: ${hrefs}`);
const openMenu = async () => { btn.click(); await new Promise((r) => setTimeout(r, 300)); return panel.querySelector('[data-apps-status]').textContent; };
const first = await openMenu();
if (!/Tus aplicaciones/.test(first) || !/Gmail/.test(first) || !/Twilio/.test(first)) fail(`sin visitas: «${first}»`);
panel.querySelector('[data-app="twilio"]').click();
if (mem['crm:apps:recent'] !== '["twilio"]') fail('la visita se guarda al momento, antes de cambiar de página');
I.recordAppVisit('gmail'); I.recordAppVisit('twilio'); I.recordAppVisit('gmail'); I.recordAppVisit('otra');
if (I.recentApps().join() !== 'gmail,twilio') fail(`recientes: ${I.recentApps()}`);
mem['crm:apps:recent'] = '["twilio"]';
const second = await openMenu();
if (!/Aplicaciones visitadas recientemente/.test(second) || !/Twilio/.test(second) || /Gmail/.test(second)) fail(`con visitas: «${second}»`);
panel.querySelector('[data-soon="Agentes agregados"]').click();
if (!/Agentes agregados/.test(document.getElementById('soon')?.textContent || '')) fail('aviso en construcción');
log(`menú: ${labels}; recientes y aviso en construcción`);
log('OK');
process.exit(0);
