// Property picker with a search box and the type icon of every property («Selector de propiedad (filtros)»,
// DESIGN.md §2, asked by the user on 3-dic-2026), built like the owner selector (owner-select.js): a real
// <button> trigger (aria-haspopup / aria-expanded) and the native <select> hidden in the DOM as the source of
// truth — picking an option sets its value and dispatches input + change on it, so filter-editor.js, list.js,
// the smokes and the tests keep reading `select.value` and listening as before. The <optgroup>s of the select
// become the categories of the menu and each <option>'s data-kind chooses its icon (FIELD_ICONS).
// Two shapes: the condition rows (.psel: trigger of 36px with the chosen property) and «+ Agregar filtro»
// (.psel--pop: the existing button is the trigger and the menu hangs under it).
import { FIELD_ICONS, ACT_ICONS } from './action-icons.js';
import { kindGroup } from './filter-ops.js';
import { anchorFixedPanel } from './fixed-anchor.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const PROPERTY_SELECT = 'select[data-prop-select]';
// Same normalisation as strip() in data.js: no accents, lower case (the search matches label and key).
const strip = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const GROUP_TITLE = { date: 'Fecha', number: 'Número', bool: 'Casilla', enum: 'Lista', text: 'Texto' };
let globalWired = false;

// The line icon of a property kind (the kind's own, or its group's), 16px in --c-link (15px inside the trigger).
export function propertyIconHtml(kind) {
  const k = kind || 'text';
  const group = kindGroup(k);
  const icon = FIELD_ICONS[k] || FIELD_ICONS[group] || FIELD_ICONS.text;
  return `<span class="psel__ico" title="${esc(GROUP_TITLE[group] || 'Texto')}" aria-hidden="true">${icon}</span>`;
}

// The nearest ancestor that scrolls its own content (the body of a side panel, a modal): there an absolute menu
// would be clipped by its overflow, so the menu floats with position: fixed and follows its trigger while open
// (src/fixed-anchor.js, the mechanism of the cell editor and the column menus) — pedido del usuario 21-dic-2026,
// user-filtros-panel-corta-dropdown. Pages without such a container keep the absolute menu.
export function scrollParentOf(el) {
  if (typeof getComputedStyle !== 'function') return null;
  let n = el && el.parentElement;
  while (n && n !== document.body) {
    const o = getComputedStyle(n).overflowY;
    if (o === 'auto' || o === 'scroll') return n;
    n = n.parentElement;
  }
  return null;
}
// Places a floating panel under its trigger (4px below, same left edge, at least 260px wide), clamped to the
// viewport, with its height limited to what fits below (or above the trigger when there is more room there).
export function placeFloatingPanel(panel, trigger, { minWidth = 260, maxHeight = 340, fullWidth = true } = {}) {
  const r = trigger.getBoundingClientRect();
  const vw = window.innerWidth || document.documentElement.clientWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const width = Math.max(minWidth, fullWidth ? Math.round(r.width) : 0);
  const below = vh - (r.bottom + 4) - 8;
  const above = r.top - 4 - 8;
  const flip = below < 200 && above > below;
  const h = Math.max(120, Math.min(maxHeight, flip ? above : below));
  panel.style.position = 'fixed';
  panel.style.width = `${width}px`;
  panel.style.maxHeight = `${h}px`;
  panel.style.left = `${Math.max(8, Math.min(r.left, vw - width - 8))}px`;
  panel.style.top = `${flip ? Math.max(8, r.top - 4 - panel.offsetHeight) : r.bottom + 4}px`;
}
function closePsel(wrap) {
  wrap.classList.remove('is-open');
  const b = wrap._psel && wrap._psel.trigger;
  if (b) b.setAttribute('aria-expanded', 'false');
  const p = wrap.querySelector(':scope > .psel__panel');
  if (p) { p.hidden = true; p.classList.remove('is-fixed'); p.style.cssText = ''; }
  if (wrap._psel && wrap._psel.release) { wrap._psel.release(); wrap._psel.release = null; }
}
export const closePropertySelects = (except = null) => { document.querySelectorAll('.psel.is-open').forEach((w) => { if (w !== except) closePsel(w); }); };
function wireGlobal() {
  if (globalWired || typeof document === 'undefined') return;
  globalWired = true;
  document.addEventListener('click', (e) => { document.querySelectorAll('.psel.is-open').forEach((w) => { if (!w.contains(e.target)) closePsel(w); }); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.psel.is-open').forEach((w) => { closePsel(w); const b = w._psel && w._psel.trigger; if (b) b.focus(); }); });
}

// opts.trigger: an existing button that opens the menu (then no .psel__btn is drawn); opts.wrap: the element
// that anchors the menu (default: a new .psel wrapper around the select).
export function enhancePropertySelect(sel, opts = {}) {
  if (!sel || sel.dataset.pselWired) return null;
  sel.dataset.pselWired = '1';
  wireGlobal();
  const doc = sel.ownerDocument;
  const Ev = (name) => new doc.defaultView.Event(name, { bubbles: true });
  let wrap = opts.wrap || null;
  if (wrap) wrap.classList.add('psel', 'psel--pop');
  else {
    wrap = doc.createElement('div');
    wrap.className = 'psel';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
  }
  sel.classList.add('psel__native');
  sel.setAttribute('aria-hidden', 'true');
  sel.tabIndex = -1;
  let trigger = opts.trigger || null;
  const ownTrigger = !trigger;
  if (ownTrigger) {
    trigger = doc.createElement('button');
    trigger.type = 'button';
    trigger.className = 'psel__btn';
    trigger.setAttribute('aria-label', sel.getAttribute('aria-label') || 'Propiedad');
    wrap.appendChild(trigger);
  }
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const panel = doc.createElement('div');
  panel.className = 'psel__panel';
  panel.hidden = true;
  panel.innerHTML = '<div class="psel__search"><input type="search" placeholder="Buscar propiedades…" aria-label="Buscar propiedades" autocomplete="off" /></div><div class="psel__list" role="listbox"></div>';
  wrap.appendChild(panel);
  const search = panel.querySelector('input');
  const listEl = panel.querySelector('.psel__list');
  const kindOf = (o) => o.getAttribute('data-kind') || 'text';
  // An <option data-action> («No importar columna», «+ Crear nueva propiedad…» of the import mapping, Paquete A
  // 14-dic-2026) is an action of the menu itself: listed under the properties, always visible, never filtered.
  const isAction = (o) => o.tagName === 'OPTION' && o.hasAttribute('data-action');
  const usable = (o) => o.tagName === 'OPTION' && !o.disabled && o.value !== '' && !isAction(o);
  // A unique identifier (data-unique) shows the catalog's key icon after its label (the import mapping's 🔑).
  const keyHtml = (o) => (o && o.hasAttribute('data-unique') ? `<span class="psel__key" title="Identificador único" aria-label="Identificador único">${ACT_ICONS.key}</span>` : '');
  // Closed: the chosen property's icon + label + the small arrow; the empty option's text as placeholder.
  const renderBtn = () => {
    if (!ownTrigger) return;
    const o = sel.selectedOptions[0];
    const has = Boolean(o) && o.value !== '';
    const placeholder = (sel.options[0] && sel.options[0].value === '' && sel.options[0].textContent.trim()) || 'Propiedad…';
    trigger.innerHTML = `${has ? propertyIconHtml(kindOf(o)) : ''}<span class="psel__label${has ? '' : ' muted'}">${esc(has ? o.textContent.trim() : placeholder)}</span>${has ? keyHtml(o) : ''}<span class="ico ico--arrow-down psel__arrow" aria-hidden="true"></span>`;
  };
  const renderList = () => {
    const q = strip(search.value.trim());
    const match = (o) => !q || strip(o.textContent).includes(q) || strip(o.value).includes(q);
    const groups = [];
    let loose = null;
    [...sel.children].forEach((node) => {
      if (node.tagName === 'OPTGROUP') {
        const items = [...node.children].filter((o) => usable(o) && match(o));
        if (items.length) groups.push({ title: node.label, items });
      } else if (usable(node) && match(node)) {
        if (!loose) { loose = { title: '', items: [] }; groups.push(loose); }
        loose.items.push(node);
      }
    });
    const current = sel.value;
    const actions = [...sel.options].filter(isAction);
    listEl.innerHTML = (groups.length
      ? groups.map((g) => `${g.title ? `<div class="psel__cat">${esc(g.title)}</div>` : ''}${g.items.map((o) => {
        const on = o.value === current;
        return `<button type="button" class="psel__opt${on ? ' is-selected' : ''}" role="option" aria-selected="${on}" data-value="${esc(o.value)}" data-kind="${esc(kindOf(o))}" data-group="${esc(kindGroup(kindOf(o)))}">${propertyIconHtml(kindOf(o))}<span class="psel__text">${esc(o.textContent.trim())}</span>${keyHtml(o)}<span class="psel__check" aria-hidden="true">${ACT_ICONS.check}</span></button>`;
      }).join('')}`).join('')
      : '<div class="psel__empty muted">Ninguna propiedad coincide con la búsqueda.</div>')
      + (actions.length ? `<div class="psel__acts">${actions.map((o) => `<button type="button" class="psel__act" data-value="${esc(o.value)}" data-action="${esc(o.getAttribute('data-action'))}">${esc(o.textContent.trim())}</button>`).join('')}</div>` : '');
  };
  const scroller = scrollParentOf(wrap);
  const placeFixed = () => placeFloatingPanel(panel, trigger, { fullWidth: ownTrigger });
  const open = () => {
    closePropertySelects(wrap);
    wrap.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    search.value = '';
    renderList();
    if (scroller) {
      // Inside a scrolling container (the «Todos los filtros» panel): float over it and follow the trigger.
      panel.classList.add('is-fixed');
      placeFixed();
      if (wrap._psel.release) wrap._psel.release();
      wrap._psel.release = anchorFixedPanel({ anchor: trigger, within: scroller, place: placeFixed, close: () => closePsel(wrap), alive: () => wrap.classList.contains('is-open') });
    }
    search.focus();
  };
  const pick = (value) => {
    closePsel(wrap);
    // an action («+ Crear nueva propiedad…») fires even when it is already the select's value
    const action = [...sel.options].some((o) => isAction(o) && o.value === value && o.value !== '');
    if (sel.value !== value || action) { sel.value = value; sel.dispatchEvent(Ev('input')); sel.dispatchEvent(Ev('change')); }
    renderBtn();
    if (ownTrigger && trigger.isConnected) trigger.focus();
  };
  trigger.addEventListener('click', () => (wrap.classList.contains('is-open') ? closePsel(wrap) : open()));
  // Keep the focus inside the control while choosing.
  listEl.addEventListener('mousedown', (e) => e.preventDefault());
  listEl.addEventListener('click', (e) => { const o = e.target.closest('.psel__opt, .psel__act'); if (o) pick(o.dataset.value); });
  search.addEventListener('input', renderList);
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const first = listEl.querySelector('.psel__opt'); if (first) pick(first.dataset.value); } else if (e.key === 'ArrowDown') { e.preventDefault(); const first = listEl.querySelector('.psel__opt'); if (first) first.focus(); }
  });
  listEl.addEventListener('keydown', (e) => {
    const items = [...listEl.querySelectorAll('.psel__opt')];
    const i = items.indexOf(doc.activeElement);
    if (e.key === 'ArrowDown' && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) items[i - 1].focus(); else search.focus(); }
  });
  sel.addEventListener('change', renderBtn);
  renderBtn();
  wrap._psel = { trigger, renderBtn, renderList, open, close: () => closePsel(wrap), release: null };
  return wrap;
}

// Enhances every property select inside `scope` (a container or a select) that is not enhanced yet.
export function enhancePropertySelects(scope = typeof document !== 'undefined' ? document : null) {
  if (!scope) return 0;
  const list = scope.matches && scope.matches('select') ? [scope] : [...scope.querySelectorAll(PROPERTY_SELECT)];
  list.forEach((sel) => enhancePropertySelect(sel));
  return list.length;
}
