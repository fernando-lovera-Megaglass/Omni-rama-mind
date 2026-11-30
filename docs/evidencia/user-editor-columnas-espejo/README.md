# Evidencia — user-editor-columnas-espejo (29-nov-2026)

Aprobado por el usuario (29-nov-2026): el editor de diseño del registro (`/layout/?type=…`) usa **la misma cuadrícula
de la ficha de registro** (fila «Editor de diseño del registro» de DESIGN.md §2, actualizada por Kimi): laterales de
340px, centro `minmax(560px, 1fr)`, separación `--sp-16`, en lugar de los laterales de 380px (< 1600px) / 560px
(≥ 1600px) con relleno `--sp-32` del 28-nov. El editor queda espejo fiel del registro.

## Qué cambió (`src/app.css`, bloque del editor; `DESIGN.md` fila del editor; prueba nueva)

| Regla | Antes | Después |
|---|---|---|
| `.ledit__cols` | `560px minmax(0, 1fr) 560px` sin separación; `@media (max-width: 1599px)` → `380px minmax(0, 1fr) 380px` | **`340px minmax(560px, 1fr) 340px` + `gap: var(--sp-16)`** (la cuadrícula de `.record`) |
| `.ledit__col` | relleno `--sp-32` (`--sp-16` por debajo de 1600px) | relleno `--sp-16` (la separación de la ficha); 80px abajo como antes |
| Por debajo del mínimo del centro | no existía: el centro se encogía sin límite (a 1200px medía 440px) | `@media (max-width: 1271px)` (2 × 340 + 2 × 16 + 560): `340px minmax(560px, 1fr)` y la columna derecha se apila bajo el centro (`grid-column: 1 / -1`, separador `--c-border` arriba), el mismo criterio que la ficha; hasta 1023px sigue la columna única que ya existía |

Sin valores sueltos nuevos: 340 / 560 son los de la cuadrícula documentada de la ficha, 1271 es su suma, y el 80px
inferior ya existía. Nada cambió en `layout.js` ni en las tarjetas.

## Medido con Playwright (modo demo, fuente cargada; `herramientas/medidas-antes/`, `…-despues/`)

| Ancho | Antes: columnas (izq / centro / der) | Después | Descripciones cortadas / palabras partidas |
|---|---|---|---|
| 1440 | 380 / 680 / 380, sin separación | **340 / 728 / 340**, separación 16px (centro útil 696px) | 0 / 0 → 0 / 0 |
| 1280 | 380 / 520 / 380 | **340 / 568 / 340**, separación 16px (centro ≥ 560) | 0 / 0 → 0 / 0 |
| 1200 (por debajo del mínimo) | 380 / 440 / 380 (centro por debajo de 560) | **340 / 844** y la derecha apilada debajo a todo el ancho | 0 / 0 → 0 / 0 |

Sin desbordamiento horizontal en ninguno de los tres anchos, en contactos y en negocios. La ficha de registro a 1440
mide 340 / 592 / 340 con la misma separación de 16px (el editor no tiene barra lateral, por eso su centro es más ancho).

## Capturas (contactos)

`antes-/despues-editor-<ancho>.png` (ventana) a 1440, 1280 y 1200; recortes `…-columnas-recorte-…` (las tres columnas)
y `…-columna-central-recorte-…`. A 1200 la captura «después» muestra el centro ensanchado; la columna derecha queda
apilada debajo (fuera de la ventana, medida en `herramientas/medidas-despues/contacts-1200.json`: y = 1305).

## Pruebas

- `tests/editor-columnas-espejo.spec.js` (nuevo, 2 pruebas × 2 anchos = 4): columnas 340 / ≥ 560 / 340 con
  separación 16px y relleno 16px; ninguna descripción cortada ni con una palabra más ancha que su caja; sin
  desbordamiento; la ficha de registro comparte laterales de 340 (a 1440) y separación de 16; a 1200px la cuadrícula
  pasa a dos columnas, el centro conserva ≥ 560px y la derecha queda debajo a partir del borde izquierdo. **4 / 4 en
  verde**. `tests/editor-registro-diseno.spec.js` (4) sigue en verde.
- Suite oficial completa (todos los specs permanentes, 208 pruebas a 1440 y 1280, servidor propio en el puerto 4281):
  **204 en verde, 4 en rojo**, los cuatro visuales y conocidos: `diseno-de-registro` ×2 (55 873 / 59 444 px; cambia
  por diseño, ver «Qué falta» 1) y Bandeja ×2 (17 px, pendiente de aprobación desde la tarea del selector de
  propietario). Las 85 pruebas funcionales (cada botón y enlace responde, sin errores en consola) pasan, el editor
  incluido; ninguna otra captura base cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. **Captura base `diseno-de-registro`** (1440 y 1280): sigue en rojo. Ya cambiaba por diseño con la tarea del editor
   (`user-editor-registro-diseno`, pendiente de aprobación) y ahora cambia también la cuadrícula; **no se regeneró**
   (prohibido sin aprobación). Al aprobarse, regenerarla con esta cuadrícula.
2. Entre 1024px y 1271px el editor va en dos columnas (derecha apilada); por debajo de 1024px, en una. Los anchos de
   prueba obligatorios (1440 y 1280) muestran las tres columnas.
3. Los cambios sin commit de Kimi en `DESIGN.md` (la fila del editor con la nueva cuadrícula) y en
   `scripts/build-queue.json` (esta tarea) se conservaron y van en el commit; a la fila solo se le añadió la nota del
   apilado por debajo de 1272px.
