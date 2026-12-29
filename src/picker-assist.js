// Server help for the pickers that filter the cache in memory (associations, merge, parent company, attendees,
// the contacts / companies / deals of a new deal or ticket, the task associations) — «Rendimiento», fase 2
// (29-dic-2026). With the real base those tables are not in memory: the typed text is also asked to the server
// (data.js searchRecords, debounced; from three characters, where the trigram indexes apply) and the latest records
// fill an empty picker when it opens (loadRecent). What arrives joins the cache and the picker re-renders with its
// own code; in the demo (everything in memory) nothing happens.
import { searchRecords, loadRecent, isLazy, SERVER_SEARCH_MIN } from './data.js';

const timers = new Map();
// Asks the server for `q` in `kind` after a pause and calls `rerender` when new rows arrived.
export function assistSearch(kind, q, rerender, { delay = 300 } = {}) {
  clearTimeout(timers.get(kind));
  const term = String(q || '').trim();
  if (!isLazy(kind) || term.length < SERVER_SEARCH_MIN) return;
  timers.set(kind, setTimeout(() => {
    searchRecords(kind, term).then((rows) => { if (rows.length) rerender(); }).catch((e) => console.error('[búsqueda]', e));
  }, delay));
}
// Fills an empty picker of `kind` with the latest records and calls `rerender` when they arrive.
export function assistOpen(kind, rerender) {
  if (!isLazy(kind)) return;
  loadRecent(kind).then((rows) => { if (rows.length) rerender(); }).catch((e) => console.error('[búsqueda]', e));
}
// Whether a picker of `kind` searches on the server (so it can say «three letters or more»).
export const assistsServer = (kind) => isLazy(kind);
// The hint a picker shows under a one- or two-letter query with the real base.
export const SHORT_QUERY_HINT = `Escribe ${SERVER_SEARCH_MIN} letras o más para buscar`;
