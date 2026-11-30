# Evidencia — user-editor-tres-mejoras (30-nov-2026)

Aprobado por el usuario (30-nov-2026, tres capturas con anotaciones): en el editor de diseño del registro
(`/layout/?type=…`): 1) deshacer / rehacer con iconos de línea reales del catálogo; 2) la subcabecera «Editar diseño /
Configuración» exactamente la barra de pestañas de ficha `.rtabs`; 3) la pestaña «Actividades» fuera del editor
(contenido fijo). Más la regla general nueva de DESIGN.md §2: ningún botón fuera de la tabla o del catálogo. Fila del
editor y regla general documentadas por Kimi (se conservan y se commitean con este trabajo).

## Qué cambió

| Punto | Antes (medido, `herramientas/medidas-antes/`) | Después (`herramientas/medidas-despues/`) |
|---|---|---|
| 1 Deshacer / rehacer | `.icon-btn` de 32px con los glifos de texto «↶» «↷» (los únicos caracteres sueltos que quedaban en el editor) | **iconos de línea `undo` / `redo` nuevos en `action-icons.js`** (flecha curva hacia atrás / hacia delante, 1.8px de trazo como el resto) en los mismos `.icon-btn` de 32px, glifo de 16px / .85; DESIGN.md §3: catálogo de línea 69 → 71 |
| 2 Subcabecera | ya era `.rtabs` (52px, `--fs-xs`, `--c-head` / activa `--c-white`, separadores 1px, `--r-md`), pero el fondo de las pestañas no se recortaba a las esquinas redondeadas de la barra y la última pestaña sumaba su separador al borde de la barra (borde doble): se veía como dos cajas con borde grueso | la barra `.rtabs` de la subcabecera recorta el fondo de las pestañas (`overflow: hidden`) y la última pestaña no lleva separador (`border-right: 0`): barra de 54px con borde 1px `--c-border` y radio 8px, pestañas de 52px, 12.8px, sin sombra, sin bordes extra; activa blanca / inactiva `--c-head`; sin ningún estilo propio más |
| 3 Pestaña «Actividades» | aparecía en la barra de la página en edición (4 pestañas, con su chevron) y en «Reordenar pestañas»; su contenido es fijo (la línea de tiempo) | **no se muestra ni se reordena en el editor** (`editableTabs()`: todas menos `activity`); la vista guardada conserva la pestaña en su sitio (reordenar respeta su posición) y la ficha real la sigue mostrando |
| Regla general | 2 glifos de texto en botones | 0 glifos en botones; todas las alturas del editor son 40 / 32 / 26 (botones) o 52 (pestañas) |

Nada cambió en la ficha ni en el guardado de vistas: `layout.tabs` sigue completo (overview, description, activity,
advanced) en `user_settings` / `record_views`; el editor solo filtra lo que pinta.

## Capturas (1440 y 1280)

`antes-/despues-barra-superior-<ancho>.png` (deshacer / rehacer), `antes-/despues-subcabecera-<ancho>.png`,
`antes-/despues-barra-pestanas-<ancho>.png` (sin «Actividades» después) y `antes-/despues-editor-<ancho>.png` (ventana).
Sin texto encimado ni cortado a 1440 ni a 1280.

## Pruebas

- `tests/editor-tres-mejoras.spec.js` (nuevo, 3 × 2 anchos = 6): deshacer / rehacer son `.icon-btn` de 32px con un
  `svg` de 16px y trazo 1.8px, sin texto; ningún carácter suelto en botones; todas las alturas en 40 / 32 / 26 / 52;
  deshacer y rehacer siguen funcionando; la subcabecera mide como el componente (barra 54px, borde 1px `--c-border`,
  radio 8px, sin sombra; pestañas 52px, 12.8px, separador solo entre ellas, activa blanca / inactiva `--c-head`, y al
  cambiar se invierte); la barra de pestañas no lista «Actividades» ni la ofrece en reordenar, el cambio de pestaña
  funciona, y al guardar la vista conserva las cuatro pestañas (la ficha sigue mostrando «Actividades»). **6 / 6 en
  verde.**
- Ajustadas: `editor-tabs-barra-completa` (tres pestañas editables en vez de cuatro) y `editor-registro-diseno` (ya
  sin excepción para «↶» «↷»); con `editor-columnas-espejo` y `vistas-registro-por-equipo`: **18 / 18 en verde**.
- Suite oficial completa (todos los specs permanentes, 218 pruebas a 1440 y 1280, en un servidor de desarrollo recién
  arrancado en el puerto 4321, con otra sesión corriendo pruebas a la vez): **211 en verde, 7 en rojo**, todos
  visuales y ninguno de esta tarea:
  - `diseno-de-registro` ×2 (1 525 / 1 035 px): cambia por diseño con esta tarea; captura base sin regenerar.
  - Bandeja ×2 (17 px): pendiente de aprobación desde la tarea del selector de propietario.
  - `contactos-lista`, `empresas-ficha` y `negocios-ficha` a 1440 (569–809 px de bordes de glifos): ruido de la
    corrida concurrente; **repetidas solas pasan 8 / 8** (visual + funcional).
  Una corrida anterior en un servidor que llevaba horas con recargas en caliente dio además `tickets-ficha` 1280
  (362 px de bordes de glifos por toda la página, `herramientas/tickets-ficha-1280-diff-rasterizado.png`): la misma
  prueba pasa en una copia limpia de HEAD, en HEAD + estos cambios y en el árbol de trabajo con un servidor nuevo, así
  que no es de esta tarea (el editor no toca la ficha). Las 86 pruebas funcionales (cada botón y enlace responde, sin
  errores en consola) pasan, el editor incluido; ninguna otra captura base cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. **Captura base `diseno-de-registro`** (1440 y 1280): cambia por diseño (iconos, subcabecera limpia, tres pestañas)
   y **no se regeneró**; sigue pendiente de aprobación desde las tareas anteriores del editor.
2. Con tres pestañas, a 1280 ya caben todas en la barra de la página en edición: «Más» solo aparece si se añaden más.
3. Los cambios sin commit de Kimi (`DESIGN.md`: regla general de §2 y fila del editor; `scripts/build-queue.json`: la
   tarea) se conservaron y van en el commit, junto con el alta de `undo` / `redo` en el catálogo de §3.
