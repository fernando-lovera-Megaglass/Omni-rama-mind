// Capturas y medidas (FASE=antes|despues) de mover un negocio de pipeline: antes (fa1e3fe) el editor de Pipeline pedía
// la etapa del destino; después solo cambia el pipeline y la etapa pasa sola a la primera abierta del destino.
// Ficha (editor en línea, guardado, barra de etapas, cronología) y editor de celda de la lista.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-mover-pipeline-etapa-inicial';
const MED = `/tmp/mpe-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });
const DEAL = 1;
const TARGET = 'SACA SUMINISTRO';

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
const union = (a, b) => { const x = Math.min(a.x, b.x); const y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
async function clipShot(page, name, rect, pad = 12) {
  const vw = page.viewportSize().width; const vh = page.viewportSize().height;
  const x = Math.max(0, rect.x - pad); const y = Math.max(0, rect.y - pad);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y, width: Math.min(rect.w + 2 * pad, vw - x), height: Math.min(rect.h + 2 * pad, vh - y) } });
}
const steps = (page) => page.locator('#rec-stages .stages__step').evaluateAll((els) => els.map((e) => ({ key: e.dataset.stage, label: e.textContent.trim(), current: e.classList.contains('is-current') })));

test.describe.configure({ mode: 'serial' });

test(`${FASE}: ficha del negocio — editor de Pipeline, guardado, barra de etapas y cronología`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  const med = {};
  await page.goto(`/deals/record/?id=${DEAL}`);
  await expect(page.locator('h1#rec-name')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const row = page.locator('#rec-props .props__row[data-key="pipeline"]');
  await row.scrollIntoViewIfNeeded();
  med.pipeline = (await row.locator('dd').textContent()).replace(/\s*✎$/, '').trim();
  med.etapasAntes = await steps(page);
  await row.locator('[data-edit-key="pipeline"]').evaluate((b) => b.click());
  const form = row.locator('.props__form');
  await expect(form).toBeVisible();
  const sel = form.locator('select[data-edit]');
  med.opcionesPipeline = await sel.locator('option').evaluateAll((els) => els.map((e) => e.value).filter(Boolean));
  med.selectorEtapa = await form.locator('select[data-edit-stage]').count();
  med.selects = await form.locator('select').count();
  await clipShot(page, `${FASE}-ficha-editor-${w}`, await box(row));
  await sel.selectOption(TARGET);
  await page.waitForTimeout(150);
  med.selectorEtapaTrasCambiar = await form.locator('select[data-edit-stage]').count();
  await clipShot(page, `${FASE}-ficha-editor-destino-${w}`, await box(row));
  await form.locator('button[type="submit"]').click();
  await expect(page.locator('#toast')).toBeVisible();
  await page.waitForTimeout(300);
  med.pipelineDespues = (await page.locator('#rec-props .props__row[data-key="pipeline"] dd').textContent()).replace(/\s*✎$/, '').trim();
  med.etapasDespues = await steps(page);
  await clipShot(page, `${FASE}-ficha-fila-guardada-${w}`, await box(page.locator('#rec-props .props__row[data-key="pipeline"]')));
  await clipShot(page, `${FASE}-ficha-etapas-redibujada-${w}`, await box(page.locator('#rec-stages')));
  await page.locator('[data-tab="activity"]').click();
  const entry = page.locator('#rec-timeline .tl__item', { hasText: 'Pipeline cambiado' }).first();
  await expect(entry).toBeVisible();
  med.actividad = (await entry.locator('.tl__text').textContent().catch(() => entry.textContent())).trim();
  await clipShot(page, `${FASE}-ficha-actividad-${w}`, await box(entry));
  fs.writeFileSync(`${MED}/ficha-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
  console.log(`[${FASE} ficha ${w}]`, JSON.stringify(med));
});

test(`${FASE}: lista de negocios — editor de la celda Pipeline`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  const med = {};
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  const tr = page.locator('#rows tr[data-id]').first();
  const td = tr.locator('td[data-key="pipeline"]');
  med.celda = (await td.textContent()).replace(/\s*✎$/, '').trim();
  med.etapaCeldaAntes = (await tr.locator('td[data-key="stage"]').textContent().catch(() => '')).replace(/\s*✎$/, '').trim();
  await td.click();
  const pop = page.locator('#cellpop');
  await expect(pop).toBeVisible();
  med.opciones = await pop.locator('#cp-value option').evaluateAll((els) => els.map((e) => e.value).filter(Boolean));
  med.selectorEtapa = await pop.locator('#cp-stage').count();
  await clipShot(page, `${FASE}-lista-editor-celda-${w}`, union(await box(td), await box(pop)));
  const target = med.opciones.find((p) => p !== med.celda && p !== 'FUERZA DE VENTAS') || med.opciones[0];
  await pop.locator('#cp-value').selectOption(target);
  await page.waitForTimeout(150);
  med.destino = target;
  med.selectorEtapaTrasCambiar = await pop.locator('#cp-stage').count();
  await clipShot(page, `${FASE}-lista-editor-celda-destino-${w}`, union(await box(td), await box(pop)));
  await pop.locator('#cellpop-save').click();
  await expect(pop).toBeHidden();
  await page.waitForTimeout(300);
  const tr2 = page.locator('#rows tr[data-id]').first();
  med.celdaDespues = (await tr2.locator('td[data-key="pipeline"]').textContent()).replace(/\s*✎$/, '').trim();
  med.etapaCeldaDespues = (await tr2.locator('td[data-key="stage"]').textContent().catch(() => '')).replace(/\s*✎$/, '').trim();
  await clipShot(page, `${FASE}-lista-fila-guardada-${w}`, await box(tr2));
  fs.writeFileSync(`${MED}/lista-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
  console.log(`[${FASE} lista ${w}]`, JSON.stringify(med));
});
