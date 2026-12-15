# Paquete C — listas y tablero (5 hallazgos de frontend, aprobado por el usuario el 14-dic-2026)

Tablas de las 5 listas, barra de vistas, diálogos de las listas, tablero kanban y barra superior a 1280px
(`src/list.js`, `src/app.css`), con el estilo propio de Omni (DESIGN.md). Un solo commit; prueba nueva
`tests/paquete-c-listas.spec.js` (5 pruebas × 1440 / 1280, 10/10 en verde, sin errores en consola).

Capturas `antes-light-{1440,1280}-*` y `despues-{light,dark}-{1440,1280}-*` (tema oscuro solo a 1440); medidas en
`/tmp/pc-w/medidas/{antes,despues}/*.json` durante la ronda (resumidas abajo). La barra de vistas se midió en Contactos
con sus 8 vistas abiertas (las mismas de la cuenta real: Todos los contactos, Mis contactos, Contactos sin asignar,
Creados este mes, Contactos trabajados, 50 TOP Glaziers, Glaziers Florida, Glaziers Arizona).

## Hallazgo por hallazgo

| # | Hallazgo | Antes (medido) | Después (medido) | Capturas |
|---|---|---|---|---|
| 1 | `gap-ui-topbar-asistente-envuelve-1280` | «Asistente de / Omni» en dos líneas a 1280 en todas las pantallas (`white-space: normal`; el buscador de 480px le robaba el sitio) | `white-space: nowrap` + `flex: none` en `.topbar__assistant`: una línea a 1280 y 1440 en Contactos, Tickets, Negocios e Integración de datos; es el buscador (`flex: 0 1 480px`) el que cede (456px a 1280) | `*-topbar-contacts`, `*-topbar-tickets`, `*-topbar-data` |
| 2 | `gap-ui-vistas-tabs-segunda-fila` | 8 pestañas en dos filas y «+» y «Todas las vistas» en una tercera (barra de 93px) a 1440 y 1280 | **una sola fila** (barra de 47px): 4 pestañas visibles + «Más ▾» con las 4 que no caben (Contactos trabajados, 50 TOP Glaziers, Glaziers Florida, Glaziers Arizona) + «+» + «Todas las vistas»; elegir una plegada («Contactos trabajados») la activa y queda visible; con las 3 pestañas de Negocios no aparece «Más». `fitViews()` mide al pintar, al cambiar el tamaño, cuando llega la fuente y cuando cambia el ancho de la barra (ResizeObserver) | `*-vistas-contactos`, `despues-*-vistas-mas` |
| 3 | `gap-ui-listas-tabla-desborda-defecto` | a 1440: contenedor 1302 vs tabla 1662 (Contactos), 1972 (Empresas), 1762 (Negocios), 1722 (Tickets), 1912 (Tareas); a 1280: 1142 vs las mismas (scroll invisible) | tabla = contenedor en las 5 listas a 1440 (1302 = 1302) y 1280 (1142 = 1142), sin `.is-overflowing`; las columnas se encogen en proporción (p. ej. Contactos a 1280: 187 / 187 / 133 / 147 / 160 / 113 / 123) hasta su mínimo por tipo (55 % del natural, nunca menos de 80px), con puntos suspensivos y el valor completo en `title`; al añadir 6 columnas desde «Editar columnas» vuelven los anchos naturales (primera 280) y la tabla se desplaza con las columnas fijas, cuyos desplazamientos siguen los anchos mostrados | `*-tabla-{contacts,companies,deals,tickets,tasks}` |
| 4 | `gap-ui-drawers-sin-escape` | «Editar columnas» seguía `.is-open` tras Escape (y los demás cajones igual) | Escape cierra Editar columnas, Todas las vistas, Crear vista y Filtros avanzados (y Crear…, Información de la columna, acciones): manejador en captura que primero cierra un menú o selector abierto dentro (probado con el selector de propiedad de los filtros), no toca un buscador con texto (lo vacía el navegador; `papelera.spec.js`) ni el calendario; la tabla vuelve a recibir los clics | `*-escape-columnas` |
| 5 | `gap-ui-kanban-columnas-elasticas` | Negocios: 7 columnas de 324 a 433px (2 560px en total); 3 completas a la vista | todas de **324px** (`width` / `min` / `max`; hijos con `min-width: 0`), 2 360px en total; a 1440 y 1280 se ven 3 completas y **asoma la cuarta**; el nombre largo («Proyecto en Cotización por parte del cliente») recorta con puntos suspensivos y lleva el nombre completo en `title`; plegar una etapa la deja en 52px y el resto en 324; igual en Tickets (23 columnas) | `*-tablero-deals`, `*-tablero-tickets` |

## Lo demás

- DESIGN.md actualizado: filas «Barra de vistas» (plegado «Más ▾»), «Tabla» (anchos de columna y ajuste), «Panel
  lateral» (Escape) y nuevas «Columna del tablero» y «Barra superior: Asistente de Omni».
- Bases visuales de `pantallas.spec.js` que cambian por diseño: las 5 listas (`empresas-lista`, `negocios-lista`,
  `tickets-lista`, `tareas-lista`; `contactos` en `contactos.spec.js`) a 1440 y 1280 (columnas ajustadas, barra de
  vistas en una fila) y, a 1280, cualquier pantalla con la barra superior (el asistente en una línea). No se regeneró
  ninguna (prohibido por cuenta propia).
- Suite completa en servidor fresco (puerto 4465): **365 / 402** (la prueba nueva añade 10). Las 37 rojas son todas
  bases visuales (`toHaveScreenshot`); ninguna prueba funcional falla. Por diseño de esta ronda: las 5 listas a 1440 y
  1280 (`contactos.spec.js › visual`, `empresas-lista`, `negocios-lista`, `tickets-lista`, `tareas-lista`: columnas
  ajustadas y barra de vistas en una fila) y, **solo a 1280**, las pantallas cuya única diferencia es la barra superior
  (`informes`, `configuracion`, `segmentos`, `segmento-crear`, `bandeja`, `llamadas`, `marketing-correo`, `plantillas`,
  `fragmentos`, `secuencias`, `workflows`: el diff cabe en el rectángulo x 513–713, y 8–48 = el botón «Asistente de
  Omni», antes en dos líneas). Pendientes de rondas anteriores y ya documentadas: las 5 fichas y `diseno-de-registro`
  (Paquete B), `datos` y `datos-importar` (Paquete A). Ninguna base se regeneró (prohibido por cuenta propia).
