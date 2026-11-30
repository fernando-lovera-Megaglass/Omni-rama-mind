// Propiedades HubSpot sin decoración y filtro honesto (tarea user-filtro-pais-decoracion, 30-nov-2026).
// (1) augment() no inventa valores de muestra para las propiedades marcadas hubspot (HUBSPOT_CUSTOM_METADATA):
//     «País» (pais) queda vacío hasta que haya datos reales; un valor real se conserva y no cuenta como decorado.
// (2) En modo servidor, con «pais» nulo en toda la base, el filtro País = MEXICO da 0 registros y el estado vacío
//     («No hay contactos que coincidan con los filtros»); con valores reales devuelve solo esos registros.
// (3) Cuando la base no puede expresar las condiciones (dos grupos O), el respaldo en memoria aplica las mismas
//     condiciones a lo que muestra: nunca una lista completa con el filtro activo.
// Run: node scripts/smoke-pais-decoracion.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[pais]', ...a);
const fail = (msg) => { console.error(`[pais] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main class="content" id="list-root"></main><div id="scrim"></div></body>', { url: 'http://localhost/contacts/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.location = dom.window.location;
globalThis.history = dom.window.history;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Event = dom.window.Event;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.FormData = dom.window.FormData;
globalThis.URL = dom.window.URL;
globalThis.Blob = dom.window.Blob;
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
dom.window.confirm = () => true;
const $ = (id) => document.getElementById(id);
const q = (sel) => document.querySelector(sel);
const qa = (sel) => [...document.querySelectorAll(sel)];
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = () => qa('#rows tr[data-id]');
const ids = () => rows().map((tr) => Number(tr.dataset.id));
const paisCells = () => rows().map((tr) => text(tr.querySelector('td[data-key="pais"]')));
const EMPTY_CELL = (v) => !v || v === '—' || v === '--'; // an empty cell shows the «—» placeholder

// ---------- (1) catálogo y decoración ----------
const P = await import(resolve(here, '../src/properties.js'));
P.loadCustomProperties([]); // la tabla custom_properties de contactos está vacía en la cuenta
const data = await import(resolve(here, '../src/data.js'));
const pais = P.propertyList('contacts').find((p) => p.key === 'pais');
if (!pais || !pais.hubspot || pais.custom || pais.kind !== 'enum') fail(`«País» debe ser una propiedad hubspot del catálogo (enum, custom:false): ${JSON.stringify(pais && { hubspot: Boolean(pais.hubspot), custom: pais.custom, kind: pais.kind })}`);
const base = { id: 1, name: 'Prueba Uno', first: 'Prueba', last: 'Uno', email: 'prueba@ejemplo.com', phone: '', owner: 'Fernando L.', created: '2026-11-01T10:00:00Z' };
const r1 = data.rowFromDb('contacts', { ...base, extra: {} });
const hubspotKeys = Object.keys(P.HUBSPOT_CUSTOM_METADATA.contacts);
const decorated = hubspotKeys.filter((k) => r1[k] !== undefined && r1[k] !== null);
if (decorated.length) fail(`augment() decora propiedades hubspot de contactos: ${decorated.join(', ')}`);
if (r1.hs_email_domain !== 'ejemplo.com') fail(`las propiedades de catálogo que no son hubspot siguen con su muestra (hs_email_domain = ${r1.hs_email_domain})`);
if (data.isDecorated('contacts', r1, 'pais')) fail('isDecorated() no puede marcar «pais» como decorado');
const r2 = data.rowFromDb('contacts', { ...base, id: 2, extra: { pais: 'MEXICO' } });
if (r2.pais !== 'MEXICO' || data.isDecorated('contacts', r2, 'pais')) fail(`un valor real de «pais» se conserva y no cuenta como decorado (${r2.pais}, decorado=${data.isDecorated('contacts', r2, 'pais')})`);
const t1 = data.rowFromDb('tickets', { id: 1, subject: 'Prueba', status: 'new', created: '2026-11-01T10:00:00Z', extra: {} });
const tDecorated = Object.keys(P.HUBSPOT_CUSTOM_METADATA.tickets).filter((k) => t1[k] !== undefined && t1[k] !== null);
if (tDecorated.length) fail(`augment() decora propiedades hubspot de tickets: ${tDecorated.join(', ')}`);
const demoWithPais = data.allContacts().filter((c) => c.pais !== undefined && c.pais !== null).length;
if (demoWithPais) fail(`en modo demo ${demoWithPais} contactos traen «pais» inventado`);
log(`(1) sin decoración: ${hubspotKeys.length} propiedades hubspot de contactos y ${Object.keys(P.HUBSPOT_CUSTOM_METADATA.tickets).length} de tickets quedan vacías; el valor real se conserva; hs_email_domain sigue con muestra`);

// ---------- cliente Supabase falso: 423 contactos con «pais» nulo (como la base real el 30-nov-2026) ----------
const OWNERS = ['Fernando L.', 'Sofía R.', 'Diego G.'];
const DB = Array.from({ length: 423 }, (_, i) => {
  const n = i + 1;
  return { id: n, name: `Contacto ${n}`, first: 'Contacto', last: String(n), email: `contacto${n}@ejemplo.com`, phone: '', owner: OWNERS[n % 3], status: 'new', created: new Date(Date.UTC(2026, 9, 1 + (n % 28))).toISOString(), deleted_at: null, extra: {} };
});
const colValue = (r, col) => (col.startsWith('extra->>') ? (r.extra || {})[col.slice(8)] : r[col]);
const likeRe = (pattern) => new RegExp(`^${String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\\([%_])/g, '$1').replace(/%/g, '.*').replace(/_/g, '.')}$`, 'i');
function runQuery(table, ops) {
  if (table !== 'contacts') return { data: [], count: 0, error: null };
  let list = DB.slice();
  let count = null;
  let range = null;
  const test = (op, col, val) => (r) => {
    const v = colValue(r, col);
    switch (op) {
      case 'is': return val === null ? v === null || v === undefined : v === val;
      case 'eq': return String(v) === String(val);
      case 'neq': return String(v) !== String(val);
      case 'gt': return v > val;
      case 'gte': return v >= val;
      case 'lt': return v < val;
      case 'lte': return v <= val;
      case 'in': return (Array.isArray(val) ? val : String(val).replace(/^\(|\)$/g, '').split(',').map((s) => s.replace(/^"|"$/g, ''))).map(String).includes(String(v));
      case 'ilike': return likeRe(val).test(String(v ?? ''));
      default: return true;
    }
  };
  ops.forEach(([name, ...args]) => {
    if (name === 'select') { if (args[1] && args[1].count) count = true; } else if (name === 'not') { const [col, op, val] = args; const t = test(op, col, val); list = list.filter((r) => !t(r)); } else if (['is', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'ilike'].includes(name)) { list = list.filter(test(name, args[0], args[1])); } else if (name === 'or') {
      const parts = String(args[0]).split(',').map((p) => { const m = /^([^.]+(?:->>[^.]+)?)\.([a-z]+)\.(.*)$/.exec(p); return m ? [m[1], m[2], m[3]] : null; }).filter(Boolean);
      list = list.filter((r) => parts.some(([col, op, val]) => test(op, col, val)(r)));
    } else if (name === 'order') { const [col, opts] = args; const asc = !opts || opts.ascending !== false; list.sort((a, b) => { const x = colValue(a, col); const y = colValue(b, col); if (x === y) return 0; if (x === null || x === undefined) return 1; if (y === null || y === undefined) return -1; return (x > y ? 1 : -1) * (asc ? 1 : -1); }); } else if (name === 'range') { range = [args[0], args[1]]; } else if (name === 'limit') { range = [0, args[0] - 1]; }
  });
  const total = list.length;
  const out = range ? list.slice(range[0], range[1] + 1) : list;
  return { data: out.map((r) => JSON.parse(JSON.stringify(r))), count: count ? total : null, error: null };
}
const calls = [];
const fake = { from: (table) => { const ops = []; const b = { table, ops }; ['select', 'is', 'not', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'or', 'ilike', 'order', 'range', 'limit'].forEach((m) => { b[m] = (...args) => { ops.push([m, ...args]); return b; }; }); b.then = (res, rej) => { const out = runQuery(table, ops); calls.push({ table, ops, rows: out.data.length }); return Promise.resolve(out).then(res, rej); }; return b; } };
const has = (call, name, pred) => call.ops.some((op) => op[0] === name && (!pred || pred(op)));
const last = () => calls[calls.length - 1];

// ---------- (2) la lista de Contactos en modo servidor, con la columna «País» ----------
mem['crm:contacts:prefs'] = JSON.stringify({ columns: ['name', 'email', 'phone', 'owner', 'pais'] });
const SL = await import(resolve(here, '../src/server-list.js'));
SL.setListClient(fake);
if (!SL.serverListEnabled('contacts')) fail('server mode must be on with an injected client');
await import(resolve(here, '../src/contacts.js'));
await wait(80);
if (rows().length !== 25) fail(`una página de 25 filas al abrir (hay ${rows().length})`);
if (!q('#head-row th[data-key="pais"]')) fail('la columna «País» no está en la tabla');
const filled = paisCells().filter((v) => !EMPTY_CELL(v));
if (filled.length) fail(`la columna «País» muestra valores con «pais» nulo en la base: ${[...new Set(filled)].join(', ')}`);
log('(2) columna «País» vacía en las 25 filas de la página (base con pais nulo)');

// panel «Todos los filtros»: País es cualquiera de MEXICO
const condEl = (g, j) => document.querySelectorAll(`.advg[data-g="${g}"] .advc`)[j - 1];
const field = (g, j, k) => { const c = condEl(g, j); const el = c && c.querySelector(`[data-k="${k}"]`); if (!el) fail(`missing field ${k} in group ${g} condition ${j}`); return el; };
const setIn = (g, j, k, value) => { const el = field(g, j, k); el.value = value; el.dispatchEvent(new dom.window.Event('input', { bubbles: true })); };
const checkIn = (g, j, value) => { const box = condEl(g, j).querySelector(`[data-multi][value="${value}"]`); if (!box) fail(`missing checkbox ${value}`); box.checked = true; box.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
const openPanel = () => { click(q('.quickbar [data-action="advanced"]')); if (!$('adv-drawer').classList.contains('is-open')) fail('el panel de filtros no abre'); };
const apply = async () => { click($('adv-apply')); await wait(120); };
const emptyState = () => ({ visible: !$('empty').hidden, text: text($('empty')) });

openPanel();
setIn(0, 1, 'key', 'pais');
if (field(0, 1, 'op').value !== 'anyof') fail(`operador de un enum: ${field(0, 1, 'op').value}`);
checkIn(0, 1, 'MEXICO');
await apply();
const mx = last();
if (!has(mx, 'in', (op) => op[1] === 'extra->>pais' && op[2].includes('MEXICO'))) fail(`la condición viaja a la base como in(extra->>pais): ${JSON.stringify(mx.ops.filter((o) => o[0] === 'in'))}`);
if (rows().length !== 0) fail(`País = MEXICO con todo nulo debe dar 0 filas (hay ${rows().length}; valores ${[...new Set(paisCells())].join(', ')})`);
if (text($('total-pill')) !== '0 contactos') fail(`la píldora debe decir «0 contactos»: ${text($('total-pill'))}`);
if (!emptyState().visible || !emptyState().text.includes('No hay contactos que coincidan con los filtros')) fail(`estado vacío con filtros: ${JSON.stringify(emptyState())}`);
if ($('adv-pill').hidden || text($('adv-count')) !== '1') fail('la píldora «Filtros avanzados 1» debe seguir activa');
log('(2) País = MEXICO con la base sin valores: consulta in(extra->>pais), 0 contactos y estado vacío «No hay contactos que coincidan con los filtros»');

// con valores reales, el mismo filtro devuelve solo esos registros (se cambia la condición a USA y de vuelta a
// MEXICO: una condición idéntica no vuelve a consultar)
[5, 12, 300].forEach((n) => { DB[n - 1].extra.pais = 'MEXICO'; });
DB[19].extra.pais = 'USA';
const toggle = (g, j, value, on) => { const box = condEl(g, j).querySelector(`[data-multi][value="${value}"]`); if (!box) fail(`missing checkbox ${value}`); box.checked = on; box.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
openPanel();
toggle(0, 1, 'MEXICO', false);
toggle(0, 1, 'USA', true);
await apply();
if (JSON.stringify(ids()) !== JSON.stringify([20]) || paisCells()[0] !== 'USA') fail(`País = USA con un contacto real: ${JSON.stringify(ids())} / ${paisCells().join(', ')}`);
openPanel();
toggle(0, 1, 'USA', false);
toggle(0, 1, 'MEXICO', true);
await apply();
if (JSON.stringify(ids()) !== JSON.stringify([5, 12, 300])) fail(`con tres contactos reales en MEXICO el filtro muestra ${JSON.stringify(ids())}`);
if (paisCells().some((v) => v !== 'MEXICO')) fail(`la columna muestra el valor real: ${paisCells().join(', ')}`);
if (text($('total-pill')) !== '3 contactos') fail(`píldora: ${text($('total-pill'))}`);
log('(2) con valores reales: País = USA → [20]; País = MEXICO → [5, 12, 300], columna con el valor real');

// ---------- (3) respaldo en memoria: dos grupos O (la base no lo expresa) ----------
click(q('[data-action="adv-clear-all"]'));
await wait(120);
if (rows().length !== 25 || $('adv-pill').hidden === false) fail(`sin filtros vuelve la página completa (${rows().length} filas)`);
openPanel();
setIn(0, 1, 'key', 'pais');
checkIn(0, 1, 'MEXICO');
click($('adv-add-group'));
setIn(1, 1, 'key', 'pais');
checkIn(1, 1, 'USA');
const before = calls.length;
await apply();
if (calls.length !== before) fail('dos grupos O no pueden viajar como una consulta exacta (no debe haber consulta nueva)');
// en memoria la lista sigue el orden de la vista (fecha de creación descendente), así que se comparan los conjuntos
const got = ids().slice().sort((a, b) => a - b);
if (JSON.stringify(got) !== JSON.stringify([5, 12, 20])) fail(`el respaldo en memoria debe aplicar las condiciones a la página mostrada: esperaba {5, 12, 20}, hay ${rows().length} filas ${JSON.stringify(ids().slice(0, 8))}…`);
const cellOf = (id) => text(rows().find((tr) => Number(tr.dataset.id) === id).querySelector('td[data-key="pais"]'));
if (cellOf(5) !== 'MEXICO' || cellOf(12) !== 'MEXICO' || cellOf(20) !== 'USA') fail(`valores: ${[5, 12, 20].map(cellOf).join(', ')}`);
if (text($('total-pill')) !== '3 contactos') fail(`píldora del respaldo: ${text($('total-pill'))}`);
log('(3) dos grupos O (MEXICO) o (USA): sin consulta, el respaldo filtra en memoria → 3 filas {5, 12, 20}');

// y con «pais» nulo otra vez: el respaldo da 0 filas y el estado vacío, nunca la lista completa con el filtro activo
DB.forEach((r) => { delete r.extra.pais; });
click(q('[data-action="adv-clear-all"]'));
await wait(120);
if (rows().length !== 25) fail(`sin filtros: ${rows().length} filas`);
openPanel();
setIn(0, 1, 'key', 'pais');
checkIn(0, 1, 'MEXICO');
click($('adv-add-group'));
setIn(1, 1, 'key', 'pais');
checkIn(1, 1, 'USA');
await apply();
if (rows().length !== 0) fail(`respaldo con todo nulo: ${rows().length} filas con el filtro activo (lista mezclada)`);
if (!emptyState().visible || !emptyState().text.includes('No hay contactos que coincidan con los filtros')) fail(`estado vacío del respaldo: ${JSON.stringify(emptyState())}`);
if (text($('total-pill')) !== '0 contactos') fail(`píldora: ${text($('total-pill'))}`);
if ($('adv-pill').hidden || text($('adv-count')) !== '2') fail('la píldora «Filtros avanzados 2» debe seguir activa');
log('(3) respaldo con la base sin valores: 0 contactos y estado vacío, filtro activo');

console.log('[pais] OK');
process.exit(0);
