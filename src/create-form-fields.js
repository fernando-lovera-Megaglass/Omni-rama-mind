// Campos de los formularios «Crear …» (Configuración › Objetos › «Personaliza el formulario Crear …»).
// Cada formulario tiene campos fijos (no se pueden quitar), sus campos de siempre (se pueden ocultar) y, además,
// cualquier propiedad editable del catálogo que la persona agregue. La selección es de toda la cuenta
// (crm:settings:createform-<tipo>: account_settings con sesión, localStorage en modo local) y se aplica cada vez
// que se abre el panel. Sin selección guardada, el formulario queda como siempre.
// Hecho por: Orlando Genaro Flores
import { objectSettings } from './data.js';
import { propertyList } from './properties.js';

export const createFormKey = (type) => `crm:settings:createform-${type}`;
// locked: [key, label] siempre visibles · defaults: [key, label] los de siempre, en su orden.
export const CREATE_FORMS = {
  contacts: {
    locked: [['email', 'Correo'], ['first', 'Nombre'], ['last', 'Apellidos']],
    defaults: [['jobTitle', 'Cargo'], ['company', 'Empresa'], ['owner', 'Propietario del contacto'], ['state', 'Estado o región'], ['country', 'País/región'], ['phone', 'Número de teléfono'], ['mobilephone', 'Número de móvil'], ['hs_buying_role', 'Rol de compra']],
  },
  companies: {
    locked: [['domain', 'Nombre de dominio de la empresa'], ['name', 'Nombre de la empresa']],
    defaults: [['hs_additional_domains', 'Dominios adicionales'], ['owner', 'Propietario de la empresa'], ['state', 'Estado o región'], ['country', 'País/región'], ['phone', 'Número de teléfono'], ['industry', 'Sector']],
  },
  deals: {
    locked: [['name', 'Nombre del negocio'], ['pipeline', 'Pipeline'], ['stage', 'Etapa del negocio']],
    defaults: [['amount', 'Valor y moneda'], ['closeDate', 'Fecha de cierre'], ['owner', 'Propietario del negocio'], ['description', 'Descripción de la oferta'], ['created', 'Fecha de creación']],
  },
  tickets: {
    locked: [['name', 'Nombre del ticket'], ['pipeline', 'Pipeline'], ['status', 'Estado del ticket']],
    defaults: [['description', 'Descripción'], ['source', 'Fuente'], ['priority', 'Prioridad'], ['owner', 'Propietario del ticket']],
  },
  tasks: {
    locked: [['name', 'Título']],
    defaults: [['notes', 'Notas'], ['type', 'Tipo de tarea'], ['due', 'Fecha de vencimiento'], ['recur', 'Repetir'], ['reminder', 'Recordatorio'], ['priority', 'Prioridad'], ['owner', 'Asignada a']],
  },
};
// Otros nombres de la misma información en el catálogo: no se ofrecen para no pedir dos veces lo mismo.
const ALIASES = {
  contacts: ['firstname', 'lastname', 'jobtitle', 'hubspot_owner_id', 'lifecycle', 'lifecyclestage', 'name'],
  companies: ['hubspot_owner_id', 'lifecycle', 'lifecyclestage', 'website'],
  deals: ['dealname', 'closedate', 'createdate', 'hubspot_owner_id', 'dealstage', 'deal_currency_code'],
  tickets: ['subject', 'content', 'hs_pipeline', 'hs_pipeline_stage', 'hubspot_owner_id', 'hs_ticket_priority'],
  tasks: ['hs_task_subject', 'hs_task_body', 'hs_timestamp', 'hubspot_owner_id', 'reminderAt', 'status'],
};
// Tipos de propiedad que un formulario puede pedir (los calculados, archivos e ids no).
const ASKABLE = new Set(['text', 'enum', 'bool', 'date', 'datetime', 'number', 'email', 'phone', 'user', 'url', 'currency', 'percent']);

const fixedKeys = (type) => { const f = CREATE_FORMS[type]; return new Set([...f.locked, ...f.defaults].map(([k]) => k.toLowerCase())); };
// Propiedades del catálogo que se pueden agregar al formulario, por nombre.
export function addableProperties(type) {
  if (!CREATE_FORMS[type]) return [];
  const skip = new Set([...fixedKeys(type), ...(ALIASES[type] || []).map((k) => k.toLowerCase())]);
  return propertyList(type)
    .filter((p) => !p.system && !p.readOnly && !p.archived && ASKABLE.has(p.kind) && !skip.has(String(p.key).toLowerCase()))
    .sort((a, b) => String(a.label).localeCompare(String(b.label), 'es'));
}
// La selección guardada (lista de claves, en orden) o null si nunca se personalizó.
export function savedCreateFields(type) {
  const v = objectSettings(createFormKey(type)).fields;
  return Array.isArray(v) ? v.map(String) : null;
}
// Lo que muestra el modal de Configuración: [key, label, checked, locked].
export function createFormChoices(type) {
  const f = CREATE_FORMS[type];
  if (!f) return [];
  const saved = savedCreateFields(type);
  const on = (k, def) => (saved ? saved.includes(k) : def);
  return [
    ...f.locked.map(([k, l]) => [k, l, true, true]),
    ...f.defaults.map(([k, l]) => [k, l, on(k, true), false]),
    ...addableProperties(type).map((p) => [p.key, p.label, on(p.key, false), false]),
  ];
}
// Aplica la selección a un formulario abierto: oculta los campos de siempre que se quitaron y dibuja en
// `extra` las propiedades agregadas (con renderField, el mismo dibujo de las propiedades propias).
export function applyCreateFields(type, form, extra, renderField) {
  const f = CREATE_FORMS[type];
  if (!f || !form) return;
  const saved = savedCreateFields(type);
  f.defaults.forEach(([k]) => {
    const input = form.elements[k];
    const box = input && (input.closest ? input : input[0]).closest('.field');
    if (box) box.hidden = Boolean(saved) && !saved.includes(k);
  });
  if (!extra) return;
  extra.innerHTML = '';
  if (!saved) return;
  const byKey = Object.fromEntries(addableProperties(type).map((p) => [p.key, p]));
  extra.innerHTML = saved.filter((k) => byKey[k] && !form.elements[k]).map((k) => renderField(byKey[k])).join('');
}
// «Editar este formulario ↗» (arriba de cada panel «Crear …»): abre en otra pestaña Configuración › Objetos con
// el modal «Personaliza el formulario Crear …» de ese objeto.
export const editFormLinkHtml = (type) => `<a class="link-btn slideover__edit" href="${document.body.dataset.root ?? '../'}settings/#obj-${type}:createform" target="_blank" rel="noopener">Editar este formulario <span class="ext ico ico--ext" aria-hidden="true"></span></a>`;
