// FASE=antes|despues. (1) El cajón «Crear vista» de cada lista (y el de Llamadas): medidas de los radios de «Compartir
// con» y capturas (cajón entero + zoom al radio seleccionado) en Empresas; (2) barrido: cada radio y casilla visible de
// todas las pantallas de pantallas.spec.js (+ el panel de filtros avanzados y el asistente de importación), con su
// tamaño, accent-color, si está dentro de .field y si está deformado (alto ≠ ancho o > 24px).
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-radio-crear-vista';
const MED = `/tmp/rv-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const SCREENS = [
  ['informes', '/reports/'], ['contactos-lista', '/contacts/'], ['contactos-ficha', '/contacts/record/?id=1'], ['empresas-lista', '/companies/'],
  ['empresas-ficha', '/companies/record/?id=1'], ['negocios-lista', '/deals/'], ['negocios-ficha', '/deals/record/?id=1'], ['tickets-lista', '/tickets/'],
  ['tickets-ficha', '/tickets/record/?id=1'], ['tareas-lista', '/tasks/'], ['tareas-ficha', '/tasks/record/?id=1'], ['diseno-de-registro', '/layout/?type=contacts'],
  ['administrar-vistas', '/views/'], ['configuracion', '/settings/'], ['datos', '/data/'], ['datos-importar', '/data/import/?from=contacts'], ['segmentos', '/segments/'],
  ['segmento-crear', '/segments/editor/'], ['bandeja', '/inbox/'], ['llamadas', '/calls/'], ['marketing-preferencias', '/marketing/preferences/'],
  ['marketing-correo', '/marketing/email/'], ['plantillas', '/templates/'], ['fragmentos', '/snippets/'], ['secuencias', '/sequences/'],
  ['secuencia-crear', '/sequences/create/'], ['workflows', '/automation/'], ['workflow-crear', '/automation/create/'],
];

// every visible radio / checkbox of the page, measured
const sweep = (page) => page.evaluate(() => [...document.querySelectorAll('input[type="radio"], input[type="checkbox"]')]
  .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed')
  .map((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const label = el.closest('label, fieldset, .field, td, div');
    return {
      type: el.type, name: el.name || '', checked: el.checked, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
      accent: cs.accentColor, radius: cs.borderRadius, padding: cs.padding, border: cs.borderTopWidth,
      inField: Boolean(el.closest('.field')), ctx: label ? `${label.tagName.toLowerCase()}.${[...label.classList].slice(0, 2).join('.')}` : '',
      deformed: Math.abs(r.width - r.height) > 2 || r.height > 24,
    };
  }));

test.describe.configure({ mode: 'serial' });

test(`${FASE}: cajón «Crear vista» en las listas y en Llamadas`, async ({ page }) => {
  const w = page.viewportSize().width;
  const out = {};
  for (const type of ['contacts', 'companies', 'deals', 'tickets', 'tasks']) {
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.locator('[data-action="view-create"]').first().evaluate((b) => b.click());
    const dlg = page.locator('#view-dialog');
    await expect(dlg).toHaveClass(/is-open/);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const radios = await dlg.locator('#view-share input[type="radio"]').evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      return { value: el.value, checked: el.checked, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, accent: cs.accentColor, radius: cs.borderRadius, padding: cs.padding, border: cs.borderTopWidth, marginTop: cs.marginTop };
    }));
    const labels = await dlg.locator('#view-share label.radio').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) }; }));
    out[type] = { radios, labels };
    if (type === 'companies') {
      const panel = await dlg.locator('.drawer__panel').boundingBox();
      await page.screenshot({ path: `${OUT}/${FASE}-crear-vista-companies-${w}.png` });
      if (panel) await page.screenshot({ path: `${OUT}/${FASE}-crear-vista-companies-panel-${w}.png`, clip: { x: panel.x, y: panel.y, width: panel.width, height: Math.min(panel.height, 900 - panel.y) } });
      const checked = await dlg.locator('#view-share input[type="radio"]:checked').boundingBox();
      if (checked) await page.screenshot({ path: `${OUT}/${FASE}-crear-vista-companies-zoom-${w}.png`, clip: { x: checked.x - 24, y: checked.y - 24, width: 300, height: 110 } });
    }
    await dlg.locator('[data-close="view-dialog"]').first().click();
  }
  // Llamadas: su propio cajón (solo un campo de texto)
  await page.goto('/calls/');
  await page.locator('#calls-views').waitFor({ state: 'visible' });
  const add = page.locator('#calls-views [data-action="add"]').first();
  if (await add.count()) {
    await add.evaluate((b) => b.click());
    await page.waitForTimeout(150);
    out.calls = { open: await page.locator('#calls-view-dialog').evaluate((d) => d.classList.contains('is-open')).catch(() => false), inputs: await sweep(page), fields: await page.locator('#calls-view-dialog .field input').evaluateAll((els) => els.map((el) => ({ type: el.type, h: Math.round(el.getBoundingClientRect().height) }))) };
    if (w === 1440) await page.screenshot({ path: `${OUT}/${FASE}-crear-vista-calls-${w}.png` });
  }
  fs.writeFileSync(`${MED}/crear-vista-${w}.json`, JSON.stringify(out, null, 2));
  console.log(`[${FASE} ${w}] companies radios:`, JSON.stringify(out.companies.radios), '| labels:', JSON.stringify(out.companies.labels), '| calls:', JSON.stringify(out.calls && out.calls.fields));
});

test(`${FASE}: barrido de radios y casillas en todas las pantallas`, async ({ page }) => {
  const w = page.viewportSize().width;
  const all = {};
  for (const [id, url] of SCREENS) {
    try {
      await page.goto(url);
      await page.waitForTimeout(600);
      all[id] = await sweep(page);
    } catch (e) { all[id] = { error: String(e.message || e).slice(0, 120) }; }
  }
  // panel «Todos los filtros» de Contactos: casillas de una propiedad de lista
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
  await page.locator('#adv-drawer .advc [data-k="key"]').first().selectOption('pais');
  await page.locator('#adv-drawer .advc [data-multi]').first().waitFor({ state: 'visible' });
  all['contactos-filtros-avanzados'] = await sweep(page);
  // asistente de importación: los radios de flujo (.radio dentro de .imp__flows)
  await page.goto('/data/import/?from=contacts');
  await page.waitForTimeout(500);
  all['datos-importar'] = await sweep(page);
  const imp = page.locator('.imp__flows label.radio input:checked').first();
  if (await imp.count()) { const b = await imp.boundingBox(); if (b) await page.screenshot({ path: `${OUT}/${FASE}-importar-radio-zoom-${w}.png`, clip: { x: b.x - 24, y: b.y - 24, width: 320, height: 110 } }); }
  // editor de segmentos: los radios de tipo (.radio)
  await page.goto('/segments/editor/');
  await page.waitForTimeout(500);
  const seg = page.locator('label.radio input[type="radio"]:checked').first();
  if (await seg.count()) { const b = await seg.boundingBox(); if (b) await page.screenshot({ path: `${OUT}/${FASE}-segmento-radio-zoom-${w}.png`, clip: { x: b.x - 24, y: b.y - 24, width: 320, height: 110 } }); }
  fs.writeFileSync(`${MED}/barrido-${w}.json`, JSON.stringify(all, null, 2));
  const deformed = Object.entries(all).flatMap(([id, list]) => (Array.isArray(list) ? list.filter((x) => x.deformed).map((x) => `${id}: ${x.type} ${x.name} ${x.w}×${x.h} ${x.ctx}${x.inField ? ' (.field)' : ''}`) : []));
  console.log(`[${FASE} ${w}] deformados (${deformed.length}):\n  ${deformed.join('\n  ') || '(ninguno)'}`);
});
