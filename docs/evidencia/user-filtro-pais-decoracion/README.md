# Evidencia — user-filtro-pais-decoracion (30-nov-2026)

Bug reportado por el usuario con captura (30-nov-2026): una vista personalizada con el filtro País = MEXICO seguía
mostrando contactos de USA. Diagnóstico de Kimi (seguido tal cual) y comprobación propia con SQL de solo lectura
(`scripts/mgmt-sql.mjs`, sin ningún UPDATE): **423 contactos activos, 0 con `extra->>'pais'`**. La columna «País»
entera eran valores inventados por `augment()` (reparte USA/MEXICO por hash del id a todo registro sin valor), porque
«País» viene del catálogo HubSpot (`HUBSPOT_CUSTOM_METADATA.contacts`) y no es `custom` ni `REAL_ONLY`.

## Qué cambió

**(a) `src/data.js` — las propiedades HubSpot no se decoran.** `augment()` salta ahora también las propiedades con
`p.hubspot` (la misma exclusión que `p.custom`), e `isDecorated()` devuelve `false` para ellas. Son las 42 propiedades
HubSpot de contactos (entre ellas «País») y las 3 de tickets: quedan vacías («—») hasta que la migración traiga los
datos reales; un valor real se conserva y nunca cuenta como decorado. El resto del catálogo sigue con sus muestras de
demo (p. ej. `hs_email_domain`).

**(b) `src/list.js` — el respaldo en memoria aplica las mismas condiciones.** Revisado el camino `exact:false`:
cuando la consulta devuelve `exact:false`, `ensureFull()` descarga la tabla y la lista sigue en memoria (ahí sí se
aplicaban los filtros avanzados), pero mientras llega esa carga —y si no es posible (error, o tipo que no es
«perezoso»)— la página que ya estaba en pantalla se mostraba **entera con el filtro activo** (la «lista mezclada» de
la captura del usuario). Ahora `remote.fallback` marca ese estado y `filtered()` pasa las filas en pantalla por el
mismo embudo en memoria (vista, filtros rápidos, condiciones avanzadas, búsqueda y orden); el total y la paginación
salen de esa lista, y con 0 filas aparece el estado vacío «No hay contactos que coincidan con los filtros». El camino
exacto no cambia: País = MEXICO viaja como `in(extra->>pais)` y con todo nulo da 0 registros.

**(c) Datos de la base: sin tocar.** Solo consultas `select count(...)`.

Sin cambios de UI: ni estilos ni marcado nuevos (el estado vacío es el existente, `src/empty-state.js`); DESIGN.md
no cambia.

## Antes / después (modo demo, 1440 y 1280; `herramientas/medidas-*/contacts-<ancho>.json`)

| | Antes | Después |
|---|---|---|
| Columna «País» en «Todos los contactos» (`*-columna-pais-*.png`, zoom `*-columna-pais-zoom-*.png`) | 25/25 filas con USA o MEXICO inventados (420 contactos) | 25/25 filas vacías («—»); 420 contactos |
| Filtro avanzado País = MEXICO (`*-filtro-mexico-*.png`) | 210 «contactos» con MEXICO inventado (el filtro filtra datos falsos) | **0 contactos** y estado vacío «No hay contactos que coincidan con los filtros», píldora «Filtros avanzados 1» activa |

En demo el filtro «funcionaba» sobre datos inventados; la lista mezclada que vio el usuario es del modo servidor
(base real) y se reproduce en el smoke con un cliente falso (abajo, parte 3). Sin texto encimado ni cortado a 1440 ni
a 1280 (a 1280×800 el estado vacío ocupa hasta el borde inferior con el botón «Crear contacto» entero).

## Pruebas

- **Smoke nuevo** `scripts/smoke-pais-decoracion.mjs` (jsdom, `node scripts/smoke-pais-decoracion.mjs`; registro en
  `herramientas/smoke-despues.log`, y el fallo reproducido antes del arreglo en `herramientas/smoke-antes.log`):
  1. catálogo: «País» es hubspot, enum, `custom:false`; `rowFromDb()` no decora ninguna de las 42 propiedades hubspot de
     contactos ni las 3 de tickets; un `pais` real se conserva y no es «decorado»; `hs_email_domain` sigue con muestra;
     en demo ningún contacto trae `pais`.
  2. modo servidor con cliente falso (423 contactos, `pais` nulo): columna «País» vacía; País = MEXICO viaja como
     `in(extra->>pais)` → 0 contactos, estado vacío, píldora de filtros activa; con tres valores reales MEXICO y uno USA el
     filtro devuelve exactamente esos registros con su valor.
  3. respaldo en memoria (dos grupos O, que la base no expresa): sin consulta nueva, la página en pantalla se filtra con
     las mismas condiciones → {5, 12, 20}; con la base sin valores → 0 contactos y estado vacío con el filtro activo.
  **OK.**
- **Spec Playwright nuevo** `tests/filtro-pais-decoracion.spec.js` (demo, 1440 y 1280): columna «País» sin USA/MEXICO,
  filtro País = MEXICO desde el panel «Todos los filtros» → 0 filas, «0 contactos», estado vacío entero bajo la cabecera,
  sin errores en consola; «Borrar todo» devuelve la lista. **2/2 en verde.**
- Smokes relacionados en verde: `smoke-server-pagination`, `smoke-adv-filters`, `smoke-hubspot-properties`,
  `smoke-dedupe`, `smoke-record-merge`.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4371; `herramientas/suite.log`):
  **229 en verde, 17 rojos, todos ya conocidos o fantasma, con exactamente los mismos píxeles de diferencia que en la
  ejecución anterior a esta tarea** (`herramientas/suite.log` frente a la suite de user-listfoot-iconos-catalogo):
  - `contactos.spec.js › Contactos — lista › visual` ×2 (4 px) y las cinco fichas (`contactos-`, `empresas-`,
    `negocios-`, `tickets-`, `tareas-ficha`) ×2: capturas base pendientes de aprobación desde la tarea de glifos 15/16px
    del 30-nov; idénticos píxeles antes y después de este cambio, así que ninguna ficha muestra valores HubSpot
    decorados en su captura (la tarjeta «Acerca de» del ticket lista `municipio`, que ahora va vacío, pero no entra en la
    captura base).
  - `diseno-de-registro` ×2 y `bandeja` ×2: pendientes de aprobación de tareas anteriores (ya conocidas).
  - `workflow-crear › visual` a 1440: 238 píxeles de bordes de letras; esa pantalla no usa listas ni propiedades; al
    repetirla sola en otro servidor fresco pasa (`herramientas/workflow-crear-rerun.log`): fantasma.
  - Las cinco listas (`*-lista` de `pantallas.spec.js`) siguen en verde: ninguna captura base incluye la columna «País».
  - Ninguna otra pantalla cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. Los valores reales de «País» (y del resto de propiedades HubSpot) llegarán con la migración HubSpot; hasta entonces
   la columna va vacía por diseño.
2. Capturas base: esta tarea no cambia ninguna (no se regeneró nada); siguen pendientes de aprobación las de tareas
   anteriores (contactos-lista, las cinco fichas, diseño de registro y Bandeja).
3. Cualquier otra pantalla que muestre propiedades HubSpot de contactos o tickets (fichas, vista previa, «Todas las
   propiedades») las verá vacías hasta la migración; es el comportamiento pedido («son propiedades reales importadas de
   la cuenta, no de demo»).
