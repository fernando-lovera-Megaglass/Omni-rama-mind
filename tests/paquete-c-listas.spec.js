// Paquete C — listas y tablero (5 hallazgos de frontend aprobados por el usuario el 14-dic-2026): «Asistente de Omni»
// en una línea a 1280, barra de vistas de una sola fila con «Más ▾», columnas por defecto de las 5 listas que caben
// sin scroll (y scroll solo al añadir columnas), Escape cierra los cajones de las listas, columnas del tablero del
// mismo ancho fijo con la siguiente asomando. 1440 y 1280; sin errores en consola (fixtures).
import { test, expect } from './fixtures.js';

const LISTS = ['contacts', 'companies', 'deals', 'tickets', 'tasks'];
const openList = async (page, type) => { await page.goto(`/${type}/`); await page.locator('#rows tr[data-id]').first().waitFor(); };
const assistant = (page) => page.evaluate(() => {
  const b = document.querySelector('.topbar__assistant');
  const r = document.createRange(); r.selectNodeContents(b.lastChild); // el texto «Asistente de Omni»
  return { lines: r.getClientRects().length, ws: getComputedStyle(b).whiteSpace, h: Math.round(b.getBoundingClientRect().height), right: Math.round(b.getBoundingClientRect().right), searchRight: Math.round(document.querySelector('.topbar__search').getBoundingClientRect().right) };
});
// Ocho pestañas abiertas en Contactos (las vistas estándar del objeto), como las vistas guardadas reales de la cuenta.
const openEightViews = async (page) => {
  await openList(page, 'contacts');
  await page.evaluate(() => {
    const k = 'crm:contacts:views';
    const s = JSON.parse(localStorage.getItem(k) || '{"custom":[],"open":[],"active":null}');
    const ids = [...document.querySelectorAll('#picker-groups [data-open-view]')].map((b) => b.dataset.openView);
    s.open = [...new Set([...s.open, ...ids])].slice(0, 8);
    localStorage.setItem(k, JSON.stringify(s));
  });
  await page.reload();
  await page.locator('#rows tr[data-id]').first().waitFor();
};
const viewsGeo = (page) => page.evaluate(() => {
  const bar = document.querySelector('#view-tabs');
  const tabs = [...bar.querySelectorAll('.views__tabwrap')];
  const visible = tabs.filter((t) => !t.hidden);
  // una sola fila: todas las pestañas visibles y «Todas las vistas» apoyan en la misma línea base (la barra mide
  // una fila, 44px + borde; con dos filas medía 93) y las pestañas comparten el mismo borde superior
  const bottom = (el) => Math.round(el.getBoundingClientRect().bottom);
  const tops = new Set(visible.map((t) => Math.round(t.getBoundingClientRect().top)));
  const bottoms = [...visible.map(bottom), bottom(document.querySelector('.views__all'))]; // sin «+» en la barra (21-dic-2026)
  const barH = Math.round(document.querySelector('#views-bar').getBoundingClientRect().height);
  const more = document.querySelector('.views__more');
  return { total: tabs.length, visible: visible.length, oneRow: barH <= 50 && tops.size <= 2 && Math.max(...bottoms) - Math.min(...bottoms) <= 4, fits: bar.scrollWidth <= bar.clientWidth + 1, barH, more: !more.hidden, folded: [...more.querySelectorAll('[data-more-view]')].map((b) => b.textContent.trim()), active: (document.querySelector('.views__tabwrap.is-active .views__tab') || {}).textContent, activeHidden: Boolean(document.querySelector('.views__tabwrap.is-active[hidden]')), cut: visible.filter((t) => { const b = t.querySelector('.views__tab'); return b.scrollWidth > b.clientWidth + 1 && b.getBoundingClientRect().width < 60; }).length };
});
const tableGeo = (page) => page.evaluate(() => {
  const wrap = document.querySelector('#table-wrap'); const t = document.querySelector('#table'); const wr = wrap.getBoundingClientRect();
  const ths = [...t.querySelectorAll('thead th[data-key]')];
  return { wrap: wrap.clientWidth, table: Math.round(t.getBoundingClientRect().width), overflowing: wrap.classList.contains('is-overflowing'), scroll: t.scrollWidth > wrap.clientWidth + 1, cols: [...document.querySelectorAll('#colgroup col[data-key]')].map((c) => Math.round(parseFloat(c.style.width))), lastThInside: ths[ths.length - 1].getBoundingClientRect().right <= wr.right + 1, titles: [...t.querySelectorAll('tbody tr:first-child td[data-key]')].every((td) => td.hasAttribute('title')) };
});
const openColumnsEditor = async (page) => {
  await page.locator('.menu:has([data-action="columns"]) > button').first().click();
  await page.locator('.menu.is-open [data-action="columns"]').click();
  await expect(page.locator('#columns-drawer')).toHaveClass(/is-open/);
};
const kanbanGeo = (page) => page.evaluate(() => {
  const k = document.querySelector('#kanban'); const kr = k.getBoundingClientRect();
  const cols = [...k.querySelectorAll('.kcol:not(.kcol--collapsed)')];
  const ws = cols.map((c) => Math.round(c.getBoundingClientRect().width));
  return { cols: cols.length, widths: [...new Set(ws)], scroll: k.scrollWidth > k.clientWidth + 1, partly: cols.filter((c) => { const r = c.getBoundingClientRect(); return r.left < kr.right && r.right > kr.right; }).length, heads: cols.map((c) => { const h = c.querySelector('.kcol__head h2'); return { title: h.getAttribute('title'), text: h.firstChild.textContent.trim(), ellipsis: h.scrollWidth > h.clientWidth + 1 }; }) };
});

test.describe('Paquete C — listas', () => {
  test('1) la barra superior: «Asistente de Omni» en una sola línea en las listas e Integración de datos', async ({ page }) => {
    for (const url of ['/contacts/', '/tickets/', '/deals/', '/data/']) {
      await page.goto(url);
      await page.locator('h1').first().waitFor();
      const a = await assistant(page);
      expect(a, url).toMatchObject({ lines: 1, ws: 'nowrap', h: 36 });
      expect(a.right, url).toBeGreaterThan(a.searchRight);
    }
  });

  test('2) la barra de vistas: una sola fila; las pestañas que no caben van a «Más ▾» y elegir una la activa', async ({ page }) => {
    await openList(page, 'deals'); // 3 pestañas de fábrica: caben, sin «Más»
    let g = await viewsGeo(page);
    expect(g.more).toBe(false);
    expect(g.oneRow).toBe(true);
    await openEightViews(page); // Contactos con sus 8 vistas abiertas (las reales de la cuenta)
    g = await viewsGeo(page);
    expect(g.total).toBe(8);
    expect(g.oneRow).toBe(true);
    expect(g.fits).toBe(true);
    expect(g.barH).toBeLessThanOrEqual(48);
    expect(g.more).toBe(true);
    expect(g.folded.length).toBeGreaterThan(0);
    expect(g.visible + g.folded.length).toBe(8);
    expect(g.activeHidden).toBe(false);
    expect(g.cut).toBe(0);
    const name = g.folded[0];
    await page.locator('.views__more > button').click();
    await expect(page.locator('.views__more.is-open [data-more-view]').first()).toBeVisible();
    await page.locator('.views__more.is-open [data-more-view]').first().click();
    await expect(page.locator('.views__tabwrap.is-active .views__tab')).toContainText(name);
    g = await viewsGeo(page);
    expect(g.oneRow).toBe(true);
    expect(g.fits).toBe(true);
    expect(g.activeHidden).toBe(false);
    expect(g.folded).not.toContain(name);
  });

  // Pedido del usuario (15-dic-2026, user-listas-scroll-x): las columnas conservan su ancho legible y, si no caben, la
  // tabla se desplaza en horizontal (como antes del Paquete C); si caben, no hay barra.
  test('3) las columnas conservan su ancho y la tabla se desplaza en horizontal cuando no caben; sin barra cuando caben', async ({ page }) => {
    const NATURAL_FIRST = 280;
    for (const type of LISTS) {
      await openList(page, type);
      const g = await tableGeo(page);
      expect(g.cols[0], `${type}: la primera columna conserva su ancho`).toBe(NATURAL_FIRST);
      for (const w of g.cols) expect(w, `${type}: ancho legible`).toBeGreaterThanOrEqual(160);
      expect(g.table, `${type}: la tabla es más ancha que su contenedor`).toBeGreaterThan(g.wrap);
      expect(g.scroll, type).toBe(true);
      expect(g.overflowing, type).toBe(true);
      expect(g.titles, type).toBe(true);
      // el contenedor se desplaza de verdad: la cabecera de la tabla viaja con sus columnas y la de página no se mueve
      const s = await page.evaluate(() => {
        const wrap = document.querySelector('#table-wrap');
        const th = document.querySelector('#table thead th[data-key]');
        const before = { th: th.getBoundingClientRect().left, top: document.querySelector('.topbar').getBoundingClientRect().top, kpis: (document.querySelector('#kpis') || { getBoundingClientRect: () => ({ top: null }) }).getBoundingClientRect().top };
        wrap.scrollLeft = 300;
        return { overflowX: getComputedStyle(wrap).overflowX, scrollLeft: wrap.scrollLeft, thMoved: Math.round(before.th - th.getBoundingClientRect().left), topbarSame: before.top === document.querySelector('.topbar').getBoundingClientRect().top, kpisSame: before.kpis === (document.querySelector('#kpis') || { getBoundingClientRect: () => ({ top: null }) }).getBoundingClientRect().top, scrolledClass: wrap.classList.contains('is-scrolled') };
      });
      expect(s.overflowX, type).toBe('auto');
      expect(s.scrollLeft, type).toBe(300);
      expect(s.thMoved, type).toBe(300);
      expect(s.topbarSame, type).toBe(true);
      expect(s.kpisSame, type).toBe(true);
    }
    // con pocas columnas (quitadas desde «Editar columnas») la tabla cabe y no hay barra
    await openList(page, 'contacts');
    await openColumnsEditor(page);
    const selected = page.locator('#col-selected li.colsel');
    const before = await selected.count();
    for (let i = 0; i < 4; i += 1) await selected.last().locator('[data-remove]').click(); // × de la última columna seleccionada
    await expect(selected).toHaveCount(before - 4);
    await page.locator('#columns-apply').click();
    await expect(page.locator('#columns-drawer')).not.toHaveClass(/is-open/);
    const g = await tableGeo(page);
    expect(g.cols.length).toBe(before - 4);
    expect(g.table).toBeLessThanOrEqual(g.wrap + 1);
    expect(g.scroll).toBe(false);
    expect(g.overflowing).toBe(false);
    expect(g.cols[0]).toBe(NATURAL_FIRST);
  });

  test('4) Escape cierra los cajones y diálogos de la lista; un selector abierto dentro se cierra primero', async ({ page }) => {
    await openList(page, 'contacts');
    await openColumnsEditor(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('#columns-drawer')).not.toHaveClass(/is-open/);
    await page.locator('[data-action="allviews"]').click();
    await expect(page.locator('#allviews-drawer')).toHaveClass(/is-open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#allviews-drawer')).not.toHaveClass(/is-open/);
    // Sin «+» en la barra (21-dic-2026): «Guardar como nueva vista» del engrane abre el mismo diálogo de vista.
    await page.locator('.menu:has(#vsettings-menu) > button').click();
    await page.locator('#vsettings-menu [data-action="view-saveas"]').click();
    await expect(page.locator('#view-dialog')).toHaveClass(/is-open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#view-dialog')).not.toHaveClass(/is-open/);
    await page.locator('[data-action="advanced"]').first().click();
    await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
    await page.locator('#adv-drawer .psel__btn').first().click();
    await expect(page.locator('#adv-drawer .psel.is-open')).toHaveCount(1);
    await page.keyboard.press('Escape'); // primero el selector
    await expect(page.locator('#adv-drawer .psel.is-open')).toHaveCount(0);
    await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
    await page.keyboard.press('Escape'); // después el cajón
    await expect(page.locator('#adv-drawer')).not.toHaveClass(/is-open/);
    // la tabla vuelve a recibir los clics
    await page.locator('#rows tr[data-id]').first().locator('.row-check').check();
    await expect(page.locator('#rows tr[data-id]').first().locator('.row-check')).toBeChecked();
  });

  test('5) el tablero: columnas del mismo ancho fijo, nombre con elipsis y título, y la siguiente columna asoma', async ({ page }) => {
    for (const type of ['deals', 'tickets']) {
      await openList(page, type);
      await page.locator('[data-action="mode-board"]').click();
      await page.locator('#kanban .kcol').first().waitFor();
      const g = await kanbanGeo(page);
      expect(g.cols, type).toBeGreaterThanOrEqual(2);
      expect(g.widths, `${type}: un solo ancho`).toEqual([324]);
      expect(g.scroll, type).toBe(true);
      expect(g.partly, `${type}: asoma la siguiente`).toBeGreaterThanOrEqual(1);
      for (const h of g.heads) expect(h.title, type).toBe(h.text);
      if (type === 'deals') expect(g.heads.some((h) => h.ellipsis), 'la etapa larga recorta con elipsis').toBe(true);
      // plegar una etapa: 52px, el resto sigue en 324
      const head = page.locator('#kanban .kcol .kcol__head').first();
      await head.hover();
      await head.locator('.kcol__tool[data-kcol-collapse]').click();
      await expect(page.locator('#kanban .kcol--collapsed').first()).toBeVisible();
      expect(await page.locator('#kanban .kcol--collapsed').first().evaluate((c) => Math.round(c.getBoundingClientRect().width))).toBe(52);
      expect((await kanbanGeo(page)).widths).toEqual([324]);
    }
  });
});
