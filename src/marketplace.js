// «Mercado de Omni» (marketplace/): se abre desde el ícono de la tienda de la barra superior. Reúne lo que Omni ya
// trae listo para usar: aplicaciones, plantillas de workflow, de mensaje y de correo de marketing, y secuencias
// preelaboradas. Cada tarjeta abre su pantalla con la plantilla ya elegida; nada se crea desde aquí.
// Pedido del usuario con captura, 16-dic-2026. Hecho por: Orlando Genaro Flores.
import { boot } from './page.js';
import { wireMenus } from './shell.js';
import { ACT_ICONS } from './action-icons.js';
import { appList, connectionSummary, recordAppVisit } from './settings-integrations.js';
import { TEMPLATES as WORKFLOWS, OBJECT_LABEL } from './workflows-data.js';
import { LIBRARY, bodyText } from './templates-data.js';
import { TEMPLATES as EMAILS } from './marketing-templates.js';
import { PREBUILT, DYNAMIC, stats } from './sequences-data.js';

boot({ root: '../', active: '', title: 'Mercado de Omni | Omni' });

const root = document.getElementById('market-root');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// El texto del mensaje sin el saludo ni los códigos de personalización.
const messageText = (html) => bodyText(String(html).replace(/^<p>.*?<\/p>/, '').replace(/<\/p>.*$/, '')).replace(/{{contacto\.empresa}}/g, 'la empresa').replace(/{{propietario\.nombre}}/g, 'el propietario').replace(/{{[^}]+}}/g, '…');
const url = (path, params) => `../${path}?${new URLSearchParams(params)}`;

const TABS = [['inicio', 'Inicio'], ['aplicaciones', 'Aplicaciones'], ['workflows', 'Workflows'], ['plantillas', 'Plantillas'], ['secuencias', 'Secuencias']];
const HOME_MAX = 4; // tarjetas por sección en «Inicio»; «Ver todo» abre la pestaña completa

// Gmail y Twilio llegan con su estado real; EasyGlass no tiene pantalla de conexión: se usa desde el correo.
const EASYGLASS = { name: 'EasyGlass', text: 'Busca tus cotizaciones e insértalas desde «Cotizaciones» al escribir un correo. Requiere activar la conexión con EasyGlass.', icon: ACT_ICONS.quote, tag: 'Cotizaciones', meta: 'Se usa en el correo', href: '../contacts/' };
let apps = [];
const appItems = () => [...apps.map((a) => ({ name: a.name, text: a.description, icon: a.logo, tag: 'Aplicación', meta: a.loading ? 'Consultando…' : a.status || 'Estado no disponible', href: '../settings/#int-connected', app: a.id })), EASYGLASS];

const SECTIONS = [
  { tab: 'aplicaciones', title: 'Aplicaciones', items: appItems },
  { tab: 'workflows', title: 'Plantillas de workflow', items: () => WORKFLOWS.map((t) => ({ name: t.name, text: t.description, icon: ACT_ICONS[t.objectType] || ACT_ICONS.workflow, tag: OBJECT_LABEL[t.objectType], meta: plural(t.actions().length, 'acción', 'acciones'), href: url('automation/create/', { mode: 'template', template: t.key }) })) },
  { tab: 'plantillas', title: 'Plantillas de mensaje', items: () => LIBRARY.map((t) => ({ name: t.name, text: messageText(t.body), icon: ACT_ICONS.email, tag: 'Mensaje', meta: '', href: url('templates/', { biblioteca: t.id }) })) },
  { tab: 'plantillas', title: 'Plantillas de correo de marketing', items: () => EMAILS.map((t) => ({ name: t.nombre, text: t.descripcion, icon: ACT_ICONS.megaphone, tag: t.categoria, meta: '', href: url('marketing/email/', { view: 'templates', plantilla: t.id }) })) },
  { tab: 'secuencias', title: 'Secuencias preelaboradas', items: () => [...PREBUILT, DYNAMIC].map((p) => ({ name: p.name, text: p.description, icon: ACT_ICONS.sequence, tag: 'Secuencia', meta: `${plural(p.steps().length, 'paso', 'pasos')} · ${plural(stats(p.steps(), p.exclusion).days, 'día', 'días')}`, href: url('sequences/create/', { template: p.key }) })) },
];

const tabFromHash = () => (TABS.some(([k]) => `#${k}` === location.hash) ? location.hash.slice(1) : 'inicio');
const state = { tab: tabFromHash(), q: '' };

const cardHtml = (x) => `<a class="wfc__card" href="${esc(x.href)}"${x.app ? ` data-app="${esc(x.app)}"` : ''}><span class="wfc__cardicon">${x.icon}</span><strong>${esc(x.name)}</strong><p>${esc(x.text)}</p><span class="wfc__cardmeta"><span class="tag tag--none">${esc(x.tag)}</span><span class="muted">${esc(x.meta)}</span></span></a>`;
const heroHtml = () => `
  <section class="card">
    <h2 class="card__title">Empieza con algo ya hecho</h2>
    <p class="muted">Conecta tus aplicaciones o parte de una plantilla lista: workflows, mensajes, correos de marketing y secuencias. Al elegir una se abre su pantalla con la plantilla ya seleccionada.</p>
    <a class="btn btn--secondary" href="#aplicaciones">Ver aplicaciones</a>
  </section>`;

function renderBody() {
  const q = norm(state.q.trim());
  const home = state.tab === 'inicio';
  const blocks = SECTIONS.filter((s) => home || s.tab === state.tab).map((s) => {
    const found = s.items().filter((x) => !q || norm(`${x.name} ${x.text} ${x.tag}`).includes(q));
    if (!found.length) return '';
    const shown = home && !q ? found.slice(0, HOME_MAX) : found;
    return `<section class="mkt__section"><div class="card__head"><h2 class="card__title">${esc(s.title)}</h2>${home ? `<a href="#${s.tab}" aria-label="Ver todo: ${esc(s.title)}">Ver todo</a>` : ''}</div><div class="wfc__gallery mkt__gallery">${shown.map(cardHtml).join('')}</div></section>`;
  }).join('');
  root.querySelector('#market-body').innerHTML = (home && !q ? heroHtml() : '') + (blocks || `<p class="empty" role="status">No hay resultados para «${esc(state.q.trim())}».</p>`);
  root.querySelectorAll('.tabs__tab').forEach((t) => {
    const on = t.dataset.tab === state.tab;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-selected', String(on));
  });
}

root.innerHTML = `
  <div class="page-head">
    <h1 class="page-title">Mercado de Omni</h1>
    <div class="page-head__actions">
      <div class="search search--pill"><input type="search" id="market-q" placeholder="Buscar en el mercado" aria-label="Buscar en el mercado" autocomplete="off" /><span class="ico ico--search" aria-hidden="true"></span></div>
      <div class="menu"><button class="btn btn--ghost" type="button" aria-haspopup="true">Gestión <span class="caret"></span></button><div class="menu__panel menu__panel--right">
        <a class="menu__item" href="../settings/#int-connected">Aplicaciones conectadas</a>
        <a class="menu__item" href="../automation/">Mis workflows</a>
        <a class="menu__item" href="../templates/">Mis plantillas de mensaje</a>
        <a class="menu__item" href="../sequences/">Mis secuencias</a>
      </div></div>
      <div class="menu"><button class="btn btn--ghost" type="button" aria-haspopup="true">Crear <span class="caret"></span></button><div class="menu__panel menu__panel--right">
        <a class="menu__item" href="../automation/create/">Crear workflow</a>
        <a class="menu__item" href="../templates/?new=1">Crear plantilla de mensaje</a>
        <a class="menu__item" href="../sequences/create/">Crear secuencia</a>
      </div></div>
    </div>
  </div>
  <nav class="tabs" role="tablist" aria-label="Secciones del mercado">${TABS.map(([k, l]) => `<button class="tabs__tab" type="button" role="tab" data-tab="${k}">${l}</button>`).join('')}</nav>
  <div id="market-body"></div>`;

root.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { location.hash = tab.dataset.tab; return; }
  const app = e.target.closest('[data-app]');
  if (app) recordAppVisit(app.dataset.app);
});
root.querySelector('#market-q').addEventListener('input', (e) => { state.q = e.target.value; renderBody(); });
window.addEventListener('hashchange', () => { state.tab = tabFromHash(); renderBody(); });

apps = appList().map((a) => ({ ...a, loading: true }));
renderBody();
wireMenus(root);
connectionSummary().then((rows) => { apps = rows; renderBody(); });
