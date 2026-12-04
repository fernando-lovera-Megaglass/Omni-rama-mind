// Capturas y medidas (FASE=antes|despues) de mover un negocio de pipeline: la ficha (fila Pipeline, editor en línea
// con pipelines reales y re-selección de etapa, barra de etapas redibujada, actividad) y el editor de celda de la lista.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-mover-negocio-pipeline';
const MED = `/tmp/mnp-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });
const NEW = FASE === 'despues';
const DEAL = 1;

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
const union = (a, b) => { const x = Math.min(a.x, b.x); const y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
async function clipShot(page, name, rect, pad = 12) {
  const vw = page.viewportSize().width; const vh = page.viewportSize().height;
  const x = Math.max(0, rect.x - pad); const y = Math.max(0, rect.y - pad);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y, width: Math.min(rect.w + 2 * pad, vw - x), height: Math.min(rect.h + 2 * pad, vh - y) } });
}
const stagesText = (page) => page.locator('#rec-stages .stages__step').evaluateAll((els) => els.map((e) => e.textContent.trim()));

test.describe.configure({ mode: 'serial' });

test(`${FASE}: ficha del negocio — Pipeline y barra de etapas`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  const med = {};
  await page.goto(`/deals/record/?id=${DEAL}`);
  await expect(page.locator('h1#rec-name')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const row = page.locator('#rec-props .props__row[data-key="pipeline"]');
  await expect(row).toBeVisible();
  await row.scrollIntoViewIfNeeded();
  med.pipeline = (await row.locator('dd').textContent()).trim();
  med.lapiz = await row.locator('[data-edit-key="pipeline"]').count();
  med.etapasAntes = await stagesText(page);
  await page.screenshot({ path: `${OUT}/${FASE}-ficha-${w}.png` });
  await clipShot(page, `${FASE}-ficha-fila-pipeline-${w}`, await box(row));
  await clipShot(page, `${FASE}-ficha-etapas-${w}`, await box(page.locator('#rec-stages')));
  if (NEW) {
    await row.locator('[data-edit-key="pipeline"]').evaluate((b) => b.click());
    const form = row.locator('.props__form');
    await expect(form).toBeVisible();
    const sel = form.locator('select[data-edit]');
    med.opcionesPipeline = await sel.locator('option').evaluateAll((els) => els.map((e) => e.value).filter(Boolean));
    const stageSel = form.locator('select[data-edit-stage]');
    await expect(stageSel).toBeVisible();
    med.etapaInicial = await stageSel.inputValue();
    await clipShot(page, `${FASE}-ficha-editor-${w}`, await box(row));
    // cambiar a otro pipeline: el selector de etapa pasa a las etapas del destino
    const target = med.opcionesPipeline.find((p) => p !== med.pipeline && p !== 'FUERZA DE VENTAS') || med.opcionesPipeline[1];
    await sel.selectOption(target);
    await page.waitForTimeout(150);
    med.destino = target;
    med.etapasDestino = await stageSel.locator('option').evaluateAll((els) => els.map((e) => e.textContent.trim()));
    med.etapaPropuesta = await stageSel.inputValue();
    await clipShot(page, `${FASE}-ficha-editor-destino-${w}`, await box(row));
    const chosen = (await stageSel.locator('option').evaluateAll((els) => els.map((e) => e.value)))[1] || med.etapaPropuesta;
    await stageSel.selectOption(chosen);
    med.etapaElegida = chosen;
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#toast')).toBeVisible();
    await page.waitForTimeout(300);
    const row2 = page.locator('#rec-props .props__row[data-key="pipeline"]');
    med.pipelineDespues = (await row2.locator('dd').textContent()).trim();
    med.etapasDespues = await stagesText(page);
    med.etapaActual = await page.locator('#rec-stages .stages__step.is-current').textContent().catch(() => '');
    await clipShot(page, `${FASE}-ficha-fila-pipeline-guardado-${w}`, await box(row2));
    await clipShot(page, `${FASE}-ficha-etapas-redibujada-${w}`, await box(page.locator('#rec-stages')));
    await page.locator('[data-tab="activity"]').click();
    const entry = page.locator('#rec-timeline .tl__item', { hasText: 'Pipeline cambiado' }).first();
    await expect(entry).toBeVisible();
    med.actividad = (await entry.locator('.tl__text').textContent().catch(() => entry.textContent())).trim();
    await clipShot(page, `${FASE}-ficha-actividad-${w}`, await box(entry));
  }
  fs.writeFileSync(`${MED}/ficha-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
  console.log(`[${FASE} ficha ${w}]`, JSON.stringify(med));
});

test(`${FASE}: lista de negocios — editor de celda de Pipeline`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  const med = {};
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  const td = page.locator('#rows tr[data-id]').first().locator('td[data-key="pipeline"]');
  await expect(td).toBeVisible();
  med.celda = (await td.textContent()).replace(/\s*✎$/, '').trim();
  await td.click();
  const pop = page.locator('#cellpop');
  await expect(pop).toBeVisible();
  med.opciones = await pop.locator('#cp-value option').evaluateAll((els) => els.map((e) => e.value).filter(Boolean));
  med.selectorEtapa = await pop.locator('#cp-stage').count();
  await clipShot(page, `${FASE}-lista-editor-celda-${w}`, union(await box(td), await box(pop)));
  if (NEW) {
    const target = med.opciones.find((p) => p !== med.celda) || med.opciones[0];
    await pop.locator('#cp-value').selectOption(target);
    await page.waitForTimeout(150);
    med.destino = target;
    med.etapasDestino = await pop.locator('#cp-stage option').evaluateAll((els) => els.map((e) => e.textContent.trim()));
    await clipShot(page, `${FASE}-lista-editor-celda-destino-${w}`, union(await box(td), await box(pop)));
    const chosen = (await pop.locator('#cp-stage option').evaluateAll((els) => els.map((e) => e.value)))[0];
    await pop.locator('#cp-stage').selectOption(chosen);
    med.etapaElegida = chosen;
    await pop.locator('#cellpop-save').click();
    await expect(pop).toBeHidden();
    await page.waitForTimeout(300);
    const tr = page.locator('#rows tr[data-id]').first();
    med.celdaDespues = (await tr.locator('td[data-key="pipeline"]').textContent()).replace(/\s*✎$/, '').trim();
    med.etapaCelda = (await tr.locator('td[data-key="stage"]').textContent().catch(() => '')).replace(/\s*✎$/, '').trim();
    await clipShot(page, `${FASE}-lista-fila-guardada-${w}`, await box(tr));
  }
  fs.writeFileSync(`${MED}/lista-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
  console.log(`[${FASE} lista ${w}]`, JSON.stringify(med));
});
