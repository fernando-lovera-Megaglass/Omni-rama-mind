# Evidencia — user-tareas-frontend-design (9-dic-2026)

Pedido del usuario (8-dic-2026): «corrige el front end para estos» (Negocios, Tickets y Tareas, como se hizo con
Empresas). Esta tarea es la de **Tareas**, la última de las tres: mismo trato que `user-empresas-frontend-design`
(f43f72e, aprobada), `user-negocios-frontend-design` (5b9a2cf, aprobada 9-dic) y `user-tickets-frontend-design`
(40f0a77), con las colas y los filtros de tareas revisados y sin tocar los botones «Notas +», «Recordatorio +» y
«Repetir +» de DESIGN.md §3 #16 (ver abajo: ya no aparecen en la ficha).

## Cómo se limitó al módulo Tareas

Igual que en Tickets: `tasks/index.html` declara ahora `data-type="tasks"` en el `<body>` (la ficha `tasks/record/`
ya lo tenía) y **todo** el CSS va bajo ese ámbito: las reglas comunes pasan a `body:is([data-type="contacts"],
[data-type="companies"], [data-type="deals"], [data-type="tickets"], [data-type="tasks"])` y las de la ficha
(copiar, regenerar, engranajes, grupo valor + copiar) a `body:is([data-type="companies"], [data-type="deals"],
[data-type="tickets"], [data-type="tasks"])`. En el JS, `HOMOGENEOUS` de `src/record.js` y `src/list.js` incluye
`tasks` (lápiz), y el copiar / regenerar / engranaje y el agrupado `.assoc-card__value` valen también para `tasks`.
Con Tareas quedan homogeneizados los cinco módulos; la condición sigue siendo por tipo para que un objeto nuevo entre
a propósito. Nada de lógica ni de backend cambió: solo qué icono se pinta y su CSS; clases, `data-act`, `data-edit`,
`data-copy`, `aria-label` y comportamiento se conservan.

## Qué cambió (medido con Playwright a 1440 y 1280; `herramientas/medidas-antes|despues/*.json`)

| Elemento (ficha `/tasks/record/`) | Antes | Después |
|---|---|---|
| Lápiz del nombre (`h1 .pencil`), lápices de propiedades (`.props__edit`) | carácter ✎ (11×18 / 19×18; 9 en la página) | icono `edit` 15px en el título (sigue pidiendo «Nuevo nombre»), 13px en las filas (botón de 20), opacidad .85 |
| **Filas Estado y Prioridad**: lápiz y editor | «Completada ✎», «Baja ✎» | icono `edit` 13px; cada lápiz sigue abriendo su selector (`select[data-edit="status"]`, `select[data-edit="priority"]`) y Cancelar lo cierra (spec) |
| Copiar de las filas de tarjeta de asociación (contacto asociado: correo y teléfono) | ⧉ (10.4×17) y **el icono bajaba solo a una segunda línea** (filas de 65px) | icono `copy` 13px, .85 dentro de `.assoc-card__value` junto al valor; `aria-label` «Copiar» y `data-copy` iguales; sigue copiando y avisando «Copiado» |
| Copiar de la cabecera (correo / web) | la ficha de tarea no tiene correo ni web en la cabecera (`#rec-mail` y `#rec-phone` vacíos) | nada que pintar; `copyBtn` ya usa el icono `copy` si algún día los tiene |
| «Regenerar» del resumen (`.icon-btn--xs[data-act="summarize"]`) | ↻ (22×22) | icono `refresh` 13px, .85 en el botón de 22; sigue regenerando («Resumen actualizado») |
| «Configurar» del resumen (`.card__tools .icon-btn[data-act="customize"]`) | ⚙ (32×32) | icono del sistema `.ico--gear` 16px, .85 en el botón de 32; `aria-label` igual |
| «Personalizar» de las pestañas (`.rtabs__custom`) | «⚙ Personalizar» (99.8×52) | `.ico--gear` 16px + «Personalizar» (108×52), separación `--sp-4`; sigue llevando a Ajustes › Objetos › Tareas › vistas de registro |
| «Personalizar la tarjeta» («Acerca de», `.card__head--about .icon-btn--round`) | 30×34, engranaje 15 | **32×32**, engranaje 15 (regla común) |
| **Estado de la tarea** (`#rec-stages`: «Marcar como completada» / «Reabrir tarea») y **panel de subtareas** (`#task-subtasks`: campo + «Agregar») | botones con texto; **0 caracteres como icono** | igual: no usan ✎ ⧉ ↻ ⚙ ni ningún otro glifo, no había nada que cambiar (`stages.glyphButtons = 0` antes y después) |
| Botones «Notas +», «Recordatorio +», «Repetir +» (DESIGN.md §3 #16) | **no existen** en la ficha actual (la medida `plusButtons` no encuentra ningún botón terminado en «+» en `#rec-props` ni en la columna izquierda; `tests/pantallas.spec.js` aún los lista en su `skip`) | sin tocar, como pedía la tarea; el hallazgo #16 ya no reproduce |

| Elemento (lista `/tasks/`) | Antes | Después |
|---|---|---|
| `<body>` | sin `data-type` | `data-type="tasks"` |
| «Editar filtros rápidos» (`.icon-btn--sm[data-action="edit-quick"]`) | ✎ | icono `edit` 15px, .85 (botón de 32); sigue llevando a Ajustes › Objetos › Tareas |
| Lápiz de celda (`.cell__pen`), lápices de «Acerca de» de la vista previa (`.props__edit`) | ✎ (126 en la página) | icono `edit` 13px, .85 |
| «Editar» de la barra masiva (`.bulk__btn`) | «✎ Editar» | icono `edit` 16px en `.bulk__ico`; sigue abriendo la edición en lote |
| Engranaje «Ver configuración» (`.icon-btn--ico .ico`), menú de columna, pestañas de vista | opacidad 1 | 16px / .85 (reglas comunes) |
| **Colas de tareas** (`.task-queue-controls`: filtro «Cola» con «Todas las colas / Sin cola / colas con nombre», «Administrar colas» con Crear / Renombrar / Eliminar, «Iniciar N tareas») y **filtros de vistas** (Todas las tareas, Vencen hoy, Atrasadas, Próximas, Completadas) | sin ✎ ⧉ ↻ ⚙ (solo el «✓» de la opción elegida del filtro «Cola») | **igual** (capturas `lista-colas-recorte`; el spec abre «Administrar colas» y comprueba su formulario, el botón «Iniciar N tareas» y las vistas) |
| Pie de lista (`.listfoot__right`) | ya con `refresh`, `export`, `undo`, `copy` del catálogo | sin cambio (4 botones de 40 con `svg`) |

| Elemento (vista de panel `/tasks/` › «Vista de panel») | Antes | Después |
|---|---|---|
| Tarjetas (`.kcard__actions`) | ya con iconos del catálogo | igual |
| Cabecera de columna («⋮» opciones del estado, «‹» contraer), «+ Tarea», «Editar etapas ↗» | caracteres como icono, **ninguno de los cuatro de esta tarea** | igual: son del código común del tablero (`src/list.js`) → reportados abajo, sin tocar |

### Verificación contra DESIGN.md (medidas después)

| Fila de DESIGN.md | Medido a 1440 | Medido a 1280 |
|---|---|---|
| Ficha: laterales 340px, centro `minmax(560px, 1fr)`, separación `--sp-16` | `340px 592px 340px`, gap 16px ✓ | `300px 768px 44px`, gap 16px: por debajo de 1440 los laterales son de 300 y la columna derecha arranca plegada a su riel de 44 (DESIGN.md §2, aprobado 27-nov); desplegada mide 1144 y las filas van como a 1440 |
| Fila de tarjeta de asociación: 40px con un valor de una línea; si no caben, valor + copiar bajan juntos (§6 regla 1) | las 2 filas del contacto asociado miden **68px** (etiqueta / valor + copiar: 20 + 8 + 20 + 2×10): en 340px el correo y el teléfono no caben junto a su etiqueta, así que bajan **juntos** (antes el icono bajaba solo: 65px). El spec comprueba la geometría: solo baja de línea cuando no cabe | columna desplegada (1144px): filas de **40px** ✓ |
| Fila de propiedad: lápiz 13px en un botón de 20 | ✓ (`propsPen` 21×20, svg 13) | ✓ |
| Botón de icono redondo con centrado inline-flex (30-nov) | «Personalizar la tarjeta» 32×32 / 15; «Configurar» 32 / 16; «Regenerar» 22 / 13 ✓ | ✓ |
| Línea de tiempo de actividades (`.tl`) | presente ✓ | presente ✓ |
| Pie de lista con iconos del catálogo | ✓ | ✓ |

Sin texto encimado ni cortado a 1440 ni a 1280 (capturas). Observación sin cambiar (ya estaba igual antes, capturas
`antes-ficha-cabecera-*`): en la cabecera de «Acerca de este objeto» el botón «Acciones ▾» envuelve en dos líneas.

## Hallazgos fuera del alcance (sin tocar; DESIGN.md §5 los deja escritos como pendientes de todos los módulos)

Caracteres que siguen usándose como icono en pantallas de Tareas pero que son del código común de todas las listas,
tableros y fichas (no son «solo de este objeto»), así que esperan la tarea aparte con sus iconos aprobados:
- Lista (`src/list.js`): «⇅ Ordenar por», «︿» mostrar u ocultar filtros, «+» añadir filtro / columna / crear tareas,
  «→ Asignar» (barra masiva), «↑ ↓» orden de columna, «⋮» opciones de columna.
- Vista de panel (`src/list.js`): «⋮» opciones del estado, «‹» contraer, «+ Tarea», «Editar etapas ↗».
- Ficha (`src/record.js`): «⌄» plegar tarjeta, «›» plegar columna, «↑ ↓» de «Ordenar» en las tarjetas de asociación,
  «↗» enlace externo, «⋮» acciones de actividad, «⋯» más opciones, «✦» asistente, «⋮⋮» de los agarres; y los «‹ ›»
  de la barra de cola de tareas (`src/task-queue.js`, `.tq__nav`, aparece al trabajar una cola).
- Contactos (homogeneizado el 27-nov) conserva ⧉ ↻ ⚙ en su ficha: fuera de esta tarea, como ya se anotó en Empresas.
- DESIGN.md §3 #16 («Notas +», «Recordatorio +», «Repetir +» con error de consola): esos botones ya no están en la
  ficha de tarea; el hallazgo y el `skip` de `tests/pantallas.spec.js` quedan para que Kimi decida si se cierran.

## Pruebas

- **Spec nuevo** `tests/frontend-tareas.spec.js` (demo, 1440 y 1280; 4 pruebas × 2 anchos): ningún ✎ ⧉ ↻ ⚙ como icono
  en la lista, en la vista de panel ni en la ficha («Marcar como completada» / «Reabrir tarea» y subtareas incluidos);
  medidas 40 / 32 / 22 y 16 / 15 / 13 con .85; cada botón que cambia de glifo sigue funcionando (editar filtros →
  Ajustes, edición en lote, lápiz de vista previa, lápiz del nombre, lápices de Estado y Prioridad → sus selectores,
  copiar → «Copiado», regenerar → «Resumen actualizado», Configurar / Personalizar → vistas de registro, Personalizar
  la tarjeta → editor, «+ Tarea» del panel → cajón «Crear tarea»); colas (filtro «Cola», «Administrar colas» abre su
  formulario, «Iniciar N tareas») y vistas presentes; cuadrícula (340 / ≥560 / 340 a 1440, 300 y riel a 1280,
  separación 16), filas de asociación con el copiar en la línea del valor (40 si caben, 68 si bajan juntos), cronología
  presente, pie con 4 iconos. **8/8 en verde** (`herramientas/spec.log`).
- Capturas y medidas: `herramientas/capturas.spec.js` (+ `pw.config.js`, puerto propio 4521, FASE=antes antes de
  tocar código y FASE=despues al final).
- Smokes (`herramientas/smokes/`): `smoke-task-queue`, `smoke-task-associations`, `smoke-task-log`, `smoke-task-notes`,
  `smoke-task-recurrence`, `smoke-task-reminders`, `smoke-subtasks`, `smoke-assoc-card-labels` y `smoke-record-sidebars`
  **todos en verde**.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  ver «Resultado de la suite» abajo.
- `npm run build` en verde (`herramientas/build.log`).

## Capturas (1440 y 1280; `-recorte` es la zona)

| Pantalla / estado | Archivos |
|---|---|
| Ficha completa (ventana) | `antes-/despues-ficha-<ancho>.png` |
| Cabecera de la ficha: nombre con lápiz, acciones, «Acerca de» con su engranaje | `antes-/despues-ficha-cabecera-recorte-<ancho>.png` |
| Filas de propiedad **Prioridad** y **Estado** con su lápiz (al pasar el ratón) | `antes-/despues-ficha-propiedad-prioridad-recorte-<ancho>.png`, `…-ficha-propiedad-estado-recorte-…` |
| Tarjeta de asociación (contacto asociado: correo y teléfono con copiar) | `antes-/despues-ficha-asociacion-recorte-<ancho>.png` (a 1280 se despliega la columna antes de capturar) |
| Estado de la tarea («Reabrir tarea») y panel de subtareas | `antes-/despues-ficha-etapas-recorte-<ancho>.png`, `…-ficha-subtareas-recorte-…` |
| Resumen de tareas: «Regenerar» y «Configurar» | `antes-/despues-ficha-resumen-recorte-<ancho>.png` |
| Barra de pestañas: «Personalizar» | `antes-/despues-ficha-pestanas-recorte-<ancho>.png` |
| Lista completa, cabecera (vistas, buscador, filtros, engranaje, «+», editar filtros), **colas** (filtro, «Administrar colas», «Iniciar N tareas»), pie, barra masiva | `antes-/despues-lista-<ancho>.png`, `…-lista-cabecera-recorte-…`, `…-lista-colas-recorte-…`, `…-lista-colas-menu-recorte-…`, `…-lista-pie-recorte-…`, `…-lista-masiva-recorte-…` |
| Vista de panel completa y primera columna | `antes-/despues-panel-<ancho>.png`, `…-panel-columna-recorte-…` |

## Resultado de la suite

Suite oficial completa (316 pruebas, specs permanentes a 1440 y 1280, servidor fresco en el puerto 4465, 18.9 min;
`herramientas/suite.log`): **301 en verde, 15 rojos: 4 por diseño de esta tarea, 4 por diseño de Tickets
(pendientes de antes), 1 permitido y 6 fantasmas.**
- `tareas-lista › visual` ×2 (494 px a 1440, 44 a 1280: el lápiz de «Editar filtros rápidos» y, a 1440, el menú de
  columna abierto por la prueba funcional previa) y `tareas-ficha › visual` ×2 (8039 / 1849 px: lápices, copiar,
  regenerar y engranajes): cambian por diseño y **no se regeneraron**.
- `tickets-lista › visual` ×2 y `tickets-ficha › visual` ×2: por diseño de user-tickets-frontend-design (40f0a77),
  pendientes de aprobación desde antes.
- `datos-importar › visual` a 1280 (388 px): permitido por la tarea.
- `Contactos — lista › visual` ×2 (841 / 607 px), `empresas-lista › visual` (1018 px), `empresas-ficha › visual` (657 px),
  `datos › visual` (714 px) y `workflow-editor › visual` (196 px), todos a 1440 salvo Contactos: repetidos solos en otro
  servidor fresco (puerto 4466) **pasan los 10 (visual y funcional) a 1440 y 1280** (`herramientas/rerun-fantasmas.log`):
  bordes de letras, fantasmas conocidos; ninguna de esas pantallas lleva `data-type="tasks"`, así que el CSS de esta
  tarea no las alcanza.
- Las demás listas y fichas (Contactos, Empresas, Negocios con sus bases regeneradas en d3660b7), `frontend-contactos`,
  `frontend-empresas`, `frontend-negocios`, `frontend-tickets`, Diseño de registro y el resto de pantallas siguen en
  verde: ninguna otra pantalla cambió.

## Qué falta / para decidir

1. Capturas base de `tareas-lista` y `tareas-ficha` (1440 y 1280): cambian por diseño (lápices, copiar, regenerar y
   engranajes) y **no se regeneraron**; al aprobarse, regenerarlas (`tickets-lista`, `tickets-ficha` y `datos-importar`
   a 1280 siguen pendientes de antes).
2. Los hallazgos compartidos de arriba (caracteres de todas las listas, tableros y fichas) y los ⧉ ↻ ⚙ de la ficha de
   Contactos esperan su tarea; el hallazgo #16 de DESIGN.md ya no reproduce (decidir si se cierra).
