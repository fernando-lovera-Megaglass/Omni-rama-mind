// Desasociar el contacto o la empresa principal persiste en la base y la interfaz no miente (tarea
// user-desasociar-principal-persiste, 2-dic-2026). Antes, «Desasociar» mandaba '' a una columna bigint
// (company_id / contact_id): PostgREST rechazaba el UPDATE, el error se perdía y la actividad y el toast decían que sí.
//
// Modo live (SMOKE_LIVE=1, docs/smoke-live.md): con un usuario SMOKE desechable crea una empresa, un contacto con esa
// empresa principal y un negocio con ese contacto y esa empresa (todo «SMOKE …», borrado al final); abre la ficha del
// contacto y pulsa «Desasociar» en la empresa → contacts.company_id queda NULL (SQL) y existe una sola actividad
// «Empresa desasociada»; abre la ficha del negocio y desasocia el contacto → deals.contact_id NULL + actividad; por
// último simula que la base rechaza el UPDATE del negocio (cliente parcheado) al desasociar la empresa → la base no
// cambia, no se escribe actividad, el registro vuelve a su empresa en memoria y en la tarjeta, y el toast muestra
// el error.
// Modo local (sin SMOKE_LIVE): la ficha de un contacto de demo en JSDOM: «Desasociar» quita la empresa, registra el
// evento y avisa, ahora tras la confirmación (asíncrona) de las escrituras.
// Run: node scripts/smoke-desasociar-principal.mjs  ·  SMOKE_LIVE=1 node scripts/smoke-desasociar-principal.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { liveSmoke, lit } from './smoke-live.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[desasociar]', ...a);
const fail = (msg) => { console.error(`[desasociar] FAIL: ${msg}`); process.exit(1); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const toastText = () => (document.getElementById('toast')?.textContent || '').trim();
const click = (el) => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const unlinkBtn = (kind, id) => document.querySelector(`[data-assoc-rm="${id}"][data-kind="${kind}"]`);

// Boots the record page of `type`/`id` in the current JSDOM: a fresh instance of src/record.js each time (query
// string), on a new #record-root (the previous page's listeners leave with its root); data.js stays the same module.
async function openRecord(type, id, tag) {
  document.getElementById('record-root')?.remove();
  const main = document.createElement('main');
  main.id = 'record-root';
  main.className = 'content content--record';
  document.body.appendChild(main);
  document.body.dataset.type = type;
  window.history.replaceState(null, '', `/${type}/record/?id=${id}`);
  window.HTMLElement.prototype.scrollIntoView = function () {};
  await import(`${pathToFileURL(resolve(here, '../src/record.js')).href}?${tag}`);
  await wait(80);
}
// The writes of a dissociation go through the queue; the event is queued only after they are confirmed.
const settle = async (data) => { await data.dbIdle(); await wait(150); await data.dbIdle(); await wait(50); };

// ---- modo live ----
await liveSmoke('desasociar', async ({ data, one, check, log, stamp, supabase }) => {
  window.confirm = () => true;
  const owner = 'Fernando L.';
  const company = data.addRecord('companies', { name: `SMOKE Empresa ${stamp}`, domain: `smoke-${stamp}.ejemplo.com`, owner });
  const contact = data.addRecord('contacts', { first: 'SMOKE', last: `Contacto ${stamp}`, name: `SMOKE Contacto ${stamp}`, email: `smoke.${stamp}@ejemplo.com`, owner, companyId: company.id, company: company.name });
  const def = data.dealPipelineDefs()[0];
  const stage = def.stages.find((s) => !data.isClosedStage(s[0]))[0];
  const deal = data.addRecord('deals', { name: `SMOKE Negocio ${stamp}`, amount: 1000, deal_currency_code: 'MXN', stage, pipeline: def.name, owner, contactId: contact.id, companyId: company.id, company: company.name });
  await data.dbIdle();
  let c = await one(`select company_id from public.contacts where id = ${Number(contact.id)}`);
  let d = await one(`select contact_id, company_id from public.deals where id = ${Number(deal.id)}`);
  check(c && Number(c.company_id) === Number(company.id) && d && Number(d.contact_id) === Number(contact.id) && Number(d.company_id) === Number(company.id), `las filas SMOKE existen con sus claves (${JSON.stringify({ c, d })})`);
  log(`empresa ${company.id}, contacto ${contact.id} (company_id ${c.company_id}), negocio ${deal.id} (contact_id ${d.contact_id}, company_id ${d.company_id})`);
  const removeEvents = async (type, id, targetId) => Number((await one(`select count(*)::int as n from public.activities where record_type = ${lit(type)} and record_id = ${Number(id)} and type = 'assoc' and extra->>'op' = 'remove' and extra->>'targetId' = ${lit(String(targetId))}`))?.n || 0);

  // (1) la ficha del contacto: «Desasociar» en la empresa principal
  await openRecord('contacts', contact.id, 'contacto');
  check(unlinkBtn('companies', company.id), 'la ficha del contacto muestra «Desasociar» en la tarjeta de la empresa principal');
  click(unlinkBtn('companies', company.id));
  await settle(data);
  c = await one(`select company_id, company from public.contacts where id = ${Number(contact.id)}`);
  check(c && c.company_id === null, `contacts.company_id queda NULL en la base (${JSON.stringify(c)})`);
  check((await removeEvents('contacts', contact.id, company.id)) === 1, 'una actividad «Empresa desasociada» escrita tras confirmar la base');
  check(/desasociada/i.test(toastText()), `el toast lo confirma (${JSON.stringify(toastText())})`);
  check(!unlinkBtn('companies', company.id), 'la empresa sale de la tarjeta');
  log(`contacto › Desasociar empresa principal: company_id NULL en la base, 1 actividad «Empresa desasociada», toast «${toastText()}»`);

  // (2) la ficha del negocio: «Desasociar» en el contacto
  await openRecord('deals', deal.id, 'negocio');
  check(unlinkBtn('contacts', contact.id), 'la ficha del negocio muestra «Desasociar» en la tarjeta del contacto');
  click(unlinkBtn('contacts', contact.id));
  await settle(data);
  d = await one(`select contact_id, company_id from public.deals where id = ${Number(deal.id)}`);
  check(d && d.contact_id === null && Number(d.company_id) === Number(company.id), `deals.contact_id queda NULL y la empresa sigue (${JSON.stringify(d)})`);
  check((await removeEvents('deals', deal.id, contact.id)) === 1, 'una actividad «Contacto desasociado» tras confirmar la base');
  check(/eliminada|desasociado/i.test(toastText()), `el toast lo confirma (${JSON.stringify(toastText())})`);
  log(`negocio › Desasociar contacto: contact_id NULL en la base, 1 actividad, toast «${toastText()}»`);

  // (3) la base rechaza el cambio (cliente parcheado: todo UPDATE de deals devuelve error) al desasociar la empresa
  const origFrom = supabase.from.bind(supabase);
  supabase.from = (table) => {
    const b = origFrom(table);
    if (table === 'deals') {
      const update = b.update.bind(b);
      b.update = (...args) => { const q = update(...args); q.then = (res, rej) => Promise.resolve({ data: null, error: { message: 'SMOKE: rechazo simulado de PostgREST' } }).then(res, rej); return q; };
    }
    return b;
  };
  try {
    check(unlinkBtn('companies', company.id), 'la ficha del negocio muestra «Desasociar» en la tarjeta de la empresa');
    click(unlinkBtn('companies', company.id));
    await settle(data);
  } finally {
    supabase.from = origFrom;
  }
  d = await one(`select company_id from public.deals where id = ${Number(deal.id)}`);
  check(d && Number(d.company_id) === Number(company.id), `la base sigue con la empresa: el UPDATE fue rechazado (${JSON.stringify(d)})`);
  check((await removeEvents('deals', deal.id, company.id)) === 0, 'ninguna actividad «Empresa desasociada» cuando la base rechaza');
  const mem = data.findRecord('deals', deal.id);
  check(Number(mem.companyId) === Number(company.id), `el registro en memoria vuelve a su empresa (companyId = ${JSON.stringify(mem.companyId)})`);
  check(unlinkBtn('companies', company.id), 'la tarjeta vuelve a mostrar la empresa');
  check(/No se pudo guardar en la base de datos/.test(toastText()), `el error llega al usuario (${JSON.stringify(toastText())})`);
  log(`negocio › Desasociar empresa con la base rechazando: company_id intacto, 0 actividades, registro y tarjeta restaurados, toast «${toastText()}»`);
});

// ---- modo local (JSDOM, datos de demo) ----
const mem = {};
const dom = new JSDOM('<!doctype html><body class="app" data-type="contacts"><aside id="sidenav"></aside><header id="topbar"></header><main id="record-root" class="content content--record"></main><div id="scrim"></div></body>', { url: 'http://localhost/contacts/record/?id=3' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
for (const k of ['FormData', 'HTMLElement', 'location', 'history', 'URL', 'Blob', 'Event', 'CustomEvent', 'MouseEvent']) globalThis[k] = dom.window[k];
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
dom.window.confirm = () => true;
dom.window.HTMLElement.prototype.scrollIntoView = function () {};

const data = await import(resolve(here, '../src/data.js'));
const contact = data.findRecord('contacts', 3);
if (!contact || !contact.companyId) fail('el contacto de demo 3 debe tener empresa principal');
const companyId = Number(contact.companyId);
await import(resolve(here, '../src/record.js'));
await wait(50);
const btn = unlinkBtn('companies', companyId);
if (!btn) fail('la ficha muestra «Desasociar» en la tarjeta de la empresa principal');
const eventsBefore = data.activitiesFor('contacts', 3).filter((a) => a.type === 'assoc' && a.extra?.op === 'remove').length;
click(btn);
if (data.findRecord('contacts', 3).companyId !== '') fail('la empresa se quita del registro al instante (caché optimista)');
await wait(60);
const events = data.activitiesFor('contacts', 3).filter((a) => a.type === 'assoc' && a.extra?.op === 'remove' && Number(a.extra.targetId) === companyId);
if (events.length !== eventsBefore + 1) fail(`una actividad «Empresa desasociada» tras confirmarse la escritura (hay ${events.length})`);
if (!/desasociada/i.test(toastText())) fail(`toast de confirmación (${JSON.stringify(toastText())})`);
if (unlinkBtn('companies', companyId)) fail('la empresa sale de la tarjeta');
log(`local: Desasociar empresa principal del contacto 3 → companyId '', 1 actividad «${events[0].text}», toast «${toastText()}»`);
console.log('[desasociar] OK');
process.exit(0);
