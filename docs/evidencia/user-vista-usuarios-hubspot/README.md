# user-vista-usuarios-hubspot — Usuarios y equipos: tabla estilo HubSpot

**Pedido del usuario (29-dic-2026, captura `docs/referencias/hubspot-usuarios-vista-29dic.png`).** «Necesito que
copiemos la vista como la tiene HubSpot… el correo separado en las columnas como las tiene HubSpot, el equipo
principal, el equipo adicional, etc.» y «necesito que tenga este tipo de vistas» (pestaña «Usuarios activos» con el
conteo, «+ Agregar vista (n/50)», «Todas las vistas»).

## Qué cambia (`src/settings.js`, `usersDirectoryHtml()` y alrededores)

| Pieza | Antes | Después |
|---|---|---|
| Columnas | casilla · Nombre (con el correo debajo) · Equipos (un chip) · Acceso · Licencia · Último acceso · Estado · Acciones | casilla · **Nombre** (avatar + nombre) · **Correo** (columna propia) · **Equipo predeterminado** (texto; «--» sin equipo) · **Equipos adicionales** (chips `.rvchip`; «--» sin ninguno) · Acceso · Último acceso · Estado · Acciones. «Licencia» queda disponible en «Editar columnas» (tiene su propia pestaña). Todas ordenables; la tabla se desplaza en horizontal dentro de `.utable-wrap` si no cabe. |
| Modelo | `u.team` (un equipo) | `u.team` = equipo predeterminado y `u.additionalTeams` (arreglo de nombres). Los usuarios guardados arrancan con `additionalTeams = []` (migración perezosa en `userRows()`, como seat / addons / status). «Crear usuario» y «Editar usuario › Setup» eligen el predeterminado en un desplegable (la tarjeta flotante de `src/value-select.js`) y los adicionales con casillas; el predeterminado nunca se repite como adicional. El filtro «Equipos» y la pestaña Equipos (miembros) cuentan los dos. «Asignar equipo» (acción masiva) fija el predeterminado. |
| Vistas | pestañas de estado `.gtabs` (Todos / Activos / Invitación pendiente / Desactivados) | pestañas de vista como las de las listas del CRM (`.views__tab` con la insignia `.badge` del conteo): **Usuarios activos** (predeterminada: activos e invitaciones pendientes, es decir, todo lo no desactivado), Todos los usuarios, Invitación pendiente, Desactivados; **+ Agregar vista (n/50)** guarda los filtros rápidos, la búsqueda y las columnas visibles con un nombre (`crm:users:views`, hasta 50); **Todas las vistas** abre el cuadro con cada vista, su tipo y sus filtros (abrir / eliminar las personalizadas). |
| Filtros rápidos | Rol · Equipos · Último acceso · Estado + «Borrar filtros» | los mismos chips `.qchip`, el aplicado con su **«×»** (`.qchip__x`) para quitarlo; **+ Agregar filtro rápido** (menú con los que no están: Licencia); **Filtros avanzados** (cuadro con los cinco filtros a la vez); «Borrar filtros». Un filtro de estado puede llevar varios valores («Estado (2)»). |
| Buscador y herramientas | «Buscar usuarios» + conteo | «**Buscar nombre o dirección de correo**» + conteo + **Editar columnas** (casillas por columna, Nombre y Acciones siempre; se guarda por navegador en `crm:users:columns` y en la vista personalizada activa) + **Exportar vista** (CSV `usuarios-vista.csv` de las filas filtradas con las columnas visibles, con `download` de `data.js`). |
| Se conserva | — | selección múltiple y acciones masivas, menú de acciones por fila (editar, permisos, superadministrador, reenviar invitación, activar / desactivar, eliminar), ordenación, paginación y las pestañas Invitaciones, Licencias, Equipos y Conjuntos de permisos. La exportación general (`usuarios-omni.csv`) añade «Equipo predeterminado» y «Equipos adicionales». |
| `DESIGN.md` | — | fila nueva «Tabla de usuarios (Configuración › Usuarios y equipos)»: columnas, insignia de conteo en las vistas, «--» sin equipo y el modelo predeterminado + adicionales. |

Estilo Omni: solo componentes y tokens existentes (`.views__*` y `.badge` de las listas, `.qchip` / `.qchip__x`,
`.rvchip`, `.btn--outline.btn--sm`, `.mini-table.stable`, `.ocheck--sm`); CSS nuevo mínimo en `src/app.css`
(`.uviews`, `.qchipwrap`, `.utable-wrap`, `.uviews-table`).

## Cómo probarlo en el demo (puerto 4174)

1. `npm run dev` en `app/` y abrir `http://localhost:4174/settings/#account-users`: la pestaña «Usuarios activos» con
   su conteo, las columnas Nombre · Correo · Equipo predeterminado · Equipos adicionales · Acceso · Último acceso ·
   Estado; «--» en Equipos adicionales.
2. Nombre de un usuario (o ⋯ › Editar usuario) › pestaña **Setup**: «Equipo predeterminado» (desplegable con buscador)
   y «Equipos adicionales» (casillas); Guardar → los adicionales salen como chips en su columna; el chip «Equipos» del
   filtro los encuentra (el chip aplicado lleva «×»).
3. **+ Agregar vista (0/50)** → nombre → nueva pestaña con el conteo y los filtros actuales; **Todas las vistas** lista
   las estándar y la nueva (se puede eliminar).
4. **Editar columnas** → mostrar «Licencia» (se recuerda al recargar); **Exportar vista** descarga `usuarios-vista.csv`
   con las columnas visibles; **Filtros avanzados** aplica los cinco filtros a la vez.

## Capturas (`{antes,despues}-{light,dark}-{1440,1280}-*.png`)

`antes-*-tabla-usuarios` (HEAD limpio: correo bajo el nombre, una columna «Equipos», pestañas de estado),
`despues-*-tabla-usuarios`, `despues-*-filtro-aplicado` (chip «Rol: Usuario» con «×»), `despues-*-editar-columnas`,
`despues-*-editar-usuario-equipos` (Setup con equipo predeterminado y adicionales); claro y oscuro.

## Pruebas

- `tests/vista-usuarios-hubspot.spec.js` (nuevo; 1440 y 1280, 8/8): columnas y orden, insignia = usuarios no
  desactivados, correo en su celda, «--»; equipos adicionales (editar, chips, filtro, «×», migración del arreglo); vistas
  (Desactivados filtra, «+ Agregar vista» crea y persiste, «Todas las vistas» lista y elimina); «Editar columnas» se
  recuerda, «Exportar vista» (CSV con las columnas visibles), «Filtros avanzados».
- `tests/pantallas.spec.js` completo + `tests/avatar-topbar.spec.js`, `tests/editor-propiedades.spec.js` y
  `tests/vistas-registro-por-equipo.spec.js` en servidor fresco (puerto 4731, 1440 y 1280): **134 en verde / 2 en rojo**
  (`empresas-lista` y `empresas-ficha` funcionales a 1440 una vez, por carga de la máquina: repetidos solos, 8/8 en verde).
  **Ninguna captura base cambia**: la pantalla «configuracion» de la suite es la sección General, no la tabla de usuarios;
  la tabla de usuarios sí cambia de aspecto (es el pedido), capturas antes/después arriba.
- Smokes: `smoke-settings` (adaptada: busca «Último acceso» por su cabecera), `smoke-invitations`, `smoke-avatar-photo`,
  `smoke-record-access`, `smoke-pagers-unified`, `smoke-team-views`, `smoke-bootstrap-failure` OK.
- `npm run build` en verde.
