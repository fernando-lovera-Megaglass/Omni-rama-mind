# user-arquitectura-carga-servidor — Rendimiento, fase 1: Omni deja de bajar tablas enteras al navegador

**Pedido del usuario (29-dic-2026).** Omni se volvió lento tras la migración de datos reales: cada carga completa
descargaba las tablas enteras (`fetchTable` en `src/data.js`: `select('*')` paginado de 1000 en 1000) — ~39 mil
contactos, ~52 mil negocios, ~15 mil empresas — y las recorría en memoria. Fase 1, acotada y medible: arranque bajo
demanda, ficha por id con asociaciones por ids, buscador de destinatarios en el servidor y medición antes/después.
Sin tocar la base (ninguna migración), sin cambios de interfaz.

## Qué cambia

| Pieza | Antes | Después |
|---|---|---|
| `src/data.js` — arranque | En las listas se bajaba todo menos la tabla de la propia lista; en las fichas y el resto de páginas, las cinco tablas enteras (+ `contact_companies` entera). | **Páginas ligeras** (`LIGHT_PAGE`: las cuatro listas de registros y las cinco fichas, con Supabase): `contacts`, `companies`, `deals` y `tickets` arrancan **perezosas** — una consulta de una fila por tabla (`fetchLazyMeta`: id más alto para los ids nuevos y «tiene filas» para la comprobación de semilla; ya sin `count: 'exact'`) — y `contact_companies` no se descarga. `tasks` sigue completa (es pequeña y la leen recordatorios, cola de tareas y subtareas en todas las páginas). Las demás páginas conservan el arranque completo (fase 2). |
| `src/data.js` — carga por ids (nuevo) | — | `ensureRecords(tipo, ids)` (por clave primaria, en lotes de 200), `ensureRelatedFor(tipo, filas)` (lo que una página de lista necesita: enlaces y empresas de los contactos y sus negocios; contactos y negocios de las empresas; empresas y contactos de los negocios; contactos de los tickets), `ensureRecordAssociations(tipo, id)` (la ficha: el registro por id y los registros de sus tarjetas de asociación por ids o por la clave que los enlaza: `contact_id`, `company_id`, `parent_company_id`, `contact_companies`, `extra->>companyId`), `ensureContactLinks(ids)` (enlaces contacto↔empresa por `contact_id` / `company_id`), `searchRecords(tipo, texto)` (búsqueda ILIKE en el servidor para los selectores), `loadRecent(tipo)` (los 20 últimos para un selector vacío). Todo lo que llega se **mezcla en la caché** (`mergeRows`) y los módulos siguen leyendo `allContacts()`… como siempre. |
| `src/data.js` — ficha en una llamada | — | Integrado con el carril «ficha ligera» (commit a8eea7f, mismo día): en una ficha el arranque llama a `public.record_neighborhood(tipo, id)` (`supabase/record-neighborhood.sql`, aplicada en producción por ese carril) y sus filas se **mezclan** en la caché (`mergeRows`); si la función no existe o falla, la ficha se carga por ids con `ensureRecordAssociations` (antes: descarga completa). La descarga en segundo plano de las cinco tablas que traía ese carril (`loadRemainingRecords`) se retira: contradice el objetivo; lo que necesite toda una tabla la pide con `ensureAll`. |
| `src/record.js` — ficha | `findRecord` sobre la tabla entera en memoria. | `await ensureRecordAssociations(type, id)` antes de `findRecord`: con la función, solo completa los enlaces contacto↔empresa; sin ella, el registro por id (`select … eq id`) y sus asociaciones por ids. Los buscadores de la ficha (asociar, fusionar, empresa matriz) filtran la caché como antes y además piden el texto al servidor (`serverAssist`, 350 ms); el cajón «Agregar asociación» muestra los 20 últimos al abrirse (ya sin «Cargando todos los registros…»). La tarjeta «Duplicados» avisa con la base real (ver límites). |
| `src/list.js` + `src/server-list.js` — listas | La página llegaba del servidor pero las otras cuatro tablas se bajaban enteras para las columnas relacionadas. | Tras cada página, `ensureRelatedFor` trae por ids solo lo que esa página muestra y entonces se pinta. La vista previa lateral carga las asociaciones del registro por ids (antes bajaba las otras cuatro tablas). «Ver todos los elementos asociados» trae el registro de origen por id. La carga completa (tablero, exportar, duplicados, jerarquía, filtros que la base no expresa) sigue bajando la tabla — y ahora también las otras tres, que esos modos leen en memoria. `escapeLike` vive en `data.js` (re-exportado). |
| `src/recipient-autocomplete.js` — destinatarios | Recorría `allContacts()` (la tabla entera). | Con Supabase: `contacts WHERE deleted_at IS NULL AND (name ILIKE '%q%' OR email ILIKE '%q%') ORDER BY name LIMIT 8` (+ los correos ya elegidos, que se descartan), una consulta por pausa de 300 ms; misma lista flotante, mismas píldoras. **Modo demo intacto** (búsqueda en memoria, misma función). |
| `scripts/measure-carga.mjs` (nuevo) | — | Mide con datos reales (ver medición). |
| `scripts/smoke-bootstrap-failure.mjs` | Rojo desde rondas anteriores (`fetchTeamMembers`, `recordViews`… faltaban en su arnés). | El arnés replica las piezas nuevas del init; vuelve a verde y prueba el init real. |

Ninguna pantalla cambia de aspecto; no hay tokens ni componentes nuevos (`DESIGN.md` sin cambios).

## Medición con datos reales (filas y MB de JSON por pantalla)

`node scripts/measure-carga.mjs --label antes|despues` abre Omni en Chromium contra el proyecto real con un usuario
SMOKE desechable (`scripts/smoke-live.mjs`: creado y eliminado en la misma corrida), sirve la build (`vite preview`)
y cuenta cada respuesta de PostgREST (tabla, filas, bytes). **Solo lee**; no escribe ningún registro. Guarda
`medicion-<etiqueta>.json/.md` y una captura por pantalla con los datos desenfocados (son reales) y el panel de
cifras encima. Además comprueba que las tarjetas de la ficha muestran lo mismo que SQL y que no hay errores de consola.

| Pantalla | Antes | Después |
|---|---|---|
| Ficha de un contacto (con empresa y 4 negocios) | **176 peticiones · 132 578 filas · 114,20 MB** (negocios 51,4 MB, contactos 39,8 MB, empresas 18,4 MB, enlaces 3,1 MB, tickets 1,3 MB); 60 s hasta red en reposo | **49 peticiones · 456 filas · 0,16 MB** (`record_neighborhood`: 1 llamada, 7 KB, con el contacto, su empresa y sus 4 negocios; enlaces 1 fila; contactos / empresas / negocios / tickets: solo la consulta de una fila del arranque; el resto son catálogos: propiedades, pipelines, secuencias…); 5,5 s hasta red en reposo, de los que ~3 s son la propia espera de la medición |
| Buscador de destinatarios («ma» en «Para») | 0 peticiones (búsqueda en memoria sobre la tabla entera ya bajada) | **1 petición · 9 filas · 0,8 KB** → 8 sugerencias (la consulta ILIKE tarda ≈3,7 s en la base real: sin índice trigram) |
| Lista de contactos, primera página | **128 peticiones · 93 229 filas · 74,39 MB** (negocios 51,4 MB, empresas 18,4 MB, enlaces 3,1 MB, tickets 1,3 MB; contactos ya paginados: 26 filas); 43 s | **42 peticiones · 522 filas · 0,21 MB** (contactos 26, empresas 24, enlaces 25, negocios 3, tickets 1); 4,1 s |

Tarjetas de la ficha (mostradas / SQL): empresas 1 / 1, negocios 4 / 4, tickets 0 / 0. Errores de consola: 0.
Detalle por tabla, consultas y tiempos: `medicion-antes.md`, `medicion-despues.md` (+ `.json`).

Cómo se eligió la consulta de cada asociación (EXPLAIN y `pg_stat_statements`, solo lectura, vía la API de gestión):

- La base real ya tiene índices B-tree en `contact_id`, `company_id`, `parent_company_id`, `contact_companies(contact_id, company_id)` y `extra->>companyId` de tickets, e índices GIN (`jsonb_path_ops`) en `extra->assoc_*`.
- PostgREST envía la clave del camino JSON como parámetro (`"extra"->$1 @> $2`), así que los índices GIN sobre `extra->'assoc_contacts'` **no** sirven desde la API: la contención sobre `deals` recorría la tabla entera (6–8 s, el `statement_timeout`). Por eso las tablas grandes solo se consultan por sus claves indexadas; la contención queda para la tabla pequeña de tickets (≈0,25 s).
- `ILIKE '%q%'` sobre `contacts` no tiene índice (sin `pg_trgm`): recorrido secuencial de ≈4 s. Es la consulta que pidió el usuario para el buscador de destinatarios y funciona (una por pausa de 300 ms), pero la comprobación de «posibles duplicados» por ILIKE se descartó (sumaba otros 4 s y provocaba el timeout).
- Sin `count: 'exact'` en el arranque: cada recuento exacto era un recorrido de índice de ≈0,5 s por tabla y nadie lo leía (las listas reciben su total con cada página).

## Límites de la fase 1 (para la fase 2)

> Fase 2 (mismo día): búsqueda global y selectores en el servidor, páginas restantes sin arranque completo y
> duplicados reales en la ficha — `docs/evidencia/user-arquitectura-fase-2/README.md`. Los puntos 2, 3 y 4 de esta
> lista quedan resueltos allí (con un mínimo de 3 letras por los índices trigram); el 1, el 5 y el 6 siguen.

1. **Asociaciones que un negocio guarda solo en su `extra->assoc_*`** no se pueden pedir por contención desde PostgREST (ver arriba). Con `record_neighborhood` (la función del carril «ficha ligera», ya en el repositorio) la ficha las recibe completas en una llamada. En el camino de respaldo por ids (sin la función) los registros importados las llevan por los dos lados (24 195 contactos y 11 381 empresas tienen `assoc_deals` / `assoc_tickets` / `assoc_contacts` en su `extra`), así que llegan por clave primaria desde su propio lado; lo que ese respaldo no cubre es un enlace creado en Omni desde la ficha del negocio hacia un contacto / empresa, que solo se escribe en el negocio.
2. **Búsquedas ILIKE** (destinatarios, selectores de asociar / fusionar / empresa matriz): ≈4 s por consulta sobre contactos. Fase 2: índice trigram (`pg_trgm`) en `contacts(name, email)`, `companies(name, domain)`, `deals(name)`.
3. **Tarjeta «Duplicados» de la ficha** con la base real: muestra «La comprobación de duplicados de la ficha llegará con los índices de búsqueda (fase 2)…» en vez de un falso «no hay duplicados» sobre las filas cargadas.
4. **Búsqueda global de la barra superior** y los selectores de registrar actividad / crear negocio / crear ticket / tareas: siguen leyendo la caché (`ensureAll` en la búsqueda global baja las cinco tablas bajo demanda, como antes). Fase 2: la misma búsqueda en servidor de `searchRecords`.
5. **Páginas que no son listas ni fichas** (inicio de sesión, tareas, informes, segmentos, automatización, bandeja, ajustes, importación…) conservan el arranque completo. Fase 2: declarar lo que necesita cada una.
6. El compositor se vuelve a pintar cuando llegan las cuentas de correo (`emailsReady` → `reopenAfterConnect`, anterior a esta ronda) y convierte en píldora lo que haya escrito en «Para»; con la base real lenta eso puede ocurrir 1–3 s después de abrirlo. No se tocó (no es de esta ronda); se reporta.

## Cómo probarlo en el demo (puerto 4174)

El demo no tiene Supabase, así que todo sigue en memoria: lo que se comprueba es que **nada cambia**.

1. `npm run dev` en `app/` y abrir `http://localhost:4174/contacts/record/?id=1` (Ana Ruiz): ficha, tarjetas de
   asociación (Empresas, Negocios, Tickets, Tareas) y cronología iguales que antes.
2. «Correo» → teclear «ru» en «Para»: la misma lista de sugerencias (nombre + correo), píldoras, «Sin resultados», correo libre.
3. `http://localhost:4174/contacts/`: lista, columna «Empresa», vista previa lateral (▭) con sus tarjetas, «Ver todos
   los elementos asociados» desde una ficha.
4. Con la base real (`.env`): abrir una ficha y mirar la pestaña Red del navegador: ya no hay `deals?select=*…offset=0`
   ni `contacts?select=*…offset=0`; solo `…id=in.(…)`, `…contact_id=eq.…`, `contact_companies?…contact_id=in.(…)`.
   `node scripts/measure-carga.mjs --label prueba` repite la medición.

## Capturas

`antes-ficha-contacto.png`, `antes-buscador-destinatarios.png`, `antes-lista-contactos.png` y las mismas tres
`despues-*.png`: la pantalla real (texto desenfocado) con el panel de peticiones / filas / MB por tabla.

## Pruebas

- Demo (servidor fresco): `tests/correo-destinatarios.spec.js`, `tests/vista-previa-lateral.spec.js`,
  `tests/paquete-b-ficha.spec.js`, `tests/contactos.spec.js`, `tests/pantallas.spec.js` a 1440 y 1280. Antes de la
  fusión con `origin/mind` (puerto 4731): **140 en verde / 2 en rojo**, los dos de `contactos-lista`, rojos desde antes
  de esta ronda (base desfasada por la fusión c38845d). Sobre el código fusionado (puerto 4732): 136 en verde / 6 en
  rojo, de los que `empresas-ficha` funcional 1280 y `tickets-ficha` visual 1280 pasan al repetirlos (carga de la
  máquina) y `negocios-lista` visual 1440 / 1280 falla por el commit 8854cc2 del carril «vistas Mis …» (Negocios abre
  ahora en «Todos negocios» y la base sigue siendo la de «Mis negocios»), ajeno a esta ronda. Ninguna base visual se
  regeneró ni cambió.
- Smokes locales: `smoke-server-pagination`, `smoke-fetch-pages`, `smoke-pais-decoracion`, `smoke-contact-company-name`,
  `smoke-call-detail`, `smoke-gmail`, `smoke-templates`, `smoke-snippets` OK; `smoke-bootstrap-failure` vuelve a verde
  (rojo en HEAD por su arnés); `smoke-preview-panel` falla igual en HEAD limpio («pressing the same button again keeps
  the panel open»), no es de esta ronda.
- Con datos reales: `scripts/measure-carga.mjs` (tarjetas = SQL, 0 errores de consola).
- `npm run build` en verde.
