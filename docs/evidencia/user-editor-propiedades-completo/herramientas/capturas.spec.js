// Capturas (FASE=antes|despues) de Configuración › Propiedades en modo demo, a 1440 y 1280:
//   antes: la tabla de propiedades, el modal mínimo «Ver detalles» de una propiedad de selección (Tipo de Cliente) y el
//          modal «Editar» de una propiedad personalizada (textarea de opciones).
//   despues: el editor completo (Detalles, Tipo de campo con el gestor de opciones), agregar una opción, reordenar,
//          archivar, conteo de uso, pestaña Archivadas, valor predeterminado; y la ficha de contacto con la opción nueva.
// Guarda PNG en la evidencia y JSON en /tmp/epc-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-editor-propiedades-completo';
const MED = `/tmp/epc-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const box = async (loc) => { const b = await loc.boundingBox(); return b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 } : null; };
const shot = async (page, name, clip, full = false) => { if (!clip && !full) { console.log(`[captura ${name}] sin zona visible`); return; } try { await page.screenshot({ path: `${OUT}/${FASE}-${name}.png`, ...(clip ? { clip } : {}), fullPage: full }); } catch (e) { console.log(`[captura ${name}] ${e.message.split('\n')[0]}`); } };
const clipOf = (b, pad = 8, maxH = 900) => (b && b.w > 0 && b.h > 0 ? { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.w + 2 * pad, height: Math.min(b.h + 2 * pad, maxH) } : null);
const PROP = 'Tipo de Cliente';

test.describe.configure({ mode: 'serial' });

test(`${FASE}: propiedades y propiedad de selección`, async ({ page }) => {
  test.setTimeout(240000);
  const w = page.viewportSize().width;
  await page.goto('/settings/#data-properties');
  await expect(page.locator('[data-act="new-prop"]').first()).toBeVisible();
  await page.locator('#props-q').fill(PROP);
  await expect(page.locator('.proptable')).toContainText(PROP);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await shot(page, `propiedades-${w}`, null, true);
  const m = { fase: FASE, w };
  const propLink = page.locator('.proptable button.olink').filter({ hasText: new RegExp(`^${PROP}$`) }).first();
  if (FASE === 'antes') {
    // Ver detalles (modal mínimo) de «Tipo de Cliente»
    await propLink.click();
    await page.waitForTimeout(300);
    const modal = page.locator('#s-modal .drawer__panel');
    m.detalles = await modal.evaluate((el) => ({ title: el.querySelector('#s-modal-title')?.textContent.trim(), rows: [...el.querySelectorAll('.props__row')].map((r) => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 120)), buttons: [...el.querySelectorAll('button')].map((b) => b.textContent.trim()).filter(Boolean), w: Math.round(el.getBoundingClientRect().width) }));
    await shot(page, `ver-detalles-${w}`, clipOf(await box(modal), 8, 800));
    await page.locator('#s-modal [data-close]:visible, #s-modal .drawer__close:visible').first().click().catch(() => page.keyboard.press('Escape'));
    await page.waitForTimeout(200);
    // Editar (modal) de una propiedad personalizada con opciones: «Tipo de cliente» de Empresas
    await page.locator('[data-props-object]').selectOption('companies');
    await page.locator('#props-q').fill('Tipo de cliente');
    await expect(page.locator('.proptable')).toContainText('Tipo de cliente');
    const edit = page.locator('.proptable [data-prop-edit]').first();
    if (await edit.count()) {
      await edit.click();
      await expect(page.locator('#prop-form')).toBeVisible();
      m.editar = await page.locator('#prop-form').evaluate((f) => ({ fields: [...f.querySelectorAll('label.field > span, legend')].map((s) => s.textContent.trim()), options: f.querySelector('[name="options"]')?.value.split('\n'), optionsControl: f.querySelector('[name="options"]')?.tagName }));
      await shot(page, `editar-personalizada-${w}`, clipOf(await box(page.locator('#s-modal .drawer__panel')), 8, 900));
    } else m.editar = 'sin botón Editar';
  } else {
    // El editor completo de «Tipo de Cliente»
    await propLink.click();
    const editor = page.locator('#prop-editor');
    await expect(editor).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const info = await editor.evaluate((f) => {
      const r = (el) => (el ? { w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) } : null);
      const rows = [...f.querySelectorAll('tr[data-opt]')];
      return {
        sections: [...f.querySelectorAll('h3')].map((h) => h.textContent.trim()),
        internal: f.querySelector('[data-internal]')?.value || f.querySelector('[data-internal]')?.textContent.trim(),
        kind: f.querySelector('[name="kind"], [data-kind-label]')?.value || f.querySelector('[data-kind-label]')?.textContent.trim(),
        table: r(f.querySelector('.ptable--options')), th: r(f.querySelector('.ptable--options th')), td: r(f.querySelector('.ptable--options td')), rows: rows.length,
        first: rows.slice(0, 3).map((tr) => ({ value: tr.dataset.opt, label: tr.querySelector('[data-opt-label]')?.value, used: tr.querySelector('.num')?.textContent.trim() })),
        labelInput: r(f.querySelector('[data-opt-label]')), moveBtn: r(f.querySelector('[data-opt-move]')), grip: f.querySelector('.phandle')?.textContent.trim(),
        tabs: [...f.querySelectorAll('[data-opt-view]')].map((b) => b.textContent.trim()), search: r(f.querySelector('#opt-q')), add: f.querySelector('[data-act="opt-add"]')?.textContent.trim(),
        defaultSel: Boolean(f.querySelector('[name="default"]')), save: r(f.querySelector('button[type="submit"]')), cancel: f.querySelector('[data-act="prop-back"]')?.textContent.trim(),
      };
    });
    Object.assign(m, info);
    await shot(page, `editor-${w}`, null, true);
    const opts = page.locator('.popts');
    await shot(page, `editor-opciones-recorte-${w}`, clipOf(await box(opts), 8, 900));
    // agregar una opción
    await page.locator('[data-act="opt-add"]').click();
    const newRow = page.locator('tr[data-opt].is-new, tr[data-opt][data-new]').last();
    await newRow.locator('[data-opt-label]').fill('Opción de prueba');
    await page.waitForTimeout(150);
    await shot(page, `editor-agregar-recorte-${w}`, clipOf(await box(opts), 8, 900));
    // reordenar: bajar la primera opción activa
    await page.locator('tr[data-opt] [data-opt-move="1"]').first().click();
    await page.waitForTimeout(150);
    m.afterMove = await page.locator('tr[data-opt]').evaluateAll((trs) => trs.slice(0, 3).map((tr) => tr.dataset.opt));
    await shot(page, `editor-reordenar-recorte-${w}`, clipOf(await box(opts), 8, 900));
    // archivar la segunda opción
    const archived = await page.locator('tr[data-opt]').nth(1).getAttribute('data-opt');
    await page.locator('tr[data-opt]').nth(1).locator('[data-opt-archive]').click();
    await page.waitForTimeout(150);
    m.archived = archived;
    await page.locator('[data-opt-view="archived"]').click();
    await page.waitForTimeout(150);
    m.archivedTab = await page.locator('tr[data-opt]').evaluateAll((trs) => trs.map((tr) => tr.dataset.opt));
    await shot(page, `editor-archivadas-recorte-${w}`, clipOf(await box(opts), 8, 900));
    await page.locator('[data-opt-view="active"]').click();
    // valor predeterminado + guardar
    await page.locator('[name="default"]').selectOption({ index: 1 });
    m.defaultChosen = await page.locator('[name="default"]').inputValue();
    await page.locator('#prop-editor button[type="submit"]').click();
    await expect(page.locator('.toast, .toasts').filter({ hasText: /guardad/i }).first()).toBeVisible();
    await page.waitForTimeout(300);
    await shot(page, `editor-guardado-recorte-${w}`, clipOf(await box(page.locator('#prop-editor')), 8, 900));
    // una propiedad con uso real en los datos de demo: «País/Región» (conteo «Se usa en» por opción)
    await page.goto('/settings/#data-properties');
    await page.reload();
    await page.locator('#props-q').fill('País/Región');
    const paisLink = page.locator('.proptable button.olink').filter({ hasText: /^País\/Región$/ }).first();
    await paisLink.click();
    await expect(page.locator('#prop-editor')).toBeVisible();
    await page.waitForTimeout(200);
    m.usoPais = await page.locator('#prop-editor tr[data-opt]').evaluateAll((trs) => trs.map((tr) => [tr.dataset.opt, tr.querySelector('td.num')?.textContent.trim()]));
    await shot(page, `editor-uso-recorte-${w}`, clipOf(await box(page.locator('.popts')), 8, 700));
    // la ficha de contacto ofrece la opción nueva y ya no la archivada
    await page.goto('/contacts/record/?id=1');
    await expect(page.locator('h1#rec-name')).toBeVisible();
    await page.locator('[data-act="all-props-panel"]').click();
    const panel = page.locator('#allprops-panel');
    await expect(panel).toHaveClass(/is-open/);
    const row = panel.locator('.props__row[data-key="tipo_de_cliente"]');
    await row.locator('[data-edit-key]').click();
    const sel = row.locator('select[data-edit]');
    await expect(sel).toBeVisible();
    m.recordOptions = await sel.locator('option').evaluateAll((os) => os.map((o) => o.textContent.trim()));
    await shot(page, `ficha-editor-recorte-${w}`, clipOf(await box(row), 8, 400));
  }
  fs.writeFileSync(`${MED}/propiedades-${w}.json`, JSON.stringify(m, null, 2));
  console.log(`[${FASE} ${w}]`, JSON.stringify(m));
});
