// Propietarios reales (pedido del usuario 19-dic-2026, user-propietarios-equipo-real): with a session the owner
// options come from the active members of public.team_members and each member's visible name is the name of
// their profile or, without one, «Nombre I.» derived from the e-mail; in demo mode the fixed list stays. The
// live bootstrap cannot run here (no Supabase), so this exercises the pure step (data.js applyTeamMembers) with
// the rows a real account would return, and then every consumer of OWNERS: mentions, inbox assignees and «me»,
// sequences «Inscribir como», the create-contact default owner, the settings directory merge, the avatar keys
// and the import owner index. Run: node scripts/smoke-team-owners.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[team-owners]', ...a);
const fail = (msg) => { console.error(`[team-owners] FAIL: ${msg}`); process.exit(1); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/contacts/', pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.location = dom.window.location;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.Event = dom.window.Event;
globalThis.HTMLElement = dom.window.HTMLElement;

// ===== 1) The name of a person =====
const auth = await import(resolve(here, '../src/auth.js'));
const cases = [['orlando.genaro@megaglass.us', 'Orlando G.'], ['fernando-lovera@megaglass.us', 'Fernando L.'], ['ana@megaglass.us', 'Ana'], ['sofia_ramirez+crm@megaglass.us', 'Sofia R.'], ['', '']];
for (const [email, want] of cases) if (auth.nameFromEmail(email) !== want) fail(`nameFromEmail(${email}) = ${auth.nameFromEmail(email)}, expected ${want}`);
if (auth.displayName({ name: '  Orlando Genaro Flores ' }, 'orlando.genaro@megaglass.us') !== 'Orlando Genaro Flores') fail('the profile name wins over the e-mail');
if (auth.displayName({ full_name: 'Sofía Ramírez' }, 'x@y.z') !== 'Sofía Ramírez' || auth.displayName({ display_name: 'Diego' }, 'x@y.z') !== 'Diego') fail('full_name / display_name');
if (auth.displayName({}, 'orlando.genaro@megaglass.us') !== 'Orlando G.') fail('without a profile name, «Nombre I.» from the e-mail');
log('name: profile name, else «Nombre I.» from the e-mail (orlando.genaro → Orlando G., fernando-lovera → Fernando L.)');

// ===== 2) Demo mode: the fixed list, untouched =====
const data = await import(resolve(here, '../src/data.js'));
const DEMO = ['Fernando L.', 'Sofía R.', 'Diego G.', 'Laura M.', 'Sin asignar'];
if (!same(data.OWNERS, DEMO)) fail(`demo OWNERS: ${data.OWNERS.join(', ')}`);
if (data.membersLive() || data.teamMembers().length) fail('no members in demo mode');
if (data.currentOwnerName() !== 'Fernando L.') fail('demo actor');
log('demo mode: OWNERS keeps the fixed list and «me» is the demo actor');

// ===== 3) With a session: the active members of team_members =====
const ME = '11111111-1111-4111-8111-111111111111';
const members = [
  { user_id: ME, email: 'fernando-lovera@megaglass.us', role: 'admin', team: 'Ventas', active: true },
  { user_id: '22222222-2222-4222-8222-222222222222', email: 'orlando.genaro@megaglass.us', role: 'member', team: '', active: true },
  { user_id: '33333333-3333-4333-8333-333333333333', email: 'sofia.ramirez@megaglass.us', role: 'member', team: 'Soporte', active: true, name: 'Sofía Ramírez' }, // optional name column
  { user_id: '44444444-4444-4444-8444-444444444444', email: 'diego.garcia@megaglass.us', role: 'member', team: '', active: false }, // dropped out: not an owner
];
const profiles = [{ id: ME, email: 'fernando-lovera@megaglass.us', name: 'Fernando Lovera' }, { id: '22222222-2222-4222-8222-222222222222', email: 'orlando.genaro@megaglass.us', name: '' }];
const names = data.applyTeamMembers(members, profiles, { userId: ME });
if (!same(names, ['Fernando Lovera', 'Orlando G.', 'Sofía Ramírez'])) fail(`active names: ${names.join(', ')}`);
if (!same(data.OWNERS, ['Fernando Lovera', 'Orlando G.', 'Sofía Ramírez', 'Sin asignar'])) fail(`OWNERS replaced in place: ${data.OWNERS.join(', ')}`);
if (data.currentOwnerName() !== 'Fernando Lovera') fail(`me = ${data.currentOwnerName()}`);
const dir = data.teamMembers();
if (dir.length !== 4 || !dir.find((m) => m.email === 'diego.garcia@megaglass.us' && m.active === false)) fail('teamMembers() keeps every member with its state');
if (!same(dir.map((m) => m.name), ['Fernando Lovera', 'Orlando G.', 'Sofía Ramírez', 'Diego G.'])) fail(`member names: ${dir.map((m) => m.name).join(', ')}`);
log('session: OWNERS = active members (profile name > profiles.name > «Nombre I.»), sorted, + «Sin asignar»; inactive members are not owners; me = my member name');

// ===== 4) Every consumer sees the real team =====
const mentions = await import(resolve(here, '../src/mention-autocomplete.js'));
if (!same(mentions.mentionUsers().map((u) => u.name), ['Fernando Lovera', 'Orlando G.', 'Sofía Ramírez'])) fail('mentions');
const conv = await import(resolve(here, '../src/conversations-data.js'));
if (!same(conv.ASSIGNEES, ['Fernando Lovera', 'Orlando G.', 'Sofía Ramírez'])) fail(`inbox assignees: ${conv.ASSIGNEES.join(', ')}`);
const seqs = await import(resolve(here, '../src/sequences-data.js'));
if (conv.ME !== 'Fernando L.' || seqs.ME !== 'Fernando L.') log('(demo «me» in the inbox and sequences stays the demo actor here: dbIsLive() is false without Supabase; with a session it is currentOwnerName())');
const cc = await import(resolve(here, '../src/create-contact.js'));
if (cc.ownerForUser({ email: 'fernando-lovera@megaglass.us' }) !== 'Fernando Lovera') fail('create contact: my real owner name is the default owner');
const merged = data.mergeTeamMembers([{ name: 'Fernando L.', email: 'Fernando-Lovera@megaglass.us', team: 'Ventas', role: 'Superadministrador', status: 'Activo' }], dir);
if (merged.length !== 4) fail(`settings directory: ${merged.length} entries (expected 4: the one it had + 3 new by e-mail)`);
const orlando = merged.find((u) => u.email === 'orlando.genaro@megaglass.us');
if (!orlando || orlando.name !== 'Orlando G.' || orlando.role !== 'Usuario' || orlando.status !== 'Activo') fail('settings directory: Orlando with role and state');
const diego = merged.find((u) => u.email === 'diego.garcia@megaglass.us');
if (!diego || diego.status !== 'Desactivado') fail('settings directory: inactive member shows Desactivado');
if (merged.filter((u) => u.email.toLowerCase() === 'fernando-lovera@megaglass.us').length !== 1) fail('settings directory: no duplicate by e-mail (case-insensitive)');
log('consumers: mentions, inbox assignees, create-contact default and the settings directory (merge by e-mail, role and state) use the real team');

// ===== 5) Avatars and imports keep working for the real members =====
const av = await import(resolve(here, '../src/avatars.js'));
const keys = av.keysForPerson({ id: '2222', email: 'orlando.genaro@megaglass.us', name: '', owners: data.OWNERS });
if (!keys.includes('orlando g.') || !keys.includes('orlando.genaro@megaglass.us')) fail(`avatar keys of a member without profile name: ${keys.join(' | ')}`);
const keys2 = av.keysForPerson({ id: ME, email: 'fernando-lovera@megaglass.us', name: 'Fernando Lovera', owners: data.OWNERS });
if (!keys2.includes('fernando lovera') || !keys2.includes('fernando l.')) fail(`avatar keys of a member with profile name: ${keys2.join(' | ')}`);
av.registerAvatar(['Orlando G.'], 'data:image/png;base64,AAAA');
const owner = await import(resolve(here, '../src/owner.js'));
if (!owner.ownerAvatarHtml('Orlando G.').includes('avatar--img')) fail('the owner avatar of a real member shows the photo registered for them');
const io = await import(resolve(here, '../src/import-owners.js'));
const index = io.buildOwnerIndex(data.OWNERS, { users: dir });
// (as before, a full name resolves only when the directory knows it: «Orlando Genaro» is not in any directory entry)
for (const [given, want] of [['orlando.genaro@megaglass.us', 'Orlando G.'], ['Orlando G.', 'Orlando G.'], ['sofia.ramirez@megaglass.us', 'Sofía Ramírez'], ['Sofía Ramírez', 'Sofía Ramírez'], ['Fernando Lovera', 'Fernando Lovera']]) {
  const r = io.resolveIndexedOwner(index, given);
  if (!r || r.value !== want) fail(`import owner «${given}» → ${JSON.stringify(r)}, expected ${want}`);
}
log('avatars: a member without profile name answers to «Nombre I.» and to the e-mail; imports resolve members by e-mail, owner name or full name');
log('OK');
