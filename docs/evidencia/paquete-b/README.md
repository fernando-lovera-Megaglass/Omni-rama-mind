# Paquete B — ficha de registro (10 hallazgos de frontend, aprobado por el usuario el 14-dic-2026)

Columna derecha, cabecera, tarjetas de asociación, barra de etapas y acciones de la ficha de los 4 módulos
(`src/record.js`, `src/layout-defaults.js`, `src/app.css`), con el estilo propio de Omni (DESIGN.md). Un solo commit;
prueba nueva `tests/paquete-b-ficha.spec.js` (6 pruebas × 1440 / 1280, 12/12 en verde, sin errores en consola) y las
pruebas de ficha existentes adaptadas (`frontend-contactos / empresas / negocios / tickets / tareas`).

Fichas medidas: contacto 1 (Ana Ruiz), empresa 1 (Cristales Norte), negocio 1 y ticket 1 («Cristal roto en entrega»,
pipeline «Cotizaciones Proyectos» de 7 estados). Capturas `antes-light-{1440,1280}-*` y `despues-{light,dark}-{1440,1280}-*`
(tema oscuro solo a 1440); medidas en `/tmp/pb-w/medidas/{antes,despues}/*.json` durante la ronda (resumidas abajo).

## Hallazgo por hallazgo

| # | Hallazgo | Antes (medido) | Después (medido) | Capturas |
|---|---|---|---|---|
| 1 | `gap-ui-ficha-resumen-derecho-roto` | `#ai-right` vacío (0 caracteres), badge degradado «Datos del registro» encimado al título (solapaba) | tarjeta con la forma de su hermana central: título «Resumen de registros» entero, «Datos del registro» en `.muted` en `.card__tools`, cuerpo con el mismo resumen (1 783 caracteres; `renderRight()` llama a `renderAi()` tras pintar la columna); `.ai-badge--corner` eliminado del CSS | `*-contacto-resumen` |
| 2 | `gap-ui-assoc-enlaces-muertos` | todos los valores `<a href="#">` (dominio, teléfono, importe…); el nombre del lead `<a href="#">` | dominio → `https://cristalesnorte.com` en pestaña nueva, teléfono → `tel:+34974542329`, correo → `mailto:`; importes, fechas y etapas en texto plano `.assoc-card__val`; ningún `href="#"` en la columna derecha; el nombre del lead es `<span>` | `*-contacto-asociacion`, `*-empresa-asociacion`, `*-contacto-lead` |
| 3 | `gap-ui-playbooks-guias-falsas` | tarjeta preinstalada con 3 guías inventadas y 3 botones «Abrir» (toast) | fuera del diseño predeterminado (columna derecha: summary, lead, asociaciones, adjuntos, secuencias); sigue en el catálogo del editor (menú «+») con descripción honesta y, si una vista la conserva, muestra «No hay guías creadas todavía» sin «Abrir» | `antes-*-contacto-guias` (después no existe) |
| 4 | `gap-ui-record-email-rompe-dominio` | `.record__mail a` con `overflow-wrap: anywhere` (se partía a media palabra al faltar espacio) | una línea (`white-space: nowrap`, `text-overflow: ellipsis`, `overflow-wrap: normal`), `title` con el valor completo; `.record__sub` envuelve por palabras | `*-contacto-cabecera`, `*-empresa-cabecera` |
| 5 | `gap-ui-stages-bar-corta-etapas` | negocio: 837px en 550 (2 de 5 etapas completas a la vista); ticket: 1 097px en 550 (3 de 7), scroll invisible | negocio 5 / 5 y ticket 7 / 7 etapas completas a la vista, sin desplazamiento (550 = 550 a 1440; 726 = 726 a 1280): los pasos se reparten la fila y pasan a una segunda fila; ninguna etiqueta cortada; `title` con el nombre completo (tickets «Estado · Estado abierto / cerrado»); pulsar una etapa sigue cambiándola | `*-negocio-etapas`, `*-ticket-estados` |
| 6 | `gap-ui-rename-prompt-nativo` | `window.prompt('Nuevo nombre')` | formulario en línea en el H1: Nombre + Apellidos (contactos) o un campo, Guardar / Cancelar de 32px, Enter guarda («Guardado», historial), Escape / Cancelar restauran, vacío avisa y no guarda | `despues-*-contacto-renombrar` |
| 7 | `gap-ui-ficha-acerca-de-este-objeto` | «Acerca de este objeto» (contactos, negocios, tickets) e «Información clave» (empresas) | «Acerca de este contacto», «Acerca de esta empresa», «Acerca de este negocio», «Acerca de este ticket» (y «esta tarea»); también en el catálogo del editor de diseño; los dos títulos antiguos guardados cuentan como «sin título propio» | todas las capturas de ficha |
| 8 | `gap-ui-ficha-lead-pipeline-ingles` | «(Lead pipeline)» junto al selector de etapa | eliminado (un solo pipeline de leads); el selector sigue guardando (`lead_stage` persiste tras recargar) | `*-contacto-lead` |
| 9 | `gap-ui-assoc-correo-rompe-dominio` | `.assoc-card__row > a` con `overflow-wrap: anywhere` | correos / teléfonos / dominios como `a.cell-link` (`.cell-link__text` en una línea con puntos suspensivos; «carmen.ruiz@cristalesnorte.co…») con el valor completo en el tooltip (`data-full`) y en «copiar»; el resto de valores envuelve | `*-empresa-asociacion` |
| 10 | `gap-ui-linkedin-envio-simulado` | «Interactuar en LinkedIn» › «Ver perfil», «Enviar solicitud de conexión», «Enviar InMail» (solo una nota en la cronología) | «Ver perfil de LinkedIn» (abre la búsqueda de LinkedIn en pestaña nueva), sin submenú ni envíos simulados; «Registrar actividad › Mensaje de LinkedIn» sigue para el registro manual | `*-contacto-mas-linkedin` |

## Lo demás

- Patrones documentados en DESIGN.md §2: «Renombrar en línea», «Barra de etapas / estados de la ficha», «Valores de la
  tarjeta de asociación» y «Cabecera de la ficha: correo / dominio / teléfono».
- La tarjeta «Guías prácticas» no se retiró del catálogo (se ofrece, no preinstalada) para no romper las vistas guardadas
  que la incluyen ni los smokes de disposición (`scripts/smoke-record-layout-drop.mjs`, `smoke-record-sequences-layout.mjs`).
- Bases visuales de `pantallas.spec.js` que cambian por diseño: `contactos-ficha`, `empresas-ficha`, `negocios-ficha`,
  `tickets-ficha` (1440 y 1280): resumen con contenido, sin badge, sin «Guías prácticas», título «Acerca de…», barra de
  etapas en dos filas. No se regeneró ninguna (prohibido por cuenta propia).
- Suite completa en servidor fresco (puerto 4465): **374 / 392** (la prueba nueva añade 12). Las 18 rojas son bases
  visuales de `pantallas.spec.js`: por diseño de esta ronda `contactos-ficha`, `empresas-ficha`, `negocios-ficha`,
  `tickets-ficha` y `tareas-ficha` (1440 y 1280: resumen derecho con contenido y sin badge, sin «Guías prácticas», títulos
  «Acerca de este…», enlaces reales, etapas en dos filas) y `diseno-de-registro` (1440 y 1280: solo la etiqueta «Acerca
  de este contacto» del catálogo); pendientes de la ronda anterior (Paquete A, ya documentadas) `datos` y
  `datos-importar` (1440 y 1280); deriva de renderizado de fuentes `tickets-lista` 1280 (base regenerada en 3381131) y
  `configuracion` 1280 (585 px de bordes de letras; **repetida sola en un segundo servidor fresco pasa**, 4 / 4: deriva
  transitoria de la corrida larga, no de este cambio). Ninguna base se regeneró (prohibido por cuenta propia). Todas las
  pruebas funcionales (botones y enlaces de cada pantalla, sin errores en consola) en verde.
