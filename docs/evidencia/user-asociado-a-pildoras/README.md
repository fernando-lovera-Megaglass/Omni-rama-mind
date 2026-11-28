# Evidencia — user-asociado-a-pildoras (28-nov-2026)

Aprobado por el usuario (28-nov-2026, Opción B del demo): el bloque de casillas «Asociado a» de los cuadros de
actividad (nota, correo, llamada, tarea, reunión) pasa a ser una **fila de píldoras**, igual en contactos, empresas,
negocios y tickets, siguiendo al pie de la letra la fila «“Asociado a” del cuadro de actividad» de DESIGN.md §2
(documentada por Kimi en el mismo árbol; se conserva y se commitea con este trabajo).

## Qué cambió

| Dónde | Antes | Después |
|---|---|---|
| `src/log-modal.js` › `logAssociationsHtml` | `<fieldset>` «Asociado a» con una casilla por registro asociado, **todas marcadas por defecto** (6 filas de 156px en el contacto 1), la del registro actual marcada y deshabilitada | `.assoc-row` debajo del cuadro de texto: etiqueta «Asociado a» (`--fs-xs` `--c-muted`) + píldora fija del **registro actual** (borde punteado `--c-border`, texto `--c-muted`, marca «· actual», sin ×) + «+ Asociar» (`.link-btn` `--fs-xs`) |
| «+ Asociar» | — | abre el **menú ligero** del selector de propietario (`.osel__panel`: buscador arriba, lista con glifo de tipo + nombre + tipo `.muted` a la derecha; Enter elige el primero, Escape cierra, clic fuera cierra); al elegir, el registro se suma como píldora y deja de ofrecerse |
| Píldora añadida | — | 26px, `--fs-xs` / 500, `--r-pill`, borde `--c-border`, separación 6px (`--sp-4` + `--sp-2`): glifo de línea de 14px del tipo (`OBJECT_ICONS`) en `--c-link` + nombre + × (`.chip__x` 16px redonda con `.ico--close`, hover `--c-head`) |
| Tope | — | **4 píldoras visibles** (incluido el actual); de la 5ª se colapsan en `.chip--mas` «+N más ▾» (fondo `--c-head`) que las despliega; las píldoras envuelven a la siguiente línea |
| `selectedActivityAssociations(contenedor)` | leía las casillas marcadas | lee las píldoras (`.chip[data-log-association]`); mismos llamadores (`record.js` nota en línea y modales, `preview-actions.js`, `task-log.js`): lo que se asocia al guardar es lo que hay en la fila |
| Bloque de casillas | `fieldset` + `.log-follow` | **quitado por completo** (la clase `.log-follow` sigue existiendo para «Crear una tarea de seguimiento», que no cambia) |
| `src/app.css` | — | solo el bloque `.assoc-row` al final del archivo, con tokens; literales únicamente los estructurales de la fila de DESIGN.md (26px, 14px, 16px, 13px del glifo del ×, 280px de ancho mínimo del menú) |

### Decisión de interpretación (lógica de asociación)

Hoy las casillas venían **todas marcadas** salvo regla en contrario, así que una nota se registraba también en la
empresa, los negocios y los tickets asociados. DESIGN.md (aprobado) dice «por defecto solo aparece el registro
actual». Se construyó así, conservando lo que decide la lógica existente:
- la asociación **obligatoria** (el contacto destino de una llamada o un correo registrados desde un negocio o
  ticket, `required`) entra como píldora fija sin ×;
- si en Ajustes hay una **regla explícita** de asociación («Registrar en todos los registros asociados», «en 1
  asociado más reciente», «en los 5 más recientes», «en la empresa principal»), los registros que la regla marca
  entran como píldoras ya añadidas (se pueden quitar);
- sin regla, solo el registro actual (el comportamiento aprobado): lo demás se suma con «+ Asociar».
Si el usuario prefiere que, sin regla, sigan entrando por defecto todos los asociados (como las casillas de antes),
es un cambio de una línea en `logAssociationsHtml` (`added`).

### Hallazgo corregido durante la tarea

Los botones de la fila usaban `data-assoc-rm`, que ya es el atributo de «Desasociar» de las tarjetas de la ficha
(`record.js`): el manejador de la ficha atrapaba el × de la píldora («ALL[kind] is not a function») y habría
intentado desasociar el registro. Los atributos propios de la fila llevan ahora el prefijo `data-arow-*`.

## Capturas (1440 y 1280; contacto 1, negocio 1 y ticket 1, cada uno con 5 registros asociados candidatos)

- Cuadro de nota (pestaña Actividades), caso de **1 asociación** (solo el actual): `antes-/despues-nota-<objeto>-recorte-<ancho>.png`
  y la ficha entera `antes-/despues-nota-<objeto>-<ancho>.png`.
- Menú «+ Asociar» abierto: `despues-nota-<objeto>-menu-recorte-<ancho>.png`.
- Caso de **6 asociaciones** (actual + 5 añadidas): `despues-nota-<objeto>-6-recorte-<ancho>.png` (4 visibles + «+2 más ▾»)
  y desplegado `despues-nota-<objeto>-6-desplegado-recorte-<ancho>.png` (las 6 envueltas en dos líneas).
- Cuadro de reunión en modal (contacto): `antes-/despues-modal-reunion-contacto-<ancho>.png` (la misma fila).
- Medidas crudas: `herramientas/medidas-antes/`, `herramientas/medidas-despues/`; spec de captura y configuración en `herramientas/`.

Sin texto encimado ni cortado a 1440 ni a 1280 (la fila no desborda su contenedor con 1 ni con 6 píldoras).

## Pruebas

- `tests/asociado-a-pildoras.spec.js` (nuevo, 4 pruebas × 2 anchos = 8): **8 / 8 en verde**.
  1–3. Contacto, negocio y ticket: sin casillas; fila con margen `--sp-10` y separación 6px; etiqueta `--fs-xs`;
  solo el actual por defecto (punteada, `--c-muted`, «actual», sin ×, 26px, `--fs-xs`/500, `--r-pill`); «+ Asociar»
  `.link-btn` `--fs-xs` abre el menú con el buscador enfocado, 5 opciones con glifo y tipo; el buscador filtra; al
  elegir se suma la píldora (glifo 14px `--c-link`, × 16×16 con `.ico--close`) y deja de ofrecerse; con 6 píldoras
  quedan 4 visibles + «+2 más ▾» (fondo `--c-head`, caret) que las despliega; la fila no desborda; el × quita la
  píldora; **al guardar la nota queda en el registro actual y en las 4 píldoras, no en la quitada** (5 registros
  con la nota en el almacén de demostración).
  4. Modal de reunión del contacto: la misma fila; Escape cierra el menú sin cerrar el modal; elegir añade la píldora.
  Sin errores en consola (fixture).
- Suite oficial completa (todos los specs permanentes, 204 pruebas a 1440 y 1280, servidor propio en el puerto 4271):
  **190 en verde, 14 en rojo**, ninguno de esta tarea:
  - 9 visuales de las fichas (contactos, empresas, negocios y tickets ×2 y tareas a 1440; 1 264 – 4 050 px): la
    tarjeta «Actividades recientes» de la tarea `user-timeline-actividades`, pendiente de aprobación de capturas base
    (negocios-ficha 1440 ya era conocido).
  - `diseno-de-registro` ×2 (51 008 / 59 718 px): tarea `user-editor-registro-diseno`, pendiente de aprobación.
  - Bandeja ×2 (17 px): pendiente desde la tarea del selector de propietario.
  - `tickets-lista` funcional a 1440 («controles sin respuesta», 3): ruido del barrido en la corrida larga; a 1280
    pasó en la misma corrida y **repetida sola pasa 4 / 4** (visual + funcional a ambos anchos).
  Las demás funcionales (cada botón y enlace responde, sin errores en consola), las fichas incluidas, pasan; las
  capturas base de las pantallas que esta tarea toca no cambian (la fila vive dentro de la pestaña Actividades y de
  los modales, que las capturas base no abren).
- `npm run build` en verde.

## Qué falta / para decidir

1. La decisión de interpretación de arriba (qué entra por defecto sin regla de Ajustes).
2. Capturas base: ninguna cambia (en las fichas la pestaña Actividades no está abierta en la captura base; en la
   lista el panel está cerrado). Siguen en rojo las ya conocidas (Bandeja ×2, negocios-ficha 1440) y las pendientes
   de aprobación de las tareas anteriores (cinco fichas por la línea de tiempo, diseno-de-registro por el editor).
3. El menú se abre hacia abajo; dentro de un modal con el cuadro al final, el cuerpo del modal se desplaza para
   verlo (mismo comportamiento que el selector de propietario en los paneles).
4. Las píldoras colapsadas en «+N más» no se pueden volver a plegar una vez desplegadas (la fila de DESIGN.md solo
   describe el despliegue).
