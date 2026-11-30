// Pie de lista con iconos del catálogo (tarea user-listfoot-iconos-catalogo, aprobada por el usuario 30-nov-2026;
// DESIGN.md §2 «Pie de lista» y §3): Actualizar = .icon-btn--round con «refresh» (16px), Exportar = .pill con «export»
// (15px) + texto, y el grupo segmentado .pillgroup con «undo» (deshacer columnas) y «copy» (clonar vista) a 15px;
// sin glifos de texto, con data-action, aria-label, title y disabled conservados. Modo demo, 1440 y 1280.
import { test, expect } from './fixtures.js';

const footer = (page) => page.evaluate(() => [...document.querySelectorAll('.listfoot__right button')].map((b) => {
  const bb = b.getBoundingClientRect();
  const svg = b.querySelector('svg');
  const sb = svg ? svg.getBoundingClientRect() : null;
  return {
    action: b.dataset.action, aria: b.getAttribute('aria-label'), title: b.getAttribute('title'), disabled: b.disabled,
    text: [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(''),
    w: Math.round(bb.width), h: Math.round(bb.height),
    svg: sb ? { w: Math.round(sb.width * 10) / 10, h: Math.round(sb.height * 10) / 10, stroke: svg.getAttribute('stroke-width'), dx: Math.round(((sb.left + sb.width / 2) - (bb.left + bb.width / 2)) * 10) / 10, dy: Math.round(((sb.top + sb.height / 2) - (bb.top + bb.height / 2)) * 10) / 10 } : null,
  };
}));

for (const type of ['contacts', 'companies', 'deals', 'tickets', 'tasks']) {
  test(`pie de la lista de ${type}: cuatro botones con iconos del catálogo`, async ({ page }) => {
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    const f = await footer(page);
    expect(f.map((b) => b.action)).toEqual(['refresh', 'export', 'undo-layout', 'view-clone']);
    for (const b of f) {
      expect(b.svg, `${b.action}: icono de línea`).toBeTruthy();
      expect(b.svg.stroke, `${b.action}: trazo del catálogo`).toBe('1.8');
      expect(/[↻⇪↶⧉]/.test(b.text), `${b.action}: sin glifo de texto`).toBe(false);
    }
    const [refresh, exp, undo, clone] = f;
    // Actualizar: botón redondo de 40 con glifo de 16 centrado
    expect(refresh.aria).toBe('Actualizar'); expect(refresh.title).toBe('Actualizar');
    expect([refresh.w, refresh.h]).toEqual([40, 40]);
    expect([refresh.svg.w, refresh.svg.h]).toEqual([16, 16]);
    expect(Math.abs(refresh.svg.dx)).toBeLessThanOrEqual(0.5); expect(Math.abs(refresh.svg.dy)).toBeLessThanOrEqual(0.5);
    // Exportar: píldora de 40 con icono de 15 y el texto
    expect(exp.text).toBe('Exportar'); expect(exp.h).toBe(40); expect([exp.svg.w, exp.svg.h]).toEqual([15, 15]);
    // grupo segmentado: deshacer columnas (deshabilitado al cargar) y clonar vista, iconos de 15 centrados
    expect(undo.aria).toBe('Deshacer cambio de columnas'); expect(undo.title).toBe('Deshacer cambio de columnas'); expect(undo.disabled).toBe(true);
    expect(clone.aria).toBe('Clonar vista'); expect(clone.title).toBe('Clonar vista'); expect(clone.disabled).toBe(false);
    for (const b of [undo, clone]) { expect(b.h).toBe(40); expect([b.svg.w, b.svg.h]).toEqual([15, 15]); expect(Math.abs(b.svg.dy)).toBeLessThanOrEqual(0.5); }
    // siguen haciendo algo: Actualizar repinta, Clonar vista abre su panel
    await page.locator('.listfoot__right [data-action="refresh"]').click();
    await expect(page.locator('#rows tr[data-id]').first()).toBeVisible();
    await page.locator('.listfoot__right [data-action="view-clone"]').click();
    await expect(page.locator('.drawer.is-open, .bmodal.is-open, .slideover.is-open').first()).toBeVisible();
  });
}
