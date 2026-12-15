# user-calendario-propio — calendario propio del sistema en todos los campos de fecha

**Pedido del usuario (14-dic-2026, captura del calendario desplegado en una celda):** «la manera en que aparecen los
calendarios — quiero que aparezcan y se vean así»: un calendario desplegable anclado al campo, con cabecera ‹ mes y
año en español ›, fila de días de semana (lu ma mi ju vi sá do), cuadrícula del mes con los días del mes anterior /
siguiente atenuados, día elegido con el color de enlace, hoy distinguible y pie con «Hoy» y «Borrar». Hasta ahora Omni
usaba el `<input type="date">` nativo del navegador (cada navegador con su propio selector).

## Qué se construyó

**Un solo componente**, `src/date-picker.js` + `.dpick*` en `src/app.css` (DESIGN.md §2 «Selector de fecha»):

- **Mejora progresiva**: el `<input type="date">` / `datetime-local` original queda dentro de `.dpick` como
  `.dpick__native` (oculto: `opacity: 0`, `pointer-events: none`), con su mismo `id`, `name`, clases, `data-*`,
  `value` ISO y eventos `input` / `change`. Por eso todo lo que ya leía esos campos (editor de celda, ficha, filtros,
  formularios, `FormData`) sigue funcionando sin cambios. Delante van `.dpick__input` (texto con la fecha en el formato
  del sistema: «28 sep 2026», con hora «25 nov 2026 10:30») y `.dpick__btn` (icono `meeting` del catálogo).
- **Calendario** `.dpick__pop` (uno por página, en `body`): cabecera ‹ `chevron-left` · «septiembre de 2026» ·
  `chevron-right` ›, fila lu–do, 7 × 6 días de **32 × 32 px**, mes anterior / siguiente en `--c-muted`, día elegido con
  fondo `--c-link` y texto `--c-white`, hoy con borde interior `--c-link`, hover `--c-row-hover`, pie «Hoy» / «Borrar»
  (`.link-btn`). Panel de 280 px, `--sp-16`, fondo `--c-white`, borde `--c-border`, `--r-md`, sombra del sistema
  `0 8px 28px rgba(0,0,0,.16)`. Variante con hora: fila «Hora» (`<input type="time">`) bajo la cuadrícula; elegir un
  día conserva la hora y deja el calendario abierto para ajustarla.
- **Anclaje** con `fixed-anchor.js`: se recoloca con cada scroll / resize, se cierra si el campo sale de la vista o su
  editor desaparece; si no cabe debajo se abre encima del campo. Esc y clic fuera cierran; los clics dentro no roban el
  foco al campo (los editores en línea guardan al perder el foco).
- **Teclado**: ↓ abre; ← → ↑ ↓ mueven el cursor por días, AvPág / RePág por meses, Inicio / Fin a lunes / domingo,
  Enter elige el día del cursor, Esc cierra. **Fecha escrita** (d/m/aaaa, d-m-aaaa, aaaa-mm-dd, «7 nov 2026», «7 de
  noviembre de 2026», con hora opcional) se sincroniza con el calendario; un texto que no es fecha vuelve al valor anterior.
- **En todos los puntos**: `watchDatePickers()` (page.js) mejora cualquier campo de fecha que aparezca — editor de
  celda de las listas (`#cellpop`), filas de la ficha y «Todas las propiedades», condiciones de los filtros avanzados
  (fechas exactas y «está entre»), paneles y formularios de creación («Crear negocio», tareas…), modales (registro de
  actividad, enviar más tarde, recordatorios). `data-native-date` deja el nativo si alguna pantalla lo necesitara.
- Catálogo: `chevron-left` y `chevron-right` nuevos (74 iconos, DESIGN.md §3).

## Medidas (despues/light-1440.json, 1440 × 900, tema claro)

| Punto | Campo | Calendario |
|---|---|---|
| Celda de lista (`#cellpop`) | 570 × 44, «28 sep 2026» | 280 × 349, «septiembre de 2026», lu ma mi ju vi sá do, 42 días (12 fuera de mes), elegido 28, días 32 × 32, pie Hoy / Borrar |
| Ficha (`[data-edit="closeDate"]`) | 298 × 36 | igual; se abre encima porque no cabe debajo |
| Filtros avanzados (`.advc`) | 159 × 36, vacío | «noviembre de 2026», hoy 22 marcado; el panel se corre a la izquierda para no salirse de la ventana |

Colores medidos: borde `rgb(223,227,235)` (`--c-border`), radio 8px (`--r-md`), sombra `rgba(0,0,0,.16) 0 8px 28px`,
fondo `rgb(255,255,255)`, elegido `rgb(0,97,98)` (`--c-link`). Tema oscuro: fondo `rgb(28,36,46)`, borde
`rgb(49,61,75)`, elegido `rgb(90,200,202)` (los mismos tokens del tema).

Flujo medido en la celda: › pasa a «octubre de 2026»; «Hoy» deja `2026-11-22` / «22 nov 2026» (reloj fijo de las
pruebas); «Borrar» deja el campo vacío.

## Capturas

- `antes-celda|ficha|filtro-{light,dark}-{1440,1280}.png`: el campo nativo antes del cambio (12).
- `despues-celda-calendario-*`, `despues-celda-mes-siguiente-*`, `despues-celda-hoy-*`, `despues-celda-borrar-*`:
  calendario abierto en la celda, tras ›, tras «Hoy» y tras «Borrar» (16).
- `despues-ficha-calendario-*`, `despues-filtro-calendario-*`: calendario abierto en la ficha y en los filtros (8).

Todas a 1440 y 1280, tema claro y oscuro.

## Pruebas

- `tests/calendario-propio.spec.js` (10/10 en 1440 y 1280): celda (anclaje, ‹ ›, elegir, Hoy, Borrar, teclado, fecha
  escrita, scroll, cierre al salir de la vista), ficha (elegir y guardar), filtros (exacta y «está entre»), «Crear
  negocio», fecha y hora en tema oscuro (conserva la hora; Esc no cierra el editor de la fila). Sin errores en consola.
- Specs relacionados verdes: tipos-de-campo, frontend-negocios, frontend-tareas, selector-propiedad-filtros,
  editor-registro-diseno (48/48).
- Suite completa en servidor fresco (puerto 4465): ver al final.

## Suite completa (servidor fresco, puerto 4465): 365 / 366

- 365 verdes. 1 roja: `pantallas.spec.js › tickets-lista › visual` a 1280 (423 px, bordes de letras por toda la
  página, incluidos barra superior y navegación). **No es de este cambio**: la lista de tickets no muestra ningún campo
  de fecha, y la captura real de este build coincide con la base anterior (`3381131^`, 68 px de diferencia, bajo el
  umbral), mientras que la base regenerada en el cierre 3381131 difiere de ambas en ~22 000 px (deriva del renderizado
  de fuentes en esa regeneración). Reproducida igual (423 px) en un segundo servidor fresco (puerto 4466). No se
  actualizó la base (prohibido por cuenta propia); queda para el cierre.

## Lo que hubo que resolver

1. Chrome da `pointer-events: auto` al icono interno del `<input type="date">` cuando el nativo está `:hover` o
   `:focus`, y una `<label>` que envuelve el campo («Crear negocio») lo pone en hover al pasar sobre el botón propio,
   que ocupa justo su sitio: el nativo oculto interceptaba el clic. Regla
   `.dpick__native::-webkit-calendar-picker-indicator { display: none; pointer-events: none }`, y el nativo va el
   último dentro de `.dpick` para que la `<label>` enfoque el texto visible.
2. Los clics dentro del calendario (que vive en `body`) llegaban al «clic fuera» del editor de celda y lo cerraban:
   el panel corta la propagación de `click` / `mousedown`.
3. La fila «Hora» se reconstruía con cada redibujo y perdía el foco al escribir (y disparaba un cierre): el esqueleto
   se construye una vez por apertura y solo se actualizan título, cuadrícula y valor de la hora.
