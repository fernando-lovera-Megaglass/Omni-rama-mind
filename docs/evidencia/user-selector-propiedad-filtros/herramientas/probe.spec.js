// Sondeo: el menú del selector dentro del cajón «Todos los filtros» — ¿el cuerpo del cajón se desplaza hasta mostrarlo entero?
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const OUT = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-selector-propiedad-filtros';

test('menú visible entero al desplazar el cuerpo del cajón', async ({ page }) => {
  const w = page.viewportSize().width;
  await page.goto('/deals/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible' });
  await page.locator('.quickbar .icon-btn[data-action="advanced"]').click();
  await expect(page.locator('#adv-drawer')).toHaveClass(/is-open/);
  await page.waitForTimeout(300);
  const row = page.locator('#adv-drawer .advc').first();
  await row.locator('.psel__btn').click();
  await expect(row.locator('.psel__panel')).toBeVisible();
  const info = await page.evaluate(() => {
    const body = document.querySelector('#adv-drawer .drawer__body');
    const panel = document.querySelector('#adv-drawer .advc .psel__panel');
    const before = { scrollTop: body.scrollTop, scrollHeight: body.scrollHeight, clientHeight: body.clientHeight, overflow: getComputedStyle(body).overflowY };
    body.scrollTop = body.scrollHeight;
    const b = body.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    return { before, after: { scrollTop: body.scrollTop, bodyTop: Math.round(b.top), bodyBottom: Math.round(b.bottom), panelTop: Math.round(p.top), panelBottom: Math.round(p.bottom) }, panelInside: p.bottom <= b.bottom + 1 && p.top >= b.top - 1, drawerPanelOverflow: getComputedStyle(document.querySelector('#adv-drawer .drawer__panel')).overflow };
  });
  console.log(`[probe ${w}]`, JSON.stringify(info));
  await page.screenshot({ path: `${OUT}/despues-menu-abierto-desplazado-${w}.png` });
  expect(info.panelInside).toBe(true);
});
