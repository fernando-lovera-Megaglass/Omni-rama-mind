# user-glifos-a-iconos — los últimos glifos de texto usados como icono pasan al catálogo

**Pedido del usuario (19-dic-2026).** DESIGN.md §3, regla 1: todo icono sale del catálogo. Quedaban seis glifos de
texto como icono, listados como «Pendiente en todos los módulos»: «↑ ↓ ⇅» (orden), «⋯» (más opciones), «+» (añadir),
«↗» (enlace externo), «⋮» (menú de columna y acciones de actividad) y «✦» (asistente).

## Qué cambia

| Glifo | Icono | Dónde |
|---|---|---|
| ↑ ↓ ⇅ (y «↕», incluido el pseudoelemento `::after` que se sumaba al icono en la columna ordenada) | **sort-asc / sort-desc / sort-none** (nuevos, `src/action-icons.js`, trazo 1.8), 13px en línea centrados con la etiqueta | cabeceras de las 5 listas y «Ordenar por» de la barra de filtros; cabeceras de marketing (correos, formularios), informes, panel de ventas, fragmentos, plantillas, segmentos, metas, llamadas (menú de columna con `arrow-up` / `arrow-down`), propiedades, usuarios y vistas de registro de Configuración, pipelines; «↑ Ordenar» de las tarjetas de asociación y el editor de tarjeta de la ficha; «Subir / Bajar» de las listas reordenables (opciones de propiedad, etapas, columnas del índice, etiquetas, módulos y campos de marketing) |
| ⋯ | **more** (ya existía), 16px en `.icon-btn` | menú de acciones de la vista previa, de la ficha, de los informes, de usuarios / equipos / conjuntos de permisos y de las vistas guardadas |
| + | **.ico--plus** (máscara del sistema, 16px; 15px en el botón pequeño; 13px en la barra masiva) | añadir filtro, añadir columna (listas y llamadas), añadir vista (listas y llamadas), «Crear tareas» de la barra masiva |
| ↗ | **.ico--ext** (máscara del sistema, 13px en línea tras el texto) | menús de vistas, «Administrar pipelines», «Editar etapas», «Ver todos los elementos asociados», correo de la ficha, «Buscar en Google», bandeja («Ver ficha del contacto»), «Editar este formulario» de los paneles Crear, vistas guardadas, y en Configuración: menú lateral (`.snav__ext`), Objetos, pipelines, propiedades, licencias, perfil, ciclo de vida |
| ↗ ↙ del marcador (salida / entrada) | **outbound / inbound** (ya existían), 13px | llamadas recientes del marcador |
| ⋮ | **more-v** (nuevo), 16px (13px en la métrica) | menú de columna de las listas y de llamadas, menú de etapa del tablero, menú de métrica, acciones de actividad de la cronología, acciones de propiedades y de pipelines en Configuración |
| ✦ | **assistant** (nuevo, destello sobrio de cuatro puntas), 16px en `.ai-spark` y 13px en línea | «Asistente de Omni» de la barra superior, «Resumir» y «Hacer una pregunta» de la ficha, resumen del tablero y de la vista previa («AI»), menú de redacción con IA, «Generar con IA» de plantillas y segmentos, «Agente de datos» de Propiedades |

- No se tocan los usos que no son icono: las asas de arrastre «⋮⋮», los enlaces de texto «+ Agregar…» (`.link-btn`),
  los textos de ayuda, las matemáticas ni los datos. El aviso de la papelera («desde ⋮ › Restaurar…») pasa a decir
  «desde «Más opciones» › Restaurar…», porque ya no hay ningún «⋮» en pantalla.
- `src/app.css`: envoltorios de tamaño con los tamaños de DESIGN.md §3 (13px en línea, 16px en botones): `.ico-13`
  (+ `.ico-13--lead` delante de un texto), `.th__sorticon`, `.ai-spark`, `.ext.ico` / `.snav__ext.ico`, y los botones
  de menú (`.th__more`, `.kcol__tool`, `.cd-dir`, `.tl__actions summary`, `.icon-btn > svg`) a 16px. Todo con
  `currentColor`: el tema oscuro los tiñe solo.
- `DESIGN.md`: los cinco iconos en el Catálogo (Línea 73 → 78, con la nota del 19-dic-2026) y la lista de pendientes
  cerrada. **La página de revisión `iconos.html` que cita DESIGN.md no existe en el repositorio** (ni en git ni en el
  árbol), así que no se pudo actualizar; queda anotado.
- `scripts/smoke-add-column-sticky.mjs`: el botón «+» de añadir columna se reconoce por su icono `.ico--plus`.

## Medido (modo demo; claro a 1440 y 1280, oscuro a 1440)

Glifos de texto pintados como icono (texto directo de botones, enlaces, spans y cabeceras; sin contar las asas «⋮⋮»):

| Pantalla | Antes | Después |
|---|---|---|
| Contactos | 20 | 0 |
| Empresas | 24 | 0 |
| Negocios | 31 | 0 |
| Tickets | 23 | 0 |
| Tareas | 24 | 0 |
| Ficha de contacto | 17 | 0 |
| Bandeja | 3 | 0 |

Indicador de orden: SVG de 13 × 13 centrado con la etiqueta de la cabecera (diferencia de centro ≤ 1,5px); menú de
columna «⋮» de 16px; «+» de añadir columna, filtro y vista con `.ico--plus`; «↗» con `.ico--ext` de 13px.

## Capturas

`antes-light-{1440,1280}-…` / `antes-dark-1440-…` → `despues-…`: `<lista>-cabecera.png` (cabecera con el cursor sobre
la segunda columna: indicador de orden y menú «⋮»), `contacts-menu-columna.png` (menú de columna abierto),
`contacts-barra-masiva.png` («Crear tareas»), `ficha.png` (acciones, «✦ Hacer una pregunta», «↑ Ordenar», «⋮» de
actividad, «↗» del correo) y `bandeja.png` («Ver ficha del contacto ↗»).

## Pruebas

- `tests/glifos-a-iconos.spec.js` (nuevo; 1440 y 1280, claro y oscuro, 8/8): cinco listas, ficha y bandeja sin glifos
  pintados como icono; orden de 13px centrado con la etiqueta; «⋮» de columna de 16px; «+» de columna, filtro y vista;
  «Ordenar por» con icono; «↗» con `.ico--ext`; acciones de actividad, asistente de la barra superior (16px) y «↑
  Ordenar» de la ficha con SVG.
- Pruebas de iconos existentes en verde: `listfoot-iconos-catalogo`, `collapse-filtros-chevron` (servidor fresco,
  puerto 4672).
- Smokes: `owner-select`, `owner-avatars`, `actions-menu`, `add-column-sticky`, `team-owners`, `avatar-photo` OK.
  `smoke-activity-actions` falla igual sin estos cambios (`#rec-timeline .timeline__title` ya no existe; viene de una
  fusión anterior), no es de esta ronda.
- `npm run build` en verde.
- Suite completa en servidor fresco (puerto 4465): **412 en verde / 32 en rojo**. Todas las pruebas funcionales de
  esta ronda y de las anteriores pasan salvo las 4 preexistentes de marketing (`kpis-sticky-scroll` y
  `tira-metricas-borde`, 1440 y 1280: `.kpis--static` ya no existe; vienen de una fusión anterior). Los otros 28 rojos
  son bases visuales de `tests/pantallas.spec.js` / `contactos.spec.js`, **no regeneradas** (regla 5):
  - **Cambian por esta migración (22 bases, para revisar con el usuario y decidir su regeneración):** las listas
    `empresas-lista`, `negocios-lista`, `tareas-lista`, `tickets-lista`, y `configuracion`, `fragmentos`, `informes`,
    `segmentos` (todas a 1440 y 1280: cabeceras con el indicador de orden, «Ordenar por», «+» de columna y vista,
    menús «⋯» / «↗» del menú lateral), `plantillas` (1440) y las cinco fichas `contactos-ficha`, `empresas-ficha`,
    `negocios-ficha`, `tareas-ficha`, `tickets-ficha` (1440: «✦ Hacer una pregunta», «↑ Ordenar» de las tarjetas de
    asociación, «⋮» de las actividades, «↗» del correo).
  - **Ya estaban en rojo antes (6 bases, también afectadas ahora):** `contactos-lista` (1440 y 1280, desfasada desde
    la fusión c38845d), `marketing-correo` y `workflow-crear` (1440 y 1280, de las fusiones del 16–19-dic).
- De paso, dos pruebas funcionales que la suite anterior ya tenía en rojo por cambios de otras rondas quedaron
  corregidas en esta: `zebra-hover.spec.js` (los tonos aprobados en 59085d0: fila sin franja `--c-soft`, franja con
  hover `--c-soft-2`) y, por esta misma migración, `rueda-config-centrada.spec.js` (los botones de icono pequeños
  conservan su glifo de 15px: la regla de 16px solo aplica a los botones normales).
