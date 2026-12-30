// Gestión de datos › Integración de datos: the four ways to bring data in (file import, app sync, transfer,
// Data Hub) and the monitor of imports and synchronisations (file imports, app syncs, Data Studio syncs).
import { undoInfo, confirmUndoImport, importHistory, stateLabel } from './import-engine.js';
import { boot } from './page.js';
import { wireMenus, closeMenus, toast } from './shell.js';
import { OWNERS, TODAY, formatDate, tzAbbr, initials, colorFor, strip } from './data.js';
import { CATALOG, loadApps, connectApp, syncApp } from './app-sync.js';
import { consumeCallbackParams } from './gmail.js';
import { emptyStateHtml } from './empty-state.js';

boot({ root: '../', active: 'data', sub: 'Integración de datos', title: 'Integración de datos' });

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const root = document.getElementById('dint-root');
const OBJECTS = [['contacts', 'Contactos'], ['companies', 'Empresas'], ['deals', 'Negocios'], ['tickets', 'Tickets'], ['tasks', 'Tareas']];
const objectLabel = (t) => (OBJECTS.find((o) => o[0] === t) || [t, t])[1];
// Local time with the browser's real zone abbreviation (never a fixed «CST»).
const fmtWhen = (iso) => { const d = new Date(iso); return `${formatDate(iso)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${tzAbbr(d)}`.trim(); };

// ---------- stored imports, connected apps and chosen columns ----------
const IMPORTS_KEY = 'crm:imports';
const COLS_KEY = 'crm:imports:columns';
// Only the account's real imports (the wizard's history, src/import-engine.js): no sample rows, ever.
const imports = () => { const list = importHistory(); return Array.isArray(list) ? list.filter((r) => r && !r.sample) : []; };
const saveImports = (list) => save(IMPORTS_KEY, list);
let appRows = [];
let appLoading = true;
let appError = '';
const busy = new Set();
const apps = () => appRows;
async function refreshApps() {
  appLoading = true;
  try { appRows = await loadApps(); appError = ''; }
  catch (e) { appRows = []; appError = e.message; }
  finally { appLoading = false; renderPane(); if ($('dint-modal').classList.contains('is-open') && $('dint-modal-title').textContent === 'Aplicaciones conectadas') openApps(); }
}
const syncStatus = a => busy.has(a.key) ? 'Sincronizando…' : a.sync?.last_error || a.accountError || (a.sync?.cursor?.page ? 'Lote guardado; quedan más datos' : a.sync?.last_sync_at ? 'Último lote completado' : 'Sin sincronizaciones');
const syncButton = a => `<button class="link-btn" type="button" data-sync="${esc(a.key)}" ${busy.has(a.key) ? 'disabled' : ''}>${a.sync?.cursor?.page ? 'Continuar sincronización' : 'Sincronizar ahora'}</button>`;

// Column labels all in Spanish (Paquete A, hallazgo 4): the table header and «Editar columnas» read the same list.
const COLUMNS = [
  ['name', 'Nombre de la importación', true], ['state', 'Estado de la importación', true], ['newRecords', 'Registros nuevos', true], ['updated', 'Registros actualizados', true],
  ['associations', 'Asociaciones nuevas', true], ['errors', 'Errores', true], ['by', 'Creado por ID de usuario', true], ['when', 'Fecha y hora de creación del objeto', true],
  ['object', 'Objeto', false], ['source', 'Fuente de la importación', false], ['system', 'Sistema de la importación', false],
];
const columns = () => load(COLS_KEY, null) || COLUMNS.filter((c) => c[2]).map((c) => c[0]);
// Numeric columns align to the right by KEY, whatever their position (Paquete A, hallazgo 5).
const NUMERIC = new Set(['newRecords', 'updated', 'associations', 'errors']);

const SYSTEMS = [['', 'Todos'], ['file', 'Importación de archivo'], ['paste', 'Datos pegados'], ['api', 'API'], ['mobile', 'Aplicación móvil']];
const SOURCES = [['', 'Todas'], ['xlsx', 'Archivo .xlsx'], ['xls', 'Archivo .xls'], ['csv', 'Archivo .csv'], ['paste', 'Datos pegados'], ['api', 'API']];
// Import states (specification §9): STARTED, PROCESSING, DONE, FAILED, CANCELED, DEFERRED. One label per state in
// the monitor and in the review page: stateLabel() of import-engine.js (Paquete A, hallazgo 10).
const stateClass = (s) => ({ FAILED: 'dint__dot--error', PROCESSING: 'dint__dot--busy', STARTED: 'dint__dot--busy', DEFERRED: 'dint__dot--wait', CANCELED: 'dint__dot--wait' }[s] || '');
// «Este año» is the calendar year (Paquete A, hallazgo 7), not the last 365 days.
const DATES = [['', 'Cualquier fecha'], ['30', 'Últimos 30 días'], ['90', 'Últimos 90 días'], ['year', 'Este año']];
const systemLabel = (v) => (SYSTEMS.find((s) => s[0] === v) || ['', v])[1];
const sourceLabel = (v) => (SOURCES.find((s) => s[0] === v) || ['', v])[1];

const state = { tab: 'files', q: '', system: '', source: '', by: '', date: '' };
// Coming from "Importar" in a list (as the original does), point at the import card.
const FROM = new URLSearchParams(location.search).get('from');
const FROM_LABELS = { contacts: 'contactos', companies: 'empresas', deals: 'negocios', tickets: 'tickets', tasks: 'tareas' };

const colorOf = (name) => colorFor([...String(name)].reduce((h, c) => h + c.charCodeAt(0), 0));
const avatar = (name) => (name && name !== 'Sin asignar' ? `<span class="dint__who"><span class="avatar avatar--xs" style="background:${colorOf(name)}">${initials(name)}</span>${esc(name)}</span>` : '<span class="muted">—</span>');

// ---------- page ----------
root.innerHTML = `
  <div class="dint__head"><h1>Integración de datos</h1></div>
  <div class="dint__body">
    ${FROM && FROM_LABELS[FROM] ? `<div class="dint__notice" id="dint-notice" role="status"><strong>Importar ${FROM_LABELS[FROM]}:</strong> las importaciones se hacen desde aquí. Elige <em>Importar datos</em> para subir un archivo o pegar datos; abajo verás el historial y el estado de cada importación. <a class="link-btn" href="../${esc(FROM)}/">Volver a ${FROM_LABELS[FROM]}</a></div>` : ''}
    <div class="dint__cards">
      <section class="dint__card${FROM ? ' is-highlight' : ''}">
        <div class="dint__art dint__art--import" aria-hidden="true"><span></span><span></span><span></span></div>
        <h2>Importar un archivo</h2>
        <p>Importación puntual de un archivo directamente al CRM.</p>
        <a class="btn btn--primary btn--pillx" href="./import/${FROM && FROM_LABELS[FROM] ? `?object=${FROM}` : ''}" data-import-link>Importar datos</a>
      </section>
      <section class="dint__card">
        <div class="dint__art dint__art--sync" aria-hidden="true"><span></span><span></span><span></span></div>
        <h2>Sincronizar desde aplicaciones</h2>
        <p>Trae datos de Google al CRM mediante sincronización manual.</p>
        <button class="btn btn--pill" type="button" data-act="apps">Conectar una aplicación</button>
      </section>
      <section class="dint__card">
        <div class="dint__art dint__art--transfer" aria-hidden="true"><span></span><span></span><span></span></div>
        <h2>Transfiere tus datos</h2>
        <p>Transfiere tus datos sin problemas con la herramienta de transferencia inteligente. <button class="link-btn" type="button" data-act="transfer-info">Más información</button></p>
        <button class="btn btn--pill" type="button" data-act="transfer">Transferir datos</button>
      </section>
      <section class="dint__card">
        <span class="tag tag--beta dint__card-tag">Beta</span>
        <div class="dint__art dint__art--hub" aria-hidden="true"><span></span><span></span><span></span></div>
        <h2>Potencia las campañas</h2>
        <p>Unifica los datos de todas las fuentes y actívalos en cualquier lugar de Omni.</p>
        <button class="btn btn--pill" type="button" data-act="datahub">Conocer Data Hub <span class="dint__lock" aria-hidden="true">🔒</span></button>
      </section>
    </div>

    <section class="dint__monitor">
      <div class="dint__monitor-head">
        <h2>Monitoriza las importaciones y sincronizaciones</h2>
        <button class="btn btn--ghost btn--pillx" type="button" data-act="apps">Aplicaciones conectadas</button>
      </div>
      <div class="dint__tabs" role="tablist">
        <button class="dint__tab is-active" type="button" role="tab" data-tab="files">Importaciones de archivos</button>
        <button class="dint__tab" type="button" role="tab" data-tab="apps">Sincronizaciones de aplicaciones</button>
        <button class="dint__tab" type="button" role="tab" data-tab="studio">Sincronizaciones de Data Studio</button>
      </div>
      <div id="dint-pane"></div>
    </section>
  </div>
  <div class="drawer drawer--modal" id="dint-modal" aria-hidden="true">
    <div class="drawer__panel drawer__panel--dialog" role="dialog" aria-labelledby="dint-modal-title">
      <div class="drawer__head drawer__head--light"><h2 id="dint-modal-title"></h2><button class="drawer__close" type="button" data-close aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
      <div class="drawer__body" id="dint-modal-body"></div>
      <div class="drawer__foot" id="dint-modal-foot"></div>
    </div>
  </div>`;

const $ = (id) => document.getElementById(id);

function filteredImports() {
  const q = strip(state.q);
  const list = imports();
  return list.filter((r) => {
    if (q && !strip(r.name).includes(q)) return false;
    if (state.system && r.system !== state.system) return false;
    if (state.source && r.source !== state.source) return false;
    if (state.by && r.by !== state.by) return false;
    if (state.date === 'year') { if (new Date(r.when).getFullYear() !== TODAY.getFullYear()) return false; }
    else if (state.date && (TODAY - new Date(r.when)) / 86400000 > Number(state.date)) return false;
    return true;
  }).sort((a, b) => new Date(b.when) - new Date(a.when));
}

const chip = (key, label, current, options) => `
  <div class="menu">
    <button class="qchip" type="button" aria-haspopup="true" aria-expanded="false" data-chip="${key}">${esc(current ? `${label}: ${(options.find((o) => o[0] === current) || [current, current])[1]}` : label)} <span class="caret"></span></button>
    <div class="menu__panel">${options.map(([v, l]) => `<button class="menu__item${current === v ? ' is-current' : ''}" type="button" data-filter="${key}" data-value="${esc(v)}">${esc(l)}</button>`).join('')}</div>
  </div>`;

function cellHtml(key, r) {
  switch (key) {
    case 'name': return `<a class="dint__name" href="./import/?id=${r.id}">${esc(r.name)}</a>`;
    case 'state': return `<span class="dint__state"><span class="dint__dot ${r.undone ? 'dint__dot--wait' : stateClass(r.state)}"></span>${r.undone ? 'Anulada' : stateLabel(r.state)}</span>`;
    case 'newRecords': return String(r.newRecords);
    case 'updated': return r.updated ? String(r.updated) : '<span class="muted">--</span>';
    case 'associations': return r.associations ? String(r.associations) : '<span class="muted">--</span>';
    case 'errors': return r.errors ? `<a href="./import/?id=${r.id}" title="Ver los errores de esta importación">${r.errors}</a>` : '<span class="muted">--</span>';
    case 'by': return avatar(r.by);
    case 'when': return esc(fmtWhen(r.when));
    case 'object': return esc(objectLabel(r.object));
    case 'source': return esc(sourceLabel(r.source));
    case 'system': return esc(systemLabel(r.system));
    default: return esc(r[key] ?? '');
  }
}

function renderPane() {
  const pane = $('dint-pane');
  document.querySelectorAll('.dint__tab').forEach((t) => t.classList.toggle('is-active', t.dataset.tab === state.tab));
  if (state.tab === 'files') {
    const cols = columns();
    const rows = filteredImports();
    const people = [...new Set(imports().map((r) => r.by))];
    // One compact row (Paquete A, hallazgos 6 y 7): short chip labels on the left (they wrap only if they don't
    // fit), the search box and «Editar columnas» on the right.
    pane.innerHTML = `
      <div class="dint__filters">
        <div class="dint__chips">
          ${chip('system', 'Sistema', state.system, SYSTEMS)}
          ${chip('source', 'Fuente', state.source, SOURCES)}
          ${chip('by', 'Creado por', state.by, [['', 'Todos los usuarios'], ...people.map((p) => [p, p])])}
          ${chip('date', 'Fecha de creación', state.date, DATES)}
        </div>
        <div class="dint__tools">
          <div class="search search--sm dint__search"><input type="search" id="dint-q" value="${esc(state.q)}" placeholder="Buscar" aria-label="Buscar importaciones" /><span class="ico ico--search" aria-hidden="true"></span></div>
          <button class="btn btn--ghost btn--pillx" type="button" data-act="columns">Editar columnas</button>
        </div>
      </div>
      <div class="table-wrap dint__tablewrap">
        <table class="table dint__table">
          <thead><tr>${cols.map((k) => `<th data-key="${k}"${NUMERIC.has(k) ? ' class="dint__num"' : ''}>${esc((COLUMNS.find((c) => c[0] === k) || [k, k])[1])}</th>`).join('')}<th>Acciones</th></tr></thead>
          <tbody>${rows.length ? rows.map((r) => `<tr data-id="${r.id}">${cols.map((k) => `<td data-key="${k}"${NUMERIC.has(k) ? ' class="dint__num"' : ''}>${cellHtml(k, r)}</td>`).join('')}<td><div class="menu"><button class="btn btn--ghost btn--sm" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Acciones de ${esc(r.name)}">Acciones <span class="caret"></span></button><div class="menu__panel"><a class="menu__item" href="./import/?id=${r.id}">Ver detalle</a>${undoInfo(r.id) ? `<button class="menu__item" type="button" data-undo-import="${r.id}">Deshacer importación…</button>` : ''}</div></div></td></tr>`).join('') : `<tr><td colspan="${cols.length + 1}" class="dint__empty">${imports().length
            ? '<span class="muted">No hay importaciones que coincidan con estos filtros.</span>'
            : emptyStateHtml({ art: 'records', compact: true, title: 'Aún no has importado datos', text: 'Las importaciones que hagas aparecerán aquí con su estado, sus recuentos y sus errores. Empieza con Importar datos.', action: { label: 'Importar datos', href: './import/', cls: 'btn--pillx' } })}</td></tr>`}</tbody>
        </table>
      </div>
      <p class="muted dint__count">${rows.length} ${rows.length === 1 ? 'importación' : 'importaciones'}</p>`;
    wireMenus(pane);
    const q = $('dint-q');
    q.addEventListener('input', () => { state.q = q.value.trim(); const pos = q.selectionStart; renderPane(); const nq = $('dint-q'); nq.focus(); nq.setSelectionRange(pos, pos); });
  } else if (state.tab === 'apps') {
    const list = apps().filter((a) => a.connected);
    pane.innerHTML = appLoading ? '<p role="status">Consultando conexiones…</p>' : appError ? `<p role="alert">${esc(appError)}</p><button class="btn" data-reload-apps>Volver a intentar</button>` : list.length
      ? `<p class="muted">Resultados del último lote guardado en Supabase. Consultados incluye registros sin cambios; creados y actualizados son escrituras reales en el CRM.</p><div class="table-wrap"><table class="table"><thead><tr><th>Aplicación / cuenta</th><th>Estado</th><th>Consultados</th><th>Creados</th><th>Actualizados</th><th>Último lote guardado</th><th></th></tr></thead><tbody>${list.map(a=>`<tr data-app="${esc(a.id)}"><td><strong>${esc(a.name)}</strong><br>${esc(a.email)}<p>${esc(a.description)}</p></td><td>${esc(syncStatus(a))}</td><td>${a.sync?.fetched ?? '—'}</td><td>${a.sync?.created ?? '—'}</td><td>${a.sync?.updated ?? '—'}</td><td>${a.sync?.last_sync_at ? esc(fmtWhen(a.sync.last_sync_at)) : 'Nunca'}</td><td>${syncButton(a)}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="muted dint__empty">No hay aplicaciones con permisos de sincronización. Conecta o autoriza tu cuenta de Google.</p>';
  } else {
    pane.innerHTML = `<div class="dint__studio"><span class="tag tag--beta">Beta</span><h3>Sincronizaciones de Data Studio</h3><p class="muted">Data Studio conecta almacenes de datos externos con el CRM. Todavía no hay sincronizaciones configuradas.</p><button class="btn btn--pill" type="button" data-act="datahub">Conocer Data Hub <span class="dint__lock" aria-hidden="true">🔒</span></button></div>`;
  }
}

// ---------- modal ----------
function openModal(title, body, foot = '') {
  $('dint-modal-title').textContent = title;
  $('dint-modal-body').innerHTML = body;
  $('dint-modal-foot').innerHTML = foot;
  $('dint-modal').classList.add('is-open');
  $('dint-modal').setAttribute('aria-hidden', 'false');
}
function closeModal() {
  $('dint-modal').classList.remove('is-open');
  $('dint-modal').setAttribute('aria-hidden', 'true');
}

// ---------- Data Hub ----------
// «Aumentar de nivel a Data Hub» opens the informative modal of the plan (Paquete A, hallazgo 13), not a toast:
// what Data Hub includes, that this version of Omni doesn't include it, and what can be done meanwhile.
function openDataHub() {
  let m = $('datahub-modal');
  if (!m) {
    m = document.createElement('div');
    m.className = 'bmodal';
    m.id = 'datahub-modal';
    m.innerHTML = `<div class="bmodal__scrim" data-bm="close"></div>
      <div class="bmodal__panel" role="dialog" aria-modal="true" aria-labelledby="datahub-title">
        <div class="bmodal__head"><h3 id="datahub-title">Data Hub</h3><button class="bmodal__close" type="button" data-bm="close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
        <div class="bmodal__body">
          <p>Data Hub unifica los datos de todas tus fuentes (archivos, aplicaciones conectadas y almacenes externos) y los activa en cualquier lugar de Omni.</p>
          <ul class="dint__hublist">
            <li><strong>Sincronizaciones de Data Studio</strong>: conecta almacenes de datos externos con el CRM y mantenlos al día.</li>
            <li><strong>Modelo de datos unificado</strong>: una sola vista de cada contacto y empresa, con deduplicación automática.</li>
            <li><strong>Activación</strong>: usa esos datos en listas, segmentos, workflows y campañas de marketing.</li>
          </ul>
          <p class="muted">Data Hub no está incluido en tu versión de Omni. Mientras tanto puedes importar archivos y sincronizar aplicaciones desde esta página.</p>
        </div>
        <div class="bmodal__foot"><button class="btn btn--primary" type="button" data-bm="close">Entendido</button><a class="btn btn--ghost" href="./import/">Importar datos</a></div>
      </div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target.closest('[data-bm="close"]')) closeDataHub(); });
  }
  m.classList.add('is-open');
  const first = m.querySelector('.bmodal__foot .btn--primary');
  if (first) first.focus();
}
function closeDataHub() {
  const m = $('datahub-modal');
  if (m) m.classList.remove('is-open');
}

// ---------- connected apps ----------
function openApps() {
 const list = appRows.length ? appRows : CATALOG;
 openModal('Aplicaciones conectadas',
  `${appLoading ? '<p role="status">Consultando conexiones…</p>' : appError ? `<p role="alert">${esc(appError)}</p><button class="btn" data-reload-apps>Volver a intentar</button>` : ''}
  ${list.map(a=>`<section><h3>${esc(a.name)}</h3><p>${esc(a.description || 'Disponible próximamente')}</p>${a.connected ? `<p>${esc(a.email)} · ${esc(syncStatus(a))}</p>${syncButton(a)} <button class="link-btn" data-connect-app="${esc(a.id)}">Autorizar de nuevo con Google</button>` : a.scope ? `<button class="btn" data-connect-app="${esc(a.id)}" ${appLoading || appError ? 'disabled' : ''}>Conectar / autorizar con Google</button>` : ''}</section>`).join('')}`,
  '<button class="btn btn--primary" type="button" data-close>Cerrar</button>');
}
async function runSync(key) {
 const a=apps().find(a=>a.key===key);
 if(!a || busy.has(key)) return;
 busy.add(key); renderPane();
 if ($('dint-modal').classList.contains('is-open')) openApps();
 try {
  const result=await syncApp(a);
  toast(`Lote guardado: ${result.fetched} consultados, ${result.created} creados, ${result.updated} actualizados.${result.more ? ' Pulsa Continuar sincronización para el siguiente lote.' : ''}`);
 } catch(e) { toast(`No se completó la sincronización: ${e.message}`); }
 finally { busy.delete(key); await refreshApps(); }
}

// ---------- columns ----------
function openColumns() {
  const current = columns();
  openModal(
    'Editar columnas',
    `<div class="dint__cols">${COLUMNS.map(([k, l]) => `<label class="dint__col"><input type="checkbox" data-col="${k}" ${current.includes(k) ? 'checked' : ''} ${k === 'name' ? 'disabled' : ''} /> ${esc(l)}</label>`).join('')}</div>`,
    '<button class="btn btn--primary" type="button" id="cols-apply">Aplicar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>',
  );
  $('cols-apply').addEventListener('click', () => {
    const picked = COLUMNS.map((c) => c[0]).filter((k) => k === 'name' || $('dint-modal-body').querySelector(`[data-col="${k}"]`).checked);
    save(COLS_KEY, picked);
    closeModal();
    renderPane();
    toast(`${picked.length} columnas aplicadas`);
  });
}

// ---------- events ----------
root.addEventListener('click', (e) => {
  const undo = e.target.closest('[data-undo-import]');
  if (undo) { closeMenus(); if (confirmUndoImport(undo.dataset.undoImport)) renderPane(); return; }
  const tab = e.target.closest('[data-tab]');
  if (tab) { state.tab = tab.dataset.tab; renderPane(); return; }
  const f = e.target.closest('[data-filter]');
  if (f) { state[f.dataset.filter] = f.dataset.value; closeMenus(); renderPane(); return; }
  // (a row's name and its error count link to the real review page ./import/?id=<id>: no static modals)
  const sync = e.target.closest('[data-sync]');
  if (sync) { void runSync(sync.dataset.sync); return; }
  if (e.target.closest('[data-reload-apps]')) { void refreshApps(); return; }
  const connect = e.target.closest('[data-connect-app]');
  if (connect) { connect.disabled=true; connectApp(connect.dataset.connectApp).catch(e=>{toast(e.message);connect.disabled=false;}); return; }
  if (e.target.closest('[data-close]') || e.target === $('dint-modal')) { closeModal(); return; }
  const act = e.target.closest('[data-act]');
  if (!act) return;
  e.preventDefault();
  const a = act.dataset.act;
  if (a === 'import') { location.href = `./import/${FROM && FROM_LABELS[FROM] ? `?object=${FROM}` : ''}`; }
  else if (a === 'apps') openApps();
  else if (a === 'columns') openColumns();
  else if (a === 'transfer') location.href = './import/?transfer=1';
  else if (a === 'transfer-info') location.href = './import/?transfer=1'; // atajo interno al asistente de transferencia (sus instrucciones son la información)
  else if (a === 'datahub') openDataHub();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeDataHub(); } });

wireMenus(root);
renderPane();

const callback = consumeCallbackParams();
if (callback) toast(callback.status === 'connected' ? 'Cuenta autorizada con Google. Consulta sus permisos y sincroniza cuando quieras.' : `Google no autorizó la conexión: ${callback.reason}`);
void refreshApps();
