// Temporal, fuera del repo. Tarea user-asociado-a-pildoras. FASE=antes|despues.
// Capturas del bloque «Asociado a» en el cuadro de nota (pestaña Actividades) de la ficha de contacto, negocio y
// ticket, y del cuadro de llamada en modal del contacto; medidas del bloque. En la fase «despues» además el caso de
// 6 asociaciones (el actual + 5 añadidas con «+ Asociar») y el menú abierto.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-asociado-a-pildoras';
const OUT = `/tmp/asoc-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

const FICHAS = [
  { id: 'contacto', url: '/contacts/record/?id=1' },
  { id: 'negocio', url: '/deals/record/?id=1' },
  { id: 'ticket', url: '/tickets/record/?id=1' },
];

const measure = (page, scope) => page.evaluate((sel) => {
  const root = document.querySelector(sel);
  if (!root) return null;
  const box = (el) => { const b = el.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
  const cs = (el, p) => getComputedStyle(el).getPropertyValue(p);
  const old = [...root.querySelectorAll('.log-follow')];
  const row = root.querySelector('.assoc-row');
  return {
    oldBlock: old.length ? { items: old.length, checked: old.filter((l) => l.querySelector('input:checked')).length, fieldsetH: box(old[0].closest('fieldset')).h, texts: old.map((l) => l.textContent.trim().slice(0, 50)) } : null,
    row: row ? { ...box(row), gap: cs(row, 'gap'), marginTop: cs(row, 'margin-top'), chips: [...row.querySelectorAll('.chip')].map((c) => ({ text: c.textContent.trim().replace(/\s+/g, ' '), ...box(c), font: `${cs(c, 'font-size')}/${cs(c, 'font-weight')}`, radius: cs(c, 'border-radius'), border: cs(c, 'border-top-style'), color: cs(c, 'color'), hidden: c.hidden, svg: c.querySelector('svg') ? cs(c.querySelector('svg'), 'width') : null, x: c.querySelector('.chip__x') ? box(c.querySelector('.chip__x')) : null })), label: row.querySelector('.assoc-row__label') ? cs(row.querySelector('.assoc-row__label'), 'font-size') : null, add: row.querySelector('[data-arow-add]') ? cs(row.querySelector('[data-arow-add]'), 'font-size') : null, overflow: row.scrollWidth <= row.clientWidth + 1 } : null,
  };
}, scope);

for (const f of FICHAS) {
  test(`asociado a · ${f.id}`, async ({ page }, testInfo) => {
    const W = testInfo.project.use.viewport.width;
    await page.goto(f.url);
    await page.locator('h1').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('[data-tab="activity"]').first().click();
    await page.locator('#note-form').waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const out = { nota: await measure(page, '#note-form') };
    await page.locator('#note-form').screenshot({ path: `${EVID}/${FASE}-nota-${f.id}-recorte-${W}.png`, animations: 'disabled' });
    await page.screenshot({ path: `${EVID}/${FASE}-nota-${f.id}-${W}.png`, animations: 'disabled', caret: 'hide' });
    if (FASE === 'despues') {
      // caso de 6 asociaciones: el actual + 5 añadidas con «+ Asociar» (si el registro tiene candidatos)
      const row = page.locator('#note-form .assoc-row');
      for (let i = 0; i < 5; i++) {
        const add = row.locator('[data-arow-add]');
        if (!(await add.count())) break;
        await add.click();
        const opt = row.locator('[data-arow-pick]').first();
        if (!(await opt.count())) { await page.keyboard.press('Escape'); break; }
        if (i === 0) { const bb = await page.locator('#note-form').boundingBox(); await page.screenshot({ path: `${EVID}/${FASE}-nota-${f.id}-menu-recorte-${W}.png`, animations: 'disabled', clip: { x: Math.max(0, bb.x - 8), y: Math.max(0, bb.y - 8), width: Math.min(bb.width + 340, W - bb.x + 8), height: Math.min(bb.height + 340, 900 - bb.y) } }); }
        await opt.click();
      }
      out.nota6 = await measure(page, '#note-form');
      await page.locator('#note-form').screenshot({ path: `${EVID}/${FASE}-nota-${f.id}-6-recorte-${W}.png`, animations: 'disabled' });
      const more = row.locator('[data-arow-more]');
      if (await more.count()) { await more.click(); await page.locator('#note-form').screenshot({ path: `${EVID}/${FASE}-nota-${f.id}-6-desplegado-recorte-${W}.png`, animations: 'disabled' }); out.nota6desplegado = await measure(page, '#note-form'); }
    }
    // cuadro de reunión en modal (contacto): mismo bloque
    if (f.id === 'contacto') {
      const quick = page.locator('#quick-row [data-action="meeting"]').first();
      if (await quick.count()) {
        await quick.click();
        const modal = page.locator('#rec-modal.is-open');
        if (await modal.count()) {
          await page.waitForTimeout(300);
          out.modal = await measure(page, '#rec-modal');
          await page.locator('#rec-modal .drawer__panel').screenshot({ path: `${EVID}/${FASE}-modal-reunion-contacto-${W}.png`, animations: 'disabled' });
        }
      }
    }
    fs.writeFileSync(`${OUT}/${f.id}-${W}.json`, JSON.stringify(out, null, 1));
    expect(out.nota).not.toBeNull();
  });
}
