import { matchesSearch } from './search-match.js';
import { ACT_ICONS } from './action-icons.js';
// Shared side navigation and top bar for the app pages.
// `root` is the relative path back to the site root ('../' or '../../').

import { authEnabled, currentUser, signOut, onAuthChange, siteRoot, goTo, userLabel, userInitial } from './auth.js';
import { avatarFor, avatarForUser, ME_KEY } from './avatars.js';
import { applyAvatarTo } from './owner.js';
import { notifications, unreadCount, markAllRead } from './notifications.js';
import { displayPhone, phoneHref } from './phone.js';
import { getTheme, setTheme, resolvedTheme } from './theme.js';
import { sectionStatus, ready as roadmapReady } from './roadmap.js';
import { UPDATES, unseenUpdates, markUpdatesSeen, updateDate } from './updates.js';

// The bell: real notifications (workflows, sequences…) with the unread count.
const escN = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'ahora'; if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`; return `hace ${Math.round(h / 24)} d`; };
function notifPanelHtml(root) {
  const list = notifications().slice(0, 12);
  return `<div class="menu__title">Notificaciones <span class="muted">${unreadCount() ? `· ${unreadCount()} sin leer` : ''}</span></div>${list.length ? list.map((n) => `<a class="menu__note notif${n.read ? '' : ' notif--unread'}" href="${root}${escN(n.href || '')}"><strong>${escN(n.title)}</strong>${n.text ? `<span class="notif__text">${escN(n.text)}</span>` : ''}<span class="notif__when">${ago(n.when)}</span></a>`).join('') : '<div class="menu__note muted">No tienes notificaciones.</div>'}<div class="menu__sep"></div><button class="menu__item" type="button" data-notif="read-all">Marcar todas como leídas</button>`;
}
export function refreshBell(root = '') {
  const btn = document.getElementById('notif-btn');
  const panel = document.getElementById('notif-panel');
  if (!btn || !panel) return;
  const n = unreadCount();
  const count = btn.querySelector('.count');
  if (count) { count.textContent = String(n); count.hidden = n === 0; }
  panel.innerHTML = notifPanelHtml(root || btn.dataset.root || '');
}

// Main navigation: [icon, label, landing page, flyout entries]. Entries with '#'
// are sections of the real product that this version does not include yet.
const NAV = [
  ['workspaces', 'Espacios', 'reports/', [
    ['Inicio', 'reports/'],
    ['Ventas', 'deals/'],
    ['Servicio de asistencia', 'tickets/'],
    ['Prospección', 'contacts/'],
  ]],
  ['crm', 'CRM', 'contacts/', [
    ['Contactos', 'contacts/'],
    ['Empresas', 'companies/'],
    ['Negocios', 'deals/'],
    ['Tickets', 'tickets/'],
    ['Segmentos', 'segments/'],
    ['Bandeja de entrada', 'inbox/'],
    ['Llamadas', 'calls/'],
    ['Tareas', 'tasks/'],
    ['Plantillas de mensaje', 'templates/'],
    ['Fragmentos', 'snippets/'],
  ]],
  ['marketing', 'Marketing', 'marketing/email/', [
    ['Campañas', '#'],
    ['Correo', 'marketing/email/'],
    ['Redes sociales', '#'],
    ['Anuncios', '#'],
    ['Formularios', 'marketing/forms/'],
    ['CTA', '#'],
  ]],
  ['content', 'Contenido', '#', [
    ['Páginas web', '#'],
    ['Landing pages', '#'],
    ['Blog', '#'],
    ['Base de conocimientos', '#'],
    ['Diseño', '#'],
  ]],
  ['commerce', 'Comercio', '#', [
    ['Pagos', '#'],
    ['Facturas', '#'],
    ['Cotizaciones', '#'],
    ['Productos', '#'],
    ['Suscripciones', '#'],
  ]],
  ['sales', 'Ventas', 'deals/', [
    ['Negocios', 'deals/'],
    ['Tareas', 'tasks/'],
    ['Pronóstico', '#'],
    ['Programador de reuniones', '#'],
    ['Plantillas', 'templates/'],
    ['Secuencias', 'sequences/'],
  ]],
  ['service', 'Servicio', 'tickets/', [
    ['Tickets', 'tickets/'],
    ['Encuestas de feedback', '#'],
    ['Portal del cliente', '#'],
    ['Base de conocimientos', '#'],
  ]],
  ['automation', 'Automatizaciones', 'automation/', [
    ['Workflows', 'automation/'],
    ['Secuencias', 'sequences/'],
    ['Chatflows', '#'],
  ]],
  ['reports', 'Informes', 'reports/', [
    ['Paneles', 'reports/'],
    ['Informes', 'reports/list/'],
    ['Metas', 'reports/goals/'],
    ['Análisis de marketing', '#'],
  ]],
  ['data', 'Gestión de datos', 'data/', [
    ['Agente de datos', '#'],
    ['Integración de datos', 'data/'],
    ['Gestión de eventos', '#'],
    ['Calidad de los datos', '#', '<span class="sidenav__info" title="Monitoriza la calidad de tus datos">ⓘ</span>'],
    ['Data Studio', '#', '<span class="tag tag--beta">Beta</span>'],
    ['Modelo de datos', '#'],
    ['Enriquecimiento de datos', '#'],
  ]],
  ['library', 'Biblioteca', 'templates/', [
    ['Plantillas', 'templates/'],
    ['Documentos', '#'],
    ['Fragmentos', 'snippets/'],
    ['Archivos', '#'],
  ]],
];

const NAV_BOTTOM = [
  ['copilot', 'Copilot', '#'],
  ['marketplace', 'Marketplace', '#'],
];

// (El contador de conversaciones sin leer dejó de mostrarse en el menú lateral —ni en «Bandeja de entrada» ni en el
// riel de CRM— a petición del usuario, 21-dic-2026; la bandeja conserva sus no leídos.)
export function mountShell({ root, active, sub }) {
  const sidenav = document.getElementById('sidenav');
  const topbar = document.getElementById('topbar');
  if (!sidenav || !topbar) return;
  // Pages' relative root, for modules (the e-mail composer) that link to other pages.
  document.body.dataset.root = root || '';

  const item = ([key, label, href, children]) => `
    <div class="sidenav__group${key === active ? ' is-active' : ''}">
      <a class="sidenav__item${key === active ? ' is-active' : ''}" href="${href === '#' ? '#' : root + href}" ${href === '#' ? 'data-soon="1"' : ''}>
        <span class="ico ico--${key}"></span><span class="sidenav__label">${label}</span>
      </a>
      ${
        children
          ? `<div class="sidenav__fly">
              <div class="sidenav__fly-title">${label}</div>
              ${children
                .map(
                  ([l, h, extra]) => `<a class="sidenav__sub${sub === l && key === active ? ' is-active' : ''}" href="${h === '#' ? '#' : root + h}" ${h === '#' ? 'data-soon="1"' : ''}><span class="sidenav__sublabel">${l}${extra || ''}</span></a>`,
                )
                .join('')}
            </div>`
          : ''
      }
    </div>`;

  // The side navigation can be widened to show the labels; the choice is remembered.
  const NAV_WIDE_KEY = 'crm:nav:expanded';
  const navWide = () => localStorage.getItem(NAV_WIDE_KEY) === '1';
  const applyNavWidth = () => {
    const wide = navWide();
    document.body.classList.toggle('app--navwide', wide);
    const btn = sidenav.querySelector('#nav-collapse');
    if (!btn) return;
    btn.setAttribute('aria-expanded', String(wide));
    btn.setAttribute('aria-label', wide ? 'Contraer navegación' : 'Expandir navegación');
    btn.querySelector('.tip__text').textContent = wide ? 'Contraer navegación' : 'Expandir navegación';
    btn.querySelector('.sidenav__collapse-ico').textContent = wide ? '‹' : '›';
  };
  sidenav.innerHTML = `
    <a class="sidenav__logo" href="${root}" aria-label="Omni · Inicio" title="Omni">
      <span class="sidenav__mark" aria-hidden="true"></span><span class="sidenav__brand" aria-hidden="true">Omni</span>
    </a>
    <nav class="sidenav__list" aria-label="Principal">
      <a class="sidenav__item sidenav__item--bookmark" href="#" data-soon="1" title="Marcadores"><span class="ico ico--bookmark"></span><span class="sidenav__label">Marcadores</span></a>
      <span class="sidenav__divider" aria-hidden="true"></span>
      ${NAV.map(item).join('')}
    </nav>
    <nav class="sidenav__list sidenav__list--bottom" aria-label="Más">
      ${NAV_BOTTOM.map(item).join('')}
      <button class="sidenav__collapse tip" id="nav-collapse" type="button" aria-expanded="false" aria-label="Expandir navegación"><span class="sidenav__collapse-ico" aria-hidden="true">›</span><span class="tip__text">Expandir navegación</span></button>
    </nav>`;
  applyNavWidth();

  sidenav.addEventListener('click', (e) => {
    const col = e.target.closest('#nav-collapse');
    if (col) {
      localStorage.setItem(NAV_WIDE_KEY, navWide() ? '0' : '1');
      applyNavWidth();
      return;
    }
    const soon = e.target.closest('[data-soon]');
    if (!soon) return;
    e.preventDefault();
    openSoon(root, soon.textContent.replace('⊕', '').trim());
  });

  topbar.innerHTML = `
    <button class="topbar__menu" id="menu-toggle" type="button" aria-label="Abrir menú">
      <span></span><span></span><span></span>
    </button>
    <div class="topbar__search menu" id="global-search">
      <input type="search" placeholder="Buscar en Omni" aria-label="Buscar en Omni" autocomplete="off" />
      <span class="ico ico--search" aria-hidden="true"></span>
      <div class="menu__panel menu__panel--search" id="global-results"></div>
    </div>
    <button class="topbar__assistant" type="button"><span class="ai-spark">${ACT_ICONS.assistant}</span> Asistente de Omni</button>
    <div class="topbar__right">
      <button class="topbar__icon" type="button" aria-label="Mejorar" data-soon="Mejorar"><span class="ico ico--rocket"></span></button>
      <div class="menu">
        <button class="topbar__icon" type="button" aria-label="Crear" aria-haspopup="true"><span class="ico ico--plus"></span></button>
        <div class="menu__panel menu__panel--right">
          <a class="menu__item" href="${root}contacts/?crear=contacts" data-quick-create="contacts">Crear contacto</a>
          <a class="menu__item" href="${root}companies/?crear=companies" data-quick-create="companies">Crear empresa</a>
          <a class="menu__item" href="${root}deals/?crear=deals" data-quick-create="deals">Crear negocio</a>
          <a class="menu__item" href="${root}tickets/?crear=tickets" data-quick-create="tickets">Crear ticket</a>
          <a class="menu__item" href="${root}tasks/?crear=tasks" data-quick-create="tasks">Crear tarea</a>
        </div>
      </div>
      <button class="topbar__icon" type="button" aria-label="Llamadas" id="dialer-btn"><span class="ico ico--phone"></span></button>
      <div class="menu">
        <button class="topbar__icon" type="button" id="apps-btn" aria-label="Aplicaciones" aria-haspopup="true"><span class="ico ico--marketplace"></span></button>
        <div class="menu__panel menu__panel--right" id="apps-panel">
          <a class="menu__item" href="${root}marketplace/">Mercado de Omni</a>
          <div class="menu__sep"></div>
          <a class="menu__item" href="${root}settings/#int-connected">Aplicaciones conectadas</a>
          <a class="menu__item" href="${root}settings/#account-marketplace">Descargas del mercado</a>
          <button class="menu__item" type="button" data-soon="Agentes agregados">Agentes agregados</button>
          <div class="menu__sep"></div>
          <div data-apps-status><div class="menu__note" role="status">Consultando conexiones…</div></div>
          <a class="menu__item" href="${root}settings/#int-connected"><strong>Ver todo</strong></a>
        </div>
      </div>
      <div class="menu">
        <button class="topbar__icon" type="button" id="notif-btn" data-root="${root}" aria-label="Notificaciones" aria-haspopup="true"><span class="ico ico--bell"></span><span class="count" ${unreadCount() ? '' : 'hidden'}>${unreadCount()}</span></button>
        <div class="menu__panel menu__panel--right menu__panel--wide" id="notif-panel">${notifPanelHtml(root)}</div>
      </div>
      <div class="menu">
        <button class="topbar__icon" type="button" id="help-btn" aria-label="Ayuda" aria-haspopup="true"><span class="ico ico--help"></span><span class="count" hidden></span></button>
        <div class="menu__panel menu__panel--right">
          <a class="menu__item" href="#" data-soon="Base de conocimientos">Base de conocimientos</a>
          <a class="menu__item" href="#" data-soon="Comunidad">Comunidad</a>
          <a class="menu__item" href="#" data-soon="Contactar con soporte">Contactar con soporte</a>
          <div class="menu__sep"></div>
          <button class="menu__item" type="button" id="updates-open">Novedades de Omni<span id="updates-badge"></span></button>
        </div>
      </div>
      <button class="topbar__icon tip" type="button" id="theme-toggle" aria-label="Cambiar tema"><span class="ico ${resolvedTheme() === 'dark' ? 'ico--sun' : 'ico--moon'}"></span><span class="tip__text">${resolvedTheme() === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}</span></button>
      <a class="topbar__icon tip" href="${root}settings/" aria-label="Configuración"><span class="ico ico--gear"></span><span class="tip__text">Configuración</span></a>
      <span class="topbar__divider" aria-hidden="true"></span>
      <div class="menu" id="account-menu">
        <button class="topbar__account" type="button" aria-haspopup="true" aria-expanded="false">
          <span class="avatar avatar--sm avatar--soft" id="account-avatar">M</span>
          <span class="topbar__account-text" id="account-name">Megaglass</span>
          <span class="caret"></span>
        </button>
        <div class="menu__panel menu__panel--right">
          <span class="menu__item menu__item--static" id="account-email" hidden></span>
          <a class="menu__item" href="${root}settings/#prefs-general">Perfil y preferencias</a>
          <a class="menu__item" href="${root}settings/">Configuración de la cuenta</a>
          <button class="menu__item" type="button" id="signout">Cerrar sesión</button>
        </div>
      </div>
    </div>`;

  const toggle = document.getElementById('menu-toggle');
  const scrim = document.getElementById('scrim');
  toggle.addEventListener('click', () => sidenav.classList.toggle('is-open'));
  if (scrim) scrim.addEventListener('click', () => sidenav.classList.remove('is-open'));

  wireMenus();
  // The topbar "soon" entries (Mejorar, help links) open the same
  // "en construcción" dialog as the side navigation.
  topbar.addEventListener('click', (e) => {
    const soon = e.target.closest('[data-soon]');
    if (!soon) return;
    e.preventDefault();
    e.stopPropagation();
    closeMenus();
    openSoon(root, soon.dataset.soon || soon.textContent.trim());
  });
  // «+» (Crear): opens the create panel over the current page (quickCreate). Hecho por Orlando Genaro Flores.
  topbar.addEventListener('click', (e) => {
    const item = e.target.closest('[data-quick-create]');
    if (!item || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!canQuickCreate(item.dataset.quickCreate)) return; // the link opens its list with the panel open
    e.preventDefault();
    closeMenus();
    quickCreate(item.dataset.quickCreate, root);
  });
  // Ícono de aplicaciones: las opciones del menú pedidas por el usuario (16-dic-2026). «Mercado de Omni» abre su página
  // (src/marketplace.js); «Agentes agregados», el aviso de en construcción. Las aplicaciones visitadas van primero, con su estado consultado
  // al abrir; sin visitas todavía se listan todas como «Tus aplicaciones». Hecho por Orlando Genaro Flores.
  const appsBtn = document.getElementById('apps-btn');
  const appsBox = document.querySelector('#apps-panel [data-apps-status]');
  if (appsBtn && appsBox) {
    let apps = null; // loaded on open, so a visit is saved before the link leaves the page
    appsBtn.addEventListener('click', () => {
      import('./settings-integrations.js').then(async (m) => {
        apps = m;
        const rows = await m.connectionSummary();
        const recent = m.recentApps();
        const shown = recent.length ? recent.map((id) => rows.find((r) => r.id === id)).filter(Boolean) : rows;
        appsBox.innerHTML = `<div class="menu__note"><strong>${recent.length ? 'Aplicaciones visitadas recientemente' : 'Tus aplicaciones'}</strong></div>${shown.map((r) => `<a class="menu__item" href="${root}settings/#int-connected" data-app="${escN(r.id)}" title="${escN(r.error)}"><span class="menu__ico">${r.logo}</span>${escN(r.name)} <span class="muted">· ${escN(r.status || 'Estado no disponible')}</span></a>`).join('')}`;
      }).catch(() => { appsBox.innerHTML = '<div class="menu__note" role="status">No se pudo consultar el estado de las conexiones.</div>'; });
    });
    appsBox.addEventListener('click', (e) => {
      const app = e.target.closest('[data-app]');
      if (app && apps) apps.recordAppVisit(app.dataset.app);
    });
  }
  // The phone icon opens the dialer (search, keypad and recent calls).
  const dialerBtn = document.getElementById('dialer-btn');
  if (dialerBtn) dialerBtn.addEventListener('click', () => { closeMenus(); import('./call.js').then((m) => m.openDialer()).catch(() => {}); });
  // The moon/sun button toggles light ↔ dark (the "Según el sistema" choice becomes explicit on click).
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', () => {
    setTheme(resolvedTheme() === 'dark' ? 'light' : 'dark');
    const dark = resolvedTheme() === 'dark';
    themeBtn.querySelector('.ico').className = `ico ${dark ? 'ico--sun' : 'ico--moon'}`;
    const tip = themeBtn.querySelector('.tip__text');
    if (tip) tip.textContent = dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
    themeBtn.setAttribute('aria-label', tip ? tip.textContent : 'Cambiar tema');
  });
  // The bell re-renders when a module pushes a notification; "Marcar todas como leídas" clears the count.
  const bellPanel = document.getElementById('notif-panel');
  if (bellPanel && !bellPanel.dataset.wired) {
    bellPanel.dataset.wired = '1';
    bellPanel.addEventListener('click', (e) => { if (e.target.closest('[data-notif="read-all"]')) { e.stopPropagation(); markAllRead(); refreshBell(root); } });
    document.addEventListener('crm:notifications', () => refreshBell(root));
    runDealAlertsDaily();
  }
  wireGlobalSearch(root);
  wireAccount(root);
  wireUpdates();
}

// Avisos automáticos de negocios (src/deal-alerts.js): una revisión al día por navegador, al abrir una página con
// la campana. Se carga aparte para no hacer más pesada la barra superior. Hecho por Orlando Genaro Flores.
const DEAL_ALERTS_KEY = 'crm:deal-alerts:day';
function runDealAlertsDaily() {
  const day = new Date().toDateString();
  try { if (localStorage.getItem(DEAL_ALERTS_KEY) === day) return; } catch { return; }
  import('./deal-alerts.js')
    .then((m) => { if (!m.alertsOwner()) return; m.runDealAlerts(); localStorage.setItem(DEAL_ALERTS_KEY, day); })
    .catch((e) => console.error('[avisos de negocios]', e));
}

// «Novedades de Omni» (menú Ayuda): el contador del icono «?» y del ítem cuenta las novedades de src/updates.js que
// esta persona aún no abrió; abrirlas muestra la lista (modal del sistema) y pone el contador en cero.
function wireUpdates() {
  const btn = document.getElementById('help-btn');
  const open = document.getElementById('updates-open');
  if (!btn || !open) return;
  let userId = null;
  const paint = () => {
    const n = unseenUpdates(userId).length;
    const count = btn.querySelector('.count');
    count.textContent = String(n);
    count.hidden = n === 0;
    btn.setAttribute('aria-label', n ? `Ayuda (${n} novedades sin ver)` : 'Ayuda');
    document.getElementById('updates-badge').innerHTML = n ? ` <span class="badge">${n}</span>` : '';
  };
  paint();
  if (authEnabled()) currentUser().then((u) => { userId = u?.id || null; paint(); }).catch(() => {});
  open.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeMenus();
    const unseen = new Set(unseenUpdates(userId).map((u) => u.id));
    openUpdates(unseen);
    markUpdatesSeen(userId);
    paint();
  });
}

function openUpdates(unseen) {
  let dlg = document.getElementById('updates-modal');
  if (!dlg) {
    dlg = document.createElement('div');
    dlg.className = 'bmodal bmodal--top';
    dlg.id = 'updates-modal';
    dlg.innerHTML = `<div class="bmodal__scrim" data-upd="close"></div><div class="bmodal__panel" role="dialog" aria-modal="true" aria-labelledby="updates-title"><div class="bmodal__head"><h3 id="updates-title">Novedades de Omni</h3><button class="bmodal__close" type="button" data-upd="close" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div><div class="bmodal__body" id="updates-list"></div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => { if (e.target.closest('[data-upd="close"]')) dlg.classList.remove('is-open'); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg.classList.contains('is-open')) dlg.classList.remove('is-open'); });
  }
  dlg.querySelector('#updates-list').innerHTML = UPDATES.length
    ? UPDATES.map((u) => `<div class="notif${unseen.has(u.id) ? ' notif--unread' : ''}"><strong>${escN(u.title)}</strong><span class="notif__text">${escN(u.text)}</span><span class="notif__when">${escN(updateDate(u.date))} · Hecho por ${escN(u.by)}</span></div>`).join('')
    : '<div class="menu__note muted">Todavía no hay novedades.</div>';
  dlg.classList.add('is-open');
  dlg.querySelector('.bmodal__close').focus();
}

// "En construcción" dialog for the sections this version does not include yet (nav entries with '#'),
// with the isometric illustration in public/en-construccion.png.
function openSoon(root, name) {
  let dlg = document.getElementById('soon');
  if (!dlg) {
    dlg = document.createElement('div');
    dlg.className = 'soon';
    dlg.id = 'soon';
    dlg.innerHTML = `<div class="soon__card" role="dialog" aria-modal="true" aria-labelledby="soon-title">
      <img class="soon__img" src="${root}en-construccion.png" alt="Ilustración: página en construcción" />
      <h2 class="soon__title" id="soon-title">Esta página aún está en construcción</h2>
      <p class="soon__text"><strong id="soon-name"></strong> todavía no está incluido en esta versión de Omni. Estamos trabajando para traerlo pronto.</p>
      <p class="soon__queue" id="soon-queue" hidden></p>
      <button class="btn btn--primary" type="button" id="soon-ok">Entendido</button>
    </div>`;
    document.body.appendChild(dlg);
    const close = () => { dlg.classList.remove('is-open'); };
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('#soon-ok')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg.classList.contains('is-open')) close(); });
  }
  dlg.querySelector('#soon-name').textContent = `«${name}»`;
  const q = dlg.querySelector('#soon-queue');
  const paintQueue = () => {
    const st = sectionStatus(name);
    if (!st) { q.hidden = true; return; }
    q.hidden = false;
    q.textContent = st.status === 'building'
      ? '🔨 Se está construyendo ahora mismo — es la prioridad de la lista.'
      : `Va en el lugar ${st.position} de ${st.total} pendientes en la lista de construcción.`;
  };
  paintQueue();
  roadmapReady.then(paintQueue).catch(() => {});
  dlg.classList.add('is-open');
}

// Signed-in user in the account menu and the "Cerrar sesión" button (Supabase Auth). Without Supabase the
// menu keeps the account name and the button just goes back to the start page.
function wireAccount(root) {
  const btn = document.getElementById('signout');
  if (!btn) return;
  const leave = async () => {
    btn.disabled = true;
    await signOut();
    goTo(authEnabled() ? siteRoot() : root);
  };
  btn.addEventListener('click', (e) => { e.preventDefault(); closeMenus(); leave(); });
  // The account avatar: the person's profile photo (Configuración › General › Perfil) when there is one.
  let me = null;
  const paintAvatar = () => {
    const el = document.getElementById('account-avatar');
    if (!el) return;
    const photo = (me && avatarForUser(me)) || avatarFor(ME_KEY);
    applyAvatarTo(el, { photo, initials: me ? userInitial(me) : 'M' });
  };
  paintAvatar();
  document.addEventListener('crm:avatar', paintAvatar);
  if (!authEnabled()) return;
  currentUser().then((user) => {
    if (!user) return;
    me = user;
    paintAvatar();
    document.getElementById('account-name').textContent = userLabel(user);
    const mail = document.getElementById('account-email');
    mail.textContent = user.email || '';
    mail.hidden = !user.email;
  });
  // Signed out from another tab (or the session expired): back to the login page.
  onAuthChange((event) => { if (event === 'SIGNED_OUT') goTo(siteRoot()); });
}

export function wireGlobalSearch(root, loadData = () => import('./data.js')) {
  const box = document.getElementById('global-search');
  const input = box.querySelector('input');
  const results = document.getElementById('global-results');
  let dataPromise, revision = 0, active = -1;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', results.id);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  results.setAttribute('role', 'listbox');
  const close = () => {
    revision++;
    active = -1;
    box.classList.remove('is-open');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  };
  const select = (index) => {
    const links = [...results.querySelectorAll('a')];
    active = index;
    links.forEach((link, i) => {
      link.classList.toggle('is-active', i === active);
      link.setAttribute('aria-selected', String(i === active));
    });
    if (links[active]) {
      input.setAttribute('aria-activedescendant', links[active].id);
      links[active].scrollIntoView?.({ block: 'nearest' });
    }
  };
  input.addEventListener('input', async () => {
    close();
    const q = input.value.trim(), request = revision;
    if (q.length < 2) return;
    try {
      const data = await (dataPromise ||= loadData());
      const groups = [
        ['contacts', 'Contacto', data.allContacts, ['name', 'email', 'phone', 'mobilephone'], 4],
        ['companies', 'Empresa', data.allCompanies, ['name', 'domain'], 3],
        ['deals', 'Negocio', data.allDeals, ['name'], 3],
        ['tickets', 'Ticket', data.allTickets, ['name'], 3],
        ['tasks', 'Tarea', data.allTasks, ['name'], 3],
      ];
      // Real base («Rendimiento», fase 2, 29-dic-2026): a table that is not in memory is searched on the server
      // (name / e-mail / domain, from three characters: the trigram indexes need three) instead of being downloaded
      // whole; the hits join the cache and the same filter below ranks them. In memory (the demo, a page that keeps
      // every table) nothing changes.
      const lazy = (type) => typeof data.isLazy === 'function' && data.isLazy(type);
      const min = Number(data.SERVER_SEARCH_MIN) || 3;
      if (groups.some(([type]) => lazy(type)) && q.length < min) {
        results.innerHTML = `<div class="menu__note">Escribe ${min} letras o más para buscar.</div>`;
        box.classList.add('is-open');
        input.setAttribute('aria-expanded', 'true');
        return;
      }
      await Promise.all(groups.map(([type, , , , limit]) => (lazy(type) ? data.searchRecords(type, q, limit) : data.ensureAll(type))));
      if (request !== revision) return;
      const matches = groups.map(([type, label, rows, keys, limit]) => ({
        type, label, limit, rows: rows().filter((r) => matchesSearch(r, q, keys)),
      }));
      const best = matches.reduce((winner, group) => group.rows.length > winner.rows.length ? group : winner);
      const hits = matches.flatMap((g) => g.rows.slice(0, g.limit).map((r) =>
        [g.label, r.name, `${root}${g.type}/record/?id=${encodeURIComponent(r.id)}`]));
      results.innerHTML = hits.map(([label, name, href], i) =>
        `<a id="global-hit-${i}" role="option" aria-selected="false" class="menu__item" href="${escN(href)}"><span class="muted">${label} · </span>${escN(name)}</a>`).join('')
        + (hits.length ? `<a id="global-hit-${hits.length}" role="option" aria-selected="false" class="menu__item global-search__all" href="${escN(`${root}${best.type}/?q=${encodeURIComponent(q)}`)}">Ver todos los resultados para “${escN(q)}”</a>` : '<div class="menu__note">Sin resultados</div>');
      box.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
    } catch (error) {
      dataPromise = null;
      if (request !== revision) return;
      results.innerHTML = '<div class="menu__note">No se pudo completar la búsqueda. Inténtalo de nuevo.</div>';
      box.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
    }
  });
  input.addEventListener('keydown', (e) => {
    if (e.isComposing || !box.classList.contains('is-open')) return;
    const links = [...results.querySelectorAll('a')];
    if (['ArrowDown', 'ArrowUp'].includes(e.key) && links.length) {
      e.preventDefault();
      select(active < 0 ? (e.key === 'ArrowDown' ? 0 : links.length - 1)
        : (active + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length);
    } else if (e.key === 'Enter' && links.length) {
      e.preventDefault();
      links[Math.max(0, active)].click();
    }
  });
  input.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Tab') close();
    if (e.defaultPrevented || e.isComposing || document.activeElement?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (slash && document.getElementById('row-search')) return;
    if (slash || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.altKey)) {
      e.preventDefault();
      input.focus();
    }
  });
}

// Generic dropdown menus: .menu > button + .menu__panel
export function wireMenus(scope = document) {
  scope.querySelectorAll('.menu').forEach((menu) => {
    if (menu.dataset.wired) return;
    menu.dataset.wired = '1';
    const btn = menu.querySelector(':scope > button');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = menu.classList.contains('is-open');
      closeMenus();
      if (!open) {
        menu.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
  if (!document.body.dataset.menusWired) {
    document.body.dataset.menusWired = '1';
    document.addEventListener('click', closeMenus);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenus();
    });
  }
}

export function closeMenus() {
  document.querySelectorAll('.menu.is-open').forEach((m) => {
    m.classList.remove('is-open');
    const btn = m.querySelector(':scope > button');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
}

// Link-type values (URL, e-mail, phone) as they appear in tables and cards: a teal link that opens the
// address, with the external-link icon for web addresses and e-mails, as in the original.
const escText = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
export function linkHref(kind, value) {
  const v = String(value ?? '').trim();
  if (!v) return '';
  if (kind === 'email') return `mailto:${v}`;
  if (kind === 'phone') return `tel:${v.replace(/[^\d+]/g, '')}`;
  return /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
}
export function linkHtml(kind, value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '<span class="muted">—</span>';
  // Phones read the same everywhere: international prefix + grouped digits (src/phone.js).
  const v = kind === 'phone' ? displayPhone(raw) : raw;
  const href = kind === 'phone' ? phoneHref(raw) : linkHref(kind, v);
  const external = kind !== 'phone';
  return `<a class="cell-link${external ? '' : ' cell-link--plain'}" href="${escText(href)}" ${external ? 'target="_blank" rel="noopener"' : ''} data-full="${escText(kind === 'phone' ? v : href)}"><span class="cell-link__text">${escText(v)}</span>${external ? '<span class="ico ico--ext" aria-hidden="true"></span>' : ''}</a>`;
}
// One dark tooltip with the full address, shown above whichever link the pointer is over.
export function wireLinkTooltips() {
  if (document.body.dataset.linkTips) return;
  document.body.dataset.linkTips = '1';
  const tip = document.createElement('div');
  tip.className = 'linktip';
  tip.hidden = true;
  document.body.appendChild(tip);
  document.addEventListener('mouseover', (e) => {
    const a = e.target.closest && e.target.closest('a.cell-link[data-full]');
    if (!a) return;
    tip.textContent = a.dataset.full;
    tip.hidden = false;
    const r = a.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(r.left + r.width / 2, window.innerWidth - 8))}px`;
    tip.style.top = `${r.top - 8}px`;
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest && e.target.closest('a.cell-link[data-full]')) tip.hidden = true;
  });
}

// ---------- «+» Crear: the create panels over any page ----------
// A page that already has a create panel registers it (lists, record pages); elsewhere the panel of contacts,
// companies, deals or tickets is loaded and mounted on demand. A type that cannot open here (tasks outside their
// list, or a page whose own panel of that type is not registered, e.g. the inbox ticket panel) follows the
// link: its list opens with the panel already open (?crear=<type>).
const quickOpeners = {};
const QUICK_PANELS = {
  contacts: { form: 'cc-form', load: () => import('./create-contact.js').then((m) => m.mountCreateContact) },
  companies: { form: 'cco-form', load: () => import('./create-company.js').then((m) => m.mountCreateCompany) },
  deals: { form: 'cd-form', load: () => import('./create-deal.js').then((m) => m.mountCreateDeal) },
  tickets: { form: 'ct-form', load: () => import('./create-ticket.js').then((m) => m.mountCreateTicket) },
};
export function registerQuickCreate(type, open) {
  quickOpeners[type] = open;
  const params = new URLSearchParams(location.search);
  if (params.get('crear') !== type) return;
  params.delete('crear');
  const qs = params.toString();
  history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  setTimeout(() => open(), 0);
}
export function canQuickCreate(type) {
  if (quickOpeners[type]) return true;
  const p = QUICK_PANELS[type];
  return Boolean(p && !document.getElementById(p.form));
}
export async function quickCreate(type, root = document.body.dataset.root || '../') {
  if (!quickOpeners[type]) {
    const mount = await QUICK_PANELS[type].load();
    const panel = mount({ root: document.body, recordHref: (id) => `${root}${type}/record/?id=${encodeURIComponent(id)}` });
    quickOpeners[type] = () => panel.open();
  }
  quickOpeners[type]();
}

export function recordToastAction(kind, id) {
  const label = { contacts: 'contacto', companies: 'empresa', deals: 'negocio', tickets: 'ticket', tasks: 'tarea' }[kind];
  return label ? { actionLabel: `Ver ${label}`, href: `${document.body.dataset.root || '../'}${kind}/record/?id=${encodeURIComponent(id)}` } : {};
}

export function toast(text, opts = {}) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = text;
  const hasAction = Boolean(opts.actionLabel && opts.href);
  if (hasAction) {
    const link = document.createElement('a');
    link.className = 'toast__action';
    link.textContent = opts.actionLabel;
    link.href = opts.href;
    el.append(' · ', link);
  }
  el.classList.add('is-visible');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('is-visible'), hasAction ? 6000 : 2500);
}
