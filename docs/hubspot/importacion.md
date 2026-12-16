# Importación de datos

Fuentes:
- https://knowledge.hubspot.com/es/import-and-export/understand-the-import-tool
- https://knowledge.hubspot.com/es/import-and-export/import-records-for-a-single-object
- https://knowledge.hubspot.com/es/import-and-export/import-objects
- https://knowledge.hubspot.com/es/import-and-export/set-up-your-import-file
- https://knowledge.hubspot.com/es/import-and-export/sample-import-files
- https://knowledge.hubspot.com/es/import-and-export/view-and-analyze-previous-imports

## Acceso y flujo

- Entrada: **Gestión de datos › Integración de datos › Importar datos** (también desde las páginas de índice de cada objeto).
- Flujo: subir archivo (o archivos) → mapear columnas a propiedades → revisar → confirmar.
- Archivos de ejemplo descargables por objeto (sample-import-files).

## Identificadores únicos (cómo decide crear vs actualizar)

- **ID de registro**: prevalece sobre cualquier otro identificador.
- Contactos: **email**. Empresas: **dominio**. Objetos sin identificador único estándar: propiedad de valor único elegida al importar.
- Sin identificador en la fila → **crea registro nuevo** por fila (ver deduplicacion.md).

## Control de sobrescritura

- Por propiedad, casilla **«No sobrescribir»**: si el registro existente ya tiene valor en esa propiedad, la importación no lo pisa (solo rellena vacíos).

## Asociaciones por importación

- **Un archivo** (objetos mezclados o un solo objeto con columnas de asociación) o **dos archivos con una columna común** para emparejar.
- **Etiquetas de asociación**: se indican con «;» para múltiples valores/etiquetas en una celda.

## Limitaciones conocidas

- **Correos, reuniones, notas y tareas no se actualizan por importación** (solo se crean).
- (Beta) Revisión de duplicados durante la importación con tabla comparativa y regla de fusión elegible.

## Historial

- «Ver y analizar importaciones anteriores»: listado de importaciones con estado, errores descargables y posibilidad de revisar qué registros creó/actualizó cada una.
