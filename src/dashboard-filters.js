// Filtros del panel «Ventas Extranjero» (Informes): la barra «Filtros rápidos», el panel lateral «Filtros avanzados»
// (periodo, año fiscal, propietario, pipeline y condiciones de negocio) y el formulario de metas mensuales. Todo se
// guarda con el panel y se aplica al momento. Pedido del usuario con capturas, 17-dic-2026.
// Hecho por: Orlando Genaro Flores.
import { dealPipelineDefs, homeCurrency } from './data.js';
import { PRESETS, resolvePeriod, fiscalStartName, ownerNames, readyConditions, salesGoals, saveSalesGoals } from './sales-dashboard.js';
import { createFilterEditor, newCondition } from './filter-editor.js';
import { toast } from './shell.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const QUICK = [['preset', 'Frecuencia'], ['owner', 'Propietario del negocio'], ['pipeline', 'Pipeline']];
const EMPTY = { preset: '', from: '', to: '', fiscal: false, owner: '', pipeline: '', quick: ['owner', 'pipeline'], conditions: [] };
const pipelines = () => dealPipelineDefs().map((p) => p.name);

// Los filtros guardados, listos para usar: un pipeline que ya no existe deja de filtrar.
export function readFilters(saved) {
  const s = { ...EMPTY, ...(saved || {}) };
  if (s.pipeline && !pipelines().includes(s.pipeline)) s.pipeline = '';
  return { ...s, period: resolvePeriod(s.preset, s) };
}
export const appliedCount = (s) => (s.period ? 1 : 0) + (s.owner ? 1 : 0) + (s.pipeline ? 1 : 0) + readyConditions(s.conditions).length;

// `get` devuelve los filtros guardados del panel abierto (o null si ese panel no los usa); `save` guarda un cambio.
export function mountDashboardFilters({ bar, get, save }) {
  let tab = 'applied';
  let conditions = [];
  const options = (key, value) => {
    const list = key === 'preset' ? PRESETS : (key === 'owner' ? ownerNames() : pipelines()).map((n) => [n, n]);
    const none = key === 'preset' ? 'No definido' : 'Todos';
    const missing = value && !list.some(([v]) => v === value) ? [[value, value]] : [];
    return `<option value="">${none}</option>${[...list, ...missing].map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}`;
  };
  const select = (key, s) => `<select data-dash-filter="${key}">${options(key, s[key])}</select>`;
  const dates = (s) => (s.preset === 'custom' ? `<div class="dashf__dates"><label class="field"><span>Desde</span><input type="date" data-dash-filter="from" value="${esc(s.from)}" /></label><label class="field"><span>Hasta</span><input type="date" data-dash-filter="to" value="${esc(s.to)}" /></label></div>` : '');

  // ---------- barra ----------
  function render() {
    const saved = get();
    bar.hidden = !saved;
    if (!saved) { bar.innerHTML = ''; close(); return; }
    const s = readFilters(saved);
    const n = appliedCount(s);
    bar.innerHTML = `<button class="link-btn" type="button" data-dash-open="quick">Filtros rápidos</button>
      ${QUICK.filter(([k]) => s.quick.includes(k)).map(([k, l]) => `<label class="dashf__quick"><span class="muted">${esc(l)}</span>${select(k, s).replace('<select', '<select class="funnel__select"')}</label>`).join('')}
      <button class="btn btn--ghost btn--sm" type="button" data-dash-open="applied" aria-haspopup="dialog"><span class="ico ico--filter" aria-hidden="true"></span> Filtros avanzados${n ? ` (${n})` : ''}</button>
      <button class="btn btn--ghost btn--sm dashf__goals" type="button" data-dash-goals aria-haspopup="dialog">Metas</button>`;
  }
  const change = (patch) => { save(patch); render(); };
  function onFilter(e) {
    const el = e.target.closest('[data-dash-filter]');
    if (!el) return;
    const key = el.dataset.dashFilter;
    change({ [key]: el.type === 'checkbox' ? el.checked : el.value });
    if (drawer.contains(el)) { if (key === 'preset') renderTab(); else renderTabs(); }
  }

  // ---------- panel lateral ----------
  const drawer = document.createElement('div');
  drawer.className = 'drawer';
  drawer.id = 'dash-filters-drawer';
  drawer.setAttribute('aria-hidden', 'true');
  document.body.append(drawer);
  let back = null;
  function open(html, label, wide) {
    back = document.activeElement;
    drawer.innerHTML = `<div class="drawer__panel${wide ? ' drawer__panel--adv' : ''}" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    drawer.querySelector('.drawer__close').focus();
  }
  function close() {
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = '';
    if (back && back.isConnected) back.focus(); else bar.querySelector('[data-dash-open="applied"]')?.focus();
  }
  const head = (title) => `<div class="drawer__head"><h2>${title}</h2><button class="drawer__close" type="button" data-dash-close aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>`;
  function openFilters(which) {
    tab = which;
    conditions = structuredClone(get().conditions || []);
    open(`${head('Filtros avanzados')}<div class="drawer__body"><nav class="tabs" role="tablist" aria-label="Filtros del panel"></nav><div class="dashf__tab"></div></div>
      <div class="drawer__foot"><button class="btn btn--ghost" type="button" data-dash-close>Cerrar</button></div>`, 'Filtros avanzados', true);
    renderTab();
  }
  function renderTabs() {
    const n = appliedCount(readFilters(get()));
    drawer.querySelector('.tabs').innerHTML = [['applied', `Filtros aplicados (${n})`], ['quick', 'Filtros rápidos']].map(([k, l]) => `<button class="tabs__tab${tab === k ? ' is-active' : ''}" type="button" role="tab" aria-selected="${tab === k}" data-dash-tab="${k}">${l}</button>`).join('');
  }
  function renderTab() {
    renderTabs();
    const s = readFilters(get());
    const box = drawer.querySelector('.dashf__tab');
    if (tab === 'quick') {
      box.innerHTML = `<p class="muted">Elige los filtros que quieres tener a la vista, encima de las gráficas.</p>${QUICK.map(([k, l]) => `<label class="dashf__check"><input type="checkbox" data-dash-quick="${k}" ${s.quick.includes(k) ? 'checked' : ''} /> ${esc(l)}</label>`).join('')}`;
      return;
    }
    box.innerHTML = `<div class="dashf__row"><label class="field"><span>Frecuencia</span>${select('preset', s)}</label>${s.preset ? '<button class="link-btn" type="button" data-dash-clear>Borrar</button>' : ''}</div>
      ${dates(s)}
      <p class="muted">${s.preset ? 'Todas las gráficas usan este periodo.' : 'Sin definir, cada gráfica usa su propio periodo.'}</p>
      <label class="dashf__check"><input type="checkbox" data-dash-filter="fiscal" ${s.fiscal ? 'checked' : ''} /> Usar año fiscal <span class="muted">(empieza en ${esc(fiscalStartName().toLowerCase())}; aplica a «Este año completo» y «Año pasado»)</span></label>
      <label class="field"><span>Propietario del negocio</span>${select('owner', s)}</label>
      <label class="field"><span>Pipeline</span>${select('pipeline', s)}</label>
      <div id="dash-conditions"></div>
      <button class="link-btn" type="button" data-dash-add>+ Agregar filtro</button>`;
    if (conditions.length) mountEditor();
  }
  // El mismo editor de condiciones de las listas («Y» dentro del grupo, «O» entre grupos), sobre los negocios.
  let editor = null;
  function mountEditor() {
    drawer.querySelector('[data-dash-add]').hidden = true;
    editor = createFilterEditor({
      type: 'deals', singular: 'Negocio', container: drawer.querySelector('#dash-conditions'), get: () => conditions,
      set: (c) => { conditions = c; }, onChange: () => { change({ conditions: structuredClone(conditions.filter((c) => c.key)) }); renderTabs(); },
    });
    editor.render();
    drawer.querySelector('#dash-conditions').insertAdjacentHTML('afterend', '<p class="muted dashf__hint">Estas condiciones se aplican a las gráficas de negocios.</p><button class="link-btn" type="button" data-dash-group>+ Agregar grupo (O)</button>');
  }

  // ---------- metas ----------
  function openGoals() {
    const s = readFilters(get() || {});
    const list = pipelines();
    open(`${head('Metas mensuales')}<form class="drawer__body" id="dash-goals" novalidate></form>
      <div class="drawer__foot"><button class="btn btn--primary" type="submit" form="dash-goals">Guardar</button><button class="btn btn--ghost" type="button" data-dash-close>Cancelar</button></div>`, 'Metas mensuales');
    renderGoals(s.pipeline || list[0] || '', list);
  }
  function renderGoals(pipeline, list) {
    const g = salesGoals()[pipeline] || {};
    const input = (attr, value) => `<input type="number" min="0" step="any" inputmode="decimal" ${attr} value="${Number(value) || ''}" placeholder="0" />`;
    drawer.querySelector('#dash-goals').innerHTML = `<label class="field"><span>Pipeline</span><select name="pipeline">${list.map((n) => `<option ${n === pipeline ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <p class="muted">Importes por mes, en ${esc(homeCurrency())}. Los ve todo el equipo.</p>
      <label class="field"><span>Meta del equipo</span>${input('name="team"', g.team)}<small class="muted">Si la dejas vacía, se usa la suma de los vendedores.</small></label>
      ${ownerNames().map((o) => `<label class="field"><span>${esc(o)}</span>${input(`data-goal-owner="${esc(o)}"`, (g.owners || {})[o])}</label>`).join('')}
      <p role="alert"></p>`;
  }

  // ---------- eventos ----------
  const inBar = (e) => { if (e.target.closest('[data-dash-filter]')) onFilter(e); };
  bar.addEventListener('change', inBar);
  drawer.addEventListener('change', (e) => {
    const quick = e.target.closest('[data-dash-quick]');
    if (quick) { change({ quick: QUICK.map(([k]) => k).filter((k) => drawer.querySelector(`[data-dash-quick="${k}"]`).checked) }); return; }
    if (e.target.name === 'pipeline' && e.target.closest('#dash-goals')) { renderGoals(e.target.value, pipelines()); return; }
    inBar(e);
  });
  drawer.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const inputs = [...form.querySelectorAll('input')];
    if (inputs.some((i) => (i.validity && i.validity.badInput) || Number(i.value) < 0)) { form.querySelector('[role="alert"]').textContent = 'Escribe importes de cero en adelante.'; return; }
    saveSalesGoals(form.elements.pipeline.value, { team: form.elements.team.value, owners: Object.fromEntries([...form.querySelectorAll('[data-goal-owner]')].map((i) => [i.dataset.goalOwner, i.value])) });
    close();
    if (get()) change({});
    toast('Metas guardadas');
  });
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer || e.target.closest('[data-dash-close]')) { close(); return; }
    const t = e.target.closest('[data-dash-tab]');
    if (t) { tab = t.dataset.dashTab; renderTab(); return; }
    if (e.target.closest('[data-dash-clear]')) { change({ preset: '', from: '', to: '' }); renderTab(); return; }
    if (e.target.closest('[data-dash-add]')) { conditions = [newCondition(0)]; mountEditor(); return; }
    if (e.target.closest('[data-dash-group]')) editor.addGroup();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) close(); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dash-open]');
    if (b) openFilters(b.dataset.dashOpen);
    else if (e.target.closest('[data-dash-goals]')) openGoals();
  });
  return { render, openGoals };
}

// ---------- globo con las cifras al pasar el ratón o con el teclado ----------
export function mountVizTips(root) {
  const box = document.createElement('div');
  box.className = 'viz-tip';
  box.setAttribute('role', 'tooltip');
  box.hidden = true;
  document.body.append(box);
  const hide = () => { box.hidden = true; };
  const show = (el, x, y) => {
    const { title, rows } = JSON.parse(el.dataset.vizTip);
    const strong = document.createElement('strong');
    strong.textContent = title;
    box.replaceChildren(strong, ...rows.map(([value, label, color, mod]) => {
      const row = document.createElement('span');
      const name = document.createElement('span');
      const b = document.createElement('b');
      name.textContent = label;
      b.textContent = value;
      if (color) {
        const key = document.createElement('i');
        key.className = `viz-key${mod ? ` viz-key--${mod}` : ''}`;
        key.style.setProperty('--k', color);
        row.append(key);
      }
      row.append(name, b);
      return row;
    }));
    box.hidden = false;
    const r = box.getBoundingClientRect();
    box.style.left = `${Math.max(8, Math.min(x + 16, window.innerWidth - r.width - 8))}px`;
    box.style.top = `${Math.max(8, y - r.height - 8)}px`;
  };
  root.addEventListener('pointermove', (e) => { const el = e.target.closest('[data-viz-tip]'); if (el) show(el, e.clientX, e.clientY); else hide(); });
  root.addEventListener('pointerleave', hide);
  root.addEventListener('focusin', (e) => { const el = e.target.closest('[data-viz-tip]'); if (el) { const r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.top); } else hide(); });
  root.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, { passive: true });
  return { hide };
}
