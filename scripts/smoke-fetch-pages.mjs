// Prueba de src/fetch-pages.js: descarga paginada en paralelo (node scripts/smoke-fetch-pages.mjs).
import assert from 'node:assert/strict';
import { fetchAllPages } from '../src/fetch-pages.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Fake table: rows 1..n by id, PostgREST-like range(from, to) inclusive, optional latency and failure.
function table(n, { latency = 5, failAt = -1, failTimes = Infinity, throwAt = -1, growBy = 0, noCount = false } = {}) {
  let fails = 0; let throws = 0;
  let rows = Array.from({ length: n }, (_, i) => ({ id: i + 1 }));
  const stats = { calls: 0, inFlight: 0, maxInFlight: 0 };
  const build = async (from, to, withCount) => {
    stats.calls += 1; stats.inFlight += 1; stats.maxInFlight = Math.max(stats.maxInFlight, stats.inFlight);
    await sleep(latency);
    stats.inFlight -= 1;
    if (from === failAt && fails < failTimes) { fails += 1; return { data: null, error: new Error('timeout 8s') }; }
    if (from === throwAt && throws < 1) { throws += 1; throw new TypeError('Failed to fetch'); }
    const res = { data: rows.slice(from, to + 1), error: null, count: withCount && !noCount ? rows.length : null };
    if (withCount && growBy) rows = rows.concat(Array.from({ length: growBy }, (_, i) => ({ id: n + i + 1 })));
    return res;
  };
  return { build, stats };
}
const ids = (rows) => rows.map((r) => r.id);
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
let ok = 0;
async function caso(nombre, fn) { await fn(); ok += 1; console.log('OK  ', nombre); }

await caso('tabla grande (51,741 filas): todas, en orden, sin repetir', async () => {
  const t = table(51741, { latency: 1 });
  const rows = await fetchAllPages(t.build);
  assert.deepEqual(ids(rows), range(51741));
  assert.equal(t.stats.calls, 52);
  assert.ok(t.stats.maxInFlight <= 6 && t.stats.maxInFlight > 1, `simultáneas=${t.stats.maxInFlight}`);
});
await caso('tabla vacía', async () => { const t = table(0); assert.deepEqual(await fetchAllPages(t.build), []); assert.equal(t.stats.calls, 1); });
await caso('menos de una página', async () => { const t = table(999); assert.equal((await fetchAllPages(t.build)).length, 999); assert.equal(t.stats.calls, 1); });
await caso('exactamente una página', async () => { const t = table(1000); assert.deepEqual(ids(await fetchAllPages(t.build)), range(1000)); });
await caso('múltiplo exacto de la página (3000)', async () => { const t = table(3000); assert.deepEqual(ids(await fetchAllPages(t.build)), range(3000)); assert.equal(t.stats.calls, 4); }); // 3 llenas + 1 de confirmación (igual que la versión secuencial)
const R = { delay: 1 };
await caso('error permanente en una página intermedia → rechaza tras 2 reintentos', async () => {
  const t = table(10000, { failAt: 5000 });
  await assert.rejects(fetchAllPages(t.build, R), /timeout/);
});
await caso('error permanente en la primera página → rechaza tras 2 reintentos', async () => {
  const t = table(10, { failAt: 0 });
  await assert.rejects(fetchAllPages(t.build, R), /timeout/);
  assert.equal(t.stats.calls, 3);
});
await caso('falla pasajera (1 vez) en una página → se reintenta y llegan todas', async () => {
  const t = table(10000, { failAt: 5000, failTimes: 1 });
  assert.deepEqual(ids(await fetchAllPages(t.build, R)), range(10000));
});
await caso('falla pasajera (2 veces) en la primera página → se reintenta y llegan todas', async () => {
  const t = table(2500, { failAt: 0, failTimes: 2 });
  assert.deepEqual(ids(await fetchAllPages(t.build, R)), range(2500));
});
await caso('excepción de red (Failed to fetch) → se reintenta', async () => {
  const t = table(4000, { throwAt: 2000 });
  assert.deepEqual(ids(await fetchAllPages(t.build, R)), range(4000));
});
await caso('sin conteo: lee hasta una página corta, como antes', async () => {
  const t = table(2500, { noCount: true });
  assert.deepEqual(ids(await fetchAllPages(t.build)), range(2500));
  assert.equal(t.stats.maxInFlight, 1);
});
await caso('filas nuevas durante la descarga: también llegan', async () => {
  const t = table(2000, { growBy: 1500 });
  assert.deepEqual(ids(await fetchAllPages(t.build)), range(3500));
});
await caso('más rápido que una tras otra (52 páginas de 20 ms)', async () => {
  const t = table(51741, { latency: 20 });
  const t0 = Date.now(); await fetchAllPages(t.build); const par = Date.now() - t0;
  console.log(`      en paralelo ${par} ms vs ~${52 * 20} ms una tras otra`);
  assert.ok(par < 52 * 20 / 3);
});
console.log(`\n${ok} casos OK`);
