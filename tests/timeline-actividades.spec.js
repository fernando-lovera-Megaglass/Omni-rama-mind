// Línea de tiempo de actividades (tarea user-timeline-actividades, aprobada por el usuario 28-nov-2026, Propuesta A):
// el componente único `.tl` (src/timeline.js) en la tarjeta «Actividades recientes» del centro de la ficha, en la
// cronología completa (pestaña Actividades) y en el panel de vista previa de la lista, con las medidas de la fila
// «Línea de tiempo de actividades» de DESIGN.md §2. Modo demo con actividades sembradas en localStorage para el
// contacto 1 (hoy, ayer y el mes en curso respecto al reloj fijo de las pruebas, 22-nov-2026 09:00).
import { test, expect, deadLinks } from './fixtures.js';

const SEED_KEY = 'crm:contacts:notes:1';
const SEED = [
  { id: 'tl-1', type: 'note', when: new Date(2026, 10, 22, 8, 15).getTime(), who: 'Fernando L.', text: 'Llamar la próxima semana para cerrar la propuesta.', extra: {} },
  { id: 'tl-2', type: 'email', when: new Date(2026, 10, 21, 17, 40).getTime(), who: 'Fernando L.', text: 'Propuesta enviada con los precios actualizados.', extra: { subject: 'Propuesta Megaglass', direction: 'Saliente' } },
  { id: 'tl-3', type: 'call', when: new Date(2026, 10, 21, 11, 5).getTime(), who: 'Sofía R.', text: 'Llamada de seguimiento de la cotización.', extra: { outcome: 'Conectada', direction: 'Saliente', durationMin: 12 } },
  { id: 'tl-4', type: 'meeting', when: new Date(2026, 10, 10, 10, 0).getTime(), who: 'Fernando L.', text: 'Presentación del catálogo en sus oficinas.', extra: { title: 'Presentación', locationType: 'Presencial' } },
  { id: 'tl-5', type: 'task', when: new Date(2026, 10, 8, 9, 0).getTime(), who: 'Fernando L.', text: 'Enviar cotización de ventanas.', extra: { due: new Date(2026, 10, 15, 9, 0).toISOString(), status: 'open' } },
];
const seed = async (page) => {
  await page.goto('/contacts/record/?id=1');
  await page.evaluate(({ key, rows }) => localStorage.setItem(key, JSON.stringify(rows)), { key: SEED_KEY, rows: SEED });
  await page.goto('about:blank');
};
const settle = async (page) => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300); };
const px = (s) => Math.round(parseFloat(s));
const cardOf = (page) => page.locator('.card', { has: page.locator('.card__title', { hasText: 'Actividades recientes' }) }).first();

// Medidas de la fila de DESIGN.md §2 sobre una lista .tl ya pintada.
async function expectTimelineMeasures(list) {
  const m = await list.evaluate((ul) => {
    const cs = (el, p) => getComputedStyle(el).getPropertyValue(p);
    const root = getComputedStyle(document.documentElement);
    const tok = (n) => root.getPropertyValue(n).trim();
    const line = getComputedStyle(ul, '::before');
    const g = ul.querySelector('.tl__group');
    const li = ul.querySelector('.tl__item');
    const node = li.querySelector('.tl__node');
    const svg = node.querySelector('svg');
    const title = li.querySelector('.tl__title');
    const link = title.querySelector('a, button');
    const meta = li.querySelector('.tl__meta');
    const hex = (c) => { const m = c.match(/\d+/g) || []; return m.length >= 3 ? `#${m.slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join('')}` : c; };
    return {
      line: { width: line.width, left: line.left, color: hex(line.backgroundColor) },
      borderToken: tok('--c-border'), linkToken: tok('--c-link'), mutedToken: tok('--c-muted'),
      group: { font: cs(g, 'font-size'), weight: cs(g, 'font-weight'), transform: cs(g, 'text-transform'), color: hex(cs(g, 'color')), pad: `${cs(g, 'padding-top')} ${cs(g, 'padding-bottom')} ${cs(g, 'padding-left')}`, text: g.textContent.trim() },
      item: { padTop: cs(li, 'padding-top'), padBottom: cs(li, 'padding-bottom'), padLeft: cs(li, 'padding-left') },
      node: { w: cs(node, 'width'), h: cs(node, 'height'), radius: cs(node, 'border-radius'), border: cs(node, 'border-top-width'), color: hex(cs(node, 'color')), bg: hex(cs(node, 'background-color')), svgW: cs(svg, 'width'), svgH: cs(svg, 'height') },
      title: { font: cs(title, 'font-size'), weight: cs(title, 'font-weight'), linkWeight: link ? cs(link, 'font-weight') : null, linkColor: link && link.tagName === 'A' ? hex(cs(link, 'color')) : null },
      meta: { font: cs(meta, 'font-size'), color: hex(cs(meta, 'color')), text: meta.textContent.replace(/\s+/g, ' ').trim() },
      overflow: ul.scrollWidth <= ul.clientWidth + 1,
    };
  });
  expect(m.line.width).toBe('2px');
  expect(m.line.left).toBe('13px');
  expect(m.line.color).toBe(m.borderToken);
  expect(m.group.font).toBe('12.8px');
  expect(m.group.weight).toBe('600');
  expect(m.group.transform).toBe('uppercase');
  expect(m.group.color).toBe(m.mutedToken);
  expect(m.group.pad).toBe('16px 8px 36px');
  expect(m.item.padTop).toBe('8px');
  expect(m.item.padBottom).toBe('8px');
  expect(m.item.padLeft).toBe('36px');
  expect(m.node.w).toBe('28px');
  expect(m.node.h).toBe('28px');
  expect(m.node.border).toBe('1px');
  expect(m.node.color).toBe(m.linkToken);
  expect(m.node.svgW).toBe('16px');
  expect(m.node.svgH).toBe('16px');
  expect(m.title.font).toBe('14px');
  expect(m.title.weight).toBe('500');
  expect(m.meta.font).toBe('12.8px');
  expect(m.meta.color).toBe(m.mutedToken);
  expect(m.overflow).toBe(true);
  return m;
}

test.describe('Línea de tiempo de actividades', () => {
  test('tarjeta «Actividades recientes»: una sola tarjeta con la línea de tiempo, grupos por fecha, estados y enlaces', async ({ page }) => {
    await seed(page);
    await page.goto('/contacts/record/?id=1');
    await page.locator('h1').first().waitFor({ state: 'visible' });
    await settle(page);
    const card = cardOf(page);
    await expect(card).toHaveCount(1);
    // sigue siendo UNA tarjeta: la línea de tiempo vive dentro, sin tarjetas extra
    await expect(card.locator('.card')).toHaveCount(0);
    const list = card.locator('ul.tl');
    await expect(list).toHaveCount(1);
    const m = await expectTimelineMeasures(list);
    expect(m.title.linkColor).toBe(m.linkToken);
    expect(m.title.linkWeight).toBe('600');
    // grupos por fecha con el reloj fijo (22-nov-2026): hoy, ayer y el mes en curso
    await expect(card.locator('.tl__group')).toHaveText(['Hoy', 'Ayer', 'Noviembre 2026']);
    // las 5 entradas más recientes: tipo con su icono, título enlazado, hora o fecha, propietario y estado
    const items = card.locator('.tl__item');
    await expect(items).toHaveCount(5);
    await expect(items.nth(0).locator('.tl__title a')).toHaveText('Nota');
    await expect(items.nth(0).locator('.tl__meta')).toContainText('08:15');
    await expect(items.nth(0).locator('.tl__meta')).toContainText('Fernando L.');
    await expect(items.nth(1).locator('.tl__title a')).toHaveText('Correo: Propuesta Megaglass');
    await expect(items.nth(1).locator('.tl__meta .tag')).toHaveText('Enviado');
    await expect(items.nth(2).locator('.tl__meta .tag')).toHaveText('Conectada');
    await expect(items.nth(3).locator('.tl__meta')).toContainText('10 nov 2026');
    await expect(items.nth(4).locator('.tl__title a')).toHaveText('Tarea');
    await expect(items.nth(4).locator('.tl__meta .tag')).toHaveText('Vencida');
    for (const li of await items.all()) await expect(li.locator('.tl__node svg')).toHaveCount(1);
    // el título abre esa entrada en la pestaña Actividades, desplegada
    await items.nth(2).locator('.tl__title a').click();
    await expect(page.locator('#pane-activity')).toBeVisible();
    const opened = page.locator('#rec-timeline .tl__item.is-open');
    await expect(opened).toHaveCount(1);
    await expect(opened.locator('.tl__head')).toContainText('Llamada');
    await expect(opened.locator('.tl__detail')).toBeVisible();
    expect(await deadLinks(page)).not.toContain('a "Nota"');
  });

  test('cronología completa: el mismo componente, agrupado por fecha, y la entrada se despliega', async ({ page }) => {
    await seed(page);
    await page.goto('/contacts/record/?id=1');
    await page.locator('h1').first().waitFor({ state: 'visible' });
    await page.locator('[data-tab="activity"]').first().click();
    await settle(page);
    const list = page.locator('#rec-timeline');
    await expect(list).toHaveClass(/\btl\b/);
    await expectTimelineMeasures(list);
    await expect(list.locator('.tl__group')).toHaveText(['Hoy', 'Ayer', 'Noviembre 2026']);
    await expect(list.locator('.tl__item')).toHaveCount(6); // 5 sembradas + «Registro creado»
    const first = list.locator('.tl__item').first();
    await expect(first.locator('.tl__detail')).toBeHidden();
    await first.locator('.tl__head').click();
    await expect(first).toHaveClass(/is-open/);
    await expect(first.locator('.tl__detail')).toBeVisible();
    await first.locator('.tl__head').click();
    await expect(first).not.toHaveClass(/is-open/);
    // sin entradas que coincidan con el buscador: aviso dentro de la misma lista
    await page.locator('#act-search').fill('zzzz-nada');
    await expect(list.locator('.tl__empty')).toHaveCount(1);
  });

  test('panel de vista previa: la sección «Actividades recientes» usa la línea de tiempo y enlaza a la ficha', async ({ page }) => {
    await seed(page);
    await page.goto('/contacts/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await settle(page);
    await page.locator('#rows tr[data-id="1"] .preview-btn').first().evaluate((b) => b.click());
    await expect(page.locator('#preview.is-open')).toBeVisible();
    const sec = page.locator('#preview .pvcard', { has: page.locator('.pvcard__title', { hasText: 'Actividades recientes' }) }).first();
    await sec.scrollIntoViewIfNeeded();
    const list = sec.locator('ul.tl');
    await expect(list).toHaveCount(1);
    await expectTimelineMeasures(list);
    await expect(list.locator('.tl__item')).toHaveCount(3);
    await expect(list.locator('.tl__group').first()).toHaveText('Hoy');
    const link = list.locator('.tl__item').nth(1).locator('.tl__title a');
    await expect(link).toHaveAttribute('href', /record\/\?id=1#activity=/);
    await link.click();
    await page.locator('h1').first().waitFor({ state: 'visible' });
    await expect(page.locator('#pane-activity')).toBeVisible();
    await expect(page.locator('#rec-timeline .tl__item.is-open .tl__head')).toContainText('Correo: Propuesta Megaglass');
    // un registro sin actividades conserva el aviso del panel
    await page.goto('/contacts/');
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.locator('#rows tr[data-id="2"] .preview-btn').first().evaluate((b) => b.click());
    await expect(page.locator('#preview.is-open')).toBeVisible();
    const sec2 = page.locator('#preview .pvcard', { has: page.locator('.pvcard__title', { hasText: 'Actividades recientes' }) }).first();
    await expect(sec2.locator('.tl')).toHaveCount(0);
    await expect(sec2).toContainText('Sin actividades recientes.');
  });
});
