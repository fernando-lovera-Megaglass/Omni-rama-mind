// Dashboards built from the account's own records (the rows data.js loads from Supabase, or the local
// set when there is no connection): every number is a count or a sum over the selected date range, and
// the "frente al periodo anterior" deltas compare with the same length of time just before it.
import { mountShell, wireMenus, closeMenus, toast } from './shell.js';
import { createDashboardStore } from './dashboards.js';
import { escapeHtml as esc } from './custom-reports.js';
import { mountReportBuilder } from './report-builder.js';
import { ownerHtml } from './owner.js';
import { salesTeamCards } from './sales-dashboard.js';
import { mountDashboardFilters, mountVizTips, readFilters } from './dashboard-filters.js';
import { ACT_ICONS } from './action-icons.js';
import { bindPagination } from './pagination.js';
import { CARDS, accessLabel, canEditPanel, canViewPanel, cardsOf, newAccess, panelFrom, recordVisit, sharedPanels, withCard } from './report-catalog.js';
import { funnelFigures, funnelHtml, funnelSelectHtml } from './funnel.js';
import {
  allContacts, allCompanies, allDeals, allTickets, allTasks, allActivities,
  STATUSES, COLORS, OWNERS, DEAL_STAGES, PRIORITIES, TASK_TYPES, TODAY, formatDate, formatMoney, formatMoneyShort, homeCurrency, isTicketOpen, allTicketStatuses, isClosedStage,
} from './data.js';

mountShell({ root: '../', active: 'reports' });

export const dashboards = createDashboardStore(localStorage, { shared: sharedPanels, canView: canViewPanel, canEdit: canEditPanel });
const params = new URL(window.location.href).searchParams;
const requested = params.get('dash');
const state = { dash: dashboards.get(requested)?.id || dashboards.list()[0].id, range: 30, report: null };
// «?informe=…» (lista de Informes): un solo informe, predeterminado o personalizado, sin guardar nada en los paneles.
const asked = params.get('informe');
if (asked) state.report = { ...panelFrom(), id: 'informe', name: CARDS[asked]?.name || 'Informe', cards: CARDS[asked] ? [asked] : [], pins: CARDS[asked] ? [] : [asked], custom: !CARDS[asked] };
const canEdit = () => !state.report && dashboards.canEdit(state.dash);
const savePanel = (patch) => { if (state.report) Object.assign(state.report, patch); else dashboards.update(state.dash, patch); };
let builder;
let availableCards = [];
// «Ventas Extranjero»: la página y el orden de su tabla de tareas.
const teamView = { page: 1, size: 5, sort: { key: 'due', dir: 1 } };
const current = () => state.report || dashboards.get(state.dash);
const keysNow = () => cardsOf(current());
const isTeam = () => current().template === 'equipo' || (current().template === 'libre' && keysNow().some((k) => k.startsWith('equipo:')));
// El rango de fechas de la cabecera: lo usan todos los informes menos los de ventas del equipo, que tienen sus filtros.
const usesRange = () => (current().template === 'libre' ? !state.report?.custom && (Boolean(current().kpis) || current().pins.length > 0 || keysNow().some((k) => !k.startsWith('equipo:'))) : current().template !== 'equipo');
function selectDashboard(id) {
  document.getElementById('restore-reports')?.remove();
  state.dash = id;
  state.report = null;
  const url = new URL(window.location.href); url.searchParams.set('dash', id); url.searchParams.delete('informe');
  window.history.replaceState(null, '', url);
  render();
}
function renderSelector() {
  document.getElementById('dash-menu').innerHTML = `<input type="search" aria-label="Buscar paneles" placeholder="Buscar paneles" data-dash-search><div data-dash-list>${dashboards.list().map(d => `<button class="menu__item" data-dash="${esc(d.id)}">${esc(d.name)}</button>`).join('')}</div><button class="menu__item" data-action="create-dashboard">Crear panel</button>${canEdit() ? `<button class="menu__item" data-action="rename-dashboard">Renombrar panel</button><button class="menu__item" data-action="delete-dashboard" ${dashboards.list().length === 1 ? 'disabled' : ''}>Eliminar panel</button>` : ''}`;
}
const RANGE_LABELS = { 7: 'Últimos 7 días', 30: 'Últimos 30 días', 90: 'Últimos 90 días', 365: 'Este año' };
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DOW = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const DAY = 86400000;

const fmt = (n) => Number(n || 0).toLocaleString('es-ES');
const money = (n) => formatMoney(Math.round(n || 0), homeCurrency());
const moneyShort = (n) => formatMoneyShort(Math.round(n || 0), homeCurrency());
const pct = (part, total) => (total ? `${Math.round((part / total) * 100)} %` : '—');
const sum = (list, f) => list.reduce((s, r) => s + (Number(f(r)) || 0), 0);

// ---------- date range ----------
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const endOfDay = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };
// The selected range ends on the app's reference day (TODAY, the "hoy" of every list) and the previous
// period is the same number of days just before it.
export function period(range) {
  const end = endOfDay(TODAY);
  const start = range === 365 ? new Date(end.getFullYear(), 0, 1) : startOfDay(new Date(TODAY.getTime() - (range - 1) * DAY));
  const len = end.getTime() - start.getTime() + 1;
  return { start, end, prevStart: new Date(start.getTime() - len), prevEnd: new Date(start.getTime() - 1) };
}
const within = (iso, from, to) => {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return !Number.isNaN(t) && t >= from.getTime() && t <= to.getTime();
};
// Bars of the charts: one per day (7 días), per week (30 y 90 días) or per month (este año).
export function buckets(range, start, end) {
  const unit = range === 7 ? 'day' : range === 365 ? 'month' : 'week';
  const list = [];
  let d = new Date(start);
  while (d <= end) {
    let to;
    let label;
    let title;
    if (unit === 'day') { to = endOfDay(d); label = DOW[d.getDay()]; title = formatDate(d); }
    else if (unit === 'week') { to = endOfDay(new Date(d.getTime() + 6 * DAY)); if (to > end) to = end; label = `${d.getDate()} ${MONTHS[d.getMonth()].toLowerCase()}`; title = `Semana del ${formatDate(d)} al ${formatDate(to)}`; }
    else { to = endOfDay(new Date(d.getFullYear(), d.getMonth() + 1, 0)); if (to > end) to = end; label = MONTHS[d.getMonth()]; title = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
    list.push({ from: d, to, label, title });
    d = startOfDay(new Date(to.getTime() + 1));
  }
  return { unit, list, unitLabel: { day: 'día', week: 'semana', month: 'mes' }[unit] };
}
const countBy = (rows, dateOf, bk) => bk.list.map((b) => rows.filter((r) => within(dateOf(r), b.from, b.to)).length);
const sumBy = (rows, dateOf, valueOf, bk) => bk.list.map((b) => Math.round(sum(rows.filter((r) => within(dateOf(r), b.from, b.to)), valueOf)));
const delta = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

// ---------- chart pieces (same look as before) ----------
function kpiHtml(items) {
  return items
    .map(([label, value, d, prevText]) => {
      const trend = d === null || d === undefined
        ? `<span class="kpi__delta is-flat">${prevText || 'Sin datos del periodo anterior'}</span>`
        : `<span class="kpi__delta ${d >= 0 ? 'is-up' : 'is-down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)} % frente al periodo anterior</span>`;
      return `
      <div class="kpi">
        <span class="kpi__label">${label}</span>
        <span class="kpi__value">${value}</span>
        ${trend}
      </div>`;
    })
    .join('');
}

function barChart(values, labels, color = '#006162', titles = labels, format = fmt) {
  const max = Math.max(...values) || 1;
  const empty = values.every((v) => !v);
  return `
    <div class="chart chart--bars${empty ? ' is-empty' : ''}">
      ${values
        .map(
          (v, i) => `
        <div class="bar" title="${titles[i]}: ${format(v)}">
          <div class="bar__fill" style="height:${(v / max) * 100}%;background:${color}"></div>
          <span class="bar__label">${labels[i]}</span>
        </div>`,
        )
        .join('')}
    </div>${empty ? '<p class="chart__empty muted">Sin registros en el periodo seleccionado.</p>' : ''}`;
}

function lineChart(values, color = '#0091ae', titles = [], format = fmt, labels = titles) {
  const w = 600;
  const h = 200;
  const n = values.length;
  const max = Math.max(...values) || 1;
  const x = (i) => (n > 1 ? (i / (n - 1)) * w : w / 2);
  const pts = values.map((v, i) => [x(i), h - (v / max) * (h - 20) - 5]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${d} L${pts[n - 1] ? pts[n - 1][0].toFixed(1) : w},${h} L${pts[0] ? pts[0][0].toFixed(1) : 0},${h} Z`;
  const total = values.reduce((a, b) => a + b, 0);
  return `
    <svg class="chart chart--line" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="g-${color.slice(1)}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".25"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      ${[0.25, 0.5, 0.75].map((f) => `<line x1="0" x2="${w}" y1="${h * f}" y2="${h * f}" stroke="#eaf0f6" stroke-width="1"/>`).join('')}
      <path d="${area}" fill="url(#g-${color.slice(1)})"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>
      ${pts.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${color}"><title>${titles[i] || ''}: ${format(values[i])}</title></circle>`).join('')}
    </svg>
    <div class="chart__axis">${values.map((v, i) => `<span title="${titles[i] || ''}: ${format(v)}">${labels[i] || ''}</span>`).join('')}</div>
    <p class="chart__total muted">Total del periodo: <strong>${format(total)}</strong></p>`;
}

function donut(parts, format = fmt) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  let acc = 0;
  const stops = total
    ? parts
      .map((p, i) => {
        const from = (acc / total) * 360;
        acc += p.value;
        const to = (acc / total) * 360;
        return `${COLORS[i % COLORS.length]} ${from}deg ${to}deg`;
      })
      .join(', ')
    : '#eaf0f6 0deg 360deg';
  return `
    <div class="chart chart--donut">
      <div class="donut" style="background: conic-gradient(${stops})"><span class="donut__hole">${format(total)}</span></div>
      <ul class="legend">
        ${parts.map((p, i) => `<li><span class="legend__dot" style="background:${COLORS[i % COLORS.length]}"></span>${p.label} <strong>${format(p.value)}</strong> <span class="muted">${pct(p.value, total)}</span></li>`).join('')}
      </ul>
    </div>${total ? '' : '<p class="chart__empty muted">Sin registros en el periodo seleccionado.</p>'}`;
}

function tableChart(rows, head) {
  return `
    <table class="mini-table">
      <thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.length ? rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${head.length}" class="muted">Sin registros en el periodo seleccionado.</td></tr>`}</tbody>
    </table>`;
}

// `tools` (optional) sits in the head, between the title and the «⋯» menu: the funnel's pipeline selector.
function card(title, body, wide = false, note = '', tools = '') {
  return `
    <section class="card card--report${wide ? ' card--wide' : ''}">
      <div class="card__head">
        <h2 class="card__title">${title}${note ? ` <span class="card__note muted">${note}</span>` : ''}</h2>
        ${tools ? `<div class="card__tools">${tools}</div>` : ''}
        <div class="menu">
          <button class="icon-btn" type="button" aria-label="Opciones del informe" aria-haspopup="true">${ACT_ICONS.more}</button>
          <div class="menu__panel menu__panel--right">
            <button class="menu__item" type="button" data-action="fullscreen">Ver a pantalla completa</button>
            <button class="menu__item" type="button" data-action="remove">Quitar del panel</button>
          </div>
        </div>
      </div>
      ${body}
    </section>`;
}

// ---------- the numbers behind each dashboard ----------
// Win rate counts won against lost; deals in "Eliminado" are closed but not part of the rate.
const dealClosed = (d) => d.stage === 'won' || d.stage === 'lost';
const taskDoneAt = (t) => t.completedAt || t.due;
const ticketClosedAt = (t) => t.lastActivity || t.created;

export function salesFigures(range) {
  const p = period(range);
  const bk = buckets(range, p.start, p.end);
  const deals = allDeals();
  const contacts = allContacts();
  const inRange = (dateOf) => (r) => within(dateOf(r), p.start, p.end);
  const inPrev = (dateOf) => (r) => within(dateOf(r), p.prevStart, p.prevEnd);
  const created = deals.filter(inRange((d) => d.created));
  const createdPrev = deals.filter(inPrev((d) => d.created));
  const won = deals.filter((d) => d.stage === 'won').filter(inRange((d) => d.closeDate));
  const wonPrev = deals.filter((d) => d.stage === 'won').filter(inPrev((d) => d.closeDate));
  const closed = deals.filter(dealClosed).filter(inRange((d) => d.closeDate));
  const closedPrev = deals.filter(dealClosed).filter(inPrev((d) => d.closeDate));
  const newContacts = contacts.filter(inRange((c) => c.created));
  const newContactsPrev = contacts.filter(inPrev((c) => c.created));
  const revenue = sum(won, (d) => d.amount_in_home_currency ?? d.amount);
  const revenuePrev = sum(wonPrev, (d) => d.amount_in_home_currency ?? d.amount);
  const calls = allActivities().filter((a) => a.type === 'call').filter(inRange((a) => a.when));
  const winRate = closed.length ? won.length / closed.length : null;
  const winRatePrev = closedPrev.length ? wonPrev.length / closedPrev.length : null;
  const owners = OWNERS.filter((o) => o !== 'Sin asignar').map((o) => {
    const oc = newContacts.filter((c) => c.owner === o).length;
    const od = created.filter((d) => d.owner === o).length;
    const ow = won.filter((d) => d.owner === o);
    const ocl = closed.filter((d) => d.owner === o).length;
    return { owner: o, contacts: oc, deals: od, revenue: sum(ow, (d) => d.amount_in_home_currency ?? d.amount), rate: ocl ? ow.length / ocl : null };
  }).filter((o) => o.contacts || o.deals || o.revenue);
  return {
    p, bk, created, createdPrev, won, wonPrev, closed, revenue, revenuePrev, newContacts, newContactsPrev, winRate, winRatePrev, calls, owners,
    revenueSeries: sumBy(won, (d) => d.closeDate, (d) => d.amount_in_home_currency ?? d.amount, bk),
    createdSeries: countBy(created, (d) => d.created, bk),
    callSeries: countBy(calls, (a) => a.when, bk),
    byStatus: Object.entries(STATUSES).map(([key, [label]]) => ({ label, value: newContacts.filter((c) => c.status === key).length })),
  };
}

export function marketingFigures(range) {
  const p = period(range);
  const bk = buckets(range, p.start, p.end);
  const contacts = allContacts();
  const companies = allCompanies();
  const deals = allDeals();
  const inRange = (dateOf) => (r) => within(dateOf(r), p.start, p.end);
  const inPrev = (dateOf) => (r) => within(dateOf(r), p.prevStart, p.prevEnd);
  const isLead = (c) => /^lead/i.test(c.lifecycle || '');
  const newContacts = contacts.filter(inRange((c) => c.created));
  const newContactsPrev = contacts.filter(inPrev((c) => c.created));
  const newCompanies = companies.filter(inRange((c) => c.created));
  const newCompaniesPrev = companies.filter(inPrev((c) => c.created));
  const emails = allActivities().filter((a) => a.type === 'email');
  const sources = [...new Set(contacts.map((c) => c.source).filter(Boolean))];
  const lifecycles = [...new Set(contacts.map((c) => c.lifecycle).filter(Boolean))];
  const industries = [...new Set(companies.map((c) => c.industry).filter(Boolean))];
  return {
    p, bk, newContacts, newContactsPrev, newCompanies, newCompaniesPrev,
    leads: newContacts.filter(isLead).length, leadsPrev: newContactsPrev.filter(isLead).length,
    emails: emails.filter(inRange((a) => a.when)).length, emailsPrev: emails.filter(inPrev((a) => a.when)).length,
    contactSeries: countBy(newContacts, (c) => c.created, bk),
    bySource: sources.map((s) => ({ label: s, value: newContacts.filter((c) => c.source === s).length })).sort((a, b) => b.value - a.value),
    byLifecycle: lifecycles.map((l) => ({ label: l, value: newContacts.filter((c) => c.lifecycle === l).length })),
    byIndustry: industries.map((ind) => {
      const ids = new Set(companies.filter((c) => c.industry === ind).map((c) => Number(c.id)));
      return [ind, newCompanies.filter((c) => c.industry === ind).length, newContacts.filter((c) => ids.has(Number(c.companyId))).length, deals.filter((d) => ids.has(Number(d.companyId)) && !dealClosed(d)).length];
    }).sort((a, b) => b[1] - a[1] || b[2] - a[2]),
  };
}

export function serviceFigures(range) {
  const p = period(range);
  const bk = buckets(range, p.start, p.end);
  const tickets = allTickets();
  const tasks = allTasks();
  const inRange = (dateOf) => (r) => within(dateOf(r), p.start, p.end);
  const inPrev = (dateOf) => (r) => within(dateOf(r), p.prevStart, p.prevEnd);
  const created = tickets.filter(inRange((t) => t.created));
  const createdPrev = tickets.filter(inPrev((t) => t.created));
  const open = tickets.filter(isTicketOpen);
  const closed = tickets.filter((t) => !isTicketOpen(t)).filter(inRange(ticketClosedAt));
  const closedPrev = tickets.filter((t) => !isTicketOpen(t)).filter(inPrev(ticketClosedAt));
  const doneTasks = tasks.filter((t) => t.status === 'done').filter(inRange(taskDoneAt));
  const doneTasksPrev = tasks.filter((t) => t.status === 'done').filter(inPrev(taskDoneAt));
  const dueTasks = tasks.filter(inRange((t) => t.due));
  const overdue = tasks.filter((t) => t.status !== 'done' && t.due && new Date(t.due) < startOfDay(TODAY));
  return {
    p, bk, created, createdPrev, open, closed, closedPrev, doneTasks, doneTasksPrev, dueTasks, overdue,
    createdSeries: countBy(created, (t) => t.created, bk),
    byStatus: allTicketStatuses().map(([k, l]) => ({ label: l, value: created.filter((t) => t.status === k).length })),
    byPriority: PRIORITIES.map(([k, l]) => ({ label: l, value: created.filter((t) => t.priority === k).length })),
    byType: TASK_TYPES.map((ty) => {
      const of = dueTasks.filter((t) => t.type === ty);
      return [ty, of.filter((t) => t.status !== 'done').length, of.filter((t) => t.status !== 'done' && new Date(t.due) < startOfDay(TODAY)).length, of.filter((t) => t.status === 'done').length];
    }),
  };
}

// ---------- rendering ----------
const bar = (bk) => bk.list.map((b) => b.label);
const titles = (bk) => bk.list.map((b) => b.title);

const subtitle = () => {
  const d = current();
  const own = `${d.shared ? 'Compartido' : 'Privado'} · Guardado en este navegador`;
  const period = isTeam() ? readFilters(d.filters).period?.label : '';
  return [d.access ? accessLabel(d) : own, usesRange() ? RANGE_LABELS[state.range] : '', period].filter(Boolean).join(' · ');
};
// Las tarjetas y las cifras de una plantilla; un panel «libre» toma las suyas de varias.
function cardsFor(template) {
  let kpis = '';
  let cards;
  if (template === 'equipo') {
    const f = readFilters(current().filters);
    cards = salesTeamCards(f, teamView).map((c) => card(`${c.title} <span class="viz-info" title="${esc(c.info)}" role="img" aria-label="${esc(c.info)}">${ACT_ICONS.info}</span>`, c.body, c.wide));
  } else if (template === 'ventas') {
    const f = salesFigures(state.range);
    kpis = kpiHtml([
      ['Negocios creados', fmt(f.created.length), delta(f.created.length, f.createdPrev.length), `Periodo anterior: ${fmt(f.createdPrev.length)}`],
      ['Ingresos cerrados', moneyShort(f.revenue), delta(f.revenue, f.revenuePrev), `Periodo anterior: ${moneyShort(f.revenuePrev)}`],
      ['Contactos nuevos', fmt(f.newContacts.length), delta(f.newContacts.length, f.newContactsPrev.length), `Periodo anterior: ${fmt(f.newContactsPrev.length)}`],
      ['Tasa de cierre', f.winRate === null ? '—' : pct(f.won.length, f.closed.length), f.winRate !== null && f.winRatePrev !== null ? Math.round((f.winRate - f.winRatePrev) * 100) : null, f.winRate === null ? 'Sin negocios cerrados en el periodo' : 'Sin negocios cerrados en el periodo anterior'],
    ]);
    cards = [
      card(`Ingresos cerrados por ${f.bk.unitLabel}`, lineChart(f.revenueSeries, '#0091ae', titles(f.bk), money, bar(f.bk)), true, `${f.won.length} ${f.won.length === 1 ? 'negocio ganado' : 'negocios ganados'} · ${homeCurrency()}`),
      card(`Negocios creados por ${f.bk.unitLabel}`, barChart(f.createdSeries, bar(f.bk), '#006162', titles(f.bk))),
      card('Contactos por estado del lead', donut(f.byStatus), false, 'contactos creados en el periodo'),
      card('Rendimiento por propietario', tableChart(f.owners.map((o) => [ownerHtml(o.owner), fmt(o.contacts), fmt(o.deals), money(o.revenue), o.rate === null ? '—' : `${Math.round(o.rate * 100)} %`]), ['Propietario', 'Contactos nuevos', 'Negocios creados', 'Ingresos cerrados', 'Tasa de cierre'])),
      card(`Llamadas registradas por ${f.bk.unitLabel}`, barChart(f.callSeries, bar(f.bk), '#006162', titles(f.bk)), true, `${fmt(f.calls.length)} en el periodo`),
      // Snapshot of one pipeline (the one chosen on the card, the default pipeline at first); it ignores the range.
      (() => { const fn = funnelFigures(current().funnelPipeline); return card('Embudo de ventas', funnelHtml(fn), true, 'foto actual del pipeline', funnelSelectHtml(fn)); })(),
    ];
  } else if (template === 'marketing') {
    const f = marketingFigures(state.range);
    kpis = kpiHtml([
      ['Contactos nuevos', fmt(f.newContacts.length), delta(f.newContacts.length, f.newContactsPrev.length), `Periodo anterior: ${fmt(f.newContactsPrev.length)}`],
      ['Leads nuevos', fmt(f.leads), delta(f.leads, f.leadsPrev), `Periodo anterior: ${fmt(f.leadsPrev)}`],
      ['Correos registrados', fmt(f.emails), delta(f.emails, f.emailsPrev), `Periodo anterior: ${fmt(f.emailsPrev)}`],
      ['Empresas nuevas', fmt(f.newCompanies.length), delta(f.newCompanies.length, f.newCompaniesPrev.length), `Periodo anterior: ${fmt(f.newCompaniesPrev.length)}`],
    ]);
    cards = [
      card(`Contactos creados por ${f.bk.unitLabel}`, lineChart(f.contactSeries, '#6a78d1', titles(f.bk), fmt, bar(f.bk)), true),
      card('Leads por fuente', donut(f.bySource), false, 'contactos creados en el periodo'),
      card('Contactos por etapa del ciclo de vida', barChart(f.byLifecycle.map((x) => x.value), f.byLifecycle.map((x) => x.label.split(' ')[0]), '#6a78d1', f.byLifecycle.map((x) => x.label))),
      card('Empresas por sector', tableChart(f.byIndustry.map((r) => [r[0], fmt(r[1]), fmt(r[2]), fmt(r[3])]), ['Sector', 'Empresas nuevas', 'Contactos nuevos', 'Negocios abiertos'])),
    ];
  } else {
    const f = serviceFigures(state.range);
    kpis = kpiHtml([
      ['Tickets abiertos', fmt(f.open.length), null, `${fmt(f.created.filter(isTicketOpen).length)} creados en el periodo`],
      ['Tickets creados', fmt(f.created.length), delta(f.created.length, f.createdPrev.length), `Periodo anterior: ${fmt(f.createdPrev.length)}`],
      ['Tickets cerrados', fmt(f.closed.length), delta(f.closed.length, f.closedPrev.length), `Periodo anterior: ${fmt(f.closedPrev.length)}`],
      ['Tareas completadas', fmt(f.doneTasks.length), delta(f.doneTasks.length, f.doneTasksPrev.length), `Periodo anterior: ${fmt(f.doneTasksPrev.length)}`],
    ]);
    cards = [
      card(`Tickets creados por ${f.bk.unitLabel}`, barChart(f.createdSeries, bar(f.bk), '#f2547d', titles(f.bk)), true),
      card('Tickets por estado', donut(f.byStatus), false, 'tickets creados en el periodo'),
      card('Tickets por prioridad', donut(f.byPriority), false, 'tickets creados en el periodo'),
      card('Tareas por tipo', tableChart(f.byType.map((r) => [r[0], fmt(r[1]), fmt(r[2]), fmt(r[3])]), ['Tipo', 'Pendientes', 'Vencidas', 'Completadas']), false, `con vencimiento en el periodo · ${fmt(f.overdue.length)} vencidas en total`),
    ];
  }

  return { kpis, cards: cards.map((html, i) => ({ key: `${template}:${i}`, html })) };
}

function render() {
  const d = current();
  const free = d.template === 'libre';
  const made = {};
  const part = (template) => (made[template] ??= cardsFor(template));
  document.getElementById('dash-name').textContent = d.name;
  document.getElementById('dash-sub').textContent = subtitle();
  if (state.report) document.getElementById('dash-sub').innerHTML = `${state.report.custom ? 'Informe personalizado' : 'Informe predeterminado'} · <a href="list/">Volver a Informes</a>`;
  document.getElementById('range-btn').innerHTML = `${RANGE_LABELS[state.range]} <span class="caret"></span>`;
  document.getElementById('range-btn').parentElement.hidden = !usesRange();
  for (const name of ['add-report', 'report-library', 'clone']) { const b = document.querySelector(`.page-head [data-action="${name}"]`); if (b) b.hidden = Boolean(state.report) || (name === 'add-report' && !canEdit()); }
  const kpis = free ? (d.kpis ? part(d.kpis).kpis : '') : part(d.template).kpis;
  document.getElementById('kpis').hidden = !kpis;
  document.getElementById('kpis').innerHTML = d.showKpis === false ? '' : kpis;
  availableCards = free ? d.cards.filter((k) => CARDS[k]).map((k) => part(k.split(':')[0]).cards.find((c) => c.key === k)) : part(d.template).cards;
  // A card the saved order does not know yet (added after the dashboard was saved) goes last.
  const position = (key) => { const i = free ? d.cards.indexOf(key) : d.order.indexOf(key); return i < 0 ? 1e9 : i; };
  const ordered = [...availableCards].sort((a,b) => position(a.key) - position(b.key));
  document.getElementById('grid').innerHTML = ordered.filter(c => !current().hidden.includes(c.key)).map(c => c.html.replace('class="card card--report', `data-card-key="${c.key}" class="card card--report`)).join('');
  if (!canEdit()) document.querySelectorAll('#grid [data-action="remove"]').forEach((b) => b.remove());
  if (!document.getElementById('grid').children.length && !current().pins.length) {
    document.getElementById('kpis').innerHTML = '';
    document.getElementById('grid').innerHTML = '<section class="card"><h2>Tu panel está vacío</h2><p>Añade informes para empezar a seguir tus resultados.</p>' + (canEdit() ? '<button class="btn btn--primary" data-action="add-report">Añadir informe</button>' : '') + '</section>';
  }
  renderSelector();
  builder?.renderPins();
  teamFilters.render();
  vizTips.hide();
  if (isTeam()) bindPagination(document.getElementById('grid'), ({ page, size }) => { teamView.page = page; if (size) teamView.size = size; render(); });
  wireMenus();
}
const vizTips = mountVizTips(document.getElementById('grid'));
const { openGoals, ...teamFilters } = mountDashboardFilters({
  bar: document.getElementById('dash-filters'),
  get: () => (isTeam() ? current().filters || {} : null),
  save: (patch) => { teamView.page = 1; savePanel({ filters: { ...(current().filters || {}), ...patch } }); render(); },
});
document.getElementById('grid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-viz-sort]');
  if (!b) return;
  const key = b.dataset.vizSort;
  teamView.sort = { key, dir: teamView.sort.key === key ? -teamView.sort.dir : 1 };
  teamView.page = 1;
  render();
});

document.getElementById('dash-menu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-dash]');
  if (!b) return;
  closeMenus();
  selectDashboard(b.dataset.dash);
});
document.getElementById('range-menu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-range]');
  if (!b) return;
  state.range = Number(b.dataset.range);
  closeMenus();
  render();
});

// The funnel's pipeline selector: the choice is kept with the dashboard, so it survives a reload.
document.getElementById('grid').addEventListener('change', (e) => {
  const sel = e.target.closest('[data-funnel-pipeline]');
  if (!sel) return;
  savePanel({ funnelPipeline: sel.value });
  render();
});
document.getElementById('dash-menu').addEventListener('click', e => { if (e.target.matches('[data-dash-search]')) e.stopPropagation(); });
document.getElementById('dash-menu').addEventListener('input', e => {
  if (!e.target.matches('[data-dash-search]')) return;
  for (const button of document.querySelectorAll('[data-dash]')) button.hidden = !button.textContent.toLocaleLowerCase().includes(e.target.value.toLocaleLowerCase());
});
function dashboardDialog(action) {
  const dialog = document.createElement('dialog'); dialog.className = 'dashboard-dialog';
  const deleting = action === 'delete-dashboard';
  dialog.innerHTML = `<form><h2>${deleting ? 'Eliminar panel' : action === 'create-dashboard' ? 'Crear panel' : 'Renombrar panel'}</h2>${deleting ? `<p>¿Eliminar «${esc(current().name)}»?</p>` : `<label class="field">Nombre<input name="name" required maxlength="120" value="${action === 'create-dashboard' ? '' : esc(current().name)}"></label>${current().access && action !== 'create-dashboard' ? '' : `<label class="field">Visibilidad<select name="shared"><option value="false">Privado</option><option value="true" ${current().shared && action !== 'create-dashboard' ? 'selected' : ''}>Compartido</option></select></label>`}`}${current().access && action !== 'create-dashboard' ? '' : '<p>Este panel se guarda en este navegador. Para compartirlo con tu equipo usa Informes › Crear panel.</p>'}<p role="alert"></p><button class="btn btn--primary" type="submit">${deleting ? 'Eliminar' : 'Guardar'}</button><button class="btn" type="button" data-cancel>Cancelar</button></form>`;
  document.body.append(dialog);
  dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove());
  dialog.querySelector('form').onsubmit = e => {
    e.preventDefault();
    try {
      const form = e.target;
      if (deleting) { dashboards.remove(state.dash); selectDashboard(dashboards.list()[0].id); }
      else if (action === 'create-dashboard') selectDashboard(dashboards.create(form.elements.name.value, form.elements.shared.value === 'true', undefined).id);
      else { if (!form.elements.name.value.trim()) throw new Error('Escribe un nombre.'); dashboards.update(state.dash, { name: form.elements.name.value.trim(), ...(form.elements.shared ? { shared: form.elements.shared.value === 'true' } : {}) }); render(); }
      dialog.close();
    } catch (error) { dialog.querySelector('[role=alert]').textContent = error.message; }
  };
  dialog.showModal();
}
function showAddReports() {
  builder.open();
  document.getElementById('restore-reports')?.remove();
  const host = document.createElement('section'); host.id = 'restore-reports'; host.className = 'card';
  host.innerHTML = '<h2>Informes del panel</h2>';
  // Un panel «libre» acepta cualquier informe predeterminado, de todas las áreas.
  if (current().template === 'libre') for (const [key, c] of Object.entries(CARDS).filter(([k]) => !current().cards.includes(k))) {
    const button = document.createElement('button'); button.className = 'btn btn--ghost'; button.textContent = `Añadir ${c.name}`;
    button.onclick = () => { savePanel(withCard(current(), key)); render(); showAddReports(); };
    host.append(button);
  }
  else for (const c of availableCards.filter(c => current().hidden.includes(c.key))) {
    const doc = document.createElement('div'); doc.innerHTML = c.html;
    const button = document.createElement('button'); button.className = 'btn btn--ghost'; button.textContent = `Añadir ${doc.querySelector('h2').textContent}`;
    button.onclick = () => { dashboards.update(state.dash, { hidden: current().hidden.filter(k => k !== c.key) }); render(); showAddReports(); };
    host.append(button);
  }
  if (host.children.length === 1) host.insertAdjacentHTML('beforeend', '<p>Todos los informes predeterminados están visibles. Elige un informe personalizado en la biblioteca.</p>');
  document.getElementById('grid').after(host);
}
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-action]'); if (!el) return;
  closeMenus();
  try {
    const action = el.dataset.action;
    if (action.endsWith('-dashboard')) dashboardDialog(action);
    else if (action === 'add-report') showAddReports();
    else if (action === 'remove') { const key = el.closest('[data-card-key]').dataset.cardKey; savePanel(current().template === 'libre' ? { cards: current().cards.filter(k => k !== key) } : { hidden: [...new Set([...current().hidden, key])] }); render(); toast('Informe quitado del panel'); }
    else if (action === 'share') { const url = new URL(window.location.href); if (!state.report) url.searchParams.set('dash', state.dash); await navigator.clipboard.writeText(url.href); toast('Enlace copiado'); }
    else if (action === 'clone') { const d = current(); selectDashboard(dashboards.create(`Copia de ${d.name}`, d.shared, d.access ? { ...d, access: newAccess(d.access.mode, { teams: d.access.teams || [], emails: d.access.emails || [], users: d.access.users || [] }) } : d).id); toast('Panel clonado'); }
    else if (action === 'fullscreen') await el.closest('.card--report').requestFullscreen();
  } catch (error) { toast(`No se pudo completar la acción: ${error.message}`); }
});
wireMenus();
render();
export { state, render };
export const customReports = builder = mountReportBuilder({ root: document.querySelector('main'), dashboard: document.getElementById('grid'), wireMenus, closeMenus,
  panelContext: () => ({ ...current(), canEdit: canEdit(), ...(state.report ? { period: undefined, label: 'Todos los registros cargados' } : { period: period(state.range), label: RANGE_LABELS[state.range] }) }),
  migratePins: reports => dashboards.migratePins(reports),
  // En un panel compartido va también una copia del informe: los personalizados son privados de quien los crea.
  togglePin: (id, report) => { const d = current(); const on = !d.pins.includes(id); const pinned = (d.pinned || []).filter(p => p.id !== id); savePanel({ pins: on ? [...d.pins, id] : d.pins.filter(p => p !== id), ...(d.access ? { pinned: on ? [...pinned, { id, name: report.name, config: report.config }] : pinned } : {}) }); render(); },
});
builder.ready.then(() => {
  if (!state.report?.custom) return;
  const report = builder.find(asked);
  if (report) { state.report.name = report.name; recordVisit(asked); } else { state.report.pins = []; state.report.name = 'Informe no disponible'; toast('No se encontró ese informe o es privado de otra persona'); }
  render();
});
if (state.report && !state.report.custom) recordVisit(asked);
if (!state.report) recordVisit(`panel:${state.dash}`);
if (requested && requested !== state.dash) toast('No se encontró ese panel o no tienes acceso');
if (params.get('metas')) openGoals();
if (params.get('crear') === 'informe') builder.create();
