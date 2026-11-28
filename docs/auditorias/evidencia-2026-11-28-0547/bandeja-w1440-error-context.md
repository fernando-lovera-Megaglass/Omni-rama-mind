# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: pantallas.spec.js >> Pantalla: bandeja >> visual
- Location: tests/pantallas.spec.js:141:5

# Error details

```
Error: expect(page).toHaveScreenshot(expected) failed

  17 pixels (ratio 0.01 of all image pixels) are different.

  Snapshot: bandeja.png

Call log:
  - Expect "toHaveScreenshot(bandeja.png)" with timeout 5000ms
    - verifying given screenshot expectation
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - 17 pixels (ratio 0.01 of all image pixels) are different.
  - waiting 100ms before taking screenshot
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - captured a stable screenshot
  - 17 pixels (ratio 0.01 of all image pixels) are different.

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - complementary [ref=e2]:
    - link "Omni · Inicio" [ref=e3] [cursor=pointer]:
      - /url: ../
    - navigation "Principal" [ref=e5]:
      - link "Marcadores" [ref=e6] [cursor=pointer]:
        - /url: "#"
      - link "Espacios" [ref=e11] [cursor=pointer]:
        - /url: ../reports/
      - link "CRM 2 sin leer" [ref=e15] [cursor=pointer]:
        - /url: ../contacts/
        - generic [ref=e17]: CRM
        - generic "2 sin leer" [ref=e18]: "2"
      - link "Marketing" [ref=e20] [cursor=pointer]:
        - /url: ../marketing/email/
      - link "Contenido" [ref=e24] [cursor=pointer]:
        - /url: "#"
      - link "Comercio" [ref=e28] [cursor=pointer]:
        - /url: "#"
      - link "Ventas" [ref=e32] [cursor=pointer]:
        - /url: ../deals/
      - link "Servicio" [ref=e36] [cursor=pointer]:
        - /url: ../tickets/
      - link "Automatizaciones" [ref=e40] [cursor=pointer]:
        - /url: ../automation/
      - link "Informes" [ref=e44] [cursor=pointer]:
        - /url: ../reports/
      - link "Gestión de datos" [ref=e48] [cursor=pointer]:
        - /url: ../data/
      - link "Biblioteca" [ref=e52] [cursor=pointer]:
        - /url: ../templates/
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
          - /url: ../settings/
        - button "M Megaglass" [ref=e96] [cursor=pointer]:
          - generic [ref=e97]: M
          - generic [ref=e98]: Megaglass
    - main [ref=e100]:
      - generic [ref=e101]:
        - complementary "Conversaciones" [ref=e102]:
          - generic [ref=e103]:
            - heading "Bandeja de entrada" [level=1] [ref=e104]
            - button "Nueva conversación" [ref=e106] [cursor=pointer]: +
          - tablist "Asignación" [ref=e107]:
            - tab "Todos" [selected] [ref=e108] [cursor=pointer]
            - tab "Sin asignar" [ref=e109] [cursor=pointer]
            - tab "Asignados a mí" [ref=e110] [cursor=pointer]
          - generic [ref=e111]:
            - generic "Estado" [ref=e112]:
              - 'button "Estado: Abiertos" [ref=e113] [cursor=pointer]'
              - button "Quitar filtro Estado" [ref=e115] [cursor=pointer]: ×
            - generic "Canal" [ref=e116]:
              - button "Canal" [ref=e117] [cursor=pointer]
          - searchbox "Buscar conversaciones" [ref=e121]
          - generic [ref=e122]:
            - checkbox "Seleccionar todo lo visible" [ref=e123]
            - text: Seleccionar todo lo visible
          - list [ref=e124]:
            - listitem [ref=e125]:
              - checkbox "Seleccionar [Prueba] Cotización de ventanas para oficina" [ref=e126] [cursor=pointer]
              - button "Correo Ana Ruiz hace 2 horas [Prueba] Cotización de ventanas para oficina Son 8 corredizas de 1.5 x 1.2 m y 4 abatibles de 0.9 x 1.2 m. Adjunto…" [ref=e127] [cursor=pointer]:
                - generic "Correo" [ref=e128]
                - generic [aria-hidden] [ref=e129]: AR
                - generic [ref=e130]:
                  - generic [ref=e131]:
                    - strong [ref=e132]: Ana Ruiz
                    - generic [ref=e133]: hace 2 horas
                  - generic [ref=e134]: "[Prueba] Cotización de ventanas para oficina"
                  - generic [ref=e135]: Son 8 corredizas de 1.5 x 1.2 m y 4 abatibles de 0.9 x 1.2 m. Adjunto…
            - listitem [ref=e136]:
              - checkbox "Seleccionar [Prueba] Medidas para la mampara" [ref=e137] [cursor=pointer]
              - button "WhatsApp Diego Serrano hace 5 horas [Prueba] Medidas para la mampara Estamos disponibles jueves o viernes por la mañana." [ref=e138] [cursor=pointer]:
                - generic "WhatsApp" [ref=e139]
                - generic [aria-hidden] [ref=e140]: DS
                - generic [ref=e141]:
                  - generic [ref=e142]:
                    - strong [ref=e143]: Diego Serrano
                    - generic [ref=e144]: hace 5 horas
                  - generic [ref=e145]: "[Prueba] Medidas para la mampara"
                  - generic [ref=e146]: Estamos disponibles jueves o viernes por la mañana.
            - listitem [ref=e147]:
              - 'checkbox "Seleccionar [Prueba] Formulario: presupuesto de fachada" [ref=e148] [cursor=pointer]'
              - 'button "Formulario Andrés Garduño ayer [Prueba] Formulario: presupuesto de fachada Nombre: Andrés Garduño · Empresa: Fachadas del Sur · Mensaje: Quiero …" [ref=e149] [cursor=pointer]':
                - generic "Formulario" [ref=e150]
                - generic [aria-hidden] [ref=e151]: AG
                - generic [ref=e152]:
                  - generic [ref=e153]:
                    - strong [ref=e154]: Andrés Garduño
                    - generic [ref=e155]: ayer
                  - generic [ref=e156]: "[Prueba] Formulario: presupuesto de fachada"
                  - generic [ref=e157]: "Nombre: Andrés Garduño · Empresa: Fachadas del Sur · Mensaje: Quiero …"
        - generic [ref=e158]:
          - generic [ref=e160]:
            - heading "[Prueba] Cotización de ventanas para oficina" [level=2] [ref=e161]
            - generic [ref=e162]:
              - link "Ana Ruiz" [ref=e163] [cursor=pointer]:
                - /url: ../contacts/record/?id=1
              - text: ·
              - generic [ref=e164]: Correo
              - generic [ref=e165]: Abierto
              - text: · asignada a
              - generic [ref=e166]:
                - generic [aria-hidden] [ref=e167]: FL
                - generic [ref=e168]: Fernando L.
          - generic [ref=e169]:
            - generic [ref=e170]:
              - generic [ref=e171]: Hola, necesito una cotización para 12 ventanas de aluminio con doble vidrio para nuestra oficina de Monterrey. ¿Me pueden ayudar?
              - generic [ref=e172]: Ana Ruiz · hace 2 días
            - generic [ref=e173]:
              - generic [ref=e174]: Claro, Ana. ¿Nos compartes las medidas aproximadas y si prefieren corredizas o abatibles?
              - generic [ref=e175]: Fernando L. · hace 2 días
            - generic [ref=e176]:
              - generic [ref=e177]: Son 8 corredizas de 1.5 x 1.2 m y 4 abatibles de 0.9 x 1.2 m. Adjunto el plano en el siguiente correo.
              - generic [ref=e178]: Ana Ruiz · hace 2 horas
          - generic [ref=e179]:
            - tablist "Responder o comentar" [ref=e180]:
              - tab "Responder" [selected] [ref=e181] [cursor=pointer]
              - tab "Comentario" [ref=e182] [cursor=pointer]
            - toolbar "Formato" [ref=e183]:
              - button "Negrita" [ref=e184] [cursor=pointer]:
                - generic [ref=e185]: B
              - button "Cursiva" [ref=e186] [cursor=pointer]:
                - generic [ref=e187]: I
              - button "Lista con viñetas" [ref=e188] [cursor=pointer]
              - button "Insertar enlace" [ref=e194] [cursor=pointer]
              - button "Insertar" [ref=e199] [cursor=pointer]
            - textbox "Respuesta" [ref=e201]: Escribe una respuesta…
            - generic [ref=e202]:
              - generic [ref=e203]: Ctrl + Enter envía
              - button "Enviar" [ref=e204] [cursor=pointer]
        - complementary [ref=e205]:
          - generic [ref=e206]:
            - heading "Contacto" [level=3] [ref=e207]
            - generic [ref=e208]:
              - generic [aria-hidden] [ref=e209]: AR
              - generic [ref=e210]:
                - link "Ana Ruiz" [ref=e211] [cursor=pointer]:
                  - /url: ../contacts/record/?id=1
                - generic [ref=e212]: Gerente
            - generic [ref=e213]:
              - generic [ref=e214]:
                - term [ref=e215]: Correo
                - definition [ref=e216]:
                  - link "ana.ruiz@cristalesnorte.com" [ref=e217] [cursor=pointer]:
                    - /url: mailto:ana.ruiz@cristalesnorte.com
              - generic [ref=e218]:
                - term [ref=e219]: Empresa
                - definition [ref=e220]:
                  - link "Cristales Norte" [ref=e221] [cursor=pointer]:
                    - /url: ../companies/record/?id=1
              - generic [ref=e222]:
                - term [ref=e223]: Teléfono
                - definition [ref=e224]:
                  - link "+57 1 321 4008" [ref=e225] [cursor=pointer]:
                    - /url: tel:+5713214008
            - link "Ver ficha del contacto ↗" [ref=e227] [cursor=pointer]:
              - /url: ../contacts/record/?id=1
          - generic [ref=e228]:
            - heading "Acciones" [level=3] [ref=e229]
            - generic [ref=e230]:
              - generic [ref=e231]: Asignar a
              - generic [ref=e232]:
                - combobox [aria-hidden]
                - button "Asignar aSin asignarFernando L.Sofía R.Diego G.Laura M." [ref=e233] [cursor=pointer]:
                  - generic [ref=e234]:
                    - generic [aria-hidden] [ref=e235]: FL
                    - generic [ref=e236]: Fernando L.
            - generic [ref=e238]:
              - button "Crear ticket" [ref=e239] [cursor=pointer]
              - button "Marcar como cerrado" [ref=e240] [cursor=pointer]
              - button "Posponer" [ref=e242] [cursor=pointer]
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