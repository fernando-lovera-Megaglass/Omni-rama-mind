// Formularios (Marketing › Formularios): las tablas forms, form_submissions y form_views con Supabase
// (supabase/forms.sql); en localStorage si no hay base de datos o la migración aún no se aplicó. La página pública
// (/f/?id=…, src/form-public.js) guarda los envíos: con Supabase, la función submit_form crea o completa el contacto;
// en modo demo, este módulo procesa al cargar los envíos que aún no tienen contacto. Hecho por: Orlando Genaro Flores.
import { allContacts, addRecord, addActivities, dbIsLive } from './data.js';
import { supabase } from './supabaseClient.js';
import { reportDbError } from './db-report.js';

export const ME = 'Fernando L.';
export const ESTADOS = { borrador: 'Borrador', publicado: 'Publicado', archivado: 'Archivado' };
export const TIPOS = { incrustado: 'Formulario incrustado', independiente: 'Página independiente' };
// Campos que se pueden agregar. `prop` es la propiedad del contacto que llenan (los demás solo quedan en el envío).
export const FIELD_LIBRARY = [
  { key: 'firstname', label: 'Nombre', type: 'text', prop: 'first' },
  { key: 'lastname', label: 'Apellidos', type: 'text', prop: 'last' },
  { key: 'email', label: 'Correo', type: 'email', prop: 'email' },
  { key: 'phone', label: 'Teléfono', type: 'tel', prop: 'phone' },
  { key: 'company', label: 'Empresa', type: 'text', prop: 'company' },
  { key: 'jobtitle', label: 'Cargo', type: 'text', prop: 'job_title' },
  { key: 'city', label: 'Ciudad', type: 'text', prop: 'city' },
  { key: 'country', label: 'País', type: 'text', prop: 'country' },
  { key: 'message', label: 'Mensaje', type: 'textarea' },
  { key: 'interest', label: 'Producto de interés', type: 'select', options: ['Vidrio templado', 'Vidrio laminado', 'Aluminio', 'Fachadas', 'Otro'] },
  { key: 'consent', label: 'Acepto recibir comunicaciones de Megaglass', type: 'checkbox' },
];
export const FIELD_TYPES = { text: 'Texto', email: 'Correo', tel: 'Teléfono', textarea: 'Texto largo', select: 'Lista desplegable', checkbox: 'Casilla' };
export const DEFAULT_OPTIONS = { boton: 'Enviar', gracias: '¡Gracias! Recibimos tu información y te contactaremos pronto.', redirect: '', lifecycle: 'Lead', crearContacto: true };
const LS = { forms: 'crm:forms', subs: 'crm:form_submissions', views: 'crm:form_views' };
const H = 3600000;
const D = 24 * H;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const uuid = () => (globalThis.crypto && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export const fieldFromLibrary = (key) => { const f = FIELD_LIBRARY.find((x) => x.key === key); return { id: uuid(), key: f.key, label: f.label, type: f.type, required: f.key === 'email', placeholder: '', options: f.options ? [...f.options] : [] }; };
export const customField = (type = 'text') => ({ id: uuid(), key: `campo_${Math.random().toString(36).slice(2, 8)}`, label: 'Pregunta nueva', type, required: false, placeholder: '', options: type === 'select' ? ['Opción 1', 'Opción 2'] : [] });

// ---------- semilla [Prueba] ----------
export function seedForms() {
  const F = (n, nombre, tipo, estado, carpeta, keys, by, createdD, updatedD) => ({ id: `f1000000-0000-4000-8000-00000000000${n}`, nombre, tipo, estado, carpeta, campos: keys.map((k) => ({ ...fieldFromLibrary(k), id: `c${n}-${k}`, required: ['email', 'firstname'].includes(k) })), opciones: { ...DEFAULT_OPTIONS }, createdBy: by, updatedBy: by, createdAt: ago(createdD * D), updatedAt: ago(updatedD * D), publicadoAt: estado === 'publicado' ? ago(updatedD * D) : null });
  return [
    F(1, '[Prueba] Contacto del sitio web', 'incrustado', 'publicado', 'Sitio web', ['firstname', 'lastname', 'email', 'phone', 'message'], 'Fernando L.', 60, 30),
    F(2, '[Prueba] Solicitud de cotización', 'independiente', 'publicado', 'Ventas', ['firstname', 'lastname', 'email', 'company', 'phone', 'interest', 'message'], 'Sofía R.', 45, 10),
    F(3, '[Prueba] Descarga de catálogo', 'incrustado', 'publicado', 'Contenido', ['firstname', 'email', 'company', 'consent'], 'Laura M.', 90, 50),
    F(4, '[Prueba] Registro a jornada técnica', 'independiente', 'borrador', 'Eventos', ['firstname', 'lastname', 'email', 'company', 'jobtitle'], 'Fernando L.', 5, 1),
  ];
}
function seedActivity(list) {
  const subs = [];
  const views = [];
  const pick = allContacts().filter((c) => c.email).slice(0, 40);
  list.filter((f) => f.estado === 'publicado').forEach((f, fi) => {
    const days = Math.min(60, Math.round((Date.now() - new Date(f.createdAt).getTime()) / D));
    for (let d = days; d >= 0; d -= 1) {
      const n = ((d * 7 + fi * 5) % 9) + 2;
      views.push({ formId: f.id, dia: dayKey(Date.now() - d * D), n });
      if ((d + fi) % 4 === 0 && pick.length) {
        const c = pick[(d + fi * 3) % pick.length];
        subs.push({ id: uuid(), formId: f.id, valores: { firstname: c.first || '', lastname: c.last || '', email: c.email, company: c.company || '', phone: c.phone || '' }, contactId: Number(c.id), contactoNuevo: false, pagina: 'https://megaglass.us/contacto', createdAt: ago(d * D + ((fi * 3 + d) % 10) * H) });
      }
    }
  });
  return { subs, views };
}

// ---------- almacenamiento ----------
let live = dbIsLive();
let forms = [];
let subs = [];
let views = [];
let queue = Promise.resolve();
const enqueue = (fn) => { queue = queue.then(fn).catch((e) => reportDbError('formularios', e)); return queue; };
const fromDb = (r) => ({ id: r.id, nombre: r.nombre || '', tipo: r.tipo || 'incrustado', estado: r.estado || 'borrador', carpeta: r.carpeta || '', campos: Array.isArray(r.campos) ? r.campos : [], opciones: { ...DEFAULT_OPTIONS, ...(r.opciones || {}) }, createdBy: r.created_by || '', updatedBy: r.updated_by || r.created_by || '', createdAt: r.created_at, updatedAt: r.updated_at || r.created_at, publicadoAt: r.publicado_at || null });
const toDb = (f) => ({ id: f.id, nombre: f.nombre, tipo: f.tipo, estado: f.estado, carpeta: f.carpeta || '', campos: f.campos || [], opciones: f.opciones || {}, created_by: f.createdBy, updated_by: f.updatedBy || f.createdBy, created_at: f.createdAt, updated_at: f.updatedAt, publicado_at: f.publicadoAt || null });
const subFromDb = (r) => ({ id: r.id, formId: r.form_id, valores: r.valores || {}, contactId: r.contact_id === null || r.contact_id === undefined ? null : Number(r.contact_id), contactoNuevo: !!r.contacto_nuevo, pagina: r.pagina || '', createdAt: r.created_at });
const subToDb = (s) => ({ id: s.id, form_id: s.formId, valores: s.valores, contact_id: s.contactId, contacto_nuevo: !!s.contactoNuevo, pagina: s.pagina || '', created_at: s.createdAt });
const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : null; } catch { return null; } };
const saveLocal = () => { localStorage.setItem(LS.forms, JSON.stringify(forms)); localStorage.setItem(LS.subs, JSON.stringify(subs)); localStorage.setItem(LS.views, JSON.stringify(views)); };
function loadLocal() {
  forms = read(LS.forms);
  subs = read(LS.subs) || [];
  views = read(LS.views) || [];
  if (!forms) { forms = seedForms(); const s = seedActivity(forms); subs = s.subs; views = s.views; saveLocal(); }
  processPending();
}
async function loadLive() {
  const [{ data: fd, error: fe }, { data: sd, error: se }, { data: vd, error: ve }] = await Promise.all([
    supabase.from('forms').select('*').order('updated_at', { ascending: false }),
    supabase.from('form_submissions').select('*').order('created_at', { ascending: false }).limit(5000),
    supabase.from('form_views').select('*'),
  ]);
  if (fe || se || ve) throw fe || se || ve;
  forms = (fd || []).map(fromDb);
  subs = (sd || []).map(subFromDb);
  views = (vd || []).map((r) => ({ formId: r.form_id, dia: r.dia, n: Number(r.n) || 0 }));
  if (!forms.length) {
    forms = seedForms();
    const { error } = await supabase.from('forms').insert(forms.map(toDb));
    if (error) console.error('[supabase] semilla de formularios', error);
  }
}
export const ready = (async () => {
  if (live) {
    try { await loadLive(); } catch (e) { live = false; console.error('[supabase] tablas de formularios no disponibles (falta supabase/forms.sql); formularios en localStorage.', e); loadLocal(); }
  } else loadLocal();
})();
export const formsLive = () => live;
const persist = (f) => { if (live) enqueue(async () => { const { error } = await supabase.from('forms').upsert(toDb(f), { onConflict: 'id' }); if (error) throw error; }); else saveLocal(); };

// En modo demo la página pública deja el envío sin contacto: se crea o se enlaza aquí, como haría submit_form.
function processPending() {
  const pending = subs.filter((s) => s.contactId === null && s.valores && s.valores.email && !s.procesado);
  if (!pending.length) return;
  const events = [];
  pending.forEach((s) => {
    const f = forms.find((x) => x.id === s.formId);
    s.procesado = true;
    if (!f || f.opciones.crearContacto === false) return;
    const email = String(s.valores.email).trim().toLowerCase();
    let c = allContacts().find((x) => String(x.email || '').toLowerCase() === email);
    if (!c) {
      const v = s.valores;
      c = addRecord('contacts', { first: v.firstname || '', last: v.lastname || '', name: `${v.firstname || ''} ${v.lastname || ''}`.trim(), email, phone: v.phone || '', company: v.company || '', job_title: v.jobtitle || '', city: v.city || '', country: v.country || '', lifecycle: f.opciones.lifecycle || 'Lead', source: 'Formulario' });
      s.contactoNuevo = true;
    }
    s.contactId = Number(c.id);
    events.push({ type: 'system', recordType: 'contacts', recordId: Number(c.id), text: `Envió el formulario «${f.nombre}»`, who: 'Formularios', when: new Date(s.createdAt).getTime(), extra: { formId: f.id, submissionId: s.id, valores: s.valores } });
  });
  saveLocal();
  if (events.length) addActivities(events);
}

// Relee los envíos y visualizaciones que dejó la página pública en este navegador (modo demo) y los procesa.
export function syncLocal() {
  if (live) return false;
  subs = read(LS.subs) || subs;
  views = read(LS.views) || views;
  processPending();
  return true;
}

// ---------- lecturas ----------
const viewsOf = (id, from = 0, to = Infinity) => views.filter((v) => v.formId === id).filter((v) => { const t = new Date(`${v.dia}T00:00:00`).getTime(); return t >= from && t <= to; }).reduce((a, v) => a + v.n, 0);
const subsOf = (id, from = 0, to = Infinity) => subs.filter((s) => s.formId === id).filter((s) => { const t = new Date(s.createdAt).getTime(); return t >= from && t <= to; });
const decorate = (f) => { const v = viewsOf(f.id); const s = subsOf(f.id).length; return { ...f, visualizaciones: v, envios: s, conversion: v ? Math.round((s / v) * 10000) / 100 : null }; };
export const allForms = () => forms.map(decorate).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
export const formById = (id) => { const f = forms.find((x) => x.id === id); return f ? decorate(f) : null; };
export const folders = () => [...new Set(forms.map((f) => f.carpeta).filter(Boolean))].sort();
export const submissionsOf = (id) => subs.filter((s) => s.formId === id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
export const allSubmissions = () => [...subs];
export const viewsBetween = (id, from, to) => viewsOf(id, from, to);
export const submissionsBetween = (id, from, to) => subsOf(id, from, to);
export const viewRows = () => [...views];

// ---------- escrituras ----------
const touch = (f, by = ME) => { f.updatedAt = new Date().toISOString(); f.updatedBy = by; };
export function createForm({ nombre = 'Formulario sin título', tipo = 'incrustado', carpeta = '', by = ME } = {}) {
  const now = new Date().toISOString();
  const f = { id: uuid(), nombre, tipo: TIPOS[tipo] ? tipo : 'incrustado', estado: 'borrador', carpeta, campos: ['firstname', 'lastname', 'email'].map(fieldFromLibrary), opciones: { ...DEFAULT_OPTIONS }, createdBy: by, updatedBy: by, createdAt: now, updatedAt: now, publicadoAt: null };
  forms.unshift(f);
  persist(f);
  return decorate(f);
}
export function updateForm(id, patch, { by = ME } = {}) {
  const f = forms.find((x) => x.id === id);
  if (!f) return null;
  Object.assign(f, patch);
  if (patch.estado === 'publicado' && !f.publicadoAt) f.publicadoAt = new Date().toISOString();
  touch(f, by);
  persist(f);
  return decorate(f);
}
export function cloneForm(id, { by = ME } = {}) {
  const src = forms.find((x) => x.id === id);
  if (!src) return null;
  const now = new Date().toISOString();
  const f = { ...JSON.parse(JSON.stringify(src)), id: uuid(), nombre: `${src.nombre} (copia)`, estado: 'borrador', createdBy: by, updatedBy: by, createdAt: now, updatedAt: now, publicadoAt: null };
  f.campos = f.campos.map((c) => ({ ...c, id: uuid() }));
  forms.unshift(f);
  persist(f);
  return decorate(f);
}
export function deleteForm(id) {
  forms = forms.filter((f) => f.id !== id);
  subs = subs.filter((s) => s.formId !== id);
  views = views.filter((v) => v.formId !== id);
  if (live) enqueue(async () => { const { error } = await supabase.from('forms').delete().eq('id', id); if (error) throw error; });
  else saveLocal();
}
export const formProblems = (f) => [
  !f.campos.length && 'Agrega al menos un campo.',
  !f.campos.some((c) => c.key === 'email') && f.opciones.crearContacto !== false && 'Para crear contactos, el formulario necesita el campo «Correo».',
  !String(f.nombre || '').trim() && 'Ponle un nombre al formulario.',
].filter(Boolean);
