// Vistas de registro por equipo (tarea user-vistas-registro-por-equipo, 28-nov-2026). Modo demo determinista
// (fixtures.js): las vistas viven en localStorage; la tabla record_views se prueba en scripts/smoke-record-views.mjs.
//
// Flujo pedido por el usuario: «Personalizar» en la ficha abre la lista de vistas del objeto (Ajustes › Objetos ›
// Personalización de registros) → «Crear vista de equipo» pide nombre + equipo y abre el editor con esa vista →
// guardar → la ficha de la persona (su equipo) usa la vista del equipo. Más: renombrar y eliminar desde el menú de
// acciones (la predeterminada no se puede eliminar), buscador por nombre y los componentes de DESIGN.md.
import { test, expect } from './fixtures.js';

const LIST = '/settings/#obj-contacts:record';
const box = async (loc) => { const b = await loc.boundingBox(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
const openList = async (page) => { await page.goto(LIST); await page.locator('#rv-q').waitFor({ state: 'visible', timeout: 15000 }); await page.evaluate(() => document.fonts.ready); };
const rowOf = (page, name) => page.locator('.rvtable tbody tr', { has: page.getByText(name, { exact: true }) });
// El equipo de la persona en modo demo (Configuración › Usuarios y equipos) y lo que resuelve la ficha.
const myTeam = (page) => page.evaluate(() => import('/src/data.js').then((m) => m.userTeam()));
const resolvedTeamView = (page) => page.evaluate(() => import('/src/layout-defaults.js').then((m) => m.resolveLayout('contacts').teamView || null));
const omniTeams = (page) => page.evaluate(() => import('/src/layout-defaults.js').then((m) => m.availableTeams()));

test.describe('Vistas de registro por equipo', () => {
  test('«Personalizar» abre la lista de vistas; la lista sigue DESIGN.md y la predeterminada no se elimina', async ({ page }) => {
    await page.goto('/contacts/record/?id=1');
    await page.locator('h1').first().waitFor({ state: 'visible' });
    await page.locator('.rtabs__custom').click();
    await expect(page).toHaveURL(/\/settings\/#obj-contacts:record$/);
    await page.locator('#rv-q').waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    // Componentes documentados: píldora primaria 40px, buscador 32px, tabla de 48px sin desbordar el panel.
    const create = page.locator('#rv-new');
    await expect(create).toHaveClass(/btn--primary/);
    await expect(create).toHaveClass(/btn--pillx/);
    expect((await box(create)).h).toBe(40);
    expect((await box(page.locator('.rvbar .search'))).h).toBe(32);
    await expect(page.locator('.rvtable')).toHaveClass(/\btable\b/);
    expect((await box(page.locator('.rvtable tbody tr').first())).h).toBeGreaterThanOrEqual(48);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
    expect(await page.evaluate(() => document.querySelector('.rvtable').scrollWidth <= document.querySelector('.table-wrap').clientWidth)).toBe(true);
    await expect(page.locator('.rvtable .icon-btn svg')).toHaveCount(await page.locator('.rvtable tbody tr').count());
    await expect(page.locator('.rvtable .rvpin')).toHaveCount(0);
    // La predeterminada: editar o restablecer, nunca eliminar. Una vista de equipo: sí.
    const def = rowOf(page, 'Vista predeterminada');
    await expect(def).toHaveCount(1);
    await def.locator('.icon-btn').click();
    await expect(def.locator('.menu__item', { hasText: 'Editar vista' })).toBeVisible();
    await expect(def.locator('.menu__item', { hasText: 'Eliminar' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    const seed = rowOf(page, 'Vista de ventas');
    await expect(seed).toHaveCount(1);
    await expect(seed.locator('.tag')).toHaveCount(2);
    await seed.locator('.icon-btn').click();
    await expect(seed.locator('[data-rv-rm]')).toBeVisible();
    await page.keyboard.press('Escape');
    // Buscador por nombre.
    await page.locator('#rv-q').fill('ventas');
    await expect(page.locator('.rvtable tbody tr')).toHaveCount(1);
    await expect(rowOf(page, 'Vista de ventas')).toHaveCount(1);
    await page.locator('#rv-q').fill('');
    await expect(rowOf(page, 'Vista predeterminada')).toHaveCount(1);
  });

  test('crear vista de equipo → editor → guardar → la ficha usa la vista del equipo', async ({ page }) => {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.goto('/contacts/record/?id=1');
    await page.locator('h1').first().waitFor({ state: 'visible' });
    const cardsBefore = await page.locator('.record__right .card').count();
    expect(await resolvedTeamView(page)).toBeNull();
    const team = await myTeam(page);
    expect(team).toBeTruthy();
    await page.locator('.rtabs__custom').click();
    await page.locator('#rv-q').waitFor({ state: 'visible' });
    const name = 'Vista QA equipo';
    await page.locator('#rv-new').click();
    const form = page.locator('#pm-form');
    await expect(form).toBeVisible();
    await form.locator('input[name="name"]').fill(name);
    await form.locator('select[name="teams"]').selectOption(team);
    await page.locator('button[form="pm-form"]').click();
    // El editor carga ESA vista y su cabecera la nombra.
    await page.waitForURL(/\/layout\/\?type=contacts&view=Vista%20QA%20equipo&from=settings$/);
    await expect(page.locator('#view-name')).toHaveText(name);
    await expect(page.locator('[data-lc="teams"]')).toContainText('(1)');
    // «Asignar equipos» ofrece los equipos de Omni, con el elegido marcado.
    await page.locator('[data-lc="teams"]').click();
    const teams = await omniTeams(page);
    await expect(page.locator('#l-modal [data-team-m]')).toHaveCount(teams.length);
    await expect(page.locator(`#l-modal [data-team-m="${team}"]`)).toBeChecked();
    await page.locator('#l-modal .drawer__close').click();
    // Un cambio visible: quitar la última tarjeta de la columna derecha.
    const right = page.locator('.lcard[data-zone="right"]');
    const rightBefore = await right.count();
    expect(rightBefore).toBeGreaterThan(1);
    await right.last().locator('.lcard__tools .menu > button').click();
    await right.last().locator('[data-lc="remove"]').evaluate((b) => b.click());
    await expect(page.locator('.lcard[data-zone="right"]')).toHaveCount(rightBefore - 1);
    await page.locator('[data-lc="save-exit"]').click();
    // Vuelve a la lista: la vista aparece con el equipo de la persona resaltado.
    await page.waitForURL(/\/settings\/#obj-contacts:record$/);
    await page.locator('#rv-q').waitFor({ state: 'visible' });
    const row = rowOf(page, name);
    await expect(row).toHaveCount(1);
    await expect(row.locator('.tag--done')).toHaveText(team);
    await expect(row.locator('td').nth(3)).not.toContainText('—');
    // La ficha de la persona usa la vista del equipo: su columna derecha es la de la vista (una vista de equipo nueva
    // parte de la plantilla de vista de equipo, no de la predeterminada), menos la tarjeta quitada.
    await page.goto('/contacts/record/?id=1');
    await page.locator('h1').first().waitFor({ state: 'visible' });
    expect(await resolvedTeamView(page)).toBe(name);
    await expect(page.locator('.record__right .card')).toHaveCount(rightBefore - 1);
    expect(rightBefore - 1).not.toBe(cardsBefore);
    // Editar la vista desde la lista vuelve a ella al salir.
    await page.goto(LIST);
    await page.locator('#rv-q').waitFor({ state: 'visible' });
    await rowOf(page, name).locator('.olink').click();
    await page.waitForURL(/\/layout\/\?type=contacts&view=Vista%20QA%20equipo&from=settings$/);
    await page.locator('[data-lc="exit"]').click();
    await page.waitForURL(/\/settings\/#obj-contacts:record$/);
  });

  test('cambiar el nombre y eliminar desde el menú de acciones; el estado persiste al recargar', async ({ page }) => {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await openList(page);
    const seed = rowOf(page, 'Vista de ventas');
    await seed.locator('.icon-btn').click();
    await seed.locator('[data-rv-rename]').click();
    const form = page.locator('#pm-form');
    await expect(form).toBeVisible();
    await form.locator('input[name="name"]').fill('Vista de ventas 2');
    await page.locator('button[form="pm-form"]').click();
    await expect(rowOf(page, 'Vista de ventas 2')).toHaveCount(1);
    await expect(rowOf(page, 'Vista de ventas')).toHaveCount(0);
    await page.reload();
    await page.locator('#rv-q').waitFor({ state: 'visible' });
    await expect(rowOf(page, 'Vista de ventas 2')).toHaveCount(1);
    const renamed = rowOf(page, 'Vista de ventas 2');
    await renamed.locator('.icon-btn').click();
    await renamed.locator('[data-rv-rm]').click();
    await expect(rowOf(page, 'Vista de ventas 2')).toHaveCount(0);
    await expect(rowOf(page, 'Vista predeterminada')).toHaveCount(1);
    await page.reload();
    await page.locator('#rv-q').waitFor({ state: 'visible' });
    await expect(rowOf(page, 'Vista de ventas 2')).toHaveCount(0);
  });
});
