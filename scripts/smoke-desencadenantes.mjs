// Panel «Desencadenantes» del editor de workflows (capturas del usuario, 18-dic-2026): «Desde cero» abre el editor
// sin pasar por la página «Crear workflow», crea el borrador y muestra primero «Desencadenantes» a la izquierda con
// el lienzo bloqueado; cada opción pide el tipo de objeto y «Guardar»; «En una programación» guarda cuándo y el
// motor inscribe en cada fecha. Run: node scripts/smoke-desencadenantes.mjs
// Hecho por: Orlando Genaro Flores.
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const fail = (msg) => { console.error(`[desencadenantes] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body class="app app--editor"><main class="wfe-root" id="wfe-root"></main></body>', { url: 'http://localhost/automation/editor/?nuevo=1', pretendToBeVisual: true });
for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent', 'FormData', 'URL', 'Blob']) globalThis[k] = dom.window[k];
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('falta el elemento'); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const change = (el, v) => { if (!el) fail('falta el campo'); el.value = v; el.dispatchEvent(new window.Event('change', { bubbles: true })); };
const settle = () => new Promise((r) => setTimeout(r, 400));
const head = () => text(q('.wfe__panelhead strong'));

await import(resolve(here, '../src/data.js'));
const W = await import(resolve(here, '../src/workflows-data.js'));
await W.ready;
const before = W.workflows().length;
await import(resolve(here, '../src/workflow-editor.js'));
const E = await import(resolve(here, '../src/workflow-engine.js'));
E.stopWorkflowChecker();

// «Desde cero»: crea el borrador, limpia la dirección y abre «Desencadenantes» a la izquierda con el lienzo bloqueado.
if (W.workflows().length !== before + 1) fail('«Desde cero» crea el borrador');
const id = new URLSearchParams(location.search).get('id');
if (!id || location.search.includes('nuevo')) fail('la dirección queda con el id del borrador');
if (!W.workflowById(id).trigger.pending || !W.problemsOf(W.workflowById(id)).some((p) => p.includes('desencadenante'))) fail('el borrador espera su desencadenante');
if (q('#wfe-panel').hidden || head() !== 'Desencadenantes') fail('abre primero «Desencadenantes»');
if (!q('.wfe__work').classList.contains('wfe__work--left') || !q('.wfe__work').classList.contains('wfe__work--locked')) fail('a la izquierda y con el lienzo bloqueado');
if (q('[data-we="panel-close"]')) fail('sin elegir, el panel no se cierra');
if (text(q('.wft__title')) !== 'Elige un desencadenante para iniciar este workflow') fail('título');
if (qa('.wft__tile').map(text).join('|') !== 'Se activa manualmente|Cumple los criterios del filtro|En una programación') fail('las tres opciones');

// «Valores de los datos»: primero los objetos, luego sus propiedades; el buscador busca en todos y sin acentos.
if (qa('[data-trigger-objpick]').map(text).join('|') !== 'Contactos|Empresas|Negocios|Tickets') fail('los objetos');
click(q('[data-trigger-objpick="tickets"]'));
if (!q('.wft__cat').open || !qa('[data-trigger-prop]').length || qa('[data-trigger-prop]').some((b) => b.dataset.triggerObj !== 'tickets')) fail('las propiedades del objeto');
click(q('[data-trigger-objpick=""]'));
if (!q('[data-trigger-objpick="deals"]')) fail('volver a los objetos');
const box = q('#wfe-trq'); box.value = 'pais'; box.dispatchEvent(new window.Event('input', { bubbles: true }));
const found = qa('[data-trigger-prop]');
if (!found.length || !found.every((b) => /pa[ií]s/i.test(b.textContent))) fail('el buscador ignora acentos');
if (qa('.wft__tile').length) fail('al buscar se filtran las opciones');

// Una propiedad: toma su objeto, crea la condición, desbloquea y abre los detalles a la derecha.
const pick = found[0];
const key = pick.dataset.triggerProp;
const obj = pick.dataset.triggerObj;
click(pick);
await settle();
if (head() !== 'Desencadenante de inscripción' || q('.wfe__work').classList.contains('wfe__work--left') || q('.wfe__work').classList.contains('wfe__work--locked')) fail('la propiedad abre los detalles');
const afterProp = W.workflowById(id);
if (q('[data-cond-prop]').value !== key || afterProp.objectType !== obj || afterProp.trigger.pending || afterProp.trigger.groups[0].conditions[0].property !== key) fail('la condición usa la propiedad y su objeto');

// Vaciar: la tarjeta vuelve a abrir «Desencadenantes» (ya con «Cerrar» y sin bloqueo).
click(q('[data-we="trigger-clear"]'));
click(q('.wfn--trigger .wfn__head'));
if (head() !== 'Desencadenantes' || q('#wfe-trq').value !== '' || !q('[data-we="panel-close"]') || q('.wfe__work').classList.contains('wfe__work--locked')) fail('la tarjeta vacía abre «Desencadenantes»');

// «Se activa manualmente»: el segundo paso pide el objeto; «Guardar».
click(q('[data-trigger="manual"]'));
if (head() !== 'Se activa manualmente' || !q('#wft-object') || !q('[data-trigger-save]')) fail('segundo paso de «Se activa manualmente»');
click(q('[data-trigger-back]'));
if (head() !== 'Desencadenantes') fail('«Volver a los desencadenantes»');
click(q('[data-trigger="manual"]'));
change(q('#wft-object'), 'companies');
click(q('[data-trigger-save]'));
await settle();
const manual = W.workflowById(id);
if (!manual.trigger.manual || manual.objectType !== 'companies' || manual.trigger.groups.length || !q('#wfe-panel').hidden) fail('inscripción manual de empresas');
if (text(q('.wfn--trigger strong')) !== 'Se activa manualmente') fail('la tarjeta dice «Se activa manualmente»');
if (W.problemsOf(manual).some((p) => p.includes('no tiene condiciones'))) fail('una manual no avisa que no tiene condiciones');

// «Detalles» abre los detalles; agregar un grupo quita lo manual.
click(q('[data-we="select-trigger"]'));
if (head() !== 'Desencadenante de inscripción') fail('«Detalles» abre los detalles');
click(q('[data-grp-add]'));
await settle();
if (W.workflowById(id).trigger.manual) fail('con condiciones deja de ser manual');

// «En una programación»: objeto, frecuencia, día y hora; luego los criterios.
click(q('[data-we="trigger-clear"]'));
click(q('.wfn--trigger .wfn__head'));
click(q('[data-trigger="schedule"]'));
if (head() !== 'En una programación' || !q('[data-sched="freq"]') || !q('[data-sched="time"]')) fail('segundo paso de la programación');
change(q('#wft-object'), 'deals');
change(q('[data-sched="freq"]'), 'weekly');
if (!q('[data-sched="weekday"]') || q('[data-sched="date"]')) fail('semanal pide el día de la semana');
change(q('[data-sched="weekday"]'), '3');
change(q('[data-sched="time"]'), '08:30');
click(q('[data-trigger-save]'));
await settle();
const sched = W.workflowById(id);
if (sched.objectType !== 'deals' || !sched.trigger.schedule || sched.trigger.schedule.freq !== 'weekly' || sched.trigger.schedule.weekday !== 3 || sched.trigger.schedule.time !== '08:30' || sched.trigger.manual) fail('se guarda la programación');
if (head() !== 'Desencadenante de inscripción' || !q('[data-sched-scope="wf"]') || !q('[data-grp-add]')) fail('después pide los criterios');
if (text(q('.wfn--trigger strong')) !== 'En una programación' || !text(q('.wfn--trigger')).includes('Cada miércoles a las 08:30')) fail('la tarjeta muestra la programación');
change(q('[data-sched="time"][data-sched-scope="wf"]'), '10:00');
await settle();
if (W.workflowById(id).trigger.schedule.time !== '10:00') fail('la hora se cambia desde los detalles');

// «Omitir desencadenante y elegir registros elegibles» abre los criterios.
click(q('[data-we="trigger-clear"]'));
click(q('.wfn--trigger .wfn__head'));
click(q('.wft__skip'));
if (head() !== 'Desencadenante de inscripción' || !q('[data-grp-add]')) fail('«Omitir…» abre los criterios');

// Las fechas de la programación.
const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi).getTime();
const eq = (a, b, msg) => { if ((a ? a.getTime() : null) !== b) fail(`${msg}: ${a}`); };
eq(W.lastOccurrence({ freq: 'daily', time: '09:00' }, at(2026, 12, 18, 10, 0)), at(2026, 12, 18, 9, 0), 'diaria, ya pasó hoy');
eq(W.lastOccurrence({ freq: 'daily', time: '09:00' }, at(2026, 12, 18, 8, 0)), at(2026, 12, 17, 9, 0), 'diaria, todavía no hoy');
eq(W.lastOccurrence({ freq: 'weekly', weekday: 1, time: '09:00' }, at(2026, 12, 18, 10, 0)), at(2026, 12, 14, 9, 0), 'semanal (lunes)');
eq(W.lastOccurrence({ freq: 'monthly', monthday: 31, time: '09:00' }, at(2026, 12, 18, 10, 0)), at(2026, 11, 30, 9, 0), 'mensual, mes corto');
eq(W.lastOccurrence({ freq: 'once', date: '2026-12-20', time: '09:00' }, at(2026, 12, 18, 10, 0)), null, 'una vez, en el futuro');
if (W.scheduleText({ freq: 'monthly', monthday: 5, time: '7:05' }) !== 'El día 5 de cada mes a las 07:05') fail('texto de la programación');

// El motor: publicar no inscribe; en la fecha inscribe a los que cumplen, una sola vez por fecha.
const ok = W.recordsOf('contacts').find((r) => r.email);
const wf = W.createWorkflow({ name: 'Programado', objectType: 'contacts', trigger: { groups: [{ id: 'g', conditions: [{ id: 'c', property: 'email', operator: 'eq', value: ok.email }] }], reenroll: false, schedule: { freq: 'daily', time: '09:00' } } });
const pub = await E.publishWorkflow(wf.id, { now: at(2026, 12, 18, 8, 0) });
if (!pub || !pub.scheduled || pub.enrolled !== 0 || E.runsOf(wf.id).length) fail('publicar una programación no inscribe a nadie');
W.saveWorkflow(wf.id, { publishedAt: new Date(at(2026, 12, 18, 8, 0)).toISOString() });
if (await E.runSchedules(at(2026, 12, 18, 8, 30)) !== 0) fail('antes de la hora no inscribe');
if (await E.runSchedules(at(2026, 12, 18, 9, 1)) !== 1 || E.runsOf(wf.id).length !== 1) fail('a la hora inscribe a quien cumple');
if (await E.runSchedules(at(2026, 12, 18, 9, 2)) !== 0) fail('una sola vez por fecha');
if (await E.runSchedules(at(2026, 12, 19, 9, 1)) !== 1) fail('al día siguiente vuelve a inscribir');
console.log('[desencadenantes] OK: desde cero sin página intermedia; panel a la izquierda con el lienzo bloqueado; objetos y propiedades; buscador; manual; programación (fechas y motor); detalles; omitir.');
process.exit(0);
