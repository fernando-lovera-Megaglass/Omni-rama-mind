import { validatePropertyValues } from './data.js';
// "Crear contacto" as in the original: a slide-over panel on the right of the Contactos list (no page
// change) with the fields in the original's order, Crear / Crear y agregar otro disabled until Nombre and
// Apellidos are filled, duplicate detection while typing (Supabase ilike, or the local records), a warning
// when the e-mail already belongs to a contact, and the insert through data.js (the contacts table).
import { addRecord, allContacts, allCompanies, OWNERS, TODAY, strip, currentOwnerName, dbIsLive, isLazy, searchRecords } from './data.js';
import { formCustomProperties, propertyMap } from './properties.js';
import { supabase } from './supabaseClient.js';
import { toast, recordToastAction } from './shell.js';
import { authEnabled, currentUser } from './auth.js';
import { enhanceOwnerSelects, refreshOwnerSelects } from './owner-select.js';
import { enhancePhoneInputs, refreshPhoneInputs } from './phone.js';
import { applyCreateFields, editFormLinkHtml } from './create-form-fields.js';
import { anchorFixedPanel } from './fixed-anchor.js';

export const BUYING_ROLES = ['Persona que toma la decisión', 'Influenciador', 'Usuario final', 'Otro'];
export const COUNTRIES = ['España', 'México', 'Estados Unidos', 'Colombia', 'Portugal', 'Argentina', 'Chile', 'Perú'];
// [name, label, kind, required]
export const FIELDS = [
  ['email', 'Correo', 'email'],
  ['first', 'Nombre', 'text', true],
  ['last', 'Apellidos', 'text', true],
  ['jobTitle', 'Cargo', 'text'],
  ['company', 'Empresa', 'company'],
  ['owner', 'Propietario del contacto', 'owner'],
  ['state', 'Estado o región', 'text'],
  ['country', 'País/región', 'country'],
  ['phone', 'Número de teléfono', 'tel'],
  ['mobilephone', 'Número de móvil', 'tel'],
  ['hs_buying_role', 'Rol de compra', 'role'],
];
export const HINT = 'Comienza por escribir el nombre del Contacto, su correo o ambos.';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// The owner that corresponds to the signed-in person: their real owner name (team_members) when it is an option,
// else the owner matched by first name; the first owner otherwise.
export function ownerForUser(user) {
  const owners = OWNERS.filter((o) => o !== 'Sin asignar');
  const mine = currentOwnerName();
  if (owners.includes(mine)) return mine;
  const local = strip(String((user && user.email) || '').split('@')[0]);
  const hit = owners.find((o) => local && local.startsWith(strip(o.split(' ')[0])));
  return hit || owners[0];
}

let searchClient = supabase;
export const setSearchClient = (c) => { searchClient = c; };
const clean = (s) => String(s || '').trim().replace(/[%,()\\'"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
// Contacts whose name or e-mail looks like what is being typed (up to `limit`).
export async function findSimilar({ name, email }, limit = 5) {
  const n = clean(name);
  const e = clean(email);
  if (!n && !e) return [];
  if (searchClient) {
    const parts = [];
    if (n) parts.push(`name.ilike.%${n}%`);
    if (e) parts.push(`email.ilike.%${e}%`);
    const { data, error } = await searchClient.from('contacts').select('id,name,email').or(parts.join(',')).order('id').limit(limit);
    if (error) throw error;
    return data || [];
  }
  const nn = strip(n);
  const ee = strip(e);
  return allContacts().filter((c) => (nn && strip(c.name).includes(nn)) || (ee && strip(c.email).includes(ee))).slice(0, limit).map((c) => ({ id: c.id, name: c.name, email: c.email }));
}
// The contact that already uses this e-mail (exact, case-insensitive), or null.
export async function findByEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return null;
  if (searchClient) {
    const { data, error } = await searchClient.from('contacts').select('id,name,email').ilike('email', e).limit(1);
    if (error) throw error;
    return (data && data[0]) || null;
  }
  return allContacts().find((c) => String(c.email || '').toLowerCase() === e) || null;
}
// Companies whose name or domain contains the text (up to `limit`): server search when the companies table is
// lazy (the real account does not download it whole), the in-memory list otherwise.
export async function findCompanies(q, limit = 8) {
  const k = String(q || '').trim();
  if (!k) return [];
  if (dbIsLive() && supabase && isLazy('companies')) {
    try {
      const rows = await searchRecords('companies', k, limit);
      if (rows.length) return rows.map((c) => ({ id: c.id, name: c.name, domain: c.domain || '' }));
    } catch { /* the in-memory filter below is the fallback */ }
  }
  const kk = strip(k);
  return allCompanies().filter((c) => strip(c.name).includes(kk) || strip(c.domain || '').includes(kk)).slice(0, limit).map((c) => ({ id: c.id, name: c.name, domain: c.domain || '' }));
}
export const normalizeContact = (d) => ({
  ...d,
  name: `${d.first || ''} ${d.last || ''}`.trim() || 'Sin nombre',
  status: 'new',
  owner: d.owner || 'Sin asignar',
  lifecycle: d.lifecycle || 'Lead',
  source: 'Creación manual',
  lastActivity: TODAY.toISOString(),
});

function fieldHtml([name, label, kind, required]) {
  const req = required ? ' <span class="cc-req" aria-hidden="true">*</span>' : '';
  const lab = `<span>${esc(label)}${req}</span>`;
  if (kind === 'owner') return `<label class="field">${lab}<select name="${name}">${OWNERS.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select></label>`;
  if (kind === 'country') return `<label class="field">${lab}<select name="${name}">${choiceOptions(catalogChoices('contacts', name, COUNTRIES))}</select></label>`;
  if (kind === 'role') return `<label class="field">${lab}<select name="${name}">${choiceOptions(catalogChoices('contacts', name, BUYING_ROLES))}</select></label>`;
  // The company field keeps the chosen company's id in a data attribute; a name typed by hand (no pick)
  // means «create or resolve on save» (resolveContactCompanyName of src/data.js).
  if (kind === 'company') return `<label class="field">${lab}<input name="${name}" type="text" autocomplete="off" data-company-input placeholder="Buscar o crear la empresa" /></label>`;
  return `<label class="field">${lab}<input name="${name}" type="${kind}" ${required ? 'required aria-required="true"' : ''} autocomplete="off" /></label>`;
}
// Custom properties flagged "visible" in Configuración › Propiedades are asked for after the standard fields.
const INPUT_TYPE = { number: 'number', currency: 'number', percent: 'number', score: 'number', date: 'date', datetime: 'datetime-local', email: 'email', phone: 'tel', url: 'url' };
export function customFieldHtml(p) {
  const lab = `<span>${esc(p.label)}${p.required ? ' *' : ''}</span>`;
  // Files are attached from the record and computed kinds are filled by the system: not asked for here.
  if (['file', 'calculation', 'rollup', 'sync'].includes(p.kind)) return '';
  if (p.kind === 'user') return `<label class="field" data-custom="${esc(p.key)}">${lab}<select name="${esc(p.key)}" data-owner-select><option value="">--</option>${OWNERS.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select></label>`;
  if (p.kind === 'enum' || p.kind === 'bool') return `<label class="field" data-custom="${esc(p.key)}">${lab}<select name="${esc(p.key)}">${choiceOptions({ choices: p.choices || (p.options || (p.kind === 'bool' ? ['Sí', 'No'] : [])).map((o) => [o, o]), def: p.defaultValue || '' })}</select></label>`;
  return `<label class="field" data-custom="${esc(p.key)}">${lab}<input name="${esc(p.key)}" type="${INPUT_TYPE[p.kind] || 'text'}" ${p.kind === 'number' || p.kind === 'currency' ? 'step="any"' : ''} autocomplete="off" /></label>`;
}
// The catalog entry carries the edited options and the default value (Configuración › Propiedades).
export const customFieldsHtml = (type) => { const map = propertyMap(type); return formCustomProperties(type).map((p) => customFieldHtml({ ...p, ...(map[p.key] || {}) })).join(''); };
// Options of a standard select of the create panels: the catalog's edited choices (Configuración › Propiedades)
// when the person changed them, else the panel's own list; with the default value, if any.
export function catalogChoices(type, key, fallback) {
  const p = propertyMap(type)[key];
  return { choices: p && p.overridden && p.choices ? p.choices : fallback.map((c) => [c, c]), def: p && p.defaultValue ? String(p.defaultValue) : '' };
}
export const choiceOptions = ({ choices, def }) => `<option value="">--</option>${choices.map(([v, l]) => `<option value="${esc(v)}"${def && String(v) === def ? ' selected' : ''}>${esc(l)}</option>`).join('')}`;

export function mountCreateContact({ root = document.getElementById('list-root') || document.body, list = null, onCreated = null, debounceMs = 300, recordHref = (id) => `./record/?id=${id}` } = {}) {
  const el = document.createElement('div');
  el.className = 'slideover';
  el.id = 'cc-panel';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="slideover__scrim" data-cc="cancel"></div>
    <aside class="slideover__panel" role="dialog" aria-modal="true" aria-labelledby="cc-title">
      <header class="slideover__head"><h2 id="cc-title">Crear contacto</h2><button class="slideover__close" type="button" data-cc="cancel" aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></header>
      <form class="slideover__body" id="cc-form" novalidate>
        ${editFormLinkHtml('contacts')}
        ${FIELDS.map(fieldHtml).join('')}
        ${customFieldsHtml('contacts')}
        <div data-create-extra></div>
        <section class="cc-dups" id="cc-dups" aria-live="polite"><p class="cc-dups__hint muted">${HINT}</p></section>
      </form>
      <footer class="slideover__foot">
        <button class="btn btn--primary" type="submit" form="cc-form" id="cc-create" disabled>Crear</button>
        <button class="btn btn--ghost" type="button" id="cc-create-another" disabled>Crear y agregar otro</button>
        <button class="link-btn" type="button" data-cc="cancel">Cancelar</button>
      </footer>
    </aside>`;
  root.appendChild(el);
  enhanceOwnerSelects(el);
  enhancePhoneInputs(el);
  const form = el.querySelector('#cc-form');
  const dups = el.querySelector('#cc-dups');
  const createBtn = el.querySelector('#cc-create');
  const anotherBtn = el.querySelector('#cc-create-another');
  const companyInput = form.elements.company;
  const state = { open: false, busy: false, timer: null, seq: 0 };
  const isOpen = () => state.open;

  // Company autocomplete (pedido del usuario, 29-dic-2026): typing in «Empresa» lists the companies whose
  // name or domain matches (server search when the table is lazy), same floating .snipac list as the
  // composer's recipient search. Picking one keeps its id in the input's dataset; the free option keeps
  // the typed name so resolveContactCompanyName (src/data.js) creates or resolves the company on save.
  let cmp = null; // { el, items, q, active, release }
  const closeCompany = () => { if (cmp) { if (cmp.release) cmp.release(); cmp.el.remove(); cmp = null; } };
  const placeCompany = () => {
    if (!cmp) return;
    const b = companyInput.getBoundingClientRect();
    cmp.el.style.left = `${Math.max(8, Math.min(b.left, (window.innerWidth || 1200) - 328))}px`;
    cmp.el.style.top = `${Math.max(8, Math.min(b.bottom + 2, (window.innerHeight || 800) - 220))}px`;
  };
  const renderCompany = () => {
    const { items, q, active } = cmp;
    const rows = items.map((c, i) => `<button class="snipac__item${i === active ? ' is-active' : ''}" type="button" role="option" aria-selected="${i === active}" data-company="${i}"><strong>${esc(c.name)}</strong><span>${esc(c.domain || 'Sin dominio')}</span></button>`).join('');
    const empty = items.length ? '' : `<div class="snipac__empty muted">Ninguna empresa coincide con «${esc(q)}»</div>`;
    const free = `<button class="snipac__item cc-company__new${active === items.length ? ' is-active' : ''}" type="button" role="option" aria-selected="${active === items.length}" data-company="new"><strong>Crear «${esc(q)}» como empresa nueva</strong><span>Se crea al guardar el contacto</span></button>`;
    cmp.el.innerHTML = `<div class="snipac__title">Empresas <span class="muted">· ${esc(q)}</span></div>${rows}${empty}${free}`;
  };
  const chooseCompany = (i) => {
    if (!cmp) return;
    if (i >= cmp.items.length) delete companyInput.dataset.companyId;
    else { companyInput.value = cmp.items[i].name; companyInput.dataset.companyId = String(cmp.items[i].id); }
    closeCompany();
    companyInput.focus();
    update();
  };
  const searchCompany = async () => {
    const q = companyInput.value.trim();
    if (!q || !isOpen()) { closeCompany(); return; }
    let items;
    try { items = await findCompanies(q); } catch { items = []; }
    if (!isOpen() || companyInput.value.trim() !== q) return; // the typing moved on
    if (!cmp) {
      const list = document.createElement('div');
      list.className = 'snipac cc-company';
      list.setAttribute('role', 'listbox');
      list.addEventListener('mousedown', (e) => { e.preventDefault(); });
      list.addEventListener('click', (e) => { const b = e.target.closest('[data-company]'); if (b && cmp) chooseCompany(b.dataset.company === 'new' ? cmp.items.length : Number(b.dataset.company)); });
      document.body.appendChild(list);
      cmp = { el: list, items: [], q: '', active: 0, release: anchorFixedPanel({ anchor: companyInput, place: placeCompany, close: closeCompany, alive: () => Boolean(cmp) }) };
    }
    cmp.items = items;
    cmp.q = q;
    cmp.active = 0;
    renderCompany();
    placeCompany();
  };
  let companyTimer = null;
  const scheduleCompany = () => { clearTimeout(companyTimer); companyTimer = setTimeout(searchCompany, debounceMs); };
  companyInput.addEventListener('keydown', (e) => {
    if (!cmp) return;
    const count = cmp.items.length + 1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cmp.active = (cmp.active + (e.key === 'ArrowDown' ? 1 : count - 1)) % count; renderCompany(); }
    else if (e.key === 'Enter') { e.preventDefault(); chooseCompany(cmp.active); }
    else if (e.key === 'Escape') { e.stopPropagation(); closeCompany(); }
  });

  const read = () => {
    const d = { lifecycle: state.lifecycle || 'Lead' };
    new FormData(form).forEach((v, k) => { const s = String(v).trim(); if (s) d[k] = s; });
    if (d.company && companyInput.dataset.companyId) d.companyId = Number(companyInput.dataset.companyId);
    return d;
  };
  const complete = () => Boolean(form.elements.first.value.trim() && form.elements.last.value.trim());
  const update = () => { const ok = complete() && !state.busy; createBtn.disabled = !ok; anotherBtn.disabled = !ok; };
  const busy = (on) => { state.busy = on; update(); };
  const hint = () => { dups.className = 'cc-dups'; dups.innerHTML = `<p class="cc-dups__hint muted">${HINT}</p>`; };
  const showMatches = (rows) => {
    dups.className = 'cc-dups';
    dups.innerHTML = rows.length
      ? `<h4 class="cc-dups__title">Posibles duplicados</h4><ul class="cc-dups__list">${rows.map((r) => `<li><a href="${recordHref(r.id)}" target="_blank" rel="noopener">${esc(r.name || 'Sin nombre')}</a>${r.email ? `<span class="muted">${esc(r.email)}</span>` : ''}</li>`).join('')}</ul>`
      : '<p class="cc-dups__hint muted">No se han encontrado contactos parecidos.</p>';
  };
  const showEmailDup = (dup) => {
    dups.className = 'cc-dups cc-dups--warn';
    dups.innerHTML = `<h4 class="cc-dups__title">Ya existe un contacto con ese correo</h4><p><a href="${recordHref(dup.id)}" target="_blank" rel="noopener">${esc(dup.name || 'Sin nombre')}</a> <span class="muted">${esc(dup.email || '')}</span></p><p class="cc-dups__actions"><a class="btn btn--primary btn--sm" href="${recordHref(dup.id)}">Abrir el existente</a><button class="btn btn--ghost btn--sm" type="button" data-cc="fix-email">Cambiar el correo</button></p>`;
  };
  // Duplicate candidates while typing (debounced); the newest answer wins.
  const search = async () => {
    const d = read();
    const name = [d.first, d.last].filter(Boolean).join(' ');
    if (!name && !d.email) { hint(); return; }
    const seq = (state.seq += 1);
    try {
      const rows = await findSimilar({ name, email: d.email }, 5);
      if (seq === state.seq && isOpen()) showMatches(rows);
    } catch (e) {
      if (seq === state.seq) { dups.className = 'cc-dups'; dups.innerHTML = `<p class="cc-dups__hint muted">No se pudieron buscar duplicados: ${esc(e.message || e)}</p>`; }
    }
  };
  const scheduleSearch = () => { clearTimeout(state.timer); state.timer = setTimeout(search, debounceMs); };

  const reset = () => { form.reset(); delete companyInput.dataset.companyId; closeCompany(); clearTimeout(companyTimer); hint(); update(); setOwner(); };
  const setOwner = () => {
    const sel = form.elements.owner;
    sel.value = ownerForUser(null);
    refreshOwnerSelects(form);
    if (authEnabled()) currentUser().then((u) => { if (u && isOpen()) { sel.value = ownerForUser(u); refreshOwnerSelects(form); } }).catch(() => {});
  };
  function open(prefill) {
    // Board creation keeps its stage even when the form has no lifecycle field.
    state.lifecycle = prefill?.lifecycle || 'Lead';
    reset();
    applyCreateFields('contacts', form, el.querySelector('[data-create-extra]'), customFieldHtml);
    enhanceOwnerSelects(el.querySelector('[data-create-extra]'));
    enhancePhoneInputs(el.querySelector('[data-create-extra]'));
    Object.entries(prefill || {}).forEach(([k, v]) => { if (form.elements[k] && v !== undefined && v !== null) form.elements[k].value = v; });
    refreshOwnerSelects(form);
    refreshPhoneInputs(form);
    update();
    state.open = true;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-slideover');
    setTimeout(() => form.elements.email.focus(), 50);
  }
  function close() {
    state.open = false;
    clearTimeout(state.timer);
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('has-slideover');
    reset();
  }
  async function save(another) {
    if (state.busy || !complete()) return;
    const d = read();
    if (d.email && !EMAIL_RE.test(d.email)) { form.elements.email.focus(); dups.className = 'cc-dups cc-dups--warn'; dups.innerHTML = '<p>Escribe un correo válido o deja el campo vacío.</p>'; return; }
    busy(true);
    try {
      if (d.email) {
        const dup = await findByEmail(d.email);
        if (dup) { showEmailDup(dup); return; }
      }
      await validatePropertyValues('contacts', d);
      const rec = await addRecord('contacts', normalizeContact(d), { waitForSave: true });
      toast('Contacto creado', recordToastAction('contacts', rec.id));
      if (list && typeof list.render === 'function') list.render();
      if (onCreated) onCreated(rec);
      if (another) { reset(); setTimeout(() => form.elements.email.focus(), 0); } else close();
    } catch (e) {
      dups.className = 'cc-dups cc-dups--warn';
      dups.innerHTML = `<p>No se pudo crear el contacto: ${esc(e.message || e)}</p>`;
    } finally {
      busy(false);
    }
  }

  form.addEventListener('input', (e) => {
    update();
    if (['email', 'first', 'last'].includes(e.target.name)) scheduleSearch();
    if (e.target === companyInput) { delete companyInput.dataset.companyId; scheduleCompany(); }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); save(false); });
  anotherBtn.addEventListener('click', () => save(true));
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cc]');
    if (!b) return;
    if (b.dataset.cc === 'cancel') { e.preventDefault(); close(); }
    if (b.dataset.cc === 'fix-email') { hint(); form.elements.email.focus(); form.elements.email.select?.(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) close(); });
  return { open, close, isOpen, el, state };
}
