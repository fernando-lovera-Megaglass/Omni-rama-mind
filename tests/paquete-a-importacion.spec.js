// Paquete A — importación de datos (14 hallazgos de frontend aprobados por el usuario el 14-dic-2026): asistente de
// importación (zona de carga con tarjetas, mapeo que cabe con el selector de propiedad del sistema, concordancia de
// género y número), página de revisión propia (título, estado unificado, «Errores de la importación», tabla que cabe,
// estado vacío si no existe), monitor (cabeceras en español, filtros en una fila, chips cortos, alineación por
// columna, «Este año» natural) e Integración de datos (botón de Data Hub dentro de su tarjeta y con modal,
// «Más información» como enlace interno). Modo demo (reloj fijo 22-nov-2026), 1440 y 1280; sin errores en consola.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures.js';

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'fixtures', 'import');

// Importación avanzada de empresas-dominios.csv (12 filas, 1 columna con errores, 5 errores en el plan) hasta el mapeo.
const abrirEmpresas = async (page) => {
  await page.goto('/data/import/');
  await page.locator('input[name="flow"][value="advanced"]').check();
  await page.locator('#imp-object').selectOption('companies');
  await page.locator('#imp-file').setInputFiles(`${FIX}/empresas-dominios.csv`);
  await expect(page.locator('.imp__file')).toHaveCount(1);
  await page.locator('[data-act="next1"]').click();
  await expect(page.locator('.imp__summary')).toBeVisible();
};

test.describe('Paquete A — asistente de importación', () => {
  test('paso 1: los archivos cargados son tarjetas dentro de la zona (×, «Añadir otro archivo») y el área de pegar es monoespaciada', async ({ page }) => {
    await page.goto('/data/import/');
    await expect(page.locator('h1')).toHaveText('Importar contactos');
    const ta = page.locator('#imp-paste');
    expect(await ta.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/mono|Menlo/i);
    expect(await ta.evaluate((el) => getComputedStyle(el).whiteSpace)).toBe('pre');
    await page.locator('input[name="flow"][value="advanced"]').check();
    await page.locator('#imp-object').selectOption('companies');
    await page.locator('#imp-file').setInputFiles(`${FIX}/empresas-dominios.csv`);
    const card = page.locator('.imp__drop.is-filled .imp__file');
    await expect(card).toHaveCount(1);
    await expect(card.locator('.imp__file-name')).toHaveText('empresas-dominios.csv');
    await expect(card.locator('.imp__file-meta')).toHaveText('12 filas · 8 columnas');
    await expect(card.locator('.imp__file-ico svg')).toHaveCount(1);
    await expect(page.locator('.imp__ok')).toHaveCount(0); // ya no hay línea verde lejos de la zona
    await expect(page.locator('.imp__drop')).not.toContainText('Arrastra archivos');
    await expect(page.locator('[data-act="next1"]')).toBeEnabled();
    // «+ Añadir otro archivo» (importación avanzada): dos tarjetas, cada una con su objeto detectado
    await expect(page.locator('.imp__add')).toBeVisible();
    await page.locator('#imp-file-add').setInputFiles(`${FIX}/contactos-asociacion-empresa.csv`);
    await expect(page.locator('.imp__file')).toHaveCount(2);
    await expect(page.locator('.imp__file').nth(0).locator('.imp__file-meta')).toContainText('Empresas');
    await expect(page.locator('.imp__file').nth(1).locator('.imp__file-meta')).toContainText('Contactos');
    // × quita el segundo
    await page.locator('.imp__file').nth(1).locator('[data-act="remove-file"]').click();
    await expect(page.locator('.imp__file')).toHaveCount(1);
    await expect(page.locator('.imp__file-meta')).toHaveText('12 filas · 8 columnas');
    // × del último: la zona vuelve a estar vacía y «Siguiente» se desactiva
    await page.locator('[data-act="remove-file"]').click();
    await expect(page.locator('.imp__file')).toHaveCount(0);
    await expect(page.locator('.imp__drop')).toContainText('Arrastra archivos aquí o haz clic para elegirlos');
    await expect(page.locator('[data-act="next1"]')).toBeDisabled();
    // los datos pegados también son una tarjeta con ×
    await ta.fill(fs.readFileSync(`${FIX}/tareas-pegado.tsv`, 'utf8'));
    await page.locator('[data-act="use-paste"]').click();
    await expect(page.locator('.imp__file-name')).toHaveText('Datos pegados');
    await expect(page.locator('.imp__file-meta')).toHaveText('6 filas · 7 columnas');
    await page.locator('[data-act="remove-file"]').click();
    await expect(page.locator('.imp__file')).toHaveCount(0);
  });

  test('paso 2: la tabla de mapeo cabe sin scroll, el botón de errores se ve y el selector de propiedad tiene buscador, grupos, acciones y llave', async ({ page }) => {
    await abrirEmpresas(page);
    const geo = await page.evaluate(() => { const t = document.querySelector('.imp__map'); const c = t.closest('.imp__card'); return { table: t.scrollWidth, card: c.clientWidth, inside: t.getBoundingClientRect().right <= c.getBoundingClientRect().right }; });
    expect(geo.table).toBeLessThanOrEqual(geo.card);
    expect(geo.inside).toBe(true);
    const errbtn = page.locator('.imp__errbtn');
    await expect(errbtn).toHaveCount(1);
    await expect(errbtn).toHaveText('[1] error');
    await expect(errbtn).toBeInViewport();
    await errbtn.click();
    await expect(page.locator('.imp__panel')).toBeVisible();
    await page.locator('[data-act="panel-close"]').click();
    await expect(page.locator('.imp__panel')).toHaveCount(0);
    // vista previa recortada con puntos suspensivos y el valor completo en title
    const pv = page.locator('.imp__preview').first();
    await expect(pv).toHaveAttribute('title', /Cristales del Norte/);
    expect(await pv.evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis');
    // casilla compacta con la ayuda en tooltip
    const check = page.locator('.imp__check--tip').first();
    await expect(check.locator('input')).toHaveAttribute('aria-label', /solo si nunca tuvo valor/i);
    await expect(check.locator('.tip__text')).toBeHidden();
    await check.hover();
    await expect(check.locator('.tip__text')).toHaveText('Solo si nunca tuvo valor');
    await expect(check.locator('.tip__text')).toBeVisible();
    await page.mouse.move(5, 5);
    // selector de propiedad del sistema sobre el <select> (oculto como fuente de verdad)
    const row = page.locator('.imp__map tbody tr').first();
    await expect(row.locator('select[data-map]')).toHaveClass(/psel__native/);
    const btn = row.locator('.psel__btn');
    await expect(btn).toContainText('Nombre de la empresa');
    expect(await btn.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(240);
    await btn.click();
    const panel = row.locator('.psel__panel');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.psel__search input')).toBeFocused();
    await expect(panel.locator('.psel__cat').first()).toBeVisible();
    await expect(panel.locator('.psel__act')).toHaveText(['No importar columna', '+ Crear nueva propiedad…']);
    await panel.locator('.psel__search input').fill('dominio');
    const opts = panel.locator('.psel__opt');
    await expect(opts.first()).toContainText('Nombre de dominio de la empresa');
    await expect(opts.first().locator('.psel__key svg')).toHaveCount(1); // identificador único: la llave del catálogo
    await expect(panel.locator('.psel__act')).toHaveCount(2); // las acciones no se filtran
    // «No importar columna»: la fila queda sin importar y el resumen lo cuenta
    await panel.locator('.psel__act[data-action="skip"]').click();
    await expect(row).toHaveClass(/is-skipped/);
    await expect(row.locator('.psel__btn')).toContainText('No importar columna');
    await expect(page.locator('.imp__summary')).toContainText('7 de 8 columnas asignadas · 1 sin importar');
    // volver a asignar buscando
    await row.locator('.psel__btn').click();
    await row.locator('.psel__search input').fill('nombre de la empresa');
    await row.locator('.psel__opt').first().click();
    await expect(row).not.toHaveClass(/is-skipped/);
    await expect(page.locator('.imp__summary')).toContainText('8 de 8 columnas asignadas');
    // «+ Crear nueva propiedad…» abre el formulario en línea
    await row.locator('.psel__btn').click();
    await row.locator('.psel__act[data-action="new"]').click();
    await expect(page.locator('.imp__newprop')).toBeVisible();
    await page.locator('[data-act="np-cancel"]').click();
    await expect(page.locator('.imp__newprop')).toHaveCount(0);
    // la llave también en el trigger de la columna del identificador y en el texto de ayuda; ningún emoji
    await expect(page.locator('.imp__map .psel__btn .psel__key svg')).toHaveCount(1); // «Nombre de dominio de la empresa»
    await expect(page.locator('.imp__card > p.muted .imp__key svg').first()).toBeVisible();
    expect(await page.locator('#imp-root').innerText()).not.toContain('🔑');
  });

  test('paso 3: género y número concuerdan (empresas, tareas) y la vista previa del resultado pluraliza', async ({ page }) => {
    await abrirEmpresas(page);
    await page.locator('[data-act="next2"]').click();
    const dups = page.locator('.imp__dups');
    await expect(dups.locator('> p')).toContainText('Comprobado contra las 36 empresas de la cuenta');
    await expect(dups.locator('> p')).toContainText('identifica a la empresa');
    await expect(dups.locator('.imp__dupstat').nth(2)).toHaveText(/8 empresas nuevas sin coincidencia/);
    await expect(dups.locator('fieldset > span').first()).toHaveText('Qué hacer con las empresas que ya existen (modo de importación)');
    const smalls = await dups.locator('input[name="mode"]').evaluateAll((els) => els.map((e) => e.closest('label').querySelector('small').textContent));
    expect(smalls).toEqual([
      '0 filas duplicadas actualizan a la empresa existente con los valores del archivo; las demás crean empresas nuevas.',
      '0 filas duplicadas no se importan (CREATE_ONLY_IMPORT); solo se crean las 8 empresas nuevas.',
      'Solo se actualizan las 0 empresas existentes; 8 filas nuevas no se importan (UPDATE_ONLY_IMPORT).',
    ]);
    await expect(page.locator('.imp__plan')).toHaveText('Vista previa del resultado: 12 filas · 8 registros nuevos · 0 actualizaciones · 4 filas no se importarán · 5 errores');
    await expect(page.locator('#imp-unique').locator('xpath=..').locator('> span')).toContainText('Identificador único para buscar empresas existentes');
    expect(await page.locator('#imp-root').innerText()).not.toContain('🔑');
    // singular: una tarea nueva, una fila que no se importa y un error
    await page.goto('/data/import/');
    await page.locator('input[name="flow"][value="advanced"]').check();
    await page.locator('#imp-object').selectOption('tasks');
    await page.locator('#imp-paste').fill('Título\tFecha de vencimiento\nLlamar a Ana\t15/12/2026\nSin fecha\t');
    await page.locator('[data-act="use-paste"]').click();
    await expect(page.locator('.imp__file-name')).toHaveText('Datos pegados');
    await page.locator('[data-act="next1"]').click();
    await page.locator('[data-act="next2"]').click();
    await expect(page.locator('.imp__dupstat').nth(2)).toHaveText(/1 tarea nueva sin coincidencia/);
    await expect(page.locator('.imp__plan')).toContainText('2 filas · 1 registro nuevo · 0 actualizaciones · 1 fila no se importará · 1 error');
    await expect(page.locator('.imp__dups > p')).toContainText('identifica a la tarea');
  });
});

test.describe('Paquete A — revisión de una importación', () => {
  test('página propia: sin pasos, nombre como título, estado unificado con el monitor, «Errores de la importación» y tabla que cabe', async ({ page }) => {
    await abrirEmpresas(page);
    await page.locator('[data-act="next2"]').click();
    await page.locator('#imp-consent').check();
    await page.locator('[data-act="finish"]').click();
    await expect(page.locator('.dint__head .imp__state')).toHaveText('Completada', { timeout: 60000 });
    await expect(page.locator('.imp__steps')).toHaveCount(0);
    await expect(page.locator('.imp__flow')).toHaveCount(0);
    await expect(page.locator('.dint__head h1')).toHaveText('empresas-dominios.csv');
    await expect(page.locator('.dint__head .imp__back')).toHaveAttribute('href', '../');
    await expect(page.locator('.imp__review-meta')).toContainText('Empresas · 12 filas · Crear y actualizar');
    await expect(page.locator('h2').filter({ hasText: 'Errores de la importación' })).toHaveCount(1);
    await expect(page.locator('h2').filter({ hasText: /^Importar errores$/ })).toHaveCount(0);
    await expect(page.locator('.imp__stat span').nth(1)).toHaveText('Empresas nuevas');
    await expect(page.locator('.imp__stat span').nth(2)).toHaveText('Empresas actualizadas');
    await expect(page.locator('.imp__stats + p')).toContainText('actualiza una empresa no cuenta como nueva');
    const geo = await page.evaluate(() => {
      const t = document.querySelector('.imp__errors'); const c = t.closest('.imp__card');
      return { inside: t.getBoundingClientRect().right <= c.getBoundingClientRect().right, cut: [...t.querySelectorAll('tbody td')].some((td) => td.scrollWidth > td.clientWidth + 1), codes: [...t.querySelectorAll('td code')].map((x) => x.textContent) };
    });
    expect(geo.inside).toBe(true);
    expect(geo.cut).toBe(false);
    expect(geo.codes).toContain('DUPLICATE_UNIQUE_PROPERTY_VALUE');
    await expect(page.locator('.imp__errors tbody tr td:last-child').first()).toHaveText('Fila no importada.');
    // las descargas siguen respondiendo
    await page.locator('[data-act="dl-errors"]').click();
    await expect(page.locator('.toast').last()).toContainText('Listado de errores descargado');
    await page.locator('[data-act="dl-rows"]').click();
    await expect(page.locator('.toast').last()).toContainText('Filas con errores descargadas');
    // el monitor usa el mismo término de estado
    await page.goto('/data/');
    const fila = page.locator('.dint__table tbody tr[data-id]').first();
    await expect(fila.locator('td[data-key="state"]')).toHaveText('Completada');
    await expect(fila.locator('td[data-key="errors"] a')).toHaveText('5');
  });

  test('una importación inexistente muestra el estado vacío del sistema, sin los pasos del asistente', async ({ page }) => {
    await page.goto('/data/import/?id=1');
    await expect(page.locator('.estate .estate__title')).toHaveText('Importación no encontrada');
    await expect(page.locator('.imp__steps')).toHaveCount(0);
    await expect(page.locator('.imp__flow')).toHaveCount(0);
    await expect(page.locator('.dint__head h1')).toHaveText('Importación');
    const back = page.locator('.estate .btn--primary');
    await expect(back).toHaveText('Volver a Integración de datos');
    await back.click();
    await expect(page).toHaveURL(/\/data\/$/);
  });
});

test.describe('Paquete A — Integración de datos', () => {
  const SEED = [
    { id: 1001, name: 'Contactos enero', object: 'contacts', system: 'file', source: 'csv', state: 'DONE', rows: 10, newRecords: 10, updated: 2, associations: 1, errors: 0, by: 'Fernando L.', when: '2026-01-15T10:00:00.000Z', updatedAt: '2026-01-15T10:05:00.000Z', finishedAt: '2026-01-15T10:05:00.000Z', mode: 'create_update', uniqueKey: 'email', options: {} },
    { id: 1002, name: 'Empresas diciembre', object: 'companies', system: 'file', source: 'xlsx', state: 'FAILED', rows: 4, newRecords: 0, updated: 0, associations: 0, errors: 1, by: 'Sofía R.', when: '2025-12-20T10:00:00.000Z', updatedAt: '2025-12-20T10:05:00.000Z', finishedAt: '2025-12-20T10:05:00.000Z', mode: 'create', uniqueKey: 'domain', options: {} },
  ];

  test('monitor: cabeceras en español, filtros en una sola fila con chips cortos, alineación por columna y «Este año» por año natural', async ({ page }) => {
    await page.addInitScript((rows) => { localStorage.setItem('crm:imports', JSON.stringify(rows)); }, SEED);
    await page.goto('/data/');
    await expect(page.locator('.dint__table tbody tr[data-id]')).toHaveCount(2);
    await expect(page.locator('.dint__table th')).toHaveText(['Nombre de la importación', 'Estado de la importación', 'Registros nuevos', 'Registros actualizados', 'Asociaciones nuevas', 'Errores', 'Creado por ID de usuario', 'Fecha y hora de creación del objeto', 'Acciones']);
    await expect(page.locator('.dint__chips .qchip')).toHaveText(['Sistema', 'Fuente', 'Creado por', 'Fecha de creación']);
    // una sola fila de controles: chips a la izquierda, buscador y «Editar columnas» a la derecha
    const geo = await page.evaluate(() => {
      const r = (el) => el.getBoundingClientRect();
      const els = [...document.querySelectorAll('.dint__chips .qchip'), document.querySelector('.dint__search'), document.querySelector('[data-act="columns"]')];
      const mids = els.map((el) => r(el).top + r(el).height / 2);
      return { spread: Math.max(...mids) - Math.min(...mids), chipLeft: r(document.querySelector('.dint__chips .qchip')).left, searchLeft: r(document.querySelector('.dint__search')).left, editRight: r(document.querySelector('[data-act="columns"]')).right, boxRight: r(document.querySelector('.dint__filters')).right };
    });
    expect(geo.spread).toBeLessThanOrEqual(4);
    expect(geo.searchLeft).toBeGreaterThan(geo.chipLeft + 300);
    expect(Math.abs(geo.boxRight - geo.editRight)).toBeLessThanOrEqual(1);
    // el estado con el mismo término que la revisión (stateLabel de import-engine)
    await expect(page.locator('td[data-key="state"]')).toHaveText(['Completada', 'Fallida']);
    // alineación por clave: sin la columna de estado, las numéricas siguen a la derecha y «Creado por» a la izquierda
    await page.locator('[data-act="columns"]').click();
    await expect(page.locator('#dint-modal .dint__col').filter({ hasText: 'Estado de la importación' })).toHaveCount(1);
    await page.locator('#dint-modal [data-col="state"]').uncheck();
    await page.locator('#cols-apply').click();
    const align = await page.evaluate(() => {
      const tr = document.querySelector('.dint__table tbody tr[data-id]');
      const a = (k) => getComputedStyle(tr.querySelector(`td[data-key="${k}"]`)).textAlign;
      return { name: a('name'), newRecords: a('newRecords'), updated: a('updated'), associations: a('associations'), errors: a('errors'), by: a('by'), when: a('when') };
    });
    expect(align).toEqual({ name: 'left', newRecords: 'right', updated: 'right', associations: 'right', errors: 'right', by: 'left', when: 'left' });
    // «Este año» = año natural (2026): la de enero sí, la de diciembre de 2025 no
    await page.locator('.qchip[data-chip="date"]').click();
    await page.locator('.menu.is-open [data-filter="date"][data-value="year"]').click();
    await expect(page.locator('.dint__table tbody tr[data-id]')).toHaveCount(1);
    await expect(page.locator('.dint__table tbody tr[data-id] td[data-key="name"]')).toHaveText('Contactos enero');
    await expect(page.locator('.qchip[data-chip="date"]')).toHaveText(/Fecha de creación: Este año/);
  });

  test('tarjetas: el botón de Data Hub cabe en su tarjeta y abre el modal informativo; «Más información» es un enlace interno sin icono externo', async ({ page }) => {
    await page.goto('/data/');
    const geo = await page.evaluate(() => {
      const b = document.querySelector('.dint__cards [data-act="datahub"]'); const c = b.closest('.dint__card');
      const br = b.getBoundingClientRect(); const cr = c.getBoundingClientRect();
      return { inside: br.right <= cr.right - 1 && br.left >= cr.left + 1, h: Math.round(br.height) };
    });
    expect(geo.inside).toBe(true);
    expect(geo.h).toBeGreaterThanOrEqual(36);
    await page.locator('.dint__cards [data-act="datahub"]').click();
    const modal = page.locator('#datahub-modal');
    await expect(modal).toHaveClass(/is-open/);
    await expect(modal.locator('h3')).toHaveText('Data Hub');
    await expect(modal.locator('.dint__hublist li')).toHaveCount(3);
    await expect(modal.locator('.bmodal__foot .btn--primary')).toHaveText('Entendido');
    await modal.locator('.bmodal__foot .btn--primary').click();
    await expect(modal).not.toHaveClass(/is-open/);
    // el mismo botón de la pestaña Data Studio abre el mismo modal; Esc lo cierra
    await page.locator('[data-tab="studio"]').click();
    await page.locator('#dint-pane [data-act="datahub"]').click();
    await expect(modal).toHaveClass(/is-open/);
    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveClass(/is-open/);
    // «Más información» de «Transfiere tus datos»: botón enlace interno, sin ↗, abre el asistente de transferencia
    const info = page.locator('[data-act="transfer-info"]');
    await expect(info).toHaveClass(/link-btn/);
    expect(await info.evaluate((el) => el.tagName)).toBe('BUTTON');
    await expect(info.locator('.ext')).toHaveCount(0);
    await expect(info).toHaveText('Más información');
    await info.click();
    await expect(page).toHaveURL(/import\/\?transfer=1$/);
    await expect(page.locator('h1')).toHaveText('Transferencia inteligente');
  });
});

// Ajuste del usuario (15-dic-2026, ronda user-datahub-amplio): la página de Integración de datos aprovecha el ancho como
// las demás (sin columna centrada de 1000px) y las píldoras de las 4 tarjetas son el mismo botón del sistema.
test.describe('Integración de datos amplia y píldoras uniformes', () => {
  const geo = (page) => page.evaluate(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom), right: Math.round(b.right) }; };
    const main = r(document.querySelector('main'));
    const body = document.querySelector('.dint__body'); const bs = getComputedStyle(body); const br = r(body);
    const cards = [...document.querySelectorAll('.dint__cards .dint__card')];
    const btns = cards.map((c) => c.querySelector('.btn'));
    // líneas que ocupa el texto del botón (su primer nodo de texto; el candado es un span aparte)
    const lines = (b) => { const rg = document.createRange(); rg.selectNodeContents(b.firstChild); return rg.getClientRects().length; };
    const content = { left: br.x + parseFloat(bs.paddingLeft), right: br.right - parseFloat(bs.paddingRight) };
    return {
      mainW: main.w, bodyW: br.w, bodyMax: bs.maxWidth, pad: [bs.paddingLeft, bs.paddingRight], bodyFlush: br.x === main.x && br.right === main.right,
      cards: cards.map(r), cardsW: r(document.querySelector('.dint__cards')).w, content,
      buttons: btns.map((b) => ({ text: b.textContent.replace(/\s+/g, ' ').trim(), primary: b.classList.contains('btn--primary'), pill: b.classList.contains('btn--pill') || b.classList.contains('btn--pillx'), ...r(b), lines: lines(b), nowrap: getComputedStyle(b).whiteSpace, inside: r(b).right <= r(b.closest('.dint__card')).right - 1 })),
      notice: document.querySelector('.dint__notice') ? r(document.querySelector('.dint__notice')) : null,
      monitor: r(document.querySelector('.dint__monitor')),
      emptyBtn: (() => { const b = document.querySelector('.dint__empty .estate .btn'); return b ? { cls: b.className, h: r(b).h } : null; })(),
    };
  });

  test('el contenido ocupa el ancho de la página, con el margen de las demás, y las 4 píldoras son iguales y van en una línea', async ({ page }) => {
    await page.goto('/data/?from=companies');
    await page.locator('.dint__notice').waitFor();
    const g = await geo(page);
    // contenedor fluido con el margen lateral del sistema (.content: --sp-32)
    expect(g.bodyMax).toBe('none');
    expect(g.bodyFlush).toBe(true);
    expect(g.pad).toEqual(['32px', '32px']);
    expect(g.bodyW).toBe(g.mainW);
    // aviso, tarjetas y monitor a todo el ancho del contenido
    expect(g.notice.x).toBe(g.content.left); expect(g.notice.right).toBe(g.content.right);
    expect(g.cardsW).toBe(g.content.right - g.content.left);
    expect(g.monitor.x).toBe(g.content.left); expect(g.monitor.right).toBe(g.content.right);
    // 4 tarjetas en una fila, del mismo ancho y alto, separadas 24px
    expect(g.cards.length).toBe(4);
    expect(new Set(g.cards.map((c) => c.y)).size).toBe(1);
    expect(new Set(g.cards.map((c) => c.w)).size).toBe(1);
    expect(new Set(g.cards.map((c) => c.h)).size).toBe(1);
    expect(g.cards[1].x - g.cards[0].right).toBe(24);
    expect(g.cards[0].w).toBeGreaterThanOrEqual(260);
    // píldoras: mismo componente de 40px, una sola línea, dentro de la tarjeta y alineadas al pie
    expect(g.buttons.map((b) => b.text)).toEqual(['Importar datos', 'Conectar una aplicación', 'Transferir datos', 'Conocer Data Hub 🔒']);
    for (const b of g.buttons) {
      expect(b.h, b.text).toBe(40);
      expect(b.lines, b.text).toBe(1); // el texto en una sola línea
      expect(b.nowrap, b.text).toBe('nowrap');
      expect(b.pill, b.text).toBe(true);
      expect(b.inside, b.text).toBe(true);
    }
    expect(g.buttons.map((b) => b.primary)).toEqual([true, false, false, false]); // primario solo el principal
    expect(new Set(g.buttons.map((b) => b.bottom)).size).toBe(1);
    expect(new Set(g.buttons.map((b) => b.x - g.cards[g.buttons.indexOf(b)].x)).size).toBe(1);
    // el botón del estado vacío del monitor: la misma píldora primaria
    expect(g.emptyBtn).toMatchObject({ h: 40 });
    expect(g.emptyBtn.cls).toMatch(/btn--primary/);
    expect(g.emptyBtn.cls).toMatch(/btn--pillx/);
    // los botones siguen haciendo lo suyo
    await page.locator('.dint__cards [data-act="datahub"]').click();
    await expect(page.locator('#datahub-modal')).toHaveClass(/is-open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('.dint__cards .btn--primary')).toHaveAttribute('href', /import\/\?object=companies$/);
  });
});
