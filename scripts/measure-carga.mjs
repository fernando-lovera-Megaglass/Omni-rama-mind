// Medición de la carga de Omni con datos reales (ronda «Rendimiento», pedido del usuario 29-dic-2026).
//
// Abre Omni en un navegador (Chromium de Playwright) contra el proyecto real de Supabase con un usuario SMOKE
// desechable (scripts/smoke-live.mjs: invitación + auth.users + team_members, eliminado al final) y cuenta, por
// tabla, cuántas peticiones, filas y MB de JSON descarga cada pantalla: la ficha de un contacto, la lista de
// contactos y el buscador de destinatarios del compositor. Solo LEE (SELECT a través de PostgREST); no escribe
// ningún registro. Guarda el resultado en docs/evidencia/user-arquitectura-carga-servidor/medicion-<etiqueta>.json
// y .md, con una captura de cada pantalla (texto desenfocado: los datos son reales) y el panel de cifras encima.
//
//   node scripts/measure-carga.mjs --label antes      (código anterior a la ronda)
//   node scripts/measure-carga.mjs --label despues    (código de la ronda)
//
// Requisitos: app/.env (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) y app/.supabase-mgmt-token. Nada se imprime.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright';
import { loadEnv, startLiveSession, removeLiveUser, sql } from './smoke-live.mjs';
import { hasMgmtToken } from './mgmt-sql.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const label = opt('label', 'medicion');
const port = Number(opt('port', '4713'));
// --phase 1 (default): record page, recipient search, contacts list. --phase 2: record page with its duplicates
// card, the top bar's global search and the tasks page. --out <dir> (relative to app/) for the files.
const phase = Number(opt('phase', '1'));
const outDir = resolve(app, opt('out', phase === 2 ? 'docs/evidencia/user-arquitectura-fase-2' : 'docs/evidencia/user-arquitectura-carga-servidor'));
const MB = (bytes) => (bytes / 1048576).toFixed(2).replace('.', ',');

if (!loadEnv() || !hasMgmtToken()) { console.error('FAIL: faltan app/.env o app/.supabase-mgmt-token'); process.exit(2); }
const ref = new URL(process.env.VITE_SUPABASE_URL).hostname.split('.')[0];
const { supabase } = await import(resolve(app, 'src/supabaseClient.js'));

// A contact with a company and a few deals: a typical record page (the id is not printed).
const pick = await sql(`select c.id from public.contacts c join public.deals d on d.contact_id = c.id and d.deleted_at is null
  where c.deleted_at is null and c.company_id is not null group by c.id having count(*) between 2 and 6 order by c.id limit 1`);
const contactId = pick && pick[0] && pick[0].id;
if (!contactId) { console.error('FAIL: no se encontró un contacto con empresa y negocios'); process.exit(2); }

// The production build (`npm run build` first; Vite bakes app/.env into it) served by `vite preview`: started
// here and stopped at the end, never left running. A build is a snapshot: editing src/ meanwhile changes nothing.
const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: app, stdio: ['ignore', 'pipe', 'pipe'] });
const stop = () => { try { server.kill('SIGTERM'); } catch { /* already gone */ } };
process.on('exit', stop);
await new Promise((ok, ko) => {
  const t = setTimeout(() => ko(new Error('el servidor no arrancó')), 60000);
  const tryIt = () => fetch(`http://localhost:${port}/`).then(() => { clearTimeout(t); ok(); }, () => setTimeout(tryIt, 300));
  tryIt();
});

let session = null;
let browser = null;
const result = { label, when: new Date().toISOString(), screens: {} };
try {
  session = await startLiveSession('carga', supabase);
  const { data: { session: auth } } = await supabase.auth.getSession();
  if (!auth) throw new Error('sin sesión en el cliente');
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-MX', colorScheme: 'light' });
  // The browser gets the same session (supabase-js keeps it in localStorage under sb-<ref>-auth-token).
  await context.addInitScript(([key, value]) => { localStorage.setItem(key, value); }, [`sb-${ref}-auth-token`, JSON.stringify(auth)]);
  const page = await context.newPage();

  // Console errors of the pages (a failed query shows up here) and every PostgREST response: table, rows and JSON bytes.
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  result.errors = errors;
  let log = [];
  let t0 = Date.now();
  page.on('response', async (res) => {
    const url = res.url();
    if (!url.includes('/rest/v1/')) return;
    const table = url.split('/rest/v1/')[1].split('?')[0];
    let bytes = 0; let rows = 0;
    try {
      const body = await res.body();
      bytes = body.length;
      try { const j = JSON.parse(body.toString('utf8')); rows = Array.isArray(j) ? j.length : j && typeof j === 'object' ? 1 : 0; } catch { rows = 0; }
    } catch { /* body unavailable (preflight) */ }
    if (res.request().method() === 'HEAD' || res.request().method() === 'OPTIONS') return;
    const range = res.headers()['content-range'] || '';
    const timing = res.request().timing();
    log.push({ table, rows, bytes, query: decodeURIComponent(url.split('?')[1] || '').slice(0, 160), range, at: Date.now() - t0, ms: timing && timing.responseEnd > 0 ? Math.round(timing.responseEnd) : null });
  });
  const settle = async () => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500); await page.waitForLoadState('networkidle'); };
  const summarize = (name, started) => {
    const byTable = {};
    log.forEach((e) => { const t = byTable[e.table] ||= { requests: 0, rows: 0, bytes: 0 }; t.requests += 1; t.rows += e.rows; t.bytes += e.bytes; });
    const total = Object.values(byTable).reduce((s, t) => ({ requests: s.requests + t.requests, rows: s.rows + t.rows, bytes: s.bytes + t.bytes }), { requests: 0, rows: 0, bytes: 0 });
    // The slowest requests (server time of each, ms) and when each one answered (ms since the navigation).
    const slowest = [...log].sort((a, b) => (b.ms || 0) - (a.ms || 0)).slice(0, 8).map((e) => `${e.table} ${e.ms} ms (${e.query.slice(0, 80)})`);
    result.screens[name] = { ms: Date.now() - started, total, byTable, slowest, queries: log.map((e) => `[${e.at} ms, ${e.ms} ms] ${e.table}?${e.query}`) };
    return { total, byTable };
  };
  // Blur the real data and lay the figures over the page before the capture.
  const capture = async (name, title, { total, byTable }) => {
    const sorted = Object.entries(byTable).sort((a, b) => b[1].bytes - a[1].bytes);
    const rest = sorted.slice(12);
    const lines = sorted.slice(0, 12).map(([t, v]) => `${t}: ${v.requests} pet. · ${v.rows} filas · ${MB(v.bytes)} MB`);
    if (rest.length) lines.push(`… y ${rest.length} tablas más: ${rest.reduce((s, [, v]) => s + v.requests, 0)} pet. · ${rest.reduce((s, [, v]) => s + v.rows, 0)} filas · ${MB(rest.reduce((s, [, v]) => s + v.bytes, 0))} MB`);
    await page.evaluate(([title, lines, totalLine]) => {
      const style = document.createElement('style');
      style.textContent = '#record-root, #list-root, #compose, .snipac { filter: blur(6px); } #carga-medida { position: fixed; top: 64px; right: 24px; z-index: 99999; background: #fff; color: #33475b; border: 1px solid #cbd6e2; border-radius: 4px; padding: 12px 16px; font: 13px/1.5 -apple-system, "Segoe UI", sans-serif; box-shadow: 0 4px 16px rgba(0,0,0,.15); min-width: 360px; } #carga-medida h2 { margin: 0 0 6px; font-size: 14px; } #carga-medida strong { display: block; margin-top: 6px; }';
      document.head.appendChild(style);
      const box = document.createElement('div');
      box.id = 'carga-medida';
      box.innerHTML = `<h2>${title}</h2>${lines.map((l) => `<div>${l}</div>`).join('')}<strong>${totalLine}</strong>`;
      document.body.appendChild(box);
    }, [title, lines, `Total: ${total.requests} peticiones · ${total.rows} filas · ${MB(total.bytes)} MB de JSON`]);
    await page.screenshot({ path: resolve(outDir, `${label}-${name}.png`), fullPage: false });
    await page.evaluate(() => { document.getElementById('carga-medida')?.remove(); });
  };

  // 1) The record page of a contact.
  log = []; t0 = Date.now();
  await page.goto(`http://localhost:${port}/contacts/record/?id=${contactId}`, { waitUntil: 'load', timeout: 300000 });
  await page.locator('#rec-name').waitFor({ timeout: 300000 });
  await settle();
  const ficha = summarize('ficha-contacto', t0);
  // Phase 2: the «Duplicados» card (Calidad de los datos) must run its real check, and SQL says how many records
  // share the e-mail or the name.
  if (phase === 2) {
    const dupText = await page.locator('[data-lcard="duplicates"]').first().textContent().catch(() => '');
    const dupSql = await sql(`select count(*) as n from public.contacts c, (select name, email from public.contacts where id = ${contactId}) me where c.deleted_at is null and c.id <> ${contactId} and ((me.email <> '' and lower(c.email) = lower(me.email)) or (me.name <> '' and lower(c.name) = lower(me.name)))`);
    result.screens['ficha-contacto'].duplicados = { tarjeta: String(dupText || '').replace(/\s+/g, ' ').trim().slice(0, 160), sql: Number(dupSql && dupSql[0] && dupSql[0].n) || 0 };
  }
  // The association cards must show what SQL counts for that contact (companies by contact_companies + its
  // primary; deals and tickets by contact_id or their assoc_contacts).
  const cardCount = async (kind) => { const t = await page.locator(`.card--assoc[data-kind="${kind}"] .card__toggle`).first().textContent().catch(() => ''); const m = /\((\d+)\)/.exec(t || ''); return m ? Number(m[1]) : null; };
  const sqlCount = async (q) => { const r = await sql(q); return Number(r && r[0] && r[0].n) || 0; };
  const own = (table) => `select count(*) as n from public.${table} where deleted_at is null and (contact_id = ${contactId} or extra->'assoc_contacts' @> to_jsonb(array[${contactId}]::bigint[]))`;
  const checks = {
    companies: { shown: await cardCount('companies'), sql: await sqlCount(`select count(distinct x) as n from (select company_id as x from public.contact_companies where contact_id = ${contactId} union select company_id from public.contacts where id = ${contactId} and company_id is not null) s join public.companies c on c.id = s.x and c.deleted_at is null`) },
    deals: { shown: await cardCount('deals'), sql: await sqlCount(own('deals')) },
    tickets: { shown: await cardCount('tickets'), sql: await sqlCount(own('tickets')) },
  };
  result.screens['ficha-contacto'].cards = checks;
  await capture('ficha-contacto', `Ficha de contacto (${label})`, ficha);

  if (phase === 2) {
    // 2) The global search of the top bar («mar», three letters: the trigram indexes need three) from that record.
    log = []; t0 = Date.now();
    await page.locator('#global-search input').click();
    await page.keyboard.type('mar', { delay: 80 });
    await page.locator('#global-results a').first().waitFor({ timeout: 300000 }).catch(() => {});
    await settle();
    const global = summarize('busqueda-global', t0);
    result.screens['busqueda-global'].items = await page.locator('#global-results a').count();
    await capture('busqueda-global', `Búsqueda global «mar» (${label})`, global);
    await page.keyboard.press('Escape');
    // 3) The tasks page (one of the pages that kept the full bootstrap in phase 1).
    log = []; t0 = Date.now();
    await page.goto(`http://localhost:${port}/tasks/`, { waitUntil: 'load', timeout: 300000 });
    await page.locator('#list-root .table, #list-root table').first().waitFor({ timeout: 300000 });
    await settle();
    const tareas = summarize('pagina-tareas', t0);
    await capture('pagina-tareas', `Página de tareas (${label})`, tareas);
  }
  if (phase === 1) {
  // 2) The recipient search of the composer, from that record.
  log = []; t0 = Date.now();
  await page.locator('.quick[data-action="email"]').click();
  await page.locator('#cmp-to').waitFor({ timeout: 30000 });
  // The composer re-renders once its e-mail accounts arrive (and turns a half-typed address into a chip): type
  // once the network is quiet, key by key like a person.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  log = []; t0 = Date.now();
  await page.locator('#cmp-to').click();
  await page.keyboard.type('ma', { delay: 80 });
  await page.locator('.snipac.recip-ac .recip-ac__item').first().waitFor({ timeout: 20000 }).catch(() => {});
  await settle();
  const buscador = summarize('buscador-destinatarios', t0);
  result.screens['buscador-destinatarios'].items = await page.locator('.snipac.recip-ac .recip-ac__item').count();
  await capture('buscador-destinatarios', `Buscador de destinatarios «ma» (${label})`, buscador);

  // 3) The contacts list (first page).
  log = []; t0 = Date.now();
  await page.goto(`http://localhost:${port}/contacts/`, { waitUntil: 'load', timeout: 300000 });
  await page.locator('#list-root tbody tr').first().waitFor({ timeout: 300000 });
  await settle();
  const lista = summarize('lista-contactos', t0);
  await capture('lista-contactos', `Lista de contactos, primera página (${label})`, lista);
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(resolve(outDir, `medicion-${label}.json`), JSON.stringify(result, null, 2));
  const md = [`# Medición «${label}» — ${result.when}`, ''];
  for (const [name, s] of Object.entries(result.screens)) {
    md.push(`## ${name} (${s.ms} ms hasta red en reposo)`, '', '| Tabla | Peticiones | Filas | MB de JSON |', '|---|---:|---:|---:|');
    Object.entries(s.byTable).sort((a, b) => b[1].bytes - a[1].bytes).forEach(([t, v]) => md.push(`| ${t} | ${v.requests} | ${v.rows} | ${MB(v.bytes)} |`));
    md.push(`| **Total** | **${s.total.requests}** | **${s.total.rows}** | **${MB(s.total.bytes)}** |`, '');
  }
  writeFileSync(resolve(outDir, `medicion-${label}.md`), md.join('\n'));
  console.log(`[carga:${label}] OK`);
  for (const [name, s] of Object.entries(result.screens)) console.log(`  ${name}: ${s.total.requests} peticiones, ${s.total.rows} filas, ${MB(s.total.bytes)} MB, ${s.ms} ms${s.items !== undefined ? ` · ${s.items} sugerencias` : ''}`);
  console.log(`  tarjetas de la ficha (mostradas / SQL): ${Object.entries(checks).map(([k, v]) => `${k} ${v.shown} / ${v.sql}`).join(', ')}`);
  const dup = result.screens['ficha-contacto'].duplicados;
  if (dup) console.log(`  tarjeta Duplicados: «${dup.tarjeta}» · SQL: ${dup.sql} con el mismo correo o nombre`);
  console.log(`  errores de consola: ${errors.length}${errors.length ? `\n    ${errors.join('\n    ')}` : ''}`);
} catch (e) {
  console.error(`[carga:${label}] FAIL: ${e && e.message ? e.message : e}`);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (session) await removeLiveUser(session).catch((e) => console.error('limpieza del usuario SMOKE incompleta:', e.message));
  try { await supabase.auth.signOut(); } catch { /* no session */ }
  stop();
}
