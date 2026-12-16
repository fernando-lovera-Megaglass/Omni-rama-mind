# Workflows (automatización)

Fuente: https://knowledge.hubspot.com/es/workflows/create-workflows

## Creación

- Tres vías: **desde cero**, **con IA** (Breeze, prompt tipo «Cuando [esto ocurra], entonces [haga esto]»), o **desde plantilla** (biblioteca filtrable por plan y objetivo).
- El tipo de objeto del workflow se elige con los desencadenantes (contactos, negocios, tickets, cotizaciones, contratos, etc.; algunos requieren suscripciones concretas).

## Desencadenantes de inscripción

Tipos: **basados en filtros**, **basados en eventos**, **basados en calendario** (programados, con frecuencia), **webhooks**. También inscripción **manual**.

## Reinscripción y desinscripción

- Por defecto un registro se inscribe **solo la primera vez** que cumple los criterios.
- Reinscripción: se activa por desencadenante concreto (pestaña Ajustes). Un registro **no puede reinscribirse mientras siga inscrito**; debe completar el workflow primero.
- Criterios de desinscripción configurables.

## Acciones

- Se añaden con el icono «+»: enviar correo, crear/actualizar registros, **crear tarea**, asignar propietario, inscribir/desinscribir en secuencias, asociar registros, notificaciones internas, etc. (las disponibles dependen de la suscripción; las bloqueadas llevan candado).
- **Variables de datos** (panel de datos) para insertar valores de otros objetos en la acción.
- Se puede hacer referencia a **registros creados antes en el mismo workflow**.
- Acciones como **marcador de posición**: se guardan sin configurar, pero hay que completarlas antes de activar.
- Clonar o mover acciones; comentarios en acciones.

## Editor

- **Minimapa** para workflows grandes (mostrar/ocultar arriba a la izquierda; las acciones con problemas se resaltan en amarillo).
- **Deshacer/rehacer** cambios de los últimos 30 días (no aplica a código personalizado).

## Activación («Revisar y publicar»)

- Opción clave: **inscribir los registros existentes** que ya cumplen los criterios, o **solo los futuros**.
- El conteo de existentes es **estimado** (lista estática para el número exacto).
- Nombre y descripción autogenerados por IA si faltan.
- En workflows programados, los existentes no inscritos al activar podrán inscribirse en la siguiente ejecución programada si siguen cumpliendo.

## Historial y retención

- Datos de acciones de alto nivel: **90 días**. Historial de inscripción: **6 meses**. Datos históricos agregados para filtros: **más de 2 años**.

## Permisos

- Ver / Editar / Publicar / Eliminar / **Inscribir manualmente** (permiso separado; quien tiene Editar pero no Inscribir no puede inscribir registros ni al activar).

## Interacción con reglas de pipeline

- Los workflows **pueden omitir las reglas de pipeline** (excepto la aprobación de negocios).
