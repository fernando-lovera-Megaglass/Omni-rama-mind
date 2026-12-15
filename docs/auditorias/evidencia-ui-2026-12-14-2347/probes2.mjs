// Segunda ronda de sondas: contenido oculto a la derecha en marketing-correo y gtabs.
import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.dirname(fileURLToPath(import.meta.url));

const run = async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX', colorScheme: 'light' })).newPage();

  await page.goto('http://localhost:4173/marketing/email/');
  await page.locator('.table:visible').first().waitFor();
  await page.waitForTimeout(400);
  await page.evaluate(() => { document.querySelector('main .table-wrap').scrollLeft = 99999; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'probe-marketing-scrolled.png') });
  const hidden = await page.evaluate(() => {
    const wrap = document.querySelector('main .table-wrap');
    const cols = [...wrap.querySelectorAll('thead th, thead .th')].map((th) => ({ text: (th.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40), right: Math.round(th.getBoundingClientRect().right) }));
    return { scrollLeft: Math.round(wrap.scrollLeft), maxScroll: wrap.scrollWidth - wrap.clientWidth, cols };
  });
  console.log('marketing oculto:', JSON.stringify(hidden, null, 1));

  await page.goto('http://localhost:4173/settings/');
  await page.locator('h2:visible').first().waitFor();
  await page.waitForTimeout(400);
  await page.evaluate(() => { document.querySelector('.gtabs').scrollLeft = 99999; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'probe-gtabs-scrolled.png') });
  const gt = await page.evaluate(() => {
    const g = document.querySelector('.gtabs');
    return { scrollLeft: Math.round(g.scrollLeft), maxScroll: g.scrollWidth - g.clientWidth, tabs: [...g.querySelectorAll('button')].map((b) => (b.textContent || '').trim()) };
  });
  console.log('gtabs scroll:', JSON.stringify(gt));

  await browser.close();
};
run().catch((e) => { console.error(e); process.exit(1); });
