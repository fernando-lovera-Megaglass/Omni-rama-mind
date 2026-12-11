# Evidencia — user-kpis-sticky-scroll (11-dic-2026)

Pedido del usuario (11-dic-2026, captura de la lista de Contactos): al hacer scroll la tira de métricas (`.kpis`)
desaparecía con la página. 1) Debe quedar fija mientras se desplaza la tabla, por encima de ella y respetando el orden
de los demás elementos fijos, con fondo `--c-white` y su borde de siempre, en las cinco listas. 2) La barra horizontal
de la pista (`.kpis__track`) estaba oculta y solo se navegaba con las flechas: debe verse una barra fina y arrastrable
bajo las métricas (pulgar `--c-border` / `--c-muted` sobre pista transparente), sin engordar la tira más de lo mínimo.
3) DESIGN.md actualizado.

## 1) Tira pegajosa (`src/app.css`, `.panel--list .kpis`)

- `position: sticky; top: var(--topbar-h)` (56px, la barra superior también es pegajosa, z 40) y `z-index: 24`: por
  encima de la tabla y de sus columnas fijas (z 3–4) y por debajo de la barra superior (40) y de la barra de selección
  masiva `.bulk` (25). Solo en las listas (`.panel--list`): la tira estática de marketing y las tarjetas sueltas de
  informes no cambian.
- Fondo `--c-white` (ya lo tenía) y, para que las filas no asomen por sus márgenes (`--sp-8` arriba, `--sp-16` abajo),
  dos bandas blancas (`::before` / `::after`) que a reposo se confunden con el panel blanco de la lista. Borde y radio
  iguales que hoy.
- Elementos fijos de la lista que se respetan: la barra superior (sticky 0, z 40), la barra de selección masiva
  `.bulk` (sticky 0, z 25, aparece al marcar filas) y las columnas fijas de la tabla (sticky en x, z 4). La cabecera de
  la tabla y la barra de filtros **no son pegajosas** en Omni (no hay regla `sticky` para ellas): la tira es ahora lo
  único que queda fijo bajo la barra superior.

Medido (modo demo, métricas activadas; `herramientas/medidas-antes|despues/*.json`):

| | Antes | Después |
|---|---|---|
| Sin scroll (Contactos, 1440) | tira en y=360, 76px, `position: static` | tira en y=360, **84px**, `position: sticky`, `top: 56px`, `z-index: 24` |
| Tras 500px de scroll | la tira se va: y=−140 (fuera de la ventana), bajo el punto central hay una fila | **la tira queda en y=56** (justo bajo la barra superior), entera, y bajo su punto central sigue estando la tira (la tabla pasa por debajo) |
| Las cinco listas tras 500px (1440 y 1280) | Contactos −140, Empresas −186, Negocios −134, Tickets −186, Tareas −186 | **las cinco en y=56**, 84px, sticky, la tabla por debajo |
| Flechas ‹ › con la tira pegada | desplazan 320px | igual (scrollLeft 300 tras «›», con ajuste a la métrica) |

## 2) Barra horizontal de la pista (`src/list.js`, `src/app.css`)

Chromium, Safari y Firefox en macOS dibujan la barra nativa **superpuesta**: no ocupa sitio y no se ve hasta que se
desplaza (y Playwright en modo headless no la pinta nunca), así que «mostrar la nativa» no daba una barra visible y
arrastrable. La pista conserva la nativa oculta y la tira dibuja la suya:

- Marcado: `.kpis__scroll` (columna) > `.kpis__track` (igual que antes, 74px) + `.kpis__bar` (`role="scrollbar"`,
  `aria-controls="kpis-track"`, `aria-valuenow`, `tabindex="0"`) > `.kpis__thumb`.
- Medidas y tokens: banda de `--sp-8` (8px) con margen `0 --sp-8`, pista transparente; pulgar de `--sp-4` (4px) de
  alto centrado, ancho proporcional a lo visible (mínimo 24px para poder agarrarlo), `--c-border`, `--c-muted` al
  pasar el ratón o arrastrar, radio `--r-pill`; foco `outline` 2px `--c-link`. **La tira pasa de 76 a 84px** (74 de la
  métrica + 8 de la barra + bordes), el mínimo para alojarla sin tocar las métricas; anotado en DESIGN.md.
- Comportamiento (`updateKpisBar` / `wireKpisBar`): el pulgar sigue al scroll de la pista (también al de las flechas
  ‹ ›, que siguen igual); arrastrar el pulgar desplaza las métricas (sin ajuste a la métrica mientras se arrastra,
  `.is-dragging`, y con ajuste al soltar); un clic en la pista salta ahí; ← → con el foco desplazan 320px; sin
  desbordamiento la barra se oculta (`.is-idle`, `visibility: hidden`) sin perder su alto, así la tira no salta.

Medido (Contactos, 1440): barra 1172×8 en y=435 (bajo la pista de 74), pulgar 774×4 (1188 / 1800 de lo visible) en
`--c-border`; arrastrarlo 200px desplaza la pista y `aria-valuenow` pasa de 0 a > 0 (spec).

## 3) DESIGN.md

Fila «Tira de métricas (listas)»: contenedor **84px** (antes 76) con la barra; pegajosa en las listas (`top: var(--topbar-h)`,
z 24 bajo la barra superior 40 y la barra masiva 25, bandas blancas de los márgenes); barra horizontal visible y
arrastrable (`.kpis__scroll` > `.kpis__track` + `.kpis__bar` > `.kpis__thumb`, tokens y comportamiento); la nativa
sigue oculta; las tarjetas sueltas y la tira estática no son pegajosas.

## Capturas (1440 y 1280)

| Estado | Archivos |
|---|---|
| Tira de Contactos y de Negocios sin scroll (antes 76px sin barra / después 84px con la barra) | `antes-/despues-<lista>-tira-<ancho>.png` |
| Zoom al borde inferior de la pista (antes nada / después la barra con su pulgar) | `antes-/despues-<lista>-pista-zoom-<ancho>.png` |
| Tras 500px de scroll (antes la tira ya no está / después pegada bajo la barra superior con la tabla por debajo) | `antes-/despues-<lista>-tras-scroll-<ancho>.png` |

Sin texto encimado ni cortado a 1440 ni a 1280; sin errores en consola (fixture).

## Pruebas

- **Spec nuevo** `tests/kpis-sticky-scroll.spec.js` (demo, 1440 y 1280; 7 pruebas × 2 anchos): en las cinco listas la
  tira es `sticky` con fondo blanco, z entre las columnas fijas (4) y la barra superior / masiva, mide 84px, tras 500px
  de scroll queda exactamente bajo la barra superior sin cambiar de tamaño ni de x, la tabla pasa por debajo (también
  por el margen inferior) y las flechas siguen desplazando; la barra de la pista (`role="scrollbar"`, 8px, pulgar de 4px
  proporcional en `--c-border`) se arrastra, el clic en la pista salta, ← → desplazan y la tira sigue de 84px con sus
  flechas de 32; la tira estática de marketing no es pegajosa. **14/14 en verde**; con `tira-metricas-borde` y
  `frontend-negocios` en el mismo servidor fresco: **32/32** (`herramientas/spec.log`).
- Capturas: `herramientas/capturas.spec.js` (+ `pw.config.js`, puerto 4551; FASE=antes antes de tocar código).
- Smokes (`herramientas/smokes/`): `smoke-deals` (tira de la lista de negocios) y `smoke-views` en verde.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  ver «Resultado de la suite» abajo. **Capturas base de las listas**: Negocios es la única lista cuya base muestra la
  tira (las demás la traen apagada): su captura cambia por diseño (la tira mide 84 en vez de 76 y lleva la barra) y
  **no se regeneró**; las de Contactos, Empresas, Tickets y Tareas no cambian (la tira apagada no se dibuja y el
  `sticky` no mueve nada a reposo).
- `npm run build` en verde (`herramientas/build.log`).

## Resultado de la suite

(pendiente de completar al terminar la ejecución)

## Hallazgo fuera del alcance (sin tocar)

- La barra de selección masiva `.bulk` es pegajosa con `top: 0`, así que al desplazar queda bajo la barra superior
  (que es pegajosa de 56px y z 40); no cambia con esta tarea.

## Qué falta / para decidir

1. Captura base de `negocios-lista` (1440 y 1280): cambia por diseño (tira de 84px con barra) y no se regeneró; al
   aprobarse, regenerarla. `datos-importar` a 1280 sigue pendiente de antes.
