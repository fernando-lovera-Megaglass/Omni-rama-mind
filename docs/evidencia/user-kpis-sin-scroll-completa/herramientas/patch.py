import re
APP = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/'

# ---------- src/list.js ----------
p = APP + 'src/list.js'
s = open(p).read()
old_markup = '<div class="kpis" id="kpis"><button class="kpis__nav" type="button" data-action="kpis-prev" aria-label="Anterior">‹</button><div class="kpis__scroll"><div class="kpis__track" id="kpis-track"></div><div class="kpis__bar" id="kpis-bar" role="scrollbar" aria-controls="kpis-track" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Desplazar las métricas" tabindex="0"><div class="kpis__thumb"></div></div></div><button class="kpis__nav" type="button" data-action="kpis-next" aria-label="Siguiente">›</button></div>'
assert old_markup in s, 'markup'
s = s.replace(old_markup, '<div class="kpis" id="kpis"><div class="kpis__track" id="kpis-track"></div></div>')
# renderKpis: layout instead of the bar
assert '    updateKpisBar();\n  }\n' in s, 'renderKpis'
s = s.replace('    updateKpisBar();\n  }\n', '    layoutKpis();\n  }\n', 1)
# the bar functions → layoutKpis
a = s.index('  // Barra horizontal propia bajo las métricas')
b = s.index('  // ---------- Kanban board ("Vista de panel") ----------')
layout = '''  // Métricas flexibles que nunca desbordan (user, 14-dic-2026; DESIGN.md «Tira de métricas»): la pista no tiene
  // scroll horizontal ni flechas ni barra; caben tantas columnas como permita el mínimo de KPI_MIN px y, si hacen falta
  // dos filas, se reparten por igual (6 → 3 + 3, no 5 + 1). --kpi-cols fija el ancho base de cada métrica en el CSS.
  const KPI_MIN = 180;
  function layoutKpis() {
    const track = $('kpis-track');
    const box = $('kpis');
    if (!track || !box || box.hidden) return;
    const n = track.children.length;
    const width = track.clientWidth || box.clientWidth;
    if (!n || !width) return;
    const fit = Math.max(1, Math.floor(width / KPI_MIN));
    const rows = Math.ceil(n / fit);
    track.style.setProperty('--kpi-cols', String(Math.ceil(n / rows)));
  }

'''
s = s[:a] + layout + s[b:]
# the arrows' click handler and the bar wiring go away
old_nav = '''  if (cfg.summary) {
    wireKpisBar();
    $('kpis').addEventListener('click', (e) => {
      const nav = e.target.closest('[data-action^="kpis-"]');
      if (!nav) return;
      e.stopPropagation();
      $('kpis-track').scrollBy({ left: nav.dataset.action === 'kpis-next' ? 320 : -320, behavior: 'smooth' });
    });
  }
'''
assert old_nav in s, 'nav handler'
s = s.replace(old_nav, '')
# relayout on resize (the existing list resize handler)
old_resize = '''  window.addEventListener('resize', () => {
    if (cell) placePopover(cell.td);
    fitColumns();
  });'''
assert old_resize in s, 'resize'
s = s.replace(old_resize, '''  window.addEventListener('resize', () => {
    if (cell) placePopover(cell.td);
    fitColumns();
    layoutKpis();
  });''')
assert 'updateKpisBar' not in s and 'wireKpisBar' not in s and 'kpis__nav' not in s
open(p, 'w').write(s)

# ---------- src/app.css ----------
p = APP + 'src/app.css'
c = open(p).read()
a = c.index('.kpis__nav {')
b = c.index('.panel--list .kpis::after {')
b = c.index('}\n', b) + 2
new_css = '''/* Tira de métricas de las listas sin scroll horizontal (corrección del usuario, 14-dic-2026; DESIGN.md «Tira de
   métricas (listas)»): las métricas ya no miden 300px fijos ni se desplazan con flechas ni barra — flexan para que
   quepan TODAS en el ancho disponible (mínimo 180px) y, si ni con el mínimo caben en una fila, la tira las reparte en
   dos filas por igual (src/list.js fija --kpi-cols). Divisores: border-right entre métricas (la pista es 1px más ancha
   y la caja recorta con overflow: hidden, así el divisor del final de cada fila coincide con el borde de la caja: sin
   doble borde) y 1px --c-border entre filas (row-gap sobre el fondo --c-border de la pista). El recuadro (borde 1px
   --c-border, radio --r-md) se ve completo a cualquier ancho. */
.panel--list .kpis {
  position: sticky; /* pegajosa bajo la barra superior (aprobado 11-dic-2026) */
  top: var(--topbar-h);
  z-index: 24; /* por encima de la tabla y sus columnas fijas (3–4), bajo la barra superior (40) y la masiva (25) */
  overflow: hidden;
  /* anillo blanco que cubre los márgenes (--sp-8 arriba, --sp-16 abajo y a los lados) mientras está pegada: las filas
     pasan por debajo sin asomar; a reposo se confunde con el panel */
  box-shadow: 0 0 0 var(--sp-16) var(--c-white);
}

.panel--list .kpis__track {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  row-gap: 1px;
  margin-right: -1px;
  background: var(--c-border);
}

.panel--list .kpis__track > .kpi {
  flex: 1 1 calc(100% / var(--kpi-cols, 1));
  min-width: 180px;
  box-sizing: border-box;
  background: var(--c-white);
  scroll-snap-align: none;
}

'''
c = c[:a] + new_css + c[b:]
# the strip's own flex row: only the track inside now
old_box = '''.kpis {
  display: flex;
  align-items: center;
  gap: var(--sp-8);
  margin: var(--sp-8) var(--sp-16) var(--sp-16);'''
assert old_box in c, 'kpis box'
c = c.replace(old_box, '''.kpis {
  display: flex;
  align-items: stretch;
  margin: var(--sp-8) var(--sp-16) var(--sp-16);''')
assert 'kpis__nav' not in c and 'kpis__bar' not in c and 'kpis__scroll' not in c and 'kpis__thumb' not in c
open(p, 'w').write(c)

# ---------- DESIGN.md ----------
p = APP + 'DESIGN.md'
d = open(p).read()
lines = d.split('\n')
idx = next(i for i, l in enumerate(lines) if l.startswith('| Tira de métricas (listas)'))
lines[idx] = ('| Tira de métricas (listas) (pedido por el usuario, 8-dic-2026; pegajosa 11-dic-2026; **sin scroll horizontal, métricas flexibles que envuelven**, corrección del usuario 14-dic-2026) '
  '| `.kpis` (`#kpis`) > `.kpis__track` > `.kpi` (`.kpi__head` > `.kpi__label` + `.kpi__info` ⓘ + `.kpi__more` ⋮; `.kpi__value`); «Mostrar métricas» en Ver configuración '
  '| contenedor **76px con una fila** (métrica 74: 8 + 15 + 34 + 8 + separación; + bordes) · **151px con dos filas** (74 + 1 + 74 + bordes); a ≤ 1180px la escala de §1 da 72 / 143 · valor 28px / 600 '
  '| contenedor 0 · métrica `--sp-8` `--sp-24` `--sp-8` `--sp-32` '
  '| etiqueta 15px `--c-text` · iconos ⓘ ⋮ 14px `--c-muted` · valor 28px / 600 '
  '| `--r-md` (tira) '
  '| **Una sola caja**: `.kpis` con borde 1px `--c-border`, radio `--r-md`, fondo `--c-white`, margen `--sp-8` `--sp-16` `--sp-16`; **el recuadro se ve completo en los cuatro lados a cualquier ancho** (1440, 1280 y 880, tema claro y oscuro). '
  '**Nunca tiene scroll horizontal, ni flechas ni barra**: las métricas flexan (`flex: 1 1 calc(100% / N)`, **mínimo 180px**, `box-sizing: border-box`) para que quepan todas en el ancho disponible y, si ni con el mínimo caben en una fila, la pista envuelve (`flex-wrap`) en dos filas repartidas por igual (N = columnas por fila, `src/list.js` `layoutKpis`: 6 métricas a 1280 → 3 + 3; se recalcula al cambiar el ancho). '
  'Divisores: `border-right` 1px `--c-border` entre métricas (la pista mide 1px más, `margin-right: -1px`, y la caja recorta con `overflow: hidden`, así el divisor del final de cada fila coincide con el borde de la caja y no hay doble borde ni en los extremos ni en el salto de fila) y 1px `--c-border` entre filas (`row-gap: 1px` sobre el fondo `--c-border` de la pista; cada `.kpi` con fondo `--c-white`, sin borde propio ni radio). '
  '**Pegajosa en las listas** (`.panel--list .kpis`, aprobado 11-dic-2026): `position: sticky; top: var(--topbar-h)`, `z-index` 24 (por encima de la tabla y de sus columnas fijas, por debajo de la barra superior 40 y de la barra de selección masiva `.bulk` 25), fondo `--c-white` y un anillo blanco `box-shadow: 0 0 0 --sp-16 --c-white` que cubre sus márgenes para que las filas pasen por debajo sin asomar. '
  'Las tarjetas sueltas `.kpi` de informes, Ajustes › Calidad de los datos y la tira estática de marketing (`.kpis--static`) son otro uso: conservan su borde completo 1px `--c-border` y radio `--r-md` (regla general `.kpi`) y no son pegajosas |')
open(p, 'w').write('\n'.join(lines))
print('ok')
