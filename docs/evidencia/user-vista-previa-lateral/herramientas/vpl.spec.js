// Temporal, fuera del repo. user-vista-previa-lateral. FASE=antes|despues: abre el panel de vista previa del
// primer contacto de la lista, mide sus elementos y toma las capturas de evidencia (lista con el panel abierto
// y recorte del panel) a 1440 y 1280.
import fs from 'node:fs';
import { test, expect } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/tests/fixtures.js';

const FASE = process.env.FASE || 'antes';
const EVID = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/docs/evidencia/user-vista-previa-lateral';
const OUT = `/tmp/vpl-w/medidas/${FASE}`;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

test('vista previa: medidas y capturas', async ({ page }, testInfo) => {
  const W = testInfo.project.use.viewport.width;
  await page.goto('/contacts/');
  await page.locator('#rows tr[data-id]').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#rows tr[data-id]').first().locator('.preview-btn').evaluate((b) => b.click());
  await page.locator('#preview.is-open').waitFor({ state: 'visible', timeout: 8000 });
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, x: Math.round(b.left), y: Math.round(b.top) }; };
    const cs = (el, props) => { if (!el) return null; const s = getComputedStyle(el); return Object.fromEntries(props.map((p) => [p, s.getPropertyValue(p)])); };
    const q = (sel) => document.querySelector(sel);
    const qa = (sel) => [...document.querySelectorAll(sel)];
    const panel = q('#preview');
    return {
      hasPreview: q('.lpage').classList.contains('has-preview'),
      lpagePad: cs(q('.lpage'), ['padding-right']),
      panel: { ...box(panel), ...cs(panel, ['width', 'top', 'right', 'bottom', 'border-radius', 'box-shadow', 'border-color']) },
      top: cs(q('.preview__top'), ['padding']),
      avatar: { ...box(q('#pv-avatar')), ...cs(q('#pv-avatar'), ['font-size']) },
      tools: qa('.preview__tools .icon-btn').map((b) => ({ text: b.textContent.trim(), html: b.innerHTML.trim().slice(0, 60), ...box(b), ...cs(b, ['font-size', 'border-radius']) })),
      name: { text: q('#pv-name').textContent, ...cs(q('#pv-name'), ['font-size', 'line-height', 'font-weight', 'margin']) },
      sub: cs(q('#pv-sub'), ['font-size', 'margin', 'color']),
      mail: { html: q('#pv-mail').innerHTML.slice(0, 200), ...cs(q('#pv-mail'), ['margin', 'gap']), copy: cs(q('#pv-mail .copy'), ['padding']), svg: cs(q('#pv-mail svg'), ['width']) },
      quickRow: { ...box(q('.preview__quick')), ...cs(q('.preview__quick'), ['display', 'gap', 'padding', 'grid-template-columns']) },
      quick: qa('.preview__quick .quick').map((b) => ({ text: b.textContent.trim(), ...box(b), ...cs(b, ['font-size', 'font-weight', 'gap']) })),
      quickIco: { ...cs(q('.preview__quick .quick__ico'), ['width', 'height', 'border-color']), svg: cs(q('.preview__quick .quick__ico svg'), ['width', 'height']) },
      aboutHead: { html: q('.preview__about-head')?.innerHTML.replace(/\s+/g, ' ').slice(0, 300), ...cs(q('.preview__about-head'), ['margin-bottom', 'gap']), title: cs(q('.preview__about-head h3, .preview__about-head .card__title, .preview__about-head strong'), ['font-size', 'font-weight']) },
      about: cs(q('.preview__about'), ['padding']),
      rows: qa('#pv-props .props__row').slice(0, 4).map((r) => ({ key: r.dataset.key, ...box(r), ...cs(r, ['display', 'padding-top', 'padding-bottom', 'border-bottom-width']), dt: cs(r.querySelector('dt'), ['font-size', 'color']), dd: cs(r.querySelector('dd'), ['margin-top', 'font-size']) })),
      rowsCount: qa('#pv-props .props__row').length,
      extra: qa('#pv-extra .pvcard').map((c) => ({ title: c.querySelector('.pvcard__title')?.textContent.trim(), ...cs(c, ['padding', 'border-top-width', 'margin']), titleCs: cs(c.querySelector('.pvcard__title'), ['font-size', 'font-weight', 'margin']), records: [...c.querySelectorAll('.pvcard__record')].map((r) => ({ html: r.innerHTML.replace(/\s+/g, ' ').slice(0, 220), ...box(r), ...cs(r, ['padding', 'gap', 'border-radius', 'border-color']), icon: cs(r.querySelector('.pvcard__record-icon'), ['padding', 'border-radius', 'background-color']) })) })),
      foot: { ...cs(q('.preview__foot'), ['padding']), btn: { cls: q('#pv-open')?.className, ...box(q('#pv-open')), ...cs(q('#pv-open'), ['height', 'border-radius', 'background-color', 'color', 'font-size', 'font-weight']) } },
      body: cs(q('.preview__body'), ['overflow-y']),
    };
  });
  fs.writeFileSync(`${OUT}/contacto-${W}.json`, JSON.stringify(m, null, 1));
  await page.screenshot({ path: `${EVID}/${FASE}-lista-con-panel-${W}.png`, animations: 'disabled', caret: 'hide' });
  await page.locator('#preview').screenshot({ path: `${EVID}/${FASE}-panel-recorte-${W}.png`, animations: 'disabled' });
  // el panel entero (desplazando su cuerpo): captura del cuerpo con las tarjetas de asociación
  await page.locator('#pv-extra').scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(200);
  await page.locator('#preview').screenshot({ path: `${EVID}/${FASE}-panel-asociaciones-recorte-${W}.png`, animations: 'disabled' });
  expect(m.hasPreview).toBe(true);
});
