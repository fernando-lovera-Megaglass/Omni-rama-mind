# user-filtros-panel-corta-dropdown — los desplegables del panel «Todos los filtros» ya no se recortan

**Pedido del usuario (21-dic-2026, con dos capturas de producción).** En el panel «Todos los filtros» (filtros
avanzados de las listas) los menús internos quedaban cortados por el borde del panel: el selector de propiedad
(«Buscar propiedades…») se recortaba contra el borde inferior y lateral del cuerpo del panel, y la lista de valores
de Estado/Región (Madrid, Cataluña, Comunidad Valenciana…) tampoco se veía entera.

## Diagnóstico (capturas `antes-*`)

- El cuerpo del panel (`.drawer__body`) tiene `overflow-y: auto`; el menú del selector de propiedad (`.psel__panel`)
  era `position: absolute` dentro de él, así que al abrirse en una fila baja se salía del cuerpo (a 1440 llegaba a
  y = 827 con la ventana en 900; a 1280, a 1022 con la ventana en 800) y el panel lo recortaba y se desplazaba de lado
  (medido: `desbordaCuerpo: true`).
- Los valores de «es cualquiera de» eran una caja de casillas en línea de 150px (`.advc__multi`) que ensanchaba la
  fila y mostraba pocas opciones con su propio scroll.

## Qué cambia

| Pieza | Antes | Después |
|---|---|---|
| Selector de propiedad (`src/property-select.js`) | `.psel__panel` absoluto, recortado por el cuerpo del panel | Si el selector vive dentro de un contenedor con desplazamiento propio (`scrollParentOf`: el cuerpo del cajón), el menú **flota con `position: fixed`** (`.psel__panel.is-fixed`): 4px bajo el botón y con su mismo borde izquierdo, ≥ 260px, alto limitado a lo que cabe debajo —o **encima del botón si ahí hay más sitio**—, sujeto a la ventana, y **sigue al botón** con `anchorFixedPanel` de `src/fixed-anchor.js` (el mismo mecanismo del editor de celda, el menú ⋮ de columna y el selector de propietario en celda), cerrándose si el botón sale de la vista. Fuera de un contenedor con scroll (editor de segmentos) sigue absoluto. Vale también para «+ Agregar filtro de asociación» (`.psel--pop`) |
| Selector de valores de «es cualquiera de» (`src/filter-editor.js`) | caja en línea de casillas `.advc__multi` (150px, fila ensanchada) | **`.vsel`**: un botón de 36px como los demás campos de la condición, con los valores elegidos («Madrid, Cataluña +3») o «Elige valores…», y una **lista flotante de casillas** (`.vsel__panel`, `position: fixed`, anclada igual que el selector de propiedad, ≥ 260px, hasta 340px con desplazamiento propio, misma caja y sombra que `.psel__panel`), que se cierra con Esc o clic fuera. Las casillas conservan `data-multi`: la condición, los smokes y las pruebas la leen igual. La fila vuelve a ser de tres columnas (propiedad · condición · valores) y no empuja el panel |
| Panel | — | conserva su scroll para el contenido; solo los desplegables dejan de recortarse. Escape con la lista de valores abierta la cierra a ella (como ya hacía con el selector de propiedad y los menús), no el cajón (`src/list.js`) |

- `src/app.css`: reglas `.vsel*` (sustituyen a `.advc__multi` / `.advc__check` / `.advc__row--wide`) y `.psel__panel.is-fixed`;
  todo con tokens (`--sp-*`, `--r-sm` / `--r-md`, `--c-border`, `--c-row-hover`, `--c-link`, `--c-muted`) y la sombra
  que ya usan los menús.
- `DESIGN.md` §2: filas «Panel lateral» y «Selector de propiedad (filtros)» con la regla, y fila nueva «Selector de
  valores (filtros)», todas con la nota «pedido del usuario 21-dic-2026».

## Medido (modo demo, Contactos, última de tres condiciones; claro a 1440 y 1280, oscuro a 1440)

| Desplegable | Antes | Después |
|---|---|---|
| Selector de propiedad | `absolute`, 340px, de y 487 a 827 (1440) / 682 a 1022 con ventana de 800 (1280); recortado por el cuerpo del panel | `fixed`, 340px, entero en la ventana (436–776 a 1440; 323–663 a 1280), encima del botón porque abajo no cabe; lista con scroll propio |
| Valores de Estado/Región | caja en línea de 98px dentro de la fila | `fixed`, 340px visibles de 440 de contenido (12 opciones), scroll propio, entero en la ventana, sin ensanchar la fila |

## Capturas

`antes-light-{1440,1280}-selector-propiedad.png` / `…-selector-valores.png` y `antes-dark-1440-…` → `despues-…`: el
selector de propiedad abierto en la última condición y el selector de valores de Estado/Región abierto y completo
flotando sobre el panel (en oscuro también).

## Pruebas

- `tests/filtros-panel-dropdown.spec.js` (nuevo; 1440 y 1280, claro y oscuro, 8/8): en las cinco listas el selector
  de propiedad de la última condición flota (`fixed`, `.is-fixed`), anclado 4px bajo o encima del botón con el mismo
  borde izquierdo, ≥ 260px, entero en la ventana y sin nada encima, con la lista desplazándose por dentro sin mover el
  panel y siguiendo al botón cuando el cuerpo del panel se desplaza, y se cierra con Esc; en Contactos el selector de
  valores de Estado/Región: botón de 36px con «Elige valores…», fila de tres columnas, lista flotante entera con ≥ 10
  opciones, última opción alcanzable con scroll propio sin mover el panel, dos casillas elegidas resumen el botón y
  guardan la condición con la lista abierta, Esc la cierra y «Aplicar filtros» cuenta 1.
- Adaptadas al selector flotante: `selector-propiedad-filtros` (el menú puede anclarse encima cuando abajo no cabe),
  `filtro-pais-decoracion`, `filtro-pipeline-real`, `radio-crear-vista` (abren el selector de valores antes de marcar
  una casilla); `paquete-c-listas` sigue en verde. Todas en servidor fresco (puerto 4672).
- Smokes como estaban, en verde: `smoke-adv-filters`, `smoke-filtro-pipeline-real`, `smoke-col-menu`,
  `smoke-actions-menu`.
- `npm run build` en verde.
- Suite completa en servidor fresco (puerto 4465): **454 en verde / 6 en rojo**, los mismos 6 preexistentes (las 4
  funcionales de marketing `kpis-sticky-scroll` y `tira-metricas-borde`, 1440 y 1280, y la base visual
  `contactos-lista` a 1440 y 1280, desfasada desde la fusión c38845d). **Ninguna base visual cambia** con esta ronda:
  el panel «Todos los filtros» no aparece en las capturas base (se abre a petición) y las listas no cambian en reposo.
  No se regeneró ninguna base.
