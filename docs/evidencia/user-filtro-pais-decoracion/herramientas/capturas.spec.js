// Capturas y medidas (FASE=antes|despues) de la lista de Contactos en modo demo: columna «País» (decorada o
// limpia) y la vista con el filtro País = MEXICO (lista mezclada o estado vacío). Guarda PNG en la evidencia
// y JSON en /tmp/fpd-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-filtro-pais-decoracion';
const MED = `/tmp/fpd-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const measure = (page) => page.evaluate(() => {
  const rows = [...document.querySelectorAll('#rows tr[data-id]')];
  const cells = rows.map((tr) => { const td = tr.querySelector('td[data-key="pais"]'); return td ? td.textContent.trim() : null; });
  const empty = document.getElementById('empty');
  const pill = document.getElementById('total-pill');
  const advCount = document.getElementById('adv-count');
  const advPill = document.getElementById('adv-pill');
  return {
    rows: rows.length,
    paisColumn: Boolean(document.querySelector('#head-row th[data-key="pais"]')),
    paisValues: [...new Set(cells)].sort(),
    paisFilled: cells.filter((v) => v && v !== '—' && v !== '--').length, // «—» = celda vacía
    total: pill ? pill.textContent.trim() : null,
    advActive: advPill ? !advPill.hidden : null,
    advCount: advCount ? advCount.textContent.trim() : null,
    emptyVisible: empty ? !empty.hidden : null,
    emptyTitle: empty && !empty.hidden ? (empty.querySelector('h2, h3, .estate__title')?.textContent || empty.textContent).trim().slice(0, 80) : '',
  };
});

test.describe.configure({ mode: 'serial' });

test(`${FASE}: columna País y filtro País = MEXICO en Contactos`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  // la columna «País» se añade a las columnas actuales (preferencias locales), como haría el usuario con «Añadir columna»
  await page.evaluate(() => {
    const keys = [...document.querySelectorAll('#head-row th[data-key]')].map((th) => th.dataset.key);
    if (!keys.includes('pais')) keys.push('pais');
    const prefs = JSON.parse(localStorage.getItem('crm:contacts:prefs') || '{}');
    localStorage.setItem('crm:contacts:prefs', JSON.stringify({ ...prefs, columns: keys }));
  });
  await page.reload();
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  const th = page.locator('#head-row th[data-key="pais"]');
  await expect(th).toHaveCount(1);
  await th.evaluate((el) => el.scrollIntoView({ block: 'nearest', inline: 'end' }));
  await page.waitForTimeout(200);
  const col = await measure(page);
  await page.screenshot({ path: `${OUT}/${FASE}-columna-pais-${w}.png` });
  const box = await th.boundingBox();
  const wrap = await page.locator('#table-wrap').boundingBox();
  if (box && wrap) {
    const x = Math.max(0, box.x - 260);
    await page.screenshot({ path: `${OUT}/${FASE}-columna-pais-zoom-${w}.png`, clip: { x, y: Math.max(0, wrap.y - 8), width: Math.min(box.width + 300, w - x), height: Math.min(560, 900 - wrap.y) } });
  }
  // el filtro avanzado País = MEXICO, desde el panel «Todos los filtros» (+)
  await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
  await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
  await page.locator('#adv-drawer .advc [data-k="key"]').first().selectOption('pais');
  const box2 = page.locator('#adv-drawer .advc [data-multi][value="MEXICO"]').first();
  await box2.waitFor({ state: 'visible' });
  await box2.check();
  await page.locator('#adv-apply').click();
  await expect(page.locator('#adv-pill')).toBeVisible();
  await page.waitForTimeout(400);
  await page.evaluate(() => { const el = document.querySelector('#head-row th[data-key="pais"]'); if (el) el.scrollIntoView({ block: 'nearest', inline: 'end' }); });
  await page.waitForTimeout(200);
  const filt = await measure(page);
  await page.screenshot({ path: `${OUT}/${FASE}-filtro-mexico-${w}.png` });
  fs.writeFileSync(`${MED}/contacts-${w}.json`, JSON.stringify({ fase: FASE, width: w, columna: col, filtro: filt }, null, 2));
  console.log(`[${FASE} ${w}] columna:`, JSON.stringify(col), '\n filtro:', JSON.stringify(filt));
});
