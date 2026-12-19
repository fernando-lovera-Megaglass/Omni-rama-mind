// «Informes» (reports/list/): todos los informes y paneles en una lista, con pestañas, filtros, favoritos, etiquetas,
// visitas y vistas guardadas, y el menú «Crear». Los informes son los predeterminados de Omni (src/report-catalog.js)
// y los personalizados de la persona (src/custom-reports.js). Pedido del usuario con capturas, 17-dic-2026.
// Hecho por: Orlando Genaro Flores.
import { boot } from './page.js';
import { wireMenus, closeMenus, toast } from './shell.js';
import { ACT_ICONS } from './action-icons.js';
import { pagination, bindPagination } from './pagination.js';
import { createReportStore, SOURCES, VIEWS } from './custom-reports.js';
import { createDashboardStore } from './dashboards.js';
import { download, formatDateTime } from './data.js';
import { openDrawer, openPanelForm, readTags, tagsField, wireTags } from './panel-form.js';
import {
  AREAS, CARDS, MAX_VIEWS, accessLabel, canEditPanel, canViewPanel, cardsOf, favorites, forget, isFavorite, metaOf, myName, newAccess,
  SUITES, saveViews, savedViews, setFavorite, setTags, sharedPanels, suiteCards, touch, withCard,
} from './report-catalog.js';

boot({ root: '../../', active: 'reports', sub: 'Informes', title: 'Informes | Omni' });

const root = document.getElementById('reports-root');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const num = (n) => Number(n || 0).toLocaleString('es-MX');
const panels = createDashboardStore(localStorage, { shared: sharedPanels, canView: canViewPanel, canEdit: canEditPanel });
const reports = createReportStore();

const TABS = [['all', 'Todos los informes'], ['custom', 'Informes personalizados'], ['favorites', 'Favoritos']];
const AGES = [['1', 'Último día'], ['7', 'Últimos 7 días'], ['30', 'Últimos 30 días'], ['90', 'Últimos 90 días']];
const NO_FILTERS = { panel: '', owner: '', updated: '', access: '', tag: '' };
// `#suite-ventas` abre la «Suite de analíticas de ventas» (igual con marketing, servicio e ingresos).
const hashSuite = () => { const k = location.hash.replace('#suite-', ''); return location.hash.startsWith('#suite-') && SUITES[k] ? k : ''; };
const state = {
  kind: hashSuite() ? 'suite' : location.hash === '#paneles' ? 'panels' : 'reports', suite: hashSuite(), allQuestions: false, view: 'all', filters: { ...NO_FILTERS }, q: '', layout: 'list',
  page: 1, size: 15, sort: { key: '', dir: 1 }, picked: new Set(), side: true,
};
let custom = [];
let loading = true;
let problem = '';

// ---------- filas ----------
const panelsWith = (id, isCustom) => panels.list().filter((p) => (isCustom ? (p.pins || []).includes(id) : cardsOf(p).includes(id)));
const withUse = (row) => { const m = metaOf(row.id); return { ...row, ...m, updated: m.updatedAt || row.created || '' }; };
function reportRows() {
  const own = custom.map((r) => ({
    id: r.id, key: r.id, name: r.name, custom: true, owner: myName(), access: 'Solo tú', created: r.created_at,
    text: `${SOURCES[r.config.source] || 'Fuente desconocida'} · ${VIEWS[r.config.visualization] || ''}`, href: `../?informe=${encodeURIComponent(r.id)}`, panels: panelsWith(r.id, true),
  }));
  const standard = Object.entries(CARDS).map(([key, c]) => ({ id: key, key, name: c.name, owner: 'Omni', access: 'Todos', created: '', text: c.text, href: `../?informe=${encodeURIComponent(key)}`, panels: panelsWith(key, false) }));
  return [...own, ...standard].map(withUse);
}
const panelRows = () => panels.list().map((p) => {
  const count = cardsOf(p).length + (p.pins || []).length;
  return withUse({
    id: `panel:${p.id}`, key: p.id, name: p.name, panel: p, owner: (p.access && (p.access.owner || p.access.ownerEmail)) || 'Tú', access: accessLabel(p), created: p.created || '',
    text: `${count} ${count === 1 ? 'informe' : 'informes'}`, count, href: `../?dash=${encodeURIComponent(p.id)}`, panels: [], editable: panels.canEdit(p.id),
  });
});
const allRows = () => (state.kind === 'panels' ? panelRows() : reportRows());
const activeView = () => savedViews().find((v) => v.id === state.view);
const baseTab = () => (activeView() ? activeView().tab : state.view);
function visibleRows() {
  const f = state.filters;
  const tab = baseTab();
  const since = f.updated ? Date.now() - Number(f.updated) * 86400000 : 0;
  const rows = allRows().filter((r) => (tab !== 'custom' || r.custom) && (tab !== 'favorites' || isFavorite(r.id))
    && (!f.panel || r.panels.some((p) => p.id === f.panel)) && (!f.owner || r.owner === f.owner) && (!f.access || r.access === f.access)
    && (!f.tag || r.tags.includes(f.tag)) && (!since || (r.updated && new Date(r.updated).getTime() >= since))
    && (!state.q.trim() || norm(`${r.name} ${r.tags.join(' ')}`).includes(norm(state.q.trim()))));
  const { key, dir } = state.sort;
  const value = { name: (r) => norm(r.name), panels: (r) => r.count ?? r.panels.length, owner: (r) => norm(r.owner), visits: (r) => r.visits, last: (r) => r.lastAt }[key];
  if (value) rows.sort((a, b) => (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : 0) * dir);
  else rows.sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || '')); // lo último que se vio, primero
  return rows;
}

// ---------- piezas ----------
const star = (r) => { const on = isFavorite(r.id); return `<button class="icon-btn rp__star${on ? ' is-on' : ''}" type="button" data-favorite="${esc(r.id)}" aria-pressed="${on}" aria-label="${on ? 'Quitar de' : 'Agregar a'} favoritos: ${esc(r.name)}">${on ? '★' : '☆'}</button>`; };
const item = (action, label, r, extra = '') => `<button class="menu__item${extra}" type="button" data-do="${action}" data-id="${esc(r.id)}">${label}</button>`;
const SEP = '<div class="menu__sep"></div>';
function rowMenu(r) {
  const items = r.panel
    ? [r.editable ? item('edit-panel', 'Editar nombre y acceso', r) : '', item('clone-panel', 'Clonar', r), item('link', 'Copiar enlace', r), item('tags', 'Definir etiquetas', r), r.editable ? SEP + item('delete-panel', 'Eliminar', r, ' menu__item--danger') : '']
    : [item('to-panel', 'Agregar a un panel', r), ...(r.custom ? [item('duplicate', 'Duplicar', r), item('rename', 'Renombrar', r)] : []), item('link', 'Copiar enlace', r), item('tags', 'Definir etiquetas', r), r.custom ? SEP + item('delete', 'Eliminar', r, ' menu__item--danger') : ''];
  return `<div class="menu"><button class="btn btn--ghost btn--sm" type="button" aria-haspopup="true" aria-expanded="false">Acciones <span class="caret"></span></button><div class="menu__panel"><a class="menu__item" href="${esc(r.href)}">Abrir</a>${items.join('')}</div></div>`;
}
const tagCell = (r) => `<button class="link-btn" type="button" data-do="tags" data-id="${esc(r.id)}">${r.tags.length ? esc(r.tags.join(', ')) : 'Definir etiquetas'}</button>`;
const lastCell = (r) => (r.lastAt ? `${esc(formatDateTime(r.lastAt))}<small class="muted">${esc(r.lastBy)}</small>` : '<span class="muted">--</span>');
const panelsCell = (r) => (r.panel ? num(r.count) : r.panels.length ? `<button class="link-btn" type="button" data-do="where" data-id="${esc(r.id)}" aria-label="Ver los paneles de ${esc(r.name)}">${num(r.panels.length)}</button>` : '0');
function tableHtml(rows) {
  const th = (key, label) => { const on = state.sort.key === key; return `<th aria-sort="${on ? (state.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button class="link-btn" type="button" data-sort="${key}">${label}${on ? ` <span class="ico-13" aria-hidden="true">${state.sort.dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']}</span>` : ''}</button></th>`; };
  const allOn = rows.every((r) => state.picked.has(r.id));
  return `<div class="table-wrap"><table class="table rp__table"><thead><tr><th class="table__check"><input type="checkbox" data-pick-all aria-label="Seleccionar todos" ${allOn ? 'checked' : ''} /></th><th class="rp__starcol"></th>${th('name', 'Nombre')}${th('panels', state.kind === 'panels' ? 'Informes' : 'Paneles')}${th('owner', 'Propietario')}${th('visits', 'Número total de visitas')}<th>Asignación</th><th>Etiquetas</th>${th('last', 'Visto por última vez')}</tr></thead>
    <tbody>${rows.map((r) => `<tr><td class="table__check"><input type="checkbox" data-pick="${esc(r.id)}" aria-label="Seleccionar ${esc(r.name)}" ${state.picked.has(r.id) ? 'checked' : ''} /></td><td class="rp__starcol">${star(r)}</td>
      <td><div class="rp__name"><span class="viz-info" title="${esc(r.text)}" role="img" aria-label="${esc(r.text)}">${ACT_ICONS.info}</span><a href="${esc(r.href)}" title="${esc(r.name)}">${esc(r.name)}</a>${rowMenu(r)}</div></td>
      <td>${panelsCell(r)}</td><td>${esc(r.owner)}</td><td>${num(r.visits)}</td><td>${esc(r.access)}</td><td>${tagCell(r)}</td><td class="rp__last">${lastCell(r)}</td></tr>`).join('')}</tbody></table></div>`;
}
const gridHtml = (rows) => `<div class="wfc__gallery rp__cards">${rows.map((r) => `<article class="wfc__card"><div class="rp__name"><a href="${esc(r.href)}" title="${esc(r.name)}">${esc(r.name)}</a>${star(r)}</div><p>${esc(r.text)}</p><div class="wfc__cardmeta"><span class="tag tag--none">${esc(r.owner)}</span>${rowMenu(r)}</div></article>`).join('')}</div>`;
const options = (list, value) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('');
function filtersHtml(rows) {
  const uniq = (fn) => [...new Set(rows.flatMap(fn))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es')).map((x) => [x, x]);
  const fields = [
    ...(state.kind === 'reports' ? [['panel', 'Panel', panels.list().map((p) => [p.id, p.name])]] : []),
    ['owner', 'Propietario', uniq((r) => [r.owner])], ['updated', 'Última actualización', AGES], ['access', 'Asignación', uniq((r) => [r.access])], ['tag', 'Etiquetas', uniq((r) => r.tags)],
  ];
  return fields.map(([k, label, list]) => `<select class="funnel__select" data-filter="${k}" aria-label="${label}"><option value="">${label}</option>${options(list, state.filters[k])}</select>`).join('');
}
const viewFilters = () => ({ ...NO_FILTERS, ...((activeView() || {}).filters || {}) });
const changed = () => JSON.stringify(state.filters) !== JSON.stringify(viewFilters());
const tool = (action, icon, label, { off = false, pressed } = {}) => `<button class="icon-btn icon-btn--ico rp__tool" type="button" data-do="${action}" title="${label}" aria-label="${label}" ${pressed === undefined ? '' : `aria-pressed="${pressed}"`} ${off ? 'disabled' : ''}>${icon}</button>`;

// ---------- lateral «Examinar» ----------
const link = (href, name) => `<a class="rp__link" href="${esc(href)}" title="${esc(name)}">${esc(name)}</a>`;
function sideHtml() {
  const fav = favorites();
  const favRows = [...panelRows(), ...reportRows()].filter((r) => fav.includes(r.id));
  const nav = (kind, label, n) => `<button class="rp__nav${state.kind === kind ? ' is-active' : ''}" type="button" data-kind="${kind}" ${state.kind === kind ? 'aria-current="page"' : ''}>${label}<span class="tag tag--none">${num(n)}</span></button>`;
  return `<div class="rp__sidehead"><strong>Examinar</strong><button class="icon-btn" type="button" data-side aria-label="Ocultar el panel Examinar">×</button></div>
    <div class="search"><span class="ico ico--search" aria-hidden="true"></span><input type="search" id="rp-search" placeholder="Buscar" aria-label="Buscar informes y paneles" value="${esc(state.q)}" /></div>
    <nav aria-label="Informes y paneles">${nav('panels', 'Mis paneles', panels.list().length)}${nav('reports', 'Mis informes', custom.length + Object.keys(CARDS).length)}</nav>
    <div><h2 class="card__title">Favoritos</h2>${favRows.length ? favRows.map((r) => link(r.href, r.name)).join('') : '<p class="muted">Marca la estrella de un informe o panel para tenerlo aquí.</p>'}</div>
    <div><h2 class="card__title">Suites de analíticas</h2>${Object.entries(AREAS).map(([k, l]) => { const on = state.kind === 'suite' && state.suite === k; return `<details class="rp__suite" data-suite="${k}" ${on ? 'open' : ''}><summary class="${on ? 'is-active' : ''}" data-open-suite="${k}" ${on ? 'aria-current="page"' : ''}>${l}</summary>${SUITES[k].groups.map(([g, keys]) => `<details class="rp__group" data-group="${k}:${esc(g)}"><summary>${esc(g)}</summary>${keys.map((key) => link(`../?informe=${encodeURIComponent(key)}`, CARDS[key].name)).join('')}</details>`).join('')}</details>`; }).join('')}</div>`;
}

// ---------- pantalla ----------
root.innerHTML = `<div class="page-head"><div class="rp__title"><h1 class="page-title">Informes</h1><button class="icon-btn icon-btn--ico" type="button" data-side title="Mostrar u ocultar «Examinar»" aria-label="Mostrar u ocultar el panel Examinar">${ACT_ICONS.list}</button></div>
    <div class="page-head__actions"><div class="menu"><button class="btn btn--primary" type="button" aria-haspopup="true" aria-expanded="false">Crear <span class="caret"></span></button><div class="menu__panel menu__panel--right"><a class="menu__item" href="../create/">Crear panel</a><a class="menu__item" href="../?crear=informe">Crear informe</a></div></div></div></div>
  <div class="rp"><aside class="rp__side" id="rp-side" aria-label="Examinar"></aside><section class="rp__main" id="rp-main"></section></div>`;
const side = root.querySelector('#rp-side');
const main = root.querySelector('#rp-main');
function renderSide() {
  side.hidden = !state.side;
  const open = [...side.querySelectorAll('details[open]')].map((d) => (d.dataset.group ? `[data-group="${d.dataset.group}"]` : `[data-suite="${d.dataset.suite}"]`));
  side.innerHTML = sideHtml();
  open.forEach((sel) => { const d = side.querySelector(sel); if (d) d.open = true; });
}
function emptyText() {
  if (loading && state.kind === 'reports') return 'Cargando informes…';
  if (changed() || state.q.trim() || activeView()) return 'No hay resultados con estos filtros.';
  if (state.view === 'custom') return 'Todavía no has creado informes personalizados. Usa «Crear» › «Crear informe».';
  return 'Todavía no tienes favoritos. Marca la estrella para agregarlos.';
}
// ---------- «Suite de analíticas de …» ----------
const SHOWN_QUESTIONS = 3;
function suiteHtml() {
  const suite = SUITES[state.suite];
  const keys = suiteCards(state.suite);
  const rows = reportRows().filter((r) => keys.includes(r.id));
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const questions = state.allQuestions ? suite.questions : suite.questions.slice(0, SHOWN_QUESTIONS);
  const top = rows.filter((r) => r.visits > 0).sort((a, b) => b.visits - a.visits || keys.indexOf(a.id) - keys.indexOf(b.id)).slice(0, 4);
  const card = (r) => `<article class="wfc__card"><div class="rp__name"><a href="${esc(r.href)}" title="${esc(r.name)}">${esc(r.name)}</a>${star(r)}</div><p>${esc(r.text)}</p><div class="wfc__cardmeta"><span class="tag tag--none">${num(r.visits)} ${r.visits === 1 ? 'visita' : 'visitas'}</span>${rowMenu(r)}</div></article>`;
  return `<h2 class="card__title">${esc(suite.title)}</h2><p class="muted rp__lead">${esc(suite.text)}</p>
    <section class="card rp__answers" aria-labelledby="rp-answers"><div class="card__head"><h3 class="card__title" id="rp-answers">Respuestas rápidas</h3>${suite.questions.length > SHOWN_QUESTIONS ? `<button class="link-btn" type="button" data-do="questions" aria-expanded="${state.allQuestions}">${state.allQuestions ? 'Ver menos' : `Ver todo (${suite.questions.length})`}</button>` : ''}</div>
      <div class="rp__questions">${questions.map(([q, key]) => `<a class="chip" href="${esc(byId[key].href)}">${esc(q)}</a>`).join('')}</div></section>
    ${top.length ? `<h3 class="card__title">Lo más visto</h3><div class="wfc__gallery rp__cards">${top.map(card).join('')}</div>` : ''}
    <h3 class="card__title">Informes preparados</h3>
    ${suite.groups.map(([g, ids]) => `<section aria-label="${esc(g)}"><h4 class="rp__grouptitle">${esc(g)}</h4><div class="wfc__gallery rp__cards">${ids.map((id) => card(byId[id])).join('')}</div></section>`).join('')}`;
}
function renderMain() {
  if (state.kind === 'suite') { main.innerHTML = suiteHtml(); wireMenus(root); return; }
  const everything = allRows();
  const rows = visibleRows();
  const pages = Math.max(1, Math.ceil(rows.length / state.size));
  state.page = Math.min(state.page, pages);
  const shown = rows.slice((state.page - 1) * state.size, state.page * state.size);
  const views = savedViews();
  const isPanels = state.kind === 'panels';
  const full = views.length >= MAX_VIEWS;
  const tabs = [...TABS.filter(([k]) => !isPanels || k !== 'custom').map(([k, l]) => [k, isPanels && k === 'all' ? 'Todos los paneles' : l]), ...views.filter((v) => v.kind === state.kind).map((v) => [v.id, v.name])];
  const picked = everything.filter((r) => state.picked.has(r.id));
  main.innerHTML = `<h2 class="card__title">${isPanels ? 'Mis paneles' : 'Mis informes'}</h2>
    <div class="rp__tabs"><nav class="tabs" role="tablist" aria-label="Vistas">${tabs.map(([k, l]) => `<button class="tabs__tab${state.view === k ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.view === k}" data-view="${esc(k)}">${esc(l)}</button>`).join('')}</nav>
      <button class="link-btn" type="button" data-do="add-view" ${full ? 'disabled' : ''}>+ Agregar vista (${views.length}/${MAX_VIEWS})</button>
      <div class="menu"><button class="link-btn" type="button" aria-haspopup="true" aria-expanded="false">Todas las vistas</button><div class="menu__panel menu__panel--right">${views.length ? views.map((v) => `<button class="menu__item" type="button" data-view="${esc(v.id)}" data-view-kind="${esc(v.kind)}">${esc(v.name)}</button>`).join('') : '<p class="menu__note">Todavía no has guardado vistas.</p>'}${activeView() ? `${SEP}<button class="menu__item menu__item--danger" type="button" data-do="delete-view">Eliminar la vista «${esc(activeView().name)}»</button>` : ''}</div></div></div>
    <div class="rp__filters"><div role="group" aria-label="Forma de ver la lista">${tool('layout-list', ACT_ICONS.list, 'Ver como lista', { pressed: state.layout === 'list' })}${tool('layout-grid', ACT_ICONS.stage, 'Ver como tarjetas', { pressed: state.layout === 'grid' })}</div>${filtersHtml(everything)}
      <div class="rp__tools">${tool('export', ACT_ICONS.export, 'Exportar la lista')}${tool('reset', ACT_ICONS.undo, 'Quitar los cambios de los filtros', { off: !changed() })}${tool('add-view', ACT_ICONS.copy, 'Guardar como vista nueva', { off: full })}${tool('save-view', ACT_ICONS.check, 'Guardar los cambios de la vista', { off: !activeView() || !changed() })}</div></div>
    ${problem && !isPanels ? `<p role="alert">${esc(problem)} <button class="link-btn" type="button" data-do="retry">Reintentar</button></p>` : ''}
    ${picked.length ? `<div class="rp__bulk"><strong>${num(picked.length)} ${picked.length === 1 ? 'seleccionado' : 'seleccionados'}</strong><button class="link-btn" type="button" data-do="bulk-favorite">Agregar a favoritos</button>${picked.every((r) => r.custom) ? '<button class="link-btn" type="button" data-do="bulk-delete">Eliminar</button>' : ''}<button class="link-btn" type="button" data-do="bulk-clear">Quitar selección</button></div>` : ''}
    ${shown.length ? (state.layout === 'grid' ? gridHtml(shown) : tableHtml(shown)) : `<p class="empty" role="status">${emptyText()}</p>`}
    ${shown.length ? pagination({ page: state.page, pages, size: state.size, sizes: [15, 25, 50] }) : ''}`;
  bindPagination(main, ({ page, size }) => { state.page = page; if (size) state.size = size; renderMain(); });
  wireMenus(root);
  // En ventana angosta la tabla se desplaza de lado y recorta lo que sale de su caja: el menú «Acciones» de las
  // últimas filas se abre hacia arriba cuando abajo no cabe y arriba sí.
  main.querySelectorAll('.rp__table .menu > button').forEach((btn) => btn.addEventListener('click', () => {
    const panel = btn.parentElement.querySelector('.menu__panel');
    const box = btn.closest('.table-wrap').getBoundingClientRect();
    panel.classList.remove('menu__panel--up');
    const r = panel.getBoundingClientRect();
    if (r.bottom > box.bottom && r.top - btn.offsetHeight - r.height > box.top) panel.classList.add('menu__panel--up');
  }));
}
const render = () => { renderSide(); renderMain(); };

// ---------- acciones ----------
const find = (id) => [...reportRows(), ...panelRows()].find((r) => r.id === id);
const CANCEL = '<button class="btn btn--ghost" type="button" data-drawer-close>Cancelar</button>';
const note = (r) => `<p class="muted">${esc(r.name)}</p>`;
// Un formulario lateral: `onSubmit(form)` puede ser asíncrono; si falla, el error se muestra y no se cierra.
function askForm({ title, body, submit, danger, onSubmit }) {
  const { el, close } = openDrawer({ title, body: `${body}<p role="alert"></p>`, foot: `${submit ? `<button class="btn btn--primary${danger ? ' tpls__danger' : ''}" type="submit">${esc(submit)}</button>` : ''}${CANCEL}` });
  const form = el.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = form.querySelector('[type="submit"]');
    if (!b || b.disabled) return;
    b.disabled = true;
    try { const done = await onSubmit(form); close(); render(); if (done) toast(done); } catch (error) { form.querySelector('[role="alert"]').textContent = error.message; b.disabled = false; }
  });
  return form;
}
const askName = ({ title, label, value = '', onSave }) => askForm({
  title, submit: 'Guardar', body: `<label class="field"><span>${label}</span><input name="name" maxlength="120" value="${esc(value)}" autocomplete="off" /></label>`,
  onSubmit: (form) => { const name = form.elements.name.value.trim(); if (!name) throw new Error('Escribe un nombre.'); return onSave(name); },
});
async function load() {
  loading = true; problem = '';
  try { custom = await reports.list(); } catch (error) { problem = `No se pudieron cargar tus informes personalizados: ${error.message}.`; }
  loading = false;
  render();
}
async function removeReports(rows) {
  for (const r of rows) {
    await reports.remove(r.id);
    custom = custom.filter((c) => c.id !== r.id);
    r.panels.filter((p) => panels.canEdit(p.id)).forEach((p) => panels.update(p.id, { pins: p.pins.filter((x) => x !== r.id), pinned: (p.pinned || []).filter((x) => x.id !== r.id) }));
    setFavorite(r.id, false); forget(r.id); state.picked.delete(r.id);
  }
  return rows.length === 1 ? 'Informe eliminado' : 'Informes eliminados';
}
const copyOf = (id) => { const { name, config } = custom.find((c) => c.id === id); return { id, name, config }; };
const actions = {
  questions: () => { state.allQuestions = !state.allQuestions; renderMain(); },
  link: async (r) => { await navigator.clipboard.writeText(new URL(r.href, location.href).href); toast('Enlace copiado'); },
  tags: (r) => wireTags(askForm({ title: 'Definir etiquetas', submit: 'Guardar', body: note(r) + tagsField(r.tags), onSubmit: (form) => { setTags(r.id, readTags(form)); return 'Etiquetas guardadas'; } })),
  'to-panel': (r) => {
    const free = panels.list().filter((p) => panels.canEdit(p.id) && !r.panels.some((x) => x.id === p.id));
    askForm({
      title: 'Agregar a un panel', submit: free.length ? 'Agregar' : '',
      body: note(r) + (free.length ? `<label class="field"><span>Panel</span><select name="panel">${options(free.map((p) => [p.id, p.name]), '')}</select></label>` : '<p>Este informe ya está en todos los paneles que puedes editar.</p>'),
      onSubmit: (form) => {
        const p = panels.get(form.elements.panel.value);
        // Un informe personalizado es privado: al panel compartido va una copia, para que el equipo también lo vea.
        panels.update(p.id, r.custom ? { pins: [...(p.pins || []), r.id], ...(p.access ? { pinned: [...(p.pinned || []), copyOf(r.id)] } : {}) } : withCard(p, r.key));
        return `Agregado a «${p.name}»`;
      },
    });
  },
  where: (r) => askForm({ title: 'Paneles con este informe', body: note(r) + r.panels.map((p) => link(`../?dash=${encodeURIComponent(p.id)}`, p.name)).join('') }),
  duplicate: async (r) => { custom = [await reports.duplicate(r.id), ...custom]; render(); toast('Informe duplicado'); },
  rename: (r) => askName({ title: 'Renombrar informe', label: 'Nombre del informe', value: r.name, onSave: async (name) => { const saved = await reports.rename(r.id, name); custom = custom.map((c) => (c.id === saved.id ? saved : c)); touch(r.id); return 'Nombre actualizado'; } }),
  delete: (r) => askForm({ title: 'Eliminar informe', danger: true, submit: 'Eliminar informe', body: `<p>¿Eliminar «${esc(r.name)}»? Esta acción no se puede deshacer.</p>`, onSubmit: () => removeReports([r]) }),
  'edit-panel': (r) => openPanelForm({
    title: 'Editar panel', submit: 'Guardar', panel: r.panel, tags: r.tags, intro: r.panel.access ? '' : 'Este panel solo está en este navegador. Al guardar pasa a la cuenta, con el acceso que elijas.',
    onSave: ({ name, tags, access }) => {
      const pinned = custom.filter((c) => (r.panel.pins || []).includes(c.id)).map((c) => copyOf(c.id));
      panels.update(r.panel.id, { name, access, ...(r.panel.access ? {} : { pinned }) });
      setTags(r.id, tags); render(); toast('Panel guardado');
    },
  }),
  'clone-panel': (r) => {
    const { access: a, ...p } = r.panel;
    panels.create(`Copia de ${p.name}`, p.shared, { ...p, ...(a ? { access: newAccess(a.mode, { teams: a.teams || [], emails: a.emails || [], users: a.users || [] }) } : {}), created: new Date().toISOString() });
    render(); toast('Panel clonado');
  },
  'delete-panel': (r) => askForm({
    title: 'Eliminar panel', danger: true, submit: 'Eliminar panel', body: `<p>¿Eliminar «${esc(r.name)}»?${r.panel.access && r.panel.access.mode !== 'private' ? ' Las demás personas con acceso también dejarán de verlo.' : ''} Esta acción no se puede deshacer.</p>`,
    onSubmit: () => { panels.remove(r.panel.id); setFavorite(r.id, false); forget(r.id); return 'Panel eliminado'; },
  }),
  retry: load,
  export: () => {
    const cell = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const head = ['Nombre', state.kind === 'panels' ? 'Informes' : 'Paneles', 'Propietario', 'Número total de visitas', 'Asignación', 'Etiquetas', 'Visto por última vez', 'Visto por'];
    const body = visibleRows().map((r) => [r.name, r.count ?? r.panels.length, r.owner, r.visits, r.access, r.tags.join(', '), r.lastAt ? formatDateTime(r.lastAt) : '', r.lastBy]);
    download(state.kind === 'panels' ? 'paneles.csv' : 'informes.csv', [head, ...body].map((l) => l.map(cell).join(',')).join('\r\n'));
  },
  reset: () => { state.filters = viewFilters(); state.page = 1; renderMain(); },
  'add-view': () => askName({ title: 'Agregar vista', label: 'Nombre de la vista', onSave: (name) => { const v = { id: crypto.randomUUID(), name, kind: state.kind, tab: baseTab(), filters: { ...state.filters } }; saveViews([...savedViews(), v]); state.view = v.id; return 'Vista guardada'; } }),
  'save-view': () => { saveViews(savedViews().map((v) => (v.id === state.view ? { ...v, filters: { ...state.filters } } : v))); renderMain(); toast('Vista guardada'); },
  'delete-view': () => { saveViews(savedViews().filter((v) => v.id !== state.view)); openView('all'); toast('Vista eliminada'); },
  'layout-list': () => { state.layout = 'list'; renderMain(); },
  'layout-grid': () => { state.layout = 'grid'; renderMain(); },
  'bulk-favorite': () => { state.picked.forEach((id) => setFavorite(id, true)); state.picked.clear(); render(); toast('Agregados a favoritos'); },
  'bulk-delete': () => {
    const rows = reportRows().filter((r) => state.picked.has(r.id));
    askForm({ title: 'Eliminar informes', danger: true, submit: 'Eliminar', body: `<p>¿Eliminar ${rows.length === 1 ? `«${esc(rows[0].name)}»` : `${rows.length} informes`}? Esta acción no se puede deshacer.</p>`, onSubmit: () => removeReports(rows) });
  },
  'bulk-clear': () => { state.picked.clear(); renderMain(); },
};
function openView(id, kind = state.kind) {
  state.kind = kind; state.view = id; state.page = 1; state.picked.clear();
  state.filters = viewFilters();
  render();
}

root.addEventListener('click', async (e) => {
  const on = (sel) => e.target.closest(sel);
  let b;
  if (on('[data-side]')) { state.side = !state.side; renderSide(); return; }
  if ((b = on('[data-open-suite]'))) {
    // Un clic en la suite la abre (menú con sus grupos y su pantalla); otro clic en la suite abierta la cierra.
    e.preventDefault();
    const k = b.dataset.openSuite;
    const wasOpen = state.kind === 'suite' && state.suite === k && b.parentElement.open;
    if (wasOpen) { b.parentElement.open = false; return; }
    history.replaceState(null, '', `#suite-${k}`);
    state.kind = 'suite'; state.suite = k; state.allQuestions = false; state.picked.clear();
    render(); return;
  }
  if ((b = on('[data-kind]'))) { history.replaceState(null, '', b.dataset.kind === 'panels' ? '#paneles' : location.pathname); openView('all', b.dataset.kind); return; }
  if ((b = on('[data-view]'))) { closeMenus(); openView(b.dataset.view, b.dataset.viewKind); return; }
  if ((b = on('[data-favorite]'))) { setFavorite(b.dataset.favorite, !isFavorite(b.dataset.favorite)); render(); return; }
  if ((b = on('[data-sort]'))) { const k = b.dataset.sort; state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : ['visits', 'last', 'panels'].includes(k) ? -1 : 1 }; renderMain(); return; }
  if ((b = on('[data-do]'))) {
    closeMenus();
    try { await actions[b.dataset.do](b.dataset.id ? find(b.dataset.id) : undefined); } catch (error) { toast(`No se pudo completar la acción: ${error.message}`); }
  }
});
root.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.filter) { state.filters[t.dataset.filter] = t.value; state.page = 1; renderMain(); }
  if (t.dataset.pick) { if (t.checked) state.picked.add(t.dataset.pick); else state.picked.delete(t.dataset.pick); renderMain(); }
  if (t.dataset.pickAll !== undefined) { main.querySelectorAll('[data-pick]').forEach((i) => { if (t.checked) state.picked.add(i.dataset.pick); else state.picked.delete(i.dataset.pick); }); renderMain(); }
});
root.addEventListener('input', (e) => { if (e.target.id === 'rp-search') { state.q = e.target.value; state.page = 1; renderMain(); } });
render();
export const ready = load();
