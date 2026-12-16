# Usuarios y permisos

Fuente: https://knowledge.hubspot.com/es/user-management/hubspot-user-permissions-guide

## Permisos por objeto CRM (matriz básica)

Para contactos, empresas, negocios, tickets, tareas, correos, reuniones, llamadas, notas, leads, objetos personalizados:

- **Ver**: Todos / De su equipo / Suyos (+ casilla «Sin asignar»).
- **Editar**: Todos / De su equipo / Suyos / Ninguno (+ «Sin asignar»). Con Editar también se puede combinar (beta) y **borrar actividades** del registro.
- **Crear**: interruptor (incluye creación por importación directa, pero **no** registros creados por workflows, formularios, bandeja o integraciones).
- **Eliminar**: Todos / De su equipo / Suyos / Ninguno (+ «Sin asignar»).
- **Combinar** (contactos, empresas, negocios, tickets, objetos personalizados): mismo alcance.

Matices:
- Los permisos de propiedad se basan en las **propiedades de propietario** (predeterminadas y personalizadas de tipo usuario).
- «De su equipo» cubre registros cuyo propietario pertenece a cualquiera de los equipos asignados del usuario.
- Con solo «Ver» se pueden **crear notas y tareas**, pero editar actividades o comunicarse requiere el permiso **Comunicar**.

## Herramientas CRM

- **Comunicar** (alcance Todos/Equipo/Suyos/Ninguno): asociar correos, llamadas y reuniones a registros.
- **Eliminación masiva** (separada de Eliminar individual).
- **Importar** y **Exportar** (con **Exportar sin aprobación** y **Aprobar exportaciones** como permisos propios).
- **Editar asociaciones**.
- **Crear vistas de CRM** (por defecto activo para todos).
- **Personalizar el diseño de la página de registro**.
- **Enriquecer registros**.

## Cuenta (administración)

- **Editar ajustes de propiedades**: también da acceso a crear/editar **pipelines y etapas**.
- **Acceso al correo electrónico personal** (conectar bandeja, páginas de programación, extensión).
- **Borrar contactos permanentemente** (además del permiso Eliminar).
- Marketplace de aplicaciones y plantillas, ajustes del sitio web, etc.

## Ventas / Servicio

- Acceso a ventas → plantillas, documentos, páginas de programación.
- **Secuencias**: Ver / Editar / Eliminar / Gestionar contenido privado / **Inscripción masiva**.
- **Previsión**: propias / de su equipo.

## Automatización

- Workflows: Ver / Editar / Publicar / Eliminar / **Inscribir** (permiso separado para inscribir registros manualmente).

## Informes

- Ver / Editar / Crear-propio / **Admin** (anula el resto).
