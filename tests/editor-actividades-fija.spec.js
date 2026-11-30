// Editor de diseño del registro: «Actividades» es pestaña FIJA del editor (tarea user-editor-actividades-fija,
// aclarado por el usuario 30-nov-2026 con captura de HubSpot): siempre presente, no eliminable (su menú ▾ no ofrece
// «Eliminar pestaña»), contenido fijo (la línea de tiempo estándar: al entrar muestra el aviso de contenido fijo),
// reordenable como las demás, con su chevron y el estirado de la barra. En la ficha real nada cambia.
// Modo demo, 1440 y 1280 (proyectos de playwright.config.js).
import { test, expect } from './fixtures.js';

const open = async (page) => {
  await page.goto('/layout/?type=contacts');
  await page.locator('.ltabs').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
};
// La pestaña puede estar plegada en «Más» (a 1280): se trae a la vista.
const showActivity = async (page) => {
  const act = page.locator('.ltab[data-tab="activity"]');
  if (await act.evaluate((t) => t.hidden)) {
    await page.locator('.ltabs__more > button').click();
    await page.locator('.ltabs__more [data-tab="activity"]').click();
  }
  await expect(page.locator('.ltab[data-tab="activity"]')).toBeVisible();
};

test.describe('Editor de diseño del registro — «Actividades» como pestaña fija', () => {
  test('siempre presente, con chevron, sin «Eliminar», contenido fijo y reordenable', async ({ page }) => {
    await open(page);
    // presente (visible o en «Más»), con su chevron, y la vista cargada no queda como «sin guardar»
    const all = await page.locator('.ltabs .ltab').evaluateAll((els) => els.map((t) => t.dataset.tab));
    expect(all).toEqual(['overview', 'description', 'activity', 'advanced']);
    await expect(page.locator('.ledit__status')).toHaveText('Guardado');
    await showActivity(page);
    const act = page.locator('.ltab[data-tab="activity"]');
    await expect(act.locator('.ltab__caret .caret')).toHaveCount(1);
    expect(await act.evaluate((t) => getComputedStyle(t).flexGrow)).toBe('1');
    // su menú solo ofrece «Cambiar nombre»
    await act.locator('.ltab__caret').click();
    await expect(act.locator('.ltab__menu')).toHaveClass(/is-open/);
    await expect(act.locator('.menu__item')).toHaveText(['Cambiar nombre']);
    await expect(act.locator('[data-lc="remove-tab"]')).toHaveCount(0);
    await page.keyboard.press('Escape');
    // al entrar: aviso de contenido fijo (la cronología de actividades), sin secciones ni tarjetas que disponer
    await act.locator('.rtabs__tab').click();
    await expect(page.locator('.ltab[data-tab="activity"]')).toHaveClass(/is-active/);
    await expect(page.locator('.lfixed')).toBeVisible();
    await expect(page.locator('.lfixed')).toContainText('contenido fijo');
    await expect(page.locator('.lfixed')).toContainText('cronología de actividades');
    await expect(page.locator('.lsection')).toHaveCount(0);
    // el nombre sí se puede cambiar
    await page.locator('.ltab[data-tab="activity"] .ltab__caret').click();
    await page.locator('.ltab[data-tab="activity"] [data-lc="rename-tab"]').click();
    await page.locator('#l-prompt').fill('Cronología');
    await page.locator('#l-ok').click();
    await expect(page.locator('.ltab[data-tab="activity"] .rtabs__tab')).toHaveText('Cronología');
    await expect(page.locator('.ledit__status')).toHaveText('Sin guardar');
    // reordenar la ofrece y la mueve como a las demás
    await page.locator('[data-lc="reorder-tabs"]').click();
    await expect(page.locator('#l-tabs .col-item')).toHaveCount(4);
    const row = page.locator('#l-tabs .col-item[data-tab="activity"]');
    await expect(row).toHaveCount(1);
    await row.locator('[data-move="1"]').click();
    await page.locator('#l-tabs-ok').click();
    expect(await page.locator('.ltabs .ltab').evaluateAll((els) => els.map((t) => t.dataset.tab))).toEqual(['overview', 'description', 'advanced', 'activity']);
    // se guarda con la pestaña (fija) en su nuevo orden
    await page.locator('[data-lc="save"]').click();
    await expect(page.locator('.ledit__status')).toHaveText('Guardado');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('crm:contacts:layout') || 'null'));
    expect(saved.tabs.map((t) => t.id)).toEqual(['overview', 'description', 'advanced', 'activity']);
    expect(saved.tabs.find((t) => t.id === 'activity')).toMatchObject({ fixed: true, label: 'Cronología' });
    // la ficha real sigue con su pestaña de actividades (renombrada por la vista) y su línea de tiempo
    await page.goto('/contacts/record/?id=1');
    await page.locator('#rec-tabs .rtabs__tab').first().waitFor({ state: 'visible' });
    await expect(page.locator('#rec-tabs .rtabs__tab', { hasText: 'Cronología' })).toHaveCount(1);
    await page.locator('[data-tab="activity"]').first().click();
    await expect(page.locator('#rec-timeline')).toBeVisible();
  });

  test('una vista guardada sin la pestaña la recupera como fija, sin marcar la vista como cambiada', async ({ page }) => {
    await open(page);
    // vista guardada «antigua» sin Actividades
    await page.evaluate(() => {
      const l = JSON.parse(localStorage.getItem('crm:contacts:layout') || 'null') || null;
      const base = l || { name: 'Vista predeterminada', teams: [], isDefault: true, left: ['about'], right: ['summary'], tabs: [] };
      base.tabs = [{ id: 'overview', label: 'Información destacada', sections: [{ title: 'Vista general', cards: ['summary'] }] }, { id: 'description', label: 'Descripción', fixed: true }, { id: 'advanced', label: 'Información avanzada', fixed: true }];
      localStorage.setItem('crm:contacts:layout', JSON.stringify(base));
    });
    await open(page);
    expect(await page.locator('.ltabs .ltab').evaluateAll((els) => els.map((t) => t.dataset.tab))).toEqual(['overview', 'description', 'activity', 'advanced']);
    await expect(page.locator('.ledit__status')).toHaveText('Guardado');
    await showActivity(page);
    await page.locator('.ltab[data-tab="activity"] .ltab__caret').click();
    await expect(page.locator('.ltab[data-tab="activity"] [data-lc="remove-tab"]')).toHaveCount(0);
  });
});
