// Smoke test: object settings of Configuración › Objetos (crm:settings:obj-<tipo>) take effect with a Supabase session.
// Configuración saves them with src/settings-store.js into account_settings; the rules in src/data.js (automatic
// company per contact, automatic company per ticket) and the lists (src/list.js, src/deals.js) must read them from
// there, not from a localStorage copy that is never written when signed in. No network: the real data.js runs with
// a fake client that keeps the rows in memory. Run: node scripts/smoke-object-settings-live.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

delete process.env.VITE_SUPABASE_URL;
delete process.env.VITE_SUPABASE_ANON_KEY;
const log = (...a) => console.log('[object-settings-live]', ...a);
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };

// In-memory account_settings / user_settings with the calls the two stores make.
const USER = { id: '11111111-1111-1111-1111-111111111111' };
const tables = { account_settings: [], user_settings: [] };
const fakeClient = {
  auth: { getSession: async () => ({ data: { session: { user: USER } }, error: null }) },
  from(table) {
    const filters = [];
    let upsert = null;
    const q = {
      select() { return q; },
      eq(k, v) { filters.push([k, v]); return q; },
      order() { return q; },
      upsert(row, { onConflict }) {
        upsert = () => {
          const keys = onConflict.split(',');
          const rows = tables[table];
          const at = rows.findIndex((r) => keys.every((k) => r[k] === row[k]));
          if (at >= 0) rows[at] = { ...rows[at], ...row }; else rows.push({ ...row });
        };
        return q;
      },
      then(ok) {
        if (upsert) { upsert(); return ok({ data: null, error: null }); }
        return ok({ data: tables[table].filter((r) => filters.every(([k, v]) => r[k] === v)), error: null });
      },
    };
    return q;
  },
};

// The real data.js, with the fake client and a hook to load the settings as initFromSupabase does at start-up.
globalThis.__objectSettingsClient = fakeClient;
const src = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
let source = src('../src/data.js');
const clientImport = "import { supabase, DB_MODE, createAnonProbe } from './supabaseClient.js';";
assert.ok(source.includes(clientImport), 'data.js imports the Supabase client as expected');
source = source.replace(clientImport, 'const supabase = globalThis.__objectSettingsClient, DB_MODE = false, createAnonProbe = () => null;');
source = source.replace(/(['"])(\.\/[^'"]+)\1/g, (_, quote, path) => quote + new URL('../src/' + path.slice(2), import.meta.url).href + quote);
source += '\nexport async function testLoadSettings(uid) { settingsMap = await fetchUserSettings(uid); settingsUserId = uid; }\nexport function testLocal() { settingsMap = null; }';
const data = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const { createSettingsStore } = await import(new URL('../src/settings-store.js', import.meta.url).href);

// ---- local mode (no session): the localStorage copy still rules, as before ----
assert.equal(data.settingsLive(), false);
assert.equal(data.companyAutoEnabled(), true, 'on by default');
localStorage.setItem(data.COMPANY_AUTO_KEY, JSON.stringify({ autoCreate: false }));
localStorage.setItem(data.TICKET_SETTINGS_KEY, JSON.stringify({ autoCompany: false }));
assert.equal(data.companyAutoEnabled(), false, 'local: switch off in localStorage');
assert.equal(data.ticketAutoCompanyEnabled(), false, 'local: ticket switch off in localStorage');
localStorage.setItem(data.COMPANY_AUTO_KEY, '{not json');
assert.deepEqual(data.objectSettings(data.COMPANY_AUTO_KEY), {}, 'local: unreadable copy → defaults');
mem.clear();
log('modo local: los ajustes siguen saliendo de localStorage');

// ---- signed in: Configuración saves through settings-store → account_settings ----
const store = createSettingsStore({ client: fakeClient, storage: localStorage });
await store.ready;
store.save(data.COMPANY_AUTO_KEY, { autoCreate: false });
store.save(data.TICKET_SETTINGS_KEY, { autoCompany: false });
store.save('crm:settings:obj-deals', { stageColor: 'dot' });
store.save('crm:settings:obj-contacts', { showMetrics: false, defaultView: 'mine' });
await store.flush();
assert.equal(tables.account_settings.length, 4, 'four account rows written');
assert.equal(localStorage.getItem(data.COMPANY_AUTO_KEY), null, 'the plain localStorage key is never written when signed in');

// Any page loading later (contacts, tickets, deals…) reads them at start-up.
await data.testLoadSettings(USER.id);
assert.equal(data.settingsLive(), true);
assert.equal(data.companyAutoEnabled(), false, 'live: the company switch turned off in Configuración is honoured');
assert.equal(data.ticketAutoCompanyEnabled(), false, 'live: the ticket switch turned off in Configuración is honoured');
assert.equal(data.objectSettings('crm:settings:obj-deals').stageColor, 'dot', 'live: stage colour mode of the deals board');
assert.deepEqual(data.objectSettings('crm:settings:obj-contacts'), { showMetrics: false, defaultView: 'mine' }, 'live: list settings');
assert.deepEqual(data.objectSettings('crm:settings:obj-tasks'), {}, 'live: unsaved object → defaults');

// The rule itself: a new contact with a company domain is not linked while the switch is off…
const off = data.autoAssociateCompany(data.addRecord('contacts', { name: 'Ana', email: 'ana@vidrios-norte.mx' }));
assert.equal(off.action, 'skipped', `switch off → skipped (${JSON.stringify(off)})`);
// …and is linked once it is turned back on in Configuración.
store.save(data.COMPANY_AUTO_KEY, { autoCreate: true });
await store.flush();
await data.testLoadSettings(USER.id);
assert.equal(data.companyAutoEnabled(), true, 'live: switched back on');

// A stale localStorage copy from demo mode no longer overrides the account when signed in.
localStorage.setItem(data.TICKET_SETTINGS_KEY, JSON.stringify({ autoCompany: true }));
assert.equal(data.ticketAutoCompanyEnabled(), false, 'live: stale local copy ignored');
log('con sesión: lo que Configuración guarda en account_settings manda en contactos, tickets y listas');

// ---- the readers use the shared helper (no direct localStorage reads of crm:settings:obj-*) ----
for (const file of ['../src/data.js', '../src/list.js', '../src/deals.js']) {
  const code = src(file);
  assert.ok(!/localStorage\.getItem\([`'"]crm:settings:obj-/.test(code), `${file} reads object settings through objectSettings()`);
  assert.ok(!/read\((COMPANY_AUTO_KEY|TICKET_SETTINGS_KEY)/.test(code), `${file} does not read the switches with read()`);
}
log('OK');
