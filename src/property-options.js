// Opciones editables de las propiedades de selección (Configuración › Propiedades › editor de propiedad; pedido del
// usuario 9-dic-2026). El catálogo (src/properties.js: constantes del sistema, metadatos de HubSpot y propiedades
// personalizadas) es la base; lo que la persona cambia (orden, etiqueta, archivado, opciones nuevas, valor
// predeterminado y la descripción de las propiedades del sistema) se guarda aparte y gana. data.js registra el
// almacén (user_settings / account_settings) y siempre queda una copia en localStorage; sin tabla, solo localStorage.
const KEY = (type) => `crm:propoverrides:${type}`;
let store = null; // { read(key) → value | null, write(key, value) → boolean } (data.js)
export function setPropertyOverrideStore(s) { store = s; }
const readLocal = (type) => {
  try { return JSON.parse(localStorage.getItem(KEY(type))) || {}; } catch { return {}; }
};
// Todos los cambios de un objeto: { [clave de propiedad]: { options, default, desc } }.
export function propertyOverrides(type) {
  const remote = store ? store.read(KEY(type)) : null;
  const map = remote && typeof remote === 'object' ? remote : readLocal(type);
  return map && typeof map === 'object' ? map : {};
}
export const propertyOverride = (type, key) => propertyOverrides(type)[key] || null;
export function savePropertyOverride(type, key, override) {
  const map = { ...propertyOverrides(type) };
  if (override && Object.keys(override).length) map[key] = override; else delete map[key];
  try { localStorage.setItem(KEY(type), JSON.stringify(map)); } catch { /* sin espacio */ }
  if (store) store.write(KEY(type), map);
  return map[key] || null;
}
// Definición de opción normalizada: { value, label, hidden }. `value` es el nombre interno y no cambia; `label` se
// edita; `hidden` = archivada (no se ofrece al elegir; los registros que ya la tienen la siguen mostrando).
export function baseOptionDefs(hubspotMeta, options) {
  if (hubspotMeta && Array.isArray(hubspotMeta.options) && hubspotMeta.options.length) {
    return [...hubspotMeta.options]
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map((o) => ({ value: String(o.value), label: String(o.label ?? o.value).trim(), hidden: Boolean(o.hidden) }));
  }
  if (Array.isArray(options)) {
    return options
      .filter((o) => o !== undefined && o !== null && o !== '')
      .map((o) => (Array.isArray(o) ? { value: String(o[0]), label: String(o[1] ?? o[0]), hidden: false } : { value: String(o), label: String(o), hidden: false }));
  }
  return [];
}
// Aplica los cambios de la persona sobre la base: su orden, etiquetas y archivado; las opciones del catálogo que el
// cambio no conozca (añadidas al catálogo después) van al final.
export function applyOptionOverride(base, override) {
  if (!override || !Array.isArray(override.options)) return base;
  const known = new Set(override.options.map((o) => String(o.value)));
  const out = override.options.map((o) => ({ value: String(o.value), label: String(o.label ?? o.value), hidden: Boolean(o.hidden) }));
  base.forEach((o) => { if (!known.has(o.value)) out.push({ ...o }); });
  return out;
}
// Etiqueta de un valor guardado (o de varios separados por «;») según las definiciones, archivadas incluidas.
export function optionLabelOf(defs, v) {
  if (v === undefined || v === null || v === '' || !Array.isArray(defs) || !defs.length) return v;
  const one = (x) => { const s = String(x).trim(); const d = defs.find((o) => o.value === s); return d ? d.label : s; };
  return String(v).split(';').map(one).join('; ');
}
// Cuántos registros usan una opción (también dentro de valores múltiples «a;b»).
export function optionUsage(records, key, value) {
  const v = String(value);
  let n = 0;
  (records || []).forEach((r) => {
    const raw = r[key];
    if (raw === undefined || raw === null || raw === '') return;
    if (Array.isArray(raw) ? raw.map(String).includes(v) : String(raw).split(';').map((s) => s.trim()).includes(v)) n += 1;
  });
  return n;
}
