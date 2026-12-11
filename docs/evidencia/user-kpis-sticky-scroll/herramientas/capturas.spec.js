// Capturas (FASE=antes|despues) de la tira de métricas de las listas, modo demo, 1440 y 1280: con las métricas activadas
// en Contactos (y Negocios, que las trae por defecto), medir la tira (alto, posición, barra de desplazamiento de la
// pista) sin scroll y tras 500px de scroll (antes: se va con la página; después: queda pegada bajo la barra superior),
// y el estado en las cinco listas. Guarda PNG en la evidencia y JSON en /tmp/kss-w/medidas/<fase>/.
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';
import fs from 'node:fs';

const FASE = process.env.FASE || 'antes';
const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-kpis-sticky-scroll';
const MED = `/tmp/kss-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(MED, { recursive: true });

const shot = async (page, name, clip, full = false) => { try { await page.screenshot({ path: `${OUT}/${FASE}-${name}.png`, ...(clip ? { clip } : {}), fullPage: full }); } catch (e) { console.log(`[captura ${name}] ${e.message.split('\n')[0]}`); } };
const geom = (page) => page.evaluate(() => {
  const k = document.getElementById('kpis');
  const t = document.getElementById('kpis-track');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) }; };
  const cs = k ? getComputedStyle(k) : null;
  const ts = t ? getComputedStyle(t) : null;
  const topbar = document.querySelector('.topbar');
  const center = k ? (() => { const b = k.getBoundingClientRect(); const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return el ? (el.closest('#kpis') ? 'kpis' : el.tagName + '.' + el.className) : null; })() : null;
  return {
    hidden: k ? k.hidden : null, kpis: r(k), position: cs && cs.position, top: cs && cs.top, z: cs && cs.zIndex, bg: cs && cs.backgroundColor,
    track: r(t), scrollbarH: t ? t.offsetHeight - t.clientHeight : null, bar: r(document.getElementById('kpis-bar')), thumb: r(document.querySelector('#kpis-bar .kpis__thumb')), barValue: document.getElementById('kpis-bar')?.getAttribute('aria-valuenow'), scrollWidth: t ? t.scrollWidth : null, clientWidth: t ? t.clientWidth : null, scrollbarWidthCss: ts && ts.scrollbarWidth, scrollLeft: t ? t.scrollLeft : null,
    topbarBottom: topbar ? Math.round(topbar.getBoundingClientRect().bottom) : null, scrollY: Math.round(window.scrollY), underCenter: center, kpiH: r(document.querySelector('#kpis .kpi'))?.h,
  };
});

test.describe.configure({ mode: 'serial' });

for (const [type, label] of [['contacts', 'contactos'], ['deals', 'negocios']]) {
  test(`${FASE}: tira de métricas de ${label} y scroll`, async ({ page }) => {
    test.setTimeout(180000);
    const w = page.viewportSize().width;
    await page.addInitScript((t) => { const k = `crm:${t}:prefs`; const p = JSON.parse(localStorage.getItem(k) || '{}'); p.metrics = true; localStorage.setItem(k, JSON.stringify(p)); }, type);
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await expect(page.locator('#kpis')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const m = { fase: FASE, w, type, arriba: await geom(page) };
    const k = page.locator('#kpis');
    const b0 = await k.boundingBox();
    await shot(page, `${label}-tira-${w}`, { x: Math.max(0, b0.x - 8), y: Math.max(0, b0.y - 8), width: Math.min(w, b0.width + 16), height: b0.height + 16 });
    // zoom al borde inferior de la pista (barra de desplazamiento)
    await shot(page, `${label}-pista-zoom-${w}`, { x: Math.max(0, b0.x + 40), y: Math.max(0, b0.y + b0.height - 24), width: 520, height: 32 });
    // scroll de 500px: ¿sigue visible la tira?
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(400);
    m.trasScroll = await geom(page);
    await shot(page, `${label}-tras-scroll-${w}`, null, false);
    await page.screenshot({ path: `${OUT}/${FASE}-${label}-tras-scroll-${w}.png`, clip: { x: 0, y: 0, width: w, height: 420 } });
    // las flechas siguen desplazando la pista
    await page.locator('#kpis [data-action="kpis-next"]').click();
    await page.waitForTimeout(500);
    m.trasFlecha = { scrollLeft: await page.locator('#kpis-track').evaluate((t) => t.scrollLeft) };
    fs.writeFileSync(`${MED}/${label}-${w}.json`, JSON.stringify(m, null, 2));
    console.log(`[${FASE} ${label} ${w}]`, JSON.stringify(m));
  });
}

test(`${FASE}: la tira en las cinco listas`, async ({ page }) => {
  test.setTimeout(180000);
  const w = page.viewportSize().width;
  const out = { fase: FASE, w };
  for (const type of ['contacts', 'companies', 'deals', 'tickets', 'tasks']) {
    await page.addInitScript((t) => { const k = `crm:${t}:prefs`; const p = JSON.parse(localStorage.getItem(k) || '{}'); p.metrics = true; localStorage.setItem(k, JSON.stringify(p)); }, type);
    await page.goto(`/${type}/`);
    await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
    await expect(page.locator('#kpis')).toBeVisible();
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(300);
    const g = await geom(page);
    out[type] = { kpisY: g.kpis && g.kpis.y, kpisH: g.kpis && g.kpis.h, position: g.position, scrollbarH: g.scrollbarH, underCenter: g.underCenter, scrollY: g.scrollY };
  }
  fs.writeFileSync(`${MED}/cinco-listas-${w}.json`, JSON.stringify(out, null, 2));
  console.log(`[${FASE} cinco ${w}]`, JSON.stringify(out));
});
