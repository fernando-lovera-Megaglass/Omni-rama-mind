# Evidencia — user-actividades-sin-renombrar (30-nov-2026)

Verificado por el usuario en vivo (30-nov-2026): la pestaña FIJA «Actividades» del editor de diseño del registro
ofrecía «Cambiar nombre» en su menú ▾ y no debe renombrarse (nombre fijo, como la cronología de HubSpot). Regla
general documentada por Kimi en DESIGN.md §2 (fila «Editor de diseño del registro»): las pestañas fijas no se
eliminan NI se renombran. Se aplicó a todas las pestañas que DESIGN.md / `layout-defaults.js` definen como fijas
(`fixed: true`): «Descripción», «Actividades» e «Información avanzada». «Información destacada» no es fija (sus
tarjetas se diseñan; solo no se elimina) y conserva «Cambiar nombre».

## Qué cambió (`src/layout.js`)

| Antes (medido, `herramientas/medidas-antes/menus-<ancho>.json`) | Después (`…/medidas-despues/`) |
|---|---|
| Menú ▾ de Actividades / Descripción / Información avanzada: «Cambiar nombre» | **sin acciones**: solo la nota del sistema `.menu__note` «Pestaña fija: no se cambia de nombre ni se elimina.» (el chevron se queda, como manda la regla de la barra) |
| Menú ▾ de Información destacada: «Cambiar nombre» | igual |
| Menú ▾ de una pestaña creada: «Cambiar nombre» / «Eliminar pestaña» | igual |
| Aviso de contenido fijo al entrar en la pestaña: «… Solo puedes cambiarle el nombre.» | «… Pestaña fija: no se cambia de nombre ni se elimina.» |
| — | El manejador `rename-tab` ignora las pestañas fijas (por si llegara un clic fuera del menú) |

Nada cambia en la ficha ni en las vistas guardadas (`record_views` / `user_settings`): la pestaña sigue con su nombre
«Actividades» y la línea de tiempo.

Capturas (1440 y 1280): `antes-/despues-actividades-menu-<ancho>.png` (chevron de «Actividades» pulsado),
`antes-/despues-descripcion-menu-<ancho>.png` (lo mismo en «Descripción», fija) y
`despues-actividades-contenido-fijo-<ancho>.png` (la pestaña activa con el aviso corregido; antes:
`antes-actividades-contenido-fijo-1440.png`).

## Pruebas

- `tests/actividades-sin-renombrar.spec.js` (nuevo, 1 × 2 anchos = 2): las tres pestañas fijas abren su menú sin
  `menu__item` ni `rename-tab` / `remove-tab`, con la nota «Pestaña fija»; «Información destacada» mantiene «Cambiar
  nombre»; una pestaña creada mantiene las dos acciones; el aviso de contenido fijo de «Actividades» ya no promete
  cambiar el nombre. **2 / 2 en verde.**
- Ajustadas: `tests/editor-actividades-fija.spec.js` (ya no renombra «Actividades»; comprueba la nota y que se
  guarda como `Actividades` fija) y `tests/editor-tabs-barra-completa.spec.js` («Descripción» sin acciones, con la
  nota). Con `editor-tres-mejoras`, `editor-registro-diseno`, `editor-columnas-espejo` y
  `vistas-registro-por-equipo`: en verde (ver la corrida conjunta de la otra tarea de esta ronda).
- Suite oficial completa (misma corrida que `user-rueda-config-centrada`, 234 pruebas a 1440 y 1280 en un servidor
  fresco): **218 en verde, 16 en rojo**, ninguno por esta tarea: 14 son los glifos de los botones redondos de la
  otra tarea de la ronda (listas y fichas, 4–254 px, más `diseno-de-registro` ya pendiente) y Bandeja ×2 (17 px,
  conocido). El menú de las pestañas está cerrado en la captura base del editor, así que este cambio no la mueve.
- `npm run build` en verde.

## Qué falta / para decidir

1. Captura base `diseno-de-registro`: no cambia por esta tarea (el menú está cerrado en la captura base); sigue en
   rojo por las tareas anteriores del editor, pendiente de aprobación.
2. Los cambios sin commit de Kimi (`DESIGN.md` fila del editor y `scripts/build-queue.json`) se conservaron y van en
   el commit.
