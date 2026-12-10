// Capturas y medidas (FASE=antes|despues) de la ficha y la lista de Tareas en modo demo: glifos de texto vs iconos del
// catálogo, medidas de la cuadrícula (340 / minmax(560) / 340, separación 16), filas de asociación (40px), timeline,
// pie de lista. Guarda PNG en la evidencia y JSON en /tmp/tad-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-tareas-frontend-design';
const MED = `/tmp/tad-w/medidas/${FASE}`;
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

test(`${FASE}: ficha de tarea`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  await page.goto('/tasks/record/?id=1');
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
  // a 1280 la columna derecha arranca contraída (44px): se expande para medir y capturar las tarjetas de asociación
  if (m.right && m.right.w < 100) {
    await page.locator('.record__right .record__colbar button').first().click();
    await page.waitForTimeout(250);
    m.rightExpanded = await page.evaluate(() => {
      const r = document.querySelector('.record__right');
      const rows = [...document.querySelectorAll('.record__right .assoc-card__row')].slice(0, 6).map((el) => Math.round(el.getBoundingClientRect().height * 10) / 10);
      const c = document.querySelector('.record__right .assoc-card__row .copy');
      return { w: Math.round(r.getBoundingClientRect().width), assocRows: rows, assocCopy: c ? { w: Math.round(c.getBoundingClientRect().width * 10) / 10, h: Math.round(c.getBoundingClientRect().height * 10) / 10, glyph: c.querySelector('svg') ? 'svg' : c.textContent.trim() } : null };
    });
  }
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
  // barra de etapas de la tarea (OJO de la tarea): botones con texto; glifos dentro de ella
  const stages = page.locator('#rec-stages').first();
  await reveal(stages); await page.waitForTimeout(150);
  m.stages = await page.evaluate(() => { const el = document.querySelector('#rec-stages'); if (!el) return null; const btns = [...el.querySelectorAll('button')]; return { n: btns.length, texts: btns.map((b) => b.textContent.trim()).slice(0, 12), glyphButtons: btns.filter((b) => /^[^\w\sÀ-ÿ]$/.test(b.textContent.trim())).length }; });
  await shot(page, `ficha-etapas-recorte-${w}`, clipOf(await box(stages), 8, 160));
  const subtasks = page.locator('#task-subtasks').first();
  await reveal(subtasks); await page.waitForTimeout(150);
  m.subtasks = await page.evaluate(() => { const el = document.querySelector('#task-subtasks'); if (!el) return null; const btns = [...el.querySelectorAll('button')]; return { n: btns.length, texts: btns.map((b) => b.textContent.trim()).slice(0, 12) }; });
  await shot(page, `ficha-subtareas-recorte-${w}`, clipOf(await box(subtasks), 8, 400));
  m.plusButtons = await page.evaluate(() => [...document.querySelectorAll('#rec-props button, #rec-left-col button')].filter((b) => /\+\s*$/.test(b.textContent.trim()) || b.textContent.trim() === '+').map((b) => ({ text: b.textContent.replace(/\s+/g, ' ').trim(), cls: b.className, h: Math.round(b.getBoundingClientRect().height) })));
  // fila de propiedad «Prioridad» con su lápiz (la ficha de tarea no tiene fila Pipeline)
  const pipeRow = page.locator('#rec-props .props__row').filter({ hasText: 'Prioridad' }).first();
  await reveal(pipeRow); await page.waitForTimeout(150);
  await pipeRow.hover();
  m.pipelineRow = await pipeRow.evaluate((el) => { const pen = el.querySelector('.props__edit'); return { text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 80), pen: pen ? (pen.querySelector('svg') ? 'svg' : pen.textContent.trim()) : null, penH: pen ? Math.round(pen.getBoundingClientRect().height) : null }; });
  await shot(page, `ficha-propiedad-prioridad-recorte-${w}`, clipOf(await box(pipeRow), 8, 120));
  const statusRow = page.locator('#rec-props .props__row').filter({ hasText: 'Estado' }).first();
  if (await statusRow.count()) {
    await reveal(statusRow); await page.waitForTimeout(150);
    await statusRow.hover();
    m.statusRow = await statusRow.evaluate((el) => { const pen = el.querySelector('.props__edit'); return { text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 80), pen: pen ? (pen.querySelector('svg') ? 'svg' : pen.textContent.trim()) : null, penH: pen ? Math.round(pen.getBoundingClientRect().height) : null }; });
    await shot(page, `ficha-propiedad-estado-recorte-${w}`, clipOf(await box(statusRow), 8, 120));
  }
  fs.writeFileSync(`${MED}/ficha-${w}.json`, JSON.stringify(m, null, 2));
  console.log(`[${FASE} ficha ${w}]`, JSON.stringify(m));
});

test(`${FASE}: lista de tareas`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  await page.goto('/tasks/');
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
  await reveal(page.locator('.listfoot')); await page.waitForTimeout(150);
  const foot = await box(page.locator('.listfoot'));
  if (foot) await shot(page, `lista-pie-recorte-${w}`, clipOf(foot, 8, 120));
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(100);
  // selector de pipeline de la barra (OJO de la tarea; ebfe332): pastilla + menú con los pipelines reales
  const pipePill = page.locator('#pipeline-pill');
  if (await pipePill.count()) {
    await pipePill.click();
    await page.waitForTimeout(200);
    m.pipelineMenu = await page.evaluate(() => {
      const content = (el) => (el ? (el.querySelector('svg') ? 'svg' : el.querySelector('.ico') ? [...el.querySelector('.ico').classList].join('.') : el.textContent.trim()) : null);
      const menu = document.getElementById('pipeline-menu');
      return { open: menu ? getComputedStyle(menu).display !== 'none' : null, pill: content(document.getElementById('pipeline-pill')), items: [...document.querySelectorAll('#pipeline-items .pmenu__item')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()).slice(0, 8), foot: document.querySelector('#pipeline-menu .pmenu__foot')?.textContent.trim() };
    });
    const menuBox = await box(page.locator('#pipeline-menu'));
    const pillBox = await box(pipePill);
    if (menuBox && pillBox) await shot(page, `lista-pipeline-recorte-${w}`, { x: Math.max(0, Math.min(menuBox.x, pillBox.x) - 8), y: Math.max(0, pillBox.y - 8), width: Math.min(w, Math.max(menuBox.x + menuBox.w, pillBox.x + pillBox.w) + 16) - Math.max(0, Math.min(menuBox.x, pillBox.x) - 8), height: Math.min(menuBox.y + menuBox.h + 8 - Math.max(0, pillBox.y - 8), 600) });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }
  // colas de tareas (OJO de la tarea): filtro «Cola», menú de colas, «Iniciar N tareas»
  const queues = page.locator('.task-queue-controls').first();
  if (await queues.count()) {
    await reveal(queues); await page.waitForTimeout(150);
    m.queues = await page.evaluate(() => {
      const content = (el) => (el ? (el.querySelector('svg') ? 'svg' : el.querySelector('.ico') ? [...el.querySelector('.ico').classList].join('.') : el.textContent.replace(/\s+/g, ' ').trim()) : null);
      const root = document.querySelector('.task-queue-controls');
      return { chip: content(document.querySelector('#named-queue-filter')), summary: content(root.querySelector('details.task-queue-menu > summary')), buttons: [...root.querySelectorAll('button')].map((b) => ({ text: content(b).slice(0, 40), h: Math.round(b.getBoundingClientRect().height) })), start: content(document.getElementById('start-queue')), views: [...document.querySelectorAll('#views-bar .views__tab')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()).slice(0, 8) };
    });
    await shot(page, `lista-colas-recorte-${w}`, clipOf(await box(queues), 8, 200));
    const menu = page.locator('details.task-queue-menu > summary');
    if (await menu.count()) {
      await menu.click(); await page.waitForTimeout(200);
      await shot(page, `lista-colas-menu-recorte-${w}`, clipOf(await box(page.locator('details.task-queue-menu')), 8, 400));
      await page.evaluate(() => document.querySelectorAll('details.task-queue-menu').forEach((d) => { d.open = false; }));
      await page.waitForTimeout(100);
    }
  }
  // barra masiva: «Editar» con su glifo
  m.rowChecks = await page.locator('.row-check').count();
  if (m.rowChecks >= 2) {
    await page.locator('.row-check').nth(0).check();
    await page.locator('.row-check').nth(1).check();
  }
  const bulkEdit = page.locator('.bulk__btn[data-action="bulk-edit"]');
  if (m.rowChecks >= 2 && await bulkEdit.count()) {
    m.bulkEditGlyph = await bulkEdit.evaluate((b) => (b.querySelector('svg') ? 'svg' : b.textContent.trim()));
    await shot(page, `lista-masiva-recorte-${w}`, clipOf(await box(page.locator('.bulk, .bulkbar, #bulk-bar').first()), 8, 120));
  }
  fs.writeFileSync(`${MED}/lista-${w}.json`, JSON.stringify(m, null, 2));
  console.log(`[${FASE} lista ${w}]`, JSON.stringify(m));
});

test(`${FASE}: vista de panel de tareas`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  await page.goto('/tasks/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.locator('[data-action="mode-board"]').click();
  await expect(page.locator('#kanban .kcol').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const content = (el) => (el ? (el.querySelector('svg') ? 'svg' : el.querySelector('.ico') ? [...el.querySelector('.ico').classList].join('.') : el.textContent.trim()) : null);
    const q = (s) => document.querySelector(s);
    return {
      cols: document.querySelectorAll('#kanban .kcol').length,
      colTools: [...document.querySelectorAll('#kanban .kcol:first-child .kcol__tool')].map(content),
      colAdd: content(q('#kanban .kcol__add')),
      cardActions: [...document.querySelectorAll('#kanban .kcard:first-child .kcard__actions > *')].map(content),
      cardGlyphs: [...document.querySelectorAll('#kanban .kcard .kcard__actions button, #kanban .kcard .kcard__actions a')].filter((el) => !el.querySelector('svg') && !el.querySelector('.ico')).map((el) => el.textContent.trim()).filter((t, i, a) => a.indexOf(t) === i),
    };
  });
  m.glyphs = await glyphCount(page);
  await shot(page, `panel-${w}`, null, true);
  const col = await box(page.locator('#kanban .kcol').first());
  if (col) await shot(page, `panel-columna-recorte-${w}`, clipOf(col, 8, 520));
  fs.writeFileSync(`${MED}/panel-${w}.json`, JSON.stringify(m, null, 2));
  console.log(`[${FASE} panel ${w}]`, JSON.stringify(m));
});
