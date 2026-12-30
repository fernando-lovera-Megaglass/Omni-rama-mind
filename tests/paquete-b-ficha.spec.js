// Paquete B — ficha de registro (10 hallazgos de frontend aprobados por el usuario el 14-dic-2026): tarjeta «Resumen de
// registros» de la columna derecha completa (sin badge encimado, con contenido), enlaces reales en las tarjetas de
// asociación (correo / teléfono / dominio) y texto plano en el resto, «Guías prácticas» fuera del diseño
// predeterminado y honesta, correo de la cabecera sin partir, barra de etapas con todas las etapas a la vista,
// renombrar en línea (sin window.prompt), «Acerca de este contacto / esta empresa / este negocio / este ticket», sin
// «(Lead pipeline)», correos de las tarjetas en una línea y LinkedIn solo con «Ver perfil». 1440 y 1280; sin errores
// en consola (fixtures).
import { test, expect } from './fixtures.js';

const openRecord = async (page, url) => {
  await page.goto(url);
  await expect(page.locator('h1#rec-name')).toBeVisible();
  await expect(page.locator('#rec-props .props__row').first()).toBeVisible();
};
// Por debajo de 1440 la columna derecha puede estar plegada en su riel: se abre antes de mirarla.
const openRight = async (page) => {
  if (await page.locator('.record__right .card').first().isVisible().catch(() => false)) return;
  await page.locator('.record__right .record__colbar button, .record__right button').first().click().catch(() => {});
  await expect(page.locator('.record__right .card').first()).toBeVisible();
};
const stagesGeo = (page) => page.evaluate(() => {
  const bar = document.querySelector('#rec-stages .stages');
  const br = bar.getBoundingClientRect();
  const steps = [...bar.querySelectorAll('.stages__step')];
  return {
    steps: steps.length,
    overflow: bar.scrollWidth > bar.clientWidth + 1,
    allInside: steps.every((s) => { const r = s.getBoundingClientRect(); return r.left >= br.left - 1 && r.right <= br.right + 1 && r.top >= br.top - 1 && r.bottom <= br.bottom + 1; }),
    cut: steps.filter((s) => { const l = s.querySelector('.stages__label'); return l.scrollWidth > l.clientWidth + 1; }).length,
    titles: steps.map((s) => ({ text: s.textContent.trim(), title: s.getAttribute('title') })),
  };
});

test.describe('Paquete B — ficha de contacto', () => {
  test('columna derecha: resumen completo, enlaces reales, sin guías inventadas, lead sin residuos', async ({ page }) => {
    await openRecord(page, '/contacts/record/?id=1');
    await expect(page.locator('#about-title')).toHaveText('Acerca de este contacto');
    await openRight(page);
    // 1) «Resumen de registros»: título entero, «Datos del registro» en texto muted y el mismo resumen que la tarjeta central
    const summary = page.locator('#rec-right [data-lcard="summary"]');
    await expect(summary.locator('.card__toggle')).toContainText('Resumen de registros');
    await expect(summary.locator('.ai-badge')).toHaveCount(0);
    await expect(summary.locator('.card__head .muted')).toHaveText('Datos del registro');
    await expect(summary.locator('#ai-right .ai-box__meta')).toContainText('Generado');
    const [right, middle] = await Promise.all([summary.locator('#ai-right p').allInnerTexts(), page.locator('#ai-summary p').allInnerTexts()]);
    expect(right.length).toBeGreaterThan(0);
    expect(right).toEqual(middle);
    const geo = await summary.evaluate((el) => { const t = el.querySelector('.card__toggle').getBoundingClientRect(); const m = el.querySelector('.card__head .muted').getBoundingClientRect(); const c = el.getBoundingClientRect(); return { titleInside: t.right <= c.right, noOverlap: m.left >= t.right }; });
    expect(geo).toEqual({ titleInside: true, noOverlap: true });
    // 2) + 9) Tarjeta Empresas: dominio → https:// en pestaña nueva, teléfono → tel:; ningún enlace «#»
    const companies = page.locator('.card--assoc[data-kind="companies"] .assoc-card').first();
    const domain = companies.locator('.assoc-card__row').filter({ hasText: 'dominio' }).locator('a.cell-link');
    await expect(domain).toHaveAttribute('href', /^https:\/\/cristalesnorte\.com/);
    await expect(domain).toHaveAttribute('target', '_blank');
    await expect(domain).toHaveAttribute('data-full', /cristalesnorte\.com/);
    const phone = companies.locator('.assoc-card__row').filter({ hasText: 'teléfono' }).locator('a.cell-link');
    await expect(phone).toHaveAttribute('href', /^tel:\+?\d+$/);
    await expect(page.locator('#rec-right a[href="#"]')).toHaveCount(0);
    // valores sin destino (importe, fecha) son texto plano
    const deals = page.locator('.card--assoc[data-kind="deals"] .assoc-card').first();
    if (await deals.count()) {
      const amount = deals.locator('.assoc-card__row').filter({ hasText: 'Importe' });
      await expect(amount.locator('a')).toHaveCount(0);
      await expect(amount.locator('.assoc-card__val')).toHaveCount(1);
    }
    // 3) «Guías prácticas» ya no viene en el diseño predeterminado
    await expect(page.locator('#rec-right [data-lcard="playbooks"]')).toHaveCount(0);
    expect(await page.locator('#rec-right [data-lcard]').evaluateAll((els) => els.map((e) => e.dataset.lcard))).not.toContain('playbooks');
    await expect(page.locator('[data-guide]')).toHaveCount(0);
    // 8) + 2) Lead: sin «(Lead pipeline)», el nombre es texto y el selector sigue guardando
    const lead = page.locator('#lead-box');
    await expect(lead).not.toContainText('Lead pipeline');
    await expect(lead).not.toContainText('pipeline');
    expect(await lead.locator('.lead__name').evaluate((el) => el.tagName)).toBe('SPAN');
    await lead.locator('select[data-lead="lead_stage"]').selectOption('Conectado');
    await page.reload();
    await expect(page.locator('h1#rec-name')).toBeVisible();
    await openRight(page);
    await expect(page.locator('#lead-box select[data-lead="lead_stage"]')).toHaveValue('Conectado');
  });

  test('cabecera: el correo no se parte, LinkedIn solo abre el perfil y el nombre se edita en línea', async ({ page, context }) => {
    await openRecord(page, '/contacts/record/?id=1');
    // 4) correo en una sola línea con el valor completo en title
    const mail = page.locator('#rec-mail a');
    await expect(mail).toHaveText('ana.ruiz@cristalesnorte.com');
    await expect(mail).toHaveAttribute('title', 'ana.ruiz@cristalesnorte.com');
    expect(await mail.evaluate((a) => ({ lines: a.getClientRects().length, ws: getComputedStyle(a).whiteSpace, ow: getComputedStyle(a).overflowWrap }))).toEqual({ lines: 1, ws: 'nowrap', ow: 'normal' });
    // 10) «Más» › LinkedIn: solo «Ver perfil de LinkedIn» (abre una pestaña), sin envíos simulados
    await page.locator('.quick__more > button').click();
    const li = page.locator('#more-menu .more-item__btn[data-more="linkedin"]');
    await expect(li.locator('.more-item__label')).toHaveText('Ver perfil de LinkedIn');
    await expect(page.locator('#more-menu [data-more="linkedin"][data-sub]')).toHaveCount(0);
    await expect(page.locator('#more-menu')).not.toContainText('InMail');
    await expect(page.locator('#more-menu')).not.toContainText('solicitud de conexión');
    await expect(page.locator('#more-menu [data-more="log"][data-sub="Mensaje de LinkedIn"]')).toHaveCount(1);
    await context.route('https://www.linkedin.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>LinkedIn (simulado en la prueba)</title>' })); // sin salir a la red
    const [popup] = await Promise.all([context.waitForEvent('page'), li.click()]);
    await popup.waitForLoadState('domcontentloaded');
    expect(popup.url()).toMatch(/^https:\/\/www\.linkedin\.com\/search\/results\/people\/\?keywords=Ana(%20|\+)Ruiz/);
    await popup.close();
    await page.keyboard.press('Escape');
    // 6) renombrar en línea: Nombre + Apellidos, Enter guarda, Escape y Cancelar restauran, vacío no guarda
    await page.locator('h1#rec-name .pencil').click();
    const form = page.locator('h1#rec-name form.rename');
    await expect(form).toBeVisible();
    await expect(form.locator('input[name="first"]')).toHaveValue('Ana');
    await expect(form.locator('input[name="last"]')).toHaveValue('Ruiz');
    await expect(form.locator('input[name="first"]')).toBeFocused();
    expect(await form.locator('button[type="submit"]').evaluate((b) => Math.round(b.getBoundingClientRect().height))).toBe(32);
    await page.keyboard.press('Escape');
    await expect(form).toHaveCount(0);
    await expect(page.locator('h1#rec-name')).toContainText('Ana Ruiz');
    await page.locator('h1#rec-name .pencil').click();
    await form.locator('[data-rename-cancel]').click();
    await expect(form).toHaveCount(0);
    await page.locator('h1#rec-name .pencil').click();
    await form.locator('input[name="first"]').fill('');
    await form.locator('input[name="last"]').fill('');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('.toast')).toContainText('Escribe el nombre o los apellidos');
    await expect(form).toBeVisible();
    await form.locator('input[name="first"]').fill('Ana María');
    await form.locator('input[name="last"]').fill('Ruiz');
    await form.locator('input[name="last"]').press('Enter');
    await expect(form).toHaveCount(0);
    await expect(page.locator('h1#rec-name')).toContainText('Ana María Ruiz');
    await expect(page.locator('.toast')).toContainText('Guardado');
    await page.reload();
    await expect(page.locator('h1#rec-name')).toContainText('Ana María Ruiz');
  });
});

test.describe('Paquete B — empresa, negocio y ticket', () => {
  test('empresa: «Acerca de esta empresa», dominio de la cabecera entero, correos de las tarjetas en una línea, nombre en línea', async ({ page }) => {
    await openRecord(page, '/companies/record/?id=1');
    await expect(page.locator('#about-title')).toHaveText('Acerca de esta empresa');
    const mail = page.locator('#rec-mail a');
    await expect(mail).toHaveAttribute('title', /cristalesnorte\.com/);
    expect(await mail.evaluate((a) => a.getClientRects().length)).toBe(1);
    await openRight(page);
    const contacts = page.locator('.card--assoc[data-kind="contacts"] .assoc-card').first();
    const email = contacts.locator('.assoc-card__row').filter({ hasText: 'Correo' }).locator('a.cell-link');
    await expect(email).toHaveAttribute('href', /^mailto:/);
    expect(await email.evaluate((a) => { const t = a.querySelector('.cell-link__text'); return { lines: t.getClientRects().length, ws: getComputedStyle(t).whiteSpace, to: getComputedStyle(t).textOverflow, full: a.dataset.full.includes('@') }; })).toEqual({ lines: 1, ws: 'nowrap', to: 'ellipsis', full: true });
    await expect(page.locator('#rec-right a[href="#"]')).toHaveCount(0);
    // renombrar: editor de la cabecera con etiqueta por campo (Nombre, Dominio, Sector como select, Ciudad,
    // Teléfono), como el popover del nombre en HubSpot (pedido del usuario, 30-dic-2026)
    await page.locator('h1#rec-name .pencil').click();
    const form = page.locator('h1#rec-name form.rename');
    await expect(form.locator('input')).toHaveCount(4);
    await expect(form.locator('select[name="industry"]')).toHaveCount(1);
    await expect(form.locator('.rename__label')).toHaveText(['Nombre', 'Dominio de la empresa', 'Sector', 'Ciudad', 'Número de teléfono']);
    await expect(form.locator('input[name="name"]')).toHaveValue(/\S/);
    await form.locator('input[name="name"]').fill('Cristales Norte SA');
    await form.locator('input[name="name"]').press('Enter');
    await expect(form).toHaveCount(0);
    await expect(page.locator('h1#rec-name')).toContainText('Cristales Norte SA');
  });

  test('negocio: «Acerca de este negocio» y todas las etapas a la vista; una etapa sigue cambiando al pulsarla', async ({ page }) => {
    await openRecord(page, '/deals/record/?id=1');
    await expect(page.locator('#about-title')).toHaveText('Acerca de este negocio');
    const g = await stagesGeo(page);
    expect(g.steps).toBeGreaterThanOrEqual(2);
    expect(g.overflow).toBe(false);
    expect(g.allInside).toBe(true);
    expect(g.cut).toBe(0);
    for (const t of g.titles) expect(t.title).toBe(t.text);
    const second = page.locator('#rec-stages .stages__step').nth(1);
    const key = await second.getAttribute('data-stage');
    await second.click();
    await expect(page.locator('#rec-stages .stages__step.is-current')).toHaveAttribute('data-stage', key);
  });

  test('ticket: «Acerca de este ticket» y los 7 estados del pipeline a la vista, sin cortes ni scroll invisible', async ({ page }) => {
    await openRecord(page, '/tickets/record/?id=1');
    await expect(page.locator('#about-title')).toHaveText('Acerca de este ticket');
    await expect(page.locator('.stages__note')).toContainText('Cotizaciones Proyectos');
    const g = await stagesGeo(page);
    expect(g.steps).toBe(7);
    expect(g.overflow).toBe(false);
    expect(g.allInside).toBe(true);
    expect(g.cut).toBe(0);
    expect(g.titles.map((t) => t.text)).toContain('Generación de cotizacion');
    for (const t of g.titles) expect(t.title).toMatch(new RegExp(`^${t.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} · Estado (abierto|cerrado)$`));
  });

  test('editor de diseño: la tarjeta «Acerca de» se llama por su objeto y «Guías prácticas» no viene preinstalada', async ({ page }) => {
    await page.goto('/layout/?type=contacts');
    await expect(page.locator('h2').first()).toBeVisible();
    await expect(page.locator('body')).toContainText('Acerca de este contacto');
    await expect(page.locator('body')).not.toContainText('Acerca de este objeto');
    // colocadas en la columna derecha de la vista predeterminada: sin «Guías prácticas»; sigue en el catálogo (menú «+»)
    const placed = await page.locator('.llist[data-zone="right"] .lcard[data-card]').evaluateAll((els) => els.map((e) => e.dataset.card));
    expect(placed.length).toBeGreaterThan(0);
    expect(placed).not.toContain('playbooks');
    expect(await page.locator('button[data-lc="add"][data-card="playbooks"]').count()).toBeGreaterThanOrEqual(1);
  });
});
