# Evidencia — user-editor-tabs-barra-completa (30-nov-2026)

Aprobado por el usuario (30-nov-2026, capturas con anotaciones): en el editor de diseño del registro
(`/layout/?type=…`), la barra de pestañas de la página en edición (`.ltabs`, que ya usa el componente `.rtabs`):
1) las pestañas se estiran a llenar toda la barra (`flex: 1 0 auto`, como `.rtabs` en la ficha; las que no caben
pasan a «Más»); 2) cada pestaña lleva su chevron ▾ que abre el menú de acciones de esa pestaña (ocultando lo que no
aplica, no el chevron); «+» y reordenar quedan fijos al final. Fila «Editor de diseño del registro» de DESIGN.md
actualizada por Kimi (se conserva y se commitea con este trabajo, con una nota de la implementación).

## Qué había (medido antes, `herramientas/medidas-antes/`)

- Las pestañas iban con `flex: 0 1 auto`: a 1440 ocupaban 553px de una barra de 695 (142px vacíos); a 1280 sumaban
  551px en una barra de 535: **la barra ya desbordaba 16px** y se desplazaba de lado.
- Solo la pestaña activa tenía chevron. El botón de cada pestaña era a la vez la pestaña y el disparador del menú:
  como `wireMenus` corta la propagación del clic, **pulsar una pestaña abría su menú y no cambiaba de pestaña**
  (medido: tras el clic en «Descripción» el menú quedaba abierto y «Información destacada» seguía activa).
- Además el menú **no se veía**: `.ltabs` tenía `overflow-x: auto`, que recorta el panel del menú posicionado bajo
  la barra (`antes-menu-pestana-abierto-<ancho>.png`: menú «abierto» e invisible).

## Qué cambió (`src/layout.js`, `src/app.css` bloque del editor, `DESIGN.md`)

| Punto | Después |
|---|---|
| Estirado | `.ltab { flex: 1 0 auto }` (la pestaña `.rtabs__tab` dentro, `flex: 1 1 auto`, nunca encoge bajo su texto): a 1440 las cuatro pestañas llenan la barra (193 / 117 / 117 / 186 px; sobran solo los 16px de márgenes de los botones fijos) |
| Chevron y menú | cada pestaña = botón `.rtabs__tab` (cambia de pestaña) + botón chevron propio `.ltab__caret` (52px, mismo fondo que la pestaña, `.caret` del sistema) que abre el menú de **esa** pestaña: «Cambiar nombre» siempre; «Eliminar pestaña» solo en las no fijas (las fijas —Información destacada, Descripción, Actividades, Información avanzada— lo ocultan, el chevron se queda) |
| Acciones fijas | «+» (agregar pestaña) y reordenar al final de la barra con `flex: none`, fuera del reparto del estirado (como «Personalizar» en la barra de la ficha) |
| «Más» | las que no caben pasan a «Más» (`fitLtabs`, el mismo criterio de `record.js`: se mide en el navegador tras cada render y al cambiar el tamaño; la activa siempre queda a la vista): a 1280 «Información avanzada» va a «Más» y la barra ya no desborda |
| Menú visible | `.ltabs` pasa de `overflow-x: auto` a `overflow: visible`: el sobrante lo resuelve «Más», y los menús dejan de recortarse |

Sin valores sueltos nuevos: 52px es la altura documentada de `.rtabs__tab`; rellenos y colores por token
(`--sp-4`, `--sp-8`, `--c-border`, `--c-head`, `--c-white`, `--c-text`). Ninguna otra pantalla usa `.ltabs`.

## Medido después (`herramientas/medidas-despues/`)

| Ancho | Barra | Pestañas visibles | «Más» | Sobrante | Desborde |
|---|---|---|---|---|---|
| 1440 | 695px | Información destacada 193 · Descripción 117 · Actividades 117 · Información avanzada 186 (todas con chevron) | oculto | 16px (márgenes de «+» y reordenar) | no |
| 1280 | 535px | Información destacada 185 · Descripción 108 · Actividades 108 | «Más ▾» con Información avanzada | 16px | no (antes 16px de desborde) |

Capturas: `antes-/despues-barra-pestanas-<ancho>.png` (barra completa), `antes-/despues-menu-pestana-abierto-<ancho>.png`
(chevron de «Descripción» pulsado: después se ve el menú «Cambiar nombre»; antes quedaba recortado) y
`antes-/despues-columna-central-<ancho>.png`. Sin texto encimado ni cortado a 1440 ni a 1280.

## Pruebas

- `tests/editor-tabs-barra-completa.spec.js` (nuevo, 2 × 2 anchos = 4): la barra queda llena (sobrante ≤ 2px fuera de
  márgenes), sin desborde, «+» y reordenar son los últimos con `flex-grow: 0`, cada pestaña visible estira y tiene su
  chevron de 52px; a 1280 hay pestañas en «Más» (visibles + plegadas = 4) y a 1440 ninguna; el chevron abre el menú de
  esa pestaña sin cambiar la activa (Escape lo cierra); la pestaña cambia de pestaña sin abrir menú; una pestaña nueva
  ofrece «Cambiar nombre» y «Eliminar pestaña», se renombra y se elimina; «Más» abre la plegada. **4 / 4 en verde.**
  Siguen en verde `editor-registro-diseno` (4), `editor-columnas-espejo` (4) y `vistas-registro-por-equipo` (6), que
  usan el editor.
- Suite oficial completa (todos los specs permanentes, 212 pruebas a 1440 y 1280, servidor propio en el puerto 4291):
  **205 en verde, 7 en rojo** en la corrida completa, y ninguno queda sin explicar:
  - `diseno-de-registro` visual ×2 (1 492 / 1 345 px): la barra de pestañas cambia por diseño (chevrones y pestañas
    estiradas); captura base sin regenerar (ver «Qué falta» 1).
  - `diseno-de-registro` funcional ×2: marcó «Información destacada» (la pestaña activa, que no hacía nada al estar
    ya seleccionada); corregido (ver «Qué falta» 2) y **repetida después pasa en ambos anchos** (junto con las 20
    pruebas de los specs del editor y de vistas por equipo: 20 / 22, con solo las dos visuales anteriores en rojo).
  - Bandeja ×2 (17 px): pendiente de aprobación desde la tarea del selector de propietario.
  - `contactos-ficha` visual a 1440 (693 px): ruido de la corrida larga; **repetida sola pasa** (visual + funcional).
  Las demás funcionales (cada botón y enlace responde, sin errores en consola) pasan; ninguna otra captura base cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. **Captura base `diseno-de-registro`** (1440 y 1280): cambia por diseño (chevrones y pestañas estiradas) y **no se
   regeneró**; sigue pendiente de aprobación desde las tareas anteriores del editor.
2. Hallazgo corregido de paso, necesario para lo pedido: el menú de pestaña no se veía (recorte por
   `overflow-x: auto`) y el clic en la pestaña no cambiaba de pestaña; ambas cosas quedan arregladas con la nueva
   estructura. No se añadieron acciones de pestaña que no existieran (reordenar sigue siendo la acción fija de la barra).
   El clic en la pestaña ya activa la vuelve a seleccionar y repinta la barra (como en la ficha): así el barrido
   funcional de `pantallas.spec.js` no la marca como control sin respuesta (en la primera corrida de la suite lo
   marcó: «Información destacada»).
3. Las pestañas plegadas en «Más» no muestran su chevron hasta que vuelven a la barra (el menú de «Más» solo las
   abre, como en la ficha).
4. Los cambios sin commit de Kimi (`DESIGN.md` fila del editor y `scripts/build-queue.json`) se conservaron y van en
   el commit.
