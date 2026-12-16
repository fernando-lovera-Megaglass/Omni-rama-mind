# Asociaciones entre registros

Fuente: https://knowledge.hubspot.com/es/records/associate-records

## Modelo

- Las asociaciones son **siempre bidireccionales**: si A está asociado a B, B también a A. Se ven en la **barra lateral derecha** del registro (tarjetas de asociación por objeto).
- Se pueden asociar objetos distintos (contacto↔empresa, ticket↔negocio) o el mismo objeto (contacto↔contacto, p. ej. colegas).
- Un registro puede tener **varias asociaciones al mismo objeto** (un contacto asesor en una empresa y empleado en otra).

## Empresa principal

- Etiqueta **«Primaria»** unidireccional hacia la empresa.
- En contactos, la **primera empresa asociada** queda como principal por defecto; si solo hay una, es principal obligatoriamente y no se puede quitar la etiqueta sin elegir otra.
- Efectos de ser principal: aparece en las columnas «Empresa (principal)»; las **actividades de la cronología se asocian automáticamente** a la empresa principal; la sincronización de etapa del ciclo de vida solo actualiza la principal; la referencian segmentos, workflows, informes y tokens.
- En tickets: se asocia automáticamente la empresa principal del contacto asociado (configurable).

## Crear asociaciones

- Desde el registro: tarjeta del objeto → «+ Añadir [objeto]» → **Crear nuevo** o **Asociar existente** (buscar + casillas).
- Al asociar empresas adicionales: opción **«Establecer como empresa principal»** o «Reemplazar a X como principal» (la anterior queda asociada pero sin etiqueta).
- **En bloque**: importación (uno o dos archivos), API, vinculación automática por dominio empresa-contacto, workflows.

## Etiquetas de asociación (Pro+)

- Describen la relación (p. ej. «asesor», «mánager»). Se añaden al asociar o después («Editar etiquetas de asociación» en el menú ⋯ del registro asociado).

## Ver y revisar

- En la página de índice: icono de expandir en la fila muestra los asociados en **tabla anidada** (vista previa, edición masiva).
- Historial: Acciones → **«Ver historial de asociaciones»** (filtro por objeto, origen del cambio, fecha, detalle par a par).
- **Revisar/eliminar masivamente**: seleccionar hasta 100 registros → «Revisar asociaciones» → filtrar por tipo/etiqueta → seleccionar → **Disociar** (pide escribir el número para confirmar).

## Permisos

- «Editar asociaciones» es un permiso separado; sin él no se pueden modificar asociaciones existentes (sí añadir al crear un registro).
