# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: pantallas.spec.js >> Pantalla: tickets-ficha >> visual
- Location: tests/pantallas.spec.js:141:5

# Error details

```
Error: expect(page).toHaveScreenshot(expected) failed

  735 pixels (ratio 0.01 of all image pixels) are different.

  Snapshot: tickets-ficha.png

Call log:
  - Expect "toHaveScreenshot(tickets-ficha.png)" with timeout 5000ms
    - verifying given screenshot expectation
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - 735 pixels (ratio 0.01 of all image pixels) are different.
  - waiting 100ms before taking screenshot
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - captured a stable screenshot
  - 735 pixels (ratio 0.01 of all image pixels) are different.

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
                - link "‹ Tickets" [ref=e110] [cursor=pointer]:
                  - /url: ../../tickets/
                - button "Acciones" [ref=e112] [cursor=pointer]
              - generic [ref=e114]:
                - generic [ref=e115]: CR
                - generic [ref=e116]:
                  - heading [level=1] [ref=e117]:
                    - text: Cristal roto en entrega
                    - button "Editar nombre" [ref=e118] [cursor=pointer]: ✎
                  - paragraph [ref=e119]: Sin Contactar · Prioridad baja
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
                  - term [ref=e167]: Estado del ticket
                  - definition [ref=e168]:
                    - text: Sin Contactar
                    - button "Editar Estado del ticket" [ref=e169] [cursor=pointer]: ✎
                - generic [ref=e170]:
                  - term [ref=e171]: Prioridad
                  - definition [ref=e172]:
                    - text: Baja
                    - button "Editar Prioridad" [ref=e173] [cursor=pointer]: ✎
                - generic [ref=e174]:
                  - term [ref=e175]: Propietario del ticket
                  - definition [ref=e176]:
                    - generic [ref=e177]:
                      - generic [aria-hidden] [ref=e178]: FL
                      - generic [ref=e179]: Fernando L.
                    - button "Editar Propietario del ticket" [ref=e180] [cursor=pointer]: ✎
                - generic [ref=e181]:
                  - term [ref=e182]: Fuente
                  - definition [ref=e183]:
                    - text: Correo
                    - button "Editar Fuente" [ref=e184] [cursor=pointer]: ✎
                - generic [ref=e185]:
                  - term [ref=e186]: Descripción
                  - definition [ref=e187]:
                    - text: El cliente indica el problema y solicita una respuesta en las próximas 48 horas.
                    - button "Editar Descripción" [ref=e188] [cursor=pointer]: ✎
                - generic [ref=e189]:
                  - term [ref=e190]: Pipeline
                  - definition [ref=e191]:
                    - text: Cotizaciones Proyectos
                    - button "Editar Pipeline" [ref=e192] [cursor=pointer]: ✎
                - generic [ref=e193]:
                  - term [ref=e194]: Fecha de creación
                  - definition [ref=e195]: 7 nov 2026
                - generic [ref=e196]:
                  - term [ref=e197]: Municipio
                  - definition [ref=e198]:
                    - generic [ref=e199]: "--"
                    - button "Editar Municipio" [ref=e200] [cursor=pointer]: ✎
                - generic [ref=e201]:
                  - term [ref=e202]: Vendedor solicitante
                  - definition [ref=e203]:
                    - generic [ref=e204]: "--"
                    - button "Editar Vendedor solicitante" [ref=e205] [cursor=pointer]: ✎
              - paragraph [ref=e206]:
                - button "Ver todas las propiedades" [ref=e207] [cursor=pointer]
                - button "Personalizar" [ref=e208] [cursor=pointer]
        - generic [ref=e209]:
          - tablist [ref=e210]:
            - tab "Información destacada" [ref=e211] [cursor=pointer]
            - tab "Descripción" [ref=e212] [cursor=pointer]
            - tab "Actividades" [ref=e213] [cursor=pointer]
            - tab "Información avanzada" [ref=e214] [cursor=pointer]
            - button "⚙ Personalizar" [ref=e215] [cursor=pointer]
          - generic [ref=e216]:
            - generic [ref=e217]:
              - generic [ref=e218]:
                - button "Sin Contactar" [ref=e219] [cursor=pointer]
                - button "Primer contacto" [ref=e220] [cursor=pointer]
                - button "Asignado a un Vendedor" [ref=e221] [cursor=pointer]
                - button "Generación de cotizacion" [ref=e222] [cursor=pointer]
                - button "Instalación (S.A.C.A.)" [ref=e223] [cursor=pointer]
                - button "Generación de Negocio" [ref=e224] [cursor=pointer]
                - button "Cerrado" [ref=e225] [cursor=pointer]
              - paragraph [ref=e226]: Pipeline «Cotizaciones Proyectos» · 6 estados abiertos y 1 cerrado
            - generic [ref=e227]:
              - heading "Vista general" [level=2] [ref=e228]
              - generic [ref=e229]:
                - generic "Arrastrar para mover la tarjeta" [ref=e230]: ⋮⋮
                - generic [ref=e231]:
                  - heading "Resumen de tickets" [level=3] [ref=e232]
                  - generic [ref=e233]:
                    - generic [ref=e234]: Datos del registro
                    - button "Configurar" [ref=e235] [cursor=pointer]: ⚙
                - generic [ref=e236]:
                  - generic [ref=e237]:
                    - text: Generado 22 de noviembre de 2026 09:00
                    - button "Regenerar" [ref=e238] [cursor=pointer]: ↻
                  - paragraph [ref=e239]: "Registro: Cristal roto en entrega."
                  - paragraph [ref=e240]: "Fecha de creación: 7 nov 2026."
                  - paragraph [ref=e241]: "Propietario: Fernando L.."
                  - paragraph [ref=e242]: Sin datos suficientes todavía
                  - generic [ref=e243]:
                    - generic [ref=e244]: Propiedades y cronología del registro
                    - button "Útil" [ref=e247] [cursor=pointer]
                    - button "No útil" [ref=e251] [cursor=pointer]
                    - button "Copiar" [ref=e256] [cursor=pointer]
                  - button "✦ Hacer una pregunta" [ref=e260] [cursor=pointer]
              - generic [ref=e261]:
                - generic "Arrastrar para mover la tarjeta" [ref=e262]: ⋮⋮
                - generic [ref=e263]:
                  - heading "Actividades recientes" [level=3] [ref=e264]
                  - generic [ref=e265]: Datos del registro
                - generic [ref=e267]:
                  - generic [ref=e268]: Cronología del registro
                  - paragraph [ref=e269]: Sin datos suficientes todavía
                - generic [ref=e270]:
                  - paragraph [ref=e273]: No hay actividad entrante en este registro.
                  - generic [ref=e274]:
                    - heading "Salientes" [level=4] [ref=e275]
                    - list
                - generic [ref=e276]:
                  - button "Útil" [ref=e277] [cursor=pointer]
                  - button "No útil" [ref=e281] [cursor=pointer]
              - heading "Salud" [level=2] [ref=e286]
              - generic [ref=e287]:
                - generic "Arrastrar para mover la tarjeta" [ref=e288]: ⋮⋮
                - heading "Sentimiento" [level=3] [ref=e290]
                - paragraph [ref=e291]: Sin datos suficientes todavía
              - generic [ref=e292]:
                - generic "Arrastrar para mover la tarjeta" [ref=e293]: ⋮⋮
                - heading "Desafíos" [level=3] [ref=e295]
                - paragraph [ref=e296]: Sin datos suficientes todavía
              - generic [ref=e297]:
                - generic "Arrastrar para mover la tarjeta" [ref=e298]: ⋮⋮
                - heading "Comentarios positivos" [level=3] [ref=e300]
                - paragraph [ref=e301]: Sin datos suficientes todavía
              - heading "Calidad de los datos" [level=2] [ref=e302]
              - generic [ref=e303]:
                - generic "Arrastrar para mover la tarjeta" [ref=e304]: ⋮⋮
                - heading "Datos faltantes" [level=3] [ref=e305]
                - paragraph [ref=e306]:
                  - text: Faltan
                  - strong [ref=e307]: "2"
                  - text: "datos en este registro:"
                - list [ref=e308]:
                  - listitem [ref=e309]:
                    - button "Municipio +" [ref=e310] [cursor=pointer]
                  - listitem [ref=e311]:
                    - button "Vendedor solicitante +" [ref=e312] [cursor=pointer]
              - generic [ref=e313]:
                - generic "Arrastrar para mover la tarjeta" [ref=e314]: ⋮⋮
                - heading "Registros duplicados" [level=3] [ref=e315]
                - paragraph [ref=e316]:
                  - text: Se han encontrado
                  - strong [ref=e317]: "5"
                  - text: "posibles duplicados:"
                - list [ref=e318]:
                  - listitem [ref=e319]:
                    - link "Cristal roto en entrega" [ref=e320] [cursor=pointer]:
                      - /url: ./?id=13
                    - button "Fusionar" [ref=e321] [cursor=pointer]
                  - listitem [ref=e322]:
                    - link "Cristal roto en entrega" [ref=e323] [cursor=pointer]:
                      - /url: ./?id=25
                    - button "Fusionar" [ref=e324] [cursor=pointer]
                  - listitem [ref=e325]:
                    - link "Cristal roto en entrega" [ref=e326] [cursor=pointer]:
                      - /url: ./?id=37
                    - button "Fusionar" [ref=e327] [cursor=pointer]
                  - listitem [ref=e328]:
                    - link "Cristal roto en entrega" [ref=e329] [cursor=pointer]:
                      - /url: ./?id=49
                    - button "Fusionar" [ref=e330] [cursor=pointer]
                  - listitem [ref=e331]:
                    - link "Cristal roto en entrega" [ref=e332] [cursor=pointer]:
                      - /url: ./?id=61
                    - button "Fusionar" [ref=e333] [cursor=pointer]
        - generic [ref=e334]:
          - generic [ref=e335]:
            - button "Contraer columna derecha" [expanded] [ref=e336] [cursor=pointer]:
              - generic [aria-hidden] [ref=e337]: ›
            - generic [aria-hidden] [ref=e338]: Asociaciones
          - generic [ref=e339]:
            - generic [ref=e340]:
              - generic "Arrastrar para mover la tarjeta" [ref=e341]: ⋮⋮
              - button "⌄ Resumen de registros" [ref=e342] [cursor=pointer]:
                - generic [ref=e343]: ⌄
                - text: Resumen de registros
              - generic [ref=e344]: Datos del registro
            - generic [ref=e346]:
              - generic "Arrastrar para mover la tarjeta" [ref=e347]: ⋮⋮
              - generic [ref=e348]:
                - button "⌄ Contactos (1)" [ref=e349] [cursor=pointer]:
                  - generic [ref=e350]: ⌄
                  - text: Contactos (1)
                - generic [ref=e351]:
                  - button "+ Agregar" [ref=e352] [cursor=pointer]
                  - button "Editar tarjeta" [ref=e353] [cursor=pointer]
              - generic [ref=e355]:
                - generic [ref=e356]:
                  - button "Buscar" [ref=e357] [cursor=pointer]
                  - generic [ref=e359]:
                    - button "⚟ Filtros" [ref=e361] [cursor=pointer]
                    - button "↓ Ordenar" [ref=e363] [cursor=pointer]
                - generic [ref=e364]:
                  - generic [ref=e365]:
                    - generic [ref=e366]: AR
                    - link [ref=e367] [cursor=pointer]:
                      - /url: ../../contacts/record/?id=1
                      - strong [ref=e368]: Ana Ruiz
                    - button "Desasociar Ana Ruiz" [ref=e369] [cursor=pointer]: Desasociar
                  - generic [ref=e370]:
                    - generic [ref=e371]: "Correo:"
                    - link "ana.ruiz@cristalesnorte.com" [ref=e372] [cursor=pointer]:
                      - /url: "#"
                    - button "Copiar" [ref=e373] [cursor=pointer]: ⧉
                  - generic [ref=e374]:
                    - generic [ref=e375]: "Número de teléfono:"
                    - link "+57 1 321 4008" [ref=e376] [cursor=pointer]:
                      - /url: "#"
                    - button "Copiar" [ref=e377] [cursor=pointer]: ⧉
                  - generic [ref=e378]: Principal
                - link "Ver todos los elementos asociados del tipo Contactos ↗" [ref=e379] [cursor=pointer]:
                  - /url: ../../contacts/?assoc=tickets:1
            - generic [ref=e380]:
              - generic "Arrastrar para mover la tarjeta" [ref=e381]: ⋮⋮
              - generic [ref=e382]:
                - button "⌄ Empresas (0)" [ref=e383] [cursor=pointer]:
                  - generic [ref=e384]: ⌄
                  - text: Empresas (0)
                - generic [ref=e385]:
                  - button "+ Agregar" [ref=e386] [cursor=pointer]
                  - button "Editar tarjeta" [ref=e387] [cursor=pointer]
              - paragraph [ref=e392]: Ve las empresas u organizaciones asociadas a este registro.
            - generic [ref=e393]:
              - generic "Arrastrar para mover la tarjeta" [ref=e394]: ⋮⋮
              - generic [ref=e395]:
                - button "⌄ Negocios (0)" [ref=e396] [cursor=pointer]:
                  - generic [ref=e397]: ⌄
                  - text: Negocios (0)
                - generic [ref=e398]:
                  - button "+ Agregar" [ref=e399] [cursor=pointer]
                  - button "Editar tarjeta" [ref=e400] [cursor=pointer]
              - paragraph [ref=e405]: Haz seguimiento de las oportunidades de ingresos asociadas con este registro.
            - generic [ref=e406]:
              - generic "Arrastrar para mover la tarjeta" [ref=e407]: ⋮⋮
              - generic [ref=e408]:
                - button "⌄ Tareas (0)" [ref=e409] [cursor=pointer]:
                  - generic [ref=e410]: ⌄
                  - text: Tareas (0)
                - generic [ref=e411]:
                  - button "+ Agregar" [ref=e412] [cursor=pointer]
                  - button "Editar tarjeta" [ref=e413] [cursor=pointer]
              - paragraph [ref=e418]: Ve las tareas pendientes asociadas con este registro.
            - generic [ref=e419]:
              - generic "Arrastrar para mover la tarjeta" [ref=e420]: ⋮⋮
              - button "⌄ Archivos adjuntos (0)" [ref=e422] [cursor=pointer]:
                - generic [ref=e423]: ⌄
                - text: Archivos adjuntos (0)
              - paragraph [ref=e424]: Inicia sesión para subir archivos a este registro.
            - generic [ref=e425]:
              - generic "Arrastrar para mover la tarjeta" [ref=e426]: ⋮⋮
              - button "⌄ Guías prácticas" [ref=e427] [cursor=pointer]:
                - generic [ref=e428]: ⌄
                - text: Guías prácticas
              - list [ref=e429]:
                - listitem [ref=e430]:
                  - generic [ref=e431]: 📘
                  - generic [ref=e432]: Llamada de descubrimiento
                  - button "Abrir" [ref=e433] [cursor=pointer]
                - listitem [ref=e434]:
                  - generic [ref=e435]: 📘
                  - generic [ref=e436]: Presentación de cotización
                  - button "Abrir" [ref=e437] [cursor=pointer]
                - listitem [ref=e438]:
                  - generic [ref=e439]: 📘
                  - generic [ref=e440]: Gestión de objeciones de precio
                  - button "Abrir" [ref=e441] [cursor=pointer]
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