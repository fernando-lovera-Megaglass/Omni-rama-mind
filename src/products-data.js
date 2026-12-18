// Biblioteca de productos: the products table with Supabase (supabase/products.sql), localStorage otherwise.
// A product is a good or service with its unit sale price in its own currency. The line items of a deal pick
// from this list: choosing a product fills its price (converted to the deal's currency), and it can be changed.
// Only the demo (no Supabase) starts with [Prueba] products; a real account starts empty.
// Hecho por: Orlando Genaro Flores
import { dbIsLive, currencyOf, currencyRates, toHomeCurrency } from './data.js';
import { supabase } from './supabaseClient.js';
import { reportDbError } from './db-report.js';

const LS = 'crm:products';
const uuid = () => (globalThis.crypto && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export function seedProducts() {
  const at = new Date(Date.now() - 20 * 864e5).toISOString();
  return [
    ['[Prueba] Cristal templado 6 mm', 'TEMP-6', 950, 'Precio por m².'],
    ['[Prueba] Cristal laminado 6+6 mm', 'LAM-66', 1850, 'Precio por m².'],
    ['[Prueba] Unidad de vidrio insulado', 'IGU-24', 2400, 'Precio por m².'],
    ['[Prueba] Instalación', 'SERV-INST', 350, 'Servicio por m² instalado.'],
  ].map(([name, sku, price, description], i) => ({ id: `d5000000-0000-4000-8000-00000000000${i + 1}`, name, sku, price, currency: 'MXN', description, createdAt: at, updatedAt: at }));
}

// ---------- storage ----------
let live = dbIsLive();
let rows = [];
let queue = Promise.resolve();
const enqueue = (fn) => { queue = queue.then(fn).catch((e) => reportDbError('productos', e)); return queue; };
const fromDb = (r) => ({ id: r.id, name: r.name || '', sku: r.sku || '', price: Number(r.price) || 0, currency: r.currency || 'MXN', description: r.description || '', createdAt: r.created_at, updatedAt: r.updated_at || r.created_at });
const toDb = (p) => ({ id: p.id, name: p.name, sku: p.sku, price: p.price, currency: p.currency, description: p.description, created_at: p.createdAt, updated_at: p.updatedAt });
const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(rows)); } catch { /* storage full or blocked */ } };
function loadLocal(seed) {
  try { const s = JSON.parse(localStorage.getItem(LS)); if (Array.isArray(s)) { rows = s; return; } } catch { /* empty */ }
  rows = seed ? seedProducts() : [];
  saveLocal();
}
async function loadLive() {
  const { data, error } = await supabase.from('products').select('*').order('name');
  if (error) throw error;
  rows = (data || []).map(fromDb);
}
export const ready = (async () => {
  if (live) {
    try { await loadLive(); } catch (e) { live = false; console.error('[supabase] tabla products no disponible (supabase/products.sql); productos en localStorage.', e); loadLocal(false); }
  } else loadLocal(true);
})();
export const productsLive = () => live;

// ---------- reads ----------
const byName = (a, b) => a.name.localeCompare(b.name, 'es');
export function products() { return rows.map((p) => ({ ...p })).sort(byName); }
export function productById(id) { const p = rows.find((x) => x.id === id); return p ? { ...p } : null; }
export function productByName(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  const p = rows.find((x) => x.name.trim().toLowerCase() === n);
  return p ? { ...p } : null;
}
// The product's price in another currency, with the account's exchange rates (Configuración › Valores
// predeterminados), rounded to cents.
export function priceIn(product, code) {
  if (!product) return 0;
  const to = currencyOf(code);
  const from = currencyOf(product.currency);
  const n = Number(product.price) || 0;
  if (from === to) return n;
  const home = toHomeCurrency(n, from);
  return Math.round((home / (currencyRates()[to] || 1)) * 100) / 100;
}
// <datalist> shared by the «Producto» inputs of the line items: the catalogue names, with the key as a hint.
export const PRODUCTS_DATALIST = 'omni-products';
const escAttr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const productsDatalistHtml = () => `<datalist id="${PRODUCTS_DATALIST}">${products().map((p) => `<option value="${escAttr(p.name)}">${escAttr(p.sku)}</option>`).join('')}</datalist>`;

// ---------- writes ----------
// Returns the problem in Spanish, or null when the product can be saved.
export function validateProduct(d, excludeId = null) {
  const name = String((d && d.name) || '').trim();
  if (!name) return 'Escribe el nombre del producto';
  if (rows.some((x) => x.id !== excludeId && x.name.trim().toLowerCase() === name.toLowerCase())) return 'Ya existe un producto con ese nombre';
  const price = Number(d.price);
  if (d.price === '' || d.price === undefined || !Number.isFinite(price) || price < 0) return 'Escribe un precio válido';
  return null;
}
const norm = (d) => ({ name: String(d.name || '').trim(), sku: String(d.sku || '').trim(), price: Math.round((Number(d.price) || 0) * 100) / 100, currency: currencyOf(d.currency), description: String(d.description || '').trim() });
const persist = (p) => { if (live) enqueue(async () => { const { error } = await supabase.from('products').upsert(toDb(p), { onConflict: 'id' }); if (error) throw error; }); else saveLocal(); };
export function createProduct(d) {
  if (validateProduct(d)) return null;
  const at = new Date().toISOString();
  const p = { id: uuid(), ...norm(d), createdAt: at, updatedAt: at };
  rows.push(p);
  persist(p);
  return { ...p };
}
export function updateProduct(id, d) {
  const p = rows.find((x) => x.id === id);
  if (!p || validateProduct({ ...p, ...d }, id)) return null;
  Object.assign(p, norm({ ...p, ...d }), { updatedAt: new Date().toISOString() });
  persist(p);
  return { ...p };
}
export function deleteProduct(id) {
  const i = rows.findIndex((x) => x.id === id);
  if (i < 0) return false;
  rows.splice(i, 1);
  if (live) enqueue(async () => { const { error } = await supabase.from('products').delete().eq('id', id); if (error) throw error; });
  else saveLocal();
  return true;
}
// Tests: wait for the pending writes.
export const flushProducts = () => queue;
