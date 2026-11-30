# Evidencia — user-listfoot-iconos-catalogo (30-nov-2026)

Aprobado por el usuario (30-nov-2026, captura del pie de Contactos): el pie de TODAS las listas (`.listfoot__right`
de Contactos, Empresas, Negocios, Tickets y Tareas) usaba cuatro glifos de texto fuera de DESIGN.md. Regla: todo
botón sale de la tabla de DESIGN.md o del catálogo de iconos (`action-icons.js`), sin glifos de texto.

## Qué cambió

| Botón (`data-action`) | Antes (medido, `herramientas/medidas-antes/`) | Después (`herramientas/medidas-despues/`) |
|---|---|---|
| Actualizar (`refresh`) | `.icon-btn--round` 40 × 40 con el carácter «↻» | `.icon-btn--round.icon-btn--ico` con el icono de línea **`refresh`** (nuevo en el catálogo: flecha circular), 16 × 16 centrado (0 / 0) |
| Exportar (`export`) | `.pill` 112 × 40 con «⇪ Exportar» | `.pill` con el icono **`export`** (nuevo: bandeja con flecha hacia arriba) de 15 × 15 + texto «Exportar», 117 × 40 |
| Deshacer cambio de columnas (`undo-layout`) | `.pill` del `.pillgroup` con «↶», deshabilitado | el icono **`undo`** del catálogo, 15 × 15 centrado, sigue deshabilitado hasta que haya un cambio |
| Clonar vista (`view-clone`) | `.pill` del `.pillgroup` con «⧉» | el icono **`copy`** del catálogo, 15 × 15 centrado |

- `src/action-icons.js`: `refresh` y `export` nuevos, 24 × 24 con trazo 1.8px como el resto del catálogo.
- `src/list.js`: solo el marcado de los cuatro botones; `data-action`, `aria-label`, `title`, `disabled` y el grupo
  segmentado `.pillgroup` quedan igual (lo comprueba la prueba).
- `src/app.css`: una regla, `.listfoot__right .pill svg` a 15px (el botón redondo ya lleva su glifo de 16px por la
  regla de componente del 30-nov). Sin valores fuera de la tabla (15 / 16 son los tamaños de glifo documentados).
- `DESIGN.md`: fila nueva **«Pie de lista»** en §2 y los dos iconos en el catálogo de §3 (Línea: 71 → 73).

Capturas (1440 y 1280): `antes-/despues-pie-contacts-<ancho>.png` (el pie entero), `…-pie-contacts-zoom-…` (los
cuatro botones, recorte a escala del dispositivo), `…-lista-contacts-…` (la lista entera) y lo mismo de Empresas
(`…-pie-companies-…`, `…-pie-companies-zoom-…`). Sin texto encimado ni cortado.

## Hallazgos fuera del alcance (no se cambiaron)

Otros caracteres usados como icono en la cabecera de las listas, para una tarea aparte:
- «⋮» del botón «Más opciones» del tablero de Negocios (`list.js` L409, `.icon-btn--round`).
- «︿» del botón «Mostrar u ocultar filtros» (`list.js` L479, `#collapse-btn`).
- «+» de «Añadir filtro» (`list.js` L498, `.icon-btn--sm`) y de «+ Crear tareas» en la barra masiva (L514).
- «⋯» de «Más opciones» de la cabecera de las fichas (`record.js` L929) y de los menús de Ajustes.

## Pruebas

- `tests/listfoot-iconos-catalogo.spec.js` (nuevo, 5 listas × 2 anchos = 10): los cuatro botones en su orden, todos con
  un `svg` del catálogo (trazo 1.8) y sin glifo de texto; Actualizar 40 × 40 con glifo de 16 centrado; Exportar 40px
  con icono de 15 y texto; deshacer columnas deshabilitado y Clonar vista habilitado, ambos con icono de 15 centrado;
  atributos `aria-label` y `title` conservados; Actualizar repinta y Clonar vista abre su panel. **10 / 10 en verde.**
- Suite oficial completa (todos los specs permanentes, a 1440 y 1280, en un servidor fresco en el puerto 4351;
  registro en `herramientas/suite.log`): **227 en verde, 17 rojos, todos ya conocidos o fantasma**:
  - `contactos.spec.js › Contactos — lista › visual` ×2 y las cinco fichas (`contactos-`, `empresas-`, `negocios-`,
    `tickets-`, `tareas-ficha`) ×2: capturas base pendientes de aprobación desde la tarea de glifos 15 / 16px del
    30-nov (`user-rueda-config-centrada`); la de Contactos incluye además el pie nuevo de esta tarea.
  - `diseno-de-registro` ×2 y `bandeja` ×2: pendientes de aprobación de tareas anteriores (ya conocidas).
  - `workflows › visual` a 1280: 532 píxeles (0.01) de bordes de letras, sin relación con el pie de lista (esa pantalla
    no tiene `.listfoot`); al repetirla sola en otro servidor fresco pasa (`herramientas/workflows-rerun.log`): fantasma.
  - Las capturas base de `empresas-`, `negocios-`, `tickets-` y `tareas-lista` de `pantallas.spec.js` siguen en verde
    (recortan por encima del pie); el pie nuevo solo entra en la base de `contactos.spec.js`.
  - Ninguna otra pantalla cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. Capturas base de las cinco listas (`contactos-lista`, `empresas-lista`, `negocios-lista`, `tickets-lista`,
   `tareas-lista`, 1440 y 1280): el pie cambia por diseño (iconos en lugar de glifos) y **no se regeneraron**; al
   aprobarse, regenerarlas junto con las pendientes.
2. Los hallazgos de arriba (otros glifos de texto en cabeceras y menús) esperan su propia tarea.
