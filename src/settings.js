import { outcomesPaneHtml, mountOutcomesSettings } from './activity-outcomes-ui.js';
import { ACTIVITY_COMPANY_SETTING, ACTIVITY_RULES_SETTING, ACTIVITY_KINDS, ACTIVITY_RULE_OPTIONS, activityRule } from './activity-associations.js';
import { supabase } from './supabaseClient.js';
import { createSettingsStore, managedSetting } from './settings-store.js';
import { FORECAST_CATEGORIES, stageForecastCategory } from './data.js';
import { ACT_ICONS, OBJECT_ICONS } from './action-icons.js';
import { integrationsPaneHtml, mountIntegrations } from './settings-integrations.js';
import { mountMfaSettings, ssoUnavailable } from './mfa-settings.js';
// Account settings (the gear in the top bar): a full settings tree with a pane per section.
import { boot } from './page.js';
import { toast, wireMenus, closeMenus } from './shell.js';
import { pagination, bindPagination } from './pagination.js';
import { ownerHtml, ownerAvatarHtml } from './owner.js';
import { avatarFor, ME_KEY, saveAvatar, removeAvatar, keysForPerson, gravatarUrl, imageExists } from './avatars.js';
import { openAvatarCropper } from './avatar-crop.js';
import { enhanceKindSelects } from './kind-select.js';
import { ticketPipelines, allTicketStatuses, saveTicketPipelines, CURRENCY_DEFS, CURRENCY_CODES, currencyRates, saveCurrencyRates, homeCurrency, OWNERS, DEAL_STAGES, isClosedStage, TICKET_STATUSES, PIPELINE_KEY, ASSOC_LABELS_KEY, assocLabels, ALL, formatDate, formatMoney, dealPipelines, saveDealPipelines, dealPipelineDefs, saveDealPipelineDefs, newPipelineDef, setField, LIFECYCLES, download, lifecycleDef, saveLifecycleDef, defaultLifecycleDef, applyCompanyAutomation, EXCLUDED_DOMAINS_KEY, EXCLUDED_DOMAINS_MAX, DEFAULT_EXCLUDED_DOMAINS, FREE_EMAIL_DOMAINS, siteDomain, ticketPipelineDefs, saveTicketPipelineDefs, newTicketPipelineDef, ticketPipelineCounts, DEFAULT_TICKET_STATUSES, isLazy, ensureAll } from './data.js';
import { propertyGroups, customProperties, saveCustomProperties, propertyList } from './properties.js';
import { propertyOverride, savePropertyOverride, optionUsage } from './property-options.js';
import { listInvitations, invite, revoke, invitationsEnabled } from './invitations.js';
import { currentUser, signInWithOtp, authMessage, authEnabled } from './auth.js';
import { TEAMS, loadLayout, cardCatalog, loadViewsList, saveViewsList, resetLayout, resetPreview, layoutUpdatedAt, deleteViewLayout, savePreview, renameRecordView } from './layout-defaults.js';
import { STD_VIEWS, defaultTabs } from './std-views.js';
import { getViewStore, TRASH_DAYS, userTeam, tzAbbr, accessIdentity, dbIsLive, teamMembers, mergeTeamMembers } from './data.js';
import { getSignature, setSignature, emailTemplates } from './compose.js';
import { paneHtml as connectedEmailsPane, mountConnectedEmails } from './connected-emails-ui.js';
import { paneChannels as paneIbChannels, paneInboxes as paneIbInboxes, paneAvailability as paneIbAvailability, paneSpam as paneIbSpam, mountInboxSettings } from './inbox-settings-ui.js';
import { ready as inboxSettingsReady } from './inbox-settings.js';
import { dealTagsPaneHtml, pipelineTagsHtml, mountDealTags } from './deal-tags-ui.js';
import { ticketTagsPaneHtml, ticketPipelineTagsHtml, mountTicketTags } from './ticket-tags-ui.js';
import { ready as ticketTagsReady } from './ticket-tags.js';
import { createFormChoices, createFormKey } from './create-form-fields.js';
import { ready as productsReady, products, productById, productsLive, createProduct, updateProduct, deleteProduct, validateProduct } from './products-data.js';
import { TICKET_PIPE_RULES, TICKET_PIPE_AUTOS, TICKET_REQUIRED_PROPS } from './ticket-rules.js';
import { tagsForPipeline, ready as dealTagsReady } from './deal-tags.js';
import { twilioPaneHtml, mountTwilioPane, twilioReady } from './twilio-ui.js';
import { getTheme, setTheme } from './theme.js';
import { ready as emailsReady } from './connected-emails.js';
import { notificationPermission, requestNotificationPermission } from './task-reminders.js';

boot({ root: '../', active: 'none', sub: '', title: 'Configuración' });
document.body.classList.add('app--settings-page');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const settingsStore = createSettingsStore({ client: supabase, storage: localStorage,
  onError: () => toast('Ajustes sin sincronizar. Revisa tu conexión o permisos.') });
await settingsStore.ready;
await settingsStore.flush();
// The signed-in person: the profile's name and e-mail come from here (no hard-coded user).
let authUser = null;
if (supabase) {
  const { data } = await supabase.auth.getSession();
  authUser = data?.session?.user || null;
  const settingsUserId = authUser?.id;
  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user?.id !== settingsUserId) location.reload();
  });
}
window.addEventListener('online', () => { void settingsStore.flush(); });
const load = (k, fb) => {
  if (managedSetting(k)) return settingsStore.load(k, fb);
  try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; }
};
const save = (k, v) => managedSetting(k) ? settingsStore.save(k, v) : localStorage.setItem(k, JSON.stringify(v));
const root = document.getElementById('settings-root');
const OBJECTS = [['contacts', 'Contactos'], ['companies', 'Empresas'], ['deals', 'Negocios'], ['tickets', 'Tickets'], ['tasks', 'Tareas']];
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// ---------- navigation tree ----------
const NAV = [
  { title: 'Tus preferencias', items: [['prefs-general', 'General'], ['prefs-notif', 'Notificaciones']] },
  { title: 'Gestión de la organización', items: [['org-accounts', 'Múltiples cuentas'], ['org-copy', 'Copia de recursos']] },
  {
    title: 'Gestión de cuentas',
    items: [
      ['account-defaults', 'Valores predeterminados de la cuenta'],
      ['account-billing', 'Cuenta y facturación', 'ext'],
      ['data-audit', 'Registro de auditoría'],
      ['account-users', 'Usuarios y equipos'],
      ['account-updates', 'Actualizaciones de productos', 'ext'],
      { id: 'account-integrations', label: 'Integraciones', children: [['int-connected', 'Aplicaciones conectadas'], ['int-private', 'Aplicaciones privadas'], ['int-api', 'Clave de API'], ['int-webhooks', 'Webhooks'], ['int-email', 'Integraciones de correo']] },
      ['account-marketplace', 'Descargas del mercado'],
      { id: 'account-tracking', label: 'Seguimiento y analíticas', children: [['track-code', 'Código de seguimiento'], ['track-analytics', 'Analíticas de tráfico'], ['track-domains', 'Dominios'], ['track-utm', 'Parámetros UTM']] },
      ['account-privacy', 'Privacidad y consentimiento'],
      ['account-security', 'Seguridad'],
      ['account-ai', 'IA'],
      ['account-payments', 'Cuenta de pagos'],
    ],
  },
  {
    title: 'Gestión de datos',
    items: [
      ['data-objects', 'Objetos'],
      ['data-properties', 'Propiedades'],
      ['data-import', 'Importar y exportar'],
      ['data-quality', 'Calidad de los datos'],
      ['data-enrich', 'Enriquecimiento de datos'],
      ['data-sync', 'Sincronización de datos'],
    ],
  },
  {
    title: 'Herramientas',
    items: [
      { id: 'tools-marketing', label: 'Marketing', children: [['mk-email', 'Correo'], ['mk-forms', 'Formularios'], ['mk-ads', 'Anuncios'], ['mk-social', 'Redes sociales']] },
      { id: 'tools-content', label: 'Contenido', children: [['ct-pages', 'Páginas'], ['ct-blog', 'Blog'], ['ct-domains', 'Dominios y URL']] },
      { id: 'tools-sales', label: 'Ventas', children: [['sl-deals', 'Negocios'], ['sl-quotes', 'Cotizaciones'], ['sl-meetings', 'Reuniones'], ['sl-products', 'Productos'], ['sl-templates', 'Plantillas y firma']] },
      { id: 'tools-service', label: 'Servicio', children: [['sv-tickets', 'Tickets'], ['sv-surveys', 'Encuestas de feedback'], ['sv-kb', 'Base de conocimientos']] },
      { id: 'tools-inbox', label: 'Bandeja de entrada', children: [['ib-channels', 'Canales'], ['ib-inboxes', 'Bandejas de entrada'], ['ib-availability', 'Gestión de disponibilidad'], ['ib-spam', 'Lista de permitidos y denegados']] },
      ['tools-calling', 'Llamadas'],
      ['tools-payments', 'Pagos'],
    ],
  },
];
const flatItems = () => NAV.flatMap((g) => g.items.flatMap((it) => (Array.isArray(it) ? [it] : it.children)));
const parentOf = (id) => NAV.flatMap((g) => g.items).find((it) => !Array.isArray(it) && it.children.some((c) => c[0] === id));

const state = { section: 'prefs-general', generalTab: 'perfil', propsObject: 'contacts', propsQuery: '', propsGroup: '', objectsTab: 'config', objectsObject: 'deals', open: new Set(), propEdit: null, propDraft: null };
const OBJECT_PAGES = [...OBJECTS, ['products', 'Productos'], ['custom', 'Objetos personalizados']];
function setSection(id) {
  // "#obj-deals" and "#obj-deals:pipelines" open the Objetos page on that object (and tab).
  const m = /^obj-([a-z]+)(?::([a-z]+))?$/.exec(id || '');
  if (m && OBJECT_PAGES.some((o) => o[0] === m[1])) {
    state.objectsObject = m[1];
    state.objectsTab = m[2] || 'config';
    // "#obj-contacts:createform" (enlace «Editar este formulario ↗» de los paneles Crear) abre además el modal.
    if (m[2] === 'createform') { state.objectsTab = 'config'; state.pendingCreateForm = m[1]; }
    id = 'data-objects';
  }
  // "#prefs-general:llamadas" opens General on that tab.
  const g = /^prefs-general(?::([a-z]+))?$/.exec(id || '');
  if (g) { if (g[1]) state.generalTab = g[1]; id = 'prefs-general'; }
  if (id === 'sv-inbox') id = 'ib-inboxes'; // the old Servicio › Bandeja link lands on the new group
  state.section = flatItems().some((it) => it[0] === id) ? id : 'prefs-general';
  const p = parentOf(state.section);
  if (p) state.open.add(p.id);
}
setSection((location.hash || '#prefs-general').slice(1));
// Back from Google's consent screen (?gmail=connected|error): land on General › Correo, where the result shows.
if (/[?&]gmail=/.test(location.search) && state.section !== 'int-connected') { state.section = 'prefs-general'; state.generalTab = 'correo'; }

// ---------- stores ----------
// The profile's defaults come from the signed-in user (name from the sign-up metadata, e-mail, phone); without
// a session the fields start empty. What the person saves here (crm:profile) wins over the defaults.
const userDefaults = () => {
  const meta = (authUser && authUser.user_metadata) || {};
  const [first = '', ...rest] = String(meta.name || meta.full_name || '').trim().split(/\s+/);
  return { first, last: rest.join(' '), email: (authUser && authUser.email) || '', phone: String(meta.phone || authUser?.phone || '') };
};
const profile = () => ({ ...userDefaults(), lang: 'Español', region: 'México y Centroamérica', currency: 'MXN', dial: '+52', ...load('crm:profile', {}) });
// The keys the person's photo is registered under (owner name in the data, full name, e-mail, user id).
const myAvatarKeys = () => { const p = profile(); return keysForPerson({ id: authUser && authUser.id, email: p.email, first: p.first, last: p.last, owners: OWNERS }); };
// Saves the (cropped) picture — Supabase Storage with a session, this browser otherwise — and registers it
// for the person's owner name, so every avatar in the CRM and the top bar switch to the photo at once.
async function applyAvatar(src) {
  const r = await saveAvatar(src, { user: authUser, keys: myAvatarKeys(), owners: OWNERS });
  save('crm:profile', { ...profile(), avatar: r.url });
  render();
  toast(r.uploaded ? 'Imagen de perfil guardada' : r.error ? `Imagen guardada en este navegador; no se pudo subir a Supabase (${r.error})` : 'Imagen de perfil actualizada');
  return r;
}
const notif = () => ({ email_assign: true, email_mention: true, email_digest: false, push_tasks: true, push_deals: true, follow_activity: true, ...load('crm:notif', {}) });
const account = () => ({ name: 'Megaglass', tz: 'America/Mexico_City', currency: 'MXN', lang: 'Español', fiscalYear: 'Enero', ...load('crm:account', {}) });
// The directory of Usuarios y equipos: what this browser keeps (crm:users) and, with a session, the real members
// of public.team_members (their role and state) that it doesn't already have by e-mail (pedido del usuario
// 19-dic-2026, user-propietarios-equipo-real). Without a session, the demo owners as before.
const demoUsers = () => OWNERS.filter((o) => o !== 'Sin asignar').map((o, i) => ({ name: o, email: `${slug(o).replace(/_/g, '.')}@megaglass.us`, team: TEAMS[i % 3], role: i === 0 ? 'Superadministrador' : 'Usuario', status: 'Activo' }));
const users = () => { const base = load('crm:users', demoUsers()); return dbIsLive() ? mergeTeamMembers(base, teamMembers()) : base; };
const teams = () => load('crm:teams', TEAMS.map((t) => ({ name: t })));
const exportsLog = () => load('crm:exports', []);
const setting = (id, defaults) => ({ ...defaults, ...load(`crm:settings:${id}`, {}) });

// ---------- small builders ----------
const REGIONS = { 'México y Centroamérica': ['8 de noviembre de 2026', '08/11/2026', '20:11 CST', '1,234.56'], España: ['8 de noviembre de 2026', '08/11/2026', '20:11 CET', '1.234,56'], 'Estados Unidos': ['November 8, 2026', '11/08/2026', '8:11 PM EST', '1,234.56'], Colombia: ['8 de noviembre de 2026', '08/11/2026', '20:11 COT', '1.234,56'] };
const CURRENCIES = [['MXN', 'Mexican Peso (MXN) MX$'], ['EUR', 'Euro (EUR) €'], ['USD', 'US Dollar (USD) $'], ['COP', 'Colombian Peso (COP) $']];
const DIALS = [['+52', '🇲🇽'], ['+34', '🇪🇸'], ['+1', '🇺🇸'], ['+57', '🇨🇴'], ['+54', '🇦🇷'], ['+56', '🇨🇱'], ['+51', '🇵🇪']];
const HOME_PAGES = ['Panel de informes', 'Contactos', 'Empresas', 'Negocios', 'Tickets', 'Tareas'];
const TIMEZONES = ['(UTC-06:00) Ciudad de México', '(UTC+01:00) Madrid', '(UTC-05:00) Bogotá', '(UTC-05:00) Nueva York', '(UTC-03:00) Buenos Aires'];
const switchRow = (id, key, label, desc, on) => `<label class="srow"><span><strong>${label}</strong><small>${desc}</small></span><input type="checkbox" class="switch" data-setting="${id}" data-key="${key}" ${on ? 'checked' : ''} /></label>`;
function togglePane(id, title, desc, rows, extra = '') {
  const s = setting(id, Object.fromEntries(rows.map((r) => [r[0], r[3]])));
  return `${title ? `<h2>${title}</h2>` : ''}${desc ? `<p class="muted">${desc}</p>` : ''}${rows.map(([k, l, d]) => switchRow(id, k, l, d, s[k])).join('')}${extra}`;
}
const infoList = (title, items) => `<h3>${title}</h3><table class="mini-table stable"><tbody>${items.map(([k, v]) => `<tr><td><strong>${esc(k)}</strong></td><td>${v}</td></tr>`).join('')}</tbody></table>`;
const simpleTable = (head, rows) => `<table class="mini-table stable"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const cardGrid = (items) => `<div class="igrid">${items.map(([n, d, btn]) => `<div class="icard"><div class="icard__logo">${esc(n[0])}</div><div class="icard__text"><strong>${esc(n)}</strong><small>${esc(d)}</small></div>${btn}</div>`).join('')}</div>`;
// Unavailable sections share the existing construction artwork and Omni branding.
const constructionPane = (title) => `<section class="settings-construction" aria-label="${esc(title)}">
  <div class="settings-construction__brand"><img src="../favicon.svg" alt="" width="32" height="32" /><strong>Omni</strong></div>
  <img class="soon__img" src="../en-construccion.png" alt="Ilustración: página en construcción" />
  <h2>${esc(title)}</h2>
  <h3 class="soon__title">Esta página aún está en construcción</h3>
  <p class="soon__text">Esta función todavía no está disponible en Omni.</p>
</section>`;
const unavailableButton = (label, cls = 'btn btn--ghost btn--sm') => `<button class="${cls}" type="button" disabled title="En construcción">${label} · En construcción</button>`;

// ---------- panes: preferences (General with tabs) ----------
function paneGeneral() {
  const tabs = [['perfil', 'Perfil'], ['correo', 'Correo'], ['llamadas', 'Llamadas'], ['calendario', 'Calendario'], ['tareas', 'Tareas'], ['actividades', 'Actividades'], ['seguridad', 'Seguridad'], ['automatizacion', 'Automatización']];
  const body = { perfil: tabPerfil, correo: tabCorreo, llamadas: tabLlamadas, calendario: tabCalendario, tareas: tabTareas, actividades: tabActividades, seguridad: tabSeguridad, automatizacion: tabAutomatizacion }[state.generalTab]();
  return `<h2>General</h2>
    <div class="gtabs">${tabs.map(([k, l]) => `<button type="button" class="${state.generalTab === k ? 'is-active' : ''}" data-general-tab="${k}">${l}</button>`).join('')}</div>
    <p class="muted">Estas preferencias solo se aplican a ti.</p><hr class="cd-sep" />${body}`;
}
function tabActividades() {
  const rules = load(ACTIVITY_RULES_SETTING, {});
  const primaryOnly = OBJECTS.slice(0, 4).every(([type]) => Object.keys(ACTIVITY_KINDS).every(kind => activityRule(rules, type, kind) === 'primary'));
  return `<h3>Actividades</h3><form class="gform" data-save="activity-associations">
    <label><input type="checkbox" name="company" ${primaryOnly ? 'checked' : ''} /> Asociar por defecto las actividades a la empresa principal</label>
    <p class="muted">La casilla aplica empresa principal o ninguna a toda la tabla. Puedes ajustar cada regla y cambiar las asociaciones al registrar cada actividad. El contacto destino de llamadas y correos siempre queda asociado.</p>
    <div style="overflow-x:auto"><table class="table"><thead><tr><th>Tipo de actividad</th>${OBJECTS.slice(0, 4).map(([, label]) => `<th>${label}</th>`).join('')}</tr></thead><tbody>
    ${Object.entries(ACTIVITY_KINDS).map(([kind, label]) => `<tr><th>${label}</th>${OBJECTS.slice(0, 4).map(([type, title]) => `<td><select name="rule-${type}-${kind}" aria-label="${title}: ${label}">${Object.entries(ACTIVITY_RULE_OPTIONS).map(([value, text]) => `<option value="${value}" ${value === (activityRule(rules, type, kind) || 'all') ? 'selected' : ''}>${text}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
    <button class="btn btn--primary" type="submit">Guardar</button></form>`;
}
function tabPerfil() {
  const p = profile();
  const sample = REGIONS[p.region] || REGIONS['México y Centroamérica'];
  // The photo: the registry (Supabase Storage URL or the local copy) first, the profile's stored one otherwise.
  const photo = avatarFor(ME_KEY) || p.avatar || '';
  const initials = ((p.first[0] || '') + (p.last[0] || '')).toUpperCase() || (account().name[0] || 'U').toUpperCase();
  const avatar = photo ? `<span class="avatar avatar--lg avatar--img gavatar__img" style="background-image:url('${esc(photo).replace(/[()]/g, encodeURIComponent)}')" role="img" aria-label="Imagen de perfil"></span>` : `<span class="avatar avatar--lg" style="background:#6a78d1">${esc(initials)}</span>`;
  return `<h3 class="gh">Global</h3><p class="muted">Esto se aplica a todas las cuentas que tienes.</p>
    <form class="gform" data-save="profile">
      <div class="gfield"><label>Imagen de perfil</label><div class="gavatar"><label class="gavatar__pick tip" data-tip="Cambiar imagen">${avatar}<input type="file" id="avatar-file" accept="image/*" hidden /></label><div class="gavatar__actions"><button class="link-btn" type="button" data-act="avatar-pick">Subir una imagen</button><button class="link-btn" type="button" data-act="avatar-gravatar">Usar mi Gravatar</button>${photo ? '<button class="link-btn" type="button" data-act="avatar-rm">Quitar</button>' : ''}</div></div><p class="muted">Se recorta en círculo y se ve en toda la cuenta: menús de propietario, asignaciones, equipos y la barra superior.</p></div>
      <div class="gfield"><label for="pf-first">Nombre</label><input id="pf-first" class="ginput" name="first" value="${esc(p.first)}" /></div>
      <div class="gfield"><label for="pf-last">Apellidos</label><input id="pf-last" class="ginput" name="last" value="${esc(p.last)}" /></div>
      <div class="gfield"><label for="pf-lang">Idioma <span class="info">ⓘ</span></label><select id="pf-lang" class="ginput" name="lang">${['Español', 'Inglés', 'Portugués', 'Francés'].map((l) => `<option ${p.lang === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="gfield"><label for="pf-region">Formato de hora, fecha y número <span class="info">ⓘ</span></label><p class="muted gformat" id="pf-sample">Formato: ${sample[0]}, ${sample[1]}, ${sample[2]} y ${sample[3]}</p><select id="pf-region" class="ginput" name="region">${Object.keys(REGIONS).map((r) => `<option ${p.region === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      <div class="gfield"><label for="pf-currency">Divisa preferida <span class="info">ⓘ</span></label><select id="pf-currency" class="ginput" name="currency">${CURRENCIES.map(([c, l]) => `<option value="${c}" ${p.currency === c ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="gfield"><label for="pf-phone">Número de teléfono</label><p class="muted">Podríamos usar este número de teléfono para contactarte en referencia a eventos de seguridad. Consulta nuestra política de privacidad para <a href="#">obtener más información <span class="ext ico ico--ext" aria-hidden="true"></span></a></p>
        <div class="gphone"><select name="dial" aria-label="País">${DIALS.map(([d, f]) => `<option value="${d}" ${p.dial === d ? 'selected' : ''}>${f}</option>`).join('')}</select><input id="pf-phone" name="phone" value="${esc(`${p.dial}-${p.phone}`)}" /></div></div>
      <hr class="cd-sep" />
      <h3 class="gh">Correo</h3>
      <div class="gfield"><label for="pf-email">Dirección de correo</label><p class="muted">Esta es la dirección con la que inicias sesión y a la que llegan las notificaciones.</p><div class="gfield--row"><input id="pf-email" class="ginput ginput--wide" name="email" type="email" value="${esc(p.email)}" /><button class="btn btn--ghost" type="button" data-act="toast" data-msg="Te enviamos un correo de verificación a la nueva dirección">Cambiar dirección de correo</button></div></div>
      <h3 class="gh">Contraseña</h3>
      <div class="gfield"><p class="muted">Te enviaremos un enlace para restablecer tu contraseña.</p><a class="btn btn--ghost" href="#prefs-general" data-general-tab="seguridad">Restablecer contraseña</a></div>
      <hr class="cd-sep" />
      <h3 class="gh">Esta cuenta</h3><p class="muted">Esto solo se aplica a la cuenta ${esc(account().name)}.</p>
      <div class="gfield"><label for="pf-home">Página de inicio predeterminada <span class="info">ⓘ</span></label><p class="muted">Elige la página que quieres ver al iniciar sesión.</p><select id="pf-home" class="ginput" name="home">${HOME_PAGES.map((h) => `<option ${(p.home || HOME_PAGES[0]) === h ? 'selected' : ''}>${h}</option>`).join('')}</select></div>
      <div class="gfield"><label for="pf-theme">Tema</label><select id="pf-theme" class="ginput" name="theme">${[['light', 'Claro'], ['dark', 'Oscuro'], ['system', 'Según el sistema']].map(([v, h]) => `<option value="${v}" ${getTheme() === v ? 'selected' : ''}>${h}</option>`).join('')}</select><p class="muted">Cambia el fondo de toda la app. También puedes usar el icono de luna de la barra superior.</p></div>
      <div class="gfield"><label for="pf-tz">Zona horaria</label><select id="pf-tz" class="ginput" name="tz">${TIMEZONES.map((h) => `<option ${(p.tz || TIMEZONES[0]) === h ? 'selected' : ''}>${h}</option>`).join('')}</select></div>
      <div class="sform__btns gsave"><button class="btn btn--primary" type="submit">Guardar</button><button class="btn btn--ghost" type="reset">Cancelar</button></div>
    </form>`;
}
// Connected e-mail accounts, aliases, signatures and the connection wizard live in src/connected-emails-ui.js.
function tabCorreo() {
  return `${connectedEmailsPane()}<h3 class="gh">Registro y seguimiento</h3>${togglePane('general-correo', '', '', [
    ['log', 'Registrar correos en el CRM', 'Los correos que envías desde tu bandeja se guardan en la ficha del contacto.', true],
    ['track', 'Seguimiento de aperturas y clics', 'Recibe una notificación cuando abren tus correos.', true],
    ['bcc', 'BCC automático', 'Añade la dirección de registro a los correos enviados desde otras aplicaciones.', false],
  ])}`;
}
emailsReady.then(() => { if (state.section === 'prefs-general' && state.generalTab === 'correo') render(); });
twilioReady.then(() => { if (state.section === 'tools-calling' || (state.section === 'prefs-general' && state.generalTab === 'llamadas')) render(); });
inboxSettingsReady.then(() => { if (state.section.startsWith('ib-')) render(); });
dealTagsReady.then(() => { if (state.section === 'data-objects' && state.objectsObject === 'deals' && state.objectsTab === 'pipelines') render(); });
productsReady.then(() => { if (state.section === 'sl-products' || (state.section === 'data-objects' && state.objectsObject === 'products')) render(); });
ticketTagsReady.then(() => { if (state.section === 'data-objects' && state.objectsObject === 'tickets' && state.objectsTab === 'pipelines') render(); });
function tabLlamadas() {
  const s = setting('general-llamadas', { record: true, voicemail: false });
  return `${twilioPaneHtml()}
    <h3 class="gh">Registro de llamadas</h3><p class="muted">Cómo se registran las llamadas en las fichas.</p>
    ${switchRow('general-llamadas', 'record', 'Grabar llamadas', 'Las grabaciones se guardan en la actividad de la llamada.', s.record)}
    ${switchRow('general-llamadas', 'voicemail', 'Buzón de voz', 'Desvía al buzón cuando no contestas.', s.voicemail)}${outcomesPaneHtml()}`;
}
function tabCalendario() { return constructionPane('Calendario'); }
function tabTareas() {
  const s = setting('general-tareas', { reminder: 'El día de vencimiento a las 9:00', view: 'Para hoy', followup: true, digest: true });
  return `<h3 class="gh">Tareas</h3><p class="muted">Valores predeterminados al crear tareas.</p>
    <form class="gform" data-save="general-tareas">
      <div class="gfield"><label>Recordatorio predeterminado</label><select class="ginput" name="reminder">${['Sin recordatorio', 'El día de vencimiento a las 9:00', '1 hora antes', '1 día antes'].map((o) => `<option ${s.reminder === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
      <div class="gfield"><label>Vista predeterminada de tareas</label><select class="ginput" name="view">${['Todas las tareas', 'Para hoy', 'Atrasadas', 'Próximas'].map((o) => `<option ${s.view === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
      <div class="sform__btns"><button class="btn btn--primary" type="submit">Guardar</button></div>
    </form>
    <h3 class="gh">Avisos de recordatorio</h3><p class="muted">El recordatorio se guarda en cada tarea nueva (fecha y hora, según este valor o el que elijas al crearla). Con Omni abierta, un verificador los revisa cada 30 segundos y, al vencer, muestra una burbuja con sonido y enlace a la tarea, un aviso en la campana y una notificación del navegador.</p>
    ${(() => { const p = notificationPermission(); const label = { granted: 'Permitidas por el navegador', denied: 'Bloqueadas en el navegador (cámbialo en los permisos del sitio)', default: 'Todavía no has dado permiso', unsupported: 'Este navegador no las admite' }[p] || p; return `<div class="srow" id="notif-perm-row"><span><strong>Notificaciones del navegador</strong><small id="notif-perm-state">${label}</small></span><button class="btn btn--secondary btn--sm" type="button" data-action="notif-permission" ${p === 'default' ? '' : 'disabled'}>${p === 'granted' ? 'Permitidas' : p === 'denied' ? 'Bloqueadas' : 'Permitir'}</button></div>`; })()}
    ${switchRow('general-tareas', 'followup', 'Proponer tarea de seguimiento al enviar correos', 'Marca la casilla de seguimiento por defecto en el redactor de correo.', s.followup)}
    ${switchRow('general-tareas', 'digest', 'Resumen diario de tareas', 'Un correo cada mañana con las tareas del día.', s.digest)}`;
}
function tabSeguridad() {
  return `<h3 class="gh">Seguridad</h3><div data-mfa-settings></div>
    <p class="muted">El cambio de contraseña y la gestión de sesiones están en construcción.</p>`;
}
function tabAutomatizacion() {
  return `<h3 class="gh">Automatización</h3><p class="muted">Acciones automáticas sobre tus registros.</p>${togglePane('general-automatizacion', '', '', [
    ['auto_owner', 'Asignarme los registros que creo', 'Serás el propietario de los contactos y negocios que crees.', true],
    ['rotation', 'Participar en la rotación de leads', 'Recibe leads nuevos por turnos con tu equipo.', false],
    ['auto_task', 'Crear tarea al cerrar un negocio', 'Añade una tarea de seguimiento post-venta.', true],
  ])}`;
}
function paneNotif() {
  const n = notif();
  const row = (k, l, d) => `<label class="srow"><span><strong>${l}</strong><small>${d}</small></span><input type="checkbox" class="switch" data-notif="${k}" ${n[k] ? 'checked' : ''} /></label>`;
  return `<h2>Notificaciones</h2><p class="muted">Elige qué avisos recibes y por dónde.</p>
    <h3>Correo</h3>${row('email_assign', 'Registro asignado', 'Cuando te asignan un contacto, negocio o ticket.')}${row('email_mention', 'Menciones', 'Cuando alguien te menciona en una nota.')}${row('email_digest', 'Resumen diario', 'Un correo cada mañana con tu actividad pendiente.')}
    <h3>En la aplicación</h3>${row('push_tasks', 'Tareas vencidas', 'Aviso cuando una tarea pasa su fecha de vencimiento.')}${row('push_deals', 'Cambios de etapa', 'Cuando un negocio tuyo cambia de etapa.')}${row('follow_activity', 'Registros que sigues', 'Cuando alguien registra una nota, llamada, correo o reunión, o cambia el propietario o la etapa de un registro que sigues («Seguir» en su ficha).')}`;
}

// ---------- panes: organisation & account ----------
const paneOrgAccounts = () => constructionPane('Múltiples cuentas');
const paneOrgCopy = () => constructionPane('Copia de recursos');
function paneDefaults() {
  const a = account();
  return `<h2>Valores predeterminados de la cuenta</h2>
    <form class="sform" data-save="account">
      <div class="sform__row"><label class="field"><span>Nombre de la cuenta</span><input name="name" value="${esc(a.name)}" /></label><label class="field"><span>Moneda de la empresa</span><select name="currency">${CURRENCY_CODES.map((c) => `<option value="${c}" ${a.currency === c ? 'selected' : ''}>${c} · ${CURRENCY_DEFS[c].name} (${CURRENCY_DEFS[c].symbol})</option>`).join('')}</select></label></div>
      <div class="sform__row"><label class="field"><span>Zona horaria</span><select name="tz">${['America/Mexico_City', 'Europe/Madrid', 'America/New_York'].map((l) => `<option ${a.tz === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="field"><span>Idioma</span><select name="lang">${['Español', 'Inglés'].map((l) => `<option ${a.lang === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="field"><span>Inicio del año fiscal</span><select name="fiscalYear">${['Enero', 'Abril', 'Julio', 'Octubre'].map((l) => `<option ${a.fiscalYear === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="sform__btns"><button class="btn btn--primary" type="submit">Guardar</button></div>
    </form>
    <h3>Monedas y tipos de cambio</h3>
    <p class="muted">Cada negocio tiene su propia moneda. Los importes se muestran en la moneda del negocio y los totales de las listas y los paneles se convierten a la moneda de la empresa (${esc(homeCurrency())}) con estos tipos de cambio.</p>
    <form class="sform" data-save="currencies">
      <table class="mini-table stable ptable ctable"><thead><tr><th>Moneda</th><th>Símbolo</th><th>Tipo de cambio</th></tr></thead><tbody>
        ${CURRENCY_CODES.map((c) => `<tr><td><strong>${c}</strong> · ${esc(CURRENCY_DEFS[c].name)}${c === homeCurrency() ? ' <span class="tag tag--done">Moneda de la empresa</span>' : ''}</td><td>${esc(CURRENCY_DEFS[c].symbol)}</td><td>${c === homeCurrency() ? '<span class="muted">—</span>' : `<span class="ctable__rate">1 ${c} = <input name="${c}" type="number" step="any" min="0" value="${currencyRates()[c]}" aria-label="Tipo de cambio de ${c}" /> ${esc(homeCurrency())}</span>`}</td></tr>`).join('')}
      </tbody></table>
      <div class="sform__btns"><button class="btn btn--primary" type="submit">Guardar tipos de cambio</button></div>
    </form>
    ${infoList('Información de la cuenta', [['ID de la cuenta', '5417939 <button class="copy" type="button" data-copy="5417939" aria-label="Copiar">⧉</button>'], ['Centro de datos', 'Norteamérica'], ['Creada', '22 de diciembre de 2021']])}`;
}
// ---------- Usuarios y equipos: Usuarios / Licencias / Equipos / Ajustes preestablecidos ----------
// The users table opens in the «Usuarios activos» view (applyUserView below sets uFilter / uChips / uView).
Object.assign(state, { utab: 'users', uq: '', uView: 'active', uChips: ['perm', 'team', 'active', 'status'], uFilter: { perm: '', team: '', active: '', status: ['Activo', 'Invitación pendiente'], seat: '' }, uSel: new Set(), uSort: { key: 'name', dir: 1 }, uPage: 1, uSize: 10, tq: '' });
const ROLES = ['Superadministrador', 'Administrador', 'Usuario', 'Solo lectura'];
// Manual de propiedades: «no se pueden editar … las que están en uso en registros, segmentos o workflows». Antes de
// archivar una propiedad se buscan los segmentos (del mismo objeto) y los workflows que la nombran; si hay alguno,
// no se archiva y se dice cuáles. Los valores de los registros no bloquean: archivar los conserva y se puede
// restaurar. Hecho por Orlando Genaro Flores (15-dic-2026).
const mentionsProperty = (value, key) => JSON.stringify(value ?? null).includes(`"${key}"`);
export async function propertyDependencies(type, key, mods = null) {
  const [S, W] = mods || await Promise.all([import('./segments-data.js'), import('./workflows-data.js')]);
  if (W.ready) await W.ready.catch(() => {});
  const segs = (S.segments() || []).filter((s) => (s.object || 'contacts') === type && mentionsProperty(s.filters, key)).map((s) => `segmento «${s.name}»`);
  const wfs = (W.workflows() || []).filter((w) => mentionsProperty({ trigger: w.trigger, actions: w.actions, goal: w.goal }, key)).map((w) => `workflow «${w.name}»`);
  return [...segs, ...wfs];
}
export function propertyInUseMessage(type, key, uses, verb = 'archivar', hint = 'Quítala de ahí primero.') {
  const p = customProperties(type).find((x) => x.key === key);
  const more = uses.length > 3 ? ` y ${uses.length - 3} más` : '';
  return `«${p ? p.label : key}» no se puede ${verb}: está en uso (${uses.slice(0, 3).join(', ')}${more}). ${hint}`;
}
const SEATS = { core: 'Licencia principal', view: 'Solo lectura', sales: 'Sales Hub', service: 'Service Hub' };
const SEAT_TOTALS = () => load('crm:seats', { core: 10, view: 5, sales: 5, service: 3 });
const PERM_AREAS = [['crm', 'CRM', ['Ver contactos y empresas', 'Editar registros', 'Eliminar registros', 'Importar y exportar']], ['marketing', 'Marketing', ['Correos de marketing', 'Formularios', 'Anuncios']], ['sales', 'Ventas', ['Negocios y pipelines', 'Cotizaciones', 'Secuencias']], ['service', 'Servicio', ['Tickets', 'Bandeja de entrada', 'Base de conocimientos']], ['reports', 'Informes', ['Ver paneles', 'Crear y editar informes']], ['account', 'Cuenta', ['Configuración de la cuenta', 'Usuarios y equipos', 'Facturación']]];
// Users with the extra fields the tabs need (seat, add-ons, last activity, permissions); older saves get defaults.
function userRows() {
  const base = users();
  let changed = false;
  base.forEach((u, i) => {
    if (!u.seat) { u.seat = u.role === 'Solo lectura' ? 'view' : 'core'; changed = true; }
    if (!Array.isArray(u.addons)) { u.addons = i % 2 === 0 ? ['sales'] : []; changed = true; }
    // Legacy lastActive values were synthetic; never use them as sign-in evidence.
    u.lastActive = u.email?.toLowerCase() === state.meEmail ? state.meLastSignIn || null : u.last_sign_in_at || null;
    if (!u.status) { u.status = 'Activo'; changed = true; }
    if (u.status === 'Invitado') { u.status = 'Invitación pendiente'; changed = true; }
    // `team` is the default team; `additionalTeams` (29-dic-2026) the other teams the user belongs to.
    if (!Array.isArray(u.additionalTeams)) { u.additionalTeams = []; changed = true; }
  });
  if (changed) save('crm:users', base);
  return base;
}
const saveUsers = (list) => save('crm:users', list);
const lastActiveText = (iso) => { if (!iso || !Number.isFinite(Date.parse(iso))) return '--'; const d = (Date.now() - new Date(iso)) / 86400000; return d < 1 ? 'Hoy' : d < 2 ? 'Ayer' : d < 30 ? `Hace ${Math.round(d)} días` : formatDate(iso); };
const presets = () => load('crm:presets', [{ id: 'p1', name: 'Ajuste predeterminado de ventas', home: 'Negocios', lang: 'Español', tz: '(UTC-06:00) Ciudad de México', dateFormat: 'dd/mm/aaaa', notifEmail: true, notifDesktop: true, notifMobile: false, teams: ['Ventas en el Extranjero'], users: [], updated: new Date(2026, 9, 2, 10, 15).toISOString(), by: 'Fernando Lovera Colin' }]);
const savePresets = (list) => save('crm:presets', list);
const seatLog = () => load('crm:seatlog', []);
// ---------- Usuarios: vistas, columnas y filtros rápidos (tabla estilo HubSpot; pedido del usuario 29-dic-2026, captura
// docs/referencias/hubspot-usuarios-vista-29dic.png, user-vista-usuarios-hubspot) ----------
// Columnas de la tabla además de «Nombre» (siempre) y «Acciones»: «Editar columnas» guarda las visibles por navegador
// (crm:users:columns) y una vista personalizada guarda las suyas.
const USER_COLUMNS = [['email', 'Correo'], ['team', 'Equipo predeterminado'], ['additionalTeams', 'Equipos adicionales'], ['role', 'Acceso'], ['seat', 'Licencia'], ['lastActive', 'Último acceso'], ['status', 'Estado']];
// Visible by default: HubSpot's three plus access, last sign-in and status; «Licencia» has its own tab (shown on demand).
const USER_DEFAULT_COLUMNS = ['email', 'team', 'additionalTeams', 'role', 'lastActive', 'status'];
const USER_VIEWS_MAX = 50;
// Vistas estándar (las pestañas de estado de antes, ahora pestañas de vista con su conteo): «Usuarios activos» es la
// predeterminada y reúne a quien no está desactivado (activos e invitaciones pendientes); «Todos los usuarios» no
// filtra. Las personalizadas («+ Agregar vista») guardan filtros rápidos, búsqueda y columnas visibles, como las
// vistas de las listas del CRM (crm:users:views).
const STANDARD_USER_VIEWS = [
  { id: 'active', name: 'Usuarios activos', standard: true, filter: { status: ['Activo', 'Invitación pendiente'] } },
  { id: 'all', name: 'Todos los usuarios', standard: true, filter: {} },
  { id: 'pending', name: 'Invitación pendiente', standard: true, filter: { status: 'Invitación pendiente' } },
  { id: 'off', name: 'Desactivados', standard: true, filter: { status: 'Desactivado' } },
];
const customUserViews = () => load('crm:users:views', []);
const saveUserViews = (list) => save('crm:users:views', list);
const userViews = () => [...STANDARD_USER_VIEWS, ...customUserViews()];
const emptyUserFilter = () => ({ perm: '', team: '', active: '', status: '', seat: '' });
const USER_QUICK_FILTERS = ['perm', 'team', 'active', 'status', 'seat'];
const USER_FILTER_LABELS = { perm: 'Rol', team: 'Equipos', active: 'Último acceso', status: 'Estado', seat: 'Licencia' };
const userFilterOptions = (ts) => ({ perm: ROLES.map((r) => [r, r]), team: ts.map((t) => [t.name, t.name]), active: [['today', 'Hoy'], ['7', 'Últimos 7 días'], ['30', 'Últimos 30 días'], ['old', 'Más de 30 días']], status: [['Activo', 'Activo'], ['Invitación pendiente', 'Invitación pendiente'], ['Desactivado', 'Desactivado']], seat: Object.entries(SEATS) });
function userColumnKeys() {
  const view = userViews().find((v) => v.id === state.uView);
  const saved = view && !view.standard && Array.isArray(view.columns) ? view.columns : load('crm:users:columns', null);
  const keys = Array.isArray(saved) ? saved : USER_DEFAULT_COLUMNS;
  return USER_COLUMNS.map(([k]) => k).filter((k) => keys.includes(k));
}
function saveUserColumns(keys) {
  save('crm:users:columns', keys);
  const custom = customUserViews();
  const v = custom.find((x) => x.id === state.uView);
  if (v) { v.columns = keys; saveUserViews(custom); }
}
// Activates a view: its filters, its search and (custom) its columns; the chips shown are the four quick ones plus
// any other filter the view sets.
function applyUserView(id) {
  const v = userViews().find((x) => x.id === id) || STANDARD_USER_VIEWS[0];
  state.uView = v.id;
  state.uFilter = { ...emptyUserFilter(), ...(v.filter || {}) };
  state.uq = v.q || '';
  state.uPage = 1;
  state.uChips = [...new Set([...USER_QUICK_FILTERS.slice(0, 4), ...USER_QUICK_FILTERS.filter((k) => state.uFilter[k])])];
}
// Whether a user passes the quick filters (a status filter may hold several values) and the search (name or e-mail);
// the team filter finds the user by the default team or by an additional one.
function userMatches(u, f, q) {
  const daysAgo = (iso) => (iso && Number.isFinite(Date.parse(iso)) ? (Date.now() - new Date(iso)) / 86400000 : NaN);
  const st = f.status;
  if (st && (Array.isArray(st) ? !st.includes(u.status) : u.status !== st)) return false;
  if (f.perm && u.role !== f.perm) return false;
  if (f.team && u.team !== f.team && !(u.additionalTeams || []).includes(f.team)) return false;
  if (f.seat && u.seat !== f.seat && !(u.addons || []).includes(f.seat)) return false;
  if (f.active) { const d = daysAgo(u.lastActive); if (!(f.active === 'today' ? d < 1 : f.active === '7' ? d <= 7 : f.active === '30' ? d <= 30 : d > 30)) return false; }
  return !q || String(u.name || '').toLowerCase().includes(q) || String(u.email || '').toLowerCase().includes(q);
}
const statusTag = (u) => `<span class="tag ${u.status === 'Activo' ? 'tag--done' : u.status === 'Desactivado' ? 'tag--high' : 'tag--open'}">${esc(u.status)}</span>`;
// A cell of the table by column key; «--» when the user has no team there (as HubSpot shows it).
function userCell(k, u) {
  if (k === 'email') return esc(u.email);
  if (k === 'team') return u.team ? esc(u.team) : '<span class="muted">--</span>';
  if (k === 'additionalTeams') return (u.additionalTeams || []).length ? u.additionalTeams.map((t) => `<span class="rvchip">${esc(t)}</span>`).join(' ') : '<span class="muted">--</span>';
  if (k === 'role') return esc(u.role);
  if (k === 'seat') return `${esc(SEATS[u.seat] || SEATS.core)}${(u.addons || []).length ? `<br /><span class="muted">+ ${u.addons.map((a) => SEATS[a]).join(', ')}</span>` : ''}`;
  if (k === 'lastActive') return u.status === 'Invitación pendiente' ? '<span class="muted">--</span>' : esc(lastActiveText(u.lastActive));
  return statusTag(u);
}
// The same cell as plain text (CSV of «Exportar vista»).
function userCellText(k, u) {
  if (k === 'additionalTeams') return (u.additionalTeams || []).join(', ');
  if (k === 'seat') return [SEATS[u.seat] || SEATS.core, ...(u.addons || []).map((a) => SEATS[a])].join(' + ');
  if (k === 'lastActive') return u.status === 'Invitación pendiente' ? '' : lastActiveText(u.lastActive);
  return String(u[k] ?? '');
}
const csvLine = (cells) => cells.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';');
function usersDirectoryHtml() {
  const ts = teams();
  const all = userRows();
  const f = state.uFilter;
  const q = state.uq.trim().toLowerCase();
  const rows = all.map((u, i) => ({ ...u, i })).filter((u) => userMatches(u, f, q));
  const { key, dir } = state.uSort;
  const sortVal = (u) => (key === 'additionalTeams' ? (u.additionalTeams || []).join(', ') : u[key]);
  rows.sort((a, b) => (key === 'lastActive' ? new Date(a.lastActive) - new Date(b.lastActive) : String(sortVal(a) || '').localeCompare(String(sortVal(b) || ''), 'es')) * dir);
  const pages = Math.max(1, Math.ceil(rows.length / state.uSize));
  if (state.uPage > pages) state.uPage = pages;
  const page = rows.slice((state.uPage - 1) * state.uSize, state.uPage * state.uSize);
  const opts = userFilterOptions(ts);
  const cols = userColumnKeys();
  const views = userViews();
  const custom = customUserViews();
  // Pestañas de vista (como las de las listas del CRM): cada una con la insignia de su conteo; «+ Agregar vista (n/50)» y «Todas las vistas».
  const count = (v) => all.filter((u) => userMatches(u, { ...emptyUserFilter(), ...(v.filter || {}) }, String(v.q || '').toLowerCase())).length;
  const tabs = views.map((v) => `<div class="views__tabwrap${v.id === state.uView ? ' is-active' : ''}" data-uview-tab="${esc(v.id)}"><button class="views__tab${v.id === state.uView ? ' is-active' : ''}" role="tab" type="button" aria-selected="${v.id === state.uView}" data-uview="${esc(v.id)}" title="${esc(v.name)}"><span class="badge">${count(v)}</span> ${esc(v.name)}</button></div>`).join('');
  const viewsBar = `<div class="views uviews" aria-label="Vistas de usuarios"><div class="views__tabs" role="tablist">${tabs}<div class="views__addwrap"><button class="views__add" type="button" data-act="users-view-add" ${custom.length >= USER_VIEWS_MAX ? 'disabled' : ''}>+ Agregar vista (${custom.length}/${USER_VIEWS_MAX})</button></div></div><button class="views__all link-btn" type="button" data-act="users-views-all">Todas las vistas</button></div>`;
  // Chips de filtro rápido (los de antes); el aplicado lleva su «×»; «+ Agregar filtro rápido» ofrece los que no están.
  const current = (name) => { const v = f[name]; if (!v) return ''; if (Array.isArray(v)) return `${USER_FILTER_LABELS[name]} (${v.length})`; return `${USER_FILTER_LABELS[name]}: ${(opts[name].find((o) => o[0] === v) || [v, v])[1]}`; };
  const chip = (name) => `<span class="qchipwrap"><div class="menu"><button class="qchip${f[name] ? ' is-set' : ''}" type="button" aria-haspopup="true" aria-expanded="false">${esc(current(name) || USER_FILTER_LABELS[name])} <span class="caret"></span></button><div class="menu__panel"><button class="menu__item" type="button" data-uset="${name}" data-value="">Todos</button>${opts[name].map(([v, l]) => `<button class="menu__item${f[name] === v ? ' is-current' : ''}" type="button" data-uset="${name}" data-value="${esc(v)}">${esc(l)}</button>`).join('')}</div></div>${f[name] ? `<button class="qchip__x" type="button" data-uclear="${name}" aria-label="Quitar filtro ${esc(USER_FILTER_LABELS[name])}">×</button>` : ''}</span>`;
  const shown = (state.uChips || USER_QUICK_FILTERS.slice(0, 4)).filter((k) => USER_QUICK_FILTERS.includes(k));
  const hidden = USER_QUICK_FILTERS.filter((k) => !shown.includes(k));
  const anyFilter = USER_QUICK_FILTERS.some((k) => f[k]) || q;
  const chips = `<div class="pchips pchips--users">${shown.map(chip).join('')}${hidden.length ? `<div class="menu"><button class="qchip" type="button" aria-haspopup="true" aria-expanded="false">+ Agregar filtro rápido</button><div class="menu__panel">${hidden.map((k) => `<button class="menu__item" type="button" data-uchip-add="${k}">${esc(USER_FILTER_LABELS[k])}</button>`).join('')}</div></div>` : ''}<button class="qchip" type="button" data-act="users-adv"><span class="ico ico--filter" aria-hidden="true"></span> Filtros avanzados</button>${anyFilter ? '<button class="link-btn" type="button" data-act="users-clear">Borrar filtros</button>' : ''}</div>`;
  const th = (k, label) => `<th><button class="psort${key === k ? ' is-active' : ''}" type="button" data-usort="${k}">${label} <span class="ico-13" aria-hidden="true">${key === k ? (dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']) : ACT_ICONS['sort-none']}</span></button></th>`;
  const selCount = [...state.uSel].filter((e) => all.some((u) => u.email === e)).length;
  return `<p class="muted">Roles, equipos y preferencias se administran localmente en este navegador.</p>${viewsBar}${chips}
    <div class="ptoolbar"><div class="search search--sm ptoolbar__search"><input type="search" id="users-q" value="${esc(state.uq)}" placeholder="Buscar nombre o dirección de correo" aria-label="Buscar nombre o dirección de correo" /><span class="ico ico--search" aria-hidden="true"></span></div><div class="ptoolbar__right"><span class="muted">${rows.length} usuario${rows.length === 1 ? '' : 's'}</span><button class="btn btn--outline btn--sm" type="button" data-act="users-columns">Editar columnas</button><button class="btn btn--outline btn--sm" type="button" data-act="users-export-view">Exportar vista</button></div></div>
    ${selCount ? `<div class="pbulk"><strong>${selCount} seleccionado${selCount > 1 ? 's' : ''}</strong><button class="link-btn" type="button" data-act="ubulk-team">Asignar equipo</button><button class="link-btn" type="button" data-act="ubulk-role">Cambiar permisos</button><button class="link-btn" type="button" data-act="ubulk-off">Desactivar</button><button class="link-btn" type="button" data-act="ubulk-export">Exportar</button><button class="link-btn" type="button" data-act="ubulk-clear">Limpiar</button></div>` : ''}
    <div class="utable-wrap"><table class="mini-table stable proptable utable"><thead><tr><th class="pcheck"><input type="checkbox" data-ucheck-all ${page.length && page.every((u) => state.uSel.has(u.email)) ? 'checked' : ''} aria-label="Seleccionar todo" /></th>${th('name', 'Nombre')}${cols.map((k) => th(k, USER_COLUMNS.find(([c]) => c === k)[1])).join('')}<th class="num">Acciones</th></tr></thead><tbody>
      ${page.length ? page.map((u) => `<tr class="${u.status === 'Desactivado' ? 'is-off' : ''}"><td class="pcheck"><input type="checkbox" data-ucheck="${esc(u.email)}" ${state.uSel.has(u.email) ? 'checked' : ''} aria-label="Seleccionar ${esc(u.name)}" /></td>
        <td><div class="uname">${ownerAvatarHtml(u.name, 'sm')}<div><button class="olink" type="button" data-uact="edit" data-i="${u.i}">${esc(u.name)}</button>${u.role === 'Superadministrador' ? ' <span class="tag tag--new">Superadministrador</span>' : ''}</div></div></td>
        ${cols.map((k) => `<td${k === 'email' ? ' class="uemail"' : ''}>${userCell(k, u)}</td>`).join('')}
        <td class="num"><div class="menu"><button class="icon-btn icon-btn--round" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Acciones">${ACT_ICONS.more}</button><div class="menu__panel menu__panel--right">
          <button class="menu__item" type="button" data-uact="edit" data-i="${u.i}">Editar usuario</button>
          <button class="menu__item" type="button" data-uact="perms" data-i="${u.i}">Editar permisos</button>
          <button class="menu__item" type="button" data-uact="super" data-i="${u.i}">${u.role === 'Superadministrador' ? 'Quitar superadministrador' : 'Establecer como superadministrador'}</button>
          ${u.status === 'Invitación pendiente' ? `<button class="menu__item" type="button" data-invite-resend="${esc(u.email)}">Reenviar invitación</button>` : ''}
          <button class="menu__item" type="button" data-user-toggle="${u.i}">${u.status === 'Activo' ? 'Desactivar usuario' : 'Activar usuario'}</button>
          <button class="menu__item menu__item--danger" type="button" data-uact="rm" data-i="${u.i}" ${u.role === 'Superadministrador' && all.filter((x) => x.role === 'Superadministrador').length < 2 ? 'disabled' : ''}>Eliminar usuario</button>
        </div></div></td></tr>`).join('') : `<tr><td colspan="${cols.length + 3}" class="muted">No hay usuarios que coincidan con los filtros.</td></tr>`}
    </tbody></table></div>
    <div class="spager" data-pager="users">${pagination({ page: state.uPage, pages, size: state.uSize, sizes: [10, 25, 50, 100] })}</div>`;
}
// «Editar columnas»: casillas de las columnas de la tabla (Nombre y Acciones siempre); se guarda por navegador.
function userColumnsModal() {
  const cols = userColumnKeys();
  openModal('Editar columnas', `<form id="ucols-form" class="ad-form"><p class="muted">Elige las columnas de la tabla de usuarios. «Nombre» y «Acciones» siempre se muestran.</p><fieldset class="field"><span>Columnas</span>${USER_COLUMNS.map(([k, l]) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="col" value="${k}" ${cols.includes(k) ? 'checked' : ''} /><span>${esc(l)}</span></label>`).join('')}</fieldset></form>`, '<button class="btn btn--primary" type="submit" form="ucols-form">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>');
  document.getElementById('ucols-form').onsubmit = (e) => { e.preventDefault(); saveUserColumns(new FormData(e.target).getAll('col')); closeModal(); render(); toast('Columnas guardadas'); };
}
// «Filtros avanzados»: los cinco filtros a la vez en un cuadro (rol, equipo, último acceso, estado, licencia).
function userAdvancedFiltersModal() {
  const opts = userFilterOptions(teams());
  const f = state.uFilter;
  openModal('Filtros avanzados', `<form id="uadv-form" class="ad-form">${USER_QUICK_FILTERS.map((k) => `<label class="field"><span>${esc(USER_FILTER_LABELS[k])}</span><select name="${k}"><option value="">Todos</option>${opts[k].map(([v, l]) => `<option value="${esc(v)}" ${!Array.isArray(f[k]) && f[k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`).join('')}</form>`, '<button class="btn btn--primary" type="submit" form="uadv-form">Aplicar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>');
  document.getElementById('uadv-form').onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target).entries());
    state.uFilter = { ...emptyUserFilter(), ...Object.fromEntries(USER_QUICK_FILTERS.map((k) => [k, d[k] || ''])) };
    state.uChips = [...new Set([...(state.uChips || USER_QUICK_FILTERS.slice(0, 4)), ...USER_QUICK_FILTERS.filter((k) => state.uFilter[k])])];
    state.uPage = 1; closeModal(); render();
  };
}
// «Todas las vistas»: las estándar y las personalizadas con lo que filtran; abrir una o eliminar una personalizada.
function userViewsModal() {
  const opts = userFilterOptions(teams());
  const summary = (v) => { const f = v.filter || {}; const parts = USER_QUICK_FILTERS.filter((k) => f[k]).map((k) => `${USER_FILTER_LABELS[k]}: ${Array.isArray(f[k]) ? f[k].join(' / ') : (opts[k].find((o) => o[0] === f[k]) || [f[k], f[k]])[1]}`); if (v.q) parts.push(`Busca «${v.q}»`); return parts.length ? parts.join(' · ') : 'Sin filtros'; };
  openModal('Todas las vistas', `<table class="mini-table stable proptable uviews-table"><thead><tr><th>Nombre</th><th>Tipo</th><th>Filtros</th><th class="num">Acciones</th></tr></thead><tbody>${userViews().map((v) => `<tr><td><button class="olink" type="button" data-uview-open="${esc(v.id)}">${esc(v.name)}</button>${v.id === state.uView ? ' <span class="tag tag--new">Abierta</span>' : ''}</td><td>${v.standard ? 'Estándar' : 'Personalizada'}</td><td class="muted">${esc(summary(v))}</td><td class="num">${v.standard ? '' : `<button class="link-btn" type="button" data-uview-del="${esc(v.id)}">Eliminar</button>`}</td></tr>`).join('')}</tbody></table>`, '<button class="btn btn--ghost" type="button" data-close>Cerrar</button>');
}
function seatsTabHtml() {
  const all = userRows();
  const totals = SEAT_TOTALS();
  const used = { core: all.filter((u) => u.seat === 'core' && u.status !== 'Desactivado').length, view: all.filter((u) => u.seat === 'view' && u.status !== 'Desactivado').length, sales: all.filter((u) => (u.addons || []).includes('sales')).length, service: all.filter((u) => (u.addons || []).includes('service')).length };
  const DESC = { core: 'Acceso completo a las herramientas incluidas en tu suscripción.', view: 'Puede ver registros e informes, pero no editarlos.', sales: 'Herramientas de ventas: secuencias, cotizaciones, previsión.', service: 'Herramientas de servicio: tickets, bandeja compartida, encuestas.' };
  return `<p class="muted">Cada usuario necesita una licencia principal o de solo lectura. Las licencias de Sales Hub y Service Hub se añaden a la principal. <a href="#" onclick="return false">Comprar más licencias <span class="ext ico ico--ext" aria-hidden="true"></span></a></p>
    <div class="seats">${Object.entries(SEATS).map(([k, l]) => { const pct = totals[k] ? Math.min(100, Math.round((used[k] / totals[k]) * 100)) : 0; return `<div class="seat${state.uFilter.seat === k ? ' is-active' : ''}"><div class="seat__head"><strong>${l}</strong><span class="muted">${used[k]} de ${totals[k]} asignadas</span></div><p class="muted">${DESC[k]}</p><div class="seat__bar"><i style="width:${pct}%"></i></div><div class="seat__foot"><button class="btn btn--ghost btn--sm" type="button" data-seatfilter="${k}">${state.uFilter.seat === k ? 'Ver todos' : 'Administrar'}</button>${unavailableButton('Añadir licencias', 'link-btn')}</div></div>`; }).join('')}</div>
    <h3>Asignación de licencias</h3>
    <table class="mini-table stable proptable utable"><thead><tr><th>Usuario</th><th>Licencia principal</th><th>Sales Hub</th><th>Service Hub</th><th>Estado</th></tr></thead><tbody>
      ${all.map((u, i) => ({ ...u, i })).filter((u) => !state.uFilter.seat || u.seat === state.uFilter.seat || (u.addons || []).includes(state.uFilter.seat)).map((u) => `<tr class="${u.status === 'Desactivado' ? 'is-off' : ''}"><td><div class="uname">${ownerAvatarHtml(u.name, 'sm')}<div><strong>${esc(u.name)}</strong><br /><span class="muted">${esc(u.email)}</span></div></div></td><td><select class="ginput ginput--sm" data-user-seat="${u.i}"><option value="core" ${u.seat === 'core' ? 'selected' : ''}>${SEATS.core}</option><option value="view" ${u.seat === 'view' ? 'selected' : ''}>${SEATS.view}</option></select></td><td><label class="lcswitch"><input type="checkbox" class="switch" data-user-addon="sales" data-i="${u.i}" ${(u.addons || []).includes('sales') ? 'checked' : ''} ${u.seat === 'view' ? 'disabled' : ''} /></label></td><td><label class="lcswitch"><input type="checkbox" class="switch" data-user-addon="service" data-i="${u.i}" ${(u.addons || []).includes('service') ? 'checked' : ''} ${u.seat === 'view' ? 'disabled' : ''} /></label></td><td><span class="tag ${u.status === 'Activo' ? 'tag--done' : u.status === 'Desactivado' ? 'tag--high' : 'tag--open'}">${esc(u.status)}</span></td></tr>`).join('')}
    </tbody></table>
    <h3>Historial de licencias</h3>
    ${seatLog().length ? `<ul class="updates">${seatLog().slice(0, 8).map((l) => `<li><span class="muted">${esc(formatDate(l.when))}</span><strong>${esc(l.text)}</strong></li>`).join('')}</ul>` : '<p class="muted">Todavía no hay cambios de licencias.</p>'}`;
}
function teamsTabHtml() {
  const ts = teams();
  const all = userRows();
  const q = state.tq.trim().toLowerCase();
  const members = (name) => all.filter((u) => u.team === name || (u.additionalTeams || []).includes(name));
  const roots = ts.filter((t) => !t.parent || !ts.some((x) => x.name === t.parent));
  const ordered = [];
  const walk = (t, depth) => { ordered.push({ t, depth }); ts.filter((c) => c.parent === t.name).forEach((c) => walk(c, depth + 1)); };
  roots.forEach((t) => walk(t, 0));
  const rows = ordered.filter(({ t }) => !q || t.name.toLowerCase().includes(q));
  return `<div class="ptoolbar"><div class="search search--sm ptoolbar__search"><input type="search" id="teams-q" value="${esc(state.tq)}" placeholder="Buscar equipos" aria-label="Buscar equipos" /><span class="ico ico--search" aria-hidden="true"></span></div><div class="ptoolbar__right"><span class="muted">${ts.length} equipos</span><button class="btn btn--primary" type="button" data-act="new-team">Crear equipo</button></div></div>
    <p class="muted">Organiza a tus usuarios en equipos para asignar registros, vistas y permisos. Un equipo puede tener equipos secundarios.</p>
    <table class="mini-table stable proptable utable"><thead><tr><th>Nombre del equipo</th><th>Miembros</th><th>Equipo principal</th><th class="num">Acciones</th></tr></thead><tbody>
      ${rows.length ? rows.map(({ t, depth }) => { const i = ts.indexOf(t); const ms = members(t.name); return `<tr><td><span class="tindent" style="--d:${depth}">${depth ? '↳ ' : ''}<button class="olink" type="button" data-team-edit="${i}">${esc(t.name)}</button></span></td><td>${ms.length ? `<span class="ustack">${ms.slice(0, 4).map((u) => ownerAvatarHtml(u.name, 'xs', { titled: true })).join('')}</span> ${ms.length} miembro${ms.length > 1 ? 's' : ''}` : '<span class="muted">Sin miembros</span>'}</td><td>${t.parent ? esc(t.parent) : '<span class="muted">--</span>'}</td><td class="num"><div class="menu"><button class="icon-btn icon-btn--round" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Acciones">${ACT_ICONS.more}</button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-team-edit="${i}">Editar equipo</button><button class="menu__item" type="button" data-team-child="${i}">Agregar equipo secundario</button><button class="menu__item menu__item--danger" type="button" data-team-rm="${i}" ${ms.length || ts.some((c) => c.parent === t.name) ? 'disabled title="Tiene miembros o equipos secundarios"' : ''}>Eliminar</button></div></div></td></tr>`; }).join('') : '<tr><td colspan="4" class="muted">No hay equipos que coincidan.</td></tr>'}
    </tbody></table>`;
}
function presetsTabHtml() {
  const list = presets();
  return `<div class="shead"><p class="muted">Los ajustes preestablecidos definen la configuración inicial (página de inicio, idioma, formato y notificaciones) de los usuarios y equipos a los que se asignan. Cada usuario puede cambiarla después en sus preferencias.</p><button class="btn btn--primary" type="button" data-act="new-preset">Crear ajuste preestablecido</button></div>
    ${list.length ? `<table class="mini-table stable proptable utable"><thead><tr><th>Nombre</th><th>Página de inicio</th><th>Asignado a</th><th>Última actualización</th><th class="num">Acciones</th></tr></thead><tbody>
      ${list.map((p, i) => `<tr><td><button class="olink" type="button" data-preset-edit="${i}">${esc(p.name)}</button></td><td>${esc(p.home)}</td><td>${[...(p.teams || []).map((t) => `<span class="rvchip">${esc(t)}</span>`), ...(p.users || []).map((u) => `<span class="rvchip rvchip--user">${esc(u)}</span>`)].join(' ') || '<span class="muted">Sin asignar</span>'}</td><td><div>${esc(rvDate(p.updated))}</div><div class="muted">${esc(p.by || '')}</div></td><td class="num"><div class="menu"><button class="icon-btn icon-btn--round" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Acciones">${ACT_ICONS.more}</button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-preset-edit="${i}">Editar</button><button class="menu__item" type="button" data-preset-clone="${i}">Clonar</button><button class="menu__item menu__item--danger" type="button" data-preset-rm="${i}">Eliminar</button></div></div></td></tr>`).join('')}
    </tbody></table>` : '<p class="pempty">Todavía no hay ajustes preestablecidos. Crea uno para que los usuarios nuevos empiecen con la configuración de su equipo.</p>'}`;
}
// ---------- Invitaciones: who may create an account (supabase/invitations.sql) ----------
const inv = () => state.invites || (state.invites = { rows: [], loaded: false, loading: false, error: '', busy: false });
function loadInvitations(force = false) {
  const s = inv();
  if (s.loading || (s.loaded && !force)) return;
  s.loading = true;
  s.error = '';
  listInvitations()
    .then((rows) => {
      s.rows = rows;
      const all = users().filter((u) => !u.invitationOnly || rows.some((r) => r.email === u.email));
      rows.forEach((r) => { if (!all.some((u) => u.email.toLowerCase() === r.email.toLowerCase())) all.push({ name: r.email, email: r.email, role: 'Usuario', team: '', status: 'Invitación pendiente', invitationOnly: true }); });
      saveUsers(all);
    })
    .catch((e) => { s.error = (e && e.message) || String(e); })
    .finally(() => { s.loaded = true; s.loading = false; if (state.section === 'account-users') render(); });
}
if (authEnabled()) currentUser().then((u) => { state.meEmail = u && u.email ? u.email.toLowerCase() : ''; state.meLastSignIn = u?.last_sign_in_at || null; if (state.section === 'account-users') render(); });
function usersTabHtml() {
  const s = inv();
  if (!s.loaded && !s.loading) loadInvitations();
  const me = state.meEmail || '';
  const q = state.uq.trim().toLowerCase();
  const rows = s.rows.filter((r) => !q || r.email.includes(q));
  const status = (r) => (me && r.email === me ? '<span class="tag tag--done">Aceptada · tú</span>' : '<span class="tag tag--open">Pendiente</span>');
  return `<p class="odesc">Solo los correos invitados pueden crear una cuenta: la base de datos rechaza cualquier otro registro, incluso desde la API. ${invitationsEnabled() ? 'Al invitar, el correo se guarda en Supabase y recibe un enlace mágico para entrar.' : 'Modo local: las invitaciones se guardan en este navegador y no se envía ningún correo.'} Hasta que la persona entre, su invitación aparece como pendiente.</p>
    <form class="sform sform--inline invform" data-save="invite" id="invite-form"><input class="cellpop__input" name="email" type="email" placeholder="nombre@empresa.com" aria-label="Correo a invitar" required autocomplete="off" /><button class="btn btn--primary" type="submit" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Invitando…' : 'Invitar'}</button></form>
    <div class="ptoolbar"><div class="search search--sm ptoolbar__search"><input type="search" id="users-q" value="${esc(state.uq)}" placeholder="Buscar invitaciones" aria-label="Buscar invitaciones" /><span class="ico ico--search" aria-hidden="true"></span></div><span class="muted">${rows.length} invitaci${rows.length === 1 ? 'ón' : 'ones'}</span><button class="link-btn" type="button" data-act="invites-reload">Actualizar</button></div>
    ${s.loading && !s.loaded ? '<p class="muted">Cargando invitaciones…</p>' : s.error ? `<p class="pempty">No se pudieron cargar las invitaciones: ${esc(s.error)}.${invitationsEnabled() ? ' Comprueba que ejecutaste supabase/invitations.sql y que tienes sesión.' : ''}</p>` : rows.length ? simpleTable(['Correo', 'Invitado el', 'Estado', ''], rows.map((r) => [`<strong>${esc(r.email)}</strong>`, esc(formatDate(r.createdAt)), status(r), `<button class="link-btn" type="button" data-invite-resend="${esc(r.email)}">Reenviar enlace</button> <button class="link-btn" type="button" data-invite-rm="${esc(r.email)}" ${me && r.email === me ? 'disabled title="No puedes revocar tu propia invitación"' : ''}>Revocar</button>`])) : '<p class="pempty">Todavía no hay invitaciones.</p>'}`;
}
function paneUsers() {
  if (!inv().loaded && !inv().loading) loadInvitations();
  const tabs = [['users', 'Usuarios'], ['invitations', `Invitaciones (${inv().rows.length})`], ['seats', 'Licencias'], ['teams', `Equipos (${teams().length})`], ['presets', `Conjuntos de permisos (${presets().length})`]];
  const body = state.utab === 'seats' ? seatsTabHtml() : state.utab === 'teams' ? teamsTabHtml() : state.utab === 'presets' ? presetsTabHtml() : state.utab === 'invitations' ? usersTabHtml() : usersDirectoryHtml();
  return `<div class="shead"><h2>Usuarios y equipos</h2><span class="ad-foot__btns"><button class="btn btn--primary" type="button" data-act="invite-focus">Invitar usuario</button></span></div>
    <p class="odesc">Invita por correo a quien deba entrar en Omni (solo los correos invitados pueden crear cuenta) y organiza al equipo en equipos y licencias.</p>
    <div class="otabs"><div class="otabs__tabs">${tabs.map(([k, l]) => `<button type="button" class="${state.utab === k ? 'is-active' : ''}" data-utab="${k}">${l}</button>`).join('')}</div></div>
    <div class="obody">${body}</div>`;
}
// Modals for users, permissions, teams and presets.
function userDrawer(i, tab = 'Overview') {
  const all = userRows();
  const u = all[i];
  if (!u) return;
  const select = (name, label, value, options) => `<label class="field"><span>${label}</span><select name="${name}">${[...new Set([value, ...options])].map((v) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(v || 'Sin equipo')}</option>`).join('')}</select></label>`;
  const tabs = `<div class="gtabs" role="tablist">${['Overview', 'Setup', 'Preferences'].map((t) => `<button type="button" role="tab" aria-selected="${t === tab}" class="${t === tab ? 'is-active' : ''}" data-detail-tab="${t}">${t}</button>`).join('')}</div>`;
  // Setup: default team (one) + additional teams (any of the others; 29-dic-2026).
  const additional = `<fieldset class="field"><span>Equipos adicionales</span><div class="ocardgrid ocardgrid--modal">${teams().map((t) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="additionalTeams" value="${esc(t.name)}" ${(u.additionalTeams || []).includes(t.name) ? 'checked' : ''} /><span>${esc(t.name)}</span></label>`).join('') || '<span class="muted">No hay equipos.</span>'}</div></fieldset>`;
  const body = tab === 'Overview' ? `<h3>Actividad</h3>${infoList('', [['Correo', esc(u.email)], ['Estado', esc(u.status)], ['Último acceso', esc(lastActiveText(u.lastActive))]])}<p class="muted">${u.lastActive ? 'Acceso registrado por autenticación.' : 'No hay actividad de autenticación disponible.'}</p>` : `<form id="user-detail-form" class="ad-form">${tab === 'Setup' ? select('role', 'Rol', u.role, ROLES) + select('team', 'Equipo predeterminado', u.team || '', ['', ...teams().map((t) => t.name)]) + additional + select('status', 'Estado local', u.status, ['Activo', 'Invitación pendiente', 'Desactivado']) : select('tz', 'Zona horaria', u.tz || account().tz, [account().tz, 'UTC', 'Europe/Madrid', 'America/Bogota', 'America/New_York']) + select('lang', 'Idioma', u.lang || account().lang, ['Español', 'Inglés', 'Portugués', 'Francés'])}</form>`;
  openModal(u.name, tabs + body, `${tab !== 'Overview' ? '<button class="btn btn--primary" type="submit" form="user-detail-form">Guardar</button>' : ''}<button class="btn btn--ghost" type="button" data-close>Cerrar</button>`);
  const modal = document.getElementById('s-modal');
  modal.classList.add('user-detail');
  modal.querySelectorAll('[data-detail-tab]').forEach((b) => { b.onclick = () => userDrawer(i, b.dataset.detailTab); });
  modal.querySelector('[data-detail-tab][aria-selected="true"]').focus();
  const form = document.getElementById('user-detail-form');
  if (form) form.onsubmit = (e) => {
    e.preventDefault(); e.stopPropagation();
    const changes = Object.fromEntries(new FormData(form));
    // The additional teams come as several checkboxes; the default team is never also an additional one.
    if (tab === 'Setup') changes.additionalTeams = new FormData(form).getAll('additionalTeams').filter((t) => t && t !== changes.team);
    if (changes.role && changes.role !== 'Superadministrador' && u.role === 'Superadministrador' && all.filter((x) => x.role === 'Superadministrador' && x.status === 'Activo').length <= 1 || changes.status === 'Desactivado' && u.role === 'Superadministrador' && all.filter((x) => x.role === 'Superadministrador' && x.status === 'Activo').length <= 1) { toast('Debe quedar un superadministrador activo'); return; }
    Object.assign(u, changes); saveUsers(all); render(); userDrawer(i, tab); toast('Usuario guardado localmente');
  };
}
function userModal(i) {
  const all = userRows();
  const u = i === null ? { name: '', email: '', team: teams()[0] ? teams()[0].name : '', role: 'Usuario', seat: 'core', addons: [] } : all[i];
  openModal(i === null ? 'Crear usuario' : `Editar usuario: ${esc(u.name)}`, `<form id="u-form" class="ad-form">
      <label class="field"><span>Nombre</span><input name="name" required value="${esc(u.name)}" /></label>
      <label class="field"><span>Correo</span><input name="email" type="email" required value="${esc(u.email)}" ${i === null ? '' : 'readonly'} /></label>
      <label class="field"><span>Equipo predeterminado</span><select name="team"><option value="">Sin equipo</option>${teams().map((t) => `<option ${u.team === t.name ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
      <fieldset class="field"><span>Equipos adicionales</span><div class="ocardgrid ocardgrid--modal">${teams().map((t) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="additionalTeams" value="${esc(t.name)}" ${(u.additionalTeams || []).includes(t.name) ? 'checked' : ''} /><span>${esc(t.name)}</span></label>`).join('') || '<span class="muted">No hay equipos.</span>'}</div></fieldset>
      <label class="field"><span>Nivel de acceso</span><select name="role">${ROLES.map((r) => `<option ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
      <label class="field"><span>Licencia principal</span><select name="seat"><option value="core" ${u.seat === 'core' ? 'selected' : ''}>${SEATS.core}</option><option value="view" ${u.seat === 'view' ? 'selected' : ''}>${SEATS.view}</option></select></label>
      <fieldset class="field"><span>Licencias adicionales</span><label class="ocheck ocheck--sm"><input type="checkbox" name="sales" ${(u.addons || []).includes('sales') ? 'checked' : ''} /><span>Sales Hub</span></label><label class="ocheck ocheck--sm"><input type="checkbox" name="service" ${(u.addons || []).includes('service') ? 'checked' : ''} /><span>Service Hub</span></label></fieldset>
      ${i === null ? '<p class="muted">El usuario recibirá un correo de invitación para crear su contraseña.</p>' : ''}
    </form>`, `<button class="btn btn--primary" type="submit" form="u-form">${i === null ? 'Enviar invitación' : 'Guardar'}</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  document.getElementById('u-form').onsubmit = (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const addons = ['sales', 'service'].filter((k) => ev.target.elements[k].checked);
    const additionalTeams = new FormData(ev.target).getAll('additionalTeams').filter((t) => t && t !== d.team);
    if (i === null) {
      if (all.some((x) => x.email.toLowerCase() === d.email.trim().toLowerCase())) { toast('Ya existe un usuario con ese correo'); return; }
      all.push({ name: d.name.trim(), email: d.email.trim(), team: d.team, additionalTeams, role: d.role, seat: d.seat, addons, status: 'Invitación pendiente' });
      toast(`Invitación enviada a ${d.email.trim()}`);
    } else {
      Object.assign(u, { name: d.name.trim(), team: d.team, additionalTeams, role: d.role, seat: d.seat, addons });
      toast('Usuario actualizado');
    }
    saveUsers(all); closeModal(); render();
  };
}
function permsModal(i) {
  const all = userRows();
  const u = all[i];
  const perms = u.perms || {};
  openModal(`Permisos de ${esc(u.name)}`, `<p class="muted">Nivel de acceso: <strong>${esc(u.role)}</strong>. Ajusta qué puede hacer en cada área.</p><form id="perm-form">${PERM_AREAS.map(([k, label, items]) => `<fieldset class="permgroup"><legend>${label}</legend>${items.map((it, j) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="${k}:${j}" ${perms[`${k}:${j}`] !== undefined ? (perms[`${k}:${j}`] ? 'checked' : '') : u.role === 'Solo lectura' && !/Ver/.test(it) ? '' : 'checked'} /><span>${it}</span></label>`).join('')}</fieldset>`).join('')}</form>`, `<button class="btn btn--primary" type="button" id="perm-save">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  document.getElementById('perm-save').onclick = () => { const f = document.getElementById('perm-form'); u.perms = Object.fromEntries([...f.querySelectorAll('input')].map((inp) => [inp.name, inp.checked])); saveUsers(all); closeModal(); toast('Permisos guardados'); };
}
function teamModal(i, parent) {
  const ts = teams();
  const all = userRows();
  const t = i === null ? { name: '', parent: parent || '' } : ts[i];
  openModal(i === null ? (parent ? `Crear equipo secundario de ${esc(parent)}` : 'Crear equipo') : `Editar equipo: ${esc(t.name)}`, `<form id="t-form" class="ad-form">
      <label class="field"><span>Nombre del equipo</span><input name="name" required value="${esc(t.name)}" /></label>
      <label class="field"><span>Equipo principal</span><select name="parent"><option value="">Ninguno</option>${ts.filter((x) => x !== t).map((x) => `<option ${(t.parent || '') === x.name ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <fieldset class="field"><span>Miembros</span><div class="ocardgrid ocardgrid--modal">${all.map((u, k) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="m" value="${k}" ${u.team === t.name && t.name ? 'checked' : ''} /><span>${esc(u.name)}${u.team && u.team !== t.name ? ` <small class="muted">(${esc(u.team)})</small>` : ''}</span></label>`).join('')}</div></fieldset>
    </form>`, `<button class="btn btn--primary" type="submit" form="t-form">${i === null ? 'Crear' : 'Guardar'}</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  document.getElementById('t-form').onsubmit = (ev) => {
    ev.preventDefault();
    const name = ev.target.elements.name.value.trim();
    if (!name) return;
    if (ts.some((x) => x !== t && x.name.toLowerCase() === name.toLowerCase())) { toast('Ya existe un equipo con ese nombre'); return; }
    const old = t.name;
    t.name = name; t.parent = ev.target.elements.parent.value || undefined;
    if (i === null) ts.push(t);
    if (old && old !== name) { ts.forEach((x) => { if (x.parent === old) x.parent = name; }); all.forEach((u) => { if (u.team === old) u.team = name; }); }
    const picked = new Set([...ev.target.querySelectorAll('input[name="m"]:checked')].map((x) => Number(x.value)));
    all.forEach((u, k) => { if (picked.has(k)) u.team = name; else if (u.team === name) u.team = ''; });
    save('crm:teams', ts); saveUsers(all); closeModal(); render(); toast(i === null ? `Equipo "${name}" creado` : 'Equipo guardado');
  };
}
function presetModal(i) {
  const list = presets();
  const p = i === null ? { name: '', home: 'Panel de informes', lang: 'Español', tz: '(UTC-06:00) Ciudad de México', dateFormat: 'dd/mm/aaaa', notifEmail: true, notifDesktop: true, notifMobile: false, teams: [], users: [] } : list[i];
  const all = userRows();
  openModal(i === null ? 'Crear ajuste preestablecido' : `Editar ajuste: ${esc(p.name)}`, `<form id="ps-form" class="ad-form">
      <label class="field"><span>Nombre</span><input name="name" required value="${esc(p.name)}" placeholder="Por ejemplo: Equipo de instalación" /></label>
      <div class="pgrid">
        <label class="field"><span>Página de inicio</span><select name="home">${['Panel de informes', 'Contactos', 'Empresas', 'Negocios', 'Tickets', 'Tareas'].map((h) => `<option ${p.home === h ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
        <label class="field"><span>Idioma</span><select name="lang">${['Español', 'Inglés', 'Portugués'].map((h) => `<option ${p.lang === h ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
        <label class="field"><span>Zona horaria</span><select name="tz">${['(UTC-06:00) Ciudad de México', '(UTC+01:00) Madrid', '(UTC-05:00) Bogotá', '(UTC-05:00) Nueva York'].map((h) => `<option ${p.tz === h ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
        <label class="field"><span>Formato de fecha</span><select name="dateFormat">${['dd/mm/aaaa', 'mm/dd/aaaa', 'aaaa-mm-dd'].map((h) => `<option ${p.dateFormat === h ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
      </div>
      <fieldset class="field"><span>Notificaciones iniciales</span><label class="ocheck ocheck--sm"><input type="checkbox" name="notifEmail" ${p.notifEmail ? 'checked' : ''} /><span>Correo</span></label><label class="ocheck ocheck--sm"><input type="checkbox" name="notifDesktop" ${p.notifDesktop ? 'checked' : ''} /><span>Escritorio</span></label><label class="ocheck ocheck--sm"><input type="checkbox" name="notifMobile" ${p.notifMobile ? 'checked' : ''} /><span>Móvil</span></label></fieldset>
      <fieldset class="field"><span>Asignar a equipos</span><div class="ocardgrid ocardgrid--modal">${teams().map((t) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="t" value="${esc(t.name)}" ${(p.teams || []).includes(t.name) ? 'checked' : ''} /><span>${esc(t.name)}</span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><span>Asignar a usuarios</span><div class="ocardgrid ocardgrid--modal">${all.map((u) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="u" value="${esc(u.name)}" ${(p.users || []).includes(u.name) ? 'checked' : ''} /><span>${esc(u.name)}</span></label>`).join('')}</div></fieldset>
    </form>`, `<button class="btn btn--primary" type="submit" form="ps-form">${i === null ? 'Crear' : 'Guardar'}</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  document.getElementById('ps-form').onsubmit = (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const vals = (n) => [...f.querySelectorAll(`input[name="${n}"]:checked`)].map((x) => x.value);
    Object.assign(p, { name: f.elements.name.value.trim(), home: f.elements.home.value, lang: f.elements.lang.value, tz: f.elements.tz.value, dateFormat: f.elements.dateFormat.value, notifEmail: f.elements.notifEmail.checked, notifDesktop: f.elements.notifDesktop.checked, notifMobile: f.elements.notifMobile.checked, teams: vals('t'), users: vals('u'), updated: new Date().toISOString(), by: 'Fernando Lovera Colin' });
    if (!p.name) return;
    if (i === null) { p.id = `p${Date.now().toString(36)}`; list.push(p); }
    savePresets(list); closeModal(); render(); toast(i === null ? `Ajuste "${p.name}" creado` : 'Ajuste guardado');
  };
}
const paneUpdates = () => `<h2>Actualizaciones de productos</h2><p class="muted">Novedades recientes de la plataforma.</p><ul class="updates">${[['Noviembre 2026', 'Vista de panel (Kanban) para contactos y empresas.'], ['Octubre 2026', 'Editor de tarjetas de asociación con vista previa.'], ['Septiembre 2026', 'Nuevo redactor de correo con asistente.'], ['Agosto 2026', 'Edición en línea en las tablas.']].map(([d, t]) => `<li><span class="muted">${d}</span><strong>${t}</strong></li>`).join('')}</ul>`;
const paneIntegrations = integrationsPaneHtml;
const panePrivateApps = () => constructionPane('Aplicaciones privadas');
const paneApiKey = () => constructionPane('Clave de API');
const paneWebhooks = () => constructionPane('Webhooks');
const paneEmailIntegrations = () => constructionPane('Integraciones de correo');
const paneMarketplace = () => constructionPane('Descargas del mercado');
const paneTrackCode = () => constructionPane('Código de seguimiento');
const paneTrackAnalytics = () => constructionPane('Analíticas de tráfico');
const paneTrackDomains = (title = 'Dominios') => constructionPane(title);
const paneTrackUtm = () => `<h2>Parámetros UTM</h2><p class="muted">Cómo se atribuyen las campañas.</p>${infoList('Parámetros reconocidos', [['utm_source', 'Fuente'], ['utm_medium', 'Medio'], ['utm_campaign', 'Campaña'], ['utm_content', 'Contenido'], ['utm_term', 'Término']])}`;
function panePrivacy() {
  const p = load('crm:privacy', { consent: true, gdpr: false, cookieBanner: true });
  const row = (k, l, d) => `<label class="srow"><span><strong>${l}</strong><small>${d}</small></span><input type="checkbox" class="switch" data-privacy="${k}" ${p[k] ? 'checked' : ''} /></label>`;
  return `<h2>Privacidad y consentimiento</h2>${row('consent', 'Registrar consentimiento de comunicación', 'Guarda la base legal de cada contacto para enviarle correos.')}${row('gdpr', 'Funciones RGPD', 'Permite eliminar contactos de forma permanente y gestionar solicitudes.')}${row('cookieBanner', 'Aviso de cookies en formularios', 'Muestra el aviso en los formularios incrustados.')}`;
}
const paneAccountSecurity = () => `<h2>Seguridad</h2><p>Protege el acceso de tu usuario.</p><div data-mfa-settings></div>${ssoUnavailable}`;
const paneAI = () => constructionPane('IA');
const panePayments = () => constructionPane('Cuenta de pagos');
function paneBilling() { return constructionPane('Cuenta y facturación'); }

// ---------- panes: data management ----------
const KINDS = { text: 'Texto de una línea', number: 'Número', currency: 'Número (moneda)', percent: 'Número (porcentaje)', date: 'Selector de fecha', datetime: 'Fecha y hora', enum: 'Selección desplegable', bool: 'Casilla de verificación', user: 'Usuario', email: 'Texto (correo)', phone: 'Número de teléfono', url: 'Texto (URL)', id: 'Identificador', stage: 'Etapa', status: 'Estado', priority: 'Prioridad', textarea: 'Texto de varias líneas', score: 'Puntuación', file: 'Archivo', calculation: 'Cálculo', rollup: 'Acumulación', sync: 'Sincronización de propiedades' };
// Propiedades page: object card, tabs, filter chips, sortable paged table (as in the original).
Object.assign(state, { propsTab: 'list', propsKind: '', propsUser: '', propsFilter: '', propsSort: { key: 'label', dir: 1 }, propsPage: 1, propsSize: 10, propsSel: new Set() });
const PROP_SINGULAR = { contacts: 'Contacto', companies: 'Empresa', deals: 'Negocio', tickets: 'Ticket', tasks: 'Tarea' };
// Los paneles que leen una tabla entera («Se usa en», conteos por etapa/estado, ciclo de vida, calidad de
// datos) la piden bajo demanda: mientras baja se ve un aviso y al llegar se repinta. Así Ajustes abre al
// instante aunque la base sea grande (fase 2, pedido del usuario 29-dic: el engrane tardaba minutos).
const WHOLE_TABLE_LABEL = { contacts: 'los contactos', companies: 'las empresas', deals: 'los negocios', tickets: 'los tickets' };
function needWholeTable(type) {
  if (!isLazy(type)) return false;
  ensureAll(type).then(() => render()).catch((e) => console.error('[settings] ensureAll', type, e));
  return true;
}
const loadingWholeTable = (type) => `<p class="muted">Descargando ${WHOLE_TABLE_LABEL[type] || 'los registros'} para calcular su uso… tarda unos segundos solo la primera vez.</p>`;
const propGroupsStore = (type) => load(`crm:propgroups:${type}`, []);
function propertyRows(type) {
  const records = ALL[type] ? ALL[type]() : [];
  const custom = customProperties(type);
  const customMap = new Map(custom.map((p) => [p.key, p]));
  const used = (k) => records.filter((r) => r[k] !== undefined && r[k] !== null && r[k] !== '').length;
  return propertyList(type).map((p) => {
    const c = customMap.get(p.key);
    const n = used(p.key);
    return { ...p, custom: Boolean(c), creator: c ? 'Fernando Lovera Colin' : 'Omni', used: n, rate: records.length ? Math.round((n / records.length) * 10000) / 100 : 0 };
  });
}
function paneProperties() {
  const type = state.propsObject;
  if (needWholeTable(type)) return `<h2>Propiedades</h2>${loadingWholeTable(type)}`;
  if (state.propEdit) return propertyEditorHtml(type);
  const sing = PROP_SINGULAR[type];
  const plural = OBJECTS.find((o) => o[0] === type)[1];
  const all = propertyRows(type);
  const archived = customProperties(type).filter((p) => p.archived);
  const groups = [...new Set(all.map((p) => p.group)), ...propGroupsStore(type).filter((g) => !all.some((p) => p.group === g))];
  const kinds = [...new Set(all.map((p) => p.kind))];
  const q = state.propsQuery.trim().toLowerCase();
  let rows = all.filter((p) => (!state.propsGroup || p.group === state.propsGroup) && (!state.propsKind || p.kind === state.propsKind) && (!state.propsUser || (state.propsUser === 'me' ? p.custom : !p.custom)) && (!state.propsFilter || (state.propsFilter === 'used' ? p.used > 0 : state.propsFilter === 'unused' ? p.used === 0 : p.custom)) && (!q || p.label.toLowerCase().includes(q) || p.key.toLowerCase().includes(q)));
  const { key, dir } = state.propsSort;
  rows.sort((a, b) => (typeof a[key] === 'number' ? (a[key] - b[key]) : String(a[key]).localeCompare(String(b[key]), 'es')) * dir);
  const pages = Math.max(1, Math.ceil(rows.length / state.propsSize));
  if (state.propsPage > pages) state.propsPage = pages;
  const page = rows.slice((state.propsPage - 1) * state.propsSize, state.propsPage * state.propsSize);
  const chip = (name, label, current, options) => `<div class="menu"><button class="qchip" type="button" aria-haspopup="true" aria-expanded="false">${esc(current ? (options.find((o) => o[0] === current) || [current, current])[1] : label)} <span class="caret"></span></button><div class="menu__panel"><button class="menu__item${!current ? ' is-current' : ''}" type="button" data-props-set="${name}" data-value="">${label}</button>${options.map(([v, l]) => `<button class="menu__item${current === v ? ' is-current' : ''}" type="button" data-props-set="${name}" data-value="${esc(v)}">${esc(l)}</button>`).join('')}</div></div>`;
  const sortTh = (k, label, cls = '') => `<th class="${cls}"><button class="psort${key === k ? ' is-active' : ''}" type="button" data-props-sort="${k}">${label} <span class="ico-13" aria-hidden="true">${key === k ? (dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']) : ACT_ICONS['sort-none']}</span></button></th>`;
  const tabs = [['list', `Propiedades (${all.length})`], ['logic', 'Lógica condicional'], ['groups', 'Grupos'], ['archived', `Archivado (${archived.length})`]];
  let body = '';
  if (state.propsTab === 'list') {
    const selCount = [...state.propsSel].filter((k) => all.some((p) => p.key === k)).length;
    body = `<div class="pchips">${chip('group', 'Todos los grupos', state.propsGroup, groups.map((g) => [g, g]))}${chip('kind', 'Todos los tipos de campos', state.propsKind, kinds.map((k) => [k, KINDS[k] || k]))}${chip('user', 'Todos los usuarios', state.propsUser, [['me', 'Fernando Lovera Colin'], ['system', 'Omni']])}${chip('filter', 'Todas las propiedades', state.propsFilter, [['used', 'Propiedades en uso'], ['unused', 'Propiedades sin usar'], ['custom', 'Propiedades personalizadas']])}</div>
      <div class="ptoolbar">
        <div class="search search--sm ptoolbar__search"><input type="search" id="props-q" value="${esc(state.propsQuery)}" placeholder="Buscar propiedades" aria-label="Buscar propiedades" /><span class="ico ico--search" aria-hidden="true"></span></div>
        <div class="ptoolbar__right"><span class="muted">🔒 La monitorización de la calidad de los datos está desactivado</span><button class="btn btn--primary" type="button" data-act="new-prop">Crear propiedad</button></div>
      </div>
      ${selCount ? `<div class="pbulk"><strong>${selCount} seleccionada${selCount > 1 ? 's' : ''}</strong><button class="link-btn" type="button" data-act="props-export-sel">Exportar selección</button><button class="link-btn" type="button" data-act="props-archive-sel">Archivar personalizadas</button><button class="link-btn" type="button" data-act="props-clear-sel">Limpiar</button></div>` : ''}
      <table class="mini-table stable proptable"><thead><tr><th class="pcheck"><input type="checkbox" data-props-check-all ${page.length && page.every((p) => state.propsSel.has(p.key)) ? 'checked' : ''} aria-label="Seleccionar todo" /></th>${sortTh('label', 'Nombre')}${sortTh('group', 'Grupo')}${sortTh('creator', 'Creado por')}${sortTh('used', 'Se usa en', 'num')}<th class="num">Tasa de completación</th><th></th></tr></thead><tbody>
        ${page.length ? page.map((p) => `<tr><td class="pcheck"><input type="checkbox" data-props-check="${esc(p.key)}" ${state.propsSel.has(p.key) ? 'checked' : ''} aria-label="Seleccionar ${esc(p.label)}" /></td><td><button class="olink" type="button" data-prop-open="${esc(p.key)}">${esc(p.label)}</button><br /><span class="muted">${esc(KINDS[p.kind] || p.kind)}${p.system ? ' · Solo lectura (la rellena el sistema)' : ''}</span></td><td>${esc(p.group)}</td><td>${esc(p.creator)}</td><td class="num">${p.used ? `<a class="plink" href="../${type}/">${p.used}</a>` : '0'}</td><td class="num">${p.rate.toLocaleString('es-ES', { minimumFractionDigits: p.rate % 1 ? 2 : 0, maximumFractionDigits: 2 })}%</td><td class="num"><div class="menu"><button class="icon-btn icon-btn--sm rowact" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Acciones">${ACT_ICONS['more-v']}</button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-prop-open="${esc(p.key)}">Editar</button>${p.custom ? `<button class="menu__item" type="button" data-prop-archive="${esc(p.key)}">Archivar</button><button class="menu__item menu__item--danger" type="button" data-prop-rm="${esc(p.key)}">Eliminar</button>` : `<button class="menu__item" type="button" data-copy="${esc(p.key)}">Copiar nombre interno</button>`}</div></div></td></tr>`).join('') : '<tr><td colspan="7" class="muted">No hay propiedades que coincidan.</td></tr>'}
      </tbody></table>
      <div class="spager" data-pager="props">${pagination({ page: state.propsPage, pages, size: state.propsSize, sizes: [10, 25, 50, 100] })}</div>`;
  } else if (state.propsTab === 'logic') {
    const rules = type === 'deals' ? dealPipelineDefs().flatMap((p) => Object.entries(p.logic || {}).filter(([, l]) => l.props && l.props.length).map(([k, l]) => ({ pipe: p.name, stage: labelOfStage(p, k), props: l.props }))) : [];
    body = `<div class="shead"><div><h3>Lógica condicional</h3><p class="muted">Muestra o exige propiedades según el valor de otra. Las reglas de las etapas de negocio se crean desde Objetos › Negocios › Pipelines.</p></div>${type === 'deals' ? '<a class="btn btn--primary" href="#obj-deals:pipelines">Crear regla de lógica</a>' : unavailableButton('Crear regla de lógica', 'btn btn--primary')}</div>
      ${rules.length ? simpleTable(['Propiedad de control', 'Valor', 'Propiedades dependientes', 'Pipeline'], rules.map((r) => ['Etapa del negocio', esc(r.stage), r.props.map((x) => `${esc(x.name)}${x.required ? ' <em class="req">*</em>' : ''}`).join(', '), esc(r.pipe)])) : '<p class="pempty">Todavía no hay reglas de lógica condicional para este objeto.</p>'}`;
  } else if (state.propsTab === 'groups') {
    const counts = Object.fromEntries(groups.map((g) => [g, all.filter((p) => p.group === g).length]));
    body = `<div class="shead"><div><h3>Grupos de propiedades</h3><p class="muted">Los grupos ordenan las propiedades en las fichas y en el editor de columnas.</p></div><button class="btn btn--primary" type="button" data-act="new-propgroup">Crear grupo</button></div>
      ${simpleTable(['Nombre del grupo', 'Propiedades', 'Creado por', ''], groups.map((g) => [`<strong>${esc(g)}</strong>`, String(counts[g] || 0), propGroupsStore(type).includes(g) ? 'Fernando Lovera Colin' : 'Omni', propGroupsStore(type).includes(g) ? `<button class="link-btn" type="button" data-propgroup-rm="${esc(g)}" ${counts[g] ? 'disabled title="Tiene propiedades"' : ''}>Eliminar</button> <button class="link-btn" type="button" data-props-set="group" data-value="${esc(g)}" data-goto-list>Ver propiedades</button>` : `<button class="link-btn" type="button" data-props-set="group" data-value="${esc(g)}" data-goto-list>Ver propiedades</button>`]))}`;
  } else {
    body = `<h3>Propiedades archivadas</h3><p class="muted">Las propiedades archivadas dejan de verse en las fichas y listas. Se eliminan definitivamente a los ${TRASH_DAYS} días.</p>
      ${archived.length ? simpleTable(['Nombre', 'Tipo', 'Grupo', ''], archived.map((p) => [`<strong>${esc(p.label)}</strong>`, esc(KINDS[p.kind] || p.kind), esc(p.group), `<button class="link-btn" type="button" data-prop-restore="${esc(p.key)}">Restaurar</button> <button class="link-btn" type="button" data-prop-rm="${esc(p.key)}">Eliminar</button>`])) : '<p class="pempty">No hay propiedades archivadas.</p>'}`;
  }
  return `<div class="shead"><h2>Propiedades</h2><div class="phead__actions">${unavailableButton(`<span class="ico-13 ico-13--lead" aria-hidden="true">${ACT_ICONS.assistant}</span>Agente de datos`, 'link-btn')}${'<a class="link-btn" href="#data-quality">Calidad de los datos</a>'}<button class="btn btn--ghost" type="button" data-act="props-export">Exportar propiedades</button></div></div>
    <p class="odesc">Las propiedades se usan para reunir y almacenar información acerca de tus registros en Omni. Por ejemplo, un contacto podría tener propiedades como Nombre o Estado del lead.</p>
    <div class="objsel objsel--props"><strong>Selecciona un objeto:</strong><span class="objsel__pick"><select class="ginput" data-props-object aria-label="Objeto">${OBJECTS.map(([k, l]) => `<option value="${k}" ${type === k ? 'selected' : ''}>Propiedades de ${PROP_SINGULAR[k]}</option>`).join('')}</select></span><a class="objsel__link" href="#obj-${type}">Ir a la configuración de ${plural}</a></div>
    <div class="otabs"><div class="otabs__tabs">${tabs.map(([k, l]) => `<button type="button" class="${state.propsTab === k ? 'is-active' : ''}" data-props-tab="${k}">${l}</button>`).join('')}</div></div>
    <div class="obody">${body}</div>`;
}
// ---------- Editor de propiedad (Configuración › Propiedades; pedido del usuario 9-dic-2026) ----------
// Cualquier propiedad (de Omni o personalizada) se abre en su editor completo en la misma página: Detalles, Tipo de
// campo con el gestor de opciones de las de selección (orden por arrastre o flechas, etiqueta en línea, nombre interno,
// «Se usa en», archivar / activar, Activas / Archivadas, buscador, «+ Agregar opción», valor predeterminado) y Reglas y
// acceso. Las opciones editadas se guardan en src/property-options.js (el catálogo queda como base y los cambios de la
// persona ganan en fichas, listas, filtros y formularios); las personalizadas guardan además su definición en su store.
const MANAGED_OPTIONS = {
  contacts: { lifecycle: ['Las etapas del ciclo de vida se gestionan en Objetos › Contactos › Etapa del ciclo de vida.', '#obj-contacts:lifecycle'], status: ['Los estados del lead son fijos en Omni (llevan color de etiqueta en las listas).', ''] },
  companies: { lifecycle: ['Las etapas del ciclo de vida se gestionan en Objetos › Contactos › Etapa del ciclo de vida.', '#obj-contacts:lifecycle'] },
  deals: { pipeline: ['Los pipelines y sus etapas se gestionan en Objetos › Negocios › Pipelines.', '#obj-deals:pipelines'], stage: ['Las etapas se gestionan en Objetos › Negocios › Pipelines.', '#obj-deals:pipelines'] },
  tickets: { pipeline: ['Los pipelines y sus estados se gestionan en Objetos › Tickets › Pipelines.', '#obj-tickets:pipelines'], status: ['Los estados se gestionan en Objetos › Tickets › Pipelines.', '#obj-tickets:pipelines'] },
  tasks: {},
};
const managedNote = (type, key) => (MANAGED_OPTIONS[type] || {})[key] || null;
const optionsEditable = (type, p) => p.kind === 'enum' && !p.system && !managedNote(type, p.key);
function openPropertyEditor(type, key) {
  const p = propertyRows(type).find((x) => x.key === key);
  if (!p) return false;
  state.propEdit = key;
  state.propDraft = { label: p.label, desc: p.desc || '', group: p.group, kind: p.kind, default: p.defaultValue || '', options: (p.optionDefs || []).map((o) => ({ ...o })), required: Boolean(p.required), unique: Boolean(p.unique), maxLength: p.maxLength || '', sensitive: Boolean(p.sensitive), readOnly: Boolean(p.readOnly), visible: Boolean(p.visible), view: 'active', query: '', focusNew: false };
  return true;
}
function propertyEditorHtml(type) {
  const key = state.propEdit;
  const p = propertyRows(type).find((x) => x.key === key);
  const d = state.propDraft;
  if (!p || !d) { state.propEdit = null; state.propDraft = null; return paneProperties(); }
  const sing = PROP_SINGULAR[type];
  const plural = OBJECTS.find((o) => o[0] === type)[1].toLowerCase();
  const records = ALL[type] ? ALL[type]() : [];
  const managed = managedNote(type, key);
  const editable = optionsEditable(type, p);
  const kindLabel = KINDS[d.kind] || (PROP_KINDS.find(([k]) => k === d.kind) || [d.kind, d.kind])[1];
  const groups = [...new Set([d.group, 'Propiedades personalizadas', ...propGroupsStore(type), ...propertyGroups(type).map((g) => g.title)].filter(Boolean))];
  const field = (label, inner, full = false) => `<label class="field gfield${full ? ' pgrid__full' : ''}"><span>${label}</span>${inner}</label>`;
  const q = d.query.trim().toLowerCase();
  const rows = d.options.map((o, i) => ({ ...o, i })).filter((o) => (d.view === 'archived' ? o.hidden : !o.hidden) && (!q || o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)));
  const nActive = d.options.filter((o) => !o.hidden).length;
  const nArchived = d.options.length - nActive;
  // Subir / Bajar se mueven entre las opciones de la misma pestaña (activas o archivadas): la primera y la última
  // de la pestaña tienen su flecha deshabilitada aunque en el orden completo haya archivadas antes o después.
  const sameTab = d.options.map((o, i) => ({ o, i })).filter(({ o }) => Boolean(o.hidden) === (d.view === 'archived'));
  const firstIdx = sameTab.length ? sameTab[0].i : -1;
  const lastIdx = sameTab.length ? sameTab[sameTab.length - 1].i : -1;
  const optionsHtml = editable
    ? `<div class="popts" id="popts">
        <div class="popts__bar">
          <div class="ptabs ptabs--sub popts__tabs">${[['active', `Activas (${nActive})`], ['archived', `Archivadas (${nArchived})`]].map(([k, l]) => `<button type="button" class="${d.view === k ? 'is-active' : ''}" data-opt-view="${k}">${l}</button>`).join('')}</div>
          <div class="popts__tools"><div class="search search--sm popts__search"><input type="search" id="opt-q" value="${esc(d.query)}" placeholder="Buscar opciones" aria-label="Buscar opciones" /><span class="ico ico--search" aria-hidden="true"></span></div><button class="link-btn" type="button" data-act="opt-add">+ Agregar opción</button></div>
        </div>
        <table class="mini-table stable ptable ptable--options" data-dnd="propopts"><thead><tr><th class="phandle" aria-label="Orden"></th><th>Etiqueta</th><th>Nombre interno</th><th class="num">Se usa en</th><th></th></tr></thead><tbody>
          ${rows.length ? rows.map((o) => `<tr data-row="${o.i}" data-opt="${esc(o.isNew ? `__nueva_${o.i}` : o.value)}"${o.isNew ? ' data-new="1"' : ''}${o.hidden ? ' class="is-archived"' : ''}>
            <td class="phandle"><span class="card__grip popts__grip" title="Arrastrar para reordenar" aria-hidden="true">⋮⋮</span><span class="pmoves"><button type="button" class="icon-btn icon-btn--sm" data-opt-move="-1" data-i="${o.i}" ${o.i === firstIdx ? 'disabled' : ''} aria-label="Subir">${ACT_ICONS['sort-asc']}</button><button type="button" class="icon-btn icon-btn--sm" data-opt-move="1" data-i="${o.i}" ${o.i === lastIdx ? 'disabled' : ''} aria-label="Bajar">${ACT_ICONS['sort-desc']}</button></span></td>
            <td><input class="popts__label" data-opt-label="${o.i}" value="${esc(o.label)}" aria-label="Etiqueta de la opción ${esc(o.value || 'nueva')}" maxlength="100" placeholder="${o.isNew ? 'Etiqueta de la opción nueva' : ''}" /></td>
            <td class="muted popts__value">${o.isNew ? '<span class="tag tag--new">Nueva · se crea al guardar</span>' : esc(o.value)}</td>
            <td class="num">${o.isNew ? '0' : optionUsage(records, key, o.value)}</td>
            <td>${o.isNew ? `<button class="link-btn" type="button" data-opt-remove="${o.i}">Quitar</button>` : o.hidden ? `<button class="link-btn" type="button" data-opt-restore="${o.i}">Activar</button>` : `<button class="link-btn" type="button" data-opt-archive="${o.i}">Archivar</button>`}</td>
          </tr>`).join('') : `<tr><td colspan="5" class="pempty pempty--row">${q ? 'Ninguna opción coincide con la búsqueda.' : d.view === 'archived' ? 'No hay opciones archivadas.' : 'Esta propiedad todavía no tiene opciones: agrega la primera.'}</td></tr>`}
        </tbody></table>
        <p class="muted popts__hint">Las opciones archivadas no se ofrecen al elegir; los ${esc(plural)} que ya las tienen las siguen mostrando. «Se usa en» cuenta los ${esc(plural)} con esa opción.</p>
      </div>
      ${field('Valor predeterminado al crear registros', `<select name="default">${[['', 'Sin valor predeterminado'], ...d.options.filter((o) => !o.hidden && !o.isNew).map((o) => [o.value, o.label])].map(([v, l]) => `<option value="${esc(v)}" ${d.default === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`)}`
    : managed
      ? `<p class="muted popts__managed">${esc(managed[0])}${managed[1] ? ` <a class="plink" href="${managed[1]}">Ir ahí</a>` : ''}</p>`
      : d.kind === 'bool'
        ? '<p class="muted popts__managed">Casilla de verificación: Sí / No.</p>'
        : p.system ? '<p class="muted popts__managed">Solo lectura: la rellena el sistema y no tiene opciones que editar.</p>' : '';
  const rulesHtml = p.custom
    ? `<fieldset><legend>Reglas de validación</legend>
        ${[['required', 'Obligatoria al crear'], ['unique', 'Valor único']].map(([k, l]) => `<label class="ocheck"><input type="checkbox" name="${k}" ${d[k] ? 'checked' : ''} /><span>${l}</span></label>`).join('')}
        <label class="field" ${['text', 'textarea'].includes(d.kind) ? '' : 'hidden'}><span>Longitud máxima</span><input name="maxLength" type="number" min="1" step="1" value="${esc(d.maxLength)}" /></label></fieldset>
      <fieldset><legend>Datos sensibles y control de acceso</legend>
        ${[['sensitive', 'Dato sensible (oculto en CSV)'], ['readOnly', 'Solo lectura en fichas y listas']].map(([k, l]) => `<label class="ocheck"><input type="checkbox" name="${k}" ${d[k] ? 'checked' : ''} /><span>${l}</span></label>`).join('')}</fieldset>
      <label class="ocheck ocheck--sm"><input type="checkbox" name="visible" ${d.visible ? 'checked' : ''} /><span><strong>Mostrar en el formulario de creación</strong><small>La propiedad se pide también al crear un registro desde el panel «Crear».</small></span></label>`
    : `<p class="muted">Las reglas de las propiedades de Omni las fija el sistema${p.system ? ': solo lectura, la rellena el sistema' : ''}${p.required ? '; obligatoria al crear' : ''}. Las propiedades personalizadas sí las editan aquí.</p>`;
  return `<div class="pedit">
    <p class="pedit__back"><button class="link-btn" type="button" data-act="prop-back">‹ Propiedades de ${esc(sing)}</button></p>
    <div class="shead pedit__head"><div><h2>${esc(d.label || p.label)}</h2><p class="muted">${esc(kindLabel)} · Nombre interno <span class="pedit__key" data-internal>${esc(key)}</span> · ${p.custom ? 'Propiedad personalizada' : 'Propiedad de Omni'}${p.system ? ' · Solo lectura (la rellena el sistema)' : ''}</p></div><span class="muted pedit__usage">Se usa en ${p.used} ${p.used === 1 ? 'registro' : 'registros'} (${p.rate.toLocaleString('es-ES', { maximumFractionDigits: 2 })}%)</span></div>
    <form class="peditor pmanage" id="prop-editor" data-prop-key="${esc(key)}" novalidate>
      <section class="pedit__section"><h3>Detalles</h3>
        <div class="pgrid">
          ${field('Etiqueta', `<input name="label" required maxlength="120" value="${esc(d.label)}" ${p.custom ? '' : 'disabled title="El nombre de las propiedades de Omni es fijo"'} />`)}
          ${field('Nombre interno', `<input value="${esc(key)}" disabled />`)}
          ${field('Objeto', `<input value="${esc(sing)}" disabled />`)}
          ${field('Grupo', p.custom ? `<select name="group">${groups.map((g) => `<option ${d.group === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : `<input value="${esc(d.group)}" disabled />`)}
          ${field('Descripción', `<input name="desc" maxlength="300" value="${esc(d.desc)}" placeholder="Para qué sirve esta propiedad" />`, true)}
        </div>
      </section>
      <section class="pedit__section"><h3>Tipo de campo</h3>
        ${p.custom ? field('Tipo de campo', `<select name="kind" id="prop-kind">${PROP_KINDS.map(([k, l]) => `<option value="${k}" ${d.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`) : field('Tipo de campo', `<input value="${esc(kindLabel)}" data-kind-label disabled />`)}
        ${optionsHtml}
      </section>
      <section class="pedit__section"><h3>Reglas y acceso</h3>${rulesHtml}</section>
      <div class="sform__btns gsave"><button class="btn btn--primary" type="submit">Guardar</button><button class="btn btn--ghost" type="button" data-act="prop-back">Cancelar</button></div>
    </form>
  </div>`;
}
async function savePropertyEditor(type) {
  const key = state.propEdit;
  const d = state.propDraft;
  const p = propertyRows(type).find((x) => x.key === key);
  if (!p || !d) return;
  if (p.custom && !d.label.trim()) { toast('Escribe la etiqueta de la propiedad'); return; }
  if (optionsEditable(type, p)) {
    // New options take their internal name from the label (unique within the property); empty new rows are dropped.
    const used = new Set(d.options.filter((o) => !o.isNew).map((o) => o.value));
    d.options = d.options.map((o) => ({ ...o, label: String(o.label || '').trim() })).filter((o) => !(o.isNew && !o.label));
    d.options.forEach((o) => {
      if (o.isNew) { let v = o.label; let n = 2; while (used.has(v)) { v = `${o.label} ${n}`; n += 1; } o.value = v; used.add(v); delete o.isNew; }
      if (!o.label) o.label = o.value;
    });
    if (d.default && !d.options.some((o) => o.value === d.default && !o.hidden)) d.default = '';
    savePropertyOverride(type, key, { ...(propertyOverride(type, key) || {}), options: d.options.map(({ value, label, hidden }) => ({ value, label, hidden: Boolean(hidden) })), default: d.default });
  }
  if (!p.custom) {
    const prev = propertyOverride(type, key) || {};
    if ((d.desc || '') !== (p.desc || '') || prev.desc !== undefined) savePropertyOverride(type, key, { ...prev, ...(propertyOverride(type, key) || {}), desc: d.desc || '' });
  } else {
    const list = customProperties(type);
    const i = list.findIndex((x) => x.key === key);
    const previous = i >= 0 ? list[i] : {};
    const computed = COMPUTED_KINDS.has(d.kind);
    const prop = { ...previous, key, label: d.label.trim(), group: d.group, kind: d.kind, desc: d.desc, required: d.required && !computed && d.kind !== 'file', unique: d.unique, sensitive: d.sensitive, readOnly: d.readOnly || computed, maxLength: ['text', 'textarea'].includes(d.kind) && d.maxLength ? Number(d.maxLength) : null, visible: d.visible, options: d.kind === 'enum' ? d.options.filter((o) => !o.hidden).map((o) => o.value) : previous.options };
    if (i >= 0) list[i] = prop; else list.push(prop);
    try { await saveCustomProperties(type, list); } catch (e) { toast(`No se pudo guardar: ${e.message}`); return; }
  }
  toast('Propiedad guardada');
  openPropertyEditor(type, key);
  render();
}
function objectPipelineHtml(type) {
  if ((type === 'deals' || type === 'tickets') && needWholeTable(type)) return loadingWholeTable(type);
  if (type === 'deals') return dealPipelinesHtml();
  if (type === 'tickets') return ticketPipelinesHtml();
  return '<p class="muted">Este objeto no usa pipelines. Los ciclos de vida se gestionan en la propiedad "Etapa del ciclo de vida".</p>';
}
// ---------- Ticket pipelines: each one with its own statuses (open or closed), as in the original ----------
// The per-pipeline editor has the original's tabs: Configurar (statuses), Reglas del pipeline (rules and
// required properties per status) and Automatizar (task / notification when a ticket enters a status).
Object.assign(state, { tpipeEdit: null, tpipeSub: 'configure', tpipeTab: 'overview' });
function ticketPipelinesHtml() {
  const defs = ticketPipelineDefs();
  const counts = ticketPipelineCounts();
  if (state.tpipeEdit !== null) return ticketPipelineEditorHtml(defs, counts);
  // «Vista general» / «Etiquetas de Ticket» (the object tags of tickets, src/ticket-tags-ui.js), as for deals.
  const tabs = `<div class="ptabs">${[['overview', 'Vista general'], ['labels', 'Etiquetas de Ticket']].map(([k, l]) => `<button type="button" class="${state.tpipeTab === k ? 'is-active' : ''}" data-tpipe-tab="${k}">${l}</button>`).join('')}</div>`;
  if (state.tpipeTab === 'labels') return tabs + ticketTagsPaneHtml();
  return `${tabs}<h3>Pipelines de tickets</h3><p class="muted">Cada ticket pertenece a un pipeline con sus propios estados; cada estado es <strong>Abierto</strong> o <strong>Cerrado</strong>. El pipeline de soporte predeterminado existe desde el principio con los cuatro estados del original. En la lista de Tickets se eligen con el selector de pipelines.</p>
    ${simpleTable(['Pipeline', 'Estados', 'Abiertos', 'Cerrados', ''], defs.map((p, i) => { const c = counts[p.name] || { open: 0, closed: 0 }; return [`<strong>${esc(p.name)}</strong>${i === 0 ? ' <span class="tag tag--none">Predeterminado</span>' : ''}`, p.stages.map((s) => `<span class="tstage tstage--${s[2]}">${esc(s[1])}</span>`).join(' → '), String(c.open), String(c.closed), `<button class="link-btn" type="button" data-tpipe-edit="${i}">Administrar</button> <button class="link-btn" type="button" data-tpipe-clone="${i}">Clonar</button>${defs.length > 1 ? ` <button class="link-btn" type="button" data-ticketpipe-rm="${i}" ${c.open + c.closed ? 'disabled title="Tiene tickets: muévelos a otro pipeline antes de eliminarlo"' : ''}>Eliminar</button>` : ''}`]; }))}
    <form class="sform" data-save="ticketpipeline"><div class="sform__row"><label class="field"><span>Nuevo pipeline</span><input name="name" required maxlength="60" placeholder="Por ejemplo: Cotizaciones Kafer" /></label></div><p class="muted">Empieza con los estados predeterminados (${DEFAULT_TICKET_STATUSES.map((s) => s[1]).join(', ')}); se cambian en «Administrar».</p><div class="sform__btns"><button class="btn btn--primary" type="submit">Crear pipeline</button></div></form>`;
}
function ticketPipelineEditorHtml(defs, counts) {
  const p = defs[state.tpipeEdit];
  if (!p) { state.tpipeEdit = null; return ticketPipelinesHtml(); }
  const tickets = ALL.tickets();
  const count = (k) => tickets.filter((t) => t.pipeline === p.name && t.status === k).length;
  const c = counts[p.name] || { open: 0, closed: 0 };
  const sub = state.tpipeSub || 'configure';
  const body = sub === 'rules' ? ticketPipelineRulesHtml(p) : sub === 'automate' ? ticketPipelineAutomateHtml(p) : sub === 'labels' ? ticketPipelineTagsHtml(p) : ticketPipelineConfigureHtml(p, count);
  return `<h2>Administrar ${esc(p.name)}</h2>
    <div class="pmanage">
      <div class="pmanage__top">
        <select class="ginput ginput--md pmanage__select" data-tpipe-select aria-label="Pipeline">${defs.map((d, i) => `<option value="${i}" ${i === state.tpipeEdit ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select>
        <div class="menu"><button class="btn btn--ghost" type="button" aria-haspopup="true" aria-expanded="false">Acciones <span class="caret"></span></button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-act="tpipe-rename">Cambiar nombre</button><button class="menu__item" type="button" data-tpipe-clone="${state.tpipeEdit}">Clonar pipeline</button><a class="menu__item" href="../tickets/">Ver tickets</a><button class="menu__item" type="button" data-act="tpipe-back">Volver a pipelines</button></div></div>
      </div>
      <p class="muted">${c.open} ${c.open === 1 ? 'ticket abierto' : 'tickets abiertos'} · ${c.closed} ${c.closed === 1 ? 'cerrado' : 'cerrados'}. Los tickets se mueven entre estados desde la lista, el tablero o la ficha.</p>
      <div class="ptabs ptabs--sub">${[['configure', 'Configurar'], ['rules', 'Reglas del pipeline'], ['automate', 'Automatizar'], ['labels', 'Etiquetas de Ticket']].map(([k, l]) => `<button type="button" class="${sub === k ? 'is-active' : ''}" data-tpipe-sub="${k}">${l}</button>`).join('')}</div>
      ${body}
    </div>`;
}
// «Configurar»: the statuses table of the ticket pipeline.
function ticketPipelineConfigureHtml(p, count) {
  return `<form class="peditor" data-save="ticketpipe-stages" data-tpipe="${state.tpipeEdit}">
        <table class="mini-table stable ptable ptable--stages"><thead><tr><th>Nombre del estado</th><th>Tipo</th><th>Se usa en</th><th></th></tr></thead><tbody>
          ${p.stages.map(([k, l, type], i) => `<tr data-row="${i}"><td class="pstagecell"><span class="pmoves"><button type="button" class="icon-btn icon-btn--sm" data-tstage-move="-1" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${ACT_ICONS['sort-asc']}</button><button type="button" class="icon-btn icon-btn--sm" data-tstage-move="1" data-i="${i}" ${i === p.stages.length - 1 ? 'disabled' : ''} aria-label="Bajar">${ACT_ICONS['sort-desc']}</button></span><input class="cellpop__input cellpop__input--sm pstage" data-tstage-label="${esc(k)}" value="${esc(l)}" required /></td><td><select class="ginput ginput--sm" data-tstage-type="${esc(k)}" aria-label="Tipo de ${esc(l)}"><option value="open" ${type !== 'closed' ? 'selected' : ''}>Abierto</option><option value="closed" ${type === 'closed' ? 'selected' : ''}>Cerrado</option></select></td><td><a class="plink" href="../tickets/">${count(k).toLocaleString('es-ES')}</a></td><td><button type="button" class="link-btn" data-tstage-rm="${esc(k)}" ${count(k) ? 'disabled title="Tiene tickets"' : ''}>Eliminar</button></td></tr>`).join('')}
        </tbody></table>
        <p><button type="button" class="link-btn" data-act="tstage-add">+ Agregar estado</button> <span class="muted">Un pipeline necesita al menos un estado abierto y uno cerrado.</span></p>
        <div class="sform__btns gsave"><button class="btn btn--primary" type="submit">Guardar</button><button class="btn btn--ghost" type="button" data-act="tpipe-back">Cancelar</button></div>
      </form>`;
}
// «Reglas del pipeline»: structural rules plus required properties per status (same UI as deals).
function ticketPipelineRulesHtml(p) {
  const r = p.rules || {};
  return `<h3>Reglas del pipeline</h3><p class="muted">Las reglas se aplican al mover tickets de este pipeline en el tablero. Reglas activas: <strong>${rulesCount(p)}</strong>.</p>
      ${TICKET_PIPE_RULES.map(([k, l, d]) => `<label class="ocheck"><input type="checkbox" data-tpipe-rule="${k}" ${r[k] ? 'checked' : ''} /><span><strong>${l}</strong><small>${d}</small></span></label>`).join('')}
      <h3>Propiedades obligatorias por estado</h3><p class="muted">Pide información al entrar en un estado. Los tickets que no la tengan no podrán moverse a él.</p>
      ${simpleTable(['Estado', 'Propiedades obligatorias', ''], p.stages.map(([k, l]) => [esc(l), (p.required && p.required[k] && p.required[k].length) ? p.required[k].map((x) => `<span class="chip">${esc(x)}</span>`).join(' ') : '<span class="muted">Ninguna</span>', `<button class="link-btn" type="button" data-act="tpipe-required" data-stage="${esc(k)}">Editar</button>`]))}`;
}
// «Automatizar»: what happens when a ticket enters each status.
function ticketPipelineAutomateHtml(p) {
  const a = p.automation || {};
  return `<h3>Automatizar</h3><p class="muted">Elige qué ocurre cuando un ticket entra en cada estado de este pipeline. Se ejecuta al mover la tarjeta en el tablero.</p>
      <div class="pautos">${p.stages.map(([k, l]) => { const s = a[k] || {}; const n = Object.values(s).filter(Boolean).length; return `<div class="pauto"><div class="pauto__head"><strong>Cuando un ticket entra en «${esc(l)}»</strong><span class="muted">${n ? `${n} acción${n > 1 ? 'es' : ''}` : 'Sin acciones'}</span></div>${TICKET_PIPE_AUTOS.map(([ak, al]) => `<label class="ocheck ocheck--sm"><input type="checkbox" data-tpipe-auto="${ak}" data-stage="${esc(k)}" ${s[ak] ? 'checked' : ''} /><span>${al}</span></label>`).join('')}</div>`; }).join('')}</div>`;
}
// Reads the editor's inputs into the pipeline definition (so reordering and adding keep unsaved edits).
function collectTicketPipeline(p) {
  const form = root.querySelector('form[data-save="ticketpipe-stages"]');
  if (!form || !p) return p;
  p.stages.forEach((s) => {
    const l = form.querySelector(`[data-tstage-label="${s[0]}"]`);
    const t = form.querySelector(`[data-tstage-type="${s[0]}"]`);
    if (l && l.value.trim()) s[1] = l.value.trim();
    if (t) s[2] = t.value === 'closed' ? 'closed' : 'open';
  });
  return p;
}
const ticketStatusKey = (p, label) => {
  const base = String(label).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'estado';
  let k = base;
  let n = 2;
  while (p.stages.some((s) => s[0] === k)) { k = `${base}_${n}`; n += 1; }
  return k;
};
const ticketPipelineHasBoth = (stages) => stages.some((s) => s[2] !== 'closed') && stages.some((s) => s[2] === 'closed');
// ---------- Deal pipelines: overview table, labels, per-pipeline stage editor ----------
Object.assign(state, { pipeTab: 'overview', pipeEdit: null, pipeQuery: '' });
const STAGE_COLORS = [['none', 'Texto (sin color)'], ['dot', '<span class="pdot" aria-hidden="true"></span> Texto con punto de color'], ['badge', '<span class="pbadge">Texto en insignia de color</span>']];
// «Etiquetas de Negocio»: the real deal tags (colour/emoji + filters, applied automatically to the deals);
// the association labels live in Objetos › Configuración › «Etiquetas de asociación».
const labelsHtml = () => dealTagsPaneHtml();
function dealPipelinesHtml() {
  const defs = dealPipelineDefs();
  const deals = ALL.deals();
  if (state.pipeEdit !== null) return pipelineEditorHtml(defs, deals);
  const sub = `<div class="ptabs">${[['overview', 'Vista general'], ['labels', 'Etiquetas de Negocio']].map(([k, l]) => `<button type="button" class="${state.pipeTab === k ? 'is-active' : ''}" data-pipe-tab="${k}">${l}</button>`).join('')}</div>`;
  if (state.pipeTab === 'labels') return sub + labelsHtml();
  const s = objSetting('deals');
  const q = state.pipeQuery.trim().toLowerCase();
  const rows = defs.map((p, i) => ({ p, i })).filter(({ p }) => !q || p.name.toLowerCase().includes(q));
  const calc = defs.reduce((n, p) => n + p.stages.length * 4, 0);
  const inPipe = (p) => deals.filter((d) => d.pipeline === p.name).length;
  return `${sub}
    <div class="ofield"><strong>Definir los colores de visualización del pipeline <span class="info">ⓘ</span></strong>
      <div class="pcolors">${STAGE_COLORS.map(([k, l]) => `<button type="button" class="pcolor${(s.stageColor || 'none') === k ? ' is-active' : ''}" data-stage-color="${k}">${l}</button>`).join('')}</div></div>
    <div class="ofield"><strong>Propiedades calculadas de etapa <span class="info">ⓘ</span></strong><div class="pcalc">${calc.toLocaleString('es-ES')}/4.500 habilitados</div></div>
    <div class="ptoolbar">
      <div class="search search--sm ptoolbar__search"><input type="search" id="pipe-q" placeholder="Buscar pipelines" aria-label="Buscar pipelines" value="${esc(state.pipeQuery)}" /><span class="ico ico--search" aria-hidden="true"></span></div>
      <div class="ptoolbar__right"><span>${defs.length} pipelines de objetos del tipo negocio | <strong class="plink">${100 - defs.length} pipelines restantes</strong></span>
        <div class="menu"><button class="btn btn--primary" type="button" aria-haspopup="true" aria-expanded="false">Crear pipeline <span class="caret"></span></button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-act="new-pipeline">Crear desde cero</button><button class="menu__item" type="button" data-act="clone-pipeline">Clonar</button></div></div></div>
    </div>
    <table class="mini-table stable ptable"><thead><tr><th></th><th>Pipeline <span class="muted ico-13" aria-hidden="true">${ACT_ICONS['sort-none']}</span></th><th>Descripción del pipeline</th><th class="num">Propiedades calculadas de etapa <span class="info">ⓘ</span></th><th class="num">Etiquetas de negocios</th><th class="num">Reglas del pipeline <span class="info">ⓘ</span></th><th class="num">Número de etapas</th><th class="num">Negocios</th><th class="num">ID interno</th><th class="num">Acciones</th></tr></thead><tbody data-dnd="pipes">
      ${rows.length ? rows.map(({ p, i }) => { const acc = p.access || { mode: 'all' }; return `<tr data-row="${i}"><td class="phandle" title="Arrastra para cambiar el orden" aria-hidden="true">⋮⋮</td><td><button class="olink" type="button" data-pipe-edit="${i}">${esc(p.name)}</button>${i === 0 ? ' <span class="tag tag--new">Predeterminado</span>' : ''}${acc.mode === 'private' ? ' <span class="tag tag--none" title="Privado para ti">🔒 Privado</span>' : acc.mode === 'teams' || acc.mode === 'select' ? ` <span class="tag tag--none" title="Acceso restringido a ${esc([...(acc.teams || []), ...(acc.users || [])].join(', '))}">🔒 ${(acc.teams || []).length + (acc.users || []).length}</span>` : ''}</td><td class="pdesccell"><span class="muted">${p.desc ? esc(p.desc) : '--'}</span><button class="icon-btn icon-btn--round icon-btn--sm rowact" type="button" data-pipe-desc="${i}" aria-label="Editar descripción">✎</button></td><td class="num">${p.stages.length * 4}</td><td class="num">${tagsForPipeline(p.id).length}</td><td class="num">${rulesCount(p)}</td><td class="num">${p.stages.length}</td><td class="num">${inPipe(p)}</td><td class="num muted pidcell">${p.id}<button class="icon-btn icon-btn--sm rowact" type="button" data-copy="${p.id}" aria-label="Copiar ID">⧉</button></td><td class="num"><div class="menu"><button class="icon-btn icon-btn--sm" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Acciones del pipeline">${ACT_ICONS['more-v']}</button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-pipe-access="${i}">Gestionar acceso</button><button class="menu__item" type="button" data-pipe-clone="${i}">Clonar</button><button class="menu__item menu__item--danger" type="button" data-pipe-rm="${i}" ${defs.length < 2 ? 'disabled' : ''}>Eliminar</button></div></div></td></tr>`; }).join('') : '<tr><td colspan="10" class="muted">No hay pipelines que coincidan con la búsqueda.</td></tr>'}
    </tbody></table>`;
}
// Rules a pipeline can enforce on its deals (checked by the deals board when a card is dragged).
const PIPE_RULES = [
  ['firstStage', 'Restringir la creación de negocios a la primera etapa', 'Los negocios nuevos de este pipeline empiezan siempre en la primera etapa.'],
  ['noSkip', 'Limitar los saltos de etapa', 'Un negocio solo puede avanzar a la etapa siguiente (o cerrarse como perdido).'],
  ['noBack', 'Impedir retroceder de etapa', 'Un negocio no puede volver a una etapa anterior.'],
  ['lockClosed', 'Restringir la edición de negocios cerrados', 'Los negocios ganados o perdidos no se pueden mover a otra etapa.'],
  ['requireAmount', 'Exigir un importe para cerrar como ganado', 'No se puede marcar un negocio como ganado sin importe.'],
];
const PIPE_AUTOS = [['task', 'Crear una tarea de seguimiento para el propietario'], ['notify', 'Enviar una notificación al propietario'], ['closeDate', 'Actualizar la fecha de cierre a hoy']];
const rulesCount = (p) => Object.values(p.rules || {}).filter(Boolean).length;
const labelOfStage = (p, k) => (p.stages.find((s) => s[0] === k) || [k, k])[1];
// Conditional property logic per stage: closed stages ship with one built-in rule.
const logicCount = (p, k) => ((p.logic && p.logic[k] && p.logic[k].props && p.logic[k].props.length) ? 1 : 0) + (k === 'won' || k === 'lost' ? 1 : 0);
const LOGIC_PROPS = ['Etapa del negocio', 'Pipeline', 'Importe', 'Prioridad', 'Tipo de negocio', 'Propietario del negocio'];
const LOGIC_OPS = ['es igual a', 'no es igual a', 'está definido', 'no está definido'];
const stageValue = (p, k) => (p && p.lifecycle ? labelOfStage(p, k) : `${labelOfStage(p, k)} (${p.name})`);
function defaultLogic(p, k) {
  if (k === 'won') return { groups: [{ conditions: [{ prop: 'Etapa del negocio', op: 'es igual a', value: stageValue(p, k) }] }], props: [{ name: 'Motivo de cierre ganado', required: true }], builtin: true };
  if (k === 'lost') return { groups: [{ conditions: [{ prop: 'Etapa del negocio', op: 'es igual a', value: stageValue(p, k) }] }], props: [{ name: 'Motivo de cierre perdido', required: true }], builtin: true };
  return { groups: [{ conditions: [{ prop: stageProp(p), op: 'es igual a', value: stageValue(p, k) }] }], props: [] };
}
// The logic editor works either on a deal pipeline (state.pipeEdit) or on the shared lifecycle definition.
const stageProp = (p) => (p && p.lifecycle ? 'Etapa del ciclo de vida' : 'Etapa del negocio');
const logicProps = (p) => (p && p.lifecycle ? ['Etapa del ciclo de vida', 'Estado del lead', 'Propietario', 'Fuente original', 'País/región'] : LOGIC_PROPS);
function logicTarget() {
  if (state.logicEdit && state.logicEdit.lifecycle) {
    const p = lifecycleDef();
    return { p, defs: [], persist: (msg) => { saveLifecycleDef(p); if (msg) toast(msg); } };
  }
  const defs = dealPipelineDefs();
  return { p: defs[state.pipeEdit], defs, persist: (msg) => persistPipelines(defs, msg) };
}
function logicHtml() {
  const { stage, draft, preview, adding, addingProp, lifecycle, objectType } = state.logicEdit;
  const { p, defs } = logicTarget();
  const pv = preview || stage;
  const SP = stageProp(p);
  // A group is true for the previewed stage when all its stage conditions match (other properties count as true).
  const groupTrue = (g) => g.conditions.every((c) => (c.prop !== SP ? true : c.op === 'es igual a' ? c.value === stageValue(p, pv) : c.op === 'no es igual a' ? c.value !== stageValue(p, pv) : true));
  const show = draft.groups.some(groupTrue) ? draft.props : [];
  const propType = lifecycle ? objectType || 'contacts' : 'deals';
  const available = propertyList(propType).map((x) => x.label).filter((l) => !draft.props.some((x) => x.name === l)).slice(0, 80);
  const condEditor = (gi) => `<div class="lcond lcond--edit" data-gi="${gi}">
      <select class="ginput ginput--sm" data-cond-prop>${logicProps(p).map((x) => `<option ${adding.prop === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <select class="ginput ginput--sm" data-cond-op>${LOGIC_OPS.map((x) => `<option ${adding.op === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      ${adding.prop === SP ? `<select class="ginput ginput--sm" data-cond-value>${p.stages.map(([k]) => `<option ${adding.value === stageValue(p, k) ? 'selected' : ''}>${esc(stageValue(p, k))}</option>`).join('')}</select>` : adding.prop === 'Pipeline' ? `<select class="ginput ginput--sm" data-cond-value>${defs.map((d) => `<option ${adding.value === d.name ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select>` : `<input class="ginput ginput--sm" data-cond-value value="${esc(adding.value || '')}" placeholder="Valor" ${adding.op.includes('definido') ? 'disabled' : ''} />`}
      <button class="btn btn--primary btn--sm" type="button" data-logic-cond-apply="${gi}">Aplicar</button><button class="btn btn--ghost btn--sm" type="button" data-logic-cond-cancel>Cancelar</button>
    </div>`;
  return `<div class="logic" role="dialog" aria-modal="true" aria-labelledby="logic-title">
    <header class="logic__head"><div><h2 id="logic-title">Editar lógica de propiedad</h2><span class="muted">${lifecycle ? esc(OBJ_META[propType].s) : 'Negocio'} · ${esc(labelOfStage(p, stage))}</span></div><div class="logic__btns"><button class="btn btn--ghost" type="button" data-logic-save>Guardar</button><button class="icon-btn icon-btn--round" type="button" data-logic-close aria-label="Cerrar">×</button></div></header>
    <div class="logic__body">
      <section class="logic__left">
        <p>La lógica de propiedades te permite mostrar y solicitar propiedades basadas en el valor de otra propiedad.</p>
        <h3>Establecer condiciones</h3><p class="muted">Las propiedades dependientes aparecen cuando cualquier grupo es verdadero.</p>
        ${draft.groups.map((g, gi) => `<div class="lgroup"><div class="lgroup__head"><strong>Grupo ${gi + 1}</strong><span><button class="icon-btn icon-btn--round icon-btn--sm" type="button" data-logic-group-copy="${gi}" aria-label="Duplicar grupo">⧉</button><button class="icon-btn icon-btn--round icon-btn--sm" type="button" data-logic-group-rm="${gi}" aria-label="Eliminar grupo" ${draft.groups.length < 2 ? 'disabled' : ''}>${ACT_ICONS.trash}</button></span></div>
          ${g.conditions.map((c, ci) => `<div class="lcond"><span><strong>${esc(c.prop)}</strong> ${esc(c.op)}${c.op.includes('definido') ? '' : `: <strong>"${esc(c.value)}"</strong>`}</span><button class="icon-btn icon-btn--round icon-btn--sm" type="button" data-logic-cond-rm="${gi}:${ci}" aria-label="Quitar condición">×</button></div>`).join('')}
          ${adding && adding.gi === gi ? condEditor(gi) : `<button class="pill pill--sm" type="button" data-logic-cond-add="${gi}">+ Agregar condición</button>`}
        </div>`).join('')}
        <button class="pill pill--sm" type="button" data-logic-group-add>+ Agregar grupo</button>
        <h3>Muestra estas propiedades (${draft.props.length})</h3><p class="muted">Elige qué propiedades aparecen y si son obligatorias.</p>
        ${draft.props.map((x, i) => `<div class="lprop"><strong>${esc(x.name)}</strong><label class="lprop__req"><input type="checkbox" data-logic-prop-req="${i}" ${x.required ? 'checked' : ''} /> Obligatoria</label><button class="icon-btn icon-btn--round icon-btn--sm" type="button" data-logic-prop-rm="${i}" aria-label="Quitar propiedad">×</button></div>`).join('')}
        ${addingProp ? `<div class="lcond lcond--edit"><select class="ginput ginput--sm" data-prop-pick>${available.map((l) => `<option>${esc(l)}</option>`).join('')}</select><label class="lprop__req"><input type="checkbox" data-prop-pick-req /> Obligatoria</label><button class="btn btn--primary btn--sm" type="button" data-logic-prop-apply>Agregar</button><button class="btn btn--ghost btn--sm" type="button" data-logic-prop-cancel>Cancelar</button></div>` : `<button class="pill pill--sm" type="button" data-logic-prop-add>+ Agregar propiedad</button>`}
      </section>
      <section class="logic__right">
        <h3>Vista previa</h3><p class="muted">Cambia el valor de abajo para probar cómo se comporta tu lógica en un registro.</p>
        <label class="gfield"><span>${SP}</span><select class="ginput ginput--md" data-logic-preview>${p.stages.map(([k]) => `<option value="${k}" ${pv === k ? 'selected' : ''}>${esc(stageValue(p, k))}</option>`).join('')}</select></label>
        <div class="lpreview">${show.length ? `<p class="muted">Propiedades que se piden en esta etapa:</p>${show.map((x) => `<label class="gfield lpreview__field"><span>${esc(x.name)}${x.required ? ' <em class="req">*</em>' : ''}</span><input class="ginput" placeholder="${x.required ? 'Obligatoria' : 'Opcional'}" /></label>`).join('')}` : '<p class="lpreview__empty">No existen propiedades dependientes para esta opción</p>'}</div>
      </section>
    </div>
  </div>`;
}
function openLogic(k, lifecycle = false, objectType = 'contacts') {
  const p = lifecycle ? lifecycleDef() : dealPipelineDefs()[state.pipeEdit];
  const saved = p.logic && p.logic[k];
  state.logicEdit = { stage: k, lifecycle, objectType, draft: JSON.parse(JSON.stringify(saved || defaultLogic(p, k))), preview: k, adding: null, addingProp: false };
}
const PROBS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
function pipelineEditorHtml(defs, deals) {
  const p = defs[state.pipeEdit];
  if (!p) { state.pipeEdit = null; return dealPipelinesHtml(); }
  const sub = state.pipeSub || 'configure';
  const count = (k) => deals.filter((d) => d.pipeline === p.name && d.stage === k).length;
  const tabs = [['configure', 'Configurar'], ['rules', 'Reglas del pipeline'], ['automate', 'Automatizar'], ['labels', 'Etiquetas de Negocio']];
  let body = '';
  if (sub === 'configure') {
    body = `<form class="peditor" data-save="pipeline" data-pipe="${state.pipeEdit}">
      <div class="pdesc"><strong>Descripción del pipeline</strong><div>${p.desc ? esc(p.desc) : '--'} <button type="button" class="icon-btn icon-btn--round icon-btn--sm" data-act="pipe-desc" aria-label="Editar descripción">✎</button></div></div>
      <div class="pdesc"><strong>Propiedades calculadas de etapa <span class="info">ⓘ</span></strong><div>${p.stages.length * 4} habilitado(s)</div></div>
      <table class="mini-table stable ptable ptable--stages"><thead><tr><th>Nombre de la etapa</th><th>Descripción de la etapa</th><th>Probabilidad</th><th>Categoría de previsión</th><th>Se usa en</th><th>Reglas de lógica condicional <span class="info">ⓘ</span></th><th><span class="plink">Reglas del pipeline <span class="info">ⓘ</span></span></th><th></th></tr></thead><tbody data-dnd="stages">
        ${p.stages.map(([k, l, prob, desc], i) => {
          const closed = isClosedStage(k);
          const opts = closed ? `<option value="${prob}">${k === 'won' ? 'Ganados (100%)' : k === 'lost' ? 'Perdidos (0%)' : 'Eliminados (0%)'}</option>` : [...new Set([...PROBS, Number(prob)])].sort((a, b) => a - b).map((v) => `<option value="${v}" ${Number(prob) === v ? 'selected' : ''}>${v}%</option>`).join('');
          const ruleHits = (p.rules && p.rules.lockClosed && closed ? 1 : 0) + (p.rules && p.rules.firstStage && i === 0 ? 1 : 0) + (p.rules && p.rules.requireAmount && k === 'won' ? 1 : 0);
          return `<tr data-row="${i}"><td class="pstagecell"><span class="phandle" title="Arrastra para cambiar el orden" aria-hidden="true">⋮⋮</span><span class="pmoves"><button type="button" class="icon-btn icon-btn--sm" data-stage-move="-1" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${ACT_ICONS['sort-asc']}</button><button type="button" class="icon-btn icon-btn--sm" data-stage-move="1" data-i="${i}" ${i === p.stages.length - 1 ? 'disabled' : ''} aria-label="Bajar">${ACT_ICONS['sort-desc']}</button></span><input class="cellpop__input cellpop__input--sm pstage" data-stage-label="${k}" value="${esc(l)}" required /></td><td><input class="cellpop__input cellpop__input--sm" data-stage-desc="${k}" value="${esc(desc || '')}" placeholder="--" /></td><td><select class="ginput ginput--sm pprob" data-stage-prob="${k}" ${closed ? 'disabled' : ''}>${opts}</select></td><td><select class="ginput ginput--sm" data-stage-forecast="${esc(k)}" aria-label="Categoría de previsión de ${esc(l)}">${FORECAST_CATEGORIES.map(([value, label]) => `<option value="${value}" ${stageForecastCategory(p.stages[i]) === value ? 'selected' : ''}>${label}</option>`).join('')}</select></td><td><a class="plink" href="../deals/">${count(k).toLocaleString('es-ES')}</a></td><td>${logicCount(p, k) ? `<button type="button" class="link-btn plogic" data-logic-edit="${k}">${logicCount(p, k)} regla${logicCount(p, k) > 1 ? 's' : ''} de lógica</button>` : `<span class="muted rowdash">--</span><button type="button" class="pill pill--sm rowact" data-logic-edit="${k}">Agregar regla</button>`}</td><td>${ruleHits ? `<span class="muted">${ruleHits} regla${ruleHits > 1 ? 's' : ''}</span>` : '<span class="muted rowdash">--</span>'}<button type="button" class="pill pill--sm rowact" data-pipe-sub="rules">Editar</button></td><td>${closed ? '' : `<button type="button" class="link-btn" data-stage-rm="${k}" ${count(k) ? 'disabled title="Tiene negocios"' : ''}>Eliminar</button>`}</td></tr>`;
        }).join('')}
      </tbody></table>
      <p><button type="button" class="link-btn" data-act="stage-add">+ Agregar etapa</button></p>
      <div class="sform__btns gsave"><button class="btn btn--primary" type="submit">Guardar</button><button class="btn btn--ghost" type="button" data-act="pipe-back">Cancelar</button></div>
    </form>`;
  } else if (sub === 'rules') {
    const r = p.rules || {};
    body = `<h3>Reglas del pipeline</h3><p class="muted">Las reglas se aplican al mover negocios de este pipeline en la lista y en el tablero. Reglas activas: <strong>${rulesCount(p)}</strong>.</p>
      ${PIPE_RULES.map(([k, l, d]) => `<label class="ocheck"><input type="checkbox" data-pipe-rule="${k}" ${r[k] ? 'checked' : ''} /><span><strong>${l}</strong><small>${d}</small></span></label>`).join('')}
      <h3>Propiedades obligatorias por etapa</h3><p class="muted">Pide información al entrar en una etapa. Los negocios que no la tengan no podrán moverse a ella.</p>
      ${simpleTable(['Etapa', 'Propiedades obligatorias', ''], p.stages.map(([k, l]) => [esc(l), (p.required && p.required[k] && p.required[k].length) ? p.required[k].map((x) => `<span class="chip">${esc(x)}</span>`).join(' ') : '<span class="muted">Ninguna</span>', `<button class="link-btn" type="button" data-act="pipe-required" data-stage="${k}">Editar</button>`]))}`;
  } else if (sub === 'automate') {
    const a = p.automation || {};
    body = `<h3>Automatizar</h3><p class="muted">Elige qué ocurre cuando un negocio entra en cada etapa de este pipeline. Se ejecuta al mover la tarjeta en el tablero o al cambiar la etapa.</p>
      <div class="pautos">${p.stages.map(([k, l]) => { const s = a[k] || {}; const n = Object.values(s).filter(Boolean).length; return `<div class="pauto"><div class="pauto__head"><strong>Cuando un negocio entra en «${esc(l)}»</strong><span class="muted">${n ? `${n} acción${n > 1 ? 'es' : ''}` : 'Sin acciones'}</span></div>${PIPE_AUTOS.map(([ak, al]) => `<label class="ocheck ocheck--sm"><input type="checkbox" data-pipe-auto="${ak}" data-stage="${k}" ${s[ak] ? 'checked' : ''} /><span>${al}</span></label>`).join('')}</div>`; }).join('')}</div>`;
  } else {
    body = pipelineTagsHtml(p);
  }
  return `<h2>Administrar ${esc(p.name)}</h2>
    <div class="pmanage">
      <div class="pmanage__top">
        <select class="ginput ginput--md pmanage__select" data-pipe-select aria-label="Pipeline">${defs.map((d, i) => `<option value="${i}" ${i === state.pipeEdit ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select>
        <div class="menu"><button class="btn btn--ghost" type="button" aria-haspopup="true" aria-expanded="false">Acciones <span class="caret"></span></button><div class="menu__panel menu__panel--right"><button class="menu__item" type="button" data-act="pipe-rename">Cambiar nombre</button><button class="menu__item" type="button" data-pipe-clone="${state.pipeEdit}">Clonar pipeline</button><button class="menu__item" type="button" data-pipe-default="${state.pipeEdit}" ${state.pipeEdit === 0 ? 'disabled' : ''}>Establecer como predeterminado</button><a class="menu__item" href="../deals/">Ver negocios</a><button class="menu__item" type="button" data-pipe-rm="${state.pipeEdit}" ${defs.length < 2 ? 'disabled' : ''}>Eliminar pipeline</button><button class="menu__item" type="button" data-act="pipe-back">Volver a pipelines</button></div></div>
      </div>
      <p class="pmanage__link"><button class="olink" type="button" data-act="board-header">Configura encabezado/pie de página del tablero</button><br /><span class="muted">Configura la vista predeterminada para el encabezado/pie de página del negocio que se mostrará para todos los usuarios.</span></p>
      <div class="ptabs ptabs--sub">${tabs.map(([k, l]) => `<button type="button" class="${sub === k ? 'is-active' : ''}" data-pipe-sub="${k}">${l}</button>`).join('')}</div>
      ${body}
    </div>`;
}
// Reads the editor's inputs into the pipeline definition (so reordering/adding keeps unsaved edits).
function collectPipeline(p) {
  const form = root.querySelector('form[data-save="pipeline"]');
  if (!form || !p) return p;
  if (form.elements.name) p.name = form.elements.name.value.trim() || p.name;
  if (form.elements.desc) p.desc = form.elements.desc.value.trim();
  p.stages.forEach((s) => {
    const l = form.querySelector(`[data-stage-label="${s[0]}"]`);
    const pr = form.querySelector(`[data-stage-prob="${s[0]}"]`);
    const d = form.querySelector(`[data-stage-desc="${s[0]}"]`);
    if (l && l.value.trim()) s[1] = l.value.trim();
    if (pr && !pr.disabled) s[2] = Math.max(0, Math.min(100, Number(pr.value) || 0));
    if (d) s[3] = d.value.trim();
    const forecast = form.querySelector(`[data-stage-forecast="${s[0]}"]`);
    if (forecast) s[4] = forecast.value;
  });
  return p;
}
// "Crear pipeline" side panel: from scratch (name only, default stages) or cloning an existing one.
// After creating, the new pipeline opens in its "Administrar" page so its stages can be edited.
function openPipelinePanel(mode) {
  const defs = dealPipelineDefs();
  const MAX = 60;
  const isClone = mode === 'clone';
  const srcDefault = defs[state.pipeEdit !== null ? state.pipeEdit : 0];
  const body = `<form id="cp-form" class="cp">
      ${isClone ? `<p class="cp__intro">Se copiarán las etapas, sus probabilidades y, si lo marcas, las reglas y automatizaciones del pipeline elegido. Los negocios no se copian.</p>
      <label class="gfield"><span>Pipeline que se va a clonar</span><select class="ginput" name="src">${defs.map((p) => `<option ${p === srcDefault ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>` : '<p class="cp__intro">El pipeline nuevo empieza con las etapas predeterminadas de negocios; podrás cambiarlas, añadir más o reordenarlas en el siguiente paso.</p>'}
      <label class="gfield"><span>Nombre del pipeline <em class="req">*</em></span><input class="ginput" name="name" maxlength="${MAX}" autocomplete="off" value="${isClone ? esc(`${srcDefault.name} (copia)`) : ''}" placeholder="Por ejemplo: Ventas nacionales" /><small class="cp__count"><span id="cp-count">${isClone ? `${srcDefault.name} (copia)`.length : 0}</span>/${MAX}</small><small class="cp__error" id="cp-error" hidden>Ya existe un pipeline con ese nombre.</small></label>
      ${isClone ? '<label class="ocheck"><input type="checkbox" name="rules" checked /><span><strong>Incluir reglas y automatizaciones</strong><small>Reglas del pipeline, lógica condicional de las etapas y acciones automáticas.</small></span></label>' : `<div class="cp__stages"><strong>Etapas iniciales</strong><ol>${DEAL_STAGES.map(([, l, p]) => `<li>${esc(l)} <span class="muted">${p}%</span></li>`).join('')}</ol></div>`}
      <p class="muted cp__note">Solo los superadministradores y los usuarios con permiso para editar la configuración de la propiedad podrán modificar este pipeline.</p>
    </form>`;
  openModal(isClone ? 'Clonar pipeline' : 'Crear pipeline', body, `<button class="btn btn--primary" type="submit" form="cp-form" id="cp-save" disabled>${isClone ? 'Clonar' : 'Crear'}</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  const form = document.getElementById('cp-form');
  const nameInput = form.elements.name;
  const validate = () => {
    const name = nameInput.value.trim();
    const dup = defs.some((p) => p.name.toLowerCase() === name.toLowerCase());
    document.getElementById('cp-count').textContent = nameInput.value.length;
    document.getElementById('cp-error').hidden = !dup;
    document.getElementById('cp-save').disabled = !name || dup;
  };
  nameInput.addEventListener('input', validate);
  if (isClone) form.elements.src.addEventListener('change', () => { nameInput.value = `${form.elements.src.value} (copia)`; validate(); });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = nameInput.value.trim();
    if (!name || defs.some((p) => p.name.toLowerCase() === name.toLowerCase())) return;
    let created;
    if (isClone) {
      const src = defs.find((p) => p.name === form.elements.src.value) || defs[0];
      created = newPipelineDef(name, src.stages);
      created.desc = src.desc || '';
      if (form.elements.rules.checked) { created.rules = { ...(src.rules || {}) }; created.automation = JSON.parse(JSON.stringify(src.automation || {})); created.logic = JSON.parse(JSON.stringify(src.logic || {})); created.required = JSON.parse(JSON.stringify(src.required || {})); }
    } else {
      created = newPipelineDef(name);
    }
    defs.push(created);
    persistPipelines(defs, isClone ? `Pipeline "${name}" clonado` : `Pipeline "${name}" creado: configura sus etapas`);
    closeModal();
    state.pipeEdit = defs.length - 1;
    state.pipeSub = 'configure';
    render();
  });
  validate();
  nameInput.focus();
  if (isClone) nameInput.select();
}
// "Asignar usuarios y equipos" drawer for one pipeline (private / everyone / selected teams & users).
function openAccessDrawer(i) {
  const defs = dealPipelineDefs();
  const p = defs[i];
  const saved = { mode: 'all', teams: [], users: [], ...(p.access || {}) };
  if (saved.mode === 'teams') saved.mode = 'select';
  const draft = { mode: saved.mode, teams: [...saved.teams], users: [...saved.users] };
  let tab = 'teams';
  let q = '';
  const dirty = () => JSON.stringify(draft) !== JSON.stringify({ mode: saved.mode, teams: saved.teams, users: saved.users });
  const body = () => {
    const list = tab === 'teams' ? teams().map((t) => t.name) : users().map((u) => u.name);
    const sel = tab === 'teams' ? draft.teams : draft.users;
    const items = list.filter((n) => !q || n.toLowerCase().includes(q.toLowerCase()));
    return `<div class="acc">
      <p class="acc__intro">Esto solo restringe el acceso de los usuarios al pipeline, no a los registros de este.<br /><a href="#" class="acc__more" onclick="return false">Más información <span class="ext ico ico--ext" aria-hidden="true"></span></a></p>
      <div class="acc__modes">
        ${[['private', 'Privado para mí'], ['all', 'Disponible para todos'], ['select', 'Selecciona usuarios y equipos que pueden editar']].map(([v, l]) => `<label class="acc__radio"><input type="radio" name="acc-mode" value="${v}" ${draft.mode === v ? 'checked' : ''} /><span>${l}</span></label>`).join('')}
      </div>
      ${draft.mode === 'select' ? `
      <div class="acc__pick">
        <div class="acc__search"><input type="search" id="acc-q" placeholder="Buscar" value="${esc(q)}" aria-label="Buscar usuarios y equipos" /><span class="caret" aria-hidden="true"></span></div>
        <div class="acc__tabs"><button type="button" class="${tab === 'teams' ? 'is-active' : ''}" data-acc-tab="teams">Equipos${draft.teams.length ? ` (${draft.teams.length})` : ''}</button><button type="button" class="${tab === 'users' ? 'is-active' : ''}" data-acc-tab="users">Usuarios${draft.users.length ? ` (${draft.users.length})` : ''}</button></div>
        <ul class="acc__list">${items.length ? items.map((n) => `<li><label><input type="checkbox" data-acc-item="${esc(n)}" ${sel.includes(n) ? 'checked' : ''} /><span class="acc__ico" aria-hidden="true">${tab === 'teams' ? ACT_ICONS.users : ACT_ICONS.user}</span><span>${esc(n)}</span></label></li>`).join('') : '<li class="muted">Sin resultados</li>'}</ul>
      </div>` : ''}
    </div>`;
  };
  const paint = () => {
    document.getElementById('s-modal-body').innerHTML = body();
    const saveBtn = document.getElementById('acc-save');
    saveBtn.disabled = !dirty() || (draft.mode === 'select' && !draft.teams.length && !draft.users.length);
    const qInput = document.getElementById('acc-q');
    if (qInput && q) { qInput.focus(); qInput.setSelectionRange(q.length, q.length); }
  };
  openModal('Asignar usuarios y equipos', '', `<button class="btn btn--primary" type="button" id="acc-save">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  const modalBody = document.getElementById('s-modal-body');
  modalBody.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.name === 'acc-mode') { draft.mode = t.value; paint(); }
    else if (t.dataset.accItem !== undefined) { const arr = tab === 'teams' ? draft.teams : draft.users; const n = t.dataset.accItem; if (t.checked) { if (!arr.includes(n)) arr.push(n); } else arr.splice(arr.indexOf(n), 1); paint(); }
  });
  modalBody.addEventListener('input', (ev) => { if (ev.target.id === 'acc-q') { q = ev.target.value; paint(); } });
  modalBody.addEventListener('click', (ev) => { const b = ev.target.closest('[data-acc-tab]'); if (b) { tab = b.dataset.accTab; q = ''; paint(); } });
  document.getElementById('acc-save').onclick = () => {
    // With the e-mail of each chosen user (the session is matched by it) and, for «Privado para mí», the person who
    // saves it (it used to be a fixed «Fernando L.»). Orlando Genaro Flores, 15-dic-2026.
    const me = accessIdentity();
    const emailsOf = (names) => names.map((n) => (users().find((u) => u.name === n) || {}).email).filter(Boolean);
    p.access = draft.mode === 'all' ? { mode: 'all' } : draft.mode === 'private' ? { mode: 'private', teams: [], users: [me.name].filter(Boolean), emails: [me.email].filter(Boolean) } : { mode: 'select', teams: draft.teams, users: draft.users, emails: emailsOf(draft.users) };
    persistPipelines(defs, draft.mode === 'all' ? 'Pipeline disponible para todos' : draft.mode === 'private' ? 'Pipeline privado para ti' : 'Acceso al pipeline guardado');
    closeModal();
    render();
  };
  paint();
}
function persistPipelines(defs, msg) {
  saveDealPipelineDefs(defs);
  // The default pipeline's base stages also feed the global catalogue used by lists and boards.
  const ov = {};
  defs[0].stages.forEach(([k, l, pr]) => { if (DEAL_STAGES.some((s) => s[0] === k)) ov[k] = { label: l, prob: pr }; });
  save(PIPELINE_KEY('deals'), ov);
  if (msg) toast(msg);
}

// ---------- Objetos: one page, object selector + tabs ----------
const OBJ_META = {
  // icon: the line icon of the object (src/action-icons.js OBJECT_ICONS, same set as the side navigation).
  contacts: { s: 'Contacto', p: 'Contactos', desc: 'Almacena información sobre una persona que interactúa con tu negocio.', icon: OBJECT_ICONS.contacts },
  companies: { s: 'Empresa', p: 'Empresas', desc: 'Almacena información sobre una organización o un negocio.', icon: OBJECT_ICONS.companies },
  deals: { s: 'Negocio', p: 'Negocios', desc: 'Realiza un seguimiento del progreso, la propiedad y otros detalles de una transacción con un cliente o una empresa.', icon: OBJECT_ICONS.deals },
  tickets: { s: 'Ticket', p: 'Tickets', desc: 'Realiza un seguimiento de las solicitudes de ayuda de tus clientes.', icon: OBJECT_ICONS.tickets },
  tasks: { s: 'Tarea', p: 'Tareas', desc: 'Actividades pendientes asignadas a los usuarios de tu cuenta.', icon: OBJECT_ICONS.tasks },
  products: { s: 'Producto', p: 'Productos', desc: 'Bienes y servicios que vendes, para usarlos en negocios y cotizaciones.', icon: OBJECT_ICONS.products },
  custom: { s: 'Objeto personalizado', p: 'Objetos personalizados', desc: 'Objetos que defines tú para almacenar datos que no encajan en los objetos estándar.', icon: OBJECT_ICONS.custom },
};
const AMOUNT_MODES = ['Total adeudado en el cierre (versión anterior)', 'Valor total del contrato', 'Valor anual del contrato', 'Valor mensual recurrente', 'Importe fijo'];
const CLOSE_PERIODS = ['Este mes', 'Este trimestre', 'Este año', 'El mes que viene'];
// "Crea y asocia Empresas con Contactos": preview over the contacts without a company, then apply if asked.
function companyAutoModal() {
  const dry = applyCompanyAutomation({ dryRun: true });
  const n = (x) => Number(x || 0).toLocaleString('es-ES');
  openModal('¿Aplicar también a los contactos existentes?', `
    <p>Hay <strong>${n(dry.checked)}</strong> contactos sin empresa asociada. Con la regla activa:</p>
    <ul class="bullets" id="company-auto-preview">
      <li><strong>${n(dry.associated)}</strong> se asociarían a empresas que ya existen.</li>
      <li><strong>${n(dry.created)}</strong> empresas nuevas se crearían a partir de sus dominios.</li>
      <li><strong>${n(dry.skipped.free_email)}</strong> usan un correo gratuito sin una empresa que coincida con su sitio web y <strong>${n(dry.skipped.no_email)}</strong> no tienen correo: se quedan igual.${dry.skipped.excluded ? ` <strong>${n(dry.skipped.excluded)}</strong> tienen un dominio excluido.` : ''}</li>
    </ul>
    <p class="muted">Los contactos nuevos se asocian siempre al crearlos, importarlos o cambiar su correo. Las asociaciones existentes no se modifican.</p>`,
  `<button class="btn btn--primary" type="button" id="company-auto-run" ${dry.associated + dry.created ? '' : 'disabled'}>Aplicar también a los existentes</button><button class="btn btn--ghost" type="button" data-close>Solo contactos nuevos</button>`);
  document.getElementById('company-auto-run').onclick = () => {
    const r = applyCompanyAutomation();
    closeModal();
    render();
    toast(`${n(r.associated)} contactos asociados a empresas existentes · ${n(r.created)} empresas creadas`);
  };
}
const objSetting = (type) => setting(`obj-${type}`, { amountMode: AMOUNT_MODES[0], defaultClose: true, closeMode: 'period', closePeriod: 'Este mes', closeDays: 30, followOwn: true, comments: true, notifyOwner: true, dupes: true, assocReq: false, autoAssign: false, defaultView: '', boardCount: true });
const objRadio = (type, key, value, label, checked, extra = '') => `<label class="oradio"><input type="radio" name="${type}-${key}" data-objsetting="${key}" data-type="${type}" value="${esc(value)}" ${checked ? 'checked' : ''} /><span>${label}</span>${extra}</label>`;
const objCheck = (type, key, label, desc, checked) => `<label class="ocheck"><input type="checkbox" data-objsetting="${key}" data-type="${type}" ${checked ? 'checked' : ''} /><span><strong>${label}</strong>${desc ? `<small>${desc}</small>` : ''}</span></label>`;

function objectConfigHtml(type) {
  const m = OBJ_META[type];
  const s = objSetting(type);
  const lower = m.p.toLowerCase();
  const props = `<h3>Propiedades</h3>
    <p><a class="olink" href="#data-properties" data-props-object-link="${type}">Gestionar propiedades de ${m.s}</a><br /><span class="muted">Administra la información que recoges sobre tus ${m.p}.</span></p>
    ${type === 'deals' ? `<div class="ofield"><strong>Cantidad predeterminada del Negocio</strong><p class="muted">Elige cómo se calcula el valor de un Negocio y cómo se muestra en tu registro de Negocio. <a href="#">Más información. <span class="ext ico ico--ext" aria-hidden="true"></span></a></p><select class="ginput ginput--md" data-objsetting="amountMode" data-type="deals">${AMOUNT_MODES.map((a) => `<option ${s.amountMode === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>` : ''}
    ${type === 'tickets' ? `<div class="ofield"><strong>Estado predeterminado del Ticket</strong><p class="muted">Estado con el que se crean los tickets nuevos.</p><select class="ginput ginput--md" data-objsetting="defaultStatus" data-type="tickets">${allTicketStatuses().map(([, l]) => `<option ${(s.defaultStatus || allTicketStatuses()[0][1]) === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
    ${objCheck('tickets', 'autoCompany', 'Asociar los Tickets a la empresa principal del Contacto', 'Al crear un Ticket con un Contacto (formulario, ficha o importación) o al asociarle un Contacto después, el Ticket se asocia automáticamente a la empresa principal de ese Contacto. Las asociaciones que ya existen no se tocan.', s.autoCompany !== false)}` : ''}`;
  const assoc = `<h3>Asociaciones</h3><p><button class="olink" type="button" data-objects-tab="assoc">Gestionar asociaciones de ${m.s}</button><br /><span class="muted">Gestiona las relaciones entre tus ${m.p} y otros objetos.</span></p>`;
  const creating = `<h3>Creando ${m.p}</h3>
    <div class="othumb"><span class="othumb__img" aria-hidden="true"><i></i><i></i><i></i></span><div><button class="olink" type="button" data-act="customize-create" data-type="${type}">Personaliza el formulario "Crear ${m.s}"</button><br /><span class="muted">Agrega, elimina o edita campos en el formulario "Crear ${m.s}"</span></div></div>
    ${type === 'deals' ? `${objCheck('deals', 'defaultClose', 'Aplicar fecha de cierre predeterminada a Negocios nuevos', 'Selecciona la fecha de cierre predeterminada al crear un Negocio. <a href="#">Más información <span class="ext ico ico--ext" aria-hidden="true"></span></a>', s.defaultClose)}
      <div class="oindent ${s.defaultClose ? '' : 'is-disabled'}">
        ${objRadio('deals', 'closeMode', 'period', 'Fin de cierto periodo', s.closeMode === 'period', `<select class="ginput ginput--sm oinline" data-objsetting="closePeriod" data-type="deals" ${s.closeMode === 'period' ? '' : 'disabled'}>${CLOSE_PERIODS.map((p) => `<option ${s.closePeriod === p ? 'selected' : ''}>${p}</option>`).join('')}</select>`)}
        ${objRadio('deals', 'closeMode', 'days', 'Tiempo a partir de la creación del Negocio <span class="info">ⓘ</span>', s.closeMode === 'days', `<span class="oinline"><input class="ginput ginput--xs" type="number" min="1" max="365" data-objsetting="closeDays" data-type="deals" value="${s.closeDays}" ${s.closeMode === 'days' ? '' : 'disabled'} /> días</span>`)}
      </div>` : ''}
    ${type === 'contacts' ? objCheck('contacts', 'autoAssign', 'Asignar automáticamente los Contactos nuevos a quien los crea', 'Si no se elige un propietario, el Contacto se asigna al usuario que lo creó.', s.autoAssign) : ''}
    ${type === 'tasks' ? objCheck('tasks', 'autoAssign', 'Asignar las Tareas nuevas a quien las crea', 'Si no se indica, la Tarea queda asignada al usuario que la creó.', s.autoAssign !== false) : ''}
    ${objCheck(type, 'dupes', `Avisar de ${lower} duplicados`, 'Al crear un registro parecido a otro existente se muestra un aviso.', s.dupes)}
    ${type === 'deals' || type === 'tickets' ? objCheck(type, 'assocReq', 'Exigir un contacto o una empresa asociados', 'No permite guardar el registro sin una asociación.', s.assocReq) : ''}`;
  const collab = `<h3>Colaboración</h3>
    ${objCheck(type, 'followOwn', `Seguir automáticamente los ${m.p} que creas`, 'Recibirás notificaciones de la actividad de esos registros.', s.followOwn)}
    ${objCheck(type, 'comments', `Permitir comentarios en los ${m.p}`, 'Los usuarios pueden dejar comentarios y mencionar a compañeros.', s.comments)}
    ${objCheck(type, 'notifyOwner', 'Notificar al propietario al asignar un registro', 'Se envía una notificación al nuevo propietario.', s.notifyOwner)}`;
  const excluded = load(EXCLUDED_DOMAINS_KEY, DEFAULT_EXCLUDED_DOMAINS);
  const automation = type === 'companies' ? `<h3>Automatización</h3>
    ${objCheck('companies', 'autoCreate', 'Crea y asocia Empresas con Contactos', `Asocia Contactos actuales y agregados recientemente con Empresas basándote en la dirección de correo de un Contacto y el dominio de una Empresa. Si no existe una Empresa con ese dominio, se crea (una por dominio; los subdominios cuentan aparte). Los correos gratuitos (${FREE_EMAIL_DOMAINS.slice(0, 3).join(', ')}…) nunca crean Empresas: con ellos se usa la URL del sitio web del Contacto solo para asociarlo a una Empresa que ya exista. Las asociaciones que ya existen no se tocan.<br /><button class="olink olink--sm" type="button" data-act="excluded-domains">Excluye un dominio de la asociación automática</button> <span class="muted">(${excluded.length} de ${EXCLUDED_DOMAINS_MAX.toLocaleString('es-ES')} excluidos)</span>${s.autoCreate !== false ? ` · <button class="olink olink--sm" type="button" data-act="company-auto-apply">Aplicar ahora a los contactos existentes</button>` : ''}`, s.autoCreate !== false)}` : '';
  const danger = `<h3>Eliminación</h3><p class="muted">Los ${lower} eliminados se guardan ${TRASH_DAYS} días en la papelera y después se borran definitivamente.</p><p><a class="link-btn" href="../${type}/">Ver ${lower} eliminados en la lista <span class="ext ico ico--ext" aria-hidden="true"></span></a></p>`;
  return `<p class="odesc">${m.desc}</p><hr class="cd-sep" />${props}${assoc}${creating}${automation}${collab}${['contacts', 'companies', 'deals', 'tickets', 'tasks'].includes(type) ? danger : ''}`;
}
// "Etapa del ciclo de vida" tab for contacts and companies.
// ---------- Etapa del ciclo de vida (shared by contacts and companies), as in the original ----------
Object.assign(state, { lcSub: 'configure', lcBannerHidden: false });
const LC_RULES = [
  ['noBack', 'Solo permitir avanzar de etapa', 'La etapa del ciclo de vida no retrocede, ni manualmente ni por flujos o importaciones.'],
  ['noSkip', 'Limitar los saltos de etapa', 'Un registro solo puede pasar a la etapa siguiente.'],
  ['lockCustomer', 'No cambiar automáticamente la etapa de los clientes', 'Los registros en "Cliente" o posteriores no se mueven por automatizaciones.'],
  ['requireOwner', 'Exigir propietario para avanzar de Lead', 'Un registro sin propietario no puede pasar de la etapa Lead.'],
];
const LC_SYNC = [['onDeal', 'Cuando se crea un negocio asociado, pasar a «Oportunidad»', 'Contactos y empresas en etapas anteriores avanzan a Oportunidad.'], ['onWon', 'Cuando se gana un negocio asociado, pasar a «Cliente»', 'Contactos y empresas asociados al negocio pasan a Cliente.'], ['company', 'Sincronizar la etapa entre contactos y su empresa', 'Al avanzar un contacto, su empresa avanza si está por detrás, y al revés.']];
function collectLifecycle(def) {
  const form = root.querySelector('form[data-save="lifecycle"]');
  if (!form) return def;
  def.stages.forEach((s) => {
    const l = form.querySelector(`[data-lc-label="${s[0]}"]`);
    const d = form.querySelector(`[data-lc-desc="${s[0]}"]`);
    if (l && l.value.trim()) s[1] = l.value.trim();
    if (d) s[2] = d.value.trim();
  });
  return def;
}
function lifecycleHtml(type) {
  const m = OBJ_META[type];
  if (needWholeTable(type)) return loadingWholeTable(type);
  const def = lifecycleDef();
  const records = ALL[type]();
  const sub = state.lcSub || 'configure';
  const count = (label) => records.filter((r) => r.lifecycle === label).length;
  const logicN = (id) => (def.logic && def.logic[id] && def.logic[id].props && def.logic[id].props.length ? 1 : 0);
  const ruleHits = (id, i) => (def.rules && def.rules.requireOwner && id === 'lead' ? 1 : 0) + (def.rules && def.rules.lockCustomer && i >= def.stages.findIndex((s) => s[0] === 'customer') && def.stages.some((s) => s[0] === 'customer') ? 1 : 0) + ((def.required && def.required[id] && def.required[id].length) ? 1 : 0);
  let body = '';
  if (sub === 'configure') {
    body = `<div class="lcinfo"><strong>Los contactos y las empresas comparten algunos ajustes.</strong> Al cambiar el nombre o el color de la etapa, o al activar las propiedades calculadas de la etapa en los contactos, también se cambiarán en las empresas. Las reglas de lógica condicional son independientes para contactos y empresas.</div>
      <form class="peditor" data-save="lifecycle">
        <div class="pdesc"><strong>Descripción del pipeline</strong><div>${def.desc ? esc(def.desc) : '--'} <button type="button" class="icon-btn icon-btn--round icon-btn--sm" data-act="lc-desc" aria-label="Editar descripción">✎</button></div></div>
        <p class="muted">Monitoriza ${m.p.toLowerCase()} a medida que avanzan por los procesos de marketing y de ventas. <a href="#" onclick="return false">Más información acerca de las etapas del ciclo de vida</a></p>
        <table class="mini-table stable ptable ptable--stages ptable--lc"><thead><tr><th>Nombre de la etapa</th><th>Descripción de la etapa</th><th>Habilitar propiedades calculadas de etapa <span class="muted ico-13" aria-hidden="true">${ACT_ICONS['more-v']}</span></th><th>Se usa en</th><th>Reglas de lógica condicional <span class="info">ⓘ</span> <span class="tag tag--done">Nuevo</span></th><th><span class="plink">Reglas del pipeline <span class="info">ⓘ</span></span></th><th>Identificación de la etapa</th><th>Eliminar</th></tr></thead><tbody data-dnd="lcstages">
          ${def.stages.map(([id, label, desc, calc], i) => `<tr data-row="${i}"><td class="pstagecell"><span class="phandle" title="Arrastra para cambiar el orden" aria-hidden="true">⋮⋮</span><input class="cellpop__input cellpop__input--sm pstage" data-lc-label="${esc(id)}" value="${esc(label)}" required /></td><td><input class="cellpop__input cellpop__input--sm" data-lc-desc="${esc(id)}" value="${esc(desc || '')}" placeholder="--" /></td><td><label class="lcswitch"><input type="checkbox" class="switch" data-lc-calc="${esc(id)}" ${calc !== false ? 'checked' : ''} /><span class="visually-hidden">Propiedades calculadas de ${esc(label)}</span></label></td><td><a class="plink" href="../${type}/">${count(label).toLocaleString('es-ES')}</a></td><td>${logicN(id) ? `<button type="button" class="link-btn plogic" data-logic-edit="${esc(id)}" data-logic-lifecycle>1 regla de lógica</button>` : `<span class="muted rowdash">--</span><button type="button" class="pill pill--sm rowact" data-logic-edit="${esc(id)}" data-logic-lifecycle>Agregar regla</button>`}</td><td>${ruleHits(id, i) ? `<span class="muted">${ruleHits(id, i)} regla${ruleHits(id, i) > 1 ? 's' : ''}</span>` : '<span class="muted rowdash">--</span>'}<button type="button" class="pill pill--sm rowact" data-lc-sub="rules">Editar</button></td><td class="muted">${esc(id)}</td><td><button type="button" class="icon-btn icon-btn--sm lctrash" data-lc-rm="${esc(id)}" aria-label="Eliminar etapa ${esc(label)}" ${count(label) || def.stages.length <= 2 ? 'disabled title="Tiene registros"' : ''}>${ACT_ICONS.trash}</button></td></tr>`).join('')}
        </tbody></table>
        <p><button type="button" class="link-btn" data-act="lc-stage-add">+ Agregar etapa</button></p>
        <div class="sform__btns gsave"><button class="btn btn--primary" type="submit">Guardar</button><button class="btn btn--ghost" type="button" data-act="lc-reset">Restablecer etapas</button></div>
      </form>`;
  } else if (sub === 'automate') {
    const a = def.automation || {};
    const sync = def.sync || {};
    body = `<h3>Automatizar</h3><p class="muted">Acciones automáticas sobre la etapa del ciclo de vida de contactos y empresas.</p>
      ${LC_SYNC.map(([k, l, d]) => `<label class="ocheck"><input type="checkbox" data-lc-sync="${k}" ${sync[k] !== false ? 'checked' : ''} /><span><strong>${l}</strong><small>${d}</small></span></label>`).join('')}
      <h3>Al entrar en una etapa</h3>
      <div class="pautos">${def.stages.map(([id, label]) => { const s = a[id] || {}; const n = Object.values(s).filter(Boolean).length; return `<div class="pauto"><div class="pauto__head"><strong>Cuando un registro entra en «${esc(label)}»</strong><span class="muted">${n ? `${n} acción${n > 1 ? 'es' : ''}` : 'Sin acciones'}</span></div>${PIPE_AUTOS.map(([ak, al]) => `<label class="ocheck ocheck--sm"><input type="checkbox" data-lc-auto="${ak}" data-stage="${esc(id)}" ${s[ak] ? 'checked' : ''} /><span>${al}</span></label>`).join('')}</div>`; }).join('')}</div>`;
  } else {
    const r = def.rules || {};
    body = `<h3>Reglas del pipeline</h3><p class="muted">Las reglas se aplican al cambiar la etapa del ciclo de vida desde la ficha, la lista o el tablero. Reglas activas: <strong>${Object.values(r).filter(Boolean).length}</strong>.</p>
      ${LC_RULES.map(([k, l, d]) => `<label class="ocheck"><input type="checkbox" data-lc-rule="${k}" ${r[k] ? 'checked' : ''} /><span><strong>${l}</strong><small>${d}</small></span></label>`).join('')}
      <h3>Propiedades obligatorias por etapa</h3><p class="muted">Pide información al entrar en una etapa. Los registros que no la tengan no podrán moverse a ella.</p>
      ${simpleTable(['Etapa', 'Propiedades obligatorias', ''], def.stages.map(([id, label]) => [esc(label), (def.required && def.required[id] && def.required[id].length) ? def.required[id].map((x) => `<span class="chip">${esc(x)}</span>`).join(' ') : '<span class="muted">Ninguna</span>', `<button class="link-btn" type="button" data-act="lc-required" data-stage="${esc(id)}">Editar</button>`]))}`;
  }
  return `${state.lcBannerHidden ? '' : `<div class="lcbanner"><div><strong>Las integraciones que utilizan valores preestablecidos para la «lifecyclestage» deberán actualizarse.</strong> <span class="muted">Actualiza tu integración para usar la <a href="#" onclick="return false">API de propiedades de CRM <span class="ext ico ico--ext" aria-hidden="true"></span></a> para obtener los detalles de la propiedad.</span></div><button type="button" class="icon-btn icon-btn--sm" data-act="lc-banner-close" aria-label="Cerrar">×</button></div>`}
    <h3>Personaliza las etapas del ciclo de vida de ${m.p}</h3>
    <div class="ofield"><strong>Definir los colores de visualización de las etapas del ciclo de vida <span class="info">ⓘ</span></strong>
      <div class="pcolors">${STAGE_COLORS.map(([k, l]) => `<button type="button" class="pcolor${(def.color || 'none') === k ? ' is-active' : ''}" data-lc-color="${k}">${l}</button>`).join('')}</div></div>
    <div class="pmanage lcpanel">
      <div class="ptabs ptabs--sub">${[['configure', 'Configurar'], ['automate', 'Automatizar'], ['rules', 'Reglas del pipeline']].map(([k, l]) => `<button type="button" class="${sub === k ? 'is-active' : ''}" data-lc-sub="${k}">${l}</button>`).join('')}</div>
      ${body}
    </div>`;
}
// Record views ("Personalización de registros"): the default view plus team views.
Object.assign(state, { rvQuery: '', rvSort: { key: 'name', dir: 1 }, rvSel: new Set(), rvPage: 1, rvSize: 10 });
const RV_DEFAULT_UPDATED = new Date(2026, 2, 23, 11, 23).toISOString();
const RV_SEEDS = {
  deals: [{ name: 'Ventas Extranjero', teams: ['Ventas en el Extranjero'], updated: new Date(2026, 6, 10, 11, 13).toISOString(), by: 'Fernando Lovera Colin' }, { name: 'Vista de Acristala', teams: ['Acristala'], updated: new Date(2026, 6, 10, 11, 13).toISOString(), by: 'Fernando Lovera Colin' }, { name: 'Proyectos+ 100', teams: ['Proyectos'], updated: RV_DEFAULT_UPDATED, by: '' }],
  contacts: [{ name: 'Vista de ventas', teams: ['Ventas en el Extranjero', 'SACA'], updated: new Date(2026, 4, 2, 9, 40).toISOString(), by: 'Fernando Lovera Colin' }],
  companies: [{ name: 'Cuentas clave', teams: ['Gerentes'], updated: new Date(2026, 5, 18, 16, 5).toISOString(), by: 'Fernando Lovera Colin' }],
};
// The same views table serves "Personalización de registros" (record page) and "Previsualizar personalización" (preview panel).
const PV_SEEDS = { deals: [{ name: 'Ventas Extranjero', teams: ['Ventas en el Extranjero'], updated: new Date(2026, 10, 9, 17, 39).toISOString(), by: 'Fernando Lovera Colin' }] };
const viewsKind = () => (state.objectsTab === 'preview' ? 'preview' : 'record');
const viewsKey = (type) => `crm:${type}:${viewsKind() === 'preview' ? 'previewviews' : 'recordviews'}`;
// The team views' lists live with the layouts (per account in Supabase when signed in, localStorage otherwise).
const recordViews = (type) => loadViewsList(type, viewsKind(), (viewsKind() === 'preview' ? PV_SEEDS : RV_SEEDS)[type] || []);
const saveRecordViews = (type, list) => saveViewsList(type, viewsKind(), list);
const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
// «9 de dic. de 2024 16:28 CST»: local time with the browser's real zone abbreviation (none invented).
const rvDate = (iso) => { const d = new Date(iso); return `${d.getDate()} de ${MONTHS_ES[d.getMonth()]}. de ${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${tzAbbr(d)}`.trim(); };
function objectRecordHtml(type) {
  const m = OBJ_META[type];
  const isPreview = viewsKind() === 'preview';
  const layout = isPreview ? { name: 'Vista predeterminada' } : loadLayout(type);
  const editorHref = (view) => `../layout/?type=${type}${isPreview ? '&preview=1' : ''}${view ? `&view=${encodeURIComponent(view)}` : ''}&from=settings`;
  const stored = recordViews(type);
  // The person's team (team_members or Usuarios y equipos): the view assigned to it is the one they see.
  const myTeam = String(userTeam() || '').trim().toLowerCase();
  const mineTeam = (t) => Boolean(myTeam) && String(t || '').trim().toLowerCase() === myTeam;
  const q = state.rvQuery.trim().toLowerCase();
  // «Última actualización» es la fecha real del último guardado; la predeterminada sin guardar no inventa una.
  const all = [{ name: layout.name || 'Vista predeterminada', teams: [], updated: layoutUpdatedAt(type, isPreview ? 'preview' : 'record') || null, by: '', isDefault: true, i: -1 }, ...stored.map((v, i) => ({ ...v, i }))];
  const { key, dir } = state.rvSort;
  const rows = all.filter((v) => !q || v.name.toLowerCase().includes(q)).sort((a, b) => (a.isDefault ? -1 : b.isDefault ? 1 : (key === 'updated' ? new Date(a.updated || 0) - new Date(b.updated || 0) : String(key === 'teams' ? a.teams.join() : a.name).localeCompare(String(key === 'teams' ? b.teams.join() : b.name), 'es')) * dir));
  const th = (k, label) => `<th><button class="psort${key === k ? ' is-active' : ''}" type="button" data-rv-sort="${k}">${label} <span class="ico-13" aria-hidden="true">${key === k ? (dir > 0 ? ACT_ICONS['sort-asc'] : ACT_ICONS['sort-desc']) : ACT_ICONS['sort-none']}</span></button></th>`;
  const rvSize = state.rvSize || 10;
  const rvPages = Math.max(1, Math.ceil(rows.length / rvSize));
  state.rvPage = Math.max(1, Math.min(state.rvPage || 1, rvPages));
  const pageRows = rows.slice((state.rvPage - 1) * rvSize, state.rvPage * rvSize);
  return `<p class="odesc">${isPreview ? `Personaliza el panel de vista previa de ${m.s} registros. También puedes <a href="../${type}/">actualizar tarjetas de vista previa</a> que aparecen fuera del CRM. <span class="info">ⓘ</span>` : `Crea vistas para personalizar el diseño y el contenido de los registros de ${m.s}.`}</p><hr class="cd-sep" />
    <div class="rvbar">
      <div class="search"><input type="search" id="rv-q" value="${esc(state.rvQuery)}" placeholder="Buscar por nombre de vista" aria-label="Buscar por nombre de vista" /><span class="ico ico--search" aria-hidden="true"></span></div>
      <button class="btn btn--primary btn--pillx" type="button" data-act="new-recordview" data-type="${type}" id="rv-new">Crear vista de equipo</button>
    </div>
    <div class="table-wrap"><table class="table table--fit rvtable"><thead><tr><th class="pcheck"><input type="checkbox" aria-label="Seleccionar todo" data-rv-check-all ${rows.filter((v) => !v.isDefault).length && rows.filter((v) => !v.isDefault).every((v) => state.rvSel.has(v.name)) ? 'checked' : ''} /></th>${th('name', 'Ver nombre')}${th('teams', 'Asignado a')}${th('updated', 'Última actualización')}<th class="num">Acciones</th></tr></thead><tbody>
      ${pageRows.map((v) => `<tr><td class="pcheck">${v.isDefault ? '<input type="checkbox" disabled aria-label="Vista predeterminada" />' : `<input type="checkbox" data-rv-check="${esc(v.name)}" ${state.rvSel.has(v.name) ? 'checked' : ''} aria-label="Seleccionar ${esc(v.name)}" />`}</td>
        <td><a class="olink" href="${editorHref(v.isDefault ? '' : v.name)}">${esc(v.name)}</a></td>
        <td>${v.isDefault ? 'Todos los equipos y usuarios sin asignar' : v.teams.length ? v.teams.map((t) => `<span class="tag${mineTeam(t) ? ' tag--done' : ''}"${mineTeam(t) ? ' title="Tu equipo: esta es la vista que ves"' : ''}>${esc(t)}</span>`).join(' ') : '<span class="muted">Sin asignar</span>'}</td>
        <td>${v.updated ? `<div>${rvDate(v.updated)}</div>${v.by ? `<div class="muted">${esc(v.by)}</div>` : ''}` : '<span class="muted">—</span>'}</td>
        <td class="num"><div class="menu"><button class="icon-btn icon-btn--round" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Acciones">${ACT_ICONS.more}</button><div class="menu__panel menu__panel--right">
          <a class="menu__item" href="${editorHref(v.isDefault ? '' : v.name)}">Editar vista</a>
          ${v.isDefault ? `<button class="menu__item" type="button" data-rv-reset="${type}">Restablecer la vista predeterminada</button>` : `<button class="menu__item" type="button" data-rv-rename="${v.i}">Cambiar nombre</button><button class="menu__item" type="button" data-rv-teams="${v.i}">Asignar equipos</button><button class="menu__item" type="button" data-rv-clone="${v.i}">Clonar</button><button class="menu__item menu__item--danger" type="button" data-rv-rm="${v.i}">Eliminar</button>`}
        </div></div></td></tr>`).join('')}
    </tbody></table></div>
    ${state.rvSel.size ? `<div class="pbulk"><strong>${state.rvSel.size} seleccionada${state.rvSel.size > 1 ? 's' : ''}</strong><button class="link-btn" type="button" data-act="rv-delete-sel" data-type="${type}">Eliminar</button><button class="link-btn" type="button" data-act="rv-clear-sel">Limpiar</button></div>` : ''}
    <div class="spager" data-pager="rv">${pagination({ page: state.rvPage, pages: rvPages, size: rvSize, sizes: [10, 25, 50, 100] })}</div>`;
}
const objectPreviewHtml = (type) => objectRecordHtml(type);
function objectPreviewHtmlOld(type) {
  const m = OBJ_META[type];
  const layout = loadLayout(type);
  const cards = cardCatalog(type);
  const first = (ALL[type] ? ALL[type]() : [])[0];
  const team = state.previewTeam || 'Todos los usuarios';
  return `<div class="shead"><div class="gfield--row"><label>Vista:</label><select class="ginput ginput--sm" disabled><option>${esc(layout.name || 'Vista predeterminada')}</option></select><label>Equipo:</label><select class="ginput ginput--sm" data-preview-team>${['Todos los usuarios', ...TEAMS].map((t) => `<option ${team === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>${first ? `<a class="btn btn--ghost btn--sm" href="../${type}/record/?id=${first.id}">Abrir un ${m.s.toLowerCase()} de ejemplo <span class="ext ico ico--ext" aria-hidden="true"></span></a>` : ''}</div>
    <p class="muted">Así verá la ficha de ${m.s.toLowerCase()} el equipo ${esc(team)} con la vista actual.</p>
    <div class="opreview">
      <div class="opreview__col"><div class="opreview__id"><span class="avatar avatar--sm avatar--soft">${esc(first ? String(first.name).slice(0, 2).toUpperCase() : m.s.slice(0, 2))}</span><div><strong>${esc(first ? first.name : `${m.s} de ejemplo`)}</strong><small>${ownerHtml(first ? first.owner : '')}</small></div></div>${layout.left.map((c) => `<div class="opreview__card"><strong>${esc((cards[c] || { label: c }).label)}</strong><i></i><i></i><i></i></div>`).join('')}</div>
      <div class="opreview__col opreview__col--mid"><div class="opreview__tabs">${layout.tabs.map((t, i) => `<span class="${i === 0 ? 'is-active' : ''}">${esc(t.label)}</span>`).join('')}</div>${(layout.tabs[0].sections || []).map((sec) => `<div class="opreview__section"><strong>${esc(sec.title)}</strong><div class="opreview__grid">${sec.cards.map((c) => `<div class="opreview__card"><strong>${esc((cards[c] || { label: c }).label)}</strong><i></i><i></i></div>`).join('')}</div></div>`).join('')}</div>
      <div class="opreview__col">${layout.right.map((c) => `<div class="opreview__card"><strong>${esc((cards[c] || { label: c }).label)}</strong><i></i><i></i></div>`).join('')}</div>
    </div>`;
}
// ---------- Personalización del índice: default columns, quick filters and board cards of the list page ----------
const INDEX_DEFAULT_COLUMNS = {
  contacts: ['name', 'email', 'phone', 'owner', 'assoc_company', 'status', 'created'],
  companies: ['name', 'domain', 'phone', 'owner', 'industry', 'city', 'contacts', 'deals', 'created'],
  deals: ['name', 'stage', 'pipeline', 'amount', 'closeDate', 'lastActivity', 'owner'],
  tickets: ['name', 'status', 'priority', 'contact', 'owner', 'source', 'created'],
  tasks: ['done', 'name', 'contact', 'due', 'type', 'priority', 'status', 'owner'],
};
const INDEX_DEFAULT_FILTERS = {
  contacts: ['owner', 'created', 'activity', 'status'],
  companies: ['owner', 'created', 'activity', 'industry', 'lifecycle'],
  deals: ['owner', 'created', 'activity', 'close', 'stage', 'priority'],
  tickets: ['owner', 'status', 'priority', 'created', 'source'],
  tasks: ['owner', 'type', 'priority', 'status'],
};
const INDEX_EXTRA_LABELS = { assoc_company: 'Contacto → Empresas', contacts: 'Contactos', deals: 'Negocios abiertos', done: 'Hecha', contact: 'Contacto asociado', activity: 'Última actividad', close: 'Fecha de cierre', created: 'Fecha de creación', owner: 'Propietario', status: 'Estado', priority: 'Prioridad', type: 'Tipo', due: 'Fecha de vencimiento', industry: 'Sector', lifecycle: 'Etapa del ciclo de vida', source: 'Fuente', stage: 'Etapa del negocio', amount: 'Importe', closeDate: 'Fecha de cierre', lastActivity: 'Última actividad', pipeline: 'Pipeline', domain: 'Dominio', phone: 'Número de teléfono', email: 'Correo', name: 'Nombre', city: 'Ciudad' };
const indexLabel = (type, k) => { const p = propertyList(type).find((x) => x.key === k); return p ? p.label : INDEX_EXTRA_LABELS[k] || k; };
const indexColumns = (type) => load(`crm:${type}:defaultcolumns`, INDEX_DEFAULT_COLUMNS[type] || []);
const indexFilters = (type) => load(`crm:${type}:quickfilters`, INDEX_DEFAULT_FILTERS[type] || []);
const indexBoard = (type) => load(`crm:${type}:boardcard`, null);
function objectIndexHtml(type) {
  const m = OBJ_META[type];
  const s = objSetting(type);
  // The object's real standard views (std-views.js): the list opens the chosen one first (src/list.js) until the
  // person activates a view of their own.
  const views = (STD_VIEWS[type] || []).map(([k, l]) => [`std:${k}`, l]);
  const chosenView = views.some(([v]) => v === s.defaultView) ? s.defaultView : (views[0] || [''])[0];
  const now = (keys) => (keys && keys.length ? keys.map((k) => indexLabel(type, k)).join(', ') : 'Valores predeterminados');
  const row = (title, desc, nowText, act, btn, extra = '') => `<div class="ixrow"><div><strong>${title}</strong><p class="muted">${desc}</p><p class="ixrow__now"><span class="muted">Ahora:</span> ${esc(nowText)}</p>${extra}</div><button class="btn btn--ghost" type="button" data-act="${act}" data-type="${type}">${btn}</button></div>`;
  return `<p class="odesc">Controla el diseño y el contenido de la página de índice de ${m.s}.</p><hr class="cd-sep" />
    <h3>Personalizar Página de índice</h3>
    <p class="ixlink"><a class="olink" href="../views/?type=${type}&tab=all">Todas las vistas</a><br /><span class="muted">Ve y actúa sobre todas tus vistas en un solo lugar.</span></p>
    <p class="ixlink"><a class="olink" href="../views/?type=${type}&tab=defaults">Personalización de la vista predeterminada</a><br /><span class="muted">Para los nuevos usuarios agregados a tu portal de Omni, la configuración predeterminada de pestañas a nivel de cuenta aparecerá automáticamente cuando naveguen a ese objeto.</span></p>
    <p class="ixlink"><span class="muted">Pestañas predeterminadas ahora:</span> ${esc(defaultTabs(type).map((id) => (id.startsWith('std:') ? ((STD_VIEWS[type] || []).find(([k]) => `std:${k}` === id) || [id, id])[1] : ((getViewStore(type).custom || []).find((v) => v.id === id) || { name: id }).name)).join(' · '))}</p>
    ${switchRow(`obj-${type}`, 'showMetrics', `Mostrar métricas de ${m.s} <span class="tag tag--done">Nuevo</span>`, `Agrega una tarjeta de métricas a cada vista en la página de índice de ${m.p}.`, s.showMetrics !== false)}
    <details class="ixmore"><summary>Más opciones de la página de índice</summary>
    <h3>Vista de tabla</h3>
    ${row('Columnas predeterminadas', `Elige qué columnas ven los usuarios de forma predeterminada en la vista de tabla de ${m.p.toLowerCase()}. Cada usuario puede ajustar las suyas desde la lista con "Editar columnas". <a href="../${type}/">Más información <span class="ext ico ico--ext" aria-hidden="true"></span></a>`, now(indexColumns(type)), 'ix-columns', 'Personalizar las columnas predeterminadas')}
    ${row('Filtros rápidos predeterminados', 'Los filtros rápidos aparecen encima de la tabla y del tablero. Puedes elegir hasta cinco propiedades.', now(indexFilters(type)), 'ix-filters', 'Personalizar los filtros rápidos')}
    <div class="ixrow"><div><strong>Vista predeterminada</strong><p class="muted">La vista que se abre primero al entrar en ${m.p}.</p><select class="ginput ginput--md" data-objsetting="defaultView" data-type="${type}">${views.map(([v, l]) => `<option value="${esc(v)}" ${chosenView === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>
    <h3>Vista de tablero</h3>
    ${row('Tarjetas del tablero', 'Elige qué propiedades se muestran en cada tarjeta de la vista de tablero (máximo cuatro, en este orden).', indexBoard(type) ? now(indexBoard(type)) : 'Valores predeterminados', 'ix-board', 'Personalizar las tarjetas del tablero')}
    ${objCheck(type, 'boardCount', 'Mostrar el número de registros en cada etapa del tablero', 'Aparece junto al nombre de la etapa.', s.boardCount)}
    <h3>Enlaces relacionados</h3>
    <ul class="ixlinks">
      <li><a class="olink" href="#data-properties" data-props-object-link="${type}">Gestionar propiedades de ${m.s}</a><span class="muted"> · Crea o edita las propiedades que puedes mostrar como columnas.</span></li>
      <li><button class="olink" type="button" data-objects-tab="record">Personalización de registros</button><span class="muted"> · Diseña la ficha que se abre al pulsar un registro.</span></li>
      <li><button class="olink" type="button" data-objects-tab="preview">Previsualizar personalización</button><span class="muted"> · Configura el panel de vista previa de la lista.</span></li>
      <li><a class="olink" href="../${type}/">Gestionar vistas guardadas <span class="ext ico ico--ext" aria-hidden="true"></span></a><span class="muted"> · Las vistas se crean y comparten desde la propia lista.</span></li>
      <li><a class="olink" href="#data-import">Importar y exportar ${m.p.toLowerCase()}</a><span class="muted"> · Carga registros desde un archivo o descarga la lista.</span></li>
    </ul>
    </details>`;
}
// Ordered picker used by the index customization: chosen items first (with ↑↓), the rest below.
function orderedPicker({ title, intro, items, chosen, max, onSave, onReset }) {
  let sel = [...chosen];
  let q = '';
  const paint = () => {
    const byKey = Object.fromEntries(items.map((i) => [i.key, i]));
    const rest = items.filter((i) => !sel.includes(i.key) && (!q || i.label.toLowerCase().includes(q)));
    document.getElementById('s-modal-body').innerHTML = `<div class="ixpick">
      ${intro ? `<p class="muted">${intro}</p>` : ''}
      <div class="ixpick__sel"><strong>Seleccionadas (${sel.length}${max ? `/${max}` : ''})</strong>${sel.length ? `<ol>${sel.map((k, i) => `<li><span class="phandle" aria-hidden="true">⋮⋮</span><span class="ixpick__name">${esc((byKey[k] || { label: k }).label)}</span><span class="pmoves"><button type="button" class="icon-btn icon-btn--sm" data-ix-move="-1" data-k="${esc(k)}" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${ACT_ICONS['sort-asc']}</button><button type="button" class="icon-btn icon-btn--sm" data-ix-move="1" data-k="${esc(k)}" ${i === sel.length - 1 ? 'disabled' : ''} aria-label="Bajar">${ACT_ICONS['sort-desc']}</button></span><button type="button" class="icon-btn icon-btn--sm" data-ix-rm="${esc(k)}" aria-label="Quitar">×</button></li>`).join('')}</ol>` : '<p class="muted">Nada seleccionado todavía.</p>'}</div>
      <input class="ginput" type="search" id="ix-q" placeholder="Buscar propiedad" value="${esc(q)}" />
      <div class="ocardgrid ocardgrid--modal">${rest.map((i) => `<label class="ocheck ocheck--sm"><input type="checkbox" data-ix-add="${esc(i.key)}" ${max && sel.length >= max ? 'disabled' : ''} /><span>${esc(i.label)}</span></label>`).join('') || '<p class="muted">Sin resultados.</p>'}</div>
    </div>`;
    document.getElementById('ix-save').disabled = sel.length === 0;
    const qi = document.getElementById('ix-q');
    if (q) { qi.focus(); qi.setSelectionRange(q.length, q.length); }
  };
  openModal(title, '', `<button class="btn btn--primary" type="button" id="ix-save">Guardar</button>${onReset ? '<button class="btn btn--ghost" type="button" id="ix-reset">Restablecer</button>' : ''}<button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  const body = document.getElementById('s-modal-body');
  body.addEventListener('click', (ev) => {
    const mv = ev.target.closest('[data-ix-move]');
    if (mv) { const i = sel.indexOf(mv.dataset.k); const j = i + Number(mv.dataset.ixMove); if (j >= 0 && j < sel.length) { [sel[i], sel[j]] = [sel[j], sel[i]]; paint(); } return; }
    const rm = ev.target.closest('[data-ix-rm]');
    if (rm) { sel = sel.filter((k) => k !== rm.dataset.ixRm); paint(); }
  });
  body.addEventListener('change', (ev) => { const add = ev.target.closest('[data-ix-add]'); if (add && add.checked) { if (!max || sel.length < max) sel.push(add.dataset.ixAdd); paint(); } });
  body.addEventListener('input', (ev) => { if (ev.target.id === 'ix-q') { q = ev.target.value.trim().toLowerCase(); paint(); } });
  document.getElementById('ix-save').onclick = () => { onSave(sel); closeModal(); render(); };
  if (onReset) document.getElementById('ix-reset').onclick = () => { onReset(); closeModal(); render(); };
  paint();
}
function openIndexPicker(kind, type) {
  const m = OBJ_META[type];
  const propItems = propertyList(type).map((p) => ({ key: p.key, label: p.label }));
  const withExtras = (keys) => [...keys.filter((k) => !propItems.some((p) => p.key === k)).map((k) => ({ key: k, label: indexLabel(type, k) })), ...propItems];
  if (kind === 'columns') {
    orderedPicker({ title: `Columnas predeterminadas de ${m.p}`, intro: 'Las columnas se muestran en este orden a quien no haya personalizado las suyas.', items: withExtras(INDEX_DEFAULT_COLUMNS[type] || []), chosen: indexColumns(type), max: 12, onSave: (sel) => { save(`crm:${type}:defaultcolumns`, sel); toast('Columnas predeterminadas guardadas'); }, onReset: () => { save(`crm:${type}:defaultcolumns`, INDEX_DEFAULT_COLUMNS[type] || []); toast('Columnas restablecidas'); } });
  } else if (kind === 'filters') {
    orderedPicker({ title: `Filtros rápidos de ${m.p}`, intro: 'Hasta cinco filtros, en este orden, encima de la lista y del tablero.', items: withExtras(INDEX_DEFAULT_FILTERS[type] || []), chosen: indexFilters(type), max: 5, onSave: (sel) => { save(`crm:${type}:quickfilters`, sel); toast('Filtros rápidos guardados'); }, onReset: () => { save(`crm:${type}:quickfilters`, INDEX_DEFAULT_FILTERS[type] || []); toast('Filtros rápidos restablecidos'); } });
  } else {
    orderedPicker({ title: `Tarjetas del tablero de ${m.p}`, intro: 'Hasta cuatro propiedades por tarjeta, en este orden.', items: propItems, chosen: indexBoard(type) || [], max: 4, onSave: (sel) => { save(`crm:${type}:boardcard`, sel); toast('Tarjetas del tablero guardadas'); }, onReset: () => { save(`crm:${type}:boardcard`, []); toast('Tarjetas del tablero restablecidas'); } });
  }
}
function objectAssocHtml(type) {
  const m = OBJ_META[type];
  const labels = assocLabels();
  const others = OBJECTS.filter((o) => o[0] !== type);
  return `<p><button class="link-btn" type="button" data-objects-tab="config">‹ Volver a Configuración</button></p>
    <h3>Asociaciones de ${m.s}</h3><p class="muted">Objetos con los que se pueden relacionar tus ${m.p.toLowerCase()}.</p>
    ${simpleTable(['Objeto', 'Tipo de asociación', 'Etiquetas disponibles'], others.map(([, l]) => [`<strong>${l}</strong>`, 'Muchos a muchos', String(labels.length)]))}
    <h3>Etiquetas de asociación</h3><p class="muted">Se usan al asociar registros entre sí (por ejemplo, "Facturación").</p><ul class="chips-list">${labels.map((l, i) => `<li><span class="chip">${esc(l)} ${i > 1 ? `<button class="chip__x" type="button" data-label-rm="${i}" aria-label="Quitar">×</button>` : ''}</span></li>`).join('')}</ul><form class="sform sform--inline" data-save="label"><input class="cellpop__input cellpop__input--sm" name="label" placeholder="Nueva etiqueta" required /><button class="btn btn--primary" type="submit">Añadir</button></form>`;
}
// «Personaliza el formulario Crear …»: los campos fijos (marcados, sin poder quitarse), los de siempre y las
// propiedades del catálogo que se pueden agregar. Se guarda para toda la cuenta y el panel «Crear …» lo aplica al
// abrirse (src/create-form-fields.js). Hecho por: Orlando Genaro Flores.
function openCreateFormModal(type) {
  const m = OBJ_META[type];
  const choices = createFormChoices(type);
  if (!m || !choices.length) return;
  openModal(`Formulario "Crear ${m.s}"`, `<p class="muted">Marca los campos que aparecen al crear un ${m.s.toLowerCase()}. Los campos fijos no se pueden quitar. El cambio es para toda la cuenta y se ve la próxima vez que se abre el formulario.</p><form id="cf-form" class="ocardgrid ocardgrid--modal">${choices.map(([k, l, on, locked]) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="k" value="${esc(k)}" ${on ? 'checked' : ''} ${locked ? 'disabled data-locked title="Campo fijo"' : ''} /><span>${esc(l)}</span></label>`).join('')}</form>`, `<button class="btn btn--primary" type="button" id="cf-save">Guardar</button><button class="btn btn--ghost" type="button" id="cf-reset">Restablecer</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  document.getElementById('cf-save').onclick = () => { const keys = [...document.querySelectorAll('#cf-form input:checked:not([data-locked])')].map((i) => i.value); save(createFormKey(type), { fields: keys }); closeModal(); toast(`Formulario "Crear ${m.s}" guardado`); };
  document.getElementById('cf-reset').onclick = () => { save(createFormKey(type), { fields: null }); closeModal(); toast(`Formulario "Crear ${m.s}" restablecido`); };
}
function paneObjects() {
  const type = state.objectsObject;
  const m = OBJ_META[type];
  // Managing one deal pipeline takes over the whole page, as in the original.
  if (type === 'deals' && state.objectsTab === 'pipelines' && state.pipeEdit !== null) {
    if (needWholeTable('deals')) return `<h2>Objetos</h2>${loadingWholeTable('deals')}`;
    return pipelineEditorHtml(dealPipelineDefs(), ALL.deals());
  }
  const hasPipelines = type === 'deals' || type === 'tickets';
  const hasLifecycle = type === 'contacts' || type === 'companies';
  const tabs = [['config', 'Configuración'], ...(hasPipelines ? [['pipelines', 'Pipelines']] : []), ...(hasLifecycle ? [['lifecycle', 'Etapa del ciclo de vida']] : []), ['record', 'Personalización de registros'], ['preview', 'Previsualizar personalización'], ['index', 'Personalización del índice']];
  if (!tabs.some((t) => t[0] === state.objectsTab) && state.objectsTab !== 'assoc') state.objectsTab = 'config';
  let body = '';
  if (type === 'products') body = paneProducts().replace(/<h2>.*?<\/h2>/, '');
  else if (type === 'custom') body = paneCustomObjects().replace(/<h2>.*?<\/h2>/, '');
  else if (state.objectsTab === 'config') body = objectConfigHtml(type);
  else if (state.objectsTab === 'pipelines') body = objectPipelineHtml(type);
  else if (state.objectsTab === 'lifecycle') body = lifecycleHtml(type);
  else if (state.objectsTab === 'record') body = objectRecordHtml(type);
  else if (state.objectsTab === 'preview') body = objectPreviewHtml(type);
  else if (state.objectsTab === 'index') body = objectIndexHtml(type);
  else body = objectAssocHtml(type);
  const simple = type === 'products' || type === 'custom';
  return `<h2>Objetos</h2>
    <div class="objsel"><strong>Seleccionar un objeto:</strong><span class="objsel__pick"><span class="objsel__ico" aria-hidden="true">${m.icon}</span><select class="ginput" data-objects-object aria-label="Objeto">${OBJECT_PAGES.map(([k, l]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${l}</option>`).join('')}</select></span></div>
    ${simple ? '' : `<div class="otabs"><div class="otabs__tabs">${tabs.map(([k, l]) => `<button type="button" class="${state.objectsTab === k ? 'is-active' : ''}" data-objects-tab="${k}">${l}</button>`).join('')}</div><a class="otabs__ext" href="../${type}/">Ver ${m.p} en el modelo de datos <span class="ext ico ico--ext" aria-hidden="true"></span></a></div>`}
    <div class="obody">${body}</div>`;
}
// Biblioteca de productos (src/products-data.js): la tabla del catálogo y el formulario para crear o editar uno.
// Los elementos de pedido de los negocios eligen de esta lista. Hecho por: Orlando Genaro Flores.
Object.assign(state, { prodEdit: null });
function paneProducts() {
  const list = products();
  const editing = state.prodEdit ? productById(state.prodEdit) : null;
  if (state.prodEdit && !editing) state.prodEdit = null;
  const p = editing || { name: '', sku: '', price: '', currency: homeCurrency(), description: '' };
  const note = productsLive() ? '' : (authEnabled() ? ' <span class="muted">Se guardan en este navegador hasta aplicar la migración supabase/products.sql.</span>' : '');
  return `<h2>Productos</h2><p class="muted">Bienes y servicios que vendes, con su precio unitario. Al agregar un elemento de pedido a un negocio se eligen de esta lista y el precio se llena solo (se puede cambiar).${note}</p>
    ${list.length ? simpleTable(['Producto', 'Clave', 'Precio', 'Descripción', ''], list.map((x) => [`<strong>${esc(x.name)}</strong>`, esc(x.sku) || '<span class="muted">—</span>', esc(formatMoney(x.price, x.currency)), esc(x.description) || '<span class="muted">—</span>', `<button class="link-btn" type="button" data-product-edit="${esc(x.id)}">Editar</button> <button class="link-btn" type="button" data-product-rm="${esc(x.id)}">Eliminar</button>`])) : '<p class="muted">Todavía no hay productos. Crea el primero con el formulario de abajo.</p>'}
    <h3>${editing ? `Editar «${esc(editing.name)}»` : 'Nuevo producto'}</h3>
    <form class="sform" data-save="product"${editing ? ` data-product-id="${esc(editing.id)}"` : ''}>
      <div class="sform__row"><label class="field"><span>Nombre</span><input name="name" required maxlength="120" value="${esc(p.name)}" placeholder="Por ejemplo: Cristal templado 6 mm" /></label><label class="field"><span>Clave</span><input name="sku" maxlength="40" value="${esc(p.sku)}" /></label></div>
      <div class="sform__row"><label class="field"><span>Precio unitario</span><input name="price" type="number" min="0" step="0.01" required value="${esc(p.price)}" /></label><label class="field"><span>Moneda</span><select name="currency">${CURRENCY_CODES.map((c) => `<option value="${c}" ${p.currency === c ? 'selected' : ''}>${c} · ${CURRENCY_DEFS[c].name}</option>`).join('')}</select></label></div>
      <div class="sform__row"><label class="field"><span>Descripción</span><input name="description" maxlength="200" value="${esc(p.description)}" /></label></div>
      <div class="sform__btns">${editing ? '<button class="btn btn--ghost" type="button" data-product-cancel>Cancelar</button>' : ''}<button class="btn btn--primary" type="submit">${editing ? 'Guardar cambios' : 'Crear producto'}</button></div>
    </form>`;
}
const paneCustomObjects = () => constructionPane('Objetos personalizados');
function paneImport() {
  const log = exportsLog();
  return `<div class="shead"><h2>Importar y exportar</h2><span class="ad-foot__btns"><a class="btn btn--ghost" href="../contacts/">Importar</a>${unavailableButton('Exportar todos los datos', 'btn btn--primary')}</span></div><p class="muted">Las importaciones se hacen desde cada lista con "Importar". Aquí queda el historial.</p>${simpleTable(['Fecha', 'Tipo', 'Objeto', 'Registros'], log.map((e) => [esc(e.when), esc(e.kind), esc(e.object), String(e.count)]))}${log.length ? '' : '<p class="muted">Todavía no hay importaciones ni exportaciones registradas.</p>'}`;
}
function paneQuality() {
  if (needWholeTable('contacts')) return `<h2>Calidad de los datos</h2>${loadingWholeTable('contacts')}`;
  const c = ALL.contacts();
  const kpi = (l, v) => `<div class="kpi"><span class="kpi__label">${l}</span><span class="kpi__value">${v}</span></div>`;
  return `<h2>Calidad de los datos</h2><p class="muted">Problemas detectados en tus registros.</p><div class="kpis">${kpi('Contactos sin correo', c.filter((r) => !r.email).length)}${kpi('Sin teléfono', c.filter((r) => !r.phone && !r.mobilephone).length)}${kpi('Sin empresa', c.filter((r) => !r.company).length)}${kpi('Posibles duplicados', c.length - new Set(c.map((r) => r.name.toLowerCase())).size)}</div>${togglePane('data-quality', '', '', [['autofix', 'Corregir formato automáticamente', 'Mayúsculas en nombres y formato de teléfonos.', true], ['dedupe', 'Sugerir fusiones de duplicados', 'Muestra duplicados en la ficha del registro.', true]])}`;
}
const paneEnrich = () => constructionPane('Enriquecimiento de datos');
const paneSync = () => constructionPane('Sincronización de datos');
function paneAudit() {
  const entries = [];
  try {
    Object.keys(localStorage).forEach((k) => {
      const m = k.match(/^crm:(\w+):history:(\d+)$/);
      if (m) (load(k, []) || []).forEach((h) => entries.push({ ...h, type: m[1], id: m[2] }));
    });
  } catch { /* ignore */ }
  entries.sort((a, b) => b.when - a.when);
  return `<h2>Registro de auditoría</h2><p class="muted">Cambios de propiedades hechos en las fichas.</p>${simpleTable(['Fecha', 'Usuario', 'Objeto', 'Registro', 'Propiedad', 'Antes', 'Después'], entries.slice(0, 100).map((e) => [formatDate(new Date(e.when)), esc(e.who), esc((OBJECTS.find((o) => o[0] === e.type) || [e.type, e.type])[1]), `<a href="../${e.type}/record/?id=${e.id}">#${e.id}</a>`, esc(e.key), `<span class="muted">${esc(String(e.from ?? '--')).slice(0, 40)}</span>`, esc(String(e.to ?? '--')).slice(0, 40)]))}${entries.length ? '' : '<p class="muted">Aún no hay cambios registrados. Edita una propiedad en una ficha y aparecerá aquí.</p>'}`;
}

// ---------- panes: tools ----------
const paneMkEmail = () => constructionPane('Correo de marketing');
const paneMkForms = () => constructionPane('Formularios');
const paneMkAds = () => constructionPane('Anuncios');
const paneMkSocial = () => constructionPane('Redes sociales');
const paneCtPages = () => constructionPane('Páginas');
const paneCtBlog = () => constructionPane('Blog');
const paneSlDeals = () => `<h2>Negocios</h2><p class="muted">Pipeline, etapas y reglas al crear negocios.</p><div class="spanel">${objectPipelineHtml('deals')}</div>${togglePane('sl-deals', '', '', [['requireAmount', 'Exigir importe al crear', 'No permite negocios sin importe.', false], ['autoClose', 'Fecha de cierre automática', 'A 30 días si no se indica.', true]])}`;
const paneSlQuotes = () => constructionPane('Cotizaciones');
const paneSlMeetings = () => constructionPane('Reuniones');
function paneSlTemplates() {
  const s = getSignature();
  return `<h2>Plantillas y firma</h2><h3>Firma de correo</h3>
    <form class="sform" data-save="signature">
      <div class="sform__row"><label class="field"><span>Nombre</span><input name="name" value="${esc(s.name)}" /></label><label class="field"><span>Cargo</span><input name="title" value="${esc(s.title)}" /></label><label class="field"><span>Empresa</span><input name="company" value="${esc(s.company)}" /></label></div>
      <div class="sform__row"><label class="field"><span>Teléfonos</span><input name="phones" value="${esc(s.phones)}" /></label><label class="field"><span>Correo</span><input name="email" value="${esc(s.email)}" /></label><label class="field"><span>Web</span><input name="web" value="${esc(s.web)}" /></label></div>
      <div class="sform__row"><label class="field"><span>Dirección</span><input name="address" value="${esc(s.address)}" /></label><label class="field"><span>Texto del botón</span><input name="cta" value="${esc(s.cta)}" /></label></div>
      <div class="sform__btns"><button class="btn btn--primary" type="submit">Guardar firma</button></div>
    </form>
    <h3>Plantillas de correo</h3>${simpleTable(['Nombre', 'Asunto'], emailTemplates().map((t) => [`<strong>${esc(t.name)}</strong>`, esc(t.subject)]))}`;
}
const paneSvTickets = () => `<h2>Tickets</h2><p class="muted">Pipeline de soporte y reglas de los tickets.</p><div class="spanel">${objectPipelineHtml('tickets')}</div>${togglePane('sv-tickets', '', '', [['fromEmail', 'Crear ticket desde cada correo entrante', 'Convierte los correos de la bandeja compartida en tickets.', true], ['survey', 'Encuesta de satisfacción al cerrar', 'Envía una encuesta cuando un ticket se cierra.', false]])}${infoList('Acuerdos de nivel de servicio', [['Primera respuesta', '4 horas laborables'], ['Resolución', '2 días laborables']])}`;
const paneSvInbox = () => togglePane('sv-inbox', 'Bandeja de entrada', 'Bandeja compartida del equipo.', [['assign', 'Asignación automática por turnos', 'Reparte las conversaciones nuevas.', true], ['away', 'Respuesta automática fuera de horario', 'L–V 9:00–18:00.', true], ['chat', 'Chat en el sitio web', 'Widget de chat conectado a la bandeja.', false]], infoList('Canales conectados', [['Correo', 'soporte@megaglass.us'], ['WhatsApp', '+52 712 690 1001'], ['Formulario', 'Contacto web']]));
const paneSvSurveys = () => constructionPane('Encuestas de feedback');
const paneSvKb = () => constructionPane('Base de conocimientos');
const paneCalling = () => `<h2>Llamadas</h2>${twilioPaneHtml()}`;

const PANES = {
  'prefs-general': paneGeneral, 'prefs-notif': paneNotif, 'org-accounts': paneOrgAccounts, 'org-copy': paneOrgCopy,
  'account-defaults': paneDefaults, 'account-billing': paneBilling, 'data-audit': paneAudit, 'account-users': paneUsers, 'account-updates': paneUpdates,
  'int-connected': paneIntegrations, 'int-private': panePrivateApps, 'int-api': paneApiKey, 'int-webhooks': paneWebhooks, 'int-email': paneEmailIntegrations,
  'account-marketplace': paneMarketplace, 'track-code': paneTrackCode, 'track-analytics': paneTrackAnalytics, 'track-domains': () => paneTrackDomains(), 'track-utm': paneTrackUtm,
  'account-privacy': panePrivacy, 'account-security': paneAccountSecurity, 'account-ai': paneAI, 'account-payments': panePayments,
  'data-objects': paneObjects,
  'data-properties': paneProperties, 'data-import': paneImport, 'data-quality': paneQuality, 'data-enrich': paneEnrich, 'data-sync': paneSync,
  'mk-email': paneMkEmail, 'mk-forms': paneMkForms, 'mk-ads': paneMkAds, 'mk-social': paneMkSocial,
  'ct-pages': paneCtPages, 'ct-blog': paneCtBlog, 'ct-domains': () => paneTrackDomains('Dominios y URL'),
  'sl-deals': paneSlDeals, 'sl-quotes': paneSlQuotes, 'sl-meetings': paneSlMeetings, 'sl-products': paneProducts, 'sl-templates': paneSlTemplates,
  'sv-tickets': paneSvTickets, 'ib-channels': paneIbChannels, 'ib-inboxes': paneIbInboxes, 'ib-availability': paneIbAvailability, 'ib-spam': paneIbSpam, 'sv-surveys': paneSvSurveys, 'sv-kb': paneSvKb,
  'tools-calling': paneCalling, 'tools-payments': panePayments,
};

// ---------- render ----------
function navItem(it) {
  if (Array.isArray(it)) {
    const [id, label, ext] = it;
    return `<a class="snav__item${state.section === id ? ' is-active' : ''}" href="#${id}" data-name="${esc(label.toLowerCase())}">${label}${ext ? ' <span class="snav__ext ico ico--ext" aria-hidden="true"></span>' : ''}</a>`;
  }
  const open = state.open.has(it.id);
  return `<div class="snav__parent${open ? ' is-open' : ''}" data-parent="${it.id}"><button class="snav__item snav__item--parent" type="button" data-toggle-parent="${it.id}" data-name="${esc(it.label.toLowerCase())}">${it.label} <span class="snav__chev">${open ? '⌃' : '⌄'}</span></button><div class="snav__children">${it.children.map(([id, label]) => `<a class="snav__item snav__item--child${state.section === id ? ' is-active' : ''}" href="#${id}" data-name="${esc(label.toLowerCase())}">${label}</a>`).join('')}</div></div>`;
}
// The settings menu can be collapsed to a slim rail; the choice is remembered.
const SNAV_KEY = 'crm:settings:navcollapsed';
state.navCollapsed = Boolean(load(SNAV_KEY, false));
let unmountIntegrations;
function render() {
  unmountIntegrations?.();
  unmountIntegrations = null;
  const collapsed = state.navCollapsed;
  root.innerHTML = `
    <div class="settings${collapsed ? ' is-collapsed' : ''}">
      ${collapsed
        ? `<nav class="snav snav--rail" aria-label="Configuración">
            <button class="snav__collapse tip" type="button" data-act="snav-toggle" aria-expanded="false" aria-label="Expandir menú"><span aria-hidden="true">›</span><span class="tip__text">Expandir menú</span></button>
            <a class="snav__railback tip" href="../contacts/" aria-label="Volver"><span aria-hidden="true">‹</span><span class="tip__text">Volver</span></a>
          </nav>`
        : `<nav class="snav" aria-label="Configuración">
            <div class="snav__top"><a class="snav__back" href="../contacts/">‹ Volver</a><button class="snav__collapse tip" type="button" data-act="snav-toggle" aria-expanded="true" aria-label="Contraer menú"><span aria-hidden="true">‹</span><span class="tip__text">Contraer menú</span></button></div>
            <div class="search search--sm snav__search"><input type="search" id="snav-q" placeholder="Configuración de búsqueda" aria-label="Buscar en la configuración" /><span class="ico ico--search" aria-hidden="true"></span></div>
            ${NAV.map((g) => `<div class="snav__group" data-group><div class="snav__title">${g.title}</div>${g.items.map(navItem).join('')}</div>`).join('')}
          </nav>`}
      <section class="spane">${(PANES[state.section] || paneGeneral)()}</section>
    </div>
    ${state.logicEdit && (state.logicEdit.lifecycle || state.pipeEdit !== null) ? logicHtml() : ''}
    <div class="drawer drawer--modal" id="s-modal" aria-hidden="true"><div class="drawer__panel drawer__panel--dialog" role="dialog" aria-labelledby="s-modal-title"><div class="drawer__head drawer__head--light"><h2 id="s-modal-title">—</h2><button class="drawer__close" type="button" data-close aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div><div class="drawer__body" id="s-modal-body"></div><div class="drawer__foot" id="s-modal-foot"></div></div></div>`;
  root.querySelectorAll('[data-mfa-settings]').forEach((el) => { void mountMfaSettings(el); });
  const integrationsRoot = root.querySelector("#real-integrations");
  if (integrationsRoot) unmountIntegrations = mountIntegrations(integrationsRoot);
  wireMenus(root);
  if (state.pendingCreateForm && state.section === 'data-objects') { const t = state.pendingCreateForm; state.pendingCreateForm = null; setTimeout(() => openCreateFormModal(t), 0); }
  // Shared pagers (src/pagination.js): users, properties and record views keep their page/size in `state`.
  for (const slot of root.querySelectorAll('[data-pager]')) {
    bindPagination(slot, ({ page, size }) => {
      const k = slot.dataset.pager;
      if (k === 'users') { state.uPage = page; if (size) state.uSize = size; }
      else if (k === 'props') { state.propsPage = page; if (size) state.propsSize = size; }
      else if (k === 'rv') { state.rvPage = page; if (size) state.rvSize = size; }
      closeMenus();
      render();
    });
  }
  const cem = document.getElementById('cem');
  if (cem) mountConnectedEmails(cem);
  const ibs = document.getElementById('ibs');
  if (ibs) mountInboxSettings(ibs);
  const dtags = document.getElementById('dtags');
  if (dtags) mountDealTags(dtags, { rerender: render });
  const ttags = document.getElementById('ttags');
  if (ttags) mountTicketTags(ttags, { rerender: render });
  const twp = document.getElementById('twilio-pane');
  const outcomesRoot = root.querySelector('[data-outcomes-settings]');
  if (outcomesRoot) mountOutcomesSettings(outcomesRoot, { load, save, toast });
  if (twp) mountTwilioPane(twp, { rerender: render });
  if (state.section === 'data-properties') {
    const q = document.getElementById('props-q');
    if (q && state.propsQuery) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    const ed = document.getElementById('prop-editor');
    if (ed) {
      enhanceKindSelects(ed);
      const oq = document.getElementById('opt-q');
      if (oq && state.propDraft && state.propDraft.query) { oq.focus(); oq.setSelectionRange(oq.value.length, oq.value.length); }
      if (state.propDraft && state.propDraft.focusNew) { state.propDraft.focusNew = false; ed.querySelector('tr[data-new] [data-opt-label]')?.focus(); }
    }
  }
}
function openModal(title, body, foot) {
  document.getElementById('s-modal-title').textContent = title;
  document.getElementById('s-modal-body').innerHTML = body;
  document.getElementById('s-modal-foot').innerHTML = foot;
  const m = document.getElementById('s-modal');
  m.classList.add('is-open');
  m.setAttribute('aria-hidden', 'false');
  m.querySelector('input, select')?.focus();
}
function closeModal() {
  const m = document.getElementById('s-modal');
  m.classList.remove('is-open', 'user-detail');
  m.setAttribute('aria-hidden', 'true');
}
function promptModal(title, fields, okLabel, onOk) {
  openModal(title, `<form id="pm-form" class="ad-form">${fields.map(([n, l, type, opts]) => (type === 'select' ? `<label class="field"><span>${l}</span><select name="${n}">${opts.map((o) => `<option>${esc(o)}</option>`).join('')}</select></label>` : `<label class="field"><span>${l}</span><input name="${n}" type="${type || 'text'}" ${type !== 'email' ? 'required' : ''} value="${esc(opts || '')}" /></label>`)).join('')}</form>`, `<button class="btn btn--primary" type="submit" form="pm-form">${okLabel}</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
  document.getElementById('pm-form').onsubmit = (e) => { e.preventDefault(); onOk(Object.fromEntries(new FormData(e.target).entries())); closeModal(); render(); };
}

// The 18 field types of «Crear propiedad» (icons in FIELD_ICONS, src/action-icons.js). Calculation, rollup and sync
// are computed by the system: the property is created read-only and the record shows «Se calcula automáticamente».
const PROP_KINDS = [['text', 'Texto de una línea'], ['textarea', 'Texto de varias líneas'], ['number', 'Número'], ['currency', 'Número (moneda)'], ['percent', 'Porcentaje'], ['score', 'Puntuación'], ['date', 'Selector de fecha'], ['datetime', 'Selector de fecha y hora'], ['enum', 'Selección desplegable'], ['bool', 'Casilla de verificación'], ['user', 'Usuario'], ['phone', 'Número de teléfono'], ['email', 'Correo'], ['url', 'URL'], ['file', 'Archivo'], ['calculation', 'Cálculo'], ['rollup', 'Acumulación'], ['sync', 'Sincronización de propiedades']];
const COMPUTED_KINDS = new Set(['calculation', 'rollup', 'sync']);
function propertyForm(type, existing) {
  const groups = propertyGroups(type);
  return `<form id="prop-form" class="ad-form">
      <label class="field"><span>Etiqueta</span><input name="label" required value="${esc(existing ? existing.label : '')}" placeholder="Por ejemplo: Tipo de vidrio" /></label>
      <label class="field"><span>Objeto</span><input value="${esc(OBJECTS.find((o) => o[0] === type)[1])}" disabled /></label>
      <label class="field"><span>Grupo</span><select name="group">${[...new Set(['Propiedades personalizadas', ...propGroupsStore(type), ...groups.map((g) => g.title)])].map((g) => `<option ${existing && existing.group === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
      <label class="field"><span>Tipo de campo</span><select name="kind" id="prop-kind">${PROP_KINDS.map(([k, l]) => `<option value="${k}" ${existing && existing.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field" id="prop-options-field" ${existing && existing.kind === 'enum' ? '' : 'hidden'}><span>Opciones (una por línea)</span><textarea name="options" rows="4">${esc(existing && existing.options ? existing.options.join('\n') : '')}</textarea></label>
      <label class="field"><span>Descripción</span><input name="desc" value="${esc(existing ? existing.desc || '' : '')}" /></label>
      <fieldset><legend>Reglas de validación</legend>
      ${[['required', 'Obligatoria al crear'], ['unique', 'Valor único']].map(([key, label]) => `<label class="ocheck"><input type="checkbox" name="${key}" ${existing?.[key] ? 'checked' : ''} /><span>${label}</span></label>`).join('')}
      <label class="field" id="prop-max-field" ${existing && !['text', 'textarea'].includes(existing.kind) ? 'hidden' : ''}><span>Longitud máxima</span><input name="maxLength" type="number" min="1" step="1" value="${existing?.maxLength || ''}" /></label></fieldset>
      <fieldset><legend>Datos sensibles y control de acceso</legend>
      ${[['sensitive', 'Dato sensible (oculto en CSV)'], ['readOnly', 'Solo lectura en fichas y listas']].map(([key, label]) => `<label class="ocheck"><input type="checkbox" name="${key}" ${existing?.[key] ? 'checked' : ''} /><span>${label}</span></label>`).join('')}</fieldset>
      <label class="ocheck ocheck--sm"><input type="checkbox" name="visible" ${existing && existing.visible ? 'checked' : ''} /><span><strong>Mostrar en el formulario de creación</strong><small>La propiedad se pide también al crear un registro desde el panel «Crear».</small></span></label>
    </form>`;
}
async function saveProperty(type, existingKey) {
  const form = document.getElementById('prop-form');
  if (!form.reportValidity()) return;
  const d = Object.fromEntries(new FormData(form).entries());
  if (!d.label.trim()) return;
  const list = customProperties(type);
  const key = existingKey || `custom_${slug(d.label)}_${Date.now().toString(36)}`;
  const previous = list.find((p) => p.key === key);
  // Computed kinds are always read-only; computed and file kinds can't be asked for when creating a record.
  const computed = COMPUTED_KINDS.has(d.kind);
  const prop = { required: d.required === 'on' && !computed && d.kind !== 'file', unique: d.unique === 'on', sensitive: d.sensitive === 'on', readOnly: d.readOnly === 'on' || computed, maxLength: ['text', 'textarea'].includes(d.kind) && d.maxLength ? Number(d.maxLength) : null, key, label: d.label.trim(), group: d.group, kind: d.kind === 'textarea' ? 'text' : d.kind, options: d.kind === 'enum' ? d.options.split('\n').map((s) => s.trim()).filter(Boolean) : d.kind === 'bool' ? ['Sí', 'No'] : undefined, desc: d.desc, visible: d.visible === 'on', archived: Boolean(previous && previous.archived) };
  const i = list.findIndex((p) => p.key === key);
  if (i >= 0) list[i] = prop; else list.push(prop);
  try { await saveCustomProperties(type, list); } catch (e) { toast(`No se pudo guardar: ${e.message}`); return; }
  closeModal();
  render();
  toast(existingKey ? 'Propiedad actualizada' : `Propiedad "${prop.label}" creada. Ya puedes añadirla como columna o a las tarjetas.`);
}

// ---------- events ----------
root.addEventListener('change', (e) => {
  const form = e.target.closest('form[data-save="activity-associations"]');
  if (!form) return;
  const selects = [...form.querySelectorAll('select[name^="rule-"]')];
  if (e.target.matches('input[name="company"]')) {
    selects.forEach(select => { select.value = e.target.checked ? 'primary' : 'none'; });
  } else if (e.target.matches('select[name^="rule-"]')) {
    form.elements.company.checked = selects.every(select => select.value === 'primary');
  }
});
window.addEventListener('hashchange', () => { setSection(location.hash.slice(1)); render(); });
root.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-save]');
  if (!form) return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form).entries());
  const what = form.dataset.save;
  if (what === 'activity-associations') {
    const rules = Object.fromEntries(OBJECTS.slice(0, 4).map(([type]) => [type, Object.fromEntries(Object.keys(ACTIVITY_KINDS).map(kind => [kind, d[`rule-${type}-${kind}`]]))]));
    save(ACTIVITY_RULES_SETTING, rules);
    save(ACTIVITY_COMPANY_SETTING, d.company === 'on');
    toast('Reglas de actividades guardadas');
  }
  else if (what === 'profile') {
    if (d.phone && d.dial && d.phone.trim().startsWith(d.dial)) d.phone = d.phone.trim().slice(d.dial.length).replace(/^[-\s]+/, '');
    save('crm:profile', { ...profile(), ...d }); toast('Perfil guardado'); render();
  }
  else if (what === 'account') { save('crm:account', { ...account(), ...d }); toast('Valores de la cuenta guardados'); render(); }
  else if (what === 'currencies') {
    const rates = Object.fromEntries(Object.entries(d).filter(([k]) => CURRENCY_DEFS[k]).map(([k, v]) => [k, Number(v) > 0 ? Number(v) : currencyRates()[k]]));
    saveCurrencyRates(rates);
    toast('Tipos de cambio guardados');
    render();
  }
  else if (what === 'signature') { setSignature(d); toast('Firma guardada'); }
  else if (what === 'invite') {
    const s = inv();
    if (s.busy) return;
    s.busy = true;
    render();
    invite(d.email)
      .then((r) => {
        toast(r.existed ? `${r.email} ya tenía invitación${r.sent ? '; enlace reenviado' : ''}` : r.sent ? `Invitación enviada a ${r.email}` : invitationsEnabled() ? `Invitación guardada; el enlace no se pudo enviar: ${authMessage(r.sendError)}` : `Invitación guardada para ${r.email} (modo local, sin correo)`);
        loadInvitations(true);
      })
      .catch((e) => toast(authMessage(e)))
      .finally(() => { s.busy = false; render(); });
  }
  else if (what === 'ticketpipe-stages') {
    const defs = ticketPipelineDefs(); const p = collectTicketPipeline(defs[Number(form.dataset.tpipe)]);
    if (!p) return;
    if (!ticketPipelineHasBoth(p.stages)) { toast('El pipeline necesita al menos un estado abierto y uno cerrado'); return; }
    saveTicketPipelineDefs(defs); toast('Pipeline guardado'); render();
  }
  else if (what === 'ticketpipeline') {
    const name = (d.name || '').trim();
    const list = ticketPipelines();
    if (name && !list.includes(name)) { saveTicketPipelines([...list, name]); toast(`Pipeline "${name}" creado`); } else toast('Ese pipeline ya existe');
    render();
  }
  else if (what === 'lifecycle') {
    const def = collectLifecycle(lifecycleDef());
    const names = def.stages.map((s) => s[1].toLowerCase());
    if (new Set(names).size !== names.length) { toast('Dos etapas no pueden tener el mismo nombre'); return; }
    saveLifecycleDef(def);
    toast('Etapas del ciclo de vida guardadas: las listas usan los nombres nuevos al recargar');
    render();
  }
  else if (what === 'pipeline') {
    const defs = dealPipelineDefs();
    const p = defs[Number(form.dataset.pipe)];
    if (!p) return;
    const oldName = p.name;
    collectPipeline(p);
    if (defs.some((x, i) => i !== Number(form.dataset.pipe) && x.name.toLowerCase() === p.name.toLowerCase())) { toast('Ya existe un pipeline con ese nombre'); return; }
    if (oldName !== p.name) {
      // Keep the deals attached to the renamed pipeline.
      ALL.deals().filter((d) => d.pipeline === oldName).forEach((d) => setField('deals', d.id, 'pipeline', p.name));
    }
    persistPipelines(defs, 'Pipeline guardado');
    render();
  }
  else if (form.dataset.boardcard) {
    const keys = [...form.querySelectorAll('input[name="k"]:checked')].map((i) => i.value).slice(0, 4);
    if (!keys.length) { toast('Elige al menos una propiedad'); return; }
    save(`crm:${form.dataset.boardcard}:boardcard`, keys);
    render();
    toast('Tarjetas del tablero guardadas');
  }
  else if (what === 'product') {
    const id = form.dataset.productId || null;
    const problem = validateProduct(d, id);
    if (problem) { toast(problem); return; }
    if (id) { updateProduct(id, d); state.prodEdit = null; toast('Producto guardado'); } else { createProduct(d); toast(`Producto «${d.name.trim()}» creado`); }
    render();
  }
  else if (what === 'label') { const labels = assocLabels(); if (!labels.includes(d.label.trim())) labels.push(d.label.trim()); save(ASSOC_LABELS_KEY, labels); render(); toast('Etiqueta añadida'); }
  else if (what.startsWith('general-')) { save(`crm:settings:${what}`, { ...setting(what, {}), ...d }); toast('Preferencias guardadas'); }
});
root.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.setting) { const s = setting(t.dataset.setting, {}); s[t.dataset.key] = t.checked; save(`crm:settings:${t.dataset.setting}`, s); toast('Ajuste guardado'); if (t.dataset.key === 'connected') render(); }
  else if (t.dataset.notif) { const n = notif(); n[t.dataset.notif] = t.checked; save('crm:notif', n); toast('Preferencia guardada'); }
  else if (t.dataset.privacy) { save('crm:privacy', { ...load('crm:privacy', {}), [t.dataset.privacy]: t.checked }); toast('Ajuste guardado'); }
  else if (t.dataset.userTeam !== undefined || t.dataset.userRole !== undefined) { const us = users(); const i = Number(t.dataset.userTeam ?? t.dataset.userRole); if (t.dataset.userTeam !== undefined) us[i].team = t.value; else us[i].role = t.value; save('crm:users', us); toast('Usuario actualizado'); }
  else if (t.dataset.userSeat !== undefined) { const us = userRows(); const u = us[Number(t.dataset.userSeat)]; u.seat = t.value; if (t.value === 'view') u.addons = []; saveUsers(us); save('crm:seatlog', [{ when: new Date().toISOString(), text: `${u.name}: licencia ${SEATS[t.value]}` }, ...seatLog()].slice(0, 30)); render(); toast('Licencia actualizada'); }
  else if (t.dataset.userAddon) { const us = userRows(); const u = us[Number(t.dataset.i)]; const k = t.dataset.userAddon; u.addons = (u.addons || []).filter((x) => x !== k); if (t.checked) u.addons.push(k); saveUsers(us); save('crm:seatlog', [{ when: new Date().toISOString(), text: `${u.name}: ${t.checked ? 'añadida' : 'quitada'} licencia ${SEATS[k]}` }, ...seatLog()].slice(0, 30)); render(); toast(t.checked ? `Licencia de ${SEATS[k]} asignada` : `Licencia de ${SEATS[k]} quitada`); }
  else if (t.hasAttribute('data-ucheck-all')) { root.querySelectorAll('[data-ucheck]').forEach((c) => { if (t.checked) state.uSel.add(c.dataset.ucheck); else state.uSel.delete(c.dataset.ucheck); }); render(); }
  else if (t.hasAttribute('data-ucheck')) { if (t.checked) state.uSel.add(t.dataset.ucheck); else state.uSel.delete(t.dataset.ucheck); render(); }
  else if (t.hasAttribute('data-objects-object')) { state.objectsObject = t.value; state.objectsTab = 'config'; window.history.replaceState(null, '', `#obj-${t.value}`); render(); }
  else if (t.hasAttribute('data-preview-team')) { state.previewTeam = t.value; render(); }
  else if (t.hasAttribute('data-pipe-select')) { state.pipeEdit = Number(t.value); render(); }
  else if (t.hasAttribute('data-tpipe-select')) { state.tpipeEdit = Number(t.value); render(); }
  else if (t.hasAttribute('data-logic-preview')) { state.logicEdit.preview = t.value; render(); }
  else if (t.dataset.logicPropReq !== undefined) { state.logicEdit.draft.props[Number(t.dataset.logicPropReq)].required = t.checked; render(); }
  else if (t.hasAttribute('data-cond-prop') || t.hasAttribute('data-cond-op')) { const L = state.logicEdit; const box = t.closest('.lcond--edit'); L.adding.prop = box.querySelector('[data-cond-prop]').value; L.adding.op = box.querySelector('[data-cond-op]').value; const v = box.querySelector('[data-cond-value]'); L.adding.value = L.adding.prop === 'Etapa del negocio' || L.adding.prop === 'Pipeline' ? '' : (v ? v.value : ''); render(); }
  else if (t.dataset.lcCalc) { const def = collectLifecycle(lifecycleDef()); const st = def.stages.find((s) => s[0] === t.dataset.lcCalc); if (st) st[3] = t.checked; saveLifecycleDef(def); toast(t.checked ? 'Propiedades calculadas habilitadas' : 'Propiedades calculadas deshabilitadas'); }
  else if (t.dataset.lcRule) { const def = lifecycleDef(); def.rules = { ...(def.rules || {}), [t.dataset.lcRule]: t.checked }; saveLifecycleDef(def); toast(t.checked ? 'Regla activada' : 'Regla desactivada'); render(); }
  else if (t.dataset.lcSync) { const def = lifecycleDef(); def.sync = { ...(def.sync || {}), [t.dataset.lcSync]: t.checked }; saveLifecycleDef(def); toast('Automatización guardada'); }
  else if (t.dataset.lcAuto) { const def = lifecycleDef(); def.automation = { ...(def.automation || {}) }; def.automation[t.dataset.stage] = { ...(def.automation[t.dataset.stage] || {}), [t.dataset.lcAuto]: t.checked }; saveLifecycleDef(def); toast('Automatización guardada'); render(); }
  else if (t.dataset.pipeRule) { const defs = dealPipelineDefs(); const p = defs[state.pipeEdit]; p.rules = { ...(p.rules || {}), [t.dataset.pipeRule]: t.checked }; persistPipelines(defs, t.checked ? 'Regla activada' : 'Regla desactivada'); render(); }
  else if (t.dataset.pipeAuto) { const defs = dealPipelineDefs(); const p = defs[state.pipeEdit]; p.automation = { ...(p.automation || {}) }; p.automation[t.dataset.stage] = { ...(p.automation[t.dataset.stage] || {}), [t.dataset.pipeAuto]: t.checked }; persistPipelines(defs, 'Automatización guardada'); render(); }
  else if (t.dataset.tpipeRule) { const defs = ticketPipelineDefs(); const p = defs[state.tpipeEdit]; if (!p) return; p.rules = { ...(p.rules || {}), [t.dataset.tpipeRule]: t.checked }; saveTicketPipelineDefs(defs); toast(t.checked ? 'Regla activada' : 'Regla desactivada'); render(); }
  else if (t.dataset.tpipeAuto) { const defs = ticketPipelineDefs(); const p = defs[state.tpipeEdit]; if (!p) return; p.automation = { ...(p.automation || {}) }; p.automation[t.dataset.stage] = { ...(p.automation[t.dataset.stage] || {}), [t.dataset.tpipeAuto]: t.checked }; saveTicketPipelineDefs(defs); toast('Automatización guardada'); render(); }
  else if (t.dataset.objsetting) {
    const s = objSetting(t.dataset.type);
    s[t.dataset.objsetting] = t.type === 'checkbox' ? t.checked : t.value;
    save(`crm:settings:obj-${t.dataset.type}`, s);
    toast('Ajuste guardado');
    if (t.type === 'checkbox' || t.type === 'radio') render();
    // Turning the companies rule on: the person chooses whether it also runs over the existing contacts.
    if (t.dataset.objsetting === 'autoCreate' && t.checked) companyAutoModal();
  }
  else if (t.hasAttribute('data-props-object')) { state.propsObject = t.value; state.propsGroup = ''; state.propsKind = ''; state.propsPage = 1; state.propsSel = new Set(); render(); }
  else if (t.hasAttribute('data-props-group')) { state.propsGroup = t.value; render(); }
  else if (t.hasAttribute('data-rv-check-all')) { root.querySelectorAll('[data-rv-check]').forEach((c) => { if (t.checked) state.rvSel.add(c.dataset.rvCheck); else state.rvSel.delete(c.dataset.rvCheck); }); render(); }
  else if (t.hasAttribute('data-rv-check')) { if (t.checked) state.rvSel.add(t.dataset.rvCheck); else state.rvSel.delete(t.dataset.rvCheck); render(); }
  else if (t.hasAttribute('data-props-check-all')) { root.querySelectorAll('[data-props-check]').forEach((c) => { if (t.checked) state.propsSel.add(c.dataset.propsCheck); else state.propsSel.delete(c.dataset.propsCheck); }); render(); }
  else if (t.hasAttribute('data-props-check')) { if (t.checked) state.propsSel.add(t.dataset.propsCheck); else state.propsSel.delete(t.dataset.propsCheck); render(); }
  else if (t.id === 'prop-kind') { document.getElementById('prop-options-field').hidden = t.value !== 'enum'; document.getElementById('prop-max-field').hidden = !['text', 'textarea'].includes(t.value); }
  else if (t.id === 'pf-theme') { setTheme(t.value); }
  else if (t.id === 'pf-region') { const s = REGIONS[t.value]; document.getElementById('pf-sample').textContent = `Formato: ${s[0]}, ${s[1]}, ${s[2]} y ${s[3]}`; }
  else if (t.id === 'avatar-file') {
    const f = t.files && t.files[0];
    if (!f) return;
    if (f.size > 1.5 * 1024 * 1024) { toast('La imagen debe pesar menos de 1,5 MB'); return; }
    const reader = new FileReader();
    // Circular crop first (drag + zoom), then the upload to Storage (or the local copy) and the registry.
    reader.onload = () => { openAvatarCropper(String(reader.result), { onSave: (out) => applyAvatar(out) }); };
    reader.readAsDataURL(f);
    t.value = '';
  }
});
root.addEventListener('input', (e) => {
  if (e.target.id === 'props-q') { state.propsQuery = e.target.value; render(); }
  if (e.target.id === 'users-q') { state.uq = e.target.value; state.uPage = 1; render(); const q = document.getElementById('users-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  if (e.target.id === 'teams-q') { state.tq = e.target.value; render(); const q = document.getElementById('teams-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  if (e.target.id === 'rv-q') { state.rvQuery = e.target.value; render(); const q = document.getElementById('rv-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  if (e.target.id === 'pipe-q') { state.pipeQuery = e.target.value; render(); const q = document.getElementById('pipe-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  if (e.target.id === 'snav-q') {
    const q = e.target.value.trim().toLowerCase();
    root.querySelectorAll('.snav__item').forEach((a) => { a.hidden = Boolean(q) && !a.dataset.name.includes(q); });
    root.querySelectorAll('.snav__parent').forEach((p) => {
      const anyChild = [...p.querySelectorAll('.snav__item--child')].some((a) => !a.hidden);
      p.classList.toggle('is-open', q ? anyChild : state.open.has(p.dataset.parent));
      p.hidden = Boolean(q) && !anyChild && p.querySelector('.snav__item--parent').hidden;
    });
    root.querySelectorAll('[data-group]').forEach((g) => { g.hidden = Boolean(q) && [...g.querySelectorAll('.snav__item')].every((a) => a.hidden); });
  }
});
root.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]') || e.target === document.getElementById('s-modal')) { closeModal(); return; }
  const np = e.target.closest('[data-action="notif-permission"]');
  if (np) { np.disabled = true; requestNotificationPermission().then((p) => { toast(p === 'granted' ? 'Notificaciones del navegador permitidas' : p === 'denied' ? 'El navegador bloqueó las notificaciones' : 'Permiso pendiente'); render(); }); return; }
  const tp = e.target.closest('[data-toggle-parent]');
  if (tp) { const id = tp.dataset.toggleParent; if (state.open.has(id)) state.open.delete(id); else state.open.add(id); render(); return; }
  const gt = e.target.closest('[data-general-tab]');
  if (gt) { state.generalTab = gt.dataset.generalTab; render(); return; }
  const gl = e.target.closest('[data-general]');
  if (gl) state.generalTab = gl.dataset.general;
  const cp = e.target.closest('[data-copy]');
  if (cp) { navigator.clipboard?.writeText(cp.dataset.copy); toast('Copiado'); return; }
  const tab = e.target.closest('[data-objects-tab]');
  if (tab) { state.objectsTab = tab.dataset.objectsTab; state.pipeEdit = null; state.tpipeEdit = null; render(); return; }
  const ptab = e.target.closest('[data-pipe-tab]');
  if (ptab) { state.pipeTab = ptab.dataset.pipeTab; render(); return; }
  const tptab = e.target.closest('[data-tpipe-tab]');
  if (tptab) { state.tpipeTab = tptab.dataset.tpipeTab; render(); return; }
  // conditional property logic editor
  const le = e.target.closest('[data-logic-edit]');
  if (le) {
    if (le.dataset.logicLifecycle !== undefined) { const def = collectLifecycle(lifecycleDef()); saveLifecycleDef(def); openLogic(le.dataset.logicEdit, true, state.objectsObject); }
    else { const defs = dealPipelineDefs(); collectPipeline(defs[state.pipeEdit]); saveDealPipelineDefs(defs); openLogic(le.dataset.logicEdit); }
    render(); return;
  }
  if (state.logicEdit) {
    const L = state.logicEdit;
    const d = L.draft;
    const t = e.target;
    const hit = (sel) => t.closest(sel);
    if (hit('[data-logic-close]')) { state.logicEdit = null; render(); return; }
    if (hit('[data-logic-save]')) {
      const { p, persist } = logicTarget();
      p.logic = { ...(p.logic || {}), [L.stage]: d };
      p.required = { ...(p.required || {}), [L.stage]: d.props.filter((x) => x.required).map((x) => x.name) };
      persist('Lógica de propiedad guardada');
      state.logicEdit = null; render(); return;
    }
    if (hit('[data-logic-group-add]')) { const { p } = logicTarget(); d.groups.push({ conditions: [{ prop: stageProp(p), op: 'es igual a', value: stageValue(p, L.stage) }] }); render(); return; }
    const gc = hit('[data-logic-group-copy]'); if (gc) { d.groups.splice(Number(gc.dataset.logicGroupCopy) + 1, 0, JSON.parse(JSON.stringify(d.groups[Number(gc.dataset.logicGroupCopy)]))); render(); return; }
    const gr = hit('[data-logic-group-rm]'); if (gr) { if (d.groups.length > 1) d.groups.splice(Number(gr.dataset.logicGroupRm), 1); render(); return; }
    const cr = hit('[data-logic-cond-rm]'); if (cr) { const [gi, ci] = cr.dataset.logicCondRm.split(':').map(Number); d.groups[gi].conditions.splice(ci, 1); render(); return; }
    const ca = hit('[data-logic-cond-add]'); if (ca) { const { p } = logicTarget(); L.adding = { gi: Number(ca.dataset.logicCondAdd), prop: stageProp(p), op: 'es igual a', value: stageValue(p, L.stage) }; render(); return; }
    if (hit('[data-logic-cond-cancel]')) { L.adding = null; render(); return; }
    const cap = hit('[data-logic-cond-apply]'); if (cap) { const box = root.querySelector('.lcond--edit'); const v = box.querySelector('[data-cond-value]'); d.groups[Number(cap.dataset.logicCondApply)].conditions.push({ prop: box.querySelector('[data-cond-prop]').value, op: box.querySelector('[data-cond-op]').value, value: v ? v.value : '' }); L.adding = null; render(); return; }
    if (hit('[data-logic-prop-add]')) { L.addingProp = true; render(); return; }
    if (hit('[data-logic-prop-cancel]')) { L.addingProp = false; render(); return; }
    if (hit('[data-logic-prop-apply]')) { const pick = root.querySelector('[data-prop-pick]'); if (pick && pick.value) d.props.push({ name: pick.value, required: root.querySelector('[data-prop-pick-req]').checked }); L.addingProp = false; render(); return; }
    const pr = hit('[data-logic-prop-rm]'); if (pr) { d.props.splice(Number(pr.dataset.logicPropRm), 1); render(); return; }
  }
  // lifecycle stages (Etapa del ciclo de vida)
  const lcs = e.target.closest('[data-lc-sub]');
  if (lcs) { const def = collectLifecycle(lifecycleDef()); saveLifecycleDef(def); state.lcSub = lcs.dataset.lcSub; render(); return; }
  const lcc = e.target.closest('[data-lc-color]');
  if (lcc) { const def = collectLifecycle(lifecycleDef()); def.color = lcc.dataset.lcColor; saveLifecycleDef(def); render(); toast('Colores de las etapas guardados'); return; }
  const lcrm = e.target.closest('[data-lc-rm]');
  if (lcrm && !lcrm.disabled) { const def = collectLifecycle(lifecycleDef()); const st = def.stages.find((s) => s[0] === lcrm.dataset.lcRm); if (!st || !window.confirm(`¿Eliminar la etapa "${st[1]}"?`)) return; def.stages = def.stages.filter((s) => s[0] !== st[0]); saveLifecycleDef(def); render(); toast('Etapa eliminada'); return; }
  // record views (Personalización de registros)
  const rvs = e.target.closest('[data-rv-sort]');
  if (rvs) { const k = rvs.dataset.rvSort; state.rvSort = { key: k, dir: state.rvSort.key === k ? -state.rvSort.dir : 1 }; render(); return; }
  const rvAct = e.target.closest('[data-rv-rename], [data-rv-teams], [data-rv-clone], [data-rv-rm], [data-rv-reset]');
  if (rvAct) {
    closeMenus();
    const type = state.objectsObject;
    const list = recordViews(type);
    const d = rvAct.dataset;
    const stamp = (v) => { v.updated = new Date().toISOString(); v.by = 'Fernando Lovera Colin'; };
    if (d.rvReset !== undefined) { if (window.confirm('¿Restablecer la vista predeterminada a su diseño original?')) { if (viewsKind() === 'preview') resetPreview(type); else resetLayout(type); render(); toast('Vista predeterminada restablecida'); } return; }
    const v = list[Number(d.rvRename ?? d.rvTeams ?? d.rvClone ?? d.rvRm)];
    if (!v) return;
    if (d.rvRename !== undefined) promptModal('Cambiar nombre de la vista', [['name', 'Nombre de la vista', 'text', v.name]], 'Guardar', (f) => { const name = f.name.trim(); if (!name || name === v.name) return; if (list.some((o) => o !== v && o.name.toLowerCase() === name.toLowerCase())) { toast('Ya existe una vista con ese nombre'); return; } state.rvSel.delete(v.name); renameRecordView(type, viewsKind(), v.name, name); v.name = name; stamp(v); saveRecordViews(type, list); toast('Nombre guardado'); });
    else if (d.rvTeams !== undefined) {
      openModal(`Asignar equipos: ${esc(v.name)}`, `<p class="muted">Los usuarios de estos equipos verán esta vista al abrir un ${OBJ_META[type].s.toLowerCase()}.</p><ul class="acc__list" id="rvt-list">${teams().map((t) => `<li><label><input type="checkbox" value="${esc(t.name)}" ${v.teams.includes(t.name) ? 'checked' : ''} /><span class="acc__ico" aria-hidden="true">${ACT_ICONS.users}</span><span>${esc(t.name)}</span></label></li>`).join('')}</ul>`, `<button class="btn btn--primary" type="button" id="rvt-save">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
      document.getElementById('rvt-save').onclick = () => { v.teams = [...document.querySelectorAll('#rvt-list input:checked')].map((i) => i.value); stamp(v); saveRecordViews(type, list); closeModal(); render(); toast('Equipos asignados'); };
    } else if (d.rvClone !== undefined) { const copy = { ...v, name: `${v.name} (copia)`, teams: [] }; stamp(copy); list.push(copy); saveRecordViews(type, list); render(); toast(`Vista "${copy.name}" creada`); }
    else if (d.rvRm !== undefined) { if (window.confirm(`¿Eliminar la vista "${v.name}"?`)) { list.splice(list.indexOf(v), 1); state.rvSel.delete(v.name); saveRecordViews(type, list); if (viewsKind() === 'preview') savePreview(type, v.name, null); else deleteViewLayout(type, v.name); render(); toast('Vista eliminada'); } }
    return;
  }
  const psub = e.target.closest('[data-pipe-sub]');
  if (psub) { const defs = dealPipelineDefs(); collectPipeline(defs[state.pipeEdit]); saveDealPipelineDefs(defs); state.pipeSub = psub.dataset.pipeSub; render(); return; }
  const tpsub = e.target.closest('[data-tpipe-sub]');
  if (tpsub) { const defs = ticketPipelineDefs(); const p = collectTicketPipeline(defs[state.tpipeEdit]); if (p && ticketPipelineHasBoth(p.stages)) saveTicketPipelineDefs(defs); state.tpipeSub = tpsub.dataset.tpipeSub; render(); return; }
  const pcolor = e.target.closest('[data-stage-color]');
  if (pcolor) { const s = objSetting('deals'); s.stageColor = pcolor.dataset.stageColor; save('crm:settings:obj-deals', s); render(); toast('Colores del pipeline guardados'); return; }
  const tpedit = e.target.closest('[data-tpipe-edit]');
  if (tpedit) { closeMenus(); state.tpipeEdit = Number(tpedit.dataset.tpipeEdit); render(); return; }
  const tpclone = e.target.closest('[data-tpipe-clone]');
  if (tpclone) { closeMenus(); const defs = ticketPipelineDefs(); if (state.tpipeEdit !== null) collectTicketPipeline(defs[state.tpipeEdit]); const src = defs[Number(tpclone.dataset.tpipeClone)]; const copy = newTicketPipelineDef(`${src.name} (copia)`, src.stages); defs.push(copy); saveTicketPipelineDefs(defs); state.tpipeEdit = defs.length - 1; render(); toast(`Pipeline "${copy.name}" creado`); return; }
  const tsmove = e.target.closest('[data-tstage-move]');
  if (tsmove) { const defs = ticketPipelineDefs(); const p = collectTicketPipeline(defs[state.tpipeEdit]); const i = Number(tsmove.dataset.i); const j = i + Number(tsmove.dataset.tstageMove); if (p && j >= 0 && j < p.stages.length) { [p.stages[i], p.stages[j]] = [p.stages[j], p.stages[i]]; saveTicketPipelineDefs(defs); render(); } return; }
  const tsrm = e.target.closest('[data-tstage-rm]');
  if (tsrm) {
    const defs = ticketPipelineDefs(); const p = collectTicketPipeline(defs[state.tpipeEdit]); const k = tsrm.dataset.tstageRm;
    if (!p) return;
    if (ALL.tickets().some((t) => t.pipeline === p.name && t.status === k)) { toast('Ese estado tiene tickets: muévelos a otro estado antes de eliminarlo'); return; }
    const rest = p.stages.filter((s) => s[0] !== k);
    if (!ticketPipelineHasBoth(rest)) { toast('El pipeline necesita al menos un estado abierto y uno cerrado'); return; }
    p.stages = rest; saveTicketPipelineDefs(defs); render(); toast('Estado eliminado'); return;
  }
  const pedit = e.target.closest('[data-pipe-edit]');
  if (pedit) { closeMenus(); state.pipeEdit = Number(pedit.dataset.pipeEdit); render(); return; }
  const pmove = e.target.closest('[data-pipe-move]');
  if (pmove) { closeMenus(); const defs = dealPipelineDefs(); const i = Number(pmove.dataset.i); const j = i + Number(pmove.dataset.pipeMove); if (j >= 0 && j < defs.length) { [defs[i], defs[j]] = [defs[j], defs[i]]; persistPipelines(defs, 'Orden de pipelines guardado'); render(); } return; }
  const pdef = e.target.closest('[data-pipe-default]');
  if (pdef) { closeMenus(); const defs = dealPipelineDefs(); const i = Number(pdef.dataset.pipeDefault); if (state.pipeEdit === i) collectPipeline(defs[i]); const [p] = defs.splice(i, 1); defs.unshift(p); if (state.pipeEdit !== null) state.pipeEdit = 0; persistPipelines(defs, `"${p.name}" es ahora el pipeline predeterminado`); render(); return; }
  const pdesc = e.target.closest('[data-pipe-desc]');
  if (pdesc) { const defs = dealPipelineDefs(); const p = defs[Number(pdesc.dataset.pipeDesc)]; promptModal(`Descripción de "${p.name}"`, [['desc', 'Descripción del pipeline', 'text', p.desc || '']], 'Guardar', (d) => { p.desc = d.desc.trim(); persistPipelines(defs, 'Descripción guardada'); }); return; }
  const pacc = e.target.closest('[data-pipe-access]');
  if (pacc) {
    closeMenus();
    openAccessDrawer(Number(pacc.dataset.pipeAccess));
    return;
  }
  const pclone = e.target.closest('[data-pipe-clone]');
  if (pclone) { closeMenus(); const defs = dealPipelineDefs(); const src = defs[Number(pclone.dataset.pipeClone)]; const copy = newPipelineDef(`${src.name} (copia)`, src.stages); copy.desc = src.desc; defs.push(copy); persistPipelines(defs, `Pipeline "${copy.name}" creado`); state.pipeEdit = defs.length - 1; render(); return; }
  const prm = e.target.closest('[data-pipe-rm]');
  if (prm) {
    closeMenus();
    const defs = dealPipelineDefs(); const i = Number(prm.dataset.pipeRm); const p = defs[i];
    const n = ALL.deals().filter((d) => d.pipeline === p.name).length;
    if (n) { toast(`"${p.name}" tiene ${n} negocios: muévelos a otro pipeline antes de eliminarlo`); return; }
    if (!window.confirm(`¿Eliminar el pipeline "${p.name}"?`)) return;
    defs.splice(i, 1); persistPipelines(defs, `Pipeline "${p.name}" eliminado`); render(); return;
  }
  const smove = e.target.closest('[data-stage-move]');
  if (smove) { const defs = dealPipelineDefs(); const p = collectPipeline(defs[state.pipeEdit]); const i = Number(smove.dataset.i); const j = i + Number(smove.dataset.stageMove); if (j >= 0 && j < p.stages.length) { [p.stages[i], p.stages[j]] = [p.stages[j], p.stages[i]]; persistPipelines(defs); render(); } return; }
  const srm = e.target.closest('[data-stage-rm]');
  // manual de negocios: una etapa solo se elimina si ningún negocio la usa (como ya hacen los estados de tickets)
  if (srm) { const defs = dealPipelineDefs(); const p = collectPipeline(defs[state.pipeEdit]); if (ALL.deals().some((d) => d.pipeline === p.name && d.stage === srm.dataset.stageRm)) { toast('Esa etapa tiene negocios: muévelos a otra etapa antes de eliminarla'); return; } p.stages = p.stages.filter((s) => s[0] !== srm.dataset.stageRm); persistPipelines(defs, 'Etapa eliminada'); render(); return; }
  const ut = e.target.closest('[data-user-toggle]');
  if (ut) { closeMenus(); const us = userRows(); const u = us[Number(ut.dataset.userToggle)]; u.status = u.status === 'Activo' ? 'Desactivado' : 'Activo'; saveUsers(us); render(); toast(`Usuario ${u.status.toLowerCase()}`); return; }
  // users & teams tabs
  const utb = e.target.closest('[data-utab]');
  if (utb) { state.utab = utb.dataset.utab; render(); return; }
  // users: view tabs, quick-filter chips («×», «+ Agregar filtro rápido») and the «Todas las vistas» dialog
  const uview = e.target.closest('[data-uview], [data-uview-open]');
  if (uview) { closeMenus(); applyUserView(uview.dataset.uview || uview.dataset.uviewOpen); if (uview.dataset.uviewOpen) closeModal(); render(); return; }
  const uvdel = e.target.closest('[data-uview-del]');
  if (uvdel) { saveUserViews(customUserViews().filter((v) => v.id !== uvdel.dataset.uviewDel)); if (state.uView === uvdel.dataset.uviewDel) applyUserView('active'); closeModal(); render(); toast('Vista eliminada'); return; }
  const uclear = e.target.closest('[data-uclear]');
  if (uclear) { state.uFilter[uclear.dataset.uclear] = ''; state.uPage = 1; render(); return; }
  const uchip = e.target.closest('[data-uchip-add]');
  if (uchip) { closeMenus(); state.uChips = [...(state.uChips || []), uchip.dataset.uchipAdd]; render(); return; }
  const uset = e.target.closest('[data-uset]');
  if (uset) { closeMenus(); state.uFilter[uset.dataset.uset] = uset.dataset.value; state.uPage = 1; render(); return; }
  const usrt = e.target.closest('[data-usort]');
  if (usrt) { const k = usrt.dataset.usort; state.uSort = { key: k, dir: state.uSort.key === k ? -state.uSort.dir : 1 }; render(); return; }
  const uact = e.target.closest('[data-uact]');
  if (uact) {
    closeMenus();
    const us = userRows(); const i = Number(uact.dataset.i); const u = us[i]; const a2 = uact.dataset.uact;
    if (a2 === 'edit') userDrawer(i);
    else if (a2 === 'perms') permsModal(i);
    else if (a2 === 'super') { u.role = u.role === 'Superadministrador' ? 'Administrador' : 'Superadministrador'; saveUsers(us); render(); toast(u.role === 'Superadministrador' ? `${u.name} ahora es superadministrador` : `${u.name} ya no es superadministrador`); }
    else if (a2 === 'rm') { if (window.confirm(`¿Eliminar al usuario ${u.name}? Sus registros pasarán a "Sin asignar".`)) { us.splice(i, 1); saveUsers(us); state.uSel.delete(u.email); render(); toast('Usuario eliminado'); } }
    return;
  }
  const sf = e.target.closest('[data-seatfilter]');
  if (sf) { state.uFilter.seat = state.uFilter.seat === sf.dataset.seatfilter ? '' : sf.dataset.seatfilter; render(); return; }
  const te = e.target.closest('[data-team-edit]');
  if (te) { closeMenus(); teamModal(Number(te.dataset.teamEdit)); return; }
  const tc = e.target.closest('[data-team-child]');
  if (tc) { closeMenus(); teamModal(null, teams()[Number(tc.dataset.teamChild)].name); return; }
  const pe2 = e.target.closest('[data-preset-edit]');
  if (pe2) { closeMenus(); presetModal(Number(pe2.dataset.presetEdit)); return; }
  const pc2 = e.target.closest('[data-preset-clone]');
  if (pc2) { closeMenus(); const list = presets(); const src = list[Number(pc2.dataset.presetClone)]; list.push({ ...src, id: `p${Date.now().toString(36)}`, name: `${src.name} (copia)`, teams: [], users: [], updated: new Date().toISOString(), by: 'Fernando Lovera Colin' }); savePresets(list); render(); toast('Ajuste clonado'); return; }
  const pr2 = e.target.closest('[data-preset-rm]');
  if (pr2) { closeMenus(); const list = presets(); const p = list[Number(pr2.dataset.presetRm)]; if (p && window.confirm(`¿Eliminar el ajuste "${p.name}"?`)) { list.splice(Number(pr2.dataset.presetRm), 1); savePresets(list); render(); toast('Ajuste eliminado'); } return; }
  const pl = e.target.closest('[data-props-object-link]');
  if (pl) { state.propsObject = pl.dataset.propsObjectLink; state.propsGroup = ''; state.propsQuery = ''; state.propsTab = 'list'; state.propsPage = 1; }
  const ptab2 = e.target.closest('[data-props-tab]');
  if (ptab2) { state.propsTab = ptab2.dataset.propsTab; render(); return; }
  const pset = e.target.closest('[data-props-set]');
  if (pset) { closeMenus(); const map = { group: 'propsGroup', kind: 'propsKind', user: 'propsUser', filter: 'propsFilter' }; state[map[pset.dataset.propsSet]] = pset.dataset.value; state.propsPage = 1; if (pset.hasAttribute('data-goto-list')) state.propsTab = 'list'; render(); return; }
  const psort = e.target.closest('[data-props-sort]');
  if (psort) { const k = psort.dataset.propsSort; state.propsSort = { key: k, dir: state.propsSort.key === k ? -state.propsSort.dir : 1 }; render(); return; }
  const parch = e.target.closest('[data-prop-archive], [data-prop-restore]');
  if (parch) {
    closeMenus();
    const k = parch.dataset.propArchive || parch.dataset.propRestore;
    const type = state.propsObject;
    const archive = Boolean(parch.dataset.propArchive);
    const apply = () => { const list = customProperties(type); const p = list.find((x) => x.key === k); if (p) { p.archived = archive; saveCustomProperties(type, list); } render(); toast(archive ? 'Propiedad archivada' : 'Propiedad restaurada'); };
    if (!archive) { apply(); return; }
    // manual de propiedades: las que están en uso en segmentos o workflows no se pueden quitar
    propertyDependencies(type, k).then((uses) => { if (uses.length) toast(propertyInUseMessage(type, k, uses)); else apply(); }, () => apply());
    return;
  }
  const pbtn = e.target.closest('[data-product-edit], [data-product-cancel], [data-product-rm]');
  if (pbtn) {
    if (pbtn.dataset.productEdit !== undefined) { state.prodEdit = pbtn.dataset.productEdit; render(); const i = root.querySelector('form[data-save="product"] input[name="name"]'); if (i) i.focus(); return; }
    if (pbtn.dataset.productCancel !== undefined) { state.prodEdit = null; render(); return; }
    const x = productById(pbtn.dataset.productRm);
    if (!x || !window.confirm(`¿Eliminar el producto «${x.name}»? Los negocios que ya lo tienen conservan sus elementos de pedido.`)) return;
    deleteProduct(x.id);
    if (state.prodEdit === x.id) state.prodEdit = null;
    toast('Producto eliminado');
    render();
    return;
  }
  const pgrm = e.target.closest('[data-propgroup-rm]');
  if (pgrm) { save(`crm:propgroups:${state.propsObject}`, propGroupsStore(state.propsObject).filter((g) => g !== pgrm.dataset.propgroupRm)); render(); toast('Grupo eliminado'); return; }
  const irm = e.target.closest('[data-invite-rm]');
  if (irm) { const email = irm.dataset.inviteRm; if (!window.confirm(`¿Revocar la invitación de ${email}? Ya no podrá crear cuenta.`)) return; revoke(email).then(() => { toast('Invitación revocada'); loadInvitations(true); }).catch((err) => toast(authMessage(err))); return; }
  const ire = e.target.closest('[data-invite-resend]');
  if (ire) { const email = ire.dataset.inviteResend; signInWithOtp(email).then(() => toast(`Enlace enviado a ${email}`)).catch((err) => toast(authMessage(err))); return; }
  const rm = e.target.closest('[data-team-rm], [data-label-rm], [data-app-rm], [data-hook-rm], [data-pipeline-rm], [data-ticketpipe-rm], [data-recordview-rm]');
  if (rm) {
    const d = rm.dataset;
    if (d.pipelineRm !== undefined) { const list = dealPipelines(); const [p] = list.splice(Number(d.pipelineRm), 1); saveDealPipelines(list); toast(`Pipeline "${p}" eliminado`); }
    else if (d.ticketpipeRm !== undefined) { const list = ticketPipelines(); const [p] = list.splice(Number(d.ticketpipeRm), 1); saveTicketPipelines(list); toast(`Pipeline "${p}" eliminado`); }
    else if (d.recordviewRm !== undefined) { const list = recordViews(d.type); list.splice(Number(d.recordviewRm), 1); saveRecordViews(d.type, list); toast('Vista eliminada'); }
    else if (d.teamRm !== undefined) { const ts = teams(); const [t] = ts.splice(Number(d.teamRm), 1); save('crm:teams', ts); toast(`Equipo "${t.name}" eliminado`); }
    else if (d.labelRm !== undefined) { const labels = assocLabels(); labels.splice(Number(d.labelRm), 1); save(ASSOC_LABELS_KEY, labels); toast('Etiqueta quitada'); }
    else if (d.appRm !== undefined) { const apps = load('crm:privateapps', []); apps.splice(Number(d.appRm), 1); save('crm:privateapps', apps); toast('Aplicación eliminada'); }
    else { const hooks = load('crm:webhooks', []); hooks.splice(Number(d.hookRm), 1); save('crm:webhooks', hooks); toast('Suscripción eliminada'); }
    render();
    return;
  }
  const po = e.target.closest('[data-prop-open]');
  if (po) { closeMenus(); if (openPropertyEditor(state.propsObject, po.dataset.propOpen)) render(); return; }
  const ov = e.target.closest('[data-opt-view]');
  if (ov && state.propDraft) { state.propDraft.view = ov.dataset.optView; render(); return; }
  const om = e.target.closest('[data-opt-move]');
  if (om && state.propDraft) {
    // Subir / Bajar: swap with the neighbour of the same tab (active or archived), skipping the other tab's options.
    const o = state.propDraft.options; const i = Number(om.dataset.i); const dir = Number(om.dataset.optMove);
    const tab = o.map((x, idx) => ({ x, idx })).filter(({ x }) => Boolean(x.hidden) === Boolean(o[i] && o[i].hidden));
    const pos = tab.findIndex((t) => t.idx === i); const target = tab[pos + dir];
    if (pos >= 0 && target) { const [x] = o.splice(i, 1); o.splice(target.idx, 0, x); render(); }
    return;
  }
  const oa = e.target.closest('[data-opt-archive], [data-opt-restore], [data-opt-remove]');
  if (oa && state.propDraft) { const o = state.propDraft.options; const ds = oa.dataset; if (ds.optRemove !== undefined) o.splice(Number(ds.optRemove), 1); else { const x = o[Number(ds.optArchive ?? ds.optRestore)]; if (x) x.hidden = ds.optArchive !== undefined; } render(); return; }
  const pe = e.target.closest('[data-prop-edit]');
  if (pe) { const p = customProperties(state.propsObject).find((x) => x.key === pe.dataset.propEdit); openModal('Editar propiedad', propertyForm(state.propsObject, p), `<button class="btn btn--primary" type="button" id="prop-save">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`); enhanceKindSelects(document.getElementById('prop-form')); document.getElementById('prop-save').onclick = () => saveProperty(state.propsObject, p.key); return; }
  const pr = e.target.closest('[data-prop-rm]');
  if (pr) {
    closeMenus();
    const type = state.propsObject;
    const k = pr.dataset.propRm;
    // manual de propiedades: no se elimina la que está en uso en registros, segmentos o workflows
    const withValue = (ALL[type] ? ALL[type]() : []).filter((r) => r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '').length;
    propertyDependencies(type, k).then((uses) => uses, () => []).then((uses) => {
      const all = [...(withValue ? [`${withValue} registro${withValue > 1 ? 's' : ''} con valor`] : []), ...uses];
      if (all.length) { toast(propertyInUseMessage(type, k, all, 'eliminar', uses.length ? 'Quítala de ahí primero.' : 'Archívala para conservar esos valores.')); return; }
      if (window.confirm('¿Eliminar esta propiedad personalizada?')) { saveCustomProperties(type, customProperties(type).filter((x) => x.key !== k)); render(); toast('Propiedad eliminada'); }
    });
    return;
  }
  const pv = e.target.closest('[data-prop-view]');
  if (pv) { const p = propertyList(state.propsObject).find((x) => x.key === pv.dataset.propView); openModal(p.label, `<dl class="props"><div class="props__row"><dt>Nombre interno</dt><dd>${esc(p.key)}</dd></div><div class="props__row"><dt>Tipo</dt><dd>${esc(KINDS[p.kind] || p.kind)}</dd></div><div class="props__row"><dt>Grupo</dt><dd>${esc(p.group)}</dd></div>${p.options ? `<div class="props__row"><dt>Opciones</dt><dd>${p.options.map(esc).join(', ')}</dd></div>` : ''}<div class="props__row"><dt>Usada en</dt><dd>${ALL[state.propsObject]().filter((r) => r[p.key] !== undefined && r[p.key] !== '').length} registros</dd></div></dl>`, `<button class="btn btn--ghost" type="button" data-close>Cerrar</button>`); return; }
  const act = e.target.closest('[data-act]');
  if (!act) return;
  const a = act.dataset.act;
  closeMenus();
  if (a === 'prop-back') { state.propEdit = null; state.propDraft = null; render(); return; }
  if (a === 'opt-add') { if (state.propDraft) { state.propDraft.options.push({ value: '', label: '', hidden: false, isNew: true }); state.propDraft.view = 'active'; state.propDraft.query = ''; state.propDraft.focusNew = true; render(); } return; }
  if (a === 'tpipe-back') { state.tpipeEdit = null; render(); }
  else if (a === 'tstage-add') {
    const defs = ticketPipelineDefs(); const p = collectTicketPipeline(defs[state.tpipeEdit]);
    if (!p) return;
    promptModal('Agregar estado', [['label', 'Nombre del estado'], ['type', 'Tipo', 'select', ['Abierto', 'Cerrado']]], 'Agregar', (d) => {
      const label = (d.label || '').trim();
      if (!label) return;
      const closed = d.type === 'Cerrado';
      const stage = [ticketStatusKey(p, label), label, closed ? 'closed' : 'open'];
      const firstClosed = p.stages.findIndex((s) => s[2] === 'closed');
      if (closed || firstClosed < 0) p.stages.push(stage); else p.stages.splice(firstClosed, 0, stage); // open statuses go before the closed ones
      saveTicketPipelineDefs(defs);
      toast(`Estado "${label}" agregado`);
    });
  }
  else if (a === 'tpipe-rename') {
    const defs = ticketPipelineDefs(); const p = defs[state.tpipeEdit];
    if (!p) return;
    promptModal('Cambiar nombre del pipeline', [['name', 'Nombre', 'text', p.name]], 'Guardar', (d) => {
      const name = (d.name || '').trim();
      if (!name || name === p.name) return;
      if (defs.some((x) => x !== p && x.name.toLowerCase() === name.toLowerCase())) { toast('Ya existe un pipeline con ese nombre'); return; }
      const old = p.name; p.name = name; saveTicketPipelineDefs(defs);
      ALL.tickets().filter((t) => t.pipeline === old).forEach((t) => setField('tickets', t.id, 'pipeline', name)); // the tickets follow their pipeline
      toast(`Pipeline renombrado a "${name}"`);
    });
  }
  else if (a === 'pipe-back') { state.pipeEdit = null; state.pipeSub = 'configure'; render(); }
  else if (a === 'pipe-desc') { const defs = dealPipelineDefs(); const p = collectPipeline(defs[state.pipeEdit]); promptModal('Descripción del pipeline', [['desc', 'Descripción', 'text', p.desc || '']], 'Guardar', (d) => { p.desc = d.desc.trim(); persistPipelines(defs, 'Descripción guardada'); }); }
  else if (a === 'pipe-rename') { const defs = dealPipelineDefs(); const p = collectPipeline(defs[state.pipeEdit]); promptModal('Cambiar nombre del pipeline', [['name', 'Nombre', 'text', p.name]], 'Guardar', (d) => { const name = d.name.trim(); if (!name || defs.some((x) => x !== p && x.name.toLowerCase() === name.toLowerCase())) { toast('Ese nombre no está disponible'); return; } const old = p.name; p.name = name; ALL.deals().filter((x) => x.pipeline === old).forEach((x) => setField('deals', x.id, 'pipeline', name)); persistPipelines(defs, 'Nombre guardado'); }); }
  else if (a === 'board-header') {
    const defs = dealPipelineDefs(); const p = defs[state.pipeEdit]; const b = { count: true, sum: true, weighted: false, ...(p.board || {}) };
    openModal('Encabezado/pie de página del tablero', `<p class="muted">Qué se muestra en cada etapa del tablero de «${esc(p.name)}» para todos los usuarios.</p><form id="bh-form">${[['count', 'Número de negocios'], ['sum', 'Importe total de la etapa'], ['weighted', 'Importe ponderado por probabilidad']].map(([k, l]) => `<label class="ocheck"><input type="checkbox" name="${k}" ${b[k] ? 'checked' : ''} /><span><strong>${l}</strong></span></label>`).join('')}</form>`, `<button class="btn btn--primary" type="button" id="bh-save">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
    document.getElementById('bh-save').onclick = () => { const f = document.getElementById('bh-form'); p.board = { count: f.elements.count.checked, sum: f.elements.sum.checked, weighted: f.elements.weighted.checked }; persistPipelines(defs, 'Encabezado del tablero guardado'); closeModal(); };
  }
  else if (a === 'lc-banner-close') { state.lcBannerHidden = true; render(); }
  else if (a === 'lc-desc') { const def = collectLifecycle(lifecycleDef()); promptModal('Descripción del pipeline', [['desc', 'Descripción', 'text', def.desc || '']], 'Guardar', (d) => { def.desc = d.desc.trim(); saveLifecycleDef(def); toast('Descripción guardada'); }); }
  else if (a === 'lc-stage-add') {
    const def = collectLifecycle(lifecycleDef());
    const n = def.stages.length + 1;
    const id = `stage${Date.now().toString(36)}`;
    const i = def.stages.findIndex((s) => s[0] === 'other');
    def.stages.splice(i < 0 ? def.stages.length : i, 0, [id, `Etapa ${n}`, '', true]);
    saveLifecycleDef(def); render();
    const inp = root.querySelector(`[data-lc-label="${id}"]`); if (inp) { inp.focus(); inp.select(); }
    toast('Etapa añadida: cámbiale el nombre y guarda');
  }
  else if (a === 'lc-reset') { if (window.confirm('¿Restablecer las etapas del ciclo de vida a las predeterminadas? Se perderán los nombres, reglas y automatizaciones.')) { localStorage.removeItem('crm:lifecycle'); render(); toast('Etapas restablecidas'); } }
  else if (a === 'lc-required') {
    const def = lifecycleDef(); const k = act.dataset.stage; const cur = (def.required && def.required[k]) || [];
    const opts = ['Propietario', 'Correo', 'Número de teléfono', 'Empresa', 'Estado del lead', 'Fuente original', 'País/región', 'Sector', 'Nombre de dominio'];
    openModal(`Propiedades obligatorias: ${esc(labelOfStage(def, k))}`, `<form id="rq-form" class="ocardgrid ocardgrid--modal">${opts.map((o) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="k" value="${esc(o)}" ${cur.includes(o) ? 'checked' : ''} /><span>${o}</span></label>`).join('')}</form>`, `<button class="btn btn--primary" type="button" id="rq-save">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
    document.getElementById('rq-save').onclick = () => { def.required = { ...(def.required || {}), [k]: [...document.querySelectorAll('#rq-form input:checked')].map((i) => i.value) }; saveLifecycleDef(def); toast('Propiedades obligatorias guardadas'); closeModal(); render(); };
  }
  else if (a === 'tpipe-required') {
    const defs = ticketPipelineDefs(); const p = defs[state.tpipeEdit]; const k = act.dataset.stage; const cur = (p && p.required && p.required[k]) || [];
    if (!p) return;
    const opts = TICKET_REQUIRED_PROPS.map(([, l]) => l);
    openModal(`Propiedades obligatorias: ${esc(labelOfStage(p, k))}`, `<form id="rq-form" class="ocardgrid ocardgrid--modal">${opts.map((o) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="k" value="${esc(o)}" ${cur.includes(o) ? 'checked' : ''} /><span>${o}</span></label>`).join('')}</form>`, `<button class="btn btn--primary" type="button" id="rq-save">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
    document.getElementById('rq-save').onclick = () => { p.required = { ...(p.required || {}), [k]: [...document.querySelectorAll('#rq-form input:checked')].map((i) => i.value) }; saveTicketPipelineDefs(defs); toast('Propiedades obligatorias guardadas'); closeModal(); render(); };
  }
  else if (a === 'pipe-required') {
    const defs = dealPipelineDefs(); const p = defs[state.pipeEdit]; const k = act.dataset.stage; const cur = (p.required && p.required[k]) || [];
    const opts = ['Importe', 'Fecha de cierre', 'Empresa asociada', 'Contacto asociado', 'Prioridad', 'Tipo de negocio', 'Propietario del negocio', 'Siguiente paso', 'Motivo del cierre perdido', 'Motivo del cierre ganado'];
    openModal(`Propiedades obligatorias: ${esc(labelOfStage(p, k))}`, `<form id="rq-form" class="ocardgrid ocardgrid--modal">${opts.map((o) => `<label class="ocheck ocheck--sm"><input type="checkbox" name="k" value="${esc(o)}" ${cur.includes(o) ? 'checked' : ''} /><span>${o}</span></label>`).join('')}</form>`, `<button class="btn btn--primary" type="button" id="rq-save">Guardar</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`);
    document.getElementById('rq-save').onclick = () => { p.required = { ...(p.required || {}), [k]: [...document.querySelectorAll('#rq-form input:checked')].map((i) => i.value) }; persistPipelines(defs, 'Propiedades obligatorias guardadas'); closeModal(); render(); };
  }
  else if (a === 'stage-add') {
    const defs = dealPipelineDefs(); const p = collectPipeline(defs[state.pipeEdit]);
    const key = `stage_${Date.now().toString(36)}`;
    const i = p.stages.findIndex((s) => s[0] === 'won');
    p.stages.splice(i < 0 ? p.stages.length : i, 0, [key, `Etapa ${p.stages.length + 1}`, 50]);
    persistPipelines(defs, 'Etapa añadida: cámbiale el nombre'); render();
    const inp = root.querySelector(`[data-stage-label="${key}"]`); if (inp) { inp.focus(); inp.select(); }
  }
  else if (a === 'clone-pipeline') openPipelinePanel('clone');
  else if (a === 'snav-toggle') { state.navCollapsed = !state.navCollapsed; save(SNAV_KEY, state.navCollapsed); render(); }
  else if (a === 'ix-columns') openIndexPicker('columns', act.dataset.type);
  else if (a === 'ix-filters') openIndexPicker('filters', act.dataset.type);
  else if (a === 'ix-board') openIndexPicker('board', act.dataset.type);
  else if (a === 'reset-boardcard') { save(`crm:${act.dataset.type}:boardcard`, []); render(); toast('Tarjetas del tablero restablecidas'); }
  else if (a === 'new-recordview') promptModal('Crear vista de equipo', [['name', 'Nombre de la vista'], ['teams', 'Asignar al equipo', 'select', teams().map((t) => t.name)]], 'Crear', (d) => { const type = act.dataset.type; const list = recordViews(type); const name = d.name.trim(); if (!name) return; if (list.some((v) => v.name.toLowerCase() === name.toLowerCase())) { toast('Ya existe una vista con ese nombre'); return; } list.push({ name, teams: d.teams ? [d.teams] : [], updated: new Date().toISOString(), by: 'Fernando Lovera Colin' }); saveRecordViews(type, list); toast(`Vista "${name}" creada`); location.href = `../layout/?type=${type}${viewsKind() === 'preview' ? '&preview=1' : ''}&view=${encodeURIComponent(name)}&from=settings`; });
  else if (a === 'rv-delete-sel') { const type = act.dataset.type; const list = recordViews(type).filter((v) => !state.rvSel.has(v.name)); saveRecordViews(type, list); state.rvSel = new Set(); render(); toast('Vistas eliminadas'); }
  else if (a === 'rv-clear-sel') { state.rvSel = new Set(); render(); }
  else if (a === 'customize-create') openCreateFormModal(act.dataset.type);
  else if (a === 'new-pipeline') openPipelinePanel('new');
  else if (a === 'avatar-pick') { const f = document.getElementById('avatar-file'); if (f) f.click(); }
  else if (a === 'avatar-rm') { removeAvatar({ user: authUser, keys: myAvatarKeys() }).then(() => { const p = profile(); delete p.avatar; save('crm:profile', p); render(); toast('Imagen de perfil quitada'); }); }
  else if (a === 'avatar-gravatar') {
    const email = (document.getElementById('pf-email') || {}).value || profile().email;
    if (!email) { toast('Escribe tu correo para buscar tu Gravatar.'); return; }
    gravatarUrl(email).then(async (url) => {
      if (!url) { toast('Este navegador no puede calcular la dirección de Gravatar.'); return; }
      if (!(await imageExists(url))) { toast(`No hay ningún Gravatar para ${email}.`); return; }
      await applyAvatar(url);
    });
  }
  else if (a === 'props-export' || a === 'props-export-sel') {
    const rows = propertyRows(state.propsObject).filter((p) => a === 'props-export' || state.propsSel.has(p.key));
    const csv = ['Nombre;Nombre interno;Tipo;Grupo;Creado por;Se usa en;Tasa de completación', ...rows.map((p) => [p.label, p.key, KINDS[p.kind] || p.kind, p.group, p.creator, p.used, `${p.rate}%`].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'))].join('\n');
    download(`propiedades-${state.propsObject}.csv`, csv);
    toast(`${rows.length} propiedades exportadas`);
  }
  else if (a === 'props-archive-sel') {
    // las que usan segmentos o workflows se quedan activas (manual de propiedades)
    const type = state.propsObject;
    Promise.all([...state.propsSel].map((k) => propertyDependencies(type, k).then((uses) => [k, uses], () => [k, []]))).then((checked) => {
      const blocked = checked.filter(([, uses]) => uses.length);
      const list = customProperties(type); let n = 0;
      list.forEach((p) => { if (state.propsSel.has(p.key) && !p.archived && !blocked.some(([k]) => k === p.key)) { p.archived = true; n += 1; } });
      saveCustomProperties(type, list); state.propsSel = new Set(); render();
      const done = n ? `${n} propiedad${n > 1 ? 'es' : ''} archivada${n > 1 ? 's' : ''}` : blocked.length ? '' : 'Solo se pueden archivar propiedades personalizadas';
      toast([done, ...blocked.map(([k, uses]) => propertyInUseMessage(type, k, uses))].filter(Boolean).join(' · '));
    });
  }
  else if (a === 'props-clear-sel') { state.propsSel = new Set(); render(); }
  else if (a === 'company-auto-apply') companyAutoModal();
  else if (a === 'excluded-domains') {
    const list = load(EXCLUDED_DOMAINS_KEY, DEFAULT_EXCLUDED_DOMAINS);
    openModal('Dominios excluidos de la asociación automática', `<p class="muted">Los contactos con estos dominios de correo no crean ni se asocian a una empresa automáticamente (hasta ${EXCLUDED_DOMAINS_MAX.toLocaleString('es-ES')} dominios). Los correos gratuitos se omiten siempre, estén o no en la lista. Si quitas un dominio, desactiva y vuelve a activar la opción para que se aplique.</p><ul class="chips-list" id="exd-list">${list.map((d, i) => `<li><span class="chip">${esc(d)} <button class="chip__x" type="button" data-exd-rm="${i}" aria-label="Quitar">×</button></span></li>`).join('')}</ul><form id="exd-form" class="sform sform--inline"><input class="cellpop__input cellpop__input--sm" name="d" placeholder="ejemplo.com" required /><button class="btn btn--primary" type="submit">Añadir</button></form>`, `<button class="btn btn--ghost" type="button" data-close>Cerrar</button>`);
    const saveList = (l) => { save(EXCLUDED_DOMAINS_KEY, l); closeModal(); render(); act.click(); };
    document.getElementById('exd-form').onsubmit = (ev) => { ev.preventDefault(); const d = siteDomain(ev.target.elements.d.value); if (!d) { toast('Escribe un dominio válido, por ejemplo ejemplo.com'); return; } if (list.length >= EXCLUDED_DOMAINS_MAX) { toast(`Máximo ${EXCLUDED_DOMAINS_MAX.toLocaleString('es-ES')} dominios excluidos`); return; } if (!list.includes(d)) list.push(d); saveList(list); toast('Dominio excluido'); };
    document.getElementById('exd-list').addEventListener('click', (ev) => { const b = ev.target.closest('[data-exd-rm]'); if (!b) return; list.splice(Number(b.dataset.exdRm), 1); saveList(list); toast('Dominio quitado'); });
  }
  else if (a === 'new-propgroup') promptModal('Crear grupo de propiedades', [['name', 'Nombre del grupo']], 'Crear', (d) => { const list = propGroupsStore(state.propsObject); const name = d.name.trim(); if (name && !list.includes(name)) list.push(name); save(`crm:propgroups:${state.propsObject}`, list); toast(`Grupo "${name}" creado`); });
  else if (a === 'new-prop') { openModal('Crear propiedad', propertyForm(state.propsObject), `<button class="btn btn--primary" type="button" id="prop-save">Crear</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`); enhanceKindSelects(document.getElementById('prop-form')); document.getElementById('prop-save').onclick = () => saveProperty(state.propsObject); }
  else if (a === 'invite-focus') { state.utab = 'invitations'; render(); document.querySelector('#invite-form [name="email"]')?.focus(); }
  else if (a === 'invites-reload') { loadInvitations(true); render(); }
  else if (a === 'new-user') userModal(null);
  else if (a === 'new-team') teamModal(null);
  else if (a === 'new-preset') presetModal(null);
  else if (a === 'users-clear') { state.uFilter = emptyUserFilter(); state.uq = ''; state.uPage = 1; render(); }
  else if (a === 'users-columns') userColumnsModal();
  else if (a === 'users-adv') userAdvancedFiltersModal();
  else if (a === 'users-views-all') userViewsModal();
  else if (a === 'users-view-add') {
    // «+ Agregar vista»: the current filters, search and columns under a name (up to 50 custom views).
    if (customUserViews().length >= USER_VIEWS_MAX) { toast(`Ya hay ${USER_VIEWS_MAX} vistas personalizadas`); return; }
    promptModal('Nueva vista', [['name', 'Nombre de la vista', 'text']], 'Crear vista', (d) => {
      const name = String(d.name || '').trim();
      if (!name) return;
      const id = `uv-${Date.now().toString(36)}`;
      saveUserViews([...customUserViews(), { id, name, filter: { ...state.uFilter }, q: state.uq, columns: userColumnKeys() }]);
      applyUserView(id); toast('Vista creada');
    });
  }
  else if (a === 'users-export-view') {
    // The rows of the view (every page) with the visible columns, as CSV.
    const q = state.uq.trim().toLowerCase();
    const rows = userRows().filter((u) => userMatches(u, state.uFilter, q));
    const cols = userColumnKeys();
    download('usuarios-vista.csv', [csvLine(['Nombre', ...cols.map((k) => USER_COLUMNS.find(([c]) => c === k)[1])]), ...rows.map((u) => csvLine([u.name, ...cols.map((k) => userCellText(k, u))]))].join('\n'));
    toast(`${rows.length} usuario${rows.length === 1 ? '' : 's'} exportado${rows.length === 1 ? '' : 's'}`);
  }
  else if (a === 'export-users' || a === 'ubulk-export') {
    const rows = userRows().filter((u) => a === 'export-users' || state.uSel.has(u.email));
    download(`usuarios-omni.csv`, ['Nombre;Correo;Equipo predeterminado;Equipos adicionales;Acceso;Licencia;Estado;Último activo', ...rows.map((u) => csvLine([u.name, u.email, u.team, (u.additionalTeams || []).join(', '), u.role, SEATS[u.seat] || '', u.status, lastActiveText(u.lastActive)]))].join('\n'));
    toast(`${rows.length} usuarios exportados`);
  }
  else if (a === 'ubulk-team') promptModal('Asignar equipo', [['team', 'Equipo predeterminado', 'select', teams().map((t) => t.name)]], 'Asignar', (d) => { const us = userRows(); us.forEach((u) => { if (state.uSel.has(u.email)) { u.team = d.team; u.additionalTeams = (u.additionalTeams || []).filter((t) => t !== d.team); } }); saveUsers(us); state.uSel = new Set(); toast('Equipo asignado'); });
  else if (a === 'ubulk-role') promptModal('Cambiar permisos', [['role', 'Nivel de acceso', 'select', ROLES]], 'Aplicar', (d) => { const us = userRows(); us.forEach((u) => { if (state.uSel.has(u.email)) u.role = d.role; }); saveUsers(us); state.uSel = new Set(); toast('Permisos actualizados'); });
  else if (a === 'ubulk-off') { const us = userRows(); let n = 0; us.forEach((u) => { if (state.uSel.has(u.email) && u.status !== 'Desactivado' && u.role !== 'Superadministrador') { u.status = 'Desactivado'; n += 1; } }); saveUsers(us); state.uSel = new Set(); render(); toast(`${n} usuario${n === 1 ? '' : 's'} desactivado${n === 1 ? '' : 's'}`); }
  else if (a === 'ubulk-clear') { state.uSel = new Set(); render(); }
  else if (a === 'save-pipeline') {
    const ov = {};
    root.querySelectorAll('[data-stage-label]').forEach((inp) => { ov[inp.dataset.stageLabel] = { ...(ov[inp.dataset.stageLabel] || {}), label: inp.value.trim() }; });
    root.querySelectorAll('[data-stage-prob]').forEach((inp) => { ov[inp.dataset.stageProb] = { ...(ov[inp.dataset.stageProb] || {}), prob: Number(inp.value) }; });
    save(PIPELINE_KEY(act.dataset.type), ov);
    toast('Pipeline guardado. Los cambios se ven al recargar las listas.');
  } else if (a === 'reset-pipeline') { localStorage.removeItem(PIPELINE_KEY(act.dataset.type)); toast('Pipeline restablecido. Recarga para ver los nombres originales.'); }

});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ---------- drag-and-drop ordering of pipelines and stages (⋮⋮ handle) ----------
let dnd = null;
function moveRow(kind, from, to) {
  if (kind === 'propopts') { const d = state.propDraft; if (!d) return; const [o] = d.options.splice(from, 1); d.options.splice(to, 0, o); render(); return; }
  const defs = dealPipelineDefs();
  if (kind === 'lcstages') {
    const def = collectLifecycle(lifecycleDef());
    const [s] = def.stages.splice(from, 1);
    def.stages.splice(to, 0, s);
    saveLifecycleDef(def);
    toast('Orden de etapas guardado');
    render();
    return;
  }
  if (kind === 'pipes') {
    const [p] = defs.splice(from, 1);
    defs.splice(to, 0, p);
    if (state.pipeEdit !== null) state.pipeEdit = defs.indexOf(p) === -1 ? state.pipeEdit : state.pipeEdit;
    persistPipelines(defs, to === 0 ? `"${p.name}" es ahora el pipeline predeterminado` : 'Orden de pipelines guardado');
  } else {
    const p = collectPipeline(defs[state.pipeEdit]);
    const [s] = p.stages.splice(from, 1);
    p.stages.splice(to, 0, s);
    persistPipelines(defs, 'Orden de etapas guardado');
  }
  render();
}
root.addEventListener('mousedown', (e) => {
  const h = e.target.closest('.phandle');
  const tr = h && h.closest('tr[data-row]');
  if (tr && tr.closest('[data-dnd]')) tr.draggable = true;
});
root.addEventListener('dragstart', (e) => {
  const tr = e.target.closest ? e.target.closest('tr[data-row]') : null;
  if (!tr || !tr.draggable) return;
  dnd = { kind: tr.closest('[data-dnd]').dataset.dnd, from: Number(tr.dataset.row) };
  tr.classList.add('is-dragging');
  if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dnd.from)); } catch { /* ignore */ } }
});
const clearOver = () => root.querySelectorAll('.is-over-top, .is-over-bottom').forEach((x) => x.classList.remove('is-over-top', 'is-over-bottom'));
const isUpperHalf = (tr, e) => { const r = tr.getBoundingClientRect(); return r.height ? e.clientY < r.top + r.height / 2 : false; };
root.addEventListener('dragover', (e) => {
  if (!dnd) return;
  const tr = e.target.closest('tr[data-row]');
  if (!tr || tr.closest('[data-dnd]').dataset.dnd !== dnd.kind) return;
  e.preventDefault();
  clearOver();
  tr.classList.add(isUpperHalf(tr, e) ? 'is-over-top' : 'is-over-bottom');
});
root.addEventListener('drop', (e) => {
  if (!dnd) return;
  const tr = e.target.closest('tr[data-row]');
  if (!tr || tr.closest('[data-dnd]').dataset.dnd !== dnd.kind) return;
  e.preventDefault();
  const { kind, from } = dnd;
  dnd = null;
  let to = Number(tr.dataset.row) + (isUpperHalf(tr, e) ? 0 : 1);
  if (to > from) to -= 1;
  clearOver();
  if (to === from) return;
  moveRow(kind, from, to);
});
root.addEventListener('dragend', () => {
  dnd = null;
  clearOver();
  root.querySelectorAll('tr[draggable]').forEach((tr) => { tr.draggable = false; tr.classList.remove('is-dragging'); });
});
// Editor de propiedad: the draft (state.propDraft) follows every field, so re-rendering never loses what was typed.
root.addEventListener('input', (e) => {
  const d = state.propDraft;
  const t = e.target;
  if (!d || !t.closest || !t.closest('#prop-editor')) return;
  if (t.hasAttribute('data-opt-label')) { const o = d.options[Number(t.dataset.optLabel)]; if (o) o.label = t.value; return; }
  if (t.id === 'opt-q') { d.query = t.value; render(); return; }
  if (t.name === 'label') d.label = t.value;
  else if (t.name === 'desc') d.desc = t.value;
  else if (t.name === 'maxLength') d.maxLength = t.value;
});
root.addEventListener('change', (e) => {
  const d = state.propDraft;
  const t = e.target;
  if (!d || !t.closest || !t.closest('#prop-editor')) return;
  if (t.name === 'kind') { d.kind = t.value; render(); return; }
  if (t.name === 'group') d.group = t.value;
  else if (t.name === 'default') d.default = t.value;
  else if (['required', 'unique', 'sensitive', 'readOnly', 'visible'].includes(t.name)) d[t.name] = t.checked;
});
root.addEventListener('submit', (e) => {
  if (e.target.id !== 'prop-editor') return;
  e.preventDefault();
  savePropertyEditor(state.propsObject);
});

render();
