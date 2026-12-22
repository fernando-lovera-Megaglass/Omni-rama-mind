// «País» sin valores de decoración y filtro honesto (tarea user-filtro-pais-decoracion, aprobada por el usuario
// 30-nov-2026): la propiedad HubSpot «País» (pais) ya no recibe valores de muestra de augment(), así que la columna
// queda vacía hasta que haya datos reales, y el filtro avanzado País = MEXICO deja 0 registros con el estado vacío
// «No hay contactos que coincidan con los filtros» (no la lista completa ni una lista inventada). Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

test('Contactos: la columna «País» no trae valores inventados y el filtro País = MEXICO deja el estado vacío', async ({ page }) => {
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  // la columna «País» se añade a las columnas actuales (preferencias locales), como con «Añadir columna»
  await page.evaluate(() => {
    const keys = [...document.querySelectorAll('#head-row th[data-key]')].map((th) => th.dataset.key);
    if (!keys.includes('pais')) keys.push('pais');
    const prefs = JSON.parse(localStorage.getItem('crm:contacts:prefs') || '{}');
    localStorage.setItem('crm:contacts:prefs', JSON.stringify({ ...prefs, columns: keys }));
  });
  await page.reload();
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await expect(page.locator('#head-row th[data-key="pais"]')).toHaveCount(1);
  const cells = page.locator('#rows tr[data-id] td[data-key="pais"]');
  expect(await cells.count()).toBeGreaterThan(0);
  const values = (await cells.allTextContents()).map((t) => t.trim()).filter((t) => t && t !== '—' && t !== '--'); // «—» = celda vacía
  expect(values, 'la columna «País» no muestra USA/MEXICO inventados').toEqual([]);
  const totalBefore = await page.locator('#total-pill').textContent();

  // panel «Todos los filtros»: País es cualquiera de MEXICO
  await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
  await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
  await page.locator('#adv-drawer .advc [data-k="key"]').first().selectOption('pais');
  await page.locator('#adv-drawer .advc .vsel__btn').first().click(); // el selector de valores flota (21-dic-2026)
  const mexico = page.locator('#adv-drawer .advc [data-multi][value="MEXICO"]').first();
  await mexico.waitFor({ state: 'visible' });
  await mexico.check();
  await page.locator('#adv-apply').click();
  await expect(page.locator('#adv-pill')).toBeVisible();
  await expect(page.locator('#adv-count')).toHaveText('1');
  await expect(page.locator('#rows tr[data-id]')).toHaveCount(0);
  await expect(page.locator('#total-pill')).toHaveText('0 contactos');
  const empty = page.locator('#empty');
  await expect(empty).toBeVisible();
  await expect(empty).toContainText('No hay contactos que coincidan con los filtros');
  // el estado vacío va debajo de la cabecera de la tabla, entero y sin cortes (a 1280×800 queda bajo el pliegue)
  await empty.scrollIntoViewIfNeeded();
  const box = await empty.boundingBox();
  const head = await page.locator('#head-row').boundingBox();
  expect(box.width).toBeGreaterThan(200);
  expect(box.y).toBeGreaterThanOrEqual(head ? head.y + head.height - 1 : 0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);

  // al quitar el filtro vuelve la lista completa
  await page.locator('[data-action="adv-clear-all"]').click();
  await expect(page.locator('#rows tr[data-id]').first()).toBeVisible();
  await expect(page.locator('#total-pill')).toHaveText(totalBefore);
});
