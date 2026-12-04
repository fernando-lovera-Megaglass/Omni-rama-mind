# Evidencia — user-selector-propiedad-filtros (3-dic-2026)

Pedido del usuario (3-dic-2026): al crear una vista personalizada y elegir la propiedad de un negocio, un menú donde
pueda buscar cualquier propiedad, con el icono del tipo. Problema (confirmado por Kimi y medido aquí): cada fila de
condición del editor de filtros usaba un `<select>` nativo sin buscador ni iconos — **142 opciones** en Negocios
(`herramientas/medidas-antes/negocios-<ancho>.json`) — y solo el popover «+ Agregar filtro» tenía buscador e iconos.

## Qué cambió

**(a) Componente nuevo `.psel`** (`src/property-select.js`, calcado del selector de propietario `.osel`): un `<button>`
real con `aria-haspopup="listbox"` / `aria-expanded` como trigger y el `<select>` nativo **oculto** (`.psel__native`,
absoluto, opacidad 0, sin eventos de puntero) como fuente de verdad: elegir una opción fija su `value` y dispara
`input` + `change` en él, así que la lógica de `filter-editor.js` (listener de `input` sobre `[data-k="key"]`) y de
`list.js` no cambió; los smokes que leen `select.value` siguen igual.

**(b) Trigger** (`.psel__btn`): 36px (la altura de la fila `.advc`), borde `--c-border` (`--c-link` al pasar el ratón
y abierto), icono de tipo de 15px en `--c-link` (`FIELD_ICONS`, según el `data-kind` de cada `<option>`) + etiqueta de la
propiedad + `.ico--arrow-down` 13px; «Propiedad…» en `--c-muted` sin clave.

**(c) Menú** (`.psel__panel`): bajo el trigger (`top: calc(100% + 4px)`, `left: 0`), ancho mínimo 260px (crece con las
etiquetas: 402px en Negocios), alto máximo 340px con desplazamiento, borde `--c-border`, sombra `0 8px 28px
rgba(0,0,0,.16)`, radio `--r-md`; **buscador siempre arriba** («Buscar propiedades…», filtra por etiqueta y por clave
sin acentos, como `strip()`); cabeceras de categoría (`.psel__cat`, los `<optgroup>` del select, con el estilo que
tenía `.allf__cat`); cada opción de 36px con el icono de tipo de 16px en `--c-link` + etiqueta; hover `--c-row-hover`;
la elegida con fondo `--c-tag-new`, 600 y ✓ `--c-link` a la derecha; «Ninguna propiedad coincide con la búsqueda.».
Teclado: escribir filtra, Enter elige la primera coincidencia, flechas recorren, Esc cierra (y clic fuera).

**(d) Dónde**: en `filter-editor.js` cada `<option>` de propiedad lleva `data-kind` (propia: `ownKindOf`; de registro
asociado: `assocKindGroup`; de eventos: `eventKindGroup`) y `render()` realza los tres selectores con
`enhancePropertySelects(container)`; cubre los filtros de las listas (contactos, empresas, negocios, tickets, tareas,
llamadas) y el editor de segmentos (`segment-editor.js` usa el mismo `createFilterEditor`; comprobado con captura y
spec), conservando los grupos/categorías actuales.

**(e) «+ Agregar filtro» unificado**: el popover propio (`.allf__pop`, `renderPropPop`, `togglePropPop`, `#allf-q`,
`[data-allf-prop]`) se retiró; ahora un `<select id="allf-prop" data-prop-select>` oculto con todas las propiedades
del objeto (con `data-kind`) se realza con el mismo componente en modo `.psel--pop` (el botón `#allf-add` existente es
el trigger, el menú cuelga bajo él) y su `change` llama a `addFilterFor(key)` (la condición va al último grupo, como
antes) y vacía el select. CSS del popover viejo eliminado (`.allf__pop`, `.allf__cat`, `.allf__prop`, `.allf__ico*`,
`.allf__empty`).

**(f) Editor de columnas**: sus filas (`.colopt`, bajo `#col-search`) no llevaban icono de tipo; ahora llevan el mismo
`FIELD_ICONS` a 16px en `--c-link` (`propertyIconHtml`), también en «Otras columnas» (141/141 con icono).

**(g) `DESIGN.md` §2**: fila nueva «Selector de propiedad (filtros)» justo después de «Selector de propietario» (clases,
medidas 36/36/34, buscador siempre visible, icono del catálogo en `--c-link`, select nativo oculto como fuente de
verdad, único componente para «+ Agregar filtro» y filas de condición, icono en el editor de columnas). No había
ninguna mención del popover que enmendar.

Medidas y tokens: 36 / 34 / 16 / 15 / 13px son las medidas documentadas (fila `.advc`, buscador de `.osel`, escala de
iconos de §3); espaciados `--sp-4/8/10` y `calc(--sp-8 + --sp-4)` (12px, como `.osel__opt`); colores `--c-link`,
`--c-border`, `--c-white`, `--c-text`, `--c-muted`, `--c-row-hover`, `--c-tag-new`; radios `--r-sm` / `--r-md`; la
cabecera de categoría conserva los 11px/600 que ya tenía `.allf__cat`; 260 / 340px documentados en la fila nueva
(como los 240 / 260 de `.osel`).

## Antes / después (Negocios, 1440 y 1280; `herramientas/medidas-*/negocios-<ancho>.json`)

| | Antes | Después |
|---|---|---|
| Fila de condición (`*-fila-condicion-*.png`) | `<select>` nativo visible, 191×36, 142 opciones, sin buscador ni iconos | botón `.psel__btn` 191×36, «Propiedad…», el select nativo oculto (misma fuente de verdad) |
| Menú abierto (`despues-menu-abierto-*`, `*-menu-zoom-*`, `*-menu-busqueda-*`) | (el desplegable nativo no se captura) | panel 402×340 bajo el trigger (+4px), borde `--c-link` en el trigger, buscador enfocado, **9 categorías, 141 opciones** de 36px con icono de 16px en `rgb(0, 97, 98)`; «impor» → Importe, Importe en moneda de la empresa, IDs de importación |
| Propiedad elegida (`*-fila-importe-*`, `despues-menu-elegida-*`) | el select muestra «Importe» | trigger con icono de moneda (15px) + «Importe»; al reabrir, la opción marcada (`--c-tag-new`, 600, ✓) |
| Propiedad de registro asociado (`*-propiedad-asociada-*`) | select nativo con las propiedades del contacto | el mismo selector con las categorías del contacto |
| «+ Agregar filtro» (`*-agregar-filtro-*`, `*-zoom-*`) | popover propio 360px (buscador + iconos de colores por grupo) | el mismo `.psel` colgado del botón (buscador, categorías, iconos en `--c-link`) |
| Editor de segmentos (`*-segmentos-*`) | select nativo | el mismo selector con buscador e iconos |
| Editor de columnas (`*-editor-columnas-*`) | filas sin icono | icono de tipo 16px `--c-link` en las 141 filas |

Dentro del cajón el cuerpo (`.drawer__body`, `overflow: auto`) se desplaza hasta mostrar el menú entero
(`herramientas/probe.log`: el panel queda dentro del cuerpo tras desplazarlo, a 1440 y 1280;
`despues-menu-abierto-desplazado-*.png`), como ya ocurría con el popover anterior. Sin texto encimado ni cortado.

## Pruebas

- **Spec nuevo** `tests/selector-propiedad-filtros.spec.js` (demo, 1440 y 1280; 4 × 2): trigger de 36 con borde y
  placeholder; select nativo con >70 opciones y valor ''; menú anclado (+4px, mismo x), ≥260 de ancho, ≤340 de alto,
  radio 8px, buscador visible y enfocado con su placeholder, ≥2 categorías, opciones de 36 con icono 16 en `--c-link`;
  «impor» + Enter → `amount` en el select, trigger «Importe» con icono de 15, operador habilitado, valor numérico; al
  reabrir la elegida marcada (`--c-tag-new`, 600, ✓); «zzzz» → «Ninguna propiedad coincide con la búsqueda.»; Esc
  cierra. Propiedad de registro asociado (Contacto › Correo) y «+ Agregar filtro» (`.psel--pop`: «etapa» → crea la
  condición `stage` en el último grupo y el select vuelve a ''). Editor de segmentos de negocios (Propietario). Editor
  de columnas: icono de 16 en `--c-link` en todas las filas. **8/8 en verde** (`herramientas/specs.log`).
- Specs existentes que usan el select de propiedad siguen en verde en el mismo servidor fresco: `radio-crear-vista`
  (`selectOption` sobre el select oculto), `filtro-pais-decoracion`, `selector-propietario` (26/26 en total).
- Smokes adaptados al nuevo selector (`herramientas/smokes/`): `smoke-all-filters` (popover → `.psel__panel`,
  `.psel__cat`, `.psel__opt[data-group]`, buscador), `smoke-deal-close`, `smoke-deal-props`, `smoke-custom-props`;
  y en verde sin cambios: `smoke-adv-filters`, `smoke-col-menu`, `smoke-segment-events`, `smoke-filter-chips`,
  `smoke-segments`, `smoke-calls-views`. **10/10 OK.**
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4447; `herramientas/suite.log`):
  **263 en verde, 7 rojos: 6 ya conocidos y 1 fantasma.**
  - `contactos.spec.js › Contactos — lista › visual` ×2 (4 px) y `bandeja` ×2 (17 px): ya conocidos; `datos-importar` ×2
    (4874 px): pendiente de aprobación de user-radio-crear-vista (radio de 16px), mismos píxeles que en esa tarea.
  - `workflow-editor › visual` a 1280 (192 px de bordes de letras): fantasma — ese editor no usa el editor de filtros
    ni el selector, y repetido solo en otro servidor fresco pasa (`herramientas/workflow-editor-rerun.log`).
  - Las pantallas que sí llevan el selector (listas, segmento-crear, llamadas) siguen en verde: el cajón de filtros y
    el editor de columnas no están abiertos en ninguna captura base. Ninguna otra pantalla cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. Capturas base: esta tarea no cambia ninguna (el cajón de filtros, el editor de segmentos con condiciones y el editor
   de columnas no están en ninguna base); siguen pendientes de aprobación las de tareas anteriores (contactos-lista,
   datos-importar y Bandeja).
2. El selector de objeto de la fila (`[data-k="assoc"]`: «Negocio (este registro)», «Contacto asociado»…) y el de
   operador siguen siendo `<select>` nativos: no estaban en el pedido (son listas cortas).
