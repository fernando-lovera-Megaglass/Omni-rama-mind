# Secuencias

Fuentes:
- https://knowledge.hubspot.com/es/sequences/create-and-edit-sequences
- https://knowledge.hubspot.com/es/sequences/enroll-contacts-in-a-sequence
- https://knowledge.hubspot.com/es/sequences/monitor-the-contacts-enrolled-in-your-sequence
- https://knowledge.hubspot.com/es/sequences/enroll-and-unenroll-contacts-in-sequences-using-workflows
- https://knowledge.hubspot.com/es/sequences/pause-or-resume-your-sequences

## Qué son

- Serie de **plantillas de correo programadas** + **recordatorios de tarea** para nutrir contactos. Máximo **10 plantillas de correo** por secuencia; tareas ilimitadas.
- Requieren bandeja de entrada personal conectada y licencia Sales/Service.

## Pasos

- Correo **automático** (con retraso en días desde el paso anterior) o **manual** (tarea de correo), **tarea de llamada**, **tarea general**.
- En tareas: casilla para **pausar la secuencia hasta completar la tarea**; opción «Crear tarea inmediatamente» tras el paso anterior.
- Tokens de personalización; los tokens sin valor aparecen **en rojo** y se rellenan por contacto al inscribir.

## Inscripción

- Solo **contactos** (desde otro objeto se elige el contacto asociado).
- Vías: herramienta de secuencias («Inscribir contactos»), ficha del contacto (icono secuencias), página de índice (selección múltiple → «Inscribir en secuencia»), listas, y **workflows** (Enterprise).
- Límites de envío masivo: máx. **3 correos por minuto** + límite diario según suscripción (los envíos pueden no ser inmediatos).
- Un contacto solo puede estar **en una secuencia a la vez**.
- Remitente configurable: usuario específico o **propietario del contacto** (propiedad con email).
- No automatizar inscripción masiva con leads fríos recién importados ni más de 100 contactos.

## Desinscripción automática

- Por defecto: el contacto se desinscribe al **responder un correo** de la secuencia o **reservar una reunión** con el enlace incluido.
- Opción: al responder, **desinscribir a todos los contactos de la misma empresa** en esa secuencia.
- (Beta) Desencadenantes de baja personalizados.
- Las secuencias **ya no actualizan** la etapa del ciclo de vida (se hace con workflows).

## Monitorización y estados

- Página de inscripciones por secuencia con estados: **Programado, En curso, En pausa, Finalizado, Error**.
- **Reinscribir** contactos desinscritos por error (requiere la bandeja original conectada; no aplica ediciones hechas a la secuencia activa; los dados de baja de correos no se pueden reinscribir).
- Propiedad de contacto **«Ahora en secuencia»** para filtros y listas.
- Pausar/reanudar: al reanudar, la secuencia continúa **donde se quedó**; si se pausó durante un retraso, el retraso se recalcula.

## Compartir

- Nueva secuencia: visibilidad **«Solo yo»** por defecto; se puede compartir (permiso «Gestionar contenido privado» para ver/editar/eliminar secuencias ajenas privadas).
- Permisos separados: Ver / Editar / Eliminar / Inscripción masiva.
