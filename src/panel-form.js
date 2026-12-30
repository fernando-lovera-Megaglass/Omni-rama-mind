// Panel lateral «Crear panel» / «Editar panel»: nombre, etiquetas y quién puede tener acceso. Lo usan «Crear panel»
// (reports/create/) e «Informes» (reports/list/). Pedido del usuario con captura, 17-dic-2026.
// Hecho por: Orlando Genaro Flores.
import { OWNERS, settingsLive } from './data.js';
import { availableTeams } from './layout-defaults.js';
import { supabase } from './supabaseClient.js';
import { ACCESS, allTags, newAccess } from './report-catalog.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Un panel lateral con su velo: `html` es el contenido de .drawer__panel. Devuelve { el, close }.
export function openDrawer({ title, body, foot, onClose = () => {} }) {
  const back = document.activeElement;
  const el = document.createElement('div');
  el.className = 'drawer is-open';
  el.innerHTML = `<form class="drawer__panel" role="dialog" aria-modal="true" aria-label="${esc(title)}" novalidate>
    <div class="drawer__head"><h2>${esc(title)}</h2><button class="drawer__close" type="button" data-drawer-close aria-label="Cerrar"><span class="ico ico--close" aria-hidden="true"></span></button></div>
    <div class="drawer__body">${body}</div><div class="drawer__foot">${foot}</div></form>`;
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() {
    el.remove();
    document.removeEventListener('keydown', onKey);
    if (back && back.isConnected) back.focus();
    onClose();
  }
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-drawer-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(el);
  (el.querySelector('input, select') || el.querySelector('.drawer__close')).focus();
  return { el, close };
}

// Las etiquetas se escriben separadas por comas; las que ya existen se agregan con un clic.
export const tagsField = (tags) => {
  const known = allTags();
  return `<div class="field"><label for="rp-tags">Etiquetas</label><input id="rp-tags" name="tags" value="${esc(tags.join(', '))}" placeholder="Escríbelas separadas por comas" autocomplete="off" />
    ${known.length ? `<div class="rp__tags">${known.map((t) => `<button class="tag tag--none" type="button" data-add-tag="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : ''}</div>`;
};
export const readTags = (form) => form.elements.tags.value.split(',').map((t) => t.trim()).filter(Boolean);
export function wireTags(form) {
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add-tag]');
    if (b && !readTags(form).includes(b.dataset.addTag)) form.elements.tags.value = [...readTags(form), b.dataset.addTag].join(', ');
  });
}

// Las personas que se pueden asignar: con sesión, los miembros activos de la cuenta por su correo; en modo demo, los
// propietarios de ejemplo.
async function people() {
  if (!settingsLive()) return OWNERS.filter((o) => o !== 'Sin asignar').map((name) => ({ id: name, label: name }));
  const { data, error } = await supabase.from('team_members').select('email').eq('active', true).order('email');
  if (error) throw error;
  return data.filter((m) => m.email).map((m) => ({ id: m.email, label: m.email }));
}

// `onSave({ name, tags, access })` puede lanzar un error: se muestra y el panel lateral sigue abierto.
export function openPanelForm({ title, submit, panel = {}, tags = [], intro = '', onSave }) {
  const a = panel.access || { mode: 'edit' };
  const { el, close } = openDrawer({
    title,
    body: `${intro ? `<p class="muted">${esc(intro)}</p>` : ''}
      <label class="field"><span>Nombre del panel *</span><input name="name" maxlength="120" value="${esc(panel.name || '')}" autocomplete="off" /></label>
      ${tagsField(tags)}
      <fieldset class="share-field"><legend class="card__title">¿Quiénes pueden tener acceso a este panel?</legend>
        <p class="muted">Elige quién puede verlo y quién puede editarlo.</p>
        ${ACCESS.map(([k, l]) => `<label class="radio"><input type="radio" name="mode" value="${k}" ${a.mode === k ? 'checked' : ''} /><span>${esc(l)}</span></label>`).join('')}
      </fieldset>
      <div data-assign hidden></div>
      <p role="alert"></p>`,
    foot: `<button class="btn btn--primary" type="submit">${esc(submit)}</button><button class="btn btn--ghost" type="button" data-drawer-close>Cancelar</button>`,
  });
  const form = el.querySelector('form');
  const assign = el.querySelector('[data-assign]');
  const alert = el.querySelector('[role="alert"]');
  const button = el.querySelector('[type="submit"]');
  const mode = () => form.querySelector('[name="mode"]:checked').value;
  const checks = (title_, name, items, chosen) => `<fieldset class="share-field"><legend class="card__title">${title_}</legend>${items.map(({ id, label }) => `<label class="dashf__check"><input type="checkbox" name="${name}" value="${esc(id)}" ${chosen.includes(id) ? 'checked' : ''} /> ${esc(label)}</label>`).join('') || '<p class="muted">No hay ninguno.</p>'}</fieldset>`;
  let loaded = false;
  async function paint() {
    button.disabled = !form.elements.name.value.trim();
    assign.hidden = mode() !== 'assign';
    if (assign.hidden || loaded) return;
    loaded = true;
    assign.innerHTML = '<p class="muted">Cargando equipos y usuarios…</p>';
    let users = [];
    let problem = '';
    try { users = await people(); } catch (error) { problem = `<p role="alert">No se pudieron leer los usuarios: ${esc(error.message)}</p>`; }
    assign.innerHTML = `<p class="muted">Podrán ver y editar el panel.</p>${checks('Equipos', 'team', availableTeams().map((t) => ({ id: t, label: t })), a.teams || [])}${problem || checks('Usuarios', 'user', users, [...(a.emails || []), ...(a.users || [])])}`;
  }
  wireTags(form);
  form.addEventListener('input', paint);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    if (!name) return;
    const picked = (n) => [...form.querySelectorAll(`[name="${n}"]:checked`)].map((i) => i.value);
    const users = picked('user');
    if (mode() === 'assign' && !users.length && !picked('team').length) { alert.textContent = 'Elige al menos un equipo o un usuario.'; return; }
    const who = mode() === 'assign' ? { teams: picked('team'), emails: users.filter((u) => u.includes('@')), users: users.filter((u) => !u.includes('@')) } : {};
    // Al editar se conserva quién lo creó.
    const access = { ...newAccess(mode(), who), ...(panel.access ? { owner: panel.access.owner, ownerEmail: panel.access.ownerEmail } : {}) };
    try { onSave({ name, tags: readTags(form), access }); close(); } catch (error) { alert.textContent = error.message; }
  });
  paint();
}
