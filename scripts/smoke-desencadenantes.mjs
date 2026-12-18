// Panel «Desencadenantes» del editor de workflows: un workflow creado desde cero abre primero ese panel, a la
// izquierda; el buscador ignora acentos; «Se activa manualmente», «Cumple los criterios del filtro», una propiedad de
// «Valores de los datos» y «Omitir desencadenante…». Run: node scripts/smoke-desencadenantes.mjs
// Hecho por: Orlando Genaro Flores.
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const fail = (msg) => { console.error(`[desencadenantes] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body class="app app--editor"><main class="wfe-root" id="wfe-root"></main></body>', { url: 'http://localhost/automation/editor/', pretendToBeVisual: true });
for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent', 'FormData', 'URL', 'Blob']) globalThis[k] = dom.window[k];
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('falta el elemento'); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const settle = () => new Promise((r) => setTimeout(r, 400));
const head = () => text(q('.wfe__panelhead strong'));

await import(resolve(here, '../src/data.js'));
const W = await import(resolve(here, '../src/workflows-data.js'));
await W.ready;
const w = W.createWorkflow({ name: 'Desde cero', objectType: 'contacts' });
history.replaceState(null, '', `/automation/editor/?id=${w.id}&nuevo=1`);
await import(resolve(here, '../src/workflow-editor.js'));

// Lo primero: «Desencadenantes», a la izquierda, y la dirección ya no lleva «nuevo».
if (q('#wfe-panel').hidden || head() !== 'Desencadenantes') fail('abre primero «Desencadenantes»');
if (!q('.wfe__work').classList.contains('wfe__work--left')) fail('el panel va a la izquierda');
if (location.search.includes('nuevo')) fail('la dirección se limpia');
if (text(q('.wft__title')) !== 'Elige un desencadenante para iniciar este workflow') fail('título');
if (qa('.wft__tile').map(text).join('|') !== 'Se activa manualmente|Cumple los criterios del filtro') fail('solo los desencadenantes que Omni ejecuta');
if (!qa('[data-trigger-prop]').length) fail('propiedades en «Valores de los datos»');

// Buscador sin acentos.
const box = q('#wfe-trq'); box.value = 'pais'; box.dispatchEvent(new window.Event('input', { bubbles: true }));
const found = qa('[data-trigger-prop]').map(text);
if (!found.length || !found.every((l) => /pa[ií]s/i.test(l))) fail('el buscador ignora acentos');
if (!q('.wft__cat').open || qa('.wft__tile').length) fail('al buscar se abre la categoría y se filtran las opciones');

// Una propiedad: crea la condición y abre sus detalles, a la derecha.
const key = q('[data-trigger-prop]').dataset.triggerProp;
click(q('[data-trigger-prop]'));
if (head() !== 'Desencadenante de inscripción' || q('.wfe__work').classList.contains('wfe__work--left')) fail('la propiedad abre los detalles');
await settle();
if (q('[data-cond-prop]').value !== key || W.workflowById(w.id).trigger.groups[0].conditions[0].property !== key) fail('la condición usa la propiedad');

// Vaciar y volver a elegir: un clic en la tarjeta vacía abre «Desencadenantes» con el buscador limpio.
click(q('[data-we="trigger-clear"]'));
click(q('.wfn--trigger .wfn__head'));
if (head() !== 'Desencadenantes' || q('#wfe-trq').value !== '') fail('la tarjeta vacía abre «Desencadenantes»');

// «Se activa manualmente».
click(q('[data-trigger="manual"]'));
await settle();
const manual = W.workflowById(w.id);
if (!manual.trigger.manual || manual.trigger.groups.length || !q('#wfe-panel').hidden) fail('inscripción manual');
if (text(q('.wfn--trigger strong')) !== 'Se activa manualmente') fail('la tarjeta dice «Se activa manualmente»');
if (W.problemsOf(manual).some((p) => p.includes('no tiene condiciones'))) fail('una manual no avisa que no tiene condiciones');

// «Detalles» sigue abriendo los detalles; agregar un grupo quita lo manual.
click(q('[data-we="select-trigger"]'));
if (head() !== 'Desencadenante de inscripción') fail('«Detalles» abre los detalles');
click(q('[data-grp-add]'));
await settle();
if (W.workflowById(w.id).trigger.manual) fail('con condiciones deja de ser manual');

// «Omitir desencadenante y elegir registros elegibles» abre los criterios.
click(q('[data-we="trigger-clear"]'));
click(q('.wfn--trigger .wfn__head'));
click(q('.wft__skip'));
if (head() !== 'Desencadenante de inscripción' || !q('[data-grp-add]')) fail('«Omitir…» abre los criterios');
console.log('[desencadenantes] OK: abre primero, a la izquierda; buscador; propiedad; manual; detalles; omitir.');
process.exit(0);
