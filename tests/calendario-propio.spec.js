// Calendario del sistema (tarea user-calendario-propio, pedido del usuario 14-dic-2026; DESIGN.md §2 «Selector de fecha»):
// en todos los puntos donde se elige una fecha el campo nativo queda oculto como fuente de verdad y delante van el
// texto con la fecha en el formato del sistema y el botón que abre el calendario propio: cabecera ‹ mes de año ›,
// días lu–do, mes anterior / siguiente atenuados, día elegido con --c-link, hoy distinguible, «Hoy» y «Borrar»;
// anclado bajo el campo (sigue el scroll), teclado, fecha escrita sincronizada; la variante con hora conserva su hora.
// Modo demo (reloj fijo 22-nov-2026 09:00, fixtures), 1440 y 1280, tema claro y oscuro; sin errores en consola.
import { test, expect } from './fixtures.js';

const LINK = 'rgb(0, 97, 98)'; // --c-link (claro)
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; });
const popInfo = (page) => page.evaluate(() => {
  const pop = document.querySelector('.dpick__pop');
  return {
    title: pop.querySelector('.dpick__title').textContent.trim(),
    weekdays: [...pop.querySelectorAll('.dpick__wd')].map((e) => e.textContent.trim()),
    days: pop.querySelectorAll('.dpick__day').length,
    out: pop.querySelectorAll('.dpick__day.is-out').length,
    selected: pop.querySelector('.dpick__day.is-selected')?.dataset.date || null,
    today: pop.querySelector('.dpick__day.is-today')?.dataset.date || null,
    focus: pop.querySelector('.dpick__day.is-focus')?.dataset.date || null,
    foot: [...pop.querySelectorAll('.dpick__foot button')].map((b) => b.textContent.trim()),
    time: pop.querySelector('.dpick__time input')?.value ?? null,
  };
});

test.describe('Calendario del sistema', () => {
  test('editor de celda de la lista: calendario anclado, navegación, elegir un día, Hoy, Borrar, teclado y texto escrito', async ({ page }) => {
    await page.goto('/deals/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    const td = page.locator('#rows tr[data-id]').first().locator('td[data-key="closeDate"]');
    await td.click({ position: { x: 6, y: 24 } });
    await expect(page.locator('#cellpop')).toBeVisible();
    // el nativo sigue (oculto) como fuente de verdad; delante, el texto con la fecha del sistema y el botón
    const native = page.locator('#cp-value');
    await expect(native).toHaveAttribute('type', 'date');
    await expect(native).toHaveClass(/dpick__native/);
    const wrap = page.locator('#cellpop .dpick');
    const text = wrap.locator('.dpick__input');
    await expect(text).toBeFocused();
    const iso = await native.inputValue();
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const [y, m, d] = iso.split('-').map(Number);
    const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    await expect(text).toHaveValue(`${d} ${MONTHS[m - 1]} ${y}`); // formatDate
    // abrir: anclado bajo el campo, con el mes de la fecha elegida
    await wrap.locator('.dpick__btn').click();
    const pop = page.locator('.dpick__pop');
    await expect(pop).toBeVisible();
    const f = await rect(wrap); const p = await rect(pop);
    // bajo el campo (4px) o, si no cabe debajo, encima de él
    expect(p.y === f.bottom + 4 || p.bottom === f.y - 4).toBe(true);
    expect(p.x).toBe(f.x);
    expect(p.w).toBe(280);
    const LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    let info = await popInfo(page);
    expect(info.title).toBe(`${LONG[m - 1]} de ${y}`);
    expect(info.weekdays).toEqual(['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do']);
    expect(info.days).toBe(42);
    expect(info.out).toBeGreaterThan(0);
    expect(info.selected).toBe(iso);
    expect(info.foot).toEqual(['Hoy', 'Borrar']);
    const day = pop.locator('.dpick__day.is-selected');
    expect(await rect(day)).toMatchObject({ w: 32, h: 32 });
    await expect(day).toHaveCSS('background-color', LINK);
    // navegación de meses › ‹
    await pop.locator('.dpick__nav[data-dir="1"]').click();
    info = await popInfo(page);
    expect(info.title).toBe(`${LONG[m % 12]} de ${m === 12 ? y + 1 : y}`);
    await pop.locator('.dpick__nav[data-dir="-1"]').click();
    expect((await popInfo(page)).title).toBe(`${LONG[m - 1]} de ${y}`);
    // elegir el día 15 del mes: el nativo recibe el ISO, el texto el formato del sistema y el calendario se cierra
    await pop.locator(`.dpick__day[data-date="${iso.slice(0, 8)}15"]`).click();
    await expect(pop).toBeHidden();
    await expect(native).toHaveValue(`${iso.slice(0, 8)}15`);
    await expect(text).toHaveValue(`15 ${MONTHS[m - 1]} ${y}`);
    await expect(page.locator('#cellpop-save')).toBeEnabled();
    // «Hoy» (reloj fijo de las pruebas: 22-nov-2026) y «Borrar»
    await wrap.locator('.dpick__btn').click();
    await pop.locator('[data-act="today"]').click();
    await expect(native).toHaveValue('2026-11-22');
    await expect(text).toHaveValue('22 nov 2026');
    await wrap.locator('.dpick__btn').click(); // se reabre en noviembre de 2026: hoy marcado y elegido
    info = await popInfo(page);
    expect(info.title).toBe('noviembre de 2026');
    expect(info.today).toBe('2026-11-22');
    expect(info.selected).toBe('2026-11-22');
    await pop.locator('[data-act="clear"]').click();
    await expect(native).toHaveValue('');
    await expect(text).toHaveValue('');
    await expect(pop).toBeHidden();
    // teclado: ↓ abre sobre hoy; → mueve el cursor; Enter elige; Esc cierra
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
    await expect(native).toHaveValue('2026-12-30');
    await expect(pop).toBeHidden();
    await page.keyboard.press('ArrowDown');
    await expect(pop).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pop).toBeHidden();
    await expect(page.locator('#cellpop')).toBeVisible(); // Esc solo cerró el calendario
    // fecha escrita a mano, sincronizada con el nativo
    await text.fill('15/01/2027');
    await page.keyboard.press('Tab');
    await expect(native).toHaveValue('2027-01-15');
    await expect(text).toHaveValue('15 ene 2027');
    await text.fill('3 mar 2027');
    await page.keyboard.press('Tab');
    await expect(native).toHaveValue('2027-03-03');
    await text.fill('no es una fecha');
    await page.keyboard.press('Tab');
    await expect(native).toHaveValue('2027-03-03');
    await expect(text).toHaveValue('3 mar 2027');
    // el calendario sigue al campo al hacer scroll y se cierra si sale de la vista
    await wrap.locator('.dpick__btn').click();
    await expect(pop).toBeVisible();
    await page.mouse.wheel(0, 120);
    await expect.poll(async () => { const a = await rect(pop); const b = await rect(wrap); return a.y === b.bottom + 4 || a.bottom === b.y - 4; }).toBe(true);
    await page.mouse.wheel(0, 4000);
    await expect(pop).toBeHidden();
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

  test('panel «Crear negocio»: la fecha de cierre se elige con el calendario', async ({ page }) => {
    await page.goto('/deals/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.locator('[data-action="create"]').first().click();
    await expect(page.locator('#cd-form')).toBeVisible();
    const field = page.locator('#cd-form input[name="closeDate"]');
    await expect(field).toHaveClass(/dpick__native/);
    const wrap = field.locator('xpath=..');
    await wrap.locator('.dpick__btn').click();
    const pop = page.locator('.dpick__pop');
    await expect(pop).toBeVisible();
    await pop.locator('.dpick__day[data-date="2026-11-25"]').click();
    await expect(field).toHaveValue('2026-11-25');
    await expect(wrap.locator('.dpick__input')).toHaveValue('25 nov 2026');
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
    await page.keyboard.press('Escape');
    await expect(pop).toBeHidden();
    await expect(row.locator('.props__form')).toHaveCount(1); // Esc no cerró el editor de la fila
  });
});
