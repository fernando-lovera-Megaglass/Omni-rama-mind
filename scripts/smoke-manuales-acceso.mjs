// Smoke test de A4: acceso a pipelines de negocios y a segmentos (manuales de negocios y de segmentos; decisión
// del usuario del 15-dic-2026: en pantalla, con la tabla de miembros). Hecho por Orlando Genaro Flores.
//  - «Asignar usuarios y equipos» de un pipeline: Disponible para todos / Privado / usuarios y equipos elegidos
//    (por correo de la sesión, por nombre o por equipo); los administradores ven todos.
//  - Los selectores (tablero, crear negocio, cambiar de pipeline) solo ofrecen los pipelines permitidos.
//  - Pestaña «Acceso» de un segmento: Ver / Editar con Todos / Solo yo / Equipos concretos.
// Run: node scripts/smoke-manuales-acceso.mjs
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/deals/' });
for (const key of ['window', 'document', 'location', 'history', 'HTMLElement', 'CustomEvent', 'localStorage']) globalThis[key] = dom.window[key];
const log = (...a) => console.log('[manuales-acceso]', ...a);
const data = await import('../src/data.js');

// ---- identidad: modo local, por el directorio de Configuración › Usuarios y equipos ----
const me = data.accessIdentity();
assert.equal(me.admin, true, 'en la demo, el usuario de la app es superadministrador (como muestra Configuración)');
const admin = { email: 'admin@megaglass.us', name: 'Admin', team: '', admin: true };
const ana = { email: 'ana@megaglass.us', name: 'Ana', team: 'Ventas Norte', admin: false };
const beto = { email: 'beto@megaglass.us', name: 'Beto', team: 'Soporte', admin: false };

// ---- pipelines ----
const all = { name: 'Todos', access: { mode: 'all' } };
const priv = { name: 'Privado', access: { mode: 'private', users: ['Ana'], emails: ['ana@megaglass.us'] } };
const byTeam = { name: 'Equipo', access: { mode: 'select', teams: ['Ventas Norte'], users: [], emails: [] } };
const byUser = { name: 'Usuario', access: { mode: 'select', teams: [], users: ['Beto'], emails: ['BETO@megaglass.us'] } };
assert.equal(data.pipelineAccessible({ name: 'sin acceso guardado' }, beto), true, 'sin configuración: todos');
assert.equal(data.pipelineAccessible(all, beto), true);
assert.equal(data.pipelineAccessible(priv, ana), true, 'privado: su dueña');
assert.equal(data.pipelineAccessible(priv, beto), false, 'privado: los demás no');
assert.equal(data.pipelineAccessible(priv, admin), true, 'los administradores ven todos');
assert.equal(data.pipelineAccessible(byTeam, ana), true, 'por equipo');
assert.equal(data.pipelineAccessible(byTeam, beto), false);
assert.equal(data.pipelineAccessible(byUser, beto), true, 'por correo, sin importar mayúsculas');
assert.equal(data.pipelineAccessible(byUser, { ...beto, name: '' }), true, 'con sesión basta el correo');
assert.equal(data.pipelineAccessible(byUser, ana), false);
assert.equal(data.pipelineAccessible({ ...priv, access: { ...priv.access, teams: ['Soporte'] } }, beto), false, 'privado ignora equipos');
log('pipelines: todos / privado / por equipo / por usuario; administradores ven todo');

// ---- lo que se ofrece al elegir ----
localStorage.setItem('crm:users', JSON.stringify([{ name: 'Fernando L.', email: 'fernando@megaglass.us', team: 'Soporte', role: 'Usuario' }]));
assert.equal(data.accessIdentity().admin, false, 'el directorio dice que ya no es administrador');
assert.equal(data.accessIdentity().team, 'Soporte');
const defs = data.dealPipelineDefs();
assert.ok(defs.length >= 2, 'hay al menos dos pipelines de negocios');
defs[0].access = { mode: 'select', teams: ['Ventas Norte'], users: [], emails: [] };
data.saveDealPipelineDefs(defs);
assert.deepEqual(data.accessibleDealPipelines(), data.dealPipelineDefs().slice(1).map((d) => d.name), 'el pipeline de otro equipo no se ofrece');
const d2 = data.dealPipelineDefs(); d2[0].access = { mode: 'select', teams: ['Soporte'], users: [], emails: [] }; data.saveDealPipelineDefs(d2);
assert.equal(data.accessibleDealPipelines()[0], d2[0].name, 'con su equipo sí');
const d3 = data.dealPipelineDefs(); d3.forEach((d) => { d.access = { mode: 'private', users: ['Otra'], emails: ['otra@megaglass.us'] }; }); data.saveDealPipelineDefs(d3);
assert.equal(data.accessibleDealPipelines().length, d3.length, 'si no le queda ninguno se ofrecen todos (la pantalla no se rompe)');
const d4 = data.dealPipelineDefs(); d4.forEach((d) => { d.access = { mode: 'all' }; }); data.saveDealPipelineDefs(d4);
log('selectores: solo los pipelines permitidos');

// ---- segmentos ----
const seg = (access, creator = 'Otro') => ({ name: 's', creator, access });
assert.equal(data.segmentAccessible(seg({}), 'view', beto), true, 'sin acceso guardado: todos');
assert.equal(data.segmentAccessible(seg({ view: 'me', edit: 'me', ownerEmail: 'ana@megaglass.us' }), 'view', ana), true, 'Solo yo: su dueña');
assert.equal(data.segmentAccessible(seg({ view: 'me', edit: 'me', ownerEmail: 'ana@megaglass.us' }), 'view', beto), false, 'Solo yo: los demás no lo ven');
assert.equal(data.segmentAccessible(seg({ view: 'me', ownerEmail: 'ana@megaglass.us' }), 'view', admin), true, 'administradores sí');
assert.equal(data.segmentAccessible(seg({ view: 'all', edit: 'teams', teams: ['Ventas Norte'] }), 'view', beto), true, 'ver: todos');
assert.equal(data.segmentAccessible(seg({ view: 'all', edit: 'teams', teams: ['Ventas Norte'] }), 'edit', beto), false, 'editar: solo el equipo');
assert.equal(data.segmentAccessible(seg({ view: 'all', edit: 'teams', teams: ['Ventas Norte'] }), 'edit', ana), true);
assert.equal(data.segmentAccessible(seg({ view: 'me' }, 'Beto'), 'view', beto), true, 'segmentos antiguos sin dueño guardado: por el nombre del creador');
log('segmentos: ver y editar con Todos / Solo yo / Equipos concretos');

// ---- las pantallas usan estas reglas ----
const { readFileSync } = await import('node:fs');
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
assert.match(src('deals.js'), /options: accessibleDealPipelines/, 'el selector del tablero');
assert.match(src('create-deal.js'), /const pipelines = accessibleDealPipelines\(\)/, 'el panel Crear negocio');
assert.match(src('record.js'), /accessibleDealPipelines\(\)/, 'cambiar de pipeline en la ficha');
assert.match(src('segments.js'), /segmentAccessible\(s, 'view'\)/, 'la lista de segmentos');
assert.match(src('segment-editor.js'), /segmentAccessible\(existing, 'edit'\)/, 'el editor del segmento');
assert.doesNotMatch(src('settings.js'), /users: \['Fernando L\.'\]/, '«Privado para mí» ya no guarda un nombre fijo');
console.log('[manuales-acceso] OK');
process.exit(0);
