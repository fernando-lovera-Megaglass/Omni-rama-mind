# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: pantallas.spec.js >> Pantalla: marketing-correo >> visual
- Location: tests/pantallas.spec.js:141:5

# Error details

```
Error: expect(page).toHaveScreenshot(expected) failed

  292 pixels (ratio 0.01 of all image pixels) are different.

  Snapshot: marketing-correo.png

Call log:
  - Expect "toHaveScreenshot(marketing-correo.png)" with timeout 5000ms
    - verifying given screenshot expectation
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - 292 pixels (ratio 0.01 of all image pixels) are different.
  - waiting 100ms before taking screenshot
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - captured a stable screenshot
  - 292 pixels (ratio 0.01 of all image pixels) are different.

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
        - heading "Correo de marketing" [level=1] [ref=e102]
        - button "Crear correo" [ref=e104] [cursor=pointer]
      - tablist [ref=e105]:
        - button "Administrar" [ref=e106] [cursor=pointer]
        - button "Analizar" [ref=e107] [cursor=pointer]
      - tablist [ref=e108]:
        - button "Todos 6" [ref=e109] [cursor=pointer]
        - button "Borradores 1" [ref=e110] [cursor=pointer]
        - button "Programado 1" [ref=e111] [cursor=pointer]
        - button "Enviados 3" [ref=e112] [cursor=pointer]
        - button "Archivados 1" [ref=e113] [cursor=pointer]
      - generic [ref=e114]:
        - searchbox "Buscar correos" [ref=e117]
        - generic "Carpeta" [ref=e118]:
          - button "Carpeta" [ref=e119] [cursor=pointer]
        - generic "Tipo" [ref=e121]:
          - button "Tipo" [ref=e122] [cursor=pointer]
        - generic "Actualizado por" [ref=e124]:
          - button "Actualizado por" [ref=e125] [cursor=pointer]
      - table [ref=e128]:
        - rowgroup [ref=e129]:
          - row [ref=e130]:
            - columnheader "Nombre del correo" [ref=e131]:
              - button "Nombre del correo" [ref=e132] [cursor=pointer]: Nombre del correo ⇅
            - columnheader "Entregado" [ref=e133]:
              - button "Entregado" [ref=e134] [cursor=pointer]: Entregado ⇅
            - columnheader "Tasa de apertura" [ref=e135]:
              - button "Tasa de apertura" [ref=e136] [cursor=pointer]: Tasa de apertura ⇅
            - columnheader "Tasa de clics" [ref=e137]:
              - button "Tasa de clics" [ref=e138] [cursor=pointer]: Tasa de clics ⇅
            - columnheader "Última actualización" [ref=e139]:
              - button "Última actualización" [ref=e140] [cursor=pointer]: Última actualización ↓
            - columnheader "Última actualización por" [ref=e141]:
              - button "Última actualización por" [ref=e142] [cursor=pointer]: Última actualización por ⇅
            - columnheader "Fecha de publicación/envío" [ref=e143]:
              - button "Fecha de publicación/envío" [ref=e144] [cursor=pointer]: Fecha de publicación/envío ⇅
            - columnheader [ref=e145]
        - rowgroup [ref=e146]:
          - row [ref=e147]:
            - cell "[Prueba] Boletín de diciembre (borrador) Borrador Normal · Boletines · Cerramos el año con nuevas instalaciones" [ref=e148]:
              - link "[Prueba] Boletín de diciembre (borrador)" [ref=e149] [cursor=pointer]:
                - /url: "#"
              - generic [ref=e150]:
                - generic [ref=e151]: Borrador
                - text: Normal · Boletines · Cerramos el año con nuevas instalaciones
            - cell "--" [ref=e152]
            - cell "--" [ref=e153]
            - cell "--" [ref=e154]
            - cell "ayer" [ref=e155]
            - cell "Fernando L." [ref=e156]:
              - generic [ref=e157]:
                - generic [aria-hidden] [ref=e158]: FL
                - generic [ref=e159]: Fernando L.
            - cell "--" [ref=e160]
            - cell [ref=e161]:
              - button "Editar" [ref=e162] [cursor=pointer]
              - button "Clonar" [ref=e163] [cursor=pointer]
              - button "Acciones" [ref=e165] [cursor=pointer]
          - row [ref=e167]:
            - cell "[Prueba] Felicitación de fin de año Programado Normal · Saludos · ¡Felices fiestas de parte de Megaglass!" [ref=e168]:
              - link "[Prueba] Felicitación de fin de año" [ref=e169] [cursor=pointer]:
                - /url: "#"
              - generic [ref=e170]:
                - generic [ref=e171]: Programado
                - text: Normal · Saludos · ¡Felices fiestas de parte de Megaglass!
            - cell "--" [ref=e172]
            - cell "--" [ref=e173]
            - cell "--" [ref=e174]
            - cell "hace 3 días" [ref=e175]
            - cell "Sofía R." [ref=e176]:
              - generic [ref=e177]:
                - generic [aria-hidden] [ref=e178]: SR
                - generic [ref=e179]: Sofía R.
            - cell "12 dic 2026 (programado)" [ref=e180]
            - cell [ref=e181]:
              - button "Editar" [ref=e182] [cursor=pointer]
              - button "Clonar" [ref=e183] [cursor=pointer]
              - button "Acciones" [ref=e185] [cursor=pointer]
          - row [ref=e187]:
            - cell "[Prueba] Boletín de noviembre Enviado Normal · Boletines · Novedades de noviembre en vidrio y aluminio" [ref=e188]:
              - link "[Prueba] Boletín de noviembre" [ref=e189] [cursor=pointer]:
                - /url: "#"
              - generic [ref=e190]:
                - generic [ref=e191]: Enviado
                - text: Normal · Boletines · Novedades de noviembre en vidrio y aluminio
            - cell "407" [ref=e192]
            - cell "27,5 %" [ref=e193]
            - cell "2,2 %" [ref=e194]
            - cell "hace 9 días" [ref=e195]
            - cell "Fernando L." [ref=e196]:
              - generic [ref=e197]:
                - generic [aria-hidden] [ref=e198]: FL
                - generic [ref=e199]: Fernando L.
            - cell "13 nov 2026" [ref=e200]
            - cell [ref=e201]:
              - button "Editar" [ref=e202] [cursor=pointer]
              - button "Clonar" [ref=e203] [cursor=pointer]
              - button "Acciones" [ref=e205] [cursor=pointer]
          - row [ref=e207]:
            - cell "[Prueba] Promoción fachadas Q4 Enviado Normal · Promociones · 15 % en fachadas de vidrio hasta diciembre" [ref=e208]:
              - link "[Prueba] Promoción fachadas Q4" [ref=e209] [cursor=pointer]:
                - /url: "#"
              - generic [ref=e210]:
                - generic [ref=e211]: Enviado
                - text: Normal · Promociones · 15 % en fachadas de vidrio hasta diciembre
            - cell "175" [ref=e212]
            - cell "34,9 %" [ref=e213]
            - cell "4 %" [ref=e214]
            - cell "hace 20 días" [ref=e215]
            - cell "Sofía R." [ref=e216]:
              - generic [ref=e217]:
                - generic [aria-hidden] [ref=e218]: SR
                - generic [ref=e219]: Sofía R.
            - cell "2 nov 2026" [ref=e220]
            - cell [ref=e221]:
              - button "Editar" [ref=e222] [cursor=pointer]
              - button "Clonar" [ref=e223] [cursor=pointer]
              - button "Acciones" [ref=e225] [cursor=pointer]
          - row [ref=e227]:
            - 'cell "[Prueba] Invitación: jornada técnica Enviado Normal · Eventos · Te invitamos a la jornada técnica de instaladores" [ref=e228]':
              - 'link "[Prueba] Invitación: jornada técnica" [ref=e229] [cursor=pointer]':
                - /url: "#"
              - generic [ref=e230]:
                - generic [ref=e231]: Enviado
                - text: Normal · Eventos · Te invitamos a la jornada técnica de instaladores
            - cell "93" [ref=e232]
            - cell "33,3 %" [ref=e233]
            - cell "3,2 %" [ref=e234]
            - cell "hace un mes" [ref=e235]
            - cell "Laura M." [ref=e236]:
              - generic [ref=e237]:
                - generic [aria-hidden] [ref=e238]: LM
                - generic [ref=e239]: Laura M.
            - cell "18 oct 2026" [ref=e240]
            - cell [ref=e241]:
              - button "Editar" [ref=e242] [cursor=pointer]
              - button "Clonar" [ref=e243] [cursor=pointer]
              - button "Acciones" [ref=e245] [cursor=pointer]
          - row [ref=e247]:
            - cell "[Prueba] Aviso de mantenimiento (archivado) Archivado Automatizado · Mantenimiento de ventanas antes del invierno" [ref=e248]:
              - link "[Prueba] Aviso de mantenimiento (archivado)" [ref=e249] [cursor=pointer]:
                - /url: "#"
              - generic [ref=e250]:
                - generic [ref=e251]: Archivado
                - text: Automatizado · Mantenimiento de ventanas antes del invierno
            - cell "232" [ref=e252]
            - cell "20,7 %" [ref=e253]
            - cell "0,9 %" [ref=e254]
            - cell "hace 2 meses" [ref=e255]
            - cell "Laura M." [ref=e256]:
              - generic [ref=e257]:
                - generic [aria-hidden] [ref=e258]: LM
                - generic [ref=e259]: Laura M.
            - cell "3 sep 2026" [ref=e260]
            - cell [ref=e261]:
              - button "Editar" [ref=e262] [cursor=pointer]
              - button "Clonar" [ref=e263] [cursor=pointer]
              - button "Acciones" [ref=e265] [cursor=pointer]
      - paragraph [ref=e267]: 6 correos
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