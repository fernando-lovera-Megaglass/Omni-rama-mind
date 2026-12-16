// Prueba de la biblioteca de productos (src/products-data.js): catálogo, validación, conversión de moneda y
// selección desde los elementos de pedido. Hecho por Orlando Genaro Flores (16-dic-2026).
// Run: node scripts/smoke-productos.mjs
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[productos]', ...a);
const fail = (msg) => { console.error(`[productos] FAIL: ${msg}`); process.exit(1); };
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); } };
const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/settings/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.location = dom.window.location;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Event = dom.window.Event;

const data = await import(resolve(here, '../src/data.js'));
const P = await import(resolve(here, '../src/products-data.js'));
await P.ready;

// 1) Modo demo: empieza con los productos [Prueba], ordenados por nombre.
const seed = P.products();
if (seed.length !== 4 || !seed.every((p) => p.name.startsWith('[Prueba]'))) fail(`semilla: ${seed.map((p) => p.name)}`);
if (seed.map((p) => p.name).join() !== [...seed.map((p) => p.name)].sort((a, b) => a.localeCompare(b, 'es')).join()) fail('orden por nombre');
log(`semilla demo: ${seed.length} productos [Prueba]`);

// 2) Validación: nombre, precio y nombre repetido (sin importar mayúsculas).
if (P.validateProduct({ name: '', price: 1 }) !== 'Escribe el nombre del producto') fail('sin nombre');
if (P.validateProduct({ name: 'X', price: '' }) !== 'Escribe un precio válido') fail('sin precio');
if (P.validateProduct({ name: 'X', price: -3 }) !== 'Escribe un precio válido') fail('precio negativo');
if (P.createProduct({ name: '', price: 5 }) !== null) fail('no crea sin nombre');
const esp = P.createProduct({ name: ' Espejo 4 mm ', sku: 'ESP-4', price: '20.456', currency: 'USD', description: 'Por m²' });
if (!esp || esp.name !== 'Espejo 4 mm' || esp.price !== 20.46 || esp.currency !== 'USD') fail(`crear: ${JSON.stringify(esp)}`);
if (P.validateProduct({ name: 'ESPEJO 4 MM', price: 1 }) !== 'Ya existe un producto con ese nombre') fail('nombre repetido');
if (P.validateProduct({ name: 'ESPEJO 4 MM', price: 1 }, esp.id) !== null) fail('el propio producto no choca consigo mismo');
log('validación: nombre, precio y duplicados');

// 3) Se guarda en localStorage (modo demo), se edita y se elimina.
const stored = () => JSON.parse(localStorage.getItem('crm:products'));
if (!stored().some((p) => p.id === esp.id)) fail('guardado local');
const upd = P.updateProduct(esp.id, { price: 25 });
if (!upd || upd.price !== 25 || stored().find((p) => p.id === esp.id).price !== 25) fail('editar');
if (P.updateProduct(esp.id, { name: seed[0].name })) fail('editar a un nombre que ya existe');
log('crear, editar y guardar');

// 4) Búsqueda por nombre exacto (la que usan los elementos de pedido) y conversión a la moneda del negocio.
if (P.productByName('espejo 4 mm')?.id !== esp.id || P.productByName('Espejo') !== null) fail('búsqueda por nombre');
if (P.priceIn(upd, 'USD') !== 25) fail('misma moneda');
const expected = Math.round((data.toHomeCurrency(25, 'USD') / (data.currencyRates().EUR || 1)) * 100) / 100;
if (P.priceIn(upd, 'EUR') !== expected) fail(`conversión USD→EUR ${P.priceIn(upd, 'EUR')} ≠ ${expected}`);
log(`precio en la moneda del negocio: USD 25 → EUR ${expected}`);

// 5) La lista que ofrecen los campos «Producto».
const html = P.productsDatalistHtml();
if (!html.startsWith(`<datalist id="${P.PRODUCTS_DATALIST}">`) || (html.match(/<option /g) || []).length !== 5 || !html.includes('value="Espejo 4 mm"')) fail('datalist');
log('lista de productos para los elementos de pedido');

// 6) Eliminar.
if (!P.deleteProduct(esp.id) || P.productById(esp.id) || stored().length !== 4) fail('eliminar');
if (P.deleteProduct('no-existe')) fail('eliminar uno que no existe');
log('eliminar');
log('OK');
