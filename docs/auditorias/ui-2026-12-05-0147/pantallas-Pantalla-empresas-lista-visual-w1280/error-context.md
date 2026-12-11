# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: pantallas.spec.js >> Pantalla: empresas-lista >> visual
- Location: tests/pantallas.spec.js:141:5

# Error details

```
Error: expect(page).toHaveScreenshot(expected) failed

  707 pixels (ratio 0.01 of all image pixels) are different.

  Snapshot: empresas-lista.png

Call log:
  - Expect "toHaveScreenshot(empresas-lista.png)" with timeout 5000ms
    - verifying given screenshot expectation
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - 707 pixels (ratio 0.01 of all image pixels) are different.
  - waiting 100ms before taking screenshot
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - captured a stable screenshot
  - 707 pixels (ratio 0.01 of all image pixels) are different.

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
      - link "CRM 3 sin leer" [ref=e15] [cursor=pointer]:
        - /url: ../contacts/
        - generic [ref=e17]: CRM
        - generic "3 sin leer" [ref=e18]: "3"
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
        - generic [ref=e102]:
          - button [ref=e104] [cursor=pointer]:
            - heading "Empresas" [level=1] [ref=e105]
          - generic [ref=e107]:
            - button "Acciones" [ref=e109] [cursor=pointer]
            - button "Agregar empresas" [ref=e111] [cursor=pointer]
        - generic [ref=e112]:
          - tablist [ref=e113]:
            - generic [ref=e114]:
              - tab "Todas las empresas" [ref=e115] [cursor=pointer]
              - button "Opciones de la vista" [ref=e118] [cursor=pointer]
            - generic [ref=e120]:
              - tab "Mis empresas" [ref=e121] [cursor=pointer]
              - button "Cerrar pestaña" [ref=e123] [cursor=pointer]: ×
            - generic [ref=e124]:
              - tab "Clientes" [ref=e125] [cursor=pointer]
              - button "Cerrar pestaña" [ref=e127] [cursor=pointer]: ×
            - button "Añadir vista (3/50)" [ref=e129] [cursor=pointer]: +
          - link "Todas las vistas" [ref=e130] [cursor=pointer]:
            - /url: "#"
        - generic [ref=e131]:
          - generic [ref=e132]:
            - generic [ref=e133]:
              - searchbox "Buscar" [ref=e136]
              - button "Filtro" [ref=e137] [cursor=pointer]
              - 'button "⇅ Ordenar por: Fecha de creación ↓" [ref=e140] [cursor=pointer]'
            - generic [ref=e141]:
              - group "Modo de vista" [ref=e142]:
                - button "Vista de panel" [ref=e143] [cursor=pointer]
                - button "Vista de tabla" [ref=e145] [cursor=pointer]
              - button "Ver configuración" [ref=e148] [cursor=pointer]
              - button "Mostrar u ocultar filtros" [ref=e150] [cursor=pointer]:
                - generic [ref=e151]: ︿
          - generic [ref=e153]:
            - button "Propietario de la empresa" [ref=e155] [cursor=pointer]
            - button "Fecha de creación" [ref=e158] [cursor=pointer]
            - button "Última actividad" [ref=e161] [cursor=pointer]
            - button "Sector" [ref=e164] [cursor=pointer]
            - button "Etapa del ciclo de vida" [ref=e167] [cursor=pointer]
            - button "Añadir filtro" [ref=e169] [cursor=pointer]: +
            - button "Editar filtros rápidos" [ref=e170] [cursor=pointer]
            - generic [ref=e173]:
              - button "Filtros avanzados 0" [ref=e174] [cursor=pointer]:
                - text: Filtros avanzados
                - generic [ref=e176]: "0"
              - button "Quitar filtros avanzados" [ref=e177] [cursor=pointer]: ×
          - table [ref=e179]:
            - rowgroup [ref=e192]:
              - row [ref=e193]:
                - columnheader "Seleccionar todo" [ref=e194]:
                  - checkbox "Seleccionar todo" [ref=e195] [cursor=pointer]
                - columnheader "Nombre de la empresa ⇅ Opciones de columna" [ref=e196]:
                  - generic [ref=e197]:
                    - button "Nombre de la empresa ⇅" [ref=e198]:
                      - generic [ref=e199]: Nombre de la empresa
                      - generic [ref=e200]: ⇅
                    - button "Opciones de columna" [ref=e202] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e203]
                - columnheader "Dominio ⇅ Opciones de columna" [ref=e204]:
                  - generic [ref=e205]:
                    - button "Dominio ⇅" [ref=e206]:
                      - generic [ref=e207]: Dominio
                      - generic [ref=e208]: ⇅
                    - button "Opciones de columna" [ref=e210] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e211]
                - columnheader "Número de teléfono ⇅ Opciones de columna" [ref=e212]:
                  - generic [ref=e213]:
                    - button "Número de teléfono ⇅" [ref=e214]:
                      - generic [ref=e215]: Número de teléfono
                      - generic [ref=e216]: ⇅
                    - button "Opciones de columna" [ref=e218] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e219]
                - columnheader "Propietario de la empresa ⇅ Opciones de columna" [ref=e220]:
                  - generic [ref=e221]:
                    - button "Propietario de la empresa ⇅" [ref=e222]:
                      - generic [ref=e223]: Propietario de la empresa
                      - generic [ref=e224]: ⇅
                    - button "Opciones de columna" [ref=e226] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e227]
                - columnheader "Sector ⇅ Opciones de columna" [ref=e228]:
                  - generic [ref=e229]:
                    - button "Sector ⇅" [ref=e230]:
                      - generic [ref=e231]: Sector
                      - generic [ref=e232]: ⇅
                    - button "Opciones de columna" [ref=e234] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e235]
                - columnheader "Ciudad ⇅ Opciones de columna" [ref=e236]:
                  - generic [ref=e237]:
                    - button "Ciudad ⇅" [ref=e238]:
                      - generic [ref=e239]: Ciudad
                      - generic [ref=e240]: ⇅
                    - button "Opciones de columna" [ref=e242] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e243]
                - columnheader "Contactos ⇅ Opciones de columna" [ref=e244]:
                  - generic [ref=e245]:
                    - button "Contactos ⇅" [ref=e246]:
                      - generic [ref=e247]: Contactos
                      - generic [ref=e248]: ⇅
                    - button "Opciones de columna" [ref=e250] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e251]
                - columnheader "Negocios abiertos ⇅ Opciones de columna" [ref=e252]:
                  - generic [ref=e253]:
                    - button "Negocios abiertos ⇅" [ref=e254]:
                      - generic [ref=e255]: Negocios abiertos
                      - generic [ref=e256]: ⇅
                    - button "Opciones de columna" [ref=e258] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e259]
                - columnheader "Fecha de creación ↓ ↕ Opciones de columna" [ref=e260]:
                  - generic [ref=e261]:
                    - button "Fecha de creación ↓ ↕" [ref=e262]:
                      - generic [ref=e263]: Fecha de creación
                      - generic [ref=e264]: ↓
                      - text: ↕
                    - button "Opciones de columna" [ref=e266] [cursor=pointer]: ⋮
                    - generic "Arrastra para cambiar el ancho" [ref=e267]
                - columnheader "Añadir columna" [ref=e268]:
                  - button "Añadir columna" [ref=e269] [cursor=pointer]: +
            - rowgroup [ref=e270]:
              - row [ref=e271]:
                - cell [ref=e272]:
                  - checkbox "Seleccionar" [ref=e273] [cursor=pointer]
                - cell [ref=e274]:
                  - generic [ref=e275]:
                    - generic [ref=e277]:
                      - generic [aria-hidden] [ref=e278]: CN
                      - link "Cristales Norte" [ref=e279] [cursor=pointer]:
                        - /url: ./record/?id=1
                    - button "Vista previa" [ref=e280] [cursor=pointer]
                - cell [ref=e284]:
                  - link "cristalesnorte.com" [ref=e285] [cursor=pointer]:
                    - /url: https://cristalesnorte.com
                - cell [ref=e290]:
                  - link "+34 974 542 329" [ref=e291] [cursor=pointer]:
                    - /url: tel:+34974542329
                - cell "Fernando L." [ref=e295]:
                  - generic [ref=e296]:
                    - generic [aria-hidden] [ref=e297]: FL
                    - generic [ref=e298]: Fernando L.
                - cell "Construcción" [ref=e302]
                - cell "Madrid" [ref=e306]
                - cell "35" [ref=e310]
                - cell "3" [ref=e312]
                - cell "10 jul 2026" [ref=e314]
                - cell [ref=e316]
              - row [ref=e317]:
                - cell [ref=e318]:
                  - checkbox "Seleccionar" [ref=e319] [cursor=pointer]
                - cell [ref=e320]:
                  - generic [ref=e321]:
                    - generic [ref=e323]:
                      - generic [aria-hidden] [ref=e324]: VD
                      - link "Vidrios Delta" [ref=e325] [cursor=pointer]:
                        - /url: ./record/?id=2
                    - button "Vista previa" [ref=e326] [cursor=pointer]
                - cell [ref=e330]:
                  - link "vidriosdelta.com" [ref=e331] [cursor=pointer]:
                    - /url: https://vidriosdelta.com
                - cell [ref=e336]:
                  - link "+34 697 843 526" [ref=e337] [cursor=pointer]:
                    - /url: tel:+34697843526
                - cell "Diego G." [ref=e341]:
                  - generic [ref=e342]:
                    - generic [aria-hidden] [ref=e343]: DG
                    - generic [ref=e344]: Diego G.
                - cell "Arquitectura" [ref=e348]
                - cell "Sevilla" [ref=e352]
                - cell "0" [ref=e356]
                - cell "2" [ref=e358]
                - cell "25 jun 2026" [ref=e360]
                - cell [ref=e362]
              - row [ref=e363]:
                - cell [ref=e364]:
                  - checkbox "Seleccionar" [ref=e365] [cursor=pointer]
                - cell [ref=e366]:
                  - generic [ref=e367]:
                    - generic [ref=e369]:
                      - generic [aria-hidden] [ref=e370]: CI
                      - link "Construcciones Ibérica" [ref=e371] [cursor=pointer]:
                        - /url: ./record/?id=3
                    - button "Vista previa" [ref=e372] [cursor=pointer]
                - cell [ref=e376]:
                  - link "construccionesiberica.com" [ref=e377] [cursor=pointer]:
                    - /url: https://construccionesiberica.com
                - cell [ref=e382]:
                  - link "+52 55 8517 8517" [ref=e383] [cursor=pointer]:
                    - /url: tel:+525585178517
                - cell "Sin asignar" [ref=e387]
                - cell "Reformas" [ref=e397]
                - cell "Ciudad de México" [ref=e401]
                - cell "0" [ref=e405]
                - cell "2" [ref=e407]
                - cell "10 jun 2026" [ref=e409]
                - cell [ref=e411]
              - row [ref=e412]:
                - cell [ref=e413]:
                  - checkbox "Seleccionar" [ref=e414] [cursor=pointer]
                - cell [ref=e415]:
                  - generic [ref=e416]:
                    - generic [ref=e418]:
                      - generic [aria-hidden] [ref=e419]: VM
                      - link "Ventanas Monterrey" [ref=e420] [cursor=pointer]:
                        - /url: ./record/?id=4
                    - button "Vista previa" [ref=e421] [cursor=pointer]
                - cell [ref=e425]:
                  - link "ventanasmonterrey.com" [ref=e426] [cursor=pointer]:
                    - /url: https://ventanasmonterrey.com
                - cell [ref=e431]:
                  - link "+1 (305) 632-4279" [ref=e432] [cursor=pointer]:
                    - /url: tel:+13056324279
                - cell "Sofía R." [ref=e436]:
                  - generic [ref=e437]:
                    - generic [aria-hidden] [ref=e438]: SR
                    - generic [ref=e439]: Sofía R.
                - cell "Inmobiliaria" [ref=e443]
                - cell "Miami" [ref=e447]
                - cell "35" [ref=e451]
                - cell "4" [ref=e453]
                - cell "26 may 2026" [ref=e455]
                - cell [ref=e457]
              - row [ref=e458]:
                - cell [ref=e459]:
                  - checkbox "Seleccionar" [ref=e460] [cursor=pointer]
                - cell [ref=e461]:
                  - generic [ref=e462]:
                    - generic [ref=e464]:
                      - generic [aria-hidden] [ref=e465]: AS
                      - link "Arquitectura Sierra" [ref=e466] [cursor=pointer]:
                        - /url: ./record/?id=5
                    - button "Vista previa" [ref=e467] [cursor=pointer]
                - cell [ref=e471]:
                  - link "arquitecturasierra.com" [ref=e472] [cursor=pointer]:
                    - /url: https://arquitecturasierra.com
                - cell [ref=e477]:
                  - link "+1 (617) 584-8842" [ref=e478] [cursor=pointer]:
                    - /url: tel:+16175848842
                - cell "Laura M." [ref=e482]:
                  - generic [ref=e483]:
                    - generic [aria-hidden] [ref=e484]: LM
                    - generic [ref=e485]: Laura M.
                - cell "Decoración" [ref=e489]
                - cell "Madrid" [ref=e493]
                - cell "0" [ref=e497]
                - cell "3" [ref=e499]
                - cell "11 may 2026" [ref=e501]
                - cell [ref=e503]
              - row [ref=e504]:
                - cell [ref=e505]:
                  - checkbox "Seleccionar" [ref=e506] [cursor=pointer]
                - cell [ref=e507]:
                  - generic [ref=e508]:
                    - generic [ref=e510]:
                      - generic [aria-hidden] [ref=e511]: RP
                      - link "Reformas Prado" [ref=e512] [cursor=pointer]:
                        - /url: ./record/?id=6
                    - button "Vista previa" [ref=e513] [cursor=pointer]
                - cell [ref=e517]:
                  - link "reformasprado.com" [ref=e518] [cursor=pointer]:
                    - /url: https://reformasprado.com
                - cell [ref=e523]:
                  - link "+52 81 5110 5110" [ref=e524] [cursor=pointer]:
                    - /url: tel:+528151105110
                - cell "Fernando L." [ref=e528]:
                  - generic [ref=e529]:
                    - generic [aria-hidden] [ref=e530]: FL
                    - generic [ref=e531]: Fernando L.
                - cell "Fabricación de vidrio" [ref=e535]
                - cell "Sevilla" [ref=e539]
                - cell "0" [ref=e543]
                - cell "3" [ref=e545]
                - cell "26 abr 2026" [ref=e547]
                - cell [ref=e549]
              - row [ref=e550]:
                - cell [ref=e551]:
                  - checkbox "Seleccionar" [ref=e552] [cursor=pointer]
                - cell [ref=e553]:
                  - generic [ref=e554]:
                    - generic [ref=e556]:
                      - generic [aria-hidden] [ref=e557]: HS
                      - link "Hogar Sol S.L." [ref=e558] [cursor=pointer]:
                        - /url: ./record/?id=7
                    - button "Vista previa" [ref=e559] [cursor=pointer]
                - cell [ref=e563]:
                  - link "hogarsolsl.com" [ref=e564] [cursor=pointer]:
                    - /url: https://hogarsolsl.com
                - cell [ref=e569]:
                  - link "+34 648 453 795" [ref=e570] [cursor=pointer]:
                    - /url: tel:+34648453795
                - cell "Diego G." [ref=e574]:
                  - generic [ref=e575]:
                    - generic [aria-hidden] [ref=e576]: DG
                    - generic [ref=e577]: Diego G.
                - cell "Construcción" [ref=e581]
                - cell "Ciudad de México" [ref=e585]
                - cell "24" [ref=e589]
                - cell "3" [ref=e591]
                - cell "11 abr 2026" [ref=e593]
                - cell [ref=e595]
              - row [ref=e596]:
                - cell [ref=e597]:
                  - checkbox "Seleccionar" [ref=e598] [cursor=pointer]
                - cell [ref=e599]:
                  - generic [ref=e600]:
                    - generic [ref=e602]:
                      - generic [aria-hidden] [ref=e603]: OP
                      - link "Obras Pacífico" [ref=e604] [cursor=pointer]:
                        - /url: ./record/?id=8
                    - button "Vista previa" [ref=e605] [cursor=pointer]
                - cell [ref=e609]:
                  - link "obraspacifico.com" [ref=e610] [cursor=pointer]:
                    - /url: https://obraspacifico.com
                - cell [ref=e615]:
                  - link "+57 1 150 7243" [ref=e616] [cursor=pointer]:
                    - /url: tel:+5711507243
                - cell "Sin asignar" [ref=e620]
                - cell "Arquitectura" [ref=e630]
                - cell "Miami" [ref=e634]
                - cell "0" [ref=e638]
                - cell "4" [ref=e640]
                - cell "27 mar 2026" [ref=e642]
                - cell [ref=e644]
              - row [ref=e645]:
                - cell [ref=e646]:
                  - checkbox "Seleccionar" [ref=e647] [cursor=pointer]
                - cell [ref=e648]:
                  - generic [ref=e649]:
                    - generic [ref=e651]:
                      - generic [aria-hidden] [ref=e652]: IC
                      - link "Interiores Castilla S.A. de C.V." [ref=e653] [cursor=pointer]:
                        - /url: ./record/?id=9
                    - button "Vista previa" [ref=e654] [cursor=pointer]
                - cell [ref=e658]:
                  - link "interiorescastillasadecv.com" [ref=e659] [cursor=pointer]:
                    - /url: https://interiorescastillasadecv.com
                - cell [ref=e664]:
                  - link "+34 910 875 777" [ref=e665] [cursor=pointer]:
                    - /url: tel:+34910875777
                - cell "Sofía R." [ref=e669]:
                  - generic [ref=e670]:
                    - generic [aria-hidden] [ref=e671]: SR
                    - generic [ref=e672]: Sofía R.
                - cell "Reformas" [ref=e676]
                - cell "Madrid" [ref=e680]
                - cell "0" [ref=e684]
                - cell "2" [ref=e686]
                - cell "12 mar 2026" [ref=e688]
                - cell [ref=e690]
              - row [ref=e691]:
                - cell [ref=e692]:
                  - checkbox "Seleccionar" [ref=e693] [cursor=pointer]
                - cell [ref=e694]:
                  - generic [ref=e695]:
                    - generic [ref=e697]:
                      - generic [aria-hidden] [ref=e698]: FD
                      - link "Fachadas del Sur" [ref=e699] [cursor=pointer]:
                        - /url: ./record/?id=10
                    - button "Vista previa" [ref=e700] [cursor=pointer]
                - cell [ref=e704]:
                  - link "fachadasdelsur.com" [ref=e705] [cursor=pointer]:
                    - /url: https://fachadasdelsur.com
                - cell [ref=e710]:
                  - link "+34 601 625 175" [ref=e711] [cursor=pointer]:
                    - /url: tel:+34601625175
                - cell "Laura M." [ref=e715]:
                  - generic [ref=e716]:
                    - generic [aria-hidden] [ref=e717]: LM
                    - generic [ref=e718]: Laura M.
                - cell "Inmobiliaria" [ref=e722]
                - cell "Sevilla" [ref=e726]
                - cell "35" [ref=e730]
                - cell "4" [ref=e732]
                - cell "25 feb 2026" [ref=e734]
                - cell [ref=e736]
              - row [ref=e737]:
                - cell [ref=e738]:
                  - checkbox "Seleccionar" [ref=e739] [cursor=pointer]
                - cell [ref=e740]:
                  - generic [ref=e741]:
                    - generic [ref=e743]:
                      - generic [aria-hidden] [ref=e744]: AL
                      - link "Aluminios Luz" [ref=e745] [cursor=pointer]:
                        - /url: ./record/?id=11
                    - button "Vista previa" [ref=e746] [cursor=pointer]
                - cell [ref=e750]:
                  - link "aluminiosluz.com" [ref=e751] [cursor=pointer]:
                    - /url: https://aluminiosluz.com
                - cell [ref=e756]:
                  - link "+52 81 1106 1106" [ref=e757] [cursor=pointer]:
                    - /url: tel:+528111061106
                - cell "Fernando L." [ref=e761]:
                  - generic [ref=e762]:
                    - generic [aria-hidden] [ref=e763]: FL
                    - generic [ref=e764]: Fernando L.
                - cell "Decoración" [ref=e768]
                - cell "Ciudad de México" [ref=e772]
                - cell "0" [ref=e776]
                - cell "4" [ref=e778]
                - cell "10 feb 2026" [ref=e780]
                - cell [ref=e782]
              - row [ref=e783]:
                - cell [ref=e784]:
                  - checkbox "Seleccionar" [ref=e785] [cursor=pointer]
                - cell [ref=e786]:
                  - generic [ref=e787]:
                    - generic [ref=e789]:
                      - generic [aria-hidden] [ref=e790]: ML
                      - link "Mamparas Levante" [ref=e791] [cursor=pointer]:
                        - /url: ./record/?id=12
                    - button "Vista previa" [ref=e792] [cursor=pointer]
                - cell [ref=e796]:
                  - link "mamparaslevante.com" [ref=e797] [cursor=pointer]:
                    - /url: https://mamparaslevante.com
                - cell [ref=e802]:
                  - link "+1 (617) 915-8231" [ref=e803] [cursor=pointer]:
                    - /url: tel:+16179158231
                - cell "Diego G." [ref=e807]:
                  - generic [ref=e808]:
                    - generic [aria-hidden] [ref=e809]: DG
                    - generic [ref=e810]: Diego G.
                - cell "Fabricación de vidrio" [ref=e814]
                - cell "Miami" [ref=e818]
                - cell "0" [ref=e822]
                - cell "4" [ref=e824]
                - cell "26 ene 2026" [ref=e826]
                - cell [ref=e828]
              - row [ref=e829]:
                - cell [ref=e830]:
                  - checkbox "Seleccionar" [ref=e831] [cursor=pointer]
                - cell [ref=e832]:
                  - generic [ref=e833]:
                    - generic [ref=e835]:
                      - generic [aria-hidden] [ref=e836]: CB
                      - link "Cerramientos Bajío" [ref=e837] [cursor=pointer]:
                        - /url: ./record/?id=13
                    - button "Vista previa" [ref=e838] [cursor=pointer]
                - cell [ref=e842]:
                  - link "cerramientosbajio.com" [ref=e843] [cursor=pointer]:
                    - /url: https://cerramientosbajio.com
                - cell [ref=e848]:
                  - link "+57 1 461 3238" [ref=e849] [cursor=pointer]:
                    - /url: tel:+5714613238
                - cell "Sin asignar" [ref=e853]
                - cell "Construcción" [ref=e863]
                - cell "Madrid" [ref=e867]
                - cell "35" [ref=e871]
                - cell "3" [ref=e873]
                - cell "11 ene 2026" [ref=e875]
                - cell [ref=e877]
              - row [ref=e878]:
                - cell [ref=e879]:
                  - checkbox "Seleccionar" [ref=e880] [cursor=pointer]
                - cell [ref=e881]:
                  - generic [ref=e882]:
                    - generic [ref=e884]:
                      - generic [aria-hidden] [ref=e885]: GC
                      - link "Grupo Costa S.L." [ref=e886] [cursor=pointer]:
                        - /url: ./record/?id=14
                    - button "Vista previa" [ref=e887] [cursor=pointer]
                - cell [ref=e891]:
                  - link "grupocostasl.com" [ref=e892] [cursor=pointer]:
                    - /url: https://grupocostasl.com
                - cell [ref=e897]:
                  - link "+34 680 580 643" [ref=e898] [cursor=pointer]:
                    - /url: tel:+34680580643
                - cell "Sofía R." [ref=e902]:
                  - generic [ref=e903]:
                    - generic [aria-hidden] [ref=e904]: SR
                    - generic [ref=e905]: Sofía R.
                - cell "Arquitectura" [ref=e909]
                - cell "Sevilla" [ref=e913]
                - cell "0" [ref=e917]
                - cell "3" [ref=e919]
                - cell "27 dic 2025" [ref=e921]
                - cell [ref=e923]
              - row [ref=e924]:
                - cell [ref=e925]:
                  - checkbox "Seleccionar" [ref=e926] [cursor=pointer]
                - cell [ref=e927]:
                  - generic [ref=e928]:
                    - generic [ref=e930]:
                      - generic [aria-hidden] [ref=e931]: IV
                      - link "Ingeniería Vega" [ref=e932] [cursor=pointer]:
                        - /url: ./record/?id=15
                    - button "Vista previa" [ref=e933] [cursor=pointer]
                - cell [ref=e937]:
                  - link "ingenieriavega.com" [ref=e938] [cursor=pointer]:
                    - /url: https://ingenieriavega.com
                - cell [ref=e943]:
                  - link "+34 693 174 974" [ref=e944] [cursor=pointer]:
                    - /url: tel:+34693174974
                - cell "Laura M." [ref=e948]:
                  - generic [ref=e949]:
                    - generic [aria-hidden] [ref=e950]: LM
                    - generic [ref=e951]: Laura M.
                - cell "Reformas" [ref=e955]
                - cell "Ciudad de México" [ref=e959]
                - cell "0" [ref=e963]
                - cell "4" [ref=e965]
                - cell "12 dic 2025" [ref=e967]
                - cell [ref=e969]
              - row [ref=e970]:
                - cell [ref=e971]:
                  - checkbox "Seleccionar" [ref=e972] [cursor=pointer]
                - cell [ref=e973]:
                  - generic [ref=e974]:
                    - generic [ref=e976]:
                      - generic [aria-hidden] [ref=e977]: DR
                      - link "Diseño Río" [ref=e978] [cursor=pointer]:
                        - /url: ./record/?id=16
                    - button "Vista previa" [ref=e979] [cursor=pointer]
                - cell [ref=e983]:
                  - link "disenorio.com" [ref=e984] [cursor=pointer]:
                    - /url: https://disenorio.com
                - cell [ref=e989]:
                  - link "+34 950 853 182" [ref=e990] [cursor=pointer]:
                    - /url: tel:+34950853182
                - cell "Fernando L." [ref=e994]:
                  - generic [ref=e995]:
                    - generic [aria-hidden] [ref=e996]: FL
                    - generic [ref=e997]: Fernando L.
                - cell "Inmobiliaria" [ref=e1001]
                - cell "Miami" [ref=e1005]
                - cell "23" [ref=e1009]
                - cell "3" [ref=e1011]
                - cell "27 nov 2025" [ref=e1013]
                - cell [ref=e1015]
              - row [ref=e1016]:
                - cell [ref=e1017]:
                  - checkbox "Seleccionar" [ref=e1018] [cursor=pointer]
                - cell [ref=e1019]:
                  - generic [ref=e1020]:
                    - generic [ref=e1022]:
                      - generic [aria-hidden] [ref=e1023]: PC
                      - link "Promociones Central" [ref=e1024] [cursor=pointer]:
                        - /url: ./record/?id=17
                    - button "Vista previa" [ref=e1025] [cursor=pointer]
                - cell [ref=e1029]:
                  - link "promocionescentral.com" [ref=e1030] [cursor=pointer]:
                    - /url: https://promocionescentral.com
                - cell [ref=e1035]:
                  - link "+1 (305) 691-7081" [ref=e1036] [cursor=pointer]:
                    - /url: tel:+13056917081
                - cell "Diego G." [ref=e1040]:
                  - generic [ref=e1041]:
                    - generic [aria-hidden] [ref=e1042]: DG
                    - generic [ref=e1043]: Diego G.
                - cell "Decoración" [ref=e1047]
                - cell "Madrid" [ref=e1051]
                - cell "0" [ref=e1055]
                - cell "2" [ref=e1057]
                - cell "12 nov 2025" [ref=e1059]
                - cell [ref=e1061]
              - row [ref=e1062]:
                - cell [ref=e1063]:
                  - checkbox "Seleccionar" [ref=e1064] [cursor=pointer]
                - cell [ref=e1065]:
                  - generic [ref=e1066]:
                    - generic [ref=e1068]:
                      - generic [aria-hidden] [ref=e1069]: CV
                      - link "Carpintería Valle S.A. de C.V." [ref=e1070] [cursor=pointer]:
                        - /url: ./record/?id=18
                    - button "Vista previa" [ref=e1071] [cursor=pointer]
                - cell [ref=e1075]:
                  - link "carpinteriavallesadecv.com" [ref=e1076] [cursor=pointer]:
                    - /url: https://carpinteriavallesadecv.com
                - cell [ref=e1081]:
                  - link "+52 55 7906 7906" [ref=e1082] [cursor=pointer]:
                    - /url: tel:+525579067906
                - cell "Sin asignar" [ref=e1086]
                - cell "Fabricación de vidrio" [ref=e1096]
                - cell "Sevilla" [ref=e1100]
                - cell "0" [ref=e1104]
                - cell "4" [ref=e1106]
                - cell "28 oct 2025" [ref=e1108]
                - cell [ref=e1110]
              - row [ref=e1111]:
                - cell [ref=e1112]:
                  - checkbox "Seleccionar" [ref=e1113] [cursor=pointer]
                - cell [ref=e1114]:
                  - generic [ref=e1115]:
                    - generic [ref=e1117]:
                      - generic [aria-hidden] [ref=e1118]: CA
                      - link "Cristales Alba" [ref=e1119] [cursor=pointer]:
                        - /url: ./record/?id=19
                    - button "Vista previa" [ref=e1120] [cursor=pointer]
                - cell [ref=e1124]:
                  - link "cristalesalba.com" [ref=e1125] [cursor=pointer]:
                    - /url: https://cristalesalba.com
                - cell [ref=e1130]:
                  - link "+52 81 2276 2276" [ref=e1131] [cursor=pointer]:
                    - /url: tel:+528122762276
                - cell "Sofía R." [ref=e1135]:
                  - generic [ref=e1136]:
                    - generic [aria-hidden] [ref=e1137]: SR
                    - generic [ref=e1138]: Sofía R.
                - cell "Construcción" [ref=e1142]
                - cell "Ciudad de México" [ref=e1146]
                - cell "35" [ref=e1150]
                - cell "4" [ref=e1152]
                - cell "13 oct 2025" [ref=e1154]
                - cell [ref=e1156]
              - row [ref=e1157]:
                - cell [ref=e1158]:
                  - checkbox "Seleccionar" [ref=e1159] [cursor=pointer]
                - cell [ref=e1160]:
                  - generic [ref=e1161]:
                    - generic [ref=e1163]:
                      - generic [aria-hidden] [ref=e1164]: VM
                      - link "Vidrios Mar" [ref=e1165] [cursor=pointer]:
                        - /url: ./record/?id=20
                    - button "Vista previa" [ref=e1166] [cursor=pointer]
                - cell [ref=e1170]:
                  - link "vidriosmar.com" [ref=e1171] [cursor=pointer]:
                    - /url: https://vidriosmar.com
                - cell [ref=e1176]:
                  - link "+1 (617) 152-1551" [ref=e1177] [cursor=pointer]:
                    - /url: tel:+16171521551
                - cell "Laura M." [ref=e1181]:
                  - generic [ref=e1182]:
                    - generic [aria-hidden] [ref=e1183]: LM
                    - generic [ref=e1184]: Laura M.
                - cell "Arquitectura" [ref=e1188]
                - cell "Miami" [ref=e1192]
                - cell "0" [ref=e1196]
                - cell "4" [ref=e1198]
                - cell "28 sep 2025" [ref=e1200]
                - cell [ref=e1202]
              - row [ref=e1203]:
                - cell [ref=e1204]:
                  - checkbox "Seleccionar" [ref=e1205] [cursor=pointer]
                - cell [ref=e1206]:
                  - generic [ref=e1207]:
                    - generic [ref=e1209]:
                      - generic [aria-hidden] [ref=e1210]: CA
                      - link "Construcciones Atlántico S.L." [ref=e1211] [cursor=pointer]:
                        - /url: ./record/?id=21
                    - button "Vista previa" [ref=e1212] [cursor=pointer]
                - cell [ref=e1216]:
                  - link "construccionesatlanticosl.com" [ref=e1217] [cursor=pointer]:
                    - /url: https://construccionesatlanticosl.com
                - cell [ref=e1222]:
                  - link "+34 974 779 961" [ref=e1223] [cursor=pointer]:
                    - /url: tel:+34974779961
                - cell "Fernando L." [ref=e1227]:
                  - generic [ref=e1228]:
                    - generic [aria-hidden] [ref=e1229]: FL
                    - generic [ref=e1230]: Fernando L.
                - cell "Reformas" [ref=e1234]
                - cell "Madrid" [ref=e1238]
                - cell "0" [ref=e1242]
                - cell "2" [ref=e1244]
                - cell "13 sep 2025" [ref=e1246]
                - cell [ref=e1248]
              - row [ref=e1249]:
                - cell [ref=e1250]:
                  - checkbox "Seleccionar" [ref=e1251] [cursor=pointer]
                - cell [ref=e1252]:
                  - generic [ref=e1253]:
                    - generic [ref=e1255]:
                      - generic [aria-hidden] [ref=e1256]: VA
                      - link "Ventanas Andina" [ref=e1257] [cursor=pointer]:
                        - /url: ./record/?id=22
                    - button "Vista previa" [ref=e1258] [cursor=pointer]
                - cell [ref=e1262]:
                  - link "ventanasandina.com" [ref=e1263] [cursor=pointer]:
                    - /url: https://ventanasandina.com
                - cell [ref=e1268]:
                  - link "+34 669 073 752" [ref=e1269] [cursor=pointer]:
                    - /url: tel:+34669073752
                - cell "Diego G." [ref=e1273]:
                  - generic [ref=e1274]:
                    - generic [aria-hidden] [ref=e1275]: DG
                    - generic [ref=e1276]: Diego G.
                - cell "Inmobiliaria" [ref=e1280]
                - cell "Sevilla" [ref=e1284]
                - cell "35" [ref=e1288]
                - cell "5" [ref=e1290]
                - cell "29 ago 2025" [ref=e1292]
                - cell [ref=e1294]
              - row [ref=e1295]:
                - cell [ref=e1296]:
                  - checkbox "Seleccionar" [ref=e1297] [cursor=pointer]
                - cell [ref=e1298]:
                  - generic [ref=e1299]:
                    - generic [ref=e1301]:
                      - generic [aria-hidden] [ref=e1302]: AN
                      - link "Arquitectura Norte" [ref=e1303] [cursor=pointer]:
                        - /url: ./record/?id=23
                    - button "Vista previa" [ref=e1304] [cursor=pointer]
                - cell [ref=e1308]:
                  - link "arquitecturanorte.com" [ref=e1309] [cursor=pointer]:
                    - /url: https://arquitecturanorte.com
                - cell [ref=e1314]:
                  - link "+52 55 9862 9862" [ref=e1315] [cursor=pointer]:
                    - /url: tel:+525598629862
                - cell "Sin asignar" [ref=e1319]
                - cell "Decoración" [ref=e1329]
                - cell "Ciudad de México" [ref=e1333]
                - cell "0" [ref=e1337]
                - cell "4" [ref=e1339]
                - cell "14 ago 2025" [ref=e1341]
                - cell [ref=e1343]
              - row [ref=e1344]:
                - cell [ref=e1345]:
                  - checkbox "Seleccionar" [ref=e1346] [cursor=pointer]
                - cell [ref=e1347]:
                  - generic [ref=e1348]:
                    - generic [ref=e1350]:
                      - generic [aria-hidden] [ref=e1351]: RD
                      - link "Reformas Delta" [ref=e1352] [cursor=pointer]:
                        - /url: ./record/?id=24
                    - button "Vista previa" [ref=e1353] [cursor=pointer]
                - cell [ref=e1357]:
                  - link "reformasdelta.com" [ref=e1358] [cursor=pointer]:
                    - /url: https://reformasdelta.com
                - cell [ref=e1363]:
                  - link "+1 (305) 318-6899" [ref=e1364] [cursor=pointer]:
                    - /url: tel:+13053186899
                - cell "Sofía R." [ref=e1368]:
                  - generic [ref=e1369]:
                    - generic [aria-hidden] [ref=e1370]: SR
                    - generic [ref=e1371]: Sofía R.
                - cell "Fabricación de vidrio" [ref=e1375]
                - cell "Miami" [ref=e1379]
                - cell "0" [ref=e1383]
                - cell "1" [ref=e1385]
                - cell "30 jul 2025" [ref=e1387]
                - cell [ref=e1389]
              - row [ref=e1390]:
                - cell [ref=e1391]:
                  - checkbox "Seleccionar" [ref=e1392] [cursor=pointer]
                - cell [ref=e1393]:
                  - generic [ref=e1394]:
                    - generic [ref=e1396]:
                      - generic [aria-hidden] [ref=e1397]: HI
                      - link "Hogar Ibérica" [ref=e1398] [cursor=pointer]:
                        - /url: ./record/?id=25
                    - button "Vista previa" [ref=e1399] [cursor=pointer]
                - cell [ref=e1403]:
                  - link "hogariberica.com" [ref=e1404] [cursor=pointer]:
                    - /url: https://hogariberica.com
                - cell [ref=e1409]:
                  - link "+1 (617) 269-1462" [ref=e1410] [cursor=pointer]:
                    - /url: tel:+16172691462
                - cell "Laura M." [ref=e1414]:
                  - generic [ref=e1415]:
                    - generic [aria-hidden] [ref=e1416]: LM
                    - generic [ref=e1417]: Laura M.
                - cell "Construcción" [ref=e1421]
                - cell "Madrid" [ref=e1425]
                - cell "23" [ref=e1429]
                - cell "3" [ref=e1431]
                - cell "15 jul 2025" [ref=e1433]
                - cell [ref=e1435]
          - navigation "Paginación" [ref=e1437]:
            - button "‹ Anterior" [disabled] [ref=e1438]
            - generic [ref=e1439]:
              - button "1" [ref=e1440] [cursor=pointer]
              - button "2" [ref=e1441] [cursor=pointer]
            - button "Siguiente ›" [ref=e1442] [cursor=pointer]
            - button "25 por página" [ref=e1444] [cursor=pointer]
        - generic [ref=e1446]:
          - generic [ref=e1447]: 36 empresas
          - generic [ref=e1448]:
            - button "Actualizar" [ref=e1449] [cursor=pointer]
            - button "Exportar" [ref=e1453] [cursor=pointer]
            - generic [ref=e1457]:
              - button "Deshacer cambio de columnas" [disabled] [ref=e1458]
              - button "Clonar vista" [ref=e1462] [cursor=pointer]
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