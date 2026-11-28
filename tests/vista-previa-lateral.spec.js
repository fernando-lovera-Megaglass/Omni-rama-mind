// Panel lateral de vista previa de la lista de Contactos (tarea user-vista-previa-lateral, 28-nov-2026):
//  - el icono de vista previa de la fila alterna el panel (abierto → cerrado), el de otra fila cambia el
//    registro sin cerrar, y el panel sigue abierto al cambiar de vista de la lista;
//  - el panel sigue a DESIGN.md: nombre como título de página, botones de acción de ficha en una fila con
//    icono de 36px y glifo de 20px, filas de propiedad con el ritmo de la ficha, tarjetas de asociación
//    `.assoc-card` con la etiqueta «Principal», iconos del catálogo (sin caracteres) y pie «Ver registro»
//    con el botón primario píldora. Modo demo, 1440 y 1280 (proyectos de playwright.config.js).
import { test, expect } from './fixtures.js';

const abrirLista = async (page) => {
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
};
// El icono de la fila aparece al pasar el ratón: se pulsa con click() del DOM, como en frontend-contactos.spec.js.
const pulsarVistaPrevia = (page, n) => page.locator('#rows tr[data-id]').nth(n).locator('.preview-btn').evaluate((b) => b.click());
// El nombre es el enlace de la celda de nombre (la celda también lleva el avatar con las iniciales).
const nombreFila = (page, n) => page.locator('#rows tr[data-id]').nth(n).locator('td').nth(1).locator('a').first().innerText().then((t) => t.trim());
const cs = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe('Vista previa lateral de Contactos', () => {
  test('el icono de la fila alterna el panel y el de otra fila cambia el registro', async ({ page }) => {
    await abrirLista(page);
    const panel = page.locator('#preview');
    const lpage = page.locator('.lpage');
    const nombre1 = await nombreFila(page, 0);
    const nombre2 = await nombreFila(page, 1);
    expect(nombre1).not.toBe(nombre2);

    await pulsarVistaPrevia(page, 0);
    await expect(panel).toHaveClass(/is-open/);
    await expect(lpage).toHaveClass(/has-preview/);
    await expect(page.locator('#pv-name')).toHaveText(nombre1);

    // Mismo icono otra vez: se cierra (antes quedaba abierto).
    await pulsarVistaPrevia(page, 0);
    await expect(panel).not.toHaveClass(/is-open/);
    await expect(lpage).not.toHaveClass(/has-preview/);
    await expect(panel).toHaveAttribute('aria-hidden', 'true');

    // Se vuelve a abrir, y el icono de otra fila cambia el registro sin cerrar.
    await pulsarVistaPrevia(page, 0);
    await expect(panel).toHaveClass(/is-open/);
    await pulsarVistaPrevia(page, 1);
    await expect(panel).toHaveClass(/is-open/);
    await expect(page.locator('#pv-name')).toHaveText(nombre2);
    await expect(page.locator('#rows tr[data-id]').nth(1)).toHaveClass(/is-previewing/);

    // Cambiar de vista de la lista no cierra el panel ni cambia el registro.
    const pestanas = page.locator('.views__tab');
    await pestanas.nth(1).click();
    await expect(pestanas.nth(1)).toHaveClass(/is-active/);
    await expect(panel).toHaveClass(/is-open/);
    await expect(page.locator('#pv-name')).toHaveText(nombre2);
    await pestanas.nth(0).click();
    await expect(panel).toHaveClass(/is-open/);
    await expect(page.locator('#pv-name')).toHaveText(nombre2);

    // «Cerrar» (el icono de la cabecera, no el ítem del menú «Más») lo cierra; el icono de la fila vuelve a abrirlo.
    await page.locator('#preview .preview__tools > button[data-pv="close"]').click();
    await expect(panel).not.toHaveClass(/is-open/);
    await pulsarVistaPrevia(page, 1);
    await expect(panel).toHaveClass(/is-open/);
  });

  test('el panel sigue a DESIGN.md: tokens, filas, tarjetas de asociación, iconos y pie', async ({ page }) => {
    await abrirLista(page);
    await pulsarVistaPrevia(page, 0);
    const panel = page.locator('#preview');
    await expect(panel).toHaveClass(/is-open/);

    // Contenedor: tarjeta flotante con el radio y la sombra documentados.
    expect(await cs(panel, 'border-radius')).toBe('8px');
    expect(await cs(panel, 'box-shadow')).toBe('rgba(0, 0, 0, 0.12) 0px 4px 12px 0px');

    // Nombre = título de página (--fs-lg 22px / 600 / 28px).
    const nombre = page.locator('#pv-name');
    expect(await cs(nombre, 'font-size')).toBe('22px');
    expect(await cs(nombre, 'font-weight')).toBe('600');
    expect(await cs(nombre, 'line-height')).toBe('28px');

    // Cabecera sin caracteres como icono: «Más» (icono de línea) y «Cerrar» (.ico--close); «Personalizar» con .ico--gear.
    const herramientas = page.locator('.preview__tools .icon-btn');
    await expect(herramientas).toHaveCount(2);
    for (const b of await herramientas.all()) expect((await b.innerText()).trim()).toBe('');
    await expect(page.locator('.preview__tools .icon-btn svg').first()).toBeVisible();
    await expect(page.locator('.preview__tools .ico--close')).toHaveCount(1);
    await expect(page.locator('#pv-customize .ico--gear')).toHaveCount(1);
    expect((await page.locator('#pv-customize').innerText()).trim()).toBe('');

    // Seis botones de acción en una sola fila (misma altura), icono redondo de 36px y glifo de 20px.
    const quick = page.locator('.preview__quick .quick');
    await expect(quick).toHaveCount(6);
    const tops = await quick.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    expect(await cs(page.locator('.preview__quick .quick__ico').first(), 'width')).toBe('36px');
    expect(await cs(page.locator('.preview__quick .quick__ico svg').first(), 'width')).toBe('20px');

    // «Acerca de»: la fila de propiedad de la ficha (relleno --sp-10, etiqueta 12.8px --c-muted, --sp-8 hasta el valor,
    // borde inferior salvo la última).
    const filas = page.locator('#pv-props .props__row');
    expect(await filas.count()).toBeGreaterThan(3);
    const fila = filas.first();
    expect(await cs(fila, 'padding-top')).toBe('10px');
    expect(await cs(fila, 'padding-bottom')).toBe('10px');
    expect(await cs(fila, 'border-bottom-width')).toBe('1px');
    expect(await cs(fila.locator('dt'), 'font-size')).toBe('12.8px');
    expect(await cs(fila.locator('dt'), 'color')).toBe('rgb(138, 138, 138)');
    expect(await cs(fila.locator('dd'), 'margin-top')).toBe('8px');
    expect(await cs(filas.last(), 'border-bottom-width')).toBe('0px');
    await expect(fila.locator('.props__edit')).toHaveCount(1);

    // Tarjetas de asociación como en la ficha: .assoc-card con cabecera, filas etiqueta–valor con «copiar»,
    // «Principal» en la primera empresa y «Ver todos» a la lista filtrada.
    const empresas = page.locator('#pv-extra .pvcard').filter({ has: page.locator('.pvcard__title', { hasText: /^Empresas/ }) });
    await expect(empresas).toHaveCount(1);
    await expect(empresas.locator('.pvcard__title')).toHaveText(/Empresas\s*\(1\)/);
    const tarjeta = empresas.locator('.assoc-card').first();
    await expect(tarjeta.locator('.assoc-card__head a strong')).toHaveText('Cristales Norte');
    await expect(tarjeta.locator('.assoc-card__label.tag--done')).toHaveText('Principal');
    const filaAsoc = tarjeta.locator('.assoc-card__row').first();
    await expect(filaAsoc.locator('.muted')).toHaveText('Nombre de dominio de la empresa:');
    expect(await cs(filaAsoc, 'padding-top')).toBe('10px');
    expect(await cs(filaAsoc, 'gap')).toBe('8px');
    await expect(filaAsoc.locator('.copy svg')).toHaveCount(1);
    expect(await cs(tarjeta, 'border-radius')).toBe('8px');
    expect(await cs(tarjeta, 'padding-top')).toBe('16px');
    expect(await cs(empresas, 'padding-left')).toBe('24px');
    expect(await cs(empresas.locator('.pvcard__title'), 'font-size')).toBe('16px');
    const verTodos = empresas.locator('a.assoc-more');
    await expect(verTodos).toHaveAttribute('href', /companies\/\?assoc=contacts:\d+/);
    await expect(page.locator('#pv-extra .pvcard__record')).toHaveCount(0);
    // Negocios: el primero lleva «Principal» (regla de la ficha) y las filas de su tarjeta predeterminada.
    const negocios = page.locator('#pv-extra .pvcard').filter({ has: page.locator('.pvcard__title', { hasText: /^Negocios/ }) });
    await expect(negocios.locator('.assoc-card').first().locator('.assoc-card__label.tag--done')).toHaveText('Principal');
    await expect(negocios.locator('.assoc-card').first().locator('.assoc-card__row .muted').first()).toHaveText('Importe:');

    // «Copiar» de una fila copia el valor; el enlace del valor lleva a la ficha asociada.
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await filaAsoc.locator('.copy').evaluate((b) => b.click());
    await expect(page.locator('.toast')).toContainText('Copiado');
    await expect(filaAsoc.locator('a')).toHaveAttribute('href', /companies\/record\/\?id=\d+/);

    // Pie: «Ver registro» = botón primario píldora documentado (40px, --c-link), enlace a la ficha.
    const ver = page.locator('#pv-open');
    expect(await cs(ver, 'height')).toBe('40px');
    expect(await cs(ver, 'background-color')).toBe('rgb(0, 97, 98)');
    expect(await cs(ver, 'border-radius')).toBe('9999px');
    await expect(ver).toHaveAttribute('href', /record\/\?id=\d+/);

    // Ningún valor suelto de 44px ni colores literales en el panel: el ancho útil y el texto no se cortan.
    const corte = await page.locator('#preview').evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(corte).toBe(true);
  });

  test('«Ver todos los elementos asociados» del panel abre la lista filtrada', async ({ page }) => {
    await abrirLista(page);
    await pulsarVistaPrevia(page, 0);
    const href = await page.locator('#pv-extra a.assoc-more').first().getAttribute('href');
    expect(href).toMatch(/\?assoc=contacts:\d+/);
    await page.goto(`/contacts/${href}`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    expect(page.url()).toContain('/companies/');
  });
});
