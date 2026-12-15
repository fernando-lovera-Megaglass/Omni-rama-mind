# user-datahub-amplio — Integración de datos más amplia y píldoras uniformes

**Pedido del usuario (15-dic-2026, captura anotada; continúa el Paquete A, commit 0ebba27).** Página Gestión de datos ›
Integración de datos (`src/integration.js`, `.dint__*` en `src/app.css`), con el estilo de Omni (DESIGN.md §2, fila
«Página de Integración de datos»).

## 1) Contenedor fluido

| | Antes (medido) | Después (medido) |
|---|---|---|
| Cuerpo `.dint__body` | `max-width: 1000px` centrado (a 1440 el contenido medía 1000 de 1368 disponibles; a 1280, 1000 de 1208), relleno 32 / 24 | sin ancho máximo: 1368 a 1440 y 1208 a 1280 (= el `main`), relleno `--sp-24` arriba y `--sp-32` a los lados, el mismo margen lateral que `.content` de las listas |
| Tarjetas | 4 × 226px, separación 16, relleno 16 / 20 / 24 | 4 × 308px (1440) y 4 × 268px (1280), separación `--sp-24`, relleno `--sp-24` / `--sp-20`, texto con `--sp-24` hasta el pie |
| Aviso «Importar empresas…» | 952px | a todo el ancho del contenido (1304 / 1144) |
| Monitor | 952px (tabla de 1 572 desplazándose) | a todo el ancho del contenido (1304 / 1144) |

## 2) Píldoras uniformes

| Botón | Antes | Después |
|---|---|---|
| Importar datos | `.btn--ghost.btn--pillx` 151 × 38 (variante propia de 36px) | `.btn--primary.btn--pillx` 151 × 40 — el único primario |
| Conectar una aplicación | 184 × 58, **dos líneas** | `.btn.btn--pill` 206 × 40, una línea |
| Transferir datos | 154 × 38 | `.btn.btn--pill` 146 × 40 |
| Aumentar de nivel a Data Hub 🔒 | 184 × 58, **dos líneas** | «Conocer Data Hub 🔒» `.btn.btn--pill` 183 × 40, una línea (abre el mismo modal informativo; también en la pestaña Data Studio) |
| «Importar datos» del estado vacío del monitor | `.btn--primary` 40px (sin píldora; la regla del monitor lo dejaba en 36 con texto oscuro) | la misma píldora primaria 40px (`emptyStateHtml` con `cls`) |

Los cuatro botones tienen la misma altura (40), `white-space: nowrap`, el mismo desplazamiento desde el borde de su
tarjeta y el mismo borde inferior (521 a 1440, 541 a 1280): el texto de la tarjeta estira y la cuadrícula iguala las
alturas. Medido a 1440 y 1280, tema claro y oscuro.

## Capturas

`antes-light-{1440,1280}-pagina.png`, `antes-light-{1440,1280}-aviso.png` (con `?from=companies`),
`despues-{light,dark}-{1440,1280}-pagina.png`, `despues-{light,dark}-{1440,1280}-aviso.png` (oscuro solo a 1440).

## Pruebas

- `tests/paquete-a-importacion.spec.js`: prueba nueva «Integración de datos amplia y píldoras uniformes» (contenedor
  flush con el `main`, relleno 32, aviso / tarjetas / monitor a todo el ancho, 4 tarjetas iguales en una fila, píldoras
  de 40px en una línea dentro de la tarjeta, primario solo el principal, pie alineado, botón del estado vacío, el modal
  de Data Hub sigue abriéndose); las 7 pruebas del Paquete A siguen en verde (16/16 a 1440 y 1280).
- Suite completa en servidor fresco (puerto 4465): **368 / 406**. 37 rojas son exactamente las bases visuales ya
  documentadas en los paquetes A, B y C (la de `datos` ya estaba roja por el Paquete A; ahora además cambia por este
  ajuste) y la restante, `segmentos` 1440 (673 px de bordes de letras), **pasa sola en un segundo servidor fresco**:
  deriva transitoria de la corrida larga (31 min), no de este cambio. Ninguna base se regeneró (prohibido por cuenta
  propia). Todas las pruebas funcionales en verde.
