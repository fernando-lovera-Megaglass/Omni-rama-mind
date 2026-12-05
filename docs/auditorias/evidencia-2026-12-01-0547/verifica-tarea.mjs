// Verificación puntual (solo lectura): ficha de tarea, botones «Notas/Recordatorio/Repetir»
import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 120)));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
await page.goto('http://localhost:4173/tasks/record/?id=1', { waitUntil: 'load' });
await page.locator('h1').first().waitFor({ state: 'visible', timeout: 15000 });
await page.waitForTimeout(400);
const botones = await page.evaluate(() =>
  [...document.querySelectorAll('button')]
    .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim())
    .filter((t) => /notas|recordatorio|repetir/i.test(t))
);
const enlaces = await page.evaluate(() =>
  [...document.querySelectorAll('a')]
    .map((a) => (a.textContent || '').replace(/\s+/g, ' ').trim())
    .filter((t) => /notas|recordatorio|repetir/i.test(t))
);
console.log(JSON.stringify({ botones, enlaces, errs }, null, 2));
await browser.close();
