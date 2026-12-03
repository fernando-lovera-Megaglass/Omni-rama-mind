// «Desasociar» la empresa principal desde la ficha de un contacto (tarea user-desasociar-principal-persiste,
// 2-dic-2026): la tarjeta deja de listar la empresa al instante y, solo cuando las escrituras se confirman, se
// registra «Empresa desasociada» en la cronología y aparece el toast; al recargar, la empresa sigue fuera (persistido).
// En demo las escrituras van a localStorage y siempre se confirman; el rechazo de la base lo cubre
// scripts/smoke-desasociar-principal.mjs (modo live). 1440 y 1280, sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

test('ficha de contacto: Desasociar empresa principal → tarjeta, cronología y toast coinciden y persiste', async ({ page }) => {
  await page.goto('/contacts/record/?id=3');
  await expect(page.locator('h1#rec-name')).toBeVisible();
  const card = page.locator('.card--assoc[data-kind="companies"]');
  // a 1280 la columna derecha arranca plegada a su riel: se despliega como lo haría el usuario
  if (!(await card.isVisible())) await page.locator('.record__right .record__colbar button, .record__right button').first().click();
  await expect(card).toBeVisible();
  const unlink = card.locator('[data-assoc-rm]').first();
  await expect(unlink).toHaveCount(1);
  const companyId = await unlink.getAttribute('data-assoc-rm');
  const companyName = (await unlink.getAttribute('aria-label')).replace(/^Desasociar\s+/, '');
  expect(companyName.length).toBeGreaterThan(0);
  page.once('dialog', (d) => d.accept()); // «¿Desasociar «…» de …?»
  await unlink.evaluate((b) => b.click()); // visible al pasar el ratón: se pulsa directamente
  // la tarjeta ya no lista la empresa
  await expect(card.locator(`[data-assoc-rm="${companyId}"]`)).toHaveCount(0);
  // el toast y la entrada de la cronología llegan tras la confirmación de las escrituras
  await expect(page.locator('#toast')).toHaveText('Empresa desasociada');
  const entry = () => page.locator('#rec-timeline .tl__item', { hasText: `Empresa desasociada: ${companyName}` });
  await expect(entry()).toHaveCount(1);
  await page.locator('[data-tab="activity"]').click(); // la cronología vive en la pestaña «Actividades»
  await expect(entry().first()).toBeVisible();
  // persistido: al recargar, la empresa sigue fuera y la entrada sigue en la cronología
  await page.reload();
  await expect(page.locator('h1#rec-name')).toBeVisible();
  await expect(page.locator(`.card--assoc[data-kind="companies"] [data-assoc-rm="${companyId}"]`)).toHaveCount(0);
  await expect(entry()).toHaveCount(1);
  await page.locator('[data-tab="activity"]').click();
  await expect(entry().first()).toBeVisible();
});
