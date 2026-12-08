# Evidencia — user-tira-metricas-borde (8-dic-2026)

Reporte del usuario (8-dic-2026, dos capturas de la lista de Empresas): «la línea de las estadísticas no se ve bien,
el borde está mal hecho, ¿qué dice el design.md?». Hallazgo de Kimi, confirmado aquí con estilos calculados: en
`src/app.css` chocan dos bloques `.kpis` / `.kpi` — el de las tarjetas sueltas (línea ~2087: `.kpi` con borde 1px
`--c-border` y radio `--r-md`) y el de la tira de las listas (línea ~5130: contenedor `.kpis` con borde y radio, `.kpi`
solo con `border-right`) — y el segundo no anulaba el borde ni el radio del primero: cada métrica de la tira se pintaba
con borde completo y esquinas redondeadas dentro de una caja que también tiene borde y radio (dobles líneas y esquinas
pellizcadas). DESIGN.md no tenía fila para el componente.

## Qué cambió

- **`src/app.css`** — tras el bloque de la tira, tres reglas acotadas al contexto de la tira:
  `.kpis__track > .kpi { border: 0; border-right: 1px solid var(--c-border); border-radius: 0; }`,
  `.kpis__track > .kpi:last-child { border-right: 0; }` y la excepción `.kpis--static .kpis__track > .kpi { border: 1px
  solid var(--c-border); border-radius: var(--r-md); }` para la tira estática de marketing. Así la tira de las listas es
  **una sola caja** (`.kpis`: borde 1px `--c-border`, radio `--r-md`, fondo `--c-white`) con divisores verticales entre
  métricas y la última sin divisor; los botones `.kpis__nav` (32px circulares con borde) no cambian. Forma elegida:
  el reset vive solo bajo `.kpis__track` (el marcado de la tira de `src/list.js`), sin tocar la regla general `.kpi`
  ni el marcado, de modo que **las tarjetas sueltas** `.kpi` de informes (`/reports/`), de Ajustes › Calidad de los
  datos y de la tira estática de marketing (`.kpis--static`, que también usa `.kpis__track`, por eso la excepción)
  conservan su borde completo y su radio. Solo tokens; ningún valor nuevo.
- **`DESIGN.md` §2** — fila nueva «Tira de métricas (listas)» tras «Pie de lista»: contenedor `.kpis` (borde 1px
  `--c-border`, radio `--r-md`, fondo `--c-white`, margen `--sp-8` `--sp-16` `--sp-16`, separación `--sp-8`), botones
  `.kpis__nav` (32px circulares, borde `--c-border`, hover `--c-head`), `.kpi` dentro de `.kpis__track` sin borde propio,
  divisor `border-right` 1px `--c-border` (la última sin divisor), relleno `--sp-8` `--sp-24` `--sp-8` `--sp-32`, ancho
  300px, etiqueta 15px `--c-text`, iconos ⓘ ⋮ 14px `--c-muted`, valor `.kpi__value` 28px / 600; y la nota de que las
  tarjetas sueltas en grid (informes, Ajustes, marketing) son otro uso con borde completo.

## Antes / después (modo demo, métricas activadas por `localStorage crm:<objeto>:prefs {metrics:true}`; 1440 y 1280;
`herramientas/medidas-*/`)

| | Antes | Después |
|---|---|---|
| Tira de /companies/, /contacts/, /deals/ (`*-tira-<objeto>-*.png`, zoom a la unión de las dos primeras métricas `*-zoom-*`) | `.kpis` 1px + 8px **y** cada `.kpi` 1px en los cuatro lados + radio 8px → doble línea y esquinas redondeadas pellizcadas entre métricas | `.kpis` 1px + 8px; cada `.kpi` **0 / 1px / 0 / 0** (solo el divisor derecho) y radio **0**; la última 0 / 0 / 0 / 0 → una sola caja con divisores limpios |
| Tarjetas sueltas de informes (`*-informes-tarjetas-*`), marketing › Analizar (`*-marketing-tarjetas-*`) y Ajustes › Calidad de los datos (`*-ajustes-calidad-tarjetas-*`) | `.kpi` 1px en los cuatro lados + radio 8px | **igual** (1px / 1px / 1px / 1px, 8px): intactas |

La tira baja de 78 a 76px de alto (cada métrica de 76 a 74) al desaparecer el borde propio y la tabla sube 2px; sin texto encimado ni
cortado a 1440 ni a 1280.

## Pruebas

- **Spec nuevo** `tests/tira-metricas-borde.spec.js` (demo, 1440 y 1280; 5 × 2): en Empresas, Contactos y Negocios con
  las métricas activadas, `#kpis` con 1px `--c-border` en los cuatro lados y radio 8px; cada `.kpis__track > .kpi` con
  0 / 1px / 0 / 0 y radio 0 (la última 0 a la derecha), divisor del color `--c-border`; los dos `.kpis__nav` de 32×32
  circulares con borde y el › sigue desplazando la tira; en informes y en marketing › Analizar todas las tarjetas
  conservan su borde y radio 8px (en informes la última tarjeta ya iba sin borde derecho por la regla general
  `.kpi:last-child`, aspecto previo que no cambia). **10/10 en verde** (`herramientas/spec.log`); con
  `listfoot-iconos-catalogo` en el mismo servidor fresco: 20/20 (`herramientas/specs.log`).
- Smokes en verde (`herramientas/smokes/`): reports, dashboards, marketing-email, views, deals, custom-reports.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  **289 en verde, 3 rojos: 1 permitido y 2 por diseño de esta tarea.**
  - `datos-importar › visual` a 1280 (388 px): permitido por la tarea.
  - `negocios-lista › visual` ×2 (19539 px a 1440, 14061 a 1280): **por diseño** — la lista de Negocios muestra la tira de
    métricas por defecto, así que su captura base incluye la tira con el doble borde; ahora la tira es una sola caja
    y, al perder cada métrica su borde de 1px, mide 76px en vez de 78, con lo que toda la tabla sube 2px (de ahí tantos
    píxeles; `herramientas/diff-negocios-lista/`). Capturas base **no regeneradas**: pendientes de aprobación.
  - Las listas de Contactos y Empresas (sin métricas en sus bases), informes, marketing y Ajustes siguen en verde.
    Ninguna otra pantalla cambió.
- `npm run build` en verde.

## Hallazgo fuera del alcance (sin tocar)

- El bloque de la tira (línea ~5130) también sobrescribe el contenedor `.kpis` de las tarjetas sueltas (informes,
  Ajustes › Calidad, marketing): su `.kpis` se pinta como fila flexible **con borde y radio** en lugar de la cuadrícula
  de 4 columnas del primer bloque (que queda sin efecto), con cada tarjeta de 300px dentro. Es su aspecto actual
  (capturas `antes-/despues-informes-tarjetas-*`) y no cambia con esta tarea; si el usuario prefiere tarjetas sueltas
  sin caja alrededor, sería otra tarea.

## Qué falta / para decidir

1. Capturas base: `negocios-lista` (1440 y 1280) cambia por diseño (la tira es una sola caja y mide 76px en vez de 78)
   y no se regeneró; al aprobarse, regenerarla. Contactos y Empresas no tienen la tira en sus bases; informes,
   marketing y Ajustes no cambian; datos-importar a 1280 sigue pendiente.
