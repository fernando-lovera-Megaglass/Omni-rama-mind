import { callOutcomes } from './activity-outcomes.js';
// Shared activity form, usable without booting a record page.
import { TODAY, getSetting, dbIsLive, allContacts, allCompanies, allDeals, allTickets, ticketStatusIsClosed, strip } from './data.js';
import { assistSearch } from './picker-assist.js';
import { ACTIVITY_COMPANY_SETTING, ACTIVITY_RULES_SETTING, activityAssociations, activityRule } from './activity-associations.js';
import { OBJECT_ICONS } from './action-icons.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CONFIG = Object.fromEntries(Object.entries({ contacts: 'contacto', companies: 'empresa', deals: 'negocio', tickets: 'ticket', tasks: 'tarea' }).map(([type, singular]) => [type, { singular, title: r => r.name }]));
const MEETING_LOCS = ['Llamada telefónica', 'Videoconferencia', 'Dirección'];
const LOG_DURATIONS = [5, 10, 15, 30, 45, 60];
const LOG_KINDS = { note: 'nota', call: 'llamada', meeting: 'reunión', email: 'correo', message: 'mensaje' };
const localDateStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const localTimeStr = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
function plusBusinessDays(n) {
  const d = new Date();
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) added += 1;
  }
  return d;
}
export function logAssociationsHtml(type, rec, kind = 'note', destinationContactId) {
  const cfg = CONFIG[type];
  if (!rec) return '';
  let enabled = getSetting(ACTIVITY_COMPANY_SETTING);
  if (enabled == null && !dbIsLive()) {
    try { enabled = JSON.parse(localStorage.getItem(ACTIVITY_COMPANY_SETTING)); } catch { /* Default enabled. */ }
  }
  let rules = getSetting(ACTIVITY_RULES_SETTING);
  if (rules == null && !dbIsLive()) {
    try { rules = JSON.parse(localStorage.getItem(ACTIVITY_RULES_SETTING)); } catch { /* Legacy defaults. */ }
  }
  const options = activityAssociations(type, rec, {
    contacts: allContacts(), companies: allCompanies(), deals: allDeals(), tickets: allTickets(),
  }, (ticket) => ticketStatusIsClosed(ticket.pipeline, ticket.status), { associateCompany: enabled !== false, rules, kind, destinationContactId });
  // «Asociado a» como fila de píldoras (DESIGN.md §2, Opción B aprobada por el usuario 28-nov-2026): por defecto
  // solo el registro actual como píldora fija. Las asociaciones que una regla de Ajustes («Registrar en…») marca de
  // antemano entran como píldoras ya añadidas (se pueden quitar); la obligatoria (el contacto destino de una llamada
  // o un correo) entra como píldora fija. El resto se suma con «+ Asociar».
  const rule = activityRule(rules, type, kind);
  const added = options.filter((r) => !r.required && rule && r.checked).map((r) => `${r.type}:${r.id}`);
  const current = { type, id: String(rec.id), name: cfg.title(rec) };
  const data = options.map((r) => ({ type: r.type, id: String(r.id), name: r.name || '', required: Boolean(r.required) }));
  return `<div class="assoc-row" data-arow data-options="${esc(JSON.stringify(data))}" data-current="${esc(JSON.stringify(current))}" data-added="${esc(added.join(','))}">${assocRowInner(data, current, added, false)}</div>`;
}
// Lo asociado en un cuadro de actividad: las píldoras añadidas (y las fijas obligatorias); nunca el registro actual.
export function selectedActivityAssociations(container) {
  return [...container.querySelectorAll('.assoc-row .chip[data-log-association]')]
    .map((chip) => ({ type: chip.dataset.logAssociation, id: chip.dataset.associationId }));
}

// ---------- fila de píldoras «Asociado a» ----------
const TYPE_ICON = { contacts: OBJECT_ICONS.contacts, companies: OBJECT_ICONS.companies, deals: OBJECT_ICONS.deals, tickets: OBJECT_ICONS.tickets, tasks: OBJECT_ICONS.tasks };
const TYPE_LABEL = { contacts: 'Contacto', companies: 'Empresa', deals: 'Negocio', tickets: 'Ticket', tasks: 'Tarea' };
const ASSOC_VISIBLE = 4; // píldoras visibles, incluido el registro actual (DESIGN.md §2); el resto, en «+N más»
const assocKey = (o) => `${o.type}:${o.id}`;
function assocChip(o, { fixed = false, hidden = false } = {}) {
  return `<span class="chip"${hidden ? ' hidden' : ''} data-log-association="${esc(o.type)}" data-association-id="${esc(o.id)}" title="${esc(TYPE_LABEL[o.type] || o.type)}">${TYPE_ICON[o.type] || ''}<span class="chip__name">${esc(o.name)}</span>${fixed ? '' : `<button class="chip__x" type="button" data-arow-rm="${esc(assocKey(o))}" aria-label="Quitar ${esc(o.name)}"><span class="ico ico--close" aria-hidden="true"></span></button>`}</span>`;
}
function assocRowInner(options, current, added, expanded, { open = false, q = '' } = {}) {
  const byKey = new Map(options.map((o) => [assocKey(o), o]));
  const fixed = options.filter((o) => o.required);
  const pills = [
    (hidden) => `<span class="chip chip--actual"${hidden ? ' hidden' : ''} title="Registro actual">${esc(current.name)}<span class="chip__actual">· actual</span></span>`,
    ...fixed.map((o) => (hidden) => assocChip(o, { fixed: true, hidden })),
    ...added.map((k) => byKey.get(k)).filter(Boolean).map((o) => (hidden) => assocChip(o, { hidden })),
  ];
  const hiddenCount = !expanded && pills.length > ASSOC_VISIBLE ? pills.length - ASSOC_VISIBLE : 0;
  const taken = new Set([...fixed.map(assocKey), ...added]);
  const qq = strip(q);
  const candidates = options.filter((o) => !taken.has(assocKey(o)) && (!qq || strip(o.name).includes(qq)));
  return `<span class="assoc-row__label">Asociado a</span>${pills.map((p, i) => p(hiddenCount > 0 && i >= ASSOC_VISIBLE)).join('')}${hiddenCount ? `<button class="chip chip--mas" type="button" data-arow-more aria-expanded="false">+${hiddenCount} más <span class="caret" aria-hidden="true"></span></button>` : ''}<span class="assoc-row__add${open ? ' is-open' : ''}"><button class="link-btn" type="button" data-arow-add aria-haspopup="listbox" aria-expanded="${open ? 'true' : 'false'}">+ Asociar</button><div class="osel__panel"${open ? '' : ' hidden'}><div class="osel__search"><input type="search" value="${esc(q)}" placeholder="Buscar registro" aria-label="Buscar registro asociado" autocomplete="off" data-arow-q /></div><div class="osel__list" role="listbox">${candidates.length ? candidates.map((o) => `<button type="button" class="osel__opt" role="option" data-arow-pick="${esc(assocKey(o))}">${TYPE_ICON[o.type] || ''}<span class="assoc-row__name">${esc(o.name)}</span><span class="muted">${esc(TYPE_LABEL[o.type] || o.type)}</span></button>`).join('') : `<div class="osel__empty muted">${qq ? 'Sin coincidencias.' : 'No hay más registros asociados.'}</div>`}</div></div></span>`;
}
const assocRowState = (row) => {
  const parse = (v, d) => { try { return JSON.parse(v) ?? d; } catch { return d; } };
  return { options: parse(row.dataset.options, []), current: parse(row.dataset.current, { name: '' }), added: (row.dataset.added || '').split(',').filter(Boolean), expanded: row.dataset.expanded === '1' };
};
function renderAssocRow(row, { open = false, q = '' } = {}) {
  const s = assocRowState(row);
  row.innerHTML = assocRowInner(s.options, s.current, s.added, s.expanded, { open, q });
  if (open) { const input = row.querySelector('[data-arow-q]'); if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); } }
}
const closeAssocMenus = (except) => document.querySelectorAll('.assoc-row .assoc-row__add.is-open').forEach((w) => { const row = w.closest('.assoc-row'); if (row !== except) renderAssocRow(row); });
// Un solo manejador para todas las filas (las pinta cualquier cuadro de actividad: la nota en línea de la ficha,
// los modales de la ficha, del panel de vista previa y de las tareas).
let assocWired = false;
export function wireAssocRows() {
  if (assocWired || typeof document === 'undefined') return;
  assocWired = true;
  document.addEventListener('click', (e) => {
    const row = e.target.closest('.assoc-row');
    if (!row) { closeAssocMenus(null); return; }
    const add = e.target.closest('[data-arow-add]');
    if (add) { const wasOpen = add.closest('.assoc-row__add').classList.contains('is-open'); closeAssocMenus(row); renderAssocRow(row, { open: !wasOpen }); return; }
    const pick = e.target.closest('[data-arow-pick]');
    if (pick) { const s = assocRowState(row); if (!s.added.includes(pick.dataset.arowPick)) s.added.push(pick.dataset.arowPick); row.dataset.added = s.added.join(','); renderAssocRow(row); return; }
    const rm = e.target.closest('[data-arow-rm]');
    if (rm) { row.dataset.added = assocRowState(row).added.filter((k) => k !== rm.dataset.arowRm).join(','); renderAssocRow(row); return; }
    const more = e.target.closest('[data-arow-more]');
    if (more) { row.dataset.expanded = '1'; renderAssocRow(row); return; }
    if (!e.target.closest('.assoc-row__add')) closeAssocMenus(row);
  });
  document.addEventListener('input', (e) => {
    const q = e.target && e.target.matches && e.target.matches('[data-arow-q]') ? e.target : null;
    if (q) renderAssocRow(q.closest('.assoc-row'), { open: true, q: q.value });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.querySelector('.assoc-row .assoc-row__add.is-open')) { e.preventDefault(); e.stopPropagation(); closeAssocMenus(null); return; }
    const q = e.target && e.target.matches && e.target.matches('[data-arow-q]') ? e.target : null;
    if (q && e.key === 'Enter') { e.preventDefault(); const first = q.closest('.assoc-row').querySelector('[data-arow-pick]'); if (first) first.click(); }
  }, true);
}
wireAssocRows();
export function openLogModal(kind, { type, rec, openModal, $, schedule = false, channel = '', activity = null, destinationContactId } = {}) {
  const cfg = CONFIG[type];
  const name = cfg.title(rec);
  const base = activity ? new Date(activity.when) : schedule ? new Date(TODAY.getTime() + 2 * 86400000) : new Date();
  const whenRow = `<div class="adv-row adv-row--two"><label class="field"><span>Fecha</span><input id="log-date" type="date" value="${localDateStr(base)}" /></label><label class="field"><span>Hora</span><input id="log-time" type="time" value="${schedule ? '10:00' : localTimeStr(base)}" /></label></div>`;
  const outcomeRow = `<label class="field"><span>Resultado</span><select id="log-outcome">${callOutcomes().map((o) => `<option>${esc(o)}</option>`).join('')}</select></label>`;
  const dirRow = `<label class="field"><span>Dirección</span><select id="log-direction"><option>Saliente</option><option>Entrante</option></select></label>`;
  const durSelect = (def) => `<select id="log-duration">${LOG_DURATIONS.map((m) => `<option value="${m}" ${m === def ? 'selected' : ''}>${m} minutos</option>`).join('')}</select>`;
  const followRow = `<label class="log-follow"><input type="checkbox" id="log-followup" /> Crear una tarea de seguimiento</label>
    <div class="log-follow__date" id="log-followup-row" hidden><label class="field"><span>Fecha de la tarea</span><input id="log-followup-date" type="date" value="${localDateStr(plusBusinessDays(2))}" /></label></div>`;
  let body = '';
  if (kind === 'note') {
    body = `${whenRow}<label class="field"><span>Nota</span><textarea id="log-notes" rows="5"></textarea></label>`;
  } else if (kind === 'call') {
    body = `${whenRow}
      <div class="adv-row adv-row--two">${dirRow}${outcomeRow}</div>
      <label class="field"><span>Duración</span>${durSelect(15)}</label>
      <label class="field"><span>Notas de la llamada</span><textarea id="log-notes" rows="3" placeholder="¿Qué se habló?"></textarea></label>
      ${followRow}`;
  } else if (kind === 'meeting') {
    body = `<label class="field"><span>Título</span><input id="log-title" type="text" value="Reunión con ${esc(name)}" /></label>
      ${whenRow}
      <fieldset class="log-attendees" id="log-attendees" data-attendees="[]"><legend>Asistentes</legend>
        <ul class="cd-assoc" id="log-attendees-list"></ul>
        <div class="cd-search"><input type="search" id="log-attendees-q" placeholder="Buscar contactos por nombre o correo" aria-label="Buscar contactos" autocomplete="off" /><ul class="cd-search__results" id="log-attendees-results" hidden></ul></div>
      </fieldset>
      <div class="adv-row adv-row--two"><label class="field"><span>Duración</span>${durSelect(30)}</label><label class="field"><span>Ubicación</span><select id="log-location">${MEETING_LOCS.map((o) => `<option>${esc(o)}</option>`).join('')}</select></label></div>
      ${schedule ? '' : outcomeRow}
      <label class="field"><span>Descripción</span><textarea id="log-notes" rows="3" placeholder="Orden del día, acuerdos..."></textarea></label>`;
  } else if (kind === 'email') {
    body = `<label class="field"><span>Asunto</span><input id="log-title" type="text" value="Correo a ${esc(name)}" /></label>
      ${whenRow}
      ${dirRow}
      <label class="field"><span>Cuerpo</span><textarea id="log-notes" rows="3" placeholder="Resumen del correo enviado o recibido"></textarea></label>
      ${followRow}`;
  } else {
    body = `${whenRow}
      ${dirRow}
      <label class="field"><span>Texto del mensaje</span><textarea id="log-notes" rows="3" placeholder="Mensaje enviado por ${esc(channel)}"></textarea></label>`;
  }
  if (!activity) body += logAssociationsHtml(type, rec, kind, destinationContactId);
  const verb = activity ? 'Guardar' : schedule ? 'Programar' : 'Registrar';
  const what = kind === 'message' ? 'mensaje' : LOG_KINDS[kind];
  openModal(
    `${verb} ${kind === 'message' ? `mensaje de ${channel}` : what}`,
    body,
    `<button class="btn btn--primary" type="button" data-confirm="logact" data-kind="${kind}" data-schedule="${schedule ? '1' : ''}" data-channel="${esc(channel)}">${verb} ${what}</button><button class="btn btn--ghost" type="button" data-close>Cancelar</button>`,
  );
  if (kind === 'meeting') mountAttendees($, { type, rec, activity });
  if (activity) {
    const x = activity.extra || {};
    let title = x.title ?? x.subject ?? '';
    let notes = x.notes ?? activity.text;
    if (x.notes == null && ['email', 'meeting'].includes(kind)) {
      const original = activity.text.replace(/^Reunión programada: /, '');
      if (!title) title = original.split(' — ')[0];
      notes = original === title ? '' : original.startsWith(`${title} — `) ? original.slice(title.length + 3) : original;
    }
    const values = { 'log-notes': notes, 'log-title': title, 'log-outcome': x.outcome, 'log-direction': x.direction, 'log-duration': x.durationMin ?? (x.durationSec != null ? Number(x.durationSec) / 60 : undefined), 'log-location': x.locationType };
    for (const [key, value] of Object.entries(values)) {
      const input = $(key);
      if (!input || value == null) continue;
      if (input.tagName === 'SELECT' && ![...input.options].some((o) => o.value === String(value))) input.add(new Option(String(value), String(value)));
      input.value = value;
    }
  }
}

// ---------- meeting attendees ----------
// Contacts matching the search (name or e-mail), skipping the ones already chosen; up to 6 like the panels.
export function findAttendees(q, chosenIds = [], limit = 6) {
  const qq = strip(q);
  if (!qq) return [];
  const chosen = new Set(chosenIds.map(Number));
  return allContacts().filter((c) => !chosen.has(Number(c.id)) && (strip(c.name || '').includes(qq) || strip(c.email || '').includes(qq))).slice(0, limit).map((c) => ({ id: Number(c.id), name: c.name || 'Sin nombre', sub: c.email || '' }));
}
// The attendees a new meeting starts with: the contact of the record it is logged from (the record itself
// for a contact, its primary contact otherwise); an edited meeting starts with the ones it saved.
export function defaultAttendees(type, rec, activity = null) {
  if (activity) return (activity.extra && Array.isArray(activity.extra.attendees) ? activity.extra.attendees : []).map((a) => ({ id: Number(a.id), name: a.name || '' }));
  if (!rec) return [];
  const contact = type === 'contacts' ? rec : rec.contactId ? allContacts().find((c) => Number(c.id) === Number(rec.contactId)) : null;
  return contact ? [{ id: Number(contact.id), name: contact.name || 'Sin nombre' }] : [];
}
// The attendees chosen in the open meeting form (kept as JSON on the fieldset so readLogActivity can read them).
export const readAttendees = ($) => { try { const v = JSON.parse(($('log-attendees') || { dataset: {} }).dataset.attendees || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
// Where a meeting is logged besides its record: every attendee's timeline (saveAssociatedActivity deduplicates).
export const attendeeTargets = (extra) => (extra && Array.isArray(extra.attendees) ? extra.attendees : []).map((a) => ({ type: 'contacts', id: a.id }));
function mountAttendees($, { type, rec, activity }) {
  const box = $('log-attendees');
  if (!box) return;
  let chosen = defaultAttendees(type, rec, activity);
  const list = $('log-attendees-list');
  const input = $('log-attendees-q');
  const results = $('log-attendees-results');
  const render = () => {
    box.dataset.attendees = JSON.stringify(chosen);
    list.innerHTML = chosen.length
      ? chosen.map((a) => `<li class="cd-assoc__row" data-attendee="${esc(a.id)}"><div class="cd-assoc__who"><span class="avatar avatar--xs avatar--soft" aria-hidden="true">${esc(String(a.name).split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase())}</span><div><strong>${esc(a.name)}</strong></div></div><button type="button" class="icon-btn icon-btn--sm" data-attendee-rm="${esc(a.id)}" aria-label="Quitar a ${esc(a.name)}">×</button></li>`).join('')
      : '<li class="muted">Sin asistentes: la reunión solo queda en este registro.</li>';
  };
  const search = () => {
    const hits = findAttendees(input.value, chosen.map((a) => a.id));
    results.hidden = !hits.length;
    results.innerHTML = hits.map((r) => `<li><button type="button" data-attendee-pick="${esc(r.id)}" data-name="${esc(r.name)}"><strong>${esc(r.name)}</strong>${r.sub ? `<span class="muted">${esc(r.sub)}</span>` : ''}</button></li>`).join('');
  };
  const pick = (id, name) => {
    if (chosen.some((a) => Number(a.id) === Number(id))) return;
    chosen = [...chosen, { id: Number(id), name }];
    input.value = '';
    results.hidden = true;
    results.innerHTML = '';
    render();
    input.focus();
  };
  box.addEventListener('input', (e) => { if (e.target === input) { search(); assistSearch('contacts', input.value, search); } });
  box.addEventListener('keydown', (e) => {
    if (e.target !== input || e.key !== 'Enter') return;
    e.preventDefault();
    const first = results.querySelector('[data-attendee-pick]');
    if (first) pick(first.dataset.attendeePick, first.dataset.name);
  });
  box.addEventListener('click', (e) => {
    const p = e.target.closest('[data-attendee-pick]');
    if (p) { pick(p.dataset.attendeePick, p.dataset.name); return; }
    const rm = e.target.closest('[data-attendee-rm]');
    if (rm) { chosen = chosen.filter((a) => Number(a.id) !== Number(rm.dataset.attendeeRm)); render(); }
  });
  render();
}

export function readLogActivity($, kind, name, schedule = false, channel = '') {
    const dstr = $('log-date').value;
    const when = dstr ? new Date(`${dstr}T${$('log-time').value || '09:00'}`).getTime() : Date.now();
    const notes = ($('log-notes')?.value || '').trim();
    const extra = { notes };
    let text = '';
    if (kind === 'note') { text = notes;
    } else if (kind === 'call') {
      extra.outcome = $('log-outcome').value;
      extra.direction = $('log-direction').value;
      extra.durationMin = Number($('log-duration').value);
      text = notes || `Llamada ${extra.direction.toLowerCase()} con ${name}.`;
    } else if (kind === 'meeting') {
      const title = $('log-title').value.trim() || `Reunión con ${name}`;
      extra.title = title;
      extra.durationMin = Number($('log-duration').value);
      extra.locationType = $('log-location').value;
      extra.attendees = readAttendees($);
      if (!schedule) extra.outcome = $('log-outcome').value;
      text = schedule ? `Reunión programada: ${title}${notes ? `. ${notes}` : ''}` : `${title}${notes ? ` — ${notes}` : ''}`;
    } else if (kind === 'email') {
      extra.direction = $('log-direction').value;
      extra.subject = $('log-title').value.trim() || `Correo a ${name}`;
      text = notes ? `${extra.subject} — ${notes}` : extra.subject;
    } else {
      extra.direction = $('log-direction').value;
      extra.channel = channel;
      text = notes || `Mensaje de ${channel} ${extra.direction.toLowerCase()}.`;
    }
  return { type: kind, when, who: 'Tú', text, extra };
}
