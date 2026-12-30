import assert from 'node:assert/strict';
// DOM smoke test for the settings page.
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const mem = {};
const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main id="settings-root"></main><div id="scrim"></div></body>', { url: 'http://localhost/settings/#data-properties' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
Object.defineProperty(globalThis.localStorage, 'length', { get: () => Object.keys(mem).length });
globalThis.localStorage.key = (i) => Object.keys(mem)[i];
globalThis.location = dom.window.location;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.FormData = dom.window.FormData;
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
dom.window.confirm = () => true;

await import(resolve(here, '../src/settings.js'));
const $ = (s) => document.getElementById(s);
const click = (el) => el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
const log = (...a) => console.log('[settings]', ...a);

log('nav groups:', document.querySelectorAll('.snav__group').length, '| items:', document.querySelectorAll('.snav__item').length, '| parents:', document.querySelectorAll('.snav__parent').length, '| active:', document.querySelector('.snav__item.is-active').textContent, '| rows:', document.querySelectorAll('.spane tbody tr').length);
// Both navigation and deep links must show the unavailable state without fake actions.
for (const section of ['org-accounts', 'org-copy', 'int-api', 'int-private', 'int-webhooks',
  'account-marketplace', 'track-domains', 'ct-domains', 'account-payments', 'tools-payments',
  'account-billing', 'obj-custom',
  'obj-custom:index', 'data-sync', 'mk-ads', 'mk-social', 'sv-kb']) {
  location.hash = `#${section}`;
  window.dispatchEvent(new dom.window.Event('hashchange'));
  const pane = document.querySelector('.settings-construction');
  assert.ok(pane, `${section}: construction page`);
  assert.ok(pane.querySelector('img[src="../en-construccion.png"]'));
  assert.ok(pane.querySelector('.settings-construction__brand'));
  assert.equal(pane.querySelectorAll('button, input, form').length, 0, `${section}: no simulated actions`);
  assert.equal(document.querySelector('[data-act="toast"]'), null);
}
// Productos dejó de estar en construcción (biblioteca de productos, 16-dic-2026, Orlando Genaro Flores):
// las dos entradas muestran el catálogo y el formulario «Nuevo producto».
for (const section of ['sl-products', 'obj-products']) {
  location.hash = `#${section}`;
  window.dispatchEvent(new dom.window.Event('hashchange'));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(document.querySelector('.settings-construction'), null, `${section}: ya no está en construcción`);
  assert.ok(document.querySelector('form[data-save="product"]'), `${section}: formulario de productos`);
}
// General page tabs
location.hash = '#prefs-general';
window.dispatchEvent(new dom.window.Event('hashchange'));
log('general tabs:', [...document.querySelectorAll('.gtabs button')].map((b) => b.textContent).join(' | '), '| fields:', document.querySelectorAll('.gform .gfield').length);
document.getElementById('pf-region').value = 'España';
document.getElementById('pf-region').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('format sample:', document.getElementById('pf-sample').textContent);
const pf = document.querySelector('form[data-save="profile"]');
pf.querySelector('[name="first"]').value = 'Fer';
pf.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('profile saved:', JSON.parse(mem['crm:profile']).first, JSON.parse(mem['crm:profile']).region);
click(document.querySelector('[data-general-tab="calendario"]'));
log('calendario tab:', document.querySelector('.spane h2').textContent, '| has time inputs:', document.querySelectorAll('input[type="time"]').length);
// every pane renders
let rendered = 0;
for (const a of [...document.querySelectorAll('.snav__item[href^="#"]')].map((x) => x.getAttribute('href').slice(1))) {
  location.hash = `#${a}`;
  window.dispatchEvent(new dom.window.Event('hashchange'));
  if (document.querySelector('.spane h2')) rendered += 1;
}
log('panes rendered:', rendered);
// Unavailable integrations must not create pretend subscriptions.
location.hash = '#int-webhooks';
window.dispatchEvent(new dom.window.Event('hashchange'));
assert.ok(document.querySelector('.settings-construction'));
assert.equal(document.querySelector('[data-act="new-webhook"]'), null);
location.hash = '#data-properties';
window.dispatchEvent(new dom.window.Event('hashchange'));
// create a custom property
click(document.querySelector('[data-act="new-prop"]'));
const form = $('prop-form');
form.querySelector('[name="label"]').value = 'Tipo de vidrio';
form.querySelector('[name="kind"]').value = 'enum';
form.querySelector('[name="kind"]').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
form.querySelector('[name="options"]').value = 'Templado\nLaminado\nDoble';
click($('prop-save'));
log('custom props stored:', JSON.parse(mem['crm:customprops:contacts']).map((p) => `${p.label}:${p.kind}:${(p.options || []).length}`).join(','));
$('props-q').value = 'vidrio';
$('props-q').dispatchEvent(new dom.window.Event('input', { bubbles: true }));
log('search vidrio rows:', [...document.querySelectorAll('.proptable tbody tr td:nth-child(2) .olink')].map((t) => t.textContent).join(' | '));
$('props-q').value = '';
$('props-q').dispatchEvent(new dom.window.Event('input', { bubbles: true }));
// properties page layout: object card, tabs, chips, paging, sorting, companies catalogue
const osel2 = document.querySelector('[data-props-object]');
osel2.value = 'companies';
osel2.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('companies props tabs:', [...document.querySelectorAll('.otabs__tabs button')].map((b) => b.textContent).join(' | '), '| link:', document.querySelector('.objsel__link').textContent, '| chips:', document.querySelectorAll('.pchips .qchip').length);
log('page rows:', document.querySelectorAll('.proptable tbody tr').length, '| headers:', [...document.querySelectorAll('.proptable thead th')].map((t) => t.textContent.trim()).filter(Boolean).join(' | '), '| pages:', document.querySelectorAll('[data-pager="props"] .pager__num').length);
click(document.querySelector('[data-pager="props"] [data-pagination-page="2"]'));
log('page 2 active:', document.querySelector('[data-pager="props"] .pager__num.is-active').textContent, '| first:', document.querySelector('.proptable tbody .olink').textContent);
click(document.querySelector('[data-props-sort="used"]'));
click(document.querySelector('[data-props-sort="used"]'));
log('sorted by usage desc first:', document.querySelector('.proptable tbody .olink').textContent, '| used:', document.querySelector('.proptable tbody tr td:nth-child(5)').textContent.trim());
click(document.querySelector('[data-props-set="user"][data-value="system"]'));
click(document.querySelector('[data-pager="props"] [data-pagination-size="50"]'));
log('50 per page rows:', document.querySelectorAll('.proptable tbody tr').length);
click(document.querySelector('[data-props-tab="groups"]'));
log('groups tab rows:', document.querySelectorAll('.spane tbody tr').length);
click(document.querySelector('[data-props-tab="archived"]'));
log('archived tab:', document.querySelector('.obody h3').textContent);
click(document.querySelector('[data-props-tab="list"]'));
osel2.value = 'contacts';
document.querySelector('[data-props-object]').value = 'contacts';
document.querySelector('[data-props-object]').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
click(document.querySelector('[data-props-set="user"][data-value=""]'));
// catalog picks it up
const props = await import(resolve(here, '../src/properties.js'));
log('catalog has custom:', props.propertyList('contacts').some((p) => p.label === 'Tipo de vidrio'), '| group:', props.propertyGroups('contacts').slice(-1)[0].title);
// users & teams
location.hash = '#account-users';
window.dispatchEvent(new dom.window.Event('hashchange'));
log('users tabs:', [...document.querySelectorAll('[data-utab]')].map((b) => b.textContent).join(' | '), '| invite form:', Boolean(document.getElementById('invite-form')), '| sample users table gone:', !document.querySelector('.utable'));
assert.ok(document.querySelector('.utable'));
assert.ok(document.querySelector('[data-usort="lastActive"]').textContent.includes('Último acceso'));
// «Último acceso» is found by its header: the columns changed on 29-dic-2026 (Correo, Equipo predeterminado, Equipos adicionales…).
const lastCol = [...document.querySelectorAll('.utable thead th')].findIndex((th) => th.textContent.includes('Último acceso'));
assert.ok(lastCol > 0);
assert.ok([...document.querySelectorAll('.utable tbody tr')].every((r) => r.cells[lastCol].textContent === '--'));
click(document.querySelector('[data-uact="edit"]'));
assert.ok(document.querySelector('#s-modal.user-detail.is-open'));
click(document.querySelector('[data-detail-tab="Preferences"]'));
let detail = document.getElementById('user-detail-form');
detail.elements.lang.value = 'Francés';
detail.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
assert.equal(document.getElementById('user-detail-form').elements.lang.value, 'Francés');
click(document.querySelector('#s-modal [data-close]'));
click(document.querySelector('[data-uset="status"][data-value="Desactivado"]'));
assert.ok(document.querySelector('.utable tbody').textContent.includes('No hay usuarios'));
click(document.querySelector('[data-act="users-clear"]'));
click(document.querySelector('[data-utab="invitations"]'));
await new Promise((r) => setTimeout(r, 20));
// invitations (local mode: saved in this browser, no e-mail is sent)
const inviteForm = document.getElementById('invite-form');
inviteForm.elements.email.value = 'carlos.perez@megaglass.us';
inviteForm.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
await new Promise((r) => setTimeout(r, 20));
log('invitation saved:', JSON.parse(mem['crm:invitations'] || '[]').map((i) => i.email).join(','), '| rows:', document.querySelectorAll('.obody tbody tr').length, '| status:', document.querySelector('.obody tbody tr .tag')?.textContent);
click(document.querySelector('[data-invite-rm="carlos.perez@megaglass.us"]'));
await new Promise((r) => setTimeout(r, 20));
log('after revoke:', JSON.parse(mem['crm:invitations'] || '[]').length, 'invitations');
// seats tab
click(document.querySelector('[data-utab="seats"]'));
log('seat cards:', [...document.querySelectorAll('.seat__head strong')].map((s) => s.textContent).join(' | '), '| first usage:', document.querySelector('.seat__head .muted').textContent);
const seatSel = document.querySelector('[data-user-seat="1"]');
seatSel.value = 'view'; seatSel.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('seat changed:', JSON.parse(mem['crm:users'])[1].seat, '| log entries:', JSON.parse(mem['crm:seatlog']).length);
// teams tab with hierarchy
click(document.querySelector('[data-utab="teams"]'));
log('teams rows:', document.querySelectorAll('.utable tbody tr').length, '| headers:', [...document.querySelectorAll('.utable thead th')].map((t) => t.textContent.trim()).filter(Boolean).join(' | '));
click(document.querySelector('[data-act="new-team"]'));
const tf = document.getElementById('t-form');
tf.elements.name.value = 'Instaladores'; tf.elements.parent.value = 'SACA';
tf.querySelector('input[name="m"]').checked = true;
tf.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('teams stored:', JSON.parse(mem['crm:teams']).map((t) => t.name).join(','), '| child row:', Boolean([...document.querySelectorAll('.tindent')].find((s) => s.textContent.includes('↳'))), '| member moved:', JSON.parse(mem['crm:users'])[0].team);
// presets tab
click(document.querySelector('[data-utab="presets"]'));
log('presets rows:', document.querySelectorAll('.utable tbody tr').length, '| first:', document.querySelector('.utable tbody .olink').textContent);
click(document.querySelector('[data-act="new-preset"]'));
const pf2 = document.getElementById('ps-form');
pf2.elements.name.value = 'Equipo de instalación'; pf2.elements.home.value = 'Tareas'; pf2.querySelector('input[name="t"]').checked = true;
pf2.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('preset created:', JSON.parse(mem['crm:presets']).slice(-1)[0].name, '| home:', JSON.parse(mem['crm:presets']).slice(-1)[0].home, '| teams:', JSON.parse(mem['crm:presets']).slice(-1)[0].teams.join(','), '| rows:', document.querySelectorAll('.utable tbody tr').length);
click(document.querySelector('[data-preset-clone="0"]'));
log('preset cloned:', JSON.parse(mem['crm:presets']).length);
click(document.querySelector('[data-utab="users"]'));
// pipelines
location.hash = '#obj-deals';
window.dispatchEvent(new dom.window.Event('hashchange'));
log('objects page:', document.querySelector('.spane h2').textContent, '| object:', document.querySelector('[data-objects-object]').value, '| tabs:', [...document.querySelectorAll('.otabs__tabs button')].map((b) => b.textContent).join(' | '), '| ext:', document.querySelector('.otabs__ext').textContent);
log('config sections:', [...document.querySelectorAll('.obody h3')].map((h) => h.textContent).join(' | '), '| amount select:', document.querySelector('[data-objsetting="amountMode"]').value);
click(document.querySelector('[data-objsetting="closeMode"][value="days"]'));
log('close mode days:', JSON.parse(mem['crm:settings:obj-deals']).closeMode, '| period select disabled:', document.querySelector('[data-objsetting="closePeriod"]').disabled);
click(document.querySelector('[data-objects-tab="record"]'));
log('record tab rows:', document.querySelectorAll('.rvtable tbody tr').length, '| headers:', [...document.querySelectorAll('.rvtable thead th')].map((t) => t.textContent.trim()).filter(Boolean).join(' | '), '| first:', document.querySelector('.rvtable tbody tr').textContent.replace(/\s+/g, ' ').trim().slice(0, 90));
log('team chips:', [...document.querySelectorAll('.rvchip')].map((c) => c.textContent).join(' | '));
log('create button opens editor:', document.getElementById('rv-new').getAttribute('href'));
// simulate a view saved by the editor
mem['crm:deals:recordviews'] = JSON.stringify([...JSON.parse(mem['crm:deals:recordviews'] || 'null') || [{ name: 'Ventas Extranjero', teams: ['Ventas en el Extranjero'], updated: new Date().toISOString(), by: '' }, { name: 'Vista de Acristala', teams: ['Acristala'], updated: new Date().toISOString(), by: '' }, { name: 'Proyectos+ 100', teams: ['Proyectos'], updated: new Date().toISOString(), by: '' }], { name: 'Vista SACA', teams: ['SACA'], updated: new Date().toISOString(), by: 'Fernando Lovera Colin' }]);
window.dispatchEvent(new dom.window.Event('hashchange'));
click(document.querySelector('[data-objects-tab="record"]'));
log('view created:', JSON.parse(mem['crm:deals:recordviews']).slice(-1)[0].name, '| rows:', document.querySelectorAll('.rvtable tbody tr').length);
$('rv-q').value = 'saca';
$('rv-q').dispatchEvent(new dom.window.Event('input', { bubbles: true }));
log('search saca views:', [...document.querySelectorAll('.rvtable tbody .olink')].map((a) => a.textContent).join(' | '));
$('rv-q').value = '';
$('rv-q').dispatchEvent(new dom.window.Event('input', { bubbles: true }));
click(document.querySelector('[data-rv-clone="0"]'));
log('cloned:', JSON.parse(mem['crm:deals:recordviews']).slice(-1)[0].name);
click(document.querySelector('[data-rv-rm="4"]'));
log('after delete:', JSON.parse(mem['crm:deals:recordviews']).length);
click(document.querySelector('[data-objects-tab="preview"]'));
log('preview tab rows:', document.querySelectorAll('.rvtable tbody tr').length, '| create href:', document.getElementById('rv-new').getAttribute('href'), '| default link:', document.querySelector('.rvtable tbody .olink').getAttribute('href'), '| desc:', document.querySelector('.odesc').textContent.slice(0, 50));
click(document.querySelector('[data-objects-tab="index"]'));
log('index links:', [...document.querySelectorAll('.ixlink .olink')].map((a) => `${a.textContent} → ${a.getAttribute('href')}`).join(' | '), '| metrics switch:', Boolean(document.querySelector('[data-setting="obj-deals"][data-key="showMetrics"]')), '| desc:', document.querySelector('.odesc').textContent);
log('index rows:', [...document.querySelectorAll('.ixrow > div > strong')].map((s) => s.textContent).join(' | '), '| buttons:', [...document.querySelectorAll('.ixrow .btn')].map((b) => b.textContent).join(' | '), '| links:', document.querySelectorAll('.ixlinks li').length);
click(document.querySelector('[data-act="ix-board"]'));
const addBoxes = [...document.querySelectorAll('[data-ix-add]')];
addBoxes[0].checked = true; addBoxes[0].dispatchEvent(new dom.window.Event('change', { bubbles: true }));
const addBoxes2 = [...document.querySelectorAll('[data-ix-add]')];
addBoxes2[0].checked = true; addBoxes2[0].dispatchEvent(new dom.window.Event('change', { bubbles: true }));
click(document.querySelector('[data-ix-move="1"]'));
click(document.getElementById('ix-save'));
log('boardcard saved:', JSON.parse(mem['crm:deals:boardcard']).join(','), '| now text:', document.querySelectorAll('.ixrow__now')[2].textContent.trim().slice(0, 60));
click(document.querySelector('[data-act="ix-columns"]'));
log('columns picker selected:', document.querySelectorAll('.ixpick__sel li').length, '| first:', document.querySelector('.ixpick__name').textContent);
click(document.querySelector('[data-ix-rm]'));
click(document.getElementById('ix-save'));
log('default columns saved:', JSON.parse(mem['crm:deals:defaultcolumns']).join(','));
click(document.querySelector('[data-act="ix-filters"]'));
click(document.getElementById('ix-reset'));
log('filters reset:', JSON.parse(mem['crm:deals:quickfilters']).includes('owner'));
// switch object through the selector
const osel = document.querySelector('[data-objects-object]');
osel.value = 'contacts';
osel.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('switched to contacts:', document.querySelector('.odesc').textContent.slice(0, 40), '| has pipelines tab:', Boolean(document.querySelector('[data-objects-tab="pipelines"]')));
// lifecycle stages tab (contacts)
click(document.querySelector('[data-objects-tab="lifecycle"]'));
log('lifecycle: banner:', Boolean(document.querySelector('.lcbanner')), '| title:', document.querySelector('.obody h3').textContent, '| colours:', document.querySelectorAll('[data-lc-color]').length, '| subtabs:', [...document.querySelectorAll('.lcpanel .ptabs--sub button')].map((b) => b.textContent).join(' | '));
log('lifecycle table:', [...document.querySelectorAll('.ptable--lc thead th')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()).join(' | '));
log('stages:', [...document.querySelectorAll('[data-lc-label]')].map((i) => i.value).join(', '), '| ids:', [...document.querySelectorAll('.ptable--lc tbody tr td:nth-child(7)')].map((t) => t.textContent).slice(0, 3).join(','), '| calc switches:', document.querySelectorAll('[data-lc-calc]:checked').length);
document.querySelector('[data-lc-label="subscriber"]').value = 'Subscriber';
document.querySelector('form[data-save="lifecycle"]').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('renamed saved:', JSON.parse(mem['crm:lifecycle']).stages[0][1]);
click(document.querySelector('[data-act="lc-stage-add"]'));
log('stages after add:', JSON.parse(mem['crm:lifecycle']).stages.length, '| last before other:', JSON.parse(mem['crm:lifecycle']).stages.slice(-2)[0][1]);
click(document.querySelector('[data-lc-color="badge"]'));
log('lifecycle colour:', JSON.parse(mem['crm:lifecycle']).color);
click(document.querySelector('[data-logic-edit="lead"][data-logic-lifecycle]'));
log('lifecycle logic editor:', Boolean(document.querySelector('.logic')), '| cond:', document.querySelector('.lcond').textContent.replace(/\s+/g, ' ').trim(), '| preview label:', document.querySelector('.logic__right .gfield > span').textContent);
click(document.querySelector('[data-logic-prop-add]'));
document.querySelector('[data-prop-pick]').value = document.querySelector('[data-prop-pick] option').value;
click(document.querySelector('[data-logic-prop-apply]'));
click(document.querySelector('[data-logic-save]'));
log('lifecycle logic saved:', Object.keys(JSON.parse(mem['crm:lifecycle']).logic).join(','), '| cell:', document.querySelector('[data-logic-edit="lead"]').textContent);
click(document.querySelector('[data-lc-sub="rules"]'));
const lcRule = document.querySelector('[data-lc-rule="noBack"]');
lcRule.checked = true; lcRule.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('lifecycle rules:', document.querySelectorAll('[data-lc-rule]').length, '| noBack:', JSON.parse(mem['crm:lifecycle']).rules.noBack, '| required rows:', document.querySelectorAll('.lcpanel tbody tr').length);
click(document.querySelector('[data-lc-sub="automate"]'));
log('lifecycle automate:', document.querySelectorAll('[data-lc-sync]').length, 'sync |', document.querySelectorAll('.pauto').length, 'stage cards');
click(document.querySelector('[data-lc-sub="configure"]'));
delete mem['crm:lifecycle'];
location.hash = '#obj-deals:pipelines';
window.dispatchEvent(new dom.window.Event('hashchange'));
log('deep link pipelines tab active:', document.querySelector('.otabs__tabs button.is-active').textContent);
log('pipelines overview rows:', document.querySelectorAll('.ptable tbody tr').length, '| subtabs:', [...document.querySelectorAll('.ptabs button')].map((b) => b.textContent).join(' | '), '| colour:', document.querySelector('.pcolor.is-active').textContent.trim(), '| calc:', document.querySelector('.pcalc').textContent);
log('first row:', document.querySelector('.ptable tbody tr').textContent.replace(/\s+/g, ' ').trim().slice(0, 120));
// drag a pipeline row with its handle to reorder
{
  const dt = { effectAllowed: '', setData() {}, getData() { return ''; } };
  const ev = (type, target, extra = {}) => { const e = new dom.window.MouseEvent(type, { bubbles: true, cancelable: true, ...extra }); Object.defineProperty(e, 'dataTransfer', { value: dt }); target.dispatchEvent(e); };
  const rows = () => [...document.querySelectorAll('[data-dnd="pipes"] tr')].map((r) => r.querySelector('[data-pipe-edit]').textContent);
  const before = rows();
  const src = document.querySelector('[data-dnd="pipes"] tr[data-row="2"]');
  ev('mousedown', src.querySelector('.phandle'));
  ev('dragstart', src);
  const dst = document.querySelector('[data-dnd="pipes"] tr[data-row="0"]');
  ev('dragover', dst);
  ev('drop', dst);
  const after = rows();
  log('dnd pipelines:', before.slice(0, 3).join(' > '), '→', after.slice(0, 3).join(' > '), '| default now:', JSON.parse(mem['crm:pipelines:deals'])[0].name);
  // put it back so the rest of the test keeps its expectations
  const src2 = document.querySelector('[data-dnd="pipes"] tr[data-row="2"]');
  ev('mousedown', src2.querySelector('.phandle'));
  ev('dragstart', src2);
  const dst2 = document.querySelector('[data-dnd="pipes"] tr[data-row="0"]');
  ev('dragover', dst2);
  ev('drop', dst2);
  log('dnd restored:', rows().slice(0, 3).join(' > ') === before.slice(0, 3).join(' > '));
}
click(document.querySelector('[data-stage-color="dot"]'));
log('stage colour stored:', JSON.parse(mem['crm:settings:obj-deals']).stageColor);
$('pipe-q').value = 'saca';
$('pipe-q').dispatchEvent(new dom.window.Event('input', { bubbles: true }));
log('search saca rows:', [...document.querySelectorAll('.ptable tbody [data-pipe-edit]')].map((b) => b.textContent).join(' | '));
$('pipe-q').value = '';
$('pipe-q').dispatchEvent(new dom.window.Event('input', { bubbles: true }));
click(document.querySelector('[data-pipe-edit="0"]'));
const first = document.querySelector('[data-stage-label]');
first.value = 'Primera cita';
document.querySelector('form[data-save="pipeline"]').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('pipeline saved:', JSON.parse(mem['crm:pipeline:deals']).oferta.label, '| def label:', JSON.parse(mem['crm:pipelines:deals'])[0].stages[0][1], '| page title:', document.querySelector('.spane h2').textContent.trim(), '| subtabs:', [...document.querySelectorAll('.ptabs--sub button')].map((b) => b.textContent).join(' | '));
log('stage columns:', [...document.querySelectorAll('.ptable--stages thead th')].map((t) => t.textContent.trim()).filter(Boolean).join(' | '), '| prob selects:', document.querySelectorAll('.pprob').length);
click(document.querySelector('[data-act="stage-add"]'));
log('stages after add:', JSON.parse(mem['crm:pipelines:deals'])[0].stages.length, '| rows:', document.querySelectorAll('.peditor tbody tr').length);
click(document.querySelector('[data-stage-move="1"]'));
log('after move first stage:', JSON.parse(mem['crm:pipelines:deals'])[0].stages[0][0]);
// conditional property logic
log('logic cells:', document.querySelectorAll('[data-logic-edit]').length, '| built-in:', [...document.querySelectorAll('.plogic')].map((b) => b.textContent).join(' | '));
click(document.querySelector('[data-logic-edit="cotizacion"]'));
log('logic editor open:', Boolean(document.querySelector('.logic')), '| title:', document.querySelector('#logic-title').textContent, '| groups:', document.querySelectorAll('.lgroup').length, '| cond:', document.querySelector('.lcond').textContent.replace(/\s+/g, ' ').trim(), '| preview empty:', Boolean(document.querySelector('.lpreview__empty')));
click(document.querySelector('[data-logic-prop-add]'));
document.querySelector('[data-prop-pick]').value = document.querySelector('[data-prop-pick] option').value;
document.querySelector('[data-prop-pick-req]').checked = true;
click(document.querySelector('[data-logic-prop-apply]'));
log('props after add:', document.querySelectorAll('.lprop').length, '| preview fields:', document.querySelectorAll('.lpreview__field').length);
click(document.querySelector('[data-logic-group-add]'));
click(document.querySelector('[data-logic-cond-add="1"]'));
click(document.querySelector('[data-logic-cond-apply="1"]'));
log('groups:', document.querySelectorAll('.lgroup').length, '| conds in group 2:', document.querySelectorAll('.lgroup')[1].querySelectorAll('.lcond:not(.lcond--edit)').length);
const prev = document.querySelector('[data-logic-preview]');
prev.value = 'won';
prev.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('preview other stage empty:', Boolean(document.querySelector('.lpreview__empty')));
click(document.querySelector('[data-logic-save]'));
const savedDef = JSON.parse(mem['crm:pipelines:deals'])[0];
log('logic saved:', Object.keys(savedDef.logic).join(','), '| props:', savedDef.logic.cotizacion.props.length, '| required synced:', (savedDef.required.cotizacion || []).length, '| editor closed:', !document.querySelector('.logic'), '| cell:', document.querySelector('[data-logic-edit="cotizacion"]').textContent);
// rules, automation and labels of this pipeline
click(document.querySelector('[data-pipe-sub="rules"]'));
const ruleBox = document.querySelector('[data-pipe-rule="noBack"]');
ruleBox.checked = true;
ruleBox.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('rule stored:', JSON.parse(mem['crm:pipelines:deals'])[0].rules.noBack, '| rules shown:', document.querySelectorAll('[data-pipe-rule]').length, '| required table rows:', document.querySelectorAll('.spane tbody tr').length);
click(document.querySelector('[data-pipe-sub="automate"]'));
const autoBox = document.querySelector('[data-pipe-auto="task"]');
autoBox.checked = true;
autoBox.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('automation stored:', JSON.stringify(JSON.parse(mem['crm:pipelines:deals'])[0].automation), '| cards:', document.querySelectorAll('.pauto').length);
// «Etiquetas de Negocio» of a pipeline: the real deal tags that apply to it (smoke-deal-tags.mjs covers them).
click(document.querySelector('[data-pipe-sub="labels"]'));
log('pipeline deal tags:', [...document.querySelectorAll('#dtags.dtags--pipe .dtag')].map((c) => c.textContent.trim()).join(','), '| create button:', Boolean(document.querySelector('#dtags [data-dt="new"]')));
const psel = document.querySelector('[data-pipe-select]');
psel.value = '1';
psel.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('switched pipeline:', document.querySelector('.spane h2').textContent.trim());
click(document.querySelector('[data-act="pipe-back"]'));
log('overview rules column:', document.querySelector('.ptable tbody tr').textContent.replace(/\s+/g, ' ').trim().slice(0, 80));
click(document.querySelector('[data-act="new-pipeline"]'));
log('create panel:', document.getElementById('s-modal-title').textContent, '| save disabled:', document.getElementById('cp-save').disabled, '| initial stages:', document.querySelectorAll('.cp__stages li').length, '| menu items:', [...document.querySelectorAll('[data-act="new-pipeline"], [data-act="clone-pipeline"]')].map((b) => b.textContent).join(' | '));
const cpName = document.querySelector('#cp-form [name="name"]');
cpName.value = 'FUERZA DE VENTAS';
cpName.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
log('duplicate name blocked:', document.getElementById('cp-save').disabled, '| error shown:', !document.getElementById('cp-error').hidden);
cpName.value = 'Mantenimiento';
cpName.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
log('save enabled:', !document.getElementById('cp-save').disabled, '| counter:', document.getElementById('cp-count').textContent);
document.getElementById('cp-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('pipelines stored:', JSON.parse(mem['crm:pipelines:deals']).slice(-1)[0].name, '| opened manage page:', document.querySelector('.spane h2').textContent.trim(), '| stages:', document.querySelectorAll('.peditor tbody tr').length);
click(document.querySelector('[data-act="pipe-back"]'));
click(document.querySelector('[data-act="clone-pipeline"]'));
log('clone panel:', document.getElementById('s-modal-title').textContent, '| prefilled:', document.querySelector('#cp-form [name="name"]').value, '| rules option:', Boolean(document.querySelector('#cp-form [name="rules"]')));
click(document.querySelector('#s-modal [data-close]'));
log('rows after create:', document.querySelectorAll('.ptable tbody tr').length);
click(document.querySelector('[data-pipe-rm="8"]'));
log('after remove:', JSON.parse(mem['crm:pipelines:deals']).length);
// row actions: description pencil, copy id, access menu
log('row menu items:', [...document.querySelectorAll('[data-dnd="pipes"] tr[data-row="1"] .menu__item')].map((b) => b.textContent).join(' | '), '| headers end:', [...document.querySelectorAll('.ptable thead th')].slice(-2).map((t) => t.textContent.trim()).join(' | '));
click(document.querySelector('[data-pipe-desc="1"]'));
document.querySelector('#pm-form [name="desc"]').value = 'Suministro de vidrio a obra';
document.getElementById('pm-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('desc saved:', JSON.parse(mem['crm:pipelines:deals'])[1].desc, '| shown:', document.querySelector('[data-dnd="pipes"] tr[data-row="1"] .pdesccell span').textContent);
click(document.querySelector('[data-pipe-access="1"]'));
log('access drawer:', document.getElementById('s-modal-title').textContent, '| modes:', [...document.querySelectorAll('.acc__radio span')].map((s) => s.textContent).join(' | '), '| save disabled:', document.getElementById('acc-save').disabled);
const modeSel = document.querySelector('[name="acc-mode"][value="select"]');
modeSel.checked = true;
modeSel.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
log('select mode tabs:', [...document.querySelectorAll('.acc__tabs button')].map((b) => b.textContent).join(' | '), '| teams listed:', document.querySelectorAll('.acc__list li').length, '| save disabled (none picked):', document.getElementById('acc-save').disabled);
const firstTeam = document.querySelector('[data-acc-item]');
firstTeam.checked = true;
firstTeam.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
click(document.querySelector('[data-acc-tab="users"]'));
log('users tab items:', document.querySelectorAll('.acc__list li').length, '| teams tab label:', document.querySelector('[data-acc-tab="teams"]').textContent);
$('acc-q').value = 'sof';
$('acc-q').dispatchEvent(new dom.window.Event('input', { bubbles: true }));
log('search sof:', [...document.querySelectorAll('.acc__list li')].map((l) => l.textContent.trim()).join(' | '));
click(document.getElementById('acc-save'));
log('access saved:', JSON.stringify(JSON.parse(mem['crm:pipelines:deals'])[1].access), '| lock tag:', Boolean(document.querySelector('[data-dnd="pipes"] tr[data-row="1"] .tag--none')));
log('copy id button:', Boolean(document.querySelector('[data-dnd="pipes"] tr[data-row="1"] [data-copy]')));
click(document.querySelector('[data-pipe-tab="labels"]'));
log('labels tab:', document.querySelector('.obody h3').textContent, '| chips:', document.querySelectorAll('.chip').length);
click(document.querySelector('[data-pipe-tab="overview"]'));
click(document.querySelector('[data-objects-tab="config"]'));
click(document.querySelector('[data-objects-tab="assoc"]'));
const lf = document.querySelector('form[data-save="label"]');
lf.querySelector('[name="label"]').value = 'Instalador';
lf.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('assoc labels:', JSON.parse(mem['crm:assoclabels']).join(','));
// signature
location.hash = '#sl-templates';
window.dispatchEvent(new dom.window.Event('hashchange'));
const sf = document.querySelector('form[data-save="signature"]');
sf.querySelector('[name="title"]').value = 'CEO';
sf.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
log('signature title:', JSON.parse(mem['crm:signature']).title);
location.hash = '#data-audit';
window.dispatchEvent(new dom.window.Event('hashchange'));
log('audit pane:', document.querySelector('.spane h2').textContent);
// collapsible settings menu
click(document.querySelector('[data-act="snav-toggle"]'));
log('menu collapsed:', document.querySelector('.settings').classList.contains('is-collapsed'), '| rail:', Boolean(document.querySelector('.snav--rail')), '| items visible:', document.querySelectorAll('.snav__item').length, '| stored:', mem['crm:settings:navcollapsed'], '| tip:', document.querySelector('[data-act="snav-toggle"] .tip__text').textContent);
click(document.querySelector('[data-act="snav-toggle"]'));
log('menu expanded again:', !document.querySelector('.settings').classList.contains('is-collapsed'), '| items:', document.querySelectorAll('.snav__item').length);
log('OK');
