// Celdas vacías con «--» (pedido del usuario, 29-dic-2026, como HubSpot): toda celda de datos sin
// valor muestra «--» atenuado en lugar de quedar en blanco; la celda sigue abriendo el editor al
// hacer clic. La columna estructural «+» (table__add) no es de datos y queda fuera del conteo.
import { test, expect } from './fixtures.js';

test('lista de contactos: las celdas vacías muestran «--» atenuado y ninguna celda de datos queda en blanco', async ({ page }) => {
  await page.goto('/contacts/');
  const rows = page.locator('#rows tr[data-id]');
  await rows.first().waitFor({ state: 'visible' });
  // Hay al menos una celda vacía visible y muestra la raya atenuada.
  const dashes = page.locator('#rows td[data-key] > span.muted');
  expect(await dashes.count()).toBeGreaterThan(0);
  await expect(dashes.first()).toHaveText('--');
  // La raya hereda el color atenuado de la tabla (más claro que el texto normal de una celda llena).
  const dashColor = await dashes.first().evaluate((el) => getComputedStyle(el).color);
  const cellColor = await page.locator('#rows td[data-key] a').first().evaluate((el) => getComputedStyle(el).color);
  expect(dashColor).not.toBe(cellColor);
  // Ninguna celda de datos queda en blanco (sin texto ni contenido alguno).
  const blanks = await page.evaluate(() =>
    [...document.querySelectorAll('#rows td[data-key]')].filter(
      (td) => !td.textContent.trim() && !td.querySelector('span, a, button, input, svg'),
    ).length,
  );
  expect(blanks).toBe(0);
});

test('lista de empresas: misma regla de «--» en celdas vacías', async ({ page }) => {
  await page.goto('/companies/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  const blanks = await page.evaluate(() =>
    [...document.querySelectorAll('#rows td[data-key]')].filter(
      (td) => !td.textContent.trim() && !td.querySelector('span, a, button, input, svg'),
    ).length,
  );
  expect(blanks).toBe(0);
  // Las celdas vacías (si las hay visibles) usan la raya atenuada.
  const dashes = page.locator('#rows td[data-key] > span.muted');
  if ((await dashes.count()) > 0) await expect(dashes.first()).toHaveText('--');
});
