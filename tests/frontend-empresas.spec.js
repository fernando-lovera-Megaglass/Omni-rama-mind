// Frontend de Empresas: homogeneización del módulo al DESIGN.md (tarea user-empresas-frontend-design, aprobada por el
// usuario 2-dic-2026: «empieza las empresas corrigiendo todo el frontend, ponlo todo de acuerdo al design.md»).
//
// Comprueba en la lista (/companies/) y la ficha (/companies/record/?id=1), a 1440px y 1280px:
//   1) ningún carácter ✎ ⧉ ↻ ⚙ como icono: lápiz «edit», copiar «copy», regenerar «refresh» y engranaje «.ico--gear»;
//   2) botones de icono 40 redondo / 32 / 22 e iconos 16 / 15 / 13 con opacidad .85 (DESIGN.md §2, §3, §5);
//   3) cada botón que cambia de glifo sigue haciendo lo mismo (clases, data-act y aria-label conservados);
//   4) cuadrícula de la ficha (laterales 340 a ≥1440, centro ≥ 560, separación 16), filas de asociación de 40px con
//      un valor de una línea y el copiar junto al valor, cronología presente; pie de lista con iconos del catálogo.
// Sin errores en consola (fixture).
import { test, expect } from './fixtures.js';

const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: Math.round(r.width), h: Math.round(r.height), opacity: Number(cs.opacity) }; });
const GLYPHS = ['✎', '⧉', '↻', '⚙'];
// caracteres usados como icono dentro de botones (texto directo del botón)
const glyphButtons = (page) => page.evaluate((glyphs) => [...document.querySelectorAll('button')].filter((b) => glyphs.some((g) => [...b.childNodes].some((n) => n.nodeType === 3 && n.textContent.includes(g)) || [...b.children].some((c) => c.children.length === 0 && glyphs.some((x) => c.textContent.includes(x))))).map((b) => b.outerHTML.slice(0, 80)), GLYPHS);

test.describe('Empresas — homogeneización (lista)', () => {
  test('lápices, iconos y pie de la lista', async ({ page }) => {
    await page.goto('/companies/');
    await expect(page.locator('.table tbody tr').first()).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-type', 'companies');

    // 1) Ningún ✎ ⧉ ↻ ⚙ queda como icono de botón.
    expect(await glyphButtons(page)).toEqual([]);

    // 2) «Ver configuración»: redondo de 40 con el engranaje a 16px y .85; «Editar filtros rápidos»: 32 con «edit» a 15px.
    expect(await box(page.locator('#vsettings-btn'))).toMatchObject({ w: 40, h: 40 });
    expect(await box(page.locator('#vsettings-btn .ico--gear'))).toMatchObject({ w: 16, h: 16, opacity: 0.85 });
    const quick = page.locator('[data-action="edit-quick"]');
    expect(await box(quick)).toMatchObject({ w: 32, h: 32 });
    expect(await box(quick.locator('svg'))).toMatchObject({ w: 15, h: 15, opacity: 0.85 });
    expect(await box(page.locator('[data-action="advanced"].icon-btn'))).toMatchObject({ w: 32, h: 32 });
    expect((await box(page.locator('.views__tab .ico--grid').first())).opacity).toBe(0.85);
    expect(await box(page.locator('.table tbody .cell-link .ico--ext').first())).toMatchObject({ w: 13, h: 13, opacity: 0.85 });

    // 1) Lápiz de celda: icono «edit» a 13px, visible al pasar el ratón.
    const cell = page.locator('.table tbody tr:first-child td.cell--editable:has(.cell__pen)').first();
    expect(await box(cell.locator('.cell__pen svg'))).toMatchObject({ w: 13, h: 13 });
    expect((await box(cell.locator('.cell__pen'))).opacity).toBe(0);
    await cell.hover();
    await expect.poll(async () => (await box(cell.locator('.cell__pen'))).opacity).toBe(1);

    // Menú de columna: iconos del sistema a 16px y .85.
    await page.locator('.th__more').first().evaluate((b) => b.click());
    const thIco = page.locator('.thmenu .menu__item .ico').first();
    await expect(thIco).toBeVisible();
    expect(await box(thIco)).toMatchObject({ w: 16, h: 16, opacity: 0.85 });
    await page.keyboard.press('Escape');

    // 3) Barra masiva: «Editar» lleva el icono «edit» a 16px, mide 32 y sigue abriendo la edición en lote.
    await page.locator('.row-check').nth(0).check();
    await page.locator('.row-check').nth(1).check();
    const bulkEdit = page.locator('.bulk__btn[data-action="bulk-edit"]');
    await expect(bulkEdit).toBeVisible();
    expect((await box(bulkEdit)).h).toBe(32);
    expect(await box(bulkEdit.locator('.bulk__ico svg'))).toMatchObject({ w: 16, h: 16 });
    await bulkEdit.click();
    await expect(page.locator('#bulk-form')).toBeVisible();
    await page.locator('.bmodal.is-open button[data-bm="close"]').last().click();
    await expect(page.locator('#bulk-form')).toBeHidden();
    await page.locator('[data-action="bulk-clear"]').click();

    // 3) Vista previa: los lápices de «Acerca de» llevan el icono a 13px y abren el editor en línea.
    await page.locator('.preview-btn').first().evaluate((b) => b.click());
    await expect(page.locator('#pv-props .props__row').first()).toBeVisible();
    const pvPen = page.locator('#pv-props .props__edit').first();
    expect(await box(pvPen.locator('svg'))).toMatchObject({ w: 13, h: 13 });
    await pvPen.evaluate((b) => b.click());
    await expect(page.locator('#pv-props form.props__form')).toBeVisible();
    await page.locator('button.icon-btn[data-pv="close"]').click();

    // 4) Pie de lista: los cuatro botones con iconos del catálogo (DESIGN.md §2 «Pie de lista»).
    const foot = page.locator('.listfoot__right button');
    await expect(foot).toHaveCount(4);
    for (let i = 0; i < 4; i += 1) await expect(foot.nth(i).locator('svg')).toHaveCount(1);
  });

  test('«Editar filtros rápidos» lleva a Ajustes', async ({ page }) => {
    await page.goto('/companies/');
    await expect(page.locator('.table tbody tr').first()).toBeVisible();
    await page.locator('[data-action="edit-quick"]').click();
    await expect(page).toHaveURL(/settings\/#obj-companies:index/);
  });
});

test.describe('Empresas — homogeneización (ficha)', () => {
  test('cuadrícula, iconos del catálogo y botones de la ficha', async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/companies/record/?id=1');
    await expect(page.locator('h1#rec-name')).toBeVisible();
    await expect(page.locator('#rec-props .props__row').first()).toBeVisible();
    const w = page.viewportSize().width;

    // 1) Ningún ✎ ⧉ ↻ ⚙ queda como icono de botón.
    expect(await glyphButtons(page)).toEqual([]);

    // 4) Cuadrícula: laterales de 340 a ≥1440 (300 y riel de 44 por debajo, documentado), centro ≥ 560, separación 16.
    const grid = await page.locator('.record__left').evaluate((el) => { const g = el.parentElement; const cs = getComputedStyle(g); return { cols: cs.gridTemplateColumns.split(' ').map((v) => Math.round(parseFloat(v))), gap: cs.columnGap || cs.gap }; });
    expect(grid.gap).toBe('16px');
    expect(grid.cols[1]).toBeGreaterThanOrEqual(560);
    if (w >= 1440) expect([grid.cols[0], grid.cols[2]]).toEqual([340, 340]); else expect(grid.cols[0]).toBe(300);
    await expect(page.locator('.tl').first()).toBeVisible(); // cronología de actividades

    // 2) Botones compactos de la ficha: 32px. «Personalizar la tarjeta»: 32×32 con el engranaje a 15px; abre su editor.
    expect((await box(page.locator('.record__actions > .btn--sm'))).h).toBe(32);
    const gear = page.locator('.card__head--about .icon-btn--round');
    expect(await box(gear)).toMatchObject({ w: 32, h: 32 });
    expect(await box(gear.locator('.ico--gear'))).toMatchObject({ w: 15, h: 15, opacity: 0.85 });
    await gear.click();
    await expect(page.locator('#card-search')).toBeVisible();
    await page.locator('[data-close]:visible').first().click();
    await expect(page.locator('#card-search')).toBeHidden();

    // 1) + 3) Lápiz del título: «edit» a 15px; sigue pidiendo el nombre nuevo.
    const title = page.locator('h1#rec-name .pencil');
    expect(await box(title.locator('svg'))).toMatchObject({ w: 15, h: 15, opacity: 0.85 });
    await title.click(); // abre el formulario en línea del nombre (Paquete B, 14-dic-2026: ya no es window.prompt)
    await expect(page.locator('h1#rec-name form.rename input').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('h1#rec-name form.rename')).toHaveCount(0);
    expect(await box(page.locator('#rec-props .props__edit').first().locator('svg'))).toMatchObject({ w: 13, h: 13, opacity: 0.85 });

    // 1) + 3) Copiar de la cabecera (web y teléfono): icono «copy» a 13px; aria-label y data-copy conservados; copia y avisa.
    const mailCopy = page.locator('#rec-mail .copy');
    await expect(mailCopy).toHaveAttribute('aria-label', /^Copiar /);
    expect(await box(mailCopy.locator('svg'))).toMatchObject({ w: 13, h: 13, opacity: 0.85 });
    expect(await box(page.locator('#rec-phone .copy svg'))).toMatchObject({ w: 13, h: 13, opacity: 0.85 });
    await mailCopy.click();
    await expect(page.locator('.toast, .toasts').filter({ hasText: 'Copiado' }).first()).toBeVisible();

    // 1) + 4) Tarjeta de asociación: fila de 40px con un valor de una línea; el copiar va junto al valor, nunca solo.
    const rightVisible = w >= 1440 || (await page.locator('.record__right .assoc-card__row').first().isVisible());
    if (!rightVisible) await page.locator('.record__right .record__colbar button, .record__right button').first().click().catch(() => {});
    const rows = page.locator('.record__right .assoc-card__row:has(.copy)');
    await expect(rows.first()).toBeVisible();
    const n = Math.min(await rows.count(), 6);
    for (let i = 0; i < n; i += 1) {
      const row = rows.nth(i);
      const value = row.locator('.assoc-card__value');
      await expect(value).toHaveCount(1);
      expect(await box(row.locator('.copy svg'))).toMatchObject({ w: 13, h: 13, opacity: 0.85 });
      const a = await row.locator('.assoc-card__value > :is(a, .assoc-card__val)').boundingBox();
      const c = await row.locator('.copy').boundingBox();
      expect(c.y + c.height / 2, 'el copiar queda en la línea del valor').toBeGreaterThanOrEqual(a.y);
      expect(c.y + c.height / 2).toBeLessThanOrEqual(a.y + a.height);
      const h = (await box(row)).h;
      const oneLine = c.y >= (await row.locator('.muted').boundingBox()).y - 2 && Math.round(a.height) <= 22 && h <= 44;
      if (oneLine) expect(h, 'fila de 40px con un valor de una línea').toBe(40);
      else expect(h, 'dos líneas (etiqueta / valor + copiar): 20 + 8 + 20 + 2×10').toBe(68);
    }
    expect(await rows.evaluateAll((els) => els.some((el) => Math.round(el.getBoundingClientRect().height) === 40)), 'al menos una fila de una línea mide 40px').toBe(true);

    // 1) + 2) + 3) Resumen: «Regenerar» 22×22 con «refresh» a 13px y sigue regenerando; «Configurar» 32 con el engranaje a 16px.
    const regen = page.locator('#ai-summary .icon-btn--xs[data-act="summarize"]');
    await regen.scrollIntoViewIfNeeded();
    expect(await box(regen)).toMatchObject({ w: 22, h: 22 });
    expect(await box(regen.locator('svg'))).toMatchObject({ w: 13, h: 13, opacity: 0.85 });
    await regen.click();
    await expect(page.locator('.toast, .toasts').filter({ hasText: 'Resumen actualizado' }).first()).toBeVisible();
    const configure = page.locator('.card__tools [data-act="customize"]');
    await expect(configure).toHaveAttribute('aria-label', 'Configurar');
    expect(await box(configure)).toMatchObject({ w: 32, h: 32 });
    expect(await box(configure.locator('.ico--gear'))).toMatchObject({ w: 16, h: 16, opacity: 0.85 });

    // 1) + 3) «Personalizar» de las pestañas: engranaje a 16px + texto; sigue llevando a las vistas de registro.
    const custom = page.locator('.rtabs__custom');
    await expect(custom).toContainText('Personalizar');
    expect(await box(custom.locator('.ico--gear'))).toMatchObject({ w: 16, h: 16, opacity: 0.85 });
    await custom.click();
    await expect(page).toHaveURL(/settings\/#obj-companies:record/);
  });
});
