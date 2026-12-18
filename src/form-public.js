// Página pública de un formulario de Omni (/f/?id=…): la abre cualquier visitante, sin sesión y sin el menú de la app.
// Con Supabase usa las funciones public_form, form_view y submit_form (supabase/forms.sql); sin base de datos (modo
// demo) lee y escribe el localStorage de Omni, y Formularios crea el contacto al abrirse. «?embed=1» la muestra sin
// márgenes para incrustarla con un iframe. Hecho por: Orlando Genaro Flores.
import { supabase } from './supabaseClient.js';
import { fieldHtml } from './form-render.js';

const root = document.getElementById('fpub-root');
const params = new URLSearchParams(location.search);
const id = params.get('id') || '';
if (params.get('embed') === '1') document.body.classList.add('fpub-body--embed');
import { esc } from './form-render.js';
const uuid = () => (globalThis.crypto && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
const readLs = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

async function loadForm() {
  if (supabase) {
    const { data, error } = await supabase.rpc('public_form', { p_id: id });
    if (!error) return data || null;
    console.error('[formulario] public_form', error);
  }
  // Modo demo: el localStorage de Omni en este navegador.
  const f = readLs('crm:forms').find((x) => x.id === id);
  return f && f.estado === 'publicado' ? { ...f, local: true } : null;
}
async function countView(form) {
  if (sessionStorage.getItem(`fpub:view:${id}`)) return;
  sessionStorage.setItem(`fpub:view:${id}`, '1');
  if (supabase && !form.local) { const { error } = await supabase.rpc('form_view', { p_id: id }); if (error) console.error('[formulario] form_view', error); return; }
  const views = readLs('crm:form_views');
  const row = views.find((v) => v.formId === id && v.dia === today());
  if (row) row.n += 1; else views.push({ formId: id, dia: today(), n: 1 });
  localStorage.setItem('crm:form_views', JSON.stringify(views));
}
async function submit(form, valores) {
  const pagina = document.referrer || location.href;
  if (supabase && !form.local) {
    const { error } = await supabase.rpc('submit_form', { p_id: id, p_valores: valores, p_pagina: pagina });
    if (error) throw error;
    return;
  }
  const subs = readLs('crm:form_submissions');
  subs.unshift({ id: uuid(), formId: id, valores, contactId: null, contactoNuevo: false, pagina, createdAt: new Date().toISOString() });
  localStorage.setItem('crm:form_submissions', JSON.stringify(subs));
}

async function main() {
  let form = null;
  try { form = await loadForm(); } catch (e) { console.error(e); }
  if (!form) { root.innerHTML = '<div class="fpub__card"><h1>Formulario no disponible</h1><p class="muted">Este formulario no existe o todavía no está publicado.</p></div>'; return; }
  document.title = `${form.nombre} | Megaglass`;
  const o = form.opciones || {};
  root.innerHTML = `<form class="fpub__card" id="fpub-form" novalidate>
    <h1>${esc(form.nombre.replace(/^\[Prueba\]\s*/, ''))}</h1>
    ${(form.campos || []).map(fieldHtml).join('')}
    <p class="fpub__error" id="fpub-error" role="alert" hidden></p>
    <button class="btn btn--primary" type="submit">${esc(o.boton || 'Enviar')}</button>
  </form>`;
  countView(form);
  const el = document.getElementById('fpub-form');
  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = document.getElementById('fpub-error');
    const bad = [...el.elements].filter((x) => x.name && !x.checkValidity());
    el.querySelectorAll('.is-invalid').forEach((x) => x.classList.remove('is-invalid'));
    if (bad.length) {
      bad.forEach((x) => x.closest('label').classList.add('is-invalid'));
      err.textContent = bad.some((x) => x.type === 'email' && x.value) ? 'Revisa el correo: no parece válido.' : 'Completa los campos obligatorios (*).';
      err.hidden = false;
      bad[0].focus();
      return;
    }
    const valores = {};
    (form.campos || []).forEach((c) => { const x = el.elements[c.key]; if (!x) return; valores[c.key] = c.type === 'checkbox' ? (x.checked ? 'Sí' : 'No') : String(x.value || '').trim(); });
    const btn = el.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      await submit(form, valores);
      if (o.redirect && /^https?:\/\//.test(o.redirect)) { location.href = o.redirect; return; }
      root.innerHTML = `<div class="fpub__card fpub__done" role="status"><h1>${esc(o.gracias || '¡Gracias!')}</h1></div>`;
    } catch (ex) {
      console.error('[formulario] envío', ex);
      err.textContent = 'No se pudo enviar. Inténtalo de nuevo en unos minutos.';
      err.hidden = false;
      btn.disabled = false;
    }
  });
}
main();
