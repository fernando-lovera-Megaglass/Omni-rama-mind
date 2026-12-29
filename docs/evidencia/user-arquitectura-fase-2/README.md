# user-arquitectura-fase-2 — Rendimiento, fase 2: búsqueda global, selectores, páginas restantes y duplicados

**Pedido del usuario (29-dic-2026).** Tras la fase 1 (commit 1848e1d: listas y fichas ya no bajan tablas enteras)
«es más rápido pero le falta más velocidad». Fase 2 sobre los límites documentados en
`docs/evidencia/user-arquitectura-carga-servidor/README.md`, con los índices trigram que Kimi aplicó hoy en producción
(`contacts_search_trgm`, `companies_search_trgm`, `deals_search_trgm`, `tickets_search_trgm`). Una migración nueva,
justificada por EXPLAIN y documentada abajo (`supabase/search-records.sql`: una función de solo lectura, sin tocar datos
ni tablas); sin cambios de interfaz salvo dos avisos de texto.

## Qué cambia

| Pieza | Antes | Después |
|---|---|---|
| Búsqueda global de la barra superior (`src/shell.js`) | La primera búsqueda bajaba las cinco tablas enteras (`ensureAll`) y filtraba en memoria. | Con una tabla que no está en memoria la consulta va al servidor (`searchRecords` por tipo: nombre / correo / dominio, límite 4 contactos y 3 del resto); los resultados entran en la caché y el mismo filtro y teclado de siempre los ordena. Mínimo **3 letras** (los índices trigram necesitan tres; con una o dos la base recorre la tabla, 3–4 s): con dos letras la lista dice «Escribe 3 letras o más para buscar». En memoria (demo o página con todas las tablas) nada cambia. En el servidor no se busca por teléfono (sin índice). |
| `src/data.js` — `searchRecords` | ILIKE sin mínimo, `select *` ordenado por nombre, con filtros de PostgREST. | Dos pasos: los ids de las mejores coincidencias y después las filas por clave primaria (`ensureRecords`). Los ids los da **`public.search_records(tipo, texto, límite, exacto)`** (`supabase/search-records.sql`, nueva, aplicada en producción en esta ronda; ver «Por qué una función»); si la función no existe, los mismos filtros ILIKE de PostgREST (más lentos, mismo resultado). Mínimo `SERVER_SEARCH_MIN = 3`. |
| `supabase/search-records.sql` (nueva) + `scripts/aplicar-search-records.mjs` | — | Función `security definer` de solo lectura (misma guarda `is_team_member()` que las políticas «team access» y que `record_neighborhood`), que devuelve hasta 50 ids por nombre / correo / dominio con ILIKE sobre los índices trigram; solo `authenticated` puede ejecutarla. `--ensayo` la crea en una transacción, la prueba como miembro del equipo y hace ROLLBACK; `--aplicar` la confirma y comprueba permisos (`ensayo-produccion-search-records.log`, `aplicado-produccion-search-records.log`). Vuelta atrás: `drop function public.search_records(text, text, integer, boolean)`. |
| Selectores secundarios (`src/picker-assist.js`, nuevo) | Registrar actividad (asistentes), crear negocio, crear ticket y las asociaciones de tareas filtraban la caché entera. | `assistSearch(kind, texto, repintar)`: al teclear 3+ letras pide el texto al servidor (300 ms de pausa) y repinta con el código de cada selector cuando llegan filas; `assistOpen(kind, repintar)`: los 20 últimos registros al abrir un selector vacío. Cableado en `src/log-modal.js` (asistentes de reunión), `src/create-deal.js`, `src/create-ticket.js`, `src/task-associations.js` y los tres de la ficha (`src/record.js`, que antes tenía su propia copia). Demo intacto. |
| Buscador de destinatarios (`src/recipient-autocomplete.js`) | Consulta ILIKE desde la primera letra (3,5 s cada una). | Desde 3 letras; con una o dos, la lista muestra «Escribe 3 letras o más para buscar» (misma lista `.snipac`, mismo texto gris `.snipac__empty`). |
| Arranque de las páginas restantes (`src/data.js`, `PAGE_NEEDS`) | Toda página que no fuera lista ni ficha bajaba las cinco tablas. | Cada página declara lo que lee entero; el resto arranca perezoso y llega por ids o por búsqueda: **tareas** (nada entero: los registros que enlazan las tareas en pantalla llegan por ids, `ensureRelatedFor('tasks')` desde `src/list.js`), **automatización** (nada), **bandeja** (contactos y empresas: empareja remitentes por correo en memoria), **importación y datos** (nada: el asistente refresca la tabla que importa, `refreshTable` la marca entera), **llamadas** (contactos), **marketing** (contactos; preferencias: el contacto por id, `src/marketing-preferences.js`), **secuencias** (contactos, empresas y negocios: las estadísticas leen los negocios de los inscritos), **plantillas** (nada: los 50 últimos contactos como muestra, `src/templates.js`), fragmentos / vistas / diseño / marketplace / crear informe (nada). **Informes, segmentos y ajustes** siguen enteras: agregan sobre todas las tablas, evalúan filtros sobre todo el objeto o reescriben todos los negocios de un pipeline. |
| Tarjeta «Duplicados» de la ficha (`src/data.js` `loadLookalikes`, `src/record.js`) | Aviso «llegará con los índices de búsqueda». | Comprobación real: los registros con el mismo correo, dominio o nombre llegan con la ficha (ILIKE exacto sobre los índices trigram, ≈20 ms) y la tarjeta aplica la lógica de siempre sobre la caché. Sin aviso. |
| `src/data.js` — enlaces contacto↔empresa | — | Cuando una página baja contactos enteros bajo demanda (`ensureAll`, `refreshTable`) también completa `contact_companies` (`ensureContactLinksWhole`). |
| `scripts/measure-carga.mjs` | Fase 1. | `--phase 2` (ficha con tarjeta de duplicados frente a SQL, búsqueda global «mar», página de tareas) y `--out`. |

Avisos de texto nuevos (sin estilos nuevos): «Escribe 3 letras o más para buscar» en la búsqueda global (`.menu__note`) y
en el buscador de destinatarios (`.snipac__empty`). `DESIGN.md` sin cambios.

## Medición con datos reales

`node scripts/measure-carga.mjs --phase 2 --label antes|despues` (usuario SMOKE desechable, `vite preview`, Chromium;
solo lectura). Captura por pantalla con los datos desenfocados y el panel de cifras.

| Pantalla | Antes (1848e1d) | Después |
|---|---|---|
| Búsqueda global «mar» desde una ficha | **137 peticiones · 108 514 filas · 110,96 MB** (negocios 51,4 MB, contactos 39,8 MB, empresas 18,4 MB, tickets 1,3 MB; 86 s, con errores 500 por reintentos de página) → 14 resultados | **8 peticiones · 26 filas · 0,01 MB** (4 llamadas a `search_records`, 0,3–0,5 s cada una en paralelo, y las 13 filas por `id=in.(…)`) → los mismos 14 resultados; 2,6 s hasta red en reposo, de los que ~3 s… la propia espera de la medición cubre casi todo |
| Página de tareas | **175 peticiones · 132 583 filas · 114,20 MB**; 78 s | **38 peticiones · 454 filas · 0,15 MB** (tareas 0 filas: la tabla real está vacía; contactos / empresas / negocios / tickets: la consulta de una fila del arranque; el resto catálogos); 3,4 s |
| Ficha de un contacto | 49 peticiones · 456 filas · 0,16 MB (fase 1) | 51 peticiones · 458 filas · 0,16 MB (las dos llamadas exactas de duplicados); 4,4 s |
| Tarjeta «Duplicados» | «La comprobación de duplicados de la ficha llegará con los índices de búsqueda (fase 2)…» | «No se han detectado registros duplicados. ✓» = SQL (0 registros con el mismo correo o nombre) |

Antes de aplicar la función (solo filtros de PostgREST) la misma búsqueda global daba 8 peticiones y 26 filas pero
tardaba 10,2 s (negocios 7,7 s): la medida que justificó la migración.

Consultas y tiempos: `medicion-antes.md`, `medicion-despues.md` (+ `.json`).

### Por qué una función (lo que dijo EXPLAIN, solo lectura, vía la API de gestión)

- Como superusuario, `name ILIKE '%mar%'` usa `deals_search_trgm` (322 ms), `contacts_search_trgm` (30 ms), `companies_search_trgm` (168 ms); con dos letras (`'%ma%'`) no hay trigram y la base recorre la tabla (3,5–4,3 s): de ahí el mínimo de 3 letras.
- **Como `authenticated` (lo que ve la app) el plan es un recorrido secuencial aunque exista el índice**: bajo RLS, Postgres solo puede evaluar antes de la política los operadores «leakproof», e ILIKE (`texticlike`) no lo es (`pg_proc.proleakproof = false`). `pg_stat_statements` de la primera corrida «después»: negocios 7 396 ms con 6 939 bloques (856 de disco), empresas 1 999 ms con 3 462 bloques, contactos 115 ms con 6 744 bloques (en caché). Es el mismo motivo por el que el carril «ficha ligera» metió `->` / `@>` en `record_neighborhood`.
- Dentro de una función `security definer` el plan usa el índice: ensayo en producción (transacción + ROLLBACK) ≈300 ms por llamada contactos / empresas / negocios / tickets, ≈650–780 ms ida y vuelta por la API de gestión.
- ILIKE exacto (duplicados) sobre el trigram: 17 ms.

## Límites que quedan (fase 3)

1. Búsqueda global y selectores no buscan por teléfono en el servidor (sin índice en `phone` / `mobilephone`).
2. Bandeja, llamadas, marketing y secuencias siguen bajando contactos (y empresas / negocios) enteros porque emparejan correos o agregan en memoria; informes, segmentos y ajustes bajan todo. Son los candidatos a funciones SQL de agregación.
3. Un selector con la base real solo encuentra lo que el servidor devuelve para 3+ letras (sin acentos ignorados: ILIKE no normaliza «José» / «Jose»).
4. Carrera del compositor al llegar las cuentas (anterior a estas rondas): sigue reportada en la fase 1.

## Cómo probarlo en el demo (puerto 4174)

El demo no tiene Supabase: todo sigue en memoria y lo que se comprueba es que **nada cambia**.

1. `npm run dev` en `app/` y escribir «ru» en «Buscar en Omni» (barra superior): mismos resultados (Contacto · …,
   Empresa · …) y el enlace «Ver todos los resultados».
2. `http://localhost:4174/contacts/record/?id=1` → «Registrar» › Reunión: los asistentes se buscan igual; «Crear negocio» /
   «Crear ticket» desde la lista: los selectores de contactos / empresas igual; `http://localhost:4174/tasks/` → «Crear
   tarea» › asociaciones igual.
3. Ficha › Calidad de los datos › «Registros duplicados»: la comprobación de siempre.
4. Con la base real (`.env`): la búsqueda global con dos letras avisa «Escribe 3 letras o más»; con tres, la pestaña Red
   muestra cuatro consultas `…name.ilike.%mar%…&select=id` y las filas por `id=in.(…)`; `/tasks/` ya no muestra
   `deals?select=*…offset=0`. `node scripts/measure-carga.mjs --phase 2 --label prueba` repite la medición.

## Capturas

`antes-busqueda-global.png`, `antes-pagina-tareas.png`, `antes-ficha-contacto.png` y las tres `despues-*.png` (texto
desenfocado: datos reales; panel de peticiones / filas / MB por tabla).

## Pruebas

- Specs del demo en servidor fresco (puerto 4731): `tests/correo-destinatarios.spec.js`, `tests/vista-previa-lateral.spec.js`,
  `tests/paquete-b-ficha.spec.js`, `tests/frontend-tareas.spec.js`, `tests/contactos.spec.js`, `tests/pantallas.spec.js` a
  1440 y 1280: **145 en verde / 5 en rojo**: `contactos-lista` visual ×2 (previo, base desfasada por la fusión c38845d),
  `negocios-lista` visual ×2 (commit 8854cc2 del carril «vistas Mis …»: Negocios abre en «Todos negocios» y la base sigue
  siendo la de «Mis negocios», ajeno a esta ronda) y `tareas-ficha` funcional 1440 una vez por carga de la máquina (repetido
  solo: 4/4 en verde). Ninguna base visual se regeneró ni cambió.
- Smokes locales: `smoke-global-search` (adaptado a `isLazy` / `searchRecords`), `smoke-create-deal`, `smoke-create-ticket`,
  `smoke-task-associations`, `smoke-activity-associations`, `smoke-assoc-link`, `smoke-templates`, `smoke-snippets`,
  `smoke-server-pagination`, `smoke-fetch-pages`, `smoke-pais-decoracion`, `smoke-contact-company-name`,
  `smoke-call-detail`, `smoke-gmail`, `smoke-named-task-queues`, `smoke-bootstrap-failure` OK. Rojas también en HEAD
  limpio (ajenas): `smoke-bulk-tasks`, `smoke-meeting-attendees`, `smoke-compose`, `smoke-preview-panel`.
- Con datos reales: `scripts/measure-carga.mjs --phase 2` (tarjetas = SQL, duplicados = SQL, 0 errores de consola).
- `npm run build` en verde. Ninguna captura base regenerada.
