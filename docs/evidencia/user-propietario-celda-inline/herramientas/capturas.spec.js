// Capturas y medidas (FASE=antes|despues) de la edición del Propietario en la lista de Contactos: celda en reposo, celda
// editando (antes: panel flotante .cellpop; después: .osel dentro de la propia celda con el menú abierto) y celda guardada
// con el propietario nuevo. PNG en la evidencia, JSON en /tmp/pci-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-propietario-celda-inline';
const MED = `/tmp/pci-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });
const NEW = FASE === 'despues';

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
const union = (a, b) => { const x = Math.min(a.x, b.x); const y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
async function clipShot(page, name, rect, pad = 12) {
  const vw = page.viewportSize().width; const vh = page.viewportSize().height;
  const x = Math.max(0, rect.x - pad); const y = Math.max(0, rect.y - pad);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y, width: Math.min(rect.w + 2 * pad, vw - x), height: Math.min(rect.h + 2 * pad, vh - y) } });
}
const ownerText = (td) => td.evaluate((el) => (el.querySelector('.owner__name') || el).textContent.replace(/\s*✎$/, '').trim());

test.describe.configure({ mode: 'serial' });

test(`${FASE}: celda Propietario de la lista de Contactos`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  const med = {};
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  const tr = page.locator('#rows tr[data-id]').first();
  const td = tr.locator('td[data-key="owner"]');
  await expect(td).toBeVisible();
  med.antes = await ownerText(td);
  med.celda = await box(td);
  await clipShot(page, `${FASE}-celda-reposo-${w}`, await box(tr));
  await td.click();
  await page.waitForTimeout(250);
  med.cellpopVisible = await page.locator('#cellpop').isVisible();
  med.oselEnCelda = await td.locator('.osel').count();
  if (NEW) {
    const osel = td.locator('.osel');
    await expect(osel.locator('.osel__panel')).toBeVisible();
    med.btn = await box(osel.locator('.osel__btn'));
    med.btnBorde = await osel.locator('.osel__btn').evaluate((el) => getComputedStyle(el).borderTopColor);
    med.panel = await box(osel.locator('.osel__panel'));
    med.opciones = await osel.locator('.osel__opt').evaluateAll((els) => els.map((e) => e.textContent.trim()));
    med.seleccionada = await osel.locator('.osel__opt.is-selected').evaluateAll((els) => els.map((e) => e.textContent.trim()));
    med.buscador = await osel.locator('.osel__search').count();
    med.tituloCellpop = await page.locator('#cellpop:visible').count();
    med.botonesGuardar = await page.locator('#cellpop-save:visible').count();
    await clipShot(page, `${FASE}-celda-editando-${w}`, union(await box(tr), await box(osel.locator('.osel__panel'))));
    const next = med.opciones.find((o) => !o.includes(med.antes) && !/Sin asignar/.test(o));
    await osel.locator('.osel__opt', { hasText: next }).first().click();
    await page.waitForTimeout(300);
    med.oselTrasElegir = await tr.locator('td[data-key="owner"] .osel').count();
    med.despues = await ownerText(tr.locator('td[data-key="owner"]'));
    med.toast = (await page.locator('#toast').textContent().catch(() => '')).trim();
    await clipShot(page, `${FASE}-celda-guardada-${w}`, await box(tr));
    // Esc cancela sin guardar
    await tr.locator('td[data-key="owner"]').click();
    await expect(tr.locator('td[data-key="owner"] .osel__panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    med.escCancela = { osel: await tr.locator('td[data-key="owner"] .osel').count(), texto: await ownerText(tr.locator('td[data-key="owner"]')) };
  } else {
    const pop = page.locator('#cellpop');
    await expect(pop).toBeVisible();
    med.titulo = (await pop.locator('#cellpop-title').textContent()).trim();
    med.botones = await pop.locator('#cellpop-save, [data-cp="close"]').count();
    await clipShot(page, `${FASE}-celda-editando-${w}`, union(await box(tr), await box(pop)));
    await pop.locator('.osel__btn').click();
    await expect(pop.locator('.osel__panel')).toBeVisible();
    med.opciones = await pop.locator('.osel__opt').evaluateAll((els) => els.map((e) => e.textContent.trim()));
    const next = med.opciones.find((o) => !o.includes(med.antes) && !/Sin asignar/.test(o));
    await pop.locator('.osel__opt', { hasText: next }).first().click();
    await pop.locator('#cellpop-save').click();
    await expect(pop).toBeHidden();
    await page.waitForTimeout(300);
    med.despues = await ownerText(page.locator('#rows tr[data-id]').first().locator('td[data-key="owner"]'));
    await clipShot(page, `${FASE}-celda-guardada-${w}`, await box(page.locator('#rows tr[data-id]').first()));
  }
  fs.writeFileSync(`${MED}/contactos-${w}.json`, JSON.stringify({ fase: FASE, width: w, ...med }, null, 2));
  console.log(`[${FASE} ${w}]`, JSON.stringify(med));
});
