# user-calendario-ajustes — cabecera clicable (meses y años) y celda de fecha sin cuadro

**Pedido del usuario (15-dic-2026, captura anotada; continúa user-calendario-propio, commit 3f27dfb).** Dos cambios en
el calendario propio (`src/date-picker.js`, `.dpick` en `src/app.css`; DESIGN.md §2 «Selector de fecha»), con el
estilo de Omni y los mismos tokens; panel de 280px como hasta ahora.

## 1) Cabecera clicable con vistas de meses y años

- El mes y el año del título («octubre de 2026») son botones (`.dpick__tbtn`). El **mes** abre la vista de meses
  (`.dpick__grid--months`: los 12 meses del año a la vista en 3 × 4, nombres cortos ene…dic; ‹ › navegan por año; el
  año del título sigue siendo botón). El **año** (desde la vista de días o la de meses) abre la vista de años
  (`.dpick__grid--years`: 12 años en 3 × 4 a partir de año − 5, p. ej. 2021 – 2032 para 2026; ‹ › por rango de 12; el
  título muestra el rango).
- Elegir un mes o un año vuelve a la cuadrícula de días con ese mes / año. El mes / año de hoy lleva el borde interior
  `--c-link` y el elegido el fondo `--c-link`, como el día.
- Teclado: ← → ↑ ↓ entre meses o años (3 por fila), AvPág / RePág por año o por rango de 12, Enter elige, Esc vuelve a
  la vista anterior (en la de días cierra). Enter sobre el botón del calendario elige el día / mes / año del cursor.

Medido (1440 y 1280, claro y oscuro): vista de meses con 12 botones ene…dic de 36px, título «2026», ‹ › «Año anterior /
siguiente» (→ 2027); vista de años «2021 – 2032» con 12 botones, ‹ › «Años anteriores / siguientes» (→ 2033 – 2044);
elegir 2024 → «noviembre de 2024»; elegir «mar» → «marzo de 2024». Capturas `*-ficha-dias`, `despues-*-ficha-meses`,
`despues-*-ficha-anos`.

## 2) Celda de fecha de las listas sin cuadro exterior

- Antes: al hacer clic en una celda de fecha se abría el cuadro «Editar Fecha de cierre» (`#cellpop`) con el campo de
  texto y el botón, y el calendario encima (`antes-*-celda`, `antes-*-celda-calendario`).
- Después: el calendario se abre **directamente anclado bajo la celda** (`openDatePickerAt()`; el mismo anclaje de
  `fixed-anchor.js`: sigue el scroll y se cierra si la celda sale de la tabla), sin cuadro ni campo; el panel lleva el
  foco para el teclado. Elegir un día guarda y cierra («"Fecha de cierre" actualizado»), «Hoy» pone hoy y guarda,
  «Borrar» vacía y guarda; el mismo valor, Esc o un clic fuera cierran sin cambios. La ficha, los filtros y los
  formularios conservan su campo de texto con botón.
- Medido (negocio con «28 sep 2026», 1440 y 1280): `#cellpop` oculto, calendario a 4px bajo la celda y alineado a su
  borde izquierdo (280px); elegir el 11 → «11 sep 2026» + aviso; «Hoy» → «22 nov 2026» (reloj fijo de las pruebas);
  «Borrar» → «—»; Esc → sin cambios. Capturas `despues-*-celda-calendario`, `despues-*-celda-guardada`.
- De paso se corrigió el día que se guardaba: la celda convertía «aaaa-mm-dd» con `new Date()` (medianoche UTC), que en
  América/México mostraba el día anterior («15» guardaba «14 sep»); ahora el día se guarda al mediodía local (la regla
  de `create-deal.js`) y el campo parte de la fecha local del valor guardado.

## Pruebas

- `tests/calendario-propio.spec.js` ampliado (6 pruebas × 1440 / 1280, 12/12): celda directa (anclaje, guardar al
  elegir, Hoy, Borrar, mismo valor, teclado, Esc, clic fuera, scroll), vistas de meses y años (navegación, elección,
  Esc a la vista anterior, teclado, marcado de hoy y elegido), campo con botón (panel «Crear negocio»: anclaje,
  navegación, Hoy, Borrar, teclado, fecha escrita, sigue al desplazarse), ficha, filtros, fecha y hora en tema oscuro
  (también la vista de meses). Relacionados en verde: tipos-de-campo, paquete-c-listas (34/34 en total).
- Suite completa en servidor fresco (puerto 4465): **367 / 404**. Las 37 rojas son exactamente las mismas bases
  visuales ya documentadas en los paquetes A, B y C (listas, fichas, editor de diseño, Integración de datos, Importar y
  la barra superior a 1280); este cambio no añade ninguna (el calendario está cerrado en todas las capturas base).
  Ninguna base se regeneró (prohibido por cuenta propia). Todas las pruebas funcionales en verde.
