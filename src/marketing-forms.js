// Marketing › Formularios, como la pantalla de HubSpot (captura del usuario, 18-dic-2026) con el estilo de Omni:
// «N formularios» y «Crear formulario»; pestañas Administrar · Analizar; vistas como pestañas («+ Agregar vista»,
// «Todas las vistas», «Carpetas»); filtro «Tipo de formulario», filtros rápidos y avanzados; buscador con «Acciones»
// en lote; tabla con visualizaciones, envíos / visualizaciones y envíos. Además (decisión del usuario): el editor de
// campos y opciones, «Compartir» (enlace e iframe de la página pública /f/?id=…) y los envíos de cada formulario, que
// crean o completan el contacto. Datos en src/forms-data.js. Hecho por: Orlando Genaro Flores.
import { boot } from './page.js';
import { ACT_ICONS } from './action-icons.js';
import './filter-chip.js';
import { toast, wireMenus, closeMenus } from './shell.js';
import { pagination, bindPagination } from './pagination.js';
import { ownerHtml } from './owner.js';
import { formatDate, formatDateTime, relativeTimeFine, download, allContacts, LIFECYCLES, COLORS } from './data.js';
import { ready, allForms, formById, folders, submissionsOf, allSubmissions, viewsBetween, submissionsBetween, createForm, updateForm, cloneForm, deleteForm, formProblems, fieldFromLibrary, customField, FIELD_LIBRARY, FIELD_TYPES, ESTADOS, TIPOS, ME, formsLive, syncLocal } from './forms-data.js';
import { fieldHtml } from './form-render.js';

boot({ root: '../../', active: 'marketing', sub: 'Formularios', title: 'Formularios' });
await ready;

const root = document.getElementById('forms-root');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DAY_MS = 86400000;
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayStart = (s) => new Date(`${s}T00:00:00`).getTime();
const shortDate = (t) => new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
const pct = (n) => (n === null || n === undefined ? '--' : `${Number(n).toLocaleString('es-ES', { maximumFractionDigits: 2 })} %`);
const state = {
  view: ['manage', 'analyze', 'editor', 'submissions'].includes(params.get('view')) ? params.get('view') : 'manage',
  id: params.get('id') || null,
  estado: 'all', tipo: '', folder: '', by: '', q: '', since: '', vid: 'all', quick: new Set(), sel: new Set(), page: 1, size: 25,
  sort: { key: 'updatedAt', dir: -1 },
  edTab: 'fields', editing: null, saveStatus: 'Guardado',
  an: { form: '', from: isoDay(new Date(Date.now() - 30 * DAY_MS)), to: isoDay(new Date()), gran: 'day' },
  subQ: '',
};
const syncUrl = () => { const u = new URLSearchParams(); u.set('view', state.view); if (state.id && ['editor', 'submissions'].includes(state.view)) u.set('id', state.id); history.replaceState(null, '', `?${u}`); };
const go = (view) => { state.view = view; syncUrl(); render(); window.scrollTo(0, 0); };
const publicUrl = (id) => new URL(`../../f/?id=${encodeURIComponent(id)}`, location.href).href;

// ---------- modal ----------
function modal(title, body, foot, { wide = false } = {}) {
  let m = $('fm-modal');
  if (!m) {
    m = document.createElement('div');
    m.className = 'bmodal';
    m.id = 'fm-modal';
    m.setAttribute('aria-hidden', 'true');
    root.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target.closest('[data-bm="close"]')) { e.preventDefault(); closeModal(); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.classList.contains('is-open')) closeModal(); });
  }
  m.innerHTML = `<div class="bmodal__scrim" data-bm="close"></div><div class="bmodal__panel${wide ? ' bmodal__panel--wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="fm-modal-title"><div class="bmodal__head"><h3 id="fm-modal-title">${esc(title)}</h3><button class="bmodal__close" type="button" data-bm="close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div><div class="bmodal__body">${body}</div><div class="bmodal__foot">${foot}</div></div>`;
  m.classList.add('is-open');
  m.setAttribute('aria-hidden', 'false');
  return m;
}
function closeModal() { const m = $('fm-modal'); if (m) { m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); } }

// ---------- vistas ----------
const STD_VIEWS = [['all', 'Todos los formularios'], ['publicado', 'Publicados'], ['borrador', 'Borradores'], ['archivado', 'Archivados']].map(([id, name]) => ({ id, name, estado: id, standard: true }));
const VIEWS_KEY = 'crm:forms:views';
const VIEW_LIMIT = 50;
const FILTER_KEYS = ['estado', 'tipo', 'folder', 'by', 'q'];
function viewStore() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(VIEWS_KEY)); } catch { s = null; }
  const custom = Array.isArray(s && s.custom) ? s.custom : [];
  const known = new Set([...STD_VIEWS.map((v) => v.id), ...custom.map((v) => v.id)]);
  const open = (Array.isArray(s && s.open) ? s.open : ['all', 'publicado']).filter((id) => known.has(id));
  return { custom, open: open.length ? open : ['all'] };
}
const saveViewStore = (s) => localStorage.setItem(VIEWS_KEY, JSON.stringify(s));
const allViews = () => [...STD_VIEWS, ...viewStore().custom];
const viewById = (id) => allViews().find((v) => v.id === id) || null;
const filtersOf = (v) => ({ estado: v.estado || 'all', tipo: v.tipo || '', folder: v.folder || '', by: v.by || '', q: v.q || '' });
function setView(id) {
  const v = viewById(id) || STD_VIEWS[0];
  const s = viewStore();
  if (!s.open.includes(v.id)) { s.open.push(v.id); saveViewStore(s); }
  state.vid = v.id;
  Object.assign(state, filtersOf(v));
  state.quick = new Set([state.folder && 'folder', state.by && 'by'].filter(Boolean));
  state.page = 1;
  state.sel.clear();
}
const viewDirty = () => { const v = viewById(state.vid); if (!v) return false; const f = filtersOf(v); return FILTER_KEYS.some((k) => (state[k] || '') !== (f[k] || '')); };
const COLS = [['nombre', 'Nombre'], ['visualizaciones', 'Visualizaciones de página'], ['conversion', 'Envíos / visualizaciones de página'], ['envios', 'Envíos'], ['createdAt', 'Fecha de creación'], ['updatedAt', 'Última actualización']];
function visibleForms() {
  const q = state.q.trim().toLowerCase();
  const list = allForms().filter((f) => (state.estado === 'all' ? f.estado !== 'archivado' : f.estado === state.estado) && (!state.tipo || f.tipo === state.tipo) && (!state.folder || f.carpeta === state.folder) && (!state.by || f.updatedBy === state.by) && (!state.since || new Date(f.updatedAt).getTime() >= dayStart(state.since)) && (!q || f.nombre.toLowerCase().includes(q)));
  const k = state.sort.key;
  const val = (f) => (['createdAt', 'updatedAt'].includes(k) ? new Date(f[k] || 0).getTime() : f[k] ?? -1);
  return list.sort((a, b) => { const av = val(a); const bv = val(b); if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * state.sort.dir; return String(av).localeCompare(String(bv), 'es') * state.sort.dir; });
}
function viewsBarHtml() {
  const s = viewStore();
  const total = STD_VIEWS.length + s.custom.length;
  const tabs = s.open.map(viewById).filter(Boolean).map((v) => {
    const on = v.id === state.vid;
    return `<div class="views__tabwrap${on ? ' is-active' : ''}"><button class="views__tab mk-vtab${on ? ' is-active' : ''}" role="tab" type="button" data-vid="${esc(v.id)}" title="${esc(v.name)}">${esc(v.name)}${on && viewDirty() ? '<span class="views__dot" title="Cambios sin guardar"></span>' : ''}</button>${s.open.length > 1 ? `<button class="views__close" type="button" data-close-view="${esc(v.id)}" aria-label="Cerrar pestaña ${esc(v.name)}">×</button>` : ''}</div>`;
  }).join('');
  const closed = allViews().filter((v) => !s.open.includes(v.id));
  const group = (title, list) => (list.length ? `<div class="menu__title">${title}</div>${list.map((v) => `<button class="menu__item" type="button" data-vid="${esc(v.id)}">${esc(v.name)}</button>`).join('')}` : '');
  return `<div class="views mk-views">
    <div class="views__tabs" role="tablist">${tabs}
      <div class="menu views__addwrap"><button class="views__add" type="button" aria-haspopup="true" aria-expanded="false">+ Agregar vista (${total}/${VIEW_LIMIT})</button><div class="menu__panel menu__panel--picker">
        <button class="menu__item menu__item--strong" type="button" data-fm="view-create">＋ Crear nueva vista</button>
        ${group('Vistas estándar', closed.filter((v) => v.standard))}${group('Mis vistas', closed.filter((v) => !v.standard))}
        ${closed.length ? '' : '<p class="muted mk-pickernote">Todas las vistas ya están abiertas.</p>'}
      </div></div>
    </div>
    <a class="views__all" href="#" data-fm="all-views">Todas las vistas</a>
    <button class="btn btn--secondary btn--sm mk-folderbtn" type="button" data-fm="folders">Carpetas</button>
  </div>`;
}

// ---------- página ----------
function render() {
  if (state.view === 'editor') return renderEditor();
  if (state.view === 'submissions') return renderSubmissions();
  const total = allForms().length;
  root.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">Formularios</h1><p class="muted mk-count">${total} ${total === 1 ? 'formulario' : 'formularios'}</p></div><div class="page-head__actions">
      <button class="btn btn--primary btn--pillx" type="button" data-fm="create">Crear formulario</button></div></div>
    <div class="mk-tabs" role="tablist">${[['manage', 'Administrar'], ['analyze', 'Analizar']].map(([k, l]) => `<button class="mk-tab${state.view === k ? ' is-active' : ''}" type="button" role="tab" data-view="${k}">${l}</button>`).join('')}</div>
    ${state.view === 'analyze' ? renderAnalyze() : manageBody()}
    ${formsLive() ? '' : '<p class="muted fm-note">Modo demo: los formularios se guardan en este navegador hasta aplicar <code>supabase/forms.sql</code>.</p>'}`;
  wireMenus(root);
  bindPagination(root, ({ page, size }) => { state.page = page; if (size) state.size = size; render(); });
}
function manageBody() {
  const people = [...new Set(allForms().map((f) => f.updatedBy).filter(Boolean))].sort();
  const list = visibleForms();
  const pages = Math.max(1, Math.ceil(list.length / state.size));
  state.page = Math.min(Math.max(1, state.page), pages);
  const shown = list.slice((state.page - 1) * state.size, state.page * state.size);
  const advanced = [state.folder, state.by, state.since].filter(Boolean).length;
  const quickLeft = [['folder', 'Carpeta'], ['by', 'Actualizado por']].filter(([k]) => !state.quick.has(k) && !state[k]);
  const v = viewById(state.vid);
  const dirty = viewDirty();
  const any = state.folder || state.tipo || state.by || state.q || state.since;
  const allPicked = shown.length > 0 && shown.every((f) => state.sel.has(f.id));
  const n = state.sel.size;
  return `${viewsBarHtml()}
    <div class="panel mk-panel">
      <div class="mk-toolbar">
        <filter-chip id="fm-tipo" aria-label="Tipo de formulario"><template><option value="">Todos los tipos de formulario</option>${Object.entries(TIPOS).map(([k, l]) => `<option value="${k}" ${state.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</template></filter-chip>
        ${state.quick.has('folder') || state.folder ? `<filter-chip id="fm-folder" aria-label="Carpeta"><template><option value="">Todas las carpetas</option>${folders().map((f) => `<option value="${esc(f)}" ${state.folder === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}</template></filter-chip>` : ''}
        ${state.quick.has('by') || state.by ? `<filter-chip id="fm-by" aria-label="Actualizado por" owner><template><option value="">Cualquiera</option>${people.map((p) => `<option value="${esc(p)}" ${state.by === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</template></filter-chip>` : ''}
        ${quickLeft.length ? `<div class="menu"><button class="link-btn" type="button" aria-haspopup="true" aria-expanded="false">+ Agregar filtro rápido</button><div class="menu__panel">${quickLeft.map(([k, l]) => `<button class="menu__item" type="button" data-quick="${k}">${l}</button>`).join('')}</div></div>` : ''}
        <span class="mk-toolbar__sep" aria-hidden="true"></span>
        <button class="link-btn" type="button" data-fm="advanced">Filtros avanzados${advanced ? ` (${advanced})` : ''}</button>
        ${any ? '<button class="link-btn" type="button" data-fm="clear-filters">Borrar filtros</button>' : ''}
        ${dirty ? `<span class="mk-toolbar__end"><button class="link-btn" type="button" data-fm="view-reset">Restablecer</button><button class="btn btn--secondary btn--sm" type="button" data-fm="${v && !v.standard ? 'view-save' : 'view-create'}">${v && !v.standard ? 'Guardar vista' : 'Guardar como vista nueva'}</button></span>` : ''}
      </div>
      <div class="mk-searchrow">
        <div class="search search--sm"><span class="ico ico--search" aria-hidden="true"></span><input type="search" id="fm-q" value="${esc(state.q)}" placeholder="Buscar formularios" aria-label="Buscar formularios" /></div>
        <span class="mk-searchrow__end">${n ? `<span class="muted">${n} ${n === 1 ? 'seleccionado' : 'seleccionados'}</span>` : ''}
          <div class="menu"><button class="btn btn--secondary btn--sm" type="button" aria-haspopup="true" aria-expanded="false" id="fm-bulk">Acciones <span class="caret"></span></button><div class="menu__panel menu__panel--right">
            <button class="menu__item" type="button" data-fm="bulk-archive" ${n ? '' : 'disabled'}>Archivar</button>
            <button class="menu__item" type="button" data-fm="bulk-unarchive" ${n ? '' : 'disabled'}>Desarchivar</button>
            <button class="menu__item" type="button" data-fm="bulk-export" ${n ? '' : 'disabled'}>Exportar envíos</button>
            <button class="menu__item menu__item--danger" type="button" data-fm="bulk-delete" ${n ? '' : 'disabled'}>Eliminar</button>
            ${n ? '' : '<p class="muted mk-pickernote">Marca uno o más formularios.</p>'}
          </div></div></span>
      </div>
      <div class="table-wrap"><table class="table mk-table fm-table"><thead><tr><th class="table__check"><input type="checkbox" id="fm-pickall" aria-label="Seleccionar todos los de esta página" ${allPicked ? 'checked' : ''} /></th>${COLS.map(([k, l]) => `<th><button class="psort${state.sort.key === k ? ' is-active' : ''}" type="button" data-sort="${k}">${l} <span class="ico-13" aria-hidden="true">${state.sort.key === k ? (state.sort.dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']) : ACT_ICONS['sort-none']}</span></button></th>`).join('')}<th></th></tr></thead>
        <tbody id="fm-rows">${shown.length ? shown.map((f) => `<tr data-id="${esc(f.id)}"${state.sel.has(f.id) ? ' class="is-selected"' : ''}>
          <td class="table__check"><input type="checkbox" data-pick="${esc(f.id)}" aria-label="Seleccionar ${esc(f.nombre)}" ${state.sel.has(f.id) ? 'checked' : ''} /></td>
          <td><a href="#" data-fm="edit" class="mk-name">${esc(f.nombre)}</a><div class="muted fm-sub"><span class="mk-dot mk-dot--${esc(f.estado)}" aria-hidden="true"></span>${ESTADOS[f.estado]} <span aria-hidden="true">|</span> ${TIPOS[f.tipo]}${f.carpeta ? ` <span aria-hidden="true">|</span> ${esc(f.carpeta)}` : ''}</div></td>
          <td>${f.visualizaciones.toLocaleString('es-ES')}</td>
          <td>${f.conversion === null ? '<span class="muted">Desconocido</span>' : pct(f.conversion)}</td>
          <td>${f.envios ? `<a href="#" data-fm="subs">${f.envios.toLocaleString('es-ES')}</a>` : '0'}</td>
          <td title="${esc(formatDate(f.createdAt))}">${esc(formatDate(f.createdAt))}</td>
          <td title="${esc(formatDate(f.updatedAt))}">${esc(relativeTimeFine(f.updatedAt))}</td>
          <td class="mk-rowactions">
            <div class="menu"><button class="btn btn--ghost btn--sm" type="button" aria-haspopup="true" aria-expanded="false">Acciones <span class="caret"></span></button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-fm="edit">Editar</button><button class="menu__item" type="button" data-fm="share">Compartir</button><button class="menu__item" type="button" data-fm="subs">Ver envíos</button><button class="menu__item" type="button" data-fm="clone">Clonar</button><button class="menu__item" type="button" data-fm="archive">${f.estado === 'archivado' ? 'Desarchivar' : 'Archivar'}</button><button class="menu__item" type="button" data-fm="export">Exportar envíos</button><button class="menu__item menu__item--danger" type="button" data-fm="delete">Eliminar</button></div></div></td>
        </tr>`).join('') : `<tr><td colspan="8" class="muted">No hay formularios con estos filtros.</td></tr>`}</tbody></table></div>
    </div>
    <div class="mk-pagerrow"><span class="muted mk-foot">${list.length} ${list.length === 1 ? 'formulario' : 'formularios'}</span>${pagination({ page: state.page, pages, size: state.size })}</div>`;
}

// ---------- Analizar ----------
// Visualizaciones, envíos, tasa de conversión y contactos nuevos del periodo, comparados con el periodo anterior de la
// misma duración; envíos y visualizaciones a lo largo del tiempo (una sola escala: son conteos) y una tabla por formulario.
function anRange() {
  const from = dayStart(state.an.from); const to = dayStart(state.an.to) + DAY_MS - 1;
  const len = to - from + 1;
  return { from, to, prevFrom: from - len, prevTo: from - 1, days: Math.round(len / DAY_MS) };
}
function anAgg(from, to) {
  const list = allForms().filter((f) => !state.an.form || f.id === state.an.form);
  const v = list.reduce((a, f) => a + viewsBetween(f.id, from, to), 0);
  const ss = list.flatMap((f) => submissionsBetween(f.id, from, to));
  return { v, s: ss.length, nuevos: ss.filter((x) => x.contactoNuevo).length, conv: v ? (ss.length / v) * 100 : 0 };
}
function deltaHtml(cur, prev) {
  if (!prev) return '<span class="kpi__delta is-flat">--</span>';
  const d = ((cur - prev) / prev) * 100;
  return `<span class="kpi__delta ${d >= 0 ? 'is-up' : 'is-down'}">${d >= 0 ? '▲' : '▼'} ${pct(Math.abs(Math.round(d * 10) / 10))}</span>`;
}
function buckets(from, to) {
  const out = [];
  let d = new Date(from);
  if (state.an.gran === 'week') d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  if (state.an.gran === 'month') d = new Date(d.getFullYear(), d.getMonth(), 1);
  while (d.getTime() <= to && out.length < 400) {
    const g = state.an.gran;
    const next = g === 'day' ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) : g === 'week' ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7) : new Date(d.getFullYear(), d.getMonth() + 1, 1);
    out.push({ start: Math.max(d.getTime(), from), end: Math.min(next.getTime() - 1, to) });
    d = next;
  }
  return out;
}
function lineChartHtml(bs) {
  const series = [{ label: 'Visualizaciones', color: COLORS[0], val: (b) => b.m.v }, { label: 'Envíos', color: COLORS[1], val: (b) => b.m.s }];
  const max = Math.max(4, ...bs.flatMap((b) => series.map((s) => s.val(b))));
  const top = Math.ceil(max / 4) * 4;
  const x = (i) => (bs.length > 1 ? (i / (bs.length - 1)) * 100 : 50);
  const y = (v) => 100 - (v / top) * 100;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(top * f));
  const step = Math.max(1, Math.ceil(bs.length / 6));
  return `<div class="mk-lc">
    <ul class="legend legend--row">${series.map((s) => `<li><span class="legend__dot" style="background:${s.color}"></span>${s.label}</li>`).join('')}</ul>
    <div class="mk-lc__plot">
      <div class="mk-lc__y">${ticks.map((t) => `<span style="top:${y(t)}%">${t}</span>`).join('')}</div>
      <div class="mk-lc__area">
        <svg class="mk-lc__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${ticks.map((t) => `<line x1="0" x2="100" y1="${y(t)}" y2="${y(t)}" class="mk-lc__grid" vector-effect="non-scaling-stroke"/>`).join('')}
          ${series.map((s, i) => `<polyline fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"${i ? ' stroke-dasharray="6 4"' : ''} points="${bs.map((b, j) => `${x(j).toFixed(2)},${y(s.val(b)).toFixed(2)}`).join(' ')}"/>`).join('')}
        </svg>
        ${series.map((s) => bs.map((b, j) => `<span class="mk-lc__pt" style="left:${x(j)}%;top:${y(s.val(b))}%;background:${s.color}"></span>`).join('')).join('')}
        <div class="mk-lc__cols">${bs.map((b) => `<div class="mk-lc__col" tabindex="0" aria-label="${esc(shortDate(b.start))}: ${series.map((s) => `${s.label} ${s.val(b)}`).join(', ')}"><div class="mk-lc__tip"><strong>${esc(shortDate(b.start))}</strong>${series.map((s) => `<span><span class="legend__dot" style="background:${s.color}"></span>${s.label}: ${s.val(b).toLocaleString('es-ES')}</span>`).join('')}</div></div>`).join('')}</div>
      </div>
      <span aria-hidden="true"></span>
      <div class="mk-lc__x">${bs.map((b, j) => `<span style="left:${x(j)}%">${j % step === 0 || j === bs.length - 1 ? esc(shortDate(b.start)) : ''}</span>`).join('')}</div>
    </div>
    <p class="muted mk-lc__caption">Fecha</p>
  </div>`;
}
function renderAnalyze() {
  const r = anRange();
  const cur = anAgg(r.from, r.to); const prev = anAgg(r.prevFrom, r.prevTo);
  const sel = (id, list, value) => `<select id="${id}" class="mk-an__select">${list.map(([k, l]) => `<option value="${esc(k)}" ${value === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const metric = (label, value, delta, foot) => `<div class="mk-metric"><span class="kpi__label">${label}</span><span class="kpi__value">${value}</span>${delta}<span class="muted mk-metric__foot">${foot}</span></div>`;
  const bs = buckets(r.from, r.to).map((b) => ({ ...b, m: anAgg(b.start, b.end) }));
  const rows = allForms().filter((f) => !state.an.form || f.id === state.an.form).map((f) => { const v = viewsBetween(f.id, r.from, r.to); const s = submissionsBetween(f.id, r.from, r.to); return { f, v, s: s.length, nuevos: s.filter((x) => x.contactoNuevo).length }; }).sort((a, b) => b.s - a.s || b.v - a.v);
  return `<div class="mk-an">
    <div class="mk-an__bar"><div class="mk-an__filters">
      <label class="field mk-an__field"><span>Formulario:</span>${sel('fm-an-form', [['', 'Todos los formularios'], ...allForms().map((f) => [f.id, f.nombre])], state.an.form)}</label>
      <label class="field mk-an__field"><span>Periodo:</span><input type="date" id="fm-an-from" value="${esc(state.an.from)}" max="${esc(state.an.to)}" aria-label="Desde" /> <span class="muted">al</span> <input type="date" id="fm-an-to" value="${esc(state.an.to)}" min="${esc(state.an.from)}" aria-label="Hasta" /></label>
    </div><div class="mk-an__end"><button class="btn btn--secondary btn--sm" type="button" data-fm="an-export">Exportar</button></div></div>
    <section class="card mk-an__card"><h3 class="card__title">Rendimiento de formularios</h3><div class="mk-an__chips"><span class="tag tag--none">Desde ${shortDate(r.from)} hasta ${shortDate(r.to)}</span><span class="tag tag--none">Comparado con | ${r.days} días anteriores</span></div>
      <div class="mk-metrics">
        ${metric('Visualizaciones de página', cur.v.toLocaleString('es-ES'), deltaHtml(cur.v, prev.v), 'Veces que se abrió el formulario')}
        ${metric('Envíos', cur.s.toLocaleString('es-ES'), deltaHtml(cur.s, prev.s), 'Formularios enviados')}
        ${metric('Tasa de conversión', pct(Math.round(cur.conv * 100) / 100), deltaHtml(cur.conv, prev.conv), 'Envíos entre visualizaciones')}
        ${metric('Contactos nuevos', cur.nuevos.toLocaleString('es-ES'), deltaHtml(cur.nuevos, prev.nuevos), 'Creados por un envío')}
      </div></section>
    <section class="card mk-an__card"><h3 class="card__title">Visualizaciones y envíos a lo largo del tiempo</h3>
      <div class="mk-an__controls"><span class="field mk-an__field">${sel('fm-an-gran', [['day', 'Diariamente'], ['week', 'Semanalmente'], ['month', 'Mensualmente']], state.an.gran)}</span></div>
      ${lineChartHtml(bs)}
    </section>
    <section class="card mk-an__card"><h3 class="card__title">Formularios</h3>
      <div class="table-wrap"><table class="table fm-an-table" id="fm-an-table"><thead><tr><th>Formulario</th><th>Visualizaciones de página</th><th>Envíos</th><th>Tasa de conversión</th><th>Contactos nuevos</th></tr></thead><tbody>${rows.length ? rows.map((x) => `<tr data-id="${esc(x.f.id)}"><td><a href="#" data-fm="edit">${esc(x.f.nombre)}</a></td><td>${x.v.toLocaleString('es-ES')}</td><td>${x.s ? `<a href="#" data-fm="subs">${x.s}</a>` : 0}</td><td>${x.v ? pct(Math.round((x.s / x.v) * 10000) / 100) : '--'}</td><td>${x.nuevos}</td></tr>`).join('') : '<tr><td colspan="5" class="muted">No hay formularios.</td></tr>'}</tbody></table></div>
    </section>
  </div>`;
}

// ---------- editor ----------
const current = () => formById(state.id);
function fieldEditor(c) {
  return `<div class="fm-fieldform">
    <label class="field"><span>Etiqueta</span><input data-fp="label" value="${esc(c.label)}" /></label>
    <label class="field"><span>Texto de ayuda dentro del campo</span><input data-fp="placeholder" value="${esc(c.placeholder || '')}" ${c.type === 'checkbox' || c.type === 'select' ? 'disabled' : ''} /></label>
    ${c.type === 'select' ? `<label class="field"><span>Opciones (una por línea)</span><textarea data-fp="options" rows="4">${esc((c.options || []).join('\n'))}</textarea></label>` : ''}
    <label class="ibs__radio"><input type="checkbox" data-fp="required" ${c.required ? 'checked' : ''} /> Obligatorio</label>
    <p class="muted fm-fieldform__type">${FIELD_TYPES[c.type]}${(FIELD_LIBRARY.find((x) => x.key === c.key) || {}).prop ? ' · llena la propiedad del contacto' : ' · se guarda en el envío'}</p>
  </div>`;
}
function renderEditor() {
  const f = current();
  if (!f) { state.view = 'manage'; syncUrl(); render(); return; }
  const used = new Set(f.campos.map((c) => c.key));
  const o = f.opciones;
  const problems = formProblems(f);
  const side = state.edTab === 'fields'
    ? `<div class="mk-add__group"><h4>Propiedades del contacto</h4>${FIELD_LIBRARY.map((x) => `<button class="mk-mod" type="button" data-addfield="${x.key}" ${used.has(x.key) ? 'disabled' : ''}><span class="mk-mod__ico" aria-hidden="true">＋</span>${x.label}</button>`).join('')}</div>
       <div class="mk-add__group"><h4>Preguntas personalizadas</h4>${Object.entries(FIELD_TYPES).filter(([k]) => k !== 'email').map(([k, l]) => `<button class="mk-mod" type="button" data-addcustom="${k}"><span class="mk-mod__ico" aria-hidden="true">＋</span>${l}</button>`).join('')}</div>`
    : `<div class="fm-opts">
        <label class="field"><span>Tipo de formulario</span><select data-fo="tipo">${Object.entries(TIPOS).map(([k, l]) => `<option value="${k}" ${f.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Carpeta</span><input data-fo="carpeta" value="${esc(f.carpeta)}" list="fm-folders" placeholder="Sin carpeta" /><datalist id="fm-folders">${folders().map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
        <label class="field"><span>Texto del botón</span><input data-fo="boton" value="${esc(o.boton)}" /></label>
        <label class="field"><span>Mensaje de agradecimiento</span><textarea data-fo="gracias" rows="3">${esc(o.gracias)}</textarea></label>
        <label class="field"><span>Redirigir a otra página (opcional)</span><input data-fo="redirect" type="url" value="${esc(o.redirect)}" placeholder="https://megaglass.us/gracias" /></label>
        <label class="ibs__radio"><input type="checkbox" data-fo="crearContacto" ${o.crearContacto !== false ? 'checked' : ''} /> Crear o actualizar el contacto con cada envío</label>
        <label class="field"><span>Etapa del ciclo de vida de los contactos nuevos</span><select data-fo="lifecycle" ${o.crearContacto === false ? 'disabled' : ''}>${LIFECYCLES.map((l) => `<option ${o.lifecycle === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      </div>`;
  root.innerHTML = `
    <div class="mk-editor fm-editor">
      <header class="mk-editor__bar">
        <button class="link-btn" type="button" data-fm="back">← Volver</button>
        <input class="mk-editor__name" id="fm-name" value="${esc(f.nombre)}" aria-label="Nombre del formulario" />
        <span class="muted mk-editor__status" id="fm-savestatus">${esc(state.saveStatus)}</span>
        <span class="tag ${f.estado === 'publicado' ? 'tag--done' : 'tag--none'}">${ESTADOS[f.estado]}</span>
        <div class="mk-editor__btns"><button class="btn btn--ghost btn--sm" type="button" data-fm="preview">Vista previa</button>${f.estado === 'publicado' ? '<button class="btn btn--ghost btn--sm" type="button" data-fm="share">Compartir</button><button class="btn btn--secondary btn--sm" type="button" data-fm="unpublish">Despublicar</button>' : `<button class="btn btn--primary btn--sm" type="button" data-fm="publish" ${problems.length ? `title="${esc(problems.join(' '))}"` : ''}>Publicar</button>`}</div>
      </header>
      <div class="mk-editor__body">
        <aside class="mk-add">
          <div class="mk-add__tabs"><button class="mk-add__tab${state.edTab === 'fields' ? ' is-active' : ''}" type="button" data-edtab="fields">Campos</button><button class="mk-add__tab${state.edTab === 'options' ? ' is-active' : ''}" type="button" data-edtab="options">Opciones</button></div>
          ${side}
        </aside>
        <section class="mk-canvas-wrap">
          ${problems.length ? `<div class="fm-problems" role="status">${problems.map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
          <div class="card fm-canvas">
            <h2 class="fm-canvas__title">${esc(f.nombre.replace(/^\[Prueba\]\s*/, ''))}</h2>
            ${f.campos.length ? f.campos.map((c, i) => `<div class="fm-field${state.editing === c.id ? ' is-editing' : ''}" data-cid="${esc(c.id)}">
              <div class="fm-field__bar"><span class="muted">${esc(FIELD_TYPES[c.type])}</span><span class="fm-field__btns"><button class="icon-btn" type="button" data-move="-1" aria-label="Subir ${esc(c.label)}" ${i === 0 ? 'disabled' : ''}>${ACT_ICONS['sort-asc']}</button><button class="icon-btn" type="button" data-move="1" aria-label="Bajar ${esc(c.label)}" ${i === f.campos.length - 1 ? 'disabled' : ''}>${ACT_ICONS['sort-desc']}</button><button class="icon-btn" type="button" data-delfield aria-label="Quitar ${esc(c.label)}">×</button></span></div>
              <div class="fm-field__view" data-editfield>${fieldHtml(c)}</div>
              ${state.editing === c.id ? fieldEditor(c) : ''}
            </div>`).join('') : '<p class="muted">Agrega campos desde el panel de la izquierda.</p>'}
            <button class="btn btn--primary" type="button" disabled>${esc(o.boton || 'Enviar')}</button>
          </div>
        </section>
      </div>
    </div>`;
}
function commit(patch, { rerender = true } = {}) {
  updateForm(state.id, patch);
  state.saveStatus = 'Guardado';
  if (rerender) renderEditor(); else { const s = $('fm-savestatus'); if (s) s.textContent = state.saveStatus; }
}
function patchField(cid, fn) { const f = current(); commit({ campos: f.campos.map((c) => (c.id === cid ? fn({ ...c }) : c)) }); }
function openPreview() {
  const f = current();
  modal(`Vista previa: ${f.nombre}`, `<div class="fpub fpub--inline"><form class="fpub__card" onsubmit="return false">${f.campos.map(fieldHtml).join('')}<button class="btn btn--primary" type="button" disabled>${esc(f.opciones.boton || 'Enviar')}</button></form></div><p class="muted">Así lo verán tus visitantes. Al enviarlo se mostrará: «${esc(f.opciones.gracias)}».</p>`, '<button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>', { wide: true });
}
function openShare(id) {
  const f = formById(id);
  if (f.estado !== 'publicado') { modal('Compartir', '<p>Publica el formulario para obtener su enlace y el código para incrustarlo.</p>', `<button class="btn btn--primary" type="button" data-fm="publish-from-share" data-id="${esc(id)}">Publicar ahora</button><button class="btn btn--ghost" type="button" data-bm="close">Cancelar</button>`); return; }
  const url = publicUrl(id);
  const code = `<iframe src="${url}&embed=1" title="${f.nombre.replace(/"/g, '')}" width="100%" height="640" style="border:0"></iframe>`;
  modal('Compartir', `<label class="field"><span>Enlace para compartir</span><input id="fm-share-url" value="${esc(url)}" readonly /></label><p><button class="btn btn--secondary btn--sm" type="button" data-copy="fm-share-url">Copiar enlace</button> <a class="link-btn" href="${esc(url)}" target="_blank" rel="noopener">Abrir el formulario</a></p><label class="field"><span>Código para incrustar en tu sitio web</span><textarea id="fm-share-code" rows="3" readonly>${esc(code)}</textarea></label><p><button class="btn btn--secondary btn--sm" type="button" data-copy="fm-share-code">Copiar código</button></p>`, '<button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>', { wide: true });
}
function publish(id) {
  const f = formById(id);
  const problems = formProblems(f);
  if (problems.length) { toast(problems[0]); return false; }
  updateForm(id, { estado: 'publicado' });
  toast(`Formulario publicado: ${f.nombre}`);
  return true;
}

// ---------- envíos ----------
function exportSubs(ids) {
  const list = ids.flatMap((id) => submissionsOf(id).map((s) => ({ s, f: formById(id) })));
  const keys = [...new Set(list.flatMap(({ f }) => f.campos.map((c) => c.key)))];
  const labels = Object.fromEntries(list.flatMap(({ f }) => f.campos.map((c) => [c.key, c.label])));
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Formulario', 'Fecha', 'Contacto', ...keys.map((k) => labels[k])].map(q).join(';'), ...list.map(({ s, f }) => [f.nombre, formatDateTime(s.createdAt), s.contactId ?? '', ...keys.map((k) => s.valores[k] ?? '')].map(q).join(';'))];
  download(ids.length === 1 ? `envios-${formById(ids[0]).nombre.replace(/[^\w-]+/g, '-')}.csv` : 'envios-de-formularios.csv', lines.join('\n'));
  toast(`${list.length} ${list.length === 1 ? 'envío exportado' : 'envíos exportados'} a CSV`);
}
function renderSubmissions() {
  const f = current();
  if (!f) { state.view = 'manage'; syncUrl(); render(); return; }
  const contacts = new Map(allContacts().map((c) => [Number(c.id), c]));
  const q = state.subQ.trim().toLowerCase();
  const list = submissionsOf(f.id).filter((s) => !q || Object.values(s.valores).join(' ').toLowerCase().includes(q));
  const cols = f.campos.filter((c) => c.type !== 'checkbox').slice(0, 4);
  root.innerHTML = `
    <div class="page-head"><div><button class="link-btn" type="button" data-fm="back">← Formularios</button><h1 class="page-title">${esc(f.nombre)}</h1><p class="muted mk-count">${submissionsOf(f.id).length} envíos · ${f.visualizaciones.toLocaleString('es-ES')} visualizaciones</p></div>
      <div class="page-head__actions"><button class="btn btn--secondary" type="button" data-fm="export" data-id="${esc(f.id)}">Exportar envíos</button><button class="btn btn--primary btn--pillx" type="button" data-fm="edit" data-id="${esc(f.id)}">Editar formulario</button></div></div>
    <div class="panel mk-panel">
      <div class="mk-searchrow"><div class="search search--sm"><span class="ico ico--search" aria-hidden="true"></span><input type="search" id="fm-subq" value="${esc(state.subQ)}" placeholder="Buscar en los envíos" aria-label="Buscar en los envíos" /></div></div>
      <div class="table-wrap"><table class="table fm-subs"><thead><tr><th>Fecha</th><th>Contacto</th>${cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}<th>Página</th></tr></thead><tbody>${list.length ? list.map((s) => { const c = contacts.get(Number(s.contactId)); return `<tr><td>${esc(formatDateTime(s.createdAt))}</td><td>${c ? `<a href="../../contacts/record/?id=${esc(c.id)}">${esc(c.name || c.email)}</a>${s.contactoNuevo ? ' <span class="tag tag--new">Nuevo</span>' : ''}` : '<span class="muted">Sin contacto</span>'}</td>${cols.map((col) => `<td>${esc(s.valores[col.key] || '')}</td>`).join('')}<td class="muted">${esc(s.pagina)}</td></tr>`; }).join('') : `<tr><td colspan="${cols.length + 3}" class="muted">${q ? 'Ningún envío coincide con la búsqueda.' : 'Todavía no hay envíos. Comparte el formulario para empezar a recibirlos.'}</td></tr>`}</tbody></table></div>
    </div>`;
}

// ---------- diálogos ----------
function openCreate() {
  modal('Crear formulario', `<label class="field"><span>Nombre del formulario</span><input id="fm-new-name" maxlength="120" placeholder="Por ejemplo: Solicitud de cotización" /></label>
    <p class="mk-methods__label">Tipo de formulario</p>${Object.entries(TIPOS).map(([k, l], i) => `<label class="radio"><input type="radio" name="fm-new-tipo" value="${k}" ${i ? '' : 'checked'} /> <span><strong>${l}</strong><small>${k === 'incrustado' ? 'Para ponerlo dentro de una página de tu sitio web con un código.' : 'Una página propia con un enlace que puedes compartir.'}</small></span></label>`).join('')}`,
  '<button class="btn btn--primary" type="button" data-fm="create-save">Crear</button><button class="btn btn--ghost" type="button" data-bm="close">Cancelar</button>');
  $('fm-new-name').focus();
}
function openViewDialog() {
  modal('Crear vista', '<label class="field"><span>Nombre de la vista</span><input id="fm-view-name" maxlength="80" placeholder="Por ejemplo: Formularios de ventas" /></label><p class="muted">La vista nueva guarda los filtros y la búsqueda que tienes ahora.</p>', '<button class="btn btn--primary" type="button" data-fm="view-create-save">Crear</button><button class="btn btn--ghost" type="button" data-bm="close">Cancelar</button>');
  $('fm-view-name').focus();
}
function openAllViews() {
  const rowsHtml = allViews().map((v) => `<tr><td><a href="#" data-vid="${esc(v.id)}">${esc(v.name)}</a>${v.id === state.vid ? ' <span class="tag tag--none">Actual</span>' : ''}</td><td>${v.standard ? 'Sistema' : ownerHtml(v.createdBy || ME)}</td><td>${v.standard ? '' : `<button class="link-btn" type="button" data-del-view="${esc(v.id)}">Eliminar</button>`}</td></tr>`).join('');
  modal('Todas las vistas', `<div class="table-wrap"><table class="table fm-views-table"><thead><tr><th>Nombre</th><th>Creada por</th><th></th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`, '<button class="btn btn--primary" type="button" data-fm="view-create">Crear vista</button><button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>', { wide: true });
}
function openFolders() {
  const n = (x) => allForms().filter((f) => f.carpeta === x).length;
  modal('Carpetas', `<div class="mk-folders"><button class="menu__item${!state.folder ? ' is-active' : ''}" type="button" data-folder-pick="">Todos los formularios <span class="muted">${allForms().length}</span></button>${folders().map((x) => `<button class="menu__item${state.folder === x ? ' is-active' : ''}" type="button" data-folder-pick="${esc(x)}">${esc(x)} <span class="muted">${n(x)}</span></button>`).join('')}${folders().length ? '' : '<p class="muted">Todavía no hay carpetas: asigna una en «Opciones» del editor.</p>'}</div>`, '<button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>');
}
function openAdvanced() {
  const people = [...new Set(allForms().map((f) => f.updatedBy).filter(Boolean))].sort();
  const sel = (id, label, opts, cur) => `<label class="field"><span>${label}</span><select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  modal('Filtros avanzados', `${sel('fm-adv-tipo', 'Tipo de formulario', [['', 'Todos los tipos'], ...Object.entries(TIPOS)], state.tipo)}${sel('fm-adv-folder', 'Carpeta', [['', 'Todas las carpetas'], ...folders().map((x) => [x, x])], state.folder)}${sel('fm-adv-by', 'Actualizado por', [['', 'Cualquiera'], ...people.map((p) => [p, p])], state.by)}<label class="field"><span>Actualizado desde</span><input type="date" id="fm-adv-since" value="${esc(state.since)}" /></label>`, '<button class="btn btn--primary" type="button" data-fm="advanced-apply">Aplicar filtros</button><button class="btn btn--ghost" type="button" data-bm="close">Cancelar</button>');
}

// ---------- eventos ----------
root.addEventListener('click', (e) => {
  const sortBtn = e.target.closest('[data-sort]');
  if (sortBtn) { const k = sortBtn.dataset.sort; state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : (k === 'nombre' ? 1 : -1) }; render(); return; }
  const viewTab = e.target.closest('[data-view]');
  if (viewTab) { closeMenus(); go(viewTab.dataset.view); return; }
  const closeView = e.target.closest('[data-close-view]');
  if (closeView) { const s = viewStore(); s.open = s.open.filter((id) => id !== closeView.dataset.closeView); saveViewStore(s); if (state.vid === closeView.dataset.closeView) setView(s.open[0]); render(); return; }
  const vtab = e.target.closest('[data-vid]');
  if (vtab) { e.preventDefault(); closeMenus(); closeModal(); setView(vtab.dataset.vid); render(); return; }
  const quick = e.target.closest('[data-quick]');
  if (quick) { closeMenus(); state.quick.add(quick.dataset.quick); render(); const chip = $(`fm-${quick.dataset.quick}`); const btn = chip && chip.querySelector('.qchip'); if (btn) btn.click(); return; }
  const folderPick = e.target.closest('[data-folder-pick]');
  if (folderPick) { state.folder = folderPick.dataset.folderPick; if (state.folder) state.quick.add('folder'); state.page = 1; closeModal(); render(); return; }
  const delView = e.target.closest('[data-del-view]');
  if (delView) { const id = delView.dataset.delView; const v = viewById(id); if (v && window.confirm(`¿Eliminar la vista «${v.name}»?`)) { const s = viewStore(); s.custom = s.custom.filter((x) => x.id !== id); s.open = s.open.filter((x) => x !== id); saveViewStore(s); if (state.vid === id) setView(s.open[0] || 'all'); render(); openAllViews(); toast('Vista eliminada'); } return; }
  const copy = e.target.closest('[data-copy]');
  if (copy) { const el = $(copy.dataset.copy); el.select(); (navigator.clipboard ? navigator.clipboard.writeText(el.value) : Promise.reject()).then(() => toast('Copiado'), () => { document.execCommand('copy'); toast('Copiado'); }); return; }
  // editor
  const edTab = e.target.closest('[data-edtab]');
  if (edTab) { state.edTab = edTab.dataset.edtab; renderEditor(); return; }
  const addField = e.target.closest('[data-addfield]');
  if (addField) { const c = fieldFromLibrary(addField.dataset.addfield); commit({ campos: [...current().campos, c] }); return; }
  const addCustom = e.target.closest('[data-addcustom]');
  if (addCustom) { const c = customField(addCustom.dataset.addcustom); state.editing = c.id; commit({ campos: [...current().campos, c] }); return; }
  const fieldEl = e.target.closest('.fm-field');
  if (fieldEl) {
    const cid = fieldEl.dataset.cid;
    const mv = e.target.closest('[data-move]');
    if (mv) { const list = [...current().campos]; const i = list.findIndex((c) => c.id === cid); const j = i + Number(mv.dataset.move); [list[i], list[j]] = [list[j], list[i]]; commit({ campos: list }); return; }
    if (e.target.closest('[data-delfield]')) { if (state.editing === cid) state.editing = null; commit({ campos: current().campos.filter((c) => c.id !== cid) }); return; }
    if (e.target.closest('[data-editfield]')) { e.preventDefault(); state.editing = state.editing === cid ? null : cid; renderEditor(); return; }
    return;
  }
  const act = e.target.closest('[data-fm]');
  if (!act) return;
  const a = act.dataset.fm;
  const row = act.closest('tr[data-id]');
  const rowId = act.dataset.id || (row ? row.dataset.id : null);
  if (['edit', 'subs', 'share', 'clone', 'archive', 'export', 'delete'].includes(a)) closeMenus();
  if (a === 'create') openCreate();
  else if (a === 'create-save') { const name = $('fm-new-name').value.trim(); const tipo = (document.querySelector('input[name="fm-new-tipo"]:checked') || {}).value; const f = createForm({ nombre: name || 'Formulario sin título', tipo }); closeModal(); state.id = f.id; state.edTab = 'fields'; state.editing = null; toast('Formulario creado'); go('editor'); }
  else if (a === 'edit') { e.preventDefault(); state.id = rowId; state.editing = null; state.edTab = 'fields'; state.saveStatus = 'Guardado'; go('editor'); }
  else if (a === 'subs') { e.preventDefault(); state.id = rowId; state.subQ = ''; go('submissions'); }
  else if (a === 'share') openShare(rowId || state.id);
  else if (a === 'clone') { const c = cloneForm(rowId); toast(`Formulario clonado: ${c.nombre}`); render(); }
  else if (a === 'archive') { const f = formById(rowId); updateForm(rowId, { estado: f.estado === 'archivado' ? 'borrador' : 'archivado' }); toast(f.estado === 'archivado' ? 'Formulario desarchivado' : 'Formulario archivado: su página deja de recibir envíos'); render(); }
  else if (a === 'export') exportSubs([rowId || state.id]);
  else if (a === 'delete') { const f = formById(rowId); if (window.confirm(`¿Eliminar «${f.nombre}» y sus ${f.envios} envíos? Los contactos que creó se conservan.`)) { deleteForm(rowId); state.sel.delete(rowId); toast('Formulario eliminado'); render(); } }
  else if (a === 'back') { state.id = null; go('manage'); }
  else if (a === 'preview') openPreview();
  else if (a === 'publish') { if (publish(state.id)) renderEditor(); }
  else if (a === 'publish-from-share') { if (publish(act.dataset.id)) { if (state.view === 'editor') renderEditor(); else render(); openShare(act.dataset.id); } }
  else if (a === 'unpublish') { updateForm(state.id, { estado: 'borrador' }); toast('Formulario despublicado: su página deja de recibir envíos'); renderEditor(); }
  else if (a === 'an-export') { const r = anRange(); const lines = [['Formulario', 'Visualizaciones', 'Envíos', 'Contactos nuevos'].join(';'), ...allForms().filter((f) => !state.an.form || f.id === state.an.form).map((f) => { const s = submissionsBetween(f.id, r.from, r.to); return [`"${f.nombre.replace(/"/g, '""')}"`, viewsBetween(f.id, r.from, r.to), s.length, s.filter((x) => x.contactoNuevo).length].join(';'); })]; download(`formularios-${state.an.from}-a-${state.an.to}.csv`, lines.join('\n')); toast('Exportado a CSV'); }
  else if (a === 'clear-filters') { state.folder = ''; state.tipo = ''; state.by = ''; state.q = ''; state.since = ''; state.quick.clear(); state.page = 1; render(); }
  else if (a === 'advanced') openAdvanced();
  else if (a === 'advanced-apply') { state.tipo = $('fm-adv-tipo').value; state.folder = $('fm-adv-folder').value; state.by = $('fm-adv-by').value; state.since = $('fm-adv-since').value; ['folder', 'by'].forEach((k) => { if (state[k]) state.quick.add(k); }); state.page = 1; closeModal(); render(); }
  else if (a === 'all-views') { e.preventDefault(); closeMenus(); openAllViews(); }
  else if (a === 'folders') openFolders();
  else if (a === 'view-create') { closeMenus(); openViewDialog(); }
  else if (a === 'view-create-save') { const name = $('fm-view-name').value.trim(); if (!name) { $('fm-view-name').focus(); return; } const s = viewStore(); if (STD_VIEWS.length + s.custom.length >= VIEW_LIMIT) { toast(`Límite de ${VIEW_LIMIT} vistas`); return; } const v = { id: `v-${Date.now().toString(36)}`, name, ...Object.fromEntries(FILTER_KEYS.map((k) => [k, state[k]])), createdBy: ME, updatedAt: new Date().toISOString() }; s.custom.push(v); s.open.push(v.id); saveViewStore(s); state.vid = v.id; closeModal(); render(); toast(`Vista creada: ${name}`); }
  else if (a === 'view-save') { const s = viewStore(); const v = s.custom.find((x) => x.id === state.vid); if (v) { FILTER_KEYS.forEach((k) => { v[k] = state[k]; }); v.updatedAt = new Date().toISOString(); saveViewStore(s); render(); toast('Vista guardada'); } }
  else if (a === 'view-reset') { setView(state.vid); render(); }
  else if (a.startsWith('bulk-')) {
    closeMenus();
    const ids = [...state.sel];
    if (!ids.length) return;
    if (a === 'bulk-archive') { ids.forEach((id) => updateForm(id, { estado: 'archivado' })); toast(`${ids.length} archivados`); }
    else if (a === 'bulk-unarchive') { ids.filter((id) => formById(id).estado === 'archivado').forEach((id) => updateForm(id, { estado: 'borrador' })); toast('Desarchivados'); }
    else if (a === 'bulk-export') { exportSubs(ids); return; }
    else if (a === 'bulk-delete') { if (!window.confirm(`¿Eliminar ${ids.length} ${ids.length === 1 ? 'formulario' : 'formularios'} y sus envíos?`)) return; ids.forEach(deleteForm); toast(`${ids.length} eliminados`); }
    state.sel.clear();
    render();
  }
});
root.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'fm-tipo') { state.tipo = t.value; state.page = 1; render(); }
  else if (t.id === 'fm-folder') { state.folder = t.value; state.page = 1; render(); }
  else if (t.id === 'fm-by') { state.by = t.value; state.page = 1; render(); }
  else if (t.dataset.pick) { if (t.checked) state.sel.add(t.dataset.pick); else state.sel.delete(t.dataset.pick); render(); }
  else if (t.id === 'fm-pickall') { const list = visibleForms().slice((state.page - 1) * state.size, state.page * state.size); list.forEach((x) => (t.checked ? state.sel.add(x.id) : state.sel.delete(x.id))); render(); }
  else if (['fm-an-form', 'fm-an-from', 'fm-an-to', 'fm-an-gran'].includes(t.id)) {
    const k = { 'fm-an-form': 'form', 'fm-an-from': 'from', 'fm-an-to': 'to', 'fm-an-gran': 'gran' }[t.id];
    if ((k === 'from' || k === 'to') && !t.value) return;
    state.an[k] = t.value;
    if (state.an.from > state.an.to) { if (k === 'from') state.an.to = state.an.from; else state.an.from = state.an.to; }
    render();
  }
  else if (t.id === 'fm-name') commit({ nombre: t.value.trim() || 'Formulario sin título' });
  else if (t.dataset.fo) {
    const f = current();
    if (t.dataset.fo === 'tipo' || t.dataset.fo === 'carpeta') commit({ [t.dataset.fo]: t.value.trim() });
    else commit({ opciones: { ...f.opciones, [t.dataset.fo]: t.type === 'checkbox' ? t.checked : t.value } });
  }
  else if (t.dataset.fp) {
    const cid = t.closest('.fm-field').dataset.cid;
    const v = t.type === 'checkbox' ? t.checked : t.dataset.fp === 'options' ? t.value.split('\n').map((x) => x.trim()).filter(Boolean) : t.value;
    patchField(cid, (c) => ({ ...c, [t.dataset.fp]: v }));
  }
});
root.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'fm-q') { state.q = t.value; state.page = 1; render(); const q = $('fm-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  else if (t.id === 'fm-subq') { state.subQ = t.value; renderSubmissions(); const q = $('fm-subq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  else if (t.id === 'fm-name' || t.dataset.fp) { state.saveStatus = 'Cambios sin guardar'; const st = $('fm-savestatus'); if (st) st.textContent = state.saveStatus; }
});

// Un envío desde la página pública en otra pestaña (modo demo) aparece sin recargar.
window.addEventListener('storage', (e) => { if (['crm:form_submissions', 'crm:form_views'].includes(e.key) && syncLocal() && state.view !== 'editor') render(); });
render();
