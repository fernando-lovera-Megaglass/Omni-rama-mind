// Pipeline rules and automation of tickets (Ajustes › Objetos › Tickets › Pipelines › «Reglas del pipeline» /
// «Automatizar»): the ticket counterpart of src/deal-close.js, used by the board of src/tickets.js (canMove /
// onMove), by every other status editor (changeTicketStatus) and by the settings editor. Every pipeline
// definition may carry, with the same shape as deals:
//   rules      = { noBack, lockClosed }
//   required   = { [statusKey]: ['Propietario del ticket', 'Prioridad', …] }   (labels of TICKET_REQUIRED_PROPS)
//   automation = { [statusKey]: { task, notify } }
// The rules themselves live in src/data.js (setField applies them on every path, as the manual asks).
// DOM-free on purpose: the callers show the toasts.
import { addRecord, findRecord, setField, ticketDefinition, isClosedStatus, requiredTicketKeys, missingTicketProps, ticketStatusRefusal, TICKET_REQUIRED_PROPS } from './data.js';
import { addNotification, recordHref } from './notifications.js';

export { ticketDefinition, isClosedStatus, requiredTicketKeys, missingTicketProps, TICKET_REQUIRED_PROPS };

export const TICKET_PIPE_RULES = [
  ['noBack', 'Impedir retroceder de estado', 'Un ticket no puede volver a un estado anterior de su pipeline.'],
  ['lockClosed', 'Restringir el movimiento de tickets cerrados', 'Un ticket en un estado cerrado no se puede mover a otro estado.'],
];
export const TICKET_PIPE_AUTOS = [
  ['task', 'Crear una tarea de seguimiento para el propietario del ticket'],
  ['notify', 'Enviar una notificación al propietario del ticket'],
];
const labelOfStatus = (d, key) => (((d && d.stages) || []).find((s) => s[0] === key) || [key, key])[1];

// Why a ticket may not move from `from` to `to` (null = allowed): structural rules first, then required properties.
export const ticketMoveRefusal = (r, from, to) => ticketStatusRefusal(r, from, to);

// Runs the automation of the status the ticket just entered: a follow-up task for the owner (associated to the
// ticket and its contact) and/or a notification in the owner's bell. Returns what happened so the caller can tell the person.
export function runTicketAutomation(r, to, label = '') {
  const d = ticketDefinition(r);
  const a = ((d && d.automation) || {})[to] || {};
  const current = findRecord('tickets', r.id) || r;
  const now = new Date();
  const statusLabel = label || labelOfStatus(d, to);
  const out = { task: null, notified: false };
  if (a.task) {
    out.task = addRecord('tasks', {
      name: `Seguimiento: ${current.name} (${statusLabel})`,
      type: 'Tarea',
      priority: current.priority || 'medium',
      status: 'todo',
      owner: current.owner,
      due: new Date(now.getTime() + 2 * 86400000).toISOString(),
      contact: current.contact || '',
      contactId: current.contactId || '',
      ticketId: current.id,
      lastActivity: now.toISOString(),
    }) || true;
  }
  if (a.notify && current.owner && current.owner !== 'Sin asignar') {
    addNotification({ kind: 'app', to: current.owner, title: `«${current.name}» ahora está en «${statusLabel}»`, text: 'Automatización del pipeline de tickets.', href: recordHref('tickets', current.id) });
    out.notified = true;
  }
  return out;
}
// Status change from the record page, the table, the preview panel or the bulk editor: the pipeline rules
// (throws the refusal), the change itself and the status automation. Hecho por Orlando Genaro Flores (15-dic-2026).
export function changeTicketStatus(r, to, label = '') {
  const current = findRecord('tickets', r.id) || r;
  if (current.status === to) return { changed: false, task: null, notified: false };
  const refusal = ticketStatusRefusal(current, current.status, to);
  if (refusal) throw new Error(refusal);
  setField('tickets', current.id, 'status', to, { ruleChecked: true });
  return { changed: true, ...runTicketAutomation(current, to, label) };
}
// The toasts that tell the person what the automation did.
export const ticketAutomationMessages = (r, to, done, label = '') => {
  const statusLabel = label || labelOfStatus(ticketDefinition(r), to);
  return [
    ...(done && done.task ? [`Tarea de seguimiento creada para ${r.owner}`] : []),
    ...(done && done.notified ? [`Notificación enviada a ${r.owner}: "${r.name}" ahora está en "${statusLabel}"`] : []),
  ];
};
