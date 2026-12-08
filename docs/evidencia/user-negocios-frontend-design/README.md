# Evidencia — user-negocios-frontend-design (8-dic-2026)

Pedido del usuario (8-dic-2026): «corrige el front end para estos» (Negocios, Tickets y Tareas, como se hizo con
Empresas). Esta tarea es la de **Negocios**: mismo trato que `user-empresas-frontend-design` (f43f72e, aprobada), con
la barra de etapas y la vista de panel incluidas en la revisión, sin romper la tira de métricas (1b7dd5e) ni la fila
Pipeline editable con etapa inicial (879bb74).

## Cómo se limitó al módulo Negocios

Igual que en Contactos (27-nov) y Empresas (2-dic): `deals/index.html` declara ahora `data-type="deals"` en el `<body>`
(la ficha `deals/record/` ya lo tenía) y **todo** el CSS va bajo ese ámbito: las reglas comunes de Contactos y Empresas
pasan a `body:is([data-type="contacts"], [data-type="companies"], [data-type="deals"])` y las de la ficha de Empresas
(copiar, regenerar, engranajes, grupo valor + copiar) a `body:is([data-type="companies"], [data-type="deals"])`. En el
JS, `src/record.js` y `src/list.js` tienen una sola condición `HOMOGENEOUS` (`contacts`, `companies`, `deals`) para el
lápiz, y el copiar / regenerar / engranaje y el agrupado `.assoc-card__value` valen para `companies` y `deals`. Tickets
y Tareas no cambian (siguen con ✎ ⧉ ↻ ⚙ hasta sus tareas, ya en la cola). Nada de lógica ni de backend cambió: solo
qué icono se pinta y su CSS; clases, `data-act`, `data-edit`, `data-copy`, `aria-label` y comportamiento se conservan.

## Qué cambió (medido con Playwright a 1440 y 1280; `herramientas/medidas-antes|despues/*.json`)

| Elemento (ficha `/deals/record/`) | Antes | Después |
|---|---|---|
| Lápiz del nombre (`h1 .pencil`), lápices de propiedades (`.props__edit`) | carácter ✎ (11×18 / 19×18) | icono `edit` 15px en el título (sigue pidiendo «Nuevo nombre»), 13px en las filas (botón de 20), opacidad .85 |
| **Fila Pipeline** (879bb74): lápiz y editor | «FUERZA DE VENTAS ✎» | icono `edit` 13px; el lápiz sigue abriendo el selector con los pipelines reales (`select[data-edit="pipeline"]`) y Cancelar lo cierra (spec) |
| Copiar de las filas de tarjeta de asociación (contacto asociado: correo y teléfono) | ⧉ (10.4×17) y **el icono bajaba solo a una segunda línea** (filas de 65px) | icono `copy` 13px, .85 dentro de `.assoc-card__value` junto al valor; `aria-label` «Copiar» y `data-copy` iguales; sigue copiando y avisando «Copiado» |
| Copiar de la cabecera (correo / web) | la ficha de negocio no tiene correo ni web en la cabecera (`#rec-mail` y `#rec-phone` vacíos) | nada que pintar; `copyBtn` ya usa el icono `copy` si algún día los tiene |
| «Regenerar» del resumen (`.icon-btn--xs[data-act="summarize"]`) | ↻ (22×22) | icono `refresh` 13px, .85 en el botón de 22; sigue regenerando («Resumen actualizado») |
| «Configurar» del resumen (`.card__tools .icon-btn[data-act="customize"]`) | ⚙ (32×32) | icono del sistema `.ico--gear` 16px, .85 en el botón de 32; `aria-label` igual |
| «Personalizar» de las pestañas (`.rtabs__custom`) | «⚙ Personalizar» (99.8×52) | `.ico--gear` 16px + «Personalizar» (108×52), separación `--sp-4`; sigue llevando a Ajustes › Objetos › Negocios › vistas de registro |
| «Personalizar la tarjeta» («Acerca de», `.card__head--about .icon-btn--round`) | 30×34, engranaje 15 | **32×32**, engranaje 15 (regla común) |
| **Barra de etapas** (`.stages`) | 5 botones con el nombre de la etapa + «Marcar como ganado / perdido»; **0 caracteres como icono** | igual: no usa ✎ ⧉ ↻ ⚙ ni ningún otro glifo, no había nada que cambiar (`stages.glyphButtons = 0` antes y después) |

| Elemento (lista `/deals/`) | Antes | Después |
|---|---|---|
| `<body>` | sin `data-type` | `data-type="deals"` |
| «Editar filtros rápidos» (`.icon-btn--sm[data-action="edit-quick"]`) | ✎ | icono `edit` 15px, .85 (botón de 32); sigue llevando a Ajustes › Objetos › Negocios |
| Lápiz de celda (`.cell__pen`), lápices de «Acerca de» de la vista previa (`.props__edit`) | ✎ (126 en la página) | icono `edit` 13px, .85 |
| «Editar» de la barra masiva (`.bulk__btn`) | «✎ Editar» | icono `edit` 16px en `.bulk__ico`; sigue abriendo la edición en lote |
| Engranaje «Ver configuración» (`.icon-btn--ico .ico`), menú de columna, pestañas de vista | opacidad 1 | 16px / .85 (reglas comunes) |
| Tira de métricas (1b7dd5e) | una sola caja, ‹ › de 32 | **igual** (comprobado en el spec: `#kpis` visible, dos `.kpis__nav` de 32×32) |
| Pie de lista (`.listfoot__right`) | ya con `refresh`, `export`, `undo`, `copy` del catálogo | sin cambio (4 botones de 40 con `svg`) |

| Elemento (vista de panel `/deals/` › «Vista de panel») | Antes | Después |
|---|---|---|
| Tarjetas (`.kcard__actions`: tarea, correo, nota) | ya con iconos del catálogo (`task`, `email`, `note`) | igual |
| Cabecera de columna («⋮» opciones de la etapa, «‹» contraer), «+ Negocio», «✦» resumen de la tarjeta, «Editar etapas ↗» | caracteres como icono, **ninguno de los cuatro de esta tarea** | igual: son del código común del tablero (`src/list.js`, compartido con Tickets) → reportados abajo, sin tocar |

### Verificación contra DESIGN.md (medidas después)

| Fila de DESIGN.md | Medido a 1440 | Medido a 1280 |
|---|---|---|
| Ficha: laterales 340px, centro `minmax(560px, 1fr)`, separación `--sp-16` | `340px 592px 340px`, gap 16px ✓ | `300px 768px 44px`, gap 16px: por debajo de 1440 los laterales son de 300 y la columna derecha arranca plegada a su riel de 44 (DESIGN.md §2, aprobado 27-nov); desplegada mide 1144 y las filas van como a 1440 |
| Fila de tarjeta de asociación: 40px con un valor de una línea; si no caben, valor + copiar bajan juntos (§6 regla 1) | las 4 filas del contacto asociado miden **68px** (etiqueta / valor + copiar: 20 + 8 + 20 + 2×10): en 340px ni «ana.ruiz@cristalesnorte.com ⧉» ni «+57 1 321 4008 ⧉» caben junto a su etiqueta, así que bajan **juntos** (antes el icono bajaba solo: 65px). El spec comprueba la geometría: solo baja de línea cuando no cabe | columna desplegada (1144px): filas de **40px** ✓ (una de 68, igual que antes) |
| Fila de propiedad: lápiz 13px en un botón de 20 | ✓ (`propsPen` 21×20, svg 13) | ✓ |
| Botón de icono redondo con centrado inline-flex (30-nov) | «Personalizar la tarjeta» 32×32 / 15; «Configurar» 32 / 16; «Regenerar» 22 / 13 ✓ | ✓ |
| Línea de tiempo de actividades (`.tl`) | presente ✓ | presente ✓ |
| Pie de lista con iconos del catálogo | ✓ | ✓ |

Sin texto encimado ni cortado a 1440 ni a 1280 (capturas). Observación sin cambiar (ya estaba igual antes, capturas
`antes-ficha-cabecera-*`): en la cabecera de «Acerca de este objeto» el botón «Acciones ▾» envuelve en dos líneas.

## Hallazgos fuera del alcance (sin tocar; DESIGN.md §5 los deja escritos como pendientes de todos los módulos)

Caracteres que siguen usándose como icono en pantallas de Negocios pero que son del código común de todas las listas,
tableros y fichas (no son «solo de este objeto»), así que esperan la tarea aparte con sus iconos aprobados:
- Lista (`src/list.js`): «⋮» Más opciones (botón redondo de las listas sin menú «Acciones»: Negocios y Tareas),
  «⇅ Ordenar por» (todas las listas), «︿» mostrar u ocultar filtros, «+» añadir filtro / columna / crear tareas, «→
  Asignar» (barra masiva), «↑ ↓» orden de columna, «Administrar pipelines ↗», «⋮» opciones de columna.
- Vista de panel (`src/list.js`, compartida con Tickets): «⋮» opciones de la etapa, «‹» contraer etapa, «+ Negocio»,
  «Editar etapas ↗», «✦» resumen de la tarjeta (`src/deals.js`, asistente).
- Ficha (`src/record.js`): «⌄» plegar tarjeta, «›» plegar columna, «↑ ↓» de «Ordenar» en las tarjetas de asociación,
  «↗» enlace externo, «⋮» acciones de actividad, «⋯» más opciones, «✦» asistente, «⋮⋮» de los agarres.
- Contactos (homogeneizado el 27-nov) conserva ⧉ ↻ ⚙ en su ficha: fuera de esta tarea, como ya se anotó en Empresas.
- Tickets y Tareas: sus tareas `user-tickets-frontend-design` y `user-tareas-frontend-design` ya están en la cola.

## Pruebas

- **Spec nuevo** `tests/frontend-negocios.spec.js` (demo, 1440 y 1280; 4 pruebas × 2 anchos): ningún ✎ ⧉ ↻ ⚙ como
  icono en la lista, en la vista de panel ni en la ficha (barra de etapas incluida: botones con texto); medidas 40 /
  32 / 22 y 16 / 15 / 13 con .85; cada botón que cambia de glifo sigue funcionando (editar filtros → Ajustes, edición
  en lote, lápiz de vista previa, lápiz del nombre, lápiz de Pipeline → selector de pipelines, copiar → «Copiado»,
  regenerar → «Resumen actualizado», Configurar / Personalizar → vistas de registro, Personalizar la tarjeta → editor,
  «+ Negocio» del panel → «Crear negocio»); tira de métricas intacta; cuadrícula (340 / ≥560 / 340 a 1440, 300 y riel
  a 1280, separación 16), filas de asociación con el copiar en la línea del valor (40 si caben, 68 si bajan juntos),
  cronología presente, pie con 4 iconos. **8/8 en verde** (`herramientas/spec.log`).
- Capturas y medidas: `herramientas/capturas.spec.js` (+ `pw.config.js`, puerto propio 4501, FASE=antes antes de
  tocar código y FASE=despues al final).
- Smokes (`herramientas/smokes/`): `smoke-deals`, `smoke-deals-board`, `smoke-mover-negocio-pipeline`,
  `smoke-deal-props`, `smoke-deal-stage-column`, `smoke-record-sidebars` y `smoke-assoc-card-labels` en verde.
  `smoke-assoc-card-labels` leía los selectores partiendo por **toda** coma, también la de dentro de `:is(...)`, y el
  trozo `body:is([data-type="companies"]` sumaba declaraciones de reglas distintas (parecía un contenedor flex con
  `overflow-wrap: anywhere`); ahora parte solo por las comas de primer nivel (`splitSelectors`), que es lo que el
  smoke quería comprobar. `smoke-record-summary` («GLYPH is not defined»), `smoke-preview-panel` y
  `smoke-record-customize` (ambos en Contactos) y `smoke-record deals 1` **fallan igual en el commit base sin este
  cambio** (`herramientas/smokes-base/`): no son de esta tarea.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  ver «Resultado de la suite» abajo.
- `npm run build` en verde (`herramientas/build.log`).

## Capturas (1440 y 1280; `-recorte` es la zona)

| Pantalla / estado | Archivos |
|---|---|
| Ficha completa (ventana) | `antes-/despues-ficha-<ancho>.png` |
| Cabecera de la ficha: nombre con lápiz, acciones, «Acerca de» con su engranaje | `antes-/despues-ficha-cabecera-recorte-<ancho>.png` |
| Fila de propiedad **Pipeline** con su lápiz (al pasar el ratón) | `antes-/despues-ficha-propiedad-pipeline-recorte-<ancho>.png` |
| Tarjeta de asociación (contacto asociado: correo y teléfono con copiar) | `antes-/despues-ficha-asociacion-recorte-<ancho>.png` (a 1280 se despliega la columna antes de capturar) |
| Barra de etapas del negocio | `antes-/despues-ficha-etapas-recorte-<ancho>.png` |
| Resumen de negocios: «Regenerar» y «Configurar» | `antes-/despues-ficha-resumen-recorte-<ancho>.png` |
| Barra de pestañas: «Personalizar» | `antes-/despues-ficha-pestanas-recorte-<ancho>.png` |
| Lista completa, cabecera (vistas, buscador, filtros, engranaje, «+», editar filtros), pie, barra masiva | `antes-/despues-lista-<ancho>.png`, `…-lista-cabecera-recorte-…`, `…-lista-pie-recorte-…`, `…-lista-masiva-recorte-…` |
| Vista de panel completa y primera columna | `antes-/despues-panel-<ancho>.png`, `…-panel-columna-recorte-…` |

## Resultado de la suite

Suite oficial completa (300 pruebas, specs permanentes a 1440 y 1280, servidor fresco en el puerto 4465, 18 min;
`herramientas/suite.log`): **295 en verde, 5 rojos: 4 por diseño de esta tarea y 1 permitido.**
- `negocios-lista › visual` ×2 (19583 px a 1440, 14105 a 1280) y `negocios-ficha › visual` ×2 (8883 / 1849 px): cambian
  por diseño (lápices, copiar, regenerar y engranajes; la lista además arrastra la tira de 1b7dd5e) y **no se
  regeneraron** (pendientes de aprobación).
- `datos-importar › visual` a 1280 (388 px): permitido por la tarea.
- Las demás listas y fichas (Contactos, Empresas, Tickets, Tareas), `frontend-contactos`, `frontend-empresas`,
  `tira-metricas-borde`, `mover-negocio-pipeline`, `propietario-celda-inline`, Diseño de registro y el resto de pantallas
  siguen en verde: ninguna otra pantalla cambió.

## Qué falta / para decidir

1. Capturas base de `negocios-lista` y `negocios-ficha` (1440 y 1280): cambian por diseño (lápices, copiar, regenerar y
   engranajes) y **no se regeneraron**; al aprobarse, regenerarlas (`negocios-lista` ya estaba pendiente por la tira de
   métricas de 1b7dd5e; `datos-importar` a 1280 sigue pendiente de antes).
2. Los hallazgos compartidos de arriba (caracteres de todas las listas, tableros y fichas) esperan su tarea; Tickets y
   Tareas tienen la suya en la cola.
