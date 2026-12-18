// «Metas» (Informes › Metas, reports/goals/): crear, editar, clonar y eliminar metas, sus pestañas, filtros, año,
// desglose, «Mostrar opciones», exportar y «Crear metainforme». Run: node scripts/smoke-metas.mjs
// Hecho por: Orlando Genaro Flores.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM(readFileSync(new URL('../reports/goals/index.html', import.meta.url), 'utf8'), { url: 'http://localhost/reports/goals/' });
for (const k of ['window', 'document', 'localStorage', 'HTMLElement', 'location', 'history']) globalThis[k] = dom.window[k];
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const click = (s) => { const el = typeof s === 'string' ? $(s) : s; assert.ok(el, `no existe ${s}`); el.click(); };
const fire = (el, type) => el.dispatchEvent(new dom.window.Event(type, { bubbles: true, cancelable: true }));
const submit = () => fire($('.drawer form'), 'submit');
const setValue = (el, v) => { el.value = v; fire(el, 'change'); };
const names = () => $$('.gl__table .gl__name .link-btn').map((b) => b.textContent);
let exported = '';
dom.window.URL.createObjectURL = () => 'blob:x';
dom.window.HTMLAnchorElement.prototype.click = function grab() { exported = this.download; };

const { salesGoals, saveSalesGoals } = await import('../src/sales-dashboard.js');
const { dealPipelineDefs } = await import('../src/data.js');
const G = await import('../src/goals.js');
const pipes = dealPipelineDefs().map((p) => p.name);

// Una meta de ingresos guardada antes de esta pantalla aparece en la lista.
saveSalesGoals(pipes[0], { team: 1000, owners: { Ana: 400 } });
assert.deepEqual(G.listGoals().map((g) => [g.name, g.template, g.team]), [[`Cuota de ingresos · ${pipes[0]}`, 'ingresos', 1000]]);

// Periodos y meta del periodo.
assert.equal(G.periodsOf(2026, 'month').length, 12);
assert.deepEqual(G.periodsOf(2026, 'quarter').map((p) => p.label), ['T1 2026', 'T2 2026', 'T3 2026', 'T4 2026']);
const [year] = G.periodsOf(2026, 'total');
assert.equal(G.progressOf(G.listGoals()[0], year.start, year.end).target, 12000);
assert.equal(G.progressOf(G.listGoals()[0], year.start, year.end, 'Ana').target, 4800);

const P = await import('../src/goals-page.js');
assert.deepEqual(names(), [`Cuota de ingresos · ${pipes[0]}`]);
assert.equal($('.page-title').textContent, 'Metas');

// Crear a partir de plantilla.
click('[data-do="from-template"]');
// La página «Plantillas de metas»: todas, por categoría y por objeto, con sus detalles.
assert.equal(location.hash, '#plantillas');
assert.equal($('.page-head').hidden, true);
assert.equal($('.gl__tplhead .page-title').textContent, 'Plantillas de metas');
assert.equal($$('.gl__tpl').length, G.GOAL_TYPES.length);
Object.keys(G.TEMPLATE_INFO).forEach((k) => assert.ok(G.GOAL_TYPES.some(([t]) => t === k)));
G.CATEGORIES.forEach((c) => assert.ok(Object.values(G.TEMPLATE_INFO).some((t) => t.category === c), `${c} tiene plantillas`));
click('[data-pick-kind="category"][data-pick-value="Marketing"]');
assert.deepEqual($$('.gl__tpl strong').map((x) => x.textContent), ['Contactos creados']);
click('[data-pick-kind="object"][data-pick-value="Negocios"]');
assert.equal($$('.gl__tpl').length, 3);
click('[data-pick-kind="all"]');
click('[data-details="tickets-creados"]');
assert.ok($('.drawer').textContent.includes('Servicio al cliente'));
click('.drawer [data-drawer-close]');
click('[data-do="back"]'); assert.equal($('.page-head').hidden, false); assert.ok($('#gl-search'));
click('[data-do="from-template"]');
click('[data-define="llamadas"]');
assert.equal($('.drawer [name="pipeline"]'), null, 'las llamadas no van por pipeline');
assert.equal($('.drawer [name="name"]').value, `Llamadas registradas ${P.state.year}`);
$('.drawer [data-goal-owner]').value = '10';
$('.drawer [name="team-pick"]').checked = true;
submit();
assert.equal($('.drawer'), null);
assert.equal($('.page-head').hidden, false, 'al crearla vuelve a la lista de metas');
assert.equal(location.hash, '');
const calls = G.listGoals().find((g) => g.template === 'llamadas');
assert.ok(calls.fromTemplate);
assert.equal(calls.teams.length, 1);
assert.equal(G.teamMonthly(calls), 10, 'sin meta del equipo se usa la suma de los vendedores');

// Crear desde cero: el tipo cambia los campos, el nombre es obligatorio y un pipeline tiene una sola meta de ingresos.
click('[data-do="from-scratch"]');
assert.equal($('.drawer [name="pipeline"] option').value, pipes[0], 'la de ingresos pide un pipeline');
submit(); assert.equal($('.drawer [role="alert"]').textContent, 'Escribe el nombre de la meta.');
$('.drawer [name="name"]').value = 'Otra de ingresos'; submit();
assert.ok($('.drawer [role="alert"]').textContent.includes('ya tiene una meta de ingresos'));
setValue($('.drawer [name="template"]'), 'negocios-ganados');
assert.equal($('.drawer [name="pipeline"] option').textContent, 'Todos los pipelines');
$('.drawer [name="team"]').value = '-1'; submit();
assert.equal($('.drawer [role="alert"]').textContent, 'Escribe cifras de cero en adelante.');
$('.drawer [name="team"]').value = '5'; submit();
assert.equal($('.drawer'), null);
const won = G.listGoals().find((g) => g.name === 'Otra de ingresos');
assert.equal(won.template, 'negocios-ganados'); assert.equal(won.fromTemplate, false); assert.equal(won.team, 5);
assert.ok($$('.gl__table td').some((td) => td.textContent === 'Meta personalizada'));

// Editar la de ingresos guarda en las metas que usan las gráficas.
click(`[data-do="edit"][data-id="ingresos:${pipes[0]}"]`);
$('.drawer [name="name"]').value = 'Ventas 2026'; $('.drawer [name="team"]').value = '2500'; submit();
assert.equal(salesGoals()[pipes[0]].team, 2500);
assert.equal(salesGoals()[pipes[0]].owners.Ana, 400);
assert.ok(names().includes('Ventas 2026'));
assert.equal(G.listGoals().filter((g) => g.template === 'ingresos').length, 1, 'no se duplica al editarla');

// Clonar, filtros, buscador, pestañas, desglose y año.
click(`[data-do="clone"][data-id="${won.id}"]`);
assert.ok(names().includes('Copia de Otra de ingresos'));
assert.equal($('[data-do="clone"][data-id^="ingresos"]'), null, 'una meta de ingresos no se clona: es una por pipeline');
setValue($('[data-filter="template"]'), 'llamadas'); assert.deepEqual(names(), [calls.name]);
setValue($('[data-filter="template"]'), '');
const search = $('#gl-search'); search.value = 'copia'; fire(search, 'input'); assert.deepEqual(names(), ['Copia de Otra de ingresos']);
$('#gl-search').value = ''; fire($('#gl-search'), 'input');
setValue($('[data-breakdown]'), 'month');
assert.equal($$('.gl__table thead th').filter((th) => /^[a-z]{3}\. \d{4}$/.test(th.textContent)).length, 12);
click('[data-tab="users"]');
assert.deepEqual($$('.gl__table tbody tr').map((r) => r.cells[0].textContent).sort(), ['Ana', Object.keys(calls.owners)[0]].sort());
click('[data-tab="team"]');
assert.ok($$('.gl__table tbody tr').some((r) => r.cells[0].textContent === calls.teams[0]));
assert.ok($$('.gl__table tbody tr').some((r) => r.cells[0].textContent === 'Todo el equipo'));
const y = P.state.year;
click('[data-year="-1"]'); assert.ok($('.gl__year').textContent.includes(`ene. ${y - 1} - dic. ${y - 1}`));
click('[data-year="1"]');
click('[data-tab="summary"]');
click('[data-column="monthly"]'); assert.ok(!$$('.gl__table th').some((th) => th.textContent === 'Meta mensual del equipo'));
click('[data-column="monthly"]'); assert.ok($$('.gl__table th').some((th) => th.textContent === 'Meta mensual del equipo'));
click('[data-do="export"]'); assert.equal(exported, `metas-${y}.csv`);

// «Crear metainforme»: los informes de metas en un panel editable.
click('[data-do="meta-report"]');
assert.ok($('.drawer a[href="../?informe=equipo%3A0"]'));
if ($('.drawer [name="panel"]')) {
  const id = $('.drawer [name="panel"]').value;
  submit();
  const { createDashboardStore } = await import('../src/dashboards.js');
  const p = createDashboardStore().get(id);
  assert.ok(p, 'el panel existe');
} else click('.drawer [data-drawer-close]');

// Eliminar: la de ingresos deja la gráfica sin meta; en bloque, varias a la vez.
click('[data-do="delete"][data-id="ingresos:' + pipes[0] + '"]'); submit();
assert.equal(salesGoals()[pipes[0]], undefined);
// Cada cambio vuelve a pintar la tabla: se busca de nuevo la siguiente casilla sin marcar.
for (let el = $('[data-pick]:not(:checked)'); el; el = $('[data-pick]:not(:checked)')) { el.checked = true; fire(el, 'change'); }
assert.ok($('.rp__bulk').textContent.includes('3 seleccionadas'));
click('[data-do="bulk-delete"]'); submit();
assert.equal(G.listGoals().length, 0);
assert.ok($('.empty').textContent.includes('Todavía no hay metas'));
assert.equal($$('#goals-root a[href="#"], #goals-root a:not([href])').length, 0, 'sin enlaces muertos');
console.log('OK: lista, plantillas, desde cero, ingresos ligados a las gráficas, filtros, pestañas, desglose, año, exportar, metainforme y eliminar.');
process.exit(0);
