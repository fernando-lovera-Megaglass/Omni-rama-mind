// Mover un negocio de pipeline (tareas user-mover-negocio-pipeline y user-mover-pipeline-etapa-inicial, pedido y
// corrección del usuario 4-dic-2026): en la ficha, la fila Pipeline es editable con un solo select de los pipelines
// reales (sin selector de etapa); al guardar otro pipeline la etapa pasa sola a la inicial (primera abierta) del
// destino, la fila, la barra de etapas y la cronología («Pipeline cambiado de X a Y y etapa de A a B») se actualizan.
// En la lista, el editor de la celda Pipeline tampoco pide etapa y la celda Etapa muestra la inicial del destino.
// Modo demo, 1440 y 1280, sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const values = (loc) => loc.evaluateAll((els) => els.map((e) => e.value));

test('ficha del negocio: Pipeline editable con un solo select; la etapa pasa a la inicial del destino', async ({ page }) => {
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
  const pipelines = await values(sel.locator('option'));
  expect(pipelines.length).toBeGreaterThanOrEqual(8);
  expect(pipelines).toContain('FUERZA DE VENTAS');
  await expect(sel).toHaveValue(before);
  await expect(form.locator('select')).toHaveCount(1); // sin selector de etapa
  await expect(form.locator('[data-edit-stage]')).toHaveCount(0);
  const target = pipelines.find((p) => p !== before && p !== 'FUERZA DE VENTAS');
  await sel.selectOption(target);
  await expect(form.locator('select')).toHaveCount(1);
  await form.locator('button[type="submit"]').click();
  await expect(page.locator('#toast')).toHaveText('Guardado');
  const row2 = page.locator('#rec-props .props__row[data-key="pipeline"]');
  await expect(row2.locator('dd')).toContainText(target);
  // la barra de etapas sigue al pipeline nuevo y marca su primera etapa (la inicial)
  const stepsAfter = await page.locator('#rec-stages .stages__step').evaluateAll((els) => els.map((e) => e.dataset.stage));
  expect(stepsAfter).not.toEqual(stepsBefore);
  await expect(page.locator('#rec-stages .stages__step.is-current')).toHaveAttribute('data-stage', stepsAfter[0]);
  // la cronología: «Pipeline cambiado de X a Y y etapa de A a B»
  await page.locator('[data-tab="activity"]').click();
  const entry = page.locator('#rec-timeline .tl__item', { hasText: `Pipeline cambiado de «${before}» a «${target}»` }).first();
  await expect(entry).toBeVisible();
  await expect(entry).toContainText('y etapa de');
  // persiste al recargar
  await page.reload();
  await expect(page.locator('#rec-props .props__row[data-key="pipeline"] dd')).toContainText(target);
  await expect(page.locator('#rec-stages .stages__step.is-current')).toHaveAttribute('data-stage', stepsAfter[0]);
});

test('lista de negocios: el editor de la celda Pipeline no pide etapa y la celda Etapa pasa a la inicial del destino', async ({ page }) => {
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  const tr = page.locator('#rows tr[data-id]').first();
  const id = await tr.getAttribute('data-id');
  const before = (await tr.locator('td[data-key="pipeline"]').textContent()).replace(/\s*✎$/, '').trim();
  const stageBefore = (await tr.locator('td[data-key="stage"]').textContent()).replace(/\s*✎$/, '').trim();
  await tr.locator('td[data-key="pipeline"]').click();
  const pop = page.locator('#cellpop');
  await expect(pop).toBeVisible();
  // Desde el 29-dic-2026 la celda desplegable se edita sobre la propia columna con la tarjeta con buscador
  // (pedido del usuario): sigue sin selector de etapa y elegir una opción guarda al momento (sin botón Guardar).
  await expect(pop).toHaveClass(/cellpop--inline/);
  const pipelines = await values(pop.locator('#cp-value option'));
  await expect(pop.locator('#cp-stage')).toHaveCount(0);
  await expect(pop.locator('#cellpop-body select')).toHaveCount(1);
  const target = pipelines.find((p) => p && p !== before && p !== 'FUERZA DE VENTAS');
  await pop.locator('#cp-value').selectOption(target);
  await expect(pop).toBeHidden();
  await expect(page.locator('#toast')).toHaveText('"Pipeline" actualizado');
  const tr2 = page.locator(`#rows tr[data-id="${id}"]`);
  await expect(tr2.locator('td[data-key="pipeline"]')).toContainText(target);
  const stageAfter = (await tr2.locator('td[data-key="stage"]').textContent()).replace(/\s*✎$/, '').trim();
  expect(stageAfter).not.toBe('—');
  expect(stageAfter).not.toBe('--'); // celda vacía (regla «--», 29-dic): la etapa nunca queda vacía
  expect(stageAfter).not.toBe(stageBefore);
});
