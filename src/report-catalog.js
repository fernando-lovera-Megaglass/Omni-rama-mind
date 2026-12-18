// Catálogo de Informes: los informes predeterminados de Omni, las plantillas de panel, quién puede usar cada panel y
// los datos de uso (visitas, última vez, etiquetas, favoritos y vistas guardadas). Lo usan «Informes» (reports/list/),
// «Crear panel» (reports/create/) y los paneles (reports/). Pedido del usuario con capturas, 17-dic-2026.
// Hecho por: Orlando Genaro Flores.
import { accessIdentity, settingsLive, getSetting, setSetting, settingKeys } from './data.js';

// ---------- informes predeterminados ----------
// La clave es «plantilla:posición», la misma de las tarjetas de src/reports.js. `kind`: el dibujo de la miniatura.
export const AREAS = { marketing: 'Marketing', ventas: 'Ventas', servicio: 'Servicio al cliente', ingresos: 'Ingresos' };
export const CARDS = {
  'ventas:0': { name: 'Ingresos cerrados por periodo', area: 'ingresos', kind: 'line', text: 'Importe de los negocios ganados, por su fecha de cierre.' },
  'ventas:1': { name: 'Negocios creados por periodo', area: 'ventas', kind: 'bars', text: 'Cuántos negocios se crearon en cada día, semana o mes.' },
  'ventas:2': { name: 'Contactos por estado del lead', area: 'ventas', kind: 'donut', text: 'Contactos creados en el periodo, según su estado.' },
  'ventas:3': { name: 'Rendimiento por propietario', area: 'ventas', kind: 'table', text: 'Contactos, negocios, ingresos y tasa de cierre de cada propietario.' },
  'ventas:4': { name: 'Llamadas registradas por periodo', area: 'ventas', kind: 'bars', text: 'Cuántas llamadas se registraron en cada día, semana o mes.' },
  'ventas:5': { name: 'Embudo de ventas', area: 'ventas', kind: 'rows', text: 'Negocios abiertos por etapa de un pipeline, con su conversión.' },
  'marketing:0': { name: 'Contactos creados por periodo', area: 'marketing', kind: 'line', text: 'Cuántos contactos se crearon en cada día, semana o mes.' },
  'marketing:1': { name: 'Leads por fuente', area: 'marketing', kind: 'donut', text: 'De dónde llegaron los contactos creados en el periodo.' },
  'marketing:2': { name: 'Contactos por etapa del ciclo de vida', area: 'marketing', kind: 'bars', text: 'En qué etapa están los contactos.' },
  'marketing:3': { name: 'Empresas por sector', area: 'marketing', kind: 'table', text: 'Empresas y contactos nuevos, y negocios abiertos, por sector.' },
  'servicio:0': { name: 'Tickets creados por periodo', area: 'servicio', kind: 'bars', text: 'Cuántos tickets se crearon en cada día, semana o mes.' },
  'servicio:1': { name: 'Tickets por estado', area: 'servicio', kind: 'donut', text: 'Tickets creados en el periodo, según su estado.' },
  'servicio:2': { name: 'Tickets por prioridad', area: 'servicio', kind: 'donut', text: 'Tickets creados en el periodo, según su prioridad.' },
  'servicio:3': { name: 'Tareas por tipo', area: 'servicio', kind: 'table', text: 'Tareas pendientes, vencidas y completadas de cada tipo.' },
  'equipo:0': { name: 'Total de negocios cerrados vs. meta', area: 'ingresos', kind: 'line', wide: true, text: 'Valor cerrado acumulado, comparado con la meta y con el año pasado.' },
  'equipo:1': { name: 'Tabla de clasificación de negocios: cantidad cerrada por representante', area: 'ingresos', kind: 'rows', text: 'Valor cerrado de cada vendedor, comparado con el año pasado.' },
  'equipo:2': { name: 'Previsión ponderada del pipeline', area: 'ingresos', kind: 'rows', text: 'Importe de los negocios por la probabilidad de su etapa.' },
  'equipo:3': { name: 'Logro de cuotas', area: 'ingresos', kind: 'rows', text: 'Valor cerrado de cada vendedor contra su meta.' },
  'equipo:4': { name: 'Resultados de llamadas', area: 'ventas', kind: 'rows', text: 'Llamadas de cada persona, según su resultado.' },
  'equipo:5': { name: 'Esfuerzo realizado por Vendedor', area: 'ventas', kind: 'rows', text: 'Llamadas, correos y tareas de cada persona.' },
  'equipo:6': { name: 'Tareas incompletas asignadas a todos los representantes por fecha de actividad', area: 'ventas', kind: 'table', text: 'Tareas sin completar, por su fecha de vencimiento.' },
  'equipo:7': { name: 'Actividad del equipo', area: 'ventas', kind: 'table', text: 'Lo más reciente: notas, llamadas, correos, reuniones y mensajes.' },
  'equipo:8': { name: 'Número de cotizaciones creadas', area: 'ventas', kind: 'rows', text: 'Negocios creados con Folio Easy Glass, por propietario.' },
};
// ---------- suites de analíticas ----------
// Al abrir una suite en «Examinar», el menú se divide en grupos y la pantalla muestra «Suite de analíticas de …»
// con respuestas rápidas, lo más visto (solo informes con visitas) y los informes preparados por grupo (captura del usuario, 18-dic-2026).
// Un informe puede estar en más de una suite, como en HubSpot. Cada pregunta abre un informe que Omni ya calcula.
export const SUITES = {
  marketing: {
    title: 'Suite de analíticas de marketing', text: 'Informes de marketing predefinidos con los contactos, leads y empresas que entran al CRM.',
    groups: [['Contactos y leads', ['marketing:0', 'marketing:1', 'marketing:2', 'ventas:2']], ['Empresas', ['marketing:3']]],
    questions: [['¿Cuántos contactos se han creado?', 'marketing:0'], ['¿De dónde llegan los leads?', 'marketing:1'], ['¿En qué etapa del ciclo de vida están los contactos?', 'marketing:2'], ['¿Qué sectores tienen más empresas?', 'marketing:3']],
  },
  ventas: {
    title: 'Suite de analíticas de ventas', text: 'Informes de ventas predefinidos con la actividad del equipo, los negocios y la previsión.',
    groups: [
      ['Actividades y leads', ['ventas:4', 'equipo:4', 'equipo:5', 'equipo:6', 'equipo:7', 'ventas:2']],
      ['Negocios', ['ventas:1', 'ventas:5', 'ventas:3', 'equipo:8']],
      ['Previsiones y ventas', ['equipo:2', 'equipo:3', 'equipo:1', 'equipo:0']],
    ],
    questions: [
      ['¿Cuántos negocios se han creado?', 'ventas:1'], ['¿Cuál es el pronóstico de los negocios abiertos?', 'equipo:2'], ['¿Qué vendedor cerró más?', 'equipo:1'],
      ['¿Cuántas llamadas hizo cada vendedor?', 'equipo:4'], ['¿En qué etapa están los negocios abiertos?', 'ventas:5'], ['¿Cuántas cotizaciones creó cada vendedor?', 'equipo:8'],
      ['¿Qué tareas están pendientes?', 'equipo:6'], ['¿Vamos arriba o abajo de la meta?', 'equipo:0'],
    ],
  },
  servicio: {
    title: 'Suite de analíticas de servicio al cliente', text: 'Informes de servicio predefinidos con los tickets y las tareas del equipo.',
    groups: [['Tickets', ['servicio:0', 'servicio:1', 'servicio:2']], ['Tareas', ['servicio:3', 'equipo:6']]],
    questions: [['¿Cuántos tickets se han creado?', 'servicio:0'], ['¿Cuántos tickets siguen abiertos?', 'servicio:1'], ['¿Cuántos tickets son de prioridad alta?', 'servicio:2']],
  },
  ingresos: {
    title: 'Suite de analíticas de ingresos', text: 'Informes de ingresos predefinidos con lo cerrado, la meta y la previsión.',
    groups: [['Ingresos cerrados', ['ventas:0', 'equipo:0', 'equipo:1']], ['Previsión y cuotas', ['equipo:2', 'equipo:3']]],
    questions: [['¿Cuánto se ha cerrado?', 'ventas:0'], ['¿Vamos arriba o abajo de la meta?', 'equipo:0'], ['¿Quién va cumpliendo su cuota?', 'equipo:3'], ['¿Cuánto se espera cerrar?', 'equipo:2']],
  },
};
export const suiteCards = (suite) => [...new Set(SUITES[suite].groups.flatMap(([, keys]) => keys))];

const range = (template) => Object.keys(CARDS).filter((k) => k.startsWith(`${template}:`));

// ---------- plantillas de panel ----------
// `kpis`: la tira de cifras de ese panel, encima de los informes.
export const PANEL_TEMPLATES = [
  { id: 'comunicaciones', suggested: true, name: 'Vista general de las comunicaciones', text: 'Llamadas, correos y tareas de tu equipo en un solo lugar: cuántas se hacen, con qué resultado y quién las hace.', cards: ['ventas:4', 'equipo:4', 'equipo:5', 'equipo:7', 'equipo:6'] },
  { id: 'datos-crm', suggested: true, name: 'Vista general de los datos del CRM', text: 'Lo que entra al CRM: contactos, empresas, negocios y tickets nuevos, con su fuente, su etapa y su sector.', cards: ['marketing:0', 'ventas:1', 'marketing:1', 'marketing:2', 'marketing:3', 'servicio:1'], kpis: 'ventas' },
  { id: 'pipeline-cuentas', suggested: true, name: 'Vista general del pipeline y de la interacción con las cuentas', text: 'Los negocios abiertos por etapa, lo que se espera cerrar y la actividad más reciente con los clientes.', cards: ['ventas:5', 'equipo:2', 'equipo:7', 'ventas:3', 'equipo:6'] },
  { id: 'leads', suggested: true, name: 'Vista general del pipeline de leads', text: 'De dónde llegan los leads, en qué estado están y cómo avanzan por el pipeline de ventas.', cards: ['marketing:1', 'ventas:2', 'marketing:2', 'ventas:1', 'ventas:5'] },
  { id: 'ventas', name: 'Rendimiento de ventas', text: 'Ingresos cerrados, negocios creados, tasa de cierre y rendimiento por propietario.', cards: range('ventas'), kpis: 'ventas' },
  { id: 'equipo', name: 'Ventas del equipo con metas', text: 'Negocios cerrados contra la meta, previsión, cuotas y esfuerzo de cada vendedor.', cards: range('equipo') },
  { id: 'ingresos', name: 'Ingresos y previsión', text: 'Lo cerrado, lo que se espera cerrar y cuánto falta para la meta.', cards: ['equipo:0', 'equipo:2', 'equipo:3', 'equipo:1', 'ventas:0'] },
  { id: 'cotizaciones', name: 'Cotizaciones y cierres', text: 'Las cotizaciones creadas por vendedor junto a los negocios que se cerraron.', cards: ['equipo:8', 'equipo:1', 'ventas:1', 'ventas:5'] },
  { id: 'productividad', name: 'Productividad del equipo', text: 'Qué hizo cada persona y qué le falta por hacer.', cards: ['equipo:5', 'equipo:6', 'ventas:3', 'servicio:3'] },
  { id: 'marketing', name: 'Resumen del rendimiento del marketing', text: 'Contactos y leads nuevos, sus fuentes y las empresas por sector.', cards: range('marketing'), kpis: 'marketing' },
  { id: 'servicio', name: 'Resumen del servicio al cliente', text: 'Tickets creados, su estado y prioridad, y las tareas pendientes.', cards: range('servicio'), kpis: 'servicio' },
];
// Un panel nuevo («libre»): lleva los informes que se elijan, de cualquier área.
export const panelFrom = (template) => ({ template: 'libre', cards: template ? [...template.cards] : [], kpis: (template && template.kpis) || '', hidden: [], pins: [], order: [], filters: {} });
// Los informes predeterminados que muestra un panel, en su orden.
export function cardsOf(panel) {
  if (panel.template === 'libre') return panel.cards.filter((k) => CARDS[k]);
  const all = range(panel.template);
  const at = (k) => { const i = (panel.order || []).indexOf(k); return i < 0 ? 1e9 : i; };
  return all.filter((k) => !(panel.hidden || []).includes(k)).sort((a, b) => at(a) - at(b));
}
// Agrega un informe predeterminado a un panel: lo muestra si el panel ya lo tenía oculto; si es de otra área, el
// panel pasa a ser «libre» y conserva lo que mostraba.
export function withCard(panel, key) {
  if (panel.template === 'libre') return { cards: [...new Set([...panel.cards, key])] };
  if (key.startsWith(`${panel.template}:`)) return { hidden: (panel.hidden || []).filter((k) => k !== key) };
  return { template: 'libre', kpis: panel.showKpis === false || panel.template === 'equipo' ? '' : panel.template, cards: [...cardsOf(panel), key], hidden: [] };
}

// ---------- acceso a los paneles ----------
// Un panel sin `access` es de este navegador (los de siempre). Con `access` se guarda en los ajustes de la cuenta y lo
// ve el equipo según su modo. La restricción la aplica la pantalla, igual que el acceso a pipelines y segmentos.
export const ACCESS = [
  ['private', 'Limitado solo a superadministradores y propietarios', 'Privado'],
  ['edit', 'Permitir a todos ver y editar', 'Todos pueden editar'],
  ['view', 'Permitir a todos ver', 'Todos pueden ver'],
  ['assign', 'Asignar equipos y usuarios', 'Equipos y usuarios asignados'],
];
export const accessLabel = (panel) => (panel.access ? (ACCESS.find(([k]) => k === panel.access.mode) || ACCESS[0])[2] : 'Solo en este navegador');
const same = (a, b) => Boolean(a) && String(a).toLowerCase() === String(b || '').toLowerCase();
export function canEditPanel(panel, me = accessIdentity()) {
  const a = panel && panel.access;
  if (!a || a.mode === 'edit' || me.admin) return true;
  if (a.ownerEmail ? same(a.ownerEmail, me.email) : same(a.owner, me.name)) return true;
  return a.mode === 'assign' && ((a.emails || []).some((e) => same(e, me.email)) || (a.users || []).some((u) => same(u, me.name)) || (Boolean(me.team) && (a.teams || []).includes(me.team)));
}
export const canViewPanel = (panel, me = accessIdentity()) => (panel.access && panel.access.mode === 'view') || canEditPanel(panel, me);
export const myName = () => { const me = accessIdentity(); return me.name || me.email || 'Tú'; };
export const newAccess = (mode, extra = {}) => { const me = accessIdentity(); return { mode, owner: me.name || me.email, ownerEmail: me.email, ...extra }; };

// ---------- almacén ----------
// Con sesión, los ajustes de la cuenta o los de la persona (Supabase); en modo demo, este navegador.
const readKey = (key) => { if (settingsLive()) return getSetting(key); try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const writeKey = (key, value, scope) => {
  if (settingsLive()) setSetting(key, value, { scope });
  else if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, JSON.stringify(value));
};
// Cada panel compartido es un ajuste aparte, para que dos personas no se pisen al editar paneles distintos.
const PANEL_KEY = 'crm:settings:dashboard:';
export const sharedPanels = {
  list: () => settingKeys(PANEL_KEY).map(readKey).filter((p) => p && p.id && p.access),
  save: (panel) => writeKey(PANEL_KEY + panel.id, panel, 'global'),
  remove: (id) => writeKey(PANEL_KEY + id, null, 'global'),
};

// ---------- uso: visitas, última vez y etiquetas ----------
// `id`: la clave del informe, o «panel:<id>». Los datos son de toda la cuenta.
const META_KEY = 'crm:settings:report-use:';
export const metaOf = (id) => ({ visits: 0, lastAt: '', lastBy: '', updatedAt: '', tags: [], ...(readKey(META_KEY + id) || {}) });
const saveMeta = (id, patch) => writeKey(META_KEY + id, { ...metaOf(id), ...patch }, 'global');
export const recordVisit = (id, now = new Date()) => saveMeta(id, { visits: metaOf(id).visits + 1, lastAt: now.toISOString(), lastBy: myName() });
export const setTags = (id, tags, now = new Date()) => saveMeta(id, { tags: [...new Set(tags.map((t) => t.trim()).filter(Boolean))].slice(0, 20), updatedAt: now.toISOString() });
export const touch = (id, now = new Date()) => saveMeta(id, { updatedAt: now.toISOString() });
export const forget = (id) => writeKey(META_KEY + id, null, 'global');
export const allTags = () => [...new Set(settingKeys(META_KEY).flatMap((k) => (readKey(k) || {}).tags || []))].sort((a, b) => a.localeCompare(b, 'es'));

// ---------- favoritos y vistas de la persona ----------
const FAVORITES_KEY = 'crm:settings:general-report-favorites';
const VIEWS_KEY = 'crm:settings:general-report-views';
export const MAX_VIEWS = 50;
const list = (key) => { const v = readKey(key); return Array.isArray(v) ? v : []; };
export const favorites = () => list(FAVORITES_KEY);
export const isFavorite = (id) => favorites().includes(id);
export const setFavorite = (id, on) => writeKey(FAVORITES_KEY, on ? [...new Set([...favorites(), id])] : favorites().filter((x) => x !== id), 'user');
export const savedViews = () => list(VIEWS_KEY);
export const saveViews = (views) => writeKey(VIEWS_KEY, views.slice(0, MAX_VIEWS), 'user');
