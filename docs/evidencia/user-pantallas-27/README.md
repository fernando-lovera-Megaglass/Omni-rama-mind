# user-pantallas-27 — Configuración, Bandeja, editor de diseño e importación en pantallas de 27 pulgadas

**Pedido del usuario (15-dic-2026).** Tras la regla de la ficha (laterales de 440px a ≥ 1920px, commit 81336b1), el resto
de pantallas debe verse bien en una ventana de 1920px o más (Mac de 27", típicamente 2560 × 1440). Cuatro hallazgos de
su auditoría a 2560 × 1440. Por debajo de 1920px nada cambia.

## Qué cambia (`src/app.css`, un solo bloque `@media (min-width: 1920px)` junto al de la ficha)

| # | Pantalla | Regla | < 1920px (igual que antes) | ≥ 1920px |
|---|---|---|---|---|
| 1 | Configuración | `.gform` (columna de formularios) | `max-width: 580px` | **720px**; los campos `.ginput` siguen al 100 % de la columna (720px), no a lo ancho de la ventana |
| 2 | Bandeja de entrada | `.inbox` + `.inbox__thread` | `340px minmax(0, 1fr) 300px`; el hilo ocupa toda su columna (1848px a 2560) | `340px minmax(0, 1fr) 400px`: panel de contacto y acciones a **400px**; el hilo (cabecera, mensajes y editor de respuesta) crece hasta **1400px** y se centra en su columna (`justify-self: center`) en vez de estirarse de lado a lado |
| 3 | Editor de diseño del registro | `.ledit__cols` (espejo de la ficha) | `340px minmax(560px, 1fr) 340px` (apilado por debajo de 1272px, como hasta ahora) | **`440px minmax(560px, 1fr) 440px`**, los mismos anchos que la ficha |
| 4 | Asistente de importación | `.imp__body` | `max-width: 1040px` centrado | **1200px** centrado: tarjetas, zona de carga y tabla de mapeo crecen con él |

- `DESIGN.md` §1: nueva tabla «Reglas por ancho de ventana» (ficha + estas cuatro pantallas) y las filas de §2 «Editor de
  diseño del registro», «Mapeo de columnas» (cuerpo del asistente) y dos filas nuevas, «Bandeja de entrada (cuadrícula)»
  y «Formulario de Configuración».
- Sin desplazamiento nuevo dentro de tiras ni recuadros: la lista de mensajes sigue siendo el único contenedor con
  desplazamiento (vertical) de la bandeja, la tabla de mapeo cabe en su tarjeta sin barra, y las listas (`.table-wrap`)
  conservan su desplazamiento horizontal (comprobado a 2560).
- Nota sobre el editor: su regla por debajo de 1920 se conserva tal como estaba (340px desde 1272px y apilado por
  debajo; no 300px como la ficha a < 1440), porque cambiarla movería la captura base de 1280, que esta ronda no debe
  tocar. Si el usuario quiere el espejo exacto también a < 1440, es otra decisión.

## Medido (modo demo, tema claro; oscuro a 2560)

| Pantalla / medida | 1280 | 1440 | 1919 → 1920 | 2560 |
|---|---|---|---|---|
| `.gform` / `.ginput` | 580 → **580** | 580 → **580** | 580 → **720** | 580 → **720** |
| `.inbox` columnas | 340 / 568 / 300 → igual | 340 / 728 / 300 → igual | 340 / 1208 / 300 → **340 / 1108 / 400** | 340 / 1848 / 300 → **340 / 1748 / 400** |
| Hilo `.inbox__thread` (ancho @ x) | 568 @ 412 → igual | 728 @ 412 → igual | 1208 → **1108 @ 412** (toda su columna: 1108 < 1400) | 1848 @ 412 → **1400 @ 586** (centrado: 412 + (1748 − 1400) / 2) |
| Burbuja `.msg` (70 % del hilo) · editor | 364 · 520 → igual | 476 · 680 → igual | 812 · 1160 → **742 · 1060** | 1071 · 1800 → **946 · 1352** |
| Panel derecho `.inbox__side` | 300 → igual | 300 → igual | 300 → **400** | 300 → **400** |
| `.ledit__cols` | 340 / 568 / 340 → igual | 340 / 728 / 340 → igual | 340 / 1200 / 340 → **440 / 1000 / 440** | 340 / 1840 / 340 → **440 / 1640 / 440** |
| `.imp__body` · tarjeta · zona de carga (cada mitad) · tabla de mapeo | 1040 · 992 · 451 · 942 → igual | igual | 1040 → **1200 · 1152 · 526 · 1102** | 1040 → **1200 · 1152 · 526 · 1102** |

Ninguna pantalla desborda la ventana a 1440, 1920 ni 2560. (A 1280 la tabla de Usuarios y equipos ya desbordaba la
ventana antes de esta ronda y sigue igual: fuera del alcance, anotado.)

## Capturas

`antes-light-{1280,1440,1920,2560}-<pantalla>.png` y `despues-{light,dark}-{1280,1440,1920,2560}-<pantalla>.png`
(oscuro solo a 2560) con `<pantalla>` = `configuracion-perfil`, `configuracion-usuarios`, `bandeja` (ventana entera,
conversación abierta), `editor-diseno`, `importacion-paso1`, `importacion-mapeo`. A 1280 y 1440 las capturas antes y
después son iguales.

## Pruebas

- `tests/pantallas-27.spec.js` (nuevo; corre en los proyectos de 1440 y 1280 y cambia el tamaño de la ventana dentro de
  la prueba): a 1920 y 2560 mide las cuatro reglas (720 en formulario y campos de 48px; columnas 340 / flexible / 400,
  hilo de `min(1400, columna)` con cabecera, mensajes y editor al mismo ancho y centrado solo cuando el tope actúa, sin
  desplazamiento horizontal en la lista de mensajes ni en la ventana; editor 440 / ≥ 560 / 440; asistente 1200 centrado
  en el paso 1 y en el mapeo con la tabla dentro de su tarjeta y sin barra) y comprueba que a 1919 y al ancho de la
  prueba (1440 / 1280) todo sigue en 580 / 300 / 340 / 1040; las listas conservan `overflow-x: auto` a 2560. 8/8.
- Pruebas relacionadas en verde en servidor fresco (puerto 4672): `editor-columnas-espejo` (4/4) y
  `paquete-a-importacion` (16/16).
- `npm run build` en verde.
- Suite completa en servidor fresco (puerto 4465): **427 en verde / 1 en rojo**: la base visual `contactos-lista` a
  1440 (los mismos 831 píxeles de bordes de letras de las rondas anteriores; desfasada desde la fusión c38845d, ajena a
  esta ronda y, como pide la tarea, sin tocar). Ninguna otra base visual (1440 / 1280) cambia con estos cambios: todos
  actúan a partir de 1920px. No se regeneró nada (`updateSnapshots: 'missing'`).
