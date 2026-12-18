// «Informes» (reports/list/), «Crear panel» (reports/create/), informe suelto y acceso a los paneles compartidos.
// Run: node scripts/smoke-mis-informes.mjs — Hecho por: Orlando Genaro Flores.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const page = (file, url) => new JSDOM(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), { url: `http://localhost/${url}` });
const dom = page('reports/list/index.html', 'reports/list/');
for (const k of ['window', 'document', 'localStorage', 'HTMLElement', 'location', 'history']) globalThis[k] = dom.window[k];
let copied;
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async (t) => { copied = t; } } }, configurable: true });
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const click = (s) => { const el = typeof s === 'string' ? $(s) : s; assert.ok(el, `no existe ${s}`); el.click(); };
const fire = (el, type) => el.dispatchEvent(new dom.window.Event(type, { bubbles: true, cancelable: true }));
const tick = () => new Promise((r) => { setTimeout(r, 0); });
const submit = async () => { fire($('.drawer form'), 'submit'); await tick(); await tick(); };
const names = () => $$('.rp__table .rp__name > a').map((a) => a.textContent);

const config = { source: 'deals', measure: 'count', dimension: 'stage', visualization: 'bars' };
localStorage.setItem('crm:custom-reports:v1', JSON.stringify([{ id: 'mio', name: 'Mi informe', config, created_at: new Date().toISOString() }]));

const C = await import('../src/report-catalog.js');
const { createDashboardStore } = await import('../src/dashboards.js');

// ---------- catálogo, plantillas y acceso ----------
C.PANEL_TEMPLATES.forEach((t) => t.cards.forEach((k) => assert.ok(C.CARDS[k], `${t.id}: ${k}`)));
const boss = { email: 'jefa@x.mx', name: 'Jefa', team: 'SACA', admin: false };
const other = { email: 'otro@x.mx', name: 'Otro', team: 'Ventas', admin: false };
const admin = { ...other, admin: true };
const panel = (mode, more = {}) => ({ id: 'p', access: { mode, ownerEmail: boss.email, owner: boss.name, ...more } });
const can = (p, me) => [C.canViewPanel(p, me), C.canEditPanel(p, me)].map(Number).join('');
assert.deepEqual([can(panel('private'), boss), can(panel('private'), other), can(panel('private'), admin)], ['11', '00', '11']);
assert.deepEqual([can(panel('edit'), other), can(panel('view'), other), can(panel('view'), boss)], ['11', '10', '11']);
assert.deepEqual([can(panel('assign', { teams: ['Ventas'] }), other), can(panel('assign', { emails: ['OTRO@x.mx'] }), other), can(panel('assign', { teams: ['SACA'] }), other)], ['11', '11', '00']);
assert.equal(can({ id: 'local' }, other), '11', 'los paneles de este navegador siguen igual');

// Los compartidos no se mezclan con los del navegador, y quien solo ve no guarda cambios ni elimina.
const saved = new Map([['v', { ...panel('view'), id: 'v', name: 'Solo ver', template: 'libre', cards: ['ventas:1'], pins: [] }], ['x', { ...panel('private'), id: 'x', name: 'Ajeno', template: 'libre', cards: [], pins: [] }]]);
const mem = new Map();
const store = createDashboardStore({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }, {
  shared: { list: () => [...saved.values()], save: (p) => saved.set(p.id, structuredClone(p)), remove: (id) => saved.delete(id) },
  canView: (p) => C.canViewPanel(p, other), canEdit: (p) => C.canEditPanel(p, other),
});
assert.ok(store.get('v') && !store.get('x'));
store.update('v', { filters: { owner: 'Laura M.' } });
assert.equal(store.get('v').filters.owner, 'Laura M.');
assert.equal(saved.get('v').filters, undefined, 'el filtro de quien solo ve no cambia el panel de los demás');
assert.throws(() => store.remove('v'));
const made = store.create('Nuevo', true, { ...C.panelFrom(C.PANEL_TEMPLATES[0]), access: { mode: 'edit', ownerEmail: other.email } });
assert.ok(saved.has(made.id) && !JSON.parse(mem.get('crm:dashboards')).some((p) => p.id === made.id));
store.update('servicio', { access: { mode: 'edit', ownerEmail: other.email } });
assert.ok(saved.has('servicio') && !JSON.parse(mem.get('crm:dashboards')).some((p) => p.id === 'servicio'), 'al compartirlo deja de ser del navegador');
store.migratePins([]);
assert.equal(saved.get('servicio').id, 'servicio');
store.remove(made.id); assert.ok(!saved.has(made.id));

// Agregar un informe de otra área conserva lo que el panel mostraba.
const mixed = { template: 'marketing', hidden: ['marketing:2'], order: ['marketing:3', 'marketing:0', 'marketing:1', 'marketing:2'], pins: [] };
assert.deepEqual(C.withCard(mixed, 'marketing:2'), { hidden: [] });
assert.deepEqual(C.withCard(mixed, 'equipo:0'), { template: 'libre', kpis: 'marketing', cards: ['marketing:3', 'marketing:0', 'marketing:1', 'equipo:0'], hidden: [] });

// ---------- lista ----------
const L = await import('../src/reports-list.js');
await L.ready;
const total = Object.keys(C.CARDS).length + 1;
assert.equal(names().length, 15);
assert.equal($('[data-kind="reports"] .tag').textContent, String(total));
click('[data-pagination-page="2"]');
assert.equal(names().length, total - 15);
click('[data-view="custom"]');
assert.deepEqual(names(), ['Mi informe']);
click('[data-favorite="mio"]');
click('[data-view="favorites"]');
assert.deepEqual(names(), ['Mi informe']);
assert.ok($$('.rp__side .rp__link').some((a) => a.textContent === 'Mi informe'));

click('[data-view="all"]');
const search = $('#rp-search'); search.value = 'prevision'; fire(search, 'input');
assert.deepEqual(names(), ['Previsión ponderada del pipeline'], 'el buscador ignora acentos');
search.value = ''; fire(search, 'input');

// Etiquetas, filtro y vista guardada.
click('[data-view="custom"]');
click('[data-do="tags"]');
$('.drawer [name="tags"]').value = 'Dirección, <b>, Dirección'; await submit();
assert.deepEqual(C.metaOf('mio').tags, ['Dirección', '<b>']);
assert.equal($('.rp__table b'), null, 'las etiquetas se escriben como texto');
click('[data-view="all"]');
const tagFilter = $('[data-filter="tag"]'); tagFilter.value = 'Dirección'; fire(tagFilter, 'change');
assert.deepEqual(names(), ['Mi informe']);
click('[data-do="add-view"]'); $('.drawer [name="name"]').value = 'De dirección'; await submit();
assert.equal(C.savedViews().length, 1);
assert.deepEqual(names(), ['Mi informe']);
click('[data-view="all"]'); assert.equal(names().length, 15);
click(`.tabs [data-view="${C.savedViews()[0].id}"]`); assert.deepEqual(names(), ['Mi informe']);
click('[data-do="delete-view"]'); assert.equal(C.savedViews().length, 0);

// Agregar a un panel, y ver en cuáles está.
click('[data-view="custom"]');
click('[data-do="to-panel"]'); $('.drawer [name="panel"]').value = 'marketing'; await submit();
assert.deepEqual(createDashboardStore().get('marketing').pins, ['mio']);
click('[data-do="where"]'); assert.ok($('.drawer').textContent.includes('Panel de marketing')); click('.drawer [data-drawer-close]');
click('[data-do="duplicate"]'); await tick(); await tick();
assert.equal(names().length, 2);
click('[data-do="rename"]'); $('.drawer [name="name"]').value = ''; await submit();
assert.equal($('.drawer [role="alert"]').textContent, 'Escribe un nombre.');
$('.drawer [name="name"]').value = 'Otro nombre'; await submit();
assert.ok(names().includes('Otro nombre'));
click('[data-do="delete"][data-id="mio"]'); await submit();
assert.ok(!names().includes('Mi informe'));
assert.deepEqual(createDashboardStore().get('marketing').pins, [], 'al eliminar un informe sale de sus paneles');
click('[data-do="link"]'); await tick(); assert.ok(copied.includes('/reports/?informe='));
click('[data-view="all"]');
click('[data-do="layout-grid"]'); assert.equal($$('.rp__cards .wfc__card').length, 15); click('[data-do="layout-list"]');
click('[data-pick-all]') ; assert.ok($('.rp__bulk').textContent.includes('15 seleccionados'));
click('[data-do="bulk-clear"]'); assert.equal($('.rp__bulk'), null);

// Paneles: compartir uno de este navegador.
click('[data-kind="panels"]');
assert.equal(names().length, 4);
click('[data-do="edit-panel"][data-id="panel:ventas"]');
assert.ok($('.drawer').textContent.includes('solo está en este navegador'));
$('.drawer [value="assign"]').checked = true; fire($('.drawer [value="assign"]'), 'input'); await tick();
await submit(); assert.equal($('.drawer [role="alert"]').textContent, 'Elige al menos un equipo o un usuario.');
$('.drawer [name="team"]').checked = true; await submit();
assert.equal(C.sharedPanels.list().find((p) => p.id === 'ventas').access.teams.length, 1);
assert.ok($('.rp__table').textContent.includes('Equipos y usuarios asignados'));
assert.equal($$('a[href="#"], a:not([href])').filter((a) => a.closest('#reports-root')).length, 0, 'sin enlaces muertos');

// Suites de analíticas: cada informe existe, el menú se divide en grupos y la pantalla es la de la suite.
for (const [k, s] of Object.entries(C.SUITES)) {
  s.groups.forEach(([, ids]) => ids.forEach((id) => assert.ok(C.CARDS[id], `${k}: ${id} existe`)));
  s.questions.forEach(([, id]) => assert.ok(C.suiteCards(k).includes(id), `${k}: la pregunta abre un informe de la suite`));
}
click('[data-open-suite="ventas"]');
assert.equal(location.hash, '#suite-ventas');
assert.equal($('.rp__main .card__title').textContent, 'Suite de analíticas de ventas');
assert.equal($('[data-suite="ventas"]').open, true);
assert.deepEqual($$('[data-suite="ventas"] .rp__group > summary').map((x) => x.textContent), ['Actividades y leads', 'Negocios', 'Previsiones y ventas']);
assert.equal($$('.rp__questions .chip').length, 3);
click('[data-do="questions"]'); assert.equal($$('.rp__questions .chip').length, C.SUITES.ventas.questions.length);
assert.equal($$('.rp__main section[aria-label] .wfc__card').length, 14, 'informes preparados de los tres grupos');
click('[data-favorite="ventas:5"]'); assert.ok(C.isFavorite('ventas:5')); assert.ok($('.rp__main .card__title'), 'sigue en la suite');
click('[data-open-suite="ventas"]'); assert.equal($('[data-suite="ventas"]').open, false, 'otro clic cierra la suite');
click('[data-kind="reports"]'); assert.ok($('.rp__table'));

// ---------- crear panel ----------
const create = page('reports/create/index.html', 'reports/create/');
document.body.innerHTML = create.window.document.body.innerHTML;
await import('../src/dashboard-create.js');
assert.equal($$('.rp__template').length, C.PANEL_TEMPLATES.length);
const find = $('.rp__side input'); find.value = 'cotizaciones'; fire(find, 'input');
assert.ok($$('.rp__template').length >= 1 && $$('.rp__template').length < C.PANEL_TEMPLATES.length);
find.value = ''; fire(find, 'input');
click('[data-template=""]');
assert.equal($('.drawer [type="submit"]').disabled, true, 'sin nombre no se puede crear');
click('.drawer [data-drawer-close]');
click('[data-template="datos-crm"]'); $('.drawer [name="tags"]').value = 'Semanal';
fire($('.drawer form'), 'submit');
const fresh = C.sharedPanels.list().find((p) => p.name === 'Vista general de los datos del CRM');
assert.deepEqual(fresh.cards, C.PANEL_TEMPLATES.find((t) => t.id === 'datos-crm').cards);
assert.deepEqual(C.metaOf(`panel:${fresh.id}`).tags, ['Semanal']);

// ---------- el panel nuevo y el informe suelto ----------
const view = page('reports/index.html', `reports/?dash=${fresh.id}`);
view.window.HTMLDialogElement.prototype.showModal = function open() { this.open = true; };
const keep = globalThis.localStorage;
for (const k of ['window', 'document', 'HTMLElement', 'location', 'history']) globalThis[k] = view.window[k];
globalThis.localStorage = keep;
const R = await import('../src/reports.js');
await R.customReports.ready;
const keys = () => $$('#grid [data-card-key]').map((c) => c.dataset.cardKey);
assert.deepEqual(keys(), fresh.cards);
assert.equal($$('#kpis .kpi').length, 4);
assert.equal($('#dash-filters').hidden, true, 'sin gráficas del equipo no salen sus filtros');
$('#grid [data-action="remove"]').click();
assert.equal(keys().length, fresh.cards.length - 1);
$('[data-action="add-report"]').click();
[...document.querySelectorAll('#restore-reports button')].find((b) => b.textContent === 'Añadir Logro de cuotas').click();
assert.equal(keys().at(-1), 'equipo:3');
assert.equal($('#dash-filters').hidden, false);
assert.deepEqual(C.sharedPanels.list().find((p) => p.id === fresh.id).cards, keys());
assert.ok(C.metaOf(`panel:${fresh.id}`).visits >= 1);
// El nombre de cada informe del catálogo corresponde a su tarjeta.
R.state.report = { ...C.panelFrom(), id: 'informe', name: 'x', cards: Object.keys(C.CARDS) }; R.render();
const plain = (s) => s.toLowerCase().replace(/ por (periodo|día|semana|mes)/, '').trim();
assert.deepEqual(keys(), Object.keys(C.CARDS));
$$('#grid [data-card-key]').forEach((c) => { const t = plain(c.querySelector('h2').firstChild.textContent); assert.equal(t, plain(C.CARDS[c.dataset.cardKey].name)); });
assert.equal($('#grid [data-action="remove"]'), null, 'un informe suelto no se quita de ningún panel');
assert.ok($('#dash-sub a[href="list/"]'));
console.log('OK: catálogo, acceso, lista, etiquetas, vistas, paneles compartidos, crear panel e informe suelto.');
process.exit(0);
