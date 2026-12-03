# Evidencia — user-empresas-frontend-design (2-dic-2026)

Pedido del usuario (2-dic-2026): «empieza las empresas corrigiendo todo el frontend, ponlo todo de acuerdo al
design.md». Auditoría de Kimi sobre la ficha de empresa (commit 8240285): `src/record.js` es compartido y la
homogeneización de iconos solo se había hecho para Contactos; la ficha de Empresas seguía con caracteres como icono.

## Cómo se limitó al módulo Empresas

Igual que en Contactos (27-nov-2026): `companies/index.html` declara ahora `data-type="companies"` en el `<body>` (la
ficha ya lo tenía) y **todo** el CSS nuevo va bajo `body[data-type="companies"]`; las reglas que ya tenía Contactos
pasan a valer para ambos con `body:is([data-type="contacts"], [data-type="companies"])`. En el JS, el lápiz, el
copiar, el regenerar y los engranajes del catálogo se pintan solo cuando el objeto es `companies` (y el lápiz también
en `contacts`, como ya estaba). Negocios, Tickets y Tareas no cambian. Nada de lógica ni de backend cambió: solo qué
icono se pinta, su CSS y el agrupado valor + copiar de las filas de asociación.

## Qué cambió (medido con Playwright a 1440 y 1280; `herramientas/medidas-antes|despues/*.json`)

| Elemento (ficha `/companies/record/`) | Antes | Después |
|---|---|---|
| Lápiz del nombre (`h1 .pencil`), lápices de propiedades (`.props__edit`) | carácter ✎ (11×18 / 19×18) | icono `edit` 15px en el título, 13px en las filas, opacidad .85 |
| Copiar web y teléfono de la cabecera (`#rec-mail .copy`, `#rec-phone .copy`, L698) | ⧉ (10.4×17) | icono `copy` 13px, .85; `data-copy`, `aria-label` «Copiar …» y `title` iguales; sigue copiando y avisando «Copiado» |
| Copiar de las filas de tarjeta de asociación (L878) | ⧉ y, con correos largos, **el icono bajaba solo a una segunda línea** (filas de 65–68px) | icono `copy` 13px dentro de `.assoc-card__value` junto al valor: si no caben junto a la etiqueta bajan de línea **juntos** (DESIGN.md §6 regla 1) |
| «Regenerar» del resumen (`.icon-btn--xs[data-act="summarize"]`, L760) | ↻ (22×22) | icono `refresh` 13px, .85 en el botón de 22 (14 → 13 por la escala de §3); sigue regenerando («Resumen actualizado») |
| «Configurar» del resumen (`.card__tools .icon-btn[data-act="customize"]`, L1103) | ⚙ (32×32) | icono del sistema `.ico--gear` 16px, .85 en el botón de 32; `aria-label` igual; sigue abriendo las vistas de registro |
| «Personalizar» de las pestañas (`.rtabs__custom`, L1031) | «⚙ Personalizar» (99.8×52) | `.ico--gear` 16px + «Personalizar» (108×52), separación `--sp-4` |
| «Personalizar la tarjeta» («Acerca de», `.card__head--about .icon-btn--round`) | 33×34, engranaje 15 | **32×32**, engranaje 15 (regla de Contactos) |

| Elemento (lista `/companies/`) | Antes | Después |
|---|---|---|
| `<body>` | sin `data-type` | `data-type="companies"` |
| «Editar filtros rápidos» (`.icon-btn--sm[data-action="edit-quick"]`) | ✎ | icono `edit` 15px, .85; sigue llevando a Ajustes |
| Lápiz de celda (`.cell__pen`), lápices de «Acerca de» de la vista previa (`.props__edit`) | ✎ (126 en la página) | icono `edit` 13px, .85 |
| «Editar» de la barra masiva (`.bulk__btn`) | «✎ Editar» | icono `edit` 16px en `.bulk__ico`; sigue abriendo la edición en lote |
| Engranaje «Ver configuración» (`.icon-btn--ico .ico`), menú de columna, pestañas de vista, enlaces externos | opacidad 1 | 16px / .85 (reglas de Contactos) |
| Pie de lista (`.listfoot__right`) | ya con `refresh`, `export`, `undo`, `copy` del catálogo | sin cambio (comprobado: 4 botones de 40 con `svg`) |

El engranaje: Kimi pedía «el icono gear del catálogo»; el catálogo de línea (`action-icons.js`) no tiene engranaje, y
el engranaje del sistema `.ico--gear` es el que ya usan «Ver configuración» y «Personalizar la tarjeta» en la misma
pantalla, así que se usa ese (DESIGN.md §3, familia «Iconos del sistema»).

### Verificación contra DESIGN.md (medidas después)

| Fila de DESIGN.md | Medido a 1440 | Medido a 1280 |
|---|---|---|
| Ficha: laterales 340px, centro `minmax(560px, 1fr)`, separación `--sp-16` | `340px 592px 340px`, gap 16px ✓ | `300px 768px 44px`, gap 16px: por debajo de 1440 los laterales son de 300 y la columna derecha arranca plegada a su riel de 44 (DESIGN.md §2 «Botón de acción de ficha» / «Ficha: columnas laterales plegables», aprobado 27-nov); al desplegarla las filas miden igual que a 1440 |
| Fila de tarjeta de asociación: 40px con un valor de una línea | teléfono **40px** ✓; correo largo 68px = dos líneas (etiqueta / valor + copiar: 20 + 8 + 20 + 2×10), antes 65–68 con el icono suelto | igual (columna desplegada) |
| Línea de tiempo de actividades (`.tl`) | presente ✓ | presente ✓ |
| Pie de lista con iconos del catálogo | ✓ | ✓ |

Sin texto encimado ni cortado a 1440 ni a 1280 (capturas). Observación sin cambiar (ya estaba igual antes): a 1280 el
nombre «Cristales Norte» y el título «Información clave» de la columna izquierda de 300px envuelven en dos líneas.

## Hallazgos fuera del alcance (compartidos por todos los objetos; sin tocar, DESIGN.md §5 los deja escritos)

Caracteres que siguen usándose como icono en botones y que no estaban en la auditoría; aparecen también en Empresas
pero son del código común de todas las listas y fichas, así que esperan una tarea aparte con sus iconos aprobados:
- Lista (`src/list.js`): «︿» mostrar u ocultar filtros (`#collapse-btn`), «+» añadir filtro (`.icon-btn--sm[data-action="advanced"]`),
  «+» añadir columna (`.table__add-btn`), «+ Crear tareas» (barra masiva), «⋮» opciones de columna (`.th__more`),
  «↑ ↓ ⇅» orden de columna (`.th__sorticon`), «⋮» del tablero de Negocios.
- Ficha (`src/record.js`): «⌄» plegar tarjeta (`.card__toggle .chev`), «›» plegar columna (`.col-toggle__chev`),
  «↑ ↓» de «Ordenar» en las tarjetas de asociación (`.pill--xs`), «↓ ↑» del editor de tarjeta (`.cd-dir`),
  «↗» enlace externo (`.ext`), «⋮» acciones de actividad (`.tl__actions summary`), «⋯» más opciones, «✦» asistente
  («Hacer una pregunta», «Resumir»), «⋮⋮» de los agarres (componente `.card__grip` documentado).
- Contactos (ya homogeneizado el 27-nov) conserva ⧉ ↻ ⚙ en su ficha (copiar, regenerar, Configurar/Personalizar):
  este cambio es solo de Empresas; Contactos, Negocios, Tickets y Tareas los cambiarían con su propia tarea.
- Teléfonos de las tarjetas de asociación (`assoc-card.js`, `kindValue`): el formato único `displayPhone` solo se
  aplica cuando la página es de Contactos (DESIGN.md §6 regla 0); en la ficha de Empresas el teléfono del contacto
  asociado se muestra tal como viene (en demo ya formateado). Sin tocar: no estaba en la auditoría.

## Pruebas

- **Spec nuevo** `tests/frontend-empresas.spec.js` (demo, 1440 y 1280; 3 pruebas × 2 anchos): ningún ✎ ⧉ ↻ ⚙ como
  icono en la lista ni en la ficha; medidas 40 / 32 / 22 y 16 / 15 / 13 con .85; cada botón que cambia de glifo sigue
  funcionando (editar filtros → Ajustes, edición en lote, lápiz de vista previa, lápiz del nombre, copiar → «Copiado»,
  regenerar → «Resumen actualizado», Configurar/Personalizar → vistas de registro, Personalizar la tarjeta → editor);
  cuadrícula (340 / ≥560 / 340 a 1440, 300 y riel a 1280, separación 16), filas de asociación de 40 con un valor de
  una línea y el copiar en la línea del valor (68 con dos líneas), cronología presente, pie con 4 iconos. **6/6 en verde.**
- `tests/frontend-contactos.spec.js` sigue en verde (las reglas compartidas no cambian para Contactos).
- Smokes: `smoke-assoc-card-labels` (acepta el grupo `.assoc-card__value` de Empresas; registro en `herramientas/`),
  `smoke-record`, `smoke-record-sidebars`, `smoke-add-column-sticky` en verde. `smoke-company-record` («assignee
  filter»), `smoke-preview-panel` y `smoke-record-customize` (ambos en Contactos) **fallan igual en el commit base
  8240285 sin este cambio** (`herramientas/base-smoke-*.log`): no son de esta tarea.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4391; `herramientas/suite.log`):
  **244 en verde, 8 rojos: 4 por diseño de esta tarea y 4 ya conocidos.**
  - `empresas-lista › visual` ×2 (39 px: el lápiz de «Editar filtros rápidos») y `empresas-ficha › visual` ×2 (3688 /
    1303 px: lápiz, copiar, regenerar y engranajes): cambian por diseño y **no se regeneraron** (pendientes de aprobación).
  - `contactos.spec.js › Contactos — lista › visual` ×2 (4 px) y `bandeja` ×2 (17 px a 1280): ya conocidos. A 1440
    Bandeja marcó 725 px de bordes de letras en la suite; repetida sola en otro servidor fresco vuelve a sus 17 px
    (`herramientas/bandeja-rerun.log`): fantasma.
  - Las demás fichas y listas (Contactos, Negocios, Tickets, Tareas), Diseño de registro y el resto de pantallas siguen
    en verde: ninguna otra pantalla cambió.
- `npm run build` en verde.

## Capturas (1440 y 1280; `-recorte` es la zona)

| Pantalla / estado | Archivos |
|---|---|
| Ficha completa (ventana) | `antes-/despues-ficha-<ancho>.png` |
| Cabecera de la ficha: nombre con lápiz, web y teléfono con copiar, acciones | `antes-/despues-ficha-cabecera-recorte-<ancho>.png` |
| Tarjeta de asociación (contacto asociado: correo y teléfono con copiar) | `antes-/despues-ficha-asociacion-recorte-1440.png` (a 1280 la columna arranca plegada) |
| Resumen de empresas: «Regenerar» y «Configurar» | `antes-/despues-ficha-resumen-recorte-<ancho>.png` |
| Barra de pestañas: «Personalizar» | `antes-/despues-ficha-pestanas-recorte-<ancho>.png` |
| Lista completa, cabecera (vistas, buscador, filtros, engranaje, «+», editar filtros), barra masiva | `antes-/despues-lista-<ancho>.png`, `…-lista-cabecera-recorte-…`, `…-lista-masiva-recorte-…` |

## Qué falta / para decidir

1. Capturas base de `empresas-lista` y `empresas-ficha` (1440 y 1280): cambian por diseño y no se regeneraron; al
   aprobarse, regenerarlas (las de `contactos-lista` de `contactos.spec.js` y Bandeja siguen pendientes de antes).
2. Los hallazgos compartidos de arriba (caracteres de todas las listas y fichas) y el resto de objetos (Negocios,
   Tickets, Tareas) esperan su propia tarea.
