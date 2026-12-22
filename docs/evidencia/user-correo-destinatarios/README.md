# user-correo-destinatarios — buscador de destinatarios con píldoras en «Para», CC y Cco del compositor

**Pedido del usuario (22-dic-2026, comparado con una captura real de HubSpot).** Al escribir un correo desde la ficha
de un contacto, «Para» debe venir prellenado con el contacto y, al teclear, abrir un buscador con sugerencias de
contactos de toda la base (nombre + correo); al elegir, píldora; varios destinatarios; cualquiera se puede quitar
(incluido el primero); lo mismo en CC y Cco.

## Qué cambia

| Pieza | Antes | Después |
|---|---|---|
| `src/recipient-autocomplete.js` (nuevo) | — | El buscador: al teclear en el campo lista hasta 8 contactos de `allContacts()` cuyo nombre o correo contiene el texto (sin acentos ni mayúsculas), sin los correos ya elegidos; cada sugerencia con el nombre en primer plano (`strong`, `--c-link`) y el correo debajo (`span`, `--fs-xs` `--c-muted`). Misma lista flotante que fragmentos y menciones (`.snipac`, `position: fixed`, anclada 2px bajo el campo y siguiéndolo con `src/fixed-anchor.js`). Enter / clic / Tab eligen → píldora `{ name, email }`; un texto que no coincide con nadie pero es un correo se ofrece como «Usar «…» como correo» (Enter o coma lo añaden como píldora libre, como antes); sin coincidencias, «Sin resultados para '…'». ↑ ↓ mueven, Escape cierra, Backspace con el campo vacío quita la última píldora |
| `src/compose.js` — «Para» | píldoras + `<input type="email">` libre sin búsqueda (Enter / coma añadían el texto tal cual) | la misma fila de píldoras (`recipientsRow('to')`), ahora con el buscador; el contacto de la ficha sigue prellenado como primera píldora (nombre visible, «Se enviará a: correo» en el tooltip) y se quita con su × como cualquier otra |
| `src/compose.js` — CC y Cco | inputs de texto plano (`#cmp-cc`, `#cmp-bcc`) con cadenas separadas por comas | las mismas píldoras con buscador (`recipientsRow('cc' / 'bcc')`); `ctx.cc` / `ctx.bcc` son listas `{ name, email }`; un borrador antiguo con texto se convierte en píldoras (`toList`) |
| Envío, programación, Gmail | `splitAddresses(ctx.cc)` | `emailsOf(lista)`: al enviar por Gmail (`sendViaGmail`) y al programar (`scheduleEmail`) salen listas de correos para Para / CC / Cco; la cronología sigue mostrando los nombres |
| `src/app.css` | — | `.snipac__empty` (la nota) y `.recip-ac__free` (la opción de correo libre) sobre los estilos existentes de `.snipac` |
| `DESIGN.md` §2 | — | fila nueva «Buscador de destinatarios con píldoras» (estructura, tokens, teclado) |
| `scripts/smoke-compose.mjs` | asertaba `#cmp-cc.value` | aserta las píldoras de CC / Cco restauradas del borrador |

Funciona igual en modo demo (contactos de demostración) y con la base real: el buscador lee `allContacts()`.

## Cómo probarlo en el demo (puerto 4174)

1. `npm run dev` en `app/` y abrir `http://localhost:4174/contacts/record/?id=1` (Ana Ruiz).
2. Pulsar «Correo» en la tarjeta del contacto: «Para» trae a Ana Ruiz como píldora (al pasar el ratón, «Se enviará a:
   ana.ruiz@…»).
3. Teclear «ru» en el campo: se abre la lista con contactos (Carmen Ruiz, Paula Ruiz, Irene Ruiz…) con su correo; ↓ y
   Enter añaden una píldora; teclear «nuevo@ejemplo.com» ofrece «Usar «nuevo@ejemplo.com» como correo»; «zzzz» muestra
   «Sin resultados para 'zzzz'»; Backspace con el campo vacío quita la última píldora; × quita cualquiera.
4. «CC» y «Cco» abren las mismas filas con buscador; «Enviar» (cuenta simulada) registra el correo en la cronología
   con los nombres.

## Capturas (`light-{1440,1280}-*.png`, `dark-1440-*.png`)

`compositor-prellenado` (Ana Ruiz como píldora), `para-buscador-abierto` (teclear «ru»: sugerencias con nombre y
correo), `para-correo-libre` («Usar «nuevo@ejemplo.com» como correo»), `cc-buscador-abierto` (CC con «serrano») y
`pildoras-para-y-cc` (varias píldoras en Para y una en CC).

## Pruebas

- `tests/correo-destinatarios.spec.js` (nuevo; 1440 y 1280, 4/4): prellenado con nombre y tooltip con el correo; el
  buscador flotante (`fixed`, anclado bajo el campo) con 2–8 sugerencias de nombre + correo y sin la ya elegida; ↓ +
  Enter y clic crean píldoras; «Sin resultados» y el correo libre con Enter; Escape cierra solo el buscador; Backspace
  con el campo vacío quita la última; la primera píldora también se quita; CC con buscador y Cco con correo libre por
  coma; un correo ya en «Para» no se sugiere en CC; enviar registra el correo en la cronología.
- Smokes del compositor: `smoke-gmail`, `smoke-templates`, `smoke-snippets`, `smoke-cotizaciones-easyglass` OK;
  `smoke-compose` y `smoke-send-later` fallan igual sin estos cambios (buscan `.timeline__item` /
  acciones de la cronología que cambiaron en otra ronda), no son de esta ronda; `smoke-compose` se adaptó en lo que
  toca a CC / Cco y llega hasta ese punto previo.
- `npm run build` en verde.
- `npx playwright test tests/pantallas.spec.js` + `tests/contactos.spec.js` en servidor fresco (puerto 4465): **118 en
  verde / 2 en rojo**, los dos de `contactos-lista` (1440 y 1280), rojos desde antes de esta ronda (base desfasada
  por la fusión c38845d). **Ninguna base visual cambia**: el compositor se abre a petición y no aparece en las bases.
  No se regeneró ninguna base.
