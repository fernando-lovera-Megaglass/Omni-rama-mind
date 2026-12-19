# user-zebra-hover — la vista en zebra se distingue también al pasar el cursor

**Pedido del usuario (19-dic-2026, con captura de HubSpot como referencia).** Con «Vista en zebra» activada, al pasar el
cursor por una fila la zebra dejaba de distinguirse: `.table--zebra tbody tr:hover` pintaba todas las filas (con y sin
franja) del mismo `--c-row-hover`. En tema oscuro era peor: la regla de la franja (más específica) ganaba al hover y la
fila con franja **no cambiaba nada** bajo el cursor.

## Qué cambia (`src/app.css`)

- Dos tokens nuevos derivados de la paleta (DESIGN.md §1 Colores), sin colores sueltos:
  - `--c-zebra`: la franja. Claro = `--c-head` (#f5f8fa, como hasta ahora); oscuro = rgba(255, 255, 255, 0.04) (el velo
    que ya usaba la franja; antes era un literal en una regla aparte, ahora es el token).
  - `--c-zebra-hover`: la franja bajo el cursor. Claro = `--c-soft` (#eaf0f6); oscuro = `--c-soft` (#2a3542).
- Reglas: la franja (`tr:nth-child(even)`) usa `--c-zebra`; el hover de la fila sin franja sigue siendo `--c-row-hover`;
  la fila con franja bajo el cursor (`tr:nth-child(even):hover`) usa `--c-zebra-hover`. Vista previa y selección siguen
  ganando (pintan las celdas: `--c-head` / `--c-tag-new`). La regla oscura específica de la franja desaparece: el token
  la cubre y así el hover de la franja también funciona en oscuro.
- La primera columna fija (`td.table__check`, `background: inherit`) hereda el fondo de la fila en los tres estados.
- `DESIGN.md`: las dos filas de tokens en §1 y la nota de la vista en zebra en la fila «Tabla» de §2.

## Medido (modo demo, cinco listas; tema claro a 1440 y 1280, oscuro a 1440)

| Estado | Claro antes | Claro después | Oscuro antes | Oscuro después |
|---|---|---|---|---|
| Fila sin franja, en reposo | transparente | transparente | transparente | transparente |
| Fila con franja, en reposo | #f5f8fa | #f5f8fa (`--c-zebra`) | rgba(255,255,255,.04) | rgba(255,255,255,.04) (`--c-zebra`) |
| Fila sin franja, con hover | #f0f6f7 | #f0f6f7 (`--c-row-hover`) | #26313d | #26313d (`--c-row-hover`) |
| Fila con franja, con hover | **#f0f6f7 (igual que sin franja)** | **#eaf0f6 (`--c-zebra-hover`)** | **rgba .04 (sin cambio bajo el cursor)** | **#2a3542 (`--c-zebra-hover`)** |
| Celda fija de la primera columna (columna fijada) | hereda la fila | hereda la fila en los tres estados (medido: franja con hover #eaf0f6 / #2a3542; sin franja con hover #f0f6f7 / #26313d) | ídem | ídem |

Las cinco listas (contactos, empresas, negocios, tickets, tareas) dan los mismos valores. Tres tonos distintos bajo el
cursor: franja, franja con hover y hover sin franja.

## Capturas

`antes-light-{1440,1280}-hover-franja.png` y `…-hover-sin-franja.png`, `antes-dark-1440-…` (la franja con hover se
confunde con el hover normal; en oscuro ni cambia) → `despues-light-{1440,1280}-…`, `despues-dark-1440-…` (la franja
con hover un escalón más abajo) y `despues-*-fija-hover-sin-franja.png` (con la primera columna fijada).

## Pruebas

- `tests/zebra-hover.spec.js` (nuevo, 1440 y 1280, claro y oscuro): en las cinco listas la franja, la franja con hover y
  el hover sin franja son tres tonos distintos con los valores de los tokens; con la primera columna fijada la celda
  fija hereda los tres; la vista previa de una fila con franja sigue pintando `--c-head` bajo el cursor y la selección
  `--c-tag-new`. 8/8 (servidor fresco, puerto 4672).
- Las capturas base de `tests/pantallas.spec.js` no cambian: la zebra viene apagada por defecto y el hover no aparece
  en las bases. `npm run build` en verde.
- Suite completa en servidor fresco (puerto 4465): **426 en verde / 10 en rojo**, los mismos 10 rojos preexistentes de
  las fusiones anteriores (`contactos-lista` visual a 1440 y 1280, `marketing-correo` y `workflow-crear` visuales, y
  las funcionales `kpis-sticky-scroll` y `tira-metricas-borde` de marketing), ninguno de esta ronda: la zebra viene
  apagada y ninguna base visual se movió. No se regeneró ninguna base.
