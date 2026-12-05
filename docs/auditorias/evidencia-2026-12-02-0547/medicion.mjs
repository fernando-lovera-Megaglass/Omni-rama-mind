// Medición one-shot de la auditoría UI 2026-11-30 23:47 CST.
// Barrido de las 29 pantallas a 1440 y 1280: desborde horizontal (scrollWidth),
// errores de consola, y remediación de los hallazgos 4-6 de corridas anteriores.
// No modifica nada; solo lee.
import { chromium } from '@playwright/test';

const RUTAS = [
  { id: 'inicio-sesion', url: '/', ready: 'form' },
  { id: 'informes', url: '/reports/', ready: '.card' },
  { id: 'contactos-lista', url: '/contacts/', ready: '#rows tr[data-id]' },
  { id: 'contactos-ficha', url: '/contacts/record/?id=1', ready: 'h1' },
  { id: 'empresas-lista', url: '/companies/', ready: '#rows tr[data-id]' },
  { id: 'empresas-ficha', url: '/companies/record/?id=1', ready: 'h1' },
  { id: 'negocios-lista', url: '/deals/', ready: '#rows tr[data-id]' },
  { id: 'negocios-ficha', url: '/deals/record/?id=1', ready: 'h1' },
  { id: 'tickets-lista', url: '/tickets/', ready: '#rows tr[data-id]' },
  { id: 'tickets-ficha', url: '/tickets/record/?id=1', ready: 'h1' },
  { id: 'tareas-lista', url: '/tasks/', ready: '#rows tr[data-id]' },
  { id: 'tareas-ficha', url: '/tasks/record/?id=1', ready: 'h1' },
  { id: 'diseno-de-registro', url: '/layout/?type=contacts', ready: 'h2' },
  { id: 'administrar-vistas', url: '/views/', ready: '.pill' },
  { id: 'configuracion', url: '/settings/', ready: 'h2' },
  { id: 'datos', url: '/data/', ready: 'h1' },
  { id: 'datos-importar', url: '/data/import/?from=contacts', ready: 'h1' },
  { id: 'segmentos', url: '/segments/', ready: '.table' },
  { id: 'segmento-crear', url: '/segments/editor/', ready: 'h1' },
  { id: 'bandeja', url: '/inbox/', ready: 'h1' },
  { id: 'llamadas', url: '/calls/', ready: 'h1' },
  { id: 'marketing-preferencias', url: '/marketing/preferences/', ready: 'h1' },
  { id: 'marketing-correo', url: '/marketing/email/', ready: '.table' },
  { id: 'plantillas', url: '/templates/', ready: '.table' },
  { id: 'fragmentos', url: '/snippets/', ready: '.table' },
  { id: 'secuencias', url: '/sequences/', ready: 'h1' },
  { id: 'secuencia-crear', url: '/sequences/create/', ready: 'h1' },
  { id: 'workflows', url: '/automation/', ready: '.table' },
  { id: 'workflow-editor', url: '/automation/editor/?id=d9000000-0000-4000-8000-000000000003', ready: 'main' },
  { id: 'workflow-crear', url: '/automation/create/', ready: 'h1' },
];

const browser = await chromium.launch();
const desbordes = [];
const errConsola = [];

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  const page = await browser.newPage({ viewport: vp });
  for (const r of RUTAS) {
    const errs = [];
    const onC = (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); };
    const onP = (e) => errs.push(String(e.message || e).slice(0, 120));
    page.on('console', onC); page.on('pageerror', onP);
    try {
      await page.goto('http://localhost:4173' + r.url, { waitUntil: 'load' });
      await page.locator(r.ready).first().waitFor({ state: 'visible', timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      const m = await page.evaluate(() => ({
        docW: document.documentElement.scrollWidth,
        win: window.innerWidth,
      }));
      if (m.docW > m.win) desbordes.push(`${r.id} @${vp.width}: docW=${m.docW} (exceso ${m.docW - m.win}px)`);
      if (errs.length) errConsola.push(`${r.id} @${vp.width}: ${errs.join(' | ')}`);
    } catch (e) {
      errConsola.push(`${r.id} @${vp.width}: FALLO CARGA ${String(e.message).split('\n')[0].slice(0, 100)}`);
    }
    page.off('console', onC); page.off('pageerror', onP);
  }
  await page.close();
}

// Remedición de hallazgos concretos
const med = {};
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  // Informes @1280: 4.ª tarjeta KPI
  await page.goto('http://localhost:4173/reports/');
  await page.locator('.card').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
  med.informes1280 = await page.evaluate(() => {
    const kpis = [...document.querySelectorAll('.kpi')];
    const k4 = kpis[3];
    return {
      nKpis: kpis.length,
      k4right: k4 ? Math.round(k4.getBoundingClientRect().right) : null,
      docW: document.documentElement.scrollWidth,
      win: window.innerWidth,
    };
  });
  // Plantillas @1280: tabla
  await page.goto('http://localhost:4173/templates/');
  await page.locator('.table').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
  med.plantillas1280 = await page.evaluate(() => {
    const wrap = document.querySelector('.tpls__main .table-wrap');
    const table = document.querySelector('.tpls__main .table');
    return {
      wrapW: wrap ? Math.round(wrap.getBoundingClientRect().width) : null,
      tableW: table ? Math.round(table.getBoundingClientRect().width * 10) / 10 : null,
      docW: document.documentElement.scrollWidth,
      win: window.innerWidth,
    };
  });
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:4173/deals/record/?id=1');
  await page.locator('h1').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
  med.negocioFicha1440 = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').includes('Agregar elemento de pedido'));
    const card = btn ? btn.closest('.card') : null;
    const grid = document.querySelector('.record');
    return {
      btnRight: btn ? Math.round(btn.getBoundingClientRect().right) : null,
      cardRight: card ? Math.round(card.getBoundingClientRect().right) : null,
      docW: document.documentElement.scrollWidth,
      gridCols: grid ? getComputedStyle(grid).gridTemplateColumns : null,
    };
  });
  await page.close();
}

await browser.close();
console.log(JSON.stringify({ desbordes, errConsola, med }, null, 2));
