// Profile photos: the registry that maps a person (owner name, full name, e-mail, user id) to the photo shown
// by every avatar in the CRM (src/owner.js), the upload to Supabase Storage (bucket `avatars`, one folder per
// user, public URL saved in profiles.avatar_url — supabase/avatars-storage.sql) with a local copy in
// localStorage so the photo shows right after a reload, Gravatar as the alternative source, and the removal.
// Without Supabase (or without a session) the photo lives in localStorage only.
import { supabase } from './supabaseClient.js';
import { currentUser, authEnabled, nameFromEmail } from './auth.js';

const LS_KEY = 'crm:avatars';
export const ME_KEY = '__me'; // the signed-in person's own photo (the top bar), whatever name the data uses
let client = supabase;
// Tests inject a fake client (storage.from().upload / getPublicUrl, from('profiles').upsert / select).
export const setAvatarClient = (c) => { client = c; };
const strip = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export const avatarKey = (s) => strip(s);
const read = () => { try { const v = JSON.parse(localStorage.getItem(LS_KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
let map = read();
const persist = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(map)); } catch { /* storage full or disabled */ } };
const emit = (detail) => { if (typeof document !== 'undefined' && document.defaultView) document.dispatchEvent(new document.defaultView.CustomEvent('crm:avatar', { detail })); };

// ---------- lookups ----------
export const avatarFor = (nameOrEmail) => (nameOrEmail ? map[avatarKey(nameOrEmail)] || '' : '');
export function avatarForUser(user) {
  if (!user) return '';
  const meta = (user.user_metadata) || {};
  return avatarFor(user.id) || avatarFor(user.email) || avatarFor(meta.name || meta.full_name) || '';
}
export const hasAnyAvatar = () => Object.keys(map).length > 0;
// «Sofía Ramírez» → «Sofía R.» (how the data names its owners).
export const shortOwnerName = (first, last) => { const f = String(first || '').trim(); const l = String(last || '').trim(); return f && l ? `${f} ${l[0]}.` : f; };
// Every key one person is known by: user id, e-mail, full name, short owner name, the «Nombre I.» derived from
// the e-mail (the owner name of a member without profile name, src/auth.js nameFromEmail), and the owners of
// the account whose first name matches the person (by first name or by the e-mail's local part).
export function keysForPerson({ id = '', email = '', first = '', last = '', name = '', owners = [] } = {}) {
  const full = name || `${first} ${last}`.trim();
  const [f = '', ...rest] = full.split(' ');
  const firstName = first || f;
  const lastName = last || rest.join(' ');
  const keys = [id, email, full, shortOwnerName(firstName, lastName), nameFromEmail(email)];
  const local = strip(String(email || '').split('@')[0]);
  (owners || []).forEach((o) => {
    const of = strip(String(o).split(' ')[0]);
    if (!of || o === 'Sin asignar') return;
    if ((firstName && strip(firstName) === of) || (local && local.startsWith(of))) keys.push(o);
  });
  return [...new Set(keys.map(avatarKey).filter(Boolean))];
}

// ---------- registry ----------
export function registerAvatar(keys, url) {
  if (!url) return;
  [].concat(keys).map(avatarKey).filter(Boolean).forEach((k) => { map[k] = url; });
  persist();
  emit({ url, keys: [].concat(keys) });
}
export function unregisterAvatar(keys) {
  [].concat(keys).map(avatarKey).filter(Boolean).forEach((k) => { delete map[k]; });
  persist();
  emit({ url: '', keys: [].concat(keys) });
}
export const resetAvatars = () => { map = {}; persist(); };

// ---------- Supabase Storage ----------
const dataUrlToBlob = (dataUrl) => {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(String(dataUrl || ''));
  if (!m) return null;
  const type = m[1] || 'application/octet-stream';
  const raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return new Blob([bytes], { type });
};
const extOf = (type) => ({ 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[type] || 'jpg');
// Uploads the (cropped) picture to avatars/<user id>/avatar.<ext>, saves the public URL in the person's profile
// row and registers it. Falls back to the data URL kept locally when there is no session or the upload fails.
export async function saveAvatar(dataUrl, { user = null, keys = [], owners = [] } = {}) {
  const u = user || (authEnabled() ? await currentUser().catch(() => null) : null);
  let url = dataUrl;
  let uploaded = false;
  let error = '';
  if (u && u.id && client && client.storage && typeof client.storage.from === 'function') {
    try {
      const blob = dataUrlToBlob(dataUrl);
      if (!blob) throw new Error('Imagen no válida');
      const path = `${u.id}/avatar.${extOf(blob.type)}`;
      const bucket = client.storage.from('avatars');
      const { error: upErr } = await bucket.upload(path, blob, { upsert: true, contentType: blob.type, cacheControl: '0' });
      if (upErr) throw upErr;
      const { data } = bucket.getPublicUrl(path);
      url = `${data.publicUrl}?v=${Date.now()}`;
      const { error: profErr } = await client.from('profiles').upsert({ id: u.id, email: u.email || '', avatar_url: url }, { onConflict: 'id' });
      if (profErr) throw profErr;
      uploaded = true;
    } catch (e) {
      error = (e && e.message) || String(e);
      url = dataUrl; // keep the local copy so the photo still shows
    }
  }
  const meta = (u && u.user_metadata) || {};
  const all = [ME_KEY, ...keys, ...keysForPerson({ id: u && u.id, email: u && u.email, name: meta.name || meta.full_name || '', owners })];
  registerAvatar(all, url);
  return { url, uploaded, error };
}
export async function removeAvatar({ user = null, keys = [] } = {}) {
  const u = user || (authEnabled() ? await currentUser().catch(() => null) : null);
  if (u && u.id && client && client.storage && typeof client.storage.from === 'function') {
    try {
      await client.storage.from('avatars').remove(['jpg', 'png', 'webp', 'gif'].map((e) => `${u.id}/avatar.${e}`));
      await client.from('profiles').upsert({ id: u.id, email: u.email || '', avatar_url: null }, { onConflict: 'id' });
    } catch (e) { console.error('[avatar] quitar', e); }
  }
  const meta = (u && u.user_metadata) || {};
  unregisterAvatar([ME_KEY, ...keys, ...keysForPerson({ id: u && u.id, email: u && u.email, name: meta.name || meta.full_name || '' })]);
  return true;
}
// Gravatar: the SHA-256 of the lower-cased e-mail; ?d=404 so a missing picture fails instead of showing a default.
export async function gravatarUrl(email, size = 256) {
  const e = strip(email);
  if (!e || typeof crypto === 'undefined' || !crypto.subtle) return '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(e));
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `https://www.gravatar.com/avatar/${hex}?s=${size}&d=404`;
}
// Resolves true when the picture exists (the browser can load it); false when Gravatar has none.
export const imageExists = (url) => new Promise((resolve) => {
  if (typeof Image === 'undefined') { resolve(false); return; }
  const img = new Image();
  img.onload = () => resolve(true);
  img.onerror = () => resolve(false);
  img.src = url;
});

// ---------- the photos at page load: the team's (profiles.avatar_url) and the signed-in person's own ----------
// The owner names this browser knows (Configuración › Usuarios y equipos), to key the person's photo by them too.
const storedOwners = () => { try { return (JSON.parse(localStorage.getItem('crm:users')) || []).map((u) => u && u.name).filter(Boolean); } catch { return []; } };
// The Perfil page's record of the person (crm:profile: name, e-mail and the photo its circle shows): user_settings
// with a session (src/settings-store.js keeps it there), localStorage in demo mode. Null when it could not be read.
const localProfile = () => { try { return JSON.parse(localStorage.getItem('crm:profile')) || {}; } catch { return {}; } };
async function storedProfile(u) {
  if (!client || typeof client.from !== 'function') return null;
  try {
    const { data, error } = await client.from('user_settings').select('value').eq('user_id', u.id).eq('key', 'crm:profile').limit(1);
    if (error) return null;
    return (Array.isArray(data) && data[0] && data[0].value) || {};
  } catch { return null; }
}
const put = (keys, url) => keys.reduce((n, k) => (map[k] === url ? n : ((map[k] = url), n + 1)), 0);
// Fills the registry once per page. The team's photos come from profiles.avatar_url. The signed-in person's own
// photo (pedido del usuario, 15-dic-2026, user-avatar-topbar) comes from wherever it was kept — profiles.avatar_url
// (Supabase Storage) or the Perfil page's record (crm:profile.avatar: user_settings with a session, localStorage in
// demo mode) — and goes under ME_KEY and every key the person is known by (id, e-mail, full name, owner name), so
// the top bar, the owner menus, the assignments and the teams agree with the Perfil page on any browser; a photo
// removed elsewhere clears the local copy too. In demo mode this is synchronous (nothing to fetch), so the first
// paint already has the photo; with a session the `crm:avatar` event refreshes what was painted meanwhile.
export async function loadAvatars({ owners = [] } = {}) {
  const auth = authEnabled();
  const u = auth ? await currentUser().catch(() => null) : null;
  let changed = 0;
  let rows = null;
  if (client && typeof client.from === 'function') {
    try {
      const { data, error } = await client.from('profiles').select('id,email,name,avatar_url');
      if (!error && Array.isArray(data)) rows = data;
    } catch { /* table or policy missing: local photos only */ }
    (rows || []).forEach((r) => { if (r && r.avatar_url) changed += put(keysForPerson({ id: r.id, email: r.email, name: r.name || '', owners }), r.avatar_url); });
  }
  const mine = (u && (rows || []).find((r) => r && r.id === u.id)) || null;
  const prof = !auth ? localProfile() : (u ? await storedProfile(u) : null);
  if (prof || mine) {
    const own = (mine && mine.avatar_url) || (prof && prof.avatar) || '';
    const meta = (u && u.user_metadata) || {};
    const first = (prof && prof.first) || '';
    const keys = [ME_KEY, ...keysForPerson({ id: u && u.id, email: (u && u.email) || (prof && prof.email) || '', first, last: (prof && prof.last) || '', name: first ? '' : (meta.name || meta.full_name || (mine && mine.name) || ''), owners: owners.length ? owners : storedOwners() })];
    if (own) changed += put(keys, own);
    else if (map[ME_KEY]) { const old = map[ME_KEY]; keys.forEach((k) => { if (map[k] === old) { delete map[k]; changed += 1; } }); }
  }
  if (changed) { persist(); emit({ url: map[ME_KEY] || '', keys: [] }); }
  return map;
}
// A slow network must never delay the pages: the registry is ready after the fetch or after 1.5 s.
export const ready = Promise.race([loadAvatars(), new Promise((r) => setTimeout(r, 1500))]).then(() => map);
