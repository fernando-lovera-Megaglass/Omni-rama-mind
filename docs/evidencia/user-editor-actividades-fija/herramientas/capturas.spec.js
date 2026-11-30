// Temporal, fuera del repo. Tarea user-editor-actividades-fija. FASE=antes|despues.
// Capturas: barra de pestañas de la página en edición, menú de «Actividades» (si existe) y su aviso de contenido
// fijo; «Reordenar pestañas» abierto. Medidas: lista de pestañas visibles/plegadas, ítems del menú de cada una.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-editor-actividades-fija';
const OUT = `/tmp/eaf-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

test('pestaña Actividades en el editor', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const state = () => page.evaluate(() => {
    const bar = document.querySelector('.ltabs');
    const tabs = [...bar.querySelectorAll(':scope > .ltab')].map((t) => ({ id: t.dataset.tab, text: t.querySelector('.rtabs__tab').textContent.trim(), hidden: t.hidden, caret: Boolean(t.querySelector('.ltab__caret')), menu: [...t.querySelectorAll('.menu__item')].map((i) => i.textContent.trim()), w: Math.round(t.getBoundingClientRect().width) }));
    const more = bar.querySelector('.ltabs__more');
    return { tabs, more: more && !more.hidden ? [...more.querySelectorAll('.menu__item')].map((i) => i.textContent.trim()) : [], overflow: bar.scrollWidth > bar.clientWidth + 1 };
  });
  const before = await state();
  await page.locator('.ltabs').screenshot({ path: `${EVID}/${FASE}-barra-pestanas-${W}.png`, animations: 'disabled' });
  // «Actividades»: si está (visible o en «Más»), abrir su menú y su contenido
  const act = page.locator('.ltab[data-tab="activity"]');
  let activity = null;
  const showActivity = async () => {
    const t = page.locator('.ltab[data-tab="activity"]');
    if (await t.evaluate((el) => el.hidden)) { await page.locator('.ltabs__more > button').click(); await page.locator('.ltabs__more [data-tab="activity"]').click(); }
    await expect(page.locator('.ltab[data-tab="activity"]')).toBeVisible();
  };
  if (await act.count()) {
    await showActivity();
    await page.locator('.ltab[data-tab="activity"] .ltab__caret').click();
    await page.waitForTimeout(250);
    await page.locator('.ledit__col--middle').screenshot({ path: `${EVID}/${FASE}-actividades-menu-${W}.png`, animations: 'disabled' });
    activity = await page.evaluate(() => { const t = document.querySelector('.ltab[data-tab="activity"]'); return { menu: [...t.querySelectorAll('.menu__item')].filter((i) => i.offsetParent !== null).map((i) => i.textContent.trim()), open: t.querySelector('.ltab__menu').classList.contains('is-open') }; });
    await page.keyboard.press('Escape');
    await showActivity();
    await page.locator('.ltab[data-tab="activity"] .rtabs__tab').click();
    await page.waitForTimeout(300);
    await page.locator('.ledit__col--middle').screenshot({ path: `${EVID}/${FASE}-actividades-contenido-fijo-${W}.png`, animations: 'disabled' });
    activity.fixedNotice = await page.locator('.lfixed').first().textContent().catch(() => null);
    activity.active = await page.locator('.ltab[data-tab="activity"]').evaluate((t) => t.classList.contains('is-active'));
  }
  // Reordenar pestañas
  await page.locator('[data-lc="reorder-tabs"]').click();
  await page.waitForTimeout(300);
  const reorder = await page.locator('#l-tabs .col-item').evaluateAll((els) => els.map((e) => e.dataset.tab));
  await page.locator('#l-modal').screenshot({ path: `${EVID}/${FASE}-reordenar-${W}.png`, animations: 'disabled' });
  fs.writeFileSync(`${OUT}/editor-${W}.json`, JSON.stringify({ before, activity, reorder }, null, 1));
  expect(before.tabs.length).toBeGreaterThan(0);
});
