// «Metas» (Informes › Metas, reports/goals/): la lista de metas con «Crear metainforme», «Exportar» y «Crear meta»
// (a partir de plantilla o desde cero), las pestañas «Resumen de las metas», «Desempeño del equipo» y «Rendimiento
// del usuario», sus filtros y el año. Pedido del usuario con capturas de HubSpot, 18-dic-2026.
// Hecho por: Orlando Genaro Flores.
import { boot } from './page.js';
import { ACT_ICONS } from './action-icons.js';
import { wireMenus, closeMenus, toast } from './shell.js';
import { pagination, bindPagination } from './pagination.js';
import { dealPipelineDefs, download, formatMoney, homeCurrency } from './data.js';
import { ownerNames, referenceDay } from './sales-dashboard.js';
import { availableTeams } from './layout-defaults.js';
import { openDrawer } from './panel-form.js';
import { createDashboardStore } from './dashboards.js';
import { canEditPanel, canViewPanel, myName, sharedPanels, withCard } from './report-catalog.js';
import {
  BREAKDOWNS, CATEGORIES, GOAL_TYPES, OBJECTS, TEMPLATE_INFO, getGoal, isMoney, listGoals, periodsOf, progressOf, removeGoal, saveGoal, teamMonthly, typeOf, usesPipeline, yearLabel,
} from './goals.js';

boot({ root: '../../', active: 'reports', sub: 'Metas', title: 'Metas | Omni' });

const root = document.getElementById('goals-root');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const num = (n) => Number(n || 0).toLocaleString('es-MX');
const amount = (g, n) => (isMoney(g.template) ? formatMoney(n, homeCurrency()) : num(n));
const pipelines = () => dealPipelineDefs().map((p) => p.name);
const panels = createDashboardStore(localStorage, { shared: sharedPanels, canView: canViewPanel, canEdit: canEditPanel });

const TABS = [['summary', 'Resumen de las metas'], ['team', 'Desempeño del equipo'], ['users', 'Rendimiento del usuario']];
// «Mostrar opciones»: las columnas que se pueden ocultar en el resumen.
const COLUMNS = [['template', 'Plantilla'], ['teams', 'Equipos'], ['monthly', 'Meta mensual'], ['progress', 'Progreso']];
const ALL_TEAMS = 'Todo el equipo';
// `#plantillas` abre la página «Plantillas de metas» (captura del usuario, 18-dic-2026).
const state = {
  view: location.hash === '#plantillas' ? 'templates' : 'list', pick: { kind: 'all', value: '' },
  tab: 'summary', q: '', filters: { template: '', goal: '', team: '', pipeline: '' }, breakdown: 'total', year: referenceDay().getFullYear(),
  page: 1, size: 25, picked: new Set(), hidden: new Set(),
};

// ---------- filas ----------
const subtitle = (g) => (usesPipeline(g.template) ? `${typeOf(g.template)[1]} - ${g.pipeline || 'Todos los pipelines'}` : typeOf(g.template)[1]);
const teamsOf = (g) => (g.teams.length ? g.teams : [ALL_TEAMS]);
function goals() {
  const f = state.filters;
  const q = norm(state.q.trim());
  return listGoals().filter((g) => (!f.template || g.template === f.template) && (!f.goal || g.id === f.goal) && (!f.pipeline || g.pipeline === f.pipeline)
    && (!f.team || teamsOf(g).includes(f.team)) && (!q || norm(g.name).includes(q)));
}
function rows() {
  const list = goals();
  if (state.tab === 'team') return list.flatMap((g) => teamsOf(g).filter((t) => !state.filters.team || t === state.filters.team).map((team) => ({ g, team, key: `${g.id}|${team}` })));
  if (state.tab === 'users') return list.flatMap((g) => Object.keys(g.owners).sort((a, b) => a.localeCompare(b, 'es')).map((owner) => ({ g, owner, key: `${g.id}|${owner}` })));
  return list.map((g) => ({ g, key: g.id }));
}

// ---------- piezas ----------
function progressCell(g, p, owner) {
  const { actual, target, pct } = progressOf(g, p.start, p.end, owner);
  if (!target) return `<span class="gl__progress"><span>${amount(g, actual)}</span><small class="muted">Sin meta</small></span>`;
  return `<span class="gl__progress" title="${esc(`${p.label}: ${amount(g, actual)} de ${amount(g, target)}`)}"><span>${amount(g, actual)} <span class="muted">de ${amount(g, target)}</span></span>
    <span class="gauge__bar" role="img" aria-label="${pct} % de la meta"><span class="gauge__fill${pct >= 100 ? '' : ' gauge__fill--1'}" style="width:${Math.min(100, pct)}%"></span></span><small class="muted">${pct} %</small></span>`;
}
const goalMenu = (g) => `<div class="menu"><button class="btn btn--ghost btn--sm" type="button" aria-haspopup="true" aria-expanded="false">Acciones <span class="caret"></span></button><div class="menu__panel menu__panel--right">
  <button class="menu__item" type="button" data-do="edit" data-id="${esc(g.id)}">Editar</button>${g.template === 'ingresos' ? '' : `<button class="menu__item" type="button" data-do="clone" data-id="${esc(g.id)}">Clonar</button>`}
  <div class="menu__sep"></div><button class="menu__item menu__item--danger" type="button" data-do="delete" data-id="${esc(g.id)}">Eliminar</button></div></div>`;
const nameCell = (g) => `<div class="gl__name"><button class="link-btn" type="button" data-do="edit" data-id="${esc(g.id)}">${esc(g.name)}</button><span>${esc(subtitle(g))}</span></div>`;
const show = (k) => !state.hidden.has(k);
function tableHtml(list, periods) {
  const pcols = periods.map((p) => `<th>${esc(p.label)}</th>`).join('');
  let head; let body;
  if (state.tab === 'summary') {
    const allOn = list.length && list.every((r) => state.picked.has(r.key));
    head = `<th class="table__check"><input type="checkbox" data-pick-all aria-label="Seleccionar todas" ${allOn ? 'checked' : ''} /></th><th>Nombre de la meta <span class="ico-13" aria-hidden="true">${ACT_ICONS['sort-asc']}</span></th>${show('template') ? '<th>Plantilla</th>' : ''}${show('teams') ? '<th>Equipos</th>' : ''}${show('monthly') ? '<th>Meta mensual del equipo</th>' : ''}${show('progress') ? pcols : ''}<th></th>`;
    body = list.map(({ g, key }) => `<tr><td class="table__check"><input type="checkbox" data-pick="${esc(key)}" aria-label="Seleccionar ${esc(g.name)}" ${state.picked.has(key) ? 'checked' : ''} /></td><td>${nameCell(g)}</td>
      ${show('template') ? `<td>${esc(g.fromTemplate ? typeOf(g.template)[1] : 'Meta personalizada')}</td>` : ''}${show('teams') ? `<td>${g.teams.length ? esc(g.teams.join(', ')) : '<span class="muted">--</span>'}</td>` : ''}
      ${show('monthly') ? `<td>${teamMonthly(g) ? amount(g, teamMonthly(g)) : '<span class="muted">--</span>'}</td>` : ''}${show('progress') ? periods.map((p) => `<td>${progressCell(g, p)}</td>`).join('') : ''}<td>${goalMenu(g)}</td></tr>`).join('');
  } else if (state.tab === 'team') {
    head = `<th>Equipo</th><th>Nombre de la meta</th>${pcols}`;
    body = list.map(({ g, team }) => `<tr><td>${esc(team)}</td><td>${nameCell(g)}</td>${periods.map((p) => `<td>${progressCell(g, p)}</td>`).join('')}</tr>`).join('');
  } else {
    head = `<th>Usuario</th><th>Nombre de la meta</th>${pcols}`;
    body = list.map(({ g, owner }) => `<tr><td>${esc(owner)}</td><td>${nameCell(g)}</td>${periods.map((p) => `<td>${progressCell(g, p, owner)}</td>`).join('')}</tr>`).join('');
  }
  return `<div class="table-wrap gl__wrap"><table class="table table--fit gl__table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}
const options = (list, value) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('');
const select = (key, label, list, value) => `<select class="funnel__select" data-filter="${key}" aria-label="${label}"><option value="">${label}</option>${options(list, value)}</select>`;
function emptyText(all) {
  if (!all.length) return 'Todavía no hay metas. Usa «Crear meta» para crear la primera.';
  if (state.tab === 'users' && !Object.values(state.filters).some(Boolean) && !state.q.trim()) return 'Ninguna meta tiene metas por vendedor. Edita una meta y escribe la de cada vendedor.';
  return 'No hay metas con estos filtros.';
}

// ---------- pantalla ----------
root.innerHTML = `<div class="page-head"><h1 class="page-title">Metas</h1>
    <div class="page-head__actions"><button class="btn btn--ghost" type="button" data-do="meta-report">Crear metainforme</button><button class="btn btn--ghost" type="button" data-do="export">Exportar</button>
      <div class="menu"><button class="btn btn--primary" type="button" aria-haspopup="true" aria-expanded="false">Crear meta <span class="caret"></span></button><div class="menu__panel menu__panel--right menu__panel--wide">
        <button class="menu__item gl__create" type="button" data-do="from-template"><strong>Crear a partir de plantilla</strong><span class="muted">Explora, ve y elige plantillas de metas preelaboradas</span></button>
        <button class="menu__item gl__create" type="button" data-do="from-scratch"><strong>Crear desde cero</strong><span class="muted">Crea una meta con su tipo, pipeline, equipos y la meta de cada vendedor.</span></button></div></div></div></div>
  <section class="gl" id="goals-main"></section>`;
const main = root.querySelector('#goals-main');
const head = root.querySelector('.page-head');

// ---------- «Plantillas de metas» ----------
const inPick = (k) => { const t = TEMPLATE_INFO[k]; return state.pick.kind === 'all' || (state.pick.kind === 'category' ? t.category : t.object) === state.pick.value; };
function templatesHtml() {
  const nav = (kind, value, label) => {
    const on = state.pick.kind === kind && state.pick.value === value;
    const n = GOAL_TYPES.filter(([k]) => kind === 'all' || (kind === 'category' ? TEMPLATE_INFO[k].category : TEMPLATE_INFO[k].object) === value).length;
    return `<button class="rp__nav${on ? ' is-active' : ''}" type="button" data-pick-kind="${kind}" data-pick-value="${esc(value)}" ${on ? 'aria-current="true"' : ''}>${esc(label)}<span class="tag tag--none">${n}</span></button>`;
  };
  const group = (title, kind, list) => `<div><h2 class="card__title">${title}</h2><details class="rp__suite" open><summary>${title}</summary>${list.map((v) => nav(kind, v, v)).join('')}</details></div>`;
  const cards = GOAL_TYPES.filter(([k]) => inPick(k)).map(([k, l, text]) => `<article class="wfc__card gl__tpl"><span class="wfc__cardicon">${ACT_ICONS[TEMPLATE_INFO[k].icon]}</span><strong>${esc(l)}</strong><p>${esc(text)}</p>
    <span class="gl__tplfoot"><button class="btn btn--ghost btn--sm" type="button" data-define="${k}">Definir meta</button><button class="link-btn" type="button" data-details="${k}">Ver detalles</button></span></article>`).join('');
  return `<div class="gl__tplhead"><button class="link-btn" type="button" data-do="back">‹ Volver a metas</button><h1 class="page-title">Plantillas de metas</h1></div>
    <div class="rp__create"><aside class="rp__side" aria-label="Filtrar plantillas"><nav aria-label="Plantillas">${nav('all', '', 'Todas las plantillas')}</nav>${group('Categoría', 'category', CATEGORIES)}${group('Objeto', 'object', OBJECTS)}</aside>
      <section class="rp__main" aria-label="Plantillas"><h2 class="card__title">${esc(state.pick.kind === 'all' ? 'Disponibles en Omni' : state.pick.value)}</h2><div class="wfc__gallery rp__cards">${cards}</div></section></div>`;
}
function openTemplates(on) {
  state.view = on ? 'templates' : 'list';
  history.replaceState(null, '', on ? '#plantillas' : location.pathname);
  render();
  window.scrollTo(0, 0);
}
const defineGoal = (k) => goalForm({ template: k, name: `${typeOf(k)[1]} ${state.year}` }, { fromTemplate: true });
function templateDetails(k) {
  const [, l, text, money] = typeOf(k);
  const t = TEMPLATE_INFO[k];
  const { el, close } = openDrawer({
    title: l,
    body: `<p>${esc(text)}</p><dl class="gl__facts"><dt>Categoría</dt><dd>${esc(t.category)}</dd><dt>Objeto</dt><dd>${esc(t.object)}</dd><dt>Se mide en</dt><dd>${money ? `Importe, en ${esc(homeCurrency())}` : 'Cantidad'}</dd><dt>Por pipeline</dt><dd>${usesPipeline(k) ? 'Sí' : 'No'}</dd></dl>
      <h3 class="card__title">Cómo se calcula</h3><p>${esc(t.how)}</p><p class="muted">La meta es mensual: la del equipo y, si quieres, la de cada vendedor.</p>`,
    foot: `<button class="btn btn--primary" type="button" data-define="${k}">Definir meta</button>${CANCEL}`,
  });
  el.querySelector('[data-define]').addEventListener('click', () => { close(); defineGoal(k); });
}

function render() {
  head.hidden = state.view === 'templates';
  if (state.view === 'templates') { main.innerHTML = templatesHtml(); return; }
  const all = listGoals();
  const list = rows();
  const pages = Math.max(1, Math.ceil(list.length / state.size));
  state.page = Math.min(state.page, pages);
  const shown = list.slice((state.page - 1) * state.size, state.page * state.size);
  const f = state.filters;
  const teams = [...new Set([ALL_TEAMS, ...availableTeams(), ...all.flatMap((g) => g.teams)])];
  main.innerHTML = `<div class="search gl__search"><span class="ico ico--search" aria-hidden="true"></span><input type="search" id="gl-search" placeholder="Buscar por nombre de meta" aria-label="Buscar por nombre de meta" value="${esc(state.q)}" /></div>
    <div class="seg gl__tabs" role="tablist" aria-label="Vistas de las metas">${TABS.map(([k, l]) => `<button class="seg__btn${state.tab === k ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.tab === k}" data-tab="${k}">${l}</button>`).join('')}</div>
    <div class="rp__filters gl__filters">${select('template', 'Plantillas de metas', GOAL_TYPES.map(([k, l]) => [k, l]), f.template)}${select('goal', 'Nombre de la meta', all.map((g) => [g.id, g.name]), f.goal)}
      <select class="funnel__select" data-breakdown aria-label="Desglose de progreso">${options(BREAKDOWNS.map(([k, l]) => [k, k === 'total' ? 'Desglose de progreso total' : `Desglose: ${l.toLowerCase()}`]), state.breakdown)}</select>
      ${select('team', 'Equipos', teams.map((t) => [t, t]), f.team)}${select('pipeline', 'Pipelines', pipelines().map((p) => [p, p]), f.pipeline)}
      ${state.tab === 'summary' ? `<div class="menu"><button class="btn btn--ghost btn--sm" type="button" aria-haspopup="true" aria-expanded="false">Mostrar opciones <span class="caret"></span></button><div class="menu__panel">${COLUMNS.map(([k, l]) => `<button class="menu__item" type="button" role="menuitemcheckbox" aria-checked="${show(k)}" data-column="${k}">${show(k) ? '✓ ' : '+ '}${l}</button>`).join('')}</div></div>` : ''}
      <div class="gl__year"><button class="icon-btn" type="button" data-year="-1" aria-label="Año anterior">‹</button><span>${yearLabel(state.year)}</span><button class="icon-btn" type="button" data-year="1" aria-label="Año siguiente">›</button></div></div>
    ${state.picked.size && state.tab === 'summary' ? `<div class="rp__bulk"><strong>${num(state.picked.size)} ${state.picked.size === 1 ? 'seleccionada' : 'seleccionadas'}</strong><button class="link-btn" type="button" data-do="bulk-delete">Eliminar</button><button class="link-btn" type="button" data-do="bulk-clear">Quitar selección</button></div>` : ''}
    ${shown.length ? tableHtml(shown, periodsOf(state.year, state.breakdown)) : `<p class="empty" role="status">${emptyText(all)}</p>`}
    ${shown.length ? pagination({ page: state.page, pages, size: state.size, sizes: [25, 50, 100] }) : ''}`;
  bindPagination(main, ({ page, size }) => { state.page = page; if (size) state.size = size; render(); });
  wireMenus(root);
  // Con el desglose por mes la tabla se desplaza de lado y recorta lo que sale de su caja: el menú «Acciones» de las
  // últimas filas se abre hacia arriba cuando abajo no cabe y arriba sí.
  main.querySelectorAll('.gl__table .menu > button').forEach((btn) => btn.addEventListener('click', () => {
    const panel = btn.parentElement.querySelector('.menu__panel');
    const box = btn.closest('.table-wrap').getBoundingClientRect();
    panel.classList.remove('menu__panel--up');
    const r = panel.getBoundingClientRect();
    if (r.bottom > box.bottom && r.top - btn.offsetHeight - r.height > box.top) panel.classList.add('menu__panel--up');
  }));
}

// ---------- formularios ----------
const CANCEL = '<button class="btn btn--ghost" type="button" data-drawer-close>Cancelar</button>';
function askForm({ title, body, submit, danger, onSubmit }) {
  const { el, close } = openDrawer({ title, body: `${body}<p role="alert"></p>`, foot: `${submit ? `<button class="btn btn--primary${danger ? ' tpls__danger' : ''}" type="submit">${esc(submit)}</button>` : ''}${CANCEL}` });
  const form = el.querySelector('form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    try { const done = onSubmit(form); close(); render(); if (done) toast(done); } catch (error) { form.querySelector('[role="alert"]').textContent = error.message; }
  });
  return form;
}
const input = (attr, value) => `<input type="number" min="0" step="any" inputmode="decimal" ${attr} value="${Number(value) || ''}" placeholder="0" />`;
function goalForm(goal, { fromTemplate }) {
  const g = { teams: [], owners: {}, team: 0, pipeline: pipelines()[0] || '', ...goal };
  const owners = [...new Set([...ownerNames(), ...Object.keys(g.owners)])];
  const teams = [...new Set([...availableTeams(), ...g.teams])];
  const fields = (template) => `${usesPipeline(template) ? `<label class="field"><span>Pipeline</span><select name="pipeline">${template === 'ingresos' ? '' : '<option value="">Todos los pipelines</option>'}${options(pipelines().map((p) => [p, p]), g.pipeline)}</select></label>` : ''}
    <fieldset class="field"><span>Equipos</span>${teams.map((t) => `<label class="radio"><input type="checkbox" name="team-pick" value="${esc(t)}" ${g.teams.includes(t) ? 'checked' : ''} /> <span>${esc(t)}</span></label>`).join('')}</fieldset>
    <p class="muted">${isMoney(template) ? `Importes por mes, en ${esc(homeCurrency())}.` : 'Cantidades por mes.'} Las ve todo el equipo.</p>
    <label class="field"><span>Meta mensual del equipo</span>${input('name="team"', g.team)}<small class="muted">Si la dejas vacía, se usa la suma de los vendedores.</small></label>
    ${owners.map((o) => `<label class="field"><span>${esc(o)}</span>${input(`data-goal-owner="${esc(o)}"`, g.owners[o])}</label>`).join('')}`;
  const form = askForm({
    title: goal.id ? 'Editar meta' : 'Crear meta', submit: goal.id ? 'Guardar' : 'Crear meta',
    body: `<label class="field"><span>Nombre de la meta</span><input name="name" maxlength="120" value="${esc(g.name || '')}" autocomplete="off" required /></label>
      ${fromTemplate ? `<p><strong>Plantilla:</strong> ${esc(typeOf(g.template)[1])}<br /><span class="muted">${esc(typeOf(g.template)[2])}</span></p><input type="hidden" name="template" value="${esc(g.template)}" />`
    : `<label class="field"><span>Tipo de meta</span><select name="template">${options(GOAL_TYPES.map(([k, l]) => [k, l]), g.template)}</select></label><p class="muted" data-type-text>${esc(typeOf(g.template)[2])}</p>`}
      <div data-goal-fields>${fields(g.template)}</div>`,
    onSubmit: (f) => {
      if ([...f.querySelectorAll('input[type="number"]')].some((i) => (i.validity && i.validity.badInput) || Number(i.value) < 0)) throw new Error('Escribe cifras de cero en adelante.');
      const saved = saveGoal({
        id: goal.id, name: f.elements.name.value, template: f.elements.template.value, pipeline: f.elements.pipeline ? f.elements.pipeline.value : '',
        teams: [...f.querySelectorAll('[name="team-pick"]:checked')].map((i) => i.value), team: f.elements.team.value, fromTemplate: goal.id ? undefined : fromTemplate,
        owners: Object.fromEntries([...f.querySelectorAll('[data-goal-owner]')].map((i) => [i.dataset.goalOwner, i.value])),
      }, { by: myName() });
      if (state.view === 'templates') { state.view = 'list'; history.replaceState(null, '', location.pathname); }
      return goal.id ? 'Meta guardada' : `Meta «${saved.name}» creada`;
    },
  });
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'template' || e.target.type === 'hidden') return;
    g.template = e.target.value;
    form.querySelector('[data-type-text]').textContent = typeOf(g.template)[2];
    form.querySelector('[data-goal-fields]').innerHTML = fields(g.template);
  });
  form.elements.name.focus();
}

// ---------- acciones ----------
const exportRows = () => {
  const periods = periodsOf(state.year, state.breakdown);
  const cell = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
  const lead = { summary: ['Nombre de la meta', 'Tipo', 'Pipeline', 'Plantilla', 'Equipos', 'Meta mensual del equipo'], team: ['Equipo', 'Nombre de la meta'], users: ['Usuario', 'Nombre de la meta'] }[state.tab];
  const head = [...lead, ...periods.flatMap((p) => [`${p.label} logrado`, `${p.label} meta`, `${p.label} %`])];
  const body = rows().map(({ g, team, owner }) => {
    const first = state.tab === 'summary' ? [g.name, typeOf(g.template)[1], g.pipeline || 'Todos los pipelines', g.fromTemplate ? typeOf(g.template)[1] : 'Meta personalizada', g.teams.join(', '), teamMonthly(g)] : [team || owner, g.name];
    return [...first, ...periods.flatMap((p) => { const r = progressOf(g, p.start, p.end, owner || ''); return [r.actual, r.target, r.pct ?? '']; })];
  });
  download(`metas-${state.year}.csv`, [head, ...body].map((l) => l.map(cell).join(',')).join('\r\n'));
};
const actions = {
  'from-template': () => openTemplates(true),
  back: () => openTemplates(false),
  'from-scratch': () => goalForm({ template: 'ingresos', name: '' }, { fromTemplate: false }),
  edit: (id) => { const g = getGoal(id); goalForm(g, { fromTemplate: g.fromTemplate }); },
  clone: (id) => { const g = getGoal(id); saveGoal({ ...g, id: undefined, name: `Copia de ${g.name}` }, { by: myName() }); render(); toast('Meta clonada'); },
  delete: (id) => {
    const g = getGoal(id);
    askForm({ title: 'Eliminar meta', danger: true, submit: 'Eliminar meta', body: `<p>¿Eliminar «${esc(g.name)}»?${g.template === 'ingresos' ? ' Las gráficas de cerrados vs. meta y de logro de cuotas de este pipeline se quedarán sin meta.' : ''} Esta acción no se puede deshacer.</p>`, onSubmit: () => { removeGoal(id); state.picked.delete(id); return 'Meta eliminada'; } });
  },
  'bulk-delete': () => {
    const ids = [...state.picked];
    askForm({ title: 'Eliminar metas', danger: true, submit: 'Eliminar', body: `<p>¿Eliminar ${ids.length === 1 ? `«${esc(getGoal(ids[0]).name)}»` : `${ids.length} metas`}? Esta acción no se puede deshacer.</p>`, onSubmit: () => { ids.forEach(removeGoal); state.picked.clear(); return ids.length === 1 ? 'Meta eliminada' : 'Metas eliminadas'; } });
  },
  'bulk-clear': () => { state.picked.clear(); render(); },
  export: exportRows,
  // Los informes de Omni que usan las metas de ingresos, en un panel que la persona puede editar.
  'meta-report': () => {
    const free = panels.list().filter((p) => panels.canEdit(p.id));
    askForm({
      title: 'Crear metainforme', submit: free.length ? 'Agregar al panel' : '',
      body: `<p>Agrega a un panel los informes que comparan lo logrado con las metas de ingresos: «Total de negocios cerrados vs. meta» y «Logro de cuotas».</p>
        ${free.length ? `<label class="field"><span>Panel</span><select name="panel">${options(free.map((p) => [p.id, p.name]), '')}</select></label>` : '<p class="muted">No tienes paneles que puedas editar. Crea uno en Informes › Paneles.</p>'}
        <p><a href="../?informe=equipo%3A0">Ver «Total de negocios cerrados vs. meta»</a> · <a href="../?informe=equipo%3A3">Ver «Logro de cuotas»</a></p>`,
      onSubmit: (f) => {
        let p = panels.get(f.elements.panel.value);
        ['equipo:0', 'equipo:3'].forEach((key) => { panels.update(p.id, withCard(p, key)); p = panels.get(p.id); });
        return `Informes de metas agregados a «${p.name}»`;
      },
    });
  },
};

root.addEventListener('click', (e) => {
  const on = (sel) => e.target.closest(sel);
  let b;
  if ((b = on('[data-pick-kind]'))) { state.pick = { kind: b.dataset.pickKind, value: b.dataset.pickValue }; render(); return; }
  if ((b = on('[data-define]'))) { defineGoal(b.dataset.define); return; }
  if ((b = on('[data-details]'))) { templateDetails(b.dataset.details); return; }
  if ((b = on('[data-tab]'))) { state.tab = b.dataset.tab; state.page = 1; state.picked.clear(); render(); return; }
  if ((b = on('[data-column]'))) { const k = b.dataset.column; if (state.hidden.has(k)) state.hidden.delete(k); else state.hidden.add(k); render(); return; }
  if ((b = on('[data-year]'))) { state.year += Number(b.dataset.year); render(); return; }
  if ((b = on('[data-do]'))) { closeMenus(); actions[b.dataset.do](b.dataset.id); }
});
root.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.filter) { state.filters[t.dataset.filter] = t.value; state.page = 1; render(); }
  if (t.dataset.breakdown !== undefined) { state.breakdown = t.value; render(); }
  if (t.dataset.pick) { if (t.checked) state.picked.add(t.dataset.pick); else state.picked.delete(t.dataset.pick); render(); }
  if (t.dataset.pickAll !== undefined) { main.querySelectorAll('[data-pick]').forEach((i) => { if (t.checked) state.picked.add(i.dataset.pick); else state.picked.delete(i.dataset.pick); }); render(); }
});
root.addEventListener('input', (e) => {
  if (e.target.id !== 'gl-search') return;
  state.q = e.target.value; state.page = 1; render();
  const box = main.querySelector('#gl-search'); box.focus(); box.setSelectionRange(box.value.length, box.value.length);
});
// Un enlace o «Atrás» del navegador que cambia `#plantillas` también cambia de página.
window.addEventListener('hashchange', () => { state.view = location.hash === '#plantillas' ? 'templates' : 'list'; render(); });
render();
export { render, state };
