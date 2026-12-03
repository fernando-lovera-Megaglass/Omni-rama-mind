# Evidencia — user-radio-crear-vista (3-dic-2026)

Reportado por el usuario con captura (3-dic-2026): al crear una vista personalizada (Contactos, Empresas, Negocios…) el
radio elegido de «Compartir con» (Privada / Mi equipo / Todos) salía como una rueda deformada. Causa confirmada por Kimi
y medida aquí: `src/app.css` `.field input, .field select { height: 40px; … }` alcanzaba a los `input[type="radio"]` del
cajón «Crear vista» (`src/list.js`, `fieldset.field.share-field > label.radio`) y los estiraba a **13 × 40** (óvalo
vertical con el punto), con `accent-color: auto`.

## Qué cambió (`src/app.css`, `DESIGN.md`)

| | Antes (medido, `herramientas/medidas-antes/`) | Después (`herramientas/medidas-despues/`) |
|---|---|---|
| Radios de «Compartir con» del cajón «Crear vista» (Contactos, Empresas, Negocios, Tickets, Tareas) | 13 × 40, `accent-color: auto` (azul del navegador) | **16 × 16**, `accent-color: var(--c-link)` (`rgb(0, 97, 98)`), `flex: none`; la etiqueta `.radio` pasa de 65 a 62px de alto |
| Campo «Nombre de la vista» del mismo cajón | 40px | 40px (sin cambio) |
| Casillas de «es cualquiera de» del panel «Todos los filtros» (`.advc__check input`) | 13 × 36 (la altura de `.advc input` ganaba a `height: auto` por orden en la hoja) | 13 × 13 (tamaño nativo), campos de texto de la condición siguen a 36px |

- `.field input` y su `:focus` → `.field input:not([type="radio"]):not([type="checkbox"])` (el `select` igual que
  antes): la altura de 40px, el relleno, el borde y el contorno de foco son solo de los campos de texto y selectores.
- Regla propia del radio del sistema: `.radio input[type="radio"] { width: 16px; height: 16px; flex: none; accent-color:
  var(--c-link); }` (el `margin-top` de 3px que ya tenía `.radio input` se conserva). 16px es la medida documentada de la
  casilla pequeña (`.ocheck--sm input`) y de la casilla de tabla (`.table__check input`); el color es el token `--c-link`.
- `.advc input` → `.advc input:not([type="radio"]):not([type="checkbox"])`: la misma exclusión en el panel de filtros.
- `DESIGN.md` §2: fila nueva **«Botón de opción (radio)»** (16 × 16, `accent-color: var(--c-link)`, nunca hereda la
  altura de los campos de texto; dónde se usa) y la regla general en «Campo de formulario» (los 40px son solo de campos
  de texto y selectores, no de radios ni casillas, también en reglas parecidas como `.advc input`).

Sin cambios de marcado ni de JS: los cajones siguen creando la vista (lo comprueba el spec).

## Barrido de radios y casillas (`herramientas/capturas.spec.js`, `medidas-*/barrido-<ancho>.json`)

247 radios y casillas visibles medidos a 1440 (y a 1280) en las 29 pantallas de `pantallas.spec.js` más el panel de
filtros avanzados de Contactos (casillas de «País») y el asistente de importación; «deformado» = alto ≠ ancho o > 24px.

- Antes: deformadas solo las casillas de «es cualquiera de» (13 × 36) — más los radios del cajón «Crear vista», que el
  barrido mide aparte (13 × 40 en las cinco listas). Después: **0 deformados**.
- Sin deformar antes ni después (tienen su tamaño propio): radios y casillas de Ajustes (`.oradio` / `.ocheck` 20px,
  `.ocheck--sm` 16px), del asistente de importación (`.imp__flows label.radio`, capturas `*-importar-radio-zoom-*`), del
  editor de segmentos (`label.radio` de tipo), de exportación (`.ocheck--sm`), de fusión (`.merge__opt`), de tablas
  (`.table__check` 16px), de workflows, marketing, bandeja y plantillas.
- Cajón «Crear vista» de Llamadas (`src/calls.js` L130): solo tiene el campo de texto «Nombre de la vista» dentro de
  `.field`; sin radios ni casillas, nada que corregir (comprobado en el código; el barrido no lo abre).
- El cuadro de duplicados del asistente de importación (`.imp__dupgrid .field` con `label.radio`, paso posterior a la
  carga del archivo) queda cubierto por la misma exclusión de `.field input` y la regla de 16px; no se capturó porque
  requiere subir un archivo.

## Capturas (1440 y 1280)

| Pantalla / estado | Archivos |
|---|---|
| Cajón «Crear vista» de Empresas (ventana y panel) | `antes-/despues-crear-vista-companies-<ancho>.png`, `…-panel-…` |
| Zoom al radio elegido («Privada») | `antes-/despues-crear-vista-companies-zoom-<ancho>.png` |
| Radio del asistente de importación (no estaba deformado; referencia del sistema) | `antes-/despues-importar-radio-zoom-<ancho>.png` |

Sin texto encimado ni cortado a 1440 ni a 1280.

## Pruebas

- **Spec nuevo** `tests/radio-crear-vista.spec.js` (demo, 1440 y 1280; 4 × 2): en Contactos, Empresas y Negocios el cajón
  «Crear vista» tiene tres radios de 16 × 16 con `accent-color` `rgb(0, 97, 98)`, «Privada» elegida, ningún radio ni
  casilla del cajón con más de 24px, el campo de texto a 40; pulsar la etiqueta «Mi equipo» lo elige (borde `--c-link`);
  la vista se crea y aparece su pestaña. Panel «Todos los filtros»: casillas de «País» sin deformar y campos de la
  condición a 36. **8/8 en verde** (`herramientas/spec.log`).
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4421; `herramientas/suite.log`):
  **252 en verde, 10 rojos: 8 ya conocidos y 2 por diseño de esta tarea.**
  - `contactos.spec.js › Contactos — lista › visual` ×2 (4 px) y `bandeja` ×2 (17 px): ya conocidos; `empresas-lista` ×2
    (39 px) y `empresas-ficha` ×2 (3688 / 1303 px): pendientes de aprobación de user-empresas-frontend-design, con
    exactamente los mismos píxeles que en esa tarea.
  - `datos-importar` ×2 (4874 px a 1440 y a 1280): **por diseño**. Los dos radios de «Elige cómo importar» del asistente
    de importación usan la misma clase `.radio` del sistema y pasan de 13 × 13 azul del navegador a **16 × 16 con el color
    de enlace** (`medidas-*/barrido-<ancho>.json`, `*-importar-radio-zoom-*.png`); el texto de ambas tarjetas se desplaza
    3px a la derecha por el radio más ancho (sin encimarse ni cortarse). Capturas base **no regeneradas**: pendientes de
    aprobación.
  - Ninguna otra pantalla cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. Capturas base: el cajón «Crear vista» y el panel de filtros no están en ninguna; la de `datos-importar` (1440 y 1280)
   cambia por el radio de 16px con el color de enlace y **no se regeneró**: al aprobarse, regenerarla (junto con las de
   Empresas pendientes).
2. El resto de radios y casillas del sistema con 20px (Ajustes: `.oradio`, `.ocheck`) siguen a 20px: DESIGN.md lo deja
   escrito; unificarlos a 16 sería otra decisión del usuario.
