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
  let q = client.from(type).select(...selectArgs);
  if (softDeletes(type)) q = spec.trash ? q.not('deleted_at', 'is', null) : q.is('deleted_at', null);
  if (type === 'tasks') q = q.is('parent_id', null);
  let exact = true;
  if (spec.view) {
    if (spec.view.where) q = spec.view.where(q, h) || q;
    else if (spec.view.filter) exact = false;
  }
  if (spec.pipeline && spec.pipeline.key && spec.pipeline.value) q = q.eq(h.col(spec.pipeline.key), spec.pipeline.value);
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
function applyOrder(q, spec, h) {
  if (spec.sort && spec.sort.key) {
    if (spec.sortable === false) return null;
    return q.order(h.col(spec.sortKey || spec.sort.key), { ascending: spec.sort.dir > 0, nullsFirst: false }).order('id', { ascending: true });
  }
  return q.order('id', { ascending: true });
}
// Builds the page query. spec: { page, size, sort: {key, dir}, sortKey, sortable, q, searchKeys, view, pipeline,
// filters: [{ filter, value }], advanced, kindOf, trash }. Returns { query, exact }.
export function buildPageQuery(client, type, spec) {
  const built = buildFiltered(client, type, spec, ['*', { count: 'exact' }]);
  let q = built.query;
  let exact = built.exact;
  if (spec.sort && spec.sort.key) {
    if (spec.sortable === false) exact = false;
    else q = q.order(built.h.col(spec.sortKey || spec.sort.key), { ascending: spec.sort.dir > 0, nullsFirst: false }).order('id', { ascending: true });
  } else q = q.order('id', { ascending: true });
  const size = Math.max(1, Number(spec.size) || 25);
  const from = (Math.max(1, Number(spec.page) || 1) - 1) * size;
  q = q.range(from, from + size - 1);
  return { query: q, exact };
}

// Fetches one page: { exact, rows, total }. `exact: false` means the caller must load everything instead.
export async function fetchPage(client, type, spec) {
  if (!client) return { exact: false, rows: [], total: 0 };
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
  q = applyOrder(q, spec, built.h);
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
