import { associationIds, hasAssociation, isMultiAssociation } from './crm-associations.js';
import { createPreviewActions } from './preview-actions.js';
import { getSetting, objectSettings, activitiesFor, ensureActivitiesFor } from './data.js';
import { changeDealStage } from './deal-close.js';
import { changeTicketStatus, ticketAutomationMessages } from './ticket-rules.js';
import { pagination, bindPagination } from './pagination.js';
import { customFieldsHtml, customFieldHtml } from './create-contact.js';
import { CREATE_FORMS, applyCreateFields, editFormLinkHtml } from './create-form-fields.js';
import { validatePropertyValues, addHistoryEntry, stagesFor, isClosedStage, addActivity, dealStageLabel, pipelineHasRules } from './data.js';
import { sensitiveValue } from './property-privacy.js';
import { propertyEditor } from './property-editor.js';
import { focusPhoneInput } from './phone.js';
import { logTaskAssociations, taskAssociationFields, taskLinksTo } from './task-associations.js';
import { defaultPreview, resolvePreview } from './layout-defaults.js';
import { isFollowing, toggleFollow } from './follows.js';
// Generic object list: views, filter menus, search, sort, paging, selection,
// column editor (full property catalog), advanced filters, CSV export/import, create drawer.
import { wireMenus, closeMenus, toast, linkHtml, wireLinkTooltips, recordToastAction, registerQuickCreate } from './shell.js';
import { anchorFixedPanel } from './fixed-anchor.js';
import { enhanceDatePickers, openDatePickerAt, closeDatePicker } from './date-picker.js';
import { openValueSelect, closeValueSelect } from './value-select.js';
import { ACT_ICONS } from './action-icons.js';
import { enhancePropertySelect, propertyIconHtml } from './property-select.js';
import { ownerHtml, companyAvatarHtml, recordAvatarHtml, contactAvatarHtml } from './owner.js';
import { acardSettings, kindLabel, kindValue, hasPrimary, withAssocLabels, primaryFirst, assocLabelOf, assocLabelHtml } from './assoc-card.js';
import { tlHtml, tlItemHtml, tlTitle, tlKey } from './timeline.js';
import { emptyStateHtml } from './empty-state.js';
import { enhanceOwnerSelects, refreshOwnerSelects } from './owner-select.js';
import { enhancePhoneInputs, displayPhone } from './phone.js';
import { formatDateTime, addRecord, deleteRecords, restoreAll, restoreRecords, trashedRecords, mergeRecords, softDeletes, getPrefs, setPrefs, getViewStore, setViewStore, matches, strip, toCsv, download, formatDate, formatMoney, formatShortDate, relativeTime, setField, TODAY, ALL, OWNERS, TASK_TYPES, ensureAll, ensureTrash, ensureAllActivities, isLazy, setPageRows, mergePageRows, ensureRelatedFor, ensureRecordAssociations, ensureRecords } from './data.js';
import { serverListEnabled, fetchPage, fetchColumnPage, fetchBoardStats, listClient } from './server-list.js';
import { exportColumns, buildExport, downloadBlob, defaultExportName, EXPORT_FORMATS } from './export.js';
import { findDuplicateGroups, suggestedKeep, formatFixes } from './duplicates.js';
import { segments as allSegments, addSegment, addStaticMembers, segmentMembers } from './segments-data.js';
import { defaultTabs, deletedViews, saveDeletedViews } from './std-views.js';
import { propertyGroups, propertyMap, optionLabel } from './properties.js';
import { associationsFor, associationLabelOptions, assocPropertyGroups, assocValueOptions, assocConditionMatches, assocKindGroup, SINGULAR } from './assoc-filters.js';
import { opsFor, kindGroup, evalCondition, conditionValues } from './filter-ops.js';
import { createFilterEditor, newCondition, SEGMENT_ASSOC } from './filter-editor.js';
import { countWithConditions } from './filter-query.js';
import { supabase as dbClient } from './supabaseClient.js';
import { ensureAttachments, attachmentsFor } from './attachments.js';
import { findRecord as findAnyRecord, initials, primaryCompanyOf } from './data.js';
// The preview panel counts the real attachments of a record (Storage + public.attachments); read once per page.
ensureAttachments().catch(() => {});

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

// Conditional highlighting ("Resaltado condicional" in the column menu): a five-step colour scale from the
// column's highest value (darkest) to its lowest (lightest). Nine colour styles, each derived from a base tone.
export const HL_STYLES = [
  ['purple', '#7f6fe6', 'Morado'], ['green', '#3cb878', 'Verde'], ['yellow', '#e3c340', 'Amarillo'], ['orange', '#f29a5c', 'Naranja'], ['lavender', '#8f8ab5', 'Lavanda'],
  ['peach', '#ef9f72', 'Melocotón'], ['teal', '#3aa99a', 'Turquesa'], ['pink', '#e97fae', 'Rosa'], ['lime', '#8cc152', 'Lima'],
];
const HL_STEPS = [0.62, 0.47, 0.33, 0.2, 0.09]; // share of the base tone: max → min
const mixWhite = (hex, t) => {
  const n = parseInt(hex.slice(1), 16);
  // En tema oscuro la mezcla va hacia la superficie del panel en vez de hacia
  // blanco: el resaltado se ve como un tinte, no como un foco claro.
  const tgt = (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark') ? 0x1c242e : 0xffffff;
  const f = (c, shift) => { const tc = (tgt >> shift) & 255; return Math.round(tc + (c - tc) * t); };
  return `rgb(${f(n >> 16, 16)}, ${f((n >> 8) & 255, 8)}, ${f(n & 255, 0)})`;
};
export const hlShades = (style) => {
  const base = (HL_STYLES.find((s) => s[0] === style) || HL_STYLES[0])[1];
  return HL_STEPS.map((t) => mixWhite(base, t));
};
const hlStyleName = (style) => (HL_STYLES.find((s) => s[0] === style) || HL_STYLES[0])[2];
// Older rules ({ op, value, color }) become a scale of the nearest style.
function normalizeHighlights(h) {
  const out = {};
  Object.entries(h || {}).forEach(([k, v]) => {
    if (!v) return;
    const style = HL_STYLES.some((s) => s[0] === v.style) ? v.style : HL_STYLES.some((s) => s[0] === v.color) ? v.color : 'purple';
    out[k] = { style };
  });
  return out;
}

export function mountList(cfg) {
  const root = document.getElementById('list-root');
  // Icono «Modificar» (DESIGN.md §3, aprobado 25-nov-2026): las listas de Contactos (27-nov-2026), Empresas (2-dic-2026),
  // Negocios (8-dic-2026), Tickets y Tareas (9-dic-2026) ya migraron; la condición queda por tipo para que un objeto
  // nuevo entre a propósito.
  const HOMOGENEOUS = ['contacts', 'companies', 'deals', 'tickets', 'tasks'].includes(cfg.type);
  const PEN = HOMOGENEOUS ? ACT_ICONS.edit : '✎';
  const prefs = getPrefs(cfg.type);
  const groups = propertyGroups(cfg.type);
  const props = propertyMap(cfg.type);
  // Account-wide defaults set in Configuración › Objetos › Personalización del índice (columns and quick filters).
  const adminJson = (what) => { try { const s = getSetting(`crm:${cfg.type}:${what}`) ?? JSON.parse(localStorage.getItem(`crm:${cfg.type}:${what}`)); return Array.isArray(s) && s.length ? s : null; } catch { return null; } };
  const adminColumns = (adminJson('defaultcolumns') || []).filter((k) => cfg.columns.some((c) => c.key === k) || props[k]);
  const defaultColumns = adminColumns.length ? adminColumns : cfg.columns.filter((c) => c.default !== false).map((c) => c.key);
  const adminFilters = adminJson('quickfilters');
  if (adminFilters) {
    const rows = cfg.rows();
    const made = adminFilters
      .map((k) => cfg.filters.find((f) => f.key === k) || (props[k] ? { key: k, label: props[k].label, options: [...new Set(rows.map((r) => r[k]).filter((v) => v !== undefined && v !== null && v !== ''))].slice(0, 10).map((v) => [String(v), String(v)]), test: (r, v) => String(r[k]) === v } : null))
      .filter(Boolean);
    if (made.length) cfg.filters = made;
  }

  const SHARE_LABEL = { private: 'Privada', team: 'Mi equipo', all: 'Todos' };
  const ME = 'Fernando L.';
  let store = getViewStore(cfg.type);

  const state = {
    viewId: null,
    base: cfg.views[0].key,
    q: '',
    filters: {},
    advanced: [],
    sort: cfg.defaultSort || { key: 'created', dir: -1 },
    page: 1,
    size: prefs.size || 25,
    selected: new Set(),
    expanded: new Set(),
    previewId: null,
    mode: cfg.board ? prefs.mode || 'table' : 'table',
    showFilters: prefs.showFilters !== false,
    columns: prefs.columns || defaultColumns,
    widths: prefs.widths || {},
    frozen: (prefs.frozenCount ?? (prefs.frozen ? 1 : 0)) > 0,
    // Columns kept on the left while scrolling sideways (0 = none); "Inmovilizar columna" freezes up to that column.
    frozenCount: prefs.frozenCount ?? (prefs.frozen ? 1 : 0),
    // Conditional highlighting per column from the header menu: { style } (a colour scale, see HL_STYLES).
    highlights: normalizeHighlights(prefs.highlights),
    // Row density from the gear menu ("Ver configuración"): 'comfortable' (48 px rows) or 'compact' (36 px rows).
    density: prefs.density === 'compact' ? 'compact' : 'comfortable',
    // Zebra striping (alternate rows tinted), also from the gear menu.
    zebra: prefs.zebra === true,
    // Hierarchy (companies): child records nested under their parent, from the gear menu.
    nested: Boolean(cfg.hierarchy) && prefs.nested === true,
    // "Mostrar métricas" in the gear menu: the summary tiles above the table (null = follow the account setting).
    metrics: typeof prefs.metrics === 'boolean' ? prefs.metrics : null,
    boardCollapsed: new Set(prefs.boardCollapsed || []),
    boardOrder: prefs.boardOrder || null,
    boardShown: {}, // cards loaded per stage column beyond the first page («Cargar más» / scroll)
    assocFilter: null, // «Ver todos los elementos asociados» from a record page: { type, id } of that record
    pipeline: cfg.pipeline ? prefs.pipeline || '' : '',
  };
  let pipelineQuery = '';
  const layoutHistory = [];

  // ---------- server-side paging (Supabase) ----------
  // On the record lists the table is not downloaded: each render asks for the visible page (range + exact
  // count) with the view, quick filters, advanced conditions, search and sort as PostgREST filters. The page
  // becomes the working set (setPageRows), so selection, inline edits and bulk actions keep working. Whatever
  // the database can't express — or the board, the nested hierarchy, exports, duplicates — loads everything
  // once (ensureFull) and the list goes on in memory as before.
  // remote.fallback: the database could not express the current filters, so the rows on screen are filtered
  // in memory (filtered()) while — or in case — everything can't be loaded; the list never shows a record
  // that doesn't match the active filters (user, 30-nov-2026: filter País = MEXICO showed the whole list).
  const remote = { sig: '', total: 0, seq: 0, timer: null, lastQ: '', fallback: false };
  let fullLoading = null;
  const serverMode = () => serverListEnabled(cfg.type) && state.mode !== 'board' && !(state.nested && cfg.hierarchy);
  // Server-side board («Vista de panel» with a live database): instead of downloading every record of the
  // pipeline (tens of MB with the migrated data), each column asks the database for one page of cards at a
  // time and the footers come from a light stats query («Rendimiento», 30-dic-2026). boardFullLoaded turns
  // the board back to the in-memory path once everything had to be downloaded (a sort or filter the
  // database cannot express, or the export dialog).
  let boardFullLoaded = false;
  const boardServer = () => serverListEnabled(cfg.type) && cfg.board && state.mode === 'board' && !state.assocFilter && !boardFullLoaded;
  // Column caches keyed by the group value: { rows, total }; stats: light rows for the footers.
  const boardRemote = { sig: '', seq: 0, timer: null, cols: new Map(), statRows: new Map(), statsReady: false };
  // The board's query spec: the table's filters plus the pipeline the board is scoped to (deals show one
  // pipeline even when the table selector says «Todos los pipelines», and stage keys repeat across
  // pipelines). scopeSpec() is the server form of the board's in-memory scope().
  const boardSpecOf = () => {
    const spec = remoteSpec();
    if (cfg.board && cfg.board.scopeSpec && !(spec.pipeline && spec.pipeline.value)) spec.pipeline = cfg.board.scopeSpec(state);
    return spec;
  };
  const boardSigOf = () => {
    const s = boardSpecOf();
    return JSON.stringify({ q: s.q, view: s.view && s.view.key, pipeline: s.pipeline && s.pipeline.value, sort: s.sort, filters: s.filters.map((f) => [f.filter.key, f.value || '']), advanced: s.advanced });
  };
  // Every card row the columns brought becomes part of the type's working set (by id), so the preview, the
  // drag and the inline flows keep finding their record.
  function mergeBoardRows() {
    const rows = [];
    boardRemote.cols.forEach((c) => rows.push(...c.rows));
    if (rows.length) mergePageRows(cfg.type, rows);
  }
  const boardFallbackToFull = () => { boardFullLoaded = true; ensureFull(); };
  function ensureBoardRemote() {
    const sig = boardSigOf();
    if (boardRemote.sig === sig) return;
    const specChanged = boardRemote.sig !== '';
    boardRemote.sig = sig;
    if (specChanged) {
      // New filters / search / sort / pipeline: every cached column and the stats are stale.
      boardRemote.cols.clear();
      boardRemote.statRows.clear();
      boardRemote.statsReady = false;
      state.boardShown = {};
    }
    clearTimeout(boardRemote.timer);
    root.classList.add('is-loading');
    boardRemote.timer = setTimeout(() => {
      const seq = (boardRemote.seq += 1);
      const client = listClient();
      const spec = boardSpecOf();
      const groups = groupsOf();
      const jobs = [];
      groups.forEach(([value]) => {
        const key = String(value);
        const size = state.boardCollapsed.has(key) ? 1 : Math.max(BOARD_PAGE, state.boardShown[key] || 0);
        const cached = boardRemote.cols.get(key);
        // A cached column is only refetched when it does not have enough rows yet (e.g. it was fetched
        // with one row while collapsed and has just been expanded).
        if (cached && cached.rows.length >= Math.min(cached.total, size)) return;
        jobs.push(fetchColumnPage(client, cfg.type, spec, cfg.board.key, value, 1, size)
          .then(async (res) => {
            if (seq !== boardRemote.seq) return;
            if (!res.exact) { boardFallbackToFull(); return; }
            // The rows this column points to (the tickets' contacts…) come by id before the paint.
            await ensureRelatedFor(cfg.type, res.rows);
            if (seq !== boardRemote.seq) return;
            boardRemote.cols.set(key, res);
          })
          .catch((e) => { console.error('[tablero] columna', key, e); }));
      });
      if (cfg.board.footer && cfg.board.statsKeys && !boardRemote.statsReady) {
        jobs.push(fetchBoardStats(client, cfg.type, spec, cfg.board.key, cfg.board.statsKeys)
          .then((res) => {
            if (seq !== boardRemote.seq || !res.exact) return;
            const colKey = cfg.board.key;
            res.rows.forEach((r) => {
              const k = String(r[colKey]);
              if (!boardRemote.statRows.has(k)) boardRemote.statRows.set(k, []);
              boardRemote.statRows.get(k).push(r);
            });
            boardRemote.statsReady = true;
          })
          .catch((e) => console.error('[tablero] sumas', e)));
      }
      Promise.all(jobs).then(() => {
        if (seq !== boardRemote.seq) return;
        root.classList.remove('is-loading');
        mergeBoardRows();
        render();
      });
    }, 120);
  }
  // A card dragged to another stage moves it in memory right away: the write was already applied to the
  // working set (it reaches the database in the background), so refetching the columns would race the
  // write queue and could bring the old state back. The caches and the footers' stats adjust in place.
  function boardNoteMove(record, fromValue, toValue) {
    if (!boardServer()) return;
    const fromCol = boardRemote.cols.get(String(fromValue));
    const toCol = boardRemote.cols.get(String(toValue));
    if (fromCol) {
      const i = fromCol.rows.findIndex((r) => Number(r.id) === Number(record.id));
      if (i >= 0) fromCol.rows.splice(i, 1);
      fromCol.total = Math.max(0, fromCol.total - 1);
    }
    if (toCol) {
      // Insert keeping the column's order (the list's sort with the id tie-breaker, as the query).
      const c = col(state.sort.key);
      const valOf = (r) => (c && c.sortValue ? c.sortValue(r) : r[state.sort.key]);
      const cmpRow = (a, b) => {
        const av = valOf(a);
        const bv = valOf(b);
        const base = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av ?? '').localeCompare(String(bv ?? ''), 'es');
        return base * state.sort.dir || Number(a.id) - Number(b.id);
      };
      let at = toCol.rows.findIndex((r) => cmpRow(r, record) > 0);
      if (at < 0) at = toCol.rows.length;
      toCol.rows.splice(at, 0, record);
      toCol.total += 1;
      // The dragged card must stay visible even if it lands beyond the painted cards of the column.
      state.boardShown[String(toValue)] = Math.max(BOARD_PAGE, at + 1, state.boardShown[String(toValue)] || 0);
    }
    const from = boardRemote.statRows.get(String(fromValue));
    const to = boardRemote.statRows.get(String(toValue));
    if (from && to) {
      const i = from.findIndex((r) => Number(r.id) === Number(record.id));
      if (i >= 0) to.push(from.splice(i, 1)[0]);
    }
    mergeBoardRows();
  }
  // «Ver todos los elementos asociados» from a record page (?assoc=<type>:<id>): only the records linked to that
  // record, in either direction (its keys and arrays, or the record's own), with a removable chip on the filter bar.
  const originRecord = () => (state.assocFilter && ALL[state.assocFilter.type] ? ALL[state.assocFilter.type]().find((x) => Number(x.id) === Number(state.assocFilter.id)) : null) || null;
  const linkIds = (v) => (Array.isArray(v) ? v.map(Number) : []);
  function linkedToOrigin(r) {
    const o = state.assocFilter;
    if (!o) return true;
    const oid = Number(o.id);
    const rid = Number(r.id);
    if (linkIds(r[`assoc_${o.type}`]).includes(oid)) return true;
    if (o.type === 'contacts' && Number(r.contactId) === oid) return true;
    if (o.type === 'companies' && (Number(r.companyId) === oid || Number(r.parentCompanyId) === oid)) return true;
    const origin = originRecord();
    if (!origin) return false;
    if (linkIds(origin[`assoc_${cfg.type}`]).includes(rid)) return true;
    if (cfg.type === 'contacts' && Number(origin.contactId) === rid) return true;
    if (cfg.type === 'companies' && (Number(origin.companyId) === rid || Number(origin.parentCompanyId) === rid)) return true;
    return false;
  }
  function clearAssocFilter() {
    state.assocFilter = null;
    state.page = 1;
    try { const u = new URL(location.href); ['assoc', 'company', 'contact'].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, '', `${u.pathname}${u.search}${u.hash}`); } catch { /* ignore */ }
    render();
  }
  function remoteSpec() {
    const sortCol = col(state.sort.key);
    return {
      page: state.page, size: state.size, sort: state.sort, sortKey: sortCol && sortCol.sortKey, sortable: !(sortCol && sortCol.serverSort === false),
      q: state.q, searchKeys: cfg.searchKeys, view: cfg.views.find((v) => v.key === state.base) || null,
      pipeline: cfg.pipeline ? { key: cfg.pipeline.key, value: state.pipeline } : null,
      assoc: state.assocFilter,
      filters: cfg.filters.map((f) => ({ filter: f, value: state.filters[f.key] })), advanced: state.advanced, kindOf: ownKind,
    };
  }
  function ensureFull() {
    if (!isLazy(cfg.type)) return Promise.resolve(false);
    if (!fullLoading) {
      root.classList.add('is-loading');
      // The other tables too: the board's cards, the exports and the association filters read them in memory.
      const related = ['contacts', 'companies', 'deals', 'tickets'].filter((t) => t !== cfg.type);
      fullLoading = Promise.all([ensureAll(cfg.type), ensureAllActivities(), ...related.map((t) => ensureAll(t))])
        .then(() => { root.classList.remove('is-loading'); render(); return true; })
        .catch((e) => { console.error('[lista] carga completa', e); root.classList.remove('is-loading'); fullLoading = null; return false; });
    }
    return fullLoading;
  }
  function ensureRemote() {
    const spec = remoteSpec();
    const sig = JSON.stringify({ page: spec.page, size: spec.size, sort: spec.sort, q: spec.q, view: spec.view && spec.view.key, pipeline: spec.pipeline && spec.pipeline.value, assoc: spec.assoc ? `${spec.assoc.type}:${spec.assoc.id}` : '', filters: spec.filters.map((f) => [f.filter.key, f.value || '']), advanced: spec.advanced });
    if (remote.sig === sig) return;
    clearTimeout(remote.timer);
    const delay = spec.q !== remote.lastQ ? 200 : 0;
    remote.lastQ = spec.q;
    root.classList.add('is-loading');
    remote.timer = setTimeout(() => {
      const seq = (remote.seq += 1);
      fetchPage(listClient(), cfg.type, spec)
        .then(async (res) => {
          if (seq !== remote.seq) return;
          if (!res.exact) {
            // Not expressible in the query: load everything and go on in memory. Meanwhile (and if the full
            // load isn't possible) the page already on screen is filtered in memory with the same conditions.
            remote.sig = sig;
            remote.fallback = true;
            ensureFull().then((loaded) => { if (!loaded) { root.classList.remove('is-loading'); render(); } });
            return;
          }
          // The rows this page points to (the contacts' companies, the tickets' contacts…) come by id before the paint.
          await ensureRelatedFor(cfg.type, res.rows);
          if (seq !== remote.seq) return;
          remote.sig = sig;
          remote.fallback = false;
          remote.total = res.total;
          setPageRows(cfg.type, res.rows);
          root.classList.remove('is-loading');
          render();
        })
        .catch((e) => { console.error('[lista] página', e); root.classList.remove('is-loading'); ensureFull(); });
    }, delay);
  }
  function setFrozenCount(n) {
    state.frozenCount = Math.max(0, Math.min(Number(n) || 0, state.columns.length));
    state.frozen = state.frozenCount > 0;
    setPrefs(cfg.type, { frozen: state.frozen, frozenCount: state.frozenCount });
  }
  // Conditional highlighting ("Editar resaltado condicional" in the column menu): header tint = lightest shade.
  const hlHeader = (key) => (state.highlights[key] ? hlShades(state.highlights[key].style)[4] : '');
  const DEFAULT_W = 190;
  const FIRST_W = 280;
  const MIN_W = 80;
  // Default width by what the column holds, so e-mails, names and phones are readable at once.
  function naturalWidth(key, i) {
    if (i === 0) return FIRST_W;
    if (cfg.defaultWidths && cfg.defaultWidths[key]) return cfg.defaultWidths[key];
    const p = props[key];
    const kind = p ? p.kind : '';
    if (kind === 'email' || key === 'email' || key === 'alt_email') return 270;
    if (kind === 'url' || key === 'domain' || key === 'website') return 240;
    if (kind === 'phone') return 200;
    if (kind === 'date' || kind === 'datetime') return 180;
    if (['number', 'currency', 'percent', 'score', 'id', 'bool'].includes(kind)) return 160;
    if (key === 'description' || key === 'message') return 320;
    if (/company|empresa|assoc/.test(key)) return 240;
    if (kind === 'user' || key === 'owner') return 220;
    return DEFAULT_W;
  }
  const widthOf = (key, i) => state.widths[key] || naturalWidth(key, i);
  const FIXED_W = 48 + 44; // checkbox column + «+» column
  // The widths the table shows (pedido del usuario, 15-dic-2026, user-listas-scroll-x: vuelve el desplazamiento
  // horizontal que el Paquete C había cambiado por un ajuste con elipsis): every column keeps its natural, readable
  // width; when they don't fill the area the last one takes the spare room (no scroll), and when they exceed it the
  // table is wider than its container and .table-wrap scrolls sideways (overflow-x: auto, with the sticky columns of
  // .is-overflowing). Columns are never squeezed to force a fit.
  function fittedWidths(keys, avail) {
    const natural = keys.map((k, i) => widthOf(k, i));
    const total = natural.reduce((s, w) => s + w, 0);
    const room = avail - FIXED_W;
    if (room >= total) return natural.map((w, i) => (i === keys.length - 1 ? w + (room - total) : w));
    return natural;
  }
  function fitColumns() {
    const wrapEl = $('table-wrap');
    const colsEl = [...$('colgroup').querySelectorAll('col[data-key]')];
    if (!wrapEl || !colsEl.length) return;
    const avail = wrapEl.clientWidth;
    const keys = colsEl.map((c) => c.dataset.key);
    const widths = fittedWidths(keys, avail);
    colsEl.forEach((c, i) => { c.style.width = `${widths[i]}px`; });
    const total = FIXED_W + widths.reduce((s, w) => s + w, 0);
    table.style.width = `${Math.max(total, avail)}px`;
    wrapEl.classList.toggle('is-overflowing', total > avail);
    // The sticky offsets of the frozen columns follow the widths actually shown.
    if (state.frozenCount > 0) {
      const lefts = [];
      widths.reduce((acc, w, i) => { lefts[i] = acc; return acc + w; }, 48);
      table.querySelectorAll('th.fz, td.fz').forEach((el) => { const i = keys.indexOf(el.dataset.key); if (i >= 0) el.style.setProperty('--fzl', `${lefts[i]}px`); });
    }
  }
  function pushLayout() {
    layoutHistory.push({ columns: state.columns.slice(), widths: { ...state.widths } });
    if (layoutHistory.length > 30) layoutHistory.shift();
  }

  // A column is either configured explicitly or derived from the property catalog.
  function col(key) {
    const explicit = cfg.columns.find((c) => c.key === key);
    if (explicit) return explicit;
    const p = props[key];
    if (!p) return null;
    const text = (r) => {
      const v = r[key];
      if (v === undefined || v === null || v === '') return '';
      if (p.kind === 'currency') return formatMoney(v, key === 'amount' ? r.deal_currency_code : undefined);
      if (p.kind === 'percent') return `${v} %`;
      if (p.kind === 'date' || p.kind === 'datetime') return formatDate(v);
      if (p.kind === 'phone') return displayPhone(v);
      if (p.kind === 'file') { const att = attachmentsFor(cfg.type, r.id).find((a) => String(a.id) === String(v)); return att ? att.name : String(v); }
      return String(v);
    };
    const sortValue = (r) => {
      const v = r[key];
      if (p.kind === 'date' || p.kind === 'datetime') return v ? new Date(v).getTime() : 0;
      if (['number', 'currency', 'percent', 'score', 'id'].includes(p.kind)) return Number(v) || 0;
      return String(v ?? '');
    };
    const render = ['url', 'email', 'phone'].includes(p.kind)
      ? (r) => (r[key] ? linkHtml(p.kind, String(r[key])) : '<span class="muted">—</span>')
      : p.kind === 'user'
        ? (r) => ownerHtml(r[key])
        : (r) => (text(r) === '' ? '<span class="muted">—</span>' : esc(text(r)));
    return { key, label: p.label, text, sortValue, render };
  }
  const labelOf = (key) => (col(key) || { label: key }).label;
  const visibleColumns = () => state.columns.map(col).filter(Boolean);
  const cellText = (c, r) => (c.text ? c.text(r) : r[c.key] ?? '');
  // Web addresses, e-mails and phones open from the table (teal link, external icon, tooltip with the full address).
  const PHONE_KEYS = new Set(['phone', 'mobilephone', 'alt_phone', 'fax', 'hs_whatsapp_phone_number']);
  function kindForLink(key) {
    const p = props[key];
    if (p && ['url', 'email', 'phone'].includes(p.kind)) return p.kind;
    if (key === 'email' || key === 'alt_email') return 'email';
    if (PHONE_KEYS.has(key)) return 'phone';
    if (key === 'domain' || key === 'website') return 'url';
    return '';
  }
  // Date columns follow the shared table rule (data.js): short date in the cell, full date-time as tooltip.
  const isDateColumn = (c) => (props[c.key] && ['date', 'datetime'].includes(props[c.key].kind)) || /Date$|^due$|^created$|^lastActivity$/.test(c.key);
  // HubSpot style (pedido del usuario, 29-dic-2026): any empty field shows «--» muted, never a blank cell.
  const EMPTY_CELL = '<span class="muted">--</span>';
  const cellHtml = (c, r) => {
    const html = cellValueHtml(c, r);
    return html === '' || html === undefined || html === null ? EMPTY_CELL : html;
  };
  const cellValueHtml = (c, r) => {
    if (props[c.key]?.sensitive) return sensitiveValue(r[c.key]);
    if (c.render) return c.render(r);
    const k = kindForLink(c.key);
    const v = r[c.key];
    if (k && v !== undefined && v !== null && v !== '') return linkHtml(k, String(v));
    if (isDateColumn(c) && v && !Number.isNaN(new Date(v).getTime())) return `<span class="cell__date" title="${esc(formatDateTime(v))}">${esc(cellText(c, r))}</span>`;
    // Selection properties show the option's label (renamed or archived options keep reading well).
    const p = props[c.key];
    if (p && p.kind === 'enum' && Array.isArray(p.optionDefs) && p.optionDefs.length && !c.text && v !== undefined && v !== null && v !== '') return esc(optionLabel(p, v));
    return esc(cellText(c, r));
  };
  // The number a cell counts as on the colour scale: sort value (numbers, money, dates as timestamps) or nothing.
  const NUMERIC_KINDS = new Set(['number', 'currency', 'percent', 'score', 'id', 'date', 'datetime']);
  function numericOf(c, r) {
    const raw = r[c.key];
    if (raw === undefined || raw === null || raw === '') return null;
    if (c.sortValue) {
      const v = c.sortValue(r);
      if (typeof v === 'number' && !Number.isNaN(v)) return v;
    }
    if (typeof raw === 'number') return raw;
    const p = props[c.key];
    if (p && NUMERIC_KINDS.has(p.kind)) {
      const v = p.kind === 'date' || p.kind === 'datetime' ? new Date(raw).getTime() : Number(String(raw).replace(/[^\d.-]/g, ''));
      return Number.isNaN(v) ? null : v;
    }
    return null;
  }
  // Min/max of one column over all the rows of the view ("todos los datos de esta columna").
  function columnStats(list, c) {
    let min = Infinity;
    let max = -Infinity;
    let n = 0;
    list.forEach((r) => {
      const v = numericOf(c, r);
      if (v === null) return;
      n += 1;
      if (v < min) min = v;
      if (v > max) max = v;
    });
    return { min, max, numeric: n > 0 };
  }
  function highlightStats(list, cols) {
    const stats = {};
    cols.forEach((c) => {
      if (state.highlights[c.key]) stats[c.key] = columnStats(list, c);
    });
    return stats;
  }
  // Background of a cell: step 0 (darkest) for the highest value … step 4 (lightest) for the lowest;
  // columns without numbers get the middle shade on every filled cell.
  function hlCell(c, r, stats) {
    const h = state.highlights[c.key];
    if (!h) return '';
    const txt = String(cellText(c, r) ?? '');
    if (txt === '' || txt === '—' || txt === '--') return '';
    const shades = hlShades(h.style);
    const s = stats[c.key];
    if (!s || !s.numeric) return shades[2];
    const v = numericOf(c, r);
    if (v === null) return '';
    if (s.max === s.min) return shades[2];
    const t = (v - s.min) / (s.max - s.min);
    return shades[4 - Math.min(4, Math.max(0, Math.floor(t * 5)))];
  }
  const allKeys = () => {
    const seen = new Set();
    const out = [];
    groups.forEach((grp) => grp.items.forEach(([k]) => { if (!seen.has(k)) { seen.add(k); out.push(k); } }));
    cfg.columns.forEach((c) => { if (!seen.has(c.key)) { seen.add(c.key); out.push(c.key); } });
    return out;
  };

  const OBJECTS = [['contacts', 'Contactos'], ['companies', 'Empresas'], ['deals', 'Negocios'], ['tickets', 'Tickets'], ['tasks', 'Tareas']];
  const plural = cfg.plural || cfg.title.toLowerCase();
  // Bulk bar wording and actions (contacts add "Crear tareas" and "Agregar a segmento").
  const bulkNoun = { singular: (cfg.bulk && cfg.bulk.singular) || (cfg.singular || cfg.title).toLowerCase(), plural: (cfg.bulk && cfg.bulk.plural) || plural };
  const bulkActions = (cfg.bulk && cfg.bulk.actions) || ['assign', 'edit', 'delete', 'export'];
  const bulkFem = cfg.bulk && cfg.bulk.feminine !== undefined ? cfg.bulk.feminine : /a$/.test(bulkNoun.singular); // "empresa seleccionada"
  const bulkWord = (n, word) => `${word}${bulkFem ? 'a' : 'o'}${n === 1 ? '' : 's'}`; // seleccionado(s) / eliminada(s)…
  const bulkN = (n) => `${n} ${n === 1 ? bulkNoun.singular : bulkNoun.plural}`;
  // actionsMenu: true shows every option; an object can switch off `dupes` / `fixFormat` (tickets).
  const actionsOpt = (k) => !(cfg.actionsMenu && typeof cfg.actionsMenu === 'object' && cfg.actionsMenu[k] === false);

  root.innerHTML = `
    <div class="lpage">
    <div class="page-head page-head--list">
      <div class="menu">
        <button class="ltitle" type="button" aria-haspopup="true" aria-expanded="false"><h1 class="page-title">${cfg.title}</h1> <span class="caret caret--lg"></span></button>
        <div class="menu__panel">
          ${OBJECTS.map(([k, l]) => `<a class="menu__item${k === cfg.type ? ' is-current' : ''}" href="../${k}/">${l}</a>`).join('')}
        </div>
      </div>
      <div class="page-head__actions">
        ${cfg.actionsMenu
          ? `<div class="menu" id="actions-menu">
          <button class="btn btn--ghost btn--pillx" type="button" aria-haspopup="true" aria-expanded="false">Acciones <span class="caret"></span></button>
          <div class="menu__panel menu__panel--right">
            <button class="menu__item" type="button" data-action="export">Exportar</button>
            ${actionsOpt('dupes') ? '<button class="menu__item" type="button" data-action="dupes">Gestionar duplicados</button>' : ''}
            <button class="menu__item" type="button" data-action="trash"><span class="menu__ico" aria-hidden="true">${ACT_ICONS.trash}</span>Restaurar registros eliminados</button>
            <button class="menu__item" type="button" data-action="bulk-edit-menu">Editar propiedades en lote</button>
            ${actionsOpt('fixFormat') ? '<button class="menu__item" type="button" data-action="fix-format">Corregir problemas de formato</button>' : ''}
            <div class="menu__sep"></div>
            <button class="menu__item" type="button" data-action="columns">Editar columnas</button>
            <a class="menu__item" href="../data/?from=${cfg.type}">Importar</a>
          </div>
        </div>`
          : `<div class="menu">
          <button class="icon-btn icon-btn--round" type="button" aria-label="Más opciones" aria-haspopup="true">${ACT_ICONS['more-v']}</button>
          <div class="menu__panel menu__panel--right">
            <button class="menu__item" type="button" data-action="columns">Editar columnas</button>
            <button class="menu__item" type="button" data-action="export">Exportar vista</button>
            <a class="menu__item" href="../data/?from=${cfg.type}">Importar</a>
            <button class="menu__item" type="button" data-action="${softDeletes(cfg.type) ? 'trash' : 'restore'}"><span class="menu__ico" aria-hidden="true">${ACT_ICONS.trash}</span>Restaurar registros eliminados</button>
          </div>
        </div>`}
        ${cfg.addDirect
          ? `<button class="btn btn--primary btn--pillx" type="button" data-action="create">${cfg.addLabel || `Agregar ${plural}`}</button>`
          : `<div class="menu">
          <button class="btn btn--primary btn--pillx" type="button" aria-haspopup="true" aria-expanded="false">${cfg.addLabel || `Agregar ${plural}`} <span class="caret"></span></button>
          <div class="menu__panel menu__panel--right">
            <button class="menu__item" type="button" data-action="create">${cfg.createLabel}</button>
            <a class="menu__item" href="../data/?from=${cfg.type}">Importar desde un archivo</a>
          </div>
        </div>`}
      </div>
    </div>

    <div class="views" id="views-bar"></div>

    <div class="panel panel--list">
      <div class="view-dirty" id="view-dirty" hidden>
        <span class="view-dirty__text">Has cambiado los filtros o las columnas de esta vista.</span>
        <span class="view-dirty__btns">
          <button class="btn btn--primary btn--sm" type="button" data-action="view-save" id="view-save-btn">Guardar vista</button>
          <button class="btn btn--ghost btn--sm" type="button" data-action="view-saveas">Guardar como nueva</button>
          <button class="link-btn" type="button" data-action="view-discard">Descartar cambios</button>
        </span>
      </div>

      <div class="ltoolbar">
        <div class="ltoolbar__left">
          <div class="search search--pill">
            <span class="ico ico--search" aria-hidden="true"></span>
            <input id="row-search" type="search" placeholder="Buscar ( / )" aria-label="Buscar" />
          </div>
          <button class="pill" type="button" data-action="toggle-filters" id="filter-pill"><span class="ico ico--filter"></span> Filtro</button>
          <div class="menu">
            <button class="pill" type="button" aria-haspopup="true" aria-expanded="false" id="sort-pill"><span class="ico-13" aria-hidden="true">${ACT_ICONS['sort-none']}</span>Ordenar por</button>
            <div class="menu__panel" id="sort-menu"></div>
          </div>
        </div>
        <div class="ltoolbar__right">
          ${cfg.extraActions || ''}
          ${
            cfg.pipeline
              ? `<div class="menu menu--pipeline" id="pipeline-wrap">
                  <button class="pill pill--pipeline" type="button" id="pipeline-pill" aria-haspopup="true" aria-expanded="false"><span id="pipeline-label">Todos los pipelines</span> <span class="caret"></span></button>
                  <div class="menu__panel menu__panel--right pmenu" id="pipeline-menu">
                    <div class="pmenu__search"><input type="search" id="pipeline-q" placeholder="Buscar" aria-label="Buscar pipeline" autocomplete="off" /><span class="ico ico--search" aria-hidden="true"></span></div>
                    <div class="pmenu__list" id="pipeline-items"></div>
                    <div class="pmenu__foot"><a href="${cfg.pipeline.manageHref || '#'}">Administrar pipelines <span class="ext ico ico--ext" aria-hidden="true"></span></a></div>
                  </div>
                </div>`
              : ''
          }
          ${
            cfg.board
              ? `<span class="seg seg--icons" role="group" aria-label="Modo de vista">
                  <button class="seg__btn tip" type="button" data-action="mode-board" aria-label="Vista de panel"><span class="ico ico--board"></span><span class="tip__text">Vista de panel</span></button>
                  <button class="seg__btn tip" type="button" data-action="mode-table" aria-label="Vista de tabla"><span class="ico ico--grid"></span><span class="tip__text">Vista de tabla</span></button>
                </span>`
              : ''
          }
          <div class="menu menu--vsettings" id="vsettings">
            <button class="icon-btn icon-btn--round icon-btn--ico tip" type="button" aria-label="Ver configuración" aria-haspopup="true" aria-expanded="false" id="vsettings-btn"><span class="ico ico--gear"></span><span class="tip__text">Ver configuración</span></button>
            <div class="menu__panel menu__panel--right vsmenu" id="vsettings-menu" role="menu"></div>
          </div>
          <button class="icon-btn icon-btn--round tip" type="button" data-action="toggle-filters" aria-label="Mostrar u ocultar filtros" id="collapse-btn"><span class="collapse-ico" id="collapse-ico" aria-hidden="true">${ACT_ICONS['chevron-up']}</span><span class="tip__text" id="collapse-tip">Ocultar filtros</span></button>
        </div>
      </div>

      <div class="quickbar" id="quickbar">
        <div class="quickbar__left" id="filter-bar">
          <span id="assoc-chip"></span>
          ${cfg.filters
            .map(
              (f) => `
            <div class="menu">
              <button class="qchip" type="button" data-filter="${f.key}" data-label="${esc(f.label)}" aria-haspopup="true">${f.label} <span class="caret"></span></button>
              <div class="menu__panel">
                <button class="menu__item" type="button" data-filter="${f.key}" data-value="">Todos</button>
                ${(props[f.key] && props[f.key].overridden && props[f.key].choices ? props[f.key].choices : f.options).map(([v, l]) => `<button class="menu__item" type="button" data-filter="${f.key}" data-value="${esc(v)}">${esc(l)}</button>`).join('')}
              </div>
            </div>`,
            )
            .join('')}
          <button class="icon-btn icon-btn--round icon-btn--sm" type="button" data-action="advanced" aria-label="Añadir filtro" title="Añadir filtro"><span class="ico ico--plus" aria-hidden="true"></span></button>
          <button class="icon-btn icon-btn--round icon-btn--sm" type="button" data-action="edit-quick" aria-label="Editar filtros rápidos" title="Editar filtros rápidos">${PEN}</button>
          <span class="pill pill--adv" id="adv-pill" hidden><button type="button" data-action="advanced"><span class="ico ico--filter"></span> Filtros avanzados <span class="badge" id="adv-count">0</span></button><button type="button" data-action="adv-clear-all" aria-label="Quitar filtros avanzados">×</button></span>
          <button class="link-btn" type="button" id="filters-clear-all" data-action="filters-clear-all" hidden>Borrar todo</button>
        </div>
      </div>

      ${cfg.summary ? `<div class="kpis" id="kpis"><div class="kpis__track" id="kpis-track"></div></div>` : ''}

      <div class="bulk" id="bulk" hidden>
        <span class="bulk__count" id="bulk-count">0 seleccionados</span>
        <button class="bulk__clear" type="button" data-action="bulk-clear" aria-label="Limpiar selección" title="Limpiar selección">×</button>
        <span class="bulk__actions">
          ${bulkActions.includes('assign') ? '<button class="bulk__btn" type="button" data-action="bulk-assign"><span aria-hidden="true">→</span> Asignar</button>' : ''}
          ${bulkActions.includes('edit') ? `<button class="bulk__btn" type="button" data-action="bulk-edit">${HOMOGENEOUS ? `<span class="bulk__ico" aria-hidden="true">${ACT_ICONS.edit}</span>` : '<span aria-hidden="true">✎</span>'} Editar</button>` : ''}
          ${bulkActions.includes('delete') ? `<button class="bulk__btn" type="button" data-action="delete"><span class="bulk__ico" aria-hidden="true">${ACT_ICONS.trash}</span> Eliminar</button>` : ''}
          ${bulkActions.includes('tasks') ? '<button class="bulk__btn" type="button" data-action="bulk-tasks"><span class="ico ico--plus" aria-hidden="true"></span>Crear tareas</button>' : ''}
          ${bulkActions.some((a) => ['enroll', 'workflow', 'segment', 'export'].includes(a)) ? `<span class="menu">
            <button class="bulk__btn" type="button" aria-haspopup="true" aria-expanded="false">Más <span class="caret"></span></button>
            <span class="menu__panel">
              ${bulkActions.includes('enroll') ? '<button class="menu__item" type="button" data-action="bulk-enroll">Inscribir en secuencia</button>' : ''}
              ${bulkActions.includes('workflow') ? '<button class="menu__item" type="button" data-action="bulk-workflow">Inscribir en workflow</button>' : ''}
              ${bulkActions.includes('segment') ? '<button class="menu__item" type="button" data-action="bulk-segment">Agregar a segmento</button>' : ''}
              ${bulkActions.includes('export') ? '<button class="menu__item" type="button" data-action="bulk-export">Exportar</button>' : ''}
            </span>
          </span>` : ''}
        </span>
        <span class="bulk__all" id="bulk-all" hidden></span>
      </div>

      <div class="table-wrap" id="table-wrap">
        <table class="table table--fixed" id="table">
          <colgroup id="colgroup"></colgroup>
          <thead><tr id="head-row"></tr></thead>
          <tbody id="rows"></tbody>
        </table>
        <div class="col-guide" id="col-guide" hidden></div>
        <div class="col-ghost" id="col-ghost" hidden></div>
      </div>
      <div class="kanban" id="kanban" hidden></div>
      <div class="table-wrap-tail">
        <div class="empty" id="empty" hidden></div>
      </div>

      <div id="list-pagination"></div>
    </div>

    <div class="listfoot">
      <span class="pill pill--total" id="total-pill">0 ${plural}</span>
      <div class="listfoot__right">
        <button class="icon-btn icon-btn--round icon-btn--ico" type="button" data-action="refresh" aria-label="Actualizar" title="Actualizar">${ACT_ICONS.refresh}</button>
        <button class="pill" type="button" data-action="export">${ACT_ICONS.export}Exportar</button>
        <span class="pillgroup">
          <button class="pill" type="button" data-action="undo-layout" id="undo-btn" aria-label="Deshacer cambio de columnas" title="Deshacer cambio de columnas" disabled>${ACT_ICONS.undo}</button>
          <button class="pill" type="button" data-action="view-clone" aria-label="Clonar vista" title="Clonar vista">${ACT_ICONS.copy}</button>
        </span>
      </div>
    </div>
    </div>

    <div class="cellpop" id="cellpop" hidden role="dialog" aria-labelledby="cellpop-title">
      <div class="cellpop__head"><h3 id="cellpop-title">Editar</h3><button class="icon-btn" type="button" data-cp="close" aria-label="Cerrar">×</button></div>
      <div class="cellpop__body" id="cellpop-body"></div>
      <div class="cellpop__foot">
        <button class="pill pill--save" type="button" data-cp="save" id="cellpop-save" disabled>Guardar</button>
        <button class="pill" type="button" data-cp="close">Cancelar</button>
      </div>
    </div>

    <aside class="preview" id="preview" aria-hidden="true" aria-label="Vista previa">
      <div class="preview__body">
      <div class="preview__top">
        <span class="avatar avatar--lg avatar--soft" id="pv-avatar">··</span>
        <span class="preview__tools">
          <div class="menu">
            <button class="icon-btn" type="button" aria-label="Más" aria-haspopup="true">${ACT_ICONS.more}</button>
            <div class="menu__panel menu__panel--right">
              <a class="menu__item" href="#" id="pv-open-item">Ver registro</a>
              <button class="menu__item" type="button" data-pv="copy-link">Copiar enlace</button>
              <button class="menu__item" type="button" data-pv="close">Cerrar</button>
            </div>
          </div>
          <button class="icon-btn icon-btn--ico" type="button" data-pv="close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button>
        </span>
      </div>
      <h2 class="preview__name" id="pv-name">—</h2>
      <p class="preview__sub" id="pv-sub"></p>
      <p class="preview__mail" id="pv-mail"></p>
      <div class="preview__quick">
        <button class="quick" type="button" data-pv="note"><span class="quick__ico">${ACT_ICONS.note}</span>Nota</button>
        <button class="quick" type="button" data-pv="email"><span class="quick__ico">${ACT_ICONS.email}</span>Correo</button>
        <button class="quick" type="button" data-pv="call"><span class="quick__ico">${ACT_ICONS.call}</span>Llamada</button>
        <button class="quick" type="button" data-pv="task"><span class="quick__ico">${ACT_ICONS.task}</span>Tarea</button>
        <button class="quick" type="button" data-pv="meeting"><span class="quick__ico">${ACT_ICONS.meeting}</span>Reunión</button>
        <button class="quick" type="button" data-pv="more"><span class="quick__ico">${ACT_ICONS.more}</span>Más</button>
      </div>
      <div class="preview__about">
        <div class="preview__about-head">
          <button class="card__toggle" type="button" data-pv="toggle"><span class="chev">⌄</span> Acerca de este objeto <span id="pv-type"></span></button>
          <span class="card__tools">
            <div class="menu">
              <button class="link-btn" type="button" aria-haspopup="true">Acciones <span class="caret"></span></button>
              <div class="menu__panel menu__panel--right">
                <a class="menu__item" href="#" id="pv-props-item">Ver todas las propiedades</a>
                <button class="menu__item" type="button" data-pv="follow" id="pv-follow-item">Seguir</button>
                <button class="menu__item" type="button" data-pv="clone">Clonar</button>
                <button class="menu__item" type="button" data-pv="delete">Eliminar</button>
                <button class="menu__item" type="button" data-pv="export">Exportar datos</button>
              </div>
            </div>
            <a class="icon-btn icon-btn--round icon-btn--sm" id="pv-customize" href="../layout/?type=${cfg.type}&preview=1&from=list" aria-label="Personalizar el panel de vista previa" title="Personalizar el panel de vista previa"><span class="ico ico--gear" aria-hidden="true"></span></a>
          </span>
        </div>
        <dl class="props" id="pv-props"></dl>
      </div>
      <div class="preview__extra" id="pv-extra"></div>
      </div>
      <div class="preview__foot"><a class="btn btn--primary btn--block btn--pillx" id="pv-open" href="#">Ver registro</a></div>
    </aside>

    <div class="drawer" id="create-drawer" aria-hidden="true">
      <div class="drawer__panel" role="dialog" aria-labelledby="create-title">
        <div class="drawer__head"><h2 id="create-title">${cfg.createLabel}</h2><button class="drawer__close" type="button" data-close="create-drawer" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <form class="drawer__body" id="create-form">
          ${CREATE_FORMS[cfg.type] ? editFormLinkHtml(cfg.type) : ''}${cfg.createFields.map((f) => fieldHtml(f, props[f.name])).join('')}${customFieldsHtml(cfg.type)}${CREATE_FORMS[cfg.type] ? '<div data-create-extra></div>' : ''}
        </form>
        <div class="drawer__foot">
          <button class="btn btn--primary" type="submit" form="create-form">Crear</button>
          <button class="btn btn--ghost" type="button" data-close="create-drawer">Cancelar</button>
        </div>
      </div>
    </div>

    <div class="drawer drawer--modal" id="columns-drawer" aria-hidden="true">
      <div class="drawer__panel drawer__panel--modal" role="dialog" aria-labelledby="columns-title">
        <div class="drawer__head drawer__head--light">
          <h2 id="columns-title">Editar columnas</h2>
          <button class="drawer__close" type="button" data-close="columns-drawer" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button>
        </div>
        <div class="coled">
          <div class="coled__left">
            <div class="search coled__search">
              <span class="ico ico--search" aria-hidden="true"></span>
              <input id="col-search" type="search" placeholder="Buscar propiedades" aria-label="Buscar propiedades" />
            </div>
            <p class="muted coled__hint" id="col-hint"></p>
            <div class="coled__groups" id="col-groups"></div>
          </div>
          <div class="coled__right">
            <div class="coled__right-head">
              <h3>Columnas seleccionadas (<span id="col-count">0</span>)</h3>
              <button class="link-btn" type="button" id="columns-reset">Restablecer columnas predeterminadas</button>
            </div>
            <label class="coled__freeze"><input type="checkbox" id="col-freeze" /> Fijar la primera columna al desplazarse</label>
            <p class="muted coled__hint">Arrastra para reordenar. La primera columna se muestra siempre a la izquierda.</p>
            <ul class="coled__selected" id="col-selected"></ul>
          </div>
        </div>
        <div class="drawer__foot">
          <button class="btn btn--primary" type="button" id="columns-apply">Aplicar</button>
          <button class="btn btn--ghost" type="button" data-close="columns-drawer">Cancelar</button>
        </div>
      </div>
    </div>

    <div class="drawer" id="adv-drawer" aria-hidden="true">
      <div class="drawer__panel drawer__panel--adv" role="dialog" aria-labelledby="adv-title">
        <div class="drawer__head"><h2 id="adv-title">Todos los filtros</h2><button class="drawer__close" type="button" data-close="adv-drawer" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <div class="drawer__body allf">
          <section class="allf__section" id="allf-assoc">
            <h3>Asociación</h3>
            <p class="muted">Filtrar por objeto asociado: ${esc(plural)} vinculados a otros registros (cualquiera, o los que cumplen un filtro por nombre).</p>
            <div id="allf-assoc-rows"></div>
            <button class="link-btn" type="button" data-allf="add-assoc">+ Agregar filtro de asociación</button>
          </section>
          <div class="allf__and"><span>Y</span></div>
          <section class="allf__section" id="allf-advanced">
            <h3>Filtros avanzados</h3>
            <p class="muted adv-intro">Condiciones sobre las propiedades del ${esc(SINGULAR[cfg.type] || cfg.singular || cfg.title).toLowerCase()}: dentro de un grupo se cumplen todas (<strong>Y</strong>); entre grupos basta con una (<strong>O</strong>).</p>
            <details class="adv-help">
              <summary>¿Qué puedo filtrar?</summary>
              <dl>
                <dt>Filtros avanzados</dt>
                <dd>Condiciones sobre los datos del propio registro: su propietario, su fecha de creación, si tiene teléfono… Las opciones cambian según el tipo de propiedad: un texto ofrece «es igual a cualquiera de» o «contiene exactamente», un número «es mayor que» o «está entre», una fecha «es anterior a» o «es este mes», una lista «es cualquiera de». Ejemplo: «Propietario es cualquiera de: yo <strong>Y</strong> Número de teléfono es conocido».</dd>
                <dt>Filtros por asociación</dt>
                <dd>Condiciones sobre los registros vinculados (su empresa, sus negocios, sus tickets). El resultado sigue mostrando ${esc(plural)}. Ejemplo: «Empresa asociada › Estado/Región es igual a Florida». Con una etiqueta de asociación limitas la relación, por ejemplo solo la empresa principal.</dd>
                <dt>Combinarlos</dt>
                <dd>Sí: «Propietario es cualquiera de: yo <strong>Y</strong> Empresa asociada › Estado/Región es cualquiera de: Florida» mezcla un dato del registro con uno de su empresa. Un segundo grupo añade una alternativa (<strong>O</strong>).</dd>
              </dl>
            </details>
            <p class="muted adv-summary" id="adv-summary"></p>
            <div id="adv-groups"></div>
            <div class="allf__addwrap">
              <button class="btn btn--ghost btn--sm" type="button" id="allf-add" data-allf="add" aria-haspopup="listbox" aria-expanded="false">+ Agregar filtro</button>
              <select id="allf-prop" data-prop-select aria-label="Propiedad"><option value="">Propiedad…</option></select>
            </div>
            <button class="link-btn" type="button" id="adv-add-group">+ Añadir grupo de filtros (O)</button>
          </section>
        </div>
        <div class="drawer__foot">
          <button class="btn btn--primary" type="button" id="adv-apply">Aplicar filtros</button>
          <button class="btn btn--ghost" type="button" id="adv-clear">Borrar todo</button>
        </div>
      </div>
    </div>

    <div class="drawer drawer--modal" id="view-dialog" aria-hidden="true">
      <div class="drawer__panel drawer__panel--dialog" role="dialog" aria-labelledby="view-dialog-title">
        <div class="drawer__head drawer__head--light"><h2 id="view-dialog-title">Crear vista</h2><button class="drawer__close" type="button" data-close="view-dialog" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <form class="drawer__body" id="view-form">
          <label class="field"><span>Nombre de la vista</span><input name="name" type="text" required maxlength="60" placeholder="Por ejemplo: Leads de octubre" /></label>
          <fieldset class="field share-field" id="view-share">
            <span>Compartir con</span>
            <label class="radio"><input type="radio" name="share" value="private" checked /> <span><strong>Privada</strong><small>Solo tú puedes ver esta vista.</small></span></label>
            <label class="radio"><input type="radio" name="share" value="team" /> <span><strong>Mi equipo</strong><small>Los miembros de tu equipo pueden verla.</small></span></label>
            <label class="radio"><input type="radio" name="share" value="all" /> <span><strong>Todos</strong><small>Cualquier usuario de la cuenta puede verla.</small></span></label>
          </fieldset>
          <p class="muted" id="view-dialog-hint"></p>
        </form>
        <div class="drawer__foot">
          <button class="btn btn--primary" type="submit" form="view-form" id="view-dialog-ok">Crear</button>
          <button class="btn btn--ghost" type="button" data-close="view-dialog">Cancelar</button>
        </div>
      </div>
    </div>

    <div class="drawer drawer--modal" id="allviews-drawer" aria-hidden="true">
      <div class="drawer__panel drawer__panel--modal" role="dialog" aria-labelledby="allviews-title">
        <div class="drawer__head drawer__head--light"><h2 id="allviews-title">Todas las vistas</h2><button class="drawer__close" type="button" data-close="allviews-drawer" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <div class="allviews">
          <div class="allviews__bar">
            <div class="search">
              <span class="ico ico--search" aria-hidden="true"></span>
              <input id="allviews-search" type="search" placeholder="Buscar vistas" aria-label="Buscar vistas" />
            </div>
            <div class="allviews__tabs" id="allviews-scope">
              <button class="chip is-set" type="button" data-scope="all">Todas</button>
              <button class="chip" type="button" data-scope="mine">Creadas por mí</button>
              <button class="chip" type="button" data-scope="standard">Estándar</button>
            </div>
            <button class="btn btn--primary btn--sm" type="button" data-action="view-create">Crear vista</button>
          </div>
          <div class="table-wrap allviews__table">
            <table class="table">
              <thead><tr><th>Nombre</th><th>Creada por</th><th>Compartida con</th><th>Última actualización</th><th></th></tr></thead>
              <tbody id="allviews-rows"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="drawer drawer--modal" id="colinfo-dialog" aria-hidden="true">
      <div class="drawer__panel drawer__panel--dialog" role="dialog" aria-labelledby="colinfo-title">
        <div class="drawer__head drawer__head--light"><h2 id="colinfo-title">Información de la columna</h2><button class="drawer__close" type="button" data-close="colinfo-dialog" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <div class="drawer__body" id="colinfo-body"></div>
        <div class="drawer__foot">
          <a class="btn btn--ghost" href="../settings/#data-properties">Editar propiedad</a>
          <button class="btn btn--ghost" type="button" data-close="colinfo-dialog">Cerrar</button>
        </div>
      </div>
    </div>

    <div class="hlpop" id="hl-pop" hidden role="dialog" aria-labelledby="hl-title" aria-hidden="true">
      <div class="hlpop__head"><h3 id="hl-title">Resaltado condicional</h3><button class="icon-btn" type="button" data-hl-close aria-label="Cerrar">×</button></div>
      <p class="hlpop__note" id="hl-note">Los valores se basan en todos los datos de esta columna</p>
      <div class="hlpop__label">Aparece como</div>
      <div class="hlpop__scale" id="hl-scale" aria-hidden="true"></div>
      <div class="hlpop__ends"><span>Máx.</span><span>Med.</span><span>Mín.</span></div>
      <div class="hlpop__label">Estilo cromático</div>
      <div class="hlpop__styles" id="hl-styles" role="group" aria-label="Estilo cromático"></div>
      <div class="hlpop__foot">
        <button class="btn btn--primary btn--pillx" type="button" data-hl-apply>Aplicar</button>
        <button class="btn btn--ghost btn--pillx" type="button" data-hl-remove id="hl-remove" hidden>Eliminar</button>
      </div>
    </div>

`;

  const $ = (id) => document.getElementById(id);
  const tbody = $('rows');
  const headRow = $('head-row');
  const table = $('table');

  // Advanced filters: conditions live in groups (cond.group). Inside a group all conditions must hold (Y);
  // a record passes when any group holds (O). A condition with cond.assoc looks at the linked records
  // of that association (optionally only those with cond.label) instead of the record itself.
  const groupedConditions = () => {
    const map = new Map();
    state.advanced.filter((c) => c.key && c.section !== 'assoc').forEach((c) => {
      const g = Number(c.group) || 0;
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(c);
    });
    return [...map.values()];
  };
  // The "Asociación" section of the panel: its conditions are joined with Y to the whole advanced block.
  const assocSection = () => state.advanced.filter((c) => c.key && c.section === 'assoc');
  // Kind of a property of this list (explicit columns without a catalog entry get a sensible kind).
  const DATE_KEYS = new Set(['created', 'lastActivity', 'closeDate', 'due', 'closedate']);
  function ownKind(key) {
    const p = props[key];
    if (p) return p.kind;
    if (cfg.editors && cfg.editors[key]) return 'enum';
    if (DATE_KEYS.has(key)) return 'datetime';
    if (key === 'amount') return 'currency';
    return 'text';
  }
  const ownGroup = (key) => kindGroup(ownKind(key));
  function ownConditionMatches(cond, r) {
    const c = col(cond.key);
    const group = ownGroup(cond.key);
    const text = c ? cellText(c, r) : r[cond.key];
    const dateMs = group === 'date' && c && c.sortValue ? c.sortValue(r) : NaN;
    return evalCondition(cond, conditionValues(r[cond.key], text, group, dateMs));
  }
  // "Afiliación a segmentos": the record is (or is not) a member of any of the chosen segments.
  const segmentMatches = (cond, r) => {
    const ids = (Array.isArray(cond.value) ? cond.value : String(cond.value || '').split(/[;,]/)).map((v) => String(v).trim()).filter(Boolean);
    const inAny = ids.some((sid) => { const seg = allSegments().find((s) => String(s.id) === sid); return Boolean(seg) && segmentMembers(seg).some((m) => Number(m.id) === Number(r.id)); });
    return ['noneof', 'nin', 'not'].includes(cond.op) ? !inAny : inAny;
  };
  const conditionMatches = (cond, r) => (cond.assoc === SEGMENT_ASSOC ? segmentMatches(cond, r) : cond.assoc ? assocConditionMatches(cfg.type, cond, r) : ownConditionMatches(cond, r));
  function applyAdvanced(list) {
    const grps = groupedConditions();
    const assoc = assocSection();
    if (!grps.length && !assoc.length) return list;
    return list.filter((r) => assoc.every((cond) => conditionMatches(cond, r)) && (!grps.length || grps.some((g) => g.every((cond) => conditionMatches(cond, r)))));
  }

  // In server mode with the fallback on, the rows on screen go through the same in-memory conditions.
  const serverPage = () => serverMode() && !remote.fallback;
  function filtered() {
    if (serverPage()) return cfg.rows(); // the page the database returned, already filtered and sorted
    let list = cfg.rows();
    const view = cfg.views.find((v) => v.key === state.base);
    if (view && view.filter) list = list.filter(view.filter);
    if (state.assocFilter) list = list.filter(linkedToOrigin);
    if (cfg.pipeline && state.pipeline) list = list.filter((r) => String(r[cfg.pipeline.key]) === state.pipeline);
    cfg.filters.forEach((f) => {
      const v = state.filters[f.key];
      if (v) list = list.filter((r) => f.test(r, v));
    });
    list = applyAdvanced(list);
    if (state.q) list = list.filter((r) => matches(r, state.q, cfg.searchKeys));
    const c = col(state.sort.key);
    list.sort((a, b) => {
      const av = c && c.sortValue ? c.sortValue(a) : a[state.sort.key];
      const bv = c && c.sortValue ? c.sortValue(b) : b[state.sort.key];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * state.sort.dir;
      return String(av ?? '').localeCompare(String(bv ?? ''), 'es') * state.sort.dir;
    });
    return state.nested && cfg.hierarchy ? nestChildren(list) : list;
  }
  // Hierarchy: each record whose parent is in the list follows that parent (indented); the rest keep the sort.
  const depthOf = new Map();
  function nestChildren(list) {
    depthOf.clear();
    const key = cfg.hierarchy.parentKey;
    const ids = new Set(list.map((r) => Number(r.id)));
    const byParent = new Map();
    list.forEach((r) => { const p = Number(r[key]); if (p && ids.has(p) && p !== Number(r.id)) { if (!byParent.has(p)) byParent.set(p, []); byParent.get(p).push(r); } });
    const out = [];
    const placed = new Set();
    const walk = (r, depth) => {
      if (placed.has(Number(r.id))) return;
      placed.add(Number(r.id));
      depthOf.set(Number(r.id), depth);
      out.push(r);
      (byParent.get(Number(r.id)) || []).forEach((child) => walk(child, depth + 1));
    };
    list.forEach((r) => { const p = Number(r[key]); if (!(p && ids.has(p) && p !== Number(r.id))) walk(r, 0); });
    list.forEach((r) => walk(r, 0)); // records inside a cycle, if any
    return out;
  }

  // ---------- saved views ----------
  const stdId = (key) => `std:${key}`;
  // The object's settings of Configuración › Objetos (account_settings when signed in): default view, board count, metrics…
  const objSettingsOf = () => objectSettings(`crm:settings:obj-${cfg.type}`);
  const standardViews = () =>
    cfg.views.map((v) => ({ id: stdId(v.key), name: v.label, standard: true, base: v.key, share: 'all', owner: 'Sistema', updated: null }));
  const allViews = () => [...standardViews(), ...store.custom];
  const viewById = (id) => allViews().find((v) => v.id === id);
  const persist = () => setViewStore(cfg.type, store);
  const cleanAdvanced = (adv) => adv.filter((c) => c.key).map((c) => ({ key: c.key, op: c.op, value: c.value ?? '', value2: c.value2 || '', group: Number(c.group) || 0, assoc: c.assoc || '', label: c.label || '' }));
  const cleanFilters = (f) => Object.fromEntries(Object.entries(f).filter(([, v]) => v));
  const currentSnapshot = () => ({
    filters: cleanFilters(state.filters),
    advanced: cleanAdvanced(state.advanced),
    sort: state.sort,
    columns: state.columns,
  });
  const savedSnapshot = (view) => ({
    filters: cleanFilters(view.filters || {}),
    advanced: cleanAdvanced(view.advanced || []),
    sort: view.sort || cfg.defaultSort || { key: 'created', dir: -1 },
    columns: view.columns || getPrefs(cfg.type).columns || defaultColumns,
  });
  const isDirty = () => {
    const v = viewById(state.viewId);
    return Boolean(v) && JSON.stringify(currentSnapshot()) !== JSON.stringify(savedSnapshot(v));
  };

  function activateView(id, { keepOpen = true } = {}) {
    const v = viewById(id) || standardViews()[0];
    const snap = savedSnapshot(v);
    state.viewId = v.id;
    state.base = v.base || cfg.views[0].key;
    state.filters = { ...snap.filters };
    state.advanced = snap.advanced.map((c) => ({ ...c }));
    state.sort = { ...snap.sort };
    state.columns = snap.columns.slice();
    state.page = 1;
    state.selected.clear();
    if (keepOpen && !store.open.includes(v.id)) store.open.push(v.id);
    store.active = v.id;
    persist();
    render();
  }

  function saveCurrentView() {
    const v = viewById(state.viewId);
    if (!v || v.standard) return;
    Object.assign(v, currentSnapshot(), { updated: Date.now() });
    persist();
    render();
    toast(`Vista "${v.name}" guardada`);
  }

  function createView({ name, share, fromCurrent = true, copyOf = null }) {
    const src = copyOf ? savedSnapshot(copyOf) : fromCurrent ? currentSnapshot() : savedSnapshot(standardViews()[0]);
    const v = {
      id: `v${Date.now()}`,
      name,
      share,
      owner: ME,
      base: copyOf ? copyOf.base || cfg.views[0].key : state.base,
      ...src,
      updated: Date.now(),
    };
    store.custom.push(v);
    activateView(v.id);
    toast(`Vista "${name}" creada`);
    return v;
  }

  function deleteView(id) {
    const v = viewById(id);
    if (!v || v.standard) return;
    // Kept for "Eliminado recientemente" in Configuración › Administrar vistas.
    saveDeletedViews(cfg.type, [{ ...v, deletedAt: new Date().toISOString() }, ...deletedViews(cfg.type).filter((x) => x.id !== id)].slice(0, 50));
    store.custom = store.custom.filter((x) => x.id !== id);
    store.open = store.open.filter((x) => x !== id);
    if (store.active === id) activateView(store.open[0] || stdId(cfg.views[0].key));
    else {
      persist();
      render();
    }
    toast(`Vista "${v.name}" eliminada`);
  }

  function closeTab(id) {
    if (store.open.length <= 1) {
      toast('Debe quedar al menos una pestaña abierta');
      return;
    }
    const idx = store.open.indexOf(id);
    store.open = store.open.filter((x) => x !== id);
    if (store.active === id) activateView(store.open[Math.max(0, idx - 1)]);
    else {
      persist();
      render();
    }
  }

  // Initial tabs: the account's default tabs (Configuración › Objetos › Personalización del índice) until the user changes theirs.
  store.open = (store.open || []).filter((id) => viewById(id));
  if (!store.open.length) {
    const defaults = defaultTabs(cfg.type).filter((id) => viewById(id));
    store.open = defaults.length ? defaults : standardViews().slice(0, 4).map((v) => v.id);
  }
  // Saved views the account starts with (cfg.seedViews: the person's real ones). Each is added to the
  // store and opened as a tab once; renaming, closing or deleting it afterwards sticks.
  if (cfg.seedViews && cfg.seedViews.length) {
    const seeded = new Set(store.seeded || []);
    let changed = false;
    cfg.seedViews.forEach((s) => {
      const id = `seed:${s.key}`;
      if (seeded.has(id)) return;
      if (!store.custom.some((v) => v.id === id)) {
        const conds = (s.advanced ? s.advanced() : []).map((c) => ({ value2: '', group: 0, assoc: '', label: '', ...c }));
        store.custom.push({ id, name: s.name, share: 'all', owner: ME, base: cfg.views[0].key, filters: {}, advanced: cleanAdvanced(conds), sort: cfg.defaultSort || { key: 'created', dir: -1 }, updated: Date.now(), seed: true });
      }
      if (!store.open.includes(id)) store.open.push(id);
      seeded.add(id);
      changed = true;
    });
    if (changed) { store.seeded = [...seeded]; setViewStore(cfg.type, store); }
  }
  // The account's default view (Configuración › Objetos › Personalización del índice, «Vista predeterminada») opens
  // first until the person activates a view of their own (store.active is set when they do).
  if (!store.active) {
    const wanted = String(objSettingsOf().defaultView || '');
    if (wanted && viewById(wanted)) { if (!store.open.includes(wanted)) store.open.unshift(wanted); store.active = wanted; }
  }
  if (!store.active || !store.open.includes(store.active)) store.active = store.open[0];
  {
    const v = viewById(store.active);
    const snap = savedSnapshot(v);
    state.viewId = v.id;
    state.base = v.base || cfg.views[0].key;
    state.filters = { ...snap.filters };
    state.advanced = snap.advanced.map((c) => ({ ...c }));
    state.sort = { ...snap.sort };
    state.columns = snap.columns.slice();
  }

  function renderViews() {
    const total = allViews().length;
    const active = viewById(state.viewId);
    const tabs = store.open
      .map((id) => viewById(id))
      .filter(Boolean)
      .map((v) => {
        const isActive = v.id === state.viewId;
        return `
        <div class="views__tabwrap${isActive ? ' is-active' : ''}" data-view="${v.id}" draggable="true">
          <button class="views__tab${isActive ? ' is-active' : ''}" role="tab" type="button" data-view="${v.id}" title="${esc(v.name)}">
            ${esc(v.name)}${isActive && isDirty() ? '<span class="views__dot" title="Cambios sin guardar"></span>' : ''}
          </button>
          ${
            isActive
              ? `<div class="menu views__menu">
                  <button class="views__caret" type="button" aria-label="Opciones de la vista" aria-haspopup="true"><span class="caret"></span></button>
                  <div class="menu__panel">
                    <button class="menu__item" type="button" data-action="view-rename" ${v.standard ? 'disabled' : ''}>Cambiar nombre</button>
                    <button class="menu__item" type="button" data-action="view-clone">Clonar</button>
                    <button class="menu__item" type="button" data-action="view-share" ${v.standard ? 'disabled' : ''}>Administrar uso compartido</button>
                    <button class="menu__item" type="button" data-action="view-reset-cols">Restablecer columnas predeterminadas</button>
                    <button class="menu__item" type="button" data-action="view-close">Cerrar pestaña</button>
                    <button class="menu__item menu__item--danger" type="button" data-action="view-delete" ${v.standard ? 'disabled' : ''}>Eliminar</button>
                  </div>
                </div>`
              : `<button class="views__close" type="button" data-close-tab="${v.id}" aria-label="Cerrar pestaña">×</button>`
          }
        </div>`;
      })
      .join('');

    const groups = [
      ['Vistas estándar', standardViews()],
      // own private views; the shared ones (own or by colleagues, with their real author) below
      ['Mis vistas', store.custom.filter((v) => (v.mine ?? v.owner === ME) && v.share === 'private')],
      ['Vistas compartidas', store.custom.filter((v) => v.share !== 'private')],
    ];
    // El «+» de la barra de vistas (selector de vistas) se quitó a petición del usuario (21-dic-2026): las vistas se
    // crean desde «Todas las vistas» (Crear vista) o desde el engrane («Guardar como nueva vista»).
    const picker = '';

    // «Más ▾» (Paquete C, hallazgo 2): las pestañas que no caben en la fila van aquí (fitViews, medido por ancho).
    const more = `<div class="menu views__more" hidden><button class="views__tab views__more-btn" type="button" aria-haspopup="true" aria-expanded="false">Más <span class="caret"></span></button><div class="menu__panel menu__panel--right" id="view-tabs-more"></div></div>`;
    $('views-bar').innerHTML = `
      <div class="views__tabs" role="tablist" id="view-tabs">${tabs}${more}${picker}</div>
      <a class="views__all" href="#" data-action="allviews">Todas las vistas</a>`;
    $('views-bar').querySelectorAll('button.views__tab:not(.views__more-btn)').forEach((t) => {
      t.insertAdjacentHTML('afterbegin', '<span class="ico ico--grid" aria-hidden="true"></span>');
    });

    const dirty = isDirty();
    $('view-dirty').hidden = !dirty;
    if (dirty) {
      $('view-save-btn').hidden = Boolean(active && active.standard);
      $('view-dirty').querySelector('.view-dirty__text').textContent = active && active.standard
        ? 'Las vistas estándar no se pueden modificar. Guarda tus filtros como una vista nueva.'
        : 'Has cambiado los filtros, el orden o las columnas de esta vista.';
    }
    wireMenus($('views-bar'));
    fitViews();
  }
  // The view tabs that do not fit in the bar move into «Más ▾» (the active one always stays visible), measured in
  // the browser; a harness without layout keeps every tab in place. Tabs are never cut, squeezed or wrapped.
  function fitViews() {
    const bar = $('view-tabs');
    const more = bar && bar.querySelector('.views__more');
    if (!more) return;
    const panel = more.querySelector('.menu__panel');
    const tabs = [...bar.querySelectorAll(':scope > .views__tabwrap')];
    tabs.forEach((t) => { t.hidden = false; });
    panel.innerHTML = '';
    more.hidden = true;
    if (!bar.clientWidth) return;
    const fits = () => bar.scrollWidth <= bar.clientWidth + 1;
    if (fits()) return;
    more.hidden = false;
    const folded = [];
    for (let i = tabs.length - 1; i >= 0 && !fits(); i -= 1) {
      if (tabs[i].classList.contains('is-active')) continue;
      tabs[i].hidden = true;
      folded.unshift(tabs[i]);
    }
    panel.innerHTML = folded.map((t) => `<button class="menu__item" type="button" role="tab" data-more-view="${esc(t.dataset.view)}">${esc(t.querySelector('.views__tab').textContent.trim())}</button>`).join('');
  }

  // dialog for create / rename / clone / share
  let dialogMode = { kind: 'create' };
  function openViewDialog(kind, view) {
    // Desde «Todas las vistas» (captura del usuario, 18-dic-2026): ese diálogo se cierra para que «Crear vista»
    // (y cambiar nombre, clonar o compartir) no quede abierto detrás. Hecho por: Orlando Genaro Flores.
    if ($('allviews-drawer').classList.contains('is-open')) closeDrawer('allviews-drawer');
    dialogMode = { kind, view };
    const form = $('view-form');
    form.reset();
    const titles = { create: 'Crear vista', saveas: 'Guardar como nueva vista', rename: 'Cambiar nombre', clone: 'Clonar vista', share: 'Administrar uso compartido' };
    $('view-dialog-title').textContent = titles[kind];
    $('view-dialog-ok').textContent = kind === 'create' || kind === 'clone' || kind === 'saveas' ? 'Crear' : 'Guardar';
    const nameField = form.querySelector('[name="name"]').closest('.field');
    nameField.hidden = kind === 'share';
    $('view-share').hidden = kind === 'rename';
    if (view) {
      form.querySelector('[name="name"]').value = kind === 'clone' ? `Copia de ${view.name}` : kind === 'rename' || kind === 'share' ? view.name : '';
      const r = form.querySelector(`[name="share"][value="${view.share || 'private'}"]`);
      if (r) r.checked = true;
    }
    $('view-dialog-hint').textContent =
      kind === 'saveas'
        ? 'Se guardarán los filtros, el orden y las columnas actuales en la nueva vista.'
        : kind === 'create'
          ? 'La vista nueva parte de los filtros y columnas que tienes ahora.'
          : '';
    openDrawer('view-dialog');
  }
  $('view-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const { kind, view } = dialogMode;
    if (kind === 'create' || kind === 'saveas') createView({ name: data.name.trim(), share: data.share });
    else if (kind === 'clone') createView({ name: data.name.trim(), share: data.share, copyOf: view });
    else if (kind === 'rename') {
      view.name = data.name.trim();
      view.updated = Date.now();
      persist();
      render();
      toast('Nombre actualizado');
    } else if (kind === 'share') {
      view.share = data.share;
      view.updated = Date.now();
      persist();
      render();
      toast(`Vista compartida con: ${SHARE_LABEL[view.share]}`);
    }
    closeDrawer('view-dialog');
  });

  // all views manager
  let avScope = 'all';
  let avQuery = '';
  function renderAllViews() {
    const q = strip(avQuery);
    const rows = allViews().filter((v) => {
      if (avScope === 'mine' && v.owner !== ME) return false;
      if (avScope === 'standard' && !v.standard) return false;
      return !q || strip(v.name).includes(q);
    });
    $('allviews-rows').innerHTML = rows.length
      ? rows
          .map(
            (v) => `
        <tr>
          <td><a href="#" data-open-view="${v.id}"><strong>${esc(v.name)}</strong></a>${v.id === state.viewId ? ' <span class="tag tag--new">Actual</span>' : ''}</td>
          <td>${v.standard ? esc(v.owner) : ownerHtml(v.owner)}</td>
          <td>${v.standard ? 'Todos' : SHARE_LABEL[v.share] || 'Privada'}</td>
          <td>${v.updated ? formatDate(new Date(v.updated)) : '—'}</td>
          <td class="allviews__actions">
            <div class="menu">
              <button class="icon-btn" type="button" aria-label="Acciones" aria-haspopup="true">${ACT_ICONS.more}</button>
              <div class="menu__panel menu__panel--right">
                <button class="menu__item" type="button" data-open-view="${v.id}">Abrir</button>
                <button class="menu__item" type="button" data-av="clone" data-id="${v.id}">Clonar</button>
                <button class="menu__item" type="button" data-av="rename" data-id="${v.id}" ${v.standard || v.mine === false ? 'disabled' : ''}>Cambiar nombre</button>
                <button class="menu__item" type="button" data-av="share" data-id="${v.id}" ${v.standard || v.mine === false ? 'disabled' : ''}>Administrar uso compartido</button>
                <button class="menu__item menu__item--danger" type="button" data-av="delete" data-id="${v.id}" ${v.standard || v.mine === false ? 'disabled' : ''}>Eliminar</button>
              </div>
            </div>
          </td>
        </tr>`,
          )
          .join('')
      : '<tr><td colspan="5" class="muted">Ninguna vista coincide con la búsqueda.</td></tr>';
    $('allviews-scope').querySelectorAll('[data-scope]').forEach((b) => b.classList.toggle('is-set', b.dataset.scope === avScope));
    wireMenus($('allviews-drawer'));
  }
  $('allviews-search').addEventListener('input', (e) => {
    avQuery = e.target.value.trim();
    renderAllViews();
  });
  $('allviews-scope').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scope]');
    if (!b) return;
    avScope = b.dataset.scope;
    renderAllViews();
  });
  $('allviews-drawer').addEventListener('click', (e) => {
    const act = e.target.closest('[data-av]');
    if (!act) return;
    e.preventDefault();
    const v = viewById(act.dataset.id);
    closeMenus();
    if (act.dataset.av === 'delete') {
      if (window.confirm(`¿Eliminar la vista "${v.name}"?`)) {
        deleteView(v.id);
        renderAllViews();
      }
    } else {
      openViewDialog(act.dataset.av, v);
    }
  });

  // ---------- "Ver configuración" (the gear at the right of the toolbar) ----------
  // Table settings, the actions of the open view and the links to manage views and the index page.
  // The menu is redrawn on every render so the checks and the disabled items follow the current view.
  function renderSettingsMenu() {
    const el = $('vsettings-menu');
    if (!el) return;
    const v = viewById(state.viewId);
    const std = !v || v.standard;
    const foreign = Boolean(v) && v.mine === false; // shared by a colleague: usable, not editable here
    const dirty = isDirty();
    const check = (on) => `<span class="vsmenu__check${on ? ' is-on' : ''}" aria-hidden="true">✓</span>`;
    const toggle = (action, on, label) => `<button class="menu__item vsmenu__toggle" type="button" role="menuitemcheckbox" aria-checked="${on}" data-action="${action}">${check(on)}<span>${label}</span></button>`;
    const item = (action, label, { disabled = false, danger = false } = {}) => `<button class="menu__item${danger ? ' menu__item--danger' : ''}" type="button" role="menuitem" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
    el.innerHTML = `
      <div class="vsmenu__label">Tabla</div>
      ${item('columns', 'Editar columnas')}
      ${cfg.summary ? toggle('toggle-metrics', metricsShown(), 'Mostrar métricas') : ''}
      ${toggle('toggle-freeze', state.frozen, 'Fijar la primera columna')}
      ${toggle('toggle-density', state.density === 'compact', 'Filas compactas')}
      ${toggle('toggle-zebra', state.zebra, 'Vista en zebra')}
      ${cfg.hierarchy ? toggle('toggle-nested', state.nested, cfg.hierarchy.label || 'Mostrar secundarias bajo la matriz') : ''}
      <div class="menu__sep"></div>
      <div class="vsmenu__label">Vista${v ? `: <span class="vsmenu__view">${esc(v.name)}</span>` : ''}</div>
      ${item('view-save', 'Guardar vista', { disabled: std || !dirty })}
      ${item('view-saveas', 'Guardar como nueva vista')}
      ${item('view-discard', 'Restablecer vista', { disabled: !dirty })}
      ${item('view-rename', 'Cambiar nombre', { disabled: std || foreign })}
      ${item('view-clone', 'Clonar vista')}
      ${item('view-share', 'Administrar uso compartido', { disabled: std || foreign })}
      ${item('view-delete', 'Eliminar vista', { disabled: std || foreign, danger: true })}
      <div class="menu__sep"></div>
      <a class="menu__item" role="menuitem" href="../views/?type=${cfg.type}">Administrar vistas <span class="ext ico ico--ext" aria-hidden="true"></span></a>
      <a class="menu__item" role="menuitem" href="../settings/#obj-${cfg.type}:index">Personalizar la página de índice <span class="ext ico ico--ext" aria-hidden="true"></span></a>
      ${item('export', 'Exportar vista')}`;
  }

  function render() {
    const cols = visibleColumns();
    renderViews();
    renderSettingsMenu();
    table.classList.toggle('table--frozen', state.frozen);
    table.classList.toggle('table--compact', state.density === 'compact');
    table.classList.toggle('table--zebra', state.zebra);
    $('colgroup').innerHTML =
      `<col style="width:48px" />` +
      cols.map((c, i) => `<col data-key="${c.key}" style="width:${widthOf(c.key, i)}px" />`).join('') +
      `<col style="width:44px" />`;
    // Left offsets of the frozen columns (after the 48 px checkbox column).
    const lefts = [];
    cols.reduce((acc, c, i) => { lefts[i] = acc; return acc + widthOf(c.key, i); }, 48);
    const fzClass = (i) => (i < state.frozenCount ? ` fz${i === state.frozenCount - 1 ? ' fz--last' : ''}` : '');
    const fzStyle = (i) => (i < state.frozenCount ? `--fzl:${lefts[i]}px;` : '');
    headRow.innerHTML =
      `<th class="table__check"><input type="checkbox" id="check-all" aria-label="Seleccionar todo" /></th>` +
      cols
        .map(
          (c, i) => `<th class="th${state.sort.key === c.key ? ' is-sorted' : ''}${fzClass(i)}${hlHeader(c.key) ? ' th--hl' : ''}" data-key="${c.key}" data-index="${i}" style="${fzStyle(i)}${hlHeader(c.key) ? `background:${hlHeader(c.key)};` : ''}">
            <div class="th__inner">
              <button class="th-sort${state.sort.key === c.key ? ' is-sorted' : ''}" type="button" data-sort="${c.key}" draggable="false">
                <span class="th__label">${c.label}</span>
                <span class="th__sorticon" aria-hidden="true">${state.sort.key === c.key ? (state.sort.dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']) : ACT_ICONS['sort-none']}</span>
              </button>
              <div class="menu th__menu">
                <button class="th__more" type="button" aria-label="Opciones de columna" aria-haspopup="true">${ACT_ICONS['more-v']}</button>
                <div class="menu__panel menu__panel--right thmenu" role="menu">
                  <button class="menu__item" type="button" role="menuitem" data-col="asc" data-key="${c.key}"><span class="ico ico--arrow-up"></span>Orden ascendente</button>
                  <button class="menu__item" type="button" role="menuitem" data-col="desc" data-key="${c.key}"><span class="ico ico--arrow-down"></span>Orden descendente</button>
                  <button class="menu__item" type="button" role="menuitem" data-col="filter" data-key="${c.key}"><span class="ico ico--lines"></span>Filtrar por esta columna</button>
                  <button class="menu__item" type="button" role="menuitem" data-col="smart" data-key="${c.key}" disabled title="Disponible con las funciones de IA"><span class="ico ico--copilot"></span>Configura una propiedad inteligente</button>
                  <button class="menu__item" type="button" role="menuitem" data-col="info" data-key="${c.key}"><span class="ico ico--copilot"></span>Ver información de la columna</button>
                  <button class="menu__item" type="button" role="menuitem" data-col="highlight" data-key="${c.key}"><span class="ico ico--highlight"></span>Editar resaltado condicional</button>
                  <button class="menu__item" type="button" role="menuitem" data-col="freeze" data-key="${c.key}"><span class="ico ico--pin"></span>${i < state.frozenCount ? 'Liberar columna' : 'Inmovilizar columna'}</button>
                  <button class="menu__item" type="button" role="menuitem" data-col="add" data-key="${c.key}"><span class="ico ico--plus"></span>Agregar columna</button>
                  <button class="menu__item" type="button" role="menuitem" data-col="hide" data-key="${c.key}" ${cols.length === 1 ? 'disabled' : ''}><span class="ico ico--close"></span>Eliminar columna</button>
                </div>
              </div>
              <span class="th__resize" data-resize="${c.key}" title="Arrastra para cambiar el ancho"></span>
            </div>
          </th>`,
        )
        .join('') +
      `<th class="table__add"><button class="table__add-btn" type="button" data-action="columns" title="Añadir columna" aria-label="Añadir columna"><span class="ico ico--plus" aria-hidden="true"></span></button></th>`;
    // The header is rebuilt on every render, so its ⋮ menus need wiring each time.
    wireMenus(headRow);
    $('undo-btn').disabled = layoutHistory.length === 0;

    const serving = serverMode();
    if (serving) ensureRemote();
    if (boardServer()) ensureBoardRemote();
    const list = filtered();
    const paged = serverPage(); // the page came filtered from the database (otherwise the list is filtered here)
    const total = paged ? remote.total : list.length;
    const pages = Math.max(1, Math.ceil(total / state.size));
    if (state.page > pages) state.page = pages;
    const start = (state.page - 1) * state.size;
    const slice = paged ? list : list.slice(start, start + state.size);
    // In-memory lists (tasks; a list after its full download): the records the rows on screen point to come by
    // ids and the page repaints once when something new arrived (data.js ensureRelatedFor; phase 2).
    if (!paged) ensureRelatedFor(cfg.type, slice).then((n) => { if (n) render(); }).catch((e) => console.error('[lista] filas relacionadas', e));
    const hlStats = highlightStats(list, cols);
    const hlOf = (c, r) => hlCell(c, r, hlStats);

    tbody.innerHTML = slice
      .map(
        (r) => `
        <tr data-id="${r.id}" class="${state.previewId === Number(r.id) ? 'is-previewing' : ''}${state.selected.has(Number(r.id)) ? ' is-selected' : ''}${state.nested && depthOf.get(Number(r.id)) ? ' row--child' : ''}"${state.nested && depthOf.get(Number(r.id)) ? ` data-depth="${depthOf.get(Number(r.id))}" style="--depth:${depthOf.get(Number(r.id))}"` : ''}>
          <td class="table__check"><input type="checkbox" class="row-check" data-id="${r.id}" ${state.selected.has(Number(r.id)) ? 'checked' : ''} aria-label="Seleccionar" /></td>
          ${cols
            .map(
              (c, i) =>
                `<td class="${c.className || ''}${i === 0 ? ' table__first' : ''}${isEditable(c.key) ? ' cell--editable' : ''}${i > 0 && isSystem(c.key) ? ' cell--locked' : ''}${fzClass(i)}${hlOf(c, r) ? ' cell--hl' : ''}" data-key="${c.key}" data-id="${r.id}" title="${props[c.key]?.sensitive ? 'Dato sensible' : i > 0 && isSystem(c.key) ? 'Valor calculado por el sistema (solo lectura)' : esc(cellText(c, r))}" style="${fzStyle(i)}${hlOf(c, r) ? `background:${hlOf(c, r)};` : ''}">${
                  i === 0
                    ? `<div class="firstcell">${state.nested && depthOf.get(Number(r.id)) ? '<span class="hier__mark" aria-hidden="true">↳</span>' : ''}<div class="firstcell__content">${cellHtml(c, r)}</div><button class="preview-btn tip" type="button" data-preview="${r.id}" aria-label="Vista previa">${ACT_ICONS.preview}<span class="tip__text">Vista previa</span></button></div>`
                    : `${cellHtml(c, r)}${isEditable(c.key) ? `<span class="cell__pen" aria-hidden="true">${PEN}</span>` : isSystem(c.key) ? '<span class="cell__lock" aria-hidden="true"></span>' : ''}`
                }</td>`,
            )
            .join('')}
          <td class="table__add"></td>
        </tr>`,
      )
      .join('');
    $('empty').hidden = list.length > 0 || state.mode === 'board' || (serving && !remote.sig);
    if (!$('empty').hidden) {
      // Illustration + title + help + «Crear …»: with filters or a search on, the help says so.
      const filtersOn = Boolean(state.q) || Object.values(state.filters).some(Boolean) || state.advanced.some((c) => c.key) || (cfg.pipeline && state.pipeline);
      const singular = (cfg.singular || cfg.type).toLowerCase();
      $('empty').innerHTML = emptyStateHtml({
        art: cfg.type,
        title: filtersOn ? `No hay ${plural} que coincidan con los filtros` : `Todavía no hay ${plural}`,
        text: filtersOn ? 'Prueba con otros filtros o borra la búsqueda para volver a ver todos los registros.' : `Crea ${/^[aeiou]/i.test(singular) ? 'el primer' : 'el primer'} ${singular} y aparecerá aquí.`,
        action: { label: cfg.createLabel || `Crear ${singular}`, attrs: 'data-action="create"' },
      });
    }
    $('total-pill').textContent = `${total} ${plural}`;
    fitColumns();
    renderBoard(list);

    $('list-pagination').innerHTML = pagination({ page: state.page, pages, size: state.size });
    bindPagination($('list-pagination'), ({ page, size }) => {
      state.page = page;
      if (size) { state.size = size; setPrefs(cfg.type, { size }); }
      closeMenus();
      render();
    });
    wireMenus($('list-pagination'));

    const activeFilters = Object.values(state.filters).filter(Boolean).length + state.advanced.filter((c) => c.key).length + (state.assocFilter ? 1 : 0);
    if ($('assoc-chip')) {
      const o = state.assocFilter;
      const origin = o && originRecord();
      $('assoc-chip').innerHTML = o
        ? `<span class="qchip is-set qchip--assoc" data-assoc-chip="${esc(o.type)}:${esc(String(o.id))}">Asociados a ${esc(SINGULAR[o.type] || o.type)}: <strong>${esc((origin && origin.name) || `#${o.id}`)}</strong></span><button class="qchip__x" type="button" data-action="assoc-clear" aria-label="Quitar filtro de asociación">×</button>`
        : '';
    }
    $('filter-pill').innerHTML = `<span class="ico ico--filter"></span> Filtro${activeFilters ? ` (${activeFilters})` : ''}`;
    $('filter-pill').classList.toggle('is-set', activeFilters > 0);
    $('quickbar').hidden = !state.showFilters;
    $('collapse-ico').innerHTML = ACT_ICONS[state.showFilters ? 'chevron-up' : 'chevron-down']; // chevrons del catálogo (user, 14-dic-2026)
    $('collapse-tip').textContent = state.showFilters ? 'Ocultar filtros' : 'Mostrar filtros';
    const sortCol = col(state.sort.key);
    $('sort-pill').innerHTML = `<span class="ico-13" aria-hidden="true">${ACT_ICONS['sort-none']}</span>Ordenar por${sortCol ? `: ${sortCol.label} <span class="ico-13" aria-hidden="true">${state.sort.dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']}</span>` : ''}`;
    $('sort-menu').innerHTML = cols
      .map((c) => `<button class="menu__item${c.key === state.sort.key ? ' is-current' : ''}" type="button" data-sort="${c.key}">${c.label}</button>`)
      .join('');

    const sel = slice.filter((r) => state.selected.has(Number(r.id))).length;
    const checkAll = $('check-all');
    checkAll.checked = slice.length > 0 && sel === slice.length;
    checkAll.indeterminate = sel > 0 && sel < slice.length;
    // Bulk bar: how many are selected and, once the whole page is ticked, the offer to take the whole view.
    const n = state.selected.size;
    $('bulk').hidden = n === 0;
    $('bulk-count').textContent = `${bulkN(n)} ${bulkWord(n, 'seleccionad')}`;
    const inView = list.filter((r) => state.selected.has(Number(r.id))).length;
    const bulkAll = $('bulk-all');
    if (n && list.length > slice.length && inView >= list.length) {
      bulkAll.hidden = false;
      bulkAll.innerHTML = `${bulkFem ? 'Las' : 'Los'} ${list.length} ${bulkNoun.plural} de la vista están ${bulkWord(2, 'seleccionad')}. <button class="link-btn" type="button" data-action="bulk-clear">Limpiar selección</button>`;
    } else if (slice.length && sel === slice.length && list.length > slice.length) {
      bulkAll.hidden = false;
      bulkAll.innerHTML = `<button class="link-btn" type="button" data-action="bulk-select-view">Seleccionar los ${list.length} ${bulkNoun.plural} de la vista completa</button>`;
    } else {
      bulkAll.hidden = true;
      bulkAll.innerHTML = '';
    }

    document.querySelectorAll('.qchip[data-filter]').forEach((chip) => {
      const key = chip.dataset.filter;
      const f = cfg.filters.find((x) => x.key === key);
      const v = state.filters[key];
      // An owner (user) value keeps its avatar inside the chip, like everywhere else.
      const isUser = key === 'owner' || (props[key] && props[key].kind === 'user');
      const optLabel = v ? (f.options.find((o) => o[0] === v) || [v, v])[1] : '';
      const label = v ? `${esc(chip.dataset.label)}: ${isUser ? ownerHtml(v) : esc(optLabel)}` : esc(chip.dataset.label);
      chip.innerHTML = `${label} <span class="caret"></span>`;
      chip.classList.toggle('is-set', Boolean(v));
      // an active chip gets its own × to remove just that filter
      let x = chip.parentElement.querySelector('.qchip__x');
      if (v && !x) { x = document.createElement('button'); x.type = 'button'; x.className = 'qchip__x'; x.textContent = '×'; x.setAttribute('aria-label', `Quitar filtro ${chip.dataset.label}`); x.dataset.filterClear = key; chip.after(x); }
      if (!v && x) x.remove();
    });
    const adv = state.advanced.filter((c) => c.key).length;
    $('adv-pill').hidden = adv === 0;
    $('adv-count').textContent = String(adv);
    if ($('filters-clear-all')) $('filters-clear-all').hidden = !(adv || state.assocFilter || Object.values(state.filters).some(Boolean));
    renderPreview();
    renderPipeline();
    renderKpis(list);
    verifyCount(list.length);
    if (cfg.onRender) cfg.onRender(list);
  }
  // With Supabase, the panel's conditions are also run as a WHERE on the table; the pill carries the
  // database's count (only when every condition can be expressed and no other filter is active).
  let countSeq = 0;
  function verifyCount(local) {
    const pill = $('total-pill');
    if (!pill) return;
    delete pill.dataset.dbCount;
    pill.title = '';
    if (serverMode()) return; // the pill already carries the database's exact count
    const conds = state.advanced.filter((c) => c.key);
    if (!dbClient || !conds.length || Object.values(state.filters).some(Boolean) || state.q || (cfg.pipeline && state.pipeline) || state.base !== cfg.views[0].key) return;
    const seq = (countSeq += 1);
    countWithConditions(dbClient, cfg.type, conds, { kindOf: ownKind })
      .then((n) => {
        if (seq !== countSeq || n === null) return;
        pill.dataset.dbCount = String(n);
        pill.title = `${n} según la consulta en Supabase${n !== local ? ` (${local} en esta vista)` : ''}`;
      })
      .catch(() => {});
  }

  // ---------- pipeline selector (deals) ----------
  function renderPipeline() {
    if (!cfg.pipeline) return;
    const options = cfg.pipeline.options();
    if (state.pipeline && !options.includes(state.pipeline)) state.pipeline = '';
    // The board always shows one pipeline: without a choice, the default one (the original's selector).
    const shown = state.pipeline || (state.mode === 'board' && cfg.board && cfg.pipeline.boardDefault ? cfg.pipeline.boardDefault() : '');
    $('pipeline-label').textContent = shown || 'Todos los pipelines';
    const q = pipelineQuery.trim().toLowerCase();
    const all = cfg.rows();
    const items = ['', ...options].filter((p) => !q || (p || 'Todos los pipelines').toLowerCase().includes(q));
    $('pipeline-items').innerHTML = items.length
      ? items
          .map((p) => {
            const n = p ? all.filter((r) => String(r[cfg.pipeline.key]) === p).length : all.length;
            const detail = cfg.pipeline.detail ? cfg.pipeline.detail(p, all) : ''; // e.g. open / closed tickets of the pipeline
            return `<button class="pmenu__item${shown === p ? ' is-current' : ''}" type="button" data-pipeline="${esc(p)}"><span>${esc(p || 'Todos los pipelines')}${detail ? `<small class="pmenu__detail">${esc(detail)}</small>` : ''}</span><span class="pmenu__count">${n}</span></button>`;
          })
          .join('')
      : '<p class="muted pmenu__empty">No hay pipelines que coincidan.</p>';
  }
  // ---------- summary tiles above the table (deals) ----------
  // Whether the summary tiles show: the person's own choice from the gear menu ("Mostrar métricas"),
  // or, until they choose, the account switch in Configuración › Objetos › Personalización del índice.
  function metricsShown() {
    if (typeof state.metrics === 'boolean') return state.metrics;
    if (objSettingsOf().showMetrics === false) return false;
    return cfg.metricsDefault !== false;
  }
  function renderKpis(list) {
    if (!cfg.summary) return;
    const box = $('kpis');
    box.hidden = state.mode === 'board' || !metricsShown();
    if (box.hidden) return;
    $('kpis-track').innerHTML = cfg
      .summary(list)
      .map(([label, value, tip]) => `<div class="kpi tip"><div class="kpi__head"><span class="kpi__label">${esc(label)}</span><span class="kpi__info" aria-hidden="true">ⓘ</span><span class="kpi__more" aria-hidden="true">${ACT_ICONS['more-v']}</span></div><div class="kpi__value">${esc(value)}</div>${tip ? `<span class="tip__text">${esc(tip)}</span>` : ''}</div>`)
      .join('');
    layoutKpis();
  }
  // Métricas flexibles que nunca desbordan (user, 14-dic-2026; DESIGN.md «Tira de métricas»): la pista no tiene
  // scroll horizontal ni flechas ni barra; caben tantas columnas como permita el mínimo de KPI_MIN px y, si hacen falta
  // dos filas, se reparten por igual (6 → 3 + 3, no 5 + 1). --kpi-cols fija el ancho base de cada métrica en el CSS.
  const KPI_MIN = 180;
  // El ancho que necesita una métrica: el mínimo o, si es más ancho, su valor entero con el relleno (el valor nunca se
  // corta ni cambia de tamaño; medido con un Range, así no depende del ancho que tenga ahora la métrica).
  const kpiNeed = (kpi) => {
    const v = kpi.querySelector('.kpi__value');
    if (!v) return KPI_MIN;
    const range = document.createRange();
    range.selectNodeContents(v);
    const cs = getComputedStyle(kpi);
    return Math.max(KPI_MIN, Math.ceil(range.getBoundingClientRect().width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 1);
  };
  function layoutKpis() {
    const track = $('kpis-track');
    const box = $('kpis');
    if (!track || !box || box.hidden) return;
    const n = track.children.length;
    const width = track.clientWidth || box.clientWidth;
    if (!n || !width) return;
    const need = Math.max(...[...track.children].map(kpiNeed));
    const fit = Math.max(1, Math.floor(width / need));
    const rows = Math.ceil(n / fit);
    track.style.setProperty('--kpi-cols', String(Math.ceil(n / rows)));
  }

  // ---------- Kanban board ("Vista de panel") ----------
  function renderBoard(list) {
    const board = $('kanban');
    const isBoard = state.mode === 'board' && cfg.board;
    $('table-wrap').hidden = isBoard;
    $('list-pagination').hidden = isBoard;
    root.querySelectorAll('.seg__btn').forEach((b) => b.classList.toggle('is-active', b.dataset.action === `mode-${state.mode}`));
    board.hidden = !isBoard;
    if (!isBoard) return;
    const b = cfg.board;
    const groups = boardGroups();
    // Card properties chosen in Configuración › Objetos › Personalización del índice replace the default lines.
    let cardKeys = null;
    try { const saved = getSetting(`crm:${cfg.type}:boardcard`) ?? JSON.parse(localStorage.getItem(`crm:${cfg.type}:boardcard`)); if (Array.isArray(saved) && saved.length) cardKeys = saved; } catch { /* ignore */ }
    // Each line is [label, value, kind]; a 'user' kind renders the value as an owner (avatar + name).
    const linesOf = (r) => (cardKeys ? cardKeys.map((k) => { const c = cfg.columns.find((x) => x.key === k); const p = props[k]; const label = (c && c.label) || (p && p.label) || k; const v = c && c.text ? c.text(r) : r[k]; const isUser = k === 'owner' || (p && p.kind === 'user'); return [label, isUser ? v : v === undefined || v === null || v === '' ? '--' : String(v), isUser ? 'user' : '']; }) : b.lines(r));
    const lineHtml = ([k, v, kind]) => `<div><span class="kcard__k">${esc(k)}:</span> ${kind === 'user' ? ownerHtml(v) : esc(v)}</div>`;
    const anyCollapsed = groups.some(([v]) => state.boardCollapsed.has(String(v)));
    // The board may cover a subset of the list (deals: one pipeline at a time, as the original). With a
    // live database the columns come from their own page queries (boardRemote), never from the full list.
    const server = boardServer();
    const scoped = server ? null : b.scope ? b.scope(list, state) : list;
    // A page may draw its own cards (deals); it gets the configured lines and the helpers.
    const ctx = { lines: linesOf, customised: Boolean(cardKeys), esc, formatDate, relativeTime, state, serverBoard: server };
    // The open tasks of every card are counted once per paint instead of filtering the whole task table
    // per card (tens of thousands of tasks after the HubSpot migration × hundreds of cards).
    if (cfg.type === 'deals') {
      const openByDeal = new Map();
      const openByContact = new Map();
      ALL.tasks().forEach((t) => {
        if (t.status === 'done') return;
        if (t.dealId) openByDeal.set(Number(t.dealId), (openByDeal.get(Number(t.dealId)) || 0) + 1);
        if (t.contactId) openByContact.set(Number(t.contactId), (openByContact.get(Number(t.contactId)) || 0) + 1);
      });
      ctx.pendingCount = (r) => (openByDeal.get(Number(r.id)) || 0) + (r.contactId ? openByContact.get(Number(r.contactId)) || 0 : 0);
    }
    const defaultCard = (r) => {
      const sub = b.sub ? b.sub(r) : null;
      const when = r.lastActivity || r.created;
      // Chips a page adds under the lines (the object tags of tickets, evaluated at every render).
      const badges = b.badges ? b.badges(r) : '';
      return `
              <article class="kcard" draggable="true" data-id="${r.id}">
                <div class="kcard__top">
                  <a class="kcard__name${String(r.name || '').trim() ? '' : ' muted'}" href="./record/?id=${r.id}">${esc(String(r.name || '').trim() ? r.name : EMPTY_NAME)}</a>
                  <span class="kcard__clock" title="Última actividad: ${formatDate(when)}" aria-label="Última actividad ${formatDate(when)}">${ACT_ICONS.clock}</span>
                </div>
                <div class="kcard__lines">${linesOf(r).map(lineHtml).join('')}</div>
                ${badges ? `<div class="kcard__tags">${badges}</div>` : ''}
                ${sub && sub.name ? `<div class="kcard__sub"><span class="avatar avatar--xs avatar--soft" aria-hidden="true">${esc(String(sub.name).split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase())}</span><a href="${sub.href || '#'}">${esc(sub.name)}</a></div>` : ''}
                <span class="kcard__pill"><span class="kcard__pill-ico">${ACT_ICONS[r.lastActivityType === 'message' ? 'sms' : r.lastActivityType] || ACT_ICONS.email}</span> ${relativeTime(when)} <span class="kcard__pill-sep">|</span> <span class="kcard__info" title="Tiempo desde la última actividad" aria-label="Tiempo desde la última actividad">${ACT_ICONS.info}</span></span>
                <div class="kcard__actions">
                  <button type="button" data-preview="${r.id}" title="Vista previa" aria-label="Vista previa">${ACT_ICONS.preview}</button>
                  <a href="./record/?id=${r.id}#email" title="Correo" aria-label="Correo">${ACT_ICONS.email}</a>
                  <a href="./record/?id=${r.id}#note" title="Nota" aria-label="Nota">${ACT_ICONS.note}</a>
                </div>
              </article>`;
    };
    const cardOf = (r) => (b.card ? b.card(r, ctx) : defaultCard(r));
    // «Mostrar el número de registros en cada etapa del tablero» (Configuración › Objetos › Personalización del índice).
    const showCount = objSettingsOf().boardCount !== false;
    boardRows.clear();
    board.innerHTML = groups
      .map(([value, label], gi) => {
        const colRes = server ? boardRemote.cols.get(String(value)) : null;
        const rows = server ? (colRes ? colRes.rows : []) : scoped.filter((r) => String(r[b.key]) === String(value));
        const total = server ? (colRes ? colRes.total : 0) : rows.length;
        // Columns paint a page of cards and load the rest from the column itself (button or scroll), never a cut.
        boardRows.set(String(value), { rows, cardOf, total });
        const shown = boardShownOf(value, total);
        if (state.boardCollapsed.has(String(value))) {
          return `
        <section class="kcol kcol--collapsed tip" data-group="${esc(value)}">
          <button class="kcol__expand" type="button" data-kcol-expand="${esc(value)}" aria-label="Expandir etapa ${esc(label)}">
            <span class="kcol__vlabel">${esc(label)}</span>${showCount ? `<span class="kcol__vcount">${total}</span>` : ''}
          </button>
          <span class="tip__text">Expandir etapa</span>
        </section>`;
        }
        // The footer's sums come from the light stats rows in server mode; until they arrive it shows «…».
        const statRows = server ? boardRemote.statRows.get(String(value)) || [] : rows;
        const foot = b.footer ? (server && !boardRemote.statsReady ? '<footer class="kcol__foot" data-foot="' + esc(value) + '"><span class="muted">…</span></footer>' : `<footer class="kcol__foot" data-foot="${esc(value)}">${b.footer(statRows, value, label, state)}</footer>`) : '';
        return `
        <section class="kcol" data-group="${esc(value)}">
          <header class="kcol__head">
            <h2 title="${esc(label)}">${esc(label)}${showCount ? ` <span class="kcol__count">${total}</span>` : ''}</h2>
            ${b.sum ? `<span class="kcol__sum" title="Total de la etapa">${esc(b.sum(rows))}</span>` : ''}
            ${b.weighted ? `<span class="kcol__sum kcol__sum--weighted" title="Cantidad neta (ponderada): importe de la etapa × probabilidad de cierre">${esc(b.weighted(rows))}</span>` : ''}
            <span class="kcol__tools">
              <div class="menu">
                <button class="kcol__tool" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Opciones de la etapa">${ACT_ICONS['more-v']}</button>
                <div class="menu__panel menu__panel--right">
                  <button class="menu__item" type="button" data-kcol-move="-1" data-group="${esc(value)}" ${gi === 0 ? 'disabled' : ''}>← Mover etapa a la izquierda</button>
                  <button class="menu__item" type="button" data-kcol-move="1" data-group="${esc(value)}" ${gi === groups.length - 1 ? 'disabled' : ''}>→ Mover etapa a la derecha</button>
                  <button class="menu__item" type="button" data-kcol-collapse="${esc(value)}">Contraer etapa</button>
                  <button class="menu__item" type="button" data-kcol-collapse-others="${esc(value)}">Contraer las demás etapas</button>
                  <button class="menu__item" type="button" data-kcol-expand-all ${anyCollapsed ? '' : 'disabled'}>Expandir todas las etapas</button>
                  <button class="menu__item" type="button" data-kcol-reset ${state.boardOrder ? '' : 'disabled'}>Restablecer orden de etapas</button>
                  <a class="menu__item" href="../settings/#obj-${cfg.type}">Editar etapas <span class="ext ico ico--ext" aria-hidden="true"></span></a>
                </div>
              </div>
              <span class="tip"><button class="kcol__tool" type="button" data-kcol-collapse="${esc(value)}" aria-label="Contraer etapa">‹</button><span class="tip__text">Contraer etapa</span></span>
            </span>
          </header>
          <button class="kcol__add" type="button" data-kcol-add="${esc(value)}">+ ${esc(cfg.singular)}</button>
          <div class="kcol__cards">
            ${rows.slice(0, shown).map(cardOf).join('')}
            ${total > rows.length ? moreButtonHtml(value, rows.length, total) : ''}
          </div>
          ${foot}
        </section>`;
      })
      .join('');
    wireMenus(board);
  }
  // ---- incremental loading per column (as the original: more cards arrive from the column, no filters needed) ----
  const BOARD_PAGE = 60;
  const boardRows = new Map(); // stage value → { rows, cardOf, total } of the last board render
  const boardShownOf = (value, total) => Math.min(total, Math.max(BOARD_PAGE, state.boardShown[String(value)] || 0));
  const moreButtonHtml = (value, shown, total) => `<button class="kcol__more" type="button" data-kcol-more="${esc(value)}">Cargar ${Math.min(BOARD_PAGE, total - shown)} más <span class="muted">(${shown} de ${total})</span></button>`;
  // Appends the cards of a column that are fetched but not painted yet (no re-render: the column keeps its scroll).
  function appendCards(value) {
    const entry = boardRows.get(String(value));
    const col = [...$('kanban').querySelectorAll('.kcol')].find((c) => c.dataset.group === String(value));
    const cards = col && col.querySelector('.kcol__cards');
    if (!entry || !cards) return false;
    const shown = cards.querySelectorAll('.kcard').length;
    const next = Math.min(entry.rows.length, shown + BOARD_PAGE);
    if (next <= shown) return false;
    state.boardShown[String(value)] = next;
    const html = entry.rows.slice(shown, next).map(entry.cardOf).join('');
    const btn = cards.querySelector('[data-kcol-more]');
    if (btn) {
      btn.insertAdjacentHTML('beforebegin', html);
      if (next >= (entry.total ?? entry.rows.length)) btn.remove();
      else btn.outerHTML = moreButtonHtml(value, next, entry.total ?? entry.rows.length);
    } else cards.insertAdjacentHTML('beforeend', html);
    return true;
  }
  // «Cargar más» of a column: paints what is already fetched; with a live database it first brings the
  // column's next page from the database.
  function loadMoreCards(value) {
    if (boardServer()) {
      const cached = boardRemote.cols.get(String(value));
      if (!cached) return false;
      const col = [...$('kanban').querySelectorAll('.kcol')].find((c) => c.dataset.group === String(value));
      const painted = col ? col.querySelectorAll('.kcard').length : 0;
      if (painted < cached.rows.length) return appendCards(value);
      if (cached.rows.length >= cached.total) return appendCards(value);
      if (cached.loading) return false; // a scroll burst asks for the same page many times
      const page = Math.floor(cached.rows.length / BOARD_PAGE) + 1;
      const seq = boardRemote.seq;
      cached.loading = true;
      root.classList.add('is-loading');
      fetchColumnPage(listClient(), cfg.type, boardSpecOf(), cfg.board.key, value, page, BOARD_PAGE)
        .then(async (res) => {
          if (seq !== boardRemote.seq) return;
          root.classList.remove('is-loading');
          if (!res.exact) { boardFallbackToFull(); return; }
          await ensureRelatedFor(cfg.type, res.rows);
          if (seq !== boardRemote.seq) return;
          cached.rows = cached.rows.concat(res.rows);
          cached.total = res.total;
          const entry = boardRows.get(String(value));
          if (entry) { entry.rows = cached.rows; entry.total = cached.total; }
          mergeBoardRows();
          appendCards(value);
        })
        .catch((e) => { root.classList.remove('is-loading'); console.error('[tablero] más tarjetas', e); })
        .finally(() => { cached.loading = false; });
      return true;
    }
    return appendCards(value);
  }
  // Stage groups may depend on the current state (e.g. the selected deal pipeline).
  const groupsOf = () => (typeof cfg.board.groups === 'function' ? cfg.board.groups(state) : cfg.board.groups);
  // Column order of the board: saved order first, then any stage added later, in catalogue order.
  function boardGroups() {
    const groups = groupsOf();
    if (!state.boardOrder) return groups;
    const byKey = new Map(groups.map((g) => [String(g[0]), g]));
    const ordered = state.boardOrder.map((k) => byKey.get(String(k))).filter(Boolean);
    groups.forEach((g) => { if (!ordered.includes(g)) ordered.push(g); });
    return ordered;
  }
  function persistBoard() {
    setPrefs(cfg.type, { boardCollapsed: [...state.boardCollapsed], boardOrder: state.boardOrder });
  }
  function moveStage(value, dir) {
    const order = boardGroups().map((g) => String(g[0]));
    const i = order.indexOf(String(value));
    const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    state.boardOrder = order;
    persistBoard();
    render();
    const label = (groupsOf().find((g) => String(g[0]) === String(value)) || [value, value])[1];
    toast(`Etapa "${label}" movida ${dir < 0 ? 'a la izquierda' : 'a la derecha'}`);
  }
  let pendingCreate = null;
  function setMode(mode) {
    state.mode = mode;
    if (mode === 'board' && !boardServer()) ensureFull(); // an in-memory board needs every record of the pipeline
    setPrefs(cfg.type, { mode });
    render();
  }
  {
    const board = $('kanban');
    let dragId = null;
    board.addEventListener('click', (e) => {
      const pv = e.target.closest('[data-preview]');
      if (pv) { openPreview(pv.dataset.preview); return; }
      const col = e.target.closest('[data-kcol-collapse]');
      if (col) { closeMenus(); state.boardCollapsed.add(col.dataset.kcolCollapse); persistBoard(); render(); return; }
      const others = e.target.closest('[data-kcol-collapse-others]');
      if (others) { closeMenus(); boardGroups().forEach(([v]) => { if (String(v) !== others.dataset.kcolCollapseOthers) state.boardCollapsed.add(String(v)); }); persistBoard(); render(); return; }
      const exp = e.target.closest('[data-kcol-expand]');
      if (exp) { state.boardCollapsed.delete(exp.dataset.kcolExpand); persistBoard(); render(); return; }
      if (e.target.closest('[data-kcol-expand-all]')) { closeMenus(); state.boardCollapsed.clear(); persistBoard(); render(); return; }
      if (e.target.closest('[data-kcol-reset]')) { closeMenus(); state.boardOrder = null; persistBoard(); render(); toast('Orden de etapas restablecido'); return; }
      const mv = e.target.closest('[data-kcol-move]');
      if (mv) { closeMenus(); moveStage(mv.dataset.group, Number(mv.dataset.kcolMove)); return; }
      const add = e.target.closest('[data-kcol-add]');
      if (add) { createEntry({ [cfg.board.key]: add.dataset.kcolAdd }); return; }
      const more = e.target.closest('[data-kcol-more]');
      if (more) { loadMoreCards(more.dataset.kcolMore); return; }
    });
    // Scrolling to the bottom of a column loads its next page too (scroll does not bubble: capture it).
    board.addEventListener('scroll', (e) => {
      const cards = e.target;
      if (!cards || !cards.classList || !cards.classList.contains('kcol__cards')) return;
      if (cards.scrollTop + cards.clientHeight < cards.scrollHeight - 120) return;
      const col = cards.closest('.kcol');
      if (col) loadMoreCards(col.dataset.group);
    }, true);
    board.addEventListener('dragstart', (e) => {
      const card = e.target.closest('.kcard');
      if (!card) return;
      dragId = card.dataset.id;
      card.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    board.addEventListener('dragend', () => {
      board.querySelectorAll('.is-dragging, .is-over').forEach((el2) => el2.classList.remove('is-dragging', 'is-over'));
      dragId = null;
    });
    board.addEventListener('dragover', (e) => {
      const colEl = e.target.closest('.kcol');
      if (!colEl || !dragId) return;
      e.preventDefault();
      board.querySelectorAll('.is-over').forEach((el2) => el2.classList.remove('is-over'));
      colEl.classList.add('is-over');
    });
    board.addEventListener('drop', async (e) => {
      const colEl = e.target.closest('.kcol');
      if (!colEl || !dragId) return;
      e.preventDefault();
      const r = recordById(dragId);
      const value = colEl.dataset.group;
      if (r && String(r[cfg.board.key]) !== value) {
        const fromValue = String(r[cfg.board.key]);
        // Pipeline rules (deals) may refuse the move.
        const refusal = cfg.board.canMove ? cfg.board.canMove(r, fromValue, value) : null;
        if (refusal) {
          toast(refusal);
        } else {
          if (cfg.type === 'deals' && cfg.board.key === 'stage' && !await changeDealStage(r, value)) { dragId = null; render(); return; }
          if (!(cfg.type === 'deals' && cfg.board.key === 'stage')) setField(cfg.type, r.id, cfg.board.key, value);
          const label = (groupsOf().find((g) => String(g[0]) === value) || [value, value])[1];
          toast(`${r.name} movido a "${label}"`);
          if (cfg.board.onMove) cfg.board.onMove(r, value, label);
          boardNoteMove(r, fromValue, String(value)); // the server board refetches just the two columns
        }
      }
      dragId = null;
      render();
    });
  }

  // ---------- column reorder (drag header) and resize (drag edge) ----------
  const guide = $('col-guide');
  const ghost = $('col-ghost');
  const wrap = $('table-wrap');
  function persistLayout() {
    const v = viewById(state.viewId);
    if (v && v.standard) setPrefs(cfg.type, { columns: state.columns });
    setPrefs(cfg.type, { widths: state.widths });
  }
  function showGuideAt(clientX) {
    const wr = wrap.getBoundingClientRect();
    guide.hidden = false;
    guide.style.left = `${clientX - wr.left + wrap.scrollLeft}px`;
    guide.style.height = `${Math.min(wrap.scrollHeight, wrap.clientHeight)}px`;
  }
  function hideGuide() {
    guide.hidden = true;
    ghost.hidden = true;
    document.body.classList.remove('is-col-resizing', 'is-col-dragging');
  }

  let drag = null;
  let suppressSortClick = false;
  headRow.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const handle = e.target.closest('[data-resize]');
    if (handle) {
      e.preventDefault();
      const key = handle.dataset.resize;
      const th = handle.closest('th');
      const i = Number(th.dataset.index);
      drag = { kind: 'resize', key, startX: e.clientX, startW: widthOf(key, i), th, colEl: $('colgroup').querySelector(`col[data-key="${key}"]`) };
      document.body.classList.add('is-col-resizing');
      showGuideAt(th.getBoundingClientRect().right);
      return;
    }
    if (e.target.closest('.th__menu, .menu__panel')) return;
    const th = e.target.closest('th.th');
    if (!th) return;
    drag = { kind: 'maybe-move', key: th.dataset.key, startX: e.clientX, startY: e.clientY, th };
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.kind === 'resize') {
      const w = Math.max(MIN_W, Math.round(drag.startW + (e.clientX - drag.startX)));
      drag.newW = w;
      state.widths = { ...state.widths, [drag.key]: w };
      fitColumns();
      showGuideAt(drag.th.getBoundingClientRect().right);
      return;
    }
    if (drag.kind === 'maybe-move') {
      if (Math.abs(e.clientX - drag.startX) < 6 && Math.abs(e.clientY - drag.startY) < 6) return;
      drag.kind = 'move';
      document.body.classList.add('is-col-dragging');
      ghost.hidden = false;
      ghost.innerHTML = `${esc((col(drag.key) || { label: drag.key }).label)} <span class="ico-13" aria-hidden="true">${ACT_ICONS['sort-none']}</span>`;
      drag.th.classList.add('is-dragging');
    }
    if (drag.kind === 'move') {
      const wr = wrap.getBoundingClientRect();
      ghost.style.left = `${e.clientX - wr.left + wrap.scrollLeft + 12}px`;
      ghost.style.top = `${e.clientY - wr.top + wrap.scrollTop - 18}px`;
      const ths = [...headRow.querySelectorAll('th.th')];
      let target = ths.length;
      let x = ths.length ? ths[ths.length - 1].getBoundingClientRect().right : wr.left;
      for (let i = 0; i < ths.length; i += 1) {
        const r = ths[i].getBoundingClientRect();
        if (e.clientX < r.left + r.width / 2) {
          target = i;
          x = r.left;
          break;
        }
      }
      drag.target = target;
      showGuideAt(x);
    }
  });
  document.addEventListener('pointerup', () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.kind === 'resize') {
      hideGuide();
      if (d.newW && d.newW !== d.startW) {
        const after = { ...state.widths, [d.key]: d.newW };
        state.widths = { ...state.widths };
        delete state.widths[d.key];
        if (d.startW !== naturalWidth(d.key, Number(d.th.dataset.index))) state.widths[d.key] = d.startW;
        pushLayout();
        state.widths = after;
        persistLayout();
      }
      render();
      return;
    }
    if (d.kind === 'move') {
      suppressSortClick = true;
      setTimeout(() => { suppressSortClick = false; }, 0);
      d.th.classList.remove('is-dragging');
      hideGuide();
      const from = state.columns.indexOf(d.key);
      let to = d.target;
      if (to === undefined || to === from || to === from + 1) {
        render();
        return;
      }
      pushLayout();
      const next = state.columns.slice();
      next.splice(from, 1);
      if (to > from) to -= 1;
      next.splice(to, 0, d.key);
      state.columns = next;
      persistLayout();
      render();
      toast(`Columna "${(col(d.key) || { label: d.key }).label}" movida`);
    }
  });
  headRow.addEventListener('click', (e) => {
    const b = e.target.closest('[data-col]');
    if (!b) return;
    const key = b.dataset.key;
    const i = state.columns.indexOf(key);
    closeMenus();
    const a = b.dataset.col;
    if (a === 'asc' || a === 'desc') {
      state.sort = { key, dir: a === 'asc' ? 1 : -1 };
    } else if (a === 'left' || a === 'right') {
      const j = a === 'left' ? i - 1 : i + 1;
      if (j < 0 || j >= state.columns.length) return;
      pushLayout();
      const next = state.columns.slice();
      [next[i], next[j]] = [next[j], next[i]];
      state.columns = next;
      persistLayout();
    } else if (a === 'autosize') {
      pushLayout();
      const w = { ...state.widths };
      delete w[key];
      state.widths = w;
      persistLayout();
    } else if (a === 'hide') {
      if (state.columns.length <= 1) return;
      pushLayout();
      state.columns = state.columns.filter((k) => k !== key);
      if (state.frozenCount > state.columns.length) setFrozenCount(state.columns.length);
      persistLayout();
      toast(`Columna "${labelOf(key)}" eliminada de la vista. Puedes volver a añadirla desde "Agregar columna".`);
    } else if (a === 'filter') {
      // "Filtrar por esta columna": a new condition on this property, in the first group of the advanced filters.
      state.advanced = state.advanced.filter((c) => c.key);
      const g = state.advanced.length ? Math.min(...state.advanced.map((c) => Number(c.group) || 0)) : 0;
      state.advanced.push({ key, op: opsFor(ownGroup(key))[0][0], value: '', value2: '', group: g, assoc: '', label: '' });
      renderAdvRows();
      openDrawer('adv-drawer');
      const last = [...$('adv-groups').querySelectorAll('.advc')].pop();
      const target = last && last.querySelector('[data-k="value"]');
      if (target && !target.disabled) target.focus();
      return;
    } else if (a === 'info') {
      openColumnInfo(key);
      return;
    } else if (a === 'highlight') {
      openHighlightPop(key, b.closest('th'));
      return;
    } else if (a === 'freeze') {
      // Freeze everything up to this column; on a frozen column, release it (and the ones to its right).
      const wasFrozen = i < state.frozenCount;
      setFrozenCount(wasFrozen ? i : i + 1);
      toast(wasFrozen ? `Columna "${labelOf(key)}" liberada` : `${state.frozenCount} columna${state.frozenCount === 1 ? '' : 's'} inmovilizada${state.frozenCount === 1 ? '' : 's'} a la izquierda`);
    } else if (a === 'add') {
      openColumnEditor();
      return;
    }
    render();
  });

  // ---------- "Ver información de la columna" ----------
  const KIND_NAMES = { text: 'Texto de una línea', textarea: 'Texto de varias líneas', enum: 'Lista desplegable', number: 'Número', currency: 'Moneda', percent: 'Porcentaje', date: 'Selector de fecha', datetime: 'Fecha y hora', user: 'Usuario de la cuenta', bool: 'Casilla de verificación', email: 'Correo', phone: 'Número de teléfono', url: 'URL', id: 'Identificador', stage: 'Etapa del pipeline', status: 'Estado', priority: 'Prioridad', score: 'Puntuación', file: 'Archivo', calculation: 'Cálculo', rollup: 'Acumulación', sync: 'Sincronización de propiedades' };
  function openColumnInfo(key) {
    const c = col(key);
    const p = props[key];
    const rows = cfg.rows();
    const values = rows.map((r) => (c ? cellText(c, r) : r[key])).map((v) => (v === undefined || v === null ? '' : String(v)));
    const filled = values.filter((v) => v !== '' && v !== '—' && v !== '--').length;
    const distinct = [...new Set(values.filter((v) => v !== '' && v !== '—' && v !== '--'))];
    const pct = rows.length ? Math.round((filled / rows.length) * 100) : 0;
    const h = state.highlights[key];
    $('colinfo-title').textContent = labelOf(key);
    $('colinfo-body').innerHTML = `
      <dl class="colinfo">
        <div><dt>Nombre</dt><dd>${esc(labelOf(key))}</dd></div>
        <div><dt>Nombre interno</dt><dd><code>${esc(key)}</code></dd></div>
        <div><dt>Tipo de campo</dt><dd>${esc(p ? KIND_NAMES[p.kind] || p.kind : key.startsWith('assoc_') ? 'Asociación' : 'Calculado')}</dd></div>
        <div><dt>Grupo</dt><dd>${esc(p ? p.group : 'Información de ' + plural)}</dd></div>
        <div><dt>Quién la rellena</dt><dd>${isSystem(key) ? '<span class="lockmark"></span>El sistema, automáticamente · solo lectura' : isEditable(key) ? 'El usuario (se puede editar en la tabla y en la ficha)' : 'Se calcula a partir de otros registros'}</dd></div>
        ${p && Array.isArray(p.options) && p.options.length ? `<div><dt>Opciones</dt><dd>${p.options.length}: ${esc(p.options.slice(0, 6).map((o) => (Array.isArray(o) ? o[1] : o)).join(', '))}${p.options.length > 6 ? '…' : ''}</dd></div>` : ''}
        <div><dt>Registros con valor</dt><dd>${filled} de ${rows.length} (${pct} %)<span class="colinfo__bar"><span style="width:${pct}%"></span></span></dd></div>
        <div><dt>Valores distintos</dt><dd>${distinct.length}${distinct.length ? ` · p. ej. ${esc(distinct.slice(0, 3).join(' · '))}` : ''}</dd></div>
        <div><dt>Orden actual</dt><dd>${state.sort.key === key ? (state.sort.dir > 0 ? 'Ascendente' : 'Descendente') : 'Sin ordenar por esta columna'}</dd></div>
        <div><dt>Resaltado condicional</dt><dd>${h ? `Escala de color ${hlStyleName(h.style).toLowerCase()} (de menos a más)` : 'Sin resaltado'}</dd></div>
        <div><dt>Columna fija</dt><dd>${state.columns.indexOf(key) < state.frozenCount ? 'Sí' : 'No'}</dd></div>
      </dl>`;
    openDrawer('colinfo-dialog');
  }

  // ---------- "Editar resaltado condicional": popover under the column with the colour scale ----------
  let hlKey = null;
  let hlDraft = 'purple';
  function renderHighlightPop() {
    const shades = hlShades(hlDraft);
    $('hl-scale').innerHTML = shades.map((s) => `<span style="background:${s}"></span>`).join('');
    $('hl-styles').innerHTML = HL_STYLES.map(([k, , name]) => {
      const sh = hlShades(k);
      return `<button class="hlstyle${k === hlDraft ? ' is-selected' : ''}" type="button" data-hl-style="${k}" aria-label="${name}" aria-pressed="${k === hlDraft}" title="${name}" style="background:${sh[2]}">123</button>`;
    }).join('');
    $('hl-remove').hidden = !state.highlights[hlKey];
    const c = col(hlKey);
    const stats = c ? columnStats(filtered(), c) : null;
    $('hl-note').textContent = stats && stats.numeric
      ? 'Los valores se basan en todos los datos de esta columna'
      : 'Esta columna no tiene valores numéricos ni fechas: todas las celdas con valor se resaltan por igual';
  }
  function placeHighlightPop(anchor) {
    const pop = $('hl-pop');
    const r = anchor.getBoundingClientRect();
    const width = pop.offsetWidth || 320;
    const viewport = window.innerWidth || document.documentElement.clientWidth || 1440;
    pop.style.top = `${r.bottom + 2}px`;
    pop.style.left = `${Math.max(8, Math.min(r.right - width, viewport - width - 8))}px`;
  }
  let hlRelease = null; // the fixed popover follows its column button while open (src/fixed-anchor.js)
  function openHighlightPop(key, anchor) {
    hlKey = key;
    hlDraft = state.highlights[key] ? state.highlights[key].style : 'purple';
    renderHighlightPop();
    const pop = $('hl-pop');
    pop.hidden = false;
    pop.setAttribute('aria-hidden', 'false');
    pop.dataset.key = key;
    if (hlRelease) hlRelease();
    hlRelease = anchor ? anchorFixedPanel({ anchor, within: $('table-wrap'), place: () => placeHighlightPop(anchor), close: closeHighlightPop, alive: () => !pop.hidden }) : null;
  }
  function closeHighlightPop() {
    const pop = $('hl-pop');
    pop.hidden = true;
    pop.setAttribute('aria-hidden', 'true');
    if (hlRelease) { hlRelease(); hlRelease = null; }
  }
  $('hl-pop').addEventListener('click', (e) => {
    e.stopPropagation();
    const style = e.target.closest('[data-hl-style]');
    if (style) {
      hlDraft = style.dataset.hlStyle;
      renderHighlightPop();
      return;
    }
    if (e.target.closest('[data-hl-close]')) closeHighlightPop();
    else if (e.target.closest('[data-hl-apply]')) {
      state.highlights = { ...state.highlights, [hlKey]: { style: hlDraft } };
      setPrefs(cfg.type, { highlights: state.highlights });
      closeHighlightPop();
      render();
      toast(`Resaltado ${hlStyleName(hlDraft).toLowerCase()} aplicado a "${labelOf(hlKey)}"`);
    } else if (e.target.closest('[data-hl-remove]')) {
      const next = { ...state.highlights };
      delete next[hlKey];
      state.highlights = next;
      setPrefs(cfg.type, { highlights: state.highlights });
      closeHighlightPop();
      render();
      toast('Resaltado eliminado');
    }
  });
  // Clicking anywhere else closes the popover (the menu item that opens it is excluded, since that same click bubbles here).
  document.addEventListener('click', (e) => {
    if ($('hl-pop').hidden || e.target.closest('#hl-pop, [data-col="highlight"]')) return;
    closeHighlightPop();
  });
  // Los tintes del resaltado condicional se calculan según el tema: al cambiar
  // claro/oscuro se repinta la tabla para regenerarlos.
  document.addEventListener('crm:theme', () => render());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('hl-pop').hidden) closeHighlightPop();
  });
  function undoLayout() {
    const prev = layoutHistory.pop();
    if (!prev) return;
    state.columns = prev.columns;
    state.widths = prev.widths;
    persistLayout();
    render();
    toast('Cambio de columnas deshecho');
  }

  // ---------- inline cell editing ----------
  const READ_ONLY = new Set(['created', 'hs_object_id', 'lastActivity', 'hs_lastmodifieddate', 'lastmodifieddate', ...(cfg.readOnly || [])]);
  // System-filled properties (counters, dates, analytics, scores…) are read-only everywhere.
  const isSystem = (key) => READ_ONLY.has(key) || Boolean(props[key] && props[key].system);
  function isEditable(key) {
    if (isSystem(key)) return false;
    const explicit = cfg.columns.find((c) => c.key === key);
    if (explicit && explicit.editable === false) return false;
    return Boolean((cfg.editors && cfg.editors[key]) || props[key] || key === 'name');
  }
  function editorKind(key) {
    // Opciones editadas en Configuración › Propiedades (src/property-options.js) ganan a la lista fija del editor propio.
    if (cfg.editors && cfg.editors[key] && !(props[key] && props[key].overridden && props[key].choices)) return { kind: 'select', options: cfg.editors[key] };
    const p = props[key];
    if (!p) return { kind: 'text' };
    if (['enum', 'user', 'bool'].includes(p.kind)) return { kind: 'select', options: p.choices || (p.options || []).map((o) => [o, o]) };
    if (p.kind === 'phone') return { kind: 'phone' };
    if (p.kind === 'email') return { kind: 'email' };
    if (['number', 'currency', 'percent', 'score'].includes(p.kind)) return { kind: 'number' };
    if (p.kind === 'date' || p.kind === 'datetime') return { kind: 'date' };
    if (p.kind === 'url') return { kind: 'url' };
    if (key === 'description' || key === 'message') return { kind: 'textarea' };
    return { kind: 'text' };
  }
  // The phone editor (country, number formatted as typed, extension, raw mode) is the shared one in src/phone.js.
  let cell = null; // { id, key, td }
  const pop = $('cellpop');
  function placePopover(td) {
    const rect = td.getBoundingClientRect();
    pop.hidden = false;
    // Celdas desplegables (pedido del usuario, 29-dic-2026): el editor va SOBRE la celda — el campo ocupa el
    // lugar de la celda y la tarjeta con buscador se abre bajo ella, sobre la misma columna, como HubSpot.
    if (cell && cell.kind === 'select') {
      pop.style.left = `${Math.max(8, Math.round(rect.left))}px`;
      pop.style.top = `${Math.round(rect.top - 4)}px`;
      pop.style.width = `${Math.max(200, Math.round(rect.width))}px`;
      return;
    }
    pop.style.width = '';
    pop.style.left = '0px';
    pop.style.top = '0px';
    const w = pop.offsetWidth || 560;
    const h = pop.offsetHeight || 240;
    let left = rect.right + 12;
    if (left + w > window.innerWidth - 16) left = Math.max(16, rect.left - w - 12);
    if (left + w > window.innerWidth - 16) left = Math.max(16, window.innerWidth - w - 16);
    let top = rect.top - 24;
    if (top + h > window.innerHeight - 16) top = Math.max(16, window.innerHeight - h - 16);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }
  // A deal moved to another pipeline from the cell (user, 4-dic-2026) goes by itself to the destination's first open
  // stage (never a stage the pipeline doesn't have); the editor only asks for the pipeline.
  const firstOpenStage = (pipeline) => { const stages = stagesFor(pipeline); return (stages.find((s) => !isClosedStage(s[0])) || stages[0] || [''])[0]; };
  function openCellEditor(td) {
    const key = td.dataset.key;
    if (isSystem(key)) return;
    const r = recordById(td.dataset.id);
    if (!r) return;
    const c = col(key);
    const ek = editorKind(key);
    cell = { id: Number(r.id), key, td, kind: ek.kind, raw: false };
    document.querySelectorAll('td.is-editing').forEach((x) => x.classList.remove('is-editing'));
    td.classList.add('is-editing');
    pop.classList.remove('cellpop--inline');
    pop.style.width = '';
    $('cellpop-title').textContent = `Editar ${c ? c.label : key}`;
    const v = r[key] ?? '';
    let body = '';
    if (ek.kind === 'phone') {
      body = `<input class="cellpop__input" id="cp-value" type="tel" data-phone-prefix="cp" value="${esc(v)}" />`;
    } else if (ek.kind === 'select') {
      const userKind = key === 'owner' || (props[key] && props[key].kind === 'user');
      // The current value stays selectable even if its option was archived (Configuración › Propiedades).
      const opts = v === '' || ek.options.some(([val]) => String(val) === String(v)) ? ek.options : [...ek.options, [v, optionLabel(props[key], v)]];
      body = `<select class="cellpop__input" id="cp-value"${userKind ? ' data-owner-select' : ''}><option value="">--</option>${opts.map(([val, l]) => `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    } else if (ek.kind === 'textarea') {
      body = `<textarea class="cellpop__input" id="cp-value" rows="4">${esc(v)}</textarea>`;
    } else if (ek.kind === 'date') {
      // Calendario directo bajo la celda (ajuste del usuario, 15-dic-2026): sin el cuadro «Editar …» ni campo de texto.
      // El nativo oculto (sin mejorar) sigue siendo el valor que lee currentValue() / saveCell().
      body = `<input class="cellpop__input" id="cp-value" type="date" data-native-date value="${v ? localDateInput(v) : ''}" />`;
    } else if (ek.kind === 'number') {
      body = `<input class="cellpop__input" id="cp-value" type="number" value="${esc(v)}" />`;
    } else if (ek.kind === 'email') {
      body = `<input class="cellpop__input" id="cp-value" type="email" value="${esc(v)}" placeholder="nombre@empresa.com" /><p class="phonebox__err" id="cp-err" hidden>Introduce una dirección de correo válida.</p>`;
    } else if (ek.kind === 'url') {
      body = `<input class="cellpop__input" id="cp-value" type="url" value="${esc(v)}" placeholder="https://" />`;
    } else {
      body = `<input class="cellpop__input" id="cp-value" type="text" value="${esc(v)}" />`;
    }
    $('cellpop-body').innerHTML = body;
    if (ek.kind === 'date') {
      // The popover stays hidden: the calendar itself is the editor. A day, «Hoy» or «Borrar» save and close; the
      // same value, Esc or a click outside close without changes.
      cell.initial = currentValue();
      openDatePickerAt({
        anchor: td,
        value: $('cp-value').value,
        within: $('table-wrap'),
        onPick: (value) => {
          if (!cell || cell.td !== td) return;
          $('cp-value').value = value;
          if (JSON.stringify(currentValue()) === JSON.stringify(cell.initial)) { closeCellEditor(); return; }
          saveCell();
        },
        onClose: () => { if (cell && cell.td === td) closeCellEditor(); },
      });
      return;
    }
    enhanceOwnerSelects(pop);
    enhancePhoneInputs(pop);
    enhanceDatePickers(pop); // the system calendar (src/date-picker.js) in place of the browser's date picker
    $('cellpop-save').disabled = true;
    cell.initial = currentValue();
    // The fixed popover follows its cell on scroll / resize and closes if the cell leaves the view (src/fixed-anchor.js).
    cell.release = anchorFixedPanel({ anchor: td, within: $('table-wrap'), place: () => placePopover(td), close: closeCellEditor, alive: () => cell && cell.td === td && !pop.hidden });
    wireMenus(pop);
    // The hidden native date input (.dpick__native, #cp-value) precedes the visible text in the DOM: ask for it last.
    const first = pop.querySelector('#cp-phone, .osel__btn, .dpick__input') || pop.querySelector('#cp-value');
    if (first) {
      first.focus();
      if (first.select) first.select();
    }
    if (cell.kind === 'select') {
      // La celda desplegable se edita sobre la propia columna (pedido del usuario, 29-dic-2026, como HubSpot):
      // la tarjeta con buscador se abre bajo la celda al momento; elegir una opción guarda (con las mismas
      // reglas de pipeline/etapa/estado de saveCell) y Esc o un clic fuera cancela sin guardar.
      pop.classList.add('cellpop--inline');
      const sel = $('cp-value');
      if (sel) {
        let picked = false;
        sel.addEventListener('change', () => { picked = true; saveCell(); });
        sel.addEventListener('dsel:close', () => setTimeout(() => { if (!picked && cell && cell.td === td) closeCellEditor(); }, 0));
        openValueSelect(sel);
      }
      placePopover(td);
    }
    validate();
  }
  // A date cell works on the local calendar day: the input shows the stored instant's local date and a chosen day is
  // stored at local noon, so the day never shifts with the time zone (the rule of create-deal.js).
  const pad2 = (n) => String(n).padStart(2, '0');
  const localDateInput = (v) => { const x = new Date(v); return Number.isNaN(x.getTime()) ? '' : `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`; };
  const fromLocalDate = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? new Date(`${s}T12:00:00`).toISOString() : '');
  function currentValue() {
    if (!cell) return '';
    const el = $('cp-value');
    if (!el) return '';
    if (el.type === 'number') return el.value === '' ? '' : Number(el.value);
    if (el.type === 'date') return fromLocalDate(el.value);
    return el.value.trim();
  }
  function validate() {
    if (!cell) return false;
    let ok = true;
    if (cell.kind === 'phone') {
      ok = ($('cp-value').dataset.valid || '1') !== '0'; // the shared phone editor validates and shows its own error
    } else if (cell.kind === 'email') {
      const val = $('cp-value').value.trim();
      ok = val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
      $('cp-err').hidden = ok;
    }
    const changed = JSON.stringify(currentValue()) !== JSON.stringify(cell.initial);
    $('cellpop-save').disabled = !(ok && changed);
    return ok;
  }
  function closeCellEditor() {
    pop.hidden = true;
    document.querySelectorAll('td.is-editing').forEach((x) => x.classList.remove('is-editing'));
    pop.classList.remove('cellpop--inline');
    pop.style.width = '';
    closeValueSelect();
    if (cell && cell.release) cell.release();
    cell = null;
    closeDatePicker(); // the direct calendar of a date cell (no-op when none is open)
  }
  async function saveCell() {
    if (!cell || !validate()) return;
    const r = recordById(cell.id);
    const value = currentValue();
    const from = r[cell.key];
    const editing = cell;
    try { await validatePropertyValues(cfg.type, { [cell.key]: value }, { id: cell.id }); } catch (e) { toast(e.message); return; }
    if (cell !== editing) return;
    if (cfg.type === 'deals' && cell.key === 'pipeline') {
      // Another pipeline: the stage goes by itself to its first open stage through changeDealStage (the destination
      // pipeline's rules); if it is refused the pipeline goes back, so the deal never keeps a stage its pipeline
      // doesn't have. The same pipeline saved again changes nothing.
      const fromStage = r.stage;
      const to = value !== from ? firstOpenStage(value) : fromStage;
      if (value === from) { closeCellEditor(); return; }
      if (value !== from) { try { setField('deals', cell.id, 'pipeline', value); } catch (e) { toast(e.message || String(e)); cell = null; render(); return; } }
      if (to !== fromStage && !await changeDealStage(recordById(cell.id), to)) {
        if (value !== from) setField('deals', cell.id, 'pipeline', from);
        cell = null;
        render();
        return;
      }
      const stageText = to !== fromStage ? ` y etapa de «${dealStageLabel(from, fromStage)}» a «${dealStageLabel(value, to)}»` : '';
      addActivity({ type: 'prop', recordType: 'deals', recordId: cell.id, text: `Pipeline cambiado de «${from || '—'}» a «${value}»${stageText}.`, who: 'Tú', when: Date.now(), extra: { key: 'pipeline', from, to: value, fromStage, stage: to } });
      closeCellEditor();
      render();
      toast('"Pipeline" actualizado');
      return;
    }
    if (cfg.type === 'deals' && cell.key === 'stage' && !await changeDealStage(r, value)) return;
    if (cell !== editing) return;
    if (cfg.type === 'tickets' && cell.key === 'status') {
      // the ticket pipeline's rules and automation, as on the board
      try { const done = changeTicketStatus(r, value); ticketAutomationMessages(r, value, done).forEach((m) => toast(m)); } catch (e) { toast(e.message || String(e)); cell = null; render(); return; }
    } else if (!(cfg.type === 'deals' && cell.key === 'stage')) {
      // a rule of the lifecycle stage (Ajustes) may refuse the change: show why and keep the cell as it was
      try { setField(cfg.type, cell.id, cell.key, value); } catch (e) { toast(e.message || String(e)); cell = null; render(); return; }
    }
    if (cell.key === 'name' && cfg.type === 'contacts') {
      const [first, ...rest] = String(value).split(' ');
      setField(cfg.type, cell.id, 'first', first);
      setField(cfg.type, cell.id, 'last', rest.join(' '));
    }
    try {
      const hk = `crm:${cfg.type}:history:${cell.id}`;
      const h = JSON.parse(localStorage.getItem(hk) || '[]');
      h.unshift({ key: cell.key, from, to: value, when: Date.now(), who: 'Tú' });
      localStorage.setItem(hk, JSON.stringify(h));
    } catch { /* ignore */ }
    const label = (col(cell.key) || { label: cell.key }).label;
    closeCellEditor();
    render();
    toast(`"${label}" actualizado`);
  }
  pop.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cp]');
    if (!b) return;
    if (b.dataset.cp === 'close') closeCellEditor();
    else if (b.dataset.cp === 'save') saveCell();
  });
  pop.addEventListener('input', validate);
  pop.addEventListener('change', validate);
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
      saveCell();
    }
    if (e.key === 'Escape') closeCellEditor();
  });
  document.addEventListener('click', (e) => {
    if (!cell) return;
    if (pop.contains(e.target) || e.target.closest('td.is-editing')) return;
    closeCellEditor();
  });
  window.addEventListener('resize', () => {
    if (cell) placePopover(cell.td);
    fitColumns();
    fitViews();
    layoutKpis();
  });
  // The columns and the view tabs are measured in the browser: refit when the font arrives after the first paint
  // and whenever the table area or the bar changes size without a window resize (preview panel, side nav).
  if (typeof ResizeObserver !== 'undefined') {
    let raf = 0;
    const refit = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; fitColumns(); fitViews(); }); };
    const ro = new ResizeObserver(refit);
    if ($('table-wrap')) ro.observe($('table-wrap'));
    if ($('views-bar')) ro.observe($('views-bar'));
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitColumns(); fitViews(); });
  // Escape closes the open drawer or dialog of the list (Paquete C, hallazgo 4). In capture, before the menus'
  // own handler: an open menu / selector inside the drawer closes first (that Escape is theirs), a search box with
  // text empties itself (native), and the inline editors and the calendar stop their own Escape.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = [...root.querySelectorAll('.drawer.is-open')].pop();
    if (!open) return;
    if (e.target && e.target.matches && e.target.matches('input[type="search"]') && e.target.value) return;
    if (open.querySelector('.menu.is-open, .psel.is-open, .osel.is-open, .ksel.is-open, .vsel.is-open')) return; // .vsel: la lista flotante de valores de los filtros (21-dic-2026)
    if (document.querySelector('.dpick__pop:not([hidden])')) return;
    e.preventDefault();
    closeDrawer(open.id);
  }, true);
  // Shadow on the frozen column once the table is scrolled sideways, so it reads as "fixed" and not as cut off.
  wrap.addEventListener('scroll', () => {
    wrap.classList.toggle('is-scrolled', wrap.scrollLeft > 0);
    // At the far right the pinned «+» header sits in its natural place, so it drops its floating shadow.
    wrap.classList.toggle('is-scrolled-end', wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 1);
    closeMenus();
  });
  // The header's ⋮ panel would be clipped by the scrolling table, so it is pinned to the viewport
  // (right-aligned with its button) just before the generic menu toggle opens it.
  headRow.addEventListener(
    'click',
    (e) => {
      const more = e.target.closest('.th__more');
      if (!more) return;
      const panel = more.parentElement.querySelector('.menu__panel');
      if (!panel) return;
      const place = () => {
        const r = more.getBoundingClientRect();
        const width = panel.offsetWidth || 250;
        const viewport = window.innerWidth || document.documentElement.clientWidth || 1440;
        panel.style.position = 'fixed';
        panel.style.top = `${r.bottom + 4}px`;
        panel.style.left = `${Math.max(8, Math.min(r.right - width, viewport - width - 8))}px`;
        panel.style.right = 'auto';
      };
      // While the menu is open it follows its button on scroll / resize and closes if the button leaves the view
      // (src/fixed-anchor.js); `alive` stops following once the generic toggle has closed it.
      if (thMenuRelease) thMenuRelease();
      thMenuRelease = anchorFixedPanel({ anchor: more, within: $('table-wrap'), place, close: closeMenus, alive: () => more.parentElement.classList.contains('is-open') || !thMenuArmed });
      thMenuArmed = false;
      setTimeout(() => { thMenuArmed = true; }, 0);
    },
    true,
  );
  let thMenuRelease = null;
  let thMenuArmed = false;

  // ---------- preview panel ----------
  function recordById(rid) {
    return cfg.rows().find((r) => Number(r.id) === Number(rid));
  }
  const previewActions = createPreviewActions({ type: cfg.type, singular: cfg.singular, refresh: () => renderPreview() });
  function renderPreview() {
    const panel = $('preview');
    // The record on the current page, else anywhere in the cache (a server page can be swapped while the panel is
    // open). A transient miss never closes the panel: only ×, Escape, «Ver registro» or a deletion do.
    const r = state.previewId ? recordById(state.previewId) || findAnyRecord(cfg.type, state.previewId) || null : null;
    if (state.previewId && !r) { console.warn('[vista previa] el registro aún no está cargado', cfg.type, state.previewId); return; }
    const open = Boolean(r);
    panel.classList.toggle('is-open', open);
    panel.setAttribute('aria-hidden', String(!open));
    root.querySelector('.lpage').classList.toggle('has-preview', open);
    if (!r) return;
    const name = r.name || `#${r.id}`;
    const av = $('pv-avatar');
    if (cfg.type === 'companies') av.outerHTML = companyAvatarHtml(r, 'lg').replace('<span ', '<span id="pv-avatar" ');
    else av.textContent = String(name).split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    $('pv-name').textContent = name;
    $('pv-sub').textContent = cfg.type === 'contacts' ? [r.jobTitle, r.company].filter(Boolean).join(' en ') : cfg.type === 'deals' ? `${formatMoney(r.amount, r.deal_currency_code)} · ${r.company || ''}` : r.industry || r.description || r.type || '';
    const mail = r.email || r.domain || '';
    const mailHref = mail.includes('@') ? `mailto:${mail}` : /^https?:\/\//i.test(mail) ? mail : `https://${mail}`;
    $('pv-mail').innerHTML = mail ? `<a href="${esc(mailHref)}">${esc(mail)}</a><button class="copy" type="button" data-copy="${esc(mail)}" aria-label="Copiar ${mail.includes('@') ? 'correo' : 'dominio'}">${ACT_ICONS.copy}</button><a class="ext" href="${esc(mailHref)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${mail.includes('@') ? 'correo' : 'sitio web'}">${ACT_ICONS.outbound}</a>` : '';
    $('pv-type').textContent = cfg.singular[0].toUpperCase() + cfg.singular.slice(1);
    // «Seguir» / «Dejar de seguir» from the real per-user follow store (src/follows.js), the same the record uses.
    if ($('pv-follow-item')) $('pv-follow-item').textContent = isFollowing(cfg.type, r.id) ? 'Dejar de seguir' : 'Seguir';
    // The preview panel layout comes from Configuración › Objetos › Previsualizar personalización when saved there:
    // the team preview view assigned to the person's team, else the saved default (per user when signed in).
    const pvLayout = resolvePreview(cfg.type);
    const fields = pvLayout ? pvLayout.props : cfg.previewFields || state.columns.slice(0, 10);
    $('pv-props').closest('.preview__about').hidden = Boolean(pvLayout) && !pvLayout.right.includes('about');
    const previewCards = pvLayout || defaultPreview(cfg.type);
    $('pv-extra').innerHTML = previewCards
      ? previewCards.right.filter((c) => c !== 'about').map((c) => {
          if (c.startsWith('assoc-')) {
            const kind = c.slice(6);
            const label = { contacts: 'Contactos', companies: 'Empresas', deals: 'Negocios', tickets: 'Tickets', tasks: 'Tareas' }[kind] || kind;
            const records = ALL[kind]?.() || [];
            const related = (isMultiAssociation(cfg.type, kind)
              ? records.filter(x => hasAssociation(r, kind, x.id))
              : isMultiAssociation(kind, cfg.type)
                ? records.filter(x => hasAssociation(x, cfg.type, r.id))
                : associationsFor(cfg.type).find(a => a.key === kind)?.records(r)
                  || records.filter(x => (r[`assoc_${kind}`] || []).map(Number).includes(Number(x.id))
                    || (r.contactId && Number(x.contactId) === Number(r.contactId))))
              .map(record => ({ record, name: record.name, href: `../${kind}/record/?id=${record.id}` }));
            // Las mismas tarjetas que la columna derecha de la ficha (.assoc-card, DESIGN.md §2; decisión del usuario
            // 28-nov-2026): etiqueta «Principal», filas de la tarjeta predeterminada del objeto y «Ver todos».
            const s = acardSettings(cfg.type, kind);
            const lines = s.props.filter((k) => k !== 'name');
            const labelled = withAssocLabels(related.map(({ record }) => ({ ...record, assocLabel: assocLabelOf(r, record, kind, cfg.type) })), kind);
            const list = hasPrimary(kind) ? primaryFirst(labelled) : labelled;
            const href = (x) => `../${kind}/record/?id=${x.id}`;
            const cards = list.map((x) => `<div class="assoc-card">
              <div class="assoc-card__head">${kind === 'companies' ? companyAvatarHtml(x) : kind === 'contacts' ? contactAvatarHtml(x, '', primaryCompanyOf(x)) : `<span class="assoc__logo">${esc(initials(x.name))}</span>`}<a href="${href(x)}"><strong>${esc(x.name)}</strong></a></div>
              ${lines.map((k) => { const v = kindValue(kind, k, x, cfg.type); return `<div class="assoc-card__row"><span class="muted">${esc(kindLabel(kind, k))}:</span> <a href="${href(x)}">${esc(v)}</a> <button class="copy" type="button" data-copy="${esc(v)}" aria-label="Copiar">${ACT_ICONS.copy}</button></div>`; }).join('')}
              ${assocLabelHtml(kind, x, s, cfg.singular)}
            </div>`).join('');
            return `<section class="pvcard"><h3 class="pvcard__title">${label} <span class="muted">(${related.length})</span></h3>${related.length ? `${cards}<a class="link-btn assoc-more" href="../${kind}/?assoc=${cfg.type}:${r.id}">Ver todos los elementos asociados del tipo ${esc(s.title)} <span class="ext ico ico--ext" aria-hidden="true"></span></a>` : '<p class="muted">Sin registros asociados.</p>'}</section>`;
          }
          if (c === 'upcoming' || c === 'tasks') {
            const pending = (ALL.tasks?.() || []).filter(t => t.status !== 'done' && taskLinksTo(t, cfg.type, r.id)).map(t => ({ name: t.name, when: t.due }));
            if (c === 'upcoming') pending.push(...activitiesFor(cfg.type, r.id).filter(a => a.type === 'meeting' && Number(a.when) > Date.now()).map(a => ({ name: a.extra?.title || a.text, when: Number(a.when) })));
            pending.sort((a, b) => new Date(a.when) - new Date(b.when));
            return `<section class="pvcard"><h3 class="pvcard__title">${c === 'tasks' ? 'Tareas' : 'Próximas actividades'} <span class="muted">(${pending.length})</span></h3>${pending.length ? `<ul class="pvcard__list">${pending.slice(0, 3).map(t => `<li>${esc(t.name)} <span class="muted">· ${esc(formatDate(t.when))}</span></li>`).join('')}</ul>` : '<p class="muted">No hay actividades programadas.</p>'}</section>`;
          }
          if (c === 'activity') {
            const recent = activitiesFor(cfg.type, r.id).filter(a => Number(a.when) <= Date.now()).sort((a, b) => Number(b.when) - Number(a.when)).slice(0, 3);
            // La misma línea de tiempo .tl que la ficha (src/timeline.js); cada título abre esa entrada en la pestaña Actividades.
            return `<section class="pvcard"><h3 class="pvcard__title">Actividades recientes</h3>${recent.length ? `<ul class="tl">${tlHtml(recent, (a) => tlItemHtml(a, { titleHtml: `<a href="../${cfg.type}/record/?id=${r.id}#activity=${encodeURIComponent(tlKey(a))}">${esc(tlTitle(a))}</a>` }))}</ul>` : '<p class="muted">Sin actividades recientes.</p>'}</section>`;
          }
          if (c === 'summary') return `<section class="pvcard"><h3 class="pvcard__title">Resumen de registros <span class="ai-badge"><span class="ico-13" aria-hidden="true">${ACT_ICONS.assistant}</span>AI</span></h3><p class="muted">${esc(r.name)} · propietario ${ownerHtml(r.owner)} · última actividad ${esc(relativeTime(r.lastActivity || r.created))}.</p></section>`;
          if (c === 'attachments') { const files = attachmentsFor(cfg.type, r.id); const n = files.length; return `<section class="pvcard"><h3 class="pvcard__title">Archivos adjuntos <span class="muted">(${n})</span></h3>${n ? `<ul class="pvcard__list">${files.slice(0, 3).map((f) => `<li>📎 ${esc(f.name)}</li>`).join('')}${n > 3 ? `<li class="muted">y ${n - 3} más</li>` : ''}</ul>` : '<p class="muted">Sin archivos adjuntos.</p>'}</section>`; }
          if (c.startsWith('pcard-') && pvLayout.cards && pvLayout.cards[c]) {
            // Custom property card created in the preview editor.
            const card = pvLayout.cards[c];
            const rows = (card.props || []).map((key) => { const col0 = col(key); const label = col0 ? col0.label : props[key] ? props[key].label : key; const v = col0 ? cellText(col0, r) : r[key]; const isUser = key === 'owner' || (props[key] && props[key].kind === 'user'); return `<div class="props__row"><dt>${esc(label)}</dt><dd>${props[key]?.sensitive ? sensitiveValue(r[key]) : isUser ? ownerHtml(v, 'sm') : v === '' || v === undefined || v === null ? '<span class="muted">--</span>' : kindForLink(key) ? linkHtml(kindForLink(key), String(r[key] ?? v)) : esc(v)}</dd></div>`; }).join('');
            return `<section class="pvcard"><h3 class="pvcard__title">${esc(card.label)}</h3><dl class="props">${rows || '<p class="muted">Sin propiedades.</p>'}</dl></section>`;
          }
          return '';
        }).join('')
      : '';
    // «Acerca de»: the same inline editing as the record's card — a pencil on hover for the editable
    // properties (read-only, system, calculated and sensitive ones stay as text).
    $('pv-props').innerHTML = fields
      .map((f) => {
        const key = Array.isArray(f) ? f[0] : f;
        const c = col(key);
        const label = Array.isArray(f) ? f[1] : c ? c.label : key;
        const v = c ? cellText(c, r) : r[key];
        const isUser = key === 'owner' || (props[key] && props[key].kind === 'user');
        const value = props[key]?.sensitive ? sensitiveValue(r[key]) : isUser ? ownerHtml(v, 'sm') : v === '' || v === undefined || v === null ? '<span class="muted">--</span>' : esc(v);
        const pencil = previewEditable(key) ? `<button class="props__edit" type="button" data-pv-edit="${esc(key)}" aria-label="Editar ${esc(String(label))}">${PEN}</button>` : '';
        return `<div class="props__row" data-key="${esc(key)}"><dt>${esc(label)}${props[key]?.desc ? `<span class="preview__info" tabindex="0" title="${esc(props[key].desc)}" aria-label="${esc(props[key].desc)}">${ACT_ICONS.info}</span>` : ''}</dt><dd class="props__value">${value}${pencil}</dd></div>`;
      })
      .join('');
    $('pv-open').href = `./record/?id=${r.id}`;
    $('pv-open-item').href = `./record/?id=${r.id}`;
    $('pv-props-item').href = `./record/?id=${r.id}#advanced`;
    wireMenus(panel);
  }
  function openPreview(rid) {
    // El mismo icono alterna: si el panel ya muestra ese registro, se cierra (reporte del usuario 28-nov-2026);
    // el icono de otra fila cambia el contenido sin cerrar.
    if (state.previewId === Number(rid)) { closePreview(); return; }
    state.previewId = Number(rid);
    render();
    // Its activities and the records of its association cards, by ids (never the other tables whole).
    Promise.all([ensureActivitiesFor(cfg.type, [rid]), ensureRecordAssociations(cfg.type, rid)]).then(() => { if (state.previewId === Number(rid)) renderPreview(); }).catch(error => toast(`No se pudieron cargar las actividades o asociaciones: ${error.message}`));
  }
  function closePreview() {
    state.previewId = null;
    render();
  }

  // ---------- inline editing inside the preview's «Acerca de» ----------
  // Which properties get the pencil: the list's own editability rules (cfg.readOnly, system and calculated
  // properties, columns marked editable: false) plus the sensitive ones, which never show an editor here.
  const previewEditable = (key) => Boolean(key) && isEditable(key) && !(props[key] && props[key].sensitive) && !(col(key) && col(key).calc);
  // The field tuple the record's editor understands ([key, label, kind, options]) built from the list's catalogue.
  function previewField(key) {
    const c = col(key);
    const label = c ? c.label : props[key] ? props[key].label : key;
    const ek = editorKind(key);
    if (ek.kind === 'select') return [key, label, 'select', [['', '--'], ...ek.options.filter((o) => String(o[0]) !== '')]];
    if (ek.kind === 'phone') return [key, label, 'tel'];
    if (ek.kind === 'date') return [key, label, props[key] && props[key].kind === 'datetime' ? 'datetime' : 'date'];
    return [key, label, ek.kind];
  }
  const previewForms = () => [...$('pv-props').querySelectorAll('.props__form')];
  function openPreviewEditor(key) {
    const r = recordById(state.previewId);
    if (!r || !previewEditable(key)) return;
    // Another field still open keeps its change (saved if it changed), then the rows are re-drawn.
    previewForms().forEach((open) => commitPreviewEdit(open));
    const row = $('pv-props').querySelector(`.props__row[data-key="${key}"]`);
    if (!row) return;
    row.querySelector('dd').innerHTML = `<form class="props__form" data-key="${esc(key)}">${propertyEditor(previewField(key), r, props)}<span class="props__btns"><button class="btn btn--primary btn--sm" type="submit">Guardar</button><button class="btn btn--ghost btn--sm" type="button" data-pv-cancel>Cancelar</button></span></form>`;
    enhanceOwnerSelects(row);
    enhancePhoneInputs(row);
    const input = row.querySelector('[data-edit]');
    if (!focusPhoneInput(row)) (row.querySelector('.osel__btn') || input)?.focus();
    if (input && input.select && input.type === 'text') input.select();
  }
  // Reads the editor in the record's own type; an untouched field just closes (clicking away must not write).
  function commitPreviewEdit(form) {
    if (!form || !form.isConnected) return;
    const key = form.dataset.key;
    const el = form.querySelector('[data-edit]');
    const r = recordById(state.previewId);
    if (!el || !r) { renderPreview(); return; }
    let value = el.value;
    if (el.type === 'number') value = value === '' ? '' : Number(value) || 0;
    else if (el.type === 'date') value = value ? new Date(`${value}T12:00:00`).toISOString() : '';
    else if (el.type === 'datetime-local') value = value ? new Date(value).toISOString() : '';
    else value = String(value).trim();
    const before = r[key] ?? '';
    const day = (v) => (v ? String(v).slice(0, 10) : '');
    const minute = (v) => { const t = v ? new Date(v).getTime() : NaN; return Number.isNaN(t) ? '' : String(Math.floor(t / 60000)); };
    const same = el.type === 'date' ? day(before) === day(value) : el.type === 'datetime-local' ? minute(before) === minute(value) : String(before) === String(value);
    if (same) { renderPreview(); return; }
    savePreviewField(r, key, value);
  }
  // Saves through the record's proven path: validation, the deal-stage dialog, setField (rules may refuse),
  // the property history, then the table row and the panel are re-drawn.
  async function savePreviewField(r, key, value) {
    const label = (col(key) || props[key] || { label: key }).label || key;
    try { await validatePropertyValues(cfg.type, { [key]: value }, { id: r.id }); } catch (e) { toast(e.message); return; }
    if (state.previewId !== Number(r.id)) return;
    const from = r[key];
    if (cfg.type === 'deals' && key === 'stage') {
      if (!await changeDealStage(r, value)) { render(); return; }
    } else if (cfg.type === 'tickets' && key === 'status') {
      try { const done = changeTicketStatus(r, value); ticketAutomationMessages(r, value, done).forEach((m) => toast(m)); } catch (e) { toast(e.message || String(e)); render(); return; }
    } else {
      try { setField(cfg.type, r.id, key, value); } catch (e) { toast(e.message || String(e)); render(); return; }
    }
    if (key === 'name' && cfg.type === 'contacts') {
      const [first, ...rest] = String(value).split(' ');
      setField(cfg.type, r.id, 'first', first);
      setField(cfg.type, r.id, 'last', rest.join(' '));
    }
    addHistoryEntry(cfg.type, r.id, key, from, value, label);
    render();
    toast(`"${label}" actualizado`);
  }
  $('preview').addEventListener('submit', (e) => {
    const form = e.target.closest('.props__form');
    if (!form) return;
    e.preventDefault();
    commitPreviewEdit(form);
  });
  // Escape cancels the field (without closing the panel); Ctrl/Cmd+Enter saves a multi-line one.
  $('preview').addEventListener('keydown', (e) => {
    const form = e.target.closest('.props__form');
    if (!form) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); renderPreview(); }
    else if (e.key === 'Enter' && e.target.tagName === 'TEXTAREA' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); commitPreviewEdit(form); }
  });
  // Clicking (or tabbing) outside the field saves it, as on the record.
  $('preview').addEventListener('focusout', (e) => {
    const form = e.target.closest('.props__form');
    if (!form) return;
    // The value dropdown's floating card (src/value-select.js) counts as inside the field.
    const inside = (el) => Boolean(el && (form.contains(el) || (el.closest && el.closest('.dsel__panel'))));
    if (inside(e.relatedTarget)) return;
    setTimeout(() => {
      if (!form.isConnected) return;
      if (inside(document.activeElement)) return;
      commitPreviewEdit(form);
    }, 0);
  });
  $('preview').addEventListener('click', (e) => {
    const cp = e.target.closest('[data-copy]');
    if (cp) {
      navigator.clipboard?.writeText(cp.dataset.copy);
      toast('Copiado');
      return;
    }
    const pencil = e.target.closest('[data-pv-edit]');
    if (pencil) { openPreviewEditor(pencil.dataset.pvEdit); return; }
    if (e.target.closest('[data-pv-cancel]')) { renderPreview(); return; }
    if (e.target.closest('.props__form')) return;
    const b = e.target.closest('[data-pv]');
    if (!b) return;
    const r = recordById(state.previewId);
    const a = b.dataset.pv;
    closeMenus();
    if (a === 'close') closePreview();
    else if (a === 'toggle') $('preview').querySelector('.preview__about').classList.toggle('is-collapsed');
    else if (a === 'copy-link') {
      navigator.clipboard?.writeText(`${location.origin}${location.pathname}record/?id=${r.id}`);
      toast('Enlace copiado');
    } else if (a === 'follow') {
      // Subscribes for real (the record's activity then reaches the bell), exactly like «Seguir» on the record page.
      const next = toggleFollow(cfg.type, r.id);
      if ($('pv-follow-item')) $('pv-follow-item').textContent = next ? 'Dejar de seguir' : 'Seguir';
      toast(next ? `Ahora sigues a ${r.name}. Recibirás notificaciones de su actividad.` : `Has dejado de seguir a ${r.name}.`);
    }
    else if (a === 'clone') {
      const copy = { ...r, name: `${r.name} (copia)` };
      delete copy.id;
      delete copy.created;
      addRecord(cfg.type, copy);
      toast(`${cfg.singular} clonado`);
      render();
    } else if (a === 'delete') {
      if (window.confirm(`¿Eliminar "${r.name}"?`)) {
        deleteRecords(cfg.type, [r.id]);
        closePreview();
        toast('Registro eliminado. Puedes restaurarlo desde «Más opciones» › Restaurar registros eliminados.');
      }
    } else if (a === 'export') {
      download(`${cfg.singular}-${r.id}.csv`, toCsv([r], visibleColumns(), cfg.type));
      toast('Exportado a CSV');
    } else if (['note', 'email', 'call', 'task', 'meeting', 'more'].includes(a)) {
      previewActions.open(a, r, b);
    }
  });

  // ---------- drawers ----------
  const openDrawer = (id) => {
    const d = $(id);
    d.classList.add('is-open');
    d.setAttribute('aria-hidden', 'false');
    const first = d.querySelector('input:not([type=checkbox]), select, textarea');
    if (first) first.focus();
  };
  const closeDrawer = (id) => {
    const d = $(id);
    d.classList.remove('is-open');
    d.setAttribute('aria-hidden', 'true');
  };
  root.querySelectorAll('.drawer').forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('[data-close]')) closeDrawer(d.id);
    });
  });

  // ---------- column editor ----------
  let draft = [];
  let draftFrozen = true;
  let colQuery = '';
  const openGroups = new Set();

  function renderColumnEditor() {
    const q = strip(colQuery);
    const total = allKeys().length;
    $('col-hint').textContent = q ? '' : `${total} propiedades disponibles. Marca una para añadirla como columna.`;
    const groupHtml = groups
      .map((grp) => {
        const items = grp.items.filter(([k, l]) => !q || strip(l).includes(q) || strip(k).includes(q));
        if (!items.length) return '';
        const open = q || openGroups.has(grp.title);
        return `
          <section class="colgrp${open ? ' is-open' : ''}">
            <button class="colgrp__head" type="button" data-group="${esc(grp.title)}">
              <span class="colgrp__chev">${open ? '▾' : '▸'}</span>${grp.title}
              <span class="muted">${items.length}</span>
            </button>
            <div class="colgrp__items">
              ${items
                .map(
                  ([k, l]) => `<label class="colopt"><input type="checkbox" data-key="${k}" ${draft.includes(k) ? 'checked' : ''} />${propertyIconHtml(ownKind(k))}<span>${l}</span></label>`,
                )
                .join('')}
            </div>
          </section>`;
      })
      .join('');
    const extra = cfg.columns.filter((c) => !props[c.key] && (!q || strip(c.label).includes(q)));
    $('col-groups').innerHTML =
      groupHtml +
      (extra.length
        ? `<section class="colgrp is-open"><button class="colgrp__head" type="button"><span class="colgrp__chev">▾</span>Otras columnas <span class="muted">${extra.length}</span></button><div class="colgrp__items">${extra
            .map((c) => `<label class="colopt"><input type="checkbox" data-key="${c.key}" ${draft.includes(c.key) ? 'checked' : ''} />${propertyIconHtml(ownKind(c.key))}<span>${c.label}</span></label>`)
            .join('')}</div></section>`
        : '') ||
      '<p class="muted">Ninguna propiedad coincide con la búsqueda.</p>';

    $('col-count').textContent = String(draft.length);
    $('col-freeze').checked = draftFrozen;
    $('col-selected').innerHTML = draft
      .map(
        (k, i) => `
        <li class="colsel${i === 0 && draftFrozen ? ' is-frozen' : ''}" draggable="true" data-key="${k}">
          <span class="colsel__grip" aria-hidden="true">⋮⋮</span>
          <span class="colsel__label">${labelOf(k)}${i === 0 && draftFrozen ? ' <span class="muted">· fija</span>' : ''}</span>
          <span class="colsel__btns">
            <button type="button" data-move="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>▲</button>
            <button type="button" data-move="1" aria-label="Bajar" ${i === draft.length - 1 ? 'disabled' : ''}>▼</button>
            <button type="button" data-remove aria-label="Quitar" ${draft.length === 1 ? 'disabled' : ''}>×</button>
          </span>
        </li>`,
      )
      .join('');
  }

  $('col-search').addEventListener('input', (e) => {
    colQuery = e.target.value.trim();
    renderColumnEditor();
  });
  $('col-groups').addEventListener('click', (e) => {
    const head = e.target.closest('[data-group]');
    if (head) {
      const t = head.dataset.group;
      if (openGroups.has(t)) openGroups.delete(t);
      else openGroups.add(t);
      renderColumnEditor();
    }
  });
  $('col-groups').addEventListener('change', (e) => {
    const cb = e.target.closest('input[data-key]');
    if (!cb) return;
    const k = cb.dataset.key;
    if (cb.checked && !draft.includes(k)) draft.push(k);
    if (!cb.checked) {
      if (draft.length === 1) {
        toast('Debe quedar al menos una columna');
      } else {
        draft = draft.filter((x) => x !== k);
      }
    }
    renderColumnEditor();
  });
  $('col-freeze').addEventListener('change', (e) => {
    draftFrozen = e.target.checked;
    renderColumnEditor();
  });
  $('col-selected').addEventListener('click', (e) => {
    const li = e.target.closest('.colsel');
    if (!li) return;
    const k = li.dataset.key;
    const i = draft.indexOf(k);
    const mv = e.target.closest('[data-move]');
    if (mv) {
      const j = i + Number(mv.dataset.move);
      if (j < 0 || j >= draft.length) return;
      [draft[i], draft[j]] = [draft[j], draft[i]];
      renderColumnEditor();
    } else if (e.target.closest('[data-remove]') && draft.length > 1) {
      draft.splice(i, 1);
      renderColumnEditor();
    }
  });
  let dragKey = null;
  $('col-selected').addEventListener('dragstart', (e) => {
    const li = e.target.closest('.colsel');
    if (!li) return;
    dragKey = li.dataset.key;
    li.classList.add('is-dragging');
  });
  $('col-selected').addEventListener('dragover', (e) => {
    const li = e.target.closest('.colsel');
    if (!li || !dragKey || li.dataset.key === dragKey) return;
    e.preventDefault();
    const from = draft.indexOf(dragKey);
    const to = draft.indexOf(li.dataset.key);
    draft.splice(from, 1);
    draft.splice(to, 0, dragKey);
    renderColumnEditor();
    $('col-selected').querySelector(`[data-key="${dragKey}"]`)?.classList.add('is-dragging');
  });
  $('col-selected').addEventListener('dragend', () => {
    dragKey = null;
    renderColumnEditor();
  });
  function openColumnEditor() {
    draft = state.columns.slice();
    draftFrozen = state.frozen;
    colQuery = '';
    $('col-search').value = '';
    if (groups[0]) openGroups.add(groups[0].title);
    renderColumnEditor();
    openDrawer('columns-drawer');
  }
  $('columns-apply').addEventListener('click', () => {
    pushLayout();
    state.columns = draft.slice();
    setFrozenCount(draftFrozen ? Math.max(1, state.frozenCount) : 0);
    const v = viewById(state.viewId);
    if (v && v.standard) setPrefs(cfg.type, { columns: state.columns });
    closeDrawer('columns-drawer');
    render();
    toast(`${state.columns.length} columnas aplicadas`);
  });
  $('columns-reset').addEventListener('click', () => {
    draft = defaultColumns.slice();
    draftFrozen = true;
    renderColumnEditor();
  });

  // ---------- advanced filters (shared editor: filter-editor.js) ----------
  const ownValueOptions = (key) => {
    const p = props[key];
    // «pipeline» resolves to the account's real pipelines in filter-editor.js (never the catalog's static list).
    if (key !== 'pipeline' && p && Array.isArray(p.options) && p.options.length && ['enum', 'user', 'bool'].includes(p.kind)) return p.choices || p.options.map((o) => (Array.isArray(o) ? [o[1], o[1]] : [o, o]));
    const f = cfg.filters.find((x) => x.key === key);
    if (f && f.options) return f.options.map(([, l]) => [l, l]);
    return null;
  };
  // The editor works on the advanced block; the "Asociación" section keeps its own conditions (section: 'assoc').
  const advEditor = createFilterEditor({
    type: cfg.type,
    container: $('adv-groups'),
    summary: $('adv-summary'),
    get: () => state.advanced.filter((c) => c.section !== 'assoc'),
    set: (c) => { state.advanced = [...state.advanced.filter((x) => x.section === 'assoc'), ...c]; },
    ownValueOptions,
    fallbackKind: (key) => ownKind(key),
    extraProperties: cfg.columns.filter((c) => !props[c.key]).map((c) => [c.key, c.label]),
    singular: SINGULAR[cfg.type] || cfg.singular || cfg.title,
  });
  // ---------- "Todos los filtros": the association section and the add-filter popover ----------
  const assocChoices = associationsFor(cfg.type);
  function renderAssocRows() {
    const box = $('allf-assoc-rows');
    if (!box) return;
    const rows = state.advanced.filter((c) => c.section === 'assoc');
    box.innerHTML = rows.length
      ? rows.map((c) => {
        const i = state.advanced.indexOf(c);
        const mode = c.op === 'filled' ? 'any' : 'name';
        return `<div class="allf__assoc" data-i="${i}">
          <select data-ak="assoc" aria-label="Objeto asociado">${assocChoices.map((a) => `<option value="${a.key}" ${c.assoc === a.key ? 'selected' : ''}>${esc(a.label)}</option>`).join('')}</select>
          <select data-ak="mode" aria-label="Condición"><option value="any" ${mode === 'any' ? 'selected' : ''}>está asociado a cualquiera</option><option value="name" ${mode === 'name' ? 'selected' : ''}>está asociado a registros cuyo nombre contiene</option></select>
          <button class="icon-btn" type="button" data-ak="rm" aria-label="Quitar filtro de asociación">×</button>
          <input class="allf__assoc-value" data-ak="value" type="text" value="${esc(Array.isArray(c.value) ? c.value.join('; ') : c.value)}" placeholder="Nombre del registro asociado…" aria-label="Nombre" ${mode === 'name' ? '' : 'hidden'} />
        </div>`;
      }).join('')
      : '<p class="muted allf__none">Sin filtros de asociación.</p>';
  }
  // "+ Agregar filtro": the same property selector as the condition rows (.psel, property-select.js) hanging
  // under the button; its hidden <select> lists every property of the object with its kind, and the chosen
  // property becomes a condition of the last group (filters stack with Y).
  const propSel = $('allf-prop');
  propSel.innerHTML = `<option value="">Propiedad…</option>${propertyGroups(cfg.type).map((g) => `<optgroup label="${esc(g.title)}">${g.items.map(([k, l]) => `<option value="${esc(k)}" data-kind="${esc(ownKind(k))}">${esc(l)}</option>`).join('')}</optgroup>`).join('')}`;
  enhancePropertySelect(propSel, { trigger: $('allf-add'), wrap: propSel.closest('.allf__addwrap') });
  propSel.addEventListener('change', () => { const key = propSel.value; if (!key) return; propSel.value = ''; addFilterFor(key); });
  function addFilterFor(key) {
    const own = state.advanced.filter((c) => c.section !== 'assoc');
    const target = own.length ? Math.max(...own.map((c) => Number(c.group) || 0)) : 0;
    const cond = { ...newCondition(target), key, op: opsFor(ownGroup(key))[0][0] };
    const blank = state.advanced.findIndex((c) => c.section !== 'assoc' && !c.key && (Number(c.group) || 0) === target);
    if (blank >= 0) state.advanced[blank] = cond; else state.advanced.push(cond);
    renderAdvRows();
    const row = [...$('adv-groups').querySelectorAll('.advc')].pop();
    row?.querySelector('[data-k="op"]')?.focus();
  }
  const renderAdvRows = () => { advEditor.render(); renderAssocRows(); };
  $('adv-drawer').addEventListener('click', (e) => {
    const b = e.target.closest('[data-allf]');
    if (b) {
      e.preventDefault();
      // data-allf="add" opens its own selector (property-select.js)
      if (b.dataset.allf === 'add-assoc') {
        if (!assocChoices.length) { toast('Este objeto no tiene asociaciones que filtrar'); return; }
        state.advanced.push({ ...newCondition(0), assoc: assocChoices[0].key, key: 'name', op: 'filled', section: 'assoc' });
        renderAssocRows();
      }
      return;
    }
    const rm = e.target.closest('[data-ak="rm"]');
    if (rm) { state.advanced.splice(Number(rm.closest('.allf__assoc').dataset.i), 1); renderAssocRows(); return; }
  });
  $('adv-drawer').addEventListener('input', (e) => {
    const row = e.target.closest('.allf__assoc');
    if (!row || !e.target.dataset.ak) return;
    const c = state.advanced[Number(row.dataset.i)];
    if (!c) return;
    const k = e.target.dataset.ak;
    if (k === 'assoc') c.assoc = e.target.value;
    else if (k === 'mode') { c.op = e.target.value === 'any' ? 'filled' : 'contains'; renderAssocRows(); }
    else if (k === 'value') c.value = e.target.value;
  });
  $('adv-add-group').addEventListener('click', () => advEditor.addGroup());
  $('adv-apply').addEventListener('click', () => {
    state.page = 1;
    closeDrawer('adv-drawer');
    render();
  });
  $('adv-clear').addEventListener('click', () => {
    state.advanced = [];
    state.filters = {};
    state.page = 1;
    renderAdvRows();
    render();
  });

  // ---------- pipeline selector + summary strip events ----------
  if (cfg.pipeline) {
    const menu = $('pipeline-menu');
    menu.addEventListener('click', (e) => {
      const it = e.target.closest('[data-pipeline]');
      if (it) {
        state.pipeline = it.dataset.pipeline;
        setPrefs(cfg.type, { pipeline: state.pipeline });
        state.page = 1;
        pipelineQuery = '';
        $('pipeline-q').value = '';
        closeMenus();
        render();
        return;
      }
      if (e.target.closest('.pmenu__search')) e.stopPropagation();
    });
    $('pipeline-q').addEventListener('input', (e) => {
      pipelineQuery = e.target.value;
      renderPipeline();
    });
    $('pipeline-pill').addEventListener('click', () => {
      setTimeout(() => { if (menu.closest('.menu').classList.contains('is-open')) $('pipeline-q').focus(); }, 0);
    });
  }
  // The strip's columns follow the real width of its track (window, side panel or preview panel changing).
  if (cfg.summary && typeof ResizeObserver !== 'undefined') new ResizeObserver(() => layoutKpis()).observe($('kpis-track'));
  // Opens the create drawer with the current pipeline (and any extra values) already filled in.
  function openCreate(prefill) {
    pendingCreate = { ...(cfg.pipeline && state.pipeline ? { [cfg.pipeline.key]: state.pipeline } : {}), ...(prefill || {}) };
    if (!Object.keys(pendingCreate).length) pendingCreate = null;
    const form = $('create-form');
    // «Personaliza el formulario Crear …» (src/create-form-fields.js): campos ocultos y propiedades agregadas.
    if (CREATE_FORMS[cfg.type]) { const extra = form.querySelector('[data-create-extra]'); applyCreateFields(cfg.type, form, extra, customFieldHtml); enhanceOwnerSelects(extra); }
    Object.entries(pendingCreate || {}).forEach(([k, v]) => { const field = form.elements[k]; if (field) field.value = v; });
    refreshOwnerSelects(form);
    openDrawer('create-drawer');
  }
  // A page may bring its own create panel (contacts: the original's slide-over); the generic drawer otherwise.
  const createEntry = (prefill) => (cfg.openCreate ? cfg.openCreate(prefill) : openCreate(prefill));
  // The topbar «+» opens this list's own create panel (src/shell.js quickCreate).
  registerQuickCreate(cfg.type, () => createEntry());

  // ---------- bulk actions (the original's bar over the table) ----------
  // Properties a bulk edit may set: editable catalogue properties with the list's own option lists.
  function bulkEditProps() {
    const skip = new Set(['name', 'email', 'first', 'last', 'created', 'hs_object_id', 'hs_import_ids', 'domain', 'hs_additional_emails', 'hs_additional_domains', ...(cfg.readOnly || [])]);
    const kinds = new Set(['text', 'enum', 'user', 'phone', 'number', 'priority', 'status', 'stage', 'url', 'bool', 'currency']);
    const out = [];
    Object.keys(cfg.editors || {}).forEach((key) => { if (!skip.has(key) && !isSystem(key)) out.push({ key, label: (props[key] && props[key].label) || (cfg.columns.find((c) => c.key === key) || { label: key }).label, kind: 'enum', options: cfg.editors[key] }); });
    Object.values(props).forEach((p) => {
      if (skip.has(p.key) || out.some((x) => x.key === p.key) || !kinds.has(p.kind) || p.system || isSystem(p.key)) return;
      const options = p.choices && p.choices.length ? p.choices : Array.isArray(p.options) && p.options.length ? p.options.map((o) => (Array.isArray(o) ? [o[0], o[1]] : [o, o])) : p.kind === 'bool' ? [['Sí', 'Sí'], ['No', 'No']] : null;
      out.push({ key: p.key, label: p.label, kind: p.kind, options });
    });
    return out;
  }
  // One small dialog for every bulk action: body fields, Aplicar / Cancelar; onOk may return false to keep it open.
  let bulkOnOk = null;
  let bulkOnChange = null;
  function bulkModal() {
    let m = $('bulk-modal');
    if (m) return m;
    m = document.createElement('div');
    m.className = 'bmodal';
    m.id = 'bulk-modal';
    m.setAttribute('aria-hidden', 'true');
    m.innerHTML = `<div class="bmodal__scrim" data-bm="close"></div>
      <div class="bmodal__panel" role="dialog" aria-modal="true" aria-labelledby="bulk-modal-title">
        <div class="bmodal__head"><h3 id="bulk-modal-title"></h3><button class="bmodal__close" type="button" data-bm="close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <form class="bmodal__body" id="bulk-form" novalidate></form>
        <div class="bmodal__foot"><button class="btn btn--primary" type="submit" form="bulk-form" id="bulk-ok">Aplicar</button><button class="btn btn--ghost" type="button" data-bm="close">Cancelar</button></div>
      </div>`;
    root.appendChild(m);
    const close = () => { m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); bulkOnOk = null; bulkOnChange = null; };
    m.addEventListener('click', (e) => { if (e.target.closest('[data-bm="close"]')) { e.preventDefault(); close(); } });
    m.querySelector('#bulk-form').addEventListener('change', (e) => { if (e.target.dataset.bm && bulkOnChange) bulkOnChange(m.querySelector('#bulk-form')); });
    m.querySelector('#bulk-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const button = m.querySelector('#bulk-ok');
      if (button.disabled) return;
      button.disabled = true;
      try {
        const d = Object.fromEntries(new FormData(e.target).entries());
        const keep = bulkOnOk ? (await bulkOnOk(d)) === false : false;
        if (!keep) close();
      } catch (error) { toast(error.message); } finally { button.disabled = false; }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.classList.contains('is-open')) close(); });
    return m;
  }
  // ---------- Acciones menu: duplicates, trash, format fixes ----------
  // One modal drawer shared by "Gestionar duplicados" and "Restaurar registros eliminados".
  function actionsDrawer() {
    let d = $('actions-drawer');
    if (d) return d;
    d = document.createElement('div');
    d.className = 'drawer drawer--modal';
    d.id = 'actions-drawer';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<div class="drawer__panel drawer__panel--modal">
        <div class="drawer__head drawer__head--light"><h2 id="actions-title"></h2><button class="drawer__close" type="button" data-close="actions-drawer" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <div class="actions-body" id="actions-body"></div>
        <div class="drawer__foot" id="actions-foot"></div>
      </div>`;
    root.appendChild(d);
    d.addEventListener('click', (e) => {
      // Created after the generic drawer wiring ran: «×», «Cerrar» and the scrim close it from here.
      if (e.target === d || e.target.closest('[data-close="actions-drawer"]')) { closeDrawer(d.id); return; }
      const merge = e.target.closest('[data-dupe-merge]');
      if (merge) {
        const gi = merge.dataset.dupeMerge;
        const section = d.querySelector(`[data-dupe-group="${gi}"]`);
        const keep = section.querySelector(`input[name="keep-${gi}"]:checked`);
        const ids = [...section.querySelectorAll('tbody tr[data-id]')].map((tr) => Number(tr.dataset.id));
        if (!keep) { toast('Elige el registro que quieres conservar'); return; }
        const result = mergeRecords(cfg.type, Number(keep.value), ids.filter((id) => id !== Number(keep.value)));
        if (!result) { toast('No se pudo fusionar'); return; }
        toast(`${result.merged} ${result.merged === 1 ? 'registro fusionado' : 'registros fusionados'} en "${result.kept.name}"${result.filled.length ? ` · ${result.filled.length} ${result.filled.length === 1 ? 'propiedad completada' : 'propiedades completadas'}` : ''}`);
        state.selected.clear();
        renderDupes();
        render();
        return;
      }
      const skip = e.target.closest('[data-dupe-skip]');
      if (skip) { const s = d.querySelector(`[data-dupe-group="${skip.dataset.dupeSkip}"]`); if (s) s.remove(); if (!d.querySelector('[data-dupe-group]')) $('actions-body').innerHTML = '<p class="muted">No quedan grupos por revisar.</p>'; return; }
      const one = e.target.closest('[data-trash-restore]');
      if (one) { const n = restoreRecords(cfg.type, [Number(one.dataset.trashRestore)]); toast(n ? 'Registro restaurado' : 'No se pudo restaurar'); renderTrash(); render(); return; }
      if (e.target.closest('[data-trash-restore-all]')) { const n = restoreRecords(cfg.type, trashedRecords(cfg.type).map((r) => r.id)); toast(`${n} ${n === 1 ? 'registro restaurado' : 'registros restaurados'}`); renderTrash(); render(); }
    });
    // Typing in the trash search filters its rows (name, e-mail/domain, owner) without re-drawing the field.
    d.addEventListener('input', (e) => { if (e.target.id === 'trash-q') { trashQuery = e.target.value; renderTrashList(); } });
    return d;
  }
  const keyCol = cfg.type === 'companies' ? ['Dominio', (r) => r.domain || ''] : ['Correo', (r) => r.email || ''];
  function renderDupes() {
    actionsDrawer();
    const groups = findDuplicateGroups(cfg.type, cfg.rows());
    $('actions-title').textContent = `Gestionar duplicados · ${groups.length} ${groups.length === 1 ? 'grupo' : 'grupos'}`;
    const why = (k) => ({ email: 'mismo correo', name: 'mismo nombre', domain: 'mismo dominio' }[k] || k);
    $('actions-body').innerHTML = groups.length
      ? `<p class="muted">Posibles duplicados por ${cfg.type === 'companies' ? 'dominio o nombre' : 'correo o nombre'}. En cada grupo elige el registro que se conserva: los demás se fusionan en él (rellenan sus propiedades vacías, sus asociaciones pasan a él) y van a la papelera.</p>${groups
        .map((g, gi) => {
          const keep = suggestedKeep(g.records);
          return `<section class="dupes__group" data-dupe-group="${gi}">
          <div class="dupes__head"><strong>${g.records.length} registros · ${esc(g.keys.map(why).join(' y '))}</strong></div>
          <table class="table dupes__table"><thead><tr><th>Conservar</th><th>Nombre</th><th>${keyCol[0]}</th><th>Teléfono</th><th>Propietario</th><th>Creado</th></tr></thead><tbody>
            ${g.records.map((r) => `<tr data-id="${r.id}"><td><input type="radio" name="keep-${gi}" value="${r.id}" ${Number(r.id) === Number(keep.id) ? 'checked' : ''} aria-label="Conservar ${esc(r.name)}" /></td><td><a href="./record/?id=${r.id}"${String(r.name || '').trim() ? '' : ' class="muted"'}>${esc(String(r.name || '').trim() ? r.name : EMPTY_NAME)}</a></td><td>${esc(keyCol[1](r))}</td><td>${esc(cfg.type === 'contacts' ? displayPhone(r.phone || '') : r.phone || '')}</td><td>${ownerHtml(r.owner)}</td><td>${esc(formatDate(r.created))}</td></tr>`).join('')}
          </tbody></table>
          <div class="dupes__actions"><button class="btn btn--primary btn--sm" type="button" data-dupe-merge="${gi}">Fusionar</button><button class="btn btn--ghost btn--sm" type="button" data-dupe-skip="${gi}">Omitir</button></div>
        </section>`;
        })
        .join('')}`
      : `<p class="muted">No se han encontrado posibles duplicados por ${cfg.type === 'companies' ? 'dominio ni por nombre' : 'correo ni por nombre'}.</p>`;
    $('actions-foot').innerHTML = '<button class="btn btn--ghost" type="button" data-close="actions-drawer">Cerrar</button>';
  }
  function openDupes() { renderDupes(); openDrawer('actions-drawer'); }
  // The trash has its own search box (name, e-mail/domain and owner) because the drawer is modal: with hundreds
  // of deleted records the top bar can't be used to find the one to restore. Only the table re-draws while typing.
  let trashQuery = '';
  const trashMatches = (r, q) => !q || [r.name, keyCol[1](r), r.owner].some((v) => String(v || '').toLowerCase().includes(q));
  function renderTrashList() {
    const box = $('trash-list');
    if (!box) return;
    const q = trashQuery.trim().toLowerCase();
    const rows = trashedRecords(cfg.type).filter((r) => trashMatches(r, q));
    box.innerHTML = rows.length
      ? `<table class="table trash__table"><thead><tr><th>Nombre</th><th>${keyCol[0]}</th><th>Propietario</th><th>Eliminado</th><th></th></tr></thead><tbody>
          ${rows.map((r) => `<tr data-id="${r.id}"><td>${esc(r.name)}</td><td>${esc(keyCol[1](r))}</td><td>${ownerHtml(r.owner)}</td><td>${r.deletedAt ? esc(formatDate(r.deletedAt)) : '<span class="muted">--</span>'}</td><td><button class="btn btn--ghost btn--sm" type="button" data-trash-restore="${r.id}">Restaurar</button></td></tr>`).join('')}
        </tbody></table>`
      : `<p class="muted trash__empty" role="status">Ningún registro eliminado coincide con «${esc(trashQuery.trim())}».</p>`;
  }
  function renderTrash() {
    actionsDrawer();
    const rows = trashedRecords(cfg.type);
    $('actions-title').textContent = `Restaurar registros eliminados · ${rows.length}`;
    $('actions-body').innerHTML = rows.length
      ? `<p class="muted">Los registros eliminados se guardan en la papelera${softDeletes(cfg.type) ? ' (con su fecha de eliminación en Supabase)' : ''}. Restaura los que necesites.</p>
        <div class="search search--sm trash__search"><span class="ico ico--search" aria-hidden="true"></span><input type="search" id="trash-q" value="${esc(trashQuery)}" placeholder="Buscar en eliminados" aria-label="Buscar en eliminados" autocomplete="off" /></div>
        <div id="trash-list"></div>`
      : '<p class="muted">La papelera está vacía.</p>';
    renderTrashList();
    $('actions-foot').innerHTML = `${rows.length ? '<button class="btn btn--primary" type="button" data-trash-restore-all>Restaurar todos</button>' : ''}<button class="btn btn--ghost" type="button" data-close="actions-drawer">Cerrar</button>`;
  }
  function openTrash() { trashQuery = ''; renderTrash(); openDrawer('actions-drawer'); }
  // "Corregir problemas de formato": names in title case and phones in a single format, for the selection.
  function fixFormat() {
    if (!state.selected.size) { toast('Selecciona primero en la tabla los registros que quieres corregir'); return; }
    const rows = cfg.rows().filter((r) => state.selected.has(Number(r.id)));
    const changes = rows.map((r) => ({ r, fixes: formatFixes(cfg.type, r) })).filter((x) => x.fixes.length);
    const all = changes.flatMap((x) => x.fixes);
    const names = all.filter((f) => !/phone/.test(f.key)).length;
    const phones = all.length - names;
    const sample = changes.flatMap((x) => x.fixes.map((f) => `<li><span class="muted">${esc(x.r.name)} · ${esc(f.label)}:</span> ${esc(String(f.from))} <span class="fix__arrow">→</span> <strong>${esc(String(f.to))}</strong></li>`)).slice(0, 8);
    bulkDialog({
      title: 'Corregir problemas de formato',
      body: all.length
        ? `<p>De ${rows.length} ${rows.length === 1 ? bulkNoun.singular : bulkNoun.plural} ${bulkWord(rows.length, 'seleccionad')}, ${changes.length} ${changes.length === 1 ? 'tiene' : 'tienen'} algo que corregir: <strong>${names}</strong> ${names === 1 ? 'nombre' : 'nombres'} (mayúsculas y minúsculas) y <strong>${phones}</strong> ${phones === 1 ? 'teléfono' : 'teléfonos'} (formato internacional).</p><ul class="fixlist">${sample.join('')}${all.length > sample.length ? `<li class="muted">… y ${all.length - sample.length} más</li>` : ''}</ul>`
        : `<p>Los ${rows.length} ${bulkWord(rows.length, 'seleccionad')} ya tienen los nombres y teléfonos bien formateados.</p>`,
      okLabel: all.length ? 'Corregir' : 'Cerrar',
      onOk: () => {
        if (!all.length) return;
        changes.forEach(({ r, fixes }) => fixes.forEach((f) => setField(cfg.type, r.id, f.key, f.to)));
        toast(`${all.length} ${all.length === 1 ? 'corrección aplicada' : 'correcciones aplicadas'} en ${changes.length} ${changes.length === 1 ? bulkNoun.singular : bulkNoun.plural}`);
        render();
      },
    });
  }
  // «Exportar» as in the original: file name, format and which properties, before any download.
  function openExportDialog(selectionOnly) {
    // A board that pages from the database only holds the visible cards: bring everything first, then open.
    if (boardServer()) {
      boardFullLoaded = true;
      ensureFull().then((loaded) => { if (loaded) openExportDialog(selectionOnly); });
      return;
    }
    const list = filtered().filter((r) => !selectionOnly || state.selected.has(Number(r.id)));
    const viewCols = visibleColumns();
    const allCols = exportColumns(cfg.type, viewCols, 'all');
    const n = list.length;
    bulkDialog({
      title: selectionOnly ? `Exportar ${bulkN(n)}` : 'Exportar vista',
      body: `
        <label class="field"><span>Nombre del archivo</span><input name="name" type="text" value="${esc(defaultExportName(cfg.title))}" maxlength="120" autocomplete="off" /></label>
        <fieldset class="export__group"><legend>Formato de archivo</legend>${EXPORT_FORMATS.map(([k, l], i) => `<label class="ocheck ocheck--sm"><input type="radio" name="format" value="${k}" ${i === 0 ? 'checked' : ''} /><span>${l}</span></label>`).join('')}</fieldset>
        <fieldset class="export__group"><legend>Propiedades</legend>
          <label class="ocheck ocheck--sm"><input type="radio" name="scope" value="view" checked /><span>Solo las propiedades de la vista actual (${viewCols.length})</span></label>
          <label class="ocheck ocheck--sm"><input type="radio" name="scope" value="all" /><span>Todas las propiedades del objeto (${allCols.length})</span></label>
        </fieldset>
        <p class="muted">${n} registro(s) ${selectionOnly ? 'seleccionado(s)' : 'de la vista'} con sus filtros.</p>`,
      okLabel: 'Exportar',
      onOk: async (d) => {
        const format = d.format === 'xlsx' ? 'xlsx' : 'csv';
        const columns = exportColumns(cfg.type, viewCols, d.scope === 'all' ? 'all' : 'view');
        try {
          const out = await buildExport({ rows: list, columns, type: cfg.type, format, name: d.name || defaultExportName(cfg.title), sheet: cfg.title });
          downloadBlob(out.filename, out.blob);
          toast(`${n} registro(s) exportados a ${format.toUpperCase()}`);
        } catch (e) { toast(`No se pudo exportar: ${e.message || e}`); return false; }
        return true;
      },
    });
  }
  function bulkDialog({ title, body, okLabel = 'Aplicar', danger = false, onOk, onChange }) {
    const m = bulkModal();
    m.querySelector('#bulk-modal-title').textContent = title;
    m.querySelector('#bulk-form').innerHTML = body;
    enhanceOwnerSelects(m.querySelector('#bulk-form'));
    const ok = m.querySelector('#bulk-ok');
    ok.textContent = okLabel;
    ok.className = `btn ${danger ? 'btn--danger' : 'btn--primary'}`;
    bulkOnOk = onOk;
    bulkOnChange = onChange || null;
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    setTimeout(() => [...m.querySelectorAll('#bulk-form input, #bulk-form select, #bulk-form .osel__btn')].find((x) => !x.closest('.osel') || x.classList.contains('osel__btn'))?.focus(), 0);
  }

  // ---------- create ----------
  let creating = false;
  $('create-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (creating) return;
    creating = true;
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (pendingCreate) Object.entries(pendingCreate).forEach(([k, v]) => { if (!data[k]) data[k] = v; });
    pendingCreate = null;
    try { await validatePropertyValues(cfg.type, data); } catch (error) { creating = false; toast(error.message); return; }
    let rec;
    try { rec = await addRecord(cfg.type, cfg.normalize ? cfg.normalize(data) : data, { waitForSave: !!cfg.waitForCreateSave }); }
    catch (error) { toast(`No se pudo crear: ${error.message || error}`); return; }
    finally { creating = false; }
    e.target.reset();
    closeDrawer('create-drawer');
    activateView(stdId(cfg.views[0].key));
    toast(`${cfg.singular} creado`, recordToastAction(cfg.type, rec.id));
    if (cfg.afterCreate) cfg.afterCreate(rec);
  });

  // ---------- events ----------
  $('views-bar').addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-tab]');
    if (closeBtn) {
      closeTab(closeBtn.dataset.closeTab);
      return;
    }
    const open = e.target.closest('[data-open-view]');
    if (open) {
      closeMenus();
      activateView(open.dataset.openView);
      return;
    }
    const moreView = e.target.closest('[data-more-view]');
    if (moreView) { closeMenus(); activateView(moreView.dataset.moreView); return; } // a folded tab, from «Más ▾»
    const tab = e.target.closest('button.views__tab[data-view]');
    if (tab && tab.dataset.view !== state.viewId) {
      if (isDirty() && !window.confirm('Tienes cambios sin guardar en esta vista. ¿Cambiar de vista y descartarlos?')) return;
      activateView(tab.dataset.view);
    }
  });
  // drag to reorder tabs
  let dragTab = null;
  $('views-bar').addEventListener('dragstart', (e) => {
    const w = e.target.closest('.views__tabwrap');
    if (!w) return;
    dragTab = w.dataset.view;
  });
  $('views-bar').addEventListener('dragover', (e) => {
    const w = e.target.closest('.views__tabwrap');
    if (!w || !dragTab || w.dataset.view === dragTab) return;
    e.preventDefault();
  });
  $('views-bar').addEventListener('drop', (e) => {
    const w = e.target.closest('.views__tabwrap');
    if (!w || !dragTab) return;
    const from = store.open.indexOf(dragTab);
    const to = store.open.indexOf(w.dataset.view);
    store.open.splice(from, 1);
    store.open.splice(to, 0, dragTab);
    dragTab = null;
    persist();
    render();
  });
  $('allviews-drawer').addEventListener('click', (e) => {
    const open = e.target.closest('[data-open-view]');
    if (!open) return;
    e.preventDefault();
    closeMenus();
    closeDrawer('allviews-drawer');
    activateView(open.dataset.openView);
  });
  $('filter-bar').addEventListener('click', (e) => {
    const clear = e.target.closest('[data-filter-clear]');
    if (clear) { delete state.filters[clear.dataset.filterClear]; state.page = 1; render(); return; }
    const item = e.target.closest('.menu__item[data-filter]');
    if (!item) return;
    state.filters[item.dataset.filter] = item.dataset.value;
    state.page = 1;
    closeMenus();
    render();
  });
  $('row-search').addEventListener('input', (e) => {
    state.q = e.target.value.trim();
    state.page = 1;
    render();
  });
  headRow.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sort]');
    if (!b) return;
    if (suppressSortClick) return;
    const key = b.dataset.sort;
    if (state.sort.key === key) state.sort.dir *= -1;
    else state.sort = { key, dir: 1 };
    state.page = 1; // a new order starts from the first page
    render();
  });
  headRow.addEventListener('change', (e) => {
    if (e.target.id !== 'check-all') return;
    tbody.querySelectorAll('.row-check').forEach((cb) => {
      const id = Number(cb.dataset.id);
      if (e.target.checked) state.selected.add(id);
      else state.selected.delete(id);
    });
    render();
  });
  tbody.addEventListener('change', (e) => {
    const cb = e.target.closest('.row-check');
    if (!cb) return;
    const id = Number(cb.dataset.id);
    if (cb.checked) state.selected.add(id);
    else state.selected.delete(id);
    render();
  });
  $('sort-menu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sort]');
    if (!b) return;
    const key = b.dataset.sort;
    if (state.sort.key === key) state.sort.dir *= -1;
    else state.sort = { key, dir: 1 };
    state.page = 1;
    closeMenus();
    render();
  });
  tbody.addEventListener('click', (e) => {
    const pv = e.target.closest('[data-preview]');
    if (pv) {
      e.preventDefault();
      openPreview(pv.dataset.preview);
      return;
    }
    if (!e.target.closest('a, input, button, select')) {
      const td = e.target.closest('td.cell--editable');
      if (td && isOwnerKey(td.dataset.key)) openOwnerCell(td);
      else if (td) openCellEditor(td);
    }
  });
  // Propietario inline (asked by the user, 4-dic-2026): the cell itself becomes the owner selector (.osel with
  // border, DESIGN.md «Selector de propietario») with its menu open under the cell; picking a person saves at once
  // (setField + activity in the record's timeline) and the row repaints; Esc or a click outside cancels without
  // saving. Every other property keeps the generic cell editor (.cellpop).
  let ownerCell = null; // { td, id, key, from }
  function isOwnerKey(key) { return key === 'owner' || Boolean(props[key] && props[key].kind === 'user'); }
  function placeOwnerMenu() {
    if (!ownerCell) return;
    const btn = ownerCell.td.querySelector('.osel__btn');
    const panel = ownerCell.td.querySelector('.osel__panel');
    if (!btn || !panel) return;
    const r = btn.getBoundingClientRect();
    panel.style.top = `${Math.round(r.bottom + 4)}px`;
    panel.style.left = `${Math.round(r.left)}px`;
  }
  function cancelOwnerCell() {
    if (!ownerCell) return;
    if (ownerCell.release) ownerCell.release();
    ownerCell = null;
    render();
  }
  async function saveOwnerCell(value) {
    if (!ownerCell) return;
    const { id, key, from } = ownerCell;
    if (String(value) === String(from ?? '')) { cancelOwnerCell(); return; }
    try { await validatePropertyValues(cfg.type, { [key]: value }, { id }); } catch (e) { toast(e.message); cancelOwnerCell(); return; }
    if (!ownerCell || ownerCell.id !== id) return;
    try { setField(cfg.type, id, key, value); } catch (e) { toast(e.message || String(e)); cancelOwnerCell(); return; }
    addHistoryEntry(cfg.type, id, key, from, value, labelOf(key));
    if (ownerCell.release) ownerCell.release();
    ownerCell = null;
    render();
    toast(`"${labelOf(key)}" actualizado`);
  }
  function openOwnerCell(td) {
    if (ownerCell) cancelOwnerCell();
    closeCellEditor();
    const key = td.dataset.key;
    const r = recordById(td.dataset.id);
    if (!r) return;
    const ek = editorKind(key);
    const v = r[key] ?? '';
    td.classList.add('is-editing');
    td.innerHTML = `<select data-owner-select class="cell-osel" aria-label="${esc(labelOf(key))}"><option value="">--</option>${(ek.options || []).map(([val, l]) => `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    enhanceOwnerSelects(td);
    const wrap = td.querySelector('.osel');
    const sel = td.querySelector('select');
    if (!wrap || !sel) { render(); return; }
    wrap.classList.add('osel--cell');
    ownerCell = { td, id: Number(r.id), key, from: v };
    sel.addEventListener('change', () => saveOwnerCell(sel.value));
    // The same person chosen again: nothing to save, the cell goes back to rest.
    wrap.addEventListener('click', (e) => { const o = e.target.closest('.osel__opt'); if (o && String(o.dataset.value) === String(sel.value)) setTimeout(cancelOwnerCell, 0); });
    td.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); cancelOwnerCell(); } });
    // The menu opens at once — after the click that opened the cell has finished bubbling (the selector's own
    // outside-click handler would close it otherwise).
    // The fixed menu follows its field on every scroll (page or table) and resize, and closes if the cell leaves the
    // view (src/fixed-anchor.js; user, 11-dic-2026).
    setTimeout(() => {
      if (!(ownerCell && ownerCell.td === td && wrap.isConnected)) return;
      wrap.querySelector('.osel__btn').click();
      ownerCell.release = anchorFixedPanel({ anchor: wrap.querySelector('.osel__btn'), within: $('table-wrap'), place: placeOwnerMenu, close: cancelOwnerCell });
    }, 0);
  }
  document.addEventListener('click', (e) => { if (ownerCell && e.target.isConnected && !ownerCell.td.contains(e.target)) cancelOwnerCell(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && !document.activeElement.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) {
      e.preventDefault();
      $('row-search').focus();
    }
    // Escape closes the panel unless a field is being edited there (the panel's own handler cancels it).
    if (e.key === 'Escape' && state.previewId && !$('pv-props').querySelector('.props__form')) closePreview();
  });

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    e.preventDefault();
    let a = el.dataset.action;
    closeMenus();
    // "Editar propiedades en lote" from the Acciones menu works on the selected rows.
    if (a === 'bulk-edit-menu') {
      if (!state.selected.size) { toast('Selecciona primero en la tabla los registros que quieres editar'); return; }
      a = 'bulk-edit';
    }
    if (a === 'create') createEntry();
    else if (a === 'dupes') ensureFull().then(openDupes);
    else if (a === 'trash') ensureTrash(cfg.type).catch((e) => console.error('[lista] papelera', e)).then(openTrash);
    else if (a === 'fix-format') ensureFull().then(fixFormat);
    else if (a === 'columns') openColumnEditor();
    else if (a === 'advanced') { renderAdvRows(); openDrawer('adv-drawer'); }
    else if (a === 'import') { location.href = `../data/?from=${cfg.type}`; } // imports live in Gestión de datos › Integración de datos, as in the original
    else if (a === 'export' || a === 'bulk-export') {
      // Exports cover the whole view: with server-side paging the full table is loaded first. Then the dialog
      // (name, CSV / XLSX, view columns or every property) decides what is written; cancelling downloads nothing.
      (a === 'export' ? ensureFull() : Promise.resolve(false)).then(() => openExportDialog(a === 'bulk-export'));
    } else if (a === 'delete') {
      const n = state.selected.size;
      bulkDialog({
        title: `Eliminar ${bulkN(n)}`,
        body: `<p>Se eliminará${n === 1 ? '' : 'n'} <strong>${n}</strong> ${n === 1 ? bulkNoun.singular : bulkNoun.plural} ${bulkWord(n, 'seleccionad')}. Podrás restaurar los registros desde «Más opciones» › Restaurar registros eliminados.</p>`,
        okLabel: `Eliminar ${bulkN(n)}`,
        danger: true,
        onOk: () => {
          deleteRecords(cfg.type, [...state.selected]);
          toast(`${bulkN(n)} ${bulkWord(n, 'eliminad')}. Puedes restaurar los registros desde «Más opciones» › Restaurar registros eliminados.`);
          state.selected.clear();
          render();
        },
      });
    } else if (a === 'bulk-clear') {
      state.selected.clear();
      render();
    } else if (a === 'bulk-select-view') {
      filtered().forEach((r) => state.selected.add(Number(r.id)));
      render();
    } else if (a === 'bulk-assign') {
      const n = state.selected.size;
      const owners = (cfg.editors && cfg.editors.owner) || OWNERS.map((o) => [o, o]);
      bulkDialog({
        title: `Asignar ${n} ${n === 1 ? bulkNoun.singular : bulkNoun.plural}`,
        body: `<label class="field"><span>Propietario</span><select name="owner">${owners.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label><p class="muted">Se cambia el propietario de los ${n === 1 ? bulkNoun.singular : bulkNoun.plural} seleccionados.</p>`,
        okLabel: 'Asignar',
        onOk: (d) => {
          state.selected.forEach((id) => setField(cfg.type, id, 'owner', d.owner));
          toast(`${bulkN(n)} ${bulkWord(n, 'asignad')} a ${d.owner}`);
          state.selected.clear();
          render();
        },
      });
    } else if (a === 'bulk-edit') {
      const n = state.selected.size;
      const choices = bulkEditProps();
      const valueField = (key) => {
        const p = choices.find((x) => x.key === key) || choices[0];
        if (!p) return '';
        return p.options
          ? `<label class="field" id="bulk-value-wrap"><span>Nuevo valor</span><select name="value">${p.options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>`
          : `<label class="field" id="bulk-value-wrap"><span>Nuevo valor</span><input name="value" type="${p.kind === 'number' ? 'number' : 'text'}" autocomplete="off" /></label>`;
      };
      bulkDialog({
        title: `Editar ${n} ${n === 1 ? bulkNoun.singular : bulkNoun.plural}`,
        body: `<label class="field"><span>Propiedad</span><select name="key" data-bm="prop">${choices.map((p) => `<option value="${esc(p.key)}">${esc(p.label)}</option>`).join('')}</select></label>${valueField(choices[0] && choices[0].key)}<p class="muted">El valor se aplica a todos los ${n === 1 ? bulkNoun.singular : bulkNoun.plural} seleccionados.</p>`,
        okLabel: 'Actualizar',
        onChange: (form) => { const wrap = form.querySelector('#bulk-value-wrap'); if (wrap) wrap.outerHTML = valueField(form.elements.key.value); },
        onOk: async (d) => {
          const p = choices.find((x) => x.key === d.key);
          if (!p) return false;
          const n = state.selected.size;
          const value = p.kind === 'number' ? Number(d.value) : d.value;
          if (props[p.key]?.unique && n > 1 && String(value).trim()) throw new Error(`${p.label}: un valor único no se puede asignar a varios registros.`);
          for (const id of state.selected) await validatePropertyValues(cfg.type, { [p.key]: value }, { id });
          // Manual de pipelines: «Cuando hay reglas activas, no se permite editar en bloque el pipeline/etapa de los
          // registros de ese pipeline». Hecho por Orlando Genaro Flores (15-dic-2026).
          if ((cfg.type === 'deals' || cfg.type === 'tickets') && ['pipeline', 'stage', 'status'].includes(p.key)) {
            const ruled = [...new Set([...state.selected].map((id) => recordById(id)?.pipeline).filter((name) => pipelineHasRules(cfg.type, name)))];
            if (ruled.length) throw new Error(`${ruled.length === 1 ? `El pipeline «${ruled[0]}» tiene` : `Los pipelines ${ruled.map((x) => `«${x}»`).join(', ')} tienen`} reglas activas: no se permite editar en bloque el pipeline ni ${cfg.type === 'deals' ? 'la etapa' : 'el estado'}. Cámbialo registro por registro.`);
          }
          let completed = 0;
          for (const id of [...state.selected]) {
            if (cfg.type === 'deals' && p.key === 'stage') {
              if (!await changeDealStage(recordById(id), value)) {
                if (completed) toast(`Etapa actualizada en ${completed} de ${n} negocios. Los pendientes siguen seleccionados.`);
                render();
                return false;
              }
              // A cancelled or blocked later move must not hide earlier successes.
              state.selected.delete(id);
            } else if (cfg.type === 'tickets' && p.key === 'status') {
              // required properties of the status may refuse a ticket: the earlier ones stay done
              try { changeTicketStatus(recordById(id), value); } catch (e) {
                toast(`${completed ? `Estado actualizado en ${completed} de ${n} tickets. ` : ''}${recordById(id)?.name || 'Ticket'}: ${e.message || e}`);
                render();
                return false;
              }
              state.selected.delete(id);
            } else setField(cfg.type, id, p.key, value);
            completed++;
          }
          toast(`"${p.label}" actualizada en ${n} ${n === 1 ? bulkNoun.singular : bulkNoun.plural}`);
          state.selected.clear();
          render();
          return true;
        },
      });
    } else if (a === 'bulk-tasks') {
      const n = state.selected.size;
      const due = new Date(TODAY.getTime() + 3 * 86400000).toISOString().slice(0, 10);
      bulkDialog({
        title: `Crear ${n} ${n === 1 ? 'tarea' : 'tareas'}`,
        body: `<label class="field"><span>Título</span><input name="title" type="text" value="Seguimiento" required /></label>
          <label class="field"><span>Tipo de tarea</span><select name="type">${TASK_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></label>
          <label class="field"><span>Fecha de vencimiento</span><input name="due" type="date" value="${due}" /></label>
          <label class="field"><span>Asignada a</span><select name="owner">${OWNERS.map((o) => `<option>${esc(o)}</option>`).join('')}</select></label>
          <p class="muted">Se crea una tarea por cada ${bulkNoun.singular} seleccionado, asociada a él.</p>`,
        okLabel: 'Crear tareas',
        onOk: (d) => {
          const rows = cfg.rows().filter((r) => state.selected.has(Number(r.id)));
          // One task per record, tied to it through the key of its own object (contactId / companyId / dealId /
          // ticketId + assoc_<kind>), logged on the record's timeline as the task form does.
          rows.forEach((r) => {
            const task = addRecord('tasks', { name: `${d.title.trim() || 'Seguimiento'}: ${r.name}`, type: d.type, due: d.due ? new Date(`${d.due}T09:00`).toISOString() : TODAY.toISOString(), priority: 'medium', status: 'todo', owner: d.owner, lastActivity: TODAY.toISOString(), ...taskAssociationFields(cfg.type, r) });
            try { logTaskAssociations(task); } catch (e) { console.error('[tareas masivas] asociación', e); }
          });
          toast(`${rows.length} ${rows.length === 1 ? 'tarea creada' : 'tareas creadas'}`);
          state.selected.clear();
          render();
        },
      });
    } else if (a === 'bulk-workflow') {
      const rows = cfg.rows().filter((r) => state.selected.has(Number(r.id)));
      if (!rows.length) { toast('Selecciona primero los registros que quieres inscribir'); return; }
      Promise.all([import('./workflows-data.js'), import('./workflow-engine.js')]).then(async ([W, E]) => {
        await Promise.all([W.ready, E.ready]);
        const available = W.workflows().filter((w) => w.objectType === cfg.type && w.status === 'published');
        if (!available.length) { toast('No hay workflows publicados para este objeto'); return; }
        const preview = (id) => `<ul>${rows.map((r) => `<li>${esc(W.recordName(cfg.type, r))} — ${E.activeRun(id, cfg.type, r.id) ? 'Ya inscrito (se omitirá)' : 'Se inscribirá'}</li>`).join('')}</ul>`;
        bulkDialog({
          title: 'Inscribir en workflow',
          body: `<label class="field"><span>Workflow publicado</span><select name="workflow" data-bm="workflow">${available.map((w) => `<option value="${esc(w.id)}">${esc(w.name)}</option>`).join('')}</select></label>
            <p class="muted">Se omiten los registros con una inscripción activa o en espera en este workflow.</p>
            <div id="bulk-workflow-preview" aria-live="polite">${preview(available[0].id)}</div>`,
          okLabel: 'Inscribir',
          onChange: (form) => { form.querySelector('#bulk-workflow-preview').innerHTML = preview(form.elements.workflow.value); },
          onOk: async (d) => {
            const w = W.workflowById(d.workflow);
            if (!w || w.objectType !== cfg.type || w.status !== 'published') { toast('Elige un workflow publicado de este objeto'); return false; }
            let enrolled = 0;
            let skipped = 0;
            const failures = [];
            for (const r of rows) {
              if (E.activeRun(w.id, cfg.type, r.id)) { skipped += 1; continue; }
              try {
                const result = await E.enroll(w.id, cfg.type, r);
                if (result.ok) enrolled += 1;
                else if (E.activeRun(w.id, cfg.type, r.id)) skipped += 1;
                else failures.push(`${W.recordName(cfg.type, r)}: ${result.reason}`);
              } catch (error) { failures.push(`${W.recordName(cfg.type, r)}: ${error.message}`); }
            }
            render();
            toast(`${enrolled} inscritos · ${skipped} ya estaban inscritos${failures.length ? ` · ${failures.length} no se pudieron inscribir` : ''}`);
            if (failures.length) {
              $('bulk-workflow-preview').innerHTML = `<p role="alert">${failures.map(esc).join('<br>')}</p>${preview(w.id)}`;
              return false;
            }
          },
        });
      }).catch((error) => toast(`No se pudo abrir la inscripción: ${error.message}`));
    } else if (a === 'bulk-enroll') {
      // «Inscribir en secuencia» for the selection: the enrol dialog takes every selected contact at once
      // (sequence-enroll.js skips the ones already active in that sequence and reports the counts).
      const rows = cfg.rows().filter((r) => state.selected.has(Number(r.id)));
      import('./sequence-enroll.js').then((m) => m.openEnrollDialog({ contacts: rows, onEnrolled: () => { state.selected.clear(); render(); } })).catch((e) => toast(`No se pudo abrir la inscripción: ${e.message || e}`));
    } else if (a === 'bulk-segment') {
      const n = state.selected.size;
      const statics = allSegments().filter((s) => s.object === cfg.type && s.type === 'static');
      bulkDialog({
        title: `Agregar ${n} ${n === 1 ? bulkNoun.singular : bulkNoun.plural} a un segmento`,
        body: `<label class="field"><span>Segmento estático</span><select name="segment" data-bm="segment">${statics.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}<option value="__new">Crear un segmento estático nuevo…</option></select></label>
          <label class="field" id="bulk-seg-name" ${statics.length ? 'hidden' : ''}><span>Nombre del segmento nuevo</span><input name="name" type="text" autocomplete="off" /></label>
          <p class="muted">Solo los segmentos estáticos admiten registros añadidos a mano; los activos se calculan con sus filtros.</p>`,
        okLabel: 'Agregar',
        onChange: (form) => { const wrap = form.querySelector('#bulk-seg-name'); if (wrap) wrap.hidden = form.elements.segment.value !== '__new'; },
        onOk: (d) => {
          const ids = [...state.selected];
          let name;
          if (d.segment === '__new' || !statics.length) {
            name = (d.name || '').trim();
            if (!name) { toast('Escribe el nombre del segmento nuevo'); return false; }
            addSegment({ name, object: cfg.type, type: 'static', memberIds: ids, size: ids.length });
          } else {
            const seg = statics.find((s) => String(s.id) === String(d.segment));
            name = seg ? seg.name : '';
            addStaticMembers(d.segment, ids);
          }
          toast(`${bulkN(n)} ${bulkWord(n, 'agregad')} al segmento "${name}"`);
          state.selected.clear();
          render();
          return true;
        },
      });
    } else if (a === 'restore') {
      restoreAll(cfg.type);
      toast('Registros restaurados');
      render();
    } else if (a === 'toggle-filters') {
      state.showFilters = !state.showFilters;
      setPrefs(cfg.type, { showFilters: state.showFilters });
      render();
    } else if (a === 'toggle-freeze') {
      setFrozenCount(state.frozenCount > 0 ? 0 : 1);
      render();
      toast(state.frozen ? 'La primera columna queda fija al desplazarte' : 'La primera columna ya no está fija');
    } else if (a === 'toggle-density') {
      state.density = state.density === 'compact' ? 'comfortable' : 'compact';
      setPrefs(cfg.type, { density: state.density });
      render();
      toast(state.density === 'compact' ? 'Filas compactas' : 'Filas cómodas');
    } else if (a === 'toggle-zebra') {
      state.zebra = !state.zebra;
      setPrefs(cfg.type, { zebra: state.zebra });
      render();
      toast(state.zebra ? 'Vista en zebra activada' : 'Vista en zebra desactivada');
    } else if (a === 'toggle-nested') {
      state.nested = !state.nested;
      if (state.nested) ensureFull(); // parents and children can sit on different pages
      setPrefs(cfg.type, { nested: state.nested });
      render();
      toast(state.nested ? 'Las secundarias se muestran bajo su matriz' : 'Lista plana');
    } else if (a === 'toggle-metrics') {
      state.metrics = !metricsShown();
      setPrefs(cfg.type, { metrics: state.metrics });
      render();
      toast(state.metrics ? 'Métricas visibles sobre la tabla' : 'Métricas ocultas');
    } else if (a === 'edit-quick') { window.location.href = `../settings/#obj-${cfg.type}:index`; }
    else if (a === 'adv-clear-all') {
      state.advanced = [];
      render();
    } else if (a === 'filters-clear-all') {
      state.advanced = [];
      state.filters = {};
      state.page = 1;
      if (state.assocFilter) clearAssocFilter(); else render();
    } else if (a === 'assoc-clear') clearAssocFilter();
    else if (a === 'undo-layout') undoLayout();
    else if (a === 'mode-board') setMode('board');
    else if (a === 'mode-table') setMode('table');
    else if (a === 'refresh') {
      render();
      toast('Lista actualizada');
    } else if (a === 'allviews') {
      avQuery = '';
      $('allviews-search').value = '';
      renderAllViews();
      openDrawer('allviews-drawer');
    } else if (a === 'view-create') openViewDialog('create');
    else if (a === 'view-saveas') openViewDialog('saveas');
    else if (a === 'view-save') saveCurrentView();
    else if (a === 'view-discard') activateView(state.viewId);
    else if (a === 'view-rename') openViewDialog('rename', viewById(state.viewId));
    else if (a === 'view-clone') openViewDialog('clone', viewById(state.viewId));
    else if (a === 'view-share') openViewDialog('share', viewById(state.viewId));
    else if (a === 'view-close') closeTab(state.viewId);
    else if (a === 'view-reset-cols') {
      state.columns = defaultColumns.slice();
      render();
      toast('Columnas restablecidas');
    } else if (a === 'view-delete') {
      const v = viewById(state.viewId);
      if (v && !v.standard && window.confirm(`¿Eliminar la vista "${v.name}"?`)) deleteView(v.id);
    } else if (cfg.onAction) cfg.onAction(a, el);
  });

  // Arriving from a record page ("Ver todos los … asociados"): only the records linked to it.
  const urlParams = new URLSearchParams(location.search);
  if (urlParams.has('q')) {
    state.viewId = stdId(cfg.views[0].key);
    if (!store.open.includes(state.viewId)) store.open.unshift(state.viewId);
    state.q = urlParams.get('q').trim();
    $('row-search').value = state.q;
    state.base = cfg.views[0].key;
    state.filters = {};
    state.advanced = [];
    state.pipeline = '';
    state.page = 1;
  }
  // «Ver todos los elementos asociados»: ?assoc=<type>:<id> from any record page (the old ?company= / ?contact=
  // links still work). The link is checked in memory on both sides, so both tables must be loaded.
  const assocParam = urlParams.get('assoc') || (urlParams.get('company') ? `companies:${urlParams.get('company')}` : urlParams.get('contact') ? `contacts:${urlParams.get('contact')}` : '');
  const [assocType, assocId] = String(assocParam).split(':');
  if (assocType && assocId && ALL[assocType] && assocType !== cfg.type && Number(assocId) > 0) {
    state.assocFilter = { type: assocType, id: Number(assocId) };
    // every linked record, whoever owns it and whatever its pipeline: the broadest standard view, no other filter
    const broad = cfg.views.find((v) => v.key === 'all') || cfg.views[0];
    state.viewId = stdId(broad.key);
    if (!store.open.includes(state.viewId)) store.open.unshift(state.viewId);
    state.base = broad.key;
    state.filters = {};
    state.advanced = [];
    state.pipeline = '';
    state.showFilters = true;
    state.page = 1;
    // With a live database the association filter travels in the page query (server-list.js); the full
    // download is only the fallback.
    if (!serverMode()) ensureFull();
    // The origin record itself comes by id (its own table stays on the server).
    if (isLazy(assocType)) ensureRecords(assocType, [assocId]).then(() => render()).catch((e) => console.error('[lista] registro de origen', e));
  }
  // «?view=<id>» (the segment of an import, a link to a saved view): that view becomes the active tab, with its
  // filters, sort and columns; an id the store does not know is ignored.
  const viewParam = urlParams.get('view');
  if (viewParam && viewById(viewParam)) activateView(viewParam);

  wireMenus();
  wireLinkTooltips();
  render();
  // The generic create drawer's owner field becomes the avatar dropdown (the native select stays for the form).
  enhanceOwnerSelects($('create-form'));
  // A created record must show up on the server board right away: every cached column and the footers are
  // stale (the count and the sums of its stage went up by one), so they refetch on the next paint.
  function invalidateBoard() {
    if (!cfg.board) { render(); return; }
    boardRemote.cols.clear();
    boardRemote.statRows.clear();
    boardRemote.statsReady = false;
    state.boardShown = {};
    boardRemote.sig = 'invalidate';
    render();
  }
  return { render, state, filtered, setMode, invalidateBoard };
}

// `p` is the catalog entry of the field (Configuración › Propiedades): edited options replace the fixed list and the
// default value comes selected.
function fieldHtml(f, p) {
  if (f.type === 'textarea') {
    return `<label class="field"><span>${esc(f.label)}</span><textarea name="${esc(f.name)}" rows="4" ${f.required ? 'required' : ''} placeholder="${esc(f.placeholder || '')}"></textarea></label>`;
  }
  if (f.type === 'select') {
    const options = p && p.overridden && p.choices ? [...(f.options.some(([v]) => v === '') ? [['', '--']] : []), ...p.choices] : f.options;
    const def = p && p.defaultValue ? String(p.defaultValue) : '';
    return `<label class="field"><span>${f.label}</span><select name="${f.name}">${options.map(([v, l]) => `<option value="${esc(v)}"${def && String(v) === def ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  }
  return `<label class="field"><span>${f.label}</span><input name="${f.name}" type="${f.type || 'text'}" ${f.required ? 'required' : ''} placeholder="${f.placeholder || ''}" /></label>`;
}

export const tag = (label, cls) => `<span class="tag ${cls}">${label}</span>`;

// Owner / user with a photo-style avatar (initials; grey placeholder when unassigned): shared in src/owner.js.
export { ownerHtml };
export const link = (href, text) => `<a href="${href}">${esc(text)}</a>`;
// Record-name link that stays clickable when the import left the name empty («--» muted, HubSpot style).
export const linkName = (href, text) => String(text || '').trim() ? `<a href="${href}">${esc(text)}</a>` : `<a class="muted" href="${href}">${EMPTY_NAME}</a>`;
// Empty name (imported records without one, 29-dic-2026): the link shows «--» muted, HubSpot style,
// so the record stays reachable from the list.
export const EMPTY_NAME = '--';
export const avatarName = (id, name, href) =>
  `<span class="name">${recordAvatarHtml({ id, name })}<a href="${href}"${String(name || '').trim() ? '' : ' class="muted"'}>${esc(String(name || '').trim() ? name : EMPTY_NAME)}</a></span>`;
