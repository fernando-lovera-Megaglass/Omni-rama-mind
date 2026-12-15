// Sondas puntuales de la auditoría: errores de consola en ficha de tarea y
// comportamiento de scroll de los contenedores marcados por el detector.
import { chromium } from '@playwright/test';

const run = async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX', colorScheme: 'light' });
  const page = await ctx.newPage();

  // 1) Ficha de tarea: «Notas +», «Recordatorio +», «Repetir +»
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  await page.goto('http://localhost:4174/tasks/record/?id=1');
  await page.locator('h1:visible').first().waitFor();
  await page.waitForTimeout(400);
  for (const name of ['Notas +', 'Recordatorio +', 'Repetir +']) {
    const before = errs.length;
    const btn = page.locator(`button:has-text("${name}")`).first();
    if (await btn.count()) {
      await btn.click().catch((e) => errs.push(`click ${name}: ${String(e).slice(0, 80)}`));
      await page.waitForTimeout(300);
      console.log(`tareas-ficha "${name}": ${errs.length > before ? 'ERROR → ' + errs[errs.length - 1] : 'sin error'}`);
    } else console.log(`tareas-ficha "${name}": botón no encontrado`);
  }

  // 2) Marketing › Correo: ¿el table-wrap se puede desplazar o corta contenido?
  await page.goto('http://localhost:4174/marketing/email/');
  await page.locator('.table:visible').first().waitFor();
  await page.waitForTimeout(400);
  const mkt = await page.evaluate(() => {
    const wrap = document.querySelector('main .table-wrap');
    if (!wrap) return { existe: false };
    const cs = getComputedStyle(wrap);
    const r = wrap.getBoundingClientRect();
    return { existe: true, overflowX: cs.overflowX, clientWidth: wrap.clientWidth, scrollWidth: wrap.scrollWidth, rectW: Math.round(r.width), viewport: document.documentElement.clientWidth, canScroll: wrap.scrollWidth > wrap.clientWidth, hasBarClass: wrap.className };
  });
  console.log('marketing-correo table-wrap:', JSON.stringify(mkt));

  // 3) Datos › monitor: mismo sondeo
  await page.goto('http://localhost:4174/data/');
  await page.locator('h1:visible').first().waitFor();
  await page.waitForTimeout(400);
  const dint = await page.evaluate(() => {
    const wrap = document.querySelector('.dint__tablewrap');
    if (!wrap) return { existe: false };
    const cs = getComputedStyle(wrap);
    return { existe: true, overflowX: cs.overflowX, clientWidth: wrap.clientWidth, scrollWidth: wrap.scrollWidth, canScroll: wrap.scrollWidth > wrap.clientWidth, isOverflowing: wrap.classList.contains('is-overflowing') };
  });
  console.log('datos monitor wrap:', JSON.stringify(dint));

  // 4) Importar: textarea de «Pega los datos»
  await page.goto('http://localhost:4174/data/import/?from=contacts');
  await page.locator('h1:visible').first().waitFor();
  await page.waitForTimeout(400);
  const ta = await page.evaluate(() => {
    const t = document.querySelector('#imp-paste');
    if (!t) return { existe: false };
    const cs = getComputedStyle(t);
    return { existe: true, overflowX: cs.overflowX, clientWidth: t.clientWidth, scrollWidth: t.scrollWidth, wrap: cs.whiteSpace, placeholder: (t.placeholder || '').slice(0, 60) };
  });
  console.log('importar textarea:', JSON.stringify(ta));

  // 5) Configuración: ¿las .gtabs se pueden desplazar horizontalmente?
  await page.goto('http://localhost:4174/settings/');
  await page.locator('h2:visible').first().waitFor();
  await page.waitForTimeout(400);
  const gt = await page.evaluate(() => {
    const g = document.querySelector('.gtabs');
    if (!g) return { existe: false };
    const cs = getComputedStyle(g);
    return { existe: true, overflowX: cs.overflowX, clientWidth: g.clientWidth, scrollWidth: g.scrollWidth, canScroll: g.scrollWidth > g.clientWidth, parentOverflow: getComputedStyle(g.parentElement).overflowX };
  });
  console.log('configuracion gtabs:', JSON.stringify(gt));

  // 6) Informes a 1280: confirmar corte del 4º KPI
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('http://localhost:4174/reports/');
  await page.locator('.card:visible').first().waitFor();
  await page.waitForTimeout(400);
  const kpi = await page.evaluate(() => {
    const kpis = [...document.querySelectorAll('main .kpi')];
    return kpis.map((k) => { const r = k.getBoundingClientRect(); return { label: (k.querySelector('.kpi__label') || {}).textContent, right: Math.round(r.right), vw: document.documentElement.clientWidth }; });
  });
  console.log('informes kpis @1280:', JSON.stringify(kpi));

  await browser.close();
};
run().catch((e) => { console.error(e); process.exit(1); });
