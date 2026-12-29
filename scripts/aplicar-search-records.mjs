// Aplica supabase/search-records.sql en el proyecto real a través de la API de gestión (scripts/mgmt-sql.mjs), midiendo
// la función antes de confirmar. Solo crea / reemplaza la función (no toca datos, tablas ni columnas).
//
//   node scripts/aplicar-search-records.mjs --ensayo    crea la función en una transacción, la prueba y hace ROLLBACK
//   node scripts/aplicar-search-records.mjs --aplicar   la crea de verdad y la prueba
//
// Requiere app/.supabase-mgmt-token (nunca se imprime). Las pruebas llaman a la función como el rol de la API (dueño),
// que es como la ejecuta `security definer` para cualquier usuario; además se comprueba que `anon` no puede llamarla.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { runSql, hasMgmtToken } from './mgmt-sql.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const sqlFile = resolve(here, '..', 'supabase', 'search-records.sql');
const mode = process.argv.includes('--aplicar') ? 'aplicar' : 'ensayo';
if (!hasMgmtToken()) { console.error('FAIL: falta app/.supabase-mgmt-token'); process.exit(2); }
const migration = readFileSync(sqlFile, 'utf8');
const log = (...a) => console.log(`[search-records:${mode}]`, ...a);

// What the app will ask: three letters by type, and the exact mode of the duplicates card.
const probes = [
  ['contacts', 'mar', 4, false], ['companies', 'mar', 3, false], ['deals', 'mar', 3, false], ['tickets', 'mar', 3, false],
  ['contacts', 'ana', 8, false], ['deals', 'Instalación', 3, true],
];
const probeSql = probes.map(([t, q, n, exact]) => `select '${t}' as tipo, '${q}' as texto, ${exact} as exacto, (select count(*) from public.search_records('${t}', '${q}', ${n}, ${exact})) as resultados, round(extract(milliseconds from clock_timestamp() - statement_timestamp())::numeric) as ms`).join(' union all ');

// The probes run as an active team member (public.is_team_member() reads auth.uid() from the JWT claim): the claim
// is set for the transaction only; nothing is written.
const asMember = "select set_config('request.jwt.claim.sub', (select user_id::text from public.team_members where active order by user_id limit 1), true);";
const head = mode === 'ensayo' ? 'begin;' : '';
const tail = mode === 'ensayo' ? 'rollback;' : '';
const t0 = Date.now();
let rows;
try {
  rows = await runSql(`${head}\n${migration}\n${asMember}\n${probeSql};\n${tail}`);
} catch (e) {
  console.error(`[search-records:${mode}] FAIL: ${e.message}`);
  process.exit(1);
}
log(`función creada ${mode === 'ensayo' ? 'en una transacción (ROLLBACK al final)' : 'y confirmada'} en ${Date.now() - t0} ms`);
(rows || []).forEach((r) => log(`  ${r.tipo} «${r.texto}»${r.exacto ? ' (exacto)' : ''}: ${r.resultados} resultados · ${r.ms} ms`));
// Each probe measured on its own (the API call above shares one clock): time of one call per type.
for (const [t, q, n, exact] of probes.slice(0, 4)) {
  const t1 = Date.now();
  try { await runSql(`${mode === 'ensayo' ? `begin; ${migration}` : 'begin;'} ${asMember} select count(*) as n from public.search_records('${t}', '${q}', ${n}, ${exact}); rollback;`); } catch (e) { log(`  ${t}: ERROR ${e.message.slice(0, 120)}`); continue; }
  log(`  ${t} «${q}»: ${Date.now() - t1} ms ida y vuelta por la API`);
}
const exists = await runSql("select count(*) as n from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'search_records'");
log(`la función ${Number(exists[0].n) ? 'EXISTE' : 'no existe'} en la base tras el ${mode}`);
if (mode === 'aplicar') {
  const grants = await runSql("select grantee, privilege_type from information_schema.routine_privileges where routine_schema = 'public' and routine_name = 'search_records' order by grantee");
  log(`permisos: ${grants.map((g) => `${g.grantee}:${g.privilege_type}`).join(', ')}`);
  try {
    await runSql("begin; set local role anon; select public.search_records('contacts', 'mar', 3, false); rollback;");
    log('AVISO: anon pudo ejecutar la función');
  } catch (e) { log(`anon no puede ejecutarla (${e.message.replace(/\s+/g, ' ').slice(0, 90)}…)`); }
}
