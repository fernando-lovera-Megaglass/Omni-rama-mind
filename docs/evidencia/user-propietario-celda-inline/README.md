# Evidencia — user-propietario-celda-inline (4-dic-2026)

Pedido del usuario (4-dic-2026, con captura de su app): al hacer clic en el Propietario de un contacto de la lista
aparecía el panel flotante «Editar Propietario del contacto» (el `.cellpop` genérico, con select + Guardar/Cancelar) y
quiere «la modificación sobre la misma columna».

## Qué cambió (`src/list.js`, `src/app.css`, `DESIGN.md`)

- **La celda Propietario edita sobre sí misma.** En el clic de celdas (`tbody` → `openCellEditor`), la celda cuya
  propiedad es `owner` (o de tipo `user`) pasa a `openOwnerCell(td)`: la propia celda se convierte en el **selector de
  propietario `.osel`** aprobado (DESIGN.md «Selector de propietario», 25-nov-2026) en su variante con borde (campo de
  40px dentro de la fila de 48, borde `--c-border` / `--c-link` abierto), con el `<select data-owner-select>` nativo
  oculto `.osel__native` como fuente de verdad, y el menú se abre al instante bajo la celda (avatar + nombre, «Sin
  asignar» primero, la actual con fondo `--c-tag-new` y ✓ `--c-link`, buscador solo con más de 8 personas). Sin título,
  sin Guardar/Cancelar.
- **Guardar al elegir.** El `change` del select nativo (que dispara el `.osel` al elegir) llama a `saveOwnerCell`:
  `validatePropertyValues` → `setField` (base) → `addHistoryEntry` (actividad «Propiedad "Propietario del contacto"
  actualizada.» en la cronología del registro, con `from`/`to`) → la fila se repinta con el avatar y el nombre nuevos
  y el toast «"Propietario del contacto" actualizado». Elegir la misma persona devuelve la celda a reposo sin guardar
  ni registrar nada.
- **Cancelar.** Esc (listener en la celda) o un clic fuera de la celda (listener en `document`, ignorando el propio clic
  que abrió la celda) devuelven la celda a reposo sin guardar.
- **Menú anclado sin recortes.** El `.table-wrap` tiene `overflow-x: auto` (recorta en vertical), así que el menú del
  selector en celda es `position: fixed` (`.osel--cell .osel__panel`) y `placeOwnerMenu()` lo coloca bajo el campo
  (`top = bottom + 4`, `left = left` del botón; ancho mínimo 240px del propio `.osel__panel`), reubicándolo al
  desplazar la tabla o cambiar el tamaño de la ventana — como ya hacía el `.cellpop` con su posición fija.
- **CSS.** `.osel--cell` se añade a las listas de selectores de la variante con borde ya existente (40px, borde,
  nombre en 400, flecha a la derecha, borde `--c-link` abierto) más dos reglas propias (`display: block; white-space:
  normal` en la celda y el panel fijo). Ningún valor nuevo fuera de tokens.
- **Las demás propiedades no cambian**: texto, fecha, teléfono, etapa… siguen abriendo el editor de celda `.cellpop`
  (lo comprueban el spec y los smokes).
- **Alcance de objetos.** El mismo editor de lista (`src/list.js`) sirve a Contactos, Empresas, Negocios, Tickets y
  Tareas: la celda Propietario de todos ellos pasa a edición inline (misma propiedad `owner`).
- **`DESIGN.md`**: en la fila «Selector de propietario» (línea 167) queda anotado el comportamiento de la celda.

## Antes / después (lista de Contactos, primera fila, 1440 y 1280; `herramientas/medidas-*/`)

| | Antes | Después |
|---|---|---|
| Celda en reposo (`*-celda-reposo-*.png`) | avatar + «Fernando L.» + lápiz | igual |
| Clic en la celda (`*-celda-editando-*.png`) | panel flotante `.cellpop` «Editar Propietario del contacto» con el selector y Guardar / Cancelar (3 botones) | **la celda misma** es el `.osel` con borde `--c-link` (188×40 dentro de la celda de 220×48) con el menú abierto bajo ella (240px, 5 opciones, «Sin asignar» primero, «Fernando L.» marcada, sin buscador); sin `.cellpop`, sin título, sin botones |
| Elegir «Sofía R.» (`*-celda-guardada-*.png`) | había que pulsar Guardar | se guarda al instante: la celda vuelve a reposo con «Sofía R.», toast «"Propietario del contacto" actualizado» |
| Esc | cerraba el panel | devuelve la celda a reposo sin guardar (medido: `escCancela`) |

Sin texto encimado ni cortado a 1440 ni a 1280.

## Pruebas

- **Spec nuevo** `tests/propietario-celda-inline.spec.js` (demo, 1440 y 1280; 2 × 2): la celda se convierte en
  `.osel--cell` con el menú abierto, sin `.cellpop` ni «Editar Propietario del contacto», botón de 40px con borde
  `--c-link`, celda de 48, menú anclado (+4px, mismo x, ≥240), «Sin asignar» primero, la actual marcada (`--c-tag-new`),
  sin buscador; elegir otra persona guarda al instante (celda, avatar, toast) y la cronología del registro tiene la
  actividad; Esc y clic fuera cancelan sin guardar; la celda de teléfono sigue abriendo el `.cellpop`. **4/4 en verde**
  (`herramientas/spec.log`); con `selector-propietario` (adaptado: la celda ya no usa `#cellpop`), `tipos-de-campo` y
  `frontend-contactos`: 30/30 (`herramientas/specs.log`).
- **Smoke nuevo** `scripts/smoke-propietario-celda-inline.mjs` (JSDOM): selector en la celda abierto sin `.cellpop`,
  «Sin asignar» primero, actual marcada, misma persona / Esc / clic fuera cancelan sin guardar ni actividad, otra persona
  guarda (registro, celda con avatar, actividad `prop` con `from`/`to`, toast), el teléfono sigue con el `.cellpop`. **OK.**
- Smokes adaptados a la celda inline (`herramientas/smokes/`): `smoke-owner-select` (editor de celda), `smoke-avatar-photo`
  (foto en el selector de la celda), `smoke-views` (guardado del propietario desde la celda); y en verde sin cambios:
  `smoke-owner-avatars`, `smoke-record-create`, `smoke-col-menu`, `smoke-readonly`, `smoke-phone`,
  `smoke-deal-stage-column`, `smoke-task-queue` (10/10).
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  **279 en verde, 3 rojos: 1 permitido y 2 fantasmas.**
  - `datos-importar › visual` a 1280 (388 px): permitido por la tarea (falla igual en el commit base desde la
    regeneración del 4-dic).
  - `contactos.spec.js › Contactos — lista › visual` a 1440 (841 px) y `tareas-lista` a 1440 (450 px): bordes de letras;
    repetidos solos en otro servidor fresco pasan las 4 pruebas (`herramientas/rerun.log`) — fantasmas. La celda en
    reposo no cambia (la lista de contactos pasa a 1280 en la misma suite y a 1440 sola).
  - `bandeja` ×2 y `contactos-lista` a 1280 ya pasan con las bases regeneradas en el cierre 872bd08. Ninguna otra
    pantalla cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. Capturas base: ninguna cambia (la celda en reposo es idéntica); siguen pendientes de regenerar las ya aprobadas
   (contactos-lista ×2 y bandeja ×2 según la cola) y datos-importar a 1280.
2. El selector sigue siendo el `.osel` aprobado: si el usuario quiere lo mismo para otras listas desplegables (Etapa,
   Prioridad…) sería otra tarea.
