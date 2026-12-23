// Prueba de src/fetch-pages.js con el cliente real de supabase-js y una red simulada tipo PostgREST
// (node scripts/smoke-fetch-pages-supabase.mjs): mismas consultas que arma fetchTable en src/data.js.
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { fetchAllPages } from '../src/fetch-pages.js';

const N = 51741;
const peticiones = [];
let enVuelo = 0; let maxEnVuelo = 0;
async function fakeFetch(url, init = {}) {
  const u = new URL(String(url));
  const h = new Headers(init.headers);
  const off = Number(u.searchParams.get('offset') || 0);
  const lim = Number(u.searchParams.get('limit'));
  peticiones.push({ path: u.pathname, params: Object.fromEntries(u.searchParams), prefer: h.get('Prefer') || '' });
  enVuelo += 1; maxEnVuelo = Math.max(maxEnVuelo, enVuelo);
  await new Promise((r) => setTimeout(r, 10));
  enVuelo -= 1;
  const filas = Array.from({ length: Math.max(0, Math.min(lim, N - off)) }, (_, i) => ({ id: off + i + 1 }));
  const cuenta = /count=exact/.test(h.get('Prefer') || '') ? N : '*';
  return new Response(JSON.stringify(filas), { status: 200, headers: { 'Content-Type': 'application/json', 'Content-Range': `${off}-${off + filas.length - 1}/${cuenta}` } });
}
const supabase = createClient('http://localhost:54321', 'anon-de-prueba', { global: { fetch: fakeFetch }, auth: { persistSession: false } });

const type = 'deals';
const rows = await fetchAllPages((from, to, withCount) => {
  let q = supabase.from(type).select('*', withCount ? { count: 'exact' } : undefined);
  q = q.is('deleted_at', null);
  return q.order('id').range(from, to);
});
assert.equal(rows.length, N);
assert.deepEqual(rows.map((r) => r.id), Array.from({ length: N }, (_, i) => i + 1));
assert.equal(peticiones.length, 52);
assert.match(peticiones[0].prefer, /count=exact/);
assert.ok(peticiones.slice(1).every((p) => !/count=exact/.test(p.prefer)), 'solo la primera pide el conteo');
assert.ok(peticiones.every((p) => p.path === '/rest/v1/deals' && p.params.deleted_at === 'is.null' && p.params.order === 'id.asc' && p.params.select === '*'));
assert.ok(maxEnVuelo > 1 && maxEnVuelo <= 6, `simultáneas=${maxEnVuelo}`);
console.log(`OK   supabase-js: ${rows.length} filas en orden, ${peticiones.length} peticiones, máx ${maxEnVuelo} simultáneas, filtro deleted_at y orden por id`);
