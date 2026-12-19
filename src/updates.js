// «Novedades de Omni» (menú Ayuda de la barra superior; pedido del usuario, 15-dic-2026).
// Solo las actualizaciones de nuestro equipo: se agregan aquí, la más reciente PRIMERO, con cada cambio que se
// sube. Cada una dice qué cambió, quién lo hizo y cuándo. Cada usuario ve un contador en el icono «?» con las
// que aún no ha abierto; se ponen en cero al abrir las novedades (marca por usuario en este navegador).
//   id:    único y estable (fecha + tema), nunca se reutiliza
//   date:  AAAA-MM-DD
//   title: una línea, en lenguaje de usuario
//   text:  qué cambia para la persona que usa Omni
//   by:    quién lo hizo
export const UPDATES = [
  {
    id: '2026-12-18-formularios',
    date: '2026-12-18',
    title: 'Nuevo: Marketing › Formularios',
    text: 'Formularios ya funciona. La lista es como la de HubSpot: vistas, tipo de formulario, filtros, búsqueda, y visualizaciones y envíos de cada formulario. «Crear formulario» abre un editor de campos y opciones. Al publicar, «Compartir» da un enlace y un código para incrustarlo en el sitio web. Cada envío crea o completa el contacto y deja una actividad en su cronología. «Analizar» muestra visualizaciones, envíos, tasa de conversión y contactos nuevos.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-correo-estado',
    date: '2026-12-18',
    title: 'Correo de marketing: «Estado» como HubSpot',
    text: '«Estado» muestra tu calificación de 0 a 100 con un medidor y la compara con tu propio historial: el promedio de los 12 meses anteriores o el periodo anterior. Incluye aperturas, clickthroughs, rebotes, cancelaciones y correos enviados; la calificación y cada métrica mes a mes, con gráfica y tabla; recomendaciones; correos y segmentos con alto y bajo rendimiento, y una guía de buenas prácticas.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-correo-analizar',
    date: '2026-12-18',
    title: 'Correo de marketing: «Analizar» como HubSpot y «Crear correo» en panel lateral',
    text: '«Analizar» tiene filtro de tipo de correo y periodo, «Interacción de destinatarios» y «Entrega» comparadas con el periodo anterior, «Motivos de cancelación de la suscripción», «Rendimiento a lo largo del tiempo» (dos tasas, por día, semana o mes) y «Panel de desempeño» con buscador; «Exportar gráficos» descarga un CSV. «Crear correo» abre un panel a la derecha con tarjetas Normal, Automatizado y Blog.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-correo-marketing',
    date: '2026-12-18',
    title: 'Correo de marketing, con la misma estructura que HubSpot',
    text: 'Arriba, el número de correos y «Herramientas de correo». Pestañas Administrar, Plantillas, Analizar y Estado (entrega y rebotes de cada envío). Las vistas son pestañas: «+ Agregar vista», «Todas las vistas» y «Carpetas». Filtro «Tipo de correo», filtros rápidos y avanzados, buscador con «Acciones» en lote (archivar, desarchivar, exportar, eliminar), casillas, un punto de color por estado y paginación.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-crear-vista-al-frente',
    date: '2026-12-18',
    title: '«Crear vista» desde «Todas las vistas» ya se abre al frente',
    text: 'En Contactos, Empresas, Negocios y Tickets, «Crear vista» (y cambiar nombre, clonar o compartir) dentro de «Todas las vistas» cierra esa ventana y abre el panel al frente; antes quedaba escondido detrás.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-desde-cero-programacion',
    date: '2026-12-18',
    title: 'Workflows: «Desde cero» empieza por los desencadenantes y llega «En una programación»',
    text: '«Crear workflow › Desde cero» abre directo el editor con «Desencadenantes» a la izquierda y el lienzo bloqueado hasta que eliges uno. Cada opción te pide el tipo de registro y «Guardar». Nuevo: «En una programación» (una vez, diaria, semanal o mensual, a la hora que elijas) inscribe en cada fecha a los registros que cumplen los criterios. En «Valores de los datos» eliges primero el objeto y luego la propiedad.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-desencadenantes',
    date: '2026-12-18',
    title: 'Workflows: al crear uno desde cero se abre primero «Desencadenantes»',
    text: 'Al crear un workflow «Desde cero», el editor abre a la izquierda el panel «Desencadenantes»: elige «Se activa manualmente», «Cumple los criterios del filtro» o una propiedad de «Valores de los datos» (el buscador no distingue acentos), u «Omitir desencadenante y elegir registros elegibles».',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-crear-workflow-barra',
    date: '2026-12-18',
    title: '«Crear workflow»: la barra de arriba ya no se encima',
    text: 'En Automatizaciones › Crear workflow, la barra oscura ocupa todo el ancho: «Volver a workflows», el título y «Siguiente» ya no se enciman, y las pestañas no quedan tapadas. Cada tipo de workflow muestra su icono.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-plantillas-metas',
    date: '2026-12-18',
    title: '«Plantillas de metas» en su propia página',
    text: 'En Metas › Crear meta › «Crear a partir de plantilla» se abre la página «Plantillas de metas»: filtros por categoría y objeto, y cada plantilla con «Definir meta» y «Ver detalles». Nuevas plantillas: contactos creados y tickets creados.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-pantalla-metas',
    date: '2026-12-18',
    title: 'Nueva pantalla «Metas»',
    text: 'Informes › Metas ahora abre su propia pantalla: lista de metas con su avance del año, por trimestre o por mes; pestañas «Resumen de las metas», «Desempeño del equipo» y «Rendimiento del usuario»; «Crear meta» a partir de plantilla o desde cero (ingresos, negocios ganados, negocios creados o llamadas), «Exportar» y «Crear metainforme».',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-suites-analiticas',
    date: '2026-12-18',
    title: 'Suites de analíticas con su propia pantalla',
    text: 'En Informes › Examinar, al dar clic en Marketing, Ventas, Servicio al cliente o Ingresos se abre la «Suite de analíticas» con respuestas rápidas, lo más visto y los informes preparados, y el menú se divide en grupos (por ejemplo Ventas › Actividades y leads, Negocios, Previsiones y ventas).',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-18-mis-informes-angosto',
    date: '2026-12-18',
    title: '«Mis informes» se lee bien con la ventana angosta',
    text: 'Con el navegador a media pantalla, el nombre de cada informe salía letra por letra. Ahora la tabla se desplaza de lado y el menú «Acciones» de las últimas filas se abre completo.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-17-mis-informes',
    date: '2026-12-17',
    title: 'Nueva pantalla «Informes» y paneles a partir de una plantilla',
    text: 'Informes › Informes abre la lista de todos tus informes y paneles: buscas, filtras, marcas favoritos, pones etiquetas, guardas vistas y ves cuántas veces se abrió cada uno. Con «Crear» › «Crear panel» empiezas desde cero o eliges una de 11 plantillas, y decides quién puede ver o editar el panel. Los paneles nuevos se guardan en la cuenta, así que tu equipo los ve desde cualquier computadora. «Metas» también está en el menú de Informes.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-17-panel-ventas-extranjero',
    date: '2026-12-17',
    title: 'Nuevo panel «Ventas Extranjero» con filtros avanzados y metas',
    text: 'En Informes › Paneles hay un panel nuevo con 9 gráficas hechas con los datos de Omni: negocios cerrados contra la meta, cierre por vendedor, previsión del pipeline, logro de cuotas, resultados de llamadas, esfuerzo por vendedor, tareas pendientes, actividad del equipo y cotizaciones creadas. Arriba filtras por propietario y pipeline; en «Filtros avanzados» eliges la frecuencia, el año fiscal y las condiciones que quieras. Con «Metas» capturas la meta mensual del equipo y de cada vendedor.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-16-mercado-omni',
    date: '2026-12-16',
    title: 'Ya puedes abrir el Mercado de Omni',
    text: 'En el ícono de la tienda, «Mercado de Omni» abre una página con todo lo que Omni trae listo para usar: aplicaciones, plantillas de workflow, de mensaje y de correo de marketing, y secuencias preelaboradas. Tiene pestañas, buscador y los menús «Gestión» y «Crear». Al pulsar una plantilla se abre su pantalla con esa plantilla ya seleccionada.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-16-menu-aplicaciones-completo',
    date: '2026-12-16',
    title: 'Más opciones en el ícono de la tienda',
    text: 'El menú del ícono de la tienda ahora trae «Mercado de Omni», «Aplicaciones conectadas», «Descargas del mercado», «Agentes agregados», las aplicaciones que visitaste recientemente con su estado y «Ver todo». «Mercado de Omni», «Descargas del mercado» y «Agentes agregados» todavía están en construcción.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-16-menu-aplicaciones',
    date: '2026-12-16',
    title: 'El ícono de la tienda abre tus aplicaciones conectadas',
    text: 'El ícono de la tienda en la barra superior ya no abre «Esta página aún está en construcción». Ahora muestra un menú con «Aplicaciones conectadas» y el estado de tus conexiones: Gmail y Twilio, cada una como «Conectada» o «No conectada». Al pulsar cualquiera se abre Configuración › Aplicaciones conectadas, donde las conectas o desconectas.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-16-boton-crear-formularios',
    date: '2026-12-16',
    title: 'El botón «+» abre el formulario ahí mismo y los formularios «Crear» se personalizan',
    text: 'Desde el «+» de la barra superior, «Crear contacto», «Crear empresa», «Crear negocio» y «Crear ticket» abren el formulario encima de la pantalla en la que estás, sin salir de ella. «Crear tarea» te lleva a Tareas con el formulario ya abierto. Cada formulario tiene arriba «Editar este formulario ↗», que abre Configuración › Objetos › «Personaliza el formulario». Ahí ya puedes quitar campos o agregar propiedades, y el cambio vale para toda la cuenta. Antes esa opción guardaba los campos marcados pero no cambiaba nada.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-16-biblioteca-productos',
    date: '2026-12-16',
    title: 'Biblioteca de productos',
    text: 'En Configuración › Productos (también en Objetos › Productos) ya puedes crear, editar y eliminar los productos que vendes, con su clave, precio unitario, moneda y descripción. Al agregar un elemento de pedido a un negocio, el campo «Producto» te ofrece esa lista y, al elegir uno, el precio se llena solo en la moneda del negocio; lo puedes cambiar.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-15-avisos-negocios',
    date: '2026-12-15',
    title: 'Avisos automáticos de tus negocios y «Contacto sin trabajar»',
    text: 'Una vez al día, la campana te avisa de tus negocios que cierran en menos de 30 días sin actividad en 15 días ni nada programado, de los que tienen la fecha de cierre atrasada y de los que no tienen contacto o empresa asociados. Además, la propiedad «Sin trabajar» de los contactos ya se calcula: es «Sí» si el contacto no tiene propietario o no se le ha llamado, escrito ni visitado desde que se le asignó.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-15-cotizaciones-easyglass',
    date: '2026-12-15',
    title: 'Cotizaciones reales de EasyGlass en el correo',
    text: 'El menú «Cotizaciones» del correo ya no muestra ejemplos: busca en EasyGlass las cotizaciones de la empresa del destinatario y, al elegir una, pone en el correo su folio, proyecto, cliente, importe y fecha. Si EasyGlass todavía no está conectado, el menú lo avisa.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-15-acceso-pipelines-segmentos',
    date: '2026-12-15',
    title: 'El acceso a pipelines y segmentos ya se respeta',
    text: 'Si un pipeline de negocios está asignado a ciertos usuarios o equipos, los demás ya no lo ven al elegir pipeline en el tablero, al crear un negocio ni al cambiarlo de pipeline (sus negocios siguen en la tabla). Los segmentos con «Solo yo» o «Equipos concretos» en la pestaña Acceso ya no aparecen ni se pueden editar por quien no tiene permiso. Los administradores ven todo.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-15-importacion-propiedades',
    date: '2026-12-15',
    title: 'Importación más fiel y propiedades protegidas',
    text: 'Al importar, el «ID de registro» siempre manda sobre el correo o el dominio, la «Zona horaria» elegida se aplica a las fechas con hora y la «Base legal» queda guardada en cada contacto. En Configuración ya no se puede archivar ni eliminar una propiedad que usan segmentos o workflows (ni eliminar una con valores), y no se puede borrar una etapa de negocios que tiene negocios.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-15-reglas-manuales',
    date: '2026-12-15',
    title: 'Las reglas de negocios y tickets ahora se cumplen siempre',
    text: '«Exigir un contacto o una empresa asociados» ya no deja crear ni desasociar sin asociación. «Notificar al propietario» apagado ya no avisa. Las reglas de los pipelines de tickets se aplican desde la ficha, la tabla y los flujos, no solo en el tablero, y la edición masiva de etapa se bloquea si el pipeline tiene reglas. Un negocio o ticket cerrado se puede reabrir. El dominio de las empresas se guarda limpio.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-15-novedades',
    date: '2026-12-15',
    title: 'Novedades de Omni en el menú de Ayuda',
    text: 'Aquí verás cada actualización que hacemos en Omni, quién la hizo y cuándo. El número sobre el icono «?» indica cuántas no has visto.',
    by: 'Orlando Genaro Flores',
  },
  {
    id: '2026-12-15-ajustes-objetos',
    date: '2026-12-15',
    title: 'Los ajustes de Configuración › Objetos ya se aplican',
    text: 'Apagar «Crear y asociar empresas con contactos», la empresa automática de los tickets, el color de etapas de negocios o la vista por defecto de las listas ahora sí tiene efecto para todo el equipo.',
    by: 'Orlando Genaro Flores',
  },
];

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const updateDate = (iso) => {
  const [y, m, d] = String(iso || '').split('-').map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : '';
};

// Lo visto se guarda por usuario: la lista de ids abiertos (así una novedad agregada con fecha anterior también cuenta).
const seenKey = (userId) => `omni:updates:seen:${userId || 'demo'}`;
export function seenIds(userId, storage = globalThis.localStorage) {
  try { const v = JSON.parse(storage.getItem(seenKey(userId))); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function unseenUpdates(userId, list = UPDATES, storage = globalThis.localStorage) {
  const seen = new Set(seenIds(userId, storage));
  return list.filter((u) => !seen.has(u.id));
}
export function markUpdatesSeen(userId, list = UPDATES, storage = globalThis.localStorage) {
  try { storage.setItem(seenKey(userId), JSON.stringify(list.map((u) => u.id))); } catch { /* Storage may be disabled or full. */ }
}
