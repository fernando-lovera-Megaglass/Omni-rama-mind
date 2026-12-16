# Playbook de HubSpot — referencia funcional para Omni

Destilado de la documentación oficial de HubSpot (knowledge.hubspot.com/es, consultada en diciembre de 2026). Sirve como **fuente de verdad funcional**: cómo se comporta HubSpot por módulo, para que las instrucciones al constructor citen comportamientos concretos en vez de descripciones vagas.

**Importante (régimen vigente):** Omni NO copia la UI de HubSpot. El estilo visual vive en `app/DESIGN.md`. Este playbook describe **comportamiento y lógica de producto** (qué hace cada función, qué reglas aplica, qué opciones ofrece), no apariencia. Se usa para decidir QUÉ construir y con qué reglas; el CÓMO se ve lo manda DESIGN.md.

## Cómo citar este playbook en instrucciones al constructor

Formato: `Según docs/hubspot/<archivo>.md, sección "<sección>": <comportamiento a implementar>`. Ejemplo:

> Según docs/hubspot/vistas-y-filtros.md, sección "Vistas guardadas": los cambios de filtros en una vista se autoguardan por perfil; implementa ese autoguardado en las vistas de Omni.

## Módulos

| Archivo | Qué cubre |
|---|---|
| vistas-y-filtros.md | Vistas guardadas, filtros avanzados/rápidos, edición de columnas, pestañas fijadas, compartir vistas |
| propiedades.md | Creación/edición de propiedades, tipos de campo, valores por defecto, clonado, restricciones |
| pipelines-y-etapas.md | Pipelines, etapas predeterminadas por objeto, probabilidades, propiedades condicionales de etapa, reglas de pipeline |
| deduplicacion.md | Deduplicación automática y manual, herramienta Gestionar duplicados, criterios de fusión |
| importacion.md | Herramienta de importación, identificadores únicos, "no sobrescribir", asociaciones por importación |
| asociaciones.md | Asociaciones bidireccionales, empresa principal, etiquetas de asociación, revisión masiva |
| actividades-tareas.md | Tareas (tipos, prioridad, colas, recordatorios, recurrentes, predeterminados) |
| secuencias.md | Secuencias: pasos, inscripción, desinscripción automática, límites de envío, estados |
| workflows.md | Workflows: desencadenantes, reinscripción, acciones, activación, historial |
| tarjetas-registro.md | Rastreador de etapas, tarjetas de la ficha, vista de tablero y tarjetas configurables |
| informes.md | Paneles: filtros a nivel de panel, filtros rápidos, frecuencias, interacción filtro-panel vs informe |
| usuarios-permisos.md | Modelo de permisos CRM (Ver/Editar/Crear/Eliminar/Combinar), herramientas, alcance por equipo/propio |

## Videos de HubSpot Academy

Los cursos de Academy son video tras login; no son descargables por el agente. Si se consiguen transcripciones o guiones, guardarlos en `docs/hubspot/academy/` y referenciarlos igual que estos documentos.
