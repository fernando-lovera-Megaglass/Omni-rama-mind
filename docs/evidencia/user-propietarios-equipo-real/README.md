# user-propietarios-equipo-real — los selectores de «Propietario» muestran a los miembros reales del equipo

**Pedido del usuario (19-dic-2026).** `OWNERS` (`src/data.js`) era una lista fija de demostración y de ahí se
alimentaban todos los selectores y filtros de propietario; Orlando (orlando.genaro@megaglass.us), miembro activo
de `public.team_members`, no aparecía como opción.

## Qué cambia

| Punto | Dónde | Cómo |
|---|---|---|
| 1 Opciones reales en todos los módulos | `src/data.js` `applyTeamMembers()` + `fetchTeamMembers()` dentro de `initFromSupabase()` | Con sesión, al arrancar se leen `team_members` (y `profiles`) y `OWNERS` se rellena **en el mismo arreglo** con los miembros activos, ordenados, más «Sin asignar». Toda página espera el *top-level await* de `data.js`, así que tanto los módulos que leen `OWNERS` al cargar (bandeja `ASSIGNEES`, ajustes de bandeja `USERS`, opciones de la ficha) como los que lo leen al pintar (listas, filtros, formularios de creación y edición, celda en línea, asignación masiva, menciones, workflows, secuencias, importación, paneles) ven el equipo real sin tocar su código. Si `team_members` no existe (migración sin aplicar), se conserva la lista fija |
| 2 Nombre visible | `src/auth.js` `profileName` / `nameFromEmail` / `displayName` | El nombre del perfil si existe (columnas opcionales `name` / `full_name` / `display_name` de `team_members`; si no, `profiles.name`, que el disparador de alta rellena con `user_metadata.name`); sin nombre, «Nombre I.» derivado del correo: `orlando.genaro@megaglass.us` → «Orlando G.», `fernando-lovera@megaglass.us` → «Fernando L.», `ana@…` → «Ana». `currentUserName()` usa el mismo criterio (antes caía al correo en bruto) |
| 3 Valor guardado | — | Sigue siendo el nombre visible en `owner`; el esquema de la base no cambia |
| 4 Modo demo | — | Sin Supabase `OWNERS` no se toca: la demostración y las capturas base (1280 / 1440) son las mismas |
| 5 Configuración › Usuarios y equipos | `src/data.js` `mergeTeamMembers()`, `src/settings.js` `users()` | Al directorio local (`crm:users`) se suman los miembros reales que no tiene por correo (sin distinguir mayúsculas), con rol (admin → Superadministrador) y estado (`active` → Activo / Desactivado), sin duplicar |
| 6 Avatares | `src/avatars.js` `keysForPerson()` | Cada persona responde también al «Nombre I.» de su correo, así la foto que suba en Configuración se ve en su avatar de propietario (`ownerAvatarHtml`) aunque no tenga nombre de perfil |

Además, «yo» deja de ser el actor de demostración cuando hay sesión: `currentOwnerName()` (mi nombre de miembro;
en demo, «Fernando L.») es el «Tú» de la cronología de la ficha, el «yo» de la bandeja («Asignados a mí», autor de
lo que envío) y de «Inscribir como» en secuencias, y el propietario por defecto al crear contactos y tareas. El
tablero de ventas incluye el equipo real en sus propietarios y la importación resuelve propietarios también por el
correo de los miembros. `DESIGN.md`: nota en la fila «Selector de propietario».

## Verificación

El comportamiento nuevo solo se ve con una sesión real de Supabase (las pruebas nunca corren contra datos reales),
así que la evidencia es de código y de pruebas, no capturas: en modo demo las pantallas no cambian.

- `node scripts/smoke-team-owners.mjs` (nuevo): el paso puro `applyTeamMembers` con las filas que devolvería una
  cuenta real (admin con nombre de perfil, miembro sin nombre, miembro con columna `name`, miembro dado de baja) →
  `OWNERS` = «Fernando Lovera», «Orlando G.», «Sofía Ramírez», «Sin asignar»; el inactivo no es propietario pero sí
  está en el directorio con estado Desactivado; `currentOwnerName()` = mi nombre; menciones, `ASSIGNEES` de la
  bandeja, el propietario por defecto al crear contactos, la unión del directorio de Configuración (sin duplicar por
  correo), las claves de avatar («orlando g.» y el correo) y el índice de propietarios de la importación (por correo,
  por nombre de propietario y por nombre completo conocido). Y en demo `OWNERS` sigue siendo la lista fija. **OK**.
- Smokes existentes relacionados con propietarios, en verde: `smoke-owner-select`, `smoke-owner-avatars`,
  `smoke-import-owners`, `smoke-avatar-photo`.
- Playwright en modo demo (servidor fresco, puerto 4672): `selector-propietario`, `propietario-celda-inline`,
  `avatar-topbar`, `paquete-a-importacion`, `frontend-tareas` → 44/44.
- `npm run build` en verde.
- Suite completa en servidor fresco (puerto 4465): **418 en verde / 10 en rojo**, y los 10 son previos a esta ronda:
  con los cambios guardados aparte (`git stash push -- src DESIGN.md`) las mismas pruebas dan los mismos 10 rojos en
  otro servidor fresco (puerto 4466). Son: la base visual `contactos-lista` (1440 y 1280; a 1440 desfasada desde la
  fusión c38845d, el asunto aparte que la tarea pide no tocar), y cuatro de la página de marketing y del editor de
  workflows que vienen de las fusiones de `origin/mind` del 16–19-dic (3850af6, 238ab57): `marketing-correo` y
  `workflow-crear` (bases visuales) y las pruebas funcionales de la tira estática de marketing (`kpis-sticky-scroll`
  y `tira-metricas-borde`: ya no existe `.kpis--static` en esa página). Ninguna la toca este cambio; quedan para
  quien cierre esas tareas. No se regeneró ninguna base (`updateSnapshots: 'missing'`).
