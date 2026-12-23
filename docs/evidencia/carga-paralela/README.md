# Carga inicial en paralelo y con reintentos

**Problema (23-dic-2026):** con los datos de HubSpot (39 mil contactos, 51 mil negocios), cada pantalla descarga
~150 páginas de 1000 filas, una tras otra. Si UNA consulta agota el tiempo (error 57014, límite de 8 s de la API),
Omni cae al modo demo: listas en 0 y la ficha dice «Registro no encontrado».
supabase-js ya reintenta cortes de red y 503/520, pero NO el 500 por tiempo agotado.

**Cambio:** `src/fetch-pages.js` — primera página con el total, el resto 6 a la vez, mismo orden;
cada página que falla se reintenta 2 veces. Lo usan `fetchTable`, `contact_companies` y actividades en `src/data.js`.
Sin cambios de interfaz.

**Reproducción local** (réplica de PostgREST con los datos reales de producción, ficha de Ana Ruiz, id 64805):

| Escenario | Código viejo (`mind`) | Código nuevo |
|---|---|---|
| Sin fallas, 0 ms de latencia | — | 22 s, abre |
| Sin fallas, 400 ms por petición | 45 s, abre | 31 s, abre |
| 1 de cada 40 peticiones con 500/57014 | **6 s, «Registro no encontrado» (modo demo)** | 24 s, abre |

Capturas: `antes-ficha-con-timeout.png`, `despues-ficha-con-timeout.png`.

**Pruebas:** `node scripts/smoke-fetch-pages.mjs` (13 casos), `node scripts/smoke-fetch-pages-supabase.mjs`
(supabase-js real, 51,741 filas), `npm run build` OK. Capturas base de Playwright: no comparables en Windows
(son de macOS); el cambio no toca la interfaz y en modo demo esta ruta no se usa.
