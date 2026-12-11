# Evidencia — user-osel-menu-fijo-check (11-dic-2026)

Pedido del usuario (11-dic-2026, capturas de la lista de Tareas): 1) el menú del selector de propietario en celda
(`.osel--cell .osel__panel`, `position: fixed` con coordenadas calculadas una sola vez en `src/list.js`) se despegaba de
su celda al hacer scroll; debe recalcularse mientras esté abierto (scroll / resize en captura) y cerrarse si el campo
sale de la vista, y aplicar lo mismo a cualquier otro panel fijo con el mismo patrón. 2) Sustituir el glifo «✓» de
`.osel__check` y de `.psel__check` por un icono «check» del catálogo (16px, `--c-link`) para que el sistema tenga una
sola palomita. Actualizar DESIGN.md.

## 1) Menú fijo anclado (`src/fixed-anchor.js`)

Módulo nuevo `anchorFixedPanel({ anchor, place, close, within, alive })`: mientras el panel esté abierto escucha
`scroll` **en captura sobre `document`** (lo dispara cualquier contenedor con desplazamiento, no solo la ventana) y
`resize`, y en el siguiente frame (`requestAnimationFrame`, un recálculo por frame como mucho) vuelve a llamar a
`place()` con la posición actual del ancla. Si el ancla sale de la ventana o de su contenedor (`within`, p. ej. la
tabla con desplazamiento horizontal) llama a `close()` y deja de escuchar; si `alive()` dice que el panel ya se cerró
por otro camino (clic fuera, Esc, el toggle genérico de los menús) deja de escuchar sin cerrar nada. Devuelve la función
que libera los oyentes; cada panel la guarda y la llama al cerrarse.

| Panel fijo (antes: coordenadas calculadas una vez al abrir) | Ancla | Contenedor | Cierre si sale de la vista |
|---|---|---|---|
| Menú del selector de propietario en celda (`.osel--cell .osel__panel`, `src/list.js`) | el campo `.osel__btn` de la celda | `#table-wrap` | `cancelOwnerCell()` (sin guardar) |
| Editor de celda (`.cellpop`, `src/list.js`) | la celda `td` | `#table-wrap` | `closeCellEditor()` (sin guardar) |
| Menú ⋮ de la cabecera de columna (`.th__more` › `.menu__panel`, `src/list.js`) | el botón ⋮ | `#table-wrap` | `closeMenus()` |
| Resaltado de columna (`.hlpop`, `src/list.js`; antes se cerraba con cualquier scroll de la tabla) | el botón de la columna | `#table-wrap` | `closeHighlightPop()` |
| Menús de la tabla de llamadas (`src/calls.js`) | su botón | `.table-wrap` | `closeMenus()` |
| Selector de tokens (`.tokpick`, `src/tokens.js`) | el botón que lo abre | — | `closeTokenPicker()` |
| Autocompletado de menciones (`@`) y de fragmentos (`#`) (`.snipac`) | el campo de texto | — | `closeMentionAutocomplete()` / `closeAutocomplete()` |

Los demás elementos fijos con `style.top` en el código no tienen ese patrón: el menú de llamada del topbar
(`.callmenu`) cuelga de la barra superior, que es fija; la ventana de redacción (`compose.js`) se arrastra con el
ratón; el tooltip de `shell.js` vive solo mientras el ratón está encima. Sin tocar.

### Medido (modo demo, lista de Tareas, celda «Asignada a» de la 3.ª fila; `herramientas/medidas-antes|despues/celda-*.json`)

| | Antes | Después |
|---|---|---|
| Menú abierto | campo en y=451, menú en y=495 (separación 4px, alineado en x) | igual |
| Tras 160px de scroll de la página | el campo sube a y=291 y **el menú se queda en y=495** (separación 164px): despegado (`antes-celda-menu-tras-scroll-*`) | el campo en y=291 y **el menú en y=335** (separación 4px, misma x): anclado (`despues-celda-menu-tras-scroll-*`) |
| Scroll hasta que la celda sale por arriba | el menú sigue abierto flotando en y=495 y la celda sigue en edición (`antes-celda-menu-fuera-*`) | **el menú y la edición se cierran** (`despues-celda-menu-fuera-*`: la tabla sin menú) |

Lo mismo a 1280 (y=503 → 343 con separación 4). El spec comprueba además el scroll horizontal de la tabla (el menú
sigue al campo también en x), el editor de celda `.cellpop` (misma distancia a su celda tras el scroll, se cierra al
salir) y el menú ⋮ de la cabecera (4px bajo su botón tras el scroll, se cierra al salir).

## 2) Palomita «check» del catálogo

- `src/action-icons.js`: icono nuevo **`check`** (`<path d="M5 12.5l4.5 4.5L19 7.5"/>`, 24×24, `fill: none`, trazo 1.8,
  extremos y uniones redondos, `currentColor`, como el resto del catálogo). El catálogo pasa de 69 a 70 iconos.
- `src/owner-select.js` (`.osel__check`) y `src/property-select.js` (`.psel__check`): `${ACT_ICONS.check}` en vez de
  «✓». CSS (`src/app.css`): ambas cajas son `inline-flex` centradas de 16×16 en `--c-link` con el `svg` de 16px; se
  sigue mostrando solo en la opción elegida (`.is-selected`), como antes. Fuera el `font-weight: 700` del glifo.
- Medido (`herramientas/medidas-*`): antes `.psel__check` era el carácter «✓» de 11×18; después un `svg` de 16×16 en
  `rgb(0, 97, 98)` (`--c-link`) sin texto; en el selector de propietario, igual (`despues-palomita-propietario-*`,
  `despues-palomita-propiedad-*`).

## DESIGN.md

- Fila «Selector de propietario»: la palomita es el icono «check» del catálogo (16px, `--c-link`), y la celda
  Propietario de las listas lleva el menú fijo que se recoloca con cada scroll / resize y se cierra si la celda sale de
  la vista (`src/fixed-anchor.js`), igual que el editor de celda, el menú ⋮, el resaltado, los menús de llamadas, el
  selector de tokens y los autocompletados.
- Fila «Selector de propiedad»: la misma palomita del catálogo.
- §3 catálogo de iconos: 70 iconos, **check** en la lista.
- Nota de los «✓» pendientes (§5, Tickets): el de la opción elegida de los selectores ya es el icono «check»; el «✓» de
  las columnas cerradas del tablero sigue siendo texto (pendiente).

## Capturas (1440 y 1280)

| Estado | Archivos |
|---|---|
| Menú del propietario en celda recién abierto | `antes-/despues-celda-menu-<ancho>.png` |
| Tras 160px de scroll: despegado (antes) / anclado (después) | `antes-/despues-celda-menu-tras-scroll-<ancho>.png` |
| La celda fuera de la vista: menú flotando (antes) / cerrado (después) | `antes-/despues-celda-menu-fuera-<ancho>.png` |
| Opción elegida del selector de propietario: «✓» de texto / icono «check» | `antes-/despues-palomita-propietario-<ancho>.png` |
| Selector de propiedad (filtros avanzados) y su opción elegida | `antes-/despues-selector-propiedad-<ancho>.png`, `…-palomita-propiedad-…` |

## Pruebas

- **Spec nuevo** `tests/osel-menu-fijo-check.spec.js` (demo, 1440 y 1280; 4 pruebas × 2 anchos): menú del propietario
  en celda anclado tras el scroll de la página (separación 4px, misma x), tras el scroll horizontal de la tabla, y
  cerrado sin guardar cuando la celda sale de la vista; editor de celda y menú ⋮ de la cabecera con el mismo
  comportamiento; palomita «check» (svg 16×16, `--c-link`, trazo 1.8, sin texto, oculta en las no elegidas) en el
  selector de propietario y en el de propiedad. **8/8 en verde**; con `selector-propietario`,
  `selector-propiedad-filtros` y `propietario-celda-inline` en el mismo servidor fresco: **28/28** (`herramientas/spec.log`).
- Smokes (`herramientas/smokes/`): `smoke-owner-select`, `smoke-owner-avatars`, `smoke-propietario-celda-inline`,
  `smoke-props-picker`, `smoke-token-picker`, `smoke-mentions`, `smoke-snippets`, `smoke-calls`, `smoke-calls-views`,
  `smoke-calls-status-filter`, `smoke-preview-edit`, `smoke-preview-editor`, `smoke-adv-filters`, `smoke-all-filters`:
  **todos en verde**.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  ver «Resultado de la suite» abajo.
- `npm run build` en verde (`herramientas/build.log`).

## Resultado de la suite

Suite oficial completa (330 pruebas, specs permanentes a 1440 y 1280, servidor fresco en el puerto 4465, 19 min;
`herramientas/suite.log`): **329 en verde, 1 rojo permitido** (`datos-importar › visual` a 1280, 388 px).
- Una primera pasada (`herramientas/suite-1.log`: 327 / 3) marcó en rojo la 2.ª prueba del spec nuevo a 1440 y 1280:
  su primera comprobación del menú ⋮ medía la distancia nada más abrirlo, mientras la página aún terminaba de
  desplazarse tras `scrollTo(0, 0)` (el menú se recoloca en el siguiente frame, que es justo lo construido). La prueba
  ahora desplaza sin animación y espera la distancia de 4px; repetida dos veces por ancho en servidor fresco pasa
  **16/16** (`herramientas/spec-repeticion.log`) y la segunda pasada completa la deja en verde. El comportamiento de la
  app no cambió entre pasadas.
- Listas, fichas, filtros, selectores, llamadas, redacción, Ajustes y el resto de pantallas siguen en verde: ninguna
  otra pantalla cambió (los menús y las palomitas solo aparecen al abrir un selector; sin capturas base afectadas).

## Qué falta / para decidir

1. El «✓» de texto que `src/tickets.js` añade al nombre de las columnas de estados cerrados del tablero no es una
   palomita de selección y sigue como pendiente común (DESIGN.md §5).
2. Capturas base: ninguna pantalla con captura base cambia (los menús y las palomitas solo aparecen al abrir un
   selector); ver la suite.
