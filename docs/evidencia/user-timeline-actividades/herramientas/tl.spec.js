// Temporal, fuera del repo. Tarea user-timeline-actividades. FASE=antes|despues.
// Capturas de evidencia: tarjeta «Actividades recientes» (centro de la ficha) con varias actividades, cronología
// completa (pestaña Actividades) y panel de vista previa de la lista; a 1440 y 1280.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import { SEED, SEED_KEY } from '../seed.mjs';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-timeline-actividades';
const OUT = `/tmp/tl-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

const seed = async (page) => {
  await page.goto('/contacts/record/?id=1');
  await page.evaluate(({ key, rows }) => localStorage.setItem(key, JSON.stringify(rows)), { key: SEED_KEY, rows: SEED });
  await page.goto('about:blank');
};
const settle = async (page) => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); };
const cardOf = (page) => page.locator('.card', { has: page.locator('.card__title', { hasText: 'Actividades recientes' }) }).first();

test('tl ficha (tarjeta y cronología)', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await seed(page);
  await page.goto('/contacts/record/?id=1');
  await page.locator('h1').first().waitFor({ state: 'visible' });
  await settle(page);
  await page.screenshot({ path: `${EVID}/${FASE}-ficha-contacto-${W}.png`, animations: 'disabled', caret: 'hide' });
  const card = cardOf(page);
  await card.scrollIntoViewIfNeeded();
  await card.screenshot({ path: `${EVID}/${FASE}-tarjeta-actividades-recientes-${W}.png`, animations: 'disabled' });
  const m = await card.evaluate((el) => {
    const q = (s) => [...el.querySelectorAll(s)];
    const cs = (n, p) => (n ? getComputedStyle(n).getPropertyValue(p) : null);
    const items = q('.tl__item, .timeline__item');
    return {
      cardH: Math.round(el.getBoundingClientRect().height),
      list: el.querySelector('.tl, .timeline') ? el.querySelector('.tl, .timeline').className : null,
      groups: q('.tl__group').map((g) => g.textContent.trim()),
      items: items.map((li) => ({ title: (li.querySelector('.tl__title, .timeline__title') || {}).textContent?.trim(), meta: (li.querySelector('.tl__meta, .timeline__meta') || {}).textContent?.trim().replace(/\s+/g, ' '), h: Math.round(li.getBoundingClientRect().height), padL: cs(li, 'padding-left'), padT: cs(li, 'padding-top') })),
      node: items[0] ? { w: cs(items[0].querySelector('.tl__node, .timeline__ico'), 'width'), h: cs(items[0].querySelector('.tl__node, .timeline__ico'), 'height'), radius: cs(items[0].querySelector('.tl__node, .timeline__ico'), 'border-radius'), color: cs(items[0].querySelector('.tl__node, .timeline__ico'), 'color'), svg: cs(items[0].querySelector('svg'), 'width') } : null,
      line: el.querySelector('.tl') ? { w: cs(el.querySelector('.tl'), '--x') && null, pseudo: (() => { const s = getComputedStyle(el.querySelector('.tl'), '::before'); return { width: s.width, left: s.left, bg: s.backgroundColor }; })() } : null,
      text: el.innerText.replace(/\s+/g, ' ').slice(0, 400),
    };
  });
  fs.writeFileSync(`${OUT}/tarjeta-${W}.json`, JSON.stringify(m, null, 1));
  // cronología completa
  await page.locator('[data-tab="activity"]').first().click();
  await page.waitForTimeout(300);
  const tl = page.locator('#rec-timeline');
  await tl.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${EVID}/${FASE}-cronologia-${W}.png`, animations: 'disabled', caret: 'hide' });
  await tl.screenshot({ path: `${EVID}/${FASE}-cronologia-recorte-${W}.png`, animations: 'disabled' });
  const c = await tl.evaluate((el) => ({ cls: el.className, groups: [...el.querySelectorAll('.tl__group, .timeline__section')].map((g) => g.textContent.trim().replace(/\s+/g, ' ')), n: el.querySelectorAll('.tl__item, .timeline__item').length, text: el.innerText.replace(/\s+/g, ' ').slice(0, 500) }));
  fs.writeFileSync(`${OUT}/cronologia-${W}.json`, JSON.stringify(c, null, 1));
  expect(m.items.length).toBeGreaterThan(0);
});

test('tl panel de vista previa', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await seed(page);
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await settle(page);
  await page.locator('#rows tr[data-id="1"] .preview-btn, #rows tr[data-id] .preview-btn').first().evaluate((b) => b.click());
  await page.locator('#preview.is-open').waitFor({ state: 'visible' });
  await settle(page);
  const sec = page.locator('#preview .pvcard', { has: page.locator('.pvcard__title', { hasText: 'Actividades recientes' }) }).first();
  await sec.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${EVID}/${FASE}-lista-con-panel-${W}.png`, animations: 'disabled', caret: 'hide' });
  await sec.screenshot({ path: `${EVID}/${FASE}-panel-actividades-recorte-${W}.png`, animations: 'disabled' });
  const p = await sec.evaluate((el) => ({ html: el.className, list: el.querySelector('.tl, .pvcard__list') ? el.querySelector('.tl, .pvcard__list').className : null, n: el.querySelectorAll('.tl__item, li').length, text: el.innerText.replace(/\s+/g, ' ').slice(0, 400) }));
  fs.writeFileSync(`${OUT}/panel-${W}.json`, JSON.stringify(p, null, 1));
  expect(p.n).toBeGreaterThan(0);
});
