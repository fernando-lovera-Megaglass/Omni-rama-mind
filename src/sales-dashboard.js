// Panel «Ventas Extranjero» (Informes): las cifras y las gráficas, calculadas con los registros de Omni.
// Negocios cerrados vs. meta, clasificación por vendedor, previsión ponderada, logro de cuotas, resultados de
// llamadas, esfuerzo por vendedor, tareas incompletas, actividad del equipo y cotizaciones creadas. Los filtros del
// panel (src/dashboard-filters.js) llegan ya resueltos en `f`. Pedido del usuario con capturas, 17-dic-2026.
// Hecho por: Orlando Genaro Flores.
import {
  allDeals, allTasks, allActivities, allContacts, allTickets, findRecord, dealPipelineDefs, stagesFor, dealStageIsWon, dealStageIsClosed, dealStageProb, toHomeCurrency, homeCurrency,
  formatMoney, formatMoneyShort, formatDateTime, objectSettings, setSetting, settingsLive, dbIsLive, COLORS, OWNERS, TODAY,
} from './data.js';
import { ownerAvatarHtml, isUnassigned } from './owner.js';
import { ACT_ICONS } from './action-icons.js';
import { pagination } from './pagination.js';
import { matcherFor } from './filter-editor.js';
import { NO_VALUE_OPS } from './filter-ops.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 86400000;
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const NOBODY = 'Sin asignar';
const num = (n) => Number(n || 0).toLocaleString('es-MX');
const money = (n) => formatMoney(Math.round((n || 0) * 100) / 100, homeCurrency());
const moneyAxis = (n) => formatMoneyShort(n, homeCurrency()).replace(/(\.\d)0(?!\d)/, '$1').replace(/\.0(?!\d)/, '');
const dateOf = (v) => { const d = new Date(v); return v === null || v === undefined || v === '' || Number.isNaN(d.getTime()) ? null : d; };
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayEnd = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sum = (list, fn) => list.reduce((t, x) => t + (Number(fn(x)) || 0), 0);
const shortDate = (d) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;

// «Hoy»: la fecha real con la base de datos; en modo demo, la fecha de referencia de los datos de ejemplo.
export const referenceDay = () => (dbIsLive() ? new Date() : new Date(TODAY));

// ---------- periodos ----------
export const PRESETS = [
  ['today', 'Hoy'], ['yesterday', 'Ayer'], ['week', 'Esta semana completa'], ['lastweek', 'Semana pasada'], ['7', 'Últimos 7 días'], ['30', 'Últimos 30 días'], ['90', 'Últimos 90 días'],
  ['month', 'Este mes completo'], ['lastmonth', 'Mes pasado'], ['quarter', 'Este trimestre completo'], ['lastquarter', 'Trimestre pasado'], ['year', 'Este año completo'], ['lastyear', 'Año pasado'], ['custom', 'Intervalo personalizado'],
];
const FISCAL_START = { Enero: 0, Abril: 3, Julio: 6, Octubre: 9 };
export const fiscalStartName = () => { const name = objectSettings('crm:account').fiscalYear; return FISCAL_START[name] === undefined ? 'Enero' : name; };
export function resolvePeriod(preset, { from = '', to = '', fiscal = false, today = referenceDay() } = {}) {
  const label = (PRESETS.find(([k]) => k === preset) || [])[1];
  if (!label) return null;
  const t = dayStart(today);
  const y = t.getFullYear();
  const m = t.getMonth();
  const make = (a, b) => ({ start: a, end: dayEnd(b), label });
  const months = (start, n) => make(new Date(y, start, 1), new Date(y, start + n, 0));
  const monday = addDays(t, -((t.getDay() + 6) % 7));
  const q = Math.floor(m / 3) * 3; // los trimestres coinciden: el año fiscal empieza en enero, abril, julio u octubre
  const first = fiscal ? FISCAL_START[fiscalStartName()] : 0;
  const yearStart = m >= first ? first : first - 12;
  switch (preset) {
    case 'today': return make(t, t);
    case 'yesterday': return make(addDays(t, -1), addDays(t, -1));
    case 'week': return make(monday, addDays(monday, 6));
    case 'lastweek': return make(addDays(monday, -7), addDays(monday, -1));
    case 'month': return months(m, 1);
    case 'lastmonth': return months(m - 1, 1);
    case 'quarter': return months(q, 3);
    case 'lastquarter': return months(q - 3, 3);
    case 'year': return months(yearStart, 12);
    case 'lastyear': return months(yearStart - 12, 12);
    case 'custom': {
      const day = (s) => { const x = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return x ? new Date(Number(x[1]), Number(x[2]) - 1, Number(x[3])) : null; };
      const a = day(from);
      const b = day(to);
      if (!a || !b) return null; // hasta tener las dos fechas no filtra
      const r = a <= b ? make(a, b) : make(b, a);
      return { ...r, label: `${shortDate(r.start)} – ${shortDate(r.end)}` };
    }
    default: return make(addDays(t, 1 - Number(preset)), t);
  }
}
// El mismo día del año anterior (el 29 de febrero pasa al 28).
const lastYear = (d) => { const x = new Date(d); const month = x.getMonth(); x.setFullYear(x.getFullYear() - 1); if (x.getMonth() !== month) x.setDate(0); return x; };
export const previousYear = (p) => ({ start: lastYear(p.start), end: lastYear(p.end) });
const within = (v, p) => { const d = dateOf(v); return Boolean(d) && d >= p.start && d <= p.end; };

// Puntos de la línea: por día hasta 45 días, por semana hasta 190 y por mes a partir de ahí.
export function pointsOf(p) {
  const days = Math.round((dayStart(p.end) - p.start) / DAY) + 1;
  const unit = days <= 45 ? 'Diario' : days <= 190 ? 'Semanal' : 'Mensual';
  const list = [];
  for (let d = p.start; d <= p.end;) {
    const end = unit === 'Diario' ? d : unit === 'Semanal' ? addDays(d, 6) : new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const to = dayEnd(end) > p.end ? p.end : dayEnd(end);
    list.push({ from: d, to, label: unit === 'Mensual' ? `${MONTHS[d.getMonth()]} ${d.getFullYear()}` : shortDate(d) });
    d = addDays(to, 1);
  }
  return { unit, list };
}

// ---------- metas ----------
// Metas mensuales por pipeline, en la moneda de la empresa: { [pipeline]: { team, owners: { [vendedor]: importe } } }.
// Son de toda la cuenta (account_settings) con sesión; en modo demo, de este navegador.
export const GOALS_KEY = 'crm:settings:sales-goals';
export const salesGoals = () => objectSettings(GOALS_KEY);
export function saveSalesGoals(pipeline, { team, owners }) {
  const clean = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const next = { ...salesGoals(), [pipeline]: { team: clean(team), owners: Object.fromEntries(Object.entries(owners).map(([k, v]) => [k, clean(v)]).filter(([, v]) => v)) } };
  if (settingsLive()) setSetting(GOALS_KEY, next, { scope: 'global' });
  else localStorage.setItem(GOALS_KEY, JSON.stringify(next));
  return next;
}
const goalSets = (f) => Object.entries(salesGoals()).filter(([p]) => !f.pipeline || p === f.pipeline).map(([, g]) => g || {});
const ownerGoal = (f, owner) => sum(goalSets(f), (g) => (g.owners || {})[owner]);
// La del equipo, o la suma de los vendedores si no se escribió una; con un propietario filtrado, la suya.
const teamGoal = (f) => (f.owner ? ownerGoal(f, f.owner) : sum(goalSets(f), (g) => Number(g.team) || sum(Object.values(g.owners || {}), Number)));
// Parte de la meta mensual que toca a un intervalo: cada día vale lo que le corresponde de su mes.
export function goalBetween(monthly, from, to) {
  if (!monthly) return 0;
  let total = 0;
  for (let d = dayStart(from); d <= to; d = addDays(d, 1)) total += monthly / new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return Math.round(total * 100) / 100;
}

// ---------- registros filtrados ----------
// Una condición a medio escribir no filtra nada.
export const readyConditions = (list) => (list || []).filter((c) => c && c.key && c.op && (NO_VALUE_OPS.has(c.op) || (Array.isArray(c.value) ? c.value.length > 0 : String(c.value ?? '').trim() !== '')));
const firstPipeline = () => (dealPipelineDefs()[0] || {}).name || '';
const pipelineOf = (d) => d.pipeline || firstPipeline();
const ownerOf = (r) => (r && !isUnassigned(r.owner) ? r.owner : NOBODY);
const amountOf = (d) => toHomeCurrency(d.amount, d.deal_currency_code);
export function dealsFor(f) {
  const match = matcherFor('deals', readyConditions(f.conditions));
  return allDeals().filter((d) => (!f.pipeline || pipelineOf(d) === f.pipeline) && (!f.owner || ownerOf(d) === f.owner) && match(d));
}
const isWon = (d) => dealStageIsWon(pipelineOf(d), d.stage);
export const ownerNames = () => [...new Set([...OWNERS, ...allDeals().map((d) => d.owner), ...allTasks().map((t) => t.owner), ...Object.values(salesGoals()).flatMap((g) => Object.keys((g && g.owners) || {}))])]
  .filter((o) => !isUnassigned(o)).sort((a, b) => a.localeCompare(b, 'es'));

// Quién hizo la actividad. Omni firma muchas como «Tú», sin decir quién era: esas cuentan para el propietario del
// registro. Los correos recibidos, también. Lo que escribe el sistema no cuenta.
const isVague = (who) => ['', 'tú', 'tu'].includes(String(who || '').trim().toLowerCase());
const isReceived = (a) => a.type === 'email' && (/^(ent|inbound)/i.test(String((a.extra || {}).direction || '')) || /^Mensaje recibido/i.test(a.text || ''));
const recordOf = (a) => { try { return findRecord(a.recordType, a.recordId) || null; } catch { return null; } };
const personOf = (a) => (isVague(a.who) || isReceived(a) ? ownerOf(recordOf(a)) : a.who);
const teamActivities = (p, types, f) => allActivities()
  .filter((a) => types.includes(a.type) && !['Sistema', 'Marketing'].includes(a.who) && !['scheduled', 'cancelled'].includes((a.extra || {}).status) && within(a.when, p))
  .map((a) => ({ ...a, person: personOf(a) }))
  .filter((a) => !f.owner || a.person === f.owner);

// ---------- cifras ----------
const byOwner = (rows, valueOf) => { const m = new Map(); rows.forEach((r) => m.set(ownerOf(r), (m.get(ownerOf(r)) || 0) + valueOf(r))); return m; };
const month = (f) => f.period || resolvePeriod('month');
const week = (f) => f.period || resolvePeriod('week');
export function closedVsGoal(f) {
  const p = month(f);
  const won = dealsFor(f).filter(isWon);
  const points = pointsOf(p);
  const goal = teamGoal(f);
  const today = referenceDay();
  const before = previousYear(p);
  const upTo = (start, end) => sum(won.filter((d) => within(d.closeDate, { start, end })), amountOf);
  const rows = points.list.map((b) => ({
    label: b.label,
    current: b.from <= today ? upTo(p.start, b.to) : null, // los días que faltan no tienen valor
    previous: upTo(before.start, lastYear(b.to)),
    goal: goal ? goalBetween(goal, p.start, b.to) : null,
  }));
  return { p, unit: points.unit, rows, goal, todayIndex: points.list.findIndex((b) => today >= b.from && today <= b.to) };
}
export function closedByOwner(f) {
  const p = month(f);
  const won = dealsFor(f).filter(isWon);
  const now = byOwner(won.filter((d) => within(d.closeDate, p)), amountOf);
  const before = byOwner(won.filter((d) => within(d.closeDate, previousYear(p))), amountOf);
  const rows = [...new Set([...now.keys(), ...before.keys()])].map((owner) => ({ owner, current: now.get(owner) || 0, previous: before.get(owner) || 0 })).filter((r) => r.current || r.previous).sort((a, b) => b.current - a.current || b.previous - a.previous);
  return { p, rows };
}
const withGoals = (f, owners) => [...new Set([...owners, ...(f.owner ? [f.owner] : goalSets(f).flatMap((g) => Object.keys(g.owners || {})))])];
export function weightedForecast(f) {
  const p = month(f);
  const rows = dealsFor(f).filter((d) => within(d.closeDate, p) && (isWon(d) || !dealStageIsClosed(pipelineOf(d), d.stage)));
  // Una serie por etapa abierta, en el orden del pipeline, con «Ganado» primero: el color es de la etapa, no del lugar
  // que ocupa. Con todos los pipelines a la vez las etapas no se comparan y se agrupan en abiertos y ganados.
  const open = f.pipeline ? stagesFor(f.pipeline).filter(([k]) => !dealStageIsClosed(f.pipeline, k) && !dealStageIsWon(f.pipeline, k)) : [];
  const own = open.slice(0, 5).map(([key, label]) => ({ key, label }));
  const series = [{ key: 'won', label: 'Ganado' }, ...own, ...(open.length > 5 || !open.length ? [{ key: 'other', label: open.length ? 'Otras etapas' : 'Negocios abiertos' }] : [])];
  const keyOf = (d) => (isWon(d) ? 'won' : own.some((s) => s.key === d.stage) ? d.stage : 'other');
  const weight = (d) => (isWon(d) ? 1 : dealStageProb(pipelineOf(d), d.stage) / 100);
  const out = withGoals(f, rows.map(ownerOf)).map((owner) => {
    const mine = rows.filter((d) => ownerOf(d) === owner);
    const parts = Object.fromEntries(series.map((s) => [s.key, sum(mine.filter((d) => keyOf(d) === s.key), (d) => amountOf(d) * weight(d))]));
    return { owner, parts, total: sum(Object.values(parts), Number), goal: goalBetween(ownerGoal(f, owner), p.start, p.end) };
  }).filter((r) => r.total || r.goal).sort((a, b) => b.total - a.total);
  return { p, series, rows: out };
}
// ---------- pantalla «Metas» (reports/goals/, 18-dic-2026) ----------
// Quita las metas de un pipeline (al eliminar su meta de ingresos).
export function removeSalesGoals(pipeline) {
  const next = { ...salesGoals() };
  delete next[pipeline];
  if (settingsLive()) setSetting(GOALS_KEY, next, { scope: 'global' });
  else localStorage.setItem(GOALS_KEY, JSON.stringify(next));
}
// Lo logrado para una meta entre `start` y `end`: el equipo entero, o un vendedor con `owner`.
//   ingresos: importe de los negocios ganados por su fecha de cierre · negocios-creados · negocios-ganados ·
//   llamadas: llamadas registradas (las firmadas «Tú» cuentan para el propietario del registro) ·
//   contactos-creados · tickets-creados: por su fecha de creación y su propietario.
export function goalActual(template, { pipeline = '', owner = '' }, start, end) {
  const p = { start, end };
  const f = { pipeline, owner, conditions: [] };
  if (template === 'llamadas') return teamActivities(p, ['call'], f).length;
  if (template === 'contactos-creados' || template === 'tickets-creados') {
    return (template === 'contactos-creados' ? allContacts() : allTickets()).filter((r) => within(r.created, p) && (!owner || ownerOf(r) === owner)).length;
  }
  const deals = dealsFor(f);
  if (template === 'negocios-creados') return deals.filter((d) => within(d.created, p)).length;
  const won = deals.filter((d) => isWon(d) && within(d.closeDate, p));
  return template === 'ingresos' ? Math.round(sum(won, amountOf) * 100) / 100 : won.length;
}

export function quotaAttainment(f) {
  const p = month(f);
  const now = byOwner(dealsFor(f).filter((d) => isWon(d) && within(d.closeDate, p)), amountOf);
  const rows = withGoals(f, now.keys()).map((owner) => ({ owner, current: now.get(owner) || 0, goal: goalBetween(ownerGoal(f, owner), p.start, p.end) })).filter((r) => r.current || r.goal).sort((a, b) => b.current - a.current);
  return { p, rows };
}
const stackByPerson = (rows, keyOf, series) => [...new Set(rows.map((r) => r.person))].map((owner) => {
  const mine = rows.filter((r) => r.person === owner);
  return { owner, parts: Object.fromEntries(series.map((s) => [s.key, mine.filter((r) => keyOf(r) === s.key).length])), total: mine.length };
}).sort((a, b) => b.total - a.total);
export function callResults(f) {
  const p = week(f);
  const outcome = (a) => String((a.extra || {}).outcome || '').trim() || '(Sin valor)';
  // Orden alfabético sobre todas las llamadas: un filtro no cambia el color de los resultados que quedan. Con más de
  // seis resultados distintos, del sexto en adelante se agrupan.
  const all = [...new Set(allActivities().filter((a) => a.type === 'call').map(outcome))].sort((a, b) => a.localeCompare(b, 'es'));
  const own = all.slice(0, all.length > 6 ? 5 : 6);
  const series = [...own.map((k) => ({ key: k, label: k })), ...(all.length > own.length ? [{ key: 'other', label: 'Otros resultados' }] : [])];
  return { p, series, rows: stackByPerson(teamActivities(p, ['call'], f), (a) => (own.includes(outcome(a)) ? outcome(a) : 'other'), series) };
}
export function teamEffort(f) {
  const p = week(f);
  const series = [{ key: 'call', label: 'Llamada' }, { key: 'received', label: 'Correo recibido del contacto' }, { key: 'sent', label: 'Correo enviado al contacto' }, { key: 'task', label: 'Tarea' }];
  const tasks = allTasks().filter((t) => within(t.due, p)).map((t) => ({ type: 'task', person: ownerOf(t) })).filter((t) => !f.owner || t.person === f.owner);
  const rows = [...teamActivities(p, ['call', 'email'], f), ...tasks];
  return { p, series, rows: stackByPerson(rows, (a) => (a.type === 'email' ? (isReceived(a) ? 'received' : 'sent') : a.type), series) };
}
export function openTasks(f, sort = { key: 'due', dir: 1 }) {
  const val = (t) => (sort.key === 'due' ? (dateOf(t.due) || new Date(8640000000000000)).getTime() : sort.key === 'owner' ? ownerOf(t) : String(t[sort.key] || ''));
  return allTasks().filter((t) => t.status !== 'done' && (!f.period || within(t.due, f.period)) && (!f.owner || ownerOf(t) === f.owner))
    .sort((a, b) => { const x = val(a); const y = val(b); return (typeof x === 'number' ? x - y : x.localeCompare(y, 'es')) * sort.dir; });
}
export function teamFeed(f) {
  const p = week(f);
  return { p, rows: teamActivities(p, ['note', 'call', 'email', 'meeting', 'message', 'sms', 'whatsapp', 'linkedin'], f).sort((a, b) => new Date(b.when) - new Date(a.when)).slice(0, 50) };
}
export function quotesCreated(f) {
  const p = month(f);
  const rows = dealsFor(f).filter((d) => String(d.folio_easy_glass ?? '').trim() && within(d.created, p));
  return { p, total: rows.length, rows: [...byOwner(rows, () => 1)].map(([owner, current]) => ({ owner, current })).sort((a, b) => b.current - a.current) };
}

// ---------- gráficas ----------
// Colores de la paleta de Omni (COLORS), en un orden fijo en el que las series vecinas se distinguen.
const SERIES = ['var(--c-link)', COLORS[5], COLORS[2], COLORS[3], COLORS[1], COLORS[6]];
const GRAY = 'var(--c-muted)';
const INK = 'var(--c-text)';
const colorOf = (s, i) => (s.key === 'other' || i >= SERIES.length ? GRAY : SERIES[i]);
const EMPTY = '<p class="viz-empty muted">No hay datos que mostrar en este periodo. Prueba a cambiar el periodo.</p>';
const chips = (list) => `<div class="viz-chips">${list.filter(Boolean).map((c) => { const [label, title] = Array.isArray(c) ? c : [c, '']; return `<span class="tag tag--none"${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</span>`; }).join('')}</div>`;
// `mod`: la forma de la marca en la leyenda, igual que en la gráfica (línea, línea punteada, marca de meta, tenue).
const legend = (items) => `<ul class="viz-legend">${items.map(([label, color, mod]) => `<li><span class="viz-key${mod ? ` viz-key--${mod}` : ''}" style="--k:${color}"></span>${esc(label)}</li>`).join('')}</ul>`;
const tip = (title, rows) => `data-viz-tip="${esc(JSON.stringify({ title, rows }))}"`;
const dataTable = (head, rows) => `<details class="viz-data"><summary>Ver datos</summary><div class="table-wrap"><table class="mini-table"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
// Marcas redondas del eje; `room` deja lugar a la cifra que va al final de la barra.
export function ticksFor(max, count = 6, room = 1, whole = false) {
  const target = max * room || 1;
  const raw = target / count;
  const base = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map((k) => k * base).find((s) => s >= raw * (1 - 1e-9));
  if (whole) step = Math.max(1, Math.ceil(step));
  const out = [0];
  while (out[out.length - 1] < target * (1 - 1e-9)) out.push(Math.round(out.length * step * 1e6) / 1e6);
  return out;
}
const at = (v, top) => `${Math.round((v / top) * 1e4) / 100}%`;

function lineHtml(r) {
  const ticks = ticksFor(Math.max(...r.rows.flatMap((x) => [x.current, x.previous, x.goal]), 0), 7);
  const top = ticks[ticks.length - 1];
  const n = r.rows.length;
  const x = (i) => (((i + 0.5) / n) * 100).toFixed(2);
  const y = (v) => (100 - (v / top) * 100).toFixed(2);
  const step = Math.max(1, Math.ceil(n / 16)); // un mes: una fecha cada 2 días
  const crowded = n / step > 12; // en pantallas angostas se oculta una fecha sí y una no (CSS)
  const points = (key) => r.rows.map((p, i) => [x(i), p[key]]).filter(([, v]) => v !== null);
  const line = (key) => { const pts = points(key); return pts.length ? `<polyline class="is-${key}" points="${pts.map(([px, v]) => `${px},${y(v)}`).join(' ')}" vector-effect="non-scaling-stroke"/>` : ''; };
  const dots = (key) => points(key).map(([px, v]) => `<span class="viz-dot is-${key}" style="left:${px}%;top:${y(v)}%"></span>`).join('');
  const area = () => { const pts = points('previous'); return pts.length ? `<polygon class="is-previous" points="${pts[0][0]},100 ${pts.map(([px, v]) => `${px},${y(v)}`).join(' ')} ${pts[pts.length - 1][0]},100"/>` : ''; };
  const rings = (p) => ['previous', 'current', 'goal'].filter((key) => p[key] !== null).map((key) => `<span class="viz-dot is-${key} is-active" style="left:50%;top:${y(p[key])}%"></span>`).join('');
  const value = (v) => (v === null ? '—' : money(v));
  return `<div class="viz-line" role="img" aria-label="Valor cerrado acumulado, meta y año anterior. Las cifras están en «Ver datos».">
    <div class="viz-line__y">${ticks.map((t) => `<span style="top:${y(t)}%">${esc(moneyAxis(t))}</span>`).join('')}</div>
    <div class="viz-line__plot">
      ${ticks.map((t) => `<span class="viz-grid" style="top:${y(t)}%"></span>`).join('')}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${area()}${line('previous')}${line('goal')}${line('current')}</svg>
      ${r.todayIndex < 0 ? '' : `<span class="viz-today" style="left:${x(r.todayIndex)}%"><span>Hoy</span></span>`}
      ${dots('previous')}${dots('goal')}${dots('current')}
      ${r.rows.map((p, i) => `<span class="viz-hit" style="left:${((i / n) * 100).toFixed(2)}%;width:${(100 / n).toFixed(2)}%" ${tip(p.label, [[value(p.previous), 'El año pasado', GRAY, 'soft'], [value(p.current), 'Valor cerrado', SERIES[0]], ...(r.goal ? [[value(p.goal), 'Meta de ingresos', INK]] : [])])}>${rings(p)}</span>`).join('')}
    </div>
    <div class="viz-line__x">${r.rows.map((p, i) => (i % step ? '' : `<span${crowded && (i / step) % 2 ? ' class="is-extra"' : ''} style="left:${x(i)}%">${esc(p.label)}</span>`)).join('')}</div>
  </div>`;
}

// Si la marca de la meta cae sobre la cifra, la cifra se escribe después de la marca.
const gap = (r, b, top) => { const free = (r.goal || 0) - sum(b.parts, (s) => s.value); return free > 0 && free / top < 0.15 ? ` style="margin-left:${at(free, top)}"` : ''; };
// Barras horizontales por persona. `bars(row)` da las barras (cada una con sus segmentos y su cifra al final).
function barsHtml({ rows, max, whole, axis, bars, note, tipRows, axisTitle, title = 'Propietario del negocio', wide }) {
  const ticks = ticksFor(max, wide ? 8 : 5, whole ? 1.1 : 1.15, whole);
  const top = ticks[ticks.length - 1];
  return `<p class="viz-axis"><strong>${esc(title)}</strong></p>
  <div class="viz-bars">
    <div class="viz-bars__grid" aria-hidden="true">${ticks.map((t) => `<span style="left:${at(t, top)}"></span>`).join('')}</div>
    ${rows.map((r) => `<div class="viz-row" tabindex="0" ${tip(r.owner, tipRows(r))}>
      <span class="viz-row__name"><span>${esc(r.owner)}</span>${note ? note(r) : ''}</span>
      <span class="viz-row__plot">${bars(r).map((b) => `<span class="viz-bar">${b.parts.filter((s) => s.value > 0).map((s) => `<span class="viz-seg${s.soft ? ' is-soft' : ''}" style="width:${at(s.value, top)};--k:${s.color}"></span>`).join('')}<span class="viz-bar__value"${gap(r, b, top)}>${esc(b.end)}</span></span>`).join('')}${r.goal ? `<span class="viz-goal" style="left:${at(r.goal, top)}"></span>` : ''}</span>
    </div>`).join('')}
    <div class="viz-bars__x" aria-hidden="true">${ticks.map((t) => `<span style="left:${at(t, top)}">${esc(axis(t))}</span>`).join('')}</div>
  </div>
  <p class="viz-axis viz-axis--end"><strong>${esc(axisTitle)}</strong></p>`;
}
const goalNote = (done) => (r) => (r.goal ? `<small class="muted">Meta ${esc(money(r.goal))} · ${Math.round((done(r) / r.goal) * 100)} %</small>` : '');
const stackedHtml = (r, { format, ...opts }) => barsHtml({
  ...opts, rows: r.rows, max: Math.max(...r.rows.map((x) => Math.max(x.total, x.goal || 0)), 0),
  bars: (x) => [{ parts: r.series.map((s, i) => ({ value: x.parts[s.key], color: colorOf(s, i) })), end: format(x.total) }],
  tipRows: (x) => [...r.series.filter((s) => x.parts[s.key]).map((s) => [format(x.parts[s.key]), s.label]), [format(x.total), 'Total'], ...(x.goal ? [[format(x.goal), 'Meta']] : [])],
});
const stackedData = (r, format, goal) => dataTable(['Persona', ...r.series.map((s) => s.label), 'Total', ...(goal ? ['Meta'] : [])], r.rows.map((x) => [x.owner, ...r.series.map((s) => format(x.parts[s.key])), format(x.total), ...(goal ? [x.goal ? format(x.goal) : '—'] : [])]));
const stackedLegend = (r) => r.series.map((s, i) => [s.label, colorOf(s, i)]);

const VERBS = { note: ['creó una nota para', 'Nota para'], call: ['registró una llamada con', 'Llamada con'], email: ['envió un correo a', 'Correo a'], meeting: ['programó una reunión con', 'Reunión con'] };
const OTHER_VERB = ['envió un mensaje a', 'Mensaje con'];
const plain = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const recordLabel = (r) => (r ? r.name || `${r.first || ''} ${r.last || ''}`.trim() || r.email : '') || 'un registro eliminado';
function feedHtml(rows) {
  return `<ul class="viz-feed">${rows.map((a) => {
    const rec = recordOf(a);
    const name = `<strong>${esc(recordLabel(rec))}</strong>`;
    const [verb, loose] = VERBS[a.type] || OTHER_VERB;
    const unsigned = isVague(a.who) || isReceived(a); // sin autor conocido no se le atribuye a nadie
    const line = isReceived(a) ? `Correo recibido de ${name}` : unsigned ? `${loose} ${name}` : `<strong>${esc(a.who)}</strong> ${verb} ${name}`;
    const text = plain(a.text);
    const body = `${unsigned ? `<span class="viz-feed__ico" aria-hidden="true">${ACT_ICONS[a.type] || ACT_ICONS.chat}</span>` : ownerAvatarHtml(a.who, 'sm')}<span class="viz-feed__text"><span>${line}</span><small class="muted">${esc(formatDateTime(a.when))}</small>${text ? `<span>${esc(text.length > 220 ? `${text.slice(0, 220)}…` : text)}</span>` : ''}</span>`;
    return `<li>${rec ? `<a href="../${esc(a.recordType)}/record/?id=${Number(a.recordId)}">${body}</a>` : `<div>${body}</div>`}</li>`;
  }).join('')}</ul>`;
}
function tasksHtml(rows, view) {
  const pages = Math.max(1, Math.ceil(rows.length / view.size));
  const page = Math.min(view.page, pages);
  const head = (key, label) => { const on = view.sort.key === key; return `<th aria-sort="${on ? (view.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button class="link-btn" type="button" data-viz-sort="${key}">${label} <span class="ico-13" aria-hidden="true">${on ? (view.sort.dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']) : ACT_ICONS['sort-none']}</span></button></th>`; };
  return `<div class="table-wrap table-wrap--tasks"><table class="mini-table"><thead><tr>${head('type', 'Tipo')}${head('due', 'Fecha de actividad')}<th>Detalles</th>${head('owner', 'Asignada a')}</tr></thead><tbody>${rows.slice((page - 1) * view.size, page * view.size).map((t) => `<tr><td>${esc(t.type || 'Tarea')}</td><td>${t.due ? esc(formatDateTime(t.due)) : '—'}</td><td><a class="viz-task" href="../tasks/record/?id=${Number(t.id)}" title="${esc(t.name)}">${esc(t.name)}</a></td><td>${esc(ownerOf(t))}</td></tr>`).join('')}</tbody></table></div>
  ${pagination({ page, pages, size: view.size, sizes: [5, 10, 25] })}`;
}

// Las nueve tarjetas, en el orden de las capturas del usuario: { title, info, body, wide }.
export function salesTeamCards(f, view) {
  const extra = readyConditions(f.conditions).length;
  const filters = (names, more = 0) => (names.length + more ? [`Filtros (${names.length + more})`, [...names, ...(more ? [`${more} ${more === 1 ? 'condición' : 'condiciones'} en «Filtros avanzados»`] : [])].join(' · ')] : null);
  const byPerson = f.owner ? [`Propietario: ${f.owner}`] : [];
  const onDeals = filters([...(f.pipeline ? [`Pipeline: ${f.pipeline}`] : []), ...byPerson], extra);
  const onPeople = filters(byPerson);
  const WON = 'Negocios en una etapa ganada, por su fecha de cierre, en la moneda de la empresa.';
  const PEOPLE = 'El pipeline y las condiciones de negocios no se aplican aquí.';
  const SIGNED = `Las actividades firmadas como «Tú» cuentan para el propietario del registro. ${PEOPLE}`;
  const CLOSED = `Valor cerrado (${homeCurrency()})`;
  const noGoals = '<p class="viz-note muted">Sin metas para este filtro. <button class="link-btn" type="button" data-dash-goals>Definir metas</button></p>';

  const line = closedVsGoal(f);
  const board = closedByOwner(f);
  const forecast = weightedForecast(f);
  const quota = quotaAttainment(f);
  const calls = callResults(f);
  const effort = teamEffort(f);
  const tasks = openTasks(f, view.sort);
  const feed = teamFeed(f);
  const quotes = quotesCreated(f);

  const lineBody = !line.goal && !line.rows.some((r) => r.current || r.previous) ? EMPTY + noGoals
    : `${legend([['El año pasado', GRAY, 'soft'], ['Valor cerrado', SERIES[0]], ...(line.goal ? [['Meta de ingresos', INK, 'dash']] : [])])}${line.goal ? '' : noGoals}
      <p class="viz-axis"><strong>${esc(CLOSED)}</strong></p>${lineHtml(line)}<p class="viz-axis viz-axis--end"><strong>Fecha de cierre</strong></p>
      ${dataTable(['Fecha', 'Valor cerrado', 'Meta', 'El año pasado'], line.rows.map((r) => [r.label, r.current === null ? '—' : money(r.current), r.goal === null ? '—' : money(r.goal), money(r.previous)]))}`;
  const boardBody = !board.rows.length ? EMPTY
    : `${legend([['El año pasado', GRAY, 'soft'], ['Valor cerrado', SERIES[0]]])}${barsHtml({
      rows: board.rows, wide: true, max: Math.max(...board.rows.flatMap((r) => [r.current, r.previous])), axis: moneyAxis, axisTitle: CLOSED,
      bars: (r) => [...(r.previous ? [{ parts: [{ value: r.previous, color: GRAY, soft: true }], end: money(r.previous) }] : []), ...(r.current || !r.previous ? [{ parts: [{ value: r.current, color: SERIES[0] }], end: money(r.current) }] : [])],
      tipRows: (r) => [[money(r.current), 'Valor cerrado'], [money(r.previous), 'El año pasado']],
    })}${dataTable(['Propietario', 'Valor cerrado', 'El año pasado'], board.rows.map((r) => [r.owner, money(r.current), money(r.previous)]))}`;
  const goalKey = (rows) => (rows.some((r) => r.goal) ? [['Meta', INK, 'mark']] : []);
  const forecastBody = !forecast.rows.length ? EMPTY
    : `${legend([...stackedLegend(forecast), ...goalKey(forecast.rows)])}${stackedHtml(forecast, { wide: true, axis: moneyAxis, format: money, axisTitle: `Importe ponderado (${homeCurrency()})`, note: goalNote((r) => r.total) })}${stackedData(forecast, money, true)}`;
  const quotaBody = !quota.rows.length ? EMPTY + noGoals
    : `${legend([['Valor cerrado', SERIES[0]], ...goalKey(quota.rows)])}${quota.rows.some((r) => r.goal) ? '' : noGoals}${barsHtml({
      rows: quota.rows, wide: true, max: Math.max(...quota.rows.flatMap((r) => [r.current, r.goal])), axis: moneyAxis, axisTitle: CLOSED, note: goalNote((r) => r.current),
      bars: (r) => [{ parts: [{ value: r.current, color: SERIES[0] }], end: money(r.current) }], tipRows: (r) => [[money(r.current), 'Valor cerrado'], [r.goal ? money(r.goal) : '—', 'Meta']],
    })}${dataTable(['Propietario', 'Valor cerrado', 'Meta', 'Logro'], quota.rows.map((r) => [r.owner, money(r.current), r.goal ? money(r.goal) : '—', r.goal ? `${Math.round((r.current / r.goal) * 100)} %` : '—']))}`;
  const people = (r, axisTitle) => (!r.rows.length ? EMPTY : `${legend(stackedLegend(r))}${stackedHtml(r, { whole: true, axis: num, format: num, title: 'Actividad asignada a', axisTitle })}${stackedData(r, num)}`);
  const quotesBody = !quotes.rows.length ? EMPTY
    : `${barsHtml({ rows: quotes.rows, wide: true, whole: true, max: quotes.rows[0].current, axis: num, axisTitle: 'Cantidad de cotizaciones', bars: (r) => [{ parts: [{ value: r.current, color: SERIES[0] }], end: num(r.current) }], tipRows: (r) => [[num(r.current), 'Cotizaciones']] })}${dataTable(['Propietario', 'Cotizaciones'], quotes.rows.map((r) => [r.owner, num(r.current)]))}`;

  return [
    { title: 'Total de negocios cerrados vs. meta', wide: true, info: `${WON} Es el acumulado del periodo; la meta mensual se reparte por día.`, body: chips([`${line.p.label} | ${line.unit}`, 'Comparado con | Año anterior', onDeals]) + lineBody },
    { title: 'Tabla de clasificación de negocios: cantidad cerrada por representante', wide: true, info: WON, body: chips([board.p.label, 'Comparado con | Año anterior', onDeals]) + boardBody },
    { title: 'Previsión ponderada del pipeline', wide: true, info: 'Negocios con fecha de cierre en el periodo: su importe por la probabilidad de su etapa. Los ganados cuentan completos y los perdidos no cuentan. La marca vertical es la meta de cada vendedor.', body: chips([forecast.p.label, onDeals]) + forecastBody },
    { title: 'Logro de cuotas', wide: true, info: `${WON} La marca vertical es la meta de cada vendedor en el periodo.`, body: chips([quota.p.label, onDeals]) + quotaBody },
    { title: 'Resultados de llamadas', info: `Llamadas registradas en la actividad de los registros. Las que solo están en el historial de Twilio son privadas de cada usuario y no se suman. ${SIGNED}`, body: chips([calls.p.label, onPeople]) + people(calls, 'Cantidad de llamadas') },
    { title: 'Esfuerzo realizado por Vendedor', info: `Llamadas y correos registrados, y tareas que vencen en el periodo. ${SIGNED}`, body: chips([effort.p.label, onPeople]) + people(effort, 'Cantidad de actividades') },
    { title: 'Tareas incompletas asignadas a todos los representantes por fecha de actividad', info: `Tareas sin completar, por su fecha de vencimiento. ${PEOPLE}`, body: chips([f.period ? f.period.label : 'Todo', onPeople]) + (tasks.length ? tasksHtml(tasks, view) : EMPTY) },
    { title: 'Actividad del equipo', info: `Notas, llamadas, correos, reuniones y mensajes: los 50 más recientes del periodo. ${PEOPLE}`, body: chips([feed.p.label, onPeople]) + (feed.rows.length ? feedHtml(feed.rows) : EMPTY) },
    { title: 'Número de cotizaciones creadas', wide: true, info: 'Negocios creados en el periodo que tienen «Folio Easy Glass»: se cuenta una cotización por cada uno.', body: chips([quotes.p.label, onDeals]) + quotesBody },
  ];
}
