// Filtrar por Pipeline ofrece los pipelines reales de la cuenta (tarea user-filtro-pipeline-real, 4-dic-2026).
// Antes el catálogo de negocios declaraba «Pipeline de ventas» / «Pipeline de renovaciones» (inexistentes) y el filtro
// «es cualquiera de» devolvía 0 negocios; tickets tenía una lista estática que no seguía a los pipelines nuevos.
// (1) assocValueOptions / ownValueOptionsOf resuelven «pipeline» con dealPipelineDefs / ticketPipelineDefs; el catálogo
//     ya no trae opciones estáticas (kind enum conservado); un pipeline creado por el usuario aparece al instante.
// (2) Lista de negocios en JSDOM: las casillas del filtro son los pipelines reales; aplicar FUERZA DE VENTAS devuelve
//     los mismos negocios que el desplegable «Todos los pipelines»; el editor de celda y «Editar» masivo ofrecen los
//     mismos nombres reales. (3) Lo mismo en la lista de tickets con Cotizaciones Proyectos.
// Run: node scripts/smoke-filtro-pipeline-real.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[pipeline-real]', ...a);
const fail = (msg) => { console.error(`[pipeline-real] FAIL: ${msg}`); process.exit(1); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
const useDom = (type) => {
  const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main class="content" id="list-root"></main><div id="scrim"></div></body>', { url: `http://localhost/${type}/`, pretendToBeVisual: true });
  for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'FormData', 'URL', 'Blob', 'MutationObserver', 'customElements', 'Option']) globalThis[k] = dom.window[k];
  dom.window.HTMLElement.prototype.scrollIntoView = function () {};
  dom.window.HTMLElement.prototype.scrollBy = function () {};
  dom.window.confirm = () => true;
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  return dom;
};
const $ = (id) => document.getElementById(id);
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const input = (el, v) => { el.value = v; el.dispatchEvent(new window.Event('input', { bubbles: true })); el.dispatchEvent(new window.Event('change', { bubbles: true })); };
const total = () => Number(text($('total-pill')).split(' ')[0]);
const rows = () => qa('#rows tr[data-id]');

useDom('deals');
const data = await import(resolve(here, '../src/data.js'));
const P = await import(resolve(here, '../src/properties.js'));
const AF = await import(resolve(here, '../src/assoc-filters.js'));
const FE = await import(resolve(here, '../src/filter-editor.js'));

// ---------- (1) fuentes reales, nunca la lista estática ----------
const dealNames = data.dealPipelineDefs().map((p) => p.name);
const ticketNames = data.ticketPipelineDefs().map((p) => p.name);
if (!dealNames.includes('FUERZA DE VENTAS') || dealNames.length < 8) fail(`pipelines reales de negocios: ${dealNames.join(', ')}`);
if (!ticketNames.includes('Cotizaciones Proyectos') || ticketNames.length < 4) fail(`pipelines reales de tickets: ${ticketNames.join(', ')}`);
const opts = (list) => (list || []).map(([v]) => v);
if (!same(opts(AF.assocValueOptions('deals', 'pipeline')), dealNames)) fail(`assocValueOptions(deals, pipeline): ${opts(AF.assocValueOptions('deals', 'pipeline')).join(', ')}`);
if (!same(opts(AF.assocValueOptions('tickets', 'pipeline')), ticketNames)) fail(`assocValueOptions(tickets, pipeline): ${opts(AF.assocValueOptions('tickets', 'pipeline')).join(', ')}`);
if (!same(opts(FE.ownValueOptionsOf('deals', 'pipeline')), dealNames)) fail('ownValueOptionsOf(deals, pipeline) debe caer en la resolución dinámica');
if (!same(opts(FE.ownValueOptionsOf('tickets', 'pipeline')), ticketNames)) fail('ownValueOptionsOf(tickets, pipeline) debe caer en la resolución dinámica');
for (const t of ['deals', 'tickets']) {
  const p = P.propertyMap(t).pipeline;
  if (!p || p.kind !== 'enum' || (Array.isArray(p.options) && p.options.length)) fail(`el catálogo de ${t} conserva «pipeline» como enum sin opciones estáticas (${JSON.stringify(p && { kind: p.kind, options: p.options })})`);
}
const bad = ['Pipeline de ventas', 'Pipeline de renovaciones'];
if (bad.some((b) => opts(AF.assocValueOptions('deals', 'pipeline')).includes(b))) fail('los pipelines falsos no deben aparecer');
log(`(1) negocios → ${dealNames.length} pipelines reales; tickets → ${ticketNames.length}; catálogo sin opciones estáticas; ownValueOptionsOf y assocValueOptions coinciden`);

// ---------- (2) la lista de negocios ----------
await import(resolve(here, '../src/deals.js'));
await wait(40);
const WANT = 'FUERZA DE VENTAS';
if (!rows().length) fail('la lista de negocios de demo está vacía');
// el desplegable «Todos los pipelines»: la referencia del conteo (la vista actual, «Mis negocios», ya acota la lista)
const dropdownCountOf = (name) => { click($('pipeline-pill')); click(q(`[data-pipeline="${name}"]`)); const n = total(); click($('pipeline-pill')); click(q('[data-pipeline=""]')); return n; };
click($('pipeline-pill'));
const menuPipelines = qa('[data-pipeline]').map((b) => b.dataset.pipeline).filter(Boolean);
click(q('[data-pipeline=""]'));
if (!same(menuPipelines, dealNames)) fail(`desplegable de pipelines: ${menuPipelines.join(', ')}`);
const dropdownCount = dropdownCountOf(WANT);
const expected = dropdownCount;
if (!expected) fail(`el desplegable no da negocios en ${WANT}`);
await wait(30);
// «Todos los filtros» → Pipeline «es cualquiera de»
click(q('.quickbar .icon-btn[data-action="advanced"]'));
const row = () => q('#adv-groups .advc');
input(row().querySelector('[data-k="key"]'), 'pipeline');
await wait(20);
const boxes = qa('#adv-groups .advc [data-multi]').map((b) => b.value);
if (!same(boxes, dealNames)) fail(`casillas del filtro: ${boxes.join(', ')}`);
if (row().querySelector('[data-k="op"]').value !== 'anyof') fail(`operador por defecto: ${row().querySelector('[data-k="op"]').value}`);
const cb = row().querySelector(`[data-multi][value="${WANT}"]`);
cb.checked = true; cb.dispatchEvent(new window.Event('change', { bubbles: true }));
click($('adv-apply'));
await wait(60);
if (total() !== expected) fail(`filtro Pipeline = ${WANT}: ${total()} negocios (el desplegable da ${dropdownCount})`);
const shownPipelines = [...new Set(rows().map((tr) => text(tr.querySelector('td[data-key="pipeline"]')).replace(/\s*✎$/, '')))];
if (!same(shownPipelines, [WANT])) fail(`las filas muestran ${shownPipelines.join(', ')}`);
log(`(2) negocios › filtro Pipeline = ${WANT}: ${total()} negocios = desplegable (${dropdownCount}); casillas = ${boxes.length} pipelines reales`);
// el editor de celda de la columna Pipeline ofrece los mismos nombres
const td = rows()[0].querySelector('td[data-key="pipeline"]');
click(td);
await wait(20);
const cellSel = $('cp-value');
if (!cellSel || cellSel.tagName !== 'SELECT') fail('editor de celda de Pipeline');
const cellOpts = [...cellSel.options].map((o) => o.value).filter(Boolean);
if (!same(cellOpts, dealNames)) fail(`editor de celda: ${cellOpts.join(', ')}`);
document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
// «Editar» masivo: la propiedad Pipeline ofrece los mismos nombres
const checks = qa('.row-check');
[checks[0], checks[1]].forEach((c) => { c.checked = true; c.dispatchEvent(new window.Event('change', { bubbles: true })); });
click(q('.bulk__btn[data-action="bulk-edit"]'));
await wait(20);
const keySel = q('#bulk-form select[name="key"]');
if (!keySel) fail('diálogo de edición masiva');
input(keySel, 'pipeline');
await wait(20);
const bulkOpts = [...q('#bulk-form select[name="value"]').options].map((o) => o.value);
if (!same(bulkOpts, dealNames)) fail(`edición masiva: ${bulkOpts.join(', ')}`);
log(`(2) editor de celda y «Editar» masivo de Pipeline: ${dealNames.length} nombres reales`);
// un pipeline creado por el usuario aparece al instante en el filtro
data.saveDealPipelines([...dealNames, 'SMOKE Pipeline nuevo']);
if (!opts(AF.assocValueOptions('deals', 'pipeline')).includes('SMOKE Pipeline nuevo')) fail('un pipeline nuevo debe aparecer en las opciones del filtro');
log('(2) un pipeline nuevo del usuario entra en las opciones del filtro sin recargar');

// ---------- (3) la lista de tickets ----------
useDom('tickets');
await import(`${pathToFileURL(resolve(here, '../src/tickets.js')).href}?t`);
await wait(40);
const TWANT = 'Cotizaciones Proyectos';
if (!rows().length) fail('la lista de tickets de demo está vacía');
const texpected = dropdownCountOf(TWANT);
if (!texpected) fail(`el desplegable no da tickets en ${TWANT}`);
await wait(30);
click(q('.quickbar .icon-btn[data-action="advanced"]'));
input(row().querySelector('[data-k="key"]'), 'pipeline');
await wait(20);
const tboxes = qa('#adv-groups .advc [data-multi]').map((b) => b.value);
if (!same(tboxes, ticketNames)) fail(`casillas del filtro de tickets: ${tboxes.join(', ')}`);
const tcb = row().querySelector(`[data-multi][value="${TWANT}"]`);
tcb.checked = true; tcb.dispatchEvent(new window.Event('change', { bubbles: true }));
click($('adv-apply'));
await wait(60);
if (total() !== texpected) fail(`filtro Pipeline = ${TWANT}: ${total()} tickets (el desplegable da ${texpected})`);
log(`(3) tickets › filtro Pipeline = ${TWANT}: ${total()} tickets = desplegable (${texpected}); casillas = ${tboxes.length} pipelines reales`);

console.log('[pipeline-real] OK');
process.exit(0);
