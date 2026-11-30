# Evidencia — user-editor-actividades-fija (30-nov-2026)

Aclaración del usuario (30-nov-2026, con captura del editor de HubSpot): en `user-editor-tres-mejoras` se quitó la
pestaña «Actividades» del editor por una mala interpretación; el usuario quiere lo contrario: **«Actividades» siempre
está en el editor como pestaña FIJA** (viene por defecto en el sistema): presente, no eliminable, contenido fijo (la
línea de tiempo estándar), reordenable, con su chevron y el estirado de la barra como el resto. Regla documentada por
Kimi en la fila «Editor de diseño del registro» de DESIGN.md §2 (se conserva y se commitea con este trabajo). En la
ficha real nada cambia.

## Qué cambió (`src/layout.js`; sin cambios de CSS ni de DESIGN.md propios)

| Antes (medido, `herramientas/medidas-antes/`) | Después (`herramientas/medidas-despues/`) |
|---|---|
| La barra de la página en edición listaba 3 pestañas (overview, description, advanced) y «Reordenar pestañas» ofrecía 3: `editableTabs()` filtraba `activity` | Se quita el filtro: la barra y «Reordenar» listan las **4** pestañas (overview, description, **activity**, advanced) |
| — | **Normalización al cargar la vista**: si la vista guardada no trae `activity`, se inserta en su sitio por defecto (tercera) como fija; si la trae sin la marca `fixed`, se la pone. Se hace antes de medir «Sin guardar», así que abrir la vista no la deja como cambiada |
| — | Menú ▾ de «Actividades»: solo «Cambiar nombre» (es `fixed`, igual que Descripción e Información avanzada; `remove-tab` sigue protegido en el manejador) |
| — | Al entrar en la pestaña: el aviso de contenido fijo que ya tenían las fijas: «La pestaña Actividades tiene contenido fijo (la cronología de actividades). Solo puedes cambiarle el nombre.» |
| Reordenar conservaba la posición de `activity` fuera de la lista | Reordenar la mueve como a las demás (el orden guardado es el que se ve) |

Medido después: a 1440 las cuatro pestañas visibles (con chevron, estiradas); a 1280 «Información avanzada» pasa a
«Más» (4 entre visibles y plegadas), como documenta el componente; «Reordenar» lista `overview, description, activity,
advanced`; el menú de «Actividades» ofrece solo «Cambiar nombre»; su contenido es el aviso fijo. Sin desbordes.

## Capturas (1440 y 1280)

`antes-/despues-barra-pestanas-<ancho>.png` (barra de la página en edición), `despues-actividades-menu-<ancho>.png`
(chevron de «Actividades» pulsado: solo «Cambiar nombre»), `despues-actividades-contenido-fijo-<ancho>.png` (la
pestaña activa con el aviso de contenido fijo) y `antes-/despues-reordenar-<ancho>.png` («Reordenar pestañas»; antes
sin «Actividades»). Sin texto encimado ni cortado a 1440 ni a 1280.

## Pruebas

- `tests/editor-actividades-fija.spec.js` (nuevo, 2 × 2 anchos = 4): las cuatro pestañas en orden y la vista cargada
  «Guardado»; «Actividades» con chevron y estirada; su menú solo «Cambiar nombre», sin `remove-tab`; al entrar, aviso de
  contenido fijo («cronología de actividades») y ninguna sección; se renombra; «Reordenar» la lista (4) y la mueve;
  guardar conserva las cuatro con `activity` fija y renombrada; la ficha sigue mostrando la pestaña (renombrada) con
  la línea de tiempo. Y una vista guardada sin la pestaña la recupera como fija sin quedar «Sin guardar». **4 / 4.**
- Ajustadas: `editor-tabs-barra-completa` (vuelven a ser cuatro pestañas; a 1280 alguna pasa a «Más») y
  `editor-tres-mejoras` (su prueba «Actividades no se diseña» se retira: contradecía la aclaración; su materia la cubre
  el spec nuevo). Con `editor-registro-diseno`, `editor-columnas-espejo` y `vistas-registro-por-equipo`: **26 / 26 en
  verde**.
- Suite oficial completa (todos los specs permanentes, 220 pruebas a 1440 y 1280, en un servidor fresco en el puerto
  4311, con otra sesión corriendo pruebas a la vez): **213 en verde, 7 en rojo**, todos visuales y ninguno de esta tarea:
  - `diseno-de-registro` ×2 (1 712 / 1 736 px): la barra de pestañas cambia por diseño (vuelve «Actividades»);
    captura base sin regenerar (ver «Qué falta» 1).
  - Bandeja ×2 (17 px): pendiente de aprobación desde la tarea del selector de propietario.
  - `contactos-ficha`, `tickets-lista` y `workflows` a 1280 (371–725 px de bordes de glifos): ruido de la corrida
    concurrente; **repetidas solas pasan 6 / 6** (visual + funcional). Esta tarea no toca esas pantallas.
  Las 86 pruebas funcionales (cada botón y enlace responde, sin errores en consola) pasan, el editor incluido;
  ninguna otra captura base cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. **Captura base `diseno-de-registro`** (1440 y 1280): cambia por diseño (vuelve la cuarta pestaña) y **no se
   regeneró**; sigue pendiente de aprobación desde las tareas anteriores del editor.
2. Las vistas de equipo guardadas en `record_views` sin la pestaña «Actividades» (si las hubiera) la recuperan al
   abrirlas en el editor y la conservan al guardar; no se tocó la base de datos.
3. Los cambios sin commit de Kimi (`DESIGN.md` fila del editor corregida y `scripts/build-queue.json`) se conservaron
   y van en el commit.
