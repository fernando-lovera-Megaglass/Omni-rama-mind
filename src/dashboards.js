const KEY = 'crm:dashboards';
const TEAM_KEY = 'crm:dashboards:ventas-extranjero';
// Las nueve tarjetas de src/sales-dashboard.js, filtradas al inicio por su pipeline (src/dashboard-filters.js).
const TEAM_SEED = { id: 'ventas-extranjero', name: 'Ventas Extranjero', shared: true, template: 'equipo', hidden: [], pins: [], order: Array.from({ length: 9 }, (_, n) => `equipo:${n}`), filters: { pipeline: 'Ventas Extranjero' } };
// `shared` (src/report-catalog.js): los paneles con acceso, que viven en los ajustes de la cuenta y no en este navegador.
export function createDashboardStore(storage = localStorage, { shared, canView = () => true, canEdit = () => true } = {}) {
  // The sales template has 6 cards (the sixth is «Embudo de ventas»), the other two have 4.
  const SALES_CARDS = 6;
  const seeds = () => ['ventas', 'marketing', 'servicio'].map((id, i) => ({ id, name: `Panel de ${id}`, shared: i !== 2, template: id, hidden: [], pins: [], order: Array.from({ length: i ? 4 : SALES_CARDS }, (_, n) => `${id}:${n}`) }));
  let rows = JSON.parse(storage.getItem(KEY) || 'null') || seeds();
  const save = next => { storage.setItem(KEY, JSON.stringify(next)); rows = next; };
  if (!rows.length) rows = seeds();
  // Dashboards saved before the funnel existed: an empty sales dashboard (every card hidden) stays empty.
  rows = rows.map(r => {
    if (r.funnelAdded || r.template !== 'ventas') return r;
    const earlier = Array.from({ length: SALES_CARDS - 1 }, (_, n) => `ventas:${n}`);
    const allHidden = earlier.every(k => (r.hidden || []).includes(k));
    return { ...r, funnelAdded: true, hidden: allHidden ? [...new Set([...(r.hidden || []), `ventas:${SALES_CARDS - 1}`])] : r.hidden || [] };
  });
  // «Ventas Extranjero» (17-dic-2026, hecho por Orlando Genaro Flores): se agrega una sola vez a los paneles ya
  // guardados, para que siga borrado si alguien lo elimina.
  if (!storage.getItem(TEAM_KEY)) {
    if (!rows.some(r => r.id === TEAM_SEED.id)) rows = [...rows, structuredClone(TEAM_SEED)];
    storage.setItem(TEAM_KEY, '1');
  }
  save(rows);
  let team = shared ? shared.list().filter(r => canView(r)) : [];
  const all = () => [...rows, ...team];
  return {
    list: () => structuredClone(all()),
    get: id => structuredClone(all().find(r => r.id === id)),
    canEdit: id => { const r = all().find(x => x.id === id); return Boolean(r) && canEdit(r); },
    update(id, patch) {
      const row = all().find(r => r.id === id); if (!row) return;
      const next = { ...row, ...patch };
      // Al darle acceso, un panel de este navegador pasa a los de la cuenta.
      if (!next.access) { save(rows.map(r => r.id === id ? next : r)); return; }
      const editable = canEdit(row);
      if (!row.access) { if (rows.length === 1) throw new Error('Conserva al menos un panel en este navegador.'); save(rows.filter(r => r.id !== id)); team = [...team, next]; }
      else team = team.map(r => r.id === id ? next : r);
      if (editable) shared.save(next); // quien solo puede ver cambia filtros en su pantalla, sin guardarlos
    },
    create(name, isShared, source) {
      name = name.trim(); if (!name) throw new Error('Escribe un nombre.');
      const row = { ...(source || { template: 'ventas', showKpis: false, hidden: Array.from({length: SALES_CARDS}, (_, i) => `ventas:${i}`), pins: [], order: Array.from({length: SALES_CARDS}, (_, i) => `ventas:${i}`), funnelAdded: true }), id: crypto.randomUUID(), name: name.slice(0, 120), shared: isShared };
      if (row.access) { team = [...team, row]; shared.save(row); } else save([...rows, row]);
      return structuredClone(row);
    },
    remove(id) {
      const row = team.find(r => r.id === id);
      if (row) { if (!canEdit(row)) throw new Error('Solo puede eliminarlo quien puede editarlo.'); team = team.filter(r => r.id !== id); shared.remove(id); return; }
      if (rows.length === 1) throw new Error('Conserva al menos un panel.'); save(rows.filter(r => r.id !== id));
    },
    migratePins(reports) {
      save(rows.map(r => r.pinsMigrated ? r : { ...r, pinsMigrated: true, pins: r.id === 'ventas' ? [...new Set([...(r.pins || []), ...reports.filter(p => p.pinned).map(p => p.id)])] : r.pins || [] }));
    },
  };
}
