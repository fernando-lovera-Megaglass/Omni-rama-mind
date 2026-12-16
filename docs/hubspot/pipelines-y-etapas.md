# Pipelines y etapas

Fuentes:
- https://knowledge.hubspot.com/es/object-settings/set-up-and-customize-pipelines
- https://knowledge.hubspot.com/es/object-settings/set-up-pipeline-rules

## Conceptos

- Un pipeline es un proceso visto como **etapas**; cada etapa señala dónde está un registro en el proceso.
- Objetos con pipeline: negocios, tickets, leads, tareas, citas, pedidos, proyectos, servicios, objetos personalizados, usuarios.
- Las **tareas** solo tienen un pipeline predeterminado, sin lógica condicional.
- En **tickets**, las etapas se llaman **estados** (mismo concepto).

## Etapas predeterminadas clave

- **Negocios (Pipeline de ventas)**: Cita programada (20%), Cualificado para comprar (40%), Presentación programada (60%), Comprado por el decisor (80%), Contrato enviado (90%), **Cierre ganado (100%, Ganado)**, **Cierre perdido (0%, Perdido)**. La probabilidad de etapa determina el importe ponderado del tablero (total de la etapa × probabilidad). Los informes de ventas **requieren** etapas Ganado y Perdido.
- **Tickets (Pipeline de soporte)**: Nuevo, En espera de contacto, En espera de nosotros, Cerrado.
- **Tareas**: Sin iniciar, En curso, En espera, Finalizada, Aplazada.
- **Leads**: Nuevo, Intentando, Conectado, Calificado, Descalificado.

## Gestión de pipelines

- Crear: Configuración → Gestión de datos → Objetos → [objeto] → pestaña **Pipelines** → «Crear pipeline» (desde cero o **clonando** uno existente: copia reglas, automatizaciones, propiedades condicionales, etiquetas y acceso).
- Acciones por pipeline: cambiar nombre, **reordenar** (arrastrar), **gestionar acceso** (restringir por equipo, Pro+), clonar, eliminar (no se puede eliminar si contiene registros o está referenciado).
- Cada pipeline puede tener **color** propio (aplicado a la propiedad Pipeline).
- Recomendación oficial: no crear pipelines separados si el proceso es el mismo; usar **permisos por equipo** en su lugar.

## Gestión de etapas

- Añadir: «+ Agregar etapa»; en todos los objetos salvo negocios se marca **Abierto/Cerrado**; en negocios se asigna **probabilidad** (valores predefinidos o personalizados).
- Renombrar inline, **reordenar arrastrando**, indicador de **color por etapa**, nombre interno visible (icono código) para integraciones/API.
- Eliminar: la columna «Utilizado en» muestra referencias que bloquean el borrado.

## Propiedades condicionales de etapa

- Se configuran por etapa: al crear o mover un registro a esa etapa, aparecen **propiedades dependientes** (con operadores como «es igual a», «es cualquiera de», «es conocido»).
- Cada propiedad dependiente puede ser **Obligatoria** (bloquea crear/actualizar hasta darle valor).
- Las propiedades de solo lectura (cálculo, puntuación) **no** pueden ser condicionales.
- Las propiedades dependientes se **reordenan arrastrando** y se muestran en ese orden en el formulario.

## Reglas de pipeline

Fuente: set-up-pipeline-rules. Disponibles:
- **Limitar creación** de registros a etapas concretas.
- **Impedir saltarse etapas** (avance secuencial).
- **Impedir retroceso** de etapa.
- **Controlar edición** de registros según la etapa.
- **Aprobación de negocios** al mover a ciertas etapas (Enterprise).
- Requerir negocio asociado al calificar un lead.

Alcance: aplican en edición manual, móvil, integraciones y API. **Excepciones**: los workflows y los superadministradores pueden omitirlas (salvo la aprobación de negocios).
