# user-quitar-mas-y-punto-rojo — sin «+» en la barra de vistas y sin punto rojo en «Bandeja de entrada»

**Pedido del usuario (21-dic-2026, con captura de producción).** Quitar dos elementos: el botón «+» al final de las
pestañas de vistas de las listas y el badge rojo de no leídos junto a «Bandeja de entrada» en el menú lateral.

## Qué cambia

| # | Elemento | Antes | Después |
|---|---|---|---|
| 1 | «+» de la barra de vistas (`.views__add--icon`, `src/list.js`) | al final de las pestañas, abría el selector de vistas (buscador, «Crear nueva vista», lista de vistas para abrir) | **no existe** en las cinco listas (contactos, empresas, negocios, tickets, tareas). Las vistas se crean desde «Todas las vistas» (botón «Crear vista») o desde el engrane («Guardar como nueva vista»); el selector y su buscador se eliminan del código |
| 1b | «+» de la barra de vistas de Llamadas (`src/calls.js`, el mismo componente) | abría «Crear vista» con los filtros actuales | **no existe**; una vista nueva nace con «Duplicar» desde el menú de la vista activa y se ajusta con «Guardar cambios» (documentado en DESIGN.md) |
| — | «+» de la cabecera de la tabla (añadir columna) | — | **no cambia** |
| 2 | Badge rojo de no leídos (`.sidenav__badge` en «Bandeja de entrada» del submenú de CRM y `.sidenav__railbadge` en el icono de CRM del riel) | «3» en rojo, en claro y oscuro | **no existe**: se quitan los dos elementos, la función `setNavBadge` que los alimentaba desde `page.js` e `inbox.js` y sus reglas CSS. La bandeja conserva sus no leídos (puntos y negritas de su lista) |

- `DESIGN.md`: filas «Barra de vistas» (§2) y «Barra lateral» (§2) con la regla y la nota «pedido del usuario 21-dic-2026».

## Medido (modo demo; claro a 1440 y 1280, oscuro a 1440)

| Pantalla | «+» de la barra, antes → después | Badge en «Bandeja de entrada», antes → después | Badge en el riel de CRM, antes → después |
|---|---|---|---|
| Contactos, Empresas, Negocios, Tickets, Tareas | existe y visible → **no existe** | «3» visible → **no existe** | «3» visible → **no existe** |
| Llamadas | existe y visible → **no existe** | ídem | ídem |
| Menú lateral (riel y submenú de CRM desplegado) | — | «3» → **no existe** | «3» → **no existe** |

La barra de vistas sigue en una sola fila con «Todas las vistas» en la misma línea base (44px + borde).

## Capturas

`antes-light-{1440,1280}-…` / `antes-dark-1440-…` → `despues-…`: `<lista>-barra-vistas.png` (las cinco listas),
`calls-barra-vistas.png`, `menu-lateral-riel.png` (riel contraído, badge del icono de CRM) y
`menu-lateral-abierto.png` (submenú de CRM desplegado con «Bandeja de entrada»).

## Pruebas

- `tests/quitar-mas-y-punto-rojo.spec.js` (nuevo; 1440 y 1280, claro y oscuro, 8/8): las cinco listas y Llamadas sin
  «+» en la barra (ni botón ni envoltorio), «Todas las vistas» visible, el «+» de columna sigue, una sola fila; crear
  vista desde el engrane abre el diálogo y «Todas las vistas» ofrece «Crear vista»; en Llamadas sigue «Duplicar»;
  menú lateral sin ningún badge (ni en la entrada ni en el riel), con la bandeja conservando sus no leídos.
- `tests/paquete-c-listas.spec.js` adaptado (la fila única se mide sin el «+»; el diálogo de vista se abre desde el
  engrane). 10/10 en servidor fresco (puerto 4672).
- Smokes adaptados y en verde: `smoke-calls-views` (crea la vista con «Duplicar» + filtros + «Guardar cambios»),
  `smoke-inbox` (sin badge en el menú lateral; el contador vive en la bandeja), `smoke-add-column-sticky`,
  `smoke-owner-avatars`, `smoke-actions-menu`.
- `npm run build` en verde.
- Suite completa en servidor fresco (puerto 4465): **446 en verde / 6 en rojo**, los mismos 6 de antes de esta ronda:
  las 4 funcionales de marketing (`kpis-sticky-scroll` y `tira-metricas-borde`, 1440 y 1280: `.kpis--static` ya no
  existe, de una fusión anterior) y la base visual `contactos-lista` (1440 y 1280), ya desfasada desde la fusión
  c38845d. **Ninguna base visual nueva cruza el umbral**: las bases de las listas y de las demás pantallas con menú
  lateral todavía muestran el «+» de la barra y el badge «3» del riel (regeneradas el 19-dic), pero los píxeles que
  cambian por esta ronda (un icono de 16px y un círculo de 16px) quedan por debajo de la tolerancia de 1000 píxeles
  de `tests/pantallas.spec.js`, así que esas bases siguen en verde sin regenerar. La de `contactos-lista` (que ya
  estaba en rojo) crece de 831 a 1192 / 2804 píxeles por incluir ahora también el «+» y el badge. Para que las bases
  reflejen la pantalla actual conviene regenerarlas tras la aprobación del usuario: las cinco listas y cualquier
  pantalla con el riel de CRM (el badge) y, en particular, `contactos-lista`.
