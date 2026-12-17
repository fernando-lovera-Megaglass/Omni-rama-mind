// «Crear panel» (reports/create/): un panel desde cero o a partir de una plantilla. Cada plantilla reúne informes
// predeterminados de Omni (src/report-catalog.js); al elegirla se pide el nombre, las etiquetas y el acceso.
// Pedido del usuario con capturas, 17-dic-2026. Hecho por: Orlando Genaro Flores.
import { applyTheme } from './theme.js';
import { ACT_ICONS } from './action-icons.js';
import { createDashboardStore } from './dashboards.js';
import { dbIdle } from './data.js';
import { CARDS, PANEL_TEMPLATES, canEditPanel, canViewPanel, panelFrom, setTags, sharedPanels } from './report-catalog.js';
import { openPanelForm } from './panel-form.js';

applyTheme();
const root = document.getElementById('panel-create');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const store = createDashboardStore(localStorage, { shared: sharedPanels, canView: canViewPanel, canEdit: canEditPanel });
let query = '';

// Miniatura: un dibujo por cada uno de los cuatro primeros informes.
const DRAW = {
  kpi: '<path d="M6 12h20M6 26h14" stroke-width="5"/><path d="M36 12h18M36 26h12" stroke-width="5"/>',
  line: '<path d="m4 30 12-12 12 7 12-15 16 6" stroke-width="2.5"/>',
  bars: '<path d="M9 34V20M20 34V8M31 34V16M42 34V11M53 34V22" stroke-width="6"/>',
  rows: '<path d="M5 8h46M5 17h30M5 26h38M5 35h18" stroke-width="5"/>',
  table: '<path d="M5 7h50M5 16h50M5 25h50M5 34h50" stroke-width="2.5" stroke-dasharray="14 4"/>',
  donut: '<circle cx="30" cy="20" r="12" stroke-width="7"/>',
};
const thumb = (t) => {
  const kinds = [...(t.kpis ? ['kpi'] : []), ...t.cards.map((k) => CARDS[k].kind)].slice(0, 4);
  return `<span class="rp__thumb" aria-hidden="true">${kinds.map((k) => `<svg viewBox="0 0 60 40" fill="none" stroke="currentColor">${DRAW[k]}</svg>`).join('')}</span>`;
};
const card = (t) => `<button class="wfc__card rp__template" type="button" data-template="${esc(t.id)}" aria-haspopup="dialog">${thumb(t)}<span class="rp__templatetext"><strong>${esc(t.name)}</strong><span class="muted">${esc(t.text)}</span><span title="${esc(t.cards.map((k) => CARDS[k].name).join('\n'))}">Incluye ${t.cards.length} informes predeterminados <span class="viz-info">${ACT_ICONS.info}</span></span></span></button>`;
const section = (title, items) => (items.length ? `<section class="mkt__section"><h2 class="card__title">${title}</h2><div class="rp__templates">${items.map(card).join('')}</div></section>` : '');

function renderBody() {
  const q = norm(query.trim());
  const found = PANEL_TEMPLATES.filter((t) => !q || norm(`${t.name} ${t.text} ${t.cards.map((k) => CARDS[k].name).join(' ')}`).includes(q));
  root.querySelector('[role="status"]').textContent = found.length ? `1-${found.length} de ${found.length} resultados` : '0 resultados';
  root.querySelector('#panel-create-body').innerHTML = `${q ? '' : '<section class="mkt__section"><h2 class="card__title">Crear paneles desde cero</h2><button class="wfc__card rp__blank" type="button" data-template="" aria-haspopup="dialog"><strong>+ Nuevo panel</strong></button></section>'}
    ${section('Plantillas sugeridas', found.filter((t) => t.suggested))}${section('Todas las plantillas', found.filter((t) => !t.suggested))}
    ${found.length ? '' : `<p class="empty">No hay plantillas que coincidan con «${esc(query.trim())}».</p>`}`;
}

root.innerHTML = `<header class="rp__bar"><a class="btn btn--ghost btn--sm" href="../list/">Salir</a><h1>Crear panel</h1></header>
  <div class="rp__create"><aside class="rp__side"><p role="status"></p>
    <div class="search"><span class="ico ico--search" aria-hidden="true"></span><input type="search" placeholder="Buscar plantillas" aria-label="Buscar plantillas" /></div></aside>
    <main class="rp__main" id="panel-create-body"></main></div>`;
root.querySelector('input').addEventListener('input', (e) => { query = e.target.value; renderBody(); });
root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-template]');
  if (!b) return;
  const template = PANEL_TEMPLATES.find((t) => t.id === b.dataset.template);
  openPanelForm({
    title: 'Crear panel', submit: 'Crear panel', panel: { name: template ? template.name : '' },
    onSave: ({ name, tags, access }) => {
      const made = store.create(name, true, { ...panelFrom(template), access, created: new Date().toISOString() });
      if (tags.length) setTags(`panel:${made.id}`, tags);
      // Se guarda en la cuenta: hay que esperar a que termine antes de cambiar de página.
      dbIdle().then(() => location.assign(`../?dash=${encodeURIComponent(made.id)}`));
    },
  });
});
renderBody();
