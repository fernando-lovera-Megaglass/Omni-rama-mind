# Evidencia — user-mover-negocio-pipeline (4-dic-2026)

Pedido del usuario (4-dic-2026): poder mover un negocio de pipeline «desde ahí». Kimi verificó que la celda Pipeline
de la lista ya se editaba con los 8 pipelines reales; faltaba la ficha (Pipeline en solo lectura) y, en ambos sitios,
la coherencia de la etapa al cambiar de pipeline.

## Qué cambió

**(a) Ficha del negocio (`src/record.js`)** — `['pipeline', 'Pipeline', 'ro']` pasa a `select` con los pipelines reales
(`dealPipelineDefs()`; el editor vuelve a leerlos al abrirse, así que un pipeline creado en Ajustes durante la sesión
también aparece), con el mismo patrón de edición en línea de las demás propiedades: lápiz al pasar el ratón,
formulario `.props__form`, Guardar / Cancelar, Enter guarda, Esc cancela; se guarda en la base (`setField`) y queda en
la cronología.

**(b) Coherencia de etapa (ficha y lista)** — al elegir otro pipeline aparece un **segundo selector «Etapa en «X»»** con
las etapas del pipeline destino (`stagesFor`): propone la etapa actual si el destino la tiene y, si no, su primera
etapa abierta; pipeline y etapa se guardan juntos. En la ficha es `.props__stage > select[data-edit-stage]` dentro del
mismo formulario (`commitEdit` → `savePipeline`); en la lista es `.cellpop__stage > #cp-stage` bajo el select del editor
de celda (`openCellEditor` → `saveCell`), que se redibuja al cambiar el pipeline y habilita «Guardar» también cuando solo
cambia la etapa. La etapa pasa por `changeDealStage` (reglas del pipeline destino: propiedades obligatorias, motivos de
cierre, automatizaciones); si se rechaza, el pipeline vuelve al anterior: **nunca queda un negocio con una etapa que su
pipeline no tiene** (el smoke lo comprueba con `stagesFor(pipeline)` tras guardar). La barra de etapas de la ficha
(`stagesFor(rec.pipeline)`) se redibuja con el pipeline nuevo y marca la etapa elegida; la celda Etapa de la lista
muestra la etapa nueva.

**(c) Actividad** — una entrada `prop` en la cronología: «Pipeline cambiado de «X» a «Y» y etapa de «A» a «B».» (sin la
parte de etapa si no cambió), con `extra { key: 'pipeline', from, to, fromStage, stage }` (así también entra en el
historial de propiedades). Guardar sin cambiar nada no registra nada.

**(d) `DESIGN.md`** — nota en la fila «Fila de propiedad» (ficha): Pipeline editable en ficha y lista con re-selección
de etapa, clases y medidas del bloque de etapa (`.cellpop__stage`: rótulo `--fs-xs` `--c-muted`, separación `--sp-4`,
`--sp-10` sobre el bloque; en la ficha el bloque usa el propio `.props__form` en columna con `--sp-8`).

CSS nuevo: solo `.cellpop__stage` (tokens). Marcado nuevo: el bloque de etapa en ambos editores.

## Antes / después (modo demo, negocio 1, 1440 y 1280; `herramientas/medidas-*/`)

| | Antes | Después |
|---|---|---|
| Ficha › fila Pipeline (`*-ficha-fila-pipeline-*.png`) | «FUERZA DE VENTAS», **sin lápiz** (solo lectura) | con lápiz; el editor (`despues-ficha-editor-*`) ofrece los 8 pipelines reales y el select «Etapa en «FUERZA DE VENTAS»» con la etapa actual (Evalua) |
| Ficha › otro pipeline (`despues-ficha-editor-destino-*`) | — | «SACA SUMINISTRO» → el select de etapa pasa a sus 9 etapas (Oferta A+W, Entrega de presupuesto, …) |
| Ficha › guardado (`despues-ficha-fila-pipeline-guardado-*`, `*-etapas-redibujada-*`, `*-actividad-*`) | — | fila «SACA SUMINISTRO», barra de etapas redibujada con las del destino y la elegida marcada, cronología «Pipeline cambiado de «FUERZA DE VENTAS» a «SACA SUMINISTRO» y etapa de «Evalua» a «Entrega de presupuesto».» |
| Lista › editor de la celda Pipeline (`*-lista-editor-celda-*`) | solo el select de pipeline (sin etapa) | select de pipeline + «Etapa en «…»» con las etapas del destino; al guardar (`despues-lista-fila-guardada-*`) la celda Pipeline y la celda Etapa muestran los valores nuevos |

Sin texto encimado ni cortado a 1440 ni a 1280.

## Pruebas

- **Smoke nuevo** `scripts/smoke-mover-negocio-pipeline.mjs` (JSDOM; `herramientas/smokes/`): ficha → lápiz, select con
  los pipelines reales, etapa propuesta = la actual en el mismo pipeline, etapas del destino al cambiar, guardado
  coherente (`stagesFor` contiene la etapa), barra redibujada con la etapa elegida, actividad con el texto pedido,
  guardar sin cambios no registra nada; lista → `#cp-stage`, etapas del destino, guardado coherente, actividad y celda.
  **OK.**
- **Spec Playwright nuevo** `tests/mover-negocio-pipeline.spec.js` (demo, 1440 y 1280): ficha (select de ≥8 pipelines,
  select de etapa que cambia con el destino, fila y barra redibujadas, cronología con «y etapa de», persiste al
  recargar) y lista (editor de celda con «Etapa en «…»», Guardar deshabilitado hasta cambiar, celdas Pipeline y Etapa
  nuevas). **4/4 en verde** (`herramientas/spec.log`); con `filtro-pipeline-real`, `selector-propiedad-filtros` y
  `tipos-de-campo` en el mismo servidor fresco: 28/28 (`herramientas/specs.log`).
- Smokes relacionados en verde (`herramientas/smokes/`): deal-close, deal-stage-column, deal-close-date, deal-props,
  deals, deals-board, col-menu, record-inline, ticket-pipelines, filtro-pipeline-real, pipelines. `smoke-record deals 1`
  («click target must exist») y `smoke-record-customize` («editor marks the changes as unsaved») **fallan igual en el
  commit base 8553525 sin este cambio** (`herramientas/smokes/base-*.log`): no son de esta tarea.
- Suite oficial completa (specs permanentes, 1440 y 1280, servidor fresco en el puerto 4465; `herramientas/suite.log`):
  **273 en verde, 5 rojos: 4 ya conocidos y 1 ajeno a esta tarea.**
  - `contactos.spec.js › Contactos — lista › visual` ×2 (4 px) y `bandeja` ×2 (17 px): ya conocidos, pendientes de
    aprobación.
  - `datos-importar › visual` a 1280 (388 px de bordes de letras): **falla igual en el commit base 8553525 sin este
    cambio** (`herramientas/datos-importar-base.log`, mismos 388 px): la base regenerada en ese cierre difiere de un
    render fresco a 1280; no es de esta tarea (la pantalla de importación no toca negocios).
  - Las fichas y la lista de negocios siguen en verde: la fila Pipeline solo gana el lápiz al pasar el ratón y ningún
    editor está abierto en las capturas base. Ninguna otra pantalla cambió.
- `npm run build` en verde.

## Qué falta / para decidir

1. Capturas base: ninguna cambia (la fila Pipeline solo gana el lápiz al pasar el ratón; el editor no está abierto en
   ninguna base); Bandeja ×2 sigue pendiente de aprobación.
2. La ficha de negocios conserva el carácter ✎ como lápiz (solo Contactos y Empresas migraron al icono `edit`); al
   homogeneizar Negocios el lápiz de Pipeline cambiará con los demás.
