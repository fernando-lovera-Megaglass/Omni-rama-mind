# Evidencia — user-filtro-pipeline-real (4-dic-2026)

Reporte del usuario con capturas (4-dic-2026): en Negocios, «Todos los filtros» › Pipeline «es cualquiera de» ofrecía
solo «Pipeline de ventas» y «Pipeline de renovaciones» (inexistentes) y el filtro devolvía 0 negocios, mientras el
desplegable «Todos los pipelines» sí mostraba los reales. Causa raíz (confirmada por Kimi y medida aquí): el catálogo
(`src/properties.js`) declaraba esas opciones estáticas, `ownValueOptionsOf` (`filter-editor.js`) y `ownValueOptions`
(`list.js`) las devolvían para cualquier `enum` con opciones, y `assocValueOptions` (`assoc-filters.js`) no tenía rama
dinámica para `pipeline` (sí para etapas, prioridades y estados).

## Qué cambió

- **(a) `src/assoc-filters.js`** — `assocValueOptions(kind, 'pipeline')` devuelve `dealPipelineDefs().map(p => [p.name,
  p.name])` para negocios y `ticketPipelineDefs()…` para tickets (importadas de `data.js`, como `allDealStages` /
  `allTicketStatuses`): la semilla real (`REAL_DEAL_PIPELINES` / `REAL_TICKET_PIPELINES`) más los pipelines creados por
  el usuario en Ajustes. Vale también para los filtros por registro asociado (p. ej. en Contactos: «Negocio asociado ›
  Pipeline»).
- **(b) `src/filter-editor.js`** — `ownValueOptionsOf`: la clave `pipeline` nunca usa las opciones estáticas del catálogo
  y cae en `assocValueOptions`. La misma guarda en `ownValueOptions` de `src/list.js` (la lista pasa su propio resolutor
  al editor, que tenía prioridad): cubre las listas y el editor de segmentos.
- **(c) Barrido** (sin cambios necesarios): el editor de celda de la columna Pipeline y «Editar» masivo de `/deals/` y
  `/tickets/` toman las opciones de `cfg.editors.pipeline` (`dealPipelines()` / `ticketPipelines()`, reales); la ficha de
  negocio muestra Pipeline como solo lectura y la de ticket usa `ticketPipelines()`; los paneles «Crear negocio» /
  «Crear ticket» ya usaban `dealPipelineDefs` / `ticketPipelines`. El smoke y el spec lo comprueban (editor de celda y
  edición masiva con los 8 / 4 nombres reales).
- **(d) `src/properties.js`** — negocios: `['pipeline', 'Pipeline', 'enum']` sin las opciones falsas; tickets:
  `['pipeline', 'Pipeline', 'enum']` sin la lista fija (coincidía con la semilla pero no seguía a pipelines nuevos). El
  kind `enum` se conserva (icono de lista en el selector, operadores «es cualquiera de»). Ningún otro consumidor
  dependía de esas opciones (la validación de valores no comprueba opciones de enum; el «Ver información de la
  columna» deja de listar opciones para Pipeline).
- El selector de propiedad `.psel` (a7ffaa0) no se tocó: solo cambian las casillas de valor que siguen a la propiedad.

## Antes / después (modo demo, 1440 y 1280; `herramientas/medidas-*/<objeto>-<ancho>.json`)

| | Antes | Después |
|---|---|---|
| Negocios › casillas de Pipeline «es cualquiera de» (`*-filtros-deals-*.png`, zoom) | «Pipeline de ventas», «Pipeline de renovaciones» | **FUERZA DE VENTAS, SACA SUMINISTRO, SACA Instalaciones, Proyectos Nacionales Desarrolladores, Ventas Extranjero, JFC Cargo Destino, Acristala obras, Acristala Proyectos** = el desplegable «Todos los pipelines» |
| Negocios › filtro aplicado (`*-filtro-aplicado-deals-*.png`) | «Pipeline de ventas» → **0 negocios**, estado vacío | FUERZA DE VENTAS → **6 negocios**, las 6 filas con ese pipeline = **6** del desplegable (vista «Mis negocios», 30 en total) |
| Tickets › casillas (`*-filtros-tickets-*.png`) | lista fija coincidente con la semilla | las 4 reales del desplegable (dinámicas) |
| Tickets › filtro aplicado (`*-filtro-aplicado-tickets-*.png`) | Cotizaciones Proyectos → 36 tickets | Cotizaciones Proyectos → **36 tickets** = 36 del desplegable |

Sin cambios de UI ni de DESIGN.md; sin texto encimado ni cortado a 1440 ni a 1280.

## Pruebas

- **Smoke nuevo** `scripts/smoke-filtro-pipeline-real.mjs` (JSDOM; `herramientas/smokes/smoke-filtro-pipeline-real.log`):
  (1) `assocValueOptions` y `ownValueOptionsOf` de negocios y tickets = `dealPipelineDefs` / `ticketPipelineDefs`
  (8 y 4 reales, sin los falsos), catálogo `enum` sin opciones estáticas; (2) lista de negocios: casillas = pipelines
  reales, filtro FUERZA DE VENTAS = 6 = desplegable, filas solo de ese pipeline, editor de celda y «Editar» masivo con
  los 8 nombres, y un pipeline creado con `saveDealPipelines` aparece en las opciones sin recargar; (3) lista de tickets:
  casillas reales y filtro Cotizaciones Proyectos = 36 = desplegable. **OK.**
- **Spec Playwright nuevo** `tests/filtro-pipeline-real.spec.js` (demo, 1440 y 1280, negocios y tickets): el
  desplegable lista el pipeline buscado y no «Pipeline de ventas»; las casillas del filtro son exactamente los
  pipelines del desplegable; aplicar uno da el mismo conteo que el desplegable y todas las filas lo llevan; «Editar»
  masivo ofrece los mismos nombres. **4/4 en verde**; con `selector-propiedad-filtros`, `radio-crear-vista` y
  `filtro-pais-decoracion` en el mismo servidor fresco: 22/22 (`herramientas/specs.log`).
- Smokes relacionados en verde (`herramientas/smokes/`): all-filters, adv-filters, pipelines, ticket-pipelines,
  ticket-real-pipelines, deals, deals-board, create-deal, create-ticket, custom-props, deal-props, bulk, col-menu,
  segments, segment-events, hubspot-properties, record-create (17/17).
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4455; `herramientas/suite.log`):
  **262 en verde, 12 rojos: 6 ya conocidos y 6 fantasma.**
  - `contactos.spec.js › Contactos — lista › visual` ×2 (4 px) y `bandeja` ×2 (17 px): ya conocidos; `datos-importar` ×2
    (4874 px): pendiente de aprobación de user-radio-crear-vista, mismos píxeles que en esa tarea.
  - `contactos-ficha` ×2, `empresas-lista` ×2, `tareas-ficha` a 1440 e `inicio-sesion` a 1280 (371–1018 px de bordes de
    letras): fantasmas de renderizado de esa corrida — ninguna de esas pantallas ofrece pipelines, y repetidas solas en
    otro servidor fresco pasan las 8 pruebas visuales y funcionales (`herramientas/rerun.log`, 16/16).
  - Las listas de negocios y tickets (las que cambian de opciones) siguen en verde: el cajón de filtros no está abierto
    en ninguna captura base. Ninguna otra pantalla cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. Capturas base: ninguna cambia (el cajón de filtros no está en ninguna base); siguen pendientes de aprobación las de
   tareas anteriores (contactos-lista, datos-importar y Bandeja).
2. Smokes antiguos que crean negocios de demo con `pipeline: 'Pipeline de ventas'` como dato (assoc-link, next-activity,
   sequence-exclusion, record-merge): siguen en verde porque es solo un valor guardado, no una opción del catálogo; si
   se quiere, pueden pasar a un pipeline real en una tarea aparte.
