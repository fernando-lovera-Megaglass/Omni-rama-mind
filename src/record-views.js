// Vistas de registro por equipo (tabla record_views, supabase/record_views.sql): la lista de vistas de cada objeto
// y el diseño de cada una, para la página de registro ('record') y el panel de vista previa ('preview').
// data.js crea el almacén con el cliente de Supabase y lo enlaza a layout-defaults.js (bindRecordViews); hasta que
// init() lee la tabla, layout-defaults sigue con localStorage / user_settings como siempre (modo demo o sin sesión).
// Las escrituras van directas a la tabla; layout-defaults conserva además la copia local como respaldo sin conexión.
export function createRecordViews(client, storage) {
  const rows = new Map(); // `${object_type}|${kind}|${name}` → fila de record_views
  let live = false;
  const keyOf = (type, kind, name) => `${type}|${kind}|${name}`;
  const PENDING_KEY = 'crm:recordviews:pending';
  const readPending = () => { try { const v = JSON.parse(storage.getItem(PENDING_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const writePending = (list) => { try { if (list.length) storage.setItem(PENDING_KEY, JSON.stringify(list)); else storage.removeItem(PENDING_KEY); } catch { /* sin almacenamiento */ } };

  const entryOf = (r) => ({ name: r.name, teams: Array.isArray(r.teams) ? r.teams : [], updated: r.updated_at, by: r.updated_by || '' });
  const layoutRow = (r) => (r && r.layout && typeof r.layout === 'object' && !Array.isArray(r.layout) && Object.keys(r.layout).length ? r.layout : null);

  async function init() {
    const { data, error } = await client.from('record_views').select('*').order('updated_at');
    if (error) throw error;
    rows.clear();
    (data || []).forEach((r) => rows.set(keyOf(r.object_type, r.kind, r.name), r));
    live = true;
    await flush();
  }

  // Reintenta las escrituras que fallaron (sin conexión): en orden, hasta la primera que vuelva a fallar.
  async function flush() {
    const pending = readPending();
    if (!pending.length) return { ok: true };
    const left = [];
    for (let i = 0; i < pending.length; i++) {
      const op = pending[i];
      const r = await (op.op === 'remove' ? write('remove', op) : op.op === 'rename' ? write('rename', op) : write('save', op));
      if (!r.ok) { left.push(...pending.slice(i)); break; }
    }
    writePending(left);
    return { ok: !left.length };
  }

  async function write(op, p) {
    try {
      if (op === 'save') {
        const payload = { object_type: p.type, kind: p.kind, name: p.name };
        if (p.teams !== undefined) payload.teams = Array.isArray(p.teams) ? p.teams : [];
        if (p.layout !== undefined) payload.layout = p.layout && typeof p.layout === 'object' ? p.layout : {};
        if (p.by !== undefined) payload.updated_by = String(p.by || '');
        const { data, error } = await client.from('record_views').upsert(payload, { onConflict: 'object_type,kind,name' }).select('*');
        if (error) return { ok: false, error };
        const row = Array.isArray(data) ? data[0] : data;
        if (row) rows.set(keyOf(row.object_type, row.kind, row.name), row);
        return { ok: true };
      }
      if (op === 'rename') {
        const { data, error } = await client.from('record_views').update({ name: p.to }).match({ object_type: p.type, kind: p.kind, name: p.from }).select('*');
        if (error) return { ok: false, error };
        const row = Array.isArray(data) ? data[0] : data;
        rows.delete(keyOf(p.type, p.kind, p.from));
        if (row) rows.set(keyOf(row.object_type, row.kind, row.name), row);
        return { ok: true };
      }
      const { error } = await client.from('record_views').delete().match({ object_type: p.type, kind: p.kind, name: p.name });
      if (error) return { ok: false, error };
      rows.delete(keyOf(p.type, p.kind, p.name));
      return { ok: true };
    } catch (error) {
      return { ok: false, error };
    }
  }

  // Escritura con cola: si falla, queda pendiente (localStorage) y se reintenta en el próximo init()/flush().
  async function queued(op, p) {
    const pending = readPending();
    if (pending.length) { pending.push({ op, ...p }); writePending(pending); return flush(); }
    const r = await write(op, p);
    if (!r.ok) { console.warn('[record_views] escritura pendiente:', op, p.name || p.from, r.error && r.error.message); writePending([{ op, ...p }]); }
    return r;
  }

  return {
    init,
    flush,
    isLive: () => live,
    rows,
    hasPending: () => readPending().length > 0,
    // La lista de vistas de un objeto y clase, como la pinta Configuración ({ name, teams, updated, by }).
    list: (type, kind) => [...rows.values()].filter((r) => r.object_type === type && r.kind === kind).map(entryOf),
    // El diseño guardado de una vista (null si la fila no tiene diseño todavía).
    layoutOf: (type, kind, name) => layoutRow(rows.get(keyOf(type, kind, name))),
    // Optimista: la fila local se actualiza antes de que responda la tabla, para que la pantalla no espere.
    save(type, kind, { name, teams, layout, by }) {
      const prev = rows.get(keyOf(type, kind, name)) || { object_type: type, kind, name, teams: [], layout: {}, updated_by: '', updated_at: new Date().toISOString() };
      rows.set(keyOf(type, kind, name), { ...prev, ...(teams !== undefined ? { teams } : {}), ...(layout !== undefined ? { layout } : {}), ...(by !== undefined ? { updated_by: by } : {}), updated_at: new Date().toISOString() });
      return queued('save', { type, kind, name, teams, layout, by });
    },
    rename(type, kind, from, to) {
      const prev = rows.get(keyOf(type, kind, from));
      if (prev) { rows.delete(keyOf(type, kind, from)); rows.set(keyOf(type, kind, to), { ...prev, name: to }); }
      return queued('rename', { type, kind, from, to });
    },
    remove(type, kind, name) {
      rows.delete(keyOf(type, kind, name));
      return queued('remove', { type, kind, name });
    },
  };
}
