// Metas de Omni (Informes › Metas, reports/goals/): la lista de metas, su tipo y lo logrado en cada periodo.
// Pedido del usuario con capturas de HubSpot, 18-dic-2026. Hecho por: Orlando Genaro Flores.
//
// Cada meta es mensual (la misma cifra cada mes) y tiene una meta del equipo y, si se quiere, una por vendedor.
// Las metas de ingresos son las de siempre (`crm:settings:sales-goals`, una por pipeline): las usan las gráficas
// «Total de negocios cerrados vs. meta» y «Logro de cuotas». Aquí solo se guardan su nombre y sus equipos.
// Las demás (negocios ganados o creados, llamadas) viven en `crm:settings:goals`. Todo es de la cuenta entera.
import { objectSettings, setSetting, settingsLive } from './data.js';
import { salesGoals, saveSalesGoals, removeSalesGoals, goalActual, goalBetween } from './sales-dashboard.js';

export const GOALS_LIST_KEY = 'crm:settings:goals';
// [clave, nombre, descripción, es importe]
export const GOAL_TYPES = [
  ['ingresos', 'Cuota de ingresos', 'Importe de los negocios ganados, por su fecha de cierre. Es la meta de las gráficas «Total de negocios cerrados vs. meta» y «Logro de cuotas».', true],
  ['negocios-ganados', 'Negocios ganados', 'Cuántos negocios se ganaron, por su fecha de cierre.', false],
  ['negocios-creados', 'Negocios creados', 'Cuántos negocios se crearon, por su fecha de creación.', false],
  ['llamadas', 'Llamadas registradas', 'Cuántas llamadas registró cada vendedor.', false],
  ['contactos-creados', 'Contactos creados', 'Cuántos contactos nuevos entraron al CRM, por su fecha de creación.', false],
  ['tickets-creados', 'Tickets creados', 'Cuántos tickets se abrieron, por su fecha de creación.', false],
];
// La página «Plantillas de metas»: categoría, objeto, icono y cómo se mide cada plantilla.
export const CATEGORIES = ['Servicio al cliente', 'Marketing', 'Ventas'];
export const TEMPLATE_INFO = {
  ingresos: { category: 'Ventas', object: 'Negocios', icon: 'deal', how: 'Suma el importe, en la moneda de la empresa, de los negocios en una etapa ganada del pipeline, según su fecha de cierre. Cada vendedor cuenta los negocios de los que es propietario.' },
  'negocios-ganados': { category: 'Ventas', object: 'Negocios', icon: 'deal', how: 'Cuenta los negocios en una etapa ganada, según su fecha de cierre, de un pipeline o de todos.' },
  'negocios-creados': { category: 'Ventas', object: 'Negocios', icon: 'deal', how: 'Cuenta los negocios creados, según su fecha de creación, de un pipeline o de todos.' },
  llamadas: { category: 'Ventas', object: 'Llamadas', icon: 'call', how: 'Cuenta las llamadas registradas en Omni. Las firmadas como «Tú» cuentan para el propietario del registro.' },
  'contactos-creados': { category: 'Marketing', object: 'Contactos', icon: 'users', how: 'Cuenta los contactos creados, según su fecha de creación. Cada vendedor cuenta los contactos de los que es propietario.' },
  'tickets-creados': { category: 'Servicio al cliente', object: 'Tickets', icon: 'ticket', how: 'Cuenta los tickets creados, según su fecha de creación. Cada persona cuenta los tickets de los que es propietaria.' },
};
export const OBJECTS = [...new Set(Object.values(TEMPLATE_INFO).map((t) => t.object))];
export const typeOf = (key) => GOAL_TYPES.find(([k]) => k === key) || GOAL_TYPES[0];
export const isMoney = (key) => typeOf(key)[3];
export const usesPipeline = (key) => ['ingresos', 'negocios-ganados', 'negocios-creados'].includes(key);

const clean = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
const stored = () => objectSettings(GOALS_LIST_KEY);
function write(next) {
  if (settingsLive()) setSetting(GOALS_LIST_KEY, next, { scope: 'global' });
  else localStorage.setItem(GOALS_LIST_KEY, JSON.stringify(next));
}

// Todas las metas. Una meta de ingresos guardada antes de esta pantalla (solo en «Metas mensuales») aparece con el
// nombre «Cuota de ingresos · <pipeline>».
export function listGoals() {
  const own = Object.values(stored()).filter((g) => g && g.id && GOAL_TYPES.some(([k]) => k === g.template));
  const money = salesGoals();
  const covered = new Set(own.filter((g) => g.template === 'ingresos').map((g) => g.pipeline));
  const legacy = Object.keys(money).filter((p) => !covered.has(p)).map((p) => ({ id: `ingresos:${p}`, name: `Cuota de ingresos · ${p}`, template: 'ingresos', pipeline: p, teams: [], fromTemplate: true, created: '' }));
  return [...own, ...legacy].map((g) => {
    const m = g.template === 'ingresos' ? money[g.pipeline] || {} : g;
    return { teams: [], ...g, team: clean(m.team), owners: Object.fromEntries(Object.entries(m.owners || {}).map(([k, v]) => [k, clean(v)]).filter(([, v]) => v)) };
  }).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}
export const getGoal = (id) => listGoals().find((g) => g.id === id);

// Guarda una meta nueva (sin `id`) o cambiada. Devuelve la meta guardada.
export function saveGoal(input, { now = new Date(), by = '' } = {}) {
  const name = String(input.name || '').trim();
  if (!name) throw new Error('Escribe el nombre de la meta.');
  const template = typeOf(input.template)[0];
  const pipeline = usesPipeline(template) ? String(input.pipeline || '') : '';
  if (template === 'ingresos' && !pipeline) throw new Error('Elige el pipeline de la meta de ingresos.');
  const before = input.id ? getGoal(input.id) : null;
  if (template === 'ingresos' && listGoals().some((g) => g.template === 'ingresos' && g.pipeline === pipeline && g.id !== (before && before.id))) {
    throw new Error(`El pipeline «${pipeline}» ya tiene una meta de ingresos. Edítala en lugar de crear otra.`);
  }
  const owners = Object.fromEntries(Object.entries(input.owners || {}).map(([k, v]) => [k, clean(v)]).filter(([, v]) => v));
  const id = before ? before.id : crypto.randomUUID();
  const goal = {
    id, name, template, pipeline, teams: [...new Set(input.teams || [])], fromTemplate: input.fromTemplate ?? (before ? before.fromTemplate : false),
    created: (before && before.created) || now.toISOString(), createdBy: (before && before.createdBy) || by,
  };
  const next = { ...stored() };
  if (before) delete next[before.id];
  if (template === 'ingresos') {
    if (before && before.template === 'ingresos' && before.pipeline !== pipeline) removeSalesGoals(before.pipeline);
    saveSalesGoals(pipeline, { team: input.team, owners });
  } else {
    if (before && before.template === 'ingresos') removeSalesGoals(before.pipeline);
    Object.assign(goal, { team: clean(input.team), owners });
  }
  next[id] = goal;
  write(next);
  return getGoal(id);
}

export function removeGoal(id) {
  const g = getGoal(id);
  if (!g) return;
  if (g.template === 'ingresos') removeSalesGoals(g.pipeline);
  const next = { ...stored() };
  delete next[id];
  write(next);
}

// Meta mensual del equipo: la escrita, o la suma de los vendedores.
export const teamMonthly = (g) => g.team || Object.values(g.owners || {}).reduce((t, v) => t + v, 0);
// Lo logrado y la meta entre `start` y `end`, del equipo o de un vendedor.
export function progressOf(g, start, end, owner = '') {
  const monthly = owner ? (g.owners || {})[owner] || 0 : teamMonthly(g);
  const target = goalBetween(monthly, start, end);
  const actual = goalActual(g.template, { pipeline: g.pipeline, owner }, start, end);
  return { actual, target, pct: target ? Math.round((actual / target) * 100) : null };
}

// Los periodos de un año: el total, sus trimestres o sus meses.
const MONTHS = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];
export const BREAKDOWNS = [['total', 'Total'], ['quarter', 'Por trimestre'], ['month', 'Por mes']];
export function periodsOf(year, breakdown) {
  const span = (m0, m1) => ({ start: new Date(year, m0, 1), end: new Date(year, m1 + 1, 0, 23, 59, 59, 999) });
  if (breakdown === 'quarter') return [0, 1, 2, 3].map((q) => ({ label: `T${q + 1} ${year}`, ...span(q * 3, q * 3 + 2) }));
  if (breakdown === 'month') return MONTHS.map((m, i) => ({ label: `${m} ${year}`, ...span(i, i) }));
  return [{ label: `Total ${year}`, ...span(0, 11) }];
}
export const yearLabel = (year) => `ene. ${year} - dic. ${year}`;
