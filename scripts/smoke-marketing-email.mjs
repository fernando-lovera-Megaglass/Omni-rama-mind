// DOM smoke test for Marketing › Correo: the seeded e-mails and status tabs, the table and its row actions,
// the sending-method dialog and the template picker, the drag-and-drop editor (modules, sections, inline
// editing, autosave, header fields, footer), "Vista previa y prueba", the review checklist and the simulated
// send with metrics and timeline entries, and the Analizar tab. Run: node scripts/smoke-marketing-email.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[marketing]', ...a);
const fail = (msg) => { console.error(`[marketing] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main class="content" id="mkt-root"></main><div id="scrim"></div></body>', { url: 'http://localhost/marketing/email/' });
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
const $ = (id) => document.getElementById(id);
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const input = (el, v) => { el.value = v; el.dispatchEvent(new dom.window.Event('input', { bubbles: true })); };
const change = (el, v) => { el.value = v; el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = () => [...document.querySelectorAll('#mk-rows tr[data-id]')];

const data = await import(resolve(here, '../src/data.js'));
const M = await import(resolve(here, '../src/marketing-data.js'));
const T = await import(resolve(here, '../src/marketing-templates.js'));
await M.ready;
await import(resolve(here, '../src/marketing-email.js'));

// 1) Administrar: seed, status tabs with counts, columns
const counts = M.countsByEstado();
log('seed:', M.emails().length, '| counts:', JSON.stringify(counts), '| nav:', [...document.querySelectorAll('#sidenav .sidenav__sub')].find((a) => text(a).startsWith('Correo'))?.getAttribute('href'));
if (M.emails().length !== 6 || counts.enviado !== 3 || counts.borrador !== 1 || counts.programado !== 1 || counts.archivado !== 1) fail('seeded e-mails');
// Como HubSpot (18-dic-2026): «N correos de marketing», «Herramientas de correo», cuatro pestañas y las vistas como pestañas.
if (text(document.querySelector('.mk-count')) !== '6 correos de marketing' || !document.querySelector('.page-head a[href="../preferences/"]')) fail('header: count and «Herramientas de correo»');
if ([...document.querySelectorAll('.mk-tab')].map(text).join('|') !== 'Administrar|Plantillas|Analizar|Estado') fail('page tabs');
const tabs = [...document.querySelectorAll('.mk-vtab')].map(text);
log('tabs:', tabs.join(' | '));
if (tabs.join('|') !== 'Todos|Borradores|Programado|Enviados|Archivados' || !document.querySelector('.views__add') || !document.querySelector('[data-mk="all-views"]') || !document.querySelector('[data-mk="folders"]')) fail('view tabs, «Agregar vista», «Todas las vistas», «Carpetas»');
const heads = [...document.querySelectorAll('.mk-table thead th')].map(text).filter(Boolean).map((t) => t.replace(/\s[⇅↑↓]$/, ''));
log('columns:', heads.join(' | '));
if (!document.querySelector('#mk-pickall') || rows().some((r) => !r.querySelector('[data-pick]') || !r.querySelector('.mk-dot'))) fail('checkboxes and the status dot');
if (heads.join('|') !== 'Nombre del correo|Entregado|Tasa de apertura|Tasa de clics|Última actualización|Última actualización por|Fecha de publicación/envío') fail('columns');
click(document.querySelector('[data-estado="enviado"]'));
const sentRow = rows().find((r) => /Boletín de noviembre/.test(text(r)));
log('Enviados rows:', rows().length, '| boletín row:', [...sentRow.querySelectorAll('td')].slice(2, 5).map(text).join(' / '));
if (rows().length !== 3 || text(sentRow.querySelectorAll('td')[2]) !== '407' || text(sentRow.querySelectorAll('td')[3]) !== '27,5 %' || text(sentRow.querySelectorAll('td')[4]) !== '2,2 %') fail('sent rows and rates');
const actions = [...sentRow.querySelectorAll('.mk-rowactions button, .mk-rowactions .menu__item')].map(text);
log('row actions:', actions.join(' | '));
if (!actions.includes('Editar') || !actions.includes('Clonar') || !actions.includes('Archivar') || !actions.includes('Eliminar') || !actions.includes('Exportar')) fail('row actions');
click(document.querySelector('[data-estado="all"]'));
// «Tipo de correo» siempre; «Carpeta» y «Actualizado por» se agregan como filtros rápidos. Son chips (filter-chip), sin <select>.
if ([...document.querySelectorAll('.mk-toolbar filter-chip')].map((c) => c.id).join(',') !== 'mk-tipo') fail('only «Tipo de correo» at first');
click(document.querySelector('[data-quick="folder"]'));
click(document.querySelector('[data-quick="by"]'));
const chipIds = [...document.querySelectorAll('.mk-toolbar filter-chip')].map((c) => c.id);
log('toolbar filters:', chipIds.join(','), '| chip labels:', [...document.querySelectorAll('.mk-toolbar .qchip')].map(text).join(' | '));
if (document.querySelector('.mk-toolbar select') || chipIds.join(',') !== 'mk-tipo,mk-folder,mk-by') fail('toolbar must use three filter-chip controls, no <select>');
if (document.querySelectorAll('.mk-toolbar .qchip.is-set').length || !document.querySelector('#mk-folder .menu__panel') || !document.querySelector('#mk-by [data-value=""] .owner__name')) fail('chips start unset, have a menu panel and the people chip shows owners');
click($('mk-tipo').querySelector('.qchip'));
if (!$('mk-tipo').classList.contains('is-open') || $('mk-tipo').querySelector('.qchip').getAttribute('aria-expanded') !== 'true') fail('chip opens its menu');
click($('mk-tipo').querySelector('[data-value="automatizado"]'));
const folderValues = [...$('mk-folder').querySelectorAll('[data-value]')].map((o) => o.dataset.value).filter(Boolean);
log('tipo filter:', rows().length, '| chip:', text($('mk-tipo').querySelector('.qchip')), '| folder options:', folderValues.join(','));
if (rows().length !== 1 || !folderValues.includes('Boletines')) fail('type and folder filters');
if (!$('mk-tipo').querySelector('.qchip.is-set') || !/^Tipo de correo: Automatizado/.test(text($('mk-tipo').querySelector('.qchip'))) || $('mk-tipo').classList.contains('is-open')) fail('the chip shows the active value with is-set and closes after picking');
change($('mk-folder'), 'Boletines');
if (!/^Carpeta: Boletines/.test(text($('mk-folder').querySelector('.qchip'))) || rows().length > 1 || !document.querySelector('[data-mk="clear-filters"]')) fail('folder chip filters and shows «Carpeta: Boletines»');
change($('mk-folder'), '');
change($('mk-tipo'), '');
if (document.querySelectorAll('.mk-toolbar .qchip.is-set').length) fail('cleared chips drop is-set');
// Vistas: guardar los filtros como vista nueva, «Todas las vistas», cerrar la pestaña; «Carpetas» y «Filtros avanzados».
change($('mk-folder'), 'Boletines');
click(document.querySelector('.mk-toolbar__end [data-mk="view-create"]'));
$('mk-view-name').value = 'Boletines';
click(document.querySelector('[data-mk="view-create-save"]'));
if (text(document.querySelector('.views__tabwrap.is-active .views__tab')) !== 'Boletines' || rows().length !== 2 || !new URLSearchParams(location.search).get('vista')) fail('save the filters as a new view');
click(document.querySelector('[data-estado="all"]'));
if (rows().length !== 6) fail('«Todos» drops the view filters');
click(document.querySelector('[data-mk="all-views"]'));
if ([...document.querySelectorAll('#mk-modal tbody tr')].length !== 6) fail('«Todas las vistas» lists 5 standard + 1');
click(document.querySelector('#mk-modal [data-vid^="v-"]'));
if (text(document.querySelector('.views__tabwrap.is-active .views__tab')) !== 'Boletines') fail('open a view from «Todas las vistas»');
click(document.querySelector('[data-close-view^="v-"]'));
if (document.querySelectorAll('.views__tabwrap').length !== 5 || text(document.querySelector('.views__tabwrap.is-active .views__tab')) !== 'Todos') fail('close the view tab');
click(document.querySelector('[data-mk="folders"]'));
click(document.querySelector('[data-folder-pick="Boletines"]'));
if (rows().length !== 2) fail('«Carpetas» filters by folder');
click(document.querySelector('[data-mk="advanced"]'));
$('mk-adv-tipo').value = 'automatizado';
click(document.querySelector('[data-mk="advanced-apply"]'));
if (rows().length !== 0 || !/Filtros avanzados \(1\)/.test(text(document.querySelector('[data-mk="advanced"]')))) fail('advanced filters');
click(document.querySelector('[data-mk="clear-filters"]'));
// Acciones en lote: marcar dos y archivar; desarchivar; la casilla de arriba marca la página.
const two = rows().slice(0, 2).map((r) => r.dataset.id);
two.forEach((x) => { const cb = document.querySelector(`[data-pick="${x}"]`); cb.checked = true; cb.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
click(document.querySelector('[data-mk="bulk-archive"]'));
if (!two.every((x) => M.emailById(x).estado === 'archivado')) fail('bulk archive');
two.forEach((x) => { const cb = document.querySelector(`[data-pick="${x}"]`); cb.checked = true; cb.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
click(document.querySelector('[data-mk="bulk-unarchive"]'));
if (two.some((x) => M.emailById(x).estado === 'archivado')) fail('bulk unarchive');
const all = $('mk-pickall'); all.checked = true; all.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
if (document.querySelectorAll('[data-pick]:checked').length !== rows().length) fail('select the whole page');
all.checked = false; $('mk-pickall').checked = false; $('mk-pickall').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
// Plantillas y Estado
click(document.querySelector('[data-view="library"]'));
if (!document.querySelectorAll('.mk-tpl__card').length) fail('«Plantillas» tab');
click(document.querySelector('[data-view="health"]'));
// «Estado» como HubSpot: compara con tu propio historial (promedio de 12 meses o periodo anterior).
if (text(document.querySelector('.mk-hl__intro h2')) !== 'Monitoriza el estado de tu correo') fail('«Estado» title');
if ([...document.querySelectorAll('.mk-hl__tile .kpi__label')].map(text).join('|') !== 'Aperturas|Clickthroughs|Rebotes|Cancelaciones de suscripción|Correos enviados') fail(`«Estado» tiles: ${[...document.querySelectorAll('.mk-hl__tile .kpi__label')].map(text).join('|')}`);
if (!document.querySelector('.mk-hl__gauge') || !$('mk-hl-tipo') || !$('mk-hl-from') || !$('mk-hl-to')) fail('«Estado» gauge and filters');
if ([...document.querySelectorAll('.mk-an__card > .card__title, .mk-hl__main .card__title, .mk-hl__guide .card__title')].map(text).join('|') !== 'Calificación a lo largo del tiempo|Recomendaciones para ti|Correos con alto y bajo rendimiento|Segmentos de contactos con rendimiento alto y bajo|¿Deseas construir la mejor reputación para el correo?') fail(`«Estado» sections: ${[...document.querySelectorAll('.mk-an__card > .card__title, .mk-hl__main .card__title, .mk-hl__guide .card__title')].map(text).join('|')}`);
if (document.querySelectorAll('#mk-hl-table tbody tr').length !== 6 || !text(document.querySelector('.mk-hl__pager')).includes('1 de 2')) fail('«Estado» monthly table');
click(document.querySelector('[data-hl-page="1"]'));
if (!text(document.querySelector('.mk-hl__pager')).includes('2 de 2')) fail('«Estado» pager');
click(document.querySelector('[data-hl-metric="tasaRebote"]'));
if (text(document.querySelector('.mk-hl__main .card__title')) !== 'Rebotes a lo largo del tiempo' || document.querySelectorAll('.mk-hl__main .legend li').length !== 2) fail('«Estado» metric nav');
{
  const sentAt = M.emails().filter((e) => e.enviadoAt && e.enviados > 0).map((e) => new Date(e.enviadoAt));
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const last = new Date(Math.max(...sentAt));
  change($('mk-hl-from'), iso(new Date(last.getTime() - 20 * 86400000)));
  if (!text(document.querySelector('.mk-hl__tile .mk-hl__ref')).includes('Tu promedio de 12 meses')) fail('«Estado» reference label');
  const r = document.querySelector('input[name="mk-hl-cmp"][value="prev"]'); r.checked = true; r.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  if (!text(document.querySelector('.mk-hl__tile .mk-hl__ref')).includes('Periodo anterior') && !text(document.querySelector('.mk-hl__tile .mk-hl__ref')).includes('No hay suficientes datos')) fail('«Estado» compare with previous period');
  const r2 = document.querySelector('input[name="mk-hl-cmp"][value="avg12"]'); r2.checked = true; r2.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
}
click(document.querySelector('[data-mk="hl-guide"]'));
if (document.querySelectorAll('#mk-modal .mk-hl__guide-list li').length !== 7) fail('«Estado» guide');
click(document.querySelector('#mk-modal [data-bm="close"]'));
click(document.querySelector('[data-view="manage"]'));
// clone + archive + delete
const before = M.emails().length;
click(rows()[0].querySelector('[data-mk="clone"]'));
log('after clone:', M.emails().length, '|', M.emails()[0].nombre, '| estado:', M.emails()[0].estado);
if (M.emails().length !== before + 1 || !/\(copia\)$/.test(M.emails()[0].nombre) || M.emails()[0].estado !== 'borrador') fail('clone');
const cloneId = M.emails()[0].id;
click(document.querySelector(`tr[data-id="${cloneId}"] [data-mk="archive"]`));
if (M.emailById(cloneId).estado !== 'archivado') fail('archive');
click(document.querySelector('[data-estado="archivado"]'));
click(document.querySelector(`tr[data-id="${cloneId}"] [data-mk="archive"]`));
if (M.emailById(cloneId).estado !== 'borrador') fail('unarchive restores the previous state');
click(document.querySelector('[data-estado="all"]'));
click(document.querySelector(`tr[data-id="${cloneId}"] [data-mk="delete"]`));
log('after delete:', M.emails().length);
if (M.emails().length !== before) fail('delete');

// 2) Crear correo → método de envío → plantillas
click(document.querySelector('[data-mk="create"]'));
// Panel lateral «Crear correo» con tarjetas, como HubSpot (18-dic-2026): elegir una lleva a las plantillas.
const drawer = document.querySelector('.drawer.mk-create');
const methods = drawer ? [...drawer.querySelectorAll('.mk-method strong')].map(text) : [];
log('create drawer:', text(drawer && drawer.querySelector('.drawer__head h2')), '|', methods.join(' / '));
if (!drawer || text(drawer.querySelector('.drawer__head h2')) !== 'Crear correo' || methods.join('/') !== 'Normal/Automatizado/Blog' || drawer.querySelectorAll('.mk-method svg').length !== 3) fail('«Crear correo» drawer with three cards');
click(drawer.querySelector('[data-method="normal"]'));
if (document.querySelector('.drawer.mk-create')) fail('choosing a method closes the drawer');
const cats = [...document.querySelectorAll('.mk-tpl__cat')].map((b) => text(b).replace(/\s\d+$/, ''));
const cards = () => [...document.querySelectorAll('.mk-tpl__card')];
log('templates:', text(document.querySelector('h1')), '| categories:', cats.join(', '), '| cards:', cards().length, '| blank:', Boolean(document.querySelector('[data-mk="blank"]')));
if (text(document.querySelector('h1')) !== 'Seleccionar plantilla' || !cats.includes('Boletín informativo') || !cats.includes('Texto sin formato') || cards().length < 6 + 6 || !document.querySelector('[data-mk="blank"]')) fail('template picker');
if (T.TEMPLATES.length < 5 || !T.TEMPLATES.every((t) => t.categoria && t.modules().length)) fail('base templates');
click(document.querySelector('.mk-tpl__cat[data-cat="Evento"]'));
log('Evento cards:', cards().map((c) => text(c.querySelector('h3'))).join(' | '));
if (cards().length !== 1 || text(cards()[0].querySelector('h3')) !== 'Invitación a evento') fail('category filter');
click(cards()[0].querySelector('[data-mk="tpl-preview"]'));
const previewDoc = $('mk-modal').querySelector('iframe.mk-preview')?.getAttribute('srcdoc') || '';
log('preview iframe:', /MEGAGLASS/.test(previewDoc), /Reservar plaza/.test(previewDoc), /Darme de baja/.test(previewDoc));
if (!/MEGAGLASS/.test(previewDoc) || !/Reservar plaza/.test(previewDoc) || !/Darme de baja/.test(previewDoc)) fail('template preview renders brand, modules and footer');
click($('mk-modal').querySelector('[data-bm="close"]'));
input($('tpl-q'), 'boletín');
click(document.querySelector('.mk-tpl__cat[data-cat=""]'));
input($('tpl-q'), 'boletín mensual');
click(cards()[0].querySelector('[data-mk="tpl-use"]'));

// 3) the editor
const current = () => M.emailById(new URLSearchParams(location.search).get('id'));
log('editor:', Boolean(document.querySelector('.mk-editor')), '| name:', $('mk-name').value, '| modules:', current().contenido.length, '| palette:', [...document.querySelectorAll('.mk-mod')].map(text).join(', '));
if (!document.querySelector('.mk-editor') || current().plantilla !== 'newsletter' || current().contenido.length !== 6) fail('editor opens with the template content');
const palette = [...document.querySelectorAll('.mk-mod')].map(text);
if (palette.join('|') !== '¶Texto|▭Botón|◎Redes sociales|<>HTML|▣Imagen|▶Video|—Divisor') fail('module palette (Base / Medios / Estructura)');
log('header fields:', Boolean($('mk-to')), Boolean($('mk-from-name')), Boolean($('mk-from-email')), Boolean($('mk-subject')), '| zones:', document.querySelectorAll('.mz').length, '| footer:', text(document.querySelector('.mk-canvas__footer')).slice(0, 40));
if (!$('mk-to') || document.querySelectorAll('.mz').length !== 7 || !/Darme de baja/.test(text(document.querySelector('.mk-canvas__footer')))) fail('header fields, drop zones and automatic footer');
// drop a button module into the first zone (drag & drop)
const dt = { data: {}, setData(k, v) { this.data[k] = v; }, getData(k) { return this.data[k]; }, effectAllowed: '' };
const ev = (type, target) => { const e = new dom.window.MouseEvent(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'dataTransfer', { value: dt }); target.dispatchEvent(e); };
ev('dragstart', document.querySelector('.mk-mod[data-mod="button"]'));
ev('dragover', document.querySelector('.mz[data-index="0"]'));
ev('drop', document.querySelector('.mz[data-index="0"]'));
log('after drop:', current().contenido[0].type, '| editing opened:', document.querySelector('.mk-module.is-editing')?.dataset.mid === current().contenido[0].id);
if (current().contenido[0].type !== 'button' || current().contenido.length !== 7 || !document.querySelector('.mk-module.is-editing')) fail('dropping a module inserts it at the zone and opens its inline editor');
// inline edit of the button
input(document.querySelector('.mk-module.is-editing [data-prop="label"]'), 'Ver el catálogo 2027');
log('inline edit:', current().contenido[0].props.label, '| view updated:', /Ver el catálogo 2027/.test(document.querySelector('.mk-module.is-editing .mk-module__view').innerHTML));
if (current().contenido[0].props.label !== 'Ver el catálogo 2027') fail('inline edit saves the property');
click(document.querySelector('[data-mk="done"]'));
if (document.querySelector('.mk-module.is-editing')) fail('Listo closes the editor');
// click a palette item appends; sections tab; move / delete
click(document.querySelector('.mk-mod[data-mod="divider"]'));
if (current().contenido[current().contenido.length - 1].type !== 'divider') fail('click on a module appends it');
click(document.querySelector('[data-addtab="sections"]'));
log('sections:', [...document.querySelectorAll('.mk-mod[data-section]')].map(text).join(' | '));
if (document.querySelectorAll('.mk-mod[data-section]').length < 3) fail('sections tab');
click(document.querySelector('.mk-mod[data-section="text-button"]'));
if (current().contenido.length !== 10) fail('a section adds its modules');
const firstId = current().contenido[0].id;
click(document.querySelector(`.mk-module[data-mid="${firstId}"] [data-mv="1"]`));
if (current().contenido[1].id !== firstId) fail('move down');
click(document.querySelector(`.mk-module[data-mid="${firstId}"] [data-del]`));
if (current().contenido.some((m) => m.id === firstId) || current().contenido.length !== 9) fail('delete module');
// header fields autosave
input($('mk-name'), 'Boletín de prueba automatizada');
input($('mk-subject'), 'Asunto de prueba');
change($('mk-from-email'), 'boletin@megaglass.us');
await wait(900);
log('autosaved:', current().nombre, '|', current().asunto, '|', current().deEmail, '| status:', text($('mk-savestatus')));
if (current().nombre !== 'Boletín de prueba automatizada' || current().asunto !== 'Asunto de prueba' || current().deEmail !== 'boletin@megaglass.us' || !/^Guardado/.test(text($('mk-savestatus')))) fail('autosave');
if (!/Boletín de prueba automatizada/.test(JSON.parse(mem['crm:marketing_emails'])[0].nombre)) fail('persisted');
// preview and test send
click(document.querySelector('[data-mk="preview"]'));
log('preview:', Boolean($('mk-modal').querySelector('iframe.mk-preview')), '| test form:', Boolean($('mk-test')));
const testContact = data.allContacts().find(c => c.email);
$('mk-test').elements.to.value = testContact.email;
$('mk-test').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
const testHtml = $('mk-modal').querySelector('iframe').getAttribute('srcdoc');
if (!testHtml.includes(`c=${testContact.id}&amp;e=${current().id}`) || testHtml.includes('#unsubscribe')) fail('personalized test preferences link');
click($('mk-modal').querySelector('[data-bm="close"]'));

// 4) Revisar y enviar
click(document.querySelector('[data-mk="review"]'));
const checks = [...document.querySelectorAll('.mk-check__item')].map((li) => `${li.classList.contains('is-ok') ? 'ok' : 'bad'}:${text(li.querySelector('strong'))}`);
log('checklist:', checks.join(' | '), '| send enabled:', !document.querySelector('[data-mk="send"]').disabled);
if (checks.join('|') !== 'ok:Destinatarios|ok:Asunto|ok:Remitente|ok:Contenido' || document.querySelector('[data-mk="send"]').disabled) fail('checklist');
const n = M.recipientsOf(current()).length;
const someContact = M.recipientsOf(current())[0];
const actsBefore = data.activitiesFor('contacts', someContact.id).length;
const id = current().id;
click(document.querySelector('[data-mk="send"]'));
const sent = M.emailById(id);
log('sent:', sent.estado, '| enviados:', sent.enviados, 'of', n, '| entregados:', sent.entregados, '| aperturas:', sent.aperturas, '| clics:', sent.clics, '| toast:', text($('toast')), '| view:', new URLSearchParams(location.search).get('view'), new URLSearchParams(location.search).get('estado'));
if (sent.estado !== 'enviado' || sent.enviados !== n || sent.entregados < Math.floor(n * 0.96) || sent.entregados > n || sent.aperturas < Math.floor(sent.entregados * 0.1) || sent.aperturas > Math.ceil(sent.entregados * 0.35) || sent.clics > Math.ceil(sent.entregados * 0.04)) fail('simulated send and metrics');
const act = data.activitiesFor('contacts', someContact.id)[0];
log('contact timeline:', act.type, '|', act.text, '|', act.who);
if (data.activitiesFor('contacts', someContact.id).length !== actsBefore + 1 || act.type !== 'email' || act.text !== 'Correo de marketing: Boletín de prueba automatizada') fail('every recipient gets the activity');
if (!document.querySelector('.mk-vtab[data-estado="enviado"].is-active')) fail('back on the Enviados tab');
// schedule another one
const sched = M.createEmail({ nombre: 'Programado de prueba', asunto: 'Asunto', plantilla: 'promo' });
const later = M.sendEmail(sched.id, { at: new Date(Date.now() + 86400000).toISOString() });
log('scheduled:', later.estado, '|', later.programadoPara && later.programadoPara.slice(0, 10));
if (later.estado !== 'programado' || !later.programadoPara) fail('schedule');
// scheduling freezes the recipients and the sender account for the server worker (marketing-process)
const snap = later.destinatarios || {};
if (snap.kind !== 'all' || !Array.isArray(snap.ids) || snap.ids.length !== M.recipientsOf(later).length || !snap.ids.every((x) => typeof x === 'number') || !snap.snapshotAt || !('senderAccountId' in snap)) fail(`snapshot for the worker: ${JSON.stringify(snap).slice(0, 120)}`);
log('snapshot for the worker:', snap.ids.length, 'contact ids |', snap.senderAccountId || 'sender matched by de_email');
const unsched = M.updateEmail(sched.id, { estado: 'borrador', programadoPara: null });
if (unsched.estado !== 'borrador' || !Array.isArray(unsched.destinatarios.ids)) fail('unscheduling keeps the audience');
const bad = M.createEmail({ nombre: 'Sin asunto', asunto: '', plantilla: 'plain' });
if (M.sendEmail(bad.id)) fail('an incomplete e-mail cannot be sent');

// 5) Analizar, como HubSpot (18-dic-2026): tipo y periodo, interacción y entrega frente al periodo anterior, motivos
// de baja, rendimiento en el tiempo y panel de desempeño.
click(document.querySelector('[data-view="analyze"]'));
const titles = [...document.querySelectorAll('.mk-an__card .card__title')].map(text);
log('analyze cards:', titles.join(' | '));
if (titles.join('|') !== 'Interacción de destinatarios|Entrega|Motivos de cancelación de la suscripción|Rendimiento a lo largo del tiempo|Panel de desempeño') fail('Analizar cards');
const metricLabels = [...document.querySelectorAll('.mk-metric .kpi__label')].map(text);
if (metricLabels.join('|') !== 'Enviados|Tasa de apertura|Tasa de clics|Tasa de clickthrough|Tasa de entrega|Tasa de rebote|Tasa de cancelación de suscripción') fail(`metrics: ${metricLabels.join('|')}`);
const changeAn = (id, v) => { const el = $(id); el.value = v; el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
changeAn('mk-an-from', ymd(new Date(Date.now() - 120 * 86400000)));
const a = M.analytics();
const tableRows = document.querySelectorAll('#mk-an-table tbody tr[data-id]').length;
const sentShown = text(document.querySelector('.mk-metric .kpi__value'));
const expected = a.sent.filter((e) => Date.now() - new Date(e.enviadoAt).getTime() <= 120 * 86400000);
log('analyze (120 días):', tableRows, 'correos | enviados', sentShown, '| esperado', expected.reduce((x, e) => x + e.enviados, 0));
if (tableRows !== expected.length || sentShown !== expected.reduce((x, e) => x + e.enviados, 0).toLocaleString('es-ES')) fail('the period filters the metrics and the table');
if (!/Comparado con \| 121 días anteriores/.test(text(document.querySelector('.mk-an__card')))) fail('compared with the previous period of the same length');
changeAn('mk-an-tipo', 'automatizado');
if (document.querySelectorAll('#mk-an-table tbody tr[data-id]').length !== expected.filter((e) => e.tipo === 'automatizado').length) fail('the type filters');
changeAn('mk-an-tipo', '');
changeAn('mk-an-gran', 'month');
if (document.querySelectorAll('.mk-lc__col').length < 4 || document.querySelectorAll('.mk-lc__svg polyline').length !== 2) fail('two lines, one point per month');
changeAn('mk-an-a', 'tasaEntrega');
if ([...document.querySelectorAll('.legend--row li')].map(text).join('|') !== 'Tasa de entrega|Tasa de apertura') fail('the metric selectors change the lines');
if (!document.querySelector('.mk-lc__tip')) fail('hover tooltip');
input($('mk-an-q'), 'noviembre');
if (document.querySelectorAll('#mk-an-table tbody tr[data-id]').length !== 1) fail('search in the performance panel');
// Una baja con motivo aparece en «Motivos de cancelación de la suscripción».
const someone = data.allContacts()[0];
someone.marketingOptOut = 'Sí'; someone.marketingOptOutAt = new Date().toISOString(); someone.marketingOptOutReason = 'Recibo demasiados correos';
changeAn('mk-an-gran', 'week');
if (!/Recibo demasiados correos/.test(text(document.querySelectorAll('.mk-an__card')[2])) || !document.querySelector('.mk-an__card .donut:not(.donut--empty)')) fail('unsubscribe reasons donut');
click(document.querySelector('[data-mk="an-how"]'));
if (text($('mk-modal-title')) !== 'Cómo se calcula el cambio de porcentaje') fail('«Cómo se calcula…»');
click($('mk-modal').querySelector('[data-bm="close"]'));
log('OK');
process.exit(0);
