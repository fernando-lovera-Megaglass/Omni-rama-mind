import { ACT_ICONS, OBJECT_ICONS, ico } from './action-icons.js';
// Workflow editor (automation/editor/?id=): one dark top bar as the original's («‹ Volver a workflows», the
// Archivo/Editar/Configuración/Visualización/Ayuda menus, the editable name with its ACTIVADA/BORRADOR badge,
// the autosave indicator, Prueba, Historial del rendimiento and the Publicar/Desactivar switch), the canvas
// controls (undo/redo, zoom, fit, minimap), the trigger card with its OR groups of AND conditions, connectors
// with "+" that open the action catalogue in the side panel, action cards (numbered, icon per type, token
// chips, recipient in green, a toolbar on hover), if/then branches, the Fin node and the right-hand config panel.
import { toast, wireMenus, closeMenus } from './shell.js';
import { OWNERS, relativeTimeFine, formatDate } from './data.js';
import { ready, workflowById, saveWorkflow, createWorkflow, scheduleText, SCHEDULE_FREQS, WEEKDAYS, cloneWorkflow, deleteWorkflows, unpublish, performance, simulate, matchingRecords, recordsOf, recordName, conditionProperties, propertyDef, conditionText, OPERATORS, OBJECT_TYPES, OBJECT_LABEL, OBJECT_PLURAL, ACTION_CATALOG, ACTION_DEFS, childrenOf, newAction, insertAction, removeAction, moveAction, describeAction, problemsOf, ENROLL_CAP, ME } from './workflows-data.js';
import { ready as engineReady, publishWorkflow, activeRunsOf, runsOf, actionHistory, cancelRun, processDueRuns, startWorkflowChecker, stepLabel, whenText, ESTADO_LABELS } from './workflow-engine.js';
import { markersToChips, openTokenPicker, OBJECTS as TOKEN_OBJECTS } from './tokens.js';
import { enhanceOwnerSelects } from './owner-select.js';

await ready;
await engineReady;
// The editor has no shell: start the checker here so due runs (ended delays) advance while it is open.
startWorkflowChecker();
const root = document.getElementById('wfe-root');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const uuid = () => (globalThis.crypto && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
const state = { wf: null, selected: null, panel: null, adding: null, catalogQ: '', triggerQ: '', triggerObj: '', triggerStep: null, zoom: 100, minimap: false, editingName: false, undo: [], redo: [] };
const GROUP_CLASS = { 'Comunicación': 'com', CRM: 'crm', Flujo: 'flow', Tareas: 'task' };
const BADGE = { published: 'ACTIVADA', off: 'RETIRADA', draft: 'BORRADOR' };
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const snapshot = () => JSON.stringify(state.wf);

// ---------- persistence / history ----------
// Every change is saved on its own a moment later (the bar says «Guardando…» and then «Todos los cambios
// guardados», as the original's autosave indicator).
let saveTimer = null;
const SAVE_TEXT = { idle: 'Sin cambios', saving: 'Guardando…', saved: 'Todos los cambios guardados' };
function setSaveState(s) { state.saveState = s; const el = $('wfe-saved'); if (el) el.textContent = SAVE_TEXT[s]; }
function commit({ history = true } = {}) {
  if (history) { state.undo.push(state.lastSnapshot || snapshot()); if (state.undo.length > 50) state.undo.shift(); state.redo = []; }
  state.lastSnapshot = snapshot();
  setSaveState('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { keepRunMark(); saveWorkflow(state.wf.id, state.wf); setSaveState('saved'); }, 300);
}
function flush() { clearTimeout(saveTimer); keepRunMark(); saveWorkflow(state.wf.id, state.wf); setSaveState('saved'); }
// The checker marks when it last ran a scheduled workflow; saving from the editor keeps that mark.
function keepRunMark() { const cur = workflowById(state.wf.id); const mark = cur && cur.trigger && cur.trigger.schedule && cur.trigger.schedule.lastRunAt; if (mark && state.wf.trigger.schedule) state.wf.trigger.schedule.lastRunAt = mark; }
// Icons of the card toolbars (same line style as the action icons).
const UI = {
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 2.5"/></svg>',
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M4 12h7M4 17h10"/><path d="m16 10 4 4m0-4-4 4"/></svg>',
  data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>',
  dup: ico('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h4"/>'),
  up: ico('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  down: ico('<path d="M12 5v14M5 12l7 7 7-7"/>'),
  copy: ACT_ICONS.copy,
  trash: ico('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/>'),
  undo: ico('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'),
  redo: ico('<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>'),
  fit: ico('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  map: ico('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
};
function undo() { if (!state.undo.length) return; state.redo.push(snapshot()); state.wf = JSON.parse(state.undo.pop()); state.lastSnapshot = snapshot(); state.selected = null; state.panel = null; flush(); render(); }
function redo() { if (!state.redo.length) return; state.undo.push(snapshot()); state.wf = JSON.parse(state.redo.pop()); state.lastSnapshot = snapshot(); flush(); render(); }

// ---------- rendering ----------
function numbering() {
  const map = {};
  let n = 0;
  const walk = (parentId, branch) => childrenOf(state.wf.actions, parentId, branch).forEach((a) => { n += 1; map[a.id] = n; if (a.type === 'branch') { walk(a.id, 'yes'); walk(a.id, 'no'); } });
  walk(null, '');
  return { map, total: n };
}
const connector = (parentId, branch, index) => `<div class="wfc"><span class="wfc__line" aria-hidden="true"></span><button class="wfc__add" type="button" data-add-parent="${esc(parentId || '')}" data-add-branch="${esc(branch || '')}" data-add-index="${index}" aria-label="Agregar acción" title="Agregar acción">+</button><span class="wfc__line" aria-hidden="true"></span></div>`;
function cardHtml(a, numbers) {
  const def = ACTION_DEFS[a.type] || { label: a.type, icon: '•', group: 'CRM' };
  const d = describeAction(state.wf, a);
  const selected = state.selected && state.selected.kind === 'action' && state.selected.id === a.id;
  return `
    <article class="wfn wfn--action wfn--${GROUP_CLASS[def.group] || 'crm'}${selected ? ' is-selected' : ''}" data-node="${esc(a.id)}">
      <div class="wfn__head"><span class="wfn__ico" aria-hidden="true">${def.icon}</span><div class="wfn__text"><strong>${numbers.map[a.id]}. ${esc(def.label)}</strong><div class="wfn__desc">${markersToChips(esc(d.text), { short: true })}${d.to ? ` <span class="wfn__to">${esc(d.to)}</span>` : ''}</div></div></div>
      <div class="wfn__foot">
        <button type="button" data-act-dup="${esc(a.id)}" title="Duplicar" aria-label="Duplicar">${UI.dup}</button><button type="button" data-act-up="${esc(a.id)}" title="Mover arriba" aria-label="Mover arriba">${UI.up}</button><button type="button" data-act-down="${esc(a.id)}" title="Mover abajo" aria-label="Mover abajo">${UI.down}</button><button type="button" data-act-copy="${esc(a.id)}" title="Copiar" aria-label="Copiar">${UI.copy}</button><button type="button" data-act-del="${esc(a.id)}" title="Eliminar" aria-label="Eliminar">${UI.trash}</button>
        <button class="link-btn wfn__details" type="button" data-select-action="${esc(a.id)}">Detalles</button>
      </div>
    </article>
    ${a.type === 'branch' ? `<div class="wfb"><div class="wfb__col"><div class="wfb__lbl wfb__lbl--yes">Sí</div>${flowHtml(a.id, 'yes', numbers)}<div class="wfb__join muted">continúa</div></div><div class="wfb__col"><div class="wfb__lbl wfb__lbl--no">No</div>${flowHtml(a.id, 'no', numbers)}<div class="wfb__join muted">continúa</div></div></div>` : ''}`;
}
function flowHtml(parentId, branch, numbers) {
  const list = childrenOf(state.wf.actions, parentId, branch);
  return `${connector(parentId, branch, 0)}${list.map((a, i) => `${cardHtml(a, numbers)}${connector(parentId, branch, i + 1)}`).join('')}`;
}
function triggerHtml() {
  const w = state.wf;
  const groups = (w.trigger && w.trigger.groups) || [];
  const selected = state.selected && state.selected.kind === 'trigger';
  return `
    <article class="wfn wfn--trigger${selected ? ' is-selected' : ''}" data-node="trigger">
      <div class="wfn__head"><span class="wfn__ico" aria-hidden="true">${ACT_ICONS.lightning}</span><div class="wfn__text"><strong>${w.trigger && w.trigger.schedule ? 'En una programación' : w.trigger && w.trigger.manual && !groups.length ? 'Se activa manualmente' : `Activar la inscripción para ${esc(OBJECT_PLURAL[w.objectType])}`}</strong><small class="muted">${w.trigger && w.trigger.schedule ? `${esc(scheduleText(w.trigger.schedule))}: inscribe los ${esc(OBJECT_PLURAL[w.objectType])} que cumplan estas condiciones` : w.trigger && w.trigger.manual && !groups.length ? `Los ${esc(OBJECT_PLURAL[w.objectType])} se inscriben a mano desde su ficha` : `Solo inscribir ${esc(OBJECT_PLURAL[w.objectType])} que cumplan estas condiciones`}</small></div></div>
      <div class="wfn__body">${groups.length ? groups.map((g, i) => `${i ? '<div class="wfn__or">o</div>' : ''}<div class="wfn__group"><div class="wfn__grouph">Grupo ${i + 1}</div>${(g.conditions || []).length ? (g.conditions || []).map((c, j) => `${j ? '<div class="wfn__and">y</div>' : ''}<div class="wfn__cond">${esc(conditionText(w.objectType, c))}</div>`).join('') : '<div class="muted">Sin condiciones</div>'}</div>`).join('') : (w.trigger && w.trigger.manual ? '<div class="muted">Sin desencadenante automático: inscribe los registros desde su ficha.</div>' : '<div class="muted">Añade condiciones para decidir qué registros se inscriben.</div>')}</div>
      <div class="wfn__foot"><button type="button" data-we="trigger-clear" title="Vaciar condiciones" aria-label="Vaciar condiciones">${UI.trash}</button><button class="wfn__reenroll" type="button" data-we="reenroll" title="Reinscribir cuando vuelva a cumplir las condiciones">${w.trigger && w.trigger.reenroll ? 'Reinscripción activada' : 'Reinscripción desactivada'}</button><button class="link-btn wfn__details" type="button" data-we="select-trigger">Detalles</button></div>
    </article>`;
}
function render() {
  const w = state.wf;
  const numbers = numbering();
  const published = w.status === 'published';
  const active = activeRunsOf(w.id).length;
  document.title = `${w.name} | Omni`;
  root.innerHTML = `
    <div class="wfe">
      <header class="wfe__bar">
        <a class="wfe__back" href="../"><span aria-hidden="true">‹</span> Volver a workflows</a>
        <nav class="wfe__menus" aria-label="Menú del editor">
          <div class="menu"><button type="button" aria-haspopup="true">Archivo</button><div class="menu__panel"><button class="menu__item" type="button" data-we="save">Guardar</button><button class="menu__item" type="button" data-we="clone">Clonar</button><button class="menu__item" type="button" data-we="details">Detalles del workflow</button><div class="menu__sep"></div><button class="menu__item menu__item--danger" type="button" data-we="delete">Eliminar</button></div></div>
          <div class="menu"><button type="button" aria-haspopup="true">Editar</button><div class="menu__panel"><button class="menu__item" type="button" data-we="undo" ${state.undo.length ? '' : 'disabled'}>Deshacer</button><button class="menu__item" type="button" data-we="redo" ${state.redo.length ? '' : 'disabled'}>Rehacer</button><div class="menu__sep"></div><button class="menu__item" type="button" data-we="delete-selected" ${state.selected && state.selected.kind === 'action' ? '' : 'disabled'}>Eliminar acción seleccionada</button></div></div>
          <div class="menu"><button type="button" aria-haspopup="true">Configuración</button><div class="menu__panel"><button class="menu__item" type="button" data-we="details">Detalles del workflow</button><button class="menu__item" type="button" data-we="reenroll">${w.trigger.reenroll ? 'Desactivar la reinscripción' : 'Activar la reinscripción'}</button><button class="menu__item" type="button" data-we="select-trigger">Tipo de objeto y desencadenante</button></div></div>
          <div class="menu"><button type="button" aria-haspopup="true">Visualización</button><div class="menu__panel"><button class="menu__item" type="button" data-we="zoom-in">Acercar</button><button class="menu__item" type="button" data-we="zoom-out">Alejar</button><button class="menu__item" type="button" data-we="zoom-reset">Ajustar a la ventana</button><button class="menu__item" type="button" data-we="minimap">${state.minimap ? 'Ocultar panel de minimapa' : 'Mostrar panel de minimapa'}</button></div></div>
          <div class="menu"><button type="button" aria-haspopup="true">Ayuda</button><div class="menu__panel"><button class="menu__item" type="button" data-we="help">Cómo funcionan los workflows</button><button class="menu__item" type="button" data-we="shortcuts">Atajos de teclado</button></div></div>
        </nav>
        <div class="wfe__name">${state.editingName ? `<input id="wfe-name" class="wfe__nameinput" value="${esc(w.name)}" aria-label="Nombre del workflow" />` : `<h1 id="wfe-title">${esc(w.name)}</h1><button class="wfe__pencil" type="button" data-we="rename" aria-label="Cambiar nombre" title="Cambiar nombre">✎</button>`}<span class="wfe__badge wfe__badge--${esc(w.status)}">${BADGE[w.status] || w.status}</span></div>
        <div class="wfe__barright">
          <span class="wfe__saved" id="wfe-saved" role="status">${SAVE_TEXT[state.saveState || 'idle']}</span>
          <button class="btn btn--bar btn--sm" type="button" data-we="test">Prueba</button>
          <button class="btn btn--bar btn--sm" type="button" data-we="history">Historial del rendimiento${active ? ` <span class="wfe__count">${active}</span>` : ''}</button>
          <label class="wfe__publish switchwrap"><span>${published ? 'Desactivar' : 'Publicar'}</span><input type="checkbox" class="switch" id="wfe-publish" ${published ? 'checked' : ''} /></label>
        </div>
      </header>
      <div class="wfe__work${state.panel === 'triggers' ? ' wfe__work--left' : ''}${locked() ? ' wfe__work--locked' : ''}"><div class="wfe__lock" aria-hidden="true"></div>
        <div class="wfe__controls"><button type="button" data-we="undo" ${state.undo.length ? '' : 'disabled'} aria-label="Deshacer" title="Deshacer">${UI.undo}</button><button type="button" data-we="redo" ${state.redo.length ? '' : 'disabled'} aria-label="Rehacer" title="Rehacer">${UI.redo}</button><span class="wfe__sep"></span><button type="button" data-we="zoom-out" aria-label="Alejar" title="Alejar">−</button><span class="wfe__zoom" id="wfe-zoom">${state.zoom} %</span><button type="button" data-we="zoom-in" aria-label="Acercar" title="Acercar">+</button><button type="button" data-we="zoom-reset" aria-label="Ajustar a la ventana" title="Ajustar a la ventana">${UI.fit}</button><span class="wfe__sep"></span><button type="button" data-we="minimap" aria-pressed="${state.minimap}" title="${state.minimap ? 'Ocultar panel de minimapa' : 'Mostrar panel de minimapa'}">${UI.map}<span>Minimapa</span></button></div>
        <div class="wfe__canvaswrap"><div class="wfe__canvas" id="wfe-canvas" style="transform: scale(${state.zoom / 100})">${triggerHtml()}${flowHtml(null, '', numbers)}<div class="wfn wfn--end" id="wfe-end">${numbers.total + 1}. Fin</div></div>${state.minimap ? `<div class="wfe__minimap" id="wfe-minimap"><strong>Minimapa</strong>${minimapRows(numbers)}</div>` : ''}</div>
        <aside class="wfe__panel" id="wfe-panel" ${state.panel ? '' : 'hidden'}>${panelHtml()}</aside>
      </div>
    </div>`;
  wireMenus(root);
  if (state.editingName) { const i = $('wfe-name'); if (i) { i.focus(); i.select(); } }
}
function minimapRows(numbers) {
  const labels = [...state.wf.actions.map((a) => `${numbers.map[a.id]}. ${ACTION_DEFS[a.type] ? ACTION_DEFS[a.type].label : a.type}`), `${numbers.total + 1}. Fin`];
  return `<div class="wfe__minirow">${ACT_ICONS.lightning} Desencadenante</div>${labels.map((label) => `<div class="wfe__minirow">${esc(label)}</div>`).join('')}`;
}
function renderCanvas() { const numbers = numbering(); $('wfe-canvas').innerHTML = `${triggerHtml()}${flowHtml(null, '', numbers)}<div class="wfn wfn--end" id="wfe-end">${numbers.total + 1}. Fin</div>`; const mm = $('wfe-minimap'); if (mm) mm.outerHTML = `<div class="wfe__minimap" id="wfe-minimap"><strong>Minimapa</strong>${minimapRows(numbers)}</div>`; }
function renderPanel() { const p = $('wfe-panel'); p.hidden = !state.panel; p.parentElement.classList.toggle('wfe__work--left', state.panel === 'triggers'); p.parentElement.classList.toggle('wfe__work--locked', locked()); p.innerHTML = panelHtml(); wireMenus(p); enhanceOwnerSelects(p); }

// ---------- panel ----------
const propOptions = (type, value) => `<option value="">Elige una propiedad</option>${conditionProperties(type).map((p) => `<option value="${esc(p.key)}" ${p.key === value ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}`;
function valueInput(type, c) {
  if (c.operator === 'known' || c.operator === 'unknown') return '';
  const p = propertyDef(type, c.property);
  const vals = Array.isArray(c.value) ? c.value.map(String) : [String(c.value ?? '')];
  if (p && p.options) {
    if (c.operator === 'is_any_of') return `<select class="wfcond__val" data-cond-val="${esc(c.id)}" multiple size="4" aria-label="Valores">${p.options.map(([k, l]) => `<option value="${esc(k)}" ${vals.includes(String(k)) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    return `<select class="wfcond__val" data-cond-val="${esc(c.id)}" aria-label="Valor"><option value="">Elige un valor</option>${p.options.map(([k, l]) => `<option value="${esc(k)}" ${vals[0] === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  }
  const num = p && ['number', 'currency', 'percent'].includes(p.kind) || ['lt', 'gt'].includes(c.operator);
  return `<input class="wfcond__val" data-cond-val="${esc(c.id)}" type="${num ? 'number' : 'text'}" value="${esc(vals.join('|'))}" placeholder="${c.operator === 'is_any_of' ? 'Valores separados por |' : 'Valor'}" aria-label="Valor" />`;
}
function groupsEditorHtml(type, groups, scope) {
  return `<div class="wfg-editor" data-scope="${esc(scope)}">${(groups || []).map((g, i) => `
    <div class="wfg" data-group="${esc(g.id)}">
      <div class="wfg__h"><strong>Grupo ${i + 1}</strong>${i ? '<span class="muted">· o</span>' : ''}<button type="button" data-grp-del="${esc(g.id)}" aria-label="Quitar grupo" title="Quitar grupo">${ACT_ICONS.trash}</button></div>
      ${(g.conditions || []).map((c, j) => `${j ? '<div class="wfg__and">y</div>' : ''}<div class="wfcond" data-cond="${esc(c.id)}"><select data-cond-prop="${esc(c.id)}" aria-label="Propiedad">${propOptions(type, c.property)}</select><select data-cond-op="${esc(c.id)}" aria-label="Operador">${OPERATORS.map(([k, l]) => `<option value="${k}" ${c.operator === k ? 'selected' : ''}>${l}</option>`).join('')}</select>${valueInput(type, c)}<button type="button" data-cond-del="${esc(c.id)}" aria-label="Quitar condición" title="Quitar condición">×</button></div>`).join('')}
      <button class="link-btn" type="button" data-cond-add="${esc(g.id)}">+ Agregar condición (y)</button>
    </div>`).join('')}<button class="link-btn wfg__addgroup" type="button" data-grp-add="1">+ Agregar grupo (o)</button></div>`;
}
const ownerOptions = (v) => OWNERS.filter((o) => o !== 'Sin asignar').map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('');
function actionFormHtml(a) {
  const w = state.wf; const c = a.config || {}; const t = w.objectType;
  const text = (key, label, ph = '') => `<label class="field"><span>${label}</span><input data-cfg="${key}" value="${esc(c[key] ?? '')}" placeholder="${esc(ph)}" /></label>`;
  const area = (key, label) => `<label class="field"><span>${label} <button class="link-btn wfe__token" type="button" data-token-for="${key}">Insertar ficha</button></span><textarea data-cfg="${key}" rows="3">${esc(c[key] ?? '')}</textarea></label>`;
  switch (a.type) {
    case 'send_email': return `${text('subject', 'Asunto', 'Puedes usar fichas como {{contacto.nombre}}')}${area('body', 'Cuerpo')}<p class="muted">Se envía al correo del ${esc(OBJECT_LABEL[t].toLowerCase())} desde la cuenta conectada en Ajustes › General › Correo (por la API de Gmail cuando la cuenta es de Google) y queda en la cronología del registro.</p>`;
    case 'notify_email': return `<label class="field"><span>Destinatario</span><select data-cfg="to" data-owner-select>${ownerOptions(c.to)}</select></label>${text('subject', 'Asunto')}${area('body', 'Cuerpo')}`;
    case 'notify_app': return `<label class="field"><span>Destinatario</span><select data-cfg="to" data-owner-select>${ownerOptions(c.to)}</select></label>${text('title', 'Título')}${area('text', 'Texto')}`;
    case 'marketing_email': return `<label class="field"><span>Correo de marketing</span><select data-cfg="email">${['Boletín mensual', 'Promoción de temporada', 'Bienvenida a nuevos clientes', 'Encuesta de satisfacción'].map((e) => `<option ${c.email === e ? 'selected' : ''}>${e}</option>`).join('')}</select></label>`;
    case 'create_record': return `<label class="field"><span>Tipo de registro</span><select data-cfg="objectType">${[['tasks', 'Tarea'], ['tickets', 'Ticket'], ['deals', 'Negocio']].map(([k, l]) => `<option value="${k}" ${c.objectType === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${text('name', 'Nombre', 'Puedes usar fichas como {{contacto.nombre}}')}`;
    case 'edit_record': { const p = propertyDef(t, c.property); return `<label class="field"><span>Propiedad</span><select data-cfg="property">${propOptions(t, c.property)}</select></label><label class="field"><span>Valor</span>${p && p.options ? `<select data-cfg="value"><option value="">Elige un valor</option>${p.options.map(([k, l]) => `<option value="${esc(k)}" ${String(c.value) === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : `<input data-cfg="value" value="${esc(c.value ?? '')}" />`}</label>`; }
    case 'assign_owner': return `<label class="field"><span>Propietario</span><select data-cfg="owner" data-owner-select>${ownerOptions(c.owner)}</select></label>`;
    case 'copy_property': return `<label class="field"><span>Propiedad de origen (${esc(OBJECT_LABEL[t])})</span><select data-cfg="from">${propOptions(t, c.from)}</select></label><label class="field"><span>Objeto asociado</span><select data-cfg="toObject">${OBJECT_TYPES.filter(([k]) => k !== t).map(([k, l]) => `<option value="${k}" ${c.toObject === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="field"><span>Propiedad de destino</span><select data-cfg="to" data-owner-select>${propOptions(c.toObject || 'contacts', c.to)}</select></label>`;
    case 'delay': return `<div class="enr__row"><label class="field"><span>Cantidad</span><input data-cfg="amount" type="number" min="0" value="${esc(c.amount ?? 1)}" /></label><label class="field"><span>Unidad</span><select data-cfg="unit"><option value="days" ${c.unit !== 'hours' ? 'selected' : ''}>Días</option><option value="hours" ${c.unit === 'hours' ? 'selected' : ''}>Horas</option></select></label></div>`;
    case 'branch': return `<p class="muted">Los registros que cumplan las condiciones siguen por la rama <strong>Sí</strong>; el resto, por la rama <strong>No</strong>.</p>${groupsEditorHtml(t, c.groups || [], `action:${a.id}`)}`;
    case 'goto': return `<label class="field"><span>Ir a la acción</span><select data-cfg="target"><option value="">Elige una acción</option>${w.actions.filter((x) => x.id !== a.id).map((x) => `<option value="${esc(x.id)}" ${c.target === x.id ? 'selected' : ''}>${numbering().map[x.id]}. ${esc(ACTION_DEFS[x.type].label)}</option>`).join('')}</select></label>`;
    case 'create_task': return `${text('title', 'Título de la tarea')}<div class="enr__row"><label class="field"><span>Vence en (días)</span><input data-cfg="dueDays" type="number" min="0" value="${esc(c.dueDays ?? 0)}" /></label><label class="field"><span>Tipo</span><select data-cfg="taskType">${['Tarea', 'Llamada', 'Correo'].map((x) => `<option ${c.taskType === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div><label class="field"><span>Asignada a</span><select data-cfg="assignee" data-owner-select>${ownerOptions(c.assignee)}</select></label>`;
    default: return '';
  }
}
// Mientras no se elige el desencadenante de un workflow nuevo, el lienzo queda bloqueado detrás del panel.
const locked = () => Boolean(state.wf && state.wf.trigger.pending && state.panel === 'triggers');
const TRIGGER_TILES = [['manual', UI.hand, 'Se activa manualmente'], ['filter', UI.filter, 'Cumple los criterios del filtro'], ['schedule', ACT_ICONS.clock, 'En una programación']];
const plainText = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const objectsLabel = (k) => OBJECT_PLURAL[k].charAt(0).toUpperCase() + OBJECT_PLURAL[k].slice(1);
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// Los campos de la programación: en el paso «En una programación» (scope step) y en los detalles del desencadenante (scope wf).
function scheduleFieldsHtml(sc, scope) {
  const f = (key) => `data-sched="${key}" data-sched-scope="${scope}"`;
  return `<label class="field"><span>Frecuencia</span><select ${f('freq')}>${SCHEDULE_FREQS.map(([k, l]) => `<option value="${k}" ${sc.freq === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${sc.freq === 'once' ? `<label class="field"><span>Fecha</span><input type="date" ${f('date')} value="${esc(sc.date || '')}" /></label>` : ''}
    ${sc.freq === 'weekly' ? `<label class="field"><span>Día de la semana</span><select ${f('weekday')}>${[1, 2, 3, 4, 5, 6, 0].map((d) => `<option value="${d}" ${Number(sc.weekday) === d ? 'selected' : ''}>${WEEKDAYS[d].charAt(0).toUpperCase() + WEEKDAYS[d].slice(1)}</option>`).join('')}</select></label>` : ''}
    ${sc.freq === 'monthly' ? `<label class="field"><span>Día del mes</span><input type="number" min="1" max="31" ${f('monthday')} value="${Number(sc.monthday) || 1}" /></label>` : ''}
    <label class="field"><span>Hora</span><input type="time" ${f('time')} value="${esc(sc.time || '09:00')}" /></label>`;
}
// Segundo paso de «Se activa manualmente», «Cumple los criterios del filtro» y «En una programación»: el tipo de
// objeto (y, en la programación, cuándo) y «Guardar», como en HubSpot.
function triggerSetupHtml(close) {
  const st = state.triggerStep;
  const tile = TRIGGER_TILES.find(([k]) => k === st.kind);
  const objs = OBJECT_PLURAL[st.objectType];
  const note = st.kind === 'manual' ? `Los ${objs} se inscriben a mano desde su ficha («Inscribir en un workflow»).` : st.kind === 'schedule' ? `En cada fecha se inscriben los ${objs} que cumplan los criterios que elijas después.` : `Se inscriben los ${objs} que cumplan los criterios que elijas después.`;
  return `<div class="wfe__panelhead"><strong>${tile[2]}</strong>${close}</div>
    <button class="link-btn wft__back" type="button" data-trigger-back>‹ Volver a los desencadenantes</button>
    <label class="field"><span>Tipo de objeto</span><select id="wft-object">${OBJECT_TYPES.map(([k]) => `<option value="${k}" ${st.objectType === k ? 'selected' : ''}>${objectsLabel(k)}</option>`).join('')}</select></label>
    ${st.kind === 'schedule' ? scheduleFieldsHtml(st.sched, 'step') : ''}
    <p class="muted">${note}</p>
    <button class="btn btn--primary" type="button" data-trigger-save>Guardar</button>`;
}
// Panel «Desencadenantes» (capturas del usuario, 18-dic-2026): lo primero que se ve en un workflow creado desde cero,
// a la izquierda y con el lienzo bloqueado hasta elegir. Ofrece lo que el motor de Omni ejecuta: inscripción manual,
// criterios de filtro, una programación y los valores de las propiedades de cada objeto. Hecho por: Orlando Genaro Flores.
function triggersHtml() {
  const w = state.wf;
  const close = w.trigger.pending ? '' : '<button class="bmodal__close" type="button" data-we="panel-close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button>';
  if (state.triggerStep) return triggerSetupHtml(close);
  const q = plainText(state.triggerQ.trim());
  const has = (text) => !q || plainText(text).includes(q); // sin importar acentos ni mayúsculas
  const tiles = TRIGGER_TILES.filter(([, , l]) => has(l));
  const propBtn = (k, p, withObject) => `<button class="wfe__catitem" type="button" data-trigger-prop="${esc(p.key)}" data-trigger-obj="${k}">${esc(p.label)}${withObject ? ` <small class="muted">· ${esc(objectsLabel(k))}</small>` : ''}</button>`;
  let body = '';
  let any = true;
  if (q) {
    const found = OBJECT_TYPES.flatMap(([k]) => conditionProperties(k).filter((p) => has(p.label)).map((p) => propBtn(k, p, true)));
    any = found.length > 0;
    body = found.join('');
  } else if (state.triggerObj) {
    body = `<button class="link-btn wft__back" type="button" data-trigger-objpick="">‹ Todos los objetos</button>${conditionProperties(state.triggerObj).map((p) => propBtn(state.triggerObj, p, false)).join('')}`;
  } else {
    body = OBJECT_TYPES.map(([k]) => `<button class="wfe__catitem" type="button" data-trigger-objpick="${k}"><span class="wfn__ico" aria-hidden="true">${OBJECT_ICONS[k] || ''}</span>${esc(objectsLabel(k))}</button>`).join('');
  }
  return `<div class="wfe__panelhead"><strong>Desencadenantes</strong>${close}</div>
    <h3 class="wft__title">Elige un desencadenante para iniciar este workflow</h3>
    <input class="wfe__search" id="wfe-trq" type="search" placeholder="Buscar desencadenantes y propiedades" aria-label="Buscar desencadenantes y propiedades" value="${esc(state.triggerQ)}" />
    ${tiles.length ? `<div class="wft__tiles">${tiles.map(([k, icon, l]) => `<button class="wft__tile" type="button" data-trigger="${k}"><span aria-hidden="true">${icon}</span>${l}</button>`).join('')}</div>` : ''}
    ${any ? `<details class="wft__cat" ${q || state.triggerObj ? 'open' : ''}><summary><span class="wft__chev" aria-hidden="true">›</span><span class="wft__caticon" aria-hidden="true">${UI.data}</span><span><strong>Valores de los datos</strong><small>Cuando los datos de un registro cumplen una condición</small></span></summary>
      <div class="wft__props">${body}</div></details>` : ''}
    ${!tiles.length && !any ? '<p class="muted">Ningún desencadenante coincide.</p>' : ''}
    <button class="link-btn wft__skip" type="button" data-trigger="filter">Omitir desencadenante y elegir registros elegibles</button>`;
}
function panelHtml() {
  const w = state.wf;
  if (state.panel === 'triggers') return triggersHtml();
  if (state.panel === 'catalog') {
    const q = state.catalogQ.trim().toLowerCase();
    return `<div class="wfe__panelhead"><strong>Elige una acción</strong><button class="bmodal__close" type="button" data-we="panel-close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div><input class="wfe__search" id="wfe-catq" type="search" placeholder="Buscar acciones" aria-label="Buscar acciones" value="${esc(state.catalogQ)}" /><div class="wfe__cat">${ACTION_CATALOG.map(([g, items]) => { const list = items.filter(([, l]) => !q || l.toLowerCase().includes(q)); return list.length ? `<h4>${esc(g)}</h4>${list.map(([t, l, i]) => `<button class="wfe__catitem wfn--${GROUP_CLASS[g]}" type="button" data-cat-type="${t}"><span class="wfn__ico" aria-hidden="true">${i}</span>${esc(l)}</button>`).join('')}` : ''; }).join('') || '<p class="muted">Ninguna acción coincide.</p>'}</div>`;
  }
  if (state.panel === 'config' && state.selected) {
    if (state.selected.kind === 'trigger') {
      return `<div class="wfe__panelhead"><strong>Desencadenante de inscripción</strong><button class="bmodal__close" type="button" data-we="panel-close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <label class="field"><span>Tipo de objeto</span><select id="wfe-object">${OBJECT_TYPES.map(([k, l]) => `<option value="${k}" ${w.objectType === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        ${w.trigger.schedule ? `<h4 class="wft__subhead">En una programación</h4>${scheduleFieldsHtml(w.trigger.schedule, 'wf')}` : ''}
        <p class="muted">${w.trigger.schedule ? `En cada fecha se inscribirán` : 'Solo se inscribirán'} los ${esc(OBJECT_PLURAL[w.objectType])} que cumplan todas las condiciones de al menos un grupo.</p>
        ${groupsEditorHtml(w.objectType, w.trigger.groups, 'trigger')}
        <label class="snp__check"><input type="checkbox" id="wfe-reenroll" ${w.trigger.reenroll ? 'checked' : ''} /> Reinscribir cuando vuelva a cumplir las condiciones</label>
        <p class="muted">${matchingRecords(w).length} ${esc(OBJECT_PLURAL[w.objectType])} cumplen las condiciones ahora.</p>`;
    }
    const a = w.actions.find((x) => x.id === state.selected.id);
    if (!a) return '';
    const def = ACTION_DEFS[a.type];
    return `<div class="wfe__panelhead"><strong>${numbering().map[a.id]}. ${esc(def.label)}</strong><button class="bmodal__close" type="button" data-we="panel-close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div><div class="wfe__form" data-action-form="${esc(a.id)}">${actionFormHtml(a)}</div>`;
  }
  return '';
}

// ---------- modals ----------
function modal(title, body, foot, { size = 'wide' } = {}) {
  let m = $('wfe-modal');
  if (!m) { m = document.createElement('div'); m.className = 'bmodal'; m.id = 'wfe-modal'; root.appendChild(m); m.addEventListener('click', onModalClick); document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.classList.contains('is-open')) closeModal(); }); }
  m.innerHTML = `<div class="bmodal__scrim" data-bm="close"></div><div class="bmodal__panel${size ? ` bmodal__panel--${size}` : ''}" role="dialog" aria-modal="true" aria-labelledby="wfe-modal-title"><div class="bmodal__head"><h3 id="wfe-modal-title">${esc(title)}</h3><button class="bmodal__close" type="button" data-bm="close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div><div class="bmodal__body" id="wfe-modal-body">${body}</div><div class="bmodal__foot" id="wfe-modal-foot">${foot}</div></div>`;
  m.classList.add('is-open');
  m.setAttribute('aria-hidden', 'false');
  return m;
}
const closeModal = () => { const m = $('wfe-modal'); if (m) { m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); } };
const cancelBtn = '<button class="btn btn--secondary" type="button" data-bm="close">Cerrar</button>';
function openTest() {
  const w = state.wf;
  const list = recordsOf(w.objectType).slice(0, 200);
  modal('Prueba del workflow', `<p class="muted">Elige un ${esc(OBJECT_LABEL[w.objectType].toLowerCase())} real: verás qué condiciones cumple y qué acciones se ejecutarían. La prueba no cambia nada.</p><div class="enr__row"><label class="field"><span>Registro</span><select id="wfe-test-rec">${list.map((r) => `<option value="${esc(r.id)}">${esc(recordName(w.objectType, r))}</option>`).join('')}</select></label><label class="field"><span>&nbsp;</span><button class="btn btn--primary" type="button" data-wm="run-test">Probar</button></label></div><div id="wfe-test-out" class="wfe__testout"></div>`, cancelBtn);
}
function renderTest() {
  const w = state.wf;
  const r = recordsOf(w.objectType).find((x) => String(x.id) === $('wfe-test-rec').value);
  if (!r) return;
  const sim = simulate(w, r, { apply: false });
  $('wfe-test-out').innerHTML = `
    <div class="wfe__testhead"><strong>${esc(recordName(w.objectType, r))}</strong> <span class="tag ${sim.enrolled ? 'tag--done' : 'tag--none'}">${sim.enrolled ? 'Se inscribiría' : 'No se inscribiría'}</span></div>
    <h4>Desencadenante</h4>
    ${sim.trigger.groups.length ? sim.trigger.groups.map((g, i) => `<div class="wfe__testgroup"><strong>Grupo ${i + 1}</strong> <span class="${g.ok ? 'wfe__ok' : 'wfe__ko'}">${g.ok ? '✓ cumple' : '✗ no cumple'}</span><ul>${g.conditions.map((c) => `<li><span class="${c.ok ? 'wfe__ok' : 'wfe__ko'}">${c.ok ? '✓' : '✗'}</span> ${esc(c.text)}</li>`).join('')}</ul></div>`).join('') : '<p class="muted">El desencadenante no tiene condiciones.</p>'}
    <h4>Acciones</h4>
    ${sim.enrolled ? (sim.steps.length ? `<ol class="wfe__steps">${sim.steps.map((s) => `<li><span class="${s.ok ? 'wfe__ok' : 'wfe__ko'}">${s.ok ? '✓' : '✗'}</span> <strong>${esc(s.title)}</strong> — ${esc(s.result)}</li>`).join('')}</ol>` : '<p class="muted">No hay acciones.</p>') : '<p class="muted">Como no cumple el desencadenante, no se ejecutaría ninguna acción.</p>'}`;
}
// Inscritos activos + historial: the runs of this workflow (src/workflow-engine.js) — who is in it right now,
// at which step and when it continues, every action executed (newest first) and the enrolment table.
const enrollmentTag = (e) => { const key = e.estado || (e.status === 'failed' ? 'failed' : e.status === 'in_progress' ? 'active' : e.status === 'cancelled' ? 'cancelled' : 'completed'); return `<span class="tag ${key === 'failed' ? 'tag--none' : key === 'cancelled' ? 'tag--none' : key === 'completed' ? 'tag--done' : 'tag--new'}">${esc(ESTADO_LABELS[key] || key)}</span>`; };
const recordLink = (type, id, name) => `<a class="tpls__name" href="../../${esc(type)}/record/?id=${esc(id)}">${esc(name)}</a>`;
function historyHtml() {
  const w = state.wf;
  const p = performance(w.id);
  const active = activeRunsOf(w.id);
  const history = actionHistory(w.id, { limit: 100 });
  const card = (l, v) => `<div class="seqan__card"><div class="seqan__label">${l}</div><div class="seqan__value">${v}</div></div>`;
  return `
    <div class="seqan__cards seqan__cards--4">${card('INSCRIPCIONES TOTALES', p.enrollments)}${card('ACCIONES EJECUTADAS', p.actionsRun)}${card('TASA DE ÉXITO', `${Math.round(p.successRate * 100)} %`)}${card('EN CURSO', p.inProgress)}</div>
    <div class="wfr__h"><h4 id="wfe-runs-title">Inscritos activos (${active.length})</h4><button class="btn btn--secondary btn--sm" type="button" data-wm="process-due">Procesar pasos vencidos</button></div>
    <p class="muted">Las esperas se programan: el verificador avanza los pasos vencidos al abrir Omni y cada minuto mientras está abierta.</p>
    <div class="table-wrap wfr__wrap"><table class="table tpls__table wfl__table wfr__table" id="wfe-runs"><thead><tr><th>Registro</th><th>Paso</th><th>Estado</th><th>Próxima ejecución</th><th>Inscrito</th><th></th></tr></thead><tbody>${active.length ? active.map((r) => `<tr data-run="${esc(r.id)}"><td>${recordLink(r.recordType, r.recordId, r.recordName)}</td><td>${esc(stepLabel(w, r))}</td><td>${enrollmentTag(r)}</td><td>${r.proximaEjecucion ? esc(whenText(r.proximaEjecucion)) : '<span class="muted">—</span>'}</td><td title="${esc(whenText(r.startedAt))}">${esc(relativeTimeFine(r.startedAt))}${r.enrolledBy ? ` <span class="muted">· ${esc(r.enrolledBy)}</span>` : ''}</td><td><button class="link-btn" type="button" data-wm="cancel-run" data-run="${esc(r.id)}">Cancelar inscripción</button></td></tr>`).join('') : '<tr><td colspan="6"><div class="tpls__empty">Ningún registro está inscrito ahora mismo.</div></td></tr>'}</tbody></table></div>
    <h4 class="wfr__title">Historial de acciones ejecutadas</h4>
    <div class="table-wrap wfr__wrap"><table class="table tpls__table wfl__table wfr__table" id="wfe-actlog"><thead><tr><th>Fecha</th><th>Registro</th><th>Acción</th><th>Resultado</th></tr></thead><tbody>${history.length ? history.map((l) => `<tr><td title="${esc(whenText(l.at))}">${esc(relativeTimeFine(l.at))}</td><td>${recordLink(l.recordType, l.recordId, l.recordName)}</td><td>${esc(l.title)}</td><td class="${l.ok ? 'wfr__ok' : 'wfr__ko'}">${l.ok ? '✓' : '✗'} ${esc(l.result)}</td></tr>`).join('') : '<tr><td colspan="4"><div class="tpls__empty">Todavía no se ha ejecutado ninguna acción.</div></td></tr>'}</tbody></table></div>
    <h4 class="wfr__title">Inscripciones</h4>
    <div class="table-wrap wfr__wrap"><table class="table tpls__table wfl__table" id="wfe-hist"><thead><tr><th>Registro</th><th>Estado</th><th>Acciones</th><th>Inscrito</th></tr></thead><tbody>${p.rows.length ? p.rows.slice(0, 50).map((e) => `<tr><td>${recordLink(e.objectType, e.recordId, e.recordName)}<div class="muted wfe__log">${(e.log || []).map((x) => `${x.ok ? '✓' : '✗'} ${esc(x.result)}`).join(' · ')}</div></td><td>${enrollmentTag(e)}</td><td>${e.actionsRun}</td><td title="${esc(formatDate(new Date(e.enrolledAt)))}">${esc(relativeTimeFine(e.enrolledAt))}</td></tr>`).join('') : '<tr><td colspan="4"><div class="tpls__empty">Todavía no se ha inscrito ningún registro. Publica el workflow o inscribe registros desde su ficha.</div></td></tr>'}</tbody></table></div>`;
}
function openHistory() { modal('Inscritos e historial del workflow', historyHtml(), cancelBtn, { size: 'xl' }); }
function refreshHistory() { const body = $('wfe-modal-body'); const m = $('wfe-modal'); if (body && m && m.classList.contains('is-open') && $('wfe-runs')) body.innerHTML = historyHtml(); const b = root.querySelector('[data-we="history"]'); const n = activeRunsOf(state.wf.id).length; if (b) b.innerHTML = `Historial del rendimiento${n ? ` <span class="wfe__count">${n}</span>` : ''}`; }
document.addEventListener('crm:workflow', (e) => { if (state.wf && e.detail && e.detail.workflowId === state.wf.id) refreshHistory(); });
function openPublish() {
  const w = state.wf;
  const m = matchingRecords(w).length;
  const problems = problemsOf(w);
  modal('Publicar workflow', (w.trigger.schedule ? `<p>Al publicar no se inscribe a nadie todavía: ${esc(scheduleText(w.trigger.schedule).charAt(0).toLowerCase() + scheduleText(w.trigger.schedule).slice(1))} se inscribirán los ${esc(OBJECT_PLURAL[w.objectType])} que cumplan las condiciones y las acciones se ejecutarán de verdad sobre esos registros.</p><p><strong>${m}</strong> ${m === 1 ? 'registro cumple' : 'registros cumplen'} las condiciones ahora.</p><p class="muted">La programación la ejecuta Omni mientras alguien del equipo lo tenga abierto.</p>` : `<p>Al publicar se inscribirán los ${esc(OBJECT_PLURAL[w.objectType])} que cumplan el desencadenante y las acciones se ejecutarán de verdad sobre esos registros.</p><p><strong>${m}</strong> ${m === 1 ? 'registro cumple' : 'registros cumplen'} las condiciones ahora${m > ENROLL_CAP ? ` (se inscribirán ${ENROLL_CAP} en esta publicación)` : ''}.</p>`) + `${problems.length ? `<div class="enr__warn"><strong>Revisa antes de publicar:</strong><ul>${problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}`, `<button class="btn btn--primary" type="button" data-wm="confirm-publish">Publicar</button>${cancelBtn}`, { size: '' });
}
function openDetails() {
  const w = state.wf;
  modal('Detalles del workflow', `<label class="field"><span>Nombre</span><input id="wfe-d-name" value="${esc(w.name)}" /></label><label class="field"><span>Descripción</span><textarea id="wfe-d-desc" rows="3">${esc(w.description)}</textarea></label><label class="field"><span>Carpeta</span><input id="wfe-d-folder" value="${esc(w.folder)}" placeholder="P. ej. Ventas" /></label>`, `<button class="btn btn--primary" type="button" data-wm="save-details">Guardar</button>${cancelBtn}`, { size: '' });
}
function onModalClick(e) {
  if (e.target.closest('[data-bm="close"]')) { e.preventDefault(); closeModal(); return; }
  const b = e.target.closest('[data-wm]');
  if (!b) return;
  const a = b.dataset.wm;
  if (a === 'run-test') renderTest();
  else if (a === 'confirm-publish') { flush(); b.disabled = true; b.textContent = 'Publicando…'; publishWorkflow(state.wf.id).then((r) => { state.wf = workflowById(state.wf.id); state.lastSnapshot = snapshot(); closeModal(); render(); toast(r && r.scheduled ? `Workflow publicado · ${scheduleText(state.wf.trigger.schedule).toLowerCase()}` : r ? `Workflow publicado · ${plural(r.enrolled, 'registro inscrito', 'registros inscritos')}${r.capped ? ` de ${r.matched}` : ''}` : 'No se pudo publicar'); }).catch((err) => { b.disabled = false; b.textContent = 'Publicar'; toast(`No se pudo publicar: ${err.message}`); }); } else if (a === 'process-due') { b.disabled = true; processDueRuns().then((r) => { refreshHistory(); toast(r.advanced ? `${plural(r.advanced, 'inscripción avanzada', 'inscripciones avanzadas')}` : 'No hay pasos vencidos'); }).catch((err) => { b.disabled = false; toast(`No se pudieron procesar: ${err.message}`); }); } else if (a === 'cancel-run') { const r = cancelRun(b.dataset.run); refreshHistory(); toast(r ? `Inscripción de ${r.recordName} cancelada` : 'La inscripción ya había terminado'); } else if (a === 'save-details') { state.wf.name = $('wfe-d-name').value.trim() || state.wf.name; state.wf.description = $('wfe-d-desc').value; state.wf.folder = $('wfe-d-folder').value.trim(); commit(); closeModal(); render(); toast('Detalles guardados'); } else if (a === 'confirm-delete') { deleteWorkflows([state.wf.id]); closeModal(); toast('Workflow eliminado'); location.href = '../'; }
}

// ---------- mutations ----------
const findGroups = (scope) => { if (scope === 'trigger') return state.wf.trigger.groups; const id = scope.replace('action:', ''); const a = state.wf.actions.find((x) => x.id === id); if (!a) return null; a.config.groups = a.config.groups || []; return a.config.groups; };
const findCond = (scope, cid) => { const groups = findGroups(scope) || []; for (const g of groups) { const c = (g.conditions || []).find((x) => x.id === cid); if (c) return { g, c }; } return null; };
// Lo que se elige en «Desencadenantes»: inscripción manual (sin condiciones) o criterios de filtro, con una primera
// condición sobre la propiedad elegida.
function setObjectType(type) { if (type && type !== state.wf.objectType) { state.wf.objectType = type; state.wf.trigger.groups = []; } }
function chooseTrigger(kind, property = '', objectType = '') {
  state.triggerQ = ''; state.triggerObj = ''; state.triggerStep = null;
  setObjectType(objectType);
  state.wf.trigger.pending = false; state.wf.trigger.schedule = null;
  if (kind === 'manual') {
    state.wf.trigger.groups = []; state.wf.trigger.manual = true;
    state.panel = null; state.selected = null; commit(); render();
    toast(`Se activa manualmente: inscribe los ${OBJECT_PLURAL[state.wf.objectType]} desde su ficha`);
    return;
  }
  state.wf.trigger.manual = false;
  if (!state.wf.trigger.groups.length) state.wf.trigger.groups.push({ id: uuid(), conditions: [{ id: uuid(), property, operator: property ? 'known' : 'eq', value: '' }] });
  else if (property) state.wf.trigger.groups[0].conditions.push({ id: uuid(), property, operator: 'known', value: '' });
  state.selected = { kind: 'trigger' }; state.panel = 'config'; state.adding = null;
  commit(); render();
}
// «Guardar» del segundo paso: el tipo de objeto y, en la programación, cuándo; luego los criterios.
function saveTriggerStep() {
  const st = state.triggerStep;
  if (st.kind === 'schedule' && st.sched.freq === 'once' && !st.sched.date) { toast('Elige la fecha de la programación.'); return; }
  if (st.kind !== 'schedule') { chooseTrigger(st.kind, '', st.objectType); return; }
  chooseTrigger('filter', '', st.objectType);
  state.wf.trigger.schedule = { freq: st.sched.freq, date: st.sched.date, weekday: Number(st.sched.weekday), monthday: Number(st.sched.monthday) || 1, time: st.sched.time || '09:00' };
  commit(); render();
  toast(`En una programación: ${scheduleText(state.wf.trigger.schedule).toLowerCase()}`);
}
// Un clic en la tarjeta de un desencadenante sin elegir (sin condiciones ni inscripción manual) abre «Desencadenantes»;
// «Detalles» siempre abre sus detalles.
const triggerPanel = () => { const t = state.wf.trigger; return t.pending || (!t.groups.length && !t.manual && !t.schedule) ? 'triggers' : 'config'; };
function openCatalog(parentId, branch, index) { state.adding = { parentId: parentId || null, branch: branch || '', index: Number(index) || 0 }; state.panel = 'catalog'; state.catalogQ = ''; state.selected = null; render(); const q = $('wfe-catq'); if (q) q.focus(); }
function addFromCatalog(type) {
  const at = state.adding || { parentId: null, branch: '', index: childrenOf(state.wf.actions, null, '').length };
  const a = newAction(type, state.wf.objectType, { parentId: at.parentId, branch: at.branch });
  state.wf.actions = insertAction(state.wf.actions, a, at.index, at.parentId, at.branch);
  state.adding = null; state.selected = { kind: 'action', id: a.id }; state.panel = 'config';
  commit(); render();
  toast(`Acción «${ACTION_DEFS[type].label}» agregada`);
}

// ---------- events ----------
root.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add-index]');
  if (add) { openCatalog(add.dataset.addParent, add.dataset.addBranch, add.dataset.addIndex); return; }
  const cat = e.target.closest('[data-cat-type]');
  if (cat) { addFromCatalog(cat.dataset.catType); return; }
  const sel = e.target.closest('[data-select-action]');
  if (sel) { state.selected = { kind: 'action', id: sel.dataset.selectAction }; state.panel = 'config'; state.adding = null; render(); return; }
  const dup = e.target.closest('[data-act-dup]');
  if (dup) { const src = state.wf.actions.find((x) => x.id === dup.dataset.actDup); if (src) { const copy = { ...JSON.parse(JSON.stringify(src)), id: uuid() }; const sibs = childrenOf(state.wf.actions, src.parentId, src.branch); state.wf.actions = insertAction(state.wf.actions, copy, sibs.indexOf(src) + 1, src.parentId, src.branch); commit(); render(); toast('Acción duplicada'); } return; }
  const up = e.target.closest('[data-act-up]');
  if (up) { moveAction(state.wf.actions, up.dataset.actUp, -1); commit(); render(); return; }
  const down = e.target.closest('[data-act-down]');
  if (down) { moveAction(state.wf.actions, down.dataset.actDown, 1); commit(); render(); return; }
  const copy = e.target.closest('[data-act-copy]');
  if (copy) { const a = state.wf.actions.find((x) => x.id === copy.dataset.actCopy); if (a && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(JSON.stringify(a.config)); toast('Configuración de la acción copiada'); return; }
  const del = e.target.closest('[data-act-del]');
  if (del) { state.wf.actions = removeAction(state.wf.actions, del.dataset.actDel); if (state.selected && state.selected.id === del.dataset.actDel) { state.selected = null; state.panel = null; } commit(); render(); toast('Acción eliminada'); return; }
  const grpAdd = e.target.closest('[data-grp-add]');
  if (grpAdd) { const scope = grpAdd.closest('[data-scope]').dataset.scope; const groups = findGroups(scope); if (scope === 'trigger') state.wf.trigger.manual = false; // con condiciones deja de ser manual
    groups.push({ id: uuid(), conditions: [{ id: uuid(), property: '', operator: 'eq', value: '' }] }); commit(); renderPanel(); renderCanvas(); return; }
  const grpDel = e.target.closest('[data-grp-del]');
  if (grpDel) { const scope = grpDel.closest('[data-scope]').dataset.scope; const groups = findGroups(scope); const i = groups.findIndex((g) => g.id === grpDel.dataset.grpDel); if (i >= 0) groups.splice(i, 1); commit(); renderPanel(); renderCanvas(); return; }
  const condAdd = e.target.closest('[data-cond-add]');
  if (condAdd) { const scope = condAdd.closest('[data-scope]').dataset.scope; const g = (findGroups(scope) || []).find((x) => x.id === condAdd.dataset.condAdd); if (g) { g.conditions = g.conditions || []; g.conditions.push({ id: uuid(), property: '', operator: 'eq', value: '' }); commit(); renderPanel(); renderCanvas(); } return; }
  const condDel = e.target.closest('[data-cond-del]');
  if (condDel) { const scope = condDel.closest('[data-scope]').dataset.scope; const hit = findCond(scope, condDel.dataset.condDel); if (hit) { hit.g.conditions = hit.g.conditions.filter((c) => c.id !== hit.c.id); commit(); renderPanel(); renderCanvas(); } return; }
  const tokenFor = e.target.closest('[data-token-for]');
  if (tokenFor) { const key = tokenFor.dataset.tokenFor; openTokenPicker({ anchor: tokenFor, objects: TOKEN_OBJECTS, onPick: ({ marker }) => { const ta = root.querySelector(`[data-cfg="${key}"]`); if (ta) { ta.value = `${ta.value}${ta.value && !ta.value.endsWith(' ') ? ' ' : ''}${marker}`; ta.dispatchEvent(new (root.ownerDocument.defaultView.Event)('input', { bubbles: true })); } } }); return; }
  const trig = e.target.closest('[data-trigger]');
  if (trig) {
    const kind = trig.dataset.trigger;
    if (trig.classList.contains('wft__skip')) { chooseTrigger('filter'); return; }
    state.triggerStep = { kind, objectType: state.wf.objectType, sched: { freq: 'daily', date: todayIso(), weekday: 1, monthday: 1, time: '09:00' } };
    renderPanel(); return;
  }
  const tprop = e.target.closest('[data-trigger-prop]');
  if (tprop) { chooseTrigger('filter', tprop.dataset.triggerProp, tprop.dataset.triggerObj); return; }
  const objPick = e.target.closest('[data-trigger-objpick]');
  if (objPick) { state.triggerObj = objPick.dataset.triggerObjpick; renderPanel(); return; }
  if (e.target.closest('[data-trigger-back]')) { state.triggerStep = null; renderPanel(); return; }
  if (e.target.closest('[data-trigger-save]')) { saveTriggerStep(); return; }
  const node = e.target.closest('[data-node]');
  const we = e.target.closest('[data-we]');
  if (!we) { if (node && !e.target.closest('button, input, select, textarea, a')) { state.selected = node.dataset.node === 'trigger' ? { kind: 'trigger' } : { kind: 'action', id: node.dataset.node }; state.panel = node.dataset.node === 'trigger' ? triggerPanel() : 'config'; state.adding = null; render(); } return; }
  const a = we.dataset.we;
  closeMenus();
  if (a === 'rename') { state.editingName = true; render(); } else if (a === 'save') { flush(); toast('Workflow guardado'); render(); } else if (a === 'select-trigger') { state.selected = { kind: 'trigger' }; state.panel = 'config'; state.adding = null; render(); } else if (a === 'panel-close') { state.panel = null; state.adding = null; state.selected = null; render(); } else if (a === 'trigger-clear') { state.wf.trigger.groups = []; state.wf.trigger.manual = false; state.wf.trigger.schedule = null; commit(); render(); } else if (a === 'reenroll') { state.wf.trigger.reenroll = !state.wf.trigger.reenroll; commit(); render(); } else if (a === 'undo') undo();
  else if (a === 'redo') redo();
  else if (a === 'delete-selected') { if (state.selected && state.selected.kind === 'action') { state.wf.actions = removeAction(state.wf.actions, state.selected.id); state.selected = null; state.panel = null; commit(); render(); } } else if (a === 'zoom-in') { state.zoom = Math.min(150, state.zoom + 10); render(); } else if (a === 'zoom-out') { state.zoom = Math.max(50, state.zoom - 10); render(); } else if (a === 'zoom-reset') { state.zoom = 100; render(); } else if (a === 'minimap') { state.minimap = !state.minimap; render(); } else if (a === 'test') openTest();
  else if (a === 'history' || a === 'runs') openHistory();
  else if (a === 'details') openDetails();
  else if (a === 'clone') { flush(); const c = cloneWorkflow(state.wf.id); if (c) { toast(`Workflow clonado como «${c.name}»`); location.href = `?id=${c.id}`; } } else if (a === 'delete') modal('Eliminar workflow', `<p>¿Seguro que quieres eliminar «${esc(state.wf.name)}»? Podrás restaurarlo desde la vista «Eliminado».</p>`, `<button class="btn btn--primary tpls__danger" type="button" data-wm="confirm-delete">Eliminar</button>${cancelBtn}`, { size: '' });
  else if (a === 'help') modal('Cómo funcionan los workflows', `<div class="wfe__help">
      <section><h4>${ACT_ICONS.lightning} Desencadenante de inscripción</h4><p>Decide qué ${esc(OBJECT_PLURAL[state.wf.objectType])} entran en el workflow: grupos de condiciones unidos por «o», con condiciones unidas por «y» dentro de cada grupo. Con la reinscripción activada, un registro vuelve a entrar cada vez que cumple las condiciones.</p></section>
      <section><h4>${ACT_ICONS.task} Acciones</h4><p>Se ejecutan en orden sobre cada registro inscrito: comunicaciones (correos, notificaciones), cambios en el CRM (crear o editar registros, asignar propietario, copiar propiedades), control del flujo (retrasos, ramas if/then, ir a otra acción) y tareas. Pulsa «+» en un conector para añadir una.</p></section>
      <section><h4>${ACT_ICONS.workflow} Ramas y retrasos</h4><p>Una rama if/then separa el recorrido en «Sí» y «No» según condiciones; un retraso espera el tiempo indicado antes de la siguiente acción (el verificador reanuda las esperas vencidas aunque la app esté cerrada).</p></section>
      <section><h4>${ACT_ICONS.preview} Prueba, publicación e historial</h4><p>«Prueba» simula el workflow sobre un registro real sin cambiar nada. Al publicar se inscriben los registros que cumplen el desencadenante y las acciones se ejecutan de verdad. «Historial del rendimiento» muestra los inscritos activos, cada acción ejecutada y las inscripciones.</p></section>
    </div>`, cancelBtn, { size: '' });
  else if (a === 'shortcuts') modal('Atajos de teclado', `<table class="table wfe__keys"><tbody>${[['Ctrl / Cmd + Z', 'Deshacer'], ['Ctrl / Cmd + Mayús + Z', 'Rehacer'], ['Intro', 'Confirmar el nombre al renombrar'], ['Esc', 'Cancelar el nombre, cerrar un diálogo o un menú'], ['Clic en una tarjeta', 'Abrir su panel de configuración'], ['Clic en «+»', 'Elegir una acción para ese punto del flujo']].map(([k, l]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(l)}</td></tr>`).join('')}</tbody></table>`, cancelBtn, { size: '' });
});
root.addEventListener('input', (e) => {
  if (e.target.id === 'wfe-trq') { state.triggerQ = e.target.value; renderPanel(); const box = $('wfe-trq'); box.focus(); box.setSelectionRange(box.value.length, box.value.length); return; }
  const t = e.target;
  if (t.id === 'wfe-catq') { state.catalogQ = t.value; const panel = $('wfe-panel'); const q = t.value; panel.querySelector('.wfe__cat').outerHTML = panelHtml().replace(/^[\s\S]*?(<div class="wfe__cat">)/, '$1'); const inp = $('wfe-catq'); if (inp) { inp.value = q; inp.focus(); inp.setSelectionRange(q.length, q.length); } return; }
  if (t.id === 'wfe-name') { state.wf.name = t.value; return; }
  if (t.dataset.cfg) { const form = t.closest('[data-action-form]'); const a = state.wf.actions.find((x) => x.id === form.dataset.actionForm); if (a) { a.config[t.dataset.cfg] = t.type === 'number' ? Number(t.value) : t.value; commit(); renderCanvas(); } return; }
  const cv = t.dataset.condVal;
  if (cv) { const scope = t.closest('[data-scope]').dataset.scope; const hit = findCond(scope, cv); if (hit) { hit.c.value = t.multiple ? [...t.selectedOptions].map((o) => o.value) : t.value; commit(); renderCanvas(); } }
});
root.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'wfe-publish') { if (t.checked) { t.checked = false; openPublish(); } else { unpublish(state.wf.id); state.wf.status = 'off'; state.lastSnapshot = snapshot(); render(); toast('Workflow desactivado'); } return; }
  if (t.id === 'wft-object') { state.triggerStep.objectType = t.value; renderPanel(); return; }
  if (t.dataset.sched) {
    const sc = t.dataset.schedScope === 'step' ? state.triggerStep.sched : state.wf.trigger.schedule;
    if (!sc) return;
    sc[t.dataset.sched] = ['weekday', 'monthday'].includes(t.dataset.sched) ? Number(t.value) : t.value;
    if (t.dataset.sched === 'freq') { if (sc.freq === 'once' && !sc.date) sc.date = todayIso(); renderPanel(); }
    if (t.dataset.schedScope === 'wf') { commit(); renderCanvas(); }
    return;
  }
  if (t.id === 'wfe-object') { state.wf.objectType = t.value; state.wf.trigger.groups = []; commit(); render(); return; }
  if (t.id === 'wfe-reenroll') { state.wf.trigger.reenroll = t.checked; commit(); renderCanvas(); return; }
  if (t.dataset.cfg) { const form = t.closest('[data-action-form]'); const a = state.wf.actions.find((x) => x.id === form.dataset.actionForm); if (a) { a.config[t.dataset.cfg] = t.type === 'number' ? Number(t.value) : t.value; if (['property', 'toObject', 'from'].includes(t.dataset.cfg)) { if (t.dataset.cfg === 'property') a.config.value = ''; renderPanel(); } commit(); renderCanvas(); } return; }
  const scopeEl = t.closest('[data-scope]');
  if (!scopeEl) return;
  const scope = scopeEl.dataset.scope;
  if (t.dataset.condProp) { const hit = findCond(scope, t.dataset.condProp); if (hit) { hit.c.property = t.value; hit.c.value = ''; commit(); renderPanel(); renderCanvas(); } } else if (t.dataset.condOp) { const hit = findCond(scope, t.dataset.condOp); if (hit) { hit.c.operator = t.value; if (['known', 'unknown'].includes(t.value)) hit.c.value = ''; commit(); renderPanel(); renderCanvas(); } } else if (t.dataset.condVal) { const hit = findCond(scope, t.dataset.condVal); if (hit) { hit.c.value = t.multiple ? [...t.selectedOptions].map((o) => o.value) : t.value; commit(); renderCanvas(); } }
});
root.addEventListener('keydown', (e) => {
  if (e.target.id === 'wfe-name' && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); if (e.key === 'Enter') { state.wf.name = e.target.value.trim() || state.wf.name; commit(); } state.editingName = false; render(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
});
root.addEventListener('focusout', (e) => { if (e.target.id === 'wfe-name' && state.editingName) { state.wf.name = e.target.value.trim() || state.wf.name; state.editingName = false; commit(); render(); } });

// ---------- boot ----------
// «Desde cero» (menú «Crear workflow»): crea el borrador aquí mismo y empieza por «Desencadenantes», como HubSpot.
let initial = workflowById(params.get('id'));
if (!params.get('id') && params.get('nuevo') === '1') {
  initial = createWorkflow({ name: `Workflow sin título ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}`, objectType: 'contacts', trigger: { groups: [], reenroll: false, pending: true } });
  if (initial) history.replaceState(null, '', `?id=${encodeURIComponent(initial.id)}`);
}
if (!initial) {
  root.innerHTML = '<div class="wfe"><header class="wfe__bar"><a class="wfe__back" href="../"><span aria-hidden="true">‹</span> Volver a workflows</a><div class="wfe__name"><h1>Workflow no encontrado</h1></div></header><p class="tpls__empty">Ese workflow ya no existe. Vuelve a la lista para crear uno nuevo.</p></div>';
} else {
  state.wf = initial;
  state.wf.trigger = state.wf.trigger || { groups: [], reenroll: false };
  state.wf.trigger.groups = state.wf.trigger.groups || [];
  state.lastSnapshot = snapshot();
  // Un workflow recién creado desde cero empieza por «Desencadenantes», como en HubSpot.
  if (state.wf.trigger.pending || (params.get('nuevo') === '1' && triggerPanel() === 'triggers')) { state.panel = 'triggers'; state.selected = { kind: 'trigger' }; history.replaceState(null, '', `?id=${encodeURIComponent(initial.id)}`); }
  render();
}
