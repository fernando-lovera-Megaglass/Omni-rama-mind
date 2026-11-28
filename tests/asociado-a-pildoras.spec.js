// «Asociado a» del cuadro de actividad como fila de píldoras (tarea user-asociado-a-pildoras; Opción B aprobada por
// el usuario 28-nov-2026; fila «Asociado a» de DESIGN.md §2). Modo demo, 1440 y 1280.
//  - por defecto solo el registro actual como píldora fija (punteada, --c-muted, «actual», sin ×);
//  - «+ Asociar» abre el menú ligero (buscador, glifo + nombre + tipo) y al elegir se suma como píldora con glifo y ×;
//  - tope de 4 visibles: de la 5ª se colapsan en «+N más ▾» que las despliega; las píldoras envuelven;
//  - lo elegido es lo que se asocia al guardar (selectedActivityAssociations): la nota queda en el registro actual y
//    en las píldoras añadidas, nunca en las quitadas; igual en contacto, negocio y ticket, y en el modal.
import { test, expect } from './fixtures.js';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
const box = async (loc) => { const b = await loc.boundingBox(); return { w: Math.round(b.width), h: Math.round(b.height) }; };

const openNote = async (page, url) => {
  await page.goto(url);
  await page.locator('h1').first().waitFor({ state: 'visible' });
  await page.locator('[data-tab="activity"]').first().click();
  await page.locator('#note-form').waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
};

test.describe('«Asociado a» del cuadro de actividad', () => {
  for (const [name, url] of [['contacto', '/contacts/record/?id=1'], ['negocio', '/deals/record/?id=1'], ['ticket', '/tickets/record/?id=1']]) {
    test(`${name}: fila de píldoras según DESIGN.md, menú «+ Asociar», tope de 4 y «+N más»`, async ({ page }) => {
      await openNote(page, url);
      const form = page.locator('#note-form');
      // el bloque de casillas ya no existe; la fila va debajo del cuadro de texto
      await expect(form.locator('fieldset .log-follow')).toHaveCount(0);
      const row = form.locator('.assoc-row');
      await expect(row).toHaveCount(1);
      expect(await css(row, 'margin-top')).toBe('10px');
      expect(await css(row, 'gap')).toBe('6px');
      await expect(row.locator('.assoc-row__label')).toHaveText('Asociado a');
      expect(await css(row.locator('.assoc-row__label'), 'font-size')).toBe('12.8px');
      // por defecto solo el registro actual: píldora fija punteada, --c-muted, con «actual» y sin ×
      await expect(row.locator('.chip')).toHaveCount(1);
      const actual = row.locator('.chip--actual');
      await expect(actual).toContainText('actual');
      expect(await css(actual, 'border-top-style')).toBe('dotted');
      expect(await css(actual, 'color')).toBe('rgb(138, 138, 138)');
      await expect(actual.locator('.chip__x')).toHaveCount(0);
      expect((await box(actual)).h).toBe(26);
      expect(await css(actual, 'font-size')).toBe('12.8px');
      expect(await css(actual, 'font-weight')).toBe('500');
      expect(await css(actual, 'border-radius')).toBe('9999px');
      // «+ Asociar»: enlace --fs-xs que abre el menú ligero con buscador, glifo, nombre y tipo
      const add = row.locator('[data-arow-add]');
      await expect(add).toHaveClass(/link-btn/);
      expect(await css(add, 'font-size')).toBe('12.8px');
      await add.click();
      const panel = row.locator('.osel__panel');
      await expect(panel).toBeVisible();
      await expect(panel.locator('.osel__search input')).toBeFocused();
      const opts = panel.locator('[data-arow-pick]');
      expect(await opts.count()).toBe(5);
      await expect(opts.first().locator('svg')).toHaveCount(1);
      await expect(opts.first().locator('.muted')).toHaveText(/Contacto|Empresa|Negocio|Ticket/);
      // el buscador filtra
      await panel.locator('input').fill('cristales norte');
      expect(await row.locator('[data-arow-pick]').count()).toBeGreaterThanOrEqual(1);
      expect(await row.locator('[data-arow-pick]').count()).toBeLessThan(5);
      await row.locator('input[data-arow-q]').fill('');
      // al elegir se suma como píldora con glifo de 14px en --c-link, nombre y × de 16px
      const firstName = (await row.locator('[data-arow-pick] .assoc-row__name').first().textContent()).trim();
      await row.locator('[data-arow-pick]').first().click();
      await expect(row.locator('.osel__panel')).toBeHidden();
      await expect(row.locator('.chip')).toHaveCount(2);
      const chip = row.locator('.chip[data-log-association]').first();
      await expect(chip).toContainText(firstName);
      expect(await css(chip.locator('svg'), 'width')).toBe('14px');
      expect(await css(chip.locator('svg'), 'color')).toBe('rgb(0, 97, 98)');
      const x = chip.locator('.chip__x');
      expect(await box(x)).toEqual({ w: 16, h: 16 });
      await expect(x.locator('.ico--close')).toHaveCount(1);
      // la elegida ya no se ofrece en el menú
      await add.click();
      expect(await row.locator('[data-arow-pick]').count()).toBe(4);
      // añadir las 4 restantes: 6 píldoras en total → 4 visibles + «+2 más ▾»
      for (let i = 0; i < 4; i++) { await row.locator('[data-arow-pick]').first().click(); await add.click(); }
      await page.keyboard.press('Escape');
      await expect(row.locator('.osel__panel')).toBeHidden();
      await expect(row.locator('.chip[data-log-association]')).toHaveCount(5);
      await expect(row.locator('.chip:visible')).toHaveCount(5); // 4 píldoras + «+2 más»
      const mas = row.locator('.chip--mas');
      await expect(mas).toHaveText(/\+2 más/);
      expect(await css(mas, 'background-color')).toBe('rgb(245, 248, 250)');
      await expect(mas.locator('.caret')).toHaveCount(1);
      await mas.click();
      await expect(row.locator('.chip--mas')).toHaveCount(0);
      await expect(row.locator('.chip:visible')).toHaveCount(6);
      // sin nada cortado ni desbordado (las píldoras envuelven)
      expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      // quitar una con su ×
      const removed = (await row.locator('.chip[data-log-association] .chip__name').last().textContent()).trim();
      await row.locator('.chip[data-log-association] .chip__x').last().click();
      await expect(row.locator('.chip[data-log-association]')).toHaveCount(4);
      for (const c of await row.locator('.chip').allTextContents()) expect(c).not.toContain(removed);
      // lo elegido es lo que se asocia: la nota queda en el actual y en las 4 píldoras, no en la quitada
      await form.locator('textarea').fill('Nota con asociaciones (prueba)');
      await form.locator('button[type="submit"]').click();
      await expect(page.locator('#rec-timeline .tl__item', { hasText: 'Nota con asociaciones (prueba)' }).first()).toBeVisible();
      const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => /^crm:(contacts|companies|deals|tickets):notes:/.test(k)).map((k) => [k, JSON.parse(localStorage.getItem(k) || '[]').filter((a) => a.text === 'Nota con asociaciones (prueba)').length]).filter(([, n]) => n));
      expect(stored.length).toBe(5);
    });
  }

  test('modal de reunión del contacto: la misma fila; Escape cierra el menú sin cerrar el modal', async ({ page }) => {
    await page.goto('/contacts/record/?id=1');
    await page.locator('h1').first().waitFor({ state: 'visible' });
    await page.locator('#quick-row [data-action="meeting"]').click();
    const modal = page.locator('#rec-modal.is-open');
    await expect(modal).toBeVisible();
    await expect(modal.locator('fieldset .log-follow')).toHaveCount(0);
    const row = modal.locator('.assoc-row');
    await expect(row.locator('.chip--actual')).toHaveCount(1);
    await row.locator('[data-arow-add]').click();
    await expect(row.locator('.osel__panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(row.locator('.osel__panel')).toBeHidden();
    await expect(modal).toBeVisible();
    await row.locator('[data-arow-add]').click();
    await row.locator('[data-arow-pick]').first().click();
    await expect(row.locator('.chip[data-log-association]')).toHaveCount(1);
  });
});
