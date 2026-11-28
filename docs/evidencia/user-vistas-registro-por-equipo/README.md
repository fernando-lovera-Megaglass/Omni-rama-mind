# Evidencia — user-vistas-registro-por-equipo (28-nov-2026)

Pedido del usuario (28-nov, con capturas de HubSpot como referencia de funcionalidad; el diseño es 100 % Omni según
DESIGN.md): vistas del registro por equipo con pantalla de lista, flujo desde «Personalizar», editor por vista,
asignación por equipo al abrir la ficha, persistencia en base de datos por migración con respaldo, y equipos de
Usuarios y equipos.

## Qué había (y se reutilizó)

Omni ya tenía la base: `src/layout-defaults.js` guardaba vistas de equipo (lista por objeto, diseño por vista,
`resolveLayout` por equipo), el editor `/layout/` aceptaba `?view=<nombre>` y `?new=1` con «Asignar equipos», y
Ajustes › Objetos › «Personalización de registros» ya pintaba una tabla de vistas. Lo que faltaba respecto al pedido:

| Punto | Antes | Ahora |
|---|---|---|
| 1 Pantalla de lista | tabla `.mini-table` (filas de 73–93px), «Crear vista de equipo» como píldora `.pill--lg` de 44px que abría el editor vacío, chips `.rvchip` con colores literales, emoji 📌, carácter «⋯» como icono, fecha inventada para la predeterminada | **Ajustes › Objetos › <objeto> › «Personalización de registros»**: `.table.table--fit` de 48px (DESIGN.md §2), buscador `.search`, píldora primaria `.btn--primary.btn--pillx`, equipos como `.tag` (`.tag--done` = el equipo de la persona), última actualización real («—» si la predeterminada nunca se guardó), acciones `.icon-btn--round` + icono `more` + `.menu` (editar, cambiar nombre, asignar equipos, clonar, eliminar; la predeterminada no se elimina) |
| 1 Crear | enlace al editor con nombre automático; el modal nombre + equipo existía pero no abría el editor | **«Crear vista de equipo» pide nombre + equipo y abre el editor con esa vista** (`/layout/?type=…&view=<nombre>&from=settings`) |
| 2 Flujo | «Personalizar» de la ficha abría directo el editor de la vista predeterminada | **«Personalizar» abre la lista de vistas del objeto**; desde ahí se edita la vista elegida y al salir se vuelve a la lista (también para la predeterminada, `from=settings`) |
| 2 Editor por vista | ya cargaba y guardaba por `?view=`, y la cabecera ya mostraba `layout.name` | sin cambio de fondo; **una vista abierta por nombre toma sus equipos de la lista** (antes una vista creada desde la lista abría sin equipo y al guardar lo perdía) |
| 3 Asignación | `resolveLayout(type, equipo)` ya elegía la vista del equipo de la persona | sin cambio; «Asignar equipos» del editor ahora ofrece **los equipos de Omni** (`availableTeams()`: Usuarios y equipos, clave `crm:teams`; sin lista guardada, los de la cuenta de ejemplo) en vez de una constante |
| 4 Persistencia | lista y diseños en `account_settings` (clave/valor) + localStorage | **tabla `record_views`** por migración `supabase/record_views.sql` (respaldo previo + siembra, nada destructivo) y almacén `src/record-views.js`; localStorage sigue como copia sin conexión |
| 5 Equipos | `TEAMS` fija en el editor | los de Usuarios y equipos (ver 3) |
| Renombrar | el diseño quedaba bajo el nombre viejo (se perdía) | `renameRecordView` lo conserva (local y en la tabla) |

## Persistencia (punto 4)

- `supabase/record_views.sql` (idempotente): 1) **respaldo** `account_settings_backup_20261128` con las claves
  `crm:*:recordviews / previewviews / layout:<vista> / preview:<vista>`; 2) tabla `record_views` (objeto, clase
  `record|preview`, nombre único por objeto y clase, equipos, diseño, quién, cuándo) con RLS para miembros activos
  (`public.is_team_member()`: las vistas son configuración de la cuenta, como el resto de Ajustes); 3) **siembra**
  desde `account_settings` de las vistas que ya existieran. No borra ni modifica ninguna fila existente.
- Aplicada al proyecto con `node scripts/apply-migration.mjs supabase/record_views.sql` (registrada en
  `scripts/applied-migrations.json`). Verificación de solo lectura después: `record_views` 0 filas, respaldo 0 filas
  (en la cuenta real `account_settings` no tenía vistas de equipo: las que se veían eran semillas de demostración),
  1 política.
- `src/record-views.js`: carga la tabla con la sesión (`data.js`, en paralelo con el resto del arranque; si la
  migración no está aplicada, se queda en ajustes/localStorage); `list`, `layoutOf`, `save` (optimista), `rename`,
  `remove`; cola de escrituras pendientes sin conexión con reintento. `layout-defaults.js` lo usa cuando está vivo
  (`bindRecordViews`), y mantiene localStorage como copia.
- Prueba automática contra base de datos de prueba (PGlite, nunca datos reales): `node scripts/smoke-record-views.mjs`
  → **OK**: migración aplicada dos veces (idempotente), respaldo solo de las claves de vistas, nada borrado, siembra
  con diseño y fecha originales, lista/diseño por vista, cambio de nombre que conserva el diseño, vistas de vista
  previa aparte, cola sin conexión + reintento, otro navegador ve lo mismo, RLS (miembro activo de otro equipo lee y
  escribe; inactivo no ve ni cambia nada).

## Pruebas de interfaz (`tests/vistas-registro-por-equipo.spec.js`, modo demo, 1440 y 1280): **6 / 6 en verde**

1. «Personalizar» abre la lista; píldora 40px, buscador 32px, tabla `.table` con filas ≥ 48px que no desborda el panel
   ni la ventana; icono de línea en cada botón de acciones, sin emoji; la predeterminada tiene «Editar vista» y no
   «Eliminar»; una vista de equipo sí; buscador por nombre.
2. Flujo completo: ficha → Personalizar → «Crear vista de equipo» (nombre + equipo de la persona) → el editor abre esa
   vista (`#view-name`, «Asignar equipos (1)» con los equipos de Omni y el elegido marcado) → quitar una tarjeta →
   «Guardar y salir» → la lista muestra la vista con el equipo resaltado y fecha real → **la ficha resuelve esa vista**
   (`resolveLayout('contacts').teamView`) y pinta su columna derecha → editar desde la lista y «Salir» vuelve a la lista.
3. Cambiar nombre y eliminar desde el menú de acciones; el estado persiste al recargar.

Suite oficial completa (`npx playwright test`, 186 pruebas a 1440 y 1280 con las 6 nuevas): **179 en verde, 7 en
rojo**, todos visuales y ninguno de esta tarea:
- Los ya conocidos y permitidos: Bandeja ×2 (17 px, pendiente de aprobación) y `negocios-ficha` a 1440 (644 px,
  rasterizado de la captura base regenerada en el cierre del 28-nov).
- `segmento-crear` 1440, `informes` 1280, `tareas-ficha` 1280 y `plantillas` 1280 (139–461 px): ruido de la corrida
  (otro carril trabajaba en el mismo árbol); **repetidas solas pasan 16 / 16** (visual + funcional de las cuatro).
Las 83 pruebas funcionales (cada botón y enlace responde, sin errores en consola) pasan, incluidas las fichas cuyo
«Personalizar» ahora navega a la lista. Ninguna captura base cambió.

Capturas del flujo completo (`flujo-<paso>-<ancho>.png`, 1440 y 1280): 1 ficha con «Personalizar» · 2 lista de
vistas · 3 modal «Crear vista de equipo» con nombre y equipo · 4 editor con la vista nueva (cabecera con su nombre)
· 5 «Asignar equipos» con el equipo marcado · 6 lista con la vista guardada (equipo resaltado, fecha real) · 7 la ficha
usando la vista del equipo (columna derecha de la vista).

`npm run build` en verde.

## Capturas (1440 y 1280)

- Lista de vistas: `antes-/despues-lista-vistas-<ancho>.png` y recorte de la tabla `…-lista-vistas-tabla-recorte-…`.
- Editor cargando una vista de equipo («Vista de ventas»): `antes-/despues-editor-vista-equipo-<ancho>.png` y
  recorte de la cabecera (nombre de la vista en edición) `…-editor-cabecera-recorte-…`.
- Ficha de contacto: `antes-/despues-ficha-contacto-<ancho>.png`.
- Flujo completo (Personalizar → lista → crear → editor → guardar → la ficha usa la vista del equipo):
  `flujo-<paso>-<ancho>.png` (ver lista al final).
- Medidas: `herramientas/medidas-antes/`, `herramientas/medidas-despues/` (tabla 956px a 1440 / 796px a 1280, filas
  de 48px; antes 73–93px); spec y configuración en `herramientas/`.

## DESIGN.md

- §2: filas nuevas **«Tabla en panel»** (`.table.table--fit`: la tabla de 48px sin su ancho mínimo de 1040px, celdas
  que envuelven) y **«Lista de vistas de registro»** (composición, columnas, acciones, flujo, persistencia).
  Nota de orden: esas dos filas entraron al repo arrastradas por el commit del orquestador `3f7c022` («DESIGN.md:
  línea de tiempo de actividades…», 09:42), que barrió el árbol mientras esta tarea estaba en curso; el resto del
  trabajo va en los commits propios de la tarea.
- `rebuild_check`: passed.

## Qué no cambió / para decidir

1. La pantalla de lista es la pestaña existente de Ajustes › Objetos (no una página nueva): es la que ya listaba las
   vistas y el pedido dice «reusar lo que ya exista». Si se prefiere una página propia fuera de Ajustes, es otra tarea.
2. La vista predeterminada sigue en `user_settings` (por usuario), como hasta hoy; en `record_views` solo van las
   vistas de equipo. Unificarla sería una decisión aparte.
3. Los botones de ordenar de la cabecera (`.psort` con ↑ ↓ ⇅) y los de «Mover» del editor usan caracteres, como en
   el resto de Ajustes y del editor (DESIGN.md §3 regla 1); el editor tiene su propia tarea de diseño en la cola
   (`user-editor-registro-diseno`).
4. «Quién» en la fecha de la lista al crear desde Ajustes sigue siendo el nombre fijo de la cuenta de ejemplo (código
   existente); al guardar desde el editor se registra el nombre real de la sesión.
5. Capturas base: ninguna cambia (la pestaña de Ajustes y el editor por vista no tienen captura base; la ficha no
   cambia en modo demo porque la persona de ejemplo no tiene vista de equipo guardada). No se regeneró ninguna.
