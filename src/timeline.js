// Línea de tiempo de actividades (DESIGN.md §2, aprobada por el usuario 28-nov-2026, Propuesta A): UN solo
// componente `.tl` para la tarjeta «Actividades recientes» del centro de la ficha, la sección de actividades del
// panel de vista previa de las listas y la cronología completa de la pestaña Actividades. Agrupa por fecha
// («Hoy», «Ayer», «<Mes> <año>»); cada entrada lleva el icono de su tipo (action-icons.js), el título enlazado a la
// actividad, la hora o la fecha, quién la registró y una etiqueta `.tag` de estado cuando aplica.
import { ACT_ICONS } from './action-icons.js';
import { formatDate } from './data.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const DAY = 86400000;
const MONTHS_FULL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

// Icono de línea por tipo de actividad (entrada: correo, llamada, nota, reunión, tarea; y los del sistema).
export const TL_ICONS = { note: ACT_ICONS.note, email: ACT_ICONS.email, call: ACT_ICONS.call, created: ACT_ICONS.created, task: ACT_ICONS.task, meeting: ACT_ICONS.meeting, stage: ACT_ICONS.stage, assoc: ACT_ICONS.stage, prop: ACT_ICONS.prop, message: ACT_ICONS.sms, system: ACT_ICONS.system };
// Título por tipo (lo primero que se lee en la entrada).
export const TL_TITLES = { note: 'Nota', email: 'Correo', call: 'Llamada', created: 'Registro creado', task: 'Tarea', meeting: 'Reunión', stage: 'Asociación', assoc: 'Asociación', prop: 'Propiedad actualizada', message: 'Mensaje', system: 'Actividad del sistema' };

// Identidad de una entrada (la misma en la ficha y en el panel: los enlaces del panel abren esa entrada en la ficha).
export const tlKey = (ev) => `${ev.id || ''}:${ev.when}:${ev.type}`;
export const tlIcon = (ev) => (ev.type === 'call' && ev.extra?.direction === 'Entrante' ? ACT_ICONS.inbound : TL_ICONS[ev.type] || ACT_ICONS.more);
export const tlTitle = (ev) => { const x = ev.extra || {}; const base = TL_TITLES[ev.type] || 'Actividad'; return x.subject ? `${base}: ${x.subject}` : base; };

const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
// Grupo por fecha: «Hoy», «Ayer» o «<Mes> <año>».
export function tlGroupLabel(when, now = Date.now()) {
  const d = dayStart(when);
  const today = dayStart(now);
  if (d === today) return 'Hoy';
  if (d === today - DAY) return 'Ayer';
  const x = new Date(when);
  return `${MONTHS_FULL[x.getMonth()]} ${x.getFullYear()}`;
}
// Hora para lo de hoy y ayer; fecha para el resto.
export function tlWhen(when, now = Date.now()) {
  const label = tlGroupLabel(when, now);
  const d = new Date(when);
  return label === 'Hoy' || label === 'Ayer' ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : formatDate(d);
}
// Etiqueta de estado [texto, variante de .tag] cuando aplica: Enviado / Programado / Recibido (correo), el resultado
// de la llamada (Conectada…), Completada / Vencida / Pendiente (tarea), Programada (reunión futura).
export function tlStateTag(ev, now = Date.now()) {
  const x = ev.extra || {};
  if (ev.type === 'email') {
    if (x.scheduled && x.status === 'scheduled') return ['Programado', 'open'];
    if (x.status === 'cancelled') return ['Cancelado', 'none'];
    return [x.direction === 'Entrante' ? 'Recibido' : 'Enviado', 'done'];
  }
  if (ev.type === 'call') { const o = String(x.outcome || '').trim(); return o ? [o, /conect/i.test(o) ? 'done' : 'none'] : null; }
  if (ev.type === 'task') {
    if (x.status === 'done' || x.done) return ['Completada', 'done'];
    const due = x.due ? new Date(x.due).getTime() : null;
    if (due && due < now) return ['Vencida', 'open'];
    return due ? ['Pendiente', 'none'] : null;
  }
  if (ev.type === 'meeting') return Number(ev.when) > now ? ['Programada', 'open'] : null;
  return null;
}

// Una entrada. titleHtml: el título ya enlazado (<a> a la actividad o el botón que la despliega en la cronología);
// beforeHtml / extraHtml: lo que la cronología añade (acciones, texto, detalle, comentarios).
export function tlItemHtml(ev, { cls = '', attrs = '', titleHtml = '', beforeHtml = '', extraHtml = '', now = Date.now() } = {}) {
  const tag = tlStateTag(ev, now);
  return `<li class="tl__item${cls}"${attrs ? ` ${attrs}` : ''}>
      <span class="tl__node" aria-hidden="true">${tlIcon(ev)}</span>
      <div class="tl__body">${beforeHtml}
        <div class="tl__title">${titleHtml || esc(tlTitle(ev))}</div>
        <div class="tl__meta"><span>${esc(tlWhen(ev.when, now))}</span>${ev.who ? `<span>· ${esc(ev.who)}</span>` : ''}${tag ? `<span class="tag tag--${tag[1]}">${esc(tag[0])}</span>` : ''}</div>${extraHtml}
      </div>
    </li>`;
}
export const tlGroupHtml = (label, note = '') => `<li class="tl__group">${esc(label)}${note ? ` <span class="muted">${esc(note)}</span>` : ''}</li>`;

// La lista: las entradas (ya ordenadas de la más reciente a la más antigua) con su grupo de fecha delante.
export function tlHtml(events, itemFn = (ev) => tlItemHtml(ev), { now = Date.now() } = {}) {
  let last = null;
  return events.map((ev) => {
    const label = tlGroupLabel(ev.when, now);
    const head = label !== last ? tlGroupHtml(label) : '';
    last = label;
    return head + itemFn(ev);
  }).join('');
}
