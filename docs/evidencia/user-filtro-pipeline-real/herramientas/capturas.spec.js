// Capturas y medidas (FASE=antes|despues): «Todos los filtros» de Negocios y Tickets con la propiedad Pipeline y
// «es cualquiera de» (casillas ofrecidas), el filtro aplicado (conteo) y el conteo del desplegable «Todos los pipelines»
// para el mismo pipeline. PNG en la evidencia, JSON en /tmp/fpr-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-filtro-pipeline-real';
const MED = `/tmp/fpr-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });
const WANT = { deals: 'FUERZA DE VENTAS', tickets: 'Cotizaciones Proyectos' };

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
async function clipShot(page, name, rect, pad = 12) {
  const vw = page.viewportSize().width; const vh = page.viewportSize().height;
  const x = Math.max(0, rect.x - pad); const y = Math.max(0, rect.y - pad);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y, width: Math.min(rect.w + 2 * pad, vw - x), height: Math.min(rect.h + 2 * pad, vh - y) } });
}
const total = (page) => page.locator('#total-pill').textContent().then((t) => t.trim());

test.describe.configure({ mode: 'serial' });

for (const type of ['deals', 'tickets']) {
  test(`${FASE}: filtro por Pipeline en ${type}`, async ({ page }) => {
    test.setTimeout(180000);
    const w = page.viewportSize().width;
    const med = { type };
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    med.totalSinFiltro = await total(page);
    // las opciones del desplegable «Todos los pipelines» y el conteo del pipeline buscado
    await page.locator('#pipeline-pill').click();
    med.desplegable = await page.locator('[data-pipeline]').evaluateAll((els) => els.map((e) => e.dataset.pipeline).filter(Boolean));
    const wanted = WANT[type];
    await page.locator(`[data-pipeline="${wanted}"]`).click();
    await page.waitForTimeout(300);
    med.conteoDesplegable = await total(page);
    await page.locator('#pipeline-pill').click();
    await page.locator('[data-pipeline=""]').click();
    await page.waitForTimeout(300);
    // «Todos los filtros» → Pipeline «es cualquiera de»
    await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
    await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
    const row = page.locator('#adv-drawer .advc').first();
    await row.locator('select[data-k="key"]').selectOption('pipeline');
    await page.waitForTimeout(300);
    const row2 = page.locator('#adv-drawer .advc').first();
    med.operador = await row2.locator('select[data-k="op"]').inputValue();
    med.casillas = await row2.locator('[data-multi]').evaluateAll((els) => els.map((e) => e.value));
    await page.screenshot({ path: `${OUT}/${FASE}-filtros-${type}-${w}.png` });
    await clipShot(page, `${FASE}-filtros-${type}-zoom-${w}`, await box(row2));
    const target = med.casillas.includes(wanted) ? wanted : med.casillas[0];
    med.casillaMarcada = target;
    await row2.locator(`[data-multi][value="${target}"]`).check();
    await page.locator('#adv-apply').click();
    await expect(page.locator('#adv-pill')).toBeVisible();
    await page.waitForTimeout(400);
    med.conteoFiltro = await total(page);
    med.filas = await page.locator('#rows tr[data-id]').count();
    med.pipelinesEnFilas = await page.locator('#rows tr[data-id] td[data-key="pipeline"]').evaluateAll((els) => [...new Set(els.map((e) => e.textContent.trim()))]);
    med.vacio = await page.locator('#empty').evaluate((el) => !el.hidden);
    await page.screenshot({ path: `${OUT}/${FASE}-filtro-aplicado-${type}-${w}.png` });
    fs.writeFileSync(`${MED}/${type}-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
    console.log(`[${FASE} ${type} ${w}]`, JSON.stringify(med));
  });
}
