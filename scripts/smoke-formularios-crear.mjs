// Prueba del botón «+» (crear sobre cualquier pantalla) y de «Personaliza el formulario Crear …» con el enlace
// «Editar este formulario ↗». Hecho por Orlando Genaro Flores (16-dic-2026).
// Run: node scripts/smoke-formularios-crear.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[formularios-crear]', ...a);
const fail = (msg) => { console.error(`[formularios-crear] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body data-root="../"></body>', { url: 'http://localhost/contacts/?crear=contacts' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.location = dom.window.location;
globalThis.history = dom.window.history;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Event = dom.window.Event;

const F = await import(resolve(here, '../src/create-form-fields.js'));
const { customFieldHtml } = await import(resolve(here, '../src/create-contact.js'));
const shell = await import(resolve(here, '../src/shell.js'));

// 1) Sin personalizar: el modal marca los fijos (bloqueados) y los de siempre; el catálogo sin marcar.
const choices = F.createFormChoices('contacts');
const locked = choices.filter((c) => c[3]).map((c) => c[0]).join();
if (locked !== 'email,first,last') fail(`fijos: ${locked}`);
if (!choices.filter((c) => !c[3]).slice(0, 7).every((c) => c[2])) fail('los de siempre vienen marcados');
const extra = choices.slice(10);
if (!extra.length || extra.some((c) => c[2])) fail('las propiedades del catálogo vienen sin marcar');
if (choices.some((c, i) => choices.findIndex((x) => x[0].toLowerCase() === c[0].toLowerCase()) !== i)) fail('una propiedad aparece dos veces');
if (F.addableProperties('contacts').some((p) => ['firstname', 'jobtitle', 'email'].includes(String(p.key).toLowerCase()))) fail('alias de campos que ya están');
log(`modal de contactos: ${locked} fijos, 7 de siempre y ${extra.length} para agregar`);

// 2) Un formulario sin selección guardada no cambia.
document.body.insertAdjacentHTML('beforeend', `<form id="f">
  <label class="field"><span>Correo</span><input name="email" /></label>
  <label class="field"><span>Cargo</span><input name="jobTitle" /></label>
  <label class="field"><span>Móvil</span><input name="mobilephone" /></label>
  <label class="field"><span>Teléfono</span><input name="phone" /></label>
  <div data-create-extra></div></form>`);
const form = document.getElementById('f');
const box = form.querySelector('[data-create-extra]');
const hidden = (n) => form.elements[n].closest('.field').hidden;
F.applyCreateFields('contacts', form, box, customFieldHtml);
if (hidden('jobTitle') || hidden('mobilephone') || box.innerHTML) fail('sin selección todo sigue igual');
log('sin personalizar: el formulario queda como siempre');

// 3) Con selección (como la guarda Configuración): oculta los quitados y agrega las propiedades elegidas.
const add = F.addableProperties('contacts').find((p) => p.kind === 'text');
localStorage.setItem(F.createFormKey('contacts'), JSON.stringify({ fields: ['phone', add.key] }));
F.applyCreateFields('contacts', form, box, customFieldHtml);
if (!hidden('jobTitle') || !hidden('mobilephone') || hidden('phone') || hidden('email')) fail('ocultar los quitados (el correo es fijo)');
if (!form.elements[add.key] || !box.textContent.includes(add.label)) fail(`agregar «${add.label}»`);
F.applyCreateFields('contacts', form, box, customFieldHtml);
if (form.querySelectorAll(`[name="${add.key}"]`).length !== 1) fail('volver a abrir no duplica el campo agregado');
const choices2 = F.createFormChoices('contacts');
if (choices2.find((c) => c[0] === 'jobTitle')[2] || !choices2.find((c) => c[0] === add.key)[2]) fail('el modal refleja lo guardado');
localStorage.setItem(F.createFormKey('contacts'), JSON.stringify({ fields: null })); // lo que guarda «Restablecer»
F.applyCreateFields('contacts', form, box, customFieldHtml);
if (hidden('jobTitle') || box.innerHTML) fail('«Restablecer» vuelve al formulario de siempre');
log(`personalizado: oculta Cargo y Móvil, agrega «${add.label}»; restablecer lo deshace`);

// 4) El enlace lleva al modal de ese objeto en Configuración, en otra pestaña.
const link = F.editFormLinkHtml('deals');
if (!link.includes('href="../settings/#obj-deals:createform"') || !link.includes('target="_blank"') || !link.includes('Editar este formulario')) fail(`enlace: ${link}`);
log('enlace «Editar este formulario ↗» → ../settings/#obj-deals:createform');

// 5) «+»: con ?crear=<tipo> el panel registrado se abre solo y el parámetro se quita de la dirección.
let opened = 0;
shell.registerQuickCreate('contacts', () => { opened += 1; });
await new Promise((r) => setTimeout(r, 5));
if (opened !== 1 || location.search.includes('crear')) fail(`apertura con ?crear: ${opened} ${location.search}`);
shell.registerQuickCreate('companies', () => { opened += 10; });
await new Promise((r) => setTimeout(r, 5));
if (opened !== 1) fail('otro tipo no se abre solo');
if (!shell.canQuickCreate('contacts') || !shell.canQuickCreate('deals')) fail('registrados y montables se abren aquí');
if (shell.canQuickCreate('tasks')) fail('tareas fuera de su lista van a la página de Tareas');
document.body.insertAdjacentHTML('beforeend', '<form id="ct-form"></form>');
if (shell.canQuickCreate('tickets')) fail('si la página ya tiene su propio panel de tickets sin registrar (bandeja), va a la lista');
await shell.quickCreate('contacts');
if (opened !== 2) fail('quickCreate usa el panel registrado');
log('«+»: abre el panel aquí; tareas y la bandeja van a su lista con el panel abierto');
log('OK');
