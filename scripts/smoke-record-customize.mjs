// DOM smoke test for the record customisation («Personalizar») of contacts and companies: the layout editor
// (remove / add / reorder cards, left column card, new tab, renamed section) saves and the record page applies
// it, intact after a reload; the editor's pencil on «Acerca de» and the record's «Personalizar propiedades»
// write the same card setting; the layouts, preview panel and card properties persist per user through the
// interface-settings store (Supabase user_settings when signed in) with a localStorage copy; reset clears both.
// Run: node scripts/smoke-record-customize.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { liveSmoke, requireColumns, requireTable, lit } from './smoke-live.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[record-customize]', ...a);
const fail = (msg) => { console.error(`[record-customize] FAIL: ${msg}`); process.exit(1); };

// ---- modo live (SMOKE_LIVE=1, docs/smoke-live.md): the «Acerca de» customisation stored per user in Supabase ----
await liveSmoke('record-customize', async ({ data, one, check, log, stamp, session, supabase }) => {
  await requireColumns('user_settings', ['user_id', 'scope', 'key', 'value']); // user_settings.sql (current version)
  await requireTable('account_settings');
  check(data.settingsLive(), 'la app arrancó con los ajustes en localStorage (fetchUserSettings falló: ¿user_settings sin scope?)');
  const KEY = 'crm:contacts:cardprops';
  const card = { title: `SMOKE Acerca de ${stamp}`, keys: ['email', 'phone', 'city'] };
  check(data.setSetting(KEY, card) === true, 'setSetting debe aceptar la escritura con la sesión viva');
  await data.dbIdle();
  let row = await one(`select scope, value->>'title' as title, jsonb_array_length(value->'keys') as n from public.user_settings where user_id = ${lit(session.uid)} and key = ${lit(KEY)}`);
  check(row && row.scope === 'user' && row.title === card.title && Number(row.n) === 3, `fila en user_settings con scope 'user' (${JSON.stringify(row)})`);
  log(`user_settings: ${KEY} scope=${row.scope} título «${row.title}» (${row.n} propiedades)`);
  const assocKey = 'crm:deals:assoccard:contacts';
  const assoc = { title: `SMOKE Contactos ${stamp}`, props: ['name', 'phone'], quick: false, sortKey: 'phone', sortDir: 1 };
  check(data.setSetting(assocKey, assoc) === true, 'guardar tarjeta de asociación con sesión viva');
  await data.dbIdle();
  const assocRow = await one(`select scope, value from public.user_settings where user_id = ${lit(session.uid)} and key = ${lit(assocKey)}`);
  check(assocRow?.scope === 'user' && Object.keys(assoc).every((k) => JSON.stringify(assocRow.value[k]) === JSON.stringify(assoc[k])), 'tarjeta de asociación completa en user_settings');
  // «Restablecer»: a null value deletes the row (value is NOT NULL), so the default comes back everywhere
  data.setSetting(assocKey, null);
  await data.dbIdle();
  const resetAssoc = await one(`select value from public.user_settings where user_id = ${lit(session.uid)} and key = ${lit(assocKey)}`);
  check(!resetAssoc, `restablecer la tarjeta de asociación elimina la fila remota (${JSON.stringify(resetAssoc)})`);
  check(data.getSetting(assocKey) === null && data.settingScope(assocKey) === null, 'y la app deja de verla');
  log('restablecer tarjeta de asociación → fila eliminada en user_settings');
  // the same for a record layout saved through src/layout-defaults.js
  const LD = await import('../src/layout-defaults.js');
  const layout = LD.loadLayout('contacts');
  layout.right = layout.right.filter((c) => c !== 'summary');
  LD.saveLayout('contacts', layout);
  await data.dbIdle();
  const layoutRow = await one(`select (value->'right') as r from public.user_settings where user_id = ${lit(session.uid)} and key = 'crm:contacts:layout'`);
  check(layoutRow && Array.isArray(layoutRow.r) && !layoutRow.r.includes('summary'), `diseño guardado en user_settings (${JSON.stringify(layoutRow)})`);
  LD.resetLayout('contacts');
  await data.dbIdle();
  const afterReset = await (await import('./smoke-live.mjs')).sql(`select key from public.user_settings where user_id = ${lit(session.uid)} and key in ('crm:contacts:layout', 'crm:contacts:layout-updated')`);
  check(Array.isArray(afterReset) && afterReset.length === 0, `restablecer el diseño elimina sus filas (${JSON.stringify(afterReset)})`);
  check(LD.loadLayout('contacts').right.includes('summary'), 'la app vuelve al diseño predeterminado');
  log('restablecer diseño → filas crm:contacts:layout y layout-updated eliminadas; diseño predeterminado de vuelta');
  // a second save updates the same row (unique user_id + key), it does not pile up
  data.setSetting(KEY, { ...card, keys: ['email'] });
  await data.dbIdle();
  const rows = await (await import('./smoke-live.mjs')).sql(`select count(*)::int as n, max(jsonb_array_length(value->'keys')) as keys from public.user_settings where user_id = ${lit(session.uid)} and key = ${lit(KEY)}`);
  check(rows[0].n === 1 && Number(rows[0].keys) === 1, `una sola fila por usuario y clave, actualizada (${JSON.stringify(rows[0])})`);
  log('segundo guardado → la misma fila, 1 propiedad');
  // Shared writes must persist for an active team member without an admin JWT.
  // Use an isolated key so this check cannot overwrite account-wide card preferences.
  const sharedKey = `crm:contacts:layout:SMOKE_${stamp}`;
  try {
    const { data: auth, error: authError } = await supabase.auth.getSession();
    check(!authError && auth.session, 'sesión autenticada disponible');
    const claims = JSON.parse(Buffer.from(auth.session.access_token.split('.')[1], 'base64url').toString());
    check(claims.sub === session.uid && claims.app_metadata?.role !== 'admin', 'la prueba exige un JWT propio sin rol admin');
    const member = await one(`select active from public.team_members where user_id = ${lit(session.uid)}`);
    check(member?.active === true, 'el usuario de prueba pertenece al equipo activo');
    check(data.setSetting(sharedKey, layout, { scope: 'global' }) === true, 'acepta diseño compartido');
    await data.dbIdle();
    const { data: visible, error: readError } = await supabase.from('account_settings').select('scope,value').eq('key', sharedKey).single();
    check(!readError && visible?.scope === 'account' && JSON.stringify(visible.value.right) === JSON.stringify(layout.right), 'la sesión sin JWT admin debe recuperar el diseño compartido desde Supabase');
    const shared = await one(`select value from public.account_settings where key = ${lit(sharedKey)}`);
    check(shared && JSON.stringify(shared.value.right) === JSON.stringify(layout.right), 'diseño compartido debe persistir en account_settings; un rechazo RLS no es esperado');
    data.setSetting(sharedKey, null, { scope: 'global' });
    await data.dbIdle();
    check(!await one(`select key from public.account_settings where key = ${lit(sharedKey)}`), 'el miembro puede eliminar el diseño compartido');
    log('account_settings: guardado y eliminación compartidos verificados');
  } finally {
    await (await import('./smoke-live.mjs')).sql(`delete from public.account_settings where key = ${lit(sharedKey)}`);
  }
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
const useDom = (html, url) => { const dom = new JSDOM(html, { url, pretendToBeVisual: true }); for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'FormData', 'URL', 'Blob', 'MutationObserver', 'customElements', 'Option']) globalThis[k] = dom.window[k]; dom.window.confirm = () => true; dom.window.HTMLElement.prototype.scrollIntoView = function () {}; dom.window.HTMLElement.prototype.scrollBy = function () {}; dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); return dom; };
const $ = (id) => document.getElementById(id);
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const EDITOR = '<!doctype html><body class="app app--editor"><div id="layout-root"></div></body>';
const RECORD = (type) => `<!doctype html><body class="app" data-type="${type}"><aside id="sidenav"></aside><header id="topbar"></header><main id="record-root"></main><div id="scrim"></div></body>`;
let n = 0;
const openEditor = async (type, id) => { useDom(EDITOR, `http://localhost/layout/?type=${type}&id=${id}`); await import(resolve(here, `../src/layout.js?n=${n++}`)); };
const openRecord = async (type, id) => { useDom(RECORD(type), `http://localhost/${type}/record/?id=${id}`); await import(resolve(here, `../src/record.js?n=${n++}`)); await wait(60); };
const data = await import(resolve(here, '../src/data.js'));
const LD = await import(resolve(here, '../src/layout-defaults.js'));

// Customise one object's record through the editor, then check the record page (now and after a reload).
async function customise(type, id) {
  await openEditor(type, id);
  const removed = q('[data-zone="right"] .lcard').dataset.card;
  click(q(`[data-lc="remove"][data-card="${removed}"]`));
  click(q('[data-lc="add"][data-zone="left"][data-card="collaborators"]'));
  const mid0 = q('.llist--section .lcard').dataset.card;
  click(q(`[data-lc="down"][data-card="${mid0}"]`));
  const right = qa('[data-zone="right"] .lcard').map((c) => c.dataset.card);
  click(q(`[data-lc="down"][data-card="${right[0]}"]`));
  click(q('[data-lc="rename-section"][data-section="0"]')); $('l-prompt').value = 'Resumen general'; click($('l-ok'));
  click(q('[data-lc="add-tab"]')); $('l-prompt').value = 'Ventas'; click($('l-ok'));
  if (!q('.ledit__status').classList.contains('tag--open') || q('[data-lc="save"]').disabled) fail(`${type}: editor marks the changes as unsaved`);
  click(q('[data-lc="save"]'));
  if (!q('.ledit__status').classList.contains('tag--done')) fail(`${type}: saved state`);
  const saved = LD.loadLayout(type);
  const expect = { right: saved.right, mid: saved.tabs[0].sections[0].cards, section: saved.tabs[0].sections[0].title };
  if (saved.right.includes(removed) || !saved.left.includes('collaborators') || expect.section !== 'Resumen general' || !saved.tabs.some((t) => t.label === 'Ventas') || expect.mid[1] !== mid0 || saved.right[1] !== right[0]) fail(`${type}: saved layout (${JSON.stringify({ right: saved.right, left: saved.left, mid: expect.mid })})`);
  const check = async (label) => {
    await openRecord(type, id);
    const rightNow = qa('#rec-right [data-lcard]').map((c) => c.dataset.lcard);
    const midNow = qa('[data-lcard][data-ltab="overview"][data-sect="0"]').map((c) => c.dataset.lcard);
    if (rightNow.join() !== expect.right.join()) fail(`${type} ${label}: right column order (${rightNow.join()} vs ${expect.right.join()})`);
    if (midNow.join() !== expect.mid.join()) fail(`${type} ${label}: middle order (${midNow.join()} vs ${expect.mid.join()})`);
    if (text(q('#overview-body .rsection')) !== 'Resumen general') fail(`${type} ${label}: renamed section`);
    if (!qa('.rtabs__tab').map(text).includes('Ventas')) fail(`${type} ${label}: new tab`);
    if (rightNow.includes(removed)) fail(`${type} ${label}: removed card still shown`);
    const collab = q('#rec-left-extra [data-lcard="collaborators"]');
    if (!collab || !/Colaboradores/.test(text(collab)) || !text(collab).includes(data.findRecord(type, id).owner)) fail(`${type} ${label}: «Colaboradores» card in the left column (${collab && text(collab)})`);
  };
  await check('after save');
  await check('after reload');
  log(`${type}: quitada «${removed}», «Colaboradores» a la izquierda, reordenadas la tarjeta derecha y la central, sección «Resumen general», pestaña «Ventas» → la ficha lo aplica y sigue intacto tras recargar`);
  return { removed };
}

await customise('contacts', 3);

// ---- «Acerca de»: the record's «Personalizar propiedades» and the editor's pencil share one setting ----
await openRecord('contacts', 3);
const rowsBefore = qa('#rec-props .props__row').map((r) => r.dataset.key);
if (!rowsBefore.includes('jobTitle')) fail('«Cargo» row shown by default');
click(q('[data-act="customize-props"]'));
await wait(10);
const cb = q('[data-cardkey="jobTitle"]');
if (!cb || !cb.checked) fail('card editor lists «Cargo» as selected');
cb.checked = false; cb.dispatchEvent(new window.Event('change', { bubbles: true }));
click(q('[data-confirm="card-save"]'));
await wait(10);
if (qa('#rec-props .props__row').map((r) => r.dataset.key).includes('jobTitle')) fail('«Cargo» removed from the card');
await openRecord('contacts', 3);
if (qa('#rec-props .props__row').map((r) => r.dataset.key).includes('jobTitle')) fail('card properties persist after a reload');
if (!LD.loadCardProps('contacts') || LD.loadCardProps('contacts').keys.includes('jobTitle')) fail('shared card setting');
await openEditor('contacts', 3);
click(q('[data-lc="edit"][data-card="about"]'));
const pick = q('#l-pp input[value="jobTitle"]');
if (!$('l-pp') || !pick || pick.checked) fail('editor pencil opens the card properties with «Cargo» unchecked');
pick.checked = true;
pick.dispatchEvent(new window.Event('change', { bubbles: true })); // the picker records ticks on change
click($('l-pp-ok'));
if (!LD.loadCardProps('contacts').keys.includes('jobTitle')) fail('pencil saves into the same card setting');
await openRecord('contacts', 3);
if (!qa('#rec-props .props__row').map((r) => r.dataset.key).includes('jobTitle')) fail('record shows «Cargo» again');
log('«Acerca de»: quitar «Cargo» desde la ficha persiste tras recargar; el lápiz del editor lo devuelve (mismo ajuste crm:contacts:cardprops)');

await customise('companies', 1);

// Association card: legacy local values, editor save, reload and reset.
const assocKey = 'crm:deals:assoccard:contacts';
mem[assocKey] = JSON.stringify({ title: 'Contactos anteriores', props: ['name', 'email', 'phone'], quick: true, sortKey: 'created', sortDir: -1 });
await openRecord('deals', 1);
const editAssoc = () => click(q('[data-act="acard-edit"][data-kind="contacts"]'));
editAssoc();
if ($('cd-name').value !== 'Contactos anteriores') fail('association card reads legacy localStorage');
$('cd-name').value = 'Contactos de ventas';
click(q('[data-cdremove="1"]'));
const quick = q('[data-cd="quick"]');
quick.checked = false; quick.dispatchEvent(new window.Event('change', { bubbles: true }));
click(q('[data-cdsort="phone"]'));
click(q('[data-cddir="1"]'));
click(q('[data-cd="save"]'));
const assocSaved = JSON.parse(mem[assocKey]);
if (assocSaved.title !== 'Contactos de ventas' || assocSaved.props.join() !== 'name,phone' || assocSaved.quick !== false || assocSaved.sortKey !== 'phone' || assocSaved.sortDir !== 1) fail('association card saves all options');
await openRecord('deals', 1);
if (!text(q('[data-toggle="assoc-contacts"]')).includes('Contactos de ventas')) fail('association card title after reload');
editAssoc();
if ($('cd-name').value !== assocSaved.title || qa('.cd-prop').map((el) => el.dataset.key).join() !== 'name,phone' || q('[data-cd="quick"]').checked) fail('association card options intact after reload');
click(q('[data-cd="reset"]'));
if (assocKey in mem || $('cd-name').value !== 'Contactos' || qa('.cd-prop').map((el) => el.dataset.key).join() !== 'name,email,phone') fail('association card reset restores defaults');
click(q('[data-cd="close"]'));
await openRecord('deals', 1);
editAssoc();
if ($('cd-name').value !== 'Contactos') fail('association reset persists after reload');
click(q('[data-cd="close"]'));
log('tarjeta de asociación: compatibilidad local, propiedades, título, filtro rápido y orden guardados; recarga y restablecimiento correctos');

// ---- per-user persistence through the settings store (what Supabase user_settings backs when signed in) ----
const remote = new Map();
LD.bindLayoutSettings({ live: () => true, get: (k) => (remote.has(k) ? remote.get(k) : null), set: (k, v, opts) => { remote.set(k, v); remote.set(`${k}#scope`, (opts && opts.scope) || 'user'); } });
const custom = LD.loadLayout('deals');
custom.right = custom.right.filter((c) => c !== 'summary');
custom.left = ['about', 'collaborators'];
LD.saveLayout('deals', custom);
if (!remote.get('crm:deals:layout') || remote.get('crm:deals:layout#scope') !== 'user' || !remote.get('crm:deals:layout-updated')) fail('layout written to the per-user settings store');
delete mem['crm:deals:layout']; delete mem['crm:deals:layout-updated'];
if (LD.loadLayout('deals').right.includes('summary') || !LD.loadLayout('deals').left.includes('collaborators')) fail('layout read back from the store when the local copy is gone');
await openRecord('deals', 1);
if (qa('#rec-right [data-lcard]').map((c) => c.dataset.lcard).includes('summary') || !q('#rec-left-extra [data-lcard="collaborators"]')) fail('the deal record follows the layout stored per user');
LD.saveCardProps('tickets', { title: 'Datos del ticket', keys: ['status', 'priority'] });
if (remote.get('crm:tickets:cardprops')?.keys.join() !== 'status,priority' || JSON.parse(mem['crm:tickets:cardprops']).title !== 'Datos del ticket') fail('card properties kept in both stores');
await openRecord('tickets', 1);
if (qa('#rec-props .props__row').map((r) => r.dataset.key).join() !== 'status,priority' || text($('about-title')) !== 'Datos del ticket') fail(`ticket card from the stored properties (${qa('#rec-props .props__row').map((r) => r.dataset.key).join()})`);
LD.savePreview('companies', null, { ...LD.defaultPreview('companies'), props: ['domain', 'owner'] });
if (remote.get('crm:companies:preview:default')?.props.join() !== 'domain,owner' || !LD.loadSavedPreview('companies')) fail('preview panel stored per user');
LD.resetLayout('deals');
if (remote.get('crm:deals:layout') !== null || 'crm:deals:layout' in mem || LD.loadLayout('deals').right.includes('summary') === false) fail('reset clears the store and the local copy');
LD.saveViewsList('deals', 'record', [{ name: 'Vista SACA', teams: ['SACA'] }]);
if (remote.get('crm:deals:recordviews#scope') !== 'global' || LD.loadViewsList('deals', 'record')[0].name !== 'Vista SACA') fail('team views list shared by the account');
log('ajustes por usuario: diseño, propiedades de la tarjeta y panel de vista previa pasan por el store (user_settings) con copia local; restablecer limpia ambos; las vistas de equipo son de la cuenta');
console.log('[record-customize] OK');
process.exit(0);
