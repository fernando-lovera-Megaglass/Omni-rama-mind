# Paquete A — importación de datos (14 hallazgos de frontend, aprobado por el usuario el 14-dic-2026)

Cubre el asistente de importación (`src/import-wizard.js`), el monitor y la página de Integración de datos
(`src/integration.js`), con el estilo propio de Omni (DESIGN.md). Un solo commit; prueba nueva
`tests/paquete-a-importacion.spec.js` (7 pruebas × 1440 / 1280, 14/14 en verde, sin errores en consola).

Flujo medido en todas las capturas: importación avanzada de `scripts/fixtures/import/empresas-dominios.csv`
(12 filas, 8 columnas; 1 columna con errores; 5 errores en el plan), modo demo con el reloj fijo de las pruebas.
Capturas `antes-light-{1440,1280}-*` y `despues-{light,dark}-{1440,1280}-*` (tema oscuro solo a 1440);
medidas en `/tmp/pa-w/medidas/{antes,despues}/*.json` durante la ronda (resumidas abajo).

## Hallazgo por hallazgo

| # | Hallazgo | Antes (medido) | Después (medido) | Capturas |
|---|---|---|---|---|
| 1 | `gap-ui-importacion-dropzone-sin-archivo` | la zona seguía diciendo «Arrastra archivos aquí…»; el archivo solo como línea verde `.imp__ok` abajo, sin acción para quitarlo; el ejemplo del área de pegar en Lexend Deca (ilegible) | el archivo es una tarjeta **dentro** de la zona (`.imp__drop.is-filled > .imp__file`: icono `file`, «empresas-dominios.csv», «12 filas · 8 columnas», × que la quita); «+ Añadir otro archivo» en la importación avanzada; sin archivos vuelve la zona vacía y «Siguiente» se desactiva; el área de pegar usa `--font-mono` (`ui-monospace…`) con `white-space: pre` | `*-1-subir`, `despues-*-1-subir-vacio` |
| 2 | `gap-ui-mapeo-columna-errores-oculta` | tabla 1040px en un contenedor de 942px: «[1] errores» fuera de la vista (`fullyVisible: false`); select de 226px; vista previa sin recortar; «Solo si nunca tuvo valor» en texto | tabla 942 = contenedor 942 a 1440 y 1280 (`table--fit`, columnas 20 / 22 / 30 / 11 / 17 %); «[1] error» a la vista; vista previa con puntos suspensivos y `title`; casilla compacta con la ayuda en tooltip `.tip` (icono `info`) | `*-2-mapeo` |
| 3 | `gap-ui-mapeo-selector-propiedad-nativo` | `<select>` nativo con 171 opciones | selector de propiedad del sistema (`.psel`, 240px): buscador («nom» → Nombre de la empresa, Nombre de dominio…), grupos (Información de la empresa, redes sociales, Megaglass), acciones propias «No importar columna» y «+ Crear nueva propiedad…» siempre visibles bajo la lista, llave `key` del catálogo en los identificadores únicos (también en el trigger, en «Asignado» y en el texto de ayuda; el emoji 🔑 desapareció del asistente) | `despues-*-2-mapeo-selector` |
| 4 | `gap-ui-monitor-columnas-bilingues` | «Import State», «New Records», «New Associations», «Errors» | «Estado de la importación», «Registros nuevos», «Asociaciones nuevas», «Errores» (misma lista en «Editar columnas») | `*-6-monitor` |
| 5 | `gap-ui-monitor-alineacion-posicional` | sin la columna de estado: «Registros nuevos» a la izquierda y «Creado por» a la derecha | `th` / `td` `[data-key]` + `.dint__num` por clave: numéricas a la derecha, «Creado por» y fecha a la izquierda, quite lo que quite la persona | `*-6-monitor-columnas` |
| 6 | `gap-ui-monitor-filtros-apilados` | 4 filas de controles (chips en dos filas, «Editar columnas» sola, buscador solo) | **una fila**: chips a la izquierda (88 + 80 + 111 + 160px), buscador y «Editar columnas» pegados al borde derecho; los centros de los 6 controles coinciden (chips y botón 36px, buscador 32px) a 1440 y 1280 | `*-6-monitor` |
| 7 | `gap-ui-monitor-chips-nombre-propiedad` | «Creado por ID de usuario», «Fecha y hora de creación del objeto»; «Este año» = últimos 365 días | «Sistema», «Fuente», «Creado por», «Fecha de creación» (el valor elegido sigue en el chip: «Fecha de creación: Este año»); «Este año» compara `getFullYear()` (la prueba siembra una importación de enero de 2026 y otra de diciembre de 2025: solo queda la de 2026) | `*-6-monitor` |
| 8 | `gap-ui-importacion-errores-codigo-sin-wrap` | tabla de errores 1040px en 942px (desbordaba la tarjeta) | 942 = 942; `table--fit` con columnas 18 / 12 / 16 / 28 / 8 / 18 % y `overflow-wrap: anywhere` en los `<code>`; «Impacto» completo («Fila no importada.», «Registro importado, propiedad vacía.», sin corte) | `*-4-revision-errores` |
| 9 | `gap-ui-importacion-genero-plurales` | «los 36 empresas», «empresas nuevos», «al empresa», «los empresas que ya existen», «un empresa… nuevo», «Empresas nuevos / actualizados» | «las 36 empresas», «8 empresas nuevas», «a la empresa», «las empresas que ya existen», «una empresa no cuenta como nueva», «Empresas nuevas / actualizadas»; plurales por número: «1 fila no se importará · 1 error», «1 tarea nueva» (helpers `gen()` y `cnt()`) | `*-3-detalles`, `*-3-plan`, `*-4-revision` |
| 10 | `gap-ui-importacion-estado-inconsistente` | monitor «Listo» vs revisión «Completada» para DONE | una sola fuente: `stateLabel()` de `src/import-engine.js` en ambos («Completada», «Fallida», «Cancelada», «En cola»…; «Anulada» si se deshizo) | `*-4-revision`, `*-6-monitor` |
| 11 | `gap-ui-revision-titulo-importar-errores` | `<h2>Importar errores</h2>` | «Errores de la importación»; las descargas (zip) siguen respondiendo (toast medido) | `*-4-revision-errores` |
| 12 | `gap-ui-import-revision-chrome-wizard` | H1 «Importar empresas» + píldora «Importación avanzada» + 4 pasos; «no encontrada» dentro del mismo marco | cabecera propia `.imp__head--review`: «‹ Integración de datos», H1 = nombre de la importación, píldora de estado a la derecha; sin pasos ni píldora de flujo (`stepper: false`); id inexistente → `emptyStateHtml()` «Importación no encontrada» con «Volver a Integración de datos» | `*-4-revision`, `*-4-no-encontrada` |
| 13 | `gap-ui-datahub-boton-muerto` | «Aumentar de nivel a Data Hub» → toast efímero; «Más información ↗» `<a href="#">` con icono externo que navegaba al asistente | modal informativo `.bmodal#datahub-modal` («Data Hub»: qué incluye, que no está en esta versión; «Entendido» y «Importar datos»), desde la tarjeta y desde la pestaña Data Studio, Esc lo cierra; «Más información» es un `<button class="link-btn">` sin ↗ que abre el asistente de transferencia | `*-5-datahub`, `*-5-tarjetas` |
| 14 | `gap-ui-dint-boton-datahub-desborda` | botón 275 × 36px, sobresalía 70px del borde de su tarjeta (226px) | 184 × 58px (dos líneas, `white-space: normal`, alto mínimo 36), 21px dentro del borde a 1440 y 1280, también en tema oscuro | `*-5-tarjetas` |

## Lo demás

- Patrones nuevos documentados en DESIGN.md: token `--font-mono` (§1), filas «Zona de carga con archivos»,
  «Mapeo de columnas», «Revisión de una importación», «Monitor de importaciones» y «Botón de tarjeta de Integración de
  datos» (§2), icono `key` (§3, 75 iconos).
- `src/property-select.js` gana dos capacidades reutilizables: `<option data-action>` como acción del menú y
  `<option data-unique>` con la llave; los filtros de las listas no cambian (sin esos atributos no aparece nada nuevo).
- Base visual `pantallas.spec.js › datos-importar` (1440 y 1280): cambia por diseño (el área de pegar ahora es
  monoespaciada). No se regeneró (prohibido por cuenta propia); queda para el cierre.
- Suite completa en servidor fresco (puerto 4465): **375 / 380**. Las 5 rojas son bases visuales de
  `pantallas.spec.js`: `datos` (1440 y 1280: la página de Integración de datos cambia por diseño — chips cortos, fila
  única de filtros, botón de Data Hub que envuelve, «Más información» sin ↗; el diff solo toca esas zonas),
  `datos-importar` (1440 y 1280: solo el área de pegar, ahora monoespaciada) y `tickets-lista` 1280 (deriva de
  renderizado de fuentes de la base regenerada en el cierre 3381131, ya documentada en
  `docs/evidencia/user-calendario-propio/README.md`; no es de esta ronda). Ninguna base se regeneró (prohibido por
  cuenta propia). Todas las pruebas funcionales (botones y enlaces de cada pantalla, sin errores en consola) en verde.
  Tras la suite se ajustó solo el relleno lateral del botón de tarjeta (`--sp-20`, el de `.btn--pillx`), y se
  repitieron la prueba nueva y las capturas «después».
