// El filtro por Pipeline ofrece los pipelines reales de la cuenta (tarea user-filtro-pipeline-real, 4-dic-2026): en
// «Todos los filtros» de Negocios y de Tickets, Pipeline «es cualquiera de» lista exactamente los pipelines del
// desplegable «Todos los pipelines» (ya no «Pipeline de ventas» / «Pipeline de renovaciones»), y aplicar uno devuelve
// los mismos registros que elegirlo en el desplegable. «Editar» masivo ofrece los mismos nombres. Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const WANT = { deals: 'FUERZA DE VENTAS', tickets: 'Cotizaciones Proyectos' };
const count = async (page) => Number((await page.locator('#total-pill').textContent()).trim().split(' ')[0]);

for (const type of ['deals', 'tickets']) {
  test(`${type}: Pipeline «es cualquiera de» ofrece los pipelines reales y filtra como el desplegable`, async ({ page }) => {
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    // los pipelines del desplegable y el conteo del buscado
    await page.locator('#pipeline-pill').click();
    const pipelines = (await page.locator('[data-pipeline]').evaluateAll((els) => els.map((e) => e.dataset.pipeline))).filter(Boolean);
    expect(pipelines).toContain(WANT[type]);
    expect(pipelines).not.toContain('Pipeline de ventas');
    await page.locator(`[data-pipeline="${WANT[type]}"]`).click();
    await expect(page.locator('#pipeline-label')).toHaveText(WANT[type]);
    const byDropdown = await count(page);
    expect(byDropdown).toBeGreaterThan(0);
    await page.locator('#pipeline-pill').click();
    await page.locator('[data-pipeline=""]').click();
    await expect(page.locator('#pipeline-label')).toHaveText('Todos los pipelines');
    // «Todos los filtros» → Pipeline → las casillas son los pipelines reales
    await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
    await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
    await page.locator('#adv-drawer .advc select[data-k="key"]').first().selectOption('pipeline');
    const row = page.locator('#adv-drawer .advc').first();
    await expect(row.locator('select[data-k="op"]')).toHaveValue('anyof');
    await row.locator('.vsel__btn').click(); // el selector de valores flota (21-dic-2026)
    const boxes = row.locator('[data-multi]');
    await expect(boxes.first()).toBeVisible();
    expect(await boxes.evaluateAll((els) => els.map((e) => e.value))).toEqual(pipelines);
    await row.locator(`[data-multi][value="${WANT[type]}"]`).check();
    await page.locator('#adv-apply').click();
    await expect(page.locator('#adv-pill')).toBeVisible();
    await expect(page.locator('#total-pill')).toHaveText(new RegExp(`^${byDropdown} `));
    const shown = await page.locator('#rows tr[data-id] td[data-key="pipeline"]').evaluateAll((els) => [...new Set(els.map((e) => e.textContent.replace(/\s*✎$/, '').trim()))]);
    expect(shown).toEqual([WANT[type]]);
    // «Editar» masivo: la propiedad Pipeline ofrece los mismos nombres reales
    await page.locator('.row-check').nth(0).check();
    await page.locator('.row-check').nth(1).check();
    await page.locator('.bulk__btn[data-action="bulk-edit"]').click();
    await expect(page.locator('#bulk-form')).toBeVisible();
    await page.locator('#bulk-form select[name="key"]').selectOption('pipeline');
    const values = page.locator('#bulk-form select[name="value"] option');
    expect(await values.evaluateAll((els) => els.map((e) => e.value))).toEqual(pipelines);
    await page.locator('.bmodal.is-open button[data-bm="close"]').last().click();
    await expect(page.locator('#bulk-form')).toBeHidden();
  });
}
