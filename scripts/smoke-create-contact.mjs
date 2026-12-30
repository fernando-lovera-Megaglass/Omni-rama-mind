// DOM smoke test for the "Crear contacto" slide-over of the Contactos list: opens without leaving the page,
// fields in the original's order, Crear / Crear y agregar otro disabled until Nombre and Apellidos are
// filled, duplicate hints while typing (debounced), the e-mail duplicate warning on save, "Crear y agregar
// otro" keeps the panel open, Cancelar / Escape close, and the list refreshes. Run: node scripts/smoke-create-contact.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { liveSmoke, lit } from './smoke-live.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[create-contact]', ...a);
const fail = (msg) => { console.error(`[create-contact] FAIL: ${msg}`); process.exit(1); };

// ---- modo live (SMOKE_LIVE=1, docs/smoke-live.md): the contact the panel creates lands in Supabase ----
await liveSmoke('create-contact', async ({ data, one, check, log, stamp }) => {
  const email = `smoke.${stamp}@ejemplo.com`;
  // what the «Crear contacto» panel inserts (src/create-contact.js → addRecord)
  const c = data.addRecord('contacts', { name: `SMOKE Contacto ${stamp}`, first: 'SMOKE', last: `Contacto ${stamp}`, email, phone: '', owner: 'Fernando L.', lifecycle: 'Lead', status: 'new', source: 'Formulario', hs_buying_role: 'Influenciador', lastActivity: data.TODAY.toISOString() }, { origin: 'Creación manual' });
  await data.dbIdle();
  let row = await one(`select id, name, first, last, email, owner, created from public.contacts where lower(email) = ${lit(email)}`);
  check(row && row.name === c.name && row.first === 'SMOKE' && row.owner === 'Fernando L.', `la fila del contacto creado existe en contacts (${JSON.stringify(row)})`);
  log(`contacto «${row.name}» en la base (id ${row.id}, ${row.email})`);
  // the creation date is the real moment (user decision 27-nov-2026), not the sample anchor data.TODAY
  const age = Math.abs(Date.now() - new Date(row.created).getTime());
  check(row.created && age < 10 * 60000 && new Date(row.created).toDateString() !== data.TODAY.toDateString(), `created en la base es la fecha real (${row.created}, hace ${Math.round(age / 1000)} s), no el ancla ${data.TODAY.toISOString().slice(0, 10)}`);
  log(`created en la base: ${row.created} (hace ${Math.round(age / 1000)} s; ancla demo ${data.TODAY.toISOString().slice(0, 10)})`);
  data.setField('contacts', c.id, 'city', `SMOKE Ciudad ${stamp}`);
  await data.dbIdle();
  row = await one(`select city from public.contacts where lower(email) = ${lit(email)}`);
  check(row && row.city === `SMOKE Ciudad ${stamp}`, `editar una propiedad cambia la fila (${JSON.stringify(row)})`);
  log(`ciudad editada → «${row.city}» en la base`);
});
const mem = {};
const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main id="list-root"></main><div id="scrim"></div></body>', { url: 'http://localhost/contacts/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
globalThis.FormData = dom.window.FormData;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.location = dom.window.location;
globalThis.URL = dom.window.URL;
globalThis.Blob = dom.window.Blob;
dom.window.confirm = () => true;

const data = await import(resolve(here, '../src/data.js'));
const C = await import(resolve(here, '../src/contacts.js'));
const $ = (id) => document.getElementById(id);
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const type = (name, value) => { const el = $('cc-form').elements[name]; el.value = value; el.dispatchEvent(new dom.window.Event('input', { bubbles: true })); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const panel = () => $('cc-panel');
const total = () => Number($('total-pill').textContent.split(' ')[0]);
const dupsText = () => $('cc-dups').textContent.replace(/\s+/g, ' ').trim();

// 1) the header button opens the panel without navigating
const addBtn = document.querySelector('.page-head__actions [data-action="create"]');
log('add button:', addBtn?.textContent.trim(), '| is a menu?', Boolean(addBtn?.closest('.menu')), '| panel hidden before:', panel().getAttribute('aria-hidden'));
if (!addBtn || addBtn.closest('.menu')) fail('"Agregar contactos" must open the panel directly');
const before = total();
click(addBtn);
log('after click: open?', panel().classList.contains('is-open'), '| location:', location.pathname, '| title:', $('cc-title').textContent);
if (!panel().classList.contains('is-open') || location.pathname !== '/contacts/' || panel().getAttribute('aria-hidden') !== 'false') fail('panel should open in place');
// 2) fields in order, required marks, owner default
const names = [...$('cc-form').querySelectorAll('[name]')].map((e) => e.name);
log('fields:', names.join(', '));
// …followed by the custom properties marked "Mostrar en el formulario de creación" (the account's real ones)
if (names.join(',') !== 'email,first,last,jobTitle,company,owner,state,country,phone,mobilephone,hs_buying_role,asesor_de_ventas,nombre_del_proyecto,cell_phone') fail('field order');
const labelOf = (n) => $('cc-form').elements[n].closest('label').querySelector('span').textContent.trim();
log('labels:', ['email', 'first', 'last', 'owner', 'state', 'country', 'hs_buying_role'].map(labelOf).join(' | '), '| email type:', $('cc-form').elements.email.type);
if (labelOf('first') !== 'Nombre *' || labelOf('last') !== 'Apellidos *' || $('cc-form').elements.email.type !== 'email') fail('required marks / e-mail type');
log('owner options:', [...$('cc-form').elements.owner.options].map((o) => o.value).join(', '), '| default:', $('cc-form').elements.owner.value, '| roles:', [...$('cc-form').elements.hs_buying_role.options].map((o) => o.textContent).join(', '));
if ($('cc-form').elements.owner.value !== 'Fernando L.') fail('owner should default to the current user (first owner without session)');
if ([...$('cc-form').elements.hs_buying_role.options].map((o) => o.textContent).slice(1).join(',') !== 'Persona que toma la decisión,Influenciador,Usuario final,Otro') fail('buying roles');
// 3) buttons disabled until Nombre and Apellidos
log('buttons disabled at start:', $('cc-create').disabled, $('cc-create-another').disabled, '| hint:', dupsText());
if (!$('cc-create').disabled || !$('cc-create-another').disabled || dupsText() !== 'Comienza por escribir el nombre del Contacto, su correo o ambos.') fail('initial state');
type('first', 'Ana');
if (!$('cc-create').disabled) fail('still disabled with only Nombre');
type('last', 'Ruiz');
log('after Nombre+Apellidos: disabled?', $('cc-create').disabled, $('cc-create-another').disabled);
if ($('cc-create').disabled || $('cc-create-another').disabled) fail('buttons should enable');
// 4) duplicates while typing (debounced)
await wait(100);
if (!/Comienza por escribir/.test(dupsText())) fail('no search before the debounce');
await wait(300);
const items = [...document.querySelectorAll('#cc-dups li')];
log('duplicates for "Ana Ruiz":', items.length, '|', items.slice(0, 2).map((li) => li.textContent.replace(/\s+/g, ' ').trim()).join(' | '), '| link:', items[0]?.querySelector('a')?.getAttribute('href'));
if (!/Posibles duplicados/.test(dupsText()) || !items.length || items.length > 5 || !/record\/\?id=/.test(items[0].querySelector('a').getAttribute('href'))) fail('duplicate hints');
type('first', 'Zzyx');
type('last', 'Noexiste');
await wait(350);
log('no matches →', dupsText());
if (!/No se han encontrado/.test(dupsText())) fail('no-match message');
// 5) Crear y agregar otro: saves, clears, keeps the panel open
type('first', 'Prueba');
type('last', 'Panel');
type('email', 'prueba.panel@ejemplo.com');
type('hs_buying_role', 'Influenciador');
click($('cc-create-another'));
await wait(20);
const made = data.allContacts().find((c) => c.email === 'prueba.panel@ejemplo.com');
log('after "Crear y agregar otro": record', made && `${made.name} · ${made.owner} · ${made.hs_buying_role} · ${made.source}`, '| panel open?', panel().classList.contains('is-open'), '| first cleared?', $('cc-form').elements.first.value === '', '| toast:', $('toast')?.textContent, '| total:', total(), '(was', before + ')');
if (!made || made.name !== 'Prueba Panel' || made.owner !== 'Fernando L.' || made.hs_buying_role !== 'Influenciador' || !panel().classList.contains('is-open') || $('cc-form').elements.first.value !== '' || !$('cc-create').disabled || $('toast')?.firstChild?.textContent !== 'Contacto creado' || total() !== before + 1) fail('create and add another');
if ($('toast').querySelector('a')?.getAttribute('href') !== `../contacts/record/?id=${made.id}`) fail('creation action must open the saved record');
// 6) exact e-mail duplicate on save: warning with a link to the existing contact, nothing saved
type('first', 'Otra');
type('last', 'Persona');
type('email', 'Prueba.Panel@ejemplo.com');
$('cc-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
await wait(20);
log('duplicate e-mail →', dupsText().slice(0, 110), '| link:', $('cc-dups').querySelector('a')?.getAttribute('href'), '| total:', total());
if (!/Ya existe un contacto con ese correo/.test(dupsText()) || $('cc-dups').querySelector('a').getAttribute('href') !== `./record/?id=${made.id}` || total() !== before + 1 || !panel().classList.contains('is-open')) fail('e-mail duplicate warning');
click(document.querySelector('[data-cc="fix-email"]'));
type('email', 'otra.persona@ejemplo.com');
$('cc-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
await wait(20);
log('after Crear: panel open?', panel().classList.contains('is-open'), '| total:', total(), '| saved:', Boolean(data.allContacts().find((c) => c.email === 'otra.persona@ejemplo.com')));
if (panel().classList.contains('is-open') || total() !== before + 2) fail('Crear should save and close');
// 7) Cancelar and Escape close without saving
click(addBtn);
type('first', 'Nadie');
click(document.querySelector('#cc-panel .slideover__foot [data-cc="cancel"]'));
if (panel().classList.contains('is-open') || $('cc-form').elements.first.value) fail('Cancelar should close and clear');
click(addBtn);
document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
log('Escape closes:', !panel().classList.contains('is-open'), '| total unchanged:', total() === before + 2);
if (panel().classList.contains('is-open') || total() !== before + 2) fail('Escape should close');
// 8) the X button
click(addBtn);
click(document.querySelector('#cc-panel .slideover__close'));
if (panel().classList.contains('is-open')) fail('X should close');
// 9) Empresa (pedido del usuario, 29-dic-2026): the panel's company field autocompletes from the companies
// base; a pick links that company as primary, a free name creates it on save.
click(addBtn);
type('first', 'Vinculada');
type('last', 'Empresa');
type('email', 'empresa.vinculada@ejemplo.com');
type('company', 'Vidrios');
await wait(350);
const companyList = document.querySelector('.snipac.cc-company');
const companyItems = [...(companyList?.querySelectorAll('[data-company]') || [])];
log('company suggestions for «Vidrios»:', companyItems.map((b) => b.textContent.replace(/\s+/g, ' ').trim()).join(' | '));
if (!companyList || !companyItems.length || !/Vidrios Delta/.test(companyItems[0].textContent) || !/Crear «Vidrios» como empresa nueva/.test(companyList.textContent)) fail('company autocomplete list');
click(companyItems[0]);
const picked = $('cc-form').elements.company;
log('picked:', picked.value, '| id:', picked.dataset.companyId);
if (picked.value !== 'Vidrios Delta' || !picked.dataset.companyId || document.querySelector('.snipac.cc-company')) fail('company pick sets value and id and closes the list');
$('cc-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
await wait(20);
const linked = data.allContacts().find((c) => c.email === 'empresa.vinculada@ejemplo.com');
const delta = data.allCompanies().find((c) => c.name === 'Vidrios Delta');
log('linked contact:', linked && `${linked.name} → companyId ${linked.companyId} (${linked.company})`, '| primary:', data.contactCompanyLinks(linked || {}).map((l) => `${l.companyId}:${l.isPrimary}`).join(','));
if (!linked || Number(linked.companyId) !== Number(delta.id) || linked.company !== 'Vidrios Delta' || !data.contactCompanyLinks(linked).some((l) => Number(l.companyId) === Number(delta.id) && l.isPrimary)) fail('picked company must link as primary');
if (panel().classList.contains('is-open')) fail('Crear should close after saving with company');
// free-text company: created on save and linked as primary
click(addBtn);
type('first', 'Libre');
type('last', 'Empresa');
type('company', 'SMOKE Empresa Libre S.A.');
await wait(350);
const freeList = document.querySelector('.snipac.cc-company');
const freeBtn = [...(freeList?.querySelectorAll('[data-company]') || [])].find((b) => b.dataset.company === 'new');
if (!freeBtn || !/Ninguna empresa coincide/.test(freeList.textContent)) fail('free «create company» option');
click(freeBtn);
if ($('cc-form').elements.company.dataset.companyId) fail('free option clears the picked id');
$('cc-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
await wait(20);
const freeContact = data.allContacts().find((c) => c.name === 'Libre Empresa');
const freeCompany = data.allCompanies().find((c) => c.name === 'SMOKE Empresa Libre S.A.');
log('free company:', freeCompany && `${freeCompany.id} ${freeCompany.name}`, '| contact companyId:', freeContact?.companyId);
if (!freeCompany || !freeContact || Number(freeContact.companyId) !== Number(freeCompany.id) || !data.contactCompanyLinks(freeContact).some((l) => Number(l.companyId) === Number(freeCompany.id) && l.isPrimary)) fail('free-text company created and linked');
// The generic drawer remains a separate entry point with free-text Empresa principal.
const genericForm = $('create-form');
genericForm.elements.first.value = 'Manual';
genericForm.elements.last.value = 'Genérico';
genericForm.elements.company.value = 'Empresa genérica de prueba';
genericForm.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
await data.dbIdle();
await wait(20);
const generic = data.allContacts().find(c => c.name === 'Manual Genérico');
if (!generic?.companyId) fail('generic form must resolve free-text company');
const genericCompany = data.allCompanies().find(c => c.id === generic.companyId);
if (genericCompany?.name !== 'Empresa genérica de prueba' || !data.contactCompanyLinks(generic).some(l => l.companyId === generic.companyId && l.isPrimary)) fail('generic form primary company link');
log('generic form: contact', generic.id, '→ primary company', generic.companyId);
console.log('[create-contact] OK');
