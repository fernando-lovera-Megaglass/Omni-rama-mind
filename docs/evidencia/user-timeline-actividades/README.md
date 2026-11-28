# Evidencia — user-timeline-actividades (28-nov-2026)

Aprobado por el usuario (Propuesta A): «Actividades recientes» pasa a ser una línea de tiempo con el componente ya
documentado en DESIGN.md §2 («Línea de tiempo de actividades»), seguido al pie de la letra. Un solo componente `.tl`
en tres sitios: la tarjeta del centro de la ficha, la sección de actividades del panel de vista previa de las listas y
la cronología completa de la pestaña Actividades. La tarjeta contenedora sigue siendo una sola (no se divide).

## Qué cambió

| Dónde | Antes | Después |
|---|---|---|
| Tarjeta «Actividades recientes» (centro de la ficha) | tres líneas de texto «Cronología del registro» + dos columnas (ilustración «No hay actividad entrante…» con colores literales y «Salientes» con una lista `.timeline--compact` de 2 entradas de tarea/correo con «Comentar») | **una línea de tiempo `.tl`** con las 5 entradas más recientes de la misma cronología, agrupadas por fecha («Hoy», «Ayer», «Noviembre 2026»); cada entrada: nodo con el icono de línea de su tipo, **título enlazado** a esa entrada en la pestaña Actividades, hora (hoy/ayer) o fecha, quién la registró y la etiqueta `.tag` de estado cuando aplica (Enviado, Conectada, Vencida…). Sin entradas, el vacío del sistema (`emptyStateHtml` compacto) |
| Cronología completa (pestaña Actividades, `#rec-timeline`) | lista `.timeline` plana con cabecera «Actividad», icono de 32px gris, «quién · hace N horas» | el **mismo `.tl`**: grupos por fecha, nodo de 28px con glifo `--c-link`, meta con hora/fecha · quién · estado; conserva todo lo suyo (menú de acciones, despliegue del texto, detalle, adjuntos, comentarios, fijar, filtros, buscador, aviso «Sin actividades que coincidan» dentro de la lista) |
| Panel de vista previa (lista) › «Actividades recientes» | `<ul class="pvcard__list">` con «Tipo: texto · hoy» | el **mismo `.tl`** con las 3 más recientes; el título abre la ficha con esa entrada desplegada (`…/record/?id=N#activity=<clave>`); un registro sin actividades conserva «Sin actividades recientes.» |

Medido con Playwright (fuente cargada, modo demo, 1440 y 1280 dan lo mismo), según la fila de DESIGN.md: línea
vertical continua **2px `--c-border` a 13px**; nodo **28×28**, círculo `--c-white`, borde 1px `--c-border`, glifo
**16px `--c-link`**; entrada **`--sp-8` 0 con sangría 36px**; grupo **`--sp-16` 0 `--sp-8`**, **`--fs-xs` / 600
mayúsculas `--c-muted`**; título **`--fs-sm` / 500** (enlace `--c-link` 600); meta **`--fs-xs` `--c-muted`**; estado
en `.tag` del sistema. Antes: entrada de 120px con icono de 32px gris y sin grupos; después: entradas de 56–60px.
Datos crudos: `herramientas/medidas-antes/`, `herramientas/medidas-despues/`.

### Archivos

- `src/timeline.js` (nuevo, la única implementación): tipo → icono y título, clave de entrada, grupo por fecha
  («Hoy», «Ayer», «<Mes> <año>»), hora o fecha, etiqueta de estado, `tlItemHtml` / `tlGroupHtml` / `tlHtml`.
- `src/record.js`: la tarjeta pinta `<ul class="tl">` con las 5 últimas entradas (`RECENT_TL_MAX`) y enlaces
  `#activity=<clave>`; la cronología usa `tlHtml` con la misma entrada más sus extras; `openActivity()` abre la pestaña
  con la entrada desplegada (clic en la tarjeta o enlace profundo al cargar). Se retiran la lista corta «Salientes», el
  resumen en texto de la tarjeta y la cabecera «Actividad» de la cronología (sustituida por los grupos por fecha).
  Los mapas tipo→icono/título que tenía `record.js` ahora vienen de `timeline.js`.
- `src/list.js`: la sección del panel usa `tlHtml`.
- `src/app.css`: **solo** el bloque `.tl` al final del archivo (con comentario), todo con tokens; los únicos
  literales son los estructurales de la fila de DESIGN.md (28px, 16px, 36px, 13px, 2px, 1px) y la sombra del menú
  de acciones, el mismo literal documentado en §1 «Sombras» (`0 4px 12px rgba(0,0,0,.12)`). Las reglas antiguas
  `.timeline*` y `.recent*` del medio del archivo quedan **sin uso** (ya no hay marcado que las use) y **no se tocaron**,
  tal como pedía la nota de la tarea (no tocar `app.css` fuera del bloque propio); ver «Qué falta».
- `DESIGN.md` §2: en la fila «Línea de tiempo de actividades» se añade la nota de implementación (dónde vive,
  5/3 entradas, enlace `#activity=<clave>`, extras de la cronología: `.tl__head`, `.tl__text`, `.tl__detail`,
  `.tl__tags`, `.tl__actions`, `.tl__item--pinned` con `--c-tag-open` / `--c-warn`).
- `tests/timeline-actividades.spec.js` (nuevo).

## Capturas (1440 y 1280; contacto 1 con cinco actividades sembradas: nota de hoy, correo y llamada de ayer, reunión y tarea del mes)

- Tarjeta del centro: `antes-/despues-tarjeta-actividades-recientes-<ancho>.png` (recorte) y la ficha entera
  `antes-/despues-ficha-contacto-<ancho>.png`.
- Cronología completa: `antes-/despues-cronologia-recorte-<ancho>.png` (+ `…-cronologia-<ancho>.png`, ventana).
- Panel de vista previa: `antes-/despues-panel-actividades-recorte-<ancho>.png` (recorte de la sección) y
  `antes-/despues-lista-con-panel-<ancho>.png` (la lista con el panel abierto).

Sin texto encimado ni cortado a 1440 ni a 1280 (la lista no desborda su contenedor en ninguno de los tres sitios).

## Pruebas

- `tests/timeline-actividades.spec.js` (3 pruebas × 2 anchos = 6): **6 / 6 en verde**.
  1. Tarjeta: una sola tarjeta sin tarjetas dentro; medidas de la fila de DESIGN.md (línea, grupo, entrada, nodo,
     glifo, título, meta); grupos «Hoy», «Ayer», «Noviembre 2026»; 5 entradas con icono, título enlazado, hora/fecha,
     propietario y estado (Enviado, Conectada, Vencida); el título abre la pestaña Actividades con esa entrada
     desplegada; sin enlaces muertos.
  2. Cronología: mismo componente y medidas, 6 entradas (5 + «Registro creado»), la entrada se despliega y se pliega,
     el buscador sin coincidencias deja el aviso dentro de la lista.
  3. Panel de vista previa: mismo componente y medidas, 3 entradas, el enlace lleva a la ficha con la entrada
     desplegada; un registro sin actividades conserva «Sin actividades recientes.».
  Sin errores en consola (fixture) en las tres.
- Suite oficial completa (todos los specs permanentes, 196 pruebas a 1440 y 1280, en un servidor propio en el puerto
  4241 porque otro carril corría la suya a la vez; el árbol tenía además los cambios sin commitear de ese carril, el
  editor del registro): **183 en verde, 13 en rojo**, todos visuales y ninguno inesperado:
  - las cinco fichas (`contactos-ficha`, `empresas-ficha`, `negocios-ficha`, `tickets-ficha`, `tareas-ficha`) a 1440 y
    1280 (1 264 – 4 050 px): la tarjeta «Actividades recientes» **cambia por diseño con esta tarea**; capturas base
    sin regenerar (ver «Qué falta» 1). `negocios-ficha` a 1440 ya fallaba antes (rasterizado, 644 px).
  - Bandeja ×2 (17 px): pendiente de aprobación desde la tarea del selector de propietario.
  - `diseno-de-registro` ×2 (51 008 / 59 718 px): es la tarea `user-editor-registro-diseno` del otro carril (sin
    commitear en el mismo árbol durante esta corrida); esta tarea no toca el editor.
  Las 83 pruebas funcionales (cada botón y enlace responde, sin errores en consola) pasan, las cinco fichas y la lista
  de Contactos con el panel incluidas; las 48 capturas base restantes siguen en verde.
- `npm run build` en verde.

## Qué falta / para decidir

1. **Capturas base de las cinco fichas** (`contactos-ficha`, `empresas-ficha`, `negocios-ficha`, `tickets-ficha`,
   `tareas-ficha`, a 1440 y 1280): la tarjeta «Actividades recientes» cambia por diseño (es el pedido) y **no se
   regeneraron**; al aprobarse, regenerarlas junto con las pendientes de Bandeja ×2.
2. Reglas CSS antiguas sin uso (`.timeline*` en `app.css` ≈ L1901–2000, 8726 y 20881–20889; `.recent*` ≈ L8665–8724,
   con colores literales `#e8651d`): no se quitaron por la nota de la tarea («no tocar app.css salvo el bloque propio»,
   porque otro carril editaba el archivo a la vez). Quitarlas es una limpieza de una línea de decisión cuando el
   árbol esté quieto.
3. En la tarjeta se muestran las **5** entradas más recientes y en el panel **3** (el pedido no fija el número; antes
   eran 2 y 3). Se cambia en `RECENT_TL_MAX` y en la sección del panel.
4. Los textos preexistentes con caracteres como icono en la cronología (📌 «Fijado» / «Fijada», «⋮» del menú de
   acciones, «⌄» del despliegue, «📎» de adjuntos) no estaban en el pedido (DESIGN.md §3 regla 1 ya los lista).
5. Los botones de reacción (👍 👎) que quedaban al pie de la tarjeta eran un residuo del diseño anterior (el
   resumen generado), no forman parte de la Propuesta A ni de la fila de DESIGN.md: **se quitaron** de la tarjeta
   «Actividades recientes» (señalado por el orquestador al retomar la tarea). Los del «Resumen de contactos» siguen
   donde estaban (otra tarjeta, fuera del pedido).
6. Nota de orden: otro carril (`user-editor-registro-diseno`) editaba `src/app.css`, `src/layout.js`,
   `src/layout-defaults.js` y `DESIGN.md` en el mismo árbol durante esta tarea. Al cerrar ese carril, el commit de
   barrido del orquestador `75607ac` («Claude: user-editor-registro-diseno», 11:26) arrastró **todo el código de
   esta tarea** (`src/timeline.js`, `src/record.js` ya sin los pulgares, `src/list.js`, el bloque `.tl` de
   `app.css`, la fila de `DESIGN.md`, la prueba y las capturas) antes de que esta tarea hiciera su propio commit; el
   commit propio de esta tarea solo añade este README final y el cambio de estado de la cola.
