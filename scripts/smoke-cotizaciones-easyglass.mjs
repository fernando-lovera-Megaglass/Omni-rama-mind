// Prueba del menú «Cotizaciones» del correo con cotizaciones reales de EasyGlass (hecho por Orlando Genaro Flores):
// ya no hay cotizaciones inventadas; al abrir el menú se pregunta a la función easyglass-quotes por la empresa
// del destinatario, se listan folio — proyecto — importe (estatus) y al elegir una se inserta su resumen.
// Sin EasyGlass conectado (503 not_configured o sin cliente) se avisa «EasyGlass no está conectado».
// Run: node scripts/smoke-cotizaciones-easyglass.mjs
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[cotizaciones-easyglass]', ...a);
const fail = (msg) => { console.error(`[cotizaciones-easyglass] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main class="content"></main><div id="scrim"></div></body>', { url: 'http://localhost/contacts/', pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.location = dom.window.location;
globalThis.history = dom.window.history;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Event = dom.window.Event;
globalThis.KeyboardEvent = dom.window.KeyboardEvent;
globalThis.URL = dom.window.URL;
globalThis.Blob = dom.window.Blob;
const q = (sel) => document.querySelector(sel);
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const tick = () => new Promise((r) => setTimeout(r, 0));

const src = readFileSync(resolve(here, '../src/compose.js'), 'utf8');
if (/Cotización #1042|Mamparas Hogar Luz|Crear cotización nueva/.test(src)) fail('quedan cotizaciones inventadas en compose.js');

const data = await import(resolve(here, '../src/data.js'));
const EQ = await import(resolve(here, '../src/easyglass-quotes.js'));
const calls = [];
let reply = { data: { quotes: [
  { id: 135548, folio: 10220, cliente: 'Fairmont Mayakoba', proyecto: '22 cristales', total: 58884.21, moneda: 'MXN', fecha: '2026-12-07', estatus: 'Pendiente' },
  { id: 135001, folio: 10101, cliente: 'Fairmont Mayakoba', proyecto: 'Barandal', total: 1200, moneda: 'USD', fecha: '2026-11-20', estatus: 'Aprobado' },
] }, error: null };
EQ.setQuotesClient({ functions: { invoke: async (name, opts) => { calls.push([name, opts.body]); return reply; } } });

const C = await import(resolve(here, '../src/compose.js'));
const contact = data.allContacts().find((c) => c.company) || data.allContacts()[0];
C.openCompose({ to: contact.name, email: contact.email, firstName: contact.first, company: contact.company, contactId: contact.id });
const panel = () => q('#cmp-quote-panel');
const openMenu = async () => {
  if (q('[data-quotes-menu]').classList.contains('is-open')) click(q('[data-quotes-menu] > button')); // cerrarlo primero
  click(q('[data-quotes-menu] > button'));
  await tick(); await tick();
};

await openMenu();
if (!calls.length || calls[0][0] !== 'easyglass-quotes') fail('al abrir el menú se llama a la función easyglass-quotes');
const searched = calls[0][1].q;
if (!searched || ![contact.company, contact.name].includes(searched)) fail(`se busca por la empresa o el nombre del destinatario (buscó «${searched}»)`);
const items = [...panel().querySelectorAll('[data-quote]')];
if (items.length !== 2 || !text(items[0]).startsWith('Folio 10220 — 22 cristales — MXN') || !text(items[0]).endsWith('(Pendiente)')) fail(`lista de cotizaciones: ${items.map(text).join(' | ')}`);
log('menú con cotizaciones reales:', items.map(text).join(' | '));

click(items[0]);
const body = q('#cmp-text').innerHTML;
if (!body.includes('Cotización folio 10220') || !body.includes('Fairmont Mayakoba') || !body.includes('2026-12-07') || body.includes('135548')) fail(`resumen insertado: ${body}`);
log('al elegirla se inserta el resumen (sin el id interno)');

reply = { data: { quotes: [] }, error: null };
await openMenu();
if (!/Sin cotizaciones en EasyGlass/.test(text(panel()))) fail(`sin resultados: ${text(panel())}`);

reply = { data: null, error: { context: { status: 503, json: async () => ({ code: 'not_configured', error: 'falta el secreto' }) } } };
await openMenu();
if (text(panel()) !== 'EasyGlass no está conectado' || panel().querySelector('[data-quote]')) fail(`sin conectar: ${text(panel())}`);
log('sin conexión avisa:', text(panel()));

reply = { data: null, error: { context: { status: 502, json: async () => ({ code: 'easyglass', error: 'EasyGlass no respondió (HTTP 500).' }) } } };
await openMenu();
if (text(panel()) !== 'EasyGlass no respondió (HTTP 500).') fail(`error de EasyGlass: ${text(panel())}`);

// «Insertar › Cotización» abre el mismo menú real.
reply = { data: { quotes: [{ id: 1, folio: 7, cliente: 'X', proyecto: 'Ventanas', total: 10, moneda: 'MXN', fecha: '2026-12-01', estatus: 'Nuevo' }] }, error: null };
click(q('[data-open-quotes]'));
await tick(); await tick();
if (!q('[data-quotes-menu]').classList.contains('is-open') || panel().querySelectorAll('[data-quote]').length !== 1) fail('«Insertar › Cotización» abre el menú de cotizaciones');

EQ.setQuotesClient(null);
const off = await EQ.fetchQuotes({ q: 'algo' });
if (off.ok || off.reason !== 'not_configured') fail('sin cliente de Supabase no hay conexión');
log('«Insertar › Cotización» abre el menú; sin Supabase: no conectado');
console.log('[cotizaciones-easyglass] OK');
