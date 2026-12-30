# user-select-valor-buscador — desplegables de valor estilo HubSpot: tarjeta flotante con buscador

**Pedido del usuario (22-dic-2026, con captura de HubSpot; luz verde 29-dic-2026).** En HubSpot, al editar un valor
desplegable (p. ej. «Tipo de Cliente» en la lista) no sale un `<select>` nativo: sale una tarjeta flotante anclada al
campo con un buscador siempre visible arriba y las opciones debajo; la elegida lleva una palomita. Ese patrón en todo
Omni (editor de celda de las listas, editor de propiedad de la ficha y los selects nativos residuales: Crear negocio /
Crear ticket, etapa de lead, tarjetas de asociación, asistente de importación, Configuración). Absorbe
`gap-ui-selects-nativos-residuales`.

## Qué cambia

| Pieza | Antes | Después |
|---|---|---|
| `src/value-select.js` (nuevo) | — | Un solo cableado delegado para toda la página (`wireValueSelects`, desde `src/page.js`): en cualquier `<select>` de valor, el clic, Espacio, ↑ ↓ o una letra abren la tarjeta `.dsel__panel` (una sola, en `<body>`, `position: fixed`, anclada 4px bajo el campo —o encima si abajo no cabe— y siguiéndolo con `src/fixed-anchor.js`) con el buscador arriba (foco inicial, filtra etiqueta y valor sin acentos ni mayúsculas), los `<optgroup>` como cabeceras y la elegida con fondo `--c-tag-new`, 600 y la palomita `check` del catálogo. ↓ ↑ mueven la resaltada, Enter elige, Esc cierra y devuelve el foco al campo, clic fuera o Tab cierran. La lista nativa del navegador ya no se abre (`preventDefault` en `mousedown` / `keydown`). |
| El `<select>` | Campo cerrado y lista nativa. | **Sigue siendo el campo cerrado y la fuente de verdad** (mismo aspecto que hoy en cada contexto: 40px en `.field`, 44px en la celda, 48px `.ginput`, 28px `.acard-stage`, sin caja en `.lead__select`): elegir escribe el valor y despacha `input` + `change`, así FormData, `form.elements`, la validación, `selectOption` de las pruebas y las smokes no cambian. Mientras la tarjeta está abierta lleva `is-dsel-open` (borde `--c-link`). Un valor vigente que ya no está en las opciones sigue listado y elegible (lo añade `property-editor.js`). Quedan fuera los selects con selector propio (`.osel` propietario, `.psel` propiedad, `.ksel` tipo de campo), los `multiple`, los deshabilitados y los `data-native`. |
| `src/app.css` | — | `.dsel__panel`, `.dsel__search`, `.dsel__list`, `.dsel__cat`, `.dsel__opt` (`.dsel__text`, `.dsel__check`), `.dsel__empty`, `select.is-dsel-open`: calcados de `.osel__search` / `.osel__opt` (buscador 34px, opciones 36px, 12px de relleno, `--r-md`, sombra `0 8px 28px rgba(0,0,0,.16)`); en oscuro la sombra `.55` y el borde `#3a4756` de los demás paneles y el fondo `#1d3a40` de la elegida. |
| `src/record.js`, `src/list.js` | El editor de propiedad (ficha y vista previa) guardaba al salir el foco del formulario. | La tarjeta cuenta como parte del campo (como el calendario `.dpick__pop`): pasar el foco a su buscador no guarda ni cierra. |
| `DESIGN.md` | — | Fila nueva «Desplegable de valor con buscador» (anatomía, medidas, cuándo, comportamiento) y nota en «Campo de formulario». |

Por qué el select visible y no un botón repintado como `.osel`: los selects residuales viven en más de 40 contextos
con sus propias medidas (`.field`, `.ginput`, `.cellpop__input`, `.cd-input`, `.acard-stage`, `.lead__select`,
`.imp__map`, `.pmanage__select`…); replicar cada caja en un botón duplicaría decenas de reglas y movería las capturas
base. Con el select como campo cerrado nada cambia en reposo y la tarjeta es la misma en todas partes.

## Cómo probarlo en el demo (puerto 4174)

1. `npm run dev` en `app/` y abrir `http://localhost:4174/contacts/`: clic en la celda «Estado del lead» de un contacto
   → el editor de celda; clic en el campo → la tarjeta con el buscador arriba; teclear «conect» → queda «Conectado»;
   Enter → el campo cambia y «Guardar» se activa. Espacio sobre el campo también la abre; ↓ ↑ y Enter eligen; Esc la
   cierra sin cerrar el editor; clic fuera la cierra.
2. `http://localhost:4174/contacts/record/?id=1`: lápiz de «Estado del lead» → clic en el campo → tarjeta; elegir y
   «Guardar». En la columna derecha, «Etapa» del seguimiento de lead abre la misma tarjeta (se guarda al elegir).
3. `http://localhost:4174/deals/` › «Agregar negocios»: Pipeline, Etapa, Moneda y Prioridad abren la tarjeta dentro
   del panel lateral; elegir otro pipeline recarga las etapas como antes. Igual en Tickets › «Agregar tickets».
4. `http://localhost:4174/settings/#prefs-general`: Idioma, Divisa, Tema, Zona horaria… abren la tarjeta; en
   Objetos › Propiedades el selector de objeto también.
5. Tema oscuro (icono de la luna de la barra superior): la tarjeta con los tokens oscuros.

## Capturas (`{light,dark}-{1440,1280}-*.png`)

`antes-celda-select-cerrado` (el editor de celda con el select cerrado: en reposo nada cambia; la lista nativa que se
abría antes no aparece en las capturas del navegador), `despues-celda-tarjeta`, `despues-celda-filtrada` («pro»),
`despues-ficha-tarjeta`, `despues-etapa-lead-tarjeta`, `despues-crear-negocio-tarjeta` (panel con `transform`),
`despues-configuracion-tarjeta`.

## Pruebas

- `tests/select-valor-buscador.spec.js` (nuevo; 1440 y 1280, 8/8): celda de lista (anclaje `fixed`, buscador enfocado,
  todas las opciones, palomita en la elegida, filtro sin acentos, Enter, Espacio + ↓ + Enter, Esc con el editor abierto,
  clic fuera), ficha (elegir y Guardar), Crear negocio (anclaje correcto dentro del panel con `transform`, Esc solo cierra
  la tarjeta, cambiar de pipeline recarga las etapas), etapa de lead (persiste al recargar) y Configuración.
- Suite completa en servidor fresco (puerto 4731, `npx playwright test` con todos los specs, 1440 y 1280): **464 en verde /
  8 en rojo**, todos previos y ajenos a esta tarea (comprobados en un checkout limpio de HEAD): `contactos-lista` visual
  ×2 (base desfasada por la fusión c38845d), `calendario-propio` «celda de fecha de la lista» ×2 (busca `tr[data-id=1]`
  en la lista de negocios, que ya no está en la primera página desde que Negocios abre en «Todos negocios», 8854cc2),
  `kpis-sticky-scroll` y `tira-metricas-borde` de marketing ×2 (previos). **`tests/pantallas.spec.js` completo en
  verde**: ninguna captura base cambia (el campo cerrado se ve igual; la tarjeta solo aparece al abrirlo).
- Smokes: `smoke-create-deal`, `smoke-create-ticket`, `smoke-import`, `smoke-settings`, `smoke-col-menu`,
  `smoke-adv-filters`, `smoke-all-filters`, `smoke-bootstrap-failure` OK; `smoke-bulk` («contact actions») y
  `smoke-preview-panel` fallan igual en HEAD limpio, ajenas a esta tarea.
- `npm run build` en verde.
