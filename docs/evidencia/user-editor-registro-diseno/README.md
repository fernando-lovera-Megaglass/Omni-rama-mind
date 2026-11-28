# Evidencia — user-editor-registro-diseno (28-nov-2026)

Pedido del usuario (28-nov): el editor de diseño del registro (`/layout/?type=…`) funciona pero su interfaz no seguía
DESIGN.md. Cinco puntos: 1) textos en inglés y cortados en las tarjetas; 2) tarjetas con las medidas del sistema,
iconos del catálogo y asas de arrastre documentadas; 3) cabecera con botones del sistema (40 / 32, píldora primaria
para «Guardar y salir»); 4) pestañas «Editar diseño / Configuración» con el componente de pestañas documentado;
5) estado de guardado con un componente del sistema. Documentar en DESIGN.md lo que hiciera falta.

## Qué cambió (`src/layout.js`, `src/layout-defaults.js`, `src/app.css` bloque del editor, `DESIGN.md`)

| Punto | Antes | Después |
|---|---|---|
| 1 Textos | 8 descripciones en inglés («Record insights…», «Recent interactions…», «Sentiment…», «Challenges…», «Positive feedback…», «Missing data…», «Duplicate records…», «Record summary…»); 12 de 17 descripciones cortadas con «…» a 1440; «Información de contactos» e «Interacciones recientes» no eran los nombres de la ficha | catálogo en español con el nombre real de cada tarjeta (**«Resumen de contactos»**, **«Actividades recientes»**, «Tarjeta de asociación: empresas»…); la descripción envuelve (`overflow-wrap: break-word`), 0 cortadas a 1440 y 1280 |
| 2 Tarjetas | `.lcard` propia: relleno 20px 16px 20px 10px, título 16px, descripción 15px, asa «⋮⋮» fija a la izquierda, botones con «✎», «⋯» e «ⓘ» como texto | **la tarjeta del sistema** (`.card.lcard`, DESIGN.md §2 «Tarjeta»): `--r-md`, relleno 16px 20px, título `--fs-md` / 600, descripción `--fs-sm` `--c-muted`; **asa documentada** `.card__grip` (esquina superior izquierda, visible al pasar el ratón); botones de icono del sistema con los iconos `edit` y `more` del catálogo (16px, .85) e `info` 13px junto al título |
| 2 Iconos | «+» (agregar tarjeta, 44px propio), «⊞» (agregar sección), «⇄» (reordenar), «✎» y «×» de secciones, «▣» (avatar e «Asignar equipos»), «⚠», «＋» del menú | «Agregar tarjeta» = `.icon-btn--round` 40px con `.ico--plus`; «Agregar sección» = `.link-btn` con texto; reordenar = icono `swap`; secciones con lápiz `edit` y cierre `.ico--close` en `.icon-btn--sm`; avatar del modelo con icono `user`; «Asignar equipos» con icono `users`; aviso con icono `alert` 20px `--c-warn` |
| 3 Cabecera | 68px, fondo `#2d3e50` literal, `.pill--dark` / `.pill--light` de 44px, deshacer/rehacer `.ledit__hist`, título 22px / 500, lápiz propio | fondo `--c-nav-hover` (mismo valor), relleno `--sp-16 --sp-24` (72px); «Salir» `.btn.btn--ghost` 40px; deshacer / rehacer `.icon-btn` 32px; título de página `--fs-lg` / 600; lápiz `.icon-btn--sm` + `edit`; «Guardar» `.btn.btn--pill` 40px; **«Guardar y salir» `.btn--primary.btn--pillx`** (`--c-link`) 40px |
| 4 Pestañas | `.ledit__tabs` propias de 75px, 15px, subrayado de 4px `--c-nav` | **barra de pestañas de ficha** (`.rtabs` > `.rtabs__tab`, 52px, `--fs-xs`, `--c-head` / activa `--c-white`) en línea; las pestañas de la página en edición (`.ltabs`, antes 56px / 16px) usan el mismo componente, con «+» (`.ico--plus`) y «reordenar» (`swap`) como `.icon-btn` dentro de la barra |
| 5 Estado | círculo de 34px verde `#0f8a5f` / ámbar `#f5b942` con «✓» / «●» | **etiqueta del sistema** `.tag`: `.tag--done` «Guardado» / `.tag--open` «Sin guardar» (24px) |
| Otros | `#d9dfe6` en las sombras del modelo de identidad; «Aplicar» `.pill--primary`, «Restablecer» `.pill` en Configuración | `--c-border`; «Aplicar» `.btn--primary.btn--pillx`, «Restablecer» `.btn.btn--ghost` |
| Columnas | a 1440 las laterales de 560px dejaban el centro en 320px (menos que a 1280, 520px) | hasta 1599px laterales de 380px (centro de 616px a 1440); desde 1600px, 560px como antes. Ajuste necesario para que las descripciones quepan sin partir palabras («si no caben, reajustar la tarjeta») |

Sin valores sueltos nuevos: los literales que quedan en el bloque del editor son estructurales (anchos de columna
560 / 380, `min-height: calc(100vh − 147px)` = cabecera 72 + subcabecera 75, 1px de separador) o de la escala de
iconos (20 / 16 / 13). Ninguna lógica del editor cambió: todos los `data-lc` y los `id` siguen igual (lo comprueba
`tests/vistas-registro-por-equipo.spec.js`, que usa el editor).

## DESIGN.md

- §1 Colores: `--c-nav-hover` añade su uso en la barra oscura de los editores (`.wfe__bar`, `.seqed__bar`, `.ledit__bar`).
- §2: filas nuevas **«Barra de editor»** (`.ledit__bar`: medidas, botones) y **«Editor de diseño del registro»**
  (composición completa, subcabecera, tarjetas, iconos, columnas, y los dos glifos sin icono: deshacer «↶» y rehacer «↷»).
- §2 «Mover tarjeta» (`.card__grip`) y «Barra de pestañas de ficha» (`.rtabs`) anotan su uso en el editor.

## Verificación

- Medido con Playwright (fuente cargada, modo demo), antes → después, a 1440 y 1280 (`herramientas/medidas-antes/`,
  `herramientas/medidas-despues/`): cabecera 68 → 72px; «Salir / Guardar / Guardar y salir» 44 → 40px; deshacer /
  rehacer 32px; título 22px / 500 → 22px / 600; pestañas 75px / 15px → 52px / 12.8px; estado 34px círculo → etiqueta
  24px; «Asignar equipos» 40 → 32px; tarjetas: título 16px / 600 (igual), descripción 15px cortada → 14px completa;
  pestañas en edición 56px / 16px → 52px / 12.8px; descripciones cortadas 12 → 0; textos en inglés 8 → 0; glifos en
  botones 36 → 3 (deshacer, rehacer y el «×» del cierre del drawer del sistema, ver «Qué falta»); sin desbordamiento
  horizontal.
- `tests/editor-registro-diseno.spec.js` (nuevo, 2 pruebas × 2 anchos): textos en español con los nombres reales y sin
  cortes; tarjeta del sistema (radio, relleno, título, asa que aparece al pasar el ratón); ningún carácter suelto en
  botones; cabecera (alturas 40 / 32, píldora primaria `--c-link`, fondo `--c-nav-hover`); pestañas `.rtabs__tab` de
  52px; estado «Guardado» → quitar una tarjeta → «Sin guardar» + deshacer activo → deshacer → «Guardado»; pestaña
  Configuración con sus botones del sistema; sin desbordamiento. **4 / 4 en verde.**
- Suite oficial completa (todos los specs permanentes, 196 pruebas a 1440 y 1280, en un servidor propio en el puerto
  4251): **177 en verde, 19 en rojo** en el árbol de trabajo — pero ese árbol llevaba a la vez los cambios SIN
  commitear del carril de la línea de tiempo (`record.js`, `list.js`, bloque `.tl` de `app.css`), que mueven las
  fichas. Para atribuir los rojos se montó una **copia limpia de HEAD + solo los archivos de esta tarea**
  (`/tmp/edr-prev`, puerto 4261) y se repitieron allí las pantallas en rojo más las pruebas que usan el editor:
  - **Rojos de esta tarea, por diseño**: `diseno-de-registro` 1440 (59 718 px) y 1280 (51 008 px): el editor cambia
    entero; la captura base **no se regeneró**.
  - Conocidos y permitidos: Bandeja ×2 (17 px) y `negocios-ficha` 1440 (644 px).
  - `administrar-vistas` ×2 estaba en rojo en la primera copia limpia (≈50 000 px): Administrar vistas (`/views/`)
    **reutiliza `.ledit__bar`** y heredaba la cabecera de 72px. Se acotaron las medidas nuevas de la cabecera a
    `#layout-root` (el editor) y en la copia limpia volvió a verde; queda anotado en DESIGN.md.
  - Las demás (`inicio-sesion`, `contactos-ficha`, `empresas-lista` funcional, `empresas-ficha`, `tickets-ficha`,
    `tareas-ficha`, `tareas-lista`, `workflow-editor`) pasan en la copia limpia: eran los cambios del otro carril o
    ruido de dos suites a la vez.
  Resultado en la copia limpia: `editor-registro-diseno` 4 / 4, `vistas-registro-por-equipo` (usa el editor) 6 / 6,
  `administrar-vistas` 4 / 4 y las 83 pruebas funcionales de `pantallas` en verde (cada botón del editor responde,
  sin errores en consola).
- `npm run build` en verde.

## Capturas (1440 y 1280)

`antes-/despues-editor-<ancho>.png` (ventana), `…-editor-completo-…` (página entera), recortes `…-cabecera-recorte-…`,
`…-subcabecera-recorte-…`, `…-columna-central-recorte-…`, `…-tarjeta-recorte-…`, `…-tarjeta-hover-recorte-…` (asa de
arrastre) y `…-configuracion-…` (pestaña Configuración).

## Qué falta / para decidir

1. **Capturas base** `diseno-de-registro` (1440 y 1280): cambian por diseño con esta tarea y **no se regeneraron**
   (prohibido sin aprobación). Al aprobarse, regenerarlas junto con las pendientes (Bandeja ×2, negocios-ficha 1440).
2. **Deshacer «↶» y rehacer «↷»** siguen como texto dentro de `.icon-btn`: el catálogo no tiene iconos de deshacer /
   rehacer y DESIGN.md §3 prohíbe inventarlos sin aprobación. Si el usuario los aprueba, se dibujan en
   `action-icons.js` y se cambian en una línea. Lo mismo para el «×» del cierre del drawer: es el componente
   compartido `.drawer` de toda la app, fuera de esta tarea.
3. El asa de la cabecera de sección («⋮⋮» decorativa) se quitó: las secciones no se arrastran (solo las tarjetas),
   así que no les corresponde el componente «Mover tarjeta».
4. Las barras oscuras de los editores de workflows (`.wfe__bar`) y secuencias (`.seqed__bar`) siguen con `#2d3e50`
   literal y sus propias píldoras: no eran parte del pedido (ahora están documentadas como el mismo patrón).
5. Las clases `.pill--dark` / `.pill--light` ya no las usa el editor (las sigue usando `manage-views.js`); sus reglas
   quedan en `app.css`.
