# Evidencia — user-editor-propiedades-completo (9-dic-2026)

Pedido del usuario (9-dic-2026, con 3 capturas de HubSpot como referencia **de funcionalidad**; el diseño es 100 % Omni
según DESIGN.md): en Configuración › Propiedades «las propiedades no están completas, falta mucha información»; en
HubSpot una propiedad de selección se abre en un editor detallado donde se configura la propiedad y se gestionan sus
opciones (orden, etiqueta, nombre interno, uso, Activas / Archivadas, buscador, agregar). «Necesito que se pueda hacer
lo mismo en Omni».

## Antes (capturas `antes-*`)

- `antes-propiedades-<ancho>.png`: la tabla de propiedades. El nombre de una propiedad de Omni abría «Ver detalles»
  (`antes-ver-detalles-*`): un modal mínimo de solo lectura con nombre interno, tipo, grupo, las opciones en una línea
  de texto (las 15 de «Tipo de Cliente», ocultas incluidas, sin distinguirlas) y «Usada en»; sin nada que editar.
- Solo las propiedades personalizadas tenían «Editar» (`antes-editar-personalizada-*`): el modal con etiqueta, grupo,
  tipo, **opciones en un `textarea` «una por línea»**, descripción y reglas. Las opciones de las propiedades del sistema
  (ciclo de vida, países, sector, las de HubSpot…) estaban fijas en `src/properties.js` y no se podían tocar.

## Qué se construyó (estilo Omni)

### (a) Editor completo en la misma página (`src/settings.js`)

Al hacer clic en el nombre de **cualquier** propiedad (de Omni o personalizada), o en «Editar» de su menú, el panel de
Propiedades muestra el editor (`#prop-editor`) en lugar del modal: «‹ Propiedades de Contacto», el título con el tipo,
el nombre interno y el origen, «Se usa en N registros (%)», y tres secciones:

| Sección | Contenido |
|---|---|
| **Detalles** | Etiqueta (editable en las personalizadas; fija en las de Omni, deshabilitada con la nota del `title`), Nombre interno (solo lectura), Objeto, Grupo (selector en las personalizadas), Descripción (editable en todas; en las de Omni se guarda en el store de cambios) |
| **Tipo de campo** | el tipo (selector de los 18 tipos con icono en las personalizadas; texto en las de Omni) y, para las de selección (`enum`) que no son de solo lectura, el **gestor de opciones**: pestañas **Activas (n) / Archivadas (n)**, buscador «Buscar opciones», «+ Agregar opción», tabla con una fila por opción: control de orden (⋮⋮ arrastrable + ↑↓ Subir / Bajar dentro de la pestaña), **etiqueta editable en línea**, **nombre interno** (no cambia), **«Se usa en»** (registros con esa opción, también dentro de valores múltiples «a;b»), **Archivar / Activar** (las nuevas sin guardar: «Quitar»); y debajo **«Valor predeterminado al crear registros»** (select de las opciones activas) |
| **Reglas y acceso** | personalizadas: Obligatoria al crear, Valor único, Longitud máxima (texto), Dato sensible, Solo lectura, «Mostrar en el formulario de creación» (todo se conserva, (d)); de Omni: nota de que las fija el sistema |

Guardar / Cancelar al pie (`.gsave`). Una opción nueva toma su nombre interno de la etiqueta (único dentro de la
propiedad) al guardar; las filas nuevas vacías se descartan; un valor predeterminado que deje de estar activo se vacía.
El borrador vive en `state.propDraft`, así que re-dibujar la página (buscar, cambiar de pestaña, mover, archivar) no
pierde lo escrito.

Las propiedades cuyas opciones gestiona otra pantalla muestran la nota con su enlace en vez del gestor: etapa del ciclo
de vida (Contactos y Empresas → Objetos › Etapa del ciclo de vida), pipelines y etapas de Negocios, pipelines y estados
de Tickets; «Estado del lead» de Contactos (estados fijos con color). Las de solo lectura del sistema (fechas de
conversión `hs_*`, calculadas…) dicen que no tienen opciones que editar (c).

### (b) Persistencia y consumidores (`src/property-options.js`, `src/properties.js`)

- Módulo nuevo `src/property-options.js`: por objeto, un mapa `{ clave: { options: [{ value, label, hidden }], default, desc } }`.
  `data.js` registra el almacén: **`account_settings`** (toda la cuenta, `setSetting(…, { scope: 'global' })`) cuando la
  tabla de ajustes está viva, con copia en `localStorage` (`crm:propoverrides:<objeto>`); sin tabla (demo), solo
  localStorage. Las constantes del catálogo y los metadatos de HubSpot quedan como **base**; `applyOptionOverride`
  pone encima el orden, las etiquetas y el archivado de la persona y añade al final cualquier opción que el catálogo
  tenga de nuevo.
- `propertyList()` (y por tanto `propertyMap()`, lo que leen todas las pantallas) incorpora a cada propiedad:
  `optionDefs` (todas, con `hidden`), `choices` (`[valor, etiqueta]` de las activas), `options` (todos los valores,
  como siempre), `defaultValue`, `overridden`; y con metadatos de HubSpot, `hubspot.options` también refleja los
  cambios. `optionLabel(p, v)` devuelve la etiqueta de un valor guardado (renombrado o archivado).
- Consumidores que leen las opciones editadas:
  - **Ficha** (`src/record.js`): el editor en línea de cada fila (`fieldFor`: también cuando el campo propio tenía una
    lista fija), el valor mostrado (`propValue` con la etiqueta) y `property-editor.js` (el valor actual de un registro
    sigue seleccionable aunque su opción esté archivada: abrir el editor nunca lo cambia en silencio).
  - **Lista** (`src/list.js`): editor de celda (idem valor actual), celdas de propiedades de selección con su etiqueta,
    filtros rápidos (pastillas) y **filtros avanzados** (`filter-editor.js`), barra masiva «Editar», cajón «Crear».
  - **Formularios de creación** (`create-contact.js` → `customFieldsHtml`, usado por contactos, empresas, negocios y
    tickets; y País/región, Rol de compra y Sector de los paneles Crear contacto / Crear empresa): opciones activas y el
    **valor predeterminado** ya seleccionado.
  - Las opciones archivadas no se ofrecen al elegir; los registros que ya las tienen las siguen mostrando (con su etiqueta).
- Las propiedades personalizadas guardan además su definición en su store de siempre (`saveCustomProperties`:
  etiqueta, grupo, tipo, descripción, reglas, «en el formulario», y `options` = valores activos) para que la tabla
  `custom_properties` y los consumidores antiguos sigan coherentes.

### (e) DESIGN.md

Fila nueva en §2: «Editor de propiedad (Configuración › Propiedades)» con la estructura, las medidas (filas de 48px,
campos y etiqueta en línea de 40px, botones de 40, cabecera `.mini-table` de las tablas de Ajustes, ↑↓ apilados
`.pmoves` como en las tablas de etapas), los tokens de espaciado y color, y las reglas de persistencia y consumo.
CSS nuevo en `src/app.css` (bloque «Editor de propiedad») solo con tokens: `--sp-*`, `--c-border`, `--c-head`,
`--c-muted`, `--c-link`, `--r-sm` / `--r-md`, `--fs-xs`, 48 / 40 / 32 / 14px de DESIGN.md.

## Capturas (1440 y 1280; `herramientas/medidas-antes|despues/*.json`)

| Estado | Archivos |
|---|---|
| Tabla de propiedades | `antes-/despues-propiedades-<ancho>.png` |
| Modal mínimo «Ver detalles» y modal «Editar» de una personalizada (antes) | `antes-ver-detalles-*`, `antes-editar-personalizada-*` |
| Editor completo de «Tipo de Cliente» (página entera) | `despues-editor-<ancho>.png` |
| Gestor de opciones: tabla con orden, etiqueta, nombre interno, «Se usa en», Archivar; Activas (7) / Archivadas (8) | `despues-editor-opciones-recorte-*` |
| «+ Agregar opción»: fila nueva «Opción de prueba» con la marca «Nueva · se crea al guardar» | `despues-editor-agregar-recorte-*` |
| Reordenar (↓ en «Instalador» → «Arquitecto, Instalador, …») | `despues-editor-reordenar-recorte-*` |
| Archivar y pestaña Archivadas (9): etiqueta ≠ nombre interno en las de HubSpot («Asesor de ventas» / `Vendedor`) | `despues-editor-archivadas-recorte-*` |
| Guardado (toast «Propiedad guardada», orden y opción nueva ya con nombre interno) | `despues-editor-guardado-recorte-*` |
| Conteo de uso con datos reales de demo: «País/Región» (España 140, México 70, Colombia 70, Portugal 70…) | `despues-editor-uso-recorte-*` |
| Ficha de contacto: el editor en línea ofrece la opción nueva, el orden nuevo y ya no la archivada | `despues-ficha-editor-recorte-*` |

Medidas después (1440): tabla de opciones 938px de ancho; cabecera `.mini-table` 41px; filas 48px (+1 de borde);
etiqueta en línea 309×40; ↑↓ 18×16 (`.pmoves`); Guardar 93×40; buscador `.search--sm`. A 1280 el panel mide 796px
y la tabla envuelve sin cortar texto (capturas). Sin texto encimado ni cortado; sin errores en consola (fixture).

## Pruebas

- **Spec nuevo** `tests/editor-propiedades.spec.js` (demo, 1440 y 1280; 3 pruebas × 2 anchos):
  1. Propiedad de selección de Omni («Tipo de Cliente»): h2, nombre interno, secciones, etiqueta deshabilitada,
     tipo; Activas (7) / Archivadas (8); cabeceras de la tabla; orden inicial; etiqueta, nombre interno, uso numérico;
     «Subir» deshabilitado en la primera; medidas 48 / 40 / 40; buscador; agregar (fila nueva con el foco, Activas (8)),
     renombrar «Cliente Final» → «Cliente final (obra)», bajar «Instalador», archivar «Desarrollador» (Archivadas (9),
     «Activar»), valor predeterminado (sin las archivadas), guardar (toast) → orden y opción nueva; **persistencia** al
     volver a abrir; Cancelar vuelve a la tabla; la **ficha** ofrece «--, Arquitecto, Instalador, …», «Opción de
     prueba», «Cliente final (obra)» y no «Desarrollador», y guarda la opción nueva.
  2. Propiedad personalizada («Tipo de cliente» de Empresas): etiqueta editable, tipo `enum`, reglas conservadas
     («Mostrar en el formulario de creación»), agregar «Mayorista», archivar «50 Top Glazier», predeterminado
     «Instalador», guardar; persistencia; **«Crear empresa»** pide la propiedad con «--, Instalador, Desarrollador,
     Arquitecto, Mayorista» e «Instalador» ya elegido.
  3. Propiedad gestionada en otra pantalla («Etapa del ciclo de vida»): sin gestor, con la nota y el enlace a
     `#obj-contacts:lifecycle`.
  **6/6 en verde** (`herramientas/spec.log`); `tests/tipos-de-campo.spec.js` (crear propiedad, 18 tipos) sigue en
  verde (`herramientas/spec-tipos-de-campo.log`).
- Capturas: `herramientas/capturas.spec.js` (+ `pw.config.js`, puerto 4531; FASE=antes antes de tocar código).
- Smokes (`herramientas/smokes/`): `smoke-custom-props`, `smoke-property-rules`, `smoke-props-picker`,
  `smoke-record-inline`, `smoke-preview-edit`, `smoke-preview-editor`, `smoke-create-contact`, `smoke-create-deal`,
  `smoke-create-ticket`, `smoke-adv-filters`, `smoke-all-filters`, `smoke-filter-chips`, `smoke-hubspot-properties`,
  `smoke-ticket-custom-props`, `smoke-deal-props`, `smoke-record-create`: **todos en verde**. (`smoke-hubspot-properties`
  comprueba que `options` conserva las 15 opciones del snapshot de HubSpot, ocultas incluidas: por eso `options` sigue
  siendo la lista completa y lo que se ofrece sale de `choices`.)
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  ver «Resultado de la suite» abajo.
- `npm run build` en verde (`herramientas/build.log`).

## Decisiones y límites (para Kimi)

- **Nombre interno de las opciones nuevas** = la etiqueta (único dentro de la propiedad): es lo que los registros de Omni
  guardan para las propiedades del catálogo (valor = etiqueta); en las de HubSpot con metadatos el valor original se
  conserva y solo cambia la etiqueta. Renombrar una etiqueta nunca cambia el valor guardado.
- **Etiqueta y grupo de las propiedades de Omni** quedan fijos: su nombre también vive en los campos propios de la ficha
  y en las columnas de las listas, y cambiarlo solo en el catálogo dejaría nombres distintos entre pantallas. La
  descripción sí se edita.
- **Reglas de las propiedades de Omni** las fija el sistema (como antes); las personalizadas las editan en el editor.
- **Opciones «Sí / No»** (casillas) no se editan; «Estado del lead» de Contactos tampoco (estados fijos con color).
- ↑↓ de la tabla son los mismos `.pmoves` de las tablas de etapas de Ajustes (DESIGN.md §5 los deja como pendientes
  comunes junto con el resto de caracteres usados como icono); el ⋮⋮ es el componente «Mover tarjeta» documentado.
- Persistencia en `account_settings` (toda la cuenta) cuando hay tabla; en modo demo (y en estas pruebas) en
  `localStorage`. No hay migración SQL nueva: se usa la tabla de ajustes que ya existe.
- Las listas construyen su mapa de propiedades al cargar la página: un cambio en Configuración se ve en las demás
  pantallas al abrirlas (igual que las propiedades personalizadas).

## Resultado de la suite

Suite oficial completa (322 pruebas, specs permanentes a 1440 y 1280, servidor fresco en el puerto 4465, 18.7 min;
`herramientas/suite.log`): **317 en verde, 5 rojos, ninguno de esta tarea.**
- `tareas-lista › visual` ×2 (44 px) y `tareas-ficha › visual` ×2 (8039 / 1849 px): por diseño de
  user-tareas-frontend-design (e7f5cd1), pendientes de aprobación y de regenerar sus bases.
- `datos-importar › visual` a 1280 (388 px): permitido por la tarea.
- Configuración (`ajustes-*`, `tipos-de-campo`, `vistas-registro-por-equipo`, `selector-propiedad-filtros`), las fichas
  y listas de los cinco objetos (editor en línea, editor de celda, filtros, paneles «Crear»), `frontend-*` y el resto
  de pantallas siguen en verde: **ninguna otra pantalla cambió** (la tabla de propiedades es la misma; el editor se abre
  al hacer clic y no tenía captura base).

## Qué falta / para decidir

1. Si se quiere permitir renombrar también las propiedades de Omni, haría falta que la ficha y las listas lean la
   etiqueta del catálogo en vez de sus listas propias (otra tarea).
2. Capturas base: ninguna pantalla con captura base cambia (el modal «Ver detalles» no tenía captura base); ver la suite.
