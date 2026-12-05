// Propietario editado sobre la misma celda de la lista (tarea user-propietario-celda-inline, 4-dic-2026): al hacer
// clic en la celda Propietario de Contactos la propia celda se convierte en el selector .osel (con borde) con el menú
// abierto, sin el panel .cellpop; elegir guarda al instante (setField + actividad «Propiedad "Propietario del
// contacto" actualizada.»); elegir la misma persona, Esc o un clic fuera devuelven la celda a reposo sin guardar; el
// resto de propiedades (teléfono) siguen abriendo el .cellpop. Run: node scripts/smoke-propietario-celda-inline.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[propietario-celda]', ...a);
const fail = (msg) => { console.error(`[propietario-celda] FAIL: ${msg}`); process.exit(1); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
const dom = new JSDOM('<!doctype html><body class="app" data-type="contacts"><aside id="sidenav"></aside><header id="topbar"></header><main class="content" id="list-root"></main><div id="scrim"></div></body>', { url: 'http://localhost/contacts/', pretendToBeVisual: true });
for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'FormData', 'URL', 'Blob', 'MutationObserver', 'customElements', 'Option']) globalThis[k] = dom.window[k];
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
dom.window.HTMLElement.prototype.scrollIntoView = function () {};
dom.window.HTMLElement.prototype.scrollBy = function () {};
dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
const $ = (id) => document.getElementById(id);
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };

const data = await import(resolve(here, '../src/data.js'));
await import(resolve(here, '../src/contacts.js'));
await wait(40);
const cellOf = (id) => q(`#rows tr[data-id="${id}"] td[data-key="owner"]`);
const tr = q('#rows tr[data-id]');
const id = tr.dataset.id;
const before = data.findRecord('contacts', id).owner;
// (1) clic: el selector dentro de la celda, abierto, sin .cellpop
click(cellOf(id));
await wait(10);
if (!$('cellpop').hidden) fail('la celda Propietario no abre el panel flotante');
const osel = cellOf(id).querySelector('.osel');
if (!osel || !osel.classList.contains('osel--cell') || !osel.classList.contains('is-open')) fail('la celda se convierte en el selector .osel--cell con el menú abierto');
const opts = [...osel.querySelectorAll('.osel__opt')];
if (!opts.length || !text(opts[0]).includes('Sin asignar')) fail('«Sin asignar» primero');
if (!osel.querySelector('.osel__opt.is-selected') || !text(osel.querySelector('.osel__opt.is-selected')).includes(before)) fail('la persona actual marcada');
if (osel.querySelector('.osel__search')) fail('sin buscador con 5 personas');
// (2) elegir la misma persona: vuelve a reposo sin guardar ni actividad
const actsBefore = data.activitiesFor('contacts', id).filter((a) => a.type === 'prop').length;
click(opts.find((o) => text(o).includes(before)));
await wait(10);
if (cellOf(id).querySelector('.osel')) fail('elegir la misma persona devuelve la celda a reposo');
if (data.findRecord('contacts', id).owner !== before || data.activitiesFor('contacts', id).filter((a) => a.type === 'prop').length !== actsBefore) fail('elegir la misma persona no guarda nada');
// (3) Esc cancela sin guardar
click(cellOf(id));
await wait(10);
cellOf(id).querySelector('.osel').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
await wait(10);
if (cellOf(id).querySelector('.osel') || data.findRecord('contacts', id).owner !== before) fail('Esc cancela sin guardar');
// (4) clic fuera cancela sin guardar
click(cellOf(id));
await wait(10);
click($('total-pill')); // un elemento neutro (el h1 es un disparador de menú y detiene la propagación)
await wait(10);
if (cellOf(id).querySelector('.osel') || data.findRecord('contacts', id).owner !== before) fail(`clic fuera cancela sin guardar (osel en celda: ${Boolean(cellOf(id).querySelector('.osel'))}, propietario: ${data.findRecord('contacts', id).owner})`);
// (5) elegir otra persona guarda al instante: celda en reposo con el nuevo propietario y actividad en la cronología
click(cellOf(id));
await wait(10);
const other = [...cellOf(id).querySelectorAll('.osel__opt')].find((o) => !text(o).includes(before) && !text(o).includes('Sin asignar'));
const otherName = other.dataset.value;
click(other);
await wait(30);
if (data.findRecord('contacts', id).owner !== otherName) fail(`guardado al elegir (${data.findRecord('contacts', id).owner})`);
if (cellOf(id).querySelector('.osel') || !text(cellOf(id)).includes(otherName) || !cellOf(id).querySelector('.owner .avatar')) fail('la celda vuelve a reposo con avatar y nombre nuevos');
const act = data.activitiesFor('contacts', id).find((a) => a.type === 'prop' && a.extra && a.extra.key === 'owner');
if (!act || !/Propiedad "Propietario del contacto" actualizada/.test(act.text) || act.extra.from !== before || act.extra.to !== otherName) fail(`actividad: ${act && act.text}`);
if (!/Propietario del contacto" actualizado/.test(text($('toast')))) fail(`toast: ${text($('toast'))}`);
log(`celda Propietario: ${before} → ${otherName} guardado al elegir; misma persona / Esc / clic fuera cancelan; actividad «${act.text}»`);
// (6) otra propiedad sigue con el editor de celda flotante
click(q(`#rows tr[data-id="${id}"] td[data-key="phone"].cell--editable`));
await wait(10);
if ($('cellpop').hidden || !$('cp-value')) fail('la celda de teléfono sigue abriendo el .cellpop');
log('la celda de teléfono sigue con el editor de celda flotante');
console.log('[propietario-celda] OK');
process.exit(0);
