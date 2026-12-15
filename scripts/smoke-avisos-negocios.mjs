// Prueba de los avisos automáticos de negocios y de «Contacto sin trabajar» (manuales Beereaders p.8 y p.19,
// 365 Multiservices p.7). Hecho por Orlando Genaro Flores (15-dic-2026).
// Run: node scripts/smoke-avisos-negocios.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[avisos-negocios]', ...a);
const fail = (msg) => { console.error(`[avisos-negocios] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/deals/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.location = dom.window.location;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Event = dom.window.Event;

const data = await import(resolve(here, '../src/data.js'));
const N = await import(resolve(here, '../src/notifications.js'));
const A = await import(resolve(here, '../src/deal-alerts.js'));
const DAY = 86400000;
const now = Date.now();
const iso = (days) => new Date(now + days * DAY).toISOString();
const base = { pipeline: data.dealPipelines()[0], stage: data.stagesFor(data.dealPipelines()[0])[0][0], owner: 'Ana Prueba', contactId: 1, companyId: 1 };
const kinds = (d) => A.alertsForDeal({ id: 900, name: 'Prueba', ...base, ...d }, now).map((a) => a.kind).sort().join(',');

// 1) Oportunidad sin actividad: cierra en ≤30 días, sin actividad en 15 días, nada programado.
if (kinds({ closeDate: iso(10), lastActivity: iso(-20) }) !== 'idle') fail(`sin actividad: ${kinds({ closeDate: iso(10), lastActivity: iso(-20) })}`);
if (kinds({ closeDate: iso(10), lastActivity: iso(-3) }) !== '') fail('con actividad reciente no avisa');
if (kinds({ closeDate: iso(45), lastActivity: iso(-20) }) !== '') fail('cierre a más de 30 días no avisa');
if (kinds({ closeDate: iso(10), lastActivity: '' }) !== 'idle') fail('sin ninguna actividad sí avisa');
log('oportunidad sin actividad: avisa a 10 días sin actividad en 20; no con actividad reciente ni cierre a 45 días');

// 2) Fecha de cierre atrasada (≥1 día) y no cerrado.
if (kinds({ closeDate: iso(-2), lastActivity: iso(-1) }) !== 'overdue') fail('cierre atrasado');
if (kinds({ closeDate: iso(0), lastActivity: iso(-1) }) !== '') fail('cierre hoy aún no está atrasado');
const closedStage = data.stagesFor(base.pipeline).find((s) => data.dealStageIsClosed(base.pipeline, s[0]));
if (!closedStage || kinds({ stage: closedStage[0], closeDate: iso(-30), contactId: 0, companyId: 0 }) !== '') fail('un negocio cerrado no avisa');
log('fecha de cierre atrasada: avisa a 2 días vencida; no hoy ni cerrado');

// 3) Sin contacto o sin empresa.
if (kinds({ closeDate: iso(90), contactId: 0 }) !== 'assoc') fail('sin contacto');
if (kinds({ closeDate: iso(90), companyId: 0 }) !== 'assoc') fail('sin empresa');
if (kinds({ closeDate: iso(90), companyId: 0, assoc_companies: [7] }) !== '') fail('empresa por asociación cuenta');
log('revisar contacto o empresa: avisa si falta cualquiera de los dos');

// 4) A la campana: solo negocios propios, una vez por situación, máximo 10 + resumen.
const deals = Array.from({ length: 13 }, (_, i) => ({ id: 1000 + i, name: `N${i}`, ...base, closeDate: iso(-3), lastActivity: iso(-1) }));
deals.push({ id: 2000, name: 'De otra persona', ...base, owner: 'Otra', closeDate: iso(-3) });
const before = N.notifications().length;
const sent = A.runDealAlerts({ owner: 'Ana Prueba', now, deals });
const mine = N.notifications().filter((n) => n.kind === 'deal-alert');
if (sent !== 10 || mine.length !== 11 || !mine.some((n) => /Tienes 3 avisos más/.test(n.title)) || mine.some((n) => n.title.includes('De otra persona'))) fail(`tope y resumen: enviados ${sent}, en campana ${mine.length}`);
if (!mine.every((n) => n.to === 'Ana Prueba') || !mine.find((n) => n.title.includes('«N0»')).href.startsWith('deals/record/?id=1000')) fail('destinatario y enlace al negocio');
const again = A.runDealAlerts({ owner: 'Ana Prueba', now, deals: deals.slice(0, 10) });
if (again !== 0) fail('el mismo aviso no se repite');
log(`campana: ${sent} avisos + resumen de 3 (antes ${before}); repetir no duplica`);
localStorage.setItem('crm:notif', JSON.stringify({ deal_alerts: false }));
if (A.runDealAlerts({ owner: 'Ana Prueba', now, deals: [{ id: 3000, name: 'X', ...base, closeDate: iso(-5) }] }) !== 0) fail('se pueden apagar (crm:notif.deal_alerts)');
localStorage.removeItem('crm:notif');

// 5) Contacto sin trabajar.
const U = data.contactIsUnworked;
if (!U({ owner: '' }) || !U({ owner: 'Sin asignar', notes_last_contacted: iso(-1) })) fail('sin propietario = sin trabajar');
if (U({ owner: 'Ana', created: iso(-30), notes_last_contacted: iso(-1) })) fail('con actividad después de crearse = trabajado');
if (!U({ owner: 'Ana', created: iso(-30), hubspot_owner_assigneddate: iso(-2), notes_last_contacted: iso(-5) })) fail('actividad anterior a la asignación = sin trabajar');
if (!U({ owner: 'Ana', created: iso(-30) })) fail('sin actividad = sin trabajar');
const c = data.allContacts().find((x) => x.owner && x.owner !== 'Sin asignar');
const other = data.OWNERS.find((o) => o !== c.owner && o !== 'Sin asignar');
data.setField('contacts', c.id, 'owner', other);
const after = data.allContacts().find((x) => x.id === c.id);
if (!after.hubspot_owner_assigneddate || Math.abs(Date.parse(after.hubspot_owner_assigneddate) - Date.now()) > 60000) fail('al cambiar el propietario se guarda la fecha de asignación');
if (after.hs_is_unworked !== 'Sí') fail(`recién asignado y sin actividad desde entonces = Sí (${after.hs_is_unworked})`);
if (!data.allContacts().every((x) => x.hs_is_unworked === 'Sí' || x.hs_is_unworked === 'No')) fail('todos los contactos tienen Sí/No calculado');
log('sin trabajar: sin propietario o sin actividad desde la asignación = Sí; cambiar propietario guarda la fecha');
console.log('[avisos-negocios] OK');
