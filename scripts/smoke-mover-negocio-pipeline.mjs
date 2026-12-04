// Mover un negocio de pipeline (tarea user-mover-negocio-pipeline, 4-dic-2026) desde la ficha y desde la celda de la
// lista, siempre con la re-selección de la etapa del pipeline destino:
// (1) Ficha: la fila Pipeline tiene lápiz; el editor en línea ofrece los pipelines reales (dealPipelineDefs) y un
//     segundo select con las etapas del destino que cambia con el pipeline; al guardar, pipeline y etapa quedan
//     coherentes, la barra de etapas se redibuja y la cronología registra «Pipeline cambiado de X a Y y etapa de A a B».
// (2) Lista: el editor de la celda Pipeline muestra el select de etapa del destino; guardar deja pipeline + etapa
//     coherentes y registra la misma actividad. Nunca queda un negocio con una etapa que su pipeline no tiene.
// Run: node scripts/smoke-mover-negocio-pipeline.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[mover-pipeline]', ...a);
const fail = (msg) => { console.error(`[mover-pipeline] FAIL: ${msg}`); process.exit(1); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText() {} } }, configurable: true });
const useDom = (html, url) => {
  const dom = new JSDOM(html, { url, pretendToBeVisual: true });
  for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'FormData', 'URL', 'Blob', 'MutationObserver', 'customElements', 'Option']) globalThis[k] = dom.window[k];
  dom.window.HTMLElement.prototype.scrollIntoView = function () {};
  dom.window.HTMLElement.prototype.scrollBy = function () {};
  dom.window.confirm = () => true;
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  return dom;
};
const $ = (id) => document.getElementById(id);
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const click = (el) => { if (!el) fail('missing element to click'); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const change = (el, v) => { el.value = v; el.dispatchEvent(new window.Event('input', { bubbles: true })); el.dispatchEvent(new window.Event('change', { bubbles: true })); };
const stageKeys = (stages) => stages.map((s) => s[0]);

// ---------- (1) la ficha del negocio ----------
useDom('<!doctype html><body class="app" data-type="deals"><aside id="sidenav"></aside><header id="topbar"></header><main id="record-root" class="content content--record"></main><div id="scrim"></div></body>', 'http://localhost/deals/record/?id=1');
const data = await import(resolve(here, '../src/data.js'));
const defs = data.dealPipelineDefs();
const names = defs.map((p) => p.name);
const deal = data.findRecord('deals', 1);
if (!deal || !names.includes(deal.pipeline)) fail(`negocio 1 con pipeline real (${deal && deal.pipeline})`);
await import(resolve(here, '../src/record.js'));
await wait(60);
const row = () => q('#rec-props .props__row[data-key="pipeline"]');
if (!row()) fail('fila Pipeline en «Acerca de»');
const pen = row().querySelector('[data-edit-key="pipeline"]');
if (!pen) fail('la fila Pipeline debe tener lápiz (editable)');
click(pen);
const form = row().querySelector('.props__form');
const sel = form && form.querySelector('select[data-edit="pipeline"]');
if (!sel) fail('editor en línea de Pipeline con select');
const offered = [...sel.options].map((o) => o.value);
if (JSON.stringify(offered) !== JSON.stringify(names)) fail(`opciones del select: ${offered.join(', ')}`);
const stageSel = () => form.querySelector('select[data-edit-stage]');
if (!stageSel()) fail('segundo select con la etapa del pipeline destino');
if (stageSel().value !== deal.stage) fail(`la etapa propuesta en el mismo pipeline es la actual (${stageSel().value} ≠ ${deal.stage})`);
const target = defs.find((p) => p.name !== deal.pipeline && !stageKeys(p.stages).includes(deal.stage)) || defs.find((p) => p.name !== deal.pipeline);
change(sel, target.name);
const destStages = [...stageSel().options].map((o) => o.value);
if (JSON.stringify(destStages) !== JSON.stringify(stageKeys(target.stages))) fail(`las etapas del destino: ${destStages.join(', ')}`);
const proposed = stageSel().value;
const expectedProposed = stageKeys(target.stages).includes(deal.stage) ? deal.stage : (target.stages.find((s) => !data.isClosedStage(s[0])) || target.stages[0])[0];
if (proposed !== expectedProposed) fail(`etapa propuesta ${proposed} (esperaba ${expectedProposed})`);
const chosen = (target.stages.filter((s) => !data.isClosedStage(s[0]))[1] || target.stages[0])[0];
change(stageSel(), chosen);
form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
await wait(80);
const after = data.findRecord('deals', 1);
if (after.pipeline !== target.name || after.stage !== chosen) fail(`guardado: pipeline ${after.pipeline}, etapa ${after.stage} (esperaba ${target.name} / ${chosen})`);
if (!stageKeys(data.stagesFor(after.pipeline)).includes(after.stage)) fail('la etapa guardada no existe en el pipeline guardado');
if (text(row().querySelector('dd')).indexOf(target.name) < 0) fail('la fila muestra el pipeline nuevo');
const barSteps = qa('#rec-stages .stages__step').map((b) => b.dataset.stage);
const barExpected = target.stages.filter((s) => !data.isClosedStage(s[0]) || s[0] === 'won').map((s) => s[0]);
if (JSON.stringify(barSteps) !== JSON.stringify(barExpected)) fail(`barra de etapas redibujada: ${barSteps.join(', ')}`);
if (!q('#rec-stages .stages__step.is-current') || q('#rec-stages .stages__step.is-current').dataset.stage !== chosen) fail('la barra marca la etapa elegida');
const act = data.activitiesFor('deals', 1).find((a) => a.type === 'prop' && a.extra && a.extra.key === 'pipeline');
if (!act || !act.text.startsWith(`Pipeline cambiado de «${deal.pipeline}» a «${target.name}»`) || !/ y etapa de «.+» a «.+»\.$/.test(act.text)) fail(`actividad: ${act && act.text}`);
if (!qa('#rec-timeline .tl__item').some((li) => text(li).includes('Pipeline cambiado'))) fail('la cronología muestra la actividad');
log(`(1) ficha: ${deal.pipeline} › ${target.name}, etapa ${chosen}; barra redibujada (${barSteps.length} pasos); actividad «${act.text}»`);
// volver sin cambiar nada no escribe actividad
click(row().querySelector('[data-edit-key="pipeline"]'));
row().querySelector('.props__form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
await wait(40);
if (data.activitiesFor('deals', 1).filter((a) => a.type === 'prop' && a.extra && a.extra.key === 'pipeline').length !== 1) fail('guardar sin cambios no registra actividad');

// ---------- (2) la lista de negocios: editor de la celda Pipeline ----------
useDom('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main class="content" id="list-root"></main><div id="scrim"></div></body>', 'http://localhost/deals/');
await import(`${pathToFileURL(resolve(here, '../src/deals.js')).href}?mp`);
await wait(60);
const tr = q('#rows tr[data-id]');
if (!tr) fail('la lista de negocios está vacía');
const id = Number(tr.dataset.id);
const before = data.findRecord('deals', id);
click(tr.querySelector('td[data-key="pipeline"]'));
await wait(20);
if (!$('cp-value') || !$('cp-stage')) fail('editor de celda de Pipeline con el select de etapa');
if ($('cp-stage').value !== before.stage) fail(`etapa propuesta en el mismo pipeline: ${$('cp-stage').value} ≠ ${before.stage}`);
const target2 = defs.find((p) => p.name !== before.pipeline && !stageKeys(p.stages).includes(before.stage)) || defs.find((p) => p.name !== before.pipeline);
change($('cp-value'), target2.name);
await wait(10);
const dest2 = [...$('cp-stage').options].map((o) => o.value);
if (JSON.stringify(dest2) !== JSON.stringify(stageKeys(target2.stages))) fail(`etapas del destino en la celda: ${dest2.join(', ')}`);
if ($('cellpop-save').disabled) fail('Guardar se habilita al cambiar el pipeline');
const chosen2 = (target2.stages.filter((s) => !data.isClosedStage(s[0]))[0] || target2.stages[0])[0];
change($('cp-stage'), chosen2);
click($('cellpop-save'));
await wait(80);
const saved = data.findRecord('deals', id);
if (saved.pipeline !== target2.name || saved.stage !== chosen2) fail(`celda guardada: ${saved.pipeline} / ${saved.stage}`);
if (!stageKeys(data.stagesFor(saved.pipeline)).includes(saved.stage)) fail('la etapa guardada no existe en el pipeline guardado (lista)');
const act2 = data.activitiesFor('deals', id).find((a) => a.type === 'prop' && a.extra && a.extra.key === 'pipeline' && a.extra.to === target2.name);
if (!act2 || !act2.text.startsWith(`Pipeline cambiado de «${before.pipeline}» a «${target2.name}»`)) fail(`actividad desde la lista: ${act2 && act2.text}`);
const cellNow = text(q(`#rows tr[data-id="${id}"] td[data-key="pipeline"]`)).replace(/\s*✎$/, '');
if (cellNow !== target2.name) fail(`la celda muestra ${cellNow}`);
log(`(2) lista: negocio ${id} ${before.pipeline} › ${target2.name}, etapa ${chosen2}; actividad «${act2.text}»`);
console.log('[mover-pipeline] OK');
process.exit(0);
