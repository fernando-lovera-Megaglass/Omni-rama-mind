// Panel fijo (position: fixed) anclado a un elemento de la página: el menú de la celda Propietario, el editor de
// celda, el menú ⋮ de la cabecera de las listas, los menús de la tabla de llamadas, el selector de tokens y los
// autocompletados. Mientras el panel esté abierto se recoloca con cada scroll (en captura: el de cualquier contenedor,
// no solo el de la ventana) y cada resize, y se cierra si el ancla sale de la ventana o de su contenedor de
// desplazamiento (pedido del usuario, 11-dic-2026: antes la posición se calculaba una sola vez al abrir y el menú se
// despegaba de su campo al hacer scroll).
//   anchorFixedPanel({ anchor, place, close, within, alive }) → función que deja de seguir el ancla.
//   place(): vuelve a colocar el panel a partir del ancla; close(): cierra el panel (ancla fuera de la vista);
//   within: contenedor con desplazamiento propio (p. ej. la tabla) fuera del cual el ancla ya no se ve;
//   alive(): false cuando el panel ya se cerró por otro camino (se deja de seguir sin llamar a close).
export function anchorFixedPanel({ anchor, place, close = null, within = null, alive = null }) {
  if (!anchor || typeof place !== 'function') return () => {};
  let raf = 0;
  let stopped = false;
  const overlaps = (r, w) => !(r.bottom <= w.top || r.top >= w.bottom || r.right <= w.left || r.left >= w.right);
  const visible = () => {
    const r = anchor.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (!overlaps(r, { top: 0, left: 0, bottom: vh, right: vw })) return false;
    if (within && within.getBoundingClientRect && !overlaps(r, within.getBoundingClientRect())) return false;
    return true;
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    document.removeEventListener('scroll', schedule, true);
    window.removeEventListener('resize', schedule);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  const update = () => {
    raf = 0;
    if (stopped) return;
    if (!anchor.isConnected || (alive && !alive())) { stop(); return; }
    if (!visible()) { stop(); if (close) close(); return; }
    place();
  };
  function schedule() { if (!raf && !stopped) raf = requestAnimationFrame(update); }
  document.addEventListener('scroll', schedule, true);
  window.addEventListener('resize', schedule);
  place();
  return stop;
}
