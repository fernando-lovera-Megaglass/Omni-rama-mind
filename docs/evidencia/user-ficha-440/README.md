# user-ficha-440 — laterales de 440px en pantallas grandes (ficha de registro)

**Pedido del usuario (15-dic-2026, tras aprobar un preview; pantallas de 27 pulgadas o más).** Regla aprobada para la
cuadrícula de la ficha de registro (`.record`, los 4 módulos y la ficha de tarea, que usa la misma cuadrícula):

| Ancho de ventana | `grid-template-columns` | Antes | Después |
|---|---|---|---|
| < 1440px | `300px minmax(560px, 1fr)`, derecha apilada bajo el centro | igual | igual (sin cambio) |
| 1440px – 1919px | `340px minmax(560px, 1fr) 340px` | igual | igual (sin cambio) |
| ≥ 1920px | **`440px minmax(560px, 1fr) 440px`** | `340px minmax(560px, 1fr) 340px` | **nuevo** |

## Qué cambia

- `src/app.css`: un bloque `@media (min-width: 1920px)` para `.record`, `.record.is-left-collapsed` y
  `.record.is-right-collapsed` (laterales de 440px; la plegada 44px; ambas plegadas 44 / 44 por la regla general que ya
  existía), colocado junto al bloque de 1440px. Nada por debajo de 1920px cambia, así que las capturas base a 1440 y
  1280 no se mueven.
- `DESIGN.md` §1 «Ficha de registro»: la regla completa por ancho de ventana en una tabla, con la nota de aprobación
  (15-dic-2026) y qué no depende del ancho fijo de la lateral.
- Sin cambios en `record.js` ni en ningún otro componente.

## Verificado: nada más depende del ancho fijo de 340px a esos anchos

- Tarjetas `.assoc-card`: toman el ancho de su columna (sin ancho fijo); con 440px los valores largos (correo del
  contacto asociado, dominio de la empresa) caben en la línea de su etiqueta y ningún `.assoc-card__val` queda recortado
  (medido: 0 recortados de 10 / 24 / 4 / 2 / 2 valores en contacto / empresa / negocio / ticket / tarea).
- Botones `.quick`: `flex: 1 1 0` desde 1440px, así que se reparten los 440px en una sola fila (seis botones, 68,4px
  cada uno + «Más» 36px; a 1440 siguen 47,5–52,2px). Sin segunda fila.
- Correo y teléfono de la cabecera `.record__mail`: sin recorte en ninguna ficha ni ancho.
- Panel de vista previa `.preview`: panel fijo de 410px, no usa la cuadrícula de la ficha; no cambia.
- Editor de diseño `.ledit__cols`: mantiene su espejo de 340px (aprobado el 29-nov-2026); ampliarlo también a 440 a
  ≥ 1920 sería otra decisión del usuario (no estaba en el pedido).
- Separación `--sp-16`: en la densidad Grande (≥ 1920) el token vale 20px (DESIGN.md §1, escala aprobada el
  27-nov-2026); por eso el centro mide 864 a 1920 (1920 − nav 72 − márgenes 64 − 2×440 − 2×20) y 1504 a 2560, y no
  los ~872 del cálculo con 16px.

## Medido (modo demo, cinco fichas, tema claro; oscuro a 2560)

| Ancho | Columnas antes | Columnas después | Izquierda plegada | Derecha plegada | Ambas | Centro |
|---|---|---|---|---|---|---|
| 1440 | 340 / 592 / 340 | **340 / 592 / 340** (igual) | 44 / 888 / 340 | 340 / 888 / 44 | 44 / 1184 / 44 | 592 |
| 1920 | 340 / 1064 / 340 | **440 / 864 / 440** | 44 / 1260 / 440 | 440 / 1260 / 44 | 44 / 1656 / 44 | 864 |
| 2560 | 340 / 1704 / 340 | **440 / 1504 / 440** | 44 / 1900 / 440 | 440 / 1900 / 44 | 44 / 2296 / 44 | 1504 |

Las cinco fichas dan las mismas medidas a cada ancho. La cuadrícula cabe en la ventana (sin desplazamiento horizontal)
en todos los casos. Datos crudos en `/tmp/f4-w/medidas/{antes,despues}/` durante la ronda.

## Capturas

- `antes-light-{1440,1920,2560}-{contacto,empresa,negocio,ticket,tarea}.png` y
  `antes-light-{1920,2560}-contacto-izquierda-plegada.png`: laterales de 340 a cualquier ancho.
- `despues-light-{1440,1920,2560}-{contacto,empresa,negocio,ticket,tarea}.png`,
  `despues-light-{1920,2560}-contacto-izquierda-plegada.png` y `despues-dark-2560-contacto.png`: 440 a 1920 y 2560,
  1440 intacta.

## Pruebas

- `tests/ficha-440.spec.js` (nuevo; corre en los proyectos de 1440 y 1280 y cambia el tamaño de la ventana dentro de la
  prueba): a 1920 y 2560 las cinco fichas miden 440 / flexible / 440 con separación 20, el centro vale exactamente lo
  que sobra (864 / 1504) y nunca menos de 560, la cuadrícula cabe en la ventana, los seis botones van en una fila, no
  hay correo, dominio ni valor recortado, y plegar izquierda / derecha / ambas da 44 / 440, 440 / 44 y 44 / 44; el corte
  está en 1920 (a 1919 siguen los 340 con separación 16) y el ancho de la prueba (1440 / 1280) no cambia. 6/6.
- Pruebas que ya medían la cuadrícula a 1440 y 1280 siguen en verde: `frontend-negocios`, `frontend-tickets`,
  `frontend-tareas`, `editor-columnas-espejo` (28/28, servidor fresco en el puerto 4662).
- `npm run build` en verde.
- Suite completa en servidor fresco (puerto 4465): **419 en verde / 1 en rojo**: la base visual `contactos-lista` a
  1440 (los mismos 831 píxeles de bordes de letras que en la ronda anterior, user-avatar-topbar, donde se comprobó que
  aparecen igual sin los cambios: base desfasada por la fusión c38845d, no de esta ronda). Ninguna captura base de
  las fichas a 1440 / 1280 cambió. No se regeneró nada (regla 5).
