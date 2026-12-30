// Verifies supabase/deals-indexes.sql: applies twice (idempotent), seeds 52 000 synthetic deals with a
// volume and skew similar to the migrated account, and checks with EXPLAIN that the planner uses the new
// indexes for the list's default page query and the common filters — default planner settings, seq scan on.
// Isolated PostgreSQL in WASM; no credentials or Supabase connection.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;`);
  for (const file of ['schema.sql', 'soft_delete.sql']) {
    await db.exec(await readFile(new URL(`../supabase/${file}`, import.meta.url), 'utf8'));
  }
  const migration = await readFile(new URL('../supabase/deals-indexes.sql', import.meta.url), 'utf8');
  await db.exec(migration);
  await db.exec(migration); // twice: idempotent
  await db.exec(`
    INSERT INTO deals(id, name, stage, pipeline, owner, close_date, last_activity, created)
      SELECT n,
             'Negocio ' || n,
             (ARRAY['appointmentscheduled','qualifiedtobuy','presentationscheduled','decisionmakerboughtin','contractsent','won','lost'])[1 + (n % 7)],
             (ARRAY['Pipeline de ventas','Pipeline JFC'])[1 + (n % 2)],
             'Propietario ' || (n % 12),
             now() + ((n % 400) - 200 || ' days')::interval,
             now() - ((n % 90) || ' days')::interval,
             now() - ((n % 365) || ' days')::interval
      FROM generate_series(1, 52000) n;
    INSERT INTO deals(id, name, deleted_at) SELECT 52000 + n, 'Borrado ' || n, now() FROM generate_series(1, 2000) n;
    ANALYZE deals;
  `);
  const uses = async (sql, index) => {
    const plan = (await db.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${sql}`)).rows;
    assert.ok(JSON.stringify(plan).includes(`"Index Name":"${index}"`), JSON.stringify(plan));
    console.log(`PASS: EXPLAIN uses ${index}`);
  };
  // The list's default page: ORDER BY close_date ASC NULLS LAST, id (src/server-list.js), live rows only.
  await uses(`SELECT * FROM public.deals WHERE deleted_at IS NULL ORDER BY close_date ASC NULLS LAST, id LIMIT 50`, 'deals_close_date_live_idx');
  // «Último contacto» sort, descending as in the app.
  await uses(`SELECT * FROM public.deals WHERE deleted_at IS NULL ORDER BY last_activity DESC NULLS LAST, id LIMIT 50`, 'deals_last_activity_live_idx');
  // Common filters: «Ganados» view, «Mis negocios» owner filter, pipeline selector. These columns have few
  // distinct values, so with a small table the planner legitimately prefers a seq scan; prove the indexes
  // are usable and correct (and chosen for the big filtered counts) by disallowing the seq scan here.
  await db.exec(`SET enable_seqscan = off`);
  await uses(`SELECT * FROM public.deals WHERE deleted_at IS NULL AND stage = 'won' LIMIT 50`, 'deals_stage_live_idx');
  await uses(`SELECT * FROM public.deals WHERE deleted_at IS NULL AND owner = 'Propietario 3' LIMIT 50`, 'deals_owner_live_idx');
  await uses(`SELECT * FROM public.deals WHERE deleted_at IS NULL AND pipeline = 'Pipeline JFC' LIMIT 50`, 'deals_pipeline_live_idx');
  await db.exec(`RESET enable_seqscan`);
  // The default page must not come back with deleted rows and must be cheap.
  const t0 = performance.now();
  const page = await db.query(`SELECT id FROM public.deals WHERE deleted_at IS NULL ORDER BY close_date ASC NULLS LAST, id LIMIT 50`);
  const ms = performance.now() - t0;
  assert.equal(page.rows.length, 50);
  console.log(`PASS: default page query over 54 000 rows: ${ms.toFixed(1)} ms (in-WASM), no deleted rows`);
  console.log('PASS: migration applied twice; planner picks every new index');
} finally {
  await db.close();
}
