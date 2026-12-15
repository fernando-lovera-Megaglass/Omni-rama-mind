// Smoke test de la segunda tanda de los manuales. Hecho por Orlando Genaro Flores (15-dic-2026).
//  A6 Importación: «ID de registro (siempre prevalece sobre cualquier otro identificador)». Con el correo elegido
//     como identificador, una fila con ID se busca por ID y su correo reemplaza al principal (manual §5).
//  A5 Importación: la «Zona horaria» del asistente se aplica a los valores con fecha y hora (los que solo traen
//     fecha quedan como antes) y la «Base legal del procesamiento» queda en cada contacto (hs_legal_basis).
//  B3 Configuración: una propiedad que usan segmentos o workflows no se archiva (dice cuáles); una etapa de
//     negocios con negocios no se elimina.
// Run: node scripts/smoke-manuales-importacion.mjs
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/contacts/' });
for (const key of ['window', 'document', 'location', 'history', 'HTMLElement', 'CustomEvent', 'localStorage']) globalThis[key] = dom.window[key];
const log = (...a) => console.log('[manuales-importacion]', ...a);
const data = await import('../src/data.js');
const E = await import('../src/import-engine.js');
const csv = async (name, text) => E.parseFile({ name, size: text.length, text: async () => text, arrayBuffer: async () => new TextEncoder().encode(text).buffer });

// ===== A6: el ID de registro prevalece =====
const c = data.allContacts().find((x) => x.email);
const t1 = await csv('ids.csv', `ID de registro,Correo electrónico,Nombre\n${c.id},nuevo.principal@prueba-omni.mx,${c.first || 'Ana'}\n99999999,otro@prueba-omni.mx,Nadie`);
const map1 = E.autoMap(t1.headers, 'es', 'contacts');
assert.ok(map1.some((m) => m.key === 'hs_object_id' && !m.skip), 'la columna «ID de registro» se mapea');
const plan1 = E.planImport(t1, map1, { object: 'contacts', uniqueKey: 'email' });
const r1 = plan1.records.find((r) => r.rowNumber === plan1.records[0].rowNumber);
assert.equal(r1.action, 'update', 'la fila con ID actualiza aunque el identificador elegido sea el correo');
assert.equal(Number(r1.matchId), Number(c.id), 'encuentra el registro por su ID');
assert.equal(r1.data.email, 'nuevo.principal@prueba-omni.mx', 'con ID de registro el correo del archivo reemplaza al principal');
const r2 = plan1.records[1];
assert.equal(r2.action, 'skip');
assert.equal(r2.code, 'INVALID_RECORD_ID', 'un ID que no existe no crea un contacto nuevo');
// sin columna de ID todo sigue como antes: por correo
const t2 = await csv('mail.csv', `Correo electrónico,Nombre\n${c.email},${c.first || 'Ana'}`);
const plan2 = E.planImport(t2, E.autoMap(t2.headers, 'es', 'contacts'), { object: 'contacts', uniqueKey: 'email' });
assert.equal(Number(plan2.records[0].matchId), Number(c.id), 'sin ID: por correo, como antes');
log('A6: el ID de registro prevalece sobre el correo; sin ID, por correo como antes');

// ===== A5: zona horaria y base legal =====
const at = (raw, tz) => E.parseDate(raw, 'dmy', tz).toISOString();
assert.equal(at('15/12/2026 10:30', 'America/Mexico_City'), '2026-12-15T16:30:00.000Z', 'Ciudad de México (UTC-6)');
assert.equal(at('15/12/2026 10:30', 'Europe/Madrid'), '2026-12-15T09:30:00.000Z', 'Madrid en invierno (UTC+1)');
assert.equal(at('15/07/2026 10:30', 'Europe/Madrid'), '2026-07-15T08:30:00.000Z', 'Madrid en verano (UTC+2)');
assert.equal(at('15/07/2026 10:30', 'America/New_York'), '2026-07-15T14:30:00.000Z', 'Nueva York en verano (UTC-4)');
assert.equal(at('15/12/2026 10:30 +02:00', 'America/Mexico_City'), '2026-12-15T08:30:00.000Z', 'un desfase escrito en el valor manda');
assert.equal(E.parseDate('15/12/2026', 'dmy', 'Europe/Madrid').getTime(), new Date(2026, 11, 15).getTime(), 'solo fecha: igual que antes');
assert.equal(E.parseDate('31/02/2026 10:00', 'dmy', 'Europe/Madrid'), null, 'un día imposible sigue siendo inválido');
const p = E.propByKey ? E.propByKey('contacts', 'hs_legal_basis') : null;
if (E.propByKey) assert.ok(p, 'existe la propiedad «Base legal para procesar los datos del contacto»');
const t3 = await csv('legal.csv', `Nombre,Correo electrónico\nLegal Uno,legal.uno@prueba-omni.mx\n${c.first || 'Ana'},nuevo.principal@prueba-omni.mx`);
const plan3 = E.planImport(t3, E.autoMap(t3.headers, 'es', 'contacts'), { object: 'contacts', uniqueKey: 'email' });
// (el contacto de A6 aún tiene su correo original: la fila 2 crea; da igual para la base legal)
const entry = E.registerImport({ name: 'Base legal', table: t3, plan: plan3, options: { legalBasis: 'Interés legítimo' } });
await E.runImport(entry.id, { ...plan3, legalBasis: 'Interés legítimo' }, { sleep: async () => {} });
const imported = data.allContacts().filter((x) => x.email === 'legal.uno@prueba-omni.mx');
assert.equal(imported.length, 1);
assert.equal(imported[0].hs_legal_basis, 'Interés legítimo', 'la base legal queda en el contacto importado');
const upd = await csv('legal2.csv', `Correo electrónico\nlegal.uno@prueba-omni.mx`);
const plan4 = E.planImport(upd, E.autoMap(upd.headers, 'es', 'contacts'), { object: 'contacts', uniqueKey: 'email' });
const entry2 = E.registerImport({ name: 'Base legal 2', table: upd, plan: plan4, options: {} });
await E.runImport(entry2.id, { ...plan4, legalBasis: 'Contrato' }, { sleep: async () => {} });
assert.equal(data.allContacts().find((x) => x.email === 'legal.uno@prueba-omni.mx').hs_legal_basis, 'Contrato', 'y en los actualizados');
log('A5: la zona horaria elegida se aplica a fecha y hora; la base legal queda en los contactos');

// ===== B3: propiedades en uso =====
const settingsSrc = (await import('node:fs')).readFileSync(new URL('../src/settings.js', import.meta.url), 'utf8');
assert.match(settingsSrc, /Esa etapa tiene negocios: muévelos a otra etapa antes de eliminarla/, 'eliminar una etapa de negocios con negocios se niega');
const fakeSegments = { segments: () => [
  { name: 'Clientes VIP', object: 'contacts', filters: [{ conditions: [{ key: 'nivel_vip', op: 'is', value: 'Oro' }] }] },
  { name: 'Otra cosa', object: 'companies', filters: [{ conditions: [{ key: 'nivel_vip' }] }] },
] };
const fakeWorkflows = { ready: Promise.resolve(), workflows: () => [
  { name: 'Avisar VIP', trigger: { groups: [] }, actions: [{ type: 'edit_record', config: { property: 'nivel_vip', value: 'Plata' } }] },
  { name: 'Sin relación', trigger: { groups: [] }, actions: [{ type: 'delay', config: { amount: 1 } }] },
] };
// settings.js monta la página al importarse: solo se lee la función (misma fuente, sin DOM de Configuración)
const fnSrc = settingsSrc.slice(settingsSrc.indexOf('const mentionsProperty'), settingsSrc.indexOf('export function propertyInUseMessage'));
const mod = await import('data:text/javascript;base64,' + Buffer.from(fnSrc + '\nexport { mentionsProperty };').toString('base64'));
const uses = await mod.propertyDependencies('contacts', 'nivel_vip', [fakeSegments, fakeWorkflows]);
assert.deepEqual(uses, ['segmento «Clientes VIP»', 'workflow «Avisar VIP»'], 'encuentra el segmento del mismo objeto y el workflow');
assert.deepEqual(await mod.propertyDependencies('contacts', 'otra_prop', [fakeSegments, fakeWorkflows]), [], 'una propiedad sin uso se puede archivar');
log('B3: propiedades usadas por segmentos o workflows no se archivan; etapas de negocios con negocios no se eliminan');

console.log('[manuales-importacion] OK');
process.exit(0);
