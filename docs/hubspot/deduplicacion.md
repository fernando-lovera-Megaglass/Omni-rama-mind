# Deduplicación de registros

Fuente: https://knowledge.hubspot.com/es/records/deduplication-of-records

## Deduplicación automática

- **Contactos**: por **dirección de correo electrónico**.
- **Empresas**: por **dominio principal**.
- También por **ID de registro** y hasta **10 propiedades de valor único** por objeto (configurables).

## Herramienta «Gestionar duplicados»

- Acceso: menú **Acciones** en las páginas de índice de Contactos o Empresas.
- Propone pares de posibles duplicados comparando:
  - **Contactos**: nombre, apellidos, email, país IP, teléfono, código postal, empresa.
  - **Empresas**: dominio, nombre, país, teléfono, sector.
- Permite revisar par a par y **fusionar**.

## Criterios de fusión (qué valor prevalece)

- Interacción más reciente / más antigua.
- Registro creado primero / último.
- Actualización más reciente.

## Importación y duplicados

- Si una fila importada **no trae email (contactos) ni dominio (empresas)**, HubSpot **crea un registro nuevo por fila** (no hay base para deduplicar).
- Con email/dominio presente, la importación **actualiza** el registro existente en lugar de duplicarlo.
- El **ID de registro prevalece** sobre cualquier otro identificador al importar.
- (Beta) Revisión de duplicados en importación: tabla comparativa Registro resultante / HubSpot / CSV con regla de fusión elegible.

## Permisos

- «Combinar» es un permiso separado por objeto (Todos / De su equipo / Suyos / Ninguno), con opción «Sin asignar». Los usuarios con permiso Editar también pueden combinar (beta).
