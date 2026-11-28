# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: pantallas.spec.js >> Pantalla: negocios-ficha >> visual
- Location: tests/pantallas.spec.js:141:5

# Error details

```
Error: expect(page).toHaveScreenshot(expected) failed

  644 pixels (ratio 0.01 of all image pixels) are different.

  Snapshot: negocios-ficha.png

Call log:
  - Expect "toHaveScreenshot(negocios-ficha.png)" with timeout 5000ms
    - verifying given screenshot expectation
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - 644 pixels (ratio 0.01 of all image pixels) are different.
  - waiting 100ms before taking screenshot
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - captured a stable screenshot
  - 644 pixels (ratio 0.01 of all image pixels) are different.

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - complementary [ref=e2]:
    - link "Omni · Inicio" [ref=e3] [cursor=pointer]:
      - /url: ../../
    - navigation "Principal" [ref=e5]:
      - link "Marcadores" [ref=e6] [cursor=pointer]:
        - /url: "#"
      - link "Espacios" [ref=e11] [cursor=pointer]:
        - /url: ../../reports/
      - link "CRM 3 sin leer" [ref=e15] [cursor=pointer]:
        - /url: ../../contacts/
        - generic [ref=e17]: CRM
        - generic "3 sin leer" [ref=e18]: "3"
      - link "Marketing" [ref=e20] [cursor=pointer]:
        - /url: ../../marketing/email/
      - link "Contenido" [ref=e24] [cursor=pointer]:
        - /url: "#"
      - link "Comercio" [ref=e28] [cursor=pointer]:
        - /url: "#"
      - link "Ventas" [ref=e32] [cursor=pointer]:
        - /url: ../../deals/
      - link "Servicio" [ref=e36] [cursor=pointer]:
        - /url: ../../tickets/
      - link "Automatizaciones" [ref=e40] [cursor=pointer]:
        - /url: ../../automation/
      - link "Informes" [ref=e44] [cursor=pointer]:
        - /url: ../../reports/
      - link "Gestión de datos" [ref=e48] [cursor=pointer]:
        - /url: ../../data/
      - link "Biblioteca" [ref=e52] [cursor=pointer]:
        - /url: ../../templates/
    - navigation "Más" [ref=e55]:
      - link "Copilot" [ref=e57] [cursor=pointer]:
        - /url: "#"
      - link "Marketplace" [ref=e61] [cursor=pointer]:
        - /url: "#"
      - button "Expandir navegación" [ref=e64] [cursor=pointer]:
        - generic [aria-hidden] [ref=e65]: ›
  - generic [ref=e66]:
    - banner [ref=e67]:
      - combobox "Buscar en Omni" [ref=e69]
      - button "✦ Asistente de Omni" [ref=e71] [cursor=pointer]:
        - generic [ref=e72]: ✦
        - text: Asistente de Omni
      - generic [ref=e73]:
        - button "Mejorar" [ref=e74] [cursor=pointer]
        - button "Crear" [ref=e77] [cursor=pointer]
        - button "Llamadas" [ref=e79] [cursor=pointer]
        - button "Marketplace" [ref=e81] [cursor=pointer]
        - button "Notificaciones" [ref=e84] [cursor=pointer]:
          - generic [ref=e86]: "2"
        - button "Ayuda" [ref=e88] [cursor=pointer]
        - button "Cambiar tema" [ref=e90] [cursor=pointer]
        - link "Configuración" [ref=e92] [cursor=pointer]:
          - /url: ../../settings/
        - button "M Megaglass" [ref=e96] [cursor=pointer]:
          - generic [ref=e97]: M
          - generic [ref=e98]: Megaglass
    - main [ref=e100]:
      - generic [ref=e101]:
        - generic [ref=e102]:
          - generic [ref=e103]:
            - generic [aria-hidden] [ref=e104]: Información
            - button "Contraer columna izquierda" [expanded] [ref=e105] [cursor=pointer]:
              - generic [aria-hidden] [ref=e106]: ‹
          - generic [ref=e107]:
            - generic [ref=e108]:
              - generic [ref=e109]:
                - link "‹ Negocios" [ref=e110] [cursor=pointer]:
                  - /url: ../../deals/
                - button "Acciones" [ref=e112] [cursor=pointer]
              - generic [ref=e114]:
                - generic [ref=e115]: IV
                - generic [ref=e116]:
                  - heading [level=1] [ref=e117]:
                    - text: Instalación ventanas Cristales Norte
                    - button "Editar nombre" [ref=e118] [cursor=pointer]: ✎
                  - paragraph [ref=e119]: EUR 900 · Evalua
                  - paragraph
                  - paragraph
              - generic [ref=e120]:
                - button "Nota" [ref=e121] [cursor=pointer]
                - button "Correo" [ref=e126] [cursor=pointer]
                - button "Llamar" [ref=e131] [cursor=pointer]
                - button "Tarea" [ref=e135] [cursor=pointer]
                - button "Reunión" [ref=e140] [cursor=pointer]
                - button "Más" [ref=e146] [cursor=pointer]
            - generic [ref=e153]:
              - generic "Arrastrar para mover la tarjeta" [ref=e154]: ⋮⋮
              - generic [ref=e155]:
                - button "⌄ Acerca de este objeto" [ref=e156] [cursor=pointer]:
                  - generic [ref=e157]: ⌄
                  - generic [ref=e158]: Acerca de este objeto
                - generic [ref=e159]:
                  - button "Acciones" [ref=e161] [cursor=pointer]
                  - button "Personalizar la tarjeta" [ref=e163] [cursor=pointer]
              - generic [ref=e165]:
                - generic [ref=e166]:
                  - term [ref=e167]: Motivo del cierre perdido
                  - definition [ref=e168]:
                    - generic [ref=e169]: "--"
                    - button "Editar Motivo del cierre perdido" [ref=e170] [cursor=pointer]: ✎
                - generic [ref=e171]:
                  - term [ref=e172]: Motivo del cierre ganado
                  - definition [ref=e173]:
                    - generic [ref=e174]: "--"
                    - button "Editar Motivo del cierre ganado" [ref=e175] [cursor=pointer]: ✎
                - generic [ref=e176]:
                  - term [ref=e177]: Importe
                  - definition [ref=e178]:
                    - text: EUR 900
                    - button "Editar Importe" [ref=e179] [cursor=pointer]: ✎
                - generic [ref=e180]:
                  - term [ref=e181]: Moneda
                  - definition [ref=e182]:
                    - text: EUR · Euro
                    - button "Editar Moneda" [ref=e183] [cursor=pointer]: ✎
                - generic [ref=e184]:
                  - term [ref=e185]: Etapa del negocio
                  - definition [ref=e186]:
                    - text: Evalua
                    - button "Editar Etapa del negocio" [ref=e187] [cursor=pointer]: ✎
                - generic [ref=e188]:
                  - term [ref=e189]: Fecha de cierre
                  - definition [ref=e190]:
                    - text: 28 sep 2026
                    - button "Editar Fecha de cierre" [ref=e191] [cursor=pointer]: ✎
                - generic [ref=e192]:
                  - term [ref=e193]: Propietario del negocio
                  - definition [ref=e194]:
                    - generic [ref=e195]:
                      - generic [aria-hidden] [ref=e196]: FL
                      - generic [ref=e197]: Fernando L.
                    - button "Editar Propietario del negocio" [ref=e198] [cursor=pointer]: ✎
                - generic [ref=e199]:
                  - term [ref=e200]: Empresa asociada
                  - definition [ref=e201]:
                    - text: Cristales Norte
                    - button "Editar Empresa asociada" [ref=e202] [cursor=pointer]: ✎
                - generic [ref=e203]:
                  - term [ref=e204]: Prioridad
                  - definition [ref=e205]:
                    - text: Baja
                    - button "Editar Prioridad" [ref=e206] [cursor=pointer]: ✎
                - generic [ref=e207]:
                  - term [ref=e208]: Tipo de negocio
                  - definition [ref=e209]:
                    - text: Nuevo negocio
                    - button "Editar Tipo de negocio" [ref=e210] [cursor=pointer]: ✎
                - generic [ref=e211]:
                  - term [ref=e212]: Importante
                  - definition [ref=e213]:
                    - text: "false"
                    - button "Editar Importante" [ref=e214] [cursor=pointer]: ✎
                - generic [ref=e215]:
                  - term [ref=e216]: Pipeline
                  - definition [ref=e217]: FUERZA DE VENTAS
                - generic [ref=e218]:
                  - term [ref=e219]: Fecha de creación
                  - definition [ref=e220]: 7 nov 2026
                - generic [ref=e221]:
                  - term [ref=e222]: Fecha de la próxima actividad
                  - definition [ref=e223]:
                    - generic [ref=e224]: "--"
              - paragraph [ref=e225]:
                - button "Ver todas las propiedades" [ref=e226] [cursor=pointer]
                - button "Personalizar" [ref=e227] [cursor=pointer]
        - generic [ref=e228]:
          - tablist [ref=e229]:
            - tab "Información destacada" [ref=e230] [cursor=pointer]
            - tab "Descripción" [ref=e231] [cursor=pointer]
            - tab "Actividades" [ref=e232] [cursor=pointer]
            - tab "Información avanzada" [ref=e233] [cursor=pointer]
            - button "⚙ Personalizar" [ref=e234] [cursor=pointer]
          - generic [ref=e235]:
            - generic [ref=e236]:
              - generic [ref=e237]:
                - button "OFERTA A+W" [ref=e238] [cursor=pointer]
                - button "Proyecto en Cotización por parte del cliente" [ref=e239] [cursor=pointer]
                - button "Proyecto Ganado por el cliente" [ref=e240] [cursor=pointer]
                - button "Evalua" [ref=e241] [cursor=pointer]
                - button "Ganado" [ref=e242] [cursor=pointer]
              - generic [ref=e243]:
                - button "Marcar como ganado" [ref=e244] [cursor=pointer]
                - button "Marcar como perdido" [ref=e245] [cursor=pointer]
            - generic [ref=e246]:
              - heading "Vista general" [level=2] [ref=e247]
              - generic [ref=e248]:
                - generic "Arrastrar para mover la tarjeta" [ref=e249]: ⋮⋮
                - generic [ref=e250]:
                  - heading "Resumen de negocios" [level=3] [ref=e251]
                  - generic [ref=e252]:
                    - generic [ref=e253]: Datos del registro
                    - button "Configurar" [ref=e254] [cursor=pointer]: ⚙
                - generic [ref=e255]:
                  - generic [ref=e256]:
                    - text: Generado 22 de noviembre de 2026 09:00
                    - button "Regenerar" [ref=e257] [cursor=pointer]: ↻
                  - paragraph [ref=e258]: "Registro: Instalación ventanas Cristales Norte."
                  - paragraph [ref=e259]: "Fecha de creación: 7 nov 2026."
                  - paragraph [ref=e260]: "Propietario: Fernando L.."
                  - paragraph [ref=e261]: Sin datos suficientes todavía
                  - generic [ref=e262]:
                    - generic [ref=e263]: Propiedades y cronología del registro
                    - button "Útil" [ref=e266] [cursor=pointer]
                    - button "No útil" [ref=e270] [cursor=pointer]
                    - button "Copiar" [ref=e275] [cursor=pointer]
                  - button "✦ Hacer una pregunta" [ref=e279] [cursor=pointer]
              - generic [ref=e280]:
                - generic "Arrastrar para mover la tarjeta" [ref=e281]: ⋮⋮
                - generic [ref=e282]:
                  - heading "Actividades recientes" [level=3] [ref=e283]
                  - generic [ref=e284]: Datos del registro
                - generic [ref=e286]:
                  - generic [ref=e287]: Cronología del registro
                  - paragraph [ref=e288]: Sin datos suficientes todavía
                - generic [ref=e289]:
                  - paragraph [ref=e292]: No hay actividad entrante en este registro.
                  - generic [ref=e293]:
                    - heading "Salientes" [level=4] [ref=e294]
                    - list
                - generic [ref=e295]:
                  - button "Útil" [ref=e296] [cursor=pointer]
                  - button "No útil" [ref=e300] [cursor=pointer]
              - heading "Salud" [level=2] [ref=e305]
              - generic [ref=e306]:
                - generic "Arrastrar para mover la tarjeta" [ref=e307]: ⋮⋮
                - heading "Sentimiento" [level=3] [ref=e309]
                - paragraph [ref=e310]: Sin datos suficientes todavía
              - generic [ref=e311]:
                - generic "Arrastrar para mover la tarjeta" [ref=e312]: ⋮⋮
                - heading "Desafíos" [level=3] [ref=e314]
                - paragraph [ref=e315]: Sin datos suficientes todavía
              - generic [ref=e316]:
                - generic "Arrastrar para mover la tarjeta" [ref=e317]: ⋮⋮
                - heading "Comentarios positivos" [level=3] [ref=e319]
                - paragraph [ref=e320]: Sin datos suficientes todavía
              - heading "Calidad de los datos" [level=2] [ref=e321]
              - generic [ref=e322]:
                - generic "Arrastrar para mover la tarjeta" [ref=e323]: ⋮⋮
                - heading "Datos faltantes" [level=3] [ref=e324]
                - paragraph [ref=e325]:
                  - text: Faltan
                  - strong [ref=e326]: "2"
                  - text: "datos en este registro:"
                - list [ref=e327]:
                  - listitem [ref=e328]:
                    - button "Motivo del cierre perdido +" [ref=e329] [cursor=pointer]
                  - listitem [ref=e330]:
                    - button "Motivo del cierre ganado +" [ref=e331] [cursor=pointer]
              - generic [ref=e332]:
                - generic "Arrastrar para mover la tarjeta" [ref=e333]: ⋮⋮
                - heading "Registros duplicados" [level=3] [ref=e334]
                - paragraph [ref=e335]:
                  - text: Se han encontrado
                  - strong [ref=e336]: "4"
                  - text: "posibles duplicados:"
                - list [ref=e337]:
                  - listitem [ref=e338]:
                    - link "Instalación ventanas Cristales Norte" [ref=e339] [cursor=pointer]:
                      - /url: ./?id=37
                    - button "Fusionar" [ref=e340] [cursor=pointer]
                  - listitem [ref=e341]:
                    - link "Instalación ventanas Cristales Norte" [ref=e342] [cursor=pointer]:
                      - /url: ./?id=73
                    - button "Fusionar" [ref=e343] [cursor=pointer]
                  - listitem [ref=e344]:
                    - link "Instalación ventanas Cristales Norte" [ref=e345] [cursor=pointer]:
                      - /url: ./?id=109
                    - button "Fusionar" [ref=e346] [cursor=pointer]
                  - listitem [ref=e347]:
                    - link "Instalación ventanas Cristales Norte" [ref=e348] [cursor=pointer]:
                      - /url: ./?id=145
                    - button "Fusionar" [ref=e349] [cursor=pointer]
        - generic [ref=e350]:
          - generic [ref=e351]:
            - button "Contraer columna derecha" [expanded] [ref=e352] [cursor=pointer]:
              - generic [aria-hidden] [ref=e353]: ›
            - generic [aria-hidden] [ref=e354]: Asociaciones
          - generic [ref=e355]:
            - generic [ref=e356]:
              - generic "Arrastrar para mover la tarjeta" [ref=e357]: ⋮⋮
              - button "⌄ Resumen de registros" [ref=e358] [cursor=pointer]:
                - generic [ref=e359]: ⌄
                - text: Resumen de registros
              - generic [ref=e360]: Datos del registro
            - generic [ref=e362]:
              - generic "Arrastrar para mover la tarjeta" [ref=e363]: ⋮⋮
              - generic [ref=e364]:
                - button "⌄ Contactos (1)" [ref=e365] [cursor=pointer]:
                  - generic [ref=e366]: ⌄
                  - text: Contactos (1)
                - generic [ref=e367]:
                  - button "+ Agregar" [ref=e368] [cursor=pointer]
                  - button "Editar tarjeta" [ref=e369] [cursor=pointer]
              - generic [ref=e371]:
                - generic [ref=e372]:
                  - button "Buscar" [ref=e373] [cursor=pointer]
                  - generic [ref=e375]:
                    - button "⚟ Filtros" [ref=e377] [cursor=pointer]
                    - button "↓ Ordenar" [ref=e379] [cursor=pointer]
                - generic [ref=e380]:
                  - generic [ref=e381]:
                    - generic [ref=e382]: AR
                    - link [ref=e383] [cursor=pointer]:
                      - /url: ../../contacts/record/?id=1
                      - strong [ref=e384]: Ana Ruiz
                    - button "Desasociar Ana Ruiz" [ref=e385] [cursor=pointer]: Desasociar
                  - generic [ref=e386]:
                    - generic [ref=e387]: "Correo:"
                    - link "ana.ruiz@cristalesnorte.com" [ref=e388] [cursor=pointer]:
                      - /url: "#"
                    - button "Copiar" [ref=e389] [cursor=pointer]: ⧉
                  - generic [ref=e390]:
                    - generic [ref=e391]: "Número de teléfono:"
                    - link "+57 1 321 4008" [ref=e392] [cursor=pointer]:
                      - /url: "#"
                    - button "Copiar" [ref=e393] [cursor=pointer]: ⧉
                  - generic [ref=e394]: Principal
                - link "Ver todos los elementos asociados del tipo Contactos ↗" [ref=e395] [cursor=pointer]:
                  - /url: ../../contacts/?assoc=deals:1
            - generic [ref=e396]:
              - generic "Arrastrar para mover la tarjeta" [ref=e397]: ⋮⋮
              - generic [ref=e398]:
                - button "⌄ Empresas (1)" [ref=e399] [cursor=pointer]:
                  - generic [ref=e400]: ⌄
                  - text: Empresas (1)
                - generic [ref=e401]:
                  - button "+ Agregar" [ref=e402] [cursor=pointer]
                  - button "Editar tarjeta" [ref=e403] [cursor=pointer]
              - generic [ref=e405]:
                - generic [ref=e406]:
                  - button "Buscar" [ref=e407] [cursor=pointer]
                  - generic [ref=e409]:
                    - button "⚟ Filtros" [ref=e411] [cursor=pointer]
                    - button "↓ Ordenar" [ref=e413] [cursor=pointer]
                - generic [ref=e414]:
                  - generic [ref=e415]:
                    - generic [aria-hidden] [ref=e416]: CN
                    - link [ref=e417] [cursor=pointer]:
                      - /url: ../../companies/record/?id=1
                      - strong [ref=e418]: Cristales Norte
                    - button "Desasociar Cristales Norte" [ref=e419] [cursor=pointer]: Desasociar
                  - generic [ref=e420]:
                    - generic [ref=e421]: "Nombre de dominio de la empresa:"
                    - link "cristalesnorte.com" [ref=e422] [cursor=pointer]:
                      - /url: "#"
                    - button "Copiar" [ref=e423] [cursor=pointer]: ⧉
                  - generic [ref=e424]:
                    - generic [ref=e425]: "Número de teléfono:"
                    - link "+34 974 542 329" [ref=e426] [cursor=pointer]:
                      - /url: "#"
                    - button "Copiar" [ref=e427] [cursor=pointer]: ⧉
                  - generic [ref=e428]: Principal
                - link "Ver todos los elementos asociados del tipo Empresas ↗" [ref=e429] [cursor=pointer]:
                  - /url: ../../companies/?assoc=deals:1
            - generic [ref=e430]:
              - generic "Arrastrar para mover la tarjeta" [ref=e431]: ⋮⋮
              - generic [ref=e432]:
                - button "⌄ Tickets (0)" [ref=e433] [cursor=pointer]:
                  - generic [ref=e434]: ⌄
                  - text: Tickets (0)
                - generic [ref=e435]:
                  - button "+ Agregar" [ref=e436] [cursor=pointer]
                  - button "Editar tarjeta" [ref=e437] [cursor=pointer]
              - paragraph [ref=e442]: Haz seguimiento de las solicitudes de asistencia asociadas con este registro.
            - generic [ref=e443]:
              - generic "Arrastrar para mover la tarjeta" [ref=e444]: ⋮⋮
              - generic [ref=e445]:
                - button "⌄ Tareas (0)" [ref=e446] [cursor=pointer]:
                  - generic [ref=e447]: ⌄
                  - text: Tareas (0)
                - generic [ref=e448]:
                  - button "+ Agregar" [ref=e449] [cursor=pointer]
                  - button "Editar tarjeta" [ref=e450] [cursor=pointer]
              - paragraph [ref=e455]: Ve las tareas pendientes asociadas con este registro.
            - generic [ref=e456]:
              - generic "Arrastrar para mover la tarjeta" [ref=e457]: ⋮⋮
              - generic [ref=e458]:
                - button "⌄ Elementos de pedido (0)" [ref=e459] [cursor=pointer]:
                  - generic [ref=e460]: ⌄
                  - text: Elementos de pedido (0)
                - button "+ Agregar elemento de pedido" [ref=e461] [cursor=pointer]
              - paragraph [ref=e463]: Este negocio no tiene elementos de pedido. Agrega el primero con «+ Agregar elemento de pedido».
            - generic [ref=e464]:
              - generic "Arrastrar para mover la tarjeta" [ref=e465]: ⋮⋮
              - button "⌄ Archivos adjuntos (0)" [ref=e467] [cursor=pointer]:
                - generic [ref=e468]: ⌄
                - text: Archivos adjuntos (0)
              - paragraph [ref=e469]: Inicia sesión para subir archivos a este registro.
            - generic [ref=e470]:
              - generic "Arrastrar para mover la tarjeta" [ref=e471]: ⋮⋮
              - button "⌄ Guías prácticas" [ref=e472] [cursor=pointer]:
                - generic [ref=e473]: ⌄
                - text: Guías prácticas
              - list [ref=e474]:
                - listitem [ref=e475]:
                  - generic [ref=e476]: 📘
                  - generic [ref=e477]: Llamada de descubrimiento
                  - button "Abrir" [ref=e478] [cursor=pointer]
                - listitem [ref=e479]:
                  - generic [ref=e480]: 📘
                  - generic [ref=e481]: Presentación de cotización
                  - button "Abrir" [ref=e482] [cursor=pointer]
                - listitem [ref=e483]:
                  - generic [ref=e484]: 📘
                  - generic [ref=e485]: Gestión de objeciones de precio
                  - button "Abrir" [ref=e486] [cursor=pointer]
```

# Test source

```ts
  43  |   { id: 'bandeja', url: '/inbox/', ready: 'h1:visible' },
  44  |   { id: 'llamadas', url: '/calls/', ready: 'h1:visible' },
  45  |   { id: 'marketing-preferencias', url: '/marketing/preferences/', ready: 'h1:visible' },
  46  |   { id: 'marketing-correo', url: '/marketing/email/', ready: '.table:visible' },
  47  |   { id: 'plantillas', url: '/templates/', ready: '.table:visible' },
  48  |   { id: 'fragmentos', url: '/snippets/', ready: '.table:visible' },
  49  |   { id: 'secuencias', url: '/sequences/', ready: 'h1:visible' },
  50  |   { id: 'secuencia-crear', url: '/sequences/create/', ready: 'h1:visible' },
  51  |   { id: 'workflows', url: '/automation/', ready: '.table:visible' },
  52  |   { id: 'workflow-editor', url: '/automation/editor/?id=d9000000-0000-4000-8000-000000000003', ready: 'main:visible' },
  53  |   { id: 'workflow-crear', url: '/automation/create/', ready: 'h1:visible' },
  54  | ];
  55  | 
  56  | // Un enlace «#» sin manejador solo añade «#» a la URL: eso no cuenta como respuesta.
  57  | const sinHash = (u) => u.split('#')[0];
  58  | 
  59  | // Botones que se omiten en el barrido porque destruyen o abandonan el estado de la pantalla
  60  | // (se verifican a mano en las tareas que los tocan).
  61  | const SKIP_TEXT = /^(eliminar|borrar|descartar|quitar|cerrar sesión|salir|restablecer)$/i;
  62  | const MAX_ITEMS = 40;
  63  | 
  64  | const open = async (page, route) => {
  65  |   await page.goto(route.url);
  66  |   await page.locator(route.ready).first().waitFor({ state: 'visible', timeout: 15000 });
  67  |   await page.evaluate(() => document.fonts.ready);
  68  |   await page.waitForTimeout(400);
  69  | };
  70  | 
  71  | // Reabre la pantalla limpia: los clics del barrido dejan preferencias en localStorage (modo panel,
  72  | // menú plegado, filtros ocultos…) que esconderían los controles siguientes.
  73  | const reopen = async (page, route) => {
  74  |   await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} }).catch(() => {});
  75  |   // Pasar por about:blank fuerza una carga real (ir a la misma URL con «#» no recarga la página).
  76  |   await page.goto('about:blank');
  77  |   await open(page, route);
  78  | };
  79  | 
  80  | // Contador de mutaciones del DOM: un control «hace algo» si tras el clic hubo mutaciones,
  81  | // cambió la URL, hubo descarga, ventana nueva o diálogo nativo.
  82  | const armObserver = (page) => page.evaluate(() => {
  83  |   if (window.__sweep) { window.__sweep.n = 0; return; }
  84  |   window.__sweep = { n: 0 };
  85  |   new MutationObserver((list) => { window.__sweep.n += list.length; }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  86  |   // Desplazar una pista o la página también es una respuesta (flechas ‹ › de métricas y kanban).
  87  |   document.addEventListener('scroll', () => { window.__sweep.n += 1; }, true);
  88  | });
  89  | 
  90  | const collect = (page) => page.evaluate(({ SKIP }) => {
  91  |   const skip = new RegExp(SKIP, 'i');
  92  |   const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  93  |   const txt = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
  94  |   const main = document.querySelector('main') || document.body;
  95  |   const sig = (el) => ({ tag: el.tagName.toLowerCase(), text: txt(el).slice(0, 60), cls: el.className && typeof el.className === 'string' ? el.className : '', aria: el.getAttribute('aria-label') || '' });
  96  |   const key = (s) => `${s.tag}|${s.text}|${s.cls}|${s.aria}`;
  97  |   const seen = {};
  98  |   const out = [];
  99  |   const add = (el, kind) => {
  100 |     const s = sig(el); const k = key(s); const nth = seen[k] || 0; seen[k] = nth + 1;
  101 |     out.push({ ...s, nth, kind, label: `${s.tag} "${s.text || s.aria || s.cls.split(' ')[0]}"` });
  102 |   };
  103 |   // Botones del contenido principal: visibles, habilitados, fuera de filas repetidas de tabla.
  104 |   for (const el of main.querySelectorAll('button, [role="button"]')) {
  105 |     if (!vis(el) || el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
  106 |     if (skip.test(txt(el))) continue;
  107 |     const row = el.closest('tbody tr'); if (row && row !== row.parentElement.querySelector('tr')) continue;
  108 |     add(el, 'button');
  109 |   }
  110 |   // Enlaces «muertos» según deadLinks(): sin href o con «#». Deben responder al clic.
  111 |   for (const el of document.querySelectorAll('a')) {
  112 |     if (!vis(el)) continue;
  113 |     const href = el.getAttribute('href');
  114 |     if (href && href !== '#') continue;
  115 |     add(el, 'link');
  116 |   }
  117 |   return out;
  118 | }, { SKIP: SKIP_TEXT.source });
  119 | 
  120 | const locate = (page, it) => page.evaluateHandle((it) => {
  121 |   const txt = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  122 |   const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  123 |   const all = [...document.querySelectorAll(it.tag)].filter((el) => vis(el) && txt(el) === it.text && (el.className || '') === it.cls && (el.getAttribute('aria-label') || '') === it.aria);
  124 |   return all[it.nth] || all[0] || null;
  125 | }, it);
  126 | 
  127 | const settle = async (page, route) => {
  128 |   // Cierra lo que el clic haya abierto para que el siguiente control quede alcanzable.
  129 |   await page.keyboard.press('Escape').catch(() => {});
  130 |   await page.evaluate(() => {
  131 |     const click = (sel) => document.querySelectorAll(sel).forEach((b) => b.click());
  132 |     click('.drawer.is-open [data-close], .drawer.is-open .drawer__close, .bmodal.is-open [data-bm="close"], .bmodal.is-open .bmodal__close, .soon.is-open #soon-ok, .slideover.is-open .slideover__close, #compose [data-cm="close"], .preview.is-open [data-pv="close"]');
  133 |     document.querySelectorAll('.menu.is-open').forEach((m) => m.classList.remove('is-open'));
  134 |   }).catch(() => {});
  135 |   await page.waitForTimeout(120);
  136 |   if (!page.url().endsWith(route.url) && !page.url().includes(route.url)) await reopen(page, route);
  137 | };
  138 | 
  139 | for (const route of PANTALLAS) {
  140 |   test.describe(`Pantalla: ${route.id}`, () => {
  141 |     test('visual', async ({ page }) => {
  142 |       await open(page, route);
> 143 |       await expect(page).toHaveScreenshot(`${route.id}.png`, { fullPage: false, animations: 'disabled', caret: 'hide' });
      |                          ^ Error: expect(page).toHaveScreenshot(expected) failed
  144 |     });
  145 | 
  146 |     test('funcional: botones y enlaces responden, sin errores en consola', async ({ page, context }) => {
  147 |       test.setTimeout(240000);
  148 |       // El entorno de prueba no tiene portapapeles: los botones «copiar» de las fichas lo usan.
  149 |       await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  150 |       page.on('dialog', (d) => d.dismiss().catch(() => {}));
  151 |       await open(page, route);
  152 |       const flagged = await deadLinks(page);
  153 |       const skip = route.skip || [];
  154 |       const items = (await collect(page)).filter((it) => !skip.includes(it.label)).slice(0, MAX_ITEMS);
  155 |       const inert = [];
  156 |       const unreachable = [];
  157 |       const errorsBy = [];
  158 |       for (const it of items) {
  159 |         let popup = null, download = null, dialog = null;
  160 |         const onPopup = (p) => { popup = p; };
  161 |         const onDownload = (d) => { download = d; d.cancel().catch(() => {}); };
  162 |         const onDialog = () => { dialog = true; };
  163 |         const onError = (e) => { errorsBy.push(`${it.label} → ${String(e.message || e).slice(0, 90)}`); };
  164 |         context.on('page', onPopup); page.on('download', onDownload); page.on('dialog', onDialog); page.on('pageerror', onError);
  165 |         // Si un clic anterior ocultó este control (cambió de modo, plegó filtros…), se reabre la
  166 |         // pantalla limpia y se intenta una vez más.
  167 |         let el = (await locate(page, it)).asElement();
  168 |         if (!el) { await reopen(page, route); el = (await locate(page, it)).asElement(); }
  169 |         if (!el) { unreachable.push(it.label); continue; }
  170 |         const before = sinHash(page.url());
  171 |         await armObserver(page);
  172 |         try {
  173 |           try {
  174 |             await el.click({ timeout: 4000 });
  175 |           } catch (e) {
  176 |             // Tapado por otro elemento: en la pantalla limpia se le manda el clic directamente al botón.
  177 |             await reopen(page, route);
  178 |             el = (await locate(page, it)).asElement();
  179 |             if (!el) throw e;
  180 |             // Un botón de envío de formulario no se fuerza: enviaría el formulario sin pasar por su panel.
  181 |             if (await el.evaluate((b) => b.type === 'submit' && Boolean(b.form))) throw e;
  182 |             await armObserver(page);
  183 |             await el.evaluate((b) => b.click());
  184 |           }
  185 |           await page.waitForTimeout(350);
  186 |           const n = await page.evaluate(() => (window.__sweep && window.__sweep.n) || 0).catch(() => 1);
  187 |           const responded = n > 0 || sinHash(page.url()) !== before || popup || download || dialog;
  188 |           if (!responded) inert.push(it.label);
  189 |         } catch (e) {
  190 |           unreachable.push(`${it.label} (${String(e.message).split('\n')[0].slice(0, 60)})`);
  191 |         } finally {
  192 |           context.off('page', onPopup); page.off('download', onDownload); page.off('dialog', onDialog); page.off('pageerror', onError);
  193 |           if (popup) await popup.close().catch(() => {});
  194 |         }
  195 |         await settle(page, route);
  196 |       }
  197 |       // Lo flagged por deadLinks() está incluido en el barrido (kind: link): aquí solo se informa.
  198 |       test.info().annotations.push({ type: 'deadLinks()', description: flagged.join(' · ') || '(ninguno)' });
  199 |       test.info().annotations.push({ type: 'barrido', description: `${items.length} controles; sin respuesta: ${inert.join(' · ') || 'ninguno'}; no alcanzables: ${unreachable.join(' · ') || 'ninguno'}` });
  200 |       if (errorsBy.length) console.log(`[errores ${route.id}] ${errorsBy.join(' | ')}`);
  201 |       expect(inert, 'controles sin respuesta').toEqual(route.inert || []);
  202 |       expect(unreachable, 'controles no alcanzables').toEqual([]);
  203 |     });
  204 |   });
  205 | }
  206 | 
```