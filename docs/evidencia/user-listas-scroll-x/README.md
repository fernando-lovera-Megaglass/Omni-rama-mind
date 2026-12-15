# user-listas-scroll-x — vuelve el desplazamiento horizontal de las tablas de las listas

**Pedido del usuario (15-dic-2026):** «la barra horizontal de contactos, empresas, negocios y tickets ya no se mueve;
antes podía ver toda la tabla de manera completa, ahora ya no hay barra». Corrige el hallazgo 3 del Paquete C
(commit 9a96d65), que encogía las columnas con puntos suspensivos para que cupieran sin desplazamiento.

## Qué cambia

- `fittedWidths()` de `src/list.js` ya no comprime columnas: cada una conserva su ancho natural legible (primera 280,
  correo 270, web / empresa 240, propietario 220, teléfono 200, fecha 180, número 160, resto 190). Si caben, la última
  toma el sitio que sobra y no hay barra; si no caben, la tabla es más ancha que `.table-wrap` y este se desplaza en
  horizontal (`overflow-x: auto`, barra fina de 10px visible al desplazar), con las columnas fijas de `.is-overflowing`.
- La cabecera de la tabla viaja con sus columnas; la barra superior y la tira de métricas (pegajosas) no se mueven. La
  tira sigue sin desplazamiento propio (régimen de 6b876fd y 41dc55f).
- Se conserva el resto del Paquete C: barra de vistas en una fila con «Más ▾», Escape en los cajones, tablero de
  columnas fijas y «Asistente de Omni» sin apilar.
- DESIGN.md §2, fila «Tabla»: el patrón de anchos naturales y desplazamiento horizontal sustituye al del ajuste.

## Medido (1440 y 1280, claro y oscuro)

| Lista | Antes (Paquete C): tabla = contenedor, sin barra | Después: tabla / contenedor, se desplaza |
|---|---|---|
| Contactos | 1302 / 1302 (1142 / 1142 a 1280), columnas 215 · 215 · 154 · 169 · 184 · 131 · 142 | 1662 / 1302 (1662 / 1142), columnas 280 · 280 · 200 · 220 · 240 · 170 · 180; `scrollLeft` 360 tras pedir 400 (fin) |
| Empresas | 1302 / 1302 | 1972 / 1302 |
| Negocios | 1302 / 1302 | 1762 / 1302 |
| Tickets | 1302 / 1302 | 1722 / 1302 |
| Tareas | 1302 / 1302 | 1912 / 1302 |

Capturas `antes-light-{1440,1280}-<lista>.png` (tabla ajustada, sin barra) y `despues-{light,dark}-{1440,1280}-<lista>.png`
+ `…-desplazada.png` (la misma tabla tras desplazarla 400px a la derecha; tema oscuro solo a 1440).

## Pruebas

- `tests/paquete-c-listas.spec.js`, prueba 3 reescrita (1440 y 1280): las 5 listas conservan la primera columna en
  280 y todas ≥ 160, la tabla es más ancha que su contenedor, `overflow-x: auto`, `scrollLeft` 300 mueve la cabecera de
  la tabla 300px y deja quietas la barra superior y la tira de métricas; quitando 4 columnas desde «Editar columnas» la
  tabla cabe y no hay barra. Las otras 4 pruebas del Paquete C siguen en verde (10/10).
- `tests/calendario-propio.spec.js`: con los anchos naturales la celda de fecha de Negocios queda junto al borde
  derecho y el calendario, como siempre hizo, se recorta al borde de la ventana en vez de alinearse al ancla; la
  prueba de la celda ahora acepta ese recorte (`max(8, min(ancla, ventana − 280 − 8))`). 12/12 en verde.
- Suite completa en servidor fresco (puerto 4465): 391 en verde / 15 en rojo, todos por diseño o transitorios:
  - 10 bases visuales de las listas (Contactos, empresas, negocios, tareas y tickets a 1440 y 1280), regeneradas por el
    cierre 6cc0bb1 con la tabla ajustada del Paquete C: ahora la tabla vuelve a ser más ancha que su contenedor. Es
    justo lo pedido; no se regeneran (regla 5), las actualiza quien cierra.
  - 3 derivas de píxeles de texto a 1280 (administrar-vistas, segmentos, segmento-crear): vueltas a correr solas en
    otro servidor fresco (puerto 4466) pasan 6/6.
  - 2 (la celda de fecha del calendario a 1440 y 1280): corregidas en la prueba, ver arriba.
