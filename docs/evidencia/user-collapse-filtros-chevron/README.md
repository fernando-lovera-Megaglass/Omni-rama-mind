# Evidencia — user-collapse-filtros-chevron (14-dic-2026)

Pedido del usuario (14-dic-2026, captura de Negocios): la flecha del botón circular «Mostrar u ocultar filtros»
(`#collapse-btn`) no se veía centrada. Causa: era el glifo de texto «︿» / «﹀», dibujado con las métricas de la fuente
(una caja de 16 × 20 cuya tinta queda abajo en «︿» y arriba en «﹀»), así que dentro del círculo de 40px se veía
descentrado aunque su caja estuviera centrada.

## Qué cambió

1. **Catálogo** (`src/action-icons.js`): iconos nuevos **`chevron-up`** (`M6 15l6-6 6 6`) y **`chevron-down`**
   (`M6 9l6 6 6-6`), 24×24, `fill: none`, trazo 1.8, extremos y uniones redondos, como el resto. No había ningún
   chevron de línea en el catálogo (los `‹ ›` y «⌄» de la ficha son texto); el sistema pasa de 70 a 72 iconos.
2. **Botón de filtros** (`src/list.js`): `#collapse-btn` lleva `<span class="collapse-ico">` con el SVG; el estado
   abierto / cerrado alterna `chevron-up` / `chevron-down` (`innerHTML` del catálogo en vez de `textContent` ︿ / ﹀).
   `aria-label` («Mostrar u ocultar filtros»), tooltip («Ocultar filtros» / «Mostrar filtros») y comportamiento
   (`toggle-filters`, preferencia guardada) iguales. CSS (`src/app.css`): `.icon-btn--round .collapse-ico` de 16 × 16
   en `--c-muted` (como los iconos de los demás botones de icono), centrado por el `inline-flex` del botón redondo
   (regla de centrado del 30-nov-2026).
3. **Barrido**: el par «︿ / ﹀» solo se usaba en ese botón (`grep` en `src`, `tests` y `scripts`). Otros glifos de
   plegar que siguen como texto y **no se tocan** (no son el mismo par ni botones circulares): «⌄» de plegar tarjeta
   (`.card__toggle .chev`, ficha), «‹ ›» de plegar columna (`.col-toggle__chev`, ficha), «‹ ›» de plegar la barra
   lateral (`.sidenav__collapse-ico`) y el menú de Ajustes (`.snav__collapse`): siguen en la lista de pendientes.
4. **DESIGN.md**: «︿» fuera de la lista de glifos pendientes (§5) con la nota de que «Mostrar u ocultar filtros» usa
   los chevrons del catálogo; `chevron-up` / `chevron-down` en el catálogo de §3 (72 iconos); y en la fila «Botón de
   icono redondo» cómo va el icono dentro del botón. El resto de pendientes (⋯ ↑ ↓ ⇅ + ↗ ⋮ ✦) se queda como está.

## Medido (modo demo, lista de Negocios; `herramientas/medidas-antes|despues/*.json`)

| | Antes | Después |
|---|---|---|
| Contenido del botón | texto «︿» (abierto) / «﹀» (cerrado), caja de 16.3 × 20 en `--c-text` | `svg` `chevron-up` / `chevron-down` de **16 × 16** en **`--c-muted`** (`rgb(138,138,138)` claro, `rgb(147,161,176)` oscuro) |
| Centro del icono frente al centro del botón (40 × 40) | la caja de texto queda centrada (dx 0, dy 0) pero su tinta no: «︿» cae en la mitad inferior y «﹀» en la superior (zoom) | **dx 0, dy 0 y la tinta centrada** (el trazo del chevron ocupa el centro de su viewBox) |
| Tooltip / barra de filtros | «Ocultar filtros» → clic → «Mostrar filtros» y `#quickbar` oculto | igual |

Igual a 1440 y 1280, claro y oscuro.

## Capturas (1440 y 1280; claro y oscuro; escala 2)

| Estado | Archivos |
|---|---|
| Zoom del botón con los filtros visibles (chevron arriba) | `antes-/despues-<light\|dark>-abierto-zoom-<ancho>.png` |
| Zoom del botón con los filtros ocultos (chevron abajo) | `antes-/despues-<light\|dark>-cerrado-zoom-<ancho>.png` |
| La barra de herramientas con el botón, en ambos estados | `antes-/despues-<light\|dark>-<abierto\|cerrado>-barra-<ancho>.png` |

En las «antes» se ve el glifo pegado al borde inferior («︿») o superior («﹀») del círculo; en las «después» el chevron
queda en el centro. Sin texto encimado ni cortado; sin errores en consola (fixture).

## Pruebas

- **Spec nuevo** `tests/collapse-filtros-chevron.spec.js` (demo, 1440 y 1280; Negocios y Contactos en claro, Negocios y
  Tareas en oscuro): botón de 40 × 40 redondo con `aria-label`; un `svg` de 16 × 16 con trazo 1.8 en `--c-muted` y sin
  texto; centro del icono = centro del botón (±0.5px) en ambos estados; pulsar oculta / muestra la barra de filtros,
  cambia el tooltip y alterna el trazado del chevron; ningún «︿ / ﹀» queda en la página. **8/8 en verde**; con
  `frontend-contactos`, `frontend-negocios` y `frontend-tareas` en el mismo servidor fresco: **30/30**
  (`herramientas/spec.log`).
- Capturas: `herramientas/capturas.spec.js` (+ `pw.config.js`, puerto 4571, escala 2; FASE=antes antes de tocar código).
- Smokes (`herramientas/smokes/`): `smoke-deals`, `smoke-views`, `smoke-filter-chips`, `smoke-all-filters` en verde.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  ver «Resultado de la suite» abajo. **Capturas base**: las cinco listas muestran el botón en su cabecera, así que
  sus bases cambian por diseño (el glifo pasa a ser el chevron de 16px en `--c-muted`) y **no se regeneraron**.
- `npm run build` en verde (`herramientas/build.log`).

## Resultado de la suite

Suite oficial completa (356 pruebas, specs permanentes a 1440 y 1280, servidor fresco en el puerto 4465, 20.7 min;
`herramientas/suite.log`): **344 en verde, 12 rojos: 10 por diseño de esta tarea y 2 fantasmas.**
- `contactos-lista` (`contactos.spec.js`), `empresas-lista`, `negocios-lista`, `tickets-lista` y `tareas-lista › visual`
  a 1440 y 1280 (**16 px cada una**: el glifo del botón pasa a ser el chevron de 16px en `--c-muted`): cambian por
  diseño y **no se regeneraron**, pendientes de aprobación.
- `configuracion › visual` (627 px) y `workflows › visual` (528 px) a 1440: repetidas solas en otro servidor fresco
  pasan a 1440 y 1280 (`herramientas/rerun-fantasmas.log`, 8/8): bordes de letras, fantasmas; esas pantallas no las
  toca esta tarea (no tienen el botón de filtros).
- `datos-importar` a 1280 pasó; las fichas, los paneles, los filtros avanzados y el resto de pantallas siguen en verde:
  ninguna otra pantalla cambió.

## Qué falta / para decidir

1. Capturas base de `contactos-lista` (`contactos.spec.js`), `empresas-lista`, `negocios-lista`, `tickets-lista` y
   `tareas-lista`: cambian por diseño (el botón) y no se regeneraron; al aprobarse, regenerarlas.
2. Los demás glifos de plegar («⌄», «‹ ›») siguen como pendientes comunes (DESIGN.md §5), por una tarea aparte.
