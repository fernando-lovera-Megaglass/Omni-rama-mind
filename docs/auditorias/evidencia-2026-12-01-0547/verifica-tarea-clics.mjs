// Clic real en «Notas +», «Recordatorio +», «Repetir +» de la ficha de tarea (solo lectura).
import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const resultado = {};
for (const nombre of ['Notas +', 'Recordatorio +', 'Repetir +']) {
  const errs = [];
  const onP = (e) => errs.push(String(e.message || e).slice(0, 120));
  const onC = (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); };
  page.on('pageerror', onP); page.on('console', onC);
  await page.goto('http://localhost:4173/tasks/record/?id=1', { waitUntil: 'load' });
  await page.locator('h1').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
  const btn = page.locator('button', { hasText: nombre }).first();
  const visible = await btn.isVisible().catch(() => false);
  if (visible) await btn.click().catch((e) => errs.push('CLIC FALLO ' + String(e.message).slice(0, 80)));
  await page.waitForTimeout(500);
  resultado[nombre] = { visible, errs };
  page.off('pageerror', onP); page.off('console', onC);
}
console.log(JSON.stringify(resultado, null, 2));
await browser.close();
