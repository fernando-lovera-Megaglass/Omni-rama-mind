// Prueba del panel «Ventas Extranjero» (Informes): periodos, metas, cada cifra contra un cálculo hecho a mano,
// filtros rápidos y avanzados, y que el panel se agregue una sola vez. Hecho por Orlando Genaro Flores (17-dic-2026).
// Run: node scripts/smoke-panel-ventas-extranjero.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM(readFileSync(new URL('../reports/index.html', import.meta.url), 'utf8'), { url: 'http://localhost/reports/?dash=ventas-extranjero', pretendToBeVisual: true });
for (const k of ['window', 'document', 'localStorage', 'HTMLElement', 'location', 'Event', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'Node']) globalThis[k] = k === 'window' ? dom.window : dom.window[k];
globalThis.matchMedia = dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
const log = (...a) => console.log('[panel-ventas]', ...a);
const PIPE = 'Ventas Extranjero';

const D = await import('../src/data.js');
const day = (y, m, d) => new Date(y, m - 1, d, 12).toISOString();
// Los negocios de ejemplo del pipeline salen del periodo; quedan solo los de la prueba.
D.allDeals().filter((d) => d.pipeline === PIPE).forEach((d) => { D.setField('deals', d.id, 'closeDate', day(2020, 1, 15)); D.setField('deals', d.id, 'created', day(2020, 1, 10)); });
const add = (fields) => D.addRecord('deals', { name: '[Prueba] negocio', pipeline: PIPE, deal_currency_code: 'MXN', created: day(2026, 11, 2), ...fields });
const set = (r, f) => Object.entries(f).forEach(([k, v]) => D.setField('deals', r.id, k, v));
[
  [{ owner: 'Sofía R.', amount: 1000, stage: 'won' }, day(2026, 11, 2)],
  [{ owner: 'Sofía R.', amount: 500, stage: 'won' }, day(2026, 11, 5)],
  [{ owner: 'Diego G.', amount: 300, stage: 'won' }, day(2026, 11, 5)],
  [{ owner: 'Diego G.', amount: 700, stage: 'won' }, day(2025, 11, 3)],
  [{ owner: 'Laura M.', amount: 2000, stage: 'cotizacion_enviada' }, day(2026, 11, 20)], // 30 % → 600
  [{ owner: 'Laura M.', amount: 9999, stage: 'lost' }, day(2026, 11, 4)],
  [{ owner: 'Diego G.', amount: 4000, stage: 'won' }, day(2026, 10, 31)], // fuera del mes
].forEach(([f, closeDate], i) => { const r = add({ ...f, closeDate }); set(r, { closeDate, created: i < 3 ? day(2026, 11, 2) : day(2026, 9, 1) }); if (i < 3) D.setField('deals', r.id, 'folio_easy_glass', String(10300 + i)); });

const contacts = D.allContacts();
const owned = contacts.find((c) => c.owner === 'Laura M.');
const act = (type, who, text, extra = {}, when = new Date(2026, 10, 5, 10).getTime(), rec = owned) => D.addActivity({ type, recordType: 'contacts', recordId: rec.id, who, text, when, extra });
act('call', 'Sofía R.', 'a', { outcome: 'Conectado' });
act('call', 'Sofía R.', 'b');
act('call', 'Tú', 'c', { outcome: 'No contesta' }); // sin autor: cuenta para Laura, la propietaria
act('call', 'Sofía R.', 'vieja', { outcome: 'Conectado' }, new Date(2026, 9, 1).getTime());
act('email', 'Sofía R.', 'Correo enviado a x');
act('email', 'Cliente', 'Mensaje recibido por Correo: <b>hola</b>');
act('note', 'Diego G.', '<img src=x onerror=alert(1)> nota');
act('note', 'Sistema', 'no cuenta');

const S = await import('../src/sales-dashboard.js');
const F = await import('../src/dashboard-filters.js');
const range = (p) => [p.start, p.end].map((d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`).join(' ');

// 1) Periodos.
const today = new Date(2026, 11, 17, 18);
const r = (preset, o = {}) => range(S.resolvePeriod(preset, { today, ...o }));
assert.equal(r('week'), '2026-12-14 2026-12-20');
assert.equal(r('month'), '2026-12-1 2026-12-31');
assert.equal(r('30'), '2026-11-18 2026-12-17');
assert.equal(r('lastquarter'), '2026-7-1 2026-9-30');
assert.equal(r('year'), '2026-1-1 2026-12-31');
assert.equal(r('custom', { from: '2026-03-10', to: '2026-03-01' }), '2026-3-1 2026-3-10');
assert.equal(S.resolvePeriod('custom', { from: '2026-03-10' }), null);
assert.equal(range(S.resolvePeriod('lastmonth', { today: new Date(2026, 0, 31) })), '2025-12-1 2025-12-31');
localStorage.setItem('crm:account', JSON.stringify({ fiscalYear: 'Abril' }));
assert.equal(r('year', { fiscal: true }), '2026-4-1 2027-3-31');
assert.equal(range(S.resolvePeriod('year', { fiscal: true, today: new Date(2026, 1, 1) })), '2025-4-1 2026-3-31');
assert.equal(r('year', { fiscal: false }), '2026-1-1 2026-12-31');
localStorage.removeItem('crm:account');
assert.equal(range(S.previousYear({ start: new Date(2024, 1, 29), end: new Date(2024, 1, 29) })), '2023-2-28 2023-2-28');
assert.deepEqual(S.ticksFor(7, 5, 1, true), [0, 2, 4, 6, 8]);
log('periodos, año fiscal, año anterior y marcas del eje');

// 2) Metas: la mensual se reparte por día.
assert.equal(S.goalBetween(3000, new Date(2026, 10, 1), new Date(2026, 10, 15, 23)), 1500);
assert.equal(S.goalBetween(3000, new Date(2026, 9, 1), new Date(2026, 11, 31, 23)), 9000);
const f = (o = {}) => F.readFilters({ pipeline: PIPE, ...o });
assert.equal(S.closedVsGoal(f()).goal, 0);
S.saveSalesGoals(PIPE, { team: '', owners: { 'Sofía R.': '3000', 'Diego G.': '1500', 'Laura M.': '' } });
assert.equal(S.closedVsGoal(f()).goal, 4500, 'sin meta de equipo se suman las de los vendedores');
S.saveSalesGoals(PIPE, { team: '6000', owners: { 'Sofía R.': '3000', 'Diego G.': '1500' } });
assert.equal(S.closedVsGoal(f()).goal, 6000);
assert.equal(S.closedVsGoal(f({ owner: 'Diego G.' })).goal, 1500);
assert.equal(S.closedVsGoal(f({ pipeline: 'SACA SUMINISTRO' })).goal, 0, 'la meta es de su pipeline');

// 3) Cada cifra.
const line = S.closedVsGoal(f());
assert.equal(line.rows.length, 30);
assert.deepEqual(line.rows.slice(0, 8).map((x) => x.current), [0, 1000, 1000, 1000, 1800, 1800, 1800, null]);
assert.equal(line.rows[29].previous, 700);
assert.equal(line.rows[29].goal, 6000);
assert.equal(line.todayIndex, 6);
assert.deepEqual(S.closedByOwner(f()).rows, [{ owner: 'Sofía R.', current: 1500, previous: 0 }, { owner: 'Diego G.', current: 300, previous: 700 }]);
const fc = S.weightedForecast(f());
assert.deepEqual(fc.rows.map((x) => [x.owner, x.total, x.goal]), [['Sofía R.', 1500, 3000], ['Laura M.', 600, 0], ['Diego G.', 300, 1500]]);
assert.equal(fc.rows[1].parts.cotizacion_enviada, 600);
assert.deepEqual(S.quotaAttainment(f()).rows, [{ owner: 'Sofía R.', current: 1500, goal: 3000 }, { owner: 'Diego G.', current: 300, goal: 1500 }]);
const calls = S.callResults(f());
assert.deepEqual(calls.rows.map((x) => [x.owner, x.total]), [['Sofía R.', 2], ['Laura M.', 1]]);
assert.equal(calls.rows[0].parts['(Sin valor)'], 1);
const effort = S.teamEffort(f());
const of = (o) => effort.rows.find((x) => x.owner === o).parts;
assert.deepEqual([of('Sofía R.').call, of('Sofía R.').sent, of('Laura M.').received, of('Laura M.').call], [2, 1, 1, 1]);
assert.equal(effort.rows.reduce((t, x) => t + x.parts.task, 0), D.allTasks().filter((t) => { const d = new Date(t.due); return d >= new Date(2026, 10, 2) && d < new Date(2026, 10, 9); }).length);
const tasks = S.openTasks(f());
assert.equal(tasks.length, D.allTasks().filter((t) => t.status !== 'done').length);
assert.ok(new Date(tasks[0].due) <= new Date(tasks[tasks.length - 1].due));
assert.ok(S.teamFeed(f()).rows.every((a) => a.who !== 'Sistema'));
assert.equal(S.quotesCreated(f()).total, 3);
log('cifras: línea, clasificación, previsión, cuotas, llamadas, esfuerzo, tareas, actividad y cotizaciones');

// 4) La página: tarjetas y filtros.
const R = await import('../src/reports.js');
await R.customReports.ready;
const $ = (s) => document.querySelector(s);
const click = (s) => { const el = $(s); assert.ok(el, s); el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const pick = (s, v) => { const el = $(s); assert.ok(el, s); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new dom.window.Event('input', { bubbles: true })); el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
const cards = () => [...document.querySelectorAll('#grid .card--report')];
const cardText = (i) => cards()[i].textContent.replace(/\s+/g, ' ');
assert.equal(cards().length, 9);
assert.equal($('#dash-filters').hidden, false);
assert.ok($('#range-btn').parentElement.hidden);
assert.equal($('#grid img[onerror]'), null, 'el texto de una nota no se interpreta como HTML');
assert.match($('[data-dash-open="applied"]').textContent, /Filtros avanzados \(1\)/);
pick('#dash-filters [data-dash-filter="owner"]', 'Diego G.');
assert.doesNotMatch(cardText(1), /Sofía/);
assert.match(cardText(1), /Filtros \(2\)/);
click('[data-dash-open="applied"]');
assert.match($('#dash-filters-drawer').textContent, /Filtros aplicados \(2\)/);
pick('#dash-filters-drawer [data-dash-filter="preset"]', 'lastyear');
assert.match($('#dash-filters-drawer').textContent, /Filtros aplicados \(3\)/);
assert.match(cardText(1), /Año pasado.*\$700/);
click('[data-dash-clear]');
assert.match(cardText(1), /Este mes completo/);
pick('#dash-filters-drawer [data-dash-filter="owner"]', '');
click('[data-dash-add]');
pick('#dash-conditions [data-k="key"]', 'amount');
assert.match(cardText(1), /Sofía/, 'una condición a medias no filtra');
pick('#dash-conditions [data-k="op"]', 'gt');
pick('#dash-conditions [data-k="value"]', '800');
assert.equal(S.closedByOwner(F.readFilters(R.dashboards.get('ventas-extranjero').filters)).rows[0].current, 1000);
assert.doesNotMatch(cardText(1), /Diego/);
assert.match($('#dash-filters-drawer').textContent, /Filtros aplicados \(2\)/);
click('[data-dash-tab="quick"]');
pick('[data-dash-quick="preset"]', true);
assert.ok($('#dash-filters [data-dash-filter="preset"]'));
document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
assert.ok(!$('#dash-filters-drawer').classList.contains('is-open'));
click('[data-dash-open="applied"]');
assert.equal($('#dash-conditions [data-k="value"]').value, '800', 'la condición sigue al volver a abrir');
click('#dash-conditions [data-remove]');
click('#dash-filters-drawer .drawer__foot [data-dash-close]');
assert.match(cardText(1), /Diego/);

click('#dash-filters [data-dash-goals]');
pick('#dash-goals [name="team"]', '-5');
$('#dash-goals').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
assert.match($('#dash-goals [role="alert"]').textContent, /cero/);
pick('#dash-goals [name="team"]', '9000');
$('#dash-goals').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
assert.equal(S.salesGoals()[PIPE].team, 9000);
assert.equal(S.salesGoals()[PIPE].owners['Sofía R.'], 3000, 'guardar no borra las demás metas');

const firstTask = () => $('.viz-task').textContent;
const before = firstTask();
click('[data-viz-sort="due"]');
assert.notEqual(firstTask(), before);
click('#grid [data-pagination-page="2"]');
assert.equal($('#grid .pager__num.is-active').textContent, '2');
log('tarjetas, filtros rápidos y avanzados, condiciones, metas, orden y páginas');

// 5) Los otros paneles no cambian, y este no vuelve si se elimina.
click('[data-dash="ventas"]');
assert.ok($('#dash-filters').hidden);
assert.ok(!$('#range-btn').parentElement.hidden);
assert.ok(!$('#kpis').hidden && $('#kpis').children.length === 4);
const { createDashboardStore } = await import('../src/dashboards.js');
createDashboardStore().remove('ventas-extranjero');
assert.equal(createDashboardStore().get('ventas-extranjero'), undefined);
log('los demás paneles siguen igual; eliminado no regresa');
log('OK');
process.exit(0);
