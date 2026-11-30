// Temporal: captura del aviso de contenido fijo de «Actividades» a 1280 (la captura general se quedó sin esta).
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
const FASE = process.env.FASE || 'despues';
const E2 = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-actividades-sin-renombrar';

test('aviso de contenido fijo de Actividades', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  const act = page.locator('.ltab[data-tab="activity"]');
  if (await act.evaluate((el) => el.hidden)) {
    await page.locator('.ltabs__more .rtabs__more-btn').click({ timeout: 5000 });
    await page.locator('.ltabs__more [data-tab="activity"]').click({ timeout: 5000 });
    await page.waitForTimeout(250);
  }
  await page.locator('.ltab[data-tab="activity"] .rtabs__tab').click({ timeout: 5000 });
  await expect(page.locator('.lfixed')).toBeVisible();
  await page.locator('.ledit__col--middle').screenshot({ path: `${E2}/${FASE}-actividades-contenido-fijo-${W}.png`, animations: 'disabled', timeout: 10000 });
});
