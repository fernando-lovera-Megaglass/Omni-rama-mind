// Prueba local de la tabla record_views (supabase/record_views.sql) y del almacén src/record-views.js en PGlite:
// migración idempotente y no destructiva (respaldo + siembra desde account_settings), lista / diseño por vista,
// cambio de nombre que conserva el diseño, cola sin conexión y seguridad por equipo. Sin base de datos real.
// Ejecutar: node scripts/smoke-record-views.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { createRecordViews } from '../src/record-views.js';

const db = new PGlite();
const uid = '00000000-0000-0000-0000-000000000001';
const uid2 = '00000000-0000-0000-0000-000000000002';
const uid3 = '00000000-0000-0000-0000-000000000003';
await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create table auth.users(id uuid primary key);
  insert into auth.users values ('${uid}'), ('${uid2}'), ('${uid3}');
  create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table public.team_members(user_id uuid primary key, email text, role text not null default 'member', team text not null default '', active boolean not null default true);
  insert into public.team_members(user_id, email, team, active) values ('${uid}', 'a@x', 'alpha', true), ('${uid2}', 'b@x', 'beta', true), ('${uid3}', 'c@x', 'gamma', false);
  create function public.is_team_member() returns boolean language sql security definer as $$ select exists (select 1 from public.team_members m where m.user_id = auth.uid() and m.active) $$;
  grant usage on schema auth to authenticated; grant usage on schema public to authenticated;
  create table public.account_settings(scope text not null default 'account', key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
`);
// Lo que la app guardaba antes de la tabla: la lista de vistas y el diseño de una de ellas, en account_settings.
const seedList = [{ name: 'Ventas Extranjero', teams: ['Ventas en el Extranjero'], updated: '2026-07-10T11:13:00.000Z', by: 'Ana' }, { name: '  ', teams: [] }];
const seedLayout = { name: 'Ventas Extranjero', left: ['about'], right: ['summary'], tabs: [{ id: 'overview', label: 'Información destacada', sections: [] }], teams: ['Ventas en el Extranjero'] };
await db.query('insert into account_settings(key, value) values ($1, $2::jsonb), ($3, $4::jsonb), ($5, $6::jsonb)', ['crm:deals:recordviews', JSON.stringify(seedList), 'crm:deals:layout:Ventas Extranjero', JSON.stringify(seedLayout), 'crm:other:thing', JSON.stringify({ x: 1 })]);

const sql = readFileSync('supabase/record_views.sql', 'utf8');
await db.exec(sql);
await db.exec(sql); // idempotente
assert.equal((await db.query('select count(*)::int as n from account_settings_backup_20261128')).rows[0].n, 2, 'respaldo: solo las claves de vistas');
assert.equal((await db.query('select count(*)::int as n from account_settings')).rows[0].n, 3, 'nada se borra de account_settings');
const seeded = (await db.query('select * from record_views')).rows;
assert.equal(seeded.length, 1, 'siembra: una vista (la de nombre vacío se ignora)');
assert.equal(seeded[0].name, 'Ventas Extranjero');
assert.equal(seeded[0].kind, 'record');
assert.deepEqual(seeded[0].teams, ['Ventas en el Extranjero']);
assert.deepEqual(seeded[0].layout.right, ['summary']);
assert.equal(seeded[0].updated_by, 'Ana');
assert.equal(new Date(seeded[0].updated_at).toISOString(), '2026-07-10T11:13:00.000Z');

// ---------- el almacén de la app, como miembro activo ----------
await db.exec(`set role authenticated; set test.uid = '${uid}';`);
let failWrite = false;
const run = async (text, params) => (await db.query(text, params)).rows;
const client = {
  from(table) {
    assert.equal(table, 'record_views');
    return {
      select() { return { order: async () => ({ data: await run('select * from record_views order by updated_at') }) }; },
      upsert(payload) {
        return { select: async () => {
          if (failWrite) return { error: new Error('offline') };
          const keys = Object.keys(payload);
          const vals = keys.map((k) => (payload[k] && typeof payload[k] === 'object' ? JSON.stringify(payload[k]) : payload[k]));
          const upd = keys.filter((k) => !['object_type', 'kind', 'name'].includes(k));
          const set = upd.length ? upd.map((k) => `${k} = excluded.${k}`).join(', ') : 'name = excluded.name';
          return { data: await run(`insert into record_views (${keys.join(', ')}) values (${keys.map((_, i) => `$${i + 1}`).join(', ')}) on conflict (object_type, kind, name) do update set ${set} returning *`, vals) };
        } };
      },
      update(obj) { return { match(m) { return { select: async () => (failWrite ? { error: new Error('offline') } : { data: await run('update record_views set name = $1 where object_type = $2 and kind = $3 and name = $4 returning *', [obj.name, m.object_type, m.kind, m.name]) }) }; } }; },
      delete() { return { match: async (m) => { if (failWrite) return { error: new Error('offline') }; await run('delete from record_views where object_type = $1 and kind = $2 and name = $3', [m.object_type, m.kind, m.name]); return { error: null }; } }; },
    };
  },
};
const mem = new Map();
const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
const store = createRecordViews(client, storage);
assert.equal(store.isLive(), false);
await store.init();
assert.equal(store.isLive(), true);
assert.deepEqual(store.list('deals', 'record').map((v) => v.name), ['Ventas Extranjero']);
assert.deepEqual(store.list('deals', 'record')[0].teams, ['Ventas en el Extranjero']);
assert.equal(store.layoutOf('deals', 'record', 'Ventas Extranjero').right[0], 'summary');
assert.equal(store.layoutOf('deals', 'record', 'no existe'), null);
assert.deepEqual(store.list('contacts', 'record'), []);
// Crear (lista) y guardar el diseño (editor) son dos escrituras sobre la misma fila.
await store.save('contacts', 'record', { name: 'Vista QA', teams: ['alpha'], by: 'Ana' });
await store.save('contacts', 'record', { name: 'Vista QA', layout: { name: 'Vista QA', left: ['about'], right: [], tabs: [] } });
let row = (await run("select * from record_views where name = 'Vista QA'"))[0];
assert.deepEqual(row.teams, ['alpha']);
assert.equal(row.updated_by, 'Ana');
assert.deepEqual(row.layout.left, ['about']);
assert.equal(store.layoutOf('contacts', 'record', 'Vista QA').left[0], 'about');
// Cambiar el nombre conserva el diseño.
await store.rename('contacts', 'record', 'Vista QA', 'Vista QA 2');
const rows = await run("select * from record_views where object_type = 'contacts'");
assert.equal(rows.length, 1);
assert.equal(rows[0].name, 'Vista QA 2');
assert.deepEqual(rows[0].layout.left, ['about']);
assert.equal(store.layoutOf('contacts', 'record', 'Vista QA'), null);
assert.equal(store.layoutOf('contacts', 'record', 'Vista QA 2').left[0], 'about');
// Las vistas de vista previa van aparte de las de la ficha.
await store.save('contacts', 'preview', { name: 'Vista QA 2', teams: ['beta'], layout: { right: ['summary'], props: ['email'] } });
assert.deepEqual(store.list('contacts', 'preview').map((v) => v.name), ['Vista QA 2']);
assert.deepEqual(store.list('contacts', 'record').map((v) => v.name), ['Vista QA 2']);
assert.equal((await run('select count(*)::int as n from record_views'))[0].n, 3);
// Sin conexión: la escritura queda pendiente y se reintenta.
failWrite = true;
await store.save('contacts', 'record', { name: 'Pendiente', teams: ['beta'] });
assert.equal(store.hasPending(), true);
assert.deepEqual(store.list('contacts', 'record').map((v) => v.name).sort(), ['Pendiente', 'Vista QA 2'], 'la lista local ya la muestra');
assert.equal((await run("select count(*)::int as n from record_views where name = 'Pendiente'"))[0].n, 0);
failWrite = false;
assert.equal((await store.flush()).ok, true);
assert.equal(store.hasPending(), false);
assert.equal((await run("select count(*)::int as n from record_views where name = 'Pendiente'"))[0].n, 1);
await store.remove('contacts', 'record', 'Pendiente');
assert.equal((await run("select count(*)::int as n from record_views where name = 'Pendiente'"))[0].n, 0);
// Otro navegador ve lo mismo.
const fresh = createRecordViews(client, storage);
await fresh.init();
assert.deepEqual(fresh.list('contacts', 'record').map((v) => v.name), ['Vista QA 2']);
assert.equal(fresh.layoutOf('contacts', 'record', 'Vista QA 2').left[0], 'about');
// Seguridad: las vistas son configuración de la cuenta: otro miembro activo (otro equipo) las lee y escribe; un
// miembro inactivo no ve ni cambia nada.
await db.exec(`reset role; set role authenticated; set test.uid = '${uid2}';`);
assert.equal((await run('select * from record_views')).length, 3);
assert.equal((await run("update record_views set updated_by = 'Beto' where name = 'Vista QA 2' and kind = 'record' returning *")).length, 1);
await db.exec(`reset role; set role authenticated; set test.uid = '${uid3}';`);
assert.equal((await run('select * from record_views')).length, 0);
assert.equal((await run("update record_views set name = 'x' returning *")).length, 0);
await db.exec('reset role;');
await db.close();
console.log('smoke-record-views: OK (migración idempotente con respaldo y siembra; lista, diseño, cambio de nombre, cola sin conexión y RLS por equipo)');
