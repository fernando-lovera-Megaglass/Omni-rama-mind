// Capturas (FASE=antes|despues) de la tira de métricas de las listas, modo demo, a 1440, 1280 y 880 de ancho, tema claro
// y oscuro, sin scroll y tras 500px de scroll vertical: Contactos (6 métricas) y Negocios (7). Mide el recuadro de la
// tira (completo o no dentro del panel), el desbordamiento horizontal de la pista, las filas de métricas, flechas y
// barra. Guarda PNG en la evidencia y JSON en /tmp/ksc-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-kpis-sin-scroll-completa';
const MED = `/tmp/ksc-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const geom = (page) => page.evaluate(() => {
  const k = document.getElementById('kpis');
  const t = document.getElementById('kpis-track');
  const panel = document.querySelector('.panel--list');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }; };
  const cs = k ? getComputedStyle(k) : null;
  const kpis = t ? [...t.querySelectorAll('.kpi')].map((el) => r(el)) : [];
  const rows = [...new Set(kpis.map((b) => b.y))].length;
  const vw = window.innerWidth;
  const kb = r(k); const pb = r(panel);
  const sticky = document.querySelector('.kpis-sticky');
  return {
    theme: document.documentElement.dataset.theme, hidden: k ? k.hidden : null, kpis: kb, panel: pb, sticky: r(sticky),
    position: cs && cs.position, top: cs && cs.top, bg: cs && cs.backgroundColor, borders: cs && [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].join(' '), radius: cs && cs.borderRadius, overflow: cs && cs.overflow,
    track: r(t), trackOverflow: t ? t.scrollWidth - t.clientWidth : null, n: kpis.length, rows, kpiW: kpis.map((b) => b.w), kpiH: kpis.map((b) => b.h), kpiRight: kpis.length ? Math.max(...kpis.map((b) => b.right)) : null,
    nav: document.querySelectorAll('#kpis .kpis__nav').length, bar: document.querySelectorAll('#kpis .kpis__bar').length,
    recuadroCompleto: kb && pb ? kb.x >= pb.x && kb.right <= pb.right && kb.right <= vw && kb.x >= 0 : null, scrollY: Math.round(window.scrollY),
    underCenter: kb ? (() => { const el = document.elementFromPoint(kb.x + kb.w / 2, kb.y + kb.h / 2); return el && el.closest('#kpis') ? 'kpis' : (el ? el.tagName : null); })() : null,
  };
});

test.describe.configure({ mode: 'serial' });

for (const [type, label] of [['contacts', 'contactos'], ['deals', 'negocios']]) {
  for (const theme of ['light', 'dark']) {
    test(`${FASE}: tira de ${label}, tema ${theme}`, async ({ page }) => {
      test.setTimeout(180000);
      const w = page.viewportSize().width;
      await page.addInitScript(([t, th]) => { const k = `crm:${t}:prefs`; const p = JSON.parse(localStorage.getItem(k) || '{}'); p.metrics = true; localStorage.setItem(k, JSON.stringify(p)); localStorage.setItem('omni:theme', th); }, [type, theme]);
      await page.goto(`/${type}/`);
      await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
      await expect(page.locator('#kpis')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);
      const m = { fase: FASE, w, type, theme, arriba: await geom(page) };
      const kb = m.arriba.kpis;
      await page.screenshot({ path: `${OUT}/${FASE}-${label}-${theme}-tira-${w}.png`, clip: { x: 0, y: Math.max(0, kb.y - 12), width: w, height: Math.min(kb.h + 28, 400) } });
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(400);
      m.trasScroll = await geom(page);
      await page.screenshot({ path: `${OUT}/${FASE}-${label}-${theme}-tras-scroll-${w}.png`, clip: { x: 0, y: 0, width: w, height: 360 } });
      fs.writeFileSync(`${MED}/${label}-${theme}-${w}.json`, JSON.stringify(m, null, 2));
      console.log(`[${FASE} ${label} ${theme} ${w}]`, JSON.stringify({ arriba: { kpis: m.arriba.kpis, panel: m.arriba.panel, trackOverflow: m.arriba.trackOverflow, n: m.arriba.n, rows: m.arriba.rows, kpiW: m.arriba.kpiW, kpiH: m.arriba.kpiH, kpiRight: m.arriba.kpiRight, nav: m.arriba.nav, bar: m.arriba.bar, recuadroCompleto: m.arriba.recuadroCompleto, borders: m.arriba.borders, overflow: m.arriba.overflow }, trasScroll: { kpisY: m.trasScroll.kpis && m.trasScroll.kpis.y, h: m.trasScroll.kpis && m.trasScroll.kpis.h, position: m.trasScroll.position, underCenter: m.trasScroll.underCenter, recuadroCompleto: m.trasScroll.recuadroCompleto } }));
    });
  }
}
