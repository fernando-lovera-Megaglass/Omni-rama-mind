# Evidencia — user-kpis-sin-scroll-completa (14-dic-2026)

Corrección pedida por el usuario (14-dic-2026) a la ronda 29e627f: la tira de métricas quedó con scroll horizontal
interno y no lo quiere («dentro de la tira no se pudiera hacer el scroll, y que el recuadro se viera completo»). Con
métricas de 300px fijos, 6 métricas = 1800px que desbordaban la pista (680px en un viewport de ~880px), de ahí la barra
y las flechas, que además quedaban montadas sobre los bordes de la caja.

## Qué cambió

1. **Métricas flexibles que siempre caben** (`src/app.css` `.panel--list .kpis__track > .kpi`, `src/list.js`
   `layoutKpis`): `flex: 1 1 calc(100% / N)` con **mínimo 180px** y `box-sizing: border-box`; N = columnas por fila.
   `layoutKpis` calcula cuántas métricas caben en el ancho de la pista y, si hacen falta más filas, las reparte por
   igual (`--kpi-cols`): 6 métricas a 880 → 3 + 3 (y no 5 + 1). Se recalcula con un `ResizeObserver` de la pista (y al
   cambiar el ancho de la ventana). La pista envuelve (`flex-wrap`) y **nunca desborda**.
   - **El valor nunca se corta**: la columna mide al menos lo que ocupa el valor más largo con su relleno (medido con
     un `Range`, no con el ancho actual de la métrica). Con el mínimo de 180px a secas, las 7 métricas de Negocios a
     1440 cabían en una fila de 181px… y «$148.09 mil» (28px) salía cortado («$148.09 mi»): por eso ese valor, que
     pide ~206px, manda. Resultado: Negocios a 1440 y 1280 → 2 filas (4 + 3), a 880 → 3 filas (3 + 3 + 1); Contactos
     (valores cortos) → 1 fila a 1440 y 1280, 2 filas (3 + 3) a 880. Las etiquetas largas siguen recortándose con
     puntos suspensivos como antes (`.kpi__label`), con la descripción completa en ⓘ.
2. **Sin scroll horizontal, sin barra y sin flechas**: fuera `overflow-x: auto`, el ajuste `scroll-snap`, la barra
   `.kpis__bar` / `.kpis__thumb` y las flechas `.kpis__nav` ‹ › (markup, CSS y JS: `updateKpisBar`, `wireKpisBar` y
   el manejador de las flechas). La tira es ahora `.kpis` > `.kpis__track` > `.kpi`.
3. **Recuadro completo**: borde 1px `--c-border` y radio `--r-md` visibles en los cuatro lados a 1440, 1280 y 880,
   tema claro y oscuro (medido: la caja dentro del panel y de la ventana, todas las métricas dentro de la caja).
4. **Se conserva**: la tira pegajosa bajo la barra superior en las listas (`position: sticky; top: var(--topbar-h)`,
   z 24 por encima de la tabla y de sus columnas fijas, por debajo de la barra superior 40 y de la barra masiva 25);
   los divisores `border-right` entre métricas, sin doble borde en los extremos ni en el salto de fila (la pista mide
   1px más, `margin-right: -1px`, y la caja recorta con `overflow: hidden`, así el divisor del final de cada fila
   coincide con el borde de la caja) y un divisor de 1px `--c-border` entre filas (`row-gap: 1px` sobre el fondo
   `--c-border` de la pista); alturas y tipografías de cada métrica (74px: 8 + 15 + 34 + 8; 70 a ≤1180px por la
   escala de §1). Como `overflow: hidden` recortaría las bandas blancas que cubrían los márgenes mientras la tira va
   pegada, ahora los cubre un anillo blanco `box-shadow: 0 0 0 --sp-16 --c-white` (a reposo se confunde con el panel,
   también en tema oscuro porque `--c-white` es el color de superficie). La separación `--sp-8` y el centrado de la
   regla general `.kpis` (que comparten las tarjetas sueltas de informes) se anulan solo en `.panel--list .kpis`.
5. **Alturas** (anotadas en DESIGN.md): **76px con una fila** (74 + bordes), **151px con dos** (74 + 1 + 74 + bordes),
   226px con tres; a ≤1180px, 72 / 143 / 214. Antes (29e627f): 84px fijos con la barra.

## Medido (modo demo, métricas activadas; `herramientas/medidas-antes|despues/*.json`)

| Lista · ancho (claro y oscuro iguales) | Antes (29e627f) | Después |
|---|---|---|
| Contactos (6) · 1440 | 84px, métricas de 300, pista desborda 612px, 2 flechas + barra | **76px, 1 fila de 6 × 212px, desborde 0, sin flechas ni barra, recuadro completo** |
| Contactos (6) · 1280 | 84px, desborda | 76px, 1 fila de 6 × 185px |
| Contactos (6) · 880 | 78px, desborda 1120px, flechas sobre los bordes | **143px, 2 filas de 3 × 252px** (métrica 70 por la escala) |
| Negocios (7) · 1440 | 84px, desborda | **151px, 2 filas: 4 × 317 + 3 × 423** (el valor «$148.09 mil» no cabe en 181px sin cortarse) |
| Negocios (7) · 1280 | 84px, desborda 1079px | 151px, 2 filas: 4 × 277 + 3 × 370 |
| Negocios (7) · 880 | 78px, desborda 1420px | 214px, 3 filas: 3 × 252 + 3 × 252 + 1 × 757 |
| Tras 500px de scroll (todas) | pegada en y=56 | **pegada en y=56**, misma altura, la tabla por debajo, recuadro completo |

Igual en tema oscuro (`*-dark-*`): borde `--c-border` oscuro (`#313d4b`) completo, fondo de superficie, mismas filas.

## Capturas (1440, 1280 y 880; claro y oscuro; sin scroll y tras 500px de scroll)

| Estado | Archivos |
|---|---|
| Tira de Contactos y de Negocios sin scroll | `antes-/despues-<lista>-<light\|dark>-tira-<ancho>.png` |
| Tras 500px de scroll vertical (pegada bajo la barra superior) | `antes-/despues-<lista>-<light\|dark>-tras-scroll-<ancho>.png` |

En las «antes» a 880 se ven las flechas montadas sobre los bordes de la caja y la barra; en las «después» la caja
completa con sus filas. Sin texto encimado ni cortado (los valores enteros; las etiquetas largas con puntos
suspensivos como ya hacían). Sin errores en consola (fixture).

## DESIGN.md

Fila «Tira de métricas (listas)» reescrita: sin scroll horizontal, ni flechas ni barra; métricas flexibles (mínimo
180px o el ancho del valor más largo) que envuelven en las filas que hagan falta, repartidas por igual; divisores y
recuadro completo; alturas 76 / 151 / 226 (72 / 143 / 214 a ≤1180px); pegajosa con el anillo blanco; las tarjetas
sueltas y la tira estática no cambian.

## Pruebas

- **`tests/kpis-sticky-scroll.spec.js` reescrito** (demo; 1440 y 1280 de la suite + 880 fijado en la prueba; claro y
  oscuro): en las cinco listas la tira es pegajosa (z 24), sin flechas ni barra, sin desbordamiento, con el recuadro
  completo dentro del panel y de la ventana, todas las métricas dentro de la caja, mínimo 180px, **ningún valor
  cortado**, filas repartidas por igual (la última puede ser más corta) y altura = filas × 74 + divisores + bordes;
  tras 500px de scroll queda bajo la barra superior con la tabla por debajo y el anillo blanco; a 880px (claro y
  oscuro) las 7 métricas de negocios en 3 + 3 + 1 con el borde `--c-border` del tema; al cambiar el ancho de la ventana
  las filas se recalculan (6 → 3 + 3 a 880 y vuelta a una fila a 1440); la tira estática de marketing no cambia.
  **9 pruebas × 2 anchos en verde**; con `tira-metricas-borde` y `frontend-negocios` en el mismo servidor fresco:
  **36/36** (`herramientas/spec.log`).
- `tests/tira-metricas-borde.spec.js` y `tests/frontend-negocios.spec.js`: las comprobaciones de las flechas ‹ › pasan a
  «sin flechas ni barra y sin desbordamiento»; `tests/pantallas.spec.js`: la lista de Negocios ya no declara la flecha
  «‹» como control sin respuesta (no existe).
- Capturas: `herramientas/capturas.spec.js` (+ `pw.config.js`, puerto 4561, proyectos 1440 / 1280 / 880; FASE=antes
  antes de tocar código). `herramientas/patch.py`: el parche base aplicado a `src/list.js`, `src/app.css` y DESIGN.md
  (después se ajustaron a mano el ancho por valor, el `ResizeObserver` y la regla general `.kpis`).
- Smokes (`herramientas/smokes/`): `smoke-deals` (tira de la lista de negocios) y `smoke-views` en verde.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  ver «Resultado de la suite» abajo. **Capturas base**: Negocios es la única lista cuya base muestra la tira: su
  captura cambia por diseño (2 filas de métricas flexibles, 151px, en vez de 84 con barra) y **no se regeneró**; las
  de Contactos, Empresas, Tickets y Tareas no cambian (la tira apagada no se dibuja).
- `npm run build` en verde (`herramientas/build.log`).

## Resultado de la suite

Suite oficial completa (348 pruebas, specs permanentes a 1440 y 1280, servidor fresco en el puerto 4465, 23 min,
sin tocar código durante la ejecución; `herramientas/suite.log`): **346 en verde, 2 rojos por diseño**:
- `negocios-lista › visual` ×2 (30177 px a 1440, 24232 a 1280): la base muestra la tira de 29e627f (84px con barra y
  flechas) y ahora son dos filas de métricas flexibles (151px): **no se regeneró**, pendiente de aprobación.
- `datos-importar` a 1280 pasó esta vez; ninguna otra pantalla cambió (informes, que comparte la regla general `.kpis`,
  conserva su separación y centrado).
- Dos pasadas anteriores (`herramientas/suite-1.log`, `suite-2.log`) se hicieron mientras se corregía el código (la
  separación de las tarjetas de informes, el ancho por valor, un ajuste de tiempos de la prueba de cambio de ancho) y
  el servidor de desarrollo recargaba las páginas a medio camino: sus rojos (informes, editor de propiedades,
  contactos-ficha, empresas-ficha, tickets, secuencias, la prueba de 880) no se repiten en la pasada final ni en las
  repeticiones aisladas (`herramientas/spec-pantallas-rerun.log`, `spec-rerun-2.log`).

## Qué falta / para decidir

1. Captura base de `negocios-lista` (1440 y 1280): cambia por diseño y no se regeneró; al aprobarse, regenerarla.
   `datos-importar` a 1280 sigue pendiente de antes.
2. Con 7 métricas y un valor largo la tira de Negocios va a dos filas también a 1440; si el usuario prefiere una sola
   fila ahí, haría falta acortar el formato del valor («$148.09 mil») o aceptar que se recorte: decisión suya.
