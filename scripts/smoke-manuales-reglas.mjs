// Smoke test de lo que los manuales (especificacion-*.md) piden y Omni guardaba sin aplicar. Hecho por Orlando
// Genaro Flores (15-dic-2026).
//  A1 «Exigir un contacto o una empresa asociados» (Configuración › Objetos › Negocios / Tickets): el panel «Crear
//     negocio» no guarda sin asociación; la regla mira también la asociación que se va a quitar («Desasociar»).
//  A2 «Notificar al propietario al asignar un registro»: apagado, cambiar el propietario no avisa en la campana.
//  A3 Reglas del pipeline de tickets en cualquier camino (setField, changeTicketStatus, flujos), no solo el tablero;
//     la edición masiva de pipeline / etapa se niega cuando el pipeline tiene reglas activas.
//  B1 «Impedir retroceso» permite reabrir un negocio o ticket cerrado (excepción del manual); entre etapas abiertas
//     sigue negando.
//  B2 El dominio de una empresa se guarda limpio al crear y al editar.
// Run: node scripts/smoke-manuales-reglas.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[manuales-reglas]', ...a);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mem = {};
const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main id="list-root"></main><div id="scrim"></div></body>', { url: 'http://localhost/deals/', pretendToBeVisual: true });
for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'FormData', 'MutationObserver']) globalThis[k] = dom.window[k];
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
dom.window.HTMLElement.prototype.scrollBy = function () {};
dom.window.HTMLElement.prototype.scrollIntoView = function () {};
dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

const data = await import(resolve(here, '../src/data.js'));
const N = await import(resolve(here, '../src/notifications.js'));
const T = await import(resolve(here, '../src/ticket-rules.js'));
const { dealMoveRefusal } = await import(resolve(here, '../src/deal-close.js'));
await import(resolve(here, '../src/deals.js'));
await wait(40);
const $ = (id) => document.getElementById(id);
const click = (el) => { assert.ok(el, 'elemento para hacer clic'); el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const setObj = (type, patch) => localStorage.setItem(`crm:settings:obj-${type}`, JSON.stringify(patch));

// ===== A1: asociación obligatoria =====
assert.equal(data.assocRequiredRefusal('deals', { name: 'x' }), '', 'apagado por defecto: sin asociaciones se permite');
setObj('deals', { assocReq: true });
setObj('tickets', { assocReq: true });
assert.match(data.assocRequiredRefusal('deals', { name: 'x' }), /al menos un contacto o una empresa/);
assert.match(data.assocRequiredRefusal('tickets', { name: 'x', assoc_contacts: [] }), /El ticket debe tener/);
assert.equal(data.assocRequiredRefusal('deals', { contactId: 7 }), '', 'con un contacto (clave simple) basta');
assert.equal(data.assocRequiredRefusal('deals', { assoc_companies: [3] }), '', 'con una empresa basta');
assert.match(data.assocRequiredRefusal('deals', { contactId: 7, assoc_contacts: [7] }, { kind: 'contacts', id: 7 }), /al menos/, 'quitar la única asociación se niega');
assert.equal(data.assocRequiredRefusal('deals', { contactId: 7, assoc_companies: [3] }, { kind: 'contacts', id: 7 }), '', 'queda la empresa');
assert.equal(data.assocRequiredRefusal('contacts', {}), '', 'solo negocios y tickets');
// el panel «Crear negocio»
const before = data.allDeals().length;
click(document.querySelector('.page-head__actions [data-action="create"]'));
await wait(30);
const form = $('cd-form');
form.elements.name.value = 'Negocio sin asociación (smoke)';
form.elements.name.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
click($('cd-create'));
form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
await wait(40);
assert.equal(data.allDeals().length, before, 'el panel no crea el negocio sin asociación');
assert.match($('cd-error').textContent, /al menos un contacto o una empresa/, 'el panel dice por qué');
setObj('deals', { assocReq: false });
form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
await wait(40);
assert.equal(data.allDeals().length, before + 1, 'con el ajuste apagado se crea como antes');
log('A1: el panel y «Desasociar» respetan «Exigir un contacto o una empresa asociados»');

// ===== A2: notificar al propietario =====
const other = data.OWNERS.find((o) => o !== N.ACTOR && o !== 'Sin asignar');
const deal = data.allDeals().find((d) => d.owner !== other);
const assignNotes = () => N.notifications().filter((n) => n.kind === 'assign' && n.href === N.recordHref('deals', deal.id)).length;
setObj('deals', { notifyOwner: false });
let n0 = assignNotes();
data.setField('deals', deal.id, 'owner', other);
assert.equal(assignNotes(), n0, 'apagado: no avisa al nuevo propietario');
data.setField('deals', deal.id, 'owner', N.ACTOR);
setObj('deals', {});
n0 = assignNotes();
data.setField('deals', deal.id, 'owner', other);
assert.equal(assignNotes(), n0 + 1, 'encendido (por defecto): avisa como antes');
log(`A2: «Notificar al propietario» apagado no avisa; encendido avisa a ${other}`);

// ===== A3 + B1: reglas de tickets en todos los caminos =====
const tdefs = data.ticketPipelineDefs();
const tp = tdefs[0];
const opens = tp.stages.filter((s) => s[2] !== 'closed');
const closed = tp.stages.find((s) => s[2] === 'closed');
assert.ok(opens.length > 1 && closed, 'el pipeline de tickets tiene dos estados abiertos y uno cerrado');
const tk = data.allTickets().find((t) => t.pipeline === tp.name);
data.setField('tickets', tk.id, 'status', opens[1][0]);
tp.rules = { noBack: true };
data.saveTicketPipelineDefs(tdefs);
assert.equal(data.pipelineHasRules('tickets', tp.name), true, 'el pipeline tiene reglas activas');
assert.throws(() => data.setField('tickets', tk.id, 'status', opens[0][0]), /retroceder/, 'setField aplica «no retroceder» (ficha, tabla, flujos)');
assert.throws(() => T.changeTicketStatus(data.findRecord('tickets', tk.id), opens[0][0]), /retroceder/, 'changeTicketStatus también');
assert.equal(data.findRecord('tickets', tk.id).status, opens[1][0], 'el ticket se queda donde estaba');
T.changeTicketStatus(data.findRecord('tickets', tk.id), closed[0]);
assert.equal(data.findRecord('tickets', tk.id).status, closed[0]);
T.changeTicketStatus(data.findRecord('tickets', tk.id), opens[0][0]);
assert.equal(data.findRecord('tickets', tk.id).status, opens[0][0], 'B1: un ticket cerrado se puede reabrir');
tp.rules = { lockClosed: true };
data.saveTicketPipelineDefs(tdefs);
data.setField('tickets', tk.id, 'status', closed[0]);
assert.throws(() => data.setField('tickets', tk.id, 'status', opens[0][0]), /cerrados/, '«Restringir el movimiento de tickets cerrados» sigue negando');
// propiedades exigidas por estado y la automatización también fuera del tablero
tp.rules = {};
tp.required = { [opens[1][0]]: ['Propietario del ticket'] };
tp.automation = { [opens[1][0]]: { notify: true } };
data.saveTicketPipelineDefs(tdefs);
data.setField('tickets', tk.id, 'status', opens[0][0]);
data.setField('tickets', tk.id, 'owner', 'Sin asignar');
assert.throws(() => T.changeTicketStatus(data.findRecord('tickets', tk.id), opens[1][0]), /Propietario del ticket/, 'propiedad exigida');
data.setField('tickets', tk.id, 'owner', other);
const bell = N.notifications().length;
const done = T.changeTicketStatus(data.findRecord('tickets', tk.id), opens[1][0]);
assert.equal(done.notified, true);
assert.equal(N.notifications().length, bell + 1, '«Enviar una notificación al propietario» llega a la campana');
assert.equal(N.notifications()[0].to, other);
tp.required = {}; tp.automation = {};
data.saveTicketPipelineDefs(tdefs);
log('A3: reglas, propiedades exigidas y automatización de tickets en cualquier camino; B1: reabrir un ticket cerrado');

// ===== B1 negocios =====
const ddefs = data.dealPipelineDefs();
const dp = ddefs[0];
const dOpen = dp.stages.filter((s) => !data.isClosedStage(s[0]));
dp.rules = { noBack: true };
data.saveDealPipelineDefs(ddefs);
assert.equal(dealMoveRefusal({ pipeline: dp.name, stage: 'won' }, dOpen[0][0]), null, 'un negocio ganado se puede reabrir');
assert.equal(dealMoveRefusal({ pipeline: dp.name, stage: 'lost' }, dOpen[0][0]), null, 'un negocio perdido se puede reabrir');
assert.match(dealMoveRefusal({ pipeline: dp.name, stage: dOpen[1][0] }, dOpen[0][0]), /retroceder/, 'entre etapas abiertas sigue negando');
const dk = data.allDeals().find((d) => d.pipeline === dp.name);
data.setField('deals', dk.id, 'stage', dOpen[1][0], { ruleChecked: true });
assert.throws(() => data.setField('deals', dk.id, 'stage', dOpen[0][0]), /retroceder/, 'flujos y otros caminos de setField aplican la regla');
assert.equal(data.pipelineHasRules('deals', dp.name), true);
dp.rules = {};
data.saveDealPipelineDefs(ddefs);
assert.equal(data.pipelineHasRules('deals', dp.name), false);
log('B1: reabrir negocios cerrados; «no retroceder» sigue entre etapas abiertas');

// ===== B2 dominio limpio =====
assert.equal(data.cleanCompanyDomain('https://WWW.Vidrios-Prueba.com/contacto?x=1'), 'vidrios-prueba.com');
assert.equal(data.cleanCompanyDomain('  '), '');
assert.equal(data.cleanCompanyDomain('no es dominio'), 'no es dominio', 'un texto que no es dominio se deja tal cual');
const co = data.addRecord('companies', { name: 'Vidrios Prueba Smoke', domain: 'HTTPS://www.Vidrios-Prueba.com/' });
assert.equal(data.findRecord('companies', co.id).domain, 'vidrios-prueba.com', 'al crear');
data.setField('companies', co.id, 'domain', 'http://Otra-Prueba.MX/inicio');
assert.equal(data.findRecord('companies', co.id).domain, 'otra-prueba.mx', 'al editar');
log('B2: el dominio de la empresa se guarda limpio al crear y al editar');

console.log('[manuales-reglas] OK');
process.exit(0);
