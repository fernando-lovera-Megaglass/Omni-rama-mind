// Recipient search of the e-mail composer — «Para», CC and Cco (pedido del usuario, 22-dic-2026, como en HubSpot):
// typing in the field lists up to 8 contacts of the whole base whose name or e-mail contains the text (accents and
// case ignored), name first and e-mail under it, in the same floating list as the snippet and mention
// autocompletes (.snipac: position fixed, following the field with src/fixed-anchor.js). Enter / click turns the
// contact into a chip {name, email}; a text that matches nobody but is an e-mail is offered as a free chip (Enter or
// comma add it, as before); ↑ ↓ move, Escape closes, Backspace on an empty field removes the last chip. Works the
// same with the demo data and with the real base (allContacts()).
import { allContacts, strip } from './data.js';
import { anchorFixedPanel } from './fixed-anchor.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (s) => EMAIL_RE.test(String(s || '').trim());
let ac = null; // { host, opts, el, items, active, q, free, release }

// Contacts whose name or e-mail contains `q` (without the e-mails already chosen), at most `limit`.
export function searchRecipients(q, { exclude = [] } = {}, limit = 8) {
  const k = strip(String(q || '')).trim();
  if (!k) return [];
  const ex = new Set(exclude.map((e) => strip(e)).filter(Boolean));
  const out = [];
  for (const c of allContacts()) {
    const email = String(c.email || '').trim();
    const name = String(c.name || '').trim();
    if (!email && !name) continue;
    if (email && ex.has(strip(email))) continue;
    if (strip(name).includes(k) || strip(email).includes(k)) {
      out.push({ id: c.id, name, email });
      if (out.length >= limit) break;
    }
  }
  return out;
}
export function closeRecipientAutocomplete() { if (ac) { if (ac.release) ac.release(); ac.el.remove(); ac = null; } }
export const recipientAutocompleteOpen = () => Boolean(ac);
const count = () => (ac ? ac.items.length + (ac.free ? 1 : 0) : 0);
function position(host) {
  const box = host.getBoundingClientRect();
  ac.el.style.left = `${Math.max(8, Math.min(box.left, (window.innerWidth || 1200) - 328))}px`;
  ac.el.style.top = `${Math.max(8, Math.min(box.bottom + 2, (window.innerHeight || 800) - 160))}px`;
}
function render() {
  const { items, q, active } = ac;
  ac.free = isEmail(q) && !items.some((c) => strip(c.email) === strip(q));
  const rows = items.map((c, i) => `<button class="snipac__item recip-ac__item${i === active ? ' is-active' : ''}" type="button" role="option" aria-selected="${i === active}" data-recipient="${i}"><strong>${esc(c.name || c.email)}</strong>${c.name ? `<span>${esc(c.email || 'Sin correo')}</span>` : ''}</button>`).join('');
  const empty = items.length ? '' : `<div class="snipac__empty muted">Sin resultados para '${esc(q)}'${ac.free ? '' : ' · escribe un correo completo para añadirlo'}</div>`;
  const free = ac.free ? `<button class="snipac__item recip-ac__item recip-ac__free${active === items.length ? ' is-active' : ''}" type="button" role="option" aria-selected="${active === items.length}" data-recipient="free"><strong>Usar «${esc(q)}» como correo</strong><span>No está en los contactos</span></button>` : '';
  ac.el.innerHTML = `<div class="snipac__title">Destinatarios <span class="muted">· ${esc(q)}</span></div>${rows}${empty}${free}`;
}
function update(host, opts) {
  const q = host.value.trim().replace(/,$/, '');
  if (!q) { closeRecipientAutocomplete(); return; }
  const items = searchRecipients(q, { exclude: opts.exclude ? opts.exclude() : [] });
  if (!ac || ac.host !== host) {
    closeRecipientAutocomplete();
    const el = document.createElement('div');
    el.className = 'snipac recip-ac';
    el.setAttribute('role', 'listbox');
    el.addEventListener('mousedown', (e) => { e.preventDefault(); });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-recipient]'); if (b) choose(b.dataset.recipient === 'free' ? ac.items.length : Number(b.dataset.recipient)); });
    document.body.appendChild(el);
    ac = { host, opts, el, items, active: 0, q, free: false, release: null };
    // The fixed list follows the field on scroll / resize and closes if the field leaves the view (src/fixed-anchor.js).
    ac.release = anchorFixedPanel({ anchor: host, place: () => { if (ac && ac.host === host) position(host); }, close: closeRecipientAutocomplete, alive: () => Boolean(ac && ac.host === host) });
  } else { ac.items = items; ac.q = q; ac.active = Math.min(ac.active, Math.max(0, items.length - 1)); }
  render();
  if (ac.active >= count()) ac.active = Math.max(0, count() - 1);
  position(host);
}
function choose(i) {
  if (!ac) return;
  const { host, opts, items, q, free } = ac;
  const pick = i < items.length ? items[i] : null;
  closeRecipientAutocomplete();
  host.value = '';
  if (pick) opts.onPick(pick);
  else if (free && isEmail(q)) opts.onFree(q);
}
export function attachRecipientAutocomplete(host, opts = {}) {
  if (!host || host.dataset.recipientWired) return;
  host.dataset.recipientWired = '1';
  host.addEventListener('input', () => update(host, opts));
  host.addEventListener('keydown', (e) => {
    const open = ac && ac.host === host;
    const n = open ? count() : 0;
    if (e.key === 'ArrowDown' && open && n) { e.preventDefault(); ac.active = (ac.active + 1) % n; render(); }
    else if (e.key === 'ArrowUp' && open && n) { e.preventDefault(); ac.active = (ac.active - 1 + n) % n; render(); }
    else if (e.key === 'Enter' || e.key === ',' || (e.key === 'Tab' && open && n)) {
      const v = host.value.trim().replace(/,$/, '');
      if (open && n) { e.preventDefault(); choose(ac.active); }
      else if (v && isEmail(v)) { e.preventDefault(); closeRecipientAutocomplete(); host.value = ''; opts.onFree(v); }
      else if (e.key !== 'Tab') e.preventDefault();
    } else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); closeRecipientAutocomplete(); }
    else if (e.key === 'Backspace' && !host.value && opts.onBackspace) { e.preventDefault(); closeRecipientAutocomplete(); opts.onBackspace(); }
  });
  host.addEventListener('blur', () => setTimeout(() => { if (ac && ac.host === host && host.ownerDocument.activeElement !== host) closeRecipientAutocomplete(); }, 150));
}
