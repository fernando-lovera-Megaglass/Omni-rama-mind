// Calendario del sistema (tarea user-calendario-propio, pedido del usuario 14-dic-2026, y ajustes user-calendario-ajustes
// del 15-dic-2026; DESIGN.md §2 «Selector de fecha»): en todos los puntos donde se elige una fecha el campo nativo queda
// oculto como fuente de verdad y delante van el texto con la fecha en el formato del sistema y el botón que abre el
// calendario propio: cabecera ‹ mes de año › con el mes y el año clicables (vistas de meses y de años), días lu–do, mes
// anterior / siguiente atenuados, día elegido con --c-link, hoy distinguible, «Hoy» y «Borrar»; anclado bajo el campo
// (sigue el scroll), teclado, fecha escrita sincronizada; la variante con hora conserva su hora. En las celdas de fecha
// de las listas el calendario se abre directamente bajo la celda, sin cuadro ni campo, y guarda al elegir.
// Modo demo (reloj fijo 22-nov-2026 09:00, fixtures), 1440 y 1280, tema claro y oscuro; sin errores en consola.
import { test, expect } from './fixtures.js';

const LINK = 'rgb(0, 97, 98)'; // --c-link (claro)
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; });
const popInfo = (page) => page.evaluate(() => {
  const pop = document.querySelector('.dpick__pop');
  const q = (s) => [...pop.querySelectorAll(s)].map((e) => e.textContent.trim());
  return {
    title: pop.querySelector('.dpick__title').textContent.replace(/\s+/g, ' ').trim(),
    titleButtons: q('.dpick__title .dpick__tbtn'),
    weekdays: q('.dpick__wd'),
    days: pop.querySelectorAll('.dpick__day').length,
    out: pop.querySelectorAll('.dpick__day.is-out').length,
    selected: pop.querySelector('.dpick__day.is-selected')?.dataset.date || null,
    today: pop.querySelector('.dpick__day.is-today')?.dataset.date || null,
    focus: pop.querySelector('.dpick__day.is-focus')?.dataset.date || null,
    months: q('.dpick__month'),
    monthSelected: pop.querySelector('.dpick__month.is-selected')?.dataset.month ?? null,
    monthToday: pop.querySelector('.dpick__month.is-today')?.dataset.month ?? null,
    monthFocus: pop.querySelector('.dpick__month.is-focus')?.dataset.month ?? null,
    years: q('.dpick__year'),
    yearSelected: pop.querySelector('.dpick__year.is-selected')?.dataset.year ?? null,
    yearToday: pop.querySelector('.dpick__year.is-today')?.dataset.year ?? null,
    yearFocus: pop.querySelector('.dpick__year.is-focus')?.dataset.year ?? null,
    nav: [...pop.querySelectorAll('.dpick__nav')].map((b) => b.getAttribute('aria-label')),
    foot: q('.dpick__foot button'),
    time: pop.querySelector('.dpick__time input')?.value ?? null,
    width: Math.round(pop.getBoundingClientRect().width),
  };
});
// Columnas × filas de una cuadrícula de botones (por sus posiciones).
const gridShape = (pop, sel) => pop.locator(sel).evaluateAll((els) => ({ cols: new Set(els.map((e) => Math.round(e.getBoundingClientRect().left))).size, rows: new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size }));
// El calendario queda bajo su ancla (4px) o, si no cabe debajo, encima de ella; alineado a su borde izquierdo.
const anchoredTo = async (pop, anchor) => {
  const p = await rect(pop); const a = await rect(anchor);
  const vw = await pop.evaluate(() => window.innerWidth);
  const expectedLeft = Math.max(8, Math.min(a.x, vw - p.w - 8)); // alineado al ancla o, si no cabe, al borde de la ventana
  return { ok: p.y === a.bottom + 4 || p.bottom === a.y - 4, left: p.x === expectedLeft, w: p.w };
};

test.describe('Calendario del sistema', () => {
  test('celda de fecha de la lista: el calendario se abre directo bajo la celda y guarda al elegir, con Hoy, Borrar, Esc y clic fuera', async ({ page }) => {
    // La lista pagina de 25 (fase 2 de rendimiento, 29-dic-2026): con 150 negocios demo la fila reordenada
    // saldría de la página 1 y desaparecería del DOM. Página grande para seguir viéndola tras guardar;
    // la intención «al guardar cambia de sitio y se sigue por su id» se mantiene.
    await page.addInitScript(() => { const k = 'crm:deals:prefs'; const p = JSON.parse(localStorage.getItem(k) || '{}'); p.size = 200; localStorage.setItem(k, JSON.stringify(p)); });
    await page.goto('/deals/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    const id = await page.locator('#rows tr[data-id]').first().getAttribute('data-id');
    // la lista va ordenada por fecha de cierre: al guardar, la fila cambia de sitio, así que se sigue por su id
    const row = page.locator(`#rows tr[data-id="${id}"]`);
    const td = row.locator('td[data-key="closeDate"]');
    const before = (await td.innerText()).trim();
    const [d, mon, y] = before.split(' ');
    const m = MONTHS.indexOf(mon) + 1;
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    await td.click({ position: { x: 6, y: 24 } });
    const pop = page.locator('.dpick__pop');
    await expect(pop).toBeVisible();
    await expect(page.locator('#cellpop')).toBeHidden(); // sin cuadro «Editar Fecha de cierre» ni campo de texto
    await expect(td).toHaveClass(/is-editing/);
    expect(await anchoredTo(pop, td)).toMatchObject({ ok: true, left: true, w: 280 });
    await expect(pop).toBeFocused();
    let info = await popInfo(page);
    expect(info.title).toBe(`${LONG[m - 1]} de ${y}`);
    expect(info.titleButtons).toEqual([LONG[m - 1], y]);
    expect(info.weekdays).toEqual(['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do']);
    expect(info.days).toBe(42);
    expect(info.selected).toBe(iso);
    expect(info.foot).toEqual(['Hoy', 'Borrar']);
    const day = pop.locator('.dpick__day.is-selected');
    expect(await rect(day)).toMatchObject({ w: 32, h: 32 });
    await expect(day).toHaveCSS('background-color', LINK);
    // elegir el día 15: guarda y cierra
    await pop.locator(`.dpick__day[data-date="${iso.slice(0, 8)}15"]`).click();
    await expect(pop).toBeHidden();
    await expect(row.locator('td[data-key="closeDate"]')).toHaveText(`15 ${mon} ${y}`);
    await expect(page.locator('.toast')).toContainText('"Fecha de cierre" actualizado');
    // «Hoy» (reloj fijo de las pruebas: 22-nov-2026) guarda y cierra
    await td.click({ position: { x: 6, y: 24 } });
    await expect(pop).toBeVisible();
    await pop.locator('[data-act="today"]').click();
    await expect(pop).toBeHidden();
    await expect(row.locator('td[data-key="closeDate"]')).toHaveText('22 nov 2026');
    // el mismo día otra vez: cierra sin guardar
    await td.click({ position: { x: 6, y: 24 } });
    await expect(pop).toBeVisible();
    expect((await popInfo(page)).selected).toBe('2026-11-22');
    await pop.locator('.dpick__day[data-date="2026-11-22"]').click();
    await expect(pop).toBeHidden();
    await expect(row.locator('td[data-key="closeDate"]')).toHaveText('22 nov 2026');
    // teclado sobre el calendario: → y Enter eligen el día siguiente
    await td.click({ position: { x: 6, y: 24 } });
    await expect(pop).toBeVisible();
    await page.keyboard.press('ArrowRight');
    expect((await popInfo(page)).focus).toBe('2026-11-23');
    await page.keyboard.press('Enter');
    await expect(pop).toBeHidden();
    await expect(row.locator('td[data-key="closeDate"]')).toHaveText('23 nov 2026');
    // Esc: cierra sin cambios
    await td.click({ position: { x: 6, y: 24 } });
    await expect(pop).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pop).toBeHidden();
    await expect(td).not.toHaveClass(/is-editing/);
    await expect(row.locator('td[data-key="closeDate"]')).toHaveText('23 nov 2026');
    // clic fuera: cierra sin cambios
    await td.click({ position: { x: 6, y: 24 } });
    await expect(pop).toBeVisible();
    await page.locator('h1').first().click();
    await expect(pop).toBeHidden();
    await expect(row.locator('td[data-key="closeDate"]')).toHaveText('23 nov 2026');
    // «Borrar» vacía y guarda
    await td.click({ position: { x: 6, y: 24 } });
    await expect(pop).toBeVisible();
    await pop.locator('[data-act="clear"]').click();
    await expect(pop).toBeHidden();
    await expect(row.locator('td[data-key="closeDate"]')).not.toContainText('2026');
    // el calendario sigue a la celda al hacer scroll y se cierra si sale de la tabla
    await td.click({ position: { x: 6, y: 24 } });
    await expect(pop).toBeVisible();
    await page.mouse.wheel(0, 120);
    await expect.poll(async () => (await anchoredTo(pop, td)).ok).toBe(true);
    await page.mouse.wheel(0, 4000);
    await expect(pop).toBeHidden();
  });

  test('cabecera clicable: vistas de meses y de años, navegación, elección y teclado (panel «Crear negocio»)', async ({ page }) => {
    await page.goto('/deals/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.locator('[data-action="create"]').first().click();
    await expect(page.locator('#cd-form')).toBeVisible();
    const field = page.locator('#cd-form input[name="closeDate"]');
    const wrap = field.locator('xpath=..');
    await wrap.locator('.dpick__btn').click();
    const pop = page.locator('.dpick__pop');
    await expect(pop).toBeVisible();
    let info = await popInfo(page);
    expect(info.titleButtons).toEqual(['noviembre', '2026']); // sin valor: el mes de hoy
    // mes → vista de meses del año a la vista
    await pop.locator('.dpick__tbtn[data-mode="months"]').click();
    info = await popInfo(page);
    expect(info.months).toEqual(MONTHS);
    expect(info.titleButtons).toEqual(['2026']);
    expect(info.monthToday).toBe('10');
    expect(info.monthFocus).toBe('10');
    expect(info.nav).toEqual(['Año anterior', 'Año siguiente']);
    expect(info.width).toBe(280);
    expect(await rect(pop.locator('.dpick__month').first())).toMatchObject({ h: 36 });
    expect(await gridShape(pop, '.dpick__month')).toEqual({ cols: 3, rows: 4 });
    await pop.locator('.dpick__nav[data-dir="1"]').click();
    expect((await popInfo(page)).titleButtons).toEqual(['2027']);
    await pop.locator('.dpick__nav[data-dir="-1"]').click();
    // año (desde la vista de meses) → vista de años: 12 años desde año − 5
    await pop.locator('.dpick__tbtn[data-mode="years"]').click();
    info = await popInfo(page);
    expect(info.years).toEqual(Array.from({ length: 12 }, (_, i) => String(2021 + i)));
    expect(info.title).toBe('2021 – 2032');
    expect(info.yearToday).toBe('2026');
    expect(info.nav).toEqual(['Años anteriores', 'Años siguientes']);
    expect(await gridShape(pop, '.dpick__year')).toEqual({ cols: 3, rows: 4 });
    await pop.locator('.dpick__nav[data-dir="1"]').click();
    expect((await popInfo(page)).title).toBe('2033 – 2044');
    await pop.locator('.dpick__nav[data-dir="-1"]').click();
    // Esc vuelve a la vista anterior (meses), no cierra
    await page.keyboard.press('Escape');
    await expect(pop).toBeVisible();
    expect((await popInfo(page)).months).toEqual(MONTHS);
    await page.keyboard.press('Escape');
    await expect(pop).toBeVisible();
    expect((await popInfo(page)).days).toBe(42);
    // año desde la vista de días → elegir 2024 → días de noviembre de 2024
    await pop.locator('.dpick__tbtn[data-mode="years"]').click();
    await pop.locator('.dpick__year[data-year="2024"]').click();
    info = await popInfo(page);
    expect(info.days).toBe(42);
    expect(info.titleButtons).toEqual(['noviembre', '2024']);
    // mes → marzo → días de marzo de 2024
    await pop.locator('.dpick__tbtn[data-mode="months"]').click();
    await pop.locator('.dpick__month[data-month="2"]').click();
    info = await popInfo(page);
    expect(info.titleButtons).toEqual(['marzo', '2024']);
    // elegir un día: el campo recibe el ISO y el texto del sistema; el elegido se marca en las vistas de mes y año
    await pop.locator('.dpick__day[data-date="2024-03-14"]').click();
    await expect(pop).toBeHidden();
    await expect(field).toHaveValue('2024-03-14');
    await expect(wrap.locator('.dpick__input')).toHaveValue('14 mar 2024');
    await wrap.locator('.dpick__btn').click();
    await pop.locator('.dpick__tbtn[data-mode="months"]').click();
    info = await popInfo(page);
    expect(info.monthSelected).toBe('2');
    await expect(pop.locator('.dpick__month.is-selected')).toHaveCSS('background-color', LINK);
    await pop.locator('.dpick__tbtn[data-mode="years"]').click();
    info = await popInfo(page);
    expect(info.title).toBe('2019 – 2030');
    expect(info.yearSelected).toBe('2024');
    // teclado en la vista de años: → y Enter eligen 2025; en meses ↓ y Enter eligen junio
    await page.keyboard.press('ArrowRight');
    expect((await popInfo(page)).yearFocus).toBe('2025');
    await page.keyboard.press('Enter');
    info = await popInfo(page);
    expect(info.titleButtons).toEqual(['marzo', '2025']);
    await pop.locator('.dpick__tbtn[data-mode="months"]').click();
    await page.keyboard.press('ArrowDown');
    expect((await popInfo(page)).monthFocus).toBe('5');
    await page.keyboard.press('Enter');
    expect((await popInfo(page)).titleButtons).toEqual(['junio', '2025']);
    await page.keyboard.press('Escape');
    await expect(pop).toBeHidden();
  });

  test('campo de fecha: anclaje, navegación de meses, Hoy, Borrar, teclado y fecha escrita (panel «Crear negocio»)', async ({ page }) => {
    await page.goto('/deals/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.locator('[data-action="create"]').first().click();
    await expect(page.locator('#cd-form')).toBeVisible();
    const field = page.locator('#cd-form input[name="closeDate"]');
    await expect(field).toHaveClass(/dpick__native/);
    const wrap = field.locator('xpath=..');
    const text = wrap.locator('.dpick__input');
    await wrap.locator('.dpick__btn').click();
    const pop = page.locator('.dpick__pop');
    await expect(pop).toBeVisible();
    expect(await anchoredTo(pop, wrap)).toMatchObject({ ok: true, left: true, w: 280 });
    let info = await popInfo(page);
    expect(info.title).toBe('noviembre de 2026');
    expect(info.today).toBe('2026-11-22');
    expect(info.out).toBeGreaterThan(0);
    await pop.locator('.dpick__nav[data-dir="1"]').click();
    expect((await popInfo(page)).title).toBe('diciembre de 2026');
    await pop.locator('.dpick__nav[data-dir="-1"]').click();
    await pop.locator('.dpick__day[data-date="2026-11-25"]').click();
    await expect(pop).toBeHidden();
    await expect(field).toHaveValue('2026-11-25');
    await expect(text).toHaveValue('25 nov 2026');
    await wrap.locator('.dpick__btn').click();
    await pop.locator('[data-act="today"]').click();
    await expect(field).toHaveValue('2026-11-22');
    await expect(text).toHaveValue('22 nov 2026');
    await wrap.locator('.dpick__btn').click();
    info = await popInfo(page);
    expect(info.selected).toBe('2026-11-22');
    await pop.locator('[data-act="clear"]').click();
    await expect(field).toHaveValue('');
    await expect(text).toHaveValue('');
    await expect(pop).toBeHidden();
    // teclado: ↓ abre sobre hoy; → ↓ mueven el cursor; AvPág cambia de mes; Enter elige; Esc cierra
    await text.focus();
    await page.keyboard.press('ArrowDown');
    await expect(pop).toBeVisible();
    expect((await popInfo(page)).focus).toBe('2026-11-22');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    expect((await popInfo(page)).focus).toBe('2026-11-30');
    await page.keyboard.press('PageDown');
    expect((await popInfo(page)).title).toBe('diciembre de 2026');
    await page.keyboard.press('Enter');
    await expect(field).toHaveValue('2026-12-30');
    await expect(pop).toBeHidden();
    await page.keyboard.press('ArrowDown');
    await expect(pop).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pop).toBeHidden();
    await expect(page.locator('#cd-form')).toBeVisible(); // Esc solo cerró el calendario
    // fecha escrita a mano, sincronizada con el nativo
    await text.fill('15/01/2027');
    await page.keyboard.press('Tab');
    await expect(field).toHaveValue('2027-01-15');
    await expect(text).toHaveValue('15 ene 2027');
    await text.fill('3 mar 2027');
    await page.keyboard.press('Tab');
    await expect(field).toHaveValue('2027-03-03');
    await text.fill('no es una fecha');
    await page.keyboard.press('Tab');
    await expect(field).toHaveValue('2027-03-03');
    await expect(text).toHaveValue('3 mar 2027');
    // el calendario sigue al campo cuando el panel se desplaza
    await wrap.locator('.dpick__btn').click();
    await expect(pop).toBeVisible();
    await page.mouse.move(1200, 500);
    await page.mouse.wheel(0, 80);
    await expect.poll(async () => (await anchoredTo(pop, wrap)).ok).toBe(true);
  });

  test('ficha: la fila de fecha se edita con el calendario y guarda', async ({ page }) => {
    await page.goto('/deals/record/?id=1');
    await expect(page.locator('h1#rec-name')).toBeVisible();
    const row = page.locator('#rec-props .props__row[data-key="closeDate"]');
    await row.scrollIntoViewIfNeeded();
    await row.locator('[data-edit-key]').click();
    const native = row.locator('[data-edit="closeDate"]');
    await expect(native).toHaveClass(/dpick__native/);
    await expect(row.locator('.dpick__input')).toBeFocused();
    await row.locator('.dpick__btn').click();
    const pop = page.locator('.dpick__pop');
    await expect(pop).toBeVisible();
    const iso = await native.inputValue();
    await pop.locator(`.dpick__day[data-date="${iso.slice(0, 8)}20"]`).click();
    await expect(native).toHaveValue(`${iso.slice(0, 8)}20`);
    await row.locator('button[type="submit"]').click();
    await expect(row).toContainText(`20 `);
    await expect(row.locator('.props__form')).toHaveCount(0);
  });

  test('filtros avanzados: fecha exacta y rango «está entre» con el calendario', async ({ page }) => {
    await page.goto('/deals/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.locator('[data-action="advanced"]').first().click();
    await page.locator('.psel__btn').first().click();
    await page.locator('.psel.is-open .psel__search input').fill('cierre');
    await page.locator('.psel.is-open .psel__opt').filter({ hasText: /^Fecha de cierre$/ }).first().click();
    const cond = page.locator('.advc').first();
    await cond.locator('select[data-k="op"]').selectOption('on');
    await expect(cond.locator('.dpick')).toHaveCount(1);
    await cond.locator('.dpick__btn').click();
    const pop = page.locator('.dpick__pop');
    await expect(pop).toBeVisible();
    await pop.locator('[data-act="today"]').click();
    await expect(cond.locator('input[data-k="value"]')).toHaveValue('2026-11-22');
    await cond.locator('select[data-k="op"]').selectOption('between');
    await expect(cond.locator('.advc__range .dpick')).toHaveCount(2);
    await cond.locator('.advc__range .dpick').nth(1).locator('.dpick__btn').click();
    await expect(pop).toBeVisible();
    await pop.locator('.dpick__day[data-date="2026-11-30"]').click();
    await expect(cond.locator('input[data-k="value2"]')).toHaveValue('2026-11-30');
  });

  test('fecha y hora (tema oscuro): el calendario conserva la hora bajo la cuadrícula y usa los tokens del tema', async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('omni:theme', 'dark'); });
    await page.goto('/tasks/record/?id=1');
    await expect(page.locator('h1#rec-name')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const row = page.locator('#rec-props .props__row[data-key="reminderAt"]');
    await row.scrollIntoViewIfNeeded();
    await row.locator('[data-edit-key]').click();
    const native = row.locator('[data-edit="reminderAt"]');
    await expect(native).toHaveAttribute('type', 'datetime-local');
    await expect(native).toHaveClass(/dpick__native/);
    await row.locator('.dpick__btn').click();
    const pop = page.locator('.dpick__pop');
    await expect(pop).toBeVisible();
    await expect(pop).toHaveCSS('border-color', 'rgb(49, 61, 75)'); // --c-border del tema oscuro
    await expect(pop.locator('.dpick__time input')).toHaveCount(1);
    await pop.locator('.dpick__time input').fill('10:30');
    await pop.locator('.dpick__time input').dispatchEvent('change');
    await pop.locator('.dpick__day[data-date="2026-11-25"]').click();
    await expect(pop).toBeVisible(); // con hora, el calendario queda abierto para ajustarla
    await expect(native).toHaveValue('2026-11-25T10:30');
    await expect(row.locator('.dpick__input')).toHaveValue('25 nov 2026 10:30');
    // la vista de meses también en tema oscuro, con la hora conservada al volver
    await pop.locator('.dpick__tbtn[data-mode="months"]').click();
    await expect(pop.locator('.dpick__month')).toHaveCount(12);
    await pop.locator('.dpick__month[data-month="0"]').click();
    expect((await popInfo(page)).titleButtons).toEqual(['enero', '2026']);
    await page.keyboard.press('Escape');
    await expect(pop).toBeHidden();
    await expect(row.locator('.props__form')).toHaveCount(1); // Esc no cerró el editor de la fila
  });
});
