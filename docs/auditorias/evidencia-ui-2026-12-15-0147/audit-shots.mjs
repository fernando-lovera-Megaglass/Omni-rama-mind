// Auditoría UI 2026-12-14 23:47 — capturas en vivo + detector de desbordes.
// Solo lee la app en modo demo (servidor 4173 ya activo) y escribe evidencia; no toca código.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const SCREENS = [
  ['contactos-lista', '/contacts/', '#rows tr[data-id]'],
  ['inicio-sesion', '/', 'form:visible'],
  ['informes', '/reports/', '.card:visible'],
  ['contactos-ficha', '/contacts/record/?id=1', 'h1:visible'],
  ['empresas-lista', '/companies/', '#rows tr[data-id]'],
  ['empresas-ficha', '/companies/record/?id=1', 'h1:visible'],
  ['negocios-lista', '/deals/', '#rows tr[data-id]'],
  ['negocios-ficha', '/deals/record/?id=1', 'h1:visible'],
  ['tickets-lista', '/tickets/', '#rows tr[data-id]'],
  ['tickets-ficha', '/tickets/record/?id=1', 'h1:visible'],
  ['tareas-lista', '/tasks/', '#rows tr[data-id]'],
  ['tareas-ficha', '/tasks/record/?id=1', 'h1:visible'],
  ['diseno-de-registro', '/layout/?type=contacts', 'h2:visible'],
  ['administrar-vistas', '/views/', '.pill:visible'],
  ['configuracion', '/settings/', 'h2:visible'],
  ['datos', '/data/', 'h1:visible'],
  ['datos-importar', '/data/import/?from=contacts', 'h1:visible'],
  ['segmentos', '/segments/', '.table:visible'],
  ['segmento-crear', '/segments/editor/', 'h1:visible'],
  ['bandeja', '/inbox/', 'h1:visible'],
  ['llamadas', '/calls/', 'h1:visible'],
  ['marketing-preferencias', '/marketing/preferences/', 'h1:visible'],
  ['marketing-correo', '/marketing/email/', '.table:visible'],
  ['plantillas', '/templates/', '.table:visible'],
  ['fragmentos', '/snippets/', '.table:visible'],
  ['secuencias', '/sequences/', 'h1:visible'],
  ['secuencia-crear', '/sequences/create/', 'h1:visible'],
  ['workflows', '/automation/', '.table:visible'],
  ['workflow-editor', '/automation/editor/?id=d9000000-0000-4000-8000-000000000003', 'main:visible'],
  ['workflow-crear', '/automation/create/', 'h1:visible'],
];

const OVERFLOW_JS = () => {
  const bad = [];
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const txt = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const sel = (el) => { const p = []; let n = el; for (let i = 0; i < 4 && n && n.nodeType === 1; i++) { let s = n.tagName.toLowerCase(); if (n.id) s += `#${n.id}`; else if (n.className && typeof n.className === 'string' && n.className.trim()) s += `.${n.className.trim().split(/\s+/).slice(0, 2).join('.')}`; p.unshift(s); n = n.parentElement; } return p.join(' > '); };
  const main = document.querySelector('main') || document.body;
  for (const el of main.querySelectorAll('*')) {
    if (!vis(el)) continue;
    const cs = getComputedStyle(el);
    // Desborde horizontal real: contenido más ancho que la caja con recorte.
    if (el.scrollWidth > el.clientWidth + 2 && ['hidden', 'clip', 'scroll', 'auto'].includes(cs.overflowX)) {
      // Las tablas con desplazamiento intencional lo declaran con .is-overflowing
      if (el.closest('.table-wrap.is-overflowing') || el.closest('.table-wrap')?.classList.contains('is-overflowing')) continue;
      if (el.closest('.sidenav') || el.closest('.topbar')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 40) continue;
      bad.push({ dir: 'h', sel: sel(el), text: txt(el), w: Math.round(r.width), dw: el.scrollWidth - el.clientWidth });
    }
    // Texto verticalmente cortado
    if (el.children.length === 0 && el.scrollHeight > el.clientHeight + 2 && ['hidden', 'clip'].includes(cs.overflowY)) {
      const r = el.getBoundingClientRect();
      if (r.height < 12 || r.height > 200) continue;
      bad.push({ dir: 'v', sel: sel(el), text: txt(el), h: Math.round(r.height), dh: el.scrollHeight - el.clientHeight });
    }
  }
  // Elementos que se salen del viewport por la derecha
  const vw = document.documentElement.clientWidth;
  for (const el of main.querySelectorAll('*')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 2 && r.width > 4 && !el.closest('.kanban') && !el.closest('.table-wrap') && getComputedStyle(el).position !== 'fixed') {
      const cs = getComputedStyle(el);
      if (cs.overflowX === 'visible' && el.children.length) continue;
      bad.push({ dir: 'right', sel: sel(el), text: txt(el), right: Math.round(r.right), vw });
    }
  }
  return bad.slice(0, 30);
};

const run = async () => {
  const browser = await chromium.launch();
  const report = [];
  for (const [w, h] of [[1440, 900], [1280, 800]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'es-MX', timezoneId: 'America/Mexico_City', colorScheme: 'light' });
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on('pageerror', (e) => consoleErrors.push(String(e).slice(0, 120)));
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 120)); });
    for (const [id, url, ready] of SCREENS) {
      await page.goto('http://localhost:4174' + url);
      try {
        await page.locator(ready).first().waitFor({ state: 'visible', timeout: 15000 });
      } catch {
        report.push({ id, w, error: 'ready timeout' });
        continue;
      }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      const shot = path.join(OUT, `shot-${id}-w${w}.png`);
      await page.screenshot({ path: shot, fullPage: false, animations: 'disabled', caret: 'hide' });
      const overflows = await page.evaluate(OVERFLOW_JS);
      report.push({ id, w, overflows, consoleErrors: consoleErrors.splice(0) });
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'overflow-report.json'), JSON.stringify(report, null, 2));
  const withIssues = report.filter((r) => (r.overflows && r.overflows.length) || (r.consoleErrors && r.consoleErrors.length) || r.error);
  console.log(JSON.stringify(withIssues, null, 2));
  console.log('OK — capturas:', report.length);
};
run().catch((e) => { console.error(e); process.exit(1); });
