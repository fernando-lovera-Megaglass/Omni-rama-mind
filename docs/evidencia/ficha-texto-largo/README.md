# Ficha: texto largo sin espacios se salía de la columna «Acerca de»

**Pedido (23-dic-2026):** en el ticket 1816 la Descripción (con un enlace de Google Maps) se encimaba sobre la
columna central.

**Causa:** los valores de texto simple iban sueltos dentro de `dd.props__value` (fila flexible valor + lápiz); la regla
existente `.props__value > *` (que parte palabras largas) solo alcanza elementos, no texto suelto.

**Cambio:** `src/record.js` envuelve en `<span>` los valores que llegan como texto simple (los que ya son un elemento
—propietario, enlaces, etiquetas— quedan igual). Sin CSS nuevo: se usa la regla que ya existía.

**Verificación** (réplica local con datos reales; contacto 64805, empresa 15660, negocio 101, ticket 1816; 1440 y 1280):
- Antes: ticket 1816 → «Descripción» desborda 65 px (1440) / 105 px (1280); el lápiz quedaba fuera de la tarjeta.
- Después: 0 desbordes en las 4 fichas, lápiz alineado a la derecha (0 px) en todas, 0 errores en consola.
- Alturas de todas las filas idénticas antes/después salvo «Descripción» del ticket (100 → 120 px, por el ajuste de línea).
- Playwright (modo demo): paquete-b-ficha, ficha-440, editor-propiedades, propietario-celda-inline → 14 passed.
- Capturas base: no comparables en Windows (son de macOS).
