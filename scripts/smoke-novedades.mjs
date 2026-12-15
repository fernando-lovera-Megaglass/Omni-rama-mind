// Smoke test: «Novedades de Omni» in the Ayuda menu of the top bar (src/updates.js + src/shell.js; pedido del
// usuario 15-dic-2026). The «?» icon and the menu item show how many updates this person has not opened; opening
// them lists every update (title, text, date, «Hecho por …») in the system modal and clears the counter, which
// stays cleared after a reload; a newly added update counts again; the other help entries keep their dialog.
// Run: node scripts/smoke-novedades.mjs
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

delete process.env.VITE_SUPABASE_URL;
delete process.env.VITE_SUPABASE_ANON_KEY;
const log = (...a) => console.log('[novedades]', ...a);
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
const useDom = () => {
  const dom = new JSDOM('<!doctype html><body class="app"><aside id="sidenav"></aside><header id="topbar"></header><main></main><div id="scrim"></div></body>', { url: 'http://localhost/contacts/', pretendToBeVisual: true });
  for (const k of ['window', 'document', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'MutationObserver', 'Node']) globalThis[k] = dom.window[k];
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  return dom;
};
const click = (el) => { assert.ok(el, 'element to click exists'); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const $ = (s) => document.querySelector(s);

useDom();
const U = await import(new URL('../src/updates.js', import.meta.url).href);
const shell = await import(new URL('../src/shell.js', import.meta.url).href);

// ---- the list itself ----
assert.ok(U.UPDATES.length >= 1, 'there is at least one update');
assert.equal(new Set(U.UPDATES.map((u) => u.id)).size, U.UPDATES.length, 'ids are unique');
for (const u of U.UPDATES) {
  assert.match(u.date, /^\d{4}-\d{2}-\d{2}$/, `${u.id}: date AAAA-MM-DD`);
  assert.ok(u.title && u.text && u.by, `${u.id}: title, text and author`);
}
assert.deepEqual([...U.UPDATES].sort((a, b) => b.date.localeCompare(a.date)).map((u) => u.date), U.UPDATES.map((u) => u.date), 'newest first');
assert.equal(U.updateDate('2026-12-15'), '15 dic 2026');
const n = U.UPDATES.length;

// ---- first visit: counter on «?» and on the item ----
const mount = () => { useDom(); shell.mountShell({ root: '../', active: 'crm', sub: 'Contactos' }); };
mount();
const count = () => $('#help-btn .count');
assert.equal(count().hidden, false, 'counter visible with unseen updates');
assert.equal(count().textContent, String(n));
assert.equal($('#help-btn').getAttribute('aria-label'), `Ayuda (${n} novedades sin ver)`);
assert.equal($('#updates-badge .badge').textContent, String(n), 'badge next to «Novedades de Omni»');
const items = [...$('#help-btn').parentElement.querySelectorAll('.menu__item')].map((e) => e.textContent.replace(/\d+$/, '').trim());
assert.deepEqual(items, ['Base de conocimientos', 'Comunidad', 'Contactar con soporte', 'Novedades de Omni'], 'item below «Contactar con soporte»');
log(`contador: ${n} sin ver en «?» y en el ítem`);

// ---- open: the modal lists every update, unseen ones marked; counter cleared ----
click($('#updates-open'));
const modal = $('#updates-modal');
assert.ok(modal.classList.contains('is-open'), 'modal open');
assert.ok(modal.classList.contains('bmodal') && modal.querySelector('.bmodal__panel'), 'system modal');
assert.equal(modal.querySelector('#updates-title').textContent, 'Novedades de Omni');
const rows = [...modal.querySelectorAll('#updates-list .notif')];
assert.equal(rows.length, n, 'one row per update');
assert.equal(modal.querySelectorAll('.notif--unread').length, n, 'all marked as new on the first visit');
U.UPDATES.forEach((u, i) => {
  assert.equal(rows[i].querySelector('strong').textContent, u.title);
  assert.equal(rows[i].querySelector('.notif__text').textContent, u.text);
  assert.equal(rows[i].querySelector('.notif__when').textContent, `${U.updateDate(u.date)} · Hecho por ${u.by}`);
});
assert.equal(count().hidden, true, 'counter cleared after opening');
assert.equal($('#updates-badge').innerHTML, '', 'item badge cleared');
assert.equal($('#help-btn').getAttribute('aria-label'), 'Ayuda');
click(modal.querySelector('.bmodal__close'));
assert.equal(modal.classList.contains('is-open'), false, '× closes');
click($('#updates-open'));
document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
assert.equal(modal.classList.contains('is-open'), false, 'Esc closes');
assert.equal(modal.querySelectorAll('.notif--unread').length, 0, 'second opening: nothing new');
log('abrir: lista completa con «Hecho por …», contador en cero; × y Esc cierran');

// ---- reload: stays at zero ----
mount();
assert.equal(count().hidden, true, 'still cleared after reload');

// ---- a new update counts again (only that one) ----
const extra = [{ id: 'test-nueva', date: '2099-01-01', title: 'Nueva', text: 'Prueba', by: 'Equipo' }, ...U.UPDATES];
assert.deepEqual(U.unseenUpdates(null, extra).map((u) => u.id), ['test-nueva'], 'only the new one is unseen');
U.markUpdatesSeen('otro-usuario', extra);
assert.equal(U.unseenUpdates(null, extra).length, 1, 'seen marks are per user');
localStorage.setItem('omni:updates:seen:demo', '{roto');
assert.equal(U.unseenUpdates(null).length, n, 'unreadable mark → everything unseen, no crash');
log('recarga: sigue en cero; una novedad nueva vuelve a contar; marca por usuario');

// ---- the other help entries keep their «en construcción» dialog ----
click($('[data-soon="Comunidad"]'));
assert.ok($('#soon.is-open'), '«Comunidad» still opens its dialog');
log('OK');
