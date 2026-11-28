# Evidencia — user-vista-previa-lateral (28-nov-2026)

Reporte del usuario (28-nov, con captura de su app real) sobre el panel lateral de vista previa de la lista de
Contactos: 1) **bug**: el icono de vista previa de la fila no cerraba el panel cuando ya estaba abierto con ese
contacto; 2) **diseño**: el panel debe seguir DESIGN.md al 100 % («de acuerdo a la que esté en el design.md»),
documentando en DESIGN.md lo que aún no estuviera descrito. Sin tocar lógica de datos ni backend.

## 1. Bug del toggle (`src/list.js`, `openPreview`)

`openPreview(rid)` siempre fijaba el registro y re-renderizaba: un segundo clic sobre la misma fila dejaba el panel
abierto. Ahora, si `state.previewId` ya es ese registro, llama a `closePreview()`; si es otra fila, cambia el registro
sin cerrar (como antes). Vale para la tabla y para el tablero (ambos manejadores pasan por `openPreview`). Escape, «×»,
«Cerrar» del menú «Más» y «Ver registro» siguen igual.

Prueba (`tests/vista-previa-lateral.spec.js › alterna`, 1440 y 1280): abrir con la fila 1 → `#preview.is-open` y
`.lpage.has-preview` con el nombre de la fila 1; mismo icono → cerrado (`aria-hidden="true"`, sin `has-preview`);
abrir de nuevo; icono de la fila 2 → sigue abierto con el nombre de la fila 2 y la fila 2 `is-previewing`; cambiar a
la vista «Mis contactos» y volver → el panel sigue abierto con el mismo registro; «Cerrar» de la cabecera lo cierra y
el icono lo reabre.

## 2. Diseño: el panel contra DESIGN.md (medido con Playwright en modo demo; 1440 y 1280 dan lo mismo)

| Elemento | Antes | Después (DESIGN.md) |
|---|---|---|
| Contenedor `.preview` | 410px, `top: calc(--topbar-h + 16px)`, `right/bottom: 16px`, `max-width: calc(100vw − 32px)`, sombra `0 8px 28px rgba(0,0,0,.12)` (no documentada) | mismas medidas con tokens (`--sp-16`), sombra de **tarjeta flotante** `0 4px 12px rgba(0,0,0,.12)` (§1 Sombras); radio `--r-md` y borde `--c-border` sin cambio |
| Cabecera: «Más» y «Cerrar» | caracteres «⋮» y «×» en `.icon-btn` (§3 regla 1 los prohíbe) | icono de línea `more` 16px / .85 en `.icon-btn` y `.icon-btn--ico` + `.ico--close` del catálogo |
| Nombre `.preview__name` | 24px / 30px / 700 (valores sueltos) | título de página: `--fs-lg` 22px / 600, 28px de línea |
| Correo / «copiar» / «ⓘ» | margen `2px`, relleno `4px`, margen `6px` | `--sp-2`, `--sp-4`, `--sp-4` |
| Botones de acción `.preview__quick` | cuadrícula de 6 columnas; icono redondo de **44px**; glifo 20px a 1440 y 18px a 1280 | la fila única del botón de acción de ficha (§2): `flex`, `flex: 1 1 0`, separación `--sp-4`, icono de **36px**, glifo **20px** en ambos anchos; la fila baja de 105 a 97px |
| «Acerca de»: fila de propiedad | fila de 64px: relleno 10px, etiqueta **14px `--c-text`**, 4px hasta el valor, sin borde | la fila de propiedad de la ficha (§2): relleno `--sp-10`, etiqueta **12.8px `--c-muted`**, `--sp-8` hasta el valor, borde inferior 1px `--c-border` (la última sin); fila de 69px; lápiz al pasar el ratón igual |
| «Personalizar» (engranaje) | carácter «⚙» en `.icon-btn` | `.icon-btn--round.icon-btn--sm` + `.ico--gear`, como «Personalizar la tarjeta» de la ficha |
| Secciones `.pvcard` (Actividades, Próximas, Empresas, Negocios, Tickets) | sin relleno lateral (el título pegado al borde del panel); título 14px | relleno `--sp-16 --sp-24` como «Acerca de»; título 16px / 600 (cabecera de tarjeta, §2) |
| Tarjetas de asociación | componente propio `.pvcard__record`: relleno 12px, radio 6px, caja de icono 8px/4px `--c-soft`, solo nombre + un dato; sin «Principal» | **la tarjeta de asociaciones de la ficha** `.assoc-card` (§2): relleno `--sp-16`, `--r-md`, cabecera con logo/avatar de 28px y nombre en negrita, filas `.assoc-card__row` (etiqueta `.muted` + valor + «copiar» con el icono `copy` 13px) con el ritmo `--sp-10` / `--sp-8`, etiqueta **«Principal» `.tag.tag--done`** con la misma regla que la ficha (etiqueta guardada o la primera), y «Ver todos los elementos asociados…» a la lista filtrada (`?assoc=contacts:<id>`) |
| Pie «Ver registro» | 40px (solo en Contactos; 44px en las demás listas), `border-radius: 999px`, fondo `#253342`, texto `#fff`, hover `#354b60` (literales) | el **botón primario píldora** documentado `.btn--primary.btn--pillx.btn--block` sin reglas propias: 40px, `--r-pill`, fondo `--c-link` (verde azulado), hover `#004d4e` de §2 |

Capturas: `antes-/despues-lista-con-panel-<ancho>.png` (lista con el panel abierto), `antes-/despues-panel-recorte-<ancho>.png`
(recorte del panel) y `antes-/despues-panel-asociaciones-recorte-<ancho>.png` (el panel desplazado hasta las tarjetas de
asociación), a 1440 y 1280. Medidas crudas en `herramientas/medidas-antes/` y `herramientas/medidas-despues/`.

### Cómo se comparte el componente con la ficha (sin cambiar lógica)

Las filas de las tarjetas de asociación usan el mismo catálogo que la ficha (propiedades de la tarjeta predeterminada o
las guardadas con el engranaje, `kindLabel` / `kindValue`, formato de teléfono de Contactos) y la misma regla de
«Principal». Esas funciones estaban dentro de `record.js`; se movieron tal cual a **`src/assoc-card.js`** y `record.js`
las importa con tres adaptadores de una línea (`ACARD_KEY`, `acardSettings`, `kindValue` con el tipo de la ficha). El
comportamiento de la ficha no cambia (sus capturas base siguen en verde, ver pruebas). El panel pinta la versión de solo
lectura de la tarjeta: sin «Desasociar» ni etapa editable (acciones de la ficha que no existen en la lista).

### Documentado en DESIGN.md

- §2: fila nueva **«Panel de vista previa»** (estructura, medidas por token, componentes que lo forman y el toggle).
- §2: «Fila de propiedad» y «Fila de tarjeta de asociación» ahora cubren también `.preview`; «Tarjeta de asociaciones»
  añade la etiqueta «Principal», «Ver todos», relleno y radio, y que el panel usa la misma tarjeta; «Botón de acción de
  ficha» añade la fila única del panel.
- Nota del icono «Vista previa»: el clic alterna el panel.

## Pruebas

- `tests/vista-previa-lateral.spec.js` (nuevo, 3 pruebas × 2 anchos = 6): toggle y persistencia; medidas del panel
  (sombra, nombre, iconos sin caracteres, fila única de 6 botones con icono 36 / glifo 20, fila de propiedad 10/8 con
  borde y etiqueta `--c-muted`, tarjeta `.assoc-card` con «Principal» en Empresas y Negocios, «copiar» de una fila,
  pie 40px `--c-link`, sin desbordamiento); «Ver todos» abre la lista filtrada. **6 / 6 en verde.**
- Suite oficial completa a 1440 y 1280 (`npx playwright test`, 180 pruebas con las 6 nuevas): **177 en verde, 3 en
  rojo**, ninguno causado por esta tarea:
  - Bandeja ×2 (17 px): pendiente de aprobación desde la tarea del selector de propietario.
  - `negocios-ficha` visual a 1440 (644 px): **ya fallaba antes de esta tarea**. Se comprobó extrayendo el commit
    anterior (`a6a5fe9`, sin ningún cambio de esta tarea) a `/tmp/vpl-prev` y corriendo allí la misma prueba contra la
    misma captura base: falla con los mismos 644 px. El diff son bordes de glifos repartidos por toda la pantalla
    (incluidas la barra superior y la barra lateral, que nada de esta tarea toca; a 1280 pasa) y las dos imágenes son
    iguales a la vista: la captura base de esa ficha, regenerada en el cierre `2b9c71b` (28-nov 00:25), quedó con un
    rasterizado de texto distinto al de las corridas actuales. Hay que regenerarla cuando el usuario apruebe (junto
    con Bandeja).
  Las 28 pantallas restantes (visual + funcional) y las fichas de contacto, empresa, ticket y tarea siguen en verde: el
  movimiento de las funciones de la tarjeta de asociación a `src/assoc-card.js` no cambió la ficha.
- `npm run build` en verde.

## Qué falta / para decidir

1. **«Ver registro» cambia de color**: de azul marino (`#253342`, un literal fuera de la paleta) al verde azulado
   `--c-link` del botón primario píldora aprobado (el mismo de «Agregar contactos»). Es la consecuencia directa de
   «100 % DESIGN.md»; si se prefiere oscuro, haría falta una variante documentada (p. ej. fondo `--c-nav`).
2. El panel muestra todas las asociaciones (como antes) más «Ver todos»; la ficha corta en 4. No se cambió.
3. «Desasociar» y la etapa editable del negocio existen solo en la ficha; en el panel no (no hay lógica para ello y
   la tarea no la pide).
4. Las etiquetas de los botones de acción siguen distintas entre ficha («Llamar») y panel («Llamada»): texto, no diseño.
5. `.assoc-card` separa sus filas con `gap: 6px` (valor suelto preexistente, DESIGN.md §4 #14): no estaba en el pedido.
6. Capturas base: ninguna cambia (el panel está cerrado en todas); Bandeja ×2 sigue pendiente de aprobación.
