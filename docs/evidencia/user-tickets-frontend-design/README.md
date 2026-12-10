# Evidencia — user-tickets-frontend-design (9-dic-2026)

Pedido del usuario (8-dic-2026): «corrige el front end para estos» (Negocios, Tickets y Tareas, como se hizo con
Empresas). Esta tarea es la de **Tickets**: mismo trato que `user-empresas-frontend-design` (f43f72e, aprobada) y
`user-negocios-frontend-design` (5b9a2cf), con el selector de pipeline / estado de tickets incluido en la revisión y
sin romper el filtro por pipeline con los pipelines reales (ebfe332).

## Cómo se limitó al módulo Tickets

Igual que en Negocios: `tickets/index.html` declara ahora `data-type="tickets"` en el `<body>` (la ficha
`tickets/record/` ya lo tenía) y **todo** el CSS va bajo ese ámbito: las reglas comunes pasan a
`body:is([data-type="contacts"], [data-type="companies"], [data-type="deals"], [data-type="tickets"])` y las de la
ficha (copiar, regenerar, engranajes, grupo valor + copiar) a `body:is([data-type="companies"], [data-type="deals"],
[data-type="tickets"])`. En el JS, `HOMOGENEOUS` de `src/record.js` y `src/list.js` incluye `tickets` (lápiz), y el
copiar / regenerar / engranaje y el agrupado `.assoc-card__value` valen también para `tickets`. Tareas no cambia
(sigue con ✎ ⧉ ↻ ⚙ hasta su tarea, ya en la cola). Nada de lógica ni de backend cambió: solo qué icono se pinta y su
CSS; clases, `data-act`, `data-edit`, `data-copy`, `aria-label` y comportamiento se conservan.

## Qué cambió (medido con Playwright a 1440 y 1280; `herramientas/medidas-antes|despues/*.json`)

| Elemento (ficha `/tickets/record/`) | Antes | Después |
|---|---|---|
| Lápiz del nombre (`h1 .pencil`), lápices de propiedades (`.props__edit`) | carácter ✎ (11×18 / 19×18; 9 en la página) | icono `edit` 15px en el título (sigue pidiendo «Nuevo nombre»), 13px en las filas (botón de 20), opacidad .85 |
| **Filas Pipeline y Estado del ticket** (selector de pipeline / estado): lápiz y editor | «Cotizaciones Proyectos ✎», «Sin Contactar ✎» | icono `edit` 13px; cada lápiz sigue abriendo su selector (`select[data-edit="pipeline"]` con los pipelines reales, `select[data-edit="status"]` con los estados del pipeline del ticket) y Cancelar lo cierra (spec) |
| Copiar de las filas de tarjeta de asociación (contacto asociado: correo y teléfono) | ⧉ (10.4×17) y **el icono bajaba solo a una segunda línea** (filas de 65px) | icono `copy` 13px, .85 dentro de `.assoc-card__value` junto al valor; `aria-label` «Copiar» y `data-copy` iguales; sigue copiando y avisando «Copiado» |
| Copiar de la cabecera (correo / web) | la ficha de ticket no tiene correo ni web en la cabecera (`#rec-mail` y `#rec-phone` vacíos) | nada que pintar; `copyBtn` ya usa el icono `copy` si algún día los tiene |
| «Regenerar» del resumen (`.icon-btn--xs[data-act="summarize"]`) | ↻ (22×22) | icono `refresh` 13px, .85 en el botón de 22; sigue regenerando («Resumen actualizado») |
| «Configurar» del resumen (`.card__tools .icon-btn[data-act="customize"]`) | ⚙ (32×32) | icono del sistema `.ico--gear` 16px, .85 en el botón de 32; `aria-label` igual |
| «Personalizar» de las pestañas (`.rtabs__custom`) | «⚙ Personalizar» (99.8×52) | `.ico--gear` 16px + «Personalizar» (108×52), separación `--sp-4`; sigue llevando a Ajustes › Objetos › Tickets › vistas de registro |
| «Personalizar la tarjeta» («Acerca de», `.card__head--about .icon-btn--round`) | 30×34, engranaje 15 | **32×32**, engranaje 15 (regla común) |
| **Barra de estados** (`.stages`) | 7 botones con el nombre del estado; **0 caracteres como icono** | igual: no usa ✎ ⧉ ↻ ⚙ ni ningún otro glifo, no había nada que cambiar (`stages.glyphButtons = 0` antes y después); a 1280 sigue desplazándose en horizontal como antes |

| Elemento (lista `/tickets/`) | Antes | Después |
|---|---|---|
| `<body>` | sin `data-type` | `data-type="tickets"` |
| «Editar filtros rápidos» (`.icon-btn--sm[data-action="edit-quick"]`) | ✎ | icono `edit` 15px, .85 (botón de 32); sigue llevando a Ajustes › Objetos › Tickets |
| Lápiz de celda (`.cell__pen`), lápices de «Acerca de» de la vista previa (`.props__edit`) | ✎ (126 en la página) | icono `edit` 13px, .85 |
| «Editar» de la barra masiva (`.bulk__btn`) | «✎ Editar» | icono `edit` 16px en `.bulk__ico`; sigue abriendo la edición en lote |
| Engranaje «Ver configuración» (`.icon-btn--ico .ico`), menú de columna, pestañas de vista | opacidad 1 | 16px / .85 (reglas comunes) |
| **Selector de pipeline** de la barra (`#pipeline-pill` + `#pipeline-menu`, ebfe332) | pastilla con caret, menú con los 4 pipelines reales y «Todos los pipelines» (abiertos · cerrados), pie «Administrar pipelines ↗»; **sin ✎ ⧉ ↻ ⚙** | **igual** (capturas `lista-pipeline-recorte`; el spec elige un pipeline, comprueba que la lista se filtra y vuelve a «Todos los pipelines») |
| Pie de lista (`.listfoot__right`) | ya con `refresh`, `export`, `undo`, `copy` del catálogo | sin cambio (4 botones de 40 con `svg`) |

| Elemento (vista de panel `/tickets/` › «Vista de panel») | Antes | Después |
|---|---|---|
| Tarjetas (`.kcard__actions`) | ya con iconos del catálogo | igual |
| Cabecera de columna («⋮» opciones del estado, «‹» contraer, «✓» tras el nombre de los estados cerrados), «+ Ticket», «Editar etapas ↗» | caracteres como icono o marca, **ninguno de los cuatro de esta tarea** | igual: son del código común del tablero (`src/list.js`, compartido con Negocios) y del indicador de cerrado de `src/tickets.js` → reportados abajo, sin tocar |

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

Caracteres que siguen usándose como icono en pantallas de Tickets pero que son del código común de todas las listas,
tableros y fichas (no son «solo de este objeto»), así que esperan la tarea aparte con sus iconos aprobados:
- Lista (`src/list.js`): «⇅ Ordenar por», «︿» mostrar u ocultar filtros, «+» añadir filtro / columna / crear tareas,
  «→ Asignar» (barra masiva), «↑ ↓» orden de columna, «Administrar pipelines ↗» (pie del selector de pipeline), «⋮»
  opciones de columna.
- Vista de panel (`src/list.js`, compartida con Negocios): «⋮» opciones del estado, «‹» contraer, «+ Ticket», «Editar
  etapas ↗»; y el «✓» que `src/tickets.js` añade al nombre de las columnas de estados cerrados (marca de texto, no un
  botón; el tablero la quita antes de usar el nombre).
- Ficha (`src/record.js`): «⌄» plegar tarjeta, «›» plegar columna, «↑ ↓» de «Ordenar» en las tarjetas de asociación,
  «↗» enlace externo, «⋮» acciones de actividad, «⋯» más opciones, «✦» asistente, «⋮⋮» de los agarres.
- Contactos (homogeneizado el 27-nov) conserva ⧉ ↻ ⚙ en su ficha: fuera de esta tarea, como ya se anotó en Empresas.
- Tareas: su tarea `user-tareas-frontend-design` ya está en la cola.

## Pruebas

- **Spec nuevo** `tests/frontend-tickets.spec.js` (demo, 1440 y 1280; 4 pruebas × 2 anchos): ningún ✎ ⧉ ↻ ⚙ como
  icono en la lista, en la vista de panel ni en la ficha (barra de estados incluida: botones con texto); medidas 40 /
  32 / 22 y 16 / 15 / 13 con .85; cada botón que cambia de glifo sigue funcionando (editar filtros → Ajustes, edición
  en lote, lápiz de vista previa, lápiz del nombre, lápices de Pipeline y Estado del ticket → sus selectores, copiar →
  «Copiado», regenerar → «Resumen actualizado», Configurar / Personalizar → vistas de registro, Personalizar la
  tarjeta → editor, «+ Ticket» del panel → «Crear ticket»); el selector de pipeline filtra con los pipelines reales y
  vuelve a «Todos los pipelines»; cuadrícula (340 / ≥560 / 340 a 1440, 300 y riel a 1280, separación 16), filas de
  asociación con el copiar en la línea del valor (40 si caben, 68 si bajan juntos), cronología presente, pie con 4
  iconos. **8/8 en verde** (`herramientas/spec.log`).
- Capturas y medidas: `herramientas/capturas.spec.js` (+ `pw.config.js`, puerto propio 4511, FASE=antes antes de
  tocar código y FASE=despues al final).
- Smokes (`herramientas/smokes/`): `smoke-ticket-pipelines`, `smoke-ticket-real-pipelines`, `smoke-filtro-pipeline-real`
  (ebfe332), `smoke-pipelines`, `smoke-ticket-statuses`, `smoke-ticket-rules`, `smoke-ticket-tags`,
  `smoke-ticket-custom-props`, `smoke-ticket-deal-assoc`, `smoke-tickets-trash`, `smoke-assoc-card-labels` y
  `smoke-record-sidebars` en verde. `smoke-preview-actions` («Nota de prueba») **falla igual en el commit base 5b9a2cf
  sin este cambio** (`herramientas/smokes-base/`): no es de esta tarea.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  ver «Resultado de la suite» abajo.
- `npm run build` en verde (`herramientas/build.log`).

## Capturas (1440 y 1280; `-recorte` es la zona)

| Pantalla / estado | Archivos |
|---|---|
| Ficha completa (ventana) | `antes-/despues-ficha-<ancho>.png` |
| Cabecera de la ficha: nombre con lápiz, acciones, «Acerca de» con su engranaje | `antes-/despues-ficha-cabecera-recorte-<ancho>.png` |
| Filas de propiedad **Pipeline** y **Estado del ticket** con su lápiz (al pasar el ratón) | `antes-/despues-ficha-propiedad-pipeline-recorte-<ancho>.png`, `…-ficha-propiedad-estado-recorte-…` |
| Tarjeta de asociación (contacto asociado: correo y teléfono con copiar) | `antes-/despues-ficha-asociacion-recorte-<ancho>.png` (a 1280 se despliega la columna antes de capturar) |
| Barra de estados del ticket | `antes-/despues-ficha-etapas-recorte-<ancho>.png` |
| Resumen de tickets: «Regenerar» y «Configurar» | `antes-/despues-ficha-resumen-recorte-<ancho>.png` |
| Barra de pestañas: «Personalizar» | `antes-/despues-ficha-pestanas-recorte-<ancho>.png` |
| Lista completa, cabecera (vistas, buscador, filtros, engranaje, «+», editar filtros), **selector de pipeline abierto**, pie, barra masiva | `antes-/despues-lista-<ancho>.png`, `…-lista-cabecera-recorte-…`, `…-lista-pipeline-recorte-…`, `…-lista-pie-recorte-…`, `…-lista-masiva-recorte-…` |
| Vista de panel completa y primera columna | `antes-/despues-panel-<ancho>.png`, `…-panel-columna-recorte-…` |

## Resultado de la suite

Suite oficial completa (308 pruebas, specs permanentes a 1440 y 1280, servidor fresco en el puerto 4465, 18.5 min;
`herramientas/suite.log`): **298 en verde, 10 rojos: 4 por diseño de esta tarea, 4 por diseño de Negocios
(pendientes de antes), 1 permitido y 1 fantasma.**
- `tickets-lista › visual` ×2 (44 px a 1440 y a 1280: el lápiz de «Editar filtros rápidos») y `tickets-ficha › visual`
  ×2 (8039 / 1849 px: lápices, copiar, regenerar y engranajes): cambian por diseño y **no se regeneraron**.
- `negocios-lista › visual` ×2 y `negocios-ficha › visual` ×2: por diseño de user-negocios-frontend-design (5b9a2cf),
  pendientes de aprobación desde antes.
- `datos-importar › visual` a 1280 (388 px): permitido por la tarea.
- `inicio-sesion › visual` a 1440 (605 px de bordes de letras): repetida sola en otro servidor fresco (puerto 4466) pasa
  a 1440 y 1280 (`herramientas/inicio-sesion-rerun.log`): fantasma conocido; la pantalla no la toca esta tarea.
- Las demás listas y fichas (Contactos, Empresas, Negocios, Tareas), `frontend-contactos`, `frontend-empresas`,
  `frontend-negocios`, `filtro-pipeline-real`, `tira-metricas-borde`, Diseño de registro y el resto de pantallas siguen
  en verde: ninguna otra pantalla cambió.

## Qué falta / para decidir

1. Capturas base de `tickets-lista` y `tickets-ficha` (1440 y 1280): cambian por diseño (lápices, copiar, regenerar y
   engranajes) y **no se regeneraron**; al aprobarse, regenerarlas (`negocios-lista`, `negocios-ficha` y
   `datos-importar` a 1280 siguen pendientes de antes).
2. Los hallazgos compartidos de arriba (caracteres de todas las listas, tableros y fichas) esperan su tarea; Tareas
   tiene la suya en la cola.
