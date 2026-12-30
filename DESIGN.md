# DESIGN.md — Sistema de diseño de Omni CRM (tal como está hoy en `mind`)

> **Fuente de verdad de la interfaz** (reglas del 23-nov-2026, CLAUDE.md punto 4).
> Documenta los tokens y componentes que **ya usa** el diseño actual de Omni: nada
> aquí es una propuesta. Todo cambio de UI usa estos tokens; prohibido escribir
> valores sueltos de color, tamaño o espaciado. Si una tarea necesita un valor que
> no existe, primero se documenta aquí (en la misma tarea) y luego se usa.
> Los valores se leyeron de `src/app.css` y se midieron en el navegador en modo
> demo (Playwright, 1440 px y 1280 px, 24-nov-2026). Las capturas base de cada
> pantalla están en `tests/pantallas.spec.js-snapshots/` y
> `tests/contactos.spec.js-snapshots/`.

## 1. Tokens (definidos en `src/app.css` `:root`)

### Tipografía
| Token | Valor | Uso |
|---|---|---|
| `--font-body` | "Lexend Deca", Helvetica, Arial, sans-serif | toda la app (`body`) |
| `--font-mono` | ui-monospace, SFMono-Regular, Menlo, monospace | datos tabulados: el área «Pega los datos» del asistente de importación (Paquete A, 14-dic-2026; la misma familia que ya usaban los bloques de código) |
| `--fs-xs` | 12.8px | metadatos, etiquetas `.tag`, avatares, títulos de carpeta |
| `--fs-sm` | 14px | texto base (`body`), tablas, formularios, botones, píldoras |
| `--fs-md` | 16px | títulos de tarjeta/sección, cabeceras de panel y modal |
| `--fs-lg` | 22px | título de página (`h1`, `.page-title`) |

Base: `body` 14px / interlínea 20px, color `--c-text`. Pesos usados: 400 (texto),
500 (etiquetas `.tag`, algunos títulos), 600 (botones, enlaces, títulos, chips),
700 (títulos de hilo en Bandeja, algunos encabezados). Interlíneas fijas: 20px
(texto), 28px (`h1`/`.page-title`), 24px (`.tag`).

### Colores (tema claro; el tema oscuro redefine los mismos tokens con `data-theme="dark"`)
| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--c-white` | #ffffff | #1c242e | tarjetas, paneles, campos, botones secundarios |
| `--c-text` | #333333 | #e6ebf0 | texto principal |
| `--c-dark` | #1f1f1f | #f2f5f8 | texto de énfasis, fondo del toast |
| `--c-link` | #006162 | #5ac8ca | enlaces, `.link-btn`, botón fantasma, badges |
| `--c-muted` | #8a8a8a | #93a1b0 | texto secundario (`.muted`), iconos apagados |
| `--c-bg` | #f5f5f5 | #12181f | fondo general |
| `--c-border` | #dfe3eb | #313d4b | bordes de tarjetas, campos, tablas, menús |
| `--c-nav` | #213343 | #0f141b | barra lateral, cabecera de `.drawer`, borde de `.pill` y `.search--pill` |
| `--c-nav-hover` | #2d3e50 | #1c242e | hover del menú lateral; barra oscura de los editores (workflows, secuencias y diseño del registro: `.wfe__bar`, `.seqed__bar`, `.ledit__bar`) |
| `--c-primary` | #ff5c35 | — | botón primario (naranja Omni), borde/texto del secundario |
| `--c-primary-dark` | #e04b27 | — | hover del primario |
| `--c-head` | #f5f8fa | #232d38 | encabezados de tabla, hover del botón fantasma |
| `--c-row-hover` | #f0f6f7 | #26313d | hover de filas |
| `--c-zebra` | = `--c-head` (#f5f8fa) | rgba(255, 255, 255, 0.04) | franja de la vista en zebra (filas pares de `.table--zebra`) |
| `--c-zebra-row-hover` | = `--c-soft` (#eaf0f6) | = `--c-soft` (#2a3542) | la fila SIN franja bajo el cursor con zebra activa: más fuerte que `--c-row-hover`, para que no haya duda de dónde está el cursor (pedido del usuario 19-dic-2026) |
| `--c-zebra-hover` | = `--c-soft-2` (#e6ebf0) | = `--c-soft-2` (#2e3947) | la franja bajo el cursor: un escalón más abajo que la franja y distinta de `--c-row-hover`, así la zebra se distingue también con hover (pedido del usuario 19-dic-2026, user-zebra-hover; intensidad subida de `--c-soft` a `--c-soft-2` a petición del usuario el mismo día) |
| `--c-tag-new` / `--c-tag-open` / `--c-tag-done` | #e5f5f8 / #fdf3e1 / #e5f8f6 | #1d3a40 / #3a3320 / #17332f | etiquetas de estado, fila seleccionada, barra masiva |
| `--c-soft` | #eaf0f6 | #2a3542 | hover suave, paneles secundarios, pistas |
| `--c-soft-2` | #e6ebf0 | #2e3947 | avatares neutros, píldoras |
| `--c-teal-soft` | #d6efec | #1d3a40 | selección con hover |
| `--c-paper` | #fafbfc | #1f2833 | previsualizaciones casi blancas |
| `--c-warn` | #f5a623 | #f0b86a | ámbar de aviso |

**Regla:** nunca un color literal (`#xxx`, `rgb()`) en un componente; siempre el
token. El tema oscuro redefine los tokens: un literal rompe el modo oscuro.

### Espaciado
`--sp-2` 2px · `--sp-4` 4px · `--sp-8` 8px · `--sp-10` 10px · `--sp-16` 16px ·
`--sp-20` 20px · `--sp-24` 24px · `--sp-32` 32px. (No existen `--sp-12` ni `--sp-48`:
si se usan, la propiedad se anula entera. Las 82 declaraciones de `app.css` que los
usaban se limpiaron el 27-nov-2026 (tarea user-espaciado-fantasma-sp12) sin cambio
visual; un 12px se escribe `calc(var(--sp-8) + var(--sp-4))` hasta que el usuario
decida.)

### Radios
`--r-sm` 6px (botones, campos, menús, chips) · `--r-md` 8px (tarjetas, paneles,
modales) · `--r-pill` 9999px (píldoras, etiquetas, badges) · 50 % (avatares,
botones redondos).

### Sombras (valores literales que usa `app.css`; no hay token)
`0 8px 28px rgba(0,0,0,.16)` y `.18` (menús, menú de usuario) · `-8px 0 28px
rgba(0,0,0,.2)` (paneles laterales) · `0 16px 48px rgba(0,0,0,.3)` (modales) ·
`0 4px 12px rgba(0,0,0,.12)` y `0 2px 8px rgba(0,0,0,.08)` (tarjetas flotantes) ·
`0 8px 28px rgba(0,0,0,.28)` (toast) · `inset 0 0 0 1px var(--c-nav)` (píldora activa).

### Estructura
`--nav-w` 72px (barra lateral plegada) · `--nav-w-open` 220px (desplegada) ·
`--topbar-h` 56px (barra superior, relleno 0 24px) · `.content` relleno 24px 32px
32px · `.page-head` separación 16px, margen inferior 16px.

**Ficha de registro (`.record`)**: cuadrícula de tres columnas con separación
`--sp-16`: `300px minmax(560px, 1fr) 300px`. **Laterales de 340px a partir de
1440px de ventana** (aprobado por el usuario, 27-nov-2026): `@media (min-width:
1440px)` pone `340px minmax(560px, 1fr) 340px`; a 1440px el centro queda en 592px
(1440 − nav 72 − márgenes 64 − 2×340 − 2×16), nunca por debajo de su mínimo de
560px (cabrían desde 1408px; el corte coincide con el de las tres columnas). Por
debajo de 1440px la derecha se apila bajo el centro y la izquierda sigue en 300px;
una lateral plegada mide 44px. Regla completa por ancho de ventana (los 4 módulos:
contactos, empresas, negocios, tickets, y la ficha de tarea):

| Ancho de ventana | `.record` (`grid-template-columns`) | Centro | Nota |
|---|---|---|---|
| < 1440px | `300px minmax(560px, 1fr)`, la derecha apilada bajo el centro | 768px a 1280 | como hasta ahora |
| 1440px – 1919px | `340px minmax(560px, 1fr) 340px` | 592px a 1440 | aprobado 27-nov-2026 |
| ≥ 1920px | `440px minmax(560px, 1fr) 440px` | 864px a 1920 · 1504px a 2560 (la separación `--sp-16` vale 20px en la densidad Grande) | **aprobado por el usuario 15-dic-2026 tras un preview (pantallas de 27 pulgadas o más), ronda user-ficha-440**; `@media (min-width: 1920px)` |

Una lateral plegada mide 44px a cualquier ancho (`.is-left-collapsed` /
`.is-right-collapsed`). Nada más depende del ancho fijo de la lateral: las tarjetas
`.assoc-card` y los seis botones `.quick` (`flex: 1 1 0` desde 1440px) toman el ancho
de su columna, y los valores largos (correo, dominio) aprovechan el aire sin recortarse;
el panel de vista previa `.preview` es fijo de 410px y no usa esta cuadrícula; el editor
de diseño `.ledit__cols` sigue a la ficha (440px a partir de 1920px, ver la tabla siguiente).

### Reglas por ancho de ventana (pantallas de 27 pulgadas o más; pedido del usuario 15-dic-2026, ronda user-pantallas-27)
A partir de **1920px** de ventana (la densidad Grande de la escala de tokens) estas
pantallas aprovechan el ancho sin estirar los campos; por debajo de 1920px nada cambia
(las capturas base corren a 1440 y 1280). Un solo bloque `@media (min-width: 1920px)`
en `src/app.css`, junto al de la ficha:

| Pantalla | Regla | < 1920px | ≥ 1920px |
|---|---|---|---|
| Ficha de registro | `.record` (tabla anterior) | 300 / 340 laterales | `440px minmax(560px, 1fr) 440px` (ronda user-ficha-440) |
| Configuración | `.gform` (columna de formularios de Perfil, Correo, cuenta…) | `max-width: 580px` | `max-width: 720px`; los campos `.ginput` siguen al 100 % de la columna (720px, nunca a lo ancho de la ventana) |
| Bandeja de entrada | `.inbox` + `.inbox__thread` | `340px minmax(0, 1fr) 300px`; el hilo ocupa toda su columna | `340px minmax(0, 1fr) 400px` (panel de contacto y acciones a 400px); el hilo (cabecera, mensajes y editor de respuesta) crece hasta **1400px** y se centra en su columna (`justify-self: center`): 1108px a 1920, 1400px a 2560 |
| Editor de diseño del registro | `.ledit__cols` (espejo de la ficha) | `340px minmax(560px, 1fr) 340px` (apilado por debajo de 1272px) | `440px minmax(560px, 1fr) 440px`, los mismos anchos que la ficha |
| Asistente de importación | `.imp__body` (pasos, tarjetas, zona de carga, mapeo) | `max-width: 1040px` centrado | `max-width: 1200px` centrado; la zona de carga y la tabla de mapeo crecen con él sin desplazamiento propio |

Las listas (`.table-wrap`) no cambian: conservan su desplazamiento horizontal. Ninguna
tira ni recuadro gana desplazamiento propio con estas reglas.

### Escala por tamaño de pantalla (aprobada por el usuario, 27-nov-2026)
La interfaz escala entera según el ancho de la ventana, moviendo **solo tokens** en
`:root` — nunca valores sueltos por componente. Tres densidades:

| Densidad | Ancho de ventana | Ajuste de tokens |
|---|---|---|
| Compacta | ≤ 1180px | ≈ −10 %: `--fs-sm` 13px, `--fs-xs` 12px, `--sp-16` 12px, `--sp-10` 8px, `--sp-8` 6px; logos `.assoc__logo` 24px |
| Normal (referencia) | 1280–1919px | los tokens tal como están en esta tabla; **aquí corren las pruebas y las capturas base** |
| Grande | ≥ 1920px | ≈ +14 %: `--fs-sm` 16px, `--fs-xs` 14px, `--sp-16` 20px, `--sp-10` 12px, `--sp-8` 10px; logos `.assoc__logo` 32px |

Se implementa con dos media queries sobre `:root`:
`@media (max-width: 1180px)` y `@media (min-width: 1920px)`.

Reglas:
- **Todo escala parejo**: las tarjetas del centro de la ficha (`.card`) se ajustan de la
  misma manera que las tarjetas laterales (`.assoc-card`), y lo mismo tablas, botones y
  campos — porque todos salen de los mismos tokens.
- A 1280px y 1440px nada cambia: las capturas base de Playwright siguen válidas.
- La densidad compacta de esta regla solo ajusta **medidas** (fuentes, espaciados,
  tarjetas). Cambios de disposición para pantallas chicas (columnas que se apilan, menús
  que colapsan) son una fase aparte que requiere su propia aprobación.

## 2. Componentes base: medidas reales

Alturas, rellenos y tamaños tal como se renderizan hoy (`src/app.css` + medición en
el navegador). Donde una pantalla usa un valor distinto, está en la sección 3.

**Regla general (aprobada por el usuario, 30-nov-2026): todo botón o control interactivo
de la app sale de ESTA tabla o del catálogo de iconos (§3). Ninguna pantalla inventa
botones sueltos con estilos propios (glifos de texto como «↶», cajas con bordes o sombras
fuera de lo aquí definido, alturas fuera de 40/32/26px). Si una pantalla necesita un
botón que no existe, primero se documenta aquí y luego se construye.**

| Componente | Clases | Alto | Relleno | Fuente | Radio | Colores / notas |
|---|---|---|---|---|---|---|
| Botón | `.btn` | 40px | 0 16px | 14px / 600 | `--r-sm` | borde 1px transparente; `inline-flex`, centrado, sin salto de línea |
| Botón pequeño | `.btn.btn--sm` | 32px | 0 10px | 14px / 600 | `--r-sm` | fichas de registro, tablas de marketing, bandeja |
| Botón píldora | `.btn.btn--pillx` | 40px | 0 20px | 14px / 600 | `--r-pill` | cabeceras de listas (Agregar contactos/empresas…), ancho 100 % cuando es `.btn--block` |
| Primario píldora | `.btn--primary.btn--pillx` | 40px | 0 20px | 14px / 600 | `--r-pill` | **variante oficial aprobada por el usuario (25-nov-2026)**: fondo `--c-link` (verde azulado), hover `#004d4e`; es el «Agregar contactos/empresas/negocios/tickets/tareas» de las listas |
| Botón píldora borde | `.btn.btn--pill` | 40px | 0 16px | 14px / 600 | `--r-pill` | fondo `--c-white`, texto y borde `--c-link`; es el «Acciones ▾» de las cabeceras de lista |
| Peligro | `.btn.btn--danger` | 40px | 0 16px | 14px / 600 | `--r-sm` | fondo `#d94c53`, texto `--c-white`; confirmaciones de borrado en modales |
| Primario | `.btn--primary` | — | — | — | — | fondo `--c-primary`, texto `--c-white`; hover `--c-primary-dark` |
| Secundario | `.btn--secondary` | — | — | — | — | fondo `--c-white`, texto y borde `--c-primary` |
| Fantasma | `.btn--ghost` | — | — | — | — | fondo `--c-white`, texto `--c-link`, borde `--c-border`; hover `--c-head` |
| Botón enlace | `.link-btn` | alto del texto (18px) | 0 | 14px / 600 | — | texto `--c-link`, sin borde ni fondo («+ Agregar», «Ver todos») |
| Botón de icono | `.icon-btn` | 32 × 32px | — | 18px | `--r-sm` | con `.ico` dentro, fondo transparente |
| Botón de icono redondo | `.icon-btn.icon-btn--round` | 40 × 40px | — | 16px | 50 % | barra de herramientas de listas (vista panel/tabla, engranaje, plegar). **Regla de centrado (30-nov-2026): el botón es `inline-flex` con `align-items` + `justify-content: center` — el glifo queda centrado ópticamente SIEMPRE, nunca sobre la línea de texto (`display: block`); la variante `--sm` (32px) lleva glifo de 15px.** Aplica a TODOS los usos: barra de listas, «Personalizar» del panel de vista previa, engranajes de `.assoc-card`. «Mostrar u ocultar filtros» (`#collapse-btn`, 14-dic-2026): dentro va `.collapse-ico` con `chevron-up` / `chevron-down` del catálogo (16px, `--c-muted`), centrado por el `inline-flex`; antes era el glifo «︿ / ﹀», descentrado por las métricas de la fuente |
| Botón de icono pequeño | `.icon-btn.icon-btn--sm` | 32 × 32px | — | 15px | `--r-pill` (redondo) | «+» y «✎» de la fila de filtros, acciones de la ficha; misma regla de centrado que el botón redondo (30-nov-2026): `inline-flex` centrado y glifo (`.ico` o `svg`) de 15px |
| Botón de icono xs | `.icon-btn.icon-btn--xs` | 22 × 22px | — | 14px | `--r-sm` | acciones discretas dentro de tarjetas (regenerar resumen, mover) |
| Botón de acción de ficha | `.quick` + `.quick__ico` | 64px; 56px de ancho con laterales de 300px (dos filas, separación `--sp-8`) · **≥ 1440px y en el panel de vista previa (`.preview__quick`, 28-nov-2026)**: los seis en una sola fila, `flex: 1 1 0`, separación `--sp-4` (aprobado 27-nov-2026) | 4px 0 | 12.8px / 600 | — | columna: icono redondo de 36px con borde `--c-border` arriba (glifo de 18px; 20px, el de la escala, a ≥ 1440px) y etiqueta `--c-link` abajo; Nota, Correo, Llamar, Tarea, Reunión, Más; iconos de línea 24×24 trazo 1.8px (`action-icons.js`) |
| Fila de propiedad (ficha, columna izquierda, y «Acerca de» del panel de vista previa) | `.record__left .props__row`, `.preview .props__row` (`dt` etiqueta + `dd` valor) | 69px con un valor de una línea (20 + 8 + 20 + 2×10 + borde) | `--sp-10` 0 | etiqueta 12.8px `--c-muted`; valor 14px | — | aprobado 27-nov-2026: `--sp-8` entre etiqueta y valor; borde inferior 1px `--c-border` (la última sin borde); lápiz `.props__edit` al pasar el ratón. Fuera de la ficha (vista previa de listas, bandeja, ajustes) `.props__row` conserva 8px 0 y 2px entre etiqueta y valor. **Pipeline del negocio** (pedido por el usuario, 4-dic-2026): editable en la ficha (select de los pipelines reales, `dealPipelineDefs`) y en la celda de la lista, con un solo select de pipelines; al cambiar de pipeline la etapa pasa sola a la etapa inicial (primera abierta) del pipeline destino, sin preguntar (corrección del usuario, 4-dic-2026); la barra de etapas se redibuja marcándola y la cronología registra «Pipeline cambiado de X a Y y etapa de A a B» |
| Fila de tarjeta de asociación (ficha, columna derecha, y panel de vista previa) | `.record__right .assoc-card__row`, `.preview .assoc-card__row` | 40px con un valor de una línea (20 + 2×10) | `--sp-10` 0 | 14px | — | aprobado 27-nov-2026: etiqueta `.muted` + valor o enlace (+ copiar), separación `--sp-8`; la etiqueta no se parte (regla 1); la tarjeta `.assoc-card` separa sus filas 6px |
| Barra de pestañas de ficha | `.rtabs` > `.rtabs__tab` (+ `.rtabs__more` «Más», `.rtabs__custom` «Personalizar») | 52px | 0 `--sp-4` | 12.8px / 400 (activa 500; Personalizar 600) | `--r-md` | aprobado 27-nov-2026: fondo `--c-head`, activa `--c-white`, separadores 1px `--c-border`; `flex: 1 0 auto` (se estiran a llenar la barra, nunca encogen bajo su texto); las que no caben pasan a «Más» (`record.js` las mide). A 1440px las cinco pestañas (Información destacada, Descripción, Actividades, Información avanzada, Personalizar) suman 573px y caben en el centro de 592px; en el editor de diseño del registro va en línea (margen inferior 0) para «Editar diseño / Configuración» y para las pestañas de la página en edición (28-nov-2026) |
| Pestañas del panel de creación («Crear negocio / Crear ticket») | `.adrawer__tabs` > `button` | 48px | 0 | 16px (activa 500) | — | borde inferior 4px transparente, activa `--c-nav`; margen lateral 40px, cada pestaña `flex: 1` (se reparten la barra); variante propia del asistente, distinta de la barra de ficha `.rtabs` (documentado 30-dic-2026, auditoría UI) |
| Campo de formulario | `.field` (label > span + control); `.field input:not([type="radio"]):not([type="checkbox"])`, `.field select` | 40px | 0 10px | 14px | `--r-sm` | borde 1px `--c-border`, etiqueta arriba y control abajo; `textarea` 98px (importación). **Regla general (3-dic-2026): la altura de 40px es solo de los campos de texto y los selectores; un radio o una casilla dentro de `.field` (o de cualquier regla parecida con altura fija, p. ej. `.advc input`) conserva su tamaño propio.** Desde el 29-dic-2026 un `select` de valor no abre la lista nativa del navegador: abre el «Desplegable de valor con buscador» (fila más abajo) |
| Botón de opción (radio) (aprobado por el usuario, 3-dic-2026) | `.radio` (label: borde 1px `--c-border`, `--r-sm`, relleno `--sp-10`, separación `--sp-10`; elegido: borde y fondo `--c-link` / `--c-tag-new`) > `.radio input[type="radio"]` | 16 × 16px (círculo) | — | 14px (+ `small` 12.8px `--c-muted`) | 50 % (nativo) | `accent-color: var(--c-link)` (punto del color de enlace), `flex: none`, nunca hereda la altura de los campos de texto; el mismo radio de 16px que `.ocheck--sm input` y la casilla de tabla `.table__check input`; los de Ajustes (`.oradio`, `.ocheck`) son de 20px. Usado en «Crear vista» (Compartir con), el asistente de importación y el editor de segmentos |
| Buscador | `.search` + `.search input` + `.ico--search` 16px | 32px | 0 10px | 14px | `--r-sm` | ancho 300px, borde `--c-border` |
| Buscador píldora (listas) | `.search.search--pill` | 40px | 0 16px | 14px | `--r-pill` | ancho 260px, borde `--c-nav` |
| Buscador compacto (Configuración, propiedades, pipelines, usuarios, plantillas de marketing) | `.search.search--sm` | 32px | 0 10px | 14px | `--r-sm` | ancho 220px, borde `--c-border`; a todo el ancho bajo 880px (documentado 30-dic-2026, auditoría UI) |
| Tabla | `.table`; `th` / `td` | th 44px · td 48px | 0 16px | 14px | — | ancho mínimo 1040px, cabecera `--c-head`, hover de fila `--c-row-hover`, fila seleccionada `--c-tag-new`; Celda vacía: «--» en `--c-muted` (regla HubSpot); **el nombre vacío de un registro importado también se muestra como «--» pero sigue siendo el enlace a la ficha** (`EMPTY_NAME` / `linkName` de `src/list.js`, pedido del usuario 29-dic-2026); celdas de dos líneas crecen (60–65px). **Vista en zebra** (engrane › «Vista en zebra», `.table--zebra`): filas pares con la franja `--c-zebra`; bajo el cursor la fila sin franja usa `--c-zebra-row-hover` (más fuerte que el `--c-row-hover` normal, pedido del usuario 19-dic-2026) y la fila con franja `--c-zebra-hover` (un escalón más abajo), de modo que la zebra se distingue también con hover; vista previa y selección siguen ganando; la primera columna fija hereda el fondo de la fila (19-dic-2026, user-zebra-hover). **Anchos de columna y desplazamiento horizontal de las 5 listas** (`.table--fixed` dentro de `.table-wrap`, `fitColumns()` / `fittedWidths()` de `src/list.js`; pedido del usuario 15-dic-2026, user-listas-scroll-x, que deshace el ajuste con elipsis del Paquete C): cada columna conserva su ancho natural legible por tipo (primera 280, correo 270, web / dominio / empresa 240, propietario 220, teléfono 200, fecha 180, número 160, resto 190; mínimo 80 al arrastrar) y **nunca se encoge para forzar el ajuste**. Si las columnas caben, la última toma el sitio que sobra y no hay barra; si no caben, la tabla es más ancha que su contenedor y `.table-wrap` se desplaza en horizontal (`overflow-x: auto`, barra fina visible al desplazar; `.is-overflowing` activa las columnas fijas de la izquierda y la sombra del «+» de la cabecera). La cabecera de la tabla se desplaza con sus columnas; la cabecera de página y la tira de métricas (pegajosas) no cambian |
| Tabla compacta | `.table--compact` th / td | 36px | 0 16px | 14px | — | avatares de 24px dentro |
| Tabla en panel | `.table.table--fit` (dentro de `.table-wrap`) | th 44px · td 48px (crecen al envolver) | 0 16px | 14px | — | la misma tabla sin su ancho mínimo de 1040px, para los paneles de Ajustes (el panel mide 956px a 1440 y 796px a 1280); sus celdas envuelven en vez de desbordar; lista de vistas de registro (28-nov-2026) |
| Tabla de usuarios (Configuración › Usuarios y equipos; pedido del usuario 29-dic-2026 con captura de HubSpot, user-vista-usuarios-hubspot) | `.uviews.views` > `.views__tabs` > `.views__tabwrap` > `.views__tab` (`.badge` con el conteo + nombre) + `.views__add` «+ Agregar vista (n/50)» + `.views__all` «Todas las vistas» · `.pchips.pchips--users` > `.qchipwrap` (`.qchip` + `.qchip__x` cuando está aplicado) + «+ Agregar filtro rápido» (`.qchip` con menú) + «Filtros avanzados» (`.qchip` con `.ico--filter`) + «Borrar filtros» (`.link-btn`) · `.ptoolbar` (`.search--sm` «Buscar nombre o dirección de correo» + `.ptoolbar__right`: conteo, «Editar columnas» y «Exportar vista» `.btn--outline.btn--sm`) · `.mini-table.stable.proptable.utable` | pestañas 44px · chips 36px · botones 32px · filas de la tabla las de `.stable` | las de cada componente | 14px · insignia 11px | `--r-sm` | **Columnas** (en este orden): casilla · Nombre (`.uname`: avatar `--sm` + nombre `.olink` + etiqueta Superadministrador) · Correo (`.uemail`, columna propia, sin cortar) · Equipo predeterminado (texto; «--» en `--c-muted` sin equipo) · Equipos adicionales (`.rvchip` por equipo; «--» sin ninguno) · Acceso · Licencia · Último acceso · Estado (`.tag`) · Acciones. «Editar columnas» muestra u oculta todas menos Nombre y Acciones y se guarda por navegador (`crm:users:columns`). **Vistas**: las estándar «Usuarios activos» (predeterminada: activos e invitaciones pendientes), «Todos los usuarios», «Invitación pendiente» y «Desactivados»; «+ Agregar vista» guarda filtros, búsqueda y columnas (`crm:users:views`, hasta 50); cada pestaña lleva la insignia `.badge` con cuántos usuarios cumplen la vista. **Modelo**: `u.team` es el equipo predeterminado y `u.additionalTeams` (arreglo de nombres) los adicionales; el filtro «Equipos» encuentra al usuario por cualquiera de los dos; los editores (Crear usuario, Editar usuario › Setup) eligen el predeterminado en un desplegable y los adicionales con casillas `.ocheck--sm` |
| Lista de vistas de registro (Ajustes › Objetos › «Personalización de registros»; la abre «Personalizar» de la ficha, 28-nov-2026) | `.rvbar` (`.search` + `.btn--primary.btn--pillx` «Crear vista de equipo») + `.table.table--fit.rvtable` + `.spager` | filas de 48px | — | 14px | — | columnas: nombre (`.olink` al editor `/layout/?type=…&view=…&from=settings`), equipos (`.tag`; `.tag--done` = el equipo de la persona, que es la vista que ve), última actualización real (fecha + quién; «—» si la predeterminada nunca se guardó), acciones (`.icon-btn--round` con el icono de línea `more` 16px + `.menu`: editar, cambiar nombre, asignar equipos, clonar, eliminar; la predeterminada solo editar y restablecer). «Crear vista de equipo» pide nombre + equipo (modal) y abre el editor con esa vista; el editor muestra el nombre de la vista en edición y «Asignar equipos» ofrece los equipos de Usuarios y equipos. Las vistas de equipo persisten en `record_views` (`supabase/record_views.sql`); la ficha muestra la vista asignada al equipo de la persona y, si no hay, la predeterminada |
| Editor de propiedad (Configuración › Propiedades; pedido del usuario, 9-dic-2026) | `.pedit` > `.pedit__back` («‹ Propiedades de …», `.link-btn`) + `.shead.pedit__head` (h2 = etiqueta; `.muted` con tipo, nombre interno `.pedit__key` y origen; `.pedit__usage` «Se usa en N registros (%)») + `form.peditor.pmanage#prop-editor` > `.pedit__section` × 3 («Detalles», «Tipo de campo», «Reglas y acceso»; h3 16px/600) + `.gsave` (Guardar `.btn--primary` / Cancelar `.btn--ghost`). Gestor de opciones `.popts` (solo propiedades de selección editables): `.popts__bar` con `.ptabs.ptabs--sub.popts__tabs` (Activas (n) / Archivadas (n)), `.search.search--sm.popts__search` («Buscar opciones») y «+ Agregar opción» (`.link-btn`); tabla `.mini-table.stable.ptable.ptable--options` (`data-dnd`) con una fila por opción: `.phandle` (⋮⋮ `.card__grip` arrastrable + ↑↓ apilados `.pmoves .icon-btn` de 18 × 16px, los mismos de las tablas de etapas de Ajustes), etiqueta editable en línea `.popts__label`, nombre interno `.popts__value` (`--c-muted`), «Se usa en» (`td.num`), Archivar / Activar / Quitar (`.link-btn`); fila archivada `.is-archived` en `--c-muted`; nueva `[data-new]` con `.tag--new` «Nueva · se crea al guardar»; `.popts__hint`; debajo, «Valor predeterminado al crear registros» (`.field` + `select[name="default"]`) | cabecera `.mini-table th` (relleno `--sp-10` `--sp-8`, `--fs-xs` mayúsculas `--c-muted`, como las demás tablas de Ajustes) · filas 48px · campos y etiqueta en línea 40px · botones 40px | contenedor `--sp-24` `--sp-24` `--sp-32` · secciones `--sp-16` 0 `--sp-24` · cuadrícula `.pgrid` 2 columnas `--sp-16` `--sp-24` (Descripción a todo el ancho `.pgrid__full`) · barra `--sp-16` | título 22px/600 (título de página); h3 16px/600; campos y celdas 14px; pistas `--fs-xs` `--c-muted` | `--r-md` (contenedor y tabla) · `--r-sm` (campos) | Se abre al hacer clic en el nombre de **cualquier** propiedad de la tabla (`data-prop-open`) o en «Editar» de su menú; sustituye al modal mínimo «Ver detalles». Propiedades de Omni: etiqueta, grupo y tipo fijos (campos deshabilitados con fondo `--c-head`), descripción editable; personalizadas: todo editable (tipo con el selector de tipos `#prop-kind`). Opciones editables en las propiedades de selección que no son de solo lectura; las que gestiona otra pantalla (etapa del ciclo de vida, pipelines y etapas / estados de negocios y tickets, estado del lead) muestran la nota `.popts__managed` con su enlace. Persistencia en `src/property-options.js` (account_settings / localStorage): el catálogo queda como base y los cambios ganan en la ficha (`fieldFor`), el editor de celda y los filtros de las listas, la barra masiva y los formularios de creación (opciones activas + valor predeterminado); las opciones archivadas no se ofrecen pero el valor guardado de un registro sigue mostrándose con su etiqueta (`optionLabel`) |
| Icono | `.ico` | 20 × 20px | — | — | 4px | `currentColor`; 20px en barra lateral y acciones, 16px en buscador, filtro, vista panel/tabla y barra superior |
| Píldora | `.pill` | 40px | 0 16px | 14px / 400 | `--r-pill` | borde 1px `--c-nav`; `.is-set` fondo `--c-teal-soft`; `.pill--xs` 36px y relleno 0 4px |
| Chip de filtro | `.qchip` | 36px | 0 8px | 14px / 600 | `--r-sm` | sin borde, hover `--c-head`, caret a la derecha |
| Etiqueta | `.tag` (+`--done`, `--open`, `--none`) | 24px | 0 10px | 12.8px / 500 | `--r-pill` | fondos `--c-tag-*` |
| Avatar | `.avatar` | 32 × 32px | — | 12.8px / 600 | 50 % | iniciales con color por nombre; `.avatar--xs` 24px (10px), `.avatar--sm` 24px, `.avatar--lg` 64px (20px); barra superior 28px. **Con foto de perfil** (`.avatar--img`, pedido del usuario 15-dic-2026, user-avatar-topbar): la misma circunferencia y tamaño, la foto recortada en círculo como imagen de fondo (`cover`, centrada) y sin iniciales; una sola fuente para todos los avatares del usuario actual (barra superior, menús de propietario, asignaciones, equipos, Perfil): el registro `src/avatars.js`, que al cargar cada página toma la foto de `profiles.avatar_url` (Supabase Storage) o del perfil guardado en Configuración (`crm:profile.avatar`: `user_settings` con sesión, `localStorage` en modo demo). Cada avatar pintado lleva `data-avkey` y, con el evento `crm:avatar`, cambia en caliente a la foto al subirla o vuelve a las iniciales al quitarla, sin recargar |
| Badge | `.badge` | 18px (mín. 18px de ancho) | 0 5px | 11px | `--r-pill` | fondo `--c-link`, texto `--c-white` |
| Tarjeta | `.card` | — | 20px | 14px | `--r-md` | borde 1px `--c-border`; las tarjetas de ficha usan 16px 20px. **Es el mismo componente en toda la app**: misma cabecera (`.card__head` + `.card__title` 16px/600), mismo borde y radio donde aparezca |
| Tarjeta ancha | `.card.card--wide` | — | — | — | — | ocupa dos columnas de la cuadrícula de la ficha (`grid-column: span 2`); el usuario la agranda o reduce |
| Mover tarjeta | `.card__grip` | — | 2px 5px | 13px | `--r-sm` | «⋮⋮» en la esquina superior izquierda, visible al pasar el ratón; `draggable`, reordena las tarjetas de la ficha; la que se arrastra queda al 40 % de opacidad; también las tarjetas del editor de diseño del registro (`.card.lcard`, 28-nov-2026) |
| Plegar tarjeta | `.card__toggle` + `.card.is-collapsed` | — | 2px 6px | 14px | `--r-sm` | pliega la tarjeta dejando solo la cabecera |
| Tarjeta de asociaciones | `.assoc-card` + `.assoc-card__head` + `.assoc__logo` 28px (+ `.assoc-card__label` `.tag--done` «Principal», `.assoc-more` «Ver todos…») | — | `--sp-16` | 16px / 600 título | `--r-md` | columna derecha de la ficha (Contactos, Empresas, Negocios…): título con conteo, «+ Agregar» (`.link-btn`) y engranaje (`.icon-btn--sm`), filas con logo/avatar de 28px; borde 1px `--c-border`, separación entre tarjetas `--sp-10`. **El panel de vista previa de las listas usa esta misma tarjeta** (28-nov-2026): cabecera, filas (`src/assoc-card.js`, el mismo catálogo y valores que la ficha), etiqueta «Principal» y «Ver todos», sin las acciones de la ficha (desasociar, etapa editable) |
| Línea de tiempo de actividades (aprobada por el usuario, 28-nov-2026) | `.tl` > `.tl__group` / `.tl__item` (+ `.tl__node`, `.tl__title`, `.tl__meta`) | nodo 28 × 28px | entrada `--sp-8` 0 con sangría 36px (estructural) · grupo `--sp-16` 0 `--sp-8` | grupo `--fs-xs` / 600 mayúsculas `--c-muted` · título `--fs-sm` / 500 (enlace `--c-link` 600) · meta `--fs-xs` `--c-muted` | nodo `--r-pill` | línea vertical continua de 2px `--c-border` a 13px del borde izquierdo; nodo: círculo `--c-white` con borde 1px `--c-border` y glifo de línea de 16px en `--c-link` según el tipo de actividad (correo, llamada, nota, reunión, tarea — `action-icons.js`); el estado va en `.tag` del sistema; grupos por fecha («Hoy», «Ayer», «<Mes> <año>»). Vive DENTRO de la tarjeta única «Actividades recientes» (centro de la ficha, panel de vista previa y cronología): no crea tarjetas extra. Implementación única en `src/timeline.js` (28-nov-2026): la tarjeta muestra las 5 entradas más recientes y el panel 3, con el título enlazado a la entrada en la pestaña Actividades (`#activity=<clave>`); la cronología completa añade al mismo `.tl__item` el botón que lo despliega (`.tl__head` + `.tl__chev`), `.tl__text`, `.tl__detail`, `.tl__tags`, el menú `.tl__actions` y la entrada fijada `.tl__item--pinned` (fondo `--c-tag-open`, borde `--c-warn`, `--r-md`); sin entradas, `emptyStateHtml` compacto |
| Panel lateral | `.drawer` > `.drawer__panel` | 100 % | cabecera 16px 24px · pie 16px 24px | título 16px / 600 | — | ancho 420px, cabecera fondo `--c-nav` y texto `--c-white`, sombra `-8px 0 28px rgba(0,0,0,.2)`. **Escape cierra el cajón o diálogo abierto de las listas** (`.drawer.is-open`: Editar columnas, Crear vista, Todas las vistas, Información de la columna, Filtros avanzados, Crear…, acciones; Paquete C, hallazgo 4, 14-dic-2026), igual que la ✕, «Cancelar» y el clic en el fondo. Prioridades: un menú o selector abierto dentro se cierra primero con ese Escape; un buscador con texto lo vacía (nativo) sin cerrar el cajón; el editor en línea y el calendario detienen su propio Escape. **Los desplegables que se abren dentro del cajón** (selector de propiedad, selector de valores, «Agregar filtro de asociación») **flotan sobre él con `position: fixed`** anclados a su botón (`src/fixed-anchor.js`): el cuerpo del cajón conserva su desplazamiento y nunca los recorta (pedido del usuario 21-dic-2026, user-filtros-panel-corta-dropdown) |
| «Asociado a» del cuadro de actividad (aprobado por el usuario, 28-nov-2026, Opción B) | `.assoc-row` > `.chip` (+ `.chip__x`, `.chip--actual`, `.chip--mas`) + «+ Asociar» (`.link-btn`) con menú ligero | píldora 26px | fila `--sp-10` 0 0 · separación 6px | píldora `--fs-xs` / 500 · etiqueta «Asociado a» `--fs-xs` `--c-muted` | `--r-pill` | **NO es un bloque de casillas**: es una fila de píldoras debajo del cuadro de texto (nota, correo, llamada, tarea, reunión), igual en contactos, empresas, negocios y tickets. Por defecto solo aparece el **registro actual** como píldora fija: borde punteado `--c-border`, texto `--c-muted`, marca «actual», sin × (la actividad siempre pertenece al registro donde se escribe). Cada píldora agregada lleva el glifo de línea de 14px del tipo de registro en `--c-link`, el nombre y su × (`.chip__x`, 16px redonda, hover `--c-head`). «+ Asociar» abre el menú desplegable ligero (como el selector de propietario): buscador arriba, lista con glifo + nombre + tipo `.muted` a la derecha; al elegir, se suma como píldora. **Tope: 4 píldoras visibles** (incluido el registro actual); de la 5ª en adelante se colapsan en `.chip--mas` «+N más ▾» (fondo `--c-head`) que las despliega. Las píldoras envuelven a la siguiente línea si no caben |
| Panel de vista previa (listas; alineado a DESIGN.md por decisión del usuario, 28-nov-2026) | `.preview` (`#preview`, `.is-open`) > `.preview__body` (`.preview__top` + `.preview__name` + `.preview__sub` + `.preview__mail` + `.preview__quick` + `.preview__about` + `.pvcard`…) + `.preview__foot` | de `--topbar-h` + `--sp-16` al borde inferior (`--sp-16`) | cabecera `--sp-20` `--sp-24` 0 · secciones `--sp-16` `--sp-24` · pie `--sp-16` `--sp-24` | nombre `--fs-lg` / 600 (28px de línea, como el título de página); subtítulo y correo 14px; títulos de sección `.pvcard__title` 16px / 600 | `--r-md` | tarjeta flotante fija a la derecha (`--sp-16` del borde): ancho 410px (máx. `100vw − 2×--sp-16`), borde 1px `--c-border`, sombra `0 4px 12px rgba(0,0,0,.12)`; la lista deja 440px a la derecha (`.lpage.has-preview`), 0 por debajo de 1280px. Cabecera: avatar `.avatar--lg` 64px, «Más» (`.icon-btn` + icono de línea `more` 16px) y «Cerrar» (`.icon-btn--ico` + `.ico--close`); seis botones de acción `.quick` en una fila; «Acerca de» = fila de propiedad con lápiz al pasar el ratón, «Acciones ▾» (`.link-btn`) y «Personalizar» (`.icon-btn--round.icon-btn--sm` + `.ico--gear`); tarjetas de asociación `.assoc-card` como en la ficha; pie «Ver registro» = `.btn--primary.btn--pillx.btn--block` (40px, `--c-link`). Se abre con el icono de vista previa de la fila; el mismo icono lo cierra (alterna) y el de otra fila cambia el registro |
| Panel de creación | `.slideover` > `.slideover__panel` | 100 % | — | — | — | «Crear contacto / empresa / negocio / ticket» y filtros avanzados de workflows; cierre `.slideover__close` |
| Modal | `.bmodal` > `.bmodal__panel` | — | cabecera 16px 20px | título 16px | `--r-md` | ancho 480px, máx. `calc(100% - 32px)`, sombra `0 16px 48px rgba(0,0,0,.3)` |
| Menú desplegable | `.menu` > `.menu__panel` > `.menu__item` (+ `.menu__ico`) | ítem 42px (relleno 11px 20px) | panel 8px 0 | 15px | `--r-sm` | ancho 200–320px, borde `--c-border`; se abre con `wireMenus()` de `shell.js`. Un ítem puede llevar delante un icono del sistema `.ico` (menús de columna, 15px) o un icono de línea de `ACT_ICONS` en `.menu__ico` (16px, opacidad .85, separación `--sp-8`; p. ej. «Restaurar registros eliminados» con `trash`) |
| Selector de propietario (aprobado por el usuario, 25-nov-2026) | `.osel` > `.osel__btn` (+ `.osel__arrow`) + `.osel__panel` > `.osel__list` > `.osel__opt` (+ `.osel__check`); `<select>` nativo oculto `.osel__native` como fuente de verdad (`src/owner-select.js`) | trigger 32px · opciones 36px | trigger 0 8px · opciones 0 12px (`calc(--sp-8 + --sp-4)`; el avatar de 24px va centrado: 8px verticales darían 40px) | 14px / 600 (trigger) · 14px (opciones) | `--r-sm` (trigger) · `--r-md` (menú) | **En reposo**: solo `.avatar--xs` 24px + nombre + `.ico--arrow-down` 13px, sin caja ni borde, fondo `--c-head` al pasar el ratón (como `.qchip`), foco `outline` 2px `--c-link`; es un `<button>` real con `aria-haspopup`/`aria-expanded`. **Menú**: anclado bajo el nombre (`top: calc(100% + 4px)`, `left: 0`), ancho mínimo 240px, borde `--c-border`, sombra `0 8px 28px rgba(0,0,0,.16)`; cada opción con su avatar, primera «Sin asignar» con avatar neutro `--c-head`, elegida con fondo `--c-tag-new`, 600 y la palomita a la derecha = **icono «check» del catálogo** (`ACT_ICONS.check`, 16px, `--c-link`; no un glifo de texto, pedido del usuario 11-dic-2026), hover `--c-row-hover`. **Buscador** solo con más de 8 personas. **Variante con borde** (`.field .osel__btn`, `.osel--sm`: formularios Crear…, Asignar, Ajustes, editor de celda): campo de 40px a todo el ancho con borde `--c-border` (`--c-link` abierto) y el mismo menú. **Celda Propietario de las listas** (pedido por el usuario, 4-dic-2026): al hacer clic, la propia celda se convierte en este selector con borde (`.osel--cell`: 40px dentro de la fila de 48, menú fijo anclado bajo el campo; **mientras está abierto se recoloca con cada scroll (de la página o de la tabla) y resize, y se cierra si la celda sale de la vista** — `src/fixed-anchor.js`, pedido del usuario 11-dic-2026; el mismo anclaje llevan el editor de celda `.cellpop`, el menú ⋮ de la cabecera, el resaltado de columna `.hlpop`, los menús de la tabla de llamadas, el selector de tokens y los autocompletados), sin panel flotante ni título ni Guardar/Cancelar: elegir una persona guarda al instante (`setField` + actividad en la cronología) y la celda vuelve a reposo con el avatar y el nombre nuevos; Esc o un clic fuera cancela sin guardar. Las demás propiedades conservan el editor de celda `.cellpop`. **Opciones** (pedido del usuario 19-dic-2026, user-propietarios-equipo-real): con sesión, los miembros activos de `public.team_members` (nombre de su perfil o «Nombre I.» derivado del correo, `src/auth.js` `nameFromEmail`) más «Sin asignar», en todos los módulos (`OWNERS` de `src/data.js` se rellena al arrancar); sin sesión, la lista fija de demostración. |
| Selector de propiedad (filtros) (pedido por el usuario, 3-dic-2026) | `.psel` > `.psel__btn` (`.psel__ico` + `.psel__label` + `.psel__arrow`) + `.psel__panel` > `.psel__search` + `.psel__list` > `.psel__cat` / `.psel__opt` (`.psel__ico` + `.psel__text` + `.psel__check`); `<select>` nativo oculto `.psel__native` como fuente de verdad (`src/property-select.js`): su valor y sus eventos `input`/`change` siguen llegando a `filter-editor.js` y `list.js` | trigger 36px (la altura de la fila de condición `.advc`) · opciones 36px · buscador 34px | trigger 0 8px · opciones 0 12px (`calc(--sp-8 + --sp-4)`) | 14px (trigger y opciones) · cabecera de categoría 11px / 600 en mayúsculas `--c-muted` (la que tenía el popover) | `--r-sm` (trigger) · `--r-md` (menú) | **Trigger**: `<button>` real con `aria-haspopup`/`aria-expanded`, variante con borde `--c-border` (`--c-link` al pasar el ratón y abierto), fondo `--c-white`; icono de tipo de 15px en `--c-link` (`FIELD_ICONS` del catálogo, el de la propiedad elegida, según el `data-kind` de cada `<option>`) + etiqueta + `.ico--arrow-down` 13px; «Propiedad…» en `--c-muted` cuando no hay clave. **Menú**: anclado bajo el trigger (`top: calc(100% + 4px)`, `left: 0`), ancho mínimo 260px, alto máximo 340px con desplazamiento, borde `--c-border`, sombra `0 8px 28px rgba(0,0,0,.16)`; **buscador siempre arriba** («Buscar propiedades…», filtra por etiqueta y por clave sin acentos); grupos con cabecera de categoría (los `<optgroup>` del select); cada opción con el icono de tipo de 16px en `--c-link` + etiqueta; hover `--c-row-hover`; la elegida con fondo `--c-tag-new`, 600 y la palomita a la derecha = **icono «check» del catálogo** (`ACT_ICONS.check`, 16px, `--c-link`; la misma que el selector de propietario, 11-dic-2026); sin resultados «Ninguna propiedad coincide con la búsqueda.». Teclado: escribir filtra, Enter elige la primera coincidencia, flechas recorren, Esc cierra. **Único selector de propiedad del sistema**: las filas de condición (propiedad propia, de registro asociado y de eventos) de los filtros de todas las listas y del editor de segmentos, y «+ Agregar filtro» (`.psel--pop`: el botón existente es el trigger y elegir una propiedad crea la condición en el último grupo; sustituye al popover `.allf__pop`). El editor de columnas lleva el mismo icono de tipo delante de cada propiedad (`.colopt .psel__ico`, 16px `--c-link`). **Dentro de un contenedor con desplazamiento propio** (el panel «Todos los filtros», `.drawer__body`) **el menú flota sobre el panel** (`.psel__panel.is-fixed`, `position: fixed`, 4px bajo el botón, mismo borde izquierdo, ≥ 260px, alto limitado a lo que cabe bajo el botón —o encima si hay más sitio—, y sigue al botón con `src/fixed-anchor.js` como el editor de celda y los menús de columna), nunca recortado por el panel; pedido del usuario 21-dic-2026, user-filtros-panel-corta-dropdown |
| Selector de valores (filtros «es cualquiera de»; pedido del usuario 21-dic-2026, user-filtros-panel-corta-dropdown) | `.vsel` > `.vsel__btn` (`.vsel__label` + `.ico--arrow-down` 13px) + `.vsel__panel` > `.vsel__opt` (casilla `data-multi` + texto) | botón 36px · opciones 36px | botón 0 `--sp-8` · opciones 0 `--sp-10` | 14px | `--r-sm` (botón) · `--r-md` (lista) | El botón muestra los valores elegidos («Madrid, Cataluña +3») o «Elige valores…» en `--c-muted`, borde `--c-link` abierto; la lista de casillas flota sobre el panel (`position: fixed`, anclada 4px bajo el botón con `src/fixed-anchor.js`, ≥ 260px, hasta 340px con desplazamiento propio, borde `--c-border`, sombra `0 8px 28px rgba(0,0,0,.16)`, hover `--c-row-hover`), se cierra con Esc o clic fuera y las casillas conservan `data-multi` (la condición se lee igual). Sustituye la caja en línea de casillas que empujaba la fila |
| Desplegable de valor con buscador (pedido del usuario 22-dic-2026 con captura de HubSpot, luz verde 29-dic; user-select-valor-buscador) | el propio `<select>` (campo cerrado y fuente de verdad; `select.is-dsel-open` mientras la tarjeta está abierta) + `.dsel__panel` (una sola, en `<body>`) > `.dsel__search` > `input[type=search]` + `.dsel__list` > `.dsel__cat` (los `<optgroup>`) / `.dsel__opt` (`.dsel__text` + `.dsel__check`) / `.dsel__empty` (`src/value-select.js`, cableado para toda la página desde `src/page.js`) | campo: el que tenga cada contexto (40px en `.field`, 44px en la celda `.cellpop__input` y `.cd-input`, 48px `.ginput`, 28px `.acard-stage`, sin caja en `.lead__select`) · buscador 34px · opciones 36px | buscador `--sp-8` · opciones 0 12px (`calc(--sp-8 + --sp-4)`) | 14px · cabecera de grupo 11px / 600 en mayúsculas `--c-muted` | `--r-sm` (buscador) · `--r-md` (tarjeta) | **Cuándo**: todo valor desplegable (editor de celda de las listas, editor de propiedad de la ficha, Crear negocio / Crear ticket, etapa de lead, etapa de las tarjetas de asociación, asistente de importación, Configuración…) salvo los que tienen su propio selector (propietario `.osel`, propiedad `.psel`, tipo de campo `.ksel`), los `multiple` y los `data-native`. **Comportamiento** (como la captura de HubSpot): clic, Espacio, ↑ ↓ o una letra en el campo abren la tarjeta (la lista nativa del navegador no se abre) anclada 4px bajo el campo (4px por encima cuando abajo no cabe), con el borde izquierdo del campo, ≥ 220px, hasta 340px con desplazamiento propio, `position: fixed` siguiendo al campo con `src/fixed-anchor.js` (vale dentro de cajones, paneles con `transform`, modales y celdas); el **buscador siempre visible arriba** recibe el foco y filtra sin acentos ni mayúsculas (etiqueta y valor); ↓ ↑ mueven la resaltada (`is-active`, `--c-row-hover`), Enter la elige, Esc cierra y devuelve el foco al campo, clic fuera o Tab cierran; la **elegida** lleva fondo `--c-tag-new`, 600 y la palomita `check` del catálogo (16px, `--c-link`); un valor vigente que ya no está en las opciones sigue listado y elegible (lo añade `property-editor.js`). Elegir escribe el valor en el select y despacha `input` + `change`: FormData, `form.elements`, validación, `selectOption` y las smokes siguen igual. Borde `--c-border`, sombra `0 8px 28px rgba(0,0,0,.16)`; en oscuro los mismos tokens, sombra `.55` y borde `#3a4756` como `.osel__panel` |
| Selector de fecha (calendario del sistema; pedido por el usuario, 14-dic-2026) | `.dpick` > `.dpick__native` (el `<input type="date">` / `datetime-local` original, oculto como fuente de verdad: mismo `id`, `name`, clases, `data-*`, `value` ISO y eventos `input` / `change`) + `.dpick__input` (texto con la fecha en el formato del sistema, hereda las clases del nativo) + `.dpick__btn` (icono `meeting` del catálogo); `.dpick__pop` (un solo panel por página, en `body`) > `.dpick__head` (`.dpick__nav` ‹ › con `chevron-left` / `chevron-right` + `.dpick__title` «febrero de 2025») + `.dpick__grid` (`.dpick__wd` lu ma mi ju vi sá do + 42 `.dpick__day`) + `.dpick__time` (solo fecha y hora) + `.dpick__foot` («Hoy», «Borrar», `.link-btn`); `src/date-picker.js` | campo: la altura del sitio donde va (40 en `.field`, 44 en `.cellpop`, 36 en `.advc`) · botón 40px de ancho a la altura del campo · panel 280px de ancho · días 32 × 32px · nav 32px (`.icon-btn--sm`) · fila de días de semana 24px · hora 32px | panel `--sp-16` · cuadrícula separación `--sp-4` · cabecera / pie / hora `--sp-8` | título 14px / 600 (mes en minúsculas, «de», año) · días de semana `--fs-xs` `--c-muted` · días 14px (`--fs-sm`) · elegido 600 · hoy 600 | `--r-md` (panel) · `--r-sm` (días y campo) · `--r-pill` (nav) | **Un solo calendario en el sistema**: sustituye al selector nativo del navegador en todos los puntos donde se elige una fecha — editor de celda de las listas, filas de la ficha (y «Todas las propiedades»), condiciones de los filtros (fechas exactas y rangos «está entre»), formularios y paneles de creación, modales (tareas, registro de actividad, enviar más tarde…) — porque `watchDatePickers()` (page.js) mejora cualquier campo de fecha que aparezca; `data-native-date` deja el nativo. Fondo `--c-white`, borde 1px `--c-border`, sombra del sistema `0 8px 28px rgba(0,0,0,.16)`; mes anterior / siguiente en `--c-muted`; día elegido con fondo `--c-link` y texto `--c-white`; hoy con borde interior 1px `--c-link`; hover `--c-row-hover`; cursor del teclado con contorno 2px `--c-link`. **Anclado bajo el campo** con `fixed-anchor.js` (se recoloca con cada scroll / resize, se cierra si el campo sale de la vista; si no cabe debajo se abre encima); Esc y clic fuera cierran; los clics dentro no roban el foco al campo (los editores en línea guardan al perder el foco). **Teclado**: en el campo, ↓ abre; con el calendario abierto ← → ↑ ↓ mueven el cursor por días, AvPág / RePág por meses, Inicio / Fin a lunes / domingo, Enter elige, Esc cierra. **Escribir la fecha** en el campo también vale (d/m/aaaa, d-m-aaaa, aaaa-mm-dd, «7 nov 2026», «7 de noviembre de 2026», con hora opcional «10:30») y se sincroniza con el calendario; un texto que no es fecha vuelve al valor anterior. Formato mostrado: `formatDate` «7 nov 2026» y, con hora, `formatDateTime` «7 nov 2026 10:30» (la regla de fechas de data.js). «Hoy» rellena la fecha de hoy (con la hora actual en los campos de fecha y hora); «Borrar» vacía el campo. Variante con hora: la fila «Hora» (`<input type="time">`) bajo la cuadrícula; elegir un día conserva la hora y deja el calendario abierto para ajustarla. **Cabecera clicable con vistas de meses y años** (ajuste del usuario, 15-dic-2026): el mes y el año del título son botones (`.dpick__tbtn`, 24px, 600, hover `--c-head` / `--c-link`); el mes abre la **vista de meses** (`.dpick__grid--months`: los 12 meses del año a la vista en 3 × 4, nombres cortos ene…dic, botones `.dpick__month` de 36px; ‹ › por año; el año del título sigue siendo botón) y el año abre la **vista de años** (`.dpick__grid--years`: 12 años en 3 × 4 a partir de año − 5 — p. ej. 2021 – 2032 para 2026 —, botones `.dpick__year`; ‹ › por rango de 12; el título muestra el rango); el mes / año de hoy lleva el borde interior `--c-link` y el elegido el fondo `--c-link`, como el día; elegir un mes o un año vuelve a la cuadrícula de días con ese mes / año. Teclado: ← → ↑ ↓ entre meses o años (3 por fila), AvPág / RePág por año o por rango, Enter elige, **Esc vuelve a la vista anterior** (en la de días cierra). Mismo panel de 280px y mismos tokens. **Celda de fecha de las listas sin cuadro exterior** (mismo ajuste): el editor de celda ya no abre `.cellpop` con el campo de texto; el calendario se abre **directamente anclado bajo la celda** (`openDatePickerAt()`, mismo anclaje de `fixed-anchor.js`, se cierra si la celda sale de la tabla), con el foco en el panel para el teclado; elegir un día guarda y cierra, «Hoy» pone hoy, guarda y cierra, «Borrar» vacía y guarda; el mismo valor, Esc o un clic fuera cierran sin cambios. La ficha, los filtros y los formularios conservan su campo de texto con botón |
| Zona de carga con archivos (asistente de importación; Paquete A, hallazgo 1, 14-dic-2026) | `.dropzone.imp__drop` vacía (etiqueta con el `<input type="file">`) · con archivos `.imp__drop.is-filled` > `.imp__files` > `.imp__file` (`.imp__file-ico` icono `file` del catálogo + `.imp__file-body` con `.imp__file-name` y `.imp__file-meta` + `.imp__file-x` `.icon-btn--sm` con `.ico--close`) + «+ Añadir otro archivo» (`.link-btn.imp__add`, solo importación avanzada) | tarjeta 48px mín. | zona `--sp-16` · tarjeta `--sp-8` `--sp-10` · separación `--sp-8` | nombre 14px / 600 · meta `--fs-xs` `--c-muted` («12 filas · 8 columnas · 1 hoja»; con varios archivos, el objeto detectado) | `--r-md` (zona) · `--r-sm` (tarjeta) | Los archivos cargados (o «Datos pegados») se muestran **dentro** de la zona punteada, que pasa a borde `--c-link` y deja de ser un botón; la zona vacía solo aparece sin archivos. × quita el archivo (sin archivos, «Siguiente» se desactiva); en la importación avanzada se pueden sumar archivos (uno por objeto). El área «Pega los datos» usa `--font-mono` `--fs-xs` con `white-space: pre` para que el ejemplo tabulado se lea en columnas |
| Mapeo de columnas (asistente de importación; Paquete A, hallazgos 2 y 3) | `.imp__mapwrap` > `.table.table--fit.imp__map` (`table-layout: fixed`, columnas 20 / 22 / 30 / 11 / 17 %) · vista previa `.imp__preview` · selector de propiedad `.psel` (`src/property-select.js`) sobre `<select data-map data-prop-select>` · casilla `.imp__check--tip.tip` (+ icono `info` + `.tip__text`) · `.imp__errbtn` | selector 36px · casilla 16px | celdas `--sp-8` `--sp-10` `--sp-8` 0 | 14px | `--r-sm` | La tabla cabe en la tarjeta a 1440 y 1280 (sin desplazamiento horizontal): la vista previa recorta con puntos suspensivos y lleva el valor completo en `title`; el selector mide 240px como máximo y es el **selector de propiedad del sistema** con buscador y grupos; sus dos acciones propias («No importar columna», «+ Crear nueva propiedad…») van bajo la lista (`.psel__acts` > `.psel__act`, siempre visibles) y los identificadores únicos llevan la llave `key` del catálogo (`.psel__key`, `data-unique`; en el texto, `.imp__key`); la casilla «No sobrescribir» es compacta con la ayuda «Solo si nunca tuvo valor» en tooltip; la columna «Asignado» con el botón de errores siempre está a la vista. La tabla de errores de la revisión (`.imp__errors`, columnas 18 / 12 / 16 / 28 / 8 / 18 %) sigue la misma regla: los códigos `<code>` envuelven (`overflow-wrap: anywhere`, regla 1 de §6) y «Impacto» no se corta. El cuerpo del asistente `.imp__body` mide 1040px como máximo y **a partir de 1920px 1200px** (tarjetas, zona de carga y mapeo crecen con él; §1 «Reglas por ancho de ventana», 15-dic-2026) |
| Revisión de una importación (`./import/?id=…`; Paquete A, hallazgo 12) | `.dint__head.imp__head--review` («‹ Integración de datos» `.imp__back`, `h1` = nombre de la importación con puntos suspensivos, `.imp__state` a la derecha) + `.imp__body` > `.imp__card` (`.imp__review-meta` objeto · filas · modo · identificador · creada por, línea de tiempo, recuentos, acciones) + `.imp__card` «Errores de la importación» | cabecera 64px | — | título 20px / 500 (la cabecera de Integración de datos) | — | Página propia: **sin** el indicador de pasos ni la píldora «Importación rápida / avanzada», que solo aparecen en el flujo de creación (sin `?id`). Un id inexistente muestra `emptyStateHtml()` («Importación no encontrada», acción «Volver a Integración de datos»). Un solo término por estado en el monitor y aquí (`stateLabel` de `src/import-engine.js`: Completada, Fallida, Cancelada, En cola…; «Anulada» si se deshizo) |
| Monitor de importaciones (Gestión de datos › Integración de datos; Paquete A, hallazgos 4-7) | `.dint__filters` > `.dint__chips` (4 `.qchip`: «Sistema», «Fuente», «Creado por», «Fecha de creación») + `.dint__tools` (`.search.search--sm.dint__search` + «Editar columnas» `.btn--ghost.btn--pillx`) · `.table.dint__table` con `th` / `td` `[data-key]` y `.dint__num` en las numéricas | chips 36px · buscador 32px · botón 36px | separación chips `--sp-4` · herramientas `--sp-8` | 14px | — | **Una sola fila**: chips a la izquierda (envuelven solo si no caben) y buscador + «Editar columnas» a la derecha. Cabeceras en español («Estado de la importación», «Registros nuevos», «Asociaciones nuevas», «Errores»…); alineación a la derecha por clave de columna (registros nuevos / actualizados, asociaciones, errores), no por posición; «Este año» filtra por año natural |
| Página de Integración de datos (Paquete A y ajuste del usuario 15-dic-2026) | `.dint__head` (64px) + `.dint__body` > `.dint__notice` + `.dint__cards` (4 × `.dint__card`) + `.dint__monitor` | — | cuerpo `--sp-24` `--sp-32` `--sp-32` (el mismo margen lateral que `.content`) · tarjetas `--sp-24` `--sp-20`, separación `--sp-24` · texto de tarjeta margen inferior `--sp-24` | tarjeta: título 15px / 600, texto 14px | `--r-md` | **Contenedor fluido**: sin columna centrada de 1000px; las 4 tarjetas se reparten el ancho (`repeat(4, minmax(0, 1fr))`; 2 columnas por debajo de 1100px), el aviso «Importar …» y el monitor van a todo el ancho, así las columnas del monitor respiran. **Píldoras uniformes en el pie de cada tarjeta**: los botones píldora del sistema sin variante propia — 40px, 0 20px, 14px / 600, una sola línea (`white-space: nowrap`), alineados al pie (el texto de la tarjeta estira y la cuadrícula iguala las alturas) —: primario (`.btn--primary.btn--pillx`, fondo `--c-link`) solo «Importar datos»; «Conectar una aplicación», «Transferir datos» y «Conocer Data Hub 🔒» con la píldora de borde (`.btn.btn--pill`: fondo `--c-white`, texto y borde `--c-link`). El botón del estado vacío del monitor es la misma píldora primaria (`emptyStateHtml` con `cls: 'btn--pillx'`). «Conocer Data Hub» (y el botón de la pestaña Data Studio) abre el modal informativo «Data Hub» (`.bmodal#datahub-modal`: qué incluye, que no está en esta versión, «Entendido» / «Importar datos»); «Más información» de «Transfiere tus datos» es un `.link-btn` sin icono de enlace externo que abre el asistente de transferencia |
| Renombrar en línea (ficha de los 4 módulos y tareas; Paquete B, hallazgo 6, 14-dic-2026) | `h1#rec-name` > `form.rename` (`.rename__input` × 1, o × 2 Nombre + Apellidos en contactos; `.rename__btns` con Guardar `.btn--primary.btn--sm` y Cancelar `.btn--ghost.btn--sm`) | campos 32px · botones 32px | campo 0 `--sp-10` · separación `--sp-8` | 14px / 400 (campo) · 14px / 600 (botones) | `--r-sm` | El lápiz del título convierte el H1 en el formulario, en su sitio, con el nombre actual seleccionado; Enter / Guardar guarda por el mismo camino que el editor de propiedades («Guardado», historial), Escape / Cancelar restaura el título; vacío no guarda (aviso). Sustituye al `window.prompt` nativo |
| Barra de etapas / estados de la ficha (negocios, tickets; Paquete B, hallazgo 5) | `#rec-stages .stages` > `.stages__step` (`.stages__label`; `data-stage` / `data-status`, `title` = nombre completo; `.is-done`, `.is-current`, `.stages__step--closed`) + `.stages__actions` / `.stages__note` | paso 36px | paso 0 `--sp-16` · separación `--sp-4` | `--fs-xs` / 600 | flecha (`clip-path`) | **Todas las etapas a la vista**: los pasos se reparten la fila (`flex: 1 1 auto`, `min-width: 0`) y envuelven a una segunda fila cuando no caben (`flex-wrap`), sin desplazamiento horizontal invisible; una etiqueta que aun así no cabe termina en puntos suspensivos y lleva el nombre completo en `title` (en tickets «Estado · Estado abierto / cerrado»). Nunca se corta a media palabra (§6 regla 1) |
| Valores de la tarjeta de asociación (Paquete B, hallazgos 2 y 9) | `.assoc-card__row` > `.muted` (etiqueta) + enlace real `a.cell-link` (`linkHtml` de `shell.js`: correo `mailto:`, teléfono `tel:`, dominio / web `https://` en pestaña nueva con `.ico--ext`) o `.assoc-card__val` (texto plano) + `.copy` | — | — | 14px (enlace 600) | — | Solo es enlace lo que tiene destino; importes, fechas, etapas y demás valores son texto plano (`.assoc-card__val`, envuelve dentro de su espacio). Los enlaces van en una línea con puntos suspensivos y el valor completo en el tooltip (`data-full`) y en «copiar»; nunca `href="#"`. El nombre del lead (`.lead__name`) es texto: es el propio registro |
| Cabecera de la ficha: correo / dominio / teléfono (Paquete B, hallazgo 4) | `.record__mail` (flex) > `a[title]` + `.copy` + `.ext` | — | separación `--sp-4` | 14px / 600 | — | Token indivisible: `white-space: nowrap` + `text-overflow: ellipsis` (el valor completo en `title` y en copiar), nunca `overflow-wrap: anywhere`; el subtítulo `.record__sub` envuelve por palabras y el nombre `h1` también |
| Columna del tablero (vista de panel de negocios y tickets; Paquete C, hallazgo 5, 14-dic-2026) | `.kanban` > `.kcol` (`.kcol__head` > `h2[title]` + `.kcol__sum` + `.kcol__tools`; `.kcol__cards` > `.kcard`) · plegada `.kcol--collapsed` | — | cabecera `--sp-10` `--sp-10` `--sp-8` · separación entre columnas `--sp-10` | nombre de etapa 15px / 600 · suma `--fs-xs` `--c-muted` | `--r-md` | **Todas las columnas del mismo ancho fijo: 324px** (`width` / `min-width` / `max-width`; plegada 52px), que el contenido no estira (`min-width: 0` en sus hijos); el nombre de la etapa recorta con puntos suspensivos y lleva el nombre completo en `title`; la suma recorta igual; las líneas de las tarjetas envuelven dentro de la tarjeta. Con más columnas que ancho, el tablero se desplaza y siempre asoma una porción de la columna siguiente |
| Barra superior: «Asistente de Omni» (Paquete C, hallazgo 1) | `.topbar__assistant` | 36px | 0 `--sp-10` | 14px / 400 | `--r-sm` | `white-space: nowrap` y `flex: none`: en una sola línea a cualquier ancho (1440 y 1280); es el buscador `.topbar__search` (`flex: 0 1 480px`) el que cede espacio |
| Tooltip | `.tip` > `.tip__text` | — | 10px 14px | 14px | `--r-sm` | solo texto breve |
| Toast | `.toast` | — | 12px 20px | 14px | `--r-sm` | fondo `--c-dark`, texto `--c-white` |
| Texto secundario | `.muted` | — | — | — | — | color `--c-muted` |
| Vacío | `emptyStateHtml()` de `src/empty-state.js` | — | — | — | — | estados sin datos, con ilustración |
| Título de página | `h1`, `.page-title` | 28px de línea | — | 22px / 600 | — | `h1` base pesa 500; `.page-title` 600 |
| Barra de vistas | `.views__tabs` > `.views__tabwrap` + `.views__tab` | 44px | 0 10px 0 16px | 14px / 600 | `--r-sm` superior | **componente único de todas las listas** (Contactos, Empresas, Negocios, Tickets, Tareas): pestaña activa fondo `--c-white` con borde `--c-border`, inactivas texto `--c-link`; `×` (`.views__close` 20px) solo al pasar el ratón. **Sin botón «+» en la barra** (pedido del usuario 21-dic-2026, user-quitar-mas-y-punto-rojo): el selector «+» que abría el buscador de vistas y «Crear nueva vista» se quitó de todas las listas (y de la barra de Llamadas, `src/calls.js`); las vistas se crean desde «Todas las vistas» (Crear vista) o desde el engrane («Guardar como nueva vista»), y en Llamadas con «Duplicar» desde el menú de la vista. El «+» de la cabecera de la tabla (añadir columna) no cambia. **Una sola fila siempre** (Paquete C, hallazgo 2, 14-dic-2026): `.views__tabs` no envuelve; las pestañas que no caben se pliegan, de derecha a izquierda, en «Más ▾» (`.views__more` > `.views__more-btn`, el mismo estilo de pestaña, + `.menu__panel` con una entrada `[data-more-view]` por vista plegada), medido por ancho en `fitViews()` de `src/list.js` al pintar y al cambiar el tamaño; la pestaña activa nunca se pliega y elegir una plegada la activa (y queda visible). Nada se corta ni se aprieta: «Todas las vistas» sigue en la misma fila |
| Pie de lista (aprobado por el usuario, 30-nov-2026) | `.listfoot` > `.pill--total` + `.listfoot__right` (`.icon-btn--round` + `.pill` + `.pillgroup`) | 40px | `--sp-16` 0 · separación `--sp-10` | 14px | `--r-pill` | **todos los botones salen de la tabla y del catálogo, sin glifos de texto**: «Actualizar» = botón de icono redondo con el icono de línea `refresh` (16px); «Exportar» = píldora con el icono `export` (15px) + texto; grupo segmentado `.pillgroup` con «Deshacer cambio de columnas» (`undo`, deshabilitado hasta que haya cambio) y «Clonar vista» (`copy`), iconos de 15px. Mismo pie en Contactos, Empresas, Negocios, Tickets y Tareas |
| Tira de métricas (listas) (pedido por el usuario, 8-dic-2026; pegajosa 11-dic-2026; **sin scroll horizontal, métricas flexibles que envuelven**, corrección del usuario 14-dic-2026) | `.kpis` (`#kpis`) > `.kpis__track` > `.kpi` (`.kpi__head` > `.kpi__label` + `.kpi__info` ⓘ + `.kpi__more` ⋮; `.kpi__value`); «Mostrar métricas» en Ver configuración | contenedor **76px con una fila** (métrica 74: 8 + 15 + 34 + 8 + separación; + bordes) · **151px con dos filas** (74 + 1 + 74 + bordes) · 226px con tres; a ≤ 1180px la escala de §1 da 72 / 143 / 214 · valor 28px / 600 | contenedor 0 · métrica `--sp-8` `--sp-24` `--sp-8` `--sp-32` | etiqueta 15px `--c-text` · iconos ⓘ ⋮ 14px `--c-muted` · valor 28px / 600 | `--r-md` (tira) | **Una sola caja**: `.kpis` con borde 1px `--c-border`, radio `--r-md`, fondo `--c-white`, margen `--sp-8` `--sp-16` `--sp-16`; **el recuadro se ve completo en los cuatro lados a cualquier ancho** (1440, 1280 y 880, tema claro y oscuro). **Nunca tiene scroll horizontal, ni flechas ni barra**: las métricas flexan (`flex: 1 1 calc(100% / N)`, **mínimo 180px o el ancho del valor más largo con su relleno** — el valor de 28px nunca se corta ni cambia de tamaño —, `box-sizing: border-box`) para que quepan todas en el ancho disponible y, si no caben en una fila, la pista envuelve (`flex-wrap`) en las filas que hagan falta, repartidas por igual (N = columnas por fila, `src/list.js` `layoutKpis` con un `ResizeObserver` de la pista: 6 métricas de contactos a 880 → 3 + 3; las 7 de negocios, cuyo valor más largo «$148.09 mil» pide ~206px, a 1440 y 1280 → 4 + 3 y a 880 → 3 + 3 + 1; se recalcula al cambiar el ancho). Divisores: `border-right` 1px `--c-border` entre métricas (la pista mide 1px más, `margin-right: -1px`, y la caja recorta con `overflow: hidden`, así el divisor del final de cada fila coincide con el borde de la caja y no hay doble borde ni en los extremos ni en el salto de fila) y 1px `--c-border` entre filas (`row-gap: 1px` sobre el fondo `--c-border` de la pista; cada `.kpi` con fondo `--c-white`, sin borde propio ni radio). **Pegajosa en las listas** (`.panel--list .kpis`, aprobado 11-dic-2026): `position: sticky; top: var(--topbar-h)`, `z-index` 24 (por encima de la tabla y de sus columnas fijas, por debajo de la barra superior 40 y de la barra de selección masiva `.bulk` 25), fondo `--c-white` y un anillo blanco `box-shadow: 0 0 0 --sp-16 --c-white` que cubre sus márgenes para que las filas pasen por debajo sin asomar. Las tarjetas sueltas `.kpi` de informes, Ajustes › Calidad de los datos y la tira estática de marketing (`.kpis--static`) son otro uso: conservan su borde completo 1px `--c-border` y radio `--r-md` (regla general `.kpi`) y no son pegajosas |
| Barra lateral | `.sidenav` > `.sidenav__item` | 72px de ancho | — | — | — | fondo `--c-nav`, iconos `.ico` 20px, 220px al desplegar (`.app--navwide`). **Sin contadores rojos** (pedido del usuario 21-dic-2026, user-quitar-mas-y-punto-rojo): la entrada «Bandeja de entrada» del submenú de CRM y el icono de CRM del riel ya no llevan el badge de conversaciones sin leer (`.sidenav__badge` / `.sidenav__railbadge` eliminados; la bandeja conserva sus no leídos en su propia lista), en claro y oscuro. **Sin «⊕» en el menú flotante** (pedido del usuario 22-dic-2026): las entradas del submenú de cada espacio del riel ya no muestran el «⊕» al pasar el cursor (`.sidenav__pin` eliminado) |
| Barra de editor | `.ledit__bar` (editor de diseño del registro; mismo patrón de barra oscura que `.wfe__bar` y `.seqed__bar`) | 72px (40 + 2 × `--sp-16`) | `--sp-16` `--sp-24` | título de página 22px / 600 | — | fondo `--c-nav-hover`, texto `--c-white`; izquierda: «Salir» (`.btn.btn--ghost`) y deshacer / rehacer (`.icon-btn` 32px); centro: objeto · «página de registro» · nombre de la vista con su lápiz (`.icon-btn--sm` + icono `edit`); derecha: «Guardar» (`.btn.btn--pill`) y «Guardar y salir» (`.btn--primary.btn--pillx`). Alineada a DESIGN.md por pedido del usuario (28-nov-2026). Administrar vistas (`/views/`) reutiliza `.ledit__bar` con sus medidas anteriores (68px, `.pill--light` de 44px): pendiente de su propia tarea |
| Editor de diseño del registro | `.app--editor` > `.ledit__bar` + `.ledit__sub` + `.ledit__cols` (`.lidentity`, `.ladd`, `.llist` > `.card.lcard`, `.ltabs`, `.lsection`, `.lfloat`, `.lconfig`) | subcabecera 75px (barra de pestañas 54 con sus bordes + 2 × `--sp-10` + 1px de borde inferior) | columnas `--sp-16` (la separación de la ficha); laterales de **340px** y centro `minmax(560px, 1fr)` — **la misma cuadrícula de la ficha de registro, aprobado el 29-nov-2026**: el editor es espejo fiel del registro, lo que se diseña es lo que se ve (sustituye la regla del 28-nov-2026 de laterales 380/560px); por debajo de 1272px (2 × 340 + 2 × 16 + 560) la columna derecha se apila bajo el centro, como en la ficha, y hasta 1023px va todo en una columna; **a partir de 1920px laterales de 440px**, como la ficha (§1 «Reglas por ancho de ventana», 15-dic-2026) | tarjeta 16px / 600 + descripción 14px `--c-muted` que envuelve (nunca «…») | `--r-md` | subcabecera: «Editar diseño / Configuración» = barra de pestañas de ficha (`.rtabs`) en línea, **exacta al componente** (52px, fondo `--c-head`, activa `--c-white`, separadores 1px `--c-border`, `--r-md`, `--fs-xs`; sin bordes extra, sombras ni cajas sueltas — aprobado 30-nov-2026); estado de guardado = etiqueta del sistema (`.tag--done` «Guardado» / `.tag--open` «Sin guardar»); aviso de vista sin equipo = icono `alert` 20px en `--c-warn`; «Asignar equipos» = `.btn.btn--sm.btn--ghost` con icono `users`. Tarjetas = tarjeta del sistema con asa `.card__grip` y botones de icono `edit` / `more` (16px, .85), `info` 13px junto al título; «Agregar tarjeta» = `.icon-btn--round` con `.ico--plus`; pestañas en edición = `.rtabs` con «+» (`.ico--plus`) y reordenar (`swap`); **las pestañas se estiran a llenar toda la barra (`flex: 1 0 auto`) y cada una lleva su chevron ▾ con el menú de acciones de la pestaña** (aprobado por el usuario, 30-nov-2026: la pestaña `.rtabs__tab` cambia de pestaña y el chevron es un botón propio `.ltab__caret` que abre su menú «Cambiar nombre» / «Eliminar pestaña» —esta última solo en pestañas no fijas—; las que no caben pasan a «Más» como en la ficha; «+» y reordenar quedan fijos al final, `flex: none`); **«Actividades» es pestaña FIJA del editor: siempre presente, no eliminable y NO renombrable** (viene por defecto en el sistema, como en HubSpot — aclarado por el usuario 30-nov-2026); su contenido es fijo (la línea de tiempo estándar, no hay tarjetas que disponer) y **su menú ▾ no ofrece «Eliminar pestaña» NI «Cambiar nombre»** (las pestañas fijas no se eliminan ni se renombran — regla general); puede reordenarse como las demás; secciones con lápiz `edit` y cierre `.ico--close` (`.icon-btn--sm`); «Agregar sección» = `.link-btn`; Configuración: «Aplicar» = `.btn--primary.btn--pillx`, «Restablecer» = `.btn.btn--ghost`. Deshacer / rehacer = **iconos de línea `undo` / `redo` del catálogo** (1.8px de trazo, como el resto) en `.icon-btn` de 32px — aprobado por el usuario 30-nov-2026 (sustituye los glifos de texto «↶» «↷» provisionales) |
| Bandeja de entrada (cuadrícula) | `.content--inbox` > `.inbox` (`.inbox__list` + `.inbox__thread` > `.inbox__threadhead` + `.inbox__messages` + `.inbox__reply` + `.inbox__side`) | `calc(100vh − 56px)` | lista 0; mensajes `--sp-16` `--sp-24`; respuesta `--sp-16` `--sp-24`; panel `--sp-16` | 14px (`.msg` burbujas al 70 % del hilo como máximo) | — | `340px minmax(0, 1fr) 300px`; **a partir de 1920px** el panel derecho mide 400px y el hilo crece hasta 1400px centrado en su columna (§1 «Reglas por ancho de ventana», 15-dic-2026) |
| Formulario de Configuración | `.spane` > `.gform` > `.gfield` (+ `.ginput`, `.ginput--wide`, `.gphone`) | campos 48px | `.spane` `--sp-32` 40px 80px; separación entre campos `--sp-24` | 16px | `--r-sm` | columna de formularios `max-width: 580px` (`.spane` hasta 1600px); **a partir de 1920px** 720px, con los campos al 100 % de la columna (§1 «Reglas por ancho de ventana», 15-dic-2026) |
| Barra superior | `.topbar` | 56px | 0 24px | — | — | buscador global, acciones de icono, avatar 28px |
| Buscador de destinatarios con píldoras (compositor de correo: Para, CC y Cco; pedido del usuario 22-dic-2026, como en HubSpot) | `.compose__row` > `.compose__lbl` + `.compose__chips` (`#cmp-<campo>-chips`, `data-field`) > `.chip-to` × n (nombre, o el correo si no hay nombre; `title` «Se enviará a: correo»; `×` `data-rm` + `data-rmfield`) + `<input id="cmp-<campo>" type="email">` (`src/compose.js` `recipientsRow`); lista flotante `.snipac.recip-ac` > `.snipac__title` + `.snipac__item.recip-ac__item` (`strong` nombre + `span` correo) · `.snipac__empty` · `.recip-ac__free` (`src/recipient-autocomplete.js`) | píldora 30px · campo 32px · sugerencia ≈ 44px | píldora 0 `--sp-10` · sugerencia `--sp-8` 12px | píldora 14px / 600; sugerencia nombre `--c-link` / 600 y correo `--fs-xs` `--c-muted` | `--r-sm` (píldora) · `--r-md` (lista) | Al teclear, hasta 8 contactos de toda la base cuyo nombre o correo contiene el texto (sin acentos ni mayúsculas), sin los ya elegidos; la lista es `position: fixed` bajo el campo (2px), 320px, z-index 270, sigue al campo con `src/fixed-anchor.js` (el mismo patrón de fragmentos y menciones), fondo `--c-white`, borde `--c-border`, sombra `0 8px 28px rgba(0,0,0,.18)`, activa / hover `--c-row-hover`. Enter o clic eligen → píldora `{ name, email }`; un texto que no coincide con nadie pero es un correo se ofrece como «Usar «…» como correo» (Enter o coma lo añaden como píldora libre, como antes); sin coincidencias, «Sin resultados para '…'». Teclado: ↑ ↓ mueven, Enter / Tab eligen, Escape cierra, Backspace con el campo vacío quita la última píldora. El contacto de la ficha llega prellenado como primera píldora y se puede quitar como cualquiera. Al enviar o programar van las listas de correos (`emailsOf`) y la cronología sigue mostrando los nombres; un borrador antiguo con CC/Cco en texto se convierte en píldoras |

### Iconos de línea (`src/action-icons.js`)

Todos los iconos de acción y de tipo de campo son SVG de 24×24 con `fill="none"`,
`stroke="currentColor"`, trazo 1.8px y extremos redondeados (`ico()`); se muestran
a la escala 20 / 16 / 13 del `.ico`. Los de tipo de campo (`FIELD_ICONS`, selector
«Tipo de campo» de Ajustes › Propiedades, 18px dentro de `.ksel__ico`) son:

| Tipo | Clave | Icono |
|---|---|---|
| Texto de una línea / varias líneas | `text` / `textarea` | «T» / líneas de párrafo |
| Número / Número (moneda) / Porcentaje / Puntuación | `number` / `currency` / `percent` / `score` | «#» / «$» en círculo / «%» / bandera (la misma de `priority`) |
| Selector de fecha / de fecha y hora | `date` / `datetime` | calendario / reloj (y el campo se edita con el calendario del sistema, §2 «Selector de fecha», 14-dic-2026) |
| Selección desplegable / Casilla de verificación | `enum` / `bool` | lista con marcas / casilla marcada |
| Usuario | `user` | persona |
| Número de teléfono / Correo / URL | `phone` / `email` / `url` | auricular / sobre / eslabones |
| Archivo | `file` | hoja con esquina doblada (añadido 25-nov-2026) |
| Cálculo | `calculation` | calculadora: marco con línea y 6 puntos (añadido 25-nov-2026) |
| Acumulación | `rollup` | sigma Σ (añadido 25-nov-2026) |
| Sincronización de propiedades | `sync` | dos flechas en círculo (añadido 25-nov-2026) |
| Identificador / Etapa / Estado / Prioridad | `id` / `stage` / `status` / `priority` | tarjeta / barras / círculo con marca / bandera |

El icono «Vista previa» de las filas de lista (`ACT_ICONS.preview`, panel con línea)
va en `.preview-btn` (30×24, borde `--c-text`, `--r-sm`) a 16px, aparece al pasar
el ratón por la fila y lleva el tooltip estándar `.tip > .tip__text` («Vista
previa») debajo del icono; el clic abre el panel de vista previa de la lista y, si
el panel ya muestra esa fila, lo cierra (alterna; corregido 28-nov-2026).

### Alineación
- Botones, píldoras, chips y campos van centrados verticalmente con `inline-flex` /
  `flex` + `align-items: center`; los textos no saltan de línea (`white-space: nowrap`).
- Fila etiqueta–valor: etiqueta arriba (`.field` y `.props`), nunca apilada por carácter.
- Celdas de tabla: texto alineado a la izquierda, relleno horizontal 16px, iconos y
  avatares centrados en la fila.

## 3. Iconos

### Familias (dos, cada una con su uso)

| Familia | Archivo | Técnica | Cuántos | Dónde se usa |
|---|---|---|---|---|
| **Iconos del sistema** `.ico--*` | `src/app.css` | máscara SVG (`mask-image`) sobre `background: currentColor` | 41 | menús, barra lateral, barra superior, buscadores, filtros, botones de icono, pestañas |
| **Iconos de línea** `ACT_ICONS` / `FIELD_ICONS` | `src/action-icons.js` | `<svg>` de línea: viewBox 24×24, **trazo 1.8px**, extremos y uniones redondos, `stroke: currentColor` | 75 | acciones de ficha (Nota, Correo…), actividades, workflows, secuencias, tipos de campo, acciones destructivas (papelera) |

### Color

- **Siempre `currentColor`**: el icono toma el color del texto que lo rodea y cambia
  solo con el tema claro/oscuro. Nunca un color fijo (`#xxx`) dentro del SVG.
- Opacidad **.85** fija; **1** solo en la barra lateral.
- Estados por color de fondo (etiquetas, avatares), no por el color del icono.
- En botones primarios naranjas el icono hereda `--c-white`; en enlaces y `.quick`
  hereda `--c-link`; en texto secundario hereda `--c-muted`.

### Tamaños (escala aprobada 25-nov-2026)

| Tamaño | Uso |
|---|---|
| **20px** | grande: barra lateral, acciones de página |
| **16px** | normal: buscadores, filtros, dentro de botones, barra superior |
| **13px** | en línea: dentro de texto o celdas (enlace externo, indicadores) |

Los tamaños viejos (19, 18, 15, 14, 11px) migran al más cercano (homogeneización).

### Reglas

1. **Prohibido** usar caracteres («✎», «▭»…), emojis o SVG sueltos en el código:
   todo icono sale del catálogo.
2. Un icono nuevo se dibuja primero en `action-icons.js` (línea 1.8px) o
   `app.css` (máscara), se agrega a esta sección, y recién entonces se usa.
3. El catálogo visual completo está en la página de revisión `iconos.html`.

### Catálogo

- **Sistema (41):** arrow-down, arrow-up, automation, bell, board, bookmark, close,
  commerce, content, copilot, crm, data, ext, filter, folder, gear, grid, hang, help,
  highlight, home, library, lines, marketing, marketplace, mic, mic-off, moon, pad,
  phone, pin, plus, rec, reports, rocket, sales, search, service, sun, vmail,
  workspaces.
- **Línea (78):** user, **user-add** (nuevo, aprobado 25-nov-2026), users, thumbsUp,
  **sort-asc**, **sort-desc**, **sort-none** (nuevos, pedido del usuario 19-dic-2026, user-glifos-a-iconos: flecha
  arriba, flecha abajo y doble flecha, el orden de columna en las cabeceras de las listas y tablas —13px en línea,
  centrados con la etiqueta— y en el «Ordenar por» de la barra de filtros, en vez de los glifos «↑ ↓ ⇅ ↕»; también
  «Subir / Bajar» de las listas ordenables de Configuración y marketing),
  **more-v** (nuevo, 19-dic-2026: tres puntos en vertical, el menú de columna, el de etapa del tablero, el de métrica
  y las acciones de actividad de la cronología, 16px, en vez de «⋮»; el «⋯» de los menús de acciones usa el `more`
  horizontal que ya existía),
  **assistant** (nuevo, 19-dic-2026: destello sobrio de cuatro puntas con una chispa menor, el asistente de la barra
  superior, los resúmenes y «Generar con IA», 16px en `.ai-spark` y 13px en línea en botones y menús, en vez de «✦»),
  **undo**, **redo** (nuevos, aprobados por el usuario 30-nov-2026: flecha curva hacia atrás /
  hacia delante, 1.8px; deshacer / rehacer del editor de diseño del registro),
  **refresh**, **export** (nuevos, aprobados por el usuario 30-nov-2026: flecha circular y
  bandeja con flecha hacia arriba, 1.8px; «Actualizar» y «Exportar» del pie de lista),
  thumbsDown, copy, link, image, attach, expand, shrink, clock, info, alert, preview,
  **chevron-up**, **chevron-down** (nuevos, pedido del usuario 14-dic-2026: «Mostrar u ocultar filtros» de las
  listas, 16px `--c-muted` centrados en el botón circular en vez del glifo «︿ / ﹀»),
  **chevron-left**, **chevron-right** (nuevos, 14-dic-2026: ‹ › de mes anterior / siguiente del calendario del
  sistema, `src/date-picker.js`),
  **key** (nuevo, Paquete A 14-dic-2026: llave de los identificadores únicos del asistente de importación — selector
  de propiedad del mapeo, columna «Asignado», texto de ayuda y «Identificador único» de Detalles —, 16px `--c-link`
  en el texto y `--c-muted` en el selector, en vez del emoji 🔑),
  **check** (nuevo, pedido del usuario 11-dic-2026: la palomita de la opción elegida en los
  selectores de propietario y de propiedad, 16px `--c-link`, en vez del glifo «✓»),
  bell, megaphone, chat, form, swap, lightning, delay, goto, **map** (nuevo, aprobado
  25-nov-2026), note, email, call, inbound, outbound, task, meeting, more, invoice,
  quote, paylink, contract, sequence, linkedin, log, whatsapp, sms, schedule,
  **deal** (apretón de manos desde el 25-nov-2026, aprobado por el usuario; antes
  un diamante), ticket, workflow, list, created, stage, prop, system, companies,
  products, custom, text, textarea, number, currency, percent, date, datetime, enum,
  bool, phone, url, id, status, priority, **file** (nuevo), **calculation** (nuevo),
  **rollup** (nuevo), **sync** (nuevo), **edit** (nuevo, aprobado 25-nov-2026),
  **trash** (nuevo, aprobado 25-nov-2026: eliminar / papelera).

### Iconos aprobados el 25-nov-2026 (catálogo `iconos.html`, sección 6)

| Clave | Trazo | Propósito |
|---|---|---|
| `map` | mapa plegado en tres paneles: `<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>` | direcciones y ubicación (dirección de empresa o contacto, «ver en el mapa») |
| `user-add` | cabeza r3.5 y cuerpo con arco como `user`, más un «+» a la derecha: `<circle cx="9.5" cy="8" r="3.5"/><path d="M3 20v-1a6.5 6.5 0 0 1 12-3.5"/><path d="M18.5 14v6M15.5 17h6"/>` | agregar o invitar a una persona (crear contacto, añadir usuario o miembro) |
| `deal` | apretón de manos: `<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>` | el objeto Negocio en toda la app: `OBJECT_ICONS.deals` (Ajustes › Objetos, estado vacío de Negocios), registros asociados del panel de vista previa, «Crear negocio» de la ficha. Reemplaza el diamante. La barra lateral no lo usa: «Negocios» cuelga de «Ventas» (`.ico--sales`), que no cambia |
| `trash` | papelera: `<path d="M3.5 6h17"/><path d="M19 6v13.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8.5 6V4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>` | **eliminar / papelera**: «Eliminar» de la barra masiva de las listas (16px), «Restaurar registros eliminados» del menú Acciones / ⋮ (16px), «Eliminar grupo» del editor de lógica y «Eliminar etapa» de las etapas del ciclo de vida (16px, dentro de `.icon-btn`), «Quitar grupo» del editor de workflows (13px, en línea con el texto). **Regla:** toda acción destructiva usa este icono; los emojis «🗑» quedan prohibidos (se retiraron los 4 que había el 25-nov-2026) |

### Icono de «Modificar» (`edit`, aprobado por el usuario 25-nov-2026)

Lápiz con línea de base (candidato B): `<path d="M12 20h8"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 17l-4 1 1-4L16.5 3.5z"/>`
(línea 24×24, trazo 1.8px, `currentColor`).

- Reemplaza **todos** los caracteres «✎» de la app (editar nombre del registro,
  editar propiedad en la ficha y en la vista previa, «Editar filtros rápidos»,
  edición masiva, celdas editables `.cell__pen`).
- Es distinto del lápiz de «Nota» (`note`), que se queda como está.

## 4. Inconsistencias detectadas (24-nov-2026; el usuario elige cuál queda)

Variantes del mismo componente que hoy conviven con medidas distintas. **No se
unificaron**: se listan para decidir.

| # | Componente | Variante A | Variante B (y más) | Dónde |
|---|---|---|---|---|
| 1 | Botón primario / fantasma | 40px, relleno 0 16px, `--r-sm` (`.btn`) | 40px píldora 0 20px (`.btn--pillx`, cabeceras de listas) · 36px píldora (`.dint__card`, `.dint__monitor`, `.seg__searchrow`, `.hlpop__foot`) · 44px píldora (`.seg__actions`, `.sedit__actions`) · 32px (`.btn--sm`, fichas, Marketing › Correo, Bandeja) · 44px (`.preview__foot .btn`) · 40px con relleno 6px 12px y 12.8px (`Datos › Conectar una aplicación`) · 32px redondo 50 % con 18px (`+` de Bandeja) | Listas, Datos, Segmentos, fichas, Bandeja, Marketing, vista previa |
| 2 | Botón de icono | 32px `--r-sm` 18px (`.icon-btn`) | 40px redondo 16px (`.icon-btn--round`) · 32px redondo 15px (`.icon-btn--sm`) · 34px (`.card__head--about .icon-btn--round`, fichas) · 22px (`.icon-btn--xs`) · 16px (`.pmoves .icon-btn`) | Listas, fichas, Diseño de registro |
| 3 | Campos de texto / `select` | 40px (`.field input`, `.field select`, importación) | 48px y 16px (Configuración › Perfil, `.gphone`) · 44px (`.acc__search`, `.more-menu__search`) · 42px (`.pmenu__search`) · 38px (`.seg__crit`, `#seg-modal`, `#sedit-modal`) · 36px (`.sedit__addmember`, `.imp__map`, `.advc`, `.adv-row`, `.hier__search`) · 34px (`.sedit__ai-row`, `.cd-assoc__label`, `.cd-items`, `.seqan__chartctl`, `.wfl__filters`) · 32px (`.imp__newprop`, `.ctable__rate`, `.inbox__filters`, `.stable`, Informes) · 30px (`.ibs__table`) · 28px y 12.8px (`select` de las fichas) | Configuración, Segmentos, Importación, filtros avanzados, Bandeja, Informes, fichas |
| 4 | Buscador | 32px `--r-sm` ancho 300px (`.search`) | 40px píldora ancho 260px borde `--c-nav` (`.search--pill`, listas) · 44px píldora (Configuración) | Listas vs. resto |
| 5 | Filas de tabla | th 44px / td 48px (`.table`) | th 45px (listas, por el borde inferior) · th 40px (Datos › historial, `.dint__table`) · td 32px (`.dint__table`) · 36px (`.table--compact`, `.tpls__stattable`) · 40px (`.seqs__folder`) · 60–61px (Segmentos, `.seg__table`) · 71 / 105px (Plantillas, celdas de varias líneas) · 65px (Contactos con dos líneas) | Listas, Datos, Segmentos, Plantillas, Secuencias |
| 6 | Iconos `.ico` | 20px | 16px (`.search`, `.ico--filter`, `.ico--board`, `.ico--grid`, barra superior) · 13px (`.cell-link .ico--ext`) · 14px (`.ico--inline`) · 15px (`.thmenu`) · 18px (`.icon-btn--ico`) · 19px (`.callbox__ico`) | Toda la app |
| 7 | Píldoras `.pill` | 40px 0 16px | 32px (fichas) · 44px (Diseño de registro, Administrar vistas) · 36px 0 4px (`.pill--xs`) | Listas, fichas, Diseño de registro, Vistas |
| 8 | Avatares | 32px (`.avatar`) | `.avatar--sm` tiene dos reglas (28px y luego 24px; gana 24px) · `.avatar--xs` dos reglas de fuente (10px y 13px; gana 13px) · 28px (barra superior) · 84px (Configuración › Perfil) | Barra superior, listas, Configuración |
| 9 | Etiquetas `.tag` | 24px 12.8px | 22px y 12px (`.tag--beta` en Datos) · con relleno vertical 3px en las fichas (`.tag` dentro de `.props`) | Datos, fichas |
| 10 | Títulos `h1` | 22px / 600 (`.page-title`: Contactos, Informes, Bandeja, Llamadas, Plantillas…) | 22px / 500 (`h1` base) · 20px / 500 (Datos, Importar, Crear segmento) · 24px / 600 (Workflows) · 16px / 600 (editor y creación de workflow) · 24px / 500 en `h2` de Configuración | Datos, Segmentos, Workflows, Configuración |
| 11 | Títulos `h2` | 16px / 600 (tarjetas de Informes, Secuencias) | 22px (Diseño de registro, Crear workflow 700) · 18px / 500 (Datos, Importar, Crear segmento) · 17px / 700 (Bandeja) · 15px (Datos) · 12.8px (carpetas de Plantillas y Fragmentos) | Varias |
| 12 | Tamaños de letra sin token | tokens 12.8 / 14 / 16 / 22 | 15px (67 reglas: `.menu__item`, `.menu__title`, `.seg__tab`…) · 12px (34) · 13px (23) · 18px (28) · 20px (23) · 24px (9) · 17px (5) · 11px (15, badges) · 10px (12) · 28px (`.kpi__value`) · 26px · 9px | `src/app.css` |
| 13 | Colores sin token | 21 tokens de `:root` | 205 colores literales fuera de `:root`; los más repetidos: `#d94c53` (rojo de error/peligro, 25 reglas), `#fff` (18), `#cbd6e2` (16), `#0091ae` (azul, 13), `#e3e8ee` (12), `#f3f6f9` (10), `#ff7a59` (9), `#1f9a63` (verde de éxito, 9), `#6b7a8d` (9), `#7fd1de` (8), `#00a38d` (7), `#f2545b` (7), `#99acc2` (7). Faltan tokens de estado (error, éxito, info) | `src/app.css` |
| 14 | Rellenos sin token | `--sp-*` | `.menu__item` 11px 20px · `.tip__text` 10px 14px · `.toast` 12px 20px · `.badge` 0 5px · `.icon-btn` 1px 6px (relleno nativo del `button`) | Menús, tooltips, toast |
| 15 | Enlaces sin acción | — | Pantalla de acceso (`/`): el logotipo («Página principal»), «Solicitar demostración», «Política de privacidad», «Administrar las cookies» y «Política de cookies» son `href="#"` sin manejador («crear una cuenta» sí responde). Los `#` de la barra lateral (Marcadores, Contenido, Comercio, Copilot, Marketplace) y de la barra superior sí responden: abren el diálogo «En construcción». La flecha «‹» de las métricas de Negocios no hace nada al cargar (la pista ya está al principio) | Acceso, Negocios |
| 16 | Errores de consola al pulsar | — | Ficha de tarea (`/tasks/record/?id=1`): «Notas +», «Recordatorio +» y «Repetir +» lanzan `Cannot read properties of null (reading 'scrollIntoView')` (buscan una sección que no existe en la ficha). Lista de tareas: «Crear cola» es el envío del formulario de «Cola ▾» y solo funciona con ese panel abierto. Las pruebas los omiten (`skip`) y los dejan documentados | Tareas |

## 5. Sistema homogeneizado (aprobado por el usuario, 25-nov-2026)

Decisiones del usuario sobre las inconsistencias de la sección 3; son la
definición oficial y la meta de la migración por módulos:

1. **Botones: dos alturas** — 40px normal y 32px compacto (`.btn--sm`).
   Desaparecen el 30, 36 y 44 sueltos (migran a 40 o 32 según densidad).
2. **Color primario: naranja `--c-primary`** para toda acción primaria.
   **Excepción oficial aprobada**: el «Agregar …» de las listas
   (`.btn--primary.btn--pillx`) se **queda verde azulado `--c-link`**.
   Rojo `#d94c53` solo para peligro. `.btn--green` y el azul marino
   `#253342` se eliminan (migran a primario o secundario).
3. **Botones de icono: 40 redondo / 32 / 22**. El de 34 (fichas) migra a
   32; el de 18×16 (reordenar propiedades) migra a 22.
4. **Iconos `.ico`: escala 20 / 16 / 13** (grande / normal / en línea),
   opacidad .85 fija (1 solo en barra lateral). Los 19, 18, 15, 14 y 11
   migran al más cercano.
5. **Píldoras: 40 base / 32 compacta**. Los 44–48 de asistentes y envíos
   migran a 40 salvo aprobación puntual.
6. **Campos: 40 base / 32 compacto**. Configuración baja de 48 a 40; los
   select de ficha suben de 28 a 32 (y letra de 12.8 a 14).
7. **Tablas: cabecera 44 fija, fila 48 normal, 36 compacta** documentada.
   Sin alturas fijas mayores: el contenido de varias líneas crece desde 48.
8. **Títulos: h1 22px/600 en todas las pantallas**; h2 16px/600; el 24 de
   Workflows baja y el 20 de Datos sube.

**Estado de la migración por módulos** (solo bajo `body[data-type="…"]` de cada módulo):
- **Contactos** (lista y ficha, 27-nov-2026): medidas de §2/§5 e icono `edit` donde iba el carácter ✎. Y en la ficha
  (22-dic-2026, pedido del usuario al notar que el «⧉» no era el del catálogo): copiar = `copy` 13px en línea junto al
  valor (cabecera y tarjetas de asociación con `.assoc-card__value`), regenerar = `refresh` 13px y engranajes con
  `.ico--gear` 16px, igual que Empresas — ya no quedan caracteres ⧉ ↻ ⚙ como icono en ninguna de las 5 fichas.
- **Empresas** (lista y ficha, 2-dic-2026, aprobado por el usuario «ponlo todo de acuerdo al design.md»): lo mismo
  que Contactos y, además, en la ficha: copiar = `copy` 13px en línea junto al valor (cabecera y tarjetas de
  asociación), regenerar = `refresh` 13px en el botón de icono xs de 22px, y los engranajes «Configurar» (botón de
  icono de 32) y «Personalizar» (barra de pestañas) con el icono del sistema `.ico--gear` 16px. En las filas de
  tarjeta de asociación el valor y su copiar van juntos (`.assoc-card__value`): si no caben junto a la etiqueta bajan
  de línea como unidad (§6 regla 1), nunca el icono solo.
- **Negocios** (lista, vista de panel y ficha, 8-dic-2026, pedido del usuario «corrige el front end para estos»):
  homogeneizado igual que Contactos y Empresas (mismas reglas de `body[data-type="deals"]`, también en la lista):
  `edit` donde iba ✎ (título, filas de propiedades incluida la fila Pipeline, celdas de la lista, «Editar» de la barra
  masiva), `copy` 13px junto al valor en las tarjetas de asociación (`.assoc-card__value`), `refresh` 13px en «Regenerar»
  y `.ico--gear` 16px en «Configurar» y «Personalizar». La barra de etapas de la ficha y las tarjetas del panel no
  tenían ninguno de esos cuatro caracteres; sus «⋮ ‹ + ↗ ✦» son los pendientes comunes de abajo.
- **Tickets** (lista, vista de panel y ficha, 9-dic-2026, mismo pedido): homogeneizado igual que Negocios (mismas
  reglas de `body[data-type="tickets"]`, también en la lista): `edit` donde iba ✎ (título, filas de propiedades
  incluidas Pipeline y Estado del ticket, celdas de la lista, «Editar» de la barra masiva), `copy` 13px junto al valor
  en las tarjetas de asociación, `refresh` 13px en «Regenerar» y `.ico--gear` 16px en «Configurar» y «Personalizar».
  La barra de estados de la ficha, el selector de pipeline de la lista (pastilla + menú) y las tarjetas del panel no
  tenían ninguno de esos cuatro caracteres; sus «⋮ ‹ + ↗» y el «✓» de las columnas cerradas son los pendientes comunes
  (el «✓» de la opción elegida de los selectores de propietario y de propiedad ya es el icono «check» del catálogo,
  11-dic-2026; el de las columnas cerradas del tablero sigue siendo texto, pendiente).
- **Tareas** (lista, vista de panel y ficha, 9-dic-2026, mismo pedido): homogeneizado igual que Tickets (mismas
  reglas de `body[data-type="tasks"]`, también en la lista): `edit` donde iba ✎ (título, filas de propiedades incluidas
  Estado y Prioridad, celdas de la lista, «Editar» de la barra masiva), `copy` 13px junto al valor en las tarjetas de
  asociación, `refresh` 13px en «Regenerar» y `.ico--gear` 16px en «Configurar» y «Personalizar». «Marcar como
  completada» / «Reabrir tarea», el panel de subtareas, las colas de la lista (filtro «Cola», «Administrar colas»,
  «Iniciar N tareas») y las tarjetas del panel no tenían ninguno de esos cuatro caracteres; sus «⋮ ‹ + ↗» y los «‹ ›»
  de la barra de cola son los pendientes comunes. Con Tareas quedan homogeneizados los cinco módulos; solo Contactos
  conserva ⧉ ↻ ⚙ en su ficha (pendiente de su propia tarea).
- **Glifos migrados en todos los módulos** (pedido del usuario 19-dic-2026, user-glifos-a-iconos; cierra la lista de
  pendientes): «⋯» → `more` (16px en `.icon-btn`), «↑ ↓ ⇅ ↕» → `sort-asc` / `sort-desc` / `sort-none` (13px en línea
  en cabeceras, «Ordenar por», «Subir / Bajar»), «+» → `.ico--plus` (añadir filtro, añadir columna, añadir vista,
  «Crear tareas» de la barra masiva), «↗» → `.ico--ext` (13px en línea tras el texto del enlace, también en el menú
  lateral de Configuración `.snav__ext` y en los menús), «⋮» → `more-v` (menú de columna, de etapa, de métrica y
  acciones de actividad), «✦» → `assistant` (`.ai-spark` 16px; 13px en línea en botones y menús); los «↗ ↙» de
  salida / entrada del marcador usan `outbound` / `inbound`. Envoltorios de tamaño en `app.css`: `.ico-13` (+
  `.ico-13--lead` cuando va delante de un texto), `.th__sorticon`, `.ai-spark`. Quedan como texto, porque no son
  iconos: las asas de arrastre «⋮⋮» y los enlaces de texto «+ Agregar…» (`.link-btn`). «Mostrar u ocultar filtros»
  ya no usa «︿ / ﹀»: lleva los chevrons `chevron-up` / `chevron-down` del catálogo (14-dic-2026).

**Gráficas del panel «Ventas Extranjero»** (17-dic-2026, pedido del usuario): clases `.viz-*` (barras, línea
acumulada, leyenda, ayuda al pasar el cursor, «Ver datos») y `.dashf*` (barra y panel de filtros), solo con los tokens
existentes. Orden fijo de colores de serie: `--c-link`, `#ff7a59`, `#6a78d1`, `#f2547d`, `#0091ae`, `#425b76` (los que
ya usaban los informes); el año anterior va en `--c-muted` al 50 %. Toda gráfica lleva leyenda y tabla «Ver datos».

**Informes y «Crear panel»** (17-dic-2026, pedido del usuario): clases `.rp__*` sobre los componentes existentes
(`.table`, `.tabs`, `.drawer`, `.radio`, `.wfc__card`, `.funnel__select`, `.pager`), solo con los tokens existentes. Lateral
«Examinar» de 260px (220px hasta 1360px de ancho). Con menos de 960px para la tabla, «Acciones» baja debajo del nombre.

## 6. Reglas de uso

0. **Teléfonos: un solo formato en toda la app** (aprobado por el usuario,
   25-nov-2026): código de país + dígitos agrupados con espacios + extensión
   («+52 72 2123 2580, ext. 4»), siempre vía `displayPhone`/`formatPhone` de
   `src/phone.js`. Prohibido mostrar `record.phone` crudo. Pendientes de corregir:
   tabla de fusionar duplicados y detalle rápido de paneles.

1. **Etiquetas nunca se apilan**: en filas etiqueta-valor, la etiqueta no se
   rompe por carácter; si falta espacio, el valor envuelve o baja de línea.
   Cuidado con `overflow-wrap: anywhere` heredado en contenedores flex.
2. **Todo botón hace algo**: ningún botón o enlace muerto ni toast vacío
   (`tests/pantallas.spec.js` lo comprueba con clics reales en cada pantalla).
3. **Anchos de prueba obligatorios**: toda pantalla se verifica a 1440px y
   1280px sin texto encimado, cortado ni apretado.
4. **Iconos**: sistema `.ico` con `currentColor` (heredan el tema solos).
5. **Tema oscuro**: cualquier componente nuevo se verifica en ambos temas.
6. **Capturas base**: una por pantalla y ancho (`tests/pantallas.spec.js`,
   `tests/contactos.spec.js`). Solo se regeneran cuando el usuario aprueba un
   cambio; nunca con `--update-snapshots` por cuenta propia.
