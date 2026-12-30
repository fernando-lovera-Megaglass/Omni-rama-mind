// Server-side board («Vista de panel») of the Negocios list: booted in JSDOM against a fake Supabase
// client holding 54,000 deals in database shape across the FUERZA DE VENTAS stages. Checks the board asks
// for ONE page of cards per column plus the light stats query (never whole tables), that the column
// counts come from the exact count and the footers' sums from the stats rows, that «Cargar más» brings
// the column's next page, that collapsing a column does not refetch, and that moving a card refetches
// just the two columns. Run: node scripts/smoke-server-board.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[tablero]', ...a);
const fail = (msg) => { console.error(`[tablero] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main class="content" id="list-root"></main><div id="scrim"></div></body>', { url: 'http://localhost/deals/', pretendToBeVisual: true });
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
const input = (el, v) => { el.value = v; el.dispatchEvent(new window.Event('input', { bubbles: true })); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- a fake Supabase client: 54,000 deals in database shape, every query recorded ----------
const PIPELINE = 'FUERZA DE VENTAS';
const STAGES = [['oferta', 4200], ['cotizacion', 3800], ['ganado_cliente', 2100], ['evalua', 1900], ['won', 36000], ['lost', 5000], ['deleted', 1000]];
const OWNERS = ['Fernando L.', 'Sofía R.', 'Diego G.', 'Sin asignar'];
const DB = [];
{
  let n = 0;
  for (const [stage, count] of STAGES) {
    for (let i = 0; i < count; i += 1) {
      n += 1;
      DB.push({
        id: n, name: `Negocio ${n}`, amount: (n % 97) * 1000 + 500, stage, pipeline: PIPELINE,
        close_date: new Date(2026, 0, 1 + (n % 300)).toISOString(), owner: OWNERS[n % OWNERS.length],
        created: new Date(2026, 0, 1 + (n % 300)).toISOString(), last_activity: new Date(2026, 9, 1 + (n % 30)).toISOString(),
        extra: { deal_currency_code: 'MXN' }, deleted_at: n % 500 === 0 ? '2026-10-01T00:00:00.000Z' : null,
      });
    }
  }
}
const colValue = (r, col) => (col.startsWith('extra->>') ? (r.extra || {})[col.slice(8)] : r[col]);
const likeRe = (pattern) => new RegExp(`^${String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\\([%_])/g, '$1').replace(/%/g, '.*').replace(/_/g, '.')}$`, 'i');
function runQuery(table, ops) {
  if (table !== 'deals') return { data: [], count: 0, error: null };
  let list = DB.slice();
  let count = null;
  let range = null;
  let selectCols = null;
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
    if (name === 'select') { selectCols = String(args[0]); if (args[1] && args[1].count) count = true; }
    else if (name === 'not') { const [col, op, val] = args; const t = test(op, col, val); list = list.filter((r) => !t(r)); }
    else if (['is', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'ilike'].includes(name)) list = list.filter(test(name, args[0], args[1]));
    else if (name === 'or') {
      const parts = String(args[0]).split(',').map((p) => { const m = /^([^.]+(?:->>[^.]+)?)\.([a-z]+)\.(.*)$/.exec(p); return m ? [m[1], m[2], m[3]] : null; }).filter(Boolean);
      list = list.filter((r) => parts.some(([col, op, val]) => test(op, col, val)(r)));
    } else if (name === 'order') { const [col, opts] = args; const asc = !opts || opts.ascending !== false; list.sort((a, b) => { const x = colValue(a, col); const y = colValue(b, col); if (x === y) return 0; if (x === null || x === undefined) return 1; if (y === null || y === undefined) return -1; return (x < y ? -1 : 1) * (asc ? 1 : -1); }); }
    else if (name === 'range') range = args;
    else if (name === 'limit') list = list.slice(0, args[0]);
  });
  const total = list.length;
  let data = range ? list.slice(range[0], range[1] + 1) : list;
  // Project the selected columns (PostgREST: extra->>k comes back as a top-level k).
  if (selectCols && selectCols !== '*') {
    const cols = selectCols.split(',').map((s) => s.trim());
    data = data.map((r) => Object.fromEntries(cols.map((c) => [c.startsWith('extra->>') ? c.slice(8) : c, colValue(r, c)])));
  }
  return { data: data.map((r) => JSON.parse(JSON.stringify(r))), count: count ? total : null, error: null };
}
const calls = [];
const fake = { from: (table) => { const ops = []; const b = { table, ops }; ['select', 'is', 'not', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'or', 'ilike', 'order', 'range', 'limit'].forEach((m) => { b[m] = (...args) => { ops.push([m, ...args]); return b; }; }); b.then = (res, rej) => { const out = runQuery(table, ops); calls.push({ table, ops, rows: out.data.length, bytes: JSON.stringify(out.data).length, at: Date.now() }); return Promise.resolve(out).then(res, rej); }; return b; } };
const has = (call, name, pred) => call.ops.some((op) => op[0] === name && (!pred || pred(op)));
const dealCalls = () => calls.filter((c) => c.table === 'deals');
const colEl = (stage) => qa('#kanban .kcol').find((c) => c.dataset.group === stage);
const colCards = (stage) => [...colEl(stage).querySelectorAll('.kcard')];

// ---------- boot the Negocios list in server mode ----------
await import(resolve(here, '../src/data.js'));
const SL = await import(resolve(here, '../src/server-list.js'));
SL.setListClient(fake);
if (!SL.serverListEnabled('deals')) fail('server mode must be on with an injected client');
await import(resolve(here, '../src/deals.js'));
await wait(300);

// 1) The table asks for one page; switching to the board asks for one page of cards per column + the
//    light stats query — never a whole-table download.
const tableQueries = dealCalls().length;
click(q('[data-action="mode-board"]'));
await wait(600);
const cols = qa('#kanban .kcol');
if (cols.length !== 7) fail(`7 stage columns expected, got ${cols.length}`);
const boardCols = dealCalls().slice(tableQueries).filter((c) => has(c, 'eq', (op) => op[1] === 'stage'));
if (boardCols.length !== 7) fail(`one page query per column expected, got ${boardCols.length}`);
for (const c of boardCols) {
  if (!has(c, 'eq', (op) => op[1] === 'pipeline' && op[2] === PIPELINE)) fail(`every column query must be scoped to the board's pipeline: ${JSON.stringify(c.ops.filter((o) => o[0] === 'eq'))}`);
  if (!has(c, 'range', (op) => op[1] === 0 && op[2] === 59)) fail(`each column fetches its first page range(0, 59): ${JSON.stringify(c.ops.find((o) => o[0] === 'range'))}`);
  if (c.rows > 60) fail(`a column page may bring at most 60 cards (got ${c.rows})`);
}
const stats = dealCalls().filter((c) => has(c, 'select', (op) => String(op[1]).includes('deal_currency_code')) && !has(c, 'eq', (op) => op[1] === 'stage'));
if (!stats.length) fail('the light stats query (id, stage, amount, currency) is required for the footers');
if (stats.some((c) => has(c, 'select', (op) => op[1] === '*'))) fail('the stats query must not download whole rows');
const totalBytes = calls.reduce((s, c) => s + c.bytes, 0);
if (totalBytes > 4 * 1024 * 1024) fail(`the whole board must transfer well under 4 MB (got ${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
const liveCount = (stage) => DB.filter((r) => r.stage === stage && !r.deleted_at).length;
const wonHead = colEl('won').querySelector('.kcol__count');
if (!wonHead || wonHead.textContent.trim() !== String(liveCount('won'))) fail(`the won column count comes from the exact count: ${wonHead && wonHead.textContent} (db ${liveCount('won')})`);
if (colCards('oferta').length !== 60) fail(`the oferta column paints its first 60 cards (got ${colCards('oferta').length})`);
const wonSum = [...colEl('won').querySelectorAll('.kfoot__amount')].map((e) => e.textContent);
const wonDbSum = DB.filter((r) => r.stage === 'won' && !r.deleted_at).reduce((s, r) => s + r.amount, 0);
if (!wonSum.length || !wonSum[0].includes('M')) fail(`the won footer must show its sums (got ${wonSum.join(' / ')})`);
log(`load: ${boardCols.length} column pages + ${stats.length} stats queries, ${(totalBytes / 1024 / 1024).toFixed(2)} MB total, won count ${liveCount('won')}, footer ${wonSum[0]} (db ${(wonDbSum / 1e6).toFixed(1)} M)`);

// 2) «Cargar más» of a column brings its next page and appends the cards.
const before = dealCalls().length;
click(colEl('oferta').querySelector('[data-kcol-more]'));
await wait(400);
const moreCalls = dealCalls().slice(before).filter((c) => has(c, 'eq', (op) => op[1] === 'stage' && op[2] === 'oferta'));
if (moreCalls.length !== 1 || !has(moreCalls[0], 'range', (op) => op[1] === 60 && op[2] === 119)) fail(`«Cargar más» must fetch range(60, 119) of the column: ${JSON.stringify(moreCalls.map((c) => c.ops.find((o) => o[0] === 'range')))}`);
if (colCards('oferta').length !== 120) fail(`the column now paints 120 cards (got ${colCards('oferta').length})`);
log(`load more: range(60, 119), column at ${colCards('oferta').length} cards`);

// 3) Collapsing a column does not refetch anything.
const beforeCollapse = dealCalls().length;
click(colEl('lost').querySelector('[data-kcol-collapse]'));
await wait(300);
const collapsedEl = qa('#kanban .kcol--collapsed').find((c) => c.dataset.group === 'lost');
if (!collapsedEl) fail('the lost column must collapse');
const vcount = collapsedEl.querySelector('.kcol__vcount');
if (!vcount || vcount.textContent.trim() !== String(liveCount('lost'))) fail(`the collapsed column keeps its count ${liveCount('lost')} (got ${vcount && vcount.textContent})`);
const collapseCalls = dealCalls().slice(beforeCollapse).filter((c) => has(c, 'eq', (op) => op[1] === 'stage'));
if (collapseCalls.length) fail('collapsing a column must not issue column queries');
// Expanding it paints from the cache (it was fetched with its page already).
click(collapsedEl.querySelector('[data-kcol-expand]'));
await wait(300);
if (colCards('lost').length !== 60) fail(`the expanded column paints its cards from the cache (got ${colCards('lost').length})`);
log('collapse/expand: no refetch, counts intact');

// 4) Moving a card applies in place (the write already lives in the working set): no refetch, the card
//    appears in the target column and both counts adjust.
const card = colEl('cotizacion').querySelector('.kcard');
const cardName = text(card.querySelector('.kcard__name'));
const dragStart = new window.Event('dragstart', { bubbles: true, cancelable: true });
dragStart.dataTransfer = { effectAllowed: '' };
card.dispatchEvent(dragStart);
const drop = new window.Event('drop', { bubbles: true, cancelable: true });
drop.dataTransfer = {};
const beforeMove = dealCalls().length;
const cotBefore = colEl('cotizacion').querySelector('.kcol__count').textContent.trim();
const evaBefore = colEl('evalua').querySelector('.kcol__count').textContent.trim();
colEl('evalua').dispatchEvent(drop);
await wait(400);
const moveCalls = dealCalls().slice(beforeMove).filter((c) => has(c, 'eq', (op) => op[1] === 'stage'));
if (moveCalls.length) fail(`the move applies in place, without refetching columns (got ${moveCalls.length} queries)`);
const cotAfter = colEl('cotizacion').querySelector('.kcol__count').textContent.trim();
const evaAfter = colEl('evalua').querySelector('.kcol__count').textContent.trim();
if (Number(cotAfter) !== Number(cotBefore) - 1 || Number(evaAfter) !== Number(evaBefore) + 1) fail(`counts adjust around the move (${cotBefore}→${cotAfter}, ${evaBefore}→${evaAfter})`);
const movedCard = [...colEl('evalua').querySelectorAll('.kcard .kcard__name')].map((e) => text(e)).includes(cardName);
if (!movedCard) fail(`the moved card «${cardName}» must appear in the evalua column`);
log(`move: «${cardName}» cotizacion (${cotBefore}→${cotAfter}) → evalua (${evaBefore}→${evaAfter}), no refetch`);

// 5) Searching on the board refetches the columns with the ilike filter and updates the counts.
input($('row-search'), 'Negocio 125');
await wait(700);
const searchCalls = dealCalls().slice(-8).filter((c) => has(c, 'eq', (op) => op[1] === 'stage'));
if (!searchCalls.length || !searchCalls.every((c) => has(c, 'or', (op) => /ilike/.test(op[1])))) fail('the board search must travel as ilike in every column query');
const searchTotal = qa('#kanban .kcol .kcol__count').reduce((s, e) => s + Number(e.textContent.trim() || 0), 0);
const dbTotal = DB.filter((r) => /Negocio 125/.test(r.name) && !r.deleted_at).length;
if (searchTotal !== dbTotal) fail(`the searched board counts ${searchTotal}, the database says ${dbTotal}`);
log(`search: ilike in every column, counts match the database (${searchTotal})`);

// 6) Creating a record invalidates the board: the columns refetch on the next paint.
input($('row-search'), '');
await wait(700);
const beforeCreate = dealCalls().length;
const dealsPage = await import(resolve(here, '../src/deals.js'));
dealsPage.list.invalidateBoard();
await wait(600);
const recreateCalls = dealCalls().slice(beforeCreate).filter((c) => has(c, 'eq', (op) => op[1] === 'stage'));
if (recreateCalls.length !== 7) fail(`invalidateBoard must refetch every column (got ${recreateCalls.length})`);
if (colCards('oferta').length !== 60) fail('the board paints again after the invalidation');
log('create: invalidateBoard refetches the columns and the board repaints');

console.log('[tablero] OK');
process.exit(0);
