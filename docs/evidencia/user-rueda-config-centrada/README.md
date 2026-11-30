# Evidencia — user-rueda-config-centrada (30-nov-2026)

Reporte del usuario (30-nov-2026, captura del panel de vista previa de Empresas): el engranaje «Personalizar»
(`.icon-btn.icon-btn--round.icon-btn--sm` + `.ico--gear`) se veía descentrado. Regla documentada por Kimi en
DESIGN.md §2 («Botón de icono redondo»): el botón es `inline-flex` con `align-items` + `justify-content: center`, el
glifo queda centrado siempre, y la variante `--sm` lleva glifo de 15px (el botón de 40px, 16px). Aplicado a TODOS los
usos de `.icon-btn--round` y `--sm`.

## Qué había (medido con Playwright, `herramientas/medidas-antes/`, igual a 1440 y 1280)

| Dónde | Botón | Antes |
|---|---|---|
| Panel de vista previa (Contactos, Empresas, Negocios, Tickets) › «Personalizar el panel» | `<a>` 32 × 32 | `display: block`, glifo `.ico--gear` de **20 × 20** desplazado **−5 / −5** px respecto al centro (pegado a la esquina superior izquierda) |
| Ficha › tarjetas de asociación («Editar tarjeta», «Buscar») | 32 × 32 | `display: block`, glifo de **20 × 20** desplazado **+1 / −1** |
| Ficha › «Personalizar la tarjeta» (Acerca de) | 32 × 32 | `display: block`, glifo 16 × 16 desplazado 0 / −1 (regla particular de Contactos) |
| Barra de listas › «Ver configuración» | 40 × 40 | glifo de **18 × 18** (DESIGN.md: 16) salvo en Contactos (16, regla particular) |
| Editor › «Agregar tarjeta» (×2) | 40 × 40 | glifo de **18 × 18** |
| Editor › lápices y cierre de sección, lista › «Editar filtros rápidos» (todos `--sm`) | 32 × 32 | `display: block`, glifo 16 / 18 (reglas particulares) |

## Qué cambió (`src/app.css`, solo reglas de componente)

- `.icon-btn--round` y `.icon-btn--sm`: `display: inline-flex; align-items: center; justify-content: center;
  padding: 0` (dentro de un contenedor flex el navegador los computa como `flex`, con el mismo centrado).
- Glifo por tamaño de botón: `.icon-btn--round .ico / svg` **16px**; `.icon-btn--sm .ico / svg` **15px** (la
  variante `--sm` gana por ir después); los iconos de línea (`svg`) dentro de ellos con opacidad .85 como manda §3.
- Se retiran los tamaños particulares que contradecían la regla: `.card__head--about .ico--gear` (16px → lo fija el
  botón, 15), `.lsection__head .icon-btn svg` (16 → 15 por ser `--sm`) y la regla de Contactos de «Editar filtros
  rápidos» (16 → 15). Las reglas de centrado particulares de Contactos (`display: inline-flex` en «Editar filtros
  rápidos») quedan redundantes con la general y no se tocan.
- Ningún valor fuera de la tabla: 40 / 32 (botones), 16 / 15 (glifos documentados).

## Medido después (`herramientas/medidas-despues/`, 1440 y 1280)

Los 60 botones redondos / `--sm` medidos (4 listas con su panel, la ficha de contacto y el editor) quedan con el
glifo centrado (desplazamiento 0 / 0 en todos) y al tamaño documentado: **16px** en los de 40 (barra de listas,
«Agregar tarjeta») y **15px** en los `--sm` («Personalizar» del panel, engranajes y lupas de las tarjetas de
asociación, «Personalizar la tarjeta», lápices y cierres de sección, «Editar filtros rápidos»). Los botones con
carácter de texto (⋮, +, ↻, ︿, ⋯, ×) también quedan centrados por el mismo `inline-flex`.

Capturas (1440 y 1280): `antes-/despues-panel-empresas-engranaje-boton-<ancho>.png` (el botón solo),
`…-panel-empresas-acerca-de-…` (cabecera «Acerca de» del panel), `…-lista-empresas-con-panel-…` (la lista con el
panel abierto), `…-lista-contactos-engranaje-boton-…` («Ver configuración», 40px), `…-ficha-engranaje-boton-…` y
`…-ficha-tarjeta-asociacion-cabecera-…` (engranaje de una tarjeta de asociación), `…-ficha-acerca-de-cabecera-…`
(«Personalizar la tarjeta») y `…-editor-agregar-tarjeta-…` / `…-editor-agregar-tarjeta-zona-…` («Agregar tarjeta»).

## Pruebas

- `tests/rueda-config-centrada.spec.js` (nuevo, 6 × 2 anchos = 12): en las cuatro listas (barra y panel), la ficha y
  el editor, todo `.icon-btn--round` / `--sm` visible es `inline-flex` (o `flex` dentro de un contenedor flex) centrado
  en los dos ejes, con el glifo centrado (|dx|, |dy| ≤ 0,5px) y de 16 / 15px según el tamaño; el engranaje del panel
  mide 32 con glifo de 15; «Agregar tarjeta» 40 con glifo de 16. **12 / 12 en verde.**
- Ajustada `tests/frontend-contactos.spec.js`: los tres glifos en botones `--sm` que fijaba en 16px (lápiz del
  título, «Editar filtros rápidos», «Personalizar la tarjeta») pasan a 15px (la regla documentada hoy).
- Suite oficial completa (todos los specs permanentes, 234 pruebas a 1440 y 1280, en un servidor de desarrollo
  recién arrancado en el puerto 4331): **218 en verde, 16 en rojo**, todos visuales, todos pequeños y explicados:
  - **por esta tarea (glifos a 16 / 15px y centrados)**: `contactos-lista` ×2 (4 px: «Editar filtros rápidos» 16 → 15),
    `contactos-ficha` (125 / 32 px), `empresas-ficha` (123 / 101), `negocios-ficha` (254 / 101), `tickets-ficha`
    (204 / 101) y `tareas-ficha` (204 / 101) a 1440 / 1280 («Personalizar la tarjeta» 16 → 15 y los engranajes y lupas
    de las tarjetas de asociación 20 → 15, centrados). Capturas base sin regenerar (ver «Qué falta» 1).
  - `diseno-de-registro` ×2 (1 838 / 1 691 px): ya pendiente de aprobación por las tareas anteriores del editor; esta
    suma «Agregar tarjeta» 18 → 16 y los lápices / cierres de sección 16 / 18 → 15.
  - Bandeja ×2 (17 px): pendiente de aprobación desde la tarea del selector de propietario.
  Las 88 pruebas funcionales (cada botón y enlace responde, sin errores en consola) pasan.
- `npm run build` en verde.

## Qué falta / para decidir

1. Capturas base: las pantallas con botones redondos cambian de forma mínima (glifos de 18 → 16 y 20 → 15, centrados):
   ver en la suite cuáles salen en rojo por esta tarea; **no se regeneraron** (pendientes de aprobación, junto con las
   ya conocidas).
2. Los cambios sin commit de Kimi (`DESIGN.md` fila «Botón de icono redondo» y `scripts/build-queue.json`) se
   conservaron y van en el commit; a la fila «Botón de icono pequeño» se le añadió la misma regla de centrado y
   glifo de 15px.
