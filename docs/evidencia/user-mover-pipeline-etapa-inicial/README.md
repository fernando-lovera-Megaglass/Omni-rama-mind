# Evidencia — user-mover-pipeline-etapa-inicial (4-dic-2026)

Corrección del usuario (4-dic-2026) sobre user-mover-negocio-pipeline (fa1e3fe, no aprobada): «cuando se mueve el
pipeline solo se debe mover el pipeline, no el pipeline y la etapa»; la etapa se pone en la etapa inicial del nuevo
pipeline.

## Qué cambió

- **(a) Sin selector de etapa.** La ficha (`src/record.js`) y la celda de la lista (`src/list.js`) vuelven a un solo
  select de pipelines: se retiraron el bloque `.props__stage` > `select[data-edit-stage]` de la ficha y el bloque
  `.cellpop__stage` > `#cp-stage` del editor de celda (y su CSS en `src/app.css`); el editor de la ficha sigue releyendo
  los pipelines reales (`dealPipelineDefs`) al abrirse.
- **(b) Etapa inicial automática.** Al guardar otro pipeline, la etapa pasa a la **primera etapa abierta** del destino
  (`firstOpenStage`: la primera de `stagesFor(destino)` que no es cerrada ganada/perdida), sin preguntar nada. Si el
  pipeline no cambia (se guarda el mismo), la etapa no se toca y no se registra nada.
- **(c) Reglas y coherencia.** La etapa sigue pasando por `changeDealStage` (propiedades obligatorias del destino,
  motivos de cierre, automatizaciones); si se rechaza, el pipeline vuelve al anterior: nunca queda un negocio con una
  etapa que su pipeline no tiene (el smoke lo comprueba con `stagesFor(pipeline)` tras guardar).
- **(d) Actividad.** «Pipeline cambiado de «X» a «Y» y etapa de «A» a «B».» cuando la etapa cambia; sin la parte de
  etapa si no cambió; guardar sin cambios no registra nada.
- **(e) Barra y celda.** La barra de etapas de la ficha se redibuja con las etapas del pipeline nuevo marcando la
  inicial; la celda Etapa de la lista muestra la etapa nueva.
- **(f) `DESIGN.md`.** La nota de «Fila de propiedad» (4-dic) describe ahora este comportamiento (un solo select; etapa
  inicial del destino al cambiar de pipeline).
- **(g) Pruebas actualizadas.** `scripts/smoke-mover-negocio-pipeline.mjs` y `tests/mover-negocio-pipeline.spec.js`
  comprueban el nuevo comportamiento (sin selector de etapa; etapa = inicial del destino tras guardar; barra
  redibujada; actividad; guardar el mismo pipeline no cambia nada).

## Antes (fa1e3fe) / después (negocio 1, 1440 y 1280; `herramientas/medidas-*/`)

| | Antes | Después |
|---|---|---|
| Ficha › editor de Pipeline (`*-ficha-editor-*.png`, `*-ficha-editor-destino-*`) | select de pipeline + select «Etapa en «X»» (2 selects) | **un solo select** de los 8 pipelines reales; al elegir «SACA SUMINISTRO» no aparece ningún selector de etapa |
| Ficha › guardado (`*-ficha-fila-guardada-*`, `*-ficha-etapas-redibujada-*`, `*-ficha-actividad-*`) | pipeline y la etapa elegida a mano | «SACA SUMINISTRO» con la etapa **inicial** del destino: barra con sus etapas y «Oferta A+W» marcada; cronología «Pipeline cambiado de «FUERZA DE VENTAS» a «SACA SUMINISTRO» y etapa de «Evalua» a «Oferta A+W».» |
| Lista › editor de la celda Pipeline (`*-lista-editor-celda-*`, `*-destino-*`) | select de pipeline + «Etapa en «X»» | **solo el select de pipeline**, también tras cambiarlo |
| Lista › guardado (`*-lista-fila-guardada-*`) | etapa elegida a mano | celda Pipeline «SACA SUMINISTRO» y celda Etapa «Oferta A+W» (la inicial del destino) |

Sin texto encimado ni cortado a 1440 ni a 1280.

## Pruebas

- `scripts/smoke-mover-negocio-pipeline.mjs` (actualizado; `herramientas/smokes/`): ficha → lápiz, un solo select con
  los pipelines reales, sin selector de etapa antes ni después de cambiar, guardado con la etapa inicial del destino
  (coherente con `stagesFor`), barra redibujada marcándola, actividad con el texto pedido, guardar el mismo pipeline
  no cambia la etapa ni registra nada; lista → sin `#cp-stage`, guardado con etapa inicial, actividad, celdas Pipeline
  y Etapa. **OK.**
- `tests/mover-negocio-pipeline.spec.js` (actualizado; demo, 1440 y 1280): ficha (un solo select, la barra marca su
  primera etapa tras guardar, cronología «y etapa de», persiste al recargar) y lista (sin selector de etapa, Guardar
  deshabilitado hasta cambiar, celda Etapa distinta y no vacía). **4/4 en verde**; con `filtro-pipeline-real`,
  `selector-propiedad-filtros` y `tipos-de-campo` en el mismo servidor fresco: 28/28 (`herramientas/specs.log`).
- Smokes relacionados en verde (`herramientas/smokes/`): deal-close, deal-stage-column, deal-close-date, deals,
  deals-board, col-menu, record-inline, filtro-pipeline-real, pipelines, deal-props (10/10).
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  **272 en verde, 6 rojos: los 5 permitidos y 1 fantasma.**
  - `contactos.spec.js › Contactos — lista › visual` ×2 (4 px), `bandeja` ×2 (17 px) y `datos-importar` a 1280 (388 px,
    falla igual en el commit base): los permitidos por la tarea.
  - `workflow-crear › visual` a 1280 (238 px de bordes de letras): fantasma conocido — repetido solo en otro servidor
    fresco pasa (`herramientas/workflow-crear-rerun.log`); esa pantalla no toca negocios.
  - Las fichas y la lista de negocios siguen en verde. Ninguna otra pantalla cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. Capturas base: ninguna cambia; siguen pendientes de aprobación contactos-lista ×2, Bandeja ×2 y datos-importar a 1280
   (falla igual en el commit base).
2. Si el usuario quiere que la etapa inicial sea otra regla (p. ej. conservar la etapa cuando el destino la tiene), es
   un cambio de una línea en `firstOpenStage` (ficha y lista).
