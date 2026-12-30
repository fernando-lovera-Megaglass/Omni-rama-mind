// Usuarios y equipos — tabla estilo HubSpot (pedido del usuario 29-dic-2026, user-vista-usuarios-hubspot): correo en
// columna propia, equipo predeterminado y equipos adicionales, pestañas de vista con insignia de conteo, «+ Agregar
// vista» y «Todas las vistas», chips de filtro con «×», «Editar columnas» (se guarda) y «Exportar vista» (CSV con las
// columnas visibles). Modo demo, 1440 y 1280.
import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';

const headers = (page) => page.locator('.utable thead th').allTextContents().then((t) => t.map((s) => s.replace(/\s+/g, ' ').trim()));
const open = async (page) => {
  await page.goto('/settings/#account-users');
  await expect(page.locator('.utable')).toBeVisible();
};

test('columnas como HubSpot, vista «Usuarios activos» con conteo, correo separado y «--» sin equipo', async ({ page }) => {
  await open(page);
  const h = await headers(page);
  expect(h.slice(1, 5)).toEqual(['Nombre', 'Correo', 'Equipo predeterminado', 'Equipos adicionales']);
  expect(h).toEqual(expect.arrayContaining(['Acceso', 'Último acceso', 'Estado', 'Acciones']));
  expect(h).not.toContain('Licencia'); // disponible en «Editar columnas»; tiene su propia pestaña
  // La pestaña activa es «Usuarios activos» y su insignia cuenta los usuarios de la vista (todos los no desactivados).
  const active = page.locator('.uviews .views__tab.is-active');
  await expect(active).toContainText('Usuarios activos');
  const badge = Number(await active.locator('.badge').textContent());
  const total = await page.evaluate(() => JSON.parse(localStorage.getItem('crm:users') || '[]').filter((u) => u.status !== 'Desactivado').length);
  expect(badge).toBe(total);
  await expect(page.locator('.uviews .views__tab')).toHaveCount(4);
  await expect(page.locator('.uviews .views__add')).toContainText('+ Agregar vista (0/50)');
  await expect(page.locator('.uviews .views__all')).toHaveText('Todas las vistas');
  // El correo va en su celda (no bajo el nombre) y los equipos adicionales sin valor muestran «--».
  const first = page.locator('.utable tbody tr').first();
  const email = await first.locator('td').nth(2).textContent();
  expect(email).toMatch(/@/);
  await expect(first.locator('td').nth(1)).not.toContainText('@');
  await expect(first.locator('td').nth(4)).toHaveText('--');
  await expect(page.locator('#users-q')).toHaveAttribute('placeholder', 'Buscar nombre o dirección de correo');
  await expect(page.locator('[data-act="users-columns"]')).toHaveText('Editar columnas');
  await expect(page.locator('[data-act="users-export-view"]')).toHaveText('Exportar vista');
});

test('equipos adicionales: se editan en el usuario, salen como chips y el filtro Equipos los encuentra', async ({ page }) => {
  await open(page);
  const first = page.locator('.utable tbody tr').first();
  const name = (await first.locator('.olink').textContent()).trim();
  const defaultTeam = (await first.locator('td').nth(3).textContent()).trim();
  await first.locator('[data-uact="edit"]').first().click();
  await expect(page.locator('#s-modal.user-detail')).toBeVisible();
  await page.locator('[data-detail-tab="Setup"]').click();
  const form = page.locator('#user-detail-form');
  await expect(form.locator('select[name="team"]')).toBeVisible();
  // Un equipo adicional distinto del predeterminado.
  const extra = form.locator(`input[name="additionalTeams"]:not([value="${defaultTeam}"])`).first();
  const extraName = await extra.getAttribute('value');
  await extra.check();
  await page.locator('#s-modal button[form="user-detail-form"]').click();
  await page.locator('#s-modal [data-close]').first().click();
  const row = page.locator('.utable tbody tr', { hasText: name }).first();
  await expect(row.locator('td').nth(4).locator('.rvchip')).toHaveText([extraName]);
  // El filtro «Equipos» por el equipo adicional encuentra al usuario y el chip aplicado lleva su «×».
  await page.locator('.pchips--users .qchip', { hasText: 'Equipos' }).click();
  await page.locator(`.pchips--users [data-uset="team"][data-value="${extraName}"]`).click();
  await expect(page.locator('.utable tbody tr', { hasText: name })).toHaveCount(1);
  await expect(page.locator('.pchips--users .qchip.is-set', { hasText: 'Equipos:' })).toContainText(`Equipos: ${extraName}`);
  await page.locator('[data-uclear="team"]').click();
  await expect(page.locator('.pchips--users .qchip', { hasText: 'Equipos' })).not.toHaveClass(/is-set/);
  await expect(page.locator('[data-uclear="team"]')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('crm:users')).map((u) => Array.isArray(u.additionalTeams)).every(Boolean))).toBe(true);
});

test('vistas: las pestañas de estado filtran, «+ Agregar vista» crea una pestaña y «Todas las vistas» la lista', async ({ page }) => {
  await open(page);
  await page.locator('.uviews [data-uview="off"]').click();
  await expect(page.locator('.uviews .views__tab.is-active')).toContainText('Desactivados');
  await expect(page.locator('.utable tbody')).toContainText('No hay usuarios');
  await page.locator('.uviews [data-uview="active"]').click();
  await page.locator('.pchips--users .qchip', { hasText: 'Rol' }).click();
  await page.locator('.pchips--users [data-uset="perm"][data-value="Usuario"]').click();
  await page.locator('[data-act="users-view-add"]').click();
  await page.locator('#pm-form input[name="name"]').fill('Usuarios con rol Usuario');
  await page.locator('#s-modal button[form="pm-form"]').click();
  await expect(page.locator('.uviews .views__tab.is-active')).toContainText('Usuarios con rol Usuario');
  await expect(page.locator('.uviews .views__add')).toContainText('(1/50)');
  await expect(page.locator('.pchips--users .qchip.is-set', { hasText: 'Rol:' })).toContainText('Rol: Usuario');
  await page.reload();
  await expect(page.locator('.uviews .views__tab', { hasText: 'Usuarios con rol Usuario' })).toHaveCount(1);
  await page.locator('[data-act="users-views-all"]').click();
  await expect(page.locator('#s-modal .uviews-table tbody tr')).toHaveCount(5);
  await page.locator('#s-modal [data-uview-del]').click();
  await expect(page.locator('.uviews .views__tab')).toHaveCount(4);
});

test('«Editar columnas» oculta una columna y se recuerda; «Exportar vista» descarga el CSV con las columnas visibles', async ({ page }) => {
  await open(page);
  await page.locator('[data-act="users-columns"]').click();
  await expect(page.locator('#ucols-form input[value="seat"]')).not.toBeChecked();
  await page.locator('#ucols-form input[value="seat"]').check();
  await page.locator('#s-modal button[form="ucols-form"]').click();
  expect(await headers(page)).toContain('Licencia');
  await page.reload();
  await expect(page.locator('.utable')).toBeVisible();
  expect(await headers(page)).toContain('Licencia');
  await page.locator('[data-act="users-columns"]').click();
  await page.locator('#ucols-form input[value="seat"]').uncheck();
  await page.locator('#s-modal button[form="ucols-form"]').click();
  expect(await headers(page)).not.toContain('Licencia');
  expect(await headers(page)).toContain('Correo');
  const dl = page.waitForEvent('download');
  await page.locator('[data-act="users-export-view"]').click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe('usuarios-vista.csv');
  const text = readFileSync(await file.path(), 'utf8').replace(/^﻿/, ''); // download() antepone el BOM para Excel
  expect(text.split('\n')[0]).toBe('"Nombre";"Correo";"Equipo predeterminado";"Equipos adicionales";"Acceso";"Último acceso";"Estado"');
  // «Filtros avanzados» abre el cuadro con los cinco filtros y aplica.
  await page.locator('[data-act="users-adv"]').click();
  await expect(page.locator('#uadv-form select')).toHaveCount(5);
  await page.locator('#uadv-form select[name="status"]').selectOption('Desactivado');
  await page.locator('#s-modal button[form="uadv-form"]').click();
  await expect(page.locator('.utable tbody')).toContainText('No hay usuarios');
  await page.locator('[data-act="users-clear"]').click();
  await expect(page.locator('.utable tbody tr').first()).toBeVisible();
});
