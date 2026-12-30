// Marketing › Correo: the e-mails list ("Administrar") with its status tabs, filters and row actions, the
// "Analizar" tab, the sending-method dialog, the template picker, the drag-and-drop editor and the
// "Revisar y enviar" flow. Sending is simulated by marketing-data.js.
import { boot } from './page.js';
import './filter-chip.js';
import { toast, wireMenus, closeMenus } from './shell.js';
import { pagination, bindPagination } from './pagination.js';
import { ownerHtml } from './owner.js';
import { formatDate, relativeTimeFine, download, allContacts, COLORS } from './data.js';
import { openDrawer } from './panel-form.js';
import { emptyArtSvg } from './empty-state.js';
import { ACT_ICONS } from './action-icons.js';
import { ready, emails, emailById, countsByEstado, folders, createEmail, updateEmail, cloneEmail, archiveEmail, deleteEmail, recipientOptions, recipientsOf, excludedRecipientsOf, destinatariosFromValue, destinatariosValue, checklist, sendEmail, sendTest, analytics, ESTADOS, TIPOS, ME } from './marketing-data.js';
import { MODULE_DEFS, MODULE_GROUPS, SECTIONS, TEMPLATES, TEMPLATE_CATEGORIES, newModule, cloneModules, renderEmailHtml, moduleHtml, BRAND } from './marketing-templates.js';

boot({ root: '../../', active: 'marketing', sub: 'Correo', title: 'Correo de marketing' });
await ready;

const root = document.getElementById('mkt-root');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const state = {
  view: ['manage', 'library', 'analyze', 'health', 'templates', 'editor', 'review'].includes(params.get('view')) ? params.get('view') : 'manage',
  id: params.get('id') || null,
  estado: params.get('estado') || 'all',
  folder: '', tipo: '', by: '', q: '', since: '', vid: 'all', quick: new Set(), sel: new Set(), page: 1, size: 25,
  sort: { key: 'updatedAt', dir: -1 },
  pendingTipo: 'normal', tplCat: '', tplQ: (TEMPLATES.find((t) => t.id === params.get('plantilla')) || {}).nombre || '', // «plantilla»: enlace del Mercado de Omni
  an: { tipo: '', from: (() => { const d = new Date(Date.now() - 30 * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })(), to: (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })(), a: 'tasaClics', b: 'tasaApertura', gran: 'week', q: '' },
  hl: { cmp: 'avg12', tipo: '', from: '', to: '', metric: 'score', page: 0, rec: 0 },
  addTab: 'modules', editing: null, saveTimer: null, saveStatus: '',
};
state.hl.from = state.an.from; state.hl.to = state.an.to;
window.addEventListener('storage', () => {
  if (state.view === 'review') renderReview();
});
const pct = (n) => `${Number(n).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;
const syncUrl = () => { const u = new URLSearchParams(); u.set('view', state.view); if (state.id && ['editor', 'review'].includes(state.view)) u.set('id', state.id); if (state.view === 'manage' && state.vid !== 'all') u.set(STD_VIEWS.some((v) => v.id === state.vid) ? 'estado' : 'vista', state.vid); history.replaceState(null, '', `?${u}`); };

// ---------- shared modal ----------
function modal(title, body, foot, { wide = false } = {}) {
  let m = $('mk-modal');
  if (!m) {
    m = document.createElement('div');
    m.className = 'bmodal';
    m.id = 'mk-modal';
    m.setAttribute('aria-hidden', 'true');
    root.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target.closest('[data-bm="close"]')) { e.preventDefault(); closeModal(); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.classList.contains('is-open')) closeModal(); });
  }
  m.innerHTML = `<div class="bmodal__scrim" data-bm="close"></div><div class="bmodal__panel${wide ? ' bmodal__panel--wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mk-modal-title"><div class="bmodal__head"><h3 id="mk-modal-title">${esc(title)}</h3><button class="bmodal__close" type="button" data-bm="close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div><div class="bmodal__body" id="mk-modal-body">${body}</div><div class="bmodal__foot" id="mk-modal-foot">${foot}</div></div>`;
  m.classList.add('is-open');
  m.setAttribute('aria-hidden', 'false');
  return m;
}
function closeModal() { const m = $('mk-modal'); if (m) { m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); } }

// ---------- Administrar ----------
// Como la pantalla de HubSpot (captura del usuario, 18-dic-2026), con el estilo de Omni: «N correos de marketing» y
// «Herramientas de correo» arriba; pestañas Administrar · Plantillas · Analizar · Estado; vistas como pestañas
// («+ Agregar vista», «Todas las vistas», «Carpetas»); filtro «Tipo de correo», filtros rápidos y avanzados; buscador
// con «Acciones» en lote; casillas, un punto de color por estado y paginación. Hecho por: Orlando Genaro Flores.
const ESTADO_TABS = [['all', 'Todos'], ['borrador', 'Borradores'], ['programado', 'Programado'], ['enviado', 'Enviados'], ['archivado', 'Archivados']];
const COLS = [['nombre', 'Nombre del correo'], ['entregados', 'Entregado'], ['tasaApertura', 'Tasa de apertura'], ['tasaClics', 'Tasa de clics'], ['updatedAt', 'Última actualización'], ['updatedBy', 'Última actualización por'], ['fechaPublicacion', 'Fecha de publicación/envío']];
const VIEWS_KEY = 'crm:marketing-email:views';
const VIEW_LIMIT = 50;
const STD_VIEWS = ESTADO_TABS.map(([k, l]) => ({ id: k, name: l, estado: k, standard: true }));
const FILTER_KEYS = ['estado', 'tipo', 'folder', 'by', 'q'];
function viewStore() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(VIEWS_KEY)); } catch { s = null; }
  const custom = Array.isArray(s && s.custom) ? s.custom : [];
  const known = new Set([...STD_VIEWS.map((v) => v.id), ...custom.map((v) => v.id)]);
  const open = (Array.isArray(s && s.open) ? s.open : STD_VIEWS.map((v) => v.id)).filter((id) => known.has(id));
  return { custom, open: open.length ? open : ['all'] };
}
const saveViewStore = (s) => localStorage.setItem(VIEWS_KEY, JSON.stringify(s));
const allViews = () => [...STD_VIEWS, ...viewStore().custom];
const viewById = (id) => allViews().find((v) => v.id === id) || null;
const filtersOf = (v) => ({ estado: v.estado || 'all', tipo: v.tipo || '', folder: v.folder || '', by: v.by || '', q: v.q || '' });
// Elige la vista (la abre como pestaña si no lo estaba) y aplica sus filtros; no pinta.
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
function visibleEmails() {
  const q = state.q.trim().toLowerCase();
  const list = emails().filter((e) => (state.estado === 'all' || e.estado === state.estado) && (!state.folder || e.carpeta === state.folder) && (!state.tipo || e.tipo === state.tipo) && (!state.by || e.updatedBy === state.by) && (!state.since || new Date(e.updatedAt).getTime() >= new Date(`${state.since}T00:00:00`).getTime()) && (!q || `${e.nombre} ${e.asunto}`.toLowerCase().includes(q)));
  const k = state.sort.key;
  const val = (e) => (['updatedAt', 'fechaPublicacion'].includes(k) ? new Date(e[k] || 0).getTime() : e[k]);
  return list.sort((a, b) => { const av = val(a); const bv = val(b); if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * state.sort.dir; return String(av ?? '').localeCompare(String(bv ?? ''), 'es') * state.sort.dir; });
}
const PAGE_TABS = [['manage', 'Administrar'], ['library', 'Plantillas'], ['analyze', 'Analizar'], ['health', 'Estado']];
function viewsBarHtml() {
  const s = viewStore();
  const total = STD_VIEWS.length + s.custom.length;
  const tabs = s.open.map(viewById).filter(Boolean).map((v) => {
    const on = v.id === state.vid;
    return `<div class="views__tabwrap${on ? ' is-active' : ''}"><button class="views__tab mk-vtab${on ? ' is-active' : ''}" role="tab" type="button" data-vid="${esc(v.id)}"${v.standard ? ` data-estado="${v.id}"` : ''} title="${esc(v.name)}">${esc(v.name)}${on && viewDirty() ? '<span class="views__dot" title="Cambios sin guardar"></span>' : ''}</button>${s.open.length > 1 ? `<button class="views__close" type="button" data-close-view="${esc(v.id)}" aria-label="Cerrar pestaña ${esc(v.name)}">×</button>` : ''}</div>`;
  }).join('');
  const closed = allViews().filter((v) => !s.open.includes(v.id));
  const group = (title, list) => (list.length ? `<div class="menu__title">${title}</div>${list.map((v) => `<button class="menu__item" type="button" data-vid="${esc(v.id)}">${esc(v.name)}</button>`).join('')}` : '');
  return `<div class="views mk-views">
    <div class="views__tabs" role="tablist">${tabs}
      <div class="menu views__addwrap"><button class="views__add" type="button" aria-haspopup="true" aria-expanded="false">+ Agregar vista (${total}/${VIEW_LIMIT})</button><div class="menu__panel menu__panel--picker">
        <button class="menu__item menu__item--strong" type="button" data-mk="view-create">＋ Crear nueva vista</button>
        ${group('Vistas estándar', closed.filter((v) => v.standard))}${group('Mis vistas', closed.filter((v) => !v.standard))}
        ${closed.length ? '' : '<p class="muted mk-pickernote">Todas las vistas ya están abiertas.</p>'}
      </div></div>
    </div>
    <a class="views__all" href="#" data-mk="all-views">Todas las vistas</a>
    <button class="btn btn--secondary btn--sm mk-folderbtn" type="button" data-mk="folders">Carpetas</button>
  </div>`;
}
function renderManage() {
  const people = [...new Set(emails().map((e) => e.updatedBy).filter(Boolean))].sort();
  const total = emails().length;
  root.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">Correo de marketing</h1><p class="muted mk-count">${total} ${total === 1 ? 'correo de marketing' : 'correos de marketing'}</p></div><div class="page-head__actions">
      <div class="menu"><button class="btn btn--secondary" type="button" aria-haspopup="true" aria-expanded="false">Herramientas de correo <span class="caret"></span></button><div class="menu__panel menu__panel--right"><a class="menu__item" href="../preferences/">Tipos de suscripción</a><button class="menu__item" type="button" data-view="library">Plantillas guardadas</button><button class="menu__item" type="button" data-view="health">Estado del envío</button></div></div>
      <button class="btn btn--primary btn--pillx" type="button" data-mk="create">Crear correo</button></div></div>
    <div class="mk-tabs" role="tablist">${PAGE_TABS.map(([k, l]) => `<button class="mk-tab${state.view === k ? ' is-active' : ''}" type="button" role="tab" data-view="${k}">${l}</button>`).join('')}</div>
    ${state.view === 'analyze' ? renderAnalyze() : state.view === 'health' ? renderHealth() : state.view === 'library' ? templatesBody() : manageBody(people)}`;
  wireMenus(root);
  bindPagination(root, ({ page, size }) => { state.page = page; if (size) state.size = size; renderManage(); });
}
function manageBody(people) {
  const list = visibleEmails();
  const pages = Math.max(1, Math.ceil(list.length / state.size));
  state.page = Math.min(Math.max(1, state.page), pages);
  const shown = list.slice((state.page - 1) * state.size, state.page * state.size);
  const advanced = [state.folder, state.by, state.since].filter(Boolean).length;
  const quickLeft = [['folder', 'Carpeta'], ['by', 'Actualizado por']].filter(([k]) => !state.quick.has(k) && !state[k]);
  const v = viewById(state.vid);
  const dirty = viewDirty();
  const any = state.folder || state.tipo || state.by || state.q || state.since;
  const allPicked = shown.length > 0 && shown.every((e) => state.sel.has(e.id));
  const dot = (e) => `<span class="mk-dot mk-dot--${esc(e.estado)}" aria-hidden="true"></span>`;
  return `${viewsBarHtml()}
    <div class="panel mk-panel">
      <div class="mk-toolbar">
        <filter-chip id="mk-tipo" aria-label="Tipo de correo"><template><option value="">Todos los tipos</option>${Object.entries(TIPOS).map(([k, l]) => `<option value="${k}" ${state.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</template></filter-chip>
        ${state.quick.has('folder') || state.folder ? `<filter-chip id="mk-folder" aria-label="Carpeta"><template><option value="">Todas las carpetas</option>${folders().map((f) => `<option value="${esc(f)}" ${state.folder === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}</template></filter-chip>` : ''}
        ${state.quick.has('by') || state.by ? `<filter-chip id="mk-by" aria-label="Actualizado por" owner><template><option value="">Cualquiera</option>${people.map((p) => `<option value="${esc(p)}" ${state.by === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</template></filter-chip>` : ''}
        ${quickLeft.length ? `<div class="menu"><button class="link-btn" type="button" aria-haspopup="true" aria-expanded="false">+ Agregar filtro rápido</button><div class="menu__panel">${quickLeft.map(([k, l]) => `<button class="menu__item" type="button" data-quick="${k}">${l}</button>`).join('')}</div></div>` : ''}
        <span class="mk-toolbar__sep" aria-hidden="true"></span>
        <button class="link-btn" type="button" data-mk="advanced">Filtros avanzados${advanced ? ` (${advanced})` : ''}</button>
        ${any ? '<button class="link-btn" type="button" data-mk="clear-filters">Borrar filtros</button>' : ''}
        ${dirty ? `<span class="mk-toolbar__end"><button class="link-btn" type="button" data-mk="view-reset">Restablecer</button><button class="btn btn--secondary btn--sm" type="button" data-mk="${v && !v.standard ? 'view-save' : 'view-create'}">${v && !v.standard ? 'Guardar vista' : 'Guardar como vista nueva'}</button></span>` : ''}
      </div>
      <div class="mk-searchrow">
        <div class="search search--sm"><span class="ico ico--search" aria-hidden="true"></span><input type="search" id="mk-q" value="${esc(state.q)}" placeholder="Buscar nombre del correo o asunto" aria-label="Buscar correos" /></div>
        <span class="mk-searchrow__end">${state.sel.size ? `<span class="muted">${state.sel.size} ${state.sel.size === 1 ? 'seleccionado' : 'seleccionados'}</span>` : ''}
          <div class="menu"><button class="btn btn--secondary btn--sm" type="button" aria-haspopup="true" aria-expanded="false" id="mk-bulk">Acciones <span class="caret"></span></button><div class="menu__panel menu__panel--right">
            <button class="menu__item" type="button" data-mk="bulk-archive" ${state.sel.size ? '' : 'disabled'}>Archivar</button>
            <button class="menu__item" type="button" data-mk="bulk-unarchive" ${state.sel.size ? '' : 'disabled'}>Desarchivar</button>
            <button class="menu__item" type="button" data-mk="bulk-export" ${state.sel.size ? '' : 'disabled'}>Exportar</button>
            <button class="menu__item menu__item--danger" type="button" data-mk="bulk-delete" ${state.sel.size ? '' : 'disabled'}>Eliminar</button>
            ${state.sel.size ? '' : '<p class="muted mk-pickernote">Marca uno o más correos.</p>'}
          </div></div></span>
      </div>
      <div class="table-wrap"><table class="table mk-table"><thead><tr><th class="table__check"><input type="checkbox" id="mk-pickall" aria-label="Seleccionar todos los de esta página" ${allPicked ? 'checked' : ''} /></th>${COLS.map(([k, l]) => `<th><button class="psort${state.sort.key === k ? ' is-active' : ''}" type="button" data-sort="${k}">${l} <span class="ico-13" aria-hidden="true">${state.sort.key === k ? (state.sort.dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']) : ACT_ICONS['sort-none']}</span></button></th>`).join('')}<th></th></tr></thead>
        <tbody id="mk-rows">${shown.length ? shown.map((e) => `<tr data-id="${esc(e.id)}"${state.sel.has(e.id) ? ' class="is-selected"' : ''}>
          <td class="table__check"><input type="checkbox" data-pick="${esc(e.id)}" aria-label="Seleccionar ${esc(e.nombre)}" ${state.sel.has(e.id) ? 'checked' : ''} /></td>
          <td>${dot(e)}<a href="#" data-mk="open" class="mk-name">${esc(e.nombre)}</a><div class="muted mk-sub">${ESTADOS[e.estado]} · ${TIPOS[e.tipo] || e.tipo}${e.carpeta ? ` · ${esc(e.carpeta)}` : ''}${e.asunto ? ` · ${esc(e.asunto)}` : ''}</div></td>
          <td>${e.enviados ? e.entregados.toLocaleString('es-ES') : '<span class="muted">--</span>'}</td>
          <td>${e.enviados ? pct(e.tasaApertura) : '<span class="muted">--</span>'}</td>
          <td>${e.enviados ? pct(e.tasaClics) : '<span class="muted">--</span>'}</td>
          <td title="${esc(formatDate(e.updatedAt))}">${esc(relativeTimeFine(e.updatedAt))}</td>
          <td>${ownerHtml(e.updatedBy || e.createdBy)}</td>
          <td>${e.fechaPublicacion ? `${esc(formatDate(e.fechaPublicacion))}${e.estado === 'programado' ? ' <span class="muted">(programado)</span>' : ''}` : '<span class="muted">--</span>'}</td>
          <td class="mk-rowactions"><button class="btn btn--ghost btn--sm" type="button" data-mk="edit">Editar</button><button class="btn btn--ghost btn--sm" type="button" data-mk="clone">Clonar</button>
            <div class="menu"><button class="btn btn--ghost btn--sm" type="button" aria-haspopup="true" aria-expanded="false">Acciones <span class="caret"></span></button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-mk="archive">${e.estado === 'archivado' ? 'Desarchivar' : 'Archivar'}</button><button class="menu__item" type="button" data-mk="export">Exportar</button><button class="menu__item menu__item--danger" type="button" data-mk="delete">Eliminar</button></div></div></td>
        </tr>`).join('') : `<tr><td colspan="9" class="muted">No hay correos ${state.estado === 'all' ? '' : `en «${(ESTADO_TABS.find(([k]) => k === state.estado) || ['', ''])[1]}»`} con estos filtros.</td></tr>`}</tbody></table></div>
    </div>
    <div class="mk-pagerrow"><span class="muted mk-foot">${list.length} ${list.length === 1 ? 'correo' : 'correos'}</span>${pagination({ page: state.page, pages, size: state.size })}</div>`;
}
// ---------- Analizar ----------
// Como la pestaña de HubSpot (capturas del usuario, 18-dic-2026), con los datos que Omni registra: tipo de correo y
// periodo; «Interacción de destinatarios» y «Entrega» comparados con el periodo anterior de la misma duración;
// «Motivos de cancelación de la suscripción» (las bajas de los contactos, con su motivo); «Rendimiento a lo largo del
// tiempo» (dos tasas, por día, semana o mes) y «Panel de desempeño» (los correos enviados en el periodo).
// Hecho por: Orlando Genaro Flores.
const DAY_MS = 86400000;
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayStart = (s) => new Date(`${s}T00:00:00`).getTime();
const shortDate = (t) => new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
const RATES = [['tasaApertura', 'Tasa de apertura'], ['tasaClics', 'Tasa de clics'], ['ctr', 'Tasa de clickthrough'], ['tasaEntrega', 'Tasa de entrega'], ['tasaRebote', 'Tasa de rebote'], ['tasaBaja', 'Tasa de cancelación de suscripción']];
const GRANS = [['day', 'Diariamente'], ['week', 'Semanalmente'], ['month', 'Mensualmente']];
const SERIES = [COLORS[0], COLORS[1]];
function anRange() {
  const from = dayStart(state.an.from);
  const to = dayStart(state.an.to) + DAY_MS - 1;
  const len = Math.max(DAY_MS, to - from + 1);
  return { from, to, prevFrom: from - len, prevTo: from - 1, days: Math.round(len / DAY_MS) };
}
const ratio = (a, b) => (b ? (a / b) * 100 : 0);
function agg(from, to, tipo = state.an.tipo) {
  const list = emails().filter((e) => e.enviadoAt && e.enviados > 0 && (!tipo || e.tipo === tipo)).filter((e) => { const t = new Date(e.enviadoAt).getTime(); return t >= from && t <= to; });
  const sum = (k) => list.reduce((s, e) => s + (Number(e[k]) || 0), 0);
  const enviados = sum('enviados'); const entregados = sum('entregados'); const aperturas = sum('aperturas'); const clics = sum('clics');
  const bajasList = allContacts().filter((c) => c.marketingOptOut === 'Sí' && c.marketingOptOutAt).filter((c) => { const t = new Date(c.marketingOptOutAt).getTime(); return t >= from && t <= to; });
  return { list, n: list.length, enviados, entregados, aperturas, clics, rebotes: enviados - entregados, bajas: bajasList.length, bajasList,
    tasaApertura: ratio(aperturas, entregados), tasaClics: ratio(clics, entregados), ctr: ratio(clics, aperturas), tasaEntrega: ratio(entregados, enviados), tasaRebote: ratio(enviados - entregados, enviados), tasaBaja: ratio(bajasList.length, entregados) };
}
// El cambio frente al periodo anterior, en % del valor anterior (como HubSpot); sin valor anterior no hay cambio.
function deltaHtml(cur, prev) {
  if (!prev) return '<span class="kpi__delta is-flat">--</span>';
  const d = ((cur - prev) / prev) * 100;
  return `<span class="kpi__delta ${d >= 0 ? 'is-up' : 'is-down'}">${d >= 0 ? '▲' : '▼'} ${pct(Math.abs(d))}</span>`;
}
const metric = (label, value, delta, foot = '') => `<div class="mk-metric"><span class="kpi__label">${label}</span><span class="kpi__value">${value}</span>${delta}${foot ? `<span class="muted mk-metric__foot">${foot}</span>` : ''}</div>`;
function buckets(from, to) {
  const out = [];
  const g = state.an.gran;
  let d = new Date(from);
  if (g === 'week') { const wd = (d.getDay() + 6) % 7; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - wd); }
  if (g === 'month') d = new Date(d.getFullYear(), d.getMonth(), 1);
  while (d.getTime() <= to && out.length < 400) {
    const next = g === 'day' ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) : g === 'week' ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7) : new Date(d.getFullYear(), d.getMonth() + 1, 1);
    out.push({ start: d.getTime(), end: next.getTime() - 1 });
    d = next;
  }
  return out;
}
// Gráfica de líneas en un solo eje (porcentaje o calificación de 0 a 100): línea, puntos, leyenda si hay dos series y,
// al pasar el cursor, la guía con los valores. Un valor null (sin envíos) corta la línea.
function lineChart(bs, series, { fmt = pct, unit = ' %', top = null, xLabel = (b) => shortDate(b.start), caption = 'Fecha' } = {}) {
  const vals = bs.flatMap((b) => series.map((sr) => sr.val(b))).filter((v) => v !== null);
  const max = top || Math.max(10, Math.ceil(Math.max(0, ...vals) / 10) * 10);
  const x = (i) => (bs.length > 1 ? (i / (bs.length - 1)) * 100 : 50);
  const y = (v) => 100 - (v / max) * 100;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const step = Math.max(1, Math.ceil(bs.length / 6));
  const runs = (sr) => { const out = []; let cur = []; bs.forEach((b, j) => { const v = sr.val(b); if (v === null) { if (cur.length) out.push(cur); cur = []; } else cur.push(`${x(j).toFixed(2)},${y(v).toFixed(2)}`); }); if (cur.length) out.push(cur); return out; };
  return `<div class="mk-lc">
    ${series.length > 1 ? `<ul class="legend legend--row">${series.map((sr) => `<li><span class="legend__dot" style="background:${sr.color}"></span>${esc(sr.label)}</li>`).join('')}</ul>` : ''}
    <div class="mk-lc__plot">
      <div class="mk-lc__y">${ticks.map((t) => `<span style="top:${y(t)}%">${t}${unit}</span>`).join('')}</div>
      <div class="mk-lc__area">
        <svg class="mk-lc__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${ticks.map((t) => `<line x1="0" x2="100" y1="${y(t)}" y2="${y(t)}" class="mk-lc__grid" vector-effect="non-scaling-stroke"/>`).join('')}
          ${series.map((sr, i) => runs(sr).map((pts) => `<polyline fill="none" stroke="${sr.color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"${i ? ' stroke-dasharray="6 4"' : ''} points="${pts.join(' ')}"/>`).join('')).join('')}
        </svg>
        ${series.map((sr) => bs.map((b, j) => { const v = sr.val(b); return v === null ? '' : `<span class="mk-lc__pt" style="left:${x(j)}%;top:${y(v)}%;background:${sr.color}"></span>`; }).join('')).join('')}
        <div class="mk-lc__cols">${bs.map((b) => `<div class="mk-lc__col" tabindex="0" aria-label="${esc(xLabel(b))}: ${series.map((sr) => `${esc(sr.label)} ${sr.val(b) === null ? 'sin datos' : fmt(sr.val(b))}`).join(', ')}"><div class="mk-lc__tip"><strong>${esc(xLabel(b))}</strong>${series.map((sr) => `<span><span class="legend__dot" style="background:${sr.color}"></span>${esc(sr.label)}: ${sr.val(b) === null ? 'Sin datos' : fmt(sr.val(b))}</span>`).join('')}<span class="muted">${b.m.n} ${b.m.n === 1 ? 'envío' : 'envíos'}</span></div></div>`).join('')}</div>
      </div>
      <span aria-hidden="true"></span>
      <div class="mk-lc__x">${bs.map((b, j) => `<span style="left:${x(j)}%">${j % step === 0 || j === bs.length - 1 ? esc(xLabel(b)) : ''}</span>`).join('')}</div>
    </div>
    <p class="muted mk-lc__caption">${caption}</p>
  </div>`;
}
// «Rendimiento a lo largo del tiempo» de Analizar: las dos tasas elegidas.
function lineChartHtml(from, to) {
  const bs = buckets(from, to).map((b) => ({ ...b, m: agg(Math.max(b.start, from), Math.min(b.end, to)) }));
  const label = (k) => RATES.find(([x]) => x === k)[1];
  return lineChart(bs, [state.an.a, state.an.b].map((k, i) => ({ label: label(k), color: SERIES[i], val: (b) => b.m[k] })));
}
function renderAnalyze() {
  const r = anRange();
  const cur = agg(r.from, r.to);
  const prev = agg(r.prevFrom, r.prevTo);
  const range = `<span class="tag tag--none">Desde ${shortDate(r.from)} hasta ${shortDate(r.to)}</span>`;
  const cmp = `<span class="tag tag--none">Comparado con | ${r.days} días anteriores</span>`;
  const reasons = [...cur.bajasList.reduce((m, c) => m.set(c.marketingOptOutReason || 'Sin motivo', (m.get(c.marketingOptOutReason || 'Sin motivo') || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
  let acc = 0;
  const stops = reasons.map(([, v], i) => { const from = (acc / cur.bajas) * 360; acc += v; return `${COLORS[i % COLORS.length]} ${from}deg ${(acc / cur.bajas) * 360}deg`; }).join(', ');
  const q = state.an.q.trim().toLowerCase();
  const sent = cur.list.filter((e) => !q || e.nombre.toLowerCase().includes(q)).sort((a, b) => new Date(b.enviadoAt) - new Date(a.enviadoAt));
  const sel = (id, list, value) => `<select id="${id}" class="mk-an__select">${list.map(([k, l]) => `<option value="${k}" ${value === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return `<div class="mk-an">
    <div class="mk-an__bar">
      <div class="mk-an__filters">
        <label class="field mk-an__field"><span>Tipo de correo:</span>${sel('mk-an-tipo', [['', 'Todos los correos'], ...Object.entries(TIPOS)], state.an.tipo)}</label>
        <label class="field mk-an__field"><span>Periodo:</span><input type="date" id="mk-an-from" value="${esc(state.an.from)}" max="${esc(state.an.to)}" aria-label="Desde" /> <span class="muted">al</span> <input type="date" id="mk-an-to" value="${esc(state.an.to)}" min="${esc(state.an.from)}" aria-label="Hasta" /></label>
      </div>
      <div class="mk-an__end"><button class="btn btn--secondary btn--sm" type="button" data-mk="an-export">Exportar gráficos</button><button class="link-btn" type="button" data-mk="an-how">Cómo se calcula el cambio de porcentaje</button></div>
    </div>
    <section class="card mk-an__card"><h3 class="card__title">Interacción de destinatarios</h3><div class="mk-an__chips">${range}${cmp}</div>
      <div class="mk-metrics">
        ${metric('Enviados', cur.enviados.toLocaleString('es-ES'), deltaHtml(cur.enviados, prev.enviados), `Correos únicos ${cur.n}`)}
        ${metric('Tasa de apertura', pct(cur.tasaApertura), deltaHtml(cur.tasaApertura, prev.tasaApertura), `Aperturas ${cur.aperturas.toLocaleString('es-ES')}`)}
        ${metric('Tasa de clics', pct(cur.tasaClics), deltaHtml(cur.tasaClics, prev.tasaClics), `Clics ${cur.clics.toLocaleString('es-ES')}`)}
        ${metric('Tasa de clickthrough', pct(cur.ctr), deltaHtml(cur.ctr, prev.ctr), 'Clics sobre aperturas')}
      </div></section>
    <section class="card mk-an__card"><h3 class="card__title">Entrega</h3><div class="mk-an__chips">${range}${cmp}</div>
      <div class="mk-metrics">
        ${metric('Tasa de entrega', pct(cur.tasaEntrega), deltaHtml(cur.tasaEntrega, prev.tasaEntrega), `Total de entregados ${cur.entregados.toLocaleString('es-ES')}`)}
        ${metric('Tasa de rebote', pct(cur.tasaRebote), deltaHtml(cur.tasaRebote, prev.tasaRebote), `Rebotes ${cur.rebotes.toLocaleString('es-ES')}`)}
        ${metric('Tasa de cancelación de suscripción', pct(cur.tasaBaja), deltaHtml(cur.tasaBaja, prev.tasaBaja), `Bajas ${cur.bajas}`)}
      </div></section>
    <section class="card mk-an__card"><h3 class="card__title">Motivos de cancelación de la suscripción</h3><div class="mk-an__chips">${range}</div>
      ${cur.bajas ? `<div class="chart chart--donut"><div class="donut" style="background: conic-gradient(${stops})"><span class="donut__hole">${cur.bajas}</span></div><ul class="legend">${reasons.map(([l, v], i) => `<li><span class="legend__dot" style="background:${COLORS[i % COLORS.length]}"></span>${esc(l)} <strong>${v}</strong> <span class="muted">${pct(ratio(v, cur.bajas))}</span></li>`).join('')}</ul></div>` : '<div class="mk-an__empty"><div class="donut donut--empty"><span class="donut__hole"></span></div><p class="muted">No hay datos que mostrar en este periodo. Prueba a cambiar el periodo.</p></div>'}
    </section>
    <section class="card mk-an__card"><h3 class="card__title">Rendimiento a lo largo del tiempo</h3>
      <div class="mk-an__controls"><span class="field mk-an__field">${sel('mk-an-a', RATES, state.an.a)} <span class="muted">y</span> ${sel('mk-an-b', RATES, state.an.b)}</span><span class="field mk-an__field">${sel('mk-an-gran', GRANS, state.an.gran)}</span></div>
      <div class="mk-an__chips"><span class="tag tag--none">Desde ${shortDate(r.from)} hasta ${shortDate(r.to)} | ${GRANS.find(([k]) => k === state.an.gran)[1].replace('mente', '')}</span></div>
      ${lineChartHtml(r.from, r.to)}
    </section>
    <section class="card mk-an__card"><h3 class="card__title">Panel de desempeño</h3>
      <div class="mk-an__controls"><div class="mk-an__chips">${range}</div><div class="search search--sm"><span class="ico ico--search" aria-hidden="true"></span><input type="search" id="mk-an-q" value="${esc(state.an.q)}" placeholder="Buscar correos" aria-label="Buscar correos enviados" /></div></div>
      <div class="table-wrap"><table class="table mk-an__table" id="mk-an-table"><thead><tr><th>Correo</th><th>Fecha de publicación</th><th>Enviados</th><th>Entregados</th><th>Tasa de apertura</th><th>Tasa de clics</th></tr></thead><tbody>${sent.length ? sent.map((e) => `<tr data-id="${esc(e.id)}"><td><a href="#" data-mk="open">${esc(e.nombre)}</a></td><td>${esc(shortDate(e.enviadoAt))}</td><td>${e.enviados.toLocaleString('es-ES')}</td><td>${e.entregados.toLocaleString('es-ES')}</td><td>${pct(e.tasaApertura)}</td><td>${pct(e.tasaClics)}</td></tr>`).join('') : `<tr><td colspan="6" class="muted">${q ? 'Ningún correo coincide con la búsqueda.' : 'No se enviaron correos en este periodo.'}</td></tr>`}</tbody></table></div>
    </section>
  </div>`;
}
function exportAnalyze() {
  const r = anRange();
  const cur = agg(r.from, r.to);
  const prev = agg(r.prevFrom, r.prevTo);
  const lines = [['Métrica', 'Periodo', 'Periodo anterior'].join(';')];
  [['Enviados', 'enviados'], ['Entregados', 'entregados'], ['Aperturas', 'aperturas'], ['Clics', 'clics'], ['Rebotes', 'rebotes'], ['Bajas', 'bajas'], ...RATES].forEach(([l, k]) => {
    const fmt = (v) => (RATES.some(([x]) => x === k) ? Number(v).toFixed(1).replace('.', ',') : v);
    lines.push([l, fmt(cur[k]), fmt(prev[k])].join(';'));
  });
  lines.push('', ['Correo', 'Fecha de publicación', 'Enviados', 'Entregados', 'Aperturas', 'Clics'].join(';'));
  cur.list.forEach((e) => lines.push([`"${e.nombre.replace(/"/g, '""')}"`, shortDate(e.enviadoAt), e.enviados, e.entregados, e.aperturas, e.clics].join(';')));
  download(`analisis-correo-${state.an.from}-a-${state.an.to}.csv`, lines.join('\n'));
  toast('Gráficos exportados a CSV');
}
// «Estado», como HubSpot (capturas del usuario, 18-dic-2026), con el estilo de Omni. HubSpot compara con su punto de
// referencia; Omni compara con el propio historial (decisión del usuario): el promedio de los 12 meses anteriores al
// periodo, o el periodo anterior de la misma duración. «Rebotes» son todos los rebotes (Omni no separa los duros) y no
// hay «Informes de spam» porque Omni no los registra. Hecho por: Orlando Genaro Flores.
const HL_METRICS = [['tasaApertura', 'Aperturas', 1], ['ctr', 'Clickthroughs', 1], ['tasaRebote', 'Rebotes', -1], ['tasaBaja', 'Cancelaciones de suscripción', -1]];
const HL_CMP = [['avg12', 'Tu promedio de los 12 meses anteriores'], ['prev', 'El periodo anterior de la misma duración']];
const HL_PAGE = 6;
const hlRefLabel = () => (state.hl.cmp === 'prev' ? 'Periodo anterior' : 'Tu promedio de 12 meses');
function hlRef(from, to) {
  if (state.hl.cmp === 'prev') return agg(from - (to - from + 1), from - 1, state.hl.tipo);
  const d = new Date(from);
  return agg(new Date(d.getFullYear() - 1, d.getMonth(), d.getDate()).getTime(), from - 1, state.hl.tipo);
}
// 50 = igual que la referencia; más arriba, mejor. Cada métrica aporta lo mismo (las de rebotes y bajas, al revés).
function hlScore(cur, ref) {
  if (!cur.n || !ref.n) return null;
  const parts = HL_METRICS.map(([k, , dir]) => {
    const c = cur[k]; const r = ref[k];
    if (!c && !r) return 50;
    if (dir > 0) return r ? Math.min(100, (50 * c) / r) : 100;
    return c ? Math.min(100, (50 * r) / c) : 100;
  });
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}
const hlLevel = (sc) => (sc === null ? ['No hay suficientes datos', 'tag--none'] : sc >= 55 ? ['Buena', 'tag--done'] : sc >= 45 ? ['Estable', 'tag--open'] : ['Necesita atención', 'tag--high']);
function hlDelta(cur, ref, dir) {
  if (!ref) return '<span class="kpi__delta is-flat">--</span>';
  const d = ((cur - ref) / ref) * 100;
  return `<span class="kpi__delta ${dir * d >= 0 ? 'is-up' : 'is-down'}">${d >= 0 ? '▲' : '▼'} ${pct(Math.abs(d))}</span>`;
}
function hlGauge(sc) {
  const v = sc === null ? 0 : sc;
  return `<svg class="mk-hl__gauge" viewBox="0 0 120 68" width="160" height="91" aria-hidden="true"><path d="M10 60 A50 50 0 0 1 110 60" class="mk-hl__track" pathLength="100"/>${sc === null ? '' : `<path d="M10 60 A50 50 0 0 1 110 60" class="mk-hl__fill" pathLength="100" stroke-dasharray="${v} 100"/>`}</svg>`;
}
function hlMonths() {
  const end = new Date(dayStart(state.hl.to));
  return Array.from({ length: 12 }, (_, i) => {
    const start = new Date(end.getFullYear(), end.getMonth() - 11 + i, 1).getTime();
    const stop = new Date(end.getFullYear(), end.getMonth() - 10 + i, 1).getTime() - 1;
    const m = agg(start, stop, state.hl.tipo); const ref = hlRef(start, stop);
    return { start, end: stop, m, ref, score: hlScore(m, ref) };
  });
}
const monthLabel = (t) => new Date(t).toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
function hlRecs(cur, ref) {
  if (!cur.n || !ref.n) return [];
  const out = [];
  const vs = (k) => `${pct(cur[k])} frente a ${pct(ref[k])} (${hlRefLabel().toLowerCase()})`;
  if (cur.rebotes > 0 && cur.tasaRebote > ref.tasaRebote * 1.2) out.push({ title: 'Tus rebotes subieron', text: `La tasa de rebote es ${vs('tasaRebote')}. Revisa los contactos con direcciones que ya no existen antes del próximo envío.`, href: '../../contacts/', link: 'Revisar contactos' });
  if (cur.bajas > 0 && cur.tasaBaja > ref.tasaBaja * 1.2) out.push({ title: 'Más bajas que de costumbre', text: `La tasa de cancelación de suscripción es ${vs('tasaBaja')}. Revisa la frecuencia de envío y los tipos de suscripción que ofreces.`, href: '../preferences/', link: 'Tipos de suscripción' });
  if (ref.tasaApertura && cur.tasaApertura < ref.tasaApertura * 0.8) out.push({ title: 'Menos aperturas', text: `La tasa de apertura es ${vs('tasaApertura')}. Prueba asuntos más cortos y claros, y un remitente que tus contactos reconozcan.` });
  if (ref.ctr && cur.ctr < ref.ctr * 0.8) out.push({ title: 'Menos clics', text: `El clickthrough es ${vs('ctr')}. Pon un solo botón principal, visible al inicio del correo.` });
  return out;
}
const hlArt = () => `<span class="estate__art">${emptyArtSvg('records', ACT_ICONS.email)}</span>`;
const hlEmpty = (text, extra = '') => `<div class="mk-hl__empty">${hlArt()}<p class="muted">${text}</p>${extra}</div>`;
function renderHealth() {
  const h = state.hl;
  const from = dayStart(h.from); const to = dayStart(h.to) + DAY_MS - 1;
  const cur = agg(from, to, h.tipo); const ref = hlRef(from, to);
  const sc = hlScore(cur, ref); const [lvl, lvlCls] = hlLevel(sc);
  const enough = cur.n > 0 && ref.n > 0;
  const sel = (id, list, value) => `<select id="${id}" class="mk-an__select">${list.map(([k, l]) => `<option value="${k}" ${value === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const tile = ([k, label, dir]) => `<div class="mk-hl__tile"><span class="kpi__label">${label}</span><span class="kpi__value">${cur.n ? pct(cur[k]) : '- %'}</span><div class="mk-hl__ref">${enough ? `${hlDelta(cur[k], ref[k], dir)}<span>${hlRefLabel()}: ${pct(ref[k])}</span>` : '<strong>No hay suficientes datos</strong>'}</div></div>`;
  const months = hlMonths();
  const mk = h.metric;
  const metricLabel = mk === 'score' ? 'Calificación' : HL_METRICS.find(([k]) => k === mk)[1];
  const series = mk === 'score' ? [{ label: 'Tu calificación', color: SERIES[0], val: (b) => b.score }] : [{ label: metricLabel, color: SERIES[0], val: (b) => (b.m.n ? b.m[mk] : null) }, { label: hlRefLabel(), color: SERIES[1], val: (b) => (b.ref.n ? b.ref[mk] : null) }];
  const rows = [...months].reverse();
  const pages = Math.ceil(rows.length / HL_PAGE); const page = Math.min(h.page, pages - 1);
  const cell = (b, k) => (b.m.n ? pct(b.m[k]) : '-');
  const recs = hlRecs(cur, ref); const ri = recs.length ? h.rec % recs.length : 0;
  const bands = (list) => list.filter((x) => ref.tasaApertura && x.entregados);
  const hi = enough ? bands(cur.list).filter((e) => e.tasaApertura >= ref.tasaApertura * 1.2) : [];
  const lo = enough ? bands(cur.list).filter((e) => e.tasaApertura <= ref.tasaApertura * 0.8) : [];
  const segs = new Map();
  if (enough) cur.list.filter((e) => e.destinatarios && e.destinatarios.kind === 'segment').forEach((e) => { const g = segs.get(e.destinatarios.id) || { id: e.destinatarios.id, entregados: 0, aperturas: 0, n: 0 }; g.entregados += e.entregados; g.aperturas += e.aperturas; g.n += 1; segs.set(g.id, g); });
  const segName = (id) => ((recipientOptions().find((o) => o.value === `segment:${id}`) || {}).label || 'Segmento eliminado').replace(/ \(\d+\)$/, '');
  const segRate = (g) => ratio(g.aperturas, g.entregados);
  const segHi = [...segs.values()].filter((g) => g.entregados && segRate(g) >= ref.tasaApertura * 1.2);
  const segLo = [...segs.values()].filter((g) => g.entregados && segRate(g) <= ref.tasaApertura * 0.8);
  const emailList = (list) => `<ul class="mk-hl__list">${list.map((e) => `<li data-id="${esc(e.id)}"><a href="#" data-mk="open">${esc(e.nombre)}</a><span class="muted">Apertura ${pct(e.tasaApertura)}</span></li>`).join('')}</ul>`;
  const segList = (list) => `<ul class="mk-hl__list">${list.map((g) => `<li><span>${esc(segName(g.id))}</span><span class="muted">Apertura ${pct(segRate(g))} · ${g.n} ${g.n === 1 ? 'envío' : 'envíos'}</span></li>`).join('')}</ul>`;
  const review = '<button class="link-btn" type="button" data-mk="hl-top">Revisar el estado del correo</button>';
  const navItem = (k, l) => `<button class="mk-hl__nav-item${mk === k ? ' is-active' : ''}" type="button" data-hl-metric="${k}">${l}</button>`;
  return `<div class="mk-an mk-hl">
    <section class="mk-hl__intro" id="mk-hl-top">
      <h2>Monitoriza el estado de tu correo</h2>
      <p>El estado de tus correos mide tu reputación como remitente: si tus envíos llegan, se abren y no generan rebotes ni bajas. La calificación compara este periodo con tu propio historial para ayudarte a ver qué mejorar.</p>
      <div class="mk-hl__cmp"><span>Comparar con:</span><div>${HL_CMP.map(([k, l]) => `<label class="ibs__radio"><input type="radio" name="mk-hl-cmp" value="${k}" ${h.cmp === k ? 'checked' : ''} /> ${l}</label>`).join('')}</div></div>
    </section>
    <div class="mk-an__bar"><div class="mk-an__filters">
      <label class="field mk-an__field"><span>Tipo de correo:</span>${sel('mk-hl-tipo', [['', 'Todos los tipos de correo'], ...Object.entries(TIPOS)], h.tipo)}</label>
      <label class="field mk-an__field"><span>Periodo:</span><input type="date" id="mk-hl-from" value="${esc(h.from)}" max="${esc(h.to)}" aria-label="Desde" /> <span class="muted">al</span> <input type="date" id="mk-hl-to" value="${esc(h.to)}" min="${esc(h.from)}" aria-label="Hasta" /></label>
    </div></div>
    <section class="card mk-an__card mk-hl__summary">
      <div class="mk-hl__score"><span class="kpi__label">Tu calificación</span>${hlGauge(sc)}<span class="kpi__value">${sc === null ? '-' : sc}</span><span class="tag ${lvlCls}">${lvl}</span><span class="muted">${esc(shortDate(from))} - ${esc(shortDate(to))}</span></div>
      <div class="mk-hl__tiles">${HL_METRICS.map(tile).join('')}<div class="mk-hl__tile"><span class="kpi__label">Correos enviados</span><span class="kpi__value">${cur.enviados.toLocaleString('es-ES')}</span><div class="mk-hl__ref"><span>${cur.n} ${cur.n === 1 ? 'correo único' : 'correos únicos'}</span></div></div></div>
    </section>
    <section class="card mk-an__card mk-hl__detail">
      <nav class="mk-hl__nav" aria-label="Métricas del estado"><h4>Resumen</h4>${navItem('score', 'Calificación a lo largo del tiempo')}<h4>Métricas</h4>${HL_METRICS.map(([k, l]) => navItem(k, l)).join('')}</nav>
      <div class="mk-hl__main">
        <h3 class="card__title">${metricLabel} a lo largo del tiempo</h3>
        ${lineChart(months, series, mk === 'score' ? { fmt: (v) => String(v), unit: '', top: 100, xLabel: (b) => monthLabel(b.start), caption: 'Mes' } : { xLabel: (b) => monthLabel(b.start), caption: 'Mes' })}
        <div class="table-wrap"><table class="table mk-hl__table" id="mk-hl-table"><thead><tr><th>Mes</th><th>Calificación de estado</th>${HL_METRICS.map(([, l]) => `<th>${l.replace(' de suscripción', '')}</th>`).join('')}<th>Enviados</th></tr></thead><tbody>${rows.slice(page * HL_PAGE, page * HL_PAGE + HL_PAGE).map((b) => { const [l, c] = hlLevel(b.score); return `<tr><td>${esc(monthLabel(b.start))}</td><td><span class="tag ${c}">${b.score === null ? 'Sin datos' : `${b.score} · ${l}`}</span></td>${HL_METRICS.map(([k]) => `<td>${cell(b, k)}</td>`).join('')}<td>${b.m.enviados.toLocaleString('es-ES')}</td></tr>`; }).join('')}</tbody></table></div>
        <div class="mk-hl__pager"><button class="link-btn" type="button" data-hl-page="-1" ${page === 0 ? 'disabled' : ''}>‹ Anterior</button><span class="muted">${page + 1} de ${pages}</span><button class="link-btn" type="button" data-hl-page="1" ${page >= pages - 1 ? 'disabled' : ''}>Siguiente ›</button></div>
      </div>
    </section>
    <section class="card mk-an__card mk-hl__recs"><h3 class="card__title">Recomendaciones para ti</h3>
      <div class="mk-hl__carousel"><button class="icon-btn" type="button" data-hl-rec="-1" aria-label="Recomendación anterior" ${recs.length > 1 ? '' : 'disabled'}>‹</button>
        <div class="mk-hl__rec">${recs.length ? `<strong>${esc(recs[ri].title)}</strong><p>${esc(recs[ri].text)}</p>${recs[ri].href ? `<a class="link-btn" href="${recs[ri].href}">${recs[ri].link}</a>` : ''}<span class="muted">${ri + 1} de ${recs.length}</span>` : `<strong>No hay recomendaciones hoy</strong><p>${enough ? 'Buen trabajo.' : 'Cuando haya envíos en el periodo y en tu historial, aquí verás qué mejorar.'}</p>${hlArt()}`}</div>
        <button class="icon-btn" type="button" data-hl-rec="1" aria-label="Recomendación siguiente" ${recs.length > 1 ? '' : 'disabled'}>›</button></div>
    </section>
    <section class="card mk-an__card"><h3 class="card__title">Correos con alto y bajo rendimiento</h3><p class="muted">Tasa de apertura al menos un 20 % por encima o por debajo de ${hlRefLabel().toLowerCase()}${ref.n ? ` (${pct(ref.tasaApertura)})` : ''}.</p>
      <div class="mk-hl__split"><div><h4>Correos con alto rendimiento</h4>${hi.length ? emailList(hi) : hlEmpty('No hubo correos con alto rendimiento.', review)}</div><div><h4>Correos con bajo rendimiento</h4>${lo.length ? emailList(lo) : hlEmpty('No hubo correos con bajo rendimiento. ¡Excelente trabajo!')}</div></div>
    </section>
    <section class="card mk-an__card"><h3 class="card__title">Segmentos de contactos con rendimiento alto y bajo</h3><p class="muted">Correos enviados a un segmento, con la misma regla.</p>
      <div class="mk-hl__split"><div><h4>Segmentos de contactos con rendimiento alto</h4>${segHi.length ? segList(segHi) : hlEmpty('No hubo segmentos de contactos con rendimiento alto.', review)}</div><div><h4>Segmentos de contactos con rendimiento bajo</h4>${segLo.length ? segList(segLo) : hlEmpty('No hubo segmentos de contactos con rendimiento bajo. ¡Buen trabajo!')}</div></div>
    </section>
    <section class="card mk-an__card mk-hl__guide"><div><h3 class="card__title">¿Deseas construir la mejor reputación para el correo?</h3><p>Nuestra guía de buenas prácticas reúne lo que necesitas para que tus correos lleguen, se abran y no terminen en bajas.</p><button class="btn btn--secondary" type="button" data-mk="hl-guide">Comenzar</button></div>${hlArt()}</section>
  </div>`;
}
const HL_GUIDE = [
  ['Envía solo a quien lo pidió', 'Usa contactos que aceptaron recibir tus correos; no compres ni copies listas.'],
  ['Limpia tus contactos', 'Quita las direcciones que rebotan y los contactos que llevan meses sin abrir nada.'],
  ['Cuida el asunto y el remitente', 'Un asunto corto y claro, y un remitente que tus contactos reconozcan (por ejemplo, «Megaglass»).'],
  ['Un objetivo por correo', 'Un mensaje y un botón principal, visible al inicio.'],
  ['Respeta la frecuencia', 'Envía con un ritmo constante; muchos correos seguidos provocan bajas.'],
  ['Facilita la baja', 'El enlace para cancelar la suscripción siempre visible; mejor una baja que una queja.'],
  ['Revisa el estado cada mes', 'Mira aquí tu calificación y atiende las recomendaciones.'],
];
// Diálogos de «Administrar»: crear vista, todas las vistas, carpetas y filtros avanzados.
function openViewDialog() {
  modal('Crear vista', `<label class="field"><span>Nombre de la vista</span><input id="mk-view-name" maxlength="80" placeholder="Por ejemplo: Boletines enviados" /></label><p class="muted">La vista nueva guarda los filtros y la búsqueda que tienes ahora.</p>`, '<button class="btn btn--primary" type="button" data-mk="view-create-save">Crear</button><button class="btn btn--ghost" type="button" data-bm="close">Cancelar</button>');
  const f = $('mk-view-name'); if (f) f.focus();
}
function openAllViews() {
  const rowsHtml = allViews().map((v) => `<tr><td><a href="#" data-vid="${esc(v.id)}">${esc(v.name)}</a>${v.id === state.vid ? ' <span class="tag tag--none">Actual</span>' : ''}</td><td>${v.standard ? 'Sistema' : ownerHtml(v.createdBy || ME)}</td><td>${v.updatedAt ? esc(formatDate(v.updatedAt)) : '—'}</td><td>${v.standard ? '' : `<button class="link-btn" type="button" data-del-view="${esc(v.id)}">Eliminar</button>`}</td></tr>`).join('');
  modal('Todas las vistas', `<div class="table-wrap"><table class="table"><thead><tr><th>Nombre</th><th>Creada por</th><th>Última actualización</th><th></th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`, '<button class="btn btn--primary" type="button" data-mk="view-create">Crear vista</button><button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>', { wide: true });
}
function openFolders() {
  const list = folders();
  const n = (f) => emails().filter((e) => e.carpeta === f).length;
  modal('Carpetas', `<div class="mk-folders"><button class="menu__item${!state.folder ? ' is-active' : ''}" type="button" data-folder-pick="">Todos los correos <span class="muted">${emails().length}</span></button>${list.map((f) => `<button class="menu__item${state.folder === f ? ' is-active' : ''}" type="button" data-folder-pick="${esc(f)}">${esc(f)} <span class="muted">${n(f)}</span></button>`).join('')}${list.length ? '' : '<p class="muted">Todavía no hay carpetas: asigna una desde el editor del correo.</p>'}</div>`, '<button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>');
}
function openAdvanced() {
  const people = [...new Set(emails().map((e) => e.updatedBy).filter(Boolean))].sort();
  const sel = (id, label, opts, cur) => `<label class="field"><span>${label}</span><select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  modal('Filtros avanzados', `${sel('mk-adv-tipo', 'Tipo de correo', [['', 'Todos los tipos'], ...Object.entries(TIPOS)], state.tipo)}${sel('mk-adv-folder', 'Carpeta', [['', 'Todas las carpetas'], ...folders().map((f) => [f, f])], state.folder)}${sel('mk-adv-by', 'Actualizado por', [['', 'Cualquiera'], ...people.map((p) => [p, p])], state.by)}<label class="field"><span>Actualizado desde</span><input type="date" id="mk-adv-since" value="${esc(state.since)}" /></label>`, '<button class="btn btn--primary" type="button" data-mk="advanced-apply">Aplicar filtros</button><button class="btn btn--ghost" type="button" data-bm="close">Cancelar</button>');
}

// ---------- Crear correo: sending method ----------
// «Crear correo» (captura del usuario, 18-dic-2026): un panel lateral con el método de envío en tarjetas, como
// HubSpot; elegir una tarjeta lleva a las plantillas. Hecho por: Orlando Genaro Flores.
const METHODS = [
  ['normal', 'Normal', 'Enviar a una lista de contactos. Estos correos pueden enviarse de forma inmediata o programada.', ACT_ICONS.email],
  ['automatizado', 'Automatizado', 'Enviar a través de una automatización. Estos correos pueden añadirse a workflows.', ACT_ICONS.workflow],
  ['blog', 'Blog', 'Enviar correos electrónicos automáticos para compartir nuevas entradas de blog.', ACT_ICONS.note],
];
function openCreate() {
  const d = openDrawer({ title: 'Crear correo', body: `<p class="mk-methods__label">Método de envío</p><div class="mk-methods">${METHODS.map(([k, t, desc, icon]) => `<button class="mk-method" type="button" data-method="${k}"><span class="mk-method__art" aria-hidden="true">${emptyArtSvg('records', icon)}</span><span><strong>${t}</strong><small>${desc}</small></span></button>`).join('')}</div>`, foot: '' });
  d.el.classList.add('mk-create');
  d.el.addEventListener('click', (e) => { const m = e.target.closest('[data-method]'); if (!m) return; state.pendingTipo = m.dataset.method; d.close(); state.tplCat = ''; state.tplQ = ''; go('templates'); });
}

// ---------- Seleccionar plantilla ----------
function savedTemplates() {
  return emails().filter((e) => (e.contenido || []).length).map((e) => ({ id: `saved:${e.id}`, nombre: e.nombre, categoria: 'Guardadas', descripcion: `Contenido de «${e.nombre}» (${e.contenido.length} módulos)`, header: e.plantilla !== 'plain', modules: () => cloneModules(e.contenido), plantilla: e.plantilla }));
}
const allTemplates = () => [...TEMPLATES, ...savedTemplates()];
function renderTemplates() {
  root.innerHTML = `
    <div class="page-head"><div><button class="link-btn" type="button" data-mk="back">← Volver a Correo</button><h1 class="page-title">Seleccionar plantilla</h1></div><div class="page-head__actions"><button class="btn btn--ghost" type="button" data-mk="blank">Empezar de cero</button></div></div>
    ${templatesBody()}`;
}
// La galería de plantillas: al crear un correo y en la pestaña «Plantillas».
function templatesBody() {
  const q = state.tplQ.trim().toLowerCase();
  const list = allTemplates().filter((t) => (!state.tplCat || t.categoria === state.tplCat) && (!q || `${t.nombre} ${t.descripcion}`.toLowerCase().includes(q)));
  const thumb = (t) => `<div class="mk-tpl__thumb">${t.header ? `<div class="mk-tpl__thumbbar" style="background:${BRAND.primary}">MEGAGLASS</div>` : ''}${(t.modules ? t.modules() : []).slice(0, 4).map((m) => `<div class="mk-tpl__line mk-tpl__line--${m.type}"></div>`).join('')}</div>`;
  return `
    <div class="mk-tpl">
      <aside class="mk-tpl__cats"><button class="mk-tpl__cat${!state.tplCat ? ' is-active' : ''}" type="button" data-cat="">Todas las plantillas</button>${TEMPLATE_CATEGORIES.map((c) => `<button class="mk-tpl__cat${state.tplCat === c ? ' is-active' : ''}" type="button" data-cat="${esc(c)}">${esc(c)} <span class="muted">${allTemplates().filter((t) => t.categoria === c).length}</span></button>`).join('')}</aside>
      <section class="mk-tpl__main">
        <div class="search search--sm mk-tpl__search"><span class="ico ico--search" aria-hidden="true"></span><input type="search" id="tpl-q" value="${esc(state.tplQ)}" placeholder="Buscar plantillas" aria-label="Buscar plantillas" /></div>
        <div class="mk-tpl__grid">${list.length ? list.map((t) => `<article class="mk-tpl__card" data-tpl="${esc(t.id)}">${thumb(t)}<h3>${esc(t.nombre)}</h3><p class="muted">${esc(t.categoria)} · ${esc(t.descripcion)}</p><div class="mk-tpl__btns"><button class="btn btn--ghost btn--sm" type="button" data-mk="tpl-preview">Vista previa</button><button class="btn btn--primary btn--sm" type="button" data-mk="tpl-use">Usar plantilla</button></div></article>`).join('') : '<p class="muted">Ninguna plantilla coincide.</p>'}</div>
      </section>
    </div>`;
}
function previewHtml(html, title) {
  modal(title, `<iframe class="mk-preview" title="Vista previa del correo" srcdoc="${esc(html)}"></iframe>`, '<button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>', { wide: true });
}
function useTemplate(tplId) {
  const t = allTemplates().find((x) => x.id === tplId);
  const base = tplId.startsWith('saved:') ? emailById(tplId.slice(6)) : null;
  const e = createEmail({ nombre: t ? (base ? `${base.nombre} (copia)` : t.nombre) : 'Correo sin título', tipo: state.pendingTipo, plantilla: t && !base ? t.id : 'blank', asunto: base ? base.asunto : '', deNombre: base ? base.deNombre : 'Megaglass', deEmail: base ? base.deEmail : 'hola@megaglass.us', carpeta: base ? base.carpeta : '', destinatarios: base ? { ...base.destinatarios } : { kind: 'all' } });
  if (t && (base || t.modules)) updateEmail(e.id, { contenido: t.modules(), plantilla: base ? base.plantilla : t.id });
  state.id = e.id;
  state.editing = null;
  go('editor');
  toast('Correo creado');
}

// ---------- Editor ----------
const current = () => (state.id ? emailById(state.id) : null);
function scheduleSave() {
  state.saveStatus = 'Guardando…';
  const s = $('mk-savestatus'); if (s) s.textContent = state.saveStatus;
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(saveNow, 800);
}
function saveNow() {
  clearTimeout(state.saveTimer);
  const e = current();
  if (!e || !$('mk-name')) return;
  updateEmail(e.id, { nombre: $('mk-name').value.trim() || 'Correo sin título', asunto: $('mk-subject').value, deNombre: $('mk-from-name').value, deEmail: $('mk-from-email').value, destinatarios: destinatariosFromValue($('mk-to').value) });
  const d = new Date();
  state.saveStatus = `Guardado ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const s = $('mk-savestatus'); if (s) s.textContent = state.saveStatus;
}
function moduleForm(m) {
  const p = m.props;
  const f = (prop, label, kind = 'text', extra = '') => `<label class="field"><span>${esc(label)}</span>${kind === 'textarea' ? `<textarea data-prop="${prop}" rows="4">${esc(p[prop] || '')}</textarea>` : `<input data-prop="${prop}" type="${kind}" value="${esc(p[prop] ?? '')}" ${extra} />`}</label>`;
  let fields = '';
  if (m.type === 'text') fields = f('html', 'Texto (admite HTML sencillo: <p>, <h1>, <strong>, <a>)', 'textarea');
  else if (m.type === 'button') fields = f('label', 'Texto del botón') + f('url', 'Enlace', 'url') + `<label class="field"><span>Alineación</span><select data-prop="align">${['left', 'center', 'right'].map((a) => `<option value="${a}" ${p.align === a ? 'selected' : ''}>${{ left: 'Izquierda', center: 'Centro', right: 'Derecha' }[a]}</option>`).join('')}</select></label>`;
  else if (m.type === 'social') fields = f('facebook', 'Facebook', 'url') + f('instagram', 'Instagram', 'url') + f('linkedin', 'LinkedIn', 'url');
  else if (m.type === 'html') fields = f('code', 'Código HTML', 'textarea');
  else if (m.type === 'image') fields = f('src', 'URL de la imagen', 'url') + f('alt', 'Texto alternativo') + f('width', 'Ancho (%)', 'number', 'min="10" max="100"');
  else if (m.type === 'video') fields = f('url', 'URL del video', 'url') + f('caption', 'Texto del enlace');
  else fields = '<p class="muted">Este módulo no tiene opciones.</p>';
  return `<div class="mk-module__form" data-form="${esc(m.id)}">${fields}<div class="mk-module__formfoot"><button class="btn btn--primary btn--sm" type="button" data-mk="done">Listo</button></div></div>`;
}
function renderEditor() {
  const e = current();
  if (!e) { state.view = 'manage'; renderManage(); return; }
  const palette = state.addTab === 'modules'
    ? MODULE_GROUPS.map((g) => `<div class="mk-add__group"><h4>${g}</h4>${Object.entries(MODULE_DEFS).filter(([, d]) => d.group === g).map(([k, d]) => `<button class="mk-mod" type="button" draggable="true" data-mod="${k}" title="Arrastra al lienzo o haz clic para añadir al final"><span class="mk-mod__ico" aria-hidden="true">${d.icon}</span>${d.label}</button>`).join('')}</div>`).join('')
    : `<div class="mk-add__group"><h4>Secciones</h4>${SECTIONS.map((s) => `<button class="mk-mod" type="button" draggable="true" data-section="${s.id}"><span class="mk-mod__ico" aria-hidden="true">☰</span>${s.label}</button>`).join('')}</div>`;
  const zone = (i) => `<div class="mz" data-index="${i}">Soltar contenido aquí</div>`;
  root.innerHTML = `
    <div class="mk-editor">
      <header class="mk-editor__bar">
        <button class="link-btn" type="button" data-mk="back">← Volver</button>
        <input class="mk-editor__name" id="mk-name" value="${esc(e.nombre)}" aria-label="Nombre del correo" />
        <span class="muted mk-editor__status" id="mk-savestatus">${esc(state.saveStatus || 'Guardado')}</span>
        <span class="tag ${e.estado === 'enviado' ? 'tag--done' : 'tag--none'}">${ESTADOS[e.estado]}</span>
        <div class="mk-editor__btns"><button class="btn btn--ghost btn--sm" type="button" data-mk="save">Guardar</button><button class="btn btn--ghost btn--sm" type="button" data-mk="preview">Vista previa y prueba</button><button class="btn btn--primary btn--sm" type="button" data-mk="review">Revisar y enviar</button></div>
      </header>
      <div class="mk-editor__body">
        <aside class="mk-add">
          <h3>Agregar</h3>
          <div class="mk-add__tabs"><button class="mk-add__tab${state.addTab === 'modules' ? ' is-active' : ''}" type="button" data-addtab="modules">Módulos</button><button class="mk-add__tab${state.addTab === 'sections' ? ' is-active' : ''}" type="button" data-addtab="sections">Secciones</button></div>
          <div id="mk-add-list">${palette}</div>
        </aside>
        <section class="mk-canvas-wrap">
          <div class="card mk-head">
            <label class="field"><span>Enviar a</span><select id="mk-to">${recipientOptions().map((o) => `<option value="${esc(o.value)}" ${destinatariosValue(e.destinatarios) === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>
            <div class="mk-head__row"><label class="field"><span>De (nombre)</span><input id="mk-from-name" value="${esc(e.deNombre)}" /></label><label class="field"><span>De (correo)</span><input id="mk-from-email" type="email" value="${esc(e.deEmail)}" /></label></div>
            <label class="field"><span>Asunto</span><input id="mk-subject" value="${esc(e.asunto)}" placeholder="Asunto del correo" /></label>
          </div>
          <div class="mk-canvas" id="mk-canvas">
            ${e.plantilla !== 'plain' ? `<div class="mk-canvas__brand" style="background:${BRAND.primary}">MEGAGLASS</div>` : ''}
            ${zone(0)}
            ${(e.contenido || []).map((m, i) => `<div class="mk-module${state.editing === m.id ? ' is-editing' : ''}" data-mid="${esc(m.id)}" draggable="true">
              <div class="mk-module__tools"><span class="mk-module__type">${MODULE_DEFS[m.type] ? MODULE_DEFS[m.type].label : m.type}</span><span><button type="button" data-mv="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>${ACT_ICONS['sort-asc']}</button><button type="button" data-mv="1" aria-label="Bajar" ${i === e.contenido.length - 1 ? 'disabled' : ''}>${ACT_ICONS['sort-desc']}</button><button type="button" data-del aria-label="Quitar módulo">×</button></span></div>
              <div class="mk-module__view">${moduleHtml(m)}</div>
              ${state.editing === m.id ? moduleForm(m) : ''}
            </div>${zone(i + 1)}`).join('')}
            <div class="mk-canvas__footer">${esc(BRAND.address)}<br /><span>Darme de baja</span> · <span>Gestionar preferencias</span></div>
          </div>
        </section>
      </div>
    </div>`;
}
function insertModules(mods, index) {
  const e = current();
  if (!e) return;
  const list = (e.contenido || []).slice();
  const i = Math.max(0, Math.min(Number(index) || 0, list.length));
  list.splice(i, 0, ...mods);
  updateEmail(e.id, { contenido: list });
  state.editing = mods.length === 1 ? mods[0].id : null;
  renderEditor();
}
function moveModule(id, to) {
  const e = current();
  const list = (e.contenido || []).slice();
  const from = list.findIndex((m) => m.id === id);
  if (from < 0) return;
  const [m] = list.splice(from, 1);
  list.splice(Math.max(0, Math.min(to > from ? to - 1 : to, list.length)), 0, m);
  updateEmail(e.id, { contenido: list });
  renderEditor();
}
function openPreview() {
  saveNow();
  const e = current();
  modal('Vista previa y prueba', `<iframe class="mk-preview" title="Vista previa del correo" srcdoc="${esc(renderEmailHtml(e))}"></iframe>
    <form class="mk-test" id="mk-test"><label class="field"><span>Enviar un correo de prueba a</span><input name="to" type="email" placeholder="tu@correo.com" required /></label><button class="btn btn--ghost btn--sm" type="submit">Enviar prueba</button></form>
    <p class="muted">La prueba se simula: no sale ningún correo real de esta versión.</p>`, '<button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>', { wide: true });
}

// ---------- Revisar y enviar ----------
function renderReview() {
  const e = current();
  if (!e) { state.view = 'manage'; renderManage(); return; }
  const items = checklist(e);
  const ok = items.every((c) => c.ok);
  const n = recipientsOf(e).length;
  root.innerHTML = `
    <div class="mk-review">
      <button class="link-btn" type="button" data-mk="back-editor">← Volver al editor</button>
      <h1>Revisar y enviar</h1>
      <p class="muted">${esc(e.nombre)}</p>
      <ul class="table__check">${items.map((c) => `<li class="mk-check__item${c.ok ? ' is-ok' : ' is-bad'}"><span class="mk-check__ico" aria-hidden="true">${c.ok ? '✓' : '!'}</span><div><strong>${esc(c.label)}</strong><div class="muted">${esc(c.detail)}</div></div></li>`).join('')}</ul>
      <p>${excludedRecipientsOf(e).length} contactos no recibirán este correo por estar dados de baja</p>
      <div class="card mk-send">
        <h3 class="card__title">Envío</h3>
        <label class="mk-send__opt"><input type="radio" name="when" value="now" checked /> Enviar ahora</label>
        <label class="mk-send__opt"><input type="radio" name="when" value="later" /> Programar</label>
        <input type="datetime-local" id="mk-when" aria-label="Fecha y hora de envío" disabled />
        <p class="muted">Esta versión no envía correos reales: el correo pasa a «Enviado» con ${n} ${n === 1 ? 'destinatario' : 'destinatarios'}, se registran sus métricas y cada contacto recibe la actividad «Correo de marketing» en su cronología.</p>
        <button class="btn btn--primary" type="button" data-mk="send" ${ok ? '' : 'disabled'}>Enviar ahora</button>
      </div>
    </div>`;
}

// ---------- navigation ----------
function go(view) {
  state.view = view;
  syncUrl();
  render();
}
function render() {
  closeModal();
  if (state.view === 'templates') renderTemplates();
  else if (state.view === 'editor') renderEditor();
  else if (state.view === 'review') renderReview();
  else renderManage();
}

// ---------- events ----------
root.addEventListener('click', (e) => {
  const sortBtn = e.target.closest('[data-sort]');
  if (sortBtn) { const k = sortBtn.dataset.sort; state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : (k === 'nombre' || k === 'updatedBy' ? 1 : -1) }; renderManage(); return; }
  const viewTab = e.target.closest('[data-view]');
  if (viewTab) { closeMenus(); state.view = viewTab.dataset.view; if (state.view === 'library') { state.tplCat = ''; state.tplQ = ''; } syncUrl(); renderManage(); return; }
  const closeView = e.target.closest('[data-close-view]');
  if (closeView) { const s = viewStore(); s.open = s.open.filter((id) => id !== closeView.dataset.closeView); saveViewStore(s); if (state.vid === closeView.dataset.closeView) setView(s.open[0]); syncUrl(); renderManage(); return; }
  const vtab = e.target.closest('[data-vid]');
  if (vtab) { e.preventDefault(); closeMenus(); closeModal(); setView(vtab.dataset.vid); syncUrl(); renderManage(); return; }
  const quick = e.target.closest('[data-quick]');
  if (quick) { closeMenus(); state.quick.add(quick.dataset.quick); renderManage(); const chip = $(`mk-${quick.dataset.quick}`); const btn = chip && chip.querySelector('.qchip'); if (btn) btn.click(); return; }
  const folderPick = e.target.closest('[data-folder-pick]');
  if (folderPick) { state.folder = folderPick.dataset.folderPick; if (state.folder) state.quick.add('folder'); state.page = 1; closeModal(); renderManage(); return; }
  const delView = e.target.closest('[data-del-view]');
  if (delView) { const id = delView.dataset.delView; const v = viewById(id); if (v && window.confirm(`¿Eliminar la vista «${v.name}»?`)) { const s = viewStore(); s.custom = s.custom.filter((x) => x.id !== id); s.open = s.open.filter((x) => x !== id); saveViewStore(s); if (state.vid === id) setView(s.open[0] || 'all'); renderManage(); openAllViews(); toast('Vista eliminada'); } return; }
  const cat = e.target.closest('[data-cat]');
  if (cat) { state.tplCat = cat.dataset.cat; if (state.view === 'library') renderManage(); else renderTemplates(); return; }
  const addTab = e.target.closest('[data-addtab]');
  if (addTab) { state.addTab = addTab.dataset.addtab; renderEditor(); return; }
  const mod = e.target.closest('.mk-mod');
  if (mod) { const n = (current().contenido || []).length; insertModules(mod.dataset.mod ? [newModule(mod.dataset.mod)] : SECTIONS.find((s) => s.id === mod.dataset.section).build(), n); return; }
  const mv = e.target.closest('[data-mv]');
  if (mv) { const mid = mv.closest('.mk-module').dataset.mid; const list = current().contenido; const i = list.findIndex((m) => m.id === mid); moveModule(mid, i + Number(mv.dataset.mv) + (Number(mv.dataset.mv) > 0 ? 1 : 0)); return; }
  const del = e.target.closest('[data-del]');
  if (del) { const mid = del.closest('.mk-module').dataset.mid; const ce = current(); updateEmail(ce.id, { contenido: ce.contenido.filter((m) => m.id !== mid) }); if (state.editing === mid) state.editing = null; renderEditor(); return; }
  const modEl = e.target.closest('.mk-module');
  if (modEl && !e.target.closest('.mk-module__form') && !e.target.closest('[data-mk]')) { state.editing = state.editing === modEl.dataset.mid ? null : modEl.dataset.mid; renderEditor(); return; }
  const hlm = e.target.closest('[data-hl-metric]');
  if (hlm) { state.hl.metric = hlm.dataset.hlMetric; renderManage(); return; }
  const hlp = e.target.closest('[data-hl-page]');
  if (hlp) { state.hl.page = Math.max(0, state.hl.page + Number(hlp.dataset.hlPage)); renderManage(); return; }
  const hlr = e.target.closest('[data-hl-rec]');
  if (hlr) { state.hl.rec += Number(hlr.dataset.hlRec) + 100; renderManage(); return; }
  const act = e.target.closest('[data-mk]');
  if (!act) return;
  const a = act.dataset.mk;
  const row = act.closest('tr[data-id], li[data-id]');
  const rowId = row ? row.dataset.id : null;
  if (a === 'create') openCreate();
  else if (a === 'blank') useTemplate('blank');
  else if (a === 'tpl-use') { if (state.view === 'library') state.pendingTipo = 'normal'; useTemplate(act.closest('[data-tpl]').dataset.tpl); }
  else if (a === 'tpl-preview') { const t = allTemplates().find((x) => x.id === act.closest('[data-tpl]').dataset.tpl); previewHtml(renderEmailHtml({ nombre: t.nombre, asunto: t.nombre, plantilla: t.header ? t.id : 'plain', contenido: t.modules() }), t.nombre); }
  else if (a === 'back') { if (state.view === 'editor') saveNow(); state.id = null; go('manage'); }
  else if (a === 'back-editor') go('editor');
  else if (a === 'open' || a === 'edit') { e.preventDefault(); state.id = rowId; state.editing = null; state.saveStatus = ''; go('editor'); }
  else if (a === 'clone') { const c = cloneEmail(rowId); toast(`Correo clonado: ${c.nombre}`); renderManage(); }
  else if (a === 'archive') { const was = emailById(rowId).estado; closeMenus(); archiveEmail(rowId, was !== 'archivado'); toast(was !== 'archivado' ? 'Correo archivado' : 'Correo desarchivado'); renderManage(); }
  else if (a === 'delete') { closeMenus(); const em = emailById(rowId); if (window.confirm(`¿Eliminar «${em.nombre}»? Esta acción no se puede deshacer.`)) { deleteEmail(rowId); toast('Correo eliminado'); renderManage(); } }
  else if (a === 'export') { closeMenus(); const em = emailById(rowId); const cols = ['nombre', 'asunto', 'estado', 'tipo', 'enviados', 'entregados', 'aperturas', 'clics', 'tasaEntrega', 'tasaApertura', 'tasaClics', 'enviadoAt', 'updatedAt', 'updatedBy']; download(`correo-${em.id}.csv`, `${cols.join(';')}\n${cols.map((k) => `"${String(em[k] ?? '').replace(/"/g, '""')}"`).join(';')}`); toast('Exportado a CSV'); }
  else if (a === 'clear-filters') { state.folder = ''; state.tipo = ''; state.by = ''; state.q = ''; state.since = ''; state.page = 1; renderManage(); }
  else if (a === 'view-reset') { setView(state.vid); renderManage(); }
  else if (a === 'view-create') { closeMenus(); openViewDialog(); }
  else if (a === 'view-create-save') {
    const name = $('mk-view-name').value.trim();
    if (!name) { toast('Escribe el nombre de la vista.'); return; }
    const s = viewStore();
    if (STD_VIEWS.length + s.custom.length >= VIEW_LIMIT) { toast(`Puedes tener hasta ${VIEW_LIMIT} vistas.`); return; }
    const v = { id: `v-${Date.now().toString(36)}`, name, ...FILTER_KEYS.reduce((o, k) => ({ ...o, [k]: state[k] || (k === 'estado' ? 'all' : '') }), {}), createdBy: ME, updatedAt: new Date().toISOString() };
    s.custom.push(v); s.open.push(v.id); saveViewStore(s);
    closeModal(); setView(v.id); syncUrl(); renderManage(); toast(`Vista «${name}» creada`);
  }
  else if (a === 'view-save') { const s = viewStore(); const v = s.custom.find((x) => x.id === state.vid); if (v) { FILTER_KEYS.forEach((k) => { v[k] = state[k] || (k === 'estado' ? 'all' : ''); }); v.updatedAt = new Date().toISOString(); saveViewStore(s); renderManage(); toast(`Vista «${v.name}» guardada`); } }
  else if (a === 'an-export') exportAnalyze();
  else if (a === 'hl-top') { const t = $('mk-hl-top'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (a === 'hl-guide') modal('Buenas prácticas para el correo', `<ol class="mk-hl__guide-list">${HL_GUIDE.map(([t, d]) => `<li><strong>${t}</strong><span class="muted">${d}</span></li>`).join('')}</ol>`, '<button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>');
  else if (a === 'an-how') modal('Cómo se calcula el cambio de porcentaje', '<p>Cada métrica se compara con el periodo anterior de la misma duración (por ejemplo, del 18/11 al 18/12 se compara con los 31 días anteriores al 18/11).</p><p>El cambio es la diferencia entre los dos valores dividida entre el valor anterior. Si en el periodo anterior el valor fue 0, no hay cambio que mostrar y aparece «--».</p><p>Las tasas usan los correos enviados en cada periodo; las bajas, la fecha en que cada contacto se dio de baja.</p>', '<button class="btn btn--ghost" type="button" data-bm="close">Cerrar</button>');
  else if (a === 'all-views') { e.preventDefault(); openAllViews(); }
  else if (a === 'folders') openFolders();
  else if (a === 'advanced') openAdvanced();
  else if (a === 'advanced-apply') { state.folder = $('mk-adv-folder').value; state.tipo = $('mk-adv-tipo').value; state.by = $('mk-adv-by').value; state.since = $('mk-adv-since').value; if (state.folder) state.quick.add('folder'); if (state.by) state.quick.add('by'); state.page = 1; closeModal(); renderManage(); }
  else if (a.startsWith('bulk-')) {
    closeMenus();
    const ids = [...state.sel].filter((id) => emailById(id));
    if (!ids.length) { toast('Marca uno o más correos.'); return; }
    if (a === 'bulk-archive' || a === 'bulk-unarchive') { const on = a === 'bulk-archive'; let n = 0; ids.forEach((id) => { const em = emailById(id); if ((em.estado === 'archivado') !== on) { archiveEmail(id, on); n += 1; } }); toast(`${n} ${n === 1 ? 'correo' : 'correos'} ${on ? (n === 1 ? 'archivado' : 'archivados') : (n === 1 ? 'desarchivado' : 'desarchivados')}`); }
    else if (a === 'bulk-export') { const cols = ['nombre', 'asunto', 'estado', 'tipo', 'enviados', 'entregados', 'aperturas', 'clics', 'tasaEntrega', 'tasaApertura', 'tasaClics', 'enviadoAt', 'updatedAt', 'updatedBy']; download('correos-de-marketing.csv', `${cols.join(';')}\n${ids.map((id) => { const em = emailById(id); return cols.map((k) => `"${String(em[k] ?? '').replace(/"/g, '""')}"`).join(';'); }).join('\n')}`); toast(`${ids.length} ${ids.length === 1 ? 'correo exportado' : 'correos exportados'} a CSV`); return; }
    else if (a === 'bulk-delete') { if (!window.confirm(`¿Eliminar ${ids.length} ${ids.length === 1 ? 'correo' : 'correos'}? Esta acción no se puede deshacer.`)) return; ids.forEach((id) => deleteEmail(id)); toast(`${ids.length} ${ids.length === 1 ? 'correo eliminado' : 'correos eliminados'}`); }
    state.sel.clear(); renderManage();
  }
  else if (a === 'save') { saveNow(); toast('Correo guardado'); }
  else if (a === 'preview') openPreview();
  else if (a === 'review') { saveNow(); go('review'); }
  else if (a === 'done') { state.editing = null; renderEditor(); }
  else if (a === 'send') {
    const later = document.querySelector('input[name="when"][value="later"]').checked;
    const when = later ? $('mk-when').value : '';
    if (later && !when) { toast('Elige la fecha y hora del envío'); return; }
    const sent = sendEmail(state.id, { at: later ? new Date(when).toISOString() : undefined });
    if (!sent) { toast('Revisa la lista: falta algo para enviar'); renderReview(); return; }
    toast(sent.estado === 'programado' ? `Correo programado para ${formatDate(sent.programadoPara)}` : `Correo enviado a ${sent.enviados} ${sent.enviados === 1 ? 'contacto' : 'contactos'}`);
    state.id = null;
    setView(sent.estado);
    go('manage');
  }
});
root.addEventListener('change', (e) => {
  if (e.target.id === 'mk-folder') { state.folder = e.target.value; state.page = 1; renderManage(); }
  else if (e.target.id === 'mk-tipo') { state.tipo = e.target.value; state.page = 1; renderManage(); }
  else if (e.target.id === 'mk-by') { state.by = e.target.value; state.page = 1; renderManage(); }
  else if (['mk-an-tipo', 'mk-an-from', 'mk-an-to', 'mk-an-a', 'mk-an-b', 'mk-an-gran'].includes(e.target.id)) {
    const k = { 'mk-an-tipo': 'tipo', 'mk-an-from': 'from', 'mk-an-to': 'to', 'mk-an-a': 'a', 'mk-an-b': 'b', 'mk-an-gran': 'gran' }[e.target.id];
    if ((k === 'from' || k === 'to') && !e.target.value) return;
    state.an[k] = e.target.value;
    if (state.an.from > state.an.to) { if (k === 'from') state.an.to = state.an.from; else state.an.from = state.an.to; }
    renderManage();
  }
  else if (['mk-hl-tipo', 'mk-hl-from', 'mk-hl-to'].includes(e.target.id)) {
    const k = { 'mk-hl-tipo': 'tipo', 'mk-hl-from': 'from', 'mk-hl-to': 'to' }[e.target.id];
    if ((k === 'from' || k === 'to') && !e.target.value) return;
    state.hl[k] = e.target.value;
    if (state.hl.from > state.hl.to) { if (k === 'from') state.hl.to = state.hl.from; else state.hl.from = state.hl.to; }
    state.hl.page = 0; state.hl.rec = 0; renderManage();
  }
  else if (e.target.name === 'mk-hl-cmp') { state.hl.cmp = e.target.value; state.hl.rec = 0; renderManage(); }
  else if (e.target.dataset.pick) { if (e.target.checked) state.sel.add(e.target.dataset.pick); else state.sel.delete(e.target.dataset.pick); renderManage(); }
  else if (e.target.id === 'mk-pickall') { const list = visibleEmails().slice((state.page - 1) * state.size, state.page * state.size); list.forEach((x) => (e.target.checked ? state.sel.add(x.id) : state.sel.delete(x.id))); renderManage(); }
  else if (['mk-to', 'mk-from-name', 'mk-from-email', 'mk-subject', 'mk-name'].includes(e.target.id)) saveNow();
  else if (e.target.name === 'when') { const w = $('mk-when'); w.disabled = e.target.value !== 'later'; const btn = document.querySelector('[data-mk="send"]'); if (btn) btn.textContent = e.target.value === 'later' ? 'Programar' : 'Enviar ahora'; if (!w.disabled && !w.value) { const d = new Date(Date.now() + 3600000); w.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:00`; } }
  else if (e.target.dataset.prop !== undefined) applyProp(e.target);
});
function applyProp(input) {
  const form = input.closest('[data-form]');
  const ce = current();
  const m = ce && ce.contenido.find((x) => x.id === form.dataset.form);
  if (!m) return;
  m.props[input.dataset.prop] = input.type === 'number' ? Number(input.value) : input.value;
  updateEmail(ce.id, { contenido: ce.contenido });
  const view = form.closest('.mk-module').querySelector('.mk-module__view');
  view.innerHTML = moduleHtml(m);
  state.saveStatus = 'Guardado';
  const s = $('mk-savestatus'); if (s) s.textContent = state.saveStatus;
}
root.addEventListener('input', (e) => {
  if (e.target.id === 'mk-q') { state.q = e.target.value; state.page = 1; renderManage(); const q = $('mk-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  else if (e.target.id === 'mk-an-q') { state.an.q = e.target.value; renderManage(); const q = $('mk-an-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  else if (e.target.id === 'tpl-q') { state.tplQ = e.target.value; if (state.view === 'library') renderManage(); else renderTemplates(); const q = $('tpl-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  else if (['mk-to', 'mk-from-name', 'mk-from-email', 'mk-subject', 'mk-name'].includes(e.target.id)) scheduleSave();
  else if (e.target.dataset.prop !== undefined) applyProp(e.target);
});
root.addEventListener('submit', (e) => {
  if (e.target.id === 'mk-test') {
    e.preventDefault();
    const to = e.target.elements.to.value.trim();
    const result = sendTest(state.id, to);
    if (result) previewHtml(result.html, `Correo de prueba para ${to} (simulado)`); else toast('Introduce el correo de un contacto existente para probar sus preferencias');
  }
});
// Drag and drop: palette items and sections into a drop zone; existing modules can be dragged to reorder.
root.addEventListener('dragstart', (e) => {
  const mod = e.target.closest('.mk-mod');
  const modEl = e.target.closest('.mk-module');
  const data = mod ? (mod.dataset.mod ? `mod:${mod.dataset.mod}` : `section:${mod.dataset.section}`) : modEl ? `move:${modEl.dataset.mid}` : '';
  if (!data) return;
  e.dataTransfer.setData('text/plain', data);
  e.dataTransfer.effectAllowed = 'move';
  state.dragging = data;
});
root.addEventListener('dragover', (e) => { const z = e.target.closest('.mz'); if (!z) return; e.preventDefault(); root.querySelectorAll('.mz.is-over').forEach((x) => x.classList.remove('is-over')); z.classList.add('is-over'); });
root.addEventListener('dragleave', (e) => { const z = e.target.closest('.mz'); if (z) z.classList.remove('is-over'); });
root.addEventListener('drop', (e) => {
  const z = e.target.closest('.mz');
  if (!z) return;
  e.preventDefault();
  const data = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || state.dragging || '';
  state.dragging = null;
  const index = Number(z.dataset.index);
  if (data.startsWith('mod:')) insertModules([newModule(data.slice(4))], index);
  else if (data.startsWith('section:')) insertModules(SECTIONS.find((s) => s.id === data.slice(8)).build(), index);
  else if (data.startsWith('move:')) moveModule(data.slice(5), index);
});
// La vista de la dirección (?estado= o ?vista=), o «Todos».
setView(viewById(params.get('vista')) ? params.get('vista') : (STD_VIEWS.some((v) => v.id === params.get('estado')) ? params.get('estado') : 'all'));
render();

export { state, render };
