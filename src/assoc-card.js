// Tarjeta de asociación («Empresas», «Negocios», «Tickets»…): el catálogo de propiedades por tipo, las etiquetas y los
// valores que muestra la columna derecha de la ficha (record.js) y, desde el 28-nov-2026 (decisión del usuario: el
// panel de vista previa sigue a DESIGN.md), también el panel de vista previa de las listas (list.js).
// Solo presentación: los datos y sus reglas no cambian. Movido de record.js tal cual.
import { getSetting, settingsLive, labelOf, formatMoney, formatDate, dealStageLabel, ticketStatusLabel, TASK_STATUSES, STATUSES, PRIORITIES } from './data.js';
import { propertyMap } from './properties.js';
import { displayPhone } from './phone.js';
import { isMultiAssociation } from './crm-associations.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const loadJson = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } };

export const KIND_NAMES = {
  companies: { s: 'Empresa', p: 'Empresas' },
  contacts: { s: 'Contacto', p: 'Contactos' },
  deals: { s: 'Negocio', p: 'Negocios' },
  tickets: { s: 'Ticket', p: 'Tickets' },
  tasks: { s: 'Tarea', p: 'Tareas' },
};

// Propiedades que muestra cada tarjeta por defecto (la primera es el título; el resto, las filas).
export const ACARD_DEFAULT = {
  companies: ['name', 'domain', 'phone'],
  contacts: ['name', 'email', 'phone'],
  deals: ['name', 'amount', 'closeDate', 'stage'],
  tickets: ['name', 'status', 'priority'],
  tasks: ['name', 'due', 'type'],
};

// Ajuste guardado de la tarjeta (engranaje → «Editar tarjeta predeterminada») por tipo de página y tipo asociado.
export const acardKey = (type, kind) => `crm:${type}:assoccard:${kind}`;

const kindProps = {};
export const propsOf = (kind) => kindProps[kind] || (kindProps[kind] = propertyMap(kind));

export function acardSettings(type, kind) {
  const meta = KIND_NAMES[kind] || { p: kind };
  return { title: meta.p, props: ACARD_DEFAULT[kind] || ['name'], quick: true, sortKey: 'created', sortDir: -1, ...((settingsLive() ? getSetting(acardKey(type, kind)) : null) || loadJson(acardKey(type, kind), {})) };
}

export function kindLabel(kind, key) {
  const p = propsOf(kind)[key];
  if (p) return p.label;
  return { name: 'Nombre', contact: 'Contacto asociado', company: 'Empresa asociada', due: 'Fecha de vencimiento', lastActivity: 'Última actividad' }[key] || key;
}

// `pageType` es el tipo de la pantalla que pinta la tarjeta: en Contactos los teléfonos llevan el formato único
// (DESIGN.md §6.0, migrado 27-nov-2026).
export function kindValue(kind, key, r, pageType) {
  const v = r[key];
  if (v === undefined || v === null || v === '') return '--';
  if (kind === 'deals' && key === 'stage') return dealStageLabel(r.pipeline, v);
  if (kind === 'tickets' && key === 'status') return ticketStatusLabel(r.pipeline, v);
  if (kind === 'tasks' && key === 'status') return labelOf(TASK_STATUSES, v);
  if (kind === 'contacts' && key === 'status') return labelOf(Object.entries(STATUSES).map(([k, [l]]) => [k, l]), v);
  if (key === 'priority') return labelOf(PRIORITIES, v);
  const p = propsOf(kind)[key];
  const kindOf = p ? p.kind : '';
  if (kindOf === 'phone' && pageType === 'contacts') return displayPhone(v);
  if (kindOf === 'currency' || key === 'amount' || key === 'revenue') return formatMoney(v, kind === 'deals' && key === 'amount' ? r.deal_currency_code : undefined);
  if (kindOf === 'percent') return `${v} %`;
  if (kindOf === 'date' || kindOf === 'datetime' || /Date|^due$|^created$/.test(key)) return formatDate(v);
  return String(v);
}

export function kindSortValue(kind, key, r) {
  const v = r[key];
  const p = propsOf(kind)[key];
  if ((p && (p.kind === 'date' || p.kind === 'datetime')) || /Date|^due$|^created$/.test(key)) return v ? new Date(v).getTime() : 0;
  if (typeof v === 'number') return v;
  return String(v ?? '');
}

// Etiqueta guardada de la asociación entre `rec` (la ficha o el registro previsualizado) y `related`.
export function assocLabelOf(rec, related, kind, type) {
  const labels = rec[`assoc_labels_${kind}`] || {};
  return isMultiAssociation(kind, type) ? related[`assoc_labels_${type}`]?.[rec.id] || labels[related.id] : labels[related.id];
}

// Principal (decisión del usuario 27-nov-2026): la etiqueta guardada «Principal» si existe; si no, la primera fila
// implícita. Las tareas no tienen «principal»: conservan su comportamiento.
export const hasPrimary = (kind) => kind !== 'tasks';

export function withAssocLabels(rows, kind) {
  const withPrimary = hasPrimary(kind);
  const savedPrimary = rows.some((r) => r.assocLabel === 'Principal');
  return rows.map((r, i) => ({ ...r, assocLabel: r.assocLabel || (i === 0 && (!withPrimary || !savedPrimary) ? 'Principal' : 'Sin etiqueta') }));
}

// El registro principal va siempre primero, sea cual sea el orden configurado de la tarjeta.
export function primaryFirst(list) {
  const primaryAt = list.findIndex((r) => r.assocLabel === 'Principal');
  if (primaryAt > 0) list.unshift(list.splice(primaryAt, 1)[0]);
  return list;
}

// La etiqueta de la tarjeta: «Principal» en `.tag--done`; otra etiqueta guardada en `.tag--none`.
export function assocLabelHtml(kind, r, s, singular) {
  if (hasPrimary(kind)) {
    if (r.assocLabel === 'Principal') return '<span class="tag tag--done assoc-card__label">Principal</span>';
    return s.quick && r.assocLabel && r.assocLabel !== 'Sin etiqueta' ? `<span class="tag tag--none assoc-card__label">${esc(r.assocLabel)}</span>` : '';
  }
  return s.quick ? `<span class="tag ${r.assocLabel === 'Principal' ? 'tag--done' : 'tag--none'} assoc-card__label">${esc(r.assocLabel === 'Principal' ? `${(KIND_NAMES[kind] || { s: kind }).s} con ${singular} principal` : r.assocLabel)}</span>` : '';
}
