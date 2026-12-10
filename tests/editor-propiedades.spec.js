// Editor de propiedad completo en Configuración › Propiedades (tarea user-editor-propiedades-completo, pedido del
// usuario 9-dic-2026): al hacer clic en cualquier propiedad se abre el editor con Detalles, Tipo de campo (gestor de
// opciones de las de selección: reordenar, etiqueta en línea, nombre interno, «Se usa en», archivar / activar,
// Activas / Archivadas, buscador, «+ Agregar opción», valor predeterminado) y Reglas y acceso; los cambios persisten y
// los leen la ficha (editor en línea) y los formularios de creación. Modo demo (localStorage), 1440 y 1280; sin
// errores en consola (fixture).
import { test, expect } from './fixtures.js';

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
const openProperties = async (page, type) => {
  // Volver a la misma URL con hash no recarga la página: se fuerza la recarga para salir del editor abierto.
  await page.goto('/settings/#data-properties');
  await page.reload();
  await expect(page.locator('[data-act="new-prop"]').first()).toBeVisible();
  if (type) await page.locator('[data-props-object]').selectOption(type);
};
const openEditor = async (page, label) => {
  await page.locator('#props-q').fill(label);
  const link = page.locator('.proptable button.olink').filter({ hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page.locator('#prop-editor')).toBeVisible();
};
const rowOf = (page, value) => page.locator(`#prop-editor tr[data-opt="${value}"]`);
const optValues = (page) => page.locator('#prop-editor tr[data-opt]').evaluateAll((trs) => trs.map((tr) => tr.dataset.opt));

test.describe('Editor de propiedad (Ajustes › Propiedades)', () => {
  test('propiedad de selección de Omni: detalles, gestor de opciones, persistencia y ficha', async ({ page }) => {
    test.setTimeout(120000);
    await openProperties(page);
    await openEditor(page, 'Tipo de Cliente');
    const editor = page.locator('#prop-editor');

    // Detalles: nombre interno de solo lectura, objeto, grupo; la etiqueta de una propiedad de Omni es fija.
    await expect(page.locator('.pedit h2')).toHaveText('Tipo de Cliente');
    await expect(page.locator('[data-internal]')).toHaveText('tipo_de_cliente');
    expect(await editor.locator('h3').allTextContents()).toEqual(['Detalles', 'Tipo de campo', 'Reglas y acceso']);
    await expect(editor.locator('[name="label"]')).toBeDisabled();
    await expect(editor.locator('[name="desc"]')).toBeEnabled();
    await expect(editor.locator('[data-kind-label]')).toHaveValue('Selección desplegable');

    // Gestor de opciones: una fila por opción activa, con orden, etiqueta editable, nombre interno y uso.
    const tabs = editor.locator('[data-opt-view]');
    await expect(tabs.nth(0)).toHaveText('Activas (7)');
    await expect(tabs.nth(1)).toHaveText('Archivadas (8)');
    expect(await editor.locator('.ptable--options th').allTextContents()).toEqual(['', 'Etiqueta', 'Nombre interno', 'Se usa en', '']);
    expect(await optValues(page)).toEqual(['Instalador', 'Arquitecto', 'Desarrollador', 'Cliente Final', 'Proveedor', 'Gerencia de Proyecto', 'Contratista']);
    await expect(rowOf(page, 'Instalador').locator('[data-opt-label]')).toHaveValue('Instalador');
    await expect(rowOf(page, 'Instalador').locator('.popts__value')).toHaveText('Instalador');
    await expect(rowOf(page, 'Instalador').locator('td.num')).toHaveText(/^\d+$/);
    await expect(rowOf(page, 'Instalador').locator('[data-opt-move="-1"]')).toBeDisabled();
    // Medidas (DESIGN.md): filas de 48px, etiqueta en línea de 40px, Guardar de 40px.
    expect((await box(rowOf(page, 'Instalador'))).h).toBeGreaterThanOrEqual(48);
    expect((await box(rowOf(page, 'Instalador'))).h).toBeLessThanOrEqual(50);
    expect((await box(rowOf(page, 'Instalador').locator('[data-opt-label]'))).h).toBe(40);
    expect((await box(editor.locator('button[type="submit"]'))).h).toBe(40);

    // Buscador de opciones.
    await page.locator('#opt-q').fill('arq');
    expect(await optValues(page)).toEqual(['Arquitecto']);
    await page.locator('#opt-q').fill('');
    expect((await optValues(page)).length).toBe(7);

    // Agregar una opción (fila nueva con el foco), renombrar una etiqueta, bajar la primera y archivar otra.
    await page.locator('[data-act="opt-add"]').click();
    const nueva = editor.locator('tr[data-new]');
    await expect(nueva).toHaveCount(1);
    await expect(nueva.locator('[data-opt-label]')).toBeFocused();
    await nueva.locator('[data-opt-label]').fill('Opción de prueba');
    await expect(tabs.nth(0)).toHaveText('Activas (8)');
    await rowOf(page, 'Cliente Final').locator('[data-opt-label]').fill('Cliente final (obra)');
    await rowOf(page, 'Instalador').locator('[data-opt-move="1"]').click();
    expect((await optValues(page)).slice(0, 2)).toEqual(['Arquitecto', 'Instalador']);
    await rowOf(page, 'Desarrollador').locator('[data-opt-archive]').click();
    await expect(tabs.nth(1)).toHaveText('Archivadas (9)');
    await tabs.nth(1).click();
    await expect(rowOf(page, 'Desarrollador').locator('[data-opt-restore]')).toHaveText('Activar');
    await tabs.nth(0).click();
    await expect(rowOf(page, 'Desarrollador')).toHaveCount(0);
    // Valor predeterminado (solo opciones activas ya existentes) y guardar.
    await expect(editor.locator('[name="default"] option[value="Desarrollador"]')).toHaveCount(0);
    await editor.locator('[name="default"]').selectOption('Arquitecto');
    await editor.locator('button[type="submit"]').click();
    await expect(page.locator('.toast').filter({ hasText: 'Propiedad guardada' }).first()).toBeVisible();
    await expect(editor.locator('tr[data-new]')).toHaveCount(0);
    expect((await optValues(page)).slice(0, 2)).toEqual(['Arquitecto', 'Instalador']);
    await expect(rowOf(page, 'Opción de prueba')).toHaveCount(1);

    // Persistencia: al volver a abrir la propiedad todo sigue igual.
    await openProperties(page);
    await openEditor(page, 'Tipo de Cliente');
    expect(await optValues(page)).toEqual(['Arquitecto', 'Instalador', 'Cliente Final', 'Proveedor', 'Gerencia de Proyecto', 'Contratista', 'Opción de prueba']);
    await expect(rowOf(page, 'Cliente Final').locator('[data-opt-label]')).toHaveValue('Cliente final (obra)');
    await expect(editor.locator('[data-opt-view="archived"]')).toHaveText('Archivadas (9)');
    await expect(editor.locator('[name="default"]')).toHaveValue('Arquitecto');
    // Cancelar vuelve a la tabla de propiedades.
    await page.locator('[data-act="prop-back"]').last().click();
    await expect(page.locator('.proptable')).toBeVisible();

    // La ficha ofrece las opciones editadas: orden nuevo, etiqueta renombrada, la nueva, y no la archivada.
    await page.goto('/contacts/record/?id=1');
    await expect(page.locator('h1#rec-name')).toBeVisible();
    await page.locator('[data-act="all-props-panel"]').click();
    const row = page.locator('#allprops-panel .props__row[data-key="tipo_de_cliente"]');
    await row.locator('[data-edit-key]').click();
    const sel = row.locator('select[data-edit]');
    await expect(sel).toBeVisible();
    const labels = await sel.locator('option').allTextContents();
    expect(labels.slice(0, 3)).toEqual(['--', 'Arquitecto', 'Instalador']);
    expect(labels).toContain('Opción de prueba');
    expect(labels).toContain('Cliente final (obra)');
    expect(labels).not.toContain('Desarrollador');
    await expect(sel.locator('option[value="Cliente Final"]')).toHaveText('Cliente final (obra)');
    await sel.selectOption('Opción de prueba');
    await row.locator('button[type="submit"]').click();
    await expect(row).toContainText('Opción de prueba');
  });

  test('propiedad personalizada: etiqueta, reglas, opciones con valor predeterminado y formulario de creación', async ({ page }) => {
    test.setTimeout(120000);
    await openProperties(page, 'companies');
    await openEditor(page, 'Tipo de cliente');
    const editor = page.locator('#prop-editor');
    await expect(editor.locator('[name="label"]')).toBeEnabled();
    await expect(editor.locator('#prop-kind')).toHaveValue('enum');
    expect(await optValues(page)).toEqual(['Instalador', '50 Top Glazier', 'Desarrollador', 'Arquitecto']);
    // Reglas y acceso se conservan y se editan aquí: se pide en el formulario de creación.
    const visible = editor.locator('[name="visible"]');
    await expect(visible).toBeVisible();
    await visible.check();
    await page.locator('[data-act="opt-add"]').click();
    await editor.locator('tr[data-new] [data-opt-label]').fill('Mayorista');
    await rowOf(page, '50 Top Glazier').locator('[data-opt-archive]').click();
    await editor.locator('[name="default"]').selectOption('Instalador');
    await editor.locator('button[type="submit"]').click();
    await expect(page.locator('.toast').filter({ hasText: 'Propiedad guardada' }).first()).toBeVisible();

    await openProperties(page, 'companies');
    await openEditor(page, 'Tipo de cliente');
    expect(await optValues(page)).toEqual(['Instalador', 'Desarrollador', 'Arquitecto', 'Mayorista']);
    await expect(editor.locator('[data-opt-view="archived"]')).toHaveText('Archivadas (1)');
    await expect(editor.locator('[name="visible"]')).toBeChecked();
    await expect(editor.locator('[name="default"]')).toHaveValue('Instalador');

    // «Crear empresa» pide la propiedad con las opciones activas y el valor predeterminado elegido.
    await page.goto('/companies/');
    await expect(page.locator('.table tbody tr').first()).toBeVisible();
    await page.locator('[data-action="create"]').first().click();
    await expect(page.locator('#cco-form')).toBeVisible();
    const field = page.locator('#cco-form [data-custom="tipo_de_cliente"] select');
    await expect(field).toBeVisible();
    expect(await field.locator('option').allTextContents()).toEqual(['--', 'Instalador', 'Desarrollador', 'Arquitecto', 'Mayorista']);
    await expect(field).toHaveValue('Instalador');
  });

  test('las propiedades gestionadas en otra pantalla lo dicen y no muestran el gestor', async ({ page }) => {
    await openProperties(page);
    await openEditor(page, 'Etapa del ciclo de vida');
    await expect(page.locator('#prop-editor .popts')).toHaveCount(0);
    await expect(page.locator('#prop-editor .popts__managed')).toContainText('Etapa del ciclo de vida');
    await expect(page.locator('#prop-editor .popts__managed a')).toHaveAttribute('href', '#obj-contacts:lifecycle');
  });
});
