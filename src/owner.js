import { ACT_ICONS } from './action-icons.js';
import { avatarFor, avatarForUser, avatarKey, ME_KEY } from './avatars.js';
// Owners and user-type properties look the same everywhere, like in the original: a round avatar with the
// person's photo when they uploaded one (Configuración › General › Perfil, src/avatars.js) or their initials
// (the colour derives from the name, so the same person always gets the same one) to the left of the name;
// «Sin asignar» gets the grey placeholder. Sizes: xs in tables, chips and bars, sm in cards and panels.
// Shared by the lists, the record page, the preview, the dialogs, the inbox, the tool lists and the top bar.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cssUrl = (u) => String(u).replace(/["'()\\\s]/g, (c) => encodeURIComponent(c));
// The first photo registered under any of the keys.
const photoFor = (keys) => { for (const k of keys) { const p = avatarFor(k); if (p) return p; } return ''; };
// A short fingerprint of the photo in use, kept on the element to know when it changed.
const sig = (url) => (url ? `${url.length}:${url.slice(-24)}` : '');

export const OWNER_COLORS = ['#006162', '#0091ae', '#6a78d1', '#f2547d', '#00a4bd', '#ff7a59', '#425b76', '#7c98b6'];
export const isUnassigned = (name) => !name || name === 'Sin asignar' || name === '--';
export const ownerInitials = (name) => String(name || '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
export function ownerColor(name) {
  let h = 0;
  const s = String(name || '');
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return OWNER_COLORS[h % OWNER_COLORS.length];
}
// A person's avatar: the photo (background image, so it sizes exactly like the initials) or the initials with
// their colour. It remembers the keys it was drawn for (data-avkey), its initials and colour, so a photo that
// arrives or goes later — the registry loading from Supabase on a fresh browser, an upload or a removal in
// Perfil — updates it in place through refreshAvatars(), without re-rendering the page.
function personAvatarHtml({ keys, initials, color, size, attrs }) {
  const ks = [].concat(keys).map(avatarKey).filter(Boolean);
  const photo = photoFor(ks);
  const mem = `data-avkey="${esc(ks.join('|'))}" data-avini="${esc(initials)}" data-avbg="${esc(color)}"`;
  if (photo) return `<span class="avatar avatar--${size} avatar--img" style="background-image:url('${cssUrl(photo)}')" data-avsig="${esc(sig(photo))}" ${mem} ${attrs}></span>`;
  return `<span class="avatar avatar--${size}" style="background:${color}" ${mem} ${attrs}>${esc(initials)}</span>`;
}
// Avatar only (e.g. the foot of a board card); with `titled` it carries the name as tooltip and label.
export function ownerAvatarHtml(name, size = 'xs', { titled = false } = {}) {
  if (isUnassigned(name)) return `<span class="avatar avatar--${size} avatar--empty" ${titled ? 'title="Sin asignar" aria-label="Propietario sin asignar"' : 'aria-hidden="true"'}>${ACT_ICONS.user}</span>`;
  const attrs = titled ? `title="${esc(name)}" aria-label="Propietario: ${esc(name)}"` : 'aria-hidden="true"';
  return personAvatarHtml({ keys: [name], initials: ownerInitials(name), color: ownerColor(name), size, attrs });
}
// The avatar of a person given as a user object ({ id, email, user_metadata.name }) or a name: the photo when
// there is one (the signed-in person's own photo also answers to ME_KEY), the initials otherwise.
export function avatarHtml(user, size = 'sm', { titled = false } = {}) {
  if (typeof user === 'string') return ownerAvatarHtml(user, size, { titled });
  const meta = (user && user.user_metadata) || {};
  const label = (user && (meta.name || meta.full_name || user.name || user.email)) || '';
  const attrs = titled && label ? `title="${esc(label)}" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  if (!label && !(user && avatarForUser(user)) && !avatarFor(ME_KEY)) return `<span class="avatar avatar--${size} avatar--empty" ${attrs}>${ACT_ICONS.user}</span>`;
  const short = label.includes('@') ? label.split('@')[0] : label;
  return personAvatarHtml({ keys: [user && user.id, user && user.email, meta.name || meta.full_name || (user && user.name), ME_KEY], initials: ownerInitials(short), color: ownerColor(label), size, attrs });
}
// Updates an existing .avatar element in place (the top bar, refreshAvatars): photo or initials.
export function applyAvatarTo(el, { photo = '', initials = '', color = '' } = {}) {
  if (!el) return;
  el.classList.toggle('avatar--img', Boolean(photo));
  if (photo) { el.textContent = ''; el.style.background = ''; el.style.backgroundImage = `url('${cssUrl(photo)}')`; } else { el.style.backgroundImage = ''; el.textContent = initials; if (color) el.style.background = color; }
}
// Every avatar already on the page follows the registry: the photo now registered for its keys, or its initials
// back when the photo was removed. Runs on `crm:avatar` (src/avatars.js emits it on every change) and on demand.
export function refreshAvatars(root = document) {
  root.querySelectorAll('.avatar[data-avkey]').forEach((el) => {
    const photo = photoFor(String(el.dataset.avkey || '').split('|'));
    const now = el.classList.contains('avatar--img') ? el.dataset.avsig || '' : '';
    if (sig(photo) === now) return;
    if (photo) el.dataset.avsig = sig(photo); else delete el.dataset.avsig;
    applyAvatarTo(el, { photo, initials: el.dataset.avini || '', color: el.dataset.avbg || '' });
  });
}
if (typeof document !== 'undefined') document.addEventListener('crm:avatar', () => refreshAvatars());
// Avatar + name (the standard rendering of an owner wherever it is displayed).
export function ownerHtml(name, size = 'xs') {
  if (isUnassigned(name)) return `<span class="owner owner--none">${ownerAvatarHtml('', size)}<span class="owner__name muted">Sin asignar</span></span>`;
  return `<span class="owner">${ownerAvatarHtml(name, size)}<span class="owner__name">${esc(name)}</span></span>`;
}

// A contact record's avatar: the initials with the record's colour — the same circle the contacts list
// shows (avatarName in src/list.js). size '' = the base 32px circle; 'xs'/'sm'/'lg' the size variants.
const RECORD_COLORS = ['#006162', '#0091ae', '#6a78d1', '#f2547d', '#00a4bd', '#ff7a59', '#425b76'];
export function recordAvatarHtml(rec, size = '') {
  const color = RECORD_COLORS[Math.abs(Number(rec && rec.id) || 0) % RECORD_COLORS.length];
  const cls = ['xs', 'sm', 'lg'].includes(size) ? ` avatar--${size}` : '';
  return `<span class="avatar${cls}" style="background:${color}" aria-hidden="true">${esc(ownerInitials(rec && rec.name))}</span>`;
}

// Initials remain visible while loading and immediately when the public image fails.
export function companyAvatarHtml(company, size = 'sm') {
  const cls = ['xs', 'sm', 'lg'].includes(size) ? ` avatar--${size}` : '';
  const url = company.domain && (company.logoUrl || company.extra?.logoUrl);
  const image = typeof url === 'string' && /^https:\/\//i.test(url)
    ? `<img src="${esc(url)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:white;border-radius:inherit;visibility:hidden" onload="this.style.visibility='visible'" onerror="this.remove()" />` : ''
  return `<span class="avatar${cls} avatar--soft" style="position:relative;overflow:hidden" aria-hidden="true">${esc(ownerInitials(company.name))}${image}</span>`;
}

// A contact's avatar in record context: when the contact has no photo of its own and its company has a
// logo, it inherits the company's circle (the logo image, or the company's soft initials when the image
// cannot load); otherwise the contact's coloured initials (pedido del usuario, 30-dic-2026).
export function contactAvatarHtml(contact, size = '', company = null) {
  if (company && (company.logoUrl || company.extra?.logoUrl)) return companyAvatarHtml(company, size);
  return recordAvatarHtml(contact, size);
}
