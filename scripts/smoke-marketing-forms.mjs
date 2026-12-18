// DOM smoke test for Marketing › Formularios: la lista como HubSpot (vistas, tipo, búsqueda, tabla), «Crear
// formulario», el editor (campos, opciones, publicar, compartir), la página pública /f/?id=… (validación y envío),
// el contacto que crea el envío con su actividad, la pantalla de envíos, «Analizar», clonar, archivar y eliminar.
// Run: node scripts/smoke-marketing-forms.mjs. Hecho por: Orlando Genaro Flores.
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[forms]', ...a);
const fail = (msg) => { console.error(`[forms] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
const ss = {};
globalThis.sessionStorage = { getItem: (k) => (k in ss ? ss[k] : null), setItem: (k, v) => { ss[k] = String(v); }, removeItem: (k) => { delete ss[k]; } };
const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main class="content" id="forms-root"></main><div id="scrim"></div></body>', { url: 'http://localhost/marketing/forms/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.location = dom.window.location;
globalThis.history = dom.window.history;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.FormData = dom.window.FormData;
globalThis.Event = dom.window.Event;
globalThis.URL = dom.window.URL;
globalThis.Blob = dom.window.Blob;
dom.window.confirm = () => true;
dom.window.scrollTo = () => {};
const $ = (id) => document.getElementById(id);
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const input = (el, v) => { el.value = v; el.dispatchEvent(new dom.window.Event('input', { bubbles: true })); };
const change = (el, v) => { el.value = v; el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = () => [...document.querySelectorAll('#fm-rows tr[data-id]')];

const data = await import(resolve(here, '../src/data.js'));
const F = await import(resolve(here, '../src/forms-data.js'));
await F.ready;
await import(resolve(here, '../src/marketing-forms.js'));

// 1) Lista: encabezado, pestañas, vistas, columnas
const seeded = F.allForms();
if (seeded.length !== 4) fail(`seed: ${seeded.length}`);
if (text(document.querySelector('.page-title')) !== 'Formularios' || text(document.querySelector('.mk-count')) !== '4 formularios') fail('header');
if ([...document.querySelectorAll('.mk-tab')].map(text).join('|') !== 'Administrar|Analizar') fail('page tabs');
if ([...document.querySelectorAll('.mk-vtab')].map(text).join('|') !== 'Todos los formularios|Publicados') fail(`view tabs: ${[...document.querySelectorAll('.mk-vtab')].map(text).join('|')}`);
if (!text(document.querySelector('.views__add')).includes('Agregar vista (4/50)') || !document.querySelector('[data-fm="all-views"]') || !document.querySelector('[data-fm="folders"]')) fail('views bar');
const heads = [...document.querySelectorAll('.fm-table thead th')].map(text).join('|');
if (!heads.includes('Nombre') || !heads.includes('Visualizaciones de página') || !heads.includes('Envíos / visualizaciones de página')) fail(`columns: ${heads}`);
if (rows().length !== 4) fail(`all rows: ${rows().length}`);
const pub = seeded.find((f) => f.estado === 'publicado' && f.envios);
const pubRow = rows().find((r) => r.dataset.id === pub.id);
if (!text(pubRow).includes('Publicado') || !text(pubRow).includes(String(pub.visualizaciones)) || !text(pubRow).includes(String(pub.envios))) fail('row metrics');
click(document.querySelector('.mk-vtab[data-vid="publicado"]'));
if (rows().length !== 3) fail(`Publicados: ${rows().length}`);
click(document.querySelector('.mk-vtab[data-vid="all"]'));
change($('fm-tipo'), 'independiente');
if (rows().length !== 2) fail(`tipo filter: ${rows().length}`);
change($('fm-tipo'), '');
input($('fm-q'), 'cotización');
if (rows().length !== 1) fail(`search: ${rows().length}`);
input($('fm-q'), '');
log('lista:', seeded.map((f) => `${f.nombre} (${f.visualizaciones}/${f.envios})`).join(' · '));

// 2) Crear formulario → editor
click(document.querySelector('[data-fm="create"]'));
$('fm-new-name').value = 'Prueba smoke';
document.querySelector('input[name="fm-new-tipo"][value="independiente"]').checked = true;
click(document.querySelector('[data-fm="create-save"]'));
if (!location.search.includes('view=editor')) fail('create opens the editor');
const fid = new URLSearchParams(location.search).get('id');
if (F.formById(fid).tipo !== 'independiente' || document.querySelectorAll('.fm-field').length !== 3) fail('new form defaults');
click(document.querySelector('[data-addfield="company"]'));
click(document.querySelector('[data-addcustom="select"]'));
if (F.formById(fid).campos.length !== 5 || !document.querySelector('.fm-fieldform')) fail('add fields');
const sel = document.querySelector('.fm-field.is-editing');
change(sel.querySelector('[data-fp="label"]'), 'Tipo de obra');
change(document.querySelector('.fm-field.is-editing [data-fp="options"]'), 'Residencial\nComercial');
if (F.formById(fid).campos[4].label !== 'Tipo de obra' || F.formById(fid).campos[4].options.join(',') !== 'Residencial,Comercial') fail('edit field');
click(document.querySelector('.fm-field:nth-of-type(1) [data-move="1"]'));
if (F.formById(fid).campos[1].key !== 'firstname') fail('move field');
click(document.querySelector('[data-edtab="options"]'));
change(document.querySelector('[data-fo="boton"]'), 'Quiero mi cotización');
change(document.querySelector('[data-fo="lifecycle"]'), 'Oportunidad');
if (F.formById(fid).opciones.boton !== 'Quiero mi cotización' || F.formById(fid).opciones.lifecycle !== 'Oportunidad') fail('options');
click(document.querySelector('[data-fm="preview"]'));
if (document.querySelectorAll('#fm-modal .fpub__field').length !== 5) fail('preview');
click(document.querySelector('#fm-modal [data-bm="close"]'));
click(document.querySelector('[data-fm="publish"]'));
if (F.formById(fid).estado !== 'publicado') fail('publish');
click(document.querySelector('[data-fm="share"]'));
const url = $('fm-share-url').value;
if (!url.endsWith(`/f/?id=${fid}`) || !$('fm-share-code').value.includes('<iframe')) fail(`share: ${url}`);
click(document.querySelector('#fm-modal [data-bm="close"]'));
log('editor: 5 campos, opciones, publicado,', url);

// 3) Página pública: validación y envío (modo demo: localStorage)
const pubDom = new JSDOM('<!doctype html><body class="fpub-body"><main id="fpub-root"></main></body>', { url: `http://localhost/f/?id=${fid}` });
const keep = { window: globalThis.window, document: globalThis.document, location: globalThis.location };
globalThis.window = pubDom.window; globalThis.document = pubDom.window.document; globalThis.location = pubDom.window.location;
await import(resolve(here, '../src/form-public.js'));
await wait(50);
const pf = document.getElementById('fpub-form');
if (!pf || pf.querySelectorAll('.fpub__field').length !== 5 || text(pf.querySelector('button[type="submit"]')) !== 'Quiero mi cotización') fail('public form render');
pf.dispatchEvent(new pubDom.window.Event('submit', { bubbles: true, cancelable: true }));
await wait(20);
if (document.getElementById('fpub-error').hidden) fail('public validation');
pf.elements.firstname.value = 'Marta'; pf.elements.lastname.value = 'Smoke'; pf.elements.email.value = 'marta.smoke@example.com'; pf.elements.company.value = 'Vidrios Norte';
pf.elements[F.formById(fid).campos[4].key].value = 'Comercial';
pf.dispatchEvent(new pubDom.window.Event('submit', { bubbles: true, cancelable: true }));
await wait(50);
if (!document.querySelector('.fpub__done')) fail('public submit');
const stored = JSON.parse(localStorage.getItem('crm:form_submissions')).find((s) => s.formId === fid);
if (!stored || stored.valores.email !== 'marta.smoke@example.com' || stored.contactId !== null) fail('submission stored');
globalThis.window = keep.window; globalThis.document = keep.document; globalThis.location = keep.location;

// 4) Omni procesa el envío: contacto nuevo con su etapa y la actividad en su cronología
F.syncLocal();
const sub = F.submissionsOf(fid)[0];
const contact = data.allContacts().find((c) => c.email === 'marta.smoke@example.com');
if (!contact || sub.contactId !== Number(contact.id) || !sub.contactoNuevo) fail('contact created');
if (contact.lifecycle !== 'Oportunidad' || contact.source !== 'Formulario' || contact.company !== 'Vidrios Norte') fail(`contact fields: ${contact.lifecycle} ${contact.source} ${contact.company}`);
if (!data.activitiesFor('contacts', contact.id).some((a) => String(a.text).includes('Envió el formulario «Prueba smoke»'))) fail('timeline activity');
if (F.formById(fid).visualizaciones !== 1) fail(`views: ${F.formById(fid).visualizaciones}`);
log('envío → contacto', contact.id, contact.name, contact.lifecycle);

// 5) Envíos del formulario y exportar
click(document.querySelector('[data-fm="back"]'));
click(rows().find((r) => r.dataset.id === fid).querySelector('[data-fm="subs"]'));
if (!location.search.includes('view=submissions') || document.querySelectorAll('.fm-subs tbody tr').length !== 1 || !text(document.querySelector('.fm-subs tbody')).includes('Nuevo')) fail('submissions view');
let downloaded = '';
dom.window.URL.createObjectURL = () => 'blob:x'; dom.window.URL.revokeObjectURL = () => {};
const origCreate = document.createElement.bind(document);
document.createElement = (tag) => { const el = origCreate(tag); if (tag === 'a') el.click = () => { downloaded = el.download; }; return el; };
click(document.querySelector('[data-fm="export"]'));
document.createElement = origCreate;
if (!downloaded.endsWith('.csv')) fail('export submissions');
click(document.querySelector('[data-fm="back"]'));

// 6) Analizar
click(document.querySelector('[data-view="analyze"]'));
if ([...document.querySelectorAll('.mk-metric .kpi__label')].map(text).join('|') !== 'Visualizaciones de página|Envíos|Tasa de conversión|Contactos nuevos') fail('analyze metrics');
if (document.querySelectorAll('.mk-lc polyline').length !== 2 || document.querySelectorAll('#fm-an-table tbody tr').length !== 5) fail('analyze chart/table');
change($('fm-an-form'), fid);
if (document.querySelectorAll('#fm-an-table tbody tr').length !== 1 || text(document.querySelectorAll('.mk-metric .kpi__value')[1]) !== '1') fail('analyze form filter');
change($('fm-an-gran'), 'week');
click(document.querySelector('[data-view="manage"]'));

// 7) Clonar, archivar, eliminar
click(rows().find((r) => r.dataset.id === fid).querySelector('[data-fm="clone"]'));
const copy = F.allForms().find((f) => f.nombre === 'Prueba smoke (copia)');
if (!copy || copy.estado !== 'borrador' || copy.campos.length !== 5) fail('clone');
click(rows().find((r) => r.dataset.id === copy.id).querySelector('[data-fm="archive"]'));
if (F.formById(copy.id).estado !== 'archivado' || rows().some((r) => r.dataset.id === copy.id)) fail('archive hides from Todos');
click(document.querySelector('[data-fm="all-views"]'));
click(document.querySelector('#fm-modal [data-vid="archivado"]'));
if (rows().length !== 1) fail('Archivados view');
click(rows()[0].querySelector('[data-fm="delete"]'));
if (F.formById(copy.id)) fail('delete');
log('OK');
process.exit(0);
