// Selector de fecha del sistema (pedido del usuario, 14-dic-2026; DESIGN.md §2 «Selector de fecha (calendario)»): un
// calendario propio de Omni anclado bajo el campo, en lugar del selector nativo del navegador, en todos los puntos
// donde se elige una fecha (editor de celda de las listas, filas de la ficha, condiciones de los filtros, formularios
// de creación, modales…). Mejora progresiva: cada <input type="date"> o "datetime-local" sigue en el DOM — oculto,
// .dpick__native — como fuente de verdad (mismo id, name, clases y data-*, mismo value ISO «aaaa-mm-dd» /
// «aaaa-mm-ddThh:mm» y los mismos eventos input / change), y delante van el campo de texto con la fecha en el formato
// del sistema («7 nov 2026», «7 nov 2026 10:30»; data.js) y el botón del calendario. La fecha también se puede
// escribir (d/m/aaaa, d-m-aaaa, aaaa-mm-dd, «7 nov 2026», «7 de noviembre de 2026», con hora opcional) y se sincroniza
// con el calendario. watchDatePickers() (page.js) mejora los campos que aparezcan después; data-native-date deja el
// nativo. El calendario se recoloca con cada scroll / resize y se cierra si el campo sale de la vista
// (src/fixed-anchor.js), con Esc o con un clic fuera, como los demás menús del sistema.
import { ACT_ICONS } from './action-icons.js';
import { anchorFixedPanel } from './fixed-anchor.js';
import { formatDate, formatDateTime } from './data.js';

const SELECTOR = 'input[type="date"], input[type="datetime-local"]';
const MONTHS_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAYS = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'];
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isDateTime = (native) => native.type === 'datetime-local';
const Ev = (name) => new Event(name, { bubbles: true });
// El value nativo («aaaa-mm-dd» o «aaaa-mm-ddThh:mm») como fecha local.
export function parseNative(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(String(v || ''));
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  return Number.isNaN(d.getTime()) ? null : d;
}
const monthIndex = (s) => { const t = String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return MONTHS_LONG.findIndex((m) => m.normalize('NFD').replace(/[̀-ͯ]/g, '').startsWith(t.slice(0, 3))); };
// Fecha escrita por la persona. `base` aporta la hora cuando no se escribe (campos de fecha y hora).
export function parseTyped(text, base = null) {
  const s = String(text || '').trim().toLowerCase();
  if (!s) return null;
  let y; let mo; let d; let h = base ? base.getHours() : 0; let mi = base ? base.getMinutes() : 0;
  const time = /(\d{1,2}):(\d{2})\s*$/.exec(s);
  const body = time ? s.slice(0, time.index).trim() : s;
  if (time) { h = +time[1]; mi = +time[2]; }
  let m;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(body))) { y = +m[1]; mo = +m[2] - 1; d = +m[3]; }
  else if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(body))) { d = +m[1]; mo = +m[2] - 1; y = +m[3]; if (y < 100) y += 2000; }
  else if ((m = /^(\d{1,2})\s+(?:de\s+)?([a-záéíóú]+)\.?\s+(?:de\s+)?(\d{4})$/.exec(body))) { d = +m[1]; mo = monthIndex(m[2]); y = +m[3]; }
  else return null;
  if (mo < 0 || mo > 11 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const out = new Date(y, mo, d, h, mi);
  return out.getMonth() === mo && out.getDate() === d ? out : null;
}
const nativeValueOf = (native, date) => (isDateTime(native) ? `${ymd(date)}T${hm(date)}` : ymd(date));
const displayOf = (native) => { const d = parseNative(native.value); return d ? (isDateTime(native) ? formatDateTime(d) : formatDate(d)) : ''; };
function setNative(native, value) {
  if (native.value === value) return;
  native.value = value;
  native.dispatchEvent(Ev('input'));
  native.dispatchEvent(Ev('change'));
}

// ---------- el calendario (uno para toda la página) ----------
let pop = null;
let cur = null; // { wrap, native, input, view: Date (día 1 del mes a la vista), cursor: Date, release }
const isOpen = (wrap) => Boolean(cur && cur.wrap === wrap);
function ensurePop() {
  if (pop) return pop;
  pop = document.createElement('div');
  pop.className = 'dpick__pop';
  pop.hidden = true;
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Calendario');
  // Los clics dentro no roban el foco al campo (los editores en línea guardan cuando el foco sale del campo); el
  // campo de hora sí recibe el foco para poder escribirla.
  pop.addEventListener('mousedown', (e) => { if (!e.target.closest('input')) e.preventDefault(); });
  // El calendario vive en <body>: sus clics no deben llegar a los «clic fuera» de los editores (celda, chips, modales).
  pop.addEventListener('mousedown', (e) => e.stopPropagation());
  pop.addEventListener('click', (e) => e.stopPropagation());
  pop.addEventListener('click', (e) => {
    if (!cur) return;
    const nav = e.target.closest('.dpick__nav');
    if (nav) { showMonth(new Date(cur.view.getFullYear(), cur.view.getMonth() + Number(nav.dataset.dir), 1)); return; }
    const day = e.target.closest('.dpick__day');
    if (day) { pick(parseNative(day.dataset.date)); return; }
    const act = e.target.closest('[data-act]');
    if (!act) return;
    if (act.dataset.act === 'today') pick(new Date());
    else if (act.dataset.act === 'clear') { setNative(cur.native, ''); close(); }
  });
  pop.addEventListener('change', (e) => {
    if (!cur || !e.target.matches('.dpick__time input')) return;
    const [h, mi] = String(e.target.value || '00:00').split(':').map(Number);
    const base = parseNative(cur.native.value) || cur.cursor;
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h || 0, mi || 0);
    setNative(cur.native, nativeValueOf(cur.native, d));
    render();
  });
  // Si el foco sale del calendario (Tab desde «Hora») hacia fuera del campo, se cierra.
  pop.addEventListener('focusout', (e) => { if (cur && !(e.relatedTarget && (pop.contains(e.relatedTarget) || cur.wrap.contains(e.relatedTarget)))) close(); });
  document.addEventListener('mousedown', (e) => { if (cur && !pop.contains(e.target) && !cur.wrap.contains(e.target)) close(); }, true);
  document.addEventListener('keydown', (e) => { if (cur && e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); const input = cur.input; close(); input.focus(); } }, true);
  document.body.appendChild(pop);
  return pop;
}
function place() {
  if (!cur) return;
  const r = cur.wrap.getBoundingClientRect();
  const vw = window.innerWidth || document.documentElement.clientWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const w = pop.offsetWidth || 300;
  const h = pop.offsetHeight || 320;
  const below = r.bottom + 4 + h <= vh - 8;
  pop.style.top = `${Math.round(below || r.top - 4 - h < 8 ? r.bottom + 4 : r.top - 4 - h)}px`;
  pop.style.left = `${Math.round(Math.max(8, Math.min(r.left, vw - w - 8)))}px`;
}
function render() {
  if (!cur) return;
  const { native, view, cursor } = cur;
  const selected = parseNative(native.value);
  const today = ymd(new Date());
  const sel = selected ? ymd(selected) : '';
  const cursorKey = ymd(cursor);
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // la semana empieza en lunes
  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(view.getFullYear(), view.getMonth(), 1 - offset + i);
    const key = ymd(d);
    const out = d.getMonth() !== view.getMonth();
    const cls = ['dpick__day', out ? 'is-out' : '', key === sel ? 'is-selected' : '', key === today ? 'is-today' : '', key === cursorKey ? 'is-focus' : ''].filter(Boolean).join(' ');
    cells.push(`<button type="button" class="${cls}" data-date="${key}" aria-label="${d.getDate()} de ${MONTHS_LONG[d.getMonth()]} de ${d.getFullYear()}" aria-pressed="${key === sel}" tabindex="-1">${d.getDate()}</button>`);
  }
  pop.querySelector('.dpick__title').textContent = `${MONTHS_LONG[view.getMonth()]} de ${view.getFullYear()}`;
  pop.querySelector('.dpick__grid').innerHTML = `${WEEKDAYS.map((d) => `<span class="dpick__wd" aria-hidden="true">${d}</span>`).join('')}${cells.join('')}`;
  // La fila «Hora» no se reconstruye (perdería el foco mientras se escribe): solo se actualiza su valor.
  const timeEl = pop.querySelector('.dpick__time input');
  if (timeEl && document.activeElement !== timeEl) timeEl.value = selected ? hm(selected) : hm(cursor);
}
// Esqueleto del calendario (una vez por apertura); render() rellena el título y la cuadrícula.
function build(native) {
  const time = isDateTime(native) ? '<label class="dpick__time"><span>Hora</span><input type="time" aria-label="Hora" /></label>' : '';
  pop.innerHTML = `<div class="dpick__head">
      <button type="button" class="icon-btn icon-btn--sm dpick__nav" data-dir="-1" aria-label="Mes anterior">${ACT_ICONS['chevron-left']}</button>
      <div class="dpick__title" aria-live="polite"></div>
      <button type="button" class="icon-btn icon-btn--sm dpick__nav" data-dir="1" aria-label="Mes siguiente">${ACT_ICONS['chevron-right']}</button>
    </div>
    <div class="dpick__grid" role="grid"></div>
    ${time}
    <div class="dpick__foot"><button type="button" class="link-btn" data-act="today">Hoy</button><button type="button" class="link-btn" data-act="clear">Borrar</button></div>`;
}
function showMonth(d) { if (!cur) return; cur.view = new Date(d.getFullYear(), d.getMonth(), 1); render(); place(); }
function moveCursor(days, months = 0) {
  if (!cur) return;
  const c = cur.cursor;
  cur.cursor = new Date(c.getFullYear(), c.getMonth() + months, c.getDate() + days, c.getHours(), c.getMinutes());
  if (cur.cursor.getMonth() !== cur.view.getMonth() || cur.cursor.getFullYear() !== cur.view.getFullYear()) cur.view = new Date(cur.cursor.getFullYear(), cur.cursor.getMonth(), 1);
  render();
  place();
}
function pick(date) {
  if (!cur || !date) return;
  const { native } = cur;
  const prev = parseNative(native.value);
  // Fecha y hora: el día elegido conserva la hora del campo (o la escrita en «Hora»); solo fecha: el día.
  const timeEl = pop.querySelector('.dpick__time input');
  const [h, mi] = timeEl && timeEl.value ? timeEl.value.split(':').map(Number) : prev ? [prev.getHours(), prev.getMinutes()] : [date.getHours(), date.getMinutes()];
  const d = isDateTime(native) ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), h || 0, mi || 0) : new Date(date.getFullYear(), date.getMonth(), date.getDate());
  setNative(native, nativeValueOf(native, d));
  cur.cursor = d;
  if (isDateTime(native)) { showMonth(d); return; } // queda abierto para ajustar la hora
  const input = cur.input;
  close();
  input.focus();
}
function open(wrap) {
  const p = ensurePop();
  if (cur && cur.wrap !== wrap) close();
  if (cur) return;
  const { native, input } = wrap._dpick;
  if (native.disabled || native.readOnly) return;
  const selected = parseNative(native.value);
  const start = selected || new Date();
  cur = { wrap, native, input, view: new Date(start.getFullYear(), start.getMonth(), 1), cursor: start, release: null };
  wrap.classList.add('is-open');
  wrap._dpick.btn.setAttribute('aria-expanded', 'true');
  p.hidden = false;
  build(native);
  render();
  // alive(): el campo ya no es el del calendario, o su editor desapareció del DOM (celda / fila cerradas): se cierra.
  cur.release = anchorFixedPanel({ anchor: wrap, place, close, alive: () => { if (cur && cur.wrap === wrap && !wrap.isConnected) close(); return Boolean(cur && cur.wrap === wrap); } });
}
export function closeDatePicker() { close(); }
function close() {
  if (!cur) return;
  const { wrap, release, input } = cur;
  cur = null;
  if (release) release();
  if (pop) {
    // Si el foco estaba en «Hora», vuelve al campo (así los editores en línea siguen guardando al perder el foco).
    if (pop.contains(document.activeElement) && wrap.isConnected) input.focus();
    pop.hidden = true;
    pop.innerHTML = '';
  }
  wrap.classList.remove('is-open');
  if (wrap._dpick) wrap._dpick.btn.setAttribute('aria-expanded', 'false');
}
// Teclado sobre el campo con el calendario abierto: flechas entre días, AvPág / RePág entre meses, Inicio / Fin
// semana, Enter elige el día del cursor, Esc cierra (el foco nunca sale del campo).
function handleKey(e) {
  if (!cur) return false;
  const k = e.key;
  if (k === 'ArrowLeft') moveCursor(-1); else if (k === 'ArrowRight') moveCursor(1); else if (k === 'ArrowUp') moveCursor(-7); else if (k === 'ArrowDown') moveCursor(7);
  else if (k === 'PageUp') moveCursor(0, -1); else if (k === 'PageDown') moveCursor(0, 1);
  else if (k === 'Home') moveCursor(-((cur.cursor.getDay() + 6) % 7)); else if (k === 'End') moveCursor(6 - ((cur.cursor.getDay() + 6) % 7));
  else if (k === 'Enter') pick(cur.cursor);
  else return false;
  e.preventDefault();
  return true;
}

// ---------- mejora de cada campo ----------
function enhance(native) {
  if (!native || native.dataset.dpick || native.closest('[data-native-date]') || native.closest('.dpick')) return;
  native.dataset.dpick = '1';
  const wrap = document.createElement('span');
  wrap.className = 'dpick';
  if (native.disabled) wrap.classList.add('is-disabled');
  native.parentNode.insertBefore(wrap, native);
  const input = document.createElement('input');
  input.type = 'text';
  input.className = `dpick__input ${native.className}`.trim();
  input.placeholder = isDateTime(native) ? 'dd/mm/aaaa hh:mm' : 'dd/mm/aaaa';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('aria-label', native.getAttribute('aria-label') || (isDateTime(native) ? 'Fecha y hora' : 'Fecha'));
  if (native.disabled) input.disabled = true;
  if (native.readOnly) input.readOnly = true;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dpick__btn';
  btn.setAttribute('aria-label', 'Elegir fecha');
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = ACT_ICONS.meeting;
  if (native.disabled) btn.disabled = true;
  native.classList.add('dpick__native');
  native.tabIndex = -1;
  native.setAttribute('aria-hidden', 'true');
  // El nativo va el último: así una <label> que envuelve el campo enfoca el texto visible, no el nativo oculto.
  wrap.append(input, btn, native);
  const refresh = () => { input.value = displayOf(native); if (isOpen(wrap)) render(); };
  const commitTyped = () => {
    const t = input.value.trim();
    if (!t) { setNative(native, ''); return; }
    const d = parseTyped(t, isDateTime(native) ? parseNative(native.value) : null);
    if (d) setNative(native, nativeValueOf(native, d)); else refresh();
  };
  native.addEventListener('input', refresh);
  native.addEventListener('change', refresh);
  if (native.form) native.form.addEventListener('reset', () => setTimeout(refresh, 0));
  input.addEventListener('change', commitTyped);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      if (!isOpen(wrap)) { commitTyped(); return; } // cerrado: la fecha escrita se aplica y el editor sigue su curso (guardar)
      e.preventDefault();
      e.stopPropagation(); // el Enter es del calendario, no del editor de celda / de la fila
      if (input.value.trim() !== displayOf(native)) { commitTyped(); close(); } // texto recién escrito: vale el texto
      else handleKey(e); // si no, elige el día del cursor
      return;
    }
    if (isOpen(wrap)) { if (handleKey(e)) { e.stopPropagation(); return; } }
    else if (e.key === 'ArrowDown' || (e.key === ' ' && !input.value)) { e.preventDefault(); open(wrap); }
  });
  input.addEventListener('click', () => { if (!isOpen(wrap)) open(wrap); });
  // Tab desde el campo hacia fuera (no hacia «Hora» ni el botón): el calendario se cierra.
  input.addEventListener('focusout', (e) => { if (isOpen(wrap) && !(e.relatedTarget && (wrap.contains(e.relatedTarget) || (pop && pop.contains(e.relatedTarget))))) close(); });
  btn.addEventListener('click', () => (isOpen(wrap) ? close() : open(wrap)));
  // Con el foco en el botón (clic con el ratón) las flechas también mueven el cursor; Enter / espacio siguen abriendo y cerrando.
  btn.addEventListener('keydown', (e) => { if (isOpen(wrap) && e.key !== 'Enter' && e.key !== ' ') handleKey(e); });
  wrap._dpick = { native, input, btn, refresh };
  refresh();
}
// Mejora los campos de fecha de `scope` (un contenedor o el propio input) que aún no lo estén.
export function enhanceDatePickers(scope = typeof document !== 'undefined' ? document : null) {
  if (!scope) return 0;
  const list = scope.matches && scope.matches(SELECTOR) ? [scope] : [...scope.querySelectorAll(SELECTOR)];
  list.forEach(enhance);
  return list.length;
}
// Redibuja los campos cuyo value cambió por código sin eventos (relleno, reset).
export function refreshDatePickers(scope = typeof document !== 'undefined' ? document : null) {
  if (!scope) return;
  scope.querySelectorAll('.dpick').forEach((w) => { if (w._dpick) w._dpick.refresh(); });
}
let watching = false;
// Observa la página: cada campo de fecha que aparezca después (editores de celda y de fila, filtros, cajones,
// modales, paneles de creación) queda mejorado sin que cada pantalla tenga que pedirlo.
export function watchDatePickers() {
  if (watching || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  watching = true;
  enhanceDatePickers(document);
  const mo = new MutationObserver((records) => {
    for (const rec of records) {
      rec.addedNodes.forEach((n) => { if (n.nodeType === 1) enhanceDatePickers(n); });
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
}
