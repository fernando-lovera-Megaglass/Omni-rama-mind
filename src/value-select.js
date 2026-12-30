// «Desplegable de valor con buscador» (DESIGN.md §2; pedido del usuario 22-dic-2026 con captura de HubSpot, luz verde
// 29-dic-2026, user-select-valor-buscador): al editar un valor desplegable no se abre la lista nativa del navegador
// sino una tarjeta flotante anclada al campo, con el buscador siempre visible arriba y las opciones debajo; la
// elegida lleva la palomita del catálogo (ACT_ICONS.check). Mismo principio que owner-select.js / property-select.js:
// el <select> nativo es la fuente de verdad — aquí además sigue siendo el campo cerrado que se ve (mismo aspecto que
// hoy en celdas, fichas, formularios y Configuración), así que su valor, FormData, form.elements, `input`/`change`,
// la validación de los formularios y las pruebas (selectOption, .value) no cambian; elegir una opción escribe el
// valor en el select y despacha input + change. La tarjeta vive en <body> (position: fixed, sigue al campo con
// src/fixed-anchor.js) para no quedar recortada por cajones, paneles con transform, modales ni celdas.
// Un solo cableado delegado para toda la página (wireValueSelects, desde src/page.js): vale para los selects que
// existen y para los que se pinten después; quedan fuera los que tienen su propio selector (propietario, propiedad,
// tipo de campo), los múltiples, los deshabilitados y los marcados data-native.
import { ACT_ICONS } from './action-icons.js';
import { anchorFixedPanel } from './fixed-anchor.js';
import { placeFloatingPanel } from './property-select.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Same normalisation as strip() in data.js: no accents, lower case.
const strip = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const SKIP = 'select[multiple], select[size], select[data-native], select[data-owner-select], select[name="owner"], select[data-prop-select], select#prop-kind, select[name="kind"][data-icons], .osel__native, .psel__native, .ksel__native';
export const valueSelectEligible = (sel) => Boolean(sel && sel.tagName === 'SELECT' && !sel.disabled && !sel.matches(SKIP));

let panel = null;
let search = null;
let listEl = null;
let cur = null; // { sel, items, active, release }
let wired = false;

export const valueSelectOpen = () => Boolean(cur);
export const currentValueSelect = () => (cur ? cur.sel : null);
// True for an element inside the floating card (the inline editors treat it as «inside the field»).
export const inValueSelectPanel = (el) => Boolean(el && panel && el.nodeType === 1 && panel.contains(el));

// The options of the select as the card lists them: every enabled (or currently chosen) visible option, with the
// title of its <optgroup>, in the select's order.
function optionsOf(sel) {
  const out = [];
  const add = (o, group) => { if (o.tagName === 'OPTION' && !o.hidden && (!o.disabled || o.selected)) out.push({ o, group, label: o.textContent.trim(), value: o.value }); };
  [...sel.children].forEach((node) => {
    if (node.tagName === 'OPTGROUP') [...node.children].forEach((o) => add(o, node.label || ''));
    else add(node, '');
  });
  return out;
}

function ensurePanel() {
  if (panel) return panel;
  panel = document.createElement('div');
  panel.className = 'dsel__panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Opciones');
  panel.innerHTML = '<div class="dsel__search"><input type="search" placeholder="Buscar" aria-label="Buscar opción" autocomplete="off" /></div><div class="dsel__list" role="listbox"></div>';
  search = panel.querySelector('input');
  listEl = panel.querySelector('.dsel__list');
  // Clicking an option must not move the focus out of the card (the inline editors save when the focus leaves).
  panel.addEventListener('mousedown', (e) => { if (!e.target.closest('input')) e.preventDefault(); });
  // The card lives in <body>: its clicks must never reach the «click outside» handlers (cell editor, menus, modals).
  panel.addEventListener('mousedown', (e) => e.stopPropagation());
  panel.addEventListener('click', (e) => {
    e.stopPropagation();
    const o = e.target.closest('.dsel__opt');
    if (o) pick(Number(o.dataset.i));
  });
  search.addEventListener('input', () => { if (cur) { cur.active = -1; renderList(); } });
  panel.addEventListener('keydown', onPanelKey);
  // Tab out of the card closes it; the field keeps the value it had.
  panel.addEventListener('focusout', (e) => { if (cur && e.relatedTarget && !panel.contains(e.relatedTarget) && e.relatedTarget !== cur.sel) close(); });
  document.body.appendChild(panel);
  return panel;
}

function visibleItems() {
  const q = strip(search.value.trim());
  return cur.items.map((it, i) => ({ ...it, i })).filter((it) => !q || strip(it.label).includes(q) || strip(it.value).includes(q));
}
function renderList() {
  if (!cur) return;
  const items = visibleItems();
  // The highlighted row: the one the keyboard moved to, else the chosen value, else the first.
  if (cur.active < 0 || !items.some((it) => it.i === cur.active)) cur.active = (items.find((it) => it.o.selected) || items[0] || { i: -1 }).i;
  let group = null;
  listEl.innerHTML = items.length
    ? items.map((it) => {
      const head = it.group && it.group !== group ? `<div class="dsel__cat">${esc(it.group)}</div>` : '';
      group = it.group;
      const on = it.o.selected;
      return `${head}<button type="button" class="dsel__opt${on ? ' is-selected' : ''}${it.i === cur.active ? ' is-active' : ''}" role="option" aria-selected="${on}" data-i="${it.i}" tabindex="-1"><span class="dsel__text">${esc(it.label || ' ')}</span><span class="dsel__check" aria-hidden="true">${ACT_ICONS.check}</span></button>`;
    }).join('')
    : '<div class="dsel__empty muted">Ninguna opción coincide con la búsqueda.</div>';
  const act = listEl.querySelector('.dsel__opt.is-active');
  if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest' });
}
const place = () => { if (cur) placeFloatingPanel(panel, cur.sel, { minWidth: 220, maxHeight: 340, fullWidth: true }); };

export function closeValueSelect({ refocus = false } = {}) { close({ refocus }); }
function close({ refocus = false } = {}) {
  if (!cur) return;
  const { sel, release } = cur;
  cur = null;
  if (release) release();
  panel.hidden = true;
  panel.style.cssText = '';
  sel.classList.remove('is-dsel-open');
  if (refocus && sel.isConnected) sel.focus();
  // The inline cell editor cancels when the card closes without a pick (list.js).
  sel.dispatchEvent(new (sel.ownerDocument.defaultView || window).CustomEvent('dsel:close'));
}
export function openValueSelect(sel, seed = '') { if (valueSelectEligible(sel)) open(sel, seed); }
function open(sel, seed = '') {
  close();
  ensurePanel();
  cur = { sel, items: optionsOf(sel), active: -1, release: null };
  sel.classList.add('is-dsel-open');
  panel.hidden = false;
  search.value = seed;
  renderList();
  place();
  cur.release = anchorFixedPanel({ anchor: sel, place, close: () => close(), alive: () => Boolean(cur && cur.sel === sel) });
  search.focus();
}
function pick(i) {
  if (!cur) return;
  const it = cur.items[i];
  const sel = cur.sel;
  const Ev = (name) => new (sel.ownerDocument.defaultView || window).Event(name, { bubbles: true });
  close({ refocus: true });
  if (!it) return;
  if (!it.o.selected) {
    sel.selectedIndex = it.o.index;
    sel.dispatchEvent(Ev('input'));
    sel.dispatchEvent(Ev('change'));
  }
}
function move(delta) {
  const items = visibleItems();
  if (!items.length) return;
  const idx = items.findIndex((it) => it.i === cur.active);
  const next = items[(idx + delta + items.length) % items.length];
  cur.active = next.i;
  renderList();
}
function onPanelKey(e) {
  if (!cur) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } else if (e.key === 'Home') { e.preventDefault(); cur.active = -1; renderList(); } else if (e.key === 'Enter') {
    e.preventDefault();
    const items = visibleItems();
    const it = items.find((x) => x.i === cur.active) || items[0];
    if (it) pick(it.i);
  } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close({ refocus: true }); }
}

// One delegated wiring for the whole page: the select's own list never opens; the card does.
export function wireValueSelects() {
  if (wired || typeof document === 'undefined') return;
  wired = true;
  document.addEventListener('mousedown', (e) => {
    const sel = e.target && e.target.closest ? e.target.closest('select') : null;
    if (!sel || !valueSelectEligible(sel) || e.button !== 0) return;
    e.preventDefault(); // no native dropdown
    if (cur && cur.sel === sel) { close({ refocus: true }); return; }
    sel.focus();
    open(sel);
  }, true);
  document.addEventListener('keydown', (e) => {
    const sel = e.target;
    if (!sel || sel.tagName !== 'SELECT' || !valueSelectEligible(sel) || cur) return;
    // Space, the arrows and Alt+↓ open the card (Enter stays with the editors: the cell editor saves with it); a
    // letter opens it with that letter already in the search box.
    const opens = e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp';
    const typed = e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!opens && !typed) return;
    e.preventDefault();
    open(sel, typed ? e.key : '');
  }, true);
  // A click anywhere else closes the card (the card's own clicks never get here).
  document.addEventListener('mousedown', (e) => { if (cur && e.target !== cur.sel) close(); });
}
