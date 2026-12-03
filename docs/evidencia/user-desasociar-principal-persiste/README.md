# Evidencia — user-desasociar-principal-persiste (2-dic-2026)

Bug grave (auditoría diaria, confirmado por Kimi, aprobado por el usuario 2-dic-2026): desasociar el contacto o la
empresa principal de un registro no persistía en la base, pero la actividad «… desasociado» y el toast decían que sí.

## Rastro antes (base real, solo lectura): `rastro-antes.md`

| Registro | La base dice | La interfaz dijo |
|---|---|---|
| Negocio 85 «Instalación ventanas Cerramientos Bajío» | `deals.contact_id = 1` (sigue asociado a Ana Ruiz) | actividad 3892 «Contacto desasociado: Ana Ruiz.» (28-nov, op `remove`, target 1) |
| Contacto 55 «Alicia Prieto» | `contacts.company_id = 19` (sigue en Cristales Alba) | actividad 3276 «Empresa desasociada: Cristales Alba.» (27-nov, op `remove`, target 19) |

Causa exacta (`src/data.js`, `setField()`): `stored = INTEGER_COLS.has(col) && … ? Math.round(…) : value` dejaba pasar
`''` a una columna `bigint` (`company_id` / `contact_id` / `parent_company_id` / `parent_id`); PostgREST rechazaba el
UPDATE, `reportDbError` lo registraba en consola (con un toast de error que llegaba **después** del toast de éxito y
lo pisaba), y `afterSet()` + `logAssociation()` ya habían escrito la actividad. El otro camino (`toDb`, inserciones)
sí convertía `''` → `null` con `EMPTY_AS_NULL`.

## Qué cambió

**(a) `src/data.js` — una sola regla para lo que recibe una columna.** `dbValue(col, v)`: `''` → `null` cuando la
columna está en `EMPTY_AS_NULL` (bigint, numéricas, fechas) y redondeo en `INTEGER_COLS`; la usan `toDb()`
(inserciones) y `setField()` (UPDATE). Revisado el resto de UPDATE de `data.js`: `deleted_at` (papelera), `record_id`
de actividades (número), `queue_id` de `assignTaskQueue` (recibe un id o `null`, nunca `''`), partidas y segmentos
(texto/número ya validados): ningún otro punto manda `''` a una columna de esas.

**(b) `src/data.js` + `src/record.js` — la interfaz no afirma lo que la base rechazó.**
- `setField()` en modo Supabase guarda el valor anterior; si la base rechaza el UPDATE (columna o `extra`), **restaura el
  registro en memoria** (`bump()`), muestra el error con `reportDbError` («No se pudo guardar en la base de datos
  (actualizar deals): …», visible como toast) y devuelve `{ ok: false }`; con éxito devuelve `{ ok: true }` (en modo
  local devuelve `{ ok: true }` resuelto). Antes no devolvía nada y el valor rechazado se quedaba en memoria.
- `unlinkAssociation()` (ficha, botón «Desasociar») recoge las promesas de todas sus escrituras (también las del camino
  de asociaciones múltiples, `saveMultiAssociation(…, track)`), repinta al instante (caché optimista) y **solo cuando
  todas confirman** registra «… desasociad{o,a}» (`logAssociation`) y lanza el toast; si alguna fue rechazada, repinta
  con el registro restaurado y no escribe actividad ni toast de éxito: queda el toast de error.

**(c) Datos de la base: sin tocar.** Solo `select`. Las filas 85 y 55 siguen como estaban (incoherentes por el bug
antiguo): no se corrigen sin aprobación escrita; al volver a pulsar «Desasociar» en esas fichas, ahora la base y la
interfaz coincidirán (como demuestra el smoke en vivo con filas «SMOKE»).

Sin cambios de UI (marcado, CSS, DESIGN.md): la ficha se ve igual; solo cambia cuándo se afirma el éxito.

## Pruebas

- **Smoke en vivo nuevo** `scripts/smoke-desasociar-principal.mjs` (`SMOKE_LIVE=1`, patrón de `scripts/smoke-live.mjs`:
  usuario SMOKE desechable, filas «SMOKE …», limpieza al final; registro en `herramientas/smoke-desasociar-live.log`):
  1. crea empresa, contacto con esa empresa principal y negocio con ese contacto y esa empresa; SQL confirma las claves;
  2. ficha del contacto › «Desasociar» en la empresa → `contacts.company_id` **NULL** (SQL), **1** actividad «Empresa
     desasociada» (solo tras confirmar la base), toast «Empresa desasociada», la empresa sale de la tarjeta;
  3. ficha del negocio › «Desasociar» en el contacto → `deals.contact_id` **NULL**, la empresa sigue, 1 actividad, toast;
  4. rechazo simulado (cliente parcheado: todo UPDATE de `deals` devuelve error) al desasociar la empresa del negocio →
     `deals.company_id` intacto, **0** actividades, el registro en memoria y la tarjeta vuelven a mostrar la empresa, toast
     «No se pudo guardar en la base de datos (actualizar deals): SMOKE: rechazo simulado de PostgREST».
  **OK**; consulta de higiene de `contact_companies` 0 filas antes y después; 0 filas SMOKE restantes.
  Modo local (sin `SMOKE_LIVE`, `herramientas/smoke-desasociar-local.log`): la ficha de demo del contacto 3 en JSDOM:
  quita la empresa al instante, 1 actividad y toast tras confirmarse. **OK**. Añadido a `docs/smoke-live.md`.
- **Spec Playwright nuevo** `tests/desasociar-principal.spec.js` (demo, 1440 y 1280): «Desasociar» la empresa principal
  del contacto 3 → la tarjeta deja de listarla, toast «Empresa desasociada», entrada en la cronología, y tras recargar
  sigue fuera (a 1280 despliega la columna derecha plegada; la cronología se mira en la pestaña «Actividades»).
  **2/2 en verde** (`herramientas/spec-desasociar.log`).
- Smokes relacionados en verde (`herramientas/*.log`): `test-crm-associations` (manejadores reales de la ficha en VM,
  negocios y tickets en ambos sentidos), `smoke-ticket-deal-assoc`, `smoke-create-contact`, `smoke-create-deal`,
  `smoke-record-merge`, `smoke-task-associations`, `smoke-record`.
  `smoke-assoc-history` («timeline shows the dissociation entry») y `smoke-company-record` («assignee filter») **fallan
  igual en el commit base f43f72e sin este cambio** (`herramientas/base-smoke-*.log`; buscan `.timeline__item`, clase
  anterior a la cronología unificada): no son de esta tarea.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4401; `herramientas/suite.log`):
  **245 en verde, 9 rojos: 8 ya conocidos y 1 fantasma.**
  - `contactos.spec.js › Contactos — lista › visual` ×2 (4 px) y `bandeja` ×2 (17 px): ya conocidos.
  - `empresas-lista` ×2 (39 px) y `empresas-ficha` ×2 (3688 / 1303 px): pendientes de aprobación de
    user-empresas-frontend-design (f43f72e), con exactamente los mismos píxeles que en la suite de esa tarea.
  - `segmento-crear › visual` a 1280 (364 px de bordes de letras, dos veces seguidas): fantasma de renderizado, no de
    este cambio — pasa en el commit base sin el parche (`herramientas/segmento-crear-base.log`), **pasa en el commit
    base con el parche de esta tarea aplicado** (`…-base-patched.log`) y pasa dos veces más en el árbol principal en
    servidores frescos (`…-app-1.log`, `…-app-2.log`); esa pantalla no usa `setField` ni las asociaciones.
  - Ninguna otra pantalla cambió (sin cambios de UI).
- `npm run build` en verde.

## Hallazgos fuera del alcance (sin tocar)

- «Asociar» (`saveAssociations`, el cajón «+ Agregar») sigue registrando «… asociad{o,a}» y su toast antes de que la
  base confirme; con la conversión `''` → `null` ya no hay rechazo esperable, pero el patrón de confirmación solo se
  aplicó a «Desasociar» (lo pedido).
- Los dos smokes con selectores viejos (`smoke-assoc-history`, `smoke-company-record`) necesitan actualizarse a `.tl__item`.

## Qué falta / para decidir

1. Las filas reales incoherentes (negocio 85 `contact_id = 1`, contacto 55 `company_id = 19`) siguen así: decidir si se
   corrigen con una migración (`update … set contact_id = null where id = 85`, etc.) con aprobación escrita, o si el
   usuario vuelve a desasociarlas desde la ficha (ahora persiste).
2. Capturas base: ninguna cambia (sin cambios de UI).
