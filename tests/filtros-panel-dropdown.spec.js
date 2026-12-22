// user-filtros-panel-corta-dropdown (pedido del usuario, 21-dic-2026): en el panel «Todos los filtros» los
// desplegables —el selector de propiedad y el selector de valores de «es cualquiera de»— flotan sobre el panel con
// position: fixed anclados a su botón (src/fixed-anchor.js), nunca recortados por el cuerpo del panel, con su propio
// desplazamiento si la lista es larga; el panel conserva su scroll y el desplegable lo sigue. En claro y oscuro, en
// las cinco listas. Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const LISTS = ['contacts', 'companies', 'deals', 'tickets', 'tasks'];
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) }; });
// ¿Un elemento queda entero dentro de la ventana y sin que lo recorte el cuerpo del panel?
const visibleWhole = (loc) => loc.evaluate((el) => {
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth; const vh = window.innerHeight;
  const inViewport = r.top >= 0 && r.left >= 0 && r.bottom <= vh && r.right <= vw;
  const mid = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height - 1, 12));
  return { inViewport, hit: !!mid && (el.contains(mid) || mid === el), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) };
});

const openFilters = async (page, type) => {
  await page.goto(`/${type}/`);
  await expect(page.locator('#rows tr[data-id]').nth(1)).toBeVisible();
  await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
  await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
  // Varias condiciones: la última queda en la parte baja del panel, donde antes se recortaba.
  for (let i = 0; i < 2; i += 1) await page.locator('#adv-drawer [data-add-cond]').first().click();
  const row = page.locator('#adv-drawer .advc').last();
  await row.scrollIntoViewIfNeeded();
  return row;
};

for (const theme of ['light', 'dark']) {
  test.describe(`Panel «Todos los filtros»: desplegables flotantes (tema ${theme})`, () => {
    test.beforeEach(async ({ page }) => { await page.addInitScript((t) => { localStorage.setItem('omni:theme', t); }, theme); });

    test('el selector de propiedad flota sobre el panel, anclado bajo su botón, entero en la ventana y con su propio desplazamiento', async ({ page }) => {
      for (const type of LISTS) {
        const row = await openFilters(page, type);
        const btn = row.locator('.psel__btn');
        await btn.click();
        const panel = page.locator('#adv-drawer .psel.is-open .psel__panel');
        await expect(panel).toBeVisible();
        await expect(panel).toHaveClass(/is-fixed/);
        expect(await panel.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
        const b = await rect(btn); const p = await rect(panel);
        expect(Math.min(Math.abs(p.y - (b.bottom + 4)), Math.abs(p.bottom - (b.y - 4))), `${type}: 4px bajo el botón (o encima si abajo no cabe)`).toBeLessThanOrEqual(1);
        expect(Math.abs(p.x - b.x), `${type}: mismo borde izquierdo`).toBeLessThanOrEqual(1);
        expect(p.w).toBeGreaterThanOrEqual(260);
        const v = await visibleWhole(panel);
        expect(v.inViewport, `${type}: el menú cabe entero en la ventana`).toBe(true);
        expect(v.hit, `${type}: nada lo tapa`).toBe(true);
        // La lista se desplaza por dentro (muchas propiedades) sin mover el panel.
        const list = panel.locator('.psel__list');
        expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
        const bodyBefore = await page.locator('#adv-drawer .drawer__body').evaluate((el) => el.scrollTop);
        await list.evaluate((el) => { el.scrollTop = 120; });
        expect(await page.locator('#adv-drawer .drawer__body').evaluate((el) => el.scrollTop)).toBe(bodyBefore);
        // Sigue al botón cuando el cuerpo del panel se desplaza.
        await page.locator('#adv-drawer .drawer__body').evaluate((el) => { el.scrollTop = Math.max(0, el.scrollTop - 40); });
        await page.waitForTimeout(120);
        const b2 = await rect(btn); const p2 = await rect(panel);
        expect(Math.min(Math.abs(p2.y - (b2.bottom + 4)), Math.abs(p2.bottom - (b2.y - 4)))).toBeLessThanOrEqual(1);
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();
      }
    });

    test('el selector de valores de «Estado/Región» flota entero (todas las opciones), con scroll propio, actualiza el botón y la condición, y se cierra con Esc', async ({ page }) => {
      const row = await openFilters(page, 'contacts');
      await row.locator('.psel__btn').click();
      await page.locator('#adv-drawer .psel.is-open .psel__search input').fill('Estado');
      await page.locator('#adv-drawer .psel.is-open .psel__opt', { hasText: /Estado\/Regi/ }).first().click();
      const op = row.locator('select[data-k="op"]');
      const ops = await op.locator('option').evaluateAll((os) => os.map((o) => o.value));
      await op.selectOption(ops.includes('anyof') ? 'anyof' : 'in');
      const r2 = page.locator('#adv-drawer .advc').last();
      const vbtn = r2.locator('.vsel__btn');
      await expect(vbtn).toBeVisible();
      expect((await rect(vbtn)).h).toBe(36);
      await expect(vbtn.locator('.vsel__label')).toHaveText('Elige valores…');
      // La fila no se ensancha: propiedad, condición y valores en una fila de tres columnas.
      expect(await r2.locator('.advc__row').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3);
      await vbtn.click();
      const panel = r2.locator('.vsel__panel');
      await expect(panel).toBeVisible();
      expect(await panel.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
      const b = await rect(vbtn); const p = await rect(panel);
      expect(Math.min(Math.abs(p.y - (b.bottom + 4)), Math.abs(p.bottom - (b.y - 4)))).toBeLessThanOrEqual(1); // bajo el botón, o encima si abajo no cabe
      // Mismo borde izquierdo que el botón, salvo que la lista (≥ 260px) no quepa a la derecha: entonces se sujeta a la ventana.
      const vw = page.viewportSize().width;
      expect(Math.abs(p.x - Math.max(8, Math.min(b.x, vw - p.w - 8)))).toBeLessThanOrEqual(1);
      expect(p.right).toBeLessThanOrEqual(vw - 8);
      const opts = panel.locator('.vsel__opt');
      const n = await opts.count();
      expect(n).toBeGreaterThanOrEqual(10); // Madrid, Cataluña, … Florida, Arizona, Texas, Ciudad de México…
      const v = await visibleWhole(panel);
      expect(v.inViewport, 'la lista cabe entera en la ventana').toBe(true);
      expect(v.hit, 'nada la tapa').toBe(true);
      // Todas las opciones alcanzables: la última se ve al desplazar la lista por dentro, sin mover el panel.
      const bodyBefore = await page.locator('#adv-drawer .drawer__body').evaluate((el) => el.scrollTop);
      await opts.last().scrollIntoViewIfNeeded();
      await expect(opts.last()).toBeVisible();
      expect(await page.locator('#adv-drawer .drawer__body').evaluate((el) => el.scrollTop)).toBe(bodyBefore);
      // Elegir dos valores: el botón resume y la condición los guarda; la lista sigue abierta.
      await opts.nth(0).locator('input').check();
      await opts.nth(1).locator('input').check();
      await expect(panel).toBeVisible();
      const picked = await opts.locator('input:checked').evaluateAll((els) => els.map((e) => e.value));
      expect(picked).toHaveLength(2);
      const names = [await opts.nth(0).locator('span').textContent(), await opts.nth(1).locator('span').textContent()].map((s) => s.trim());
      await expect(vbtn.locator('.vsel__label')).toHaveText(names.join(', '));
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(vbtn).toHaveAttribute('aria-expanded', 'false');
      // Aplicar: el filtro cuenta y la lista se filtra por esos valores.
      await page.locator('#adv-apply').click();
      await expect(page.locator('#adv-count')).toHaveText('1');
    });
  });
}
