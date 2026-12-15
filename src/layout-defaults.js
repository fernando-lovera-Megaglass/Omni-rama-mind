// Record page layout: which cards sit in each column, in which sections and tabs.
// Shared by the record page (renders it) and the layout editor (edits it).

// `a`: the demonstrative that agrees with the object («Acerca de este contacto / esta empresa», Paquete B hallazgo 7).
const TYPE_META = {
  contacts: { s: 'Contacto', p: 'Contactos', a: 'este' },
  companies: { s: 'Empresa', p: 'Empresas', a: 'esta' },
  deals: { s: 'Negocio', p: 'Negocios', a: 'este' },
  tickets: { s: 'Ticket', p: 'Tickets', a: 'este' },
  tasks: { s: 'Tarea', p: 'Tareas', a: 'esta' },
};

// Every record shows its tasks card (bulk «Crear tareas» and the task form tie tasks to any of the four objects).
export const ASSOC_KINDS = {
  contacts: ['companies', 'deals', 'tickets', 'tasks'],
  companies: ['contacts', 'deals', 'tickets', 'tasks'],
  deals: ['contacts', 'companies', 'tickets', 'tasks'],
  tickets: ['contacts', 'companies', 'deals', 'tasks'],
  tasks: ['contacts', 'companies', 'deals', 'tickets'],
};

export function cardCatalog(type) {
  const m = TYPE_META[type] || TYPE_META.contacts;
  const cards = {
    about: { label: `Acerca de ${m.a} ${m.s.toLowerCase()}`, desc: `Acerca de ${m.a} ${m.s.toLowerCase()} (valor predeterminado)`, zone: 'left' },
    // Nombres y descripciones en español, con el nombre real de cada tarjeta tal como la pinta la ficha
    // (pedido del usuario, 28-nov-2026: nada en inglés ni cortado en el editor).
    insights: { label: `Resumen de ${m.p.toLowerCase()}`, desc: 'Resumen del registro a partir de sus propiedades y su cronología (valor predeterminado)', zone: 'middle' },
    recent: { label: 'Actividades recientes', desc: 'Actividades recientes del registro (valor predeterminado)', zone: 'middle' },
    highlights: { label: 'Aspectos destacados de los datos', desc: 'Aspectos destacados de los datos (valor predeterminado)', zone: 'middle' },
    sentiment: { label: 'Sentimiento', desc: 'Sentimiento del registro (valor predeterminado)', zone: 'middle' },
    challenges: { label: 'Desafíos', desc: 'Desafíos detectados en el registro (valor predeterminado)', zone: 'middle' },
    positive: { label: 'Comentarios positivos', desc: 'Comentarios positivos del registro (valor predeterminado)', zone: 'middle' },
    missing: { label: 'Datos faltantes', desc: 'Propiedades del registro sin valor (valor predeterminado)', zone: 'middle' },
    duplicates: { label: 'Registros duplicados', desc: 'Posibles duplicados del registro (valor predeterminado)', zone: 'middle' },
    summary: { label: 'Resumen de registros', desc: 'Resumen de registros (valor predeterminado)', zone: 'right' },
    attachments: { label: 'Archivos adjuntos', desc: 'Archivos adjuntos (valor predeterminado)', zone: 'right' },
    // No playbooks exist yet (Paquete B, hallazgo 3): the card is offered but not preinstalled, and it says so.
    playbooks: { label: 'Guías prácticas', desc: 'Guías prácticas del equipo (todavía no hay guías creadas)', zone: 'right' },
  };
  if (type === 'contacts') cards.lead = { label: 'Seguimiento de etapa de lead', desc: 'Seguimiento de etapa de lead (valor predeterminado)', zone: 'right' };
  if (type === 'contacts') cards.sequences = { label: 'Secuencias', desc: 'Inscripciones activas y terminadas del contacto', zone: 'right' };
  if (type === 'companies') {
    cards.parent = { label: 'Empresa matriz', desc: 'Empresa matriz (valor predeterminado)', zone: 'right' };
    cards.subsidiaries = { label: 'Empresas secundarias', desc: 'Empresas secundarias (valor predeterminado)', zone: 'right' };
  }
  (ASSOC_KINDS[type] || []).forEach((k) => {
    const km = TYPE_META[k];
    cards[`assoc-${k}`] = { label: km.p, desc: `Tarjeta de asociación: ${km.p.toLowerCase()} (valor predeterminado)`, zone: 'right', assoc: k };
  });
  // Extra cards available to team views (as in the original editor).
  cards.collaborators = { label: 'Colaboradores', desc: 'Colaboradores (valor predeterminado)', zone: 'left' };
  if (type === 'deals') cards.dealscore = { label: 'Calificación de negocios', desc: 'Calificación de negocios (valor predeterminado)', zone: 'middle' };
  // The deal's line items (deal_line_items), as added from the "Crear negocio" panel.
  if (type === 'deals') cards.lineitems = { label: 'Elementos de pedido', desc: 'Elementos de pedido del negocio (valor predeterminado)', zone: 'right' };
  // No document-integration cards (Google Drive…) until the integration exists: the original never shows an
  // empty «sin contenido» card, so the catalog only offers what the record page can render.
  return cards;
}
// Card ids of older saved layouts that no longer exist (unsupported association cards «x-…» and the Google Drive
// card that had no content): dropped when a layout is read, so neither the record page nor the editor shows them.
const RETIRED_CARDS = new Set(['gdrive']);
const liveCardIds = (ids) => (Array.isArray(ids) ? ids : []).filter((id) => typeof id === 'string' && !id.startsWith('x-') && !RETIRED_CARDS.has(id));

// Layout of a brand-new team view: the original starts with a slimmer page than the default view.
export function teamViewLayout(type, name) {
  const cards = cardCatalog(type);
  const right = (ASSOC_KINDS[type] || []).map((k) => `assoc-${k}`).concat(Object.keys(cards).filter((id) => cards[id].extra));
  return {
    name,
    teams: [],
    isDefault: false,
    left: ['about', 'collaborators'],
    tabs: [
      { id: 'overview', label: 'Información destacada', sections: [{ title: 'Vista general', cards: ['summary'] }, { title: 'Salud', cards: type === 'deals' ? ['dealscore'] : ['sentiment'] }] },
      { id: 'description', label: 'Información', fixed: true },
      { id: 'activity', label: 'Actividades', fixed: true },
    ],
    right,
  };
}
// ---------- Preview panel ("Vista previa" sidebar on the lists) ----------
export const PREVIEW_PROPS = {
  contacts: ['mobilephone', 'phone', 'email', 'status', 'owner', 'company', 'lifecycle', 'city', 'jobTitle', 'source'],
  companies: ['domain', 'phone', 'owner', 'industry', 'city', 'lifecycle', 'employees', 'revenue'],
  deals: ['amount', 'stage', 'pipeline', 'closeDate', 'owner', 'company', 'priority', 'type', 'created'],
  tickets: ['status', 'priority', 'owner', 'contact', 'source', 'pipeline', 'created'],
  tasks: ['status', 'due', 'type', 'priority', 'owner', 'contact', 'created'],
};
export function previewCatalog(type) {
  const m = TYPE_META[type] || TYPE_META.contacts;
  const cards = {
    about: { label: 'Datos Generales', desc: `Acerca de este objeto ${m.s.toLowerCase()} (valor predeterminado)`, zone: 'right', props: true },
    activity: { label: 'Actividades recientes', desc: `Actividades recientes - ${m.s} (valor predeterminado)`, zone: 'right' },
    upcoming: { label: 'Próximas actividades', desc: `Próximas actividades - ${m.s} (valor predeterminado)`, zone: 'right' },
    summary: { label: 'Resumen de registros', desc: 'Resumen generado automáticamente', zone: 'right' },
    attachments: { label: 'Archivos adjuntos', desc: 'Archivos adjuntos (valor predeterminado)', zone: 'right' },
    tasks: { label: 'Tareas', desc: 'Tareas pendientes del registro', zone: 'right' },
  };
  const assoc = [...(ASSOC_KINDS[type] || [])];
  assoc.forEach((k) => { const km = TYPE_META[k]; cards[`assoc-${k}`] = { label: km.p, desc: `${km.p} Tarjeta de asociación (valor predeterminado)`, zone: 'right', assoc: k }; });
  return cards;
}
export function defaultPreview(type, name = 'Vista predeterminada') {
  // The preview panel keeps its three record cards; the tasks card stays available in its catalogue.
  const assoc = [...(ASSOC_KINDS[type] || [])].filter((k) => k !== 'tasks');
  return { name, teams: [], isDefault: name === 'Vista predeterminada', props: [...(PREVIEW_PROPS[type] || PREVIEW_PROPS.contacts)], left: [], tabs: [], right: ['about', 'activity', 'upcoming', ...assoc.slice(0, 3).map((k) => `assoc-${k}`)] };
}
// ---------- persistence ----------
// Every layout (record page, preview panel, team views and their lists) is kept per user in Supabase through
// the interface-settings store of data.js (user_settings; account_settings for the shared team views) with a
// localStorage copy as the offline / signed-out fallback. data.js binds the store with bindLayoutSettings; until
// it does (or without a session) only localStorage is used.
let settings = null; // { live, get, set }
export function bindLayoutSettings(s) { settings = s; }
const live = () => Boolean(settings && settings.live && settings.live());
function readStored(key) {
  if (live()) { const v = settings.get(key); if (v !== null && v !== undefined) return v; }
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function writeStored(key, value, scope = 'user') {
  if (value === null || value === undefined) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value));
  if (live()) settings.set(key, value, { scope });
}
export const layoutsLive = () => live();
// Solo la copia local (sin el almacén de ajustes): la usan las vistas de equipo cuando la tabla record_views manda.
function writeLocal(key, value) {
  try { if (value === null || value === undefined) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin almacenamiento */ }
}
// Vistas de equipo en la tabla record_views (src/record-views.js, supabase/record_views.sql): data.js enlaza el
// almacén con bindRecordViews y lo inicializa con la sesión; mientras la tabla no esté disponible (modo demo, sin
// sesión o migración sin aplicar) las vistas siguen en el almacén de ajustes / localStorage de arriba.
let viewStore = null;
export function bindRecordViews(store) { viewStore = store; }
const viewsLive = () => Boolean(viewStore && viewStore.isLive && viewStore.isLive());
export const recordViewsLive = () => viewsLive();
const validPreview = (saved) => Boolean(saved && Array.isArray(saved.right) && Array.isArray(saved.props));

export const PREVIEW_KEY = (type, name) => `crm:${type}:preview:${name || 'default'}`;
export function loadPreview(type, name) {
  const saved = name && viewsLive() ? viewStore.layoutOf(type, 'preview', name) : readStored(PREVIEW_KEY(type, name));
  if (validPreview(saved)) return saved;
  return defaultPreview(type, name || 'Vista predeterminada');
}
export function savePreview(type, name, layout) {
  if (name && viewsLive()) {
    writeLocal(PREVIEW_KEY(type, name), layout);
    if (layout === null || layout === undefined) viewStore.remove(type, 'preview', name); else viewStore.save(type, 'preview', { name, layout });
    return;
  }
  writeStored(PREVIEW_KEY(type, name), layout, name ? 'global' : 'user');
  if (!name) writeStored(`crm:${type}:preview-updated`, new Date().toISOString());
}
export function resetPreview(type) {
  writeStored(PREVIEW_KEY(type, null), null);
  writeStored(`crm:${type}:preview-updated`, null);
}

export const VIEW_KEY = (type, name) => `crm:${type}:layout:${name}`;
// El diseño guardado de una vista de equipo: la tabla record_views cuando manda, si no el almacén de ajustes.
const storedViewLayout = (type, name) => (viewsLive() ? viewStore.layoutOf(type, 'record', name) : readStored(VIEW_KEY(type, name)));
export function loadViewLayout(type, name) {
  const saved = storedViewLayout(type, name);
  if (saved && Array.isArray(saved.tabs)) return { ...saved, right: liveCardIds(saved.right), left: Array.isArray(saved.left) ? liveCardIds(saved.left) : ['about'] };
  return teamViewLayout(type, name);
}
// Team views are shared by the account (record_views; before the table, account settings with scope global).
export function saveViewLayout(type, name, layout) {
  if (viewsLive()) { writeLocal(VIEW_KEY(type, name), layout); viewStore.save(type, 'record', { name, layout }); return; }
  writeStored(VIEW_KEY(type, name), layout, 'global');
}
export function deleteViewLayout(type, name) {
  if (viewsLive()) { writeLocal(VIEW_KEY(type, name), null); viewStore.remove(type, 'record', name); return; }
  writeStored(VIEW_KEY(type, name), null, 'global');
}
// The lists of team views shown in Configuración › Objetos (record page views and preview views).
export const VIEWS_LIST_KEY = (type, kind) => `crm:${type}:${kind === 'preview' ? 'previewviews' : 'recordviews'}`;
export function loadViewsList(type, kind, fallback = []) {
  if (viewsLive()) return viewStore.list(type, kind);
  const v = readStored(VIEWS_LIST_KEY(type, kind));
  return Array.isArray(v) ? v : fallback;
}
// Con la tabla: cada entrada de la lista es una fila (nombre, equipos, quién y cuándo); las que ya no están se
// borran. El diseño de cada vista no se toca aquí (saveViewLayout / savePreview).
export function saveViewsList(type, kind, list) {
  const rows = Array.isArray(list) ? list.filter((v) => v && v.name) : [];
  if (viewsLive()) {
    writeLocal(VIEWS_LIST_KEY(type, kind), rows);
    const before = viewStore.list(type, kind);
    rows.forEach((v) => {
      const prev = before.find((p) => p.name === v.name);
      const teams = Array.isArray(v.teams) ? v.teams : [];
      if (!prev || JSON.stringify(prev.teams) !== JSON.stringify(teams) || (v.by || '') !== (prev.by || '')) viewStore.save(type, kind, { name: v.name, teams, by: v.by || '' });
    });
    before.forEach((p) => { if (!rows.some((v) => v.name === p.name)) viewStore.remove(type, kind, p.name); });
    return;
  }
  writeStored(VIEWS_LIST_KEY(type, kind), rows, 'global');
}
// Cambiar el nombre de una vista conservando su diseño (antes el diseño quedaba bajo el nombre viejo).
export function renameRecordView(type, kind, from, to) {
  if (!from || !to || from === to) return;
  const keyOf = kind === 'preview' ? PREVIEW_KEY : VIEW_KEY;
  const local = (() => { try { return JSON.parse(localStorage.getItem(keyOf(type, from))); } catch { return null; } })();
  if (viewsLive()) {
    if (local) { writeLocal(keyOf(type, to), local); writeLocal(keyOf(type, from), null); }
    viewStore.rename(type, kind, from, to);
    return;
  }
  const saved = readStored(keyOf(type, from));
  if (saved) { writeStored(keyOf(type, to), saved, 'global'); writeStored(keyOf(type, from), null, 'global'); }
}
// Los equipos que existen en Omni (Configuración › Usuarios y equipos, clave crm:teams); sin lista guardada, los
// de la cuenta de ejemplo.
export function availableTeams() {
  const v = readStored('crm:teams');
  const names = Array.isArray(v) ? v.map((t) => (t && typeof t === 'object' ? t.name : t)).filter((n) => typeof n === 'string' && n.trim()) : [];
  return names.length ? names : [...TEAMS];
}
// The saved preview panel of the lists (null when the person never customised it: the list keeps its own fields).
export function loadSavedPreview(type, name) {
  const saved = name && viewsLive() ? viewStore.layoutOf(type, 'preview', name) : readStored(PREVIEW_KEY(type, name));
  return validPreview(saved) ? saved : null;
}
// The «Acerca de» card properties of the record page ({ title, keys }): the same setting the record's
// «Personalizar» writes (crm:<type>:cardprops), so the layout editor's pencil and the record agree.
export const CARD_PROPS_KEY = (type) => `crm:${type}:cardprops`;
export function loadCardProps(type) {
  const v = readStored(CARD_PROPS_KEY(type));
  return v && Array.isArray(v.keys) ? v : null;
}
export function saveCardProps(type, card) {
  writeStored(CARD_PROPS_KEY(type), card);
}
// When the default view was last saved («Última actualización» in Configuración › Objetos).
export const layoutUpdatedAt = (type, kind = 'record') => { const v = readStored(kind === 'preview' ? `crm:${type}:preview-updated` : `crm:${type}:layout-updated`); return typeof v === 'string' ? v : null; };

export function defaultLayout(type) {
  const right = ['summary'];
  if (type === 'contacts') right.push('lead');
  if (type === 'companies') right.push('parent', 'subsidiaries');
  (ASSOC_KINDS[type] || []).forEach((k) => right.push(`assoc-${k}`));
  if (type === 'deals') right.push('lineitems');
  right.push('attachments'); // «Guías prácticas» ya no viene preinstalada (Paquete B, hallazgo 3)
  if (type === 'contacts') right.push('sequences');
  return {
    name: 'Vista predeterminada',
    teams: [],
    isDefault: true,
    left: ['about'],
    tabs: [
      {
        id: 'overview',
        label: type === 'companies' ? 'Información' : 'Información destacada',
        sections: [
          { title: 'Vista general', cards: ['insights', 'recent'] },
          { title: 'Salud', cards: ['sentiment', 'challenges', 'positive'] },
          { title: 'Calidad de los datos', cards: ['missing', 'duplicates'] },
        ],
      },
      { id: 'description', label: 'Descripción', fixed: true },
      { id: 'activity', label: 'Actividades', fixed: true },
      { id: 'advanced', label: 'Información avanzada', fixed: true },
    ],
    right,
  };
}

export const LAYOUT_KEY = (type) => `crm:${type}:layout`;

// A saved layout is used only when it is well formed (tabs, right and left lists); anything else falls back.
const validLayout = (saved) => Boolean(saved && Array.isArray(saved.tabs) && Array.isArray(saved.right));
export function loadLayout(type) {
  const saved = readStored(LAYOUT_KEY(type));
  if (validLayout(saved)) return { ...saved, right: liveCardIds(saved.right), left: Array.isArray(saved.left) ? liveCardIds(saved.left) : ['about'] };
  return defaultLayout(type);
}

export function saveLayout(type, layout) {
  writeStored(LAYOUT_KEY(type), layout);
  // Shown as "Última actualización" of the default view in Configuración › Objetos.
  writeStored(`crm:${type}:layout-updated`, new Date().toISOString());
}
// Back to the built-in design (Configuración › Objetos › «Restablecer» and the editor's «Restablecer diseño»).
export function resetLayout(type) {
  writeStored(LAYOUT_KEY(type), null);
  writeStored(`crm:${type}:layout-updated`, null);
}

export const TEAMS = ['Acristala', 'Gerentes', 'JFC cargo destino', 'Mercadotecnia', 'Proyectos', 'SACA', 'Sistemas', 'Ventas en el Extranjero'];

// ---------- which view a member sees ----------
// As in the original: each person sees the record page (and the lists' preview panel) of the team view assigned
// to their team in Configuración › Objetos; without a team, or without a view for it, the default view. data.js
// binds the person's team (bindLayoutTeam); the stored lists decide (the demo seeds of Configuración never do).
let teamSource = null; // () => the current person's team
export function bindLayoutTeam(fn) { teamSource = fn; }
export const currentLayoutTeam = () => { try { return String((teamSource && teamSource()) || '').trim(); } catch { return ''; } };
const sameTeam = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
// The first team view of the stored list ('record' | 'preview') that names `team`.
export function teamViewFor(type, kind, team = currentLayoutTeam()) {
  if (!team) return null;
  return loadViewsList(type, kind, []).find((v) => v && v.name && Array.isArray(v.teams) && v.teams.some((t) => sameTeam(t, team))) || null;
}
// The record page layout: the team view (when it has a saved layout), else the default view (loadLayout).
export function resolveLayout(type, team = currentLayoutTeam()) {
  const view = teamViewFor(type, 'record', team);
  if (view) {
    const saved = storedViewLayout(type, view.name);
    if (validLayout(saved)) return { ...saved, right: liveCardIds(saved.right), left: Array.isArray(saved.left) ? liveCardIds(saved.left) : ['about'], teamView: view.name };
  }
  return loadLayout(type);
}
// The lists' preview panel: the team preview view, else the saved default (null when never customised).
export function resolvePreview(type, team = currentLayoutTeam()) {
  const view = teamViewFor(type, 'preview', team);
  if (view) { const saved = loadSavedPreview(type, view.name); if (saved) return { ...saved, teamView: view.name }; }
  return loadSavedPreview(type);
}
export { TYPE_META };
