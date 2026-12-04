// Mover un negocio de pipeline (tarea user-mover-negocio-pipeline, pedido por el usuario 4-dic-2026): en la ficha, la
// fila Pipeline es editable con un select de los pipelines reales y un segundo select con las etapas del pipeline
// destino (que cambia con el pipeline); al guardar, la fila, la barra de etapas y la cronología («Pipeline cambiado de
// X a Y y etapa de A a B») se actualizan. En la lista, el editor de la celda Pipeline pide la etapa del destino.
// Modo demo, 1440 y 1280, sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const stageKeys = (loc) => loc.evaluateAll((els) => els.map((e) => e.value));

test('ficha del negocio: Pipeline editable con re-selección de etapa, barra redibujada y actividad', async ({ page }) => {
  await page.goto('/deals/record/?id=1');
  await expect(page.locator('h1#rec-name')).toBeVisible();
  const row = page.locator('#rec-props .props__row[data-key="pipeline"]');
  await expect(row).toBeVisible();
  const before = (await row.locator('dd').textContent()).replace(/\s*✎$/, '').trim(); // la ficha de negocios conserva el lápiz ✎
  const stepsBefore = await page.locator('#rec-stages .stages__step').evaluateAll((els) => els.map((e) => e.dataset.stage));
  await row.locator('[data-edit-key="pipeline"]').evaluate((b) => b.click());
  const form = row.locator('.props__form');
  await expect(form).toBeVisible();
  const sel = form.locator('select[data-edit="pipeline"]');
  const pipelines = await stageKeys(sel.locator('option'));
  expect(pipelines.length).toBeGreaterThanOrEqual(8);
  expect(pipelines).toContain('FUERZA DE VENTAS');
  await expect(sel).toHaveValue(before);
  const stageSel = form.locator('select[data-edit-stage]');
  await expect(stageSel).toBeVisible();
  const stagesSame = await stageKeys(stageSel.locator('option'));
  expect(stagesSame).toEqual(expect.arrayContaining(stepsBefore.filter((s) => s !== 'won' || stagesSame.includes('won'))));
  // otro pipeline: el select de etapa pasa a las etapas del destino
  const target = pipelines.find((p) => p !== before && p !== 'FUERZA DE VENTAS');
  await sel.selectOption(target);
  const destStages = await stageKeys(stageSel.locator('option'));
  expect(destStages.length).toBeGreaterThan(0);
  expect(destStages).not.toEqual(stagesSame);
  const chosen = destStages[Math.min(1, destStages.length - 1)];
  await stageSel.selectOption(chosen);
  await form.locator('button[type="submit"]').click();
  await expect(page.locator('#toast')).toHaveText('Guardado');
  const row2 = page.locator('#rec-props .props__row[data-key="pipeline"]');
  await expect(row2.locator('dd')).toContainText(target);
  // la barra de etapas sigue al pipeline nuevo y marca la etapa elegida
  await expect(page.locator('#rec-stages .stages__step.is-current')).toHaveAttribute('data-stage', chosen);
  const stepsAfter = await page.locator('#rec-stages .stages__step').evaluateAll((els) => els.map((e) => e.dataset.stage));
  expect(stepsAfter).not.toEqual(stepsBefore);
  for (const s of stepsAfter) expect(destStages).toContain(s);
  // la cronología: «Pipeline cambiado de X a Y y etapa de A a B»
  await page.locator('[data-tab="activity"]').click();
  const entry = page.locator('#rec-timeline .tl__item', { hasText: `Pipeline cambiado de «${before}» a «${target}»` }).first();
  await expect(entry).toBeVisible();
  await expect(entry).toContainText('y etapa de');
  // persiste al recargar
  await page.reload();
  await expect(page.locator('#rec-props .props__row[data-key="pipeline"] dd')).toContainText(target);
  await expect(page.locator('#rec-stages .stages__step.is-current')).toHaveAttribute('data-stage', chosen);
});

test('lista de negocios: el editor de la celda Pipeline pide la etapa del pipeline destino', async ({ page }) => {
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  const tr = page.locator('#rows tr[data-id]').first();
  const before = (await tr.locator('td[data-key="pipeline"]').textContent()).replace(/\s*✎$/, '').trim();
  await tr.locator('td[data-key="pipeline"]').click();
  const pop = page.locator('#cellpop');
  await expect(pop).toBeVisible();
  const pipelines = await stageKeys(pop.locator('#cp-value option'));
  const stageSel = pop.locator('#cp-stage');
  await expect(stageSel).toBeVisible();
  await expect(pop.locator('.cellpop__stage > span')).toContainText(`Etapa en «${before}»`);
  const stagesSame = await stageKeys(stageSel.locator('option'));
  await expect(pop.locator('#cellpop-save')).toBeDisabled();
  const target = pipelines.find((p) => p && p !== before && p !== 'FUERZA DE VENTAS');
  await pop.locator('#cp-value').selectOption(target);
  await expect(pop.locator('.cellpop__stage > span')).toContainText(`Etapa en «${target}»`);
  const destStages = await stageKeys(pop.locator('#cp-stage option'));
  expect(destStages).not.toEqual(stagesSame);
  await expect(pop.locator('#cellpop-save')).toBeEnabled();
  const chosen = destStages[0];
  await pop.locator('#cp-stage').selectOption(chosen);
  await pop.locator('#cellpop-save').click();
  await expect(pop).toBeHidden();
  await expect(page.locator('#toast')).toHaveText('"Pipeline" actualizado');
  const tr2 = page.locator('#rows tr[data-id]').first();
  await expect(tr2.locator('td[data-key="pipeline"]')).toContainText(target);
  // la etapa guardada es una del pipeline destino (la celda Etapa muestra su nombre, no «—»)
  const stageCell = (await tr2.locator('td[data-key="stage"]').textContent().catch(() => '')).replace(/\s*✎$/, '').trim();
  if (stageCell) expect(stageCell).not.toBe('—');
});
