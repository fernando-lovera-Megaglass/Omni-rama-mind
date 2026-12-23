# Ficha ligera: baja solo el registro y sus asociados

**Pedido (23-dic-2026):** «haz que cargue más rápido, que baje solo lo que muestra».

## Qué cambia
- **Base de datos** (migraciones, solo lectura/índices, no tocan datos):
  - `supabase/association-indexes.sql`: 20 índices sobre las asociaciones (`company_id`, `extra->'assoc_*'`, `extra->>'companyId'`…); 2.28 MB medidos en producción.
  - `supabase/record-neighborhood.sql`: función `public.record_neighborhood(tipo, id)` → la ficha y sus asociados en una llamada. Comprueba el mismo permiso que las políticas («team access» = `is_team_member()`); `anon` y no miembros reciben error.
  - Aplicar con `scripts/aplicar_indices_asociaciones.py` (ensayo por defecto; `--produccion --aplicar`).
- **App** (`src/data.js`, `src/record.js`): en una ficha, las 5 tablas pasan a «perezosas»; se pinta con el vecindario y el resto
  se completa en segundo plano (por tandas, sin congelar la pantalla, conservando los registros ya mostrados y sus ediciones).
  Si la función no existe o falla, la ficha vuelve sola a la carga completa de antes (nunca al modo demo).
  Mientras faltan datos, lo que necesita TODOS los registros dice «Cargando todos los registros…» (estilo `muted` existente) y se
  actualiza solo al terminar: buscador «Agregar existente», búsqueda de empresa matriz, buscador de fusionar y tarjeta «Registros
  duplicados». «Se usa en N fichas» del diseñador toma el total de la base.

## Mediciones (réplica local con los datos reales de producción, 150 ms de latencia por petición)
| Ficha | Hoy (publicado) | Nuevo: se pinta | Nuevo: todo completo (segundo plano) |
|---|---|---|---|
| Contacto Ana Ruiz (64805) | 19.7 s | 2.3–5.9 s* | 11 s |
| Empresa con 1,815 negocios (20655) | 27.1 s | 2.8 s | 8 s |
| Negocio 101 | 19.6 s | 2.3 s | 7.5 s |
| Ticket 1816 | 19.5 s | 2.4 s | 7.9 s |

\* 5.9 s incluye la primera compilación del servidor de desarrollo. Bloqueo máximo de la pantalla durante la carga en segundo plano: 190 ms.
Los asociados mostrados al pintar son idénticos a los del código actual con todo descargado.

## Pruebas
- **Exactitud de la función** (`ensayo-produccion-indices-funcion.log`): 60 fichas de producción (incluidas las más pesadas) y 75 de la
  copia local con 74,713 tareas, comparadas contra las reglas de asociación de `src/record.js` sobre las tablas completas:
  **0 asociados faltantes, 0 de más**. Ficha más lenta 0.98 s (contacto con 1,521 negocios); mediana 0.08 s.
- **Permisos**: no miembro → error 42501; `anon` → sin permiso de ejecución.
- **Riesgos en la réplica**: buscador abierto al pintar («Cargando…» → 51,741 negocios); edición durante la carga se conserva tras la
  carga completa; función caída → carga completa, sin modo demo; listas y vista de panel iguales que el código actual.
- **Playwright (modo demo)**: 35 passed (fichas, listas, asociaciones, papelera). `npm run build` OK.
- `test:deal-close` y `test:import-transfer` fallan igual en `mind` (rutas de Windows, `ERR_UNSUPPORTED_ESM_URL_SCHEME`): ajeno a este cambio.
- Capturas base: no comparables en Windows (son de macOS).
