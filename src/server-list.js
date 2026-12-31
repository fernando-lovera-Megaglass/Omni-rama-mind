import { phoneQuery } from './search-match.js';
// Server-side lists: the record tables (Contactos, Empresas, Negocios, Tickets) ask Supabase for one page at
// a time — `range()` with `count: 'exact'` — and the search, the quick filters, the saved views' conditions
// and the column sort travel as PostgREST filters (`ilike`, `eq`, `gte`, `order`…; properties kept in the
// `extra` jsonb as `extra->>campo`). Soft-deleted rows are excluded in the query (`deleted_at is null`).
// Anything the database cannot express (association filters, several OR groups, computed columns) is
// reported as `exact: false` and the list falls back to loading everything, as before.
import { dbIsLive, isLazy, rowFromDb, dbColumnFor, softDeletes, TODAY, escapeLike } from './data.js';
import { supabase } from './supabaseClient.js';
import { applyConditions } from './filter-query.js';
import { fetchAllPages } from './fetch-pages.js';

const DAY = 86400000;
// The companies list reads a view that carries each company's live contact count, so «Número de contactos
// asociados» paginates and sorts in the database like any other column (30-dic-2026: computed in the app
// it needed the whole contacts table downloaded and never sorted). Record pages and by-id loaders keep
// reading the table. LIST_SORT_COL maps the app field to the view's column.
const LIST_SOURCE = { companies: 'companies_list_v' };
const LIST_SORT_COL = { companies: { contacts: 'contact_count_live', num_associated_contacts: 'contact_count_live', deals: 'open_deals_live', num_associated_deals: 'deal_count_live', hs_num_open_deals: 'open_deals_live' } };
const sortDbCol = (type, spec, h) => {
  const key = spec.sortKey || (spec.sort && spec.sort.key);
  return (LIST_SORT_COL[type] && LIST_SORT_COL[type][key]) || h.col(key);
};
let override = null;
// Tests (and other hosts) can inject a client that records its queries.
export function setListClient(client) { override = client; }
export const listClient = () => override || (dbIsLive() ? supabase : null);
export const serverListEnabled = (type) => Boolean(override) || (dbIsLive() && isLazy(type));
// The LIKE escaping lives in data.js since the by-id loaders search there too («Rendimiento», 29-dic-2026).
export { escapeLike };
export const PAGE_SIZES = [25, 50, 100];

// Helpers handed to the `where` functions of views and quick filters: column names, dates relative to TODAY.
export function helpers(type) {
  const col = (key) => dbColumnFor(type, key).column;
  const iso = (d) => new Date(d).toISOString();
  return { col, iso, today: TODAY, daysAgo: (n) => iso(TODAY.getTime() - Number(n) * DAY), daysAhead: (n) => iso(TODAY.getTime() + Number(n) * DAY), escapeLike };
}

// Shared WHERE of the table pages and the board columns: soft-delete, view, pipeline, quick filters,
// advanced conditions and search. `selectArgs` are passed to .select() — the table pages ask for '*' with
// the exact count; the board stats ask for just a few light columns. Returns { query, exact, h }.
function buildFiltered(client, type, spec, selectArgs) {
  const h = helpers(type);
  let q = client.from(LIST_SOURCE[type] || type).select(...selectArgs);
  if (softDeletes(type)) q = spec.trash ? q.not('deleted_at', 'is', null) : q.is('deleted_at', null);
  if (type === 'tasks') q = q.is('parent_id', null);
  let exact = true;
  if (spec.view) {
    if (spec.view.where) q = spec.view.where(q, h) || q;
    else if (spec.view.filter) exact = false;
  }
  if (spec.pipeline && spec.pipeline.key && spec.pipeline.value) q = q.eq(h.col(spec.pipeline.key), spec.pipeline.value);
  // «Ver todos los elementos asociados» (?assoc=<type>:<id> from a record page): the linked records as a
  // server filter — the direct foreign keys, the jsonb association array of the listed rows and the ids the
  // origin record stores on its side (extra->assoc_<type>, resolved in fetchPage). Without any of them the
  // list falls back to the full in-memory load, as before («Rendimiento», 30-dic-2026).
  if (spec.assoc && spec.assoc.type && Number(spec.assoc.id) > 0) {
    const parts = assocOrParts(type, spec.assoc, spec.assocIds);
    if (parts.length) q = q.or(parts.join(','));
    else exact = false;
  }
  (spec.filters || []).forEach(({ filter, value }) => {
    if (!value || !filter) return;
    if (filter.where) q = filter.where(q, value, h) || q;
    else exact = false;
  });
  const advanced = (spec.advanced || []).filter((c) => c && c.key);
  if (advanced.length) {
    const r = applyConditions(q, type, advanced, { kindOf: spec.kindOf });
    q = r.query;
    if (!r.exact) exact = false;
  }
  if (spec.q) {
    // Formatted phone values require digit matching in the existing local fallback.
    if (phoneQuery(spec.q) && spec.searchKeys?.some((k) => ['phone', 'mobilephone'].includes(k))) exact = false;
    const term = `%${escapeLike(spec.q)}%`;
    const keys = (spec.searchKeys && spec.searchKeys.length ? spec.searchKeys : ['name']).map(h.col);
    q = keys.length === 1 ? q.ilike(keys[0], term) : q.or(keys.map((k) => `${k}.ilike.${term}`).join(','));
  }
  return { query: q, exact, h };
}
// The page query's ORDER BY (the list's sort with the id tie-breaker, or just the id). Returns null when
// the sort cannot be expressed (a client-computed column): the caller falls back to the full download.
function applyOrder(q, type, spec, h) {
  if (spec.sort && spec.sort.key) {
    if (spec.sortable === false) return null;
    return q.order(sortDbCol(type, spec, h), { ascending: spec.sort.dir > 0, nullsFirst: false }).order('id', { ascending: true });
  }
  return q.order('id', { ascending: true });
}
// The association filter as PostgREST or() parts: direct foreign keys per (listed type ← origin type),
// the jsonb association array every table may carry in extra (GIN-indexed where it is hot), and the ids
// the origin record stores on its own side (extra->assoc_<listed type>), capped so the URL stays sane.
// Fallback shape; the fast path is one leg per direction (fetchAssocPage below).
const ASSOC_FK = {
  contacts: { companies: ['company_id'] },
  deals: { companies: ['company_id'], contacts: ['contact_id'] },
  companies: { companies: ['parent_company_id'] },
};
function assocOrParts(type, assoc, originIds = []) {
  const id = Number(assoc.id);
  const parts = (ASSOC_FK[type] && ASSOC_FK[type][assoc.type] || []).map((c) => `${c}.eq.${id}`);
  parts.push(`extra->assoc_${assoc.type}.cs.[${id}]`);
  const ids = (Array.isArray(originIds) ? originIds : []).map(Number).filter((n) => n > 0).slice(0, 300);
  if (ids.length) parts.push(`id.in.(${ids.join(',')})`);
  return parts;
}
// The same association filter as one light query per direction: the shared WHERE (view, quick filters,
// search…) plus its own condition, asking only for the id and the sort column. Every leg rides its own
// index, so the merge costs tens of ms even with hundreds of matches («Rendimiento», 30-dic-2026: the
// single or() query with ORDER BY + LIMIT made the planner walk the created index row by row — 2,4 s for
// Cuprum's 114 contacts; the legs answer in tens of ms). Over ASSOC_UNION_CAP matches, or if any leg
// fails, the caller falls back to the single or() query.
const ASSOC_UNION_CAP = 20000;
function assocLegs(type, assoc, originIds = []) {
  const id = Number(assoc.id);
  const legs = (ASSOC_FK[type] && ASSOC_FK[type][assoc.type] || []).map((c) => (q) => q.eq(c, id));
  legs.push((q) => q.filter(`extra->assoc_${assoc.type}`, 'cs', `[${id}]`));
  const ids = (Array.isArray(originIds) ? originIds : []).map(Number).filter((n) => n > 0).slice(0, 300);
  if (ids.length) legs.push((q) => q.in('id', ids));
  return legs;
}
// The projection's key for a jsonb arrow column (extra->>state → state).
const projKey = (col) => (col.includes('->>') ? col.split('->>').pop() : col);
// The ids the origin record links to from its side (extra->assoc_<listed type>), cached per triple.
const assocIdCache = new Map();
async function originAssocIds(client, type, assoc) {
  const key = `${assoc.type}:${Number(assoc.id)}:${type}`;
  if (assocIdCache.has(key)) return assocIdCache.get(key);
  let ids = [];
  try {
    const { data, error } = await client.from(assoc.type).select('extra').eq('id', Number(assoc.id)).limit(1);
    const extra = !error && data && data[0] && data[0].extra;
    const raw = extra && extra[`assoc_${type}`];
    if (Array.isArray(raw)) ids = raw.map(Number).filter((n) => n > 0);
  } catch { ids = []; }
  assocIdCache.set(key, ids);
  return ids;
}
// Builds the page query. spec: { page, size, sort: {key, dir}, sortKey, sortable, q, searchKeys, view, pipeline,
// assoc: { type, id }, assocIds, filters: [{ filter, value }], advanced, kindOf, trash }. Returns { query, exact }.
export function buildPageQuery(client, type, spec) {
  const built = buildFiltered(client, type, spec, ['*', { count: 'exact' }]);
  let q = built.query;
  let exact = built.exact;
  if (spec.sort && spec.sort.key) {
    if (spec.sortable === false) exact = false;
    else q = q.order(sortDbCol(type, spec, built.h), { ascending: spec.sort.dir > 0, nullsFirst: false }).order('id', { ascending: true });
  } else q = q.order('id', { ascending: true });
  const size = Math.max(1, Number(spec.size) || 25);
  const from = (Math.max(1, Number(spec.page) || 1) - 1) * size;
  q = q.range(from, from + size - 1);
  return { query: q, exact };
}

// Fetches one page of an association-filtered list via the per-direction legs: every match's id and sort
// value, merged, ordered and sliced here, then just the page's rows by primary key. Returns null when the
// set is too large or the shared WHERE is not expressible — the caller then uses the single or() query.
async function fetchAssocPage(client, type, spec) {
  const size = Math.max(1, Number(spec.size) || 25);
  const from = (Math.max(1, Number(spec.page) || 1) - 1) * size;
  const h = helpers(type);
  const sortCol = spec.sort && spec.sort.key && spec.sortable !== false ? sortDbCol(type, spec, h) : '';
  const baseSpec = { ...spec, assoc: null, assocIds: undefined };
  const legs = assocLegs(type, spec.assoc, spec.assocIds);
  const legResults = await Promise.all(legs.map(async (leg) => {
    const built = buildFiltered(client, type, baseSpec, [sortCol ? `id,${sortCol}` : 'id']);
    if (!built.exact) return { notExact: true };
    const { data, error } = await leg(built.query);
    if (error) throw error;
    return { data };
  }));
  if (legResults.some((r) => r.notExact)) return null;
  const key = sortCol ? projKey(sortCol) : '';
  const merged = new Map();
  legResults.forEach(({ data }) => (data || []).forEach((r) => {
    const id = Number(r.id);
    if (!merged.has(id)) merged.set(id, { id, v: key ? (r[key] ?? (r.extra || {})[key] ?? null) : null });
  }));
  if (merged.size > ASSOC_UNION_CAP) return null;
  const dir = spec.sort && spec.sort.dir > 0 ? 1 : -1;
  const all = [...merged.values()].sort((a, b) => {
    const an = a.v === null || a.v === undefined;
    const bn = b.v === null || b.v === undefined;
    if (an || bn) return an ? (bn ? a.id - b.id : 1) : -1;
    const c = typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : String(a.v).localeCompare(String(b.v), 'es');
    return c ? c * dir : a.id - b.id;
  });
  const pageIds = all.slice(from, from + size).map((m) => m.id);
  let rows = [];
  if (pageIds.length) {
    const built = buildFiltered(client, type, baseSpec, ['*']);
    if (!built.exact) return null;
    const { data, error } = await built.query.in('id', pageIds);
    if (error) throw error;
    const order = new Map(pageIds.map((id, i) => [id, i]));
    rows = (data || []).map((r) => rowFromDb(type, r)).sort((a, b) => order.get(Number(a.id)) - order.get(Number(b.id)));
  }
  return { exact: true, rows, total: all.length };
}
// Fetches one page: { exact, rows, total }. `exact: false` means the caller must load everything instead.
export async function fetchPage(client, type, spec) {
  if (!client) return { exact: false, rows: [], total: 0 };
  if (spec.assoc && spec.assoc.type && Number(spec.assoc.id) > 0) {
    if (spec.assocIds === undefined) spec = { ...spec, assocIds: await originAssocIds(client, type, spec.assoc) };
    const viaLegs = await fetchAssocPage(client, type, spec).catch(() => null);
    if (viaLegs) return viaLegs;
  }
  const { query, exact } = buildPageQuery(client, type, spec);
  if (!exact) return { exact: false, rows: [], total: 0 };
  const { data, count, error } = await query;
  if (error) throw error;
  return { exact: true, rows: (data || []).map((r) => rowFromDb(type, r)), total: Number(count) || 0 };
}

// One column of the board («Vista de panel»): the table's filters plus the column's group value (the deal
// stage / the ticket status), one page of cards and the column's exact count. The board asks for a page
// per column instead of downloading every record of the pipeline («Rendimiento», 30-dic-2026).
export async function fetchColumnPage(client, type, spec, boardKey, value, page, size) {
  if (!client) return { exact: false, rows: [], total: 0 };
  const built = buildFiltered(client, type, spec, ['*', { count: 'exact' }]);
  if (!built.exact) return { exact: false, rows: [], total: 0 };
  let q = built.query.eq(built.h.col(boardKey), value);
  q = applyOrder(q, type, spec, built.h);
  if (q === null) return { exact: false, rows: [], total: 0 };
  const n = Math.max(1, Number(size) || 60);
  const from = (Math.max(1, Number(page) || 1) - 1) * n;
  const { data, count, error } = await q.range(from, from + n - 1);
  if (error) throw error;
  return { exact: true, rows: (data || []).map((r) => rowFromDb(type, r)), total: Number(count) || 0 };
}

// Light stats of the board: just the id, the group column and the footer fields (amount, currency), so the
// column footers' counts and sums come from ~45 B per record instead of whole rows (tens of MB with the
// migrated data). Fetched in pages of 1000 (the server's cap) by fetchAllPages; the rows stay in database
// shape (the footers read amount / deal_currency_code directly). `exact: false` = load everything instead.
export async function fetchBoardStats(client, type, spec, boardKey, sumKeys = []) {
  if (!client) return { exact: false, rows: [] };
  const h = helpers(type);
  const cols = ['id', boardKey, ...sumKeys].map((k) => h.col(k)).join(',');
  const built = buildFiltered(client, type, spec, [cols]);
  if (!built.exact) return { exact: false, rows: [] };
  const rows = await fetchAllPages((from, to) => built.query.range(from, to), { page: 1000 });
  return { exact: true, rows };
}
