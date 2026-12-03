// Capturas y medidas (FASE=antes|despues) de la ficha y la lista de Empresas en modo demo: glifos de texto vs iconos del
// catálogo, medidas de la cuadrícula (340 / minmax(560) / 340, separación 16), filas de asociación (40px), timeline,
// pie de lista. Guarda PNG en la evidencia y JSON en /tmp/efd-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-empresas-frontend-design';
const MED = `/tmp/efd-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const GLYPHS = ['✎', '⧉', '↻', '⚙', '⋯', '↑', '↓', '︿', '↗', '⋮'];
const glyphCount = (page) => page.evaluate((glyphs) => {
  // caracteres usados como icono dentro de botones/enlaces (no en texto corrido)
  const out = {};
  const els = [...document.querySelectorAll('button, a, summary, .cell__pen, .ext')];
  for (const g of glyphs) out[g] = els.filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.includes(g)) || (el.children.length === 0 && el.textContent.includes(g))).length;
  return out;
}, GLYPHS);
const box = async (loc) => { const b = await loc.boundingBox(); return b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 } : null; };
const shot = async (page, name, clip, full = false) => { if (!clip && !full) { console.log(`[captura ${name}] sin zona visible`); return; } try { await page.screenshot({ path: `${OUT}/${FASE}-${name}.png`, ...(clip ? { clip } : {}), timeout: 10000 }); } catch (e) { console.log(`[captura ${name}] ${e.message}`); } };
const clipOf = (b, pad = 8, maxH = 900) => (b && b.w > 0 && b.h > 0 ? { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.w + 2 * pad, height: Math.min(b.h + 2 * pad, maxH) } : null);
const reveal = async (loc) => { try { if (await loc.count()) await loc.first().evaluate((el) => el.scrollIntoView({ block: 'center' })); } catch { /* oculto */ } };

test.describe.configure({ mode: 'serial' });

test(`${FASE}: ficha de empresa`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  await page.goto('/companies/record/?id=1');
  await expect(page.locator('h1#rec-name')).toBeVisible();
  await expect(page.locator('#rec-props .props__row').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, display: cs.display, opacity: Number(cs.opacity) }; };
    const grid = document.querySelector('.record__left')?.parentElement;
    const gcs = grid ? getComputedStyle(grid) : null;
    const rows = [...document.querySelectorAll('.record__right .assoc-card__row')].slice(0, 6).map((el) => Math.round(el.getBoundingClientRect().height * 10) / 10);
    const content = (el) => (el ? (el.querySelector('svg') ? 'svg' : el.querySelector('.ico') ? [...el.querySelector('.ico').classList].join('.') : el.textContent.trim()) : null);
    const q = (s) => document.querySelector(s);
    return {
      bodyType: document.body.dataset.type || null,
      grid: gcs ? { cols: gcs.gridTemplateColumns, gap: gcs.gap || gcs.columnGap, display: gcs.display } : null,
      left: r(q('.record__left')), right: r(q('.record__right')), center: r(q('.record__center, .record__main, .record__middle') || (grid && grid.children[1])),
      assocRows: rows,
      timeline: Boolean(q('.tl')),
      titlePen: { btn: r(q('h1#rec-name .pencil')), glyph: content(q('h1#rec-name .pencil')), svg: r(q('h1#rec-name .pencil svg')) },
      mailCopy: { btn: r(q('#rec-mail .copy')), glyph: content(q('#rec-mail .copy')), svg: r(q('#rec-mail .copy svg')) },
      phoneCopy: { btn: r(q('#rec-phone .copy')), glyph: content(q('#rec-phone .copy')), svg: r(q('#rec-phone .copy svg')) },
      assocCopy: { btn: r(q('.record__right .assoc-card__row .copy')), glyph: content(q('.record__right .assoc-card__row .copy')), svg: r(q('.record__right .assoc-card__row .copy svg')) },
      regen: { btn: r(q('.icon-btn--xs[data-act="summarize"]')), glyph: content(q('.icon-btn--xs[data-act="summarize"]')), svg: r(q('.icon-btn--xs[data-act="summarize"] svg')) },
      configure: { btn: r(q('.card__tools [data-act="customize"]')), glyph: content(q('.card__tools [data-act="customize"]')), ico: r(q('.card__tools [data-act="customize"] .ico, .card__tools [data-act="customize"] svg')) },
      customize: { btn: r(q('.rtabs__custom')), text: q('.rtabs__custom')?.textContent.trim(), ico: r(q('.rtabs__custom .ico, .rtabs__custom svg')) },
      aboutGear: { btn: r(q('.card__head--about .icon-btn--round')), ico: r(q('.card__head--about .icon-btn--round .ico')) },
      propsPen: { btn: r(q('#rec-props .props__edit')), glyph: content(q('#rec-props .props__edit')), svg: r(q('#rec-props .props__edit svg')) },
      moreBtn: content(q('.record__actions .icon-btn--round[aria-haspopup]') || q('.icon-btn--round[aria-label="Más opciones"]')),
    };
  });
  m.glyphs = await glyphCount(page);
  await shot(page, `ficha-${w}`, null, true);
  const left = await box(page.locator('#rec-left-col'));
  if (left) await shot(page, `ficha-cabecera-recorte-${w}`, { x: left.x, y: left.y, width: left.w + 8, height: Math.min(420, 900 - left.y) });
  const assoc = page.locator('.record__right .assoc-card').first();
  await reveal(assoc); await page.waitForTimeout(150);
  await shot(page, `ficha-asociacion-recorte-${w}`, clipOf(await box(assoc), 8, 520));
  const ai = page.locator('#ai-summary').locator('xpath=ancestor::*[contains(@class,"card")][1]');
  await reveal(ai); await page.waitForTimeout(150);
  await shot(page, `ficha-resumen-recorte-${w}`, clipOf(await box(ai), 8, 420));
  const tabs = page.locator('.rtabs').first();
  await reveal(tabs); await page.waitForTimeout(150);
  await shot(page, `ficha-pestanas-recorte-${w}`, clipOf(await box(tabs), 8, 120));
  fs.writeFileSync(`${MED}/ficha-${w}.json`, JSON.stringify(m, null, 2));
  console.log(`[${FASE} ficha ${w}]`, JSON.stringify(m));
});

test(`${FASE}: lista de empresas`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  await page.goto('/companies/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, opacity: Number(cs.opacity) }; };
    const q = (s) => document.querySelector(s);
    const content = (el) => (el ? (el.querySelector('svg') ? 'svg' : el.querySelector('.ico') ? [...el.querySelector('.ico').classList].join('.') : el.textContent.trim()) : null);
    return {
      bodyType: document.body.dataset.type || null,
      editQuick: { btn: r(q('[data-action="edit-quick"]')), glyph: content(q('[data-action="edit-quick"]')), svg: r(q('[data-action="edit-quick"] svg')) },
      cellPen: { glyph: content(q('.cell__pen')), svg: r(q('.cell__pen svg')) },
      vsettings: { btn: r(q('#vsettings-btn')), ico: r(q('#vsettings-btn .ico--gear')) },
      collapse: { btn: r(q('#collapse-btn')), glyph: content(q('#collapse-btn')) },
      advanced: { btn: r(q('.quickbar .icon-btn[data-action="advanced"]')), glyph: content(q('.quickbar .icon-btn[data-action="advanced"]')) },
      extIcon: r(q('.table tbody .cell-link .ico--ext')),
      thIco: null,
      foot: [...document.querySelectorAll('.listfoot__right button')].map((b) => ({ action: b.dataset.action, glyph: content(b), h: Math.round(b.getBoundingClientRect().height) })),
      bulkEditGlyph: null,
    };
  });
  m.glyphs = await glyphCount(page);
  await shot(page, `lista-${w}`, null, true);
  const head = await box(page.locator('.quickbar'));
  if (head) await shot(page, `lista-cabecera-recorte-${w}`, { x: 0, y: 60, width: w, height: Math.min(head.y + head.h + 8 - 60, 400) });
  const foot = await box(page.locator('.listfoot'));
  if (foot) await shot(page, `lista-pie-recorte-${w}`, clipOf(foot, 8, 120));
  // barra masiva: «Editar» con su glifo
  await page.locator('.row-check').nth(0).check();
  await page.locator('.row-check').nth(1).check();
  const bulkEdit = page.locator('.bulk__btn[data-action="bulk-edit"]');
  if (await bulkEdit.count()) {
    m.bulkEditGlyph = await bulkEdit.evaluate((b) => (b.querySelector('svg') ? 'svg' : b.textContent.trim()));
    await shot(page, `lista-masiva-recorte-${w}`, clipOf(await box(page.locator('.bulk, .bulkbar, #bulk-bar').first()), 8, 120));
  }
  fs.writeFileSync(`${MED}/lista-${w}.json`, JSON.stringify(m, null, 2));
  console.log(`[${FASE} lista ${w}]`, JSON.stringify(m));
});
