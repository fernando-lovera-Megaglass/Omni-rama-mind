// Property catalog: every property that can be added as a table column, grouped
// the way the column editor shows them. Each item: [key, label, type, options].
// Types: text, number, currency, percent, date, datetime, enum, bool, user, email, phone, url, id.
import { SEED_CONTACT_PROPERTIES, SEED_COMPANY_PROPERTIES, SEED_BY_TYPE, SEED_GROUP } from './custom-properties.js';
import { propertyOverride, baseOptionDefs, applyOptionOverride, optionLabelOf } from './property-options.js';

const OWNER_OPTS = ['Fernando L.', 'Sofía R.', 'Sin asignar'];
const YESNO = ['Sí', 'No'];
const SOURCES = ['Búsqueda orgánica', 'Búsqueda de pago', 'Redes sociales', 'Referencias', 'Tráfico directo', 'Marketing por correo', 'Redes sociales de pago', 'Otras campañas', 'Fuentes sin conexión'];
const LIFECYCLE = ['Suscriptor', 'Lead', 'Lead calificado por marketing', 'Lead calificado por ventas', 'Oportunidad', 'Cliente', 'Evangelista', 'Otro'];
const LEAD_STATUS = ['Nuevo', 'Abierto', 'En progreso', 'Negocio abierto', 'No calificado', 'Intento de contacto', 'Conectado', 'Momento inoportuno'];
const COUNTRIES = ['España', 'México', 'Argentina', 'Colombia', 'Chile', 'Perú', 'Portugal'];
const REGIONS = ['Madrid', 'Cataluña', 'Comunidad Valenciana', 'Andalucía', 'País Vasco', 'Galicia', 'Florida', 'Arizona', 'Texas', 'Ciudad de México', 'Nuevo León', 'Jalisco'];
const INDUSTRIES = ['Construcción', 'Arquitectura', 'Reformas', 'Inmobiliaria', 'Decoración', 'Fabricación de vidrio'];
const TIMEZONES = ['Europa/Madrid', 'Europa/Lisboa', 'América/Ciudad_de_México', 'América/Bogotá', 'América/Buenos_Aires'];
const LANGS = ['Español', 'Inglés', 'Portugués', 'Catalán'];
const PERSONAS = ['Persona 1: Gerente de obra', 'Persona 2: Arquitecta', 'Persona 3: Propietario particular', 'Persona 4: Compras'];
const BUYING_ROLES = ['Responsable de la decisión', 'Influencer', 'Bloqueador', 'Campeón', 'Responsable del presupuesto', 'Usuario final'];
const FORECAST = ['Pipeline', 'Mejor caso', 'Compromiso', 'Omitir', 'Cerrado ganado'];
const LOST_REASONS = ['Precio', 'Competencia', 'Sin presupuesto', 'Sin respuesta', 'Plazo', 'Otro'];
const WON_REASONS = ['Precio', 'Relación', 'Calidad del producto', 'Plazo de entrega', 'Recomendación'];
const DEAL_TYPES = ['Nuevo negocio', 'Negocio existente'];
const CURRENCIES = ['EUR', 'USD', 'MXN'];
const TICKET_CATEGORIES = ['Problema con el producto', 'Solicitud de función', 'Facturación', 'Consulta general'];
const CHANNELS = ['Correo', 'Formulario', 'Chat', 'Teléfono', 'WhatsApp'];

const g = (title, items) => ({ title, items });

// HubSpot option labels can differ from their stored values; retain both, including hidden options.
export const HUBSPOT_CUSTOM_METADATA = {
  // Tickets: the account's 4 custom properties (scripts/hubspot-ticket-properties.snapshot.json). «Vendedor
  // solicitante» is an enumeration without options in HubSpot, so it is left out here and src/custom-properties.js
  // gives it the account's sellers as choices.
  tickets: {
    "municipio": {"type": "string", "fieldType": "text", "options": [], "readOnly": false, "hidden": false},
    "source_incoming_expired": {"type": "number", "fieldType": "number", "options": [], "readOnly": false, "hidden": true},
    "source_incoming_phone": {"type": "string", "fieldType": "text", "options": [], "readOnly": false, "hidden": true},
  },
  contacts: {
    "tipo_de_cliente": {"type": "enumeration", "fieldType": "radio", "options": [{"label": "Instalador AAA", "value": "Instalador AAA", "displayOrder": 0, "hidden": true}, {"label": "Instalador", "value": "Instalador", "displayOrder": 1, "hidden": false}, {"label": "Arquitecto", "value": "Arquitecto", "displayOrder": 2, "hidden": false}, {"label": "Desarrollador", "value": "Desarrollador", "displayOrder": 3, "hidden": false}, {"label": "Cliente Final", "value": "Cliente Final", "displayOrder": 4, "hidden": false}, {"label": "Fabricante de Ventanas", "value": "Fabricante de Ventanas", "displayOrder": 5, "hidden": true}, {"label": "Proveedor", "value": "Proveedor", "displayOrder": 6, "hidden": false}, {"label": "Gerencia de Proyecto", "value": "Gerencia de Proyecto", "displayOrder": 7, "hidden": false}, {"label": "Ingeniero", "value": "Ingeniero", "displayOrder": 8, "hidden": true}, {"label": "Asesor de ventas", "value": "Vendedor", "displayOrder": 9, "hidden": true}, {"label": "Maquilador ", "value": "Maquilador", "displayOrder": 10, "hidden": true}, {"label": "Mobiliario ", "value": "Mobiliario", "displayOrder": 11, "hidden": true}, {"label": "Herrero", "value": "Herrero", "displayOrder": 12, "hidden": true}, {"label": "Contratista", "value": "Contratista", "displayOrder": 13, "hidden": false}, {"label": "Transporte", "value": "Transporte", "description": "", "displayOrder": 14, "hidden": true}], "readOnly": false},
    "contacto_con_negocio_en_cierre_ganado": {"type": "enumeration", "fieldType": "booleancheckbox", "options": [{"label": "Sí", "value": "true", "displayOrder": 0, "hidden": false}, {"label": "No", "value": "false", "displayOrder": 1, "hidden": false}], "readOnly": false},
    "correo_electrnico": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "ip__sync_extension__external_source_account_id": {"type": "string", "fieldType": "text", "options": [], "readOnly": true},
    "ip__sync_extension__external_source_app_id": {"type": "string", "fieldType": "text", "options": [], "readOnly": true},
    "nmero_de_telfono": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "nombre_y_apellidos": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "origen_del_contacto": {"type": "bool", "fieldType": "booleancheckbox", "options": [{"label": "Sí", "value": "true", "description": "", "displayOrder": 0, "hidden": false}, {"label": "No", "value": "false", "description": "", "displayOrder": 1, "hidden": false}], "readOnly": false},
    "origen_del_lead": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Inforte", "value": "Inforte", "description": "", "displayOrder": 0, "hidden": false}, {"label": "Lusha", "value": "Lusha", "description": "", "displayOrder": 1, "hidden": false}, {"label": "Referido", "value": "Referido", "description": "", "displayOrder": 2, "hidden": false}, {"label": "Web/Inbound", "value": "Web/Inbound", "description": "", "displayOrder": 3, "hidden": false}, {"label": "Outbound Directo", "value": "Outbound Directo", "description": "", "displayOrder": 4, "hidden": false}], "readOnly": false},
    "pagina_web_del_proyecto": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "pais": {"type": "enumeration", "fieldType": "select", "options": [{"label": "USA", "value": "USA", "displayOrder": 0, "hidden": false}, {"label": "MEXICO", "value": "MEXICO", "displayOrder": 1, "hidden": false}], "readOnly": false},
    "producto": {"type": "enumeration", "fieldType": "checkbox", "options": [{"label": "Laminated Glass ", "value": "Laminated Glass", "displayOrder": 0, "hidden": false}, {"label": "Tempered Glass", "value": "Tempered Glass", "displayOrder": 1, "hidden": false}, {"label": "Insulating Glass Units", "value": "Insulating Glass Units", "displayOrder": 2, "hidden": false}, {"label": "Digital Printed Glass ", "value": "Digital Printed Glass", "displayOrder": 3, "hidden": false}], "readOnly": false},
    "que_tipo_de_cliente_eres": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "rol_del_contacto_en_el_proyecto": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Tomador de decisiones", "value": "Tomador de decisiones", "description": "", "displayOrder": 0, "hidden": false}, {"label": "Compras/Cotizador", "value": "Compras/Cotizador", "description": "", "displayOrder": 1, "hidden": false}, {"label": "Influencer", "value": "Influencer", "description": "", "displayOrder": 2, "hidden": false}, {"label": "Contacto Inicial", "value": "Contacto Inicial", "description": "", "displayOrder": 3, "hidden": false}], "readOnly": false},
    "satisfaccion_atencion_ventas": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Siempre", "value": "Siempre", "description": "", "displayOrder": 0, "hidden": false}, {"label": "La mayoría de las veces", "value": "La mayoría de las veces", "description": "", "displayOrder": 1, "hidden": false}, {"label": "Pocas veces", "value": "Pocas veces", "description": "", "displayOrder": 2, "hidden": false}, {"label": "No fue satisfactoria", "value": "No fue satisfactoria", "description": "", "displayOrder": 3, "hidden": false}], "readOnly": false},
    "satisfaccion_beneficio": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "satisfaccion_comentarios": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "satisfaccion_detalle_problema": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "satisfaccion_diferencias_importantes": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "satisfaccion_fecha_llenado": {"type": "date", "fieldType": "date", "options": [], "readOnly": false},
    "satisfaccion_hubo_retraso": {"type": "enumeration", "fieldType": "checkbox", "options": [{"label": "Sí", "value": "true", "description": "", "displayOrder": 0, "hidden": false}, {"label": "No", "value": "false", "description": "", "displayOrder": 1, "hidden": false}], "readOnly": false},
    "satisfaccion_limpieza_instalacion": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Sí, completamente", "value": "Sí, completamente", "description": "", "displayOrder": 0, "hidden": false}, {"label": "Quedaron algunos residuos menores", "value": "Quedaron algunos residuos menores", "description": "", "displayOrder": 1, "hidden": false}, {"label": "No, dejó el área sucia", "value": "No, dejó el área sucia", "description": "", "displayOrder": 2, "hidden": false}], "readOnly": false},
    "satisfaccion_mejora_sugerida": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "satisfaccion_nps": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "satisfaccion_problema_instalacion": {"type": "enumeration", "fieldType": "checkbox", "options": [{"label": "Sí", "value": "true", "description": "", "displayOrder": 0, "hidden": false}, {"label": "No", "value": "false", "description": "", "displayOrder": 1, "hidden": false}], "readOnly": false},
    "satisfaccion_profesionalismo_instalador": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Muy deficiente", "value": "1", "description": "", "displayOrder": 0, "hidden": false}, {"label": "Deficiente", "value": "2", "description": "", "displayOrder": 1, "hidden": false}, {"label": "Aceptable", "value": "3", "description": "", "displayOrder": 2, "hidden": false}, {"label": "Buena", "value": "4", "description": "", "displayOrder": 3, "hidden": false}, {"label": "Excelente", "value": "5", "description": "", "displayOrder": 4, "hidden": false}], "readOnly": false},
    "satisfaccion_recomendacion": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "satisfaccion_tiempo_entrega": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Sí, en tiempo", "value": "Sí, en tiempo", "description": "", "displayOrder": 0, "hidden": false}, {"label": "Se retrasó, pero fue aceptable", "value": "Se retrasó, pero fue aceptable", "description": "", "displayOrder": 1, "hidden": false}, {"label": "No, el retraso fue significativo", "value": "No, el retraso fue significativo", "description": "", "displayOrder": 2, "hidden": false}], "readOnly": false},
    "satisfaccion_volveria_contratar": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Definitivamente sí", "value": "Definitivamente sí", "description": "", "displayOrder": 0, "hidden": false}, {"label": "Probablemente sí", "value": "Probablemente sí", "description": "", "displayOrder": 1, "hidden": false}, {"label": "No estoy seguro/a", "value": "No estoy seguro/a", "description": "", "displayOrder": 2, "hidden": false}, {"label": "Probablemente no", "value": "Probablemente no", "description": "", "displayOrder": 3, "hidden": false}, {"label": "Definitivamente no", "value": "Definitivamente no", "description": "", "displayOrder": 4, "hidden": false}], "readOnly": false},
    "tipo_de_envio": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Transporte Terrestre", "value": "Transporte Terrestre", "description": "", "displayOrder": 0, "hidden": false}, {"label": "FTL (Full Truckload)", "value": "FTL (Full Truckload)", "description": "", "displayOrder": 1, "hidden": false}, {"label": "LTL (Less Than Truckload)", "value": "LTL (Less Than Truckload)", "description": "", "displayOrder": 2, "hidden": false}, {"label": "Plataformas (Flatbed)", "value": "Plataformas (Flatbed)", "description": "", "displayOrder": 3, "hidden": false}, {"label": "Hotshot", "value": "Hotshot", "description": "", "displayOrder": 4, "hidden": false}, {"label": "Carga Refrigerada", "value": "Carga Refrigerada", "description": "", "displayOrder": 5, "hidden": false}, {"label": "Materiales Peligrosos (HAZMAT)", "value": "Materiales Peligrosos (HAZMAT)", "description": "", "displayOrder": 6, "hidden": false}, {"label": "Carga marítima", "value": "Carga marítima", "description": "", "displayOrder": 7, "hidden": false}, {"label": "FCL (Contenedor completo)", "value": "FCL (Contenedor completo)", "description": "", "displayOrder": 8, "hidden": false}, {"label": "LCL (Carga consolidada)", "value": "LCL (Carga consolidada)", "description": "", "displayOrder": 9, "hidden": false}, {"label": "Carga aérea", "value": "Carga aérea", "description": "", "displayOrder": 10, "hidden": false}], "readOnly": false},
    "whathub_last_message_out": {"type": "string", "fieldType": "textarea", "options": [], "readOnly": false},
    "whathub_last_message_out_agent": {"type": "string", "fieldType": "textarea", "options": [], "readOnly": false},
    "whathub_last_message_out_date": {"type": "datetime", "fieldType": "date", "options": [], "readOnly": false},
    "whathub_last_message_synced_agent": {"type": "string", "fieldType": "textarea", "options": [], "readOnly": false},
    "whathub_last_message_synced_date": {"type": "datetime", "fieldType": "date", "options": [], "readOnly": false},
    "whathub_last_message_synced_full": {"type": "string", "fieldType": "textarea", "options": [], "readOnly": false},
    "whathub_sync": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "whathub_sync_deals": {"type": "string", "fieldType": "textarea", "options": [], "readOnly": false},
    "zoom_webinar_attendance_average_duration": {"type": "number", "fieldType": "number", "options": [], "readOnly": true},
    "zoom_webinar_attendance_count": {"type": "number", "fieldType": "number", "options": [], "readOnly": true},
    "zoom_webinar_joinlink": {"type": "string", "fieldType": "text", "options": [], "readOnly": true},
    "zoom_webinar_registration_count": {"type": "number", "fieldType": "number", "options": [], "readOnly": true},
  },
  deals: {
    "hubspot_test_archivo": {"type": "string", "fieldType": "file", "options": [], "readOnly": false},
    "ip__sync_extension__external_source_account_id": {"type": "string", "fieldType": "text", "options": [], "readOnly": true},
    "ip__sync_extension__external_source_app_id": {"type": "string", "fieldType": "text", "options": [], "readOnly": true},
    "mapsly": {"type": "string", "fieldType": "textarea", "options": [], "readOnly": false},
    "metros_cuadrados": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "monto_de_canceleria": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "monto_de_inversion": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "motivo_de_cierre_perdido": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Precio", "value": "Precio", "description": "", "displayOrder": 0, "hidden": false}, {"label": "Flete caro", "value": "Flete caro", "description": "", "displayOrder": 1, "hidden": false}, {"label": "Duplicado", "value": "Duplicado", "description": "", "displayOrder": 2, "hidden": false}, {"label": "El cliente perdió el proyecto", "value": "El cliente perdió el proyecto", "description": "", "displayOrder": 3, "hidden": false}, {"label": "No contesta", "value": "No contesta", "description": "", "displayOrder": 4, "hidden": false}, {"label": "Desconocido", "value": "Desconocido", "description": "", "displayOrder": 5, "hidden": false}, {"label": "Falta de seguimiento", "value": "Falta de seguimiento", "description": "", "displayOrder": 6, "hidden": false}, {"label": "Cotización de ejercicio", "value": "Cotización de ejercicio", "description": "", "displayOrder": 7, "hidden": false}, {"label": "Tiempo de entrega", "value": "Tiempo de entrega", "description": "", "displayOrder": 8, "hidden": false}], "readOnly": false},
    "niveles": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "pagina_web_del_proyecto": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "presupuesto_del_proyecto": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "representante": {"type": "enumeration", "fieldType": "select", "options": [], "readOnly": false},
    "superficie_de_obra": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "superficie_proyectada": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "tag": {"type": "enumeration", "fieldType": "checkbox", "options": [{"label": "Vidrio Templado", "value": "Vidrio Templado", "displayOrder": 0, "hidden": false}, {"label": "Vidrio laminado", "value": "Vidrio laminado", "displayOrder": 1, "hidden": false}, {"label": "Vidrio Insulado", "value": "Vidrio Insulado", "displayOrder": 2, "hidden": false}, {"label": "Impresión Digital", "value": "Impresión Digital", "displayOrder": 3, "hidden": false}, {"label": "Puertas de Baño", "value": "Puertas de Baño", "displayOrder": 4, "hidden": false}, {"label": "Barandales", "value": "Barandales", "displayOrder": 5, "hidden": false}, {"label": "Cancelería Residencial", "value": "Cancelería Residencial", "displayOrder": 6, "hidden": false}, {"label": "Cancelería Anti-Huracán", "value": "Cancelería Anti-Huracán", "displayOrder": 7, "hidden": false}, {"label": "Fachada con Arañas", "value": "Fachada con Arañas", "displayOrder": 8, "hidden": false}, {"label": "Fachada con sistema stick", "value": "Fachada con sistema stick", "displayOrder": 9, "hidden": false}, {"label": "Fachada Modular", "value": "Fachada Modular", "displayOrder": 10, "hidden": false}, {"label": "Ingeniería  de fachadas", "value": "Ingeniería  de fachadas", "displayOrder": 11, "hidden": false}, {"label": "Vidrio Curvo", "value": "Vidrio Curvo", "displayOrder": 12, "hidden": false}], "readOnly": false},
    "tipo_de_construccion": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "tipo_de_loza": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "tipo_de_muro": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "tipo_de_obra": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "tipo_de_planos": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "tipo_de_proyecto": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "tipo_de_sistema_constructivo": {"type": "enumeration", "fieldType": "select", "options": [{"label": "Cancelaria", "value": "Cancelaria", "description": "", "displayOrder": 0, "hidden": false}, {"label": "Vidrio", "value": "Vidrio", "description": "", "displayOrder": 1, "hidden": false}], "readOnly": false},
    "tipo_sugerido": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "ubicacion_del_proyecto_": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "url_del_sitio_web": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "url_google_maps": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
    "usuario_creador_easy_glass": {"type": "enumeration", "fieldType": "select", "options": [], "readOnly": false},
    "valor_del_proyecto": {"type": "number", "fieldType": "number", "options": [], "readOnly": false},
    "vendedor": {"type": "string", "fieldType": "text", "options": [], "readOnly": false},
  },
};

export const PROPERTIES = {
  contacts: [
    // Real account metadata, GET /crm/v3/properties/contacts (2026-11-19).
    g('Propiedades personalizadas de HubSpot', [
      ["tipo_de_cliente","Tipo de Cliente","enum",["Instalador AAA","Instalador","Arquitecto","Desarrollador","Cliente Final","Fabricante de Ventanas","Proveedor","Gerencia de Proyecto","Ingeniero","Vendedor","Maquilador","Mobiliario","Herrero","Contratista","Transporte"]],
      ["contacto_con_negocio_en_cierre_ganado","Contacto con negocio en cierre ganado","enum",["true","false"]],
      ["correo_electrnico","Email custom","text"],
      ["ip__sync_extension__external_source_account_id","Source account ID","text"],
      ["ip__sync_extension__external_source_app_id","Source app ID","text"],
      ["nmero_de_telfono","Phone number","text"],
      ["nombre_y_apellidos","Full name","text"],
      ["origen_del_contacto","Origen del Contacto","bool",["true","false"]],
      ["origen_del_lead","Origen del Lead","enum",["Inforte","Lusha","Referido","Web/Inbound","Outbound Directo"]],
      ["pagina_web_del_proyecto","Pagina Web del proyecto","text"],
      ["pais","País","enum",["USA","MEXICO"]],
      ["producto","Product ","enum",["Laminated Glass","Tempered Glass","Insulating Glass Units","Digital Printed Glass"]],
      ["que_tipo_de_cliente_eres","Que tipo de cliente eres?","text"],
      ["rol_del_contacto_en_el_proyecto","Rol del Contacto en el Proyecto","enum",["Tomador de decisiones","Compras/Cotizador","Influencer","Contacto Inicial"]],
      ["satisfaccion_atencion_ventas","Atención del equipo de ventas","enum",["Siempre","La mayoría de las veces","Pocas veces","No fue satisfactoria"]],
      ["satisfaccion_beneficio","Beneficio","text"],
      ["satisfaccion_comentarios","Comentarios adicionales","text"],
      ["satisfaccion_detalle_problema","Descripción del problema","text"],
      ["satisfaccion_diferencias_importantes","Diferencias importantes","text"],
      ["satisfaccion_fecha_llenado","Fecha de llenado del formulario","date"],
      ["satisfaccion_hubo_retraso","Hubo retraso","enum",["true","false"]],
      ["satisfaccion_limpieza_instalacion","Instalador dejó área limpia","enum",["Sí, completamente","Quedaron algunos residuos menores","No, dejó el área sucia"]],
      ["satisfaccion_mejora_sugerida","Mejora sugerida","text"],
      ["satisfaccion_nps","NPS (0–10)","number"],
      ["satisfaccion_problema_instalacion","Problema durante instalación","enum",["true","false"]],
      ["satisfaccion_profesionalismo_instalador","Calificación del instalador","enum",["1","2","3","4","5"]],
      ["satisfaccion_recomendacion","Recomendacion","number"],
      ["satisfaccion_tiempo_entrega","Tiempo de entrega fue el acordado","enum",["Sí, en tiempo","Se retrasó, pero fue aceptable","No, el retraso fue significativo"]],
      ["satisfaccion_volveria_contratar","Volvería a contratar","enum",["Definitivamente sí","Probablemente sí","No estoy seguro/a","Probablemente no","Definitivamente no"]],
      ["tipo_de_envio","Tipo de envio","enum",["Transporte Terrestre","FTL (Full Truckload)","LTL (Less Than Truckload)","Plataformas (Flatbed)","Hotshot","Carga Refrigerada","Materiales Peligrosos (HAZMAT)","Carga marítima","FCL (Contenedor completo)","LCL (Carga consolidada)","Carga aérea"]],
      ["whathub_last_message_out","Message sent from HubSpot UI","text"],
      ["whathub_last_message_out_agent","Email of the agent that of the agent involved in the last WhatsApp message sent from the HubSpot UI","text"],
      ["whathub_last_message_out_date","Date of the last WhatsApp message sent from the HubSpot UI","datetime"],
      ["whathub_last_message_synced_agent","Email of the agent that of the agent involved in the last WhatsApp conversation synced","text"],
      ["whathub_last_message_synced_date","Date of the last WhatsApp conversation synced","datetime"],
      ["whathub_last_message_synced_full","Full JSON payload of the last WhatsApp conversation synced","text"],
      ["whathub_sync","Sync WhatsÁpp conversations?","text"],
      ["whathub_sync_deals","Deals where WhatsApp timeline events will be added?","text"],
      ["zoom_webinar_attendance_average_duration","Average Zoom webinar attendance duration","number"],
      ["zoom_webinar_attendance_count","Total number of Zoom webinars attended","number"],
      ["zoom_webinar_joinlink","Last registered Zoom webinar","text"],
      ["zoom_webinar_registration_count","Total number of Zoom webinar registrations","number"],
    ]),
    g('Información del contacto', [
      ['marketingOptOut', 'Dado de baja de correos de marketing', 'bool', YESNO],
      ['marketingOptOutAt', 'Fecha de la baja', 'datetime'],
      ['marketingOptOutReason', 'Motivo del cambio de suscripción', 'text'],
      ['first', 'Nombre', 'text'],
      ['last', 'Apellidos', 'text'],
      ['name', 'Nombre completo', 'text'],
      ['email', 'Correo', 'email'],
      ['alt_email', 'Correo Alternativo', 'email'],
      ['hs_additional_emails', 'Direcciones de correo electrónico adicionales', 'text'],
      ['hs_import_ids', 'IDs de importación', 'text'],
      ['phone', 'Número de teléfono', 'phone'],
      ['mobilephone', 'Número de móvil', 'phone'],
      ['alt_phone', 'Numero de Telefono alternativo', 'phone'],
      ['customer_type', 'Tipo de Cliente', 'enum', ['Instalador', 'Distribuidor', 'Arquitecto', 'Constructor', 'Particular']],
      ['sales_rep', 'Independent Sales Rep', 'enum', ['Fernando L.', 'Sofía R.', 'Agente externo 1', 'Agente externo 2']],
      ['lead_stage', 'Etapa del lead', 'enum', ['Nuevo', 'Intentando contactar', 'Conectado', 'Calificado']],
      ['lead_type', 'Tipo de lead', 'enum', ['Nueva empresa', 'Venta adicional', 'Venta cruzada', 'Renovación']],
      ['fax', 'Número de fax', 'phone'],
      ['jobTitle', 'Cargo', 'text'],
      ['hs_department', 'Departamento', 'enum', ['Dirección', 'Compras', 'Obra', 'Administración', 'Comercial', 'Técnico']],
      ['seniority', 'Antigüedad', 'enum', ['Junior', 'Intermedio', 'Senior', 'Dirección', 'Ejecutivo']],
      ['salutation', 'Salutación', 'enum', ['Sr.', 'Sra.', 'Dr.', 'Dra.']],
      ['owner', 'Propietario del contacto', 'user', OWNER_OPTS],
      ['hubspot_team', 'Equipo del propietario', 'enum', ['Ventas Norte', 'Ventas Sur', 'Soporte']],
      ['lifecycle', 'Etapa del ciclo de vida', 'enum', LIFECYCLE],
      ['status', 'Estado del lead', 'enum', LEAD_STATUS],
      ['hs_persona', 'Persona', 'enum', PERSONAS],
      ['hs_buying_role', 'Rol de compra', 'enum', BUYING_ROLES],
      ['hs_lead_status_date', 'Fecha del estado del lead', 'date'],
      ['company', 'Empresa principal', 'text'],
      ['associatedcompany', 'Nombre de la empresa', 'text'],
      ['industry', 'Sector', 'enum', INDUSTRIES],
      ['website', 'URL del sitio web', 'url'],
      ['address', 'Dirección', 'text'],
      ['city', 'Ciudad', 'text'],
      ['state', 'Estado/Región', 'enum', REGIONS],
      ['zip', 'Código postal', 'text'],
      ['country', 'País/Región', 'enum', COUNTRIES],
      ['hs_timezone', 'Zona horaria', 'enum', TIMEZONES],
      ['hs_language', 'Idioma preferido', 'enum', LANGS],
      ['date_of_birth', 'Fecha de nacimiento', 'date'],
      ['gender', 'Sexo', 'enum', ['Mujer', 'Hombre', 'Prefiere no decirlo']],
      ['marital_status', 'Estado civil', 'enum', ['Soltero/a', 'Casado/a', 'Otro']],
      ['numemployees', 'Número de empleados', 'enum', ['1-5', '5-25', '25-50', '50-100', '100-500']],
      ['annualrevenue', 'Ingresos anuales', 'currency'],
      ['message', 'Mensaje', 'text'],
      ['hs_content_membership_status', 'Estado de membresía', 'enum', ['Activo', 'Inactivo', 'Sin membresía']],
      ['created', 'Fecha de creación', 'datetime'],
      ['lastmodifieddate', 'Fecha de última modificación', 'datetime'],
      ['hs_object_id', 'ID del registro', 'id'],
      ['hs_object_source_label', 'Fuente del registro', 'enum', ['CRM UI', 'Importación', 'Formulario', 'API', 'Chat', 'Integración']],
      ['hs_created_by_user_id', 'Creado por el usuario', 'user', OWNER_OPTS],
      ['hs_updated_by_user_id', 'Actualizado por el usuario', 'user', OWNER_OPTS],
      ['hs_merged_object_ids', 'IDs de registros fusionados', 'text'],
    ]),
    g('Información de la actividad de ventas', [
      ['lastActivity', 'Fecha de la última actividad', 'datetime'],
      ['notes_last_contacted', 'Fecha del último contacto', 'datetime'],
      ['notes_next_activity_date', 'Fecha de la próxima actividad', 'date'],
      ['num_contacted_notes', 'Número de veces contactado', 'number'],
      ['num_notes', 'Número de actividades de ventas', 'number'],
      ['engagements_last_meeting_booked', 'Fecha de la última reunión reservada', 'datetime'],
      ['engagements_last_meeting_booked_source', 'Fuente de la última reunión reservada', 'enum', ['Enlace de reunión', 'Manual', 'Chat']],
      ['hs_last_sales_activity_timestamp', 'Última fecha de actividad de ventas', 'datetime'],
      ['hs_sales_email_last_replied', 'Último correo de ventas respondido', 'datetime'],
      ['hs_sales_email_last_opened', 'Último correo de ventas abierto', 'datetime'],
      ['hs_sales_email_last_clicked', 'Último correo de ventas con clic', 'datetime'],
      ['hs_sequences_is_enrolled', 'Actualmente en secuencia', 'bool', YESNO],
      ['hs_sequences_enrolled_count', 'Número de secuencias inscritas', 'number'],
      ['hs_calls_count', 'Número de llamadas', 'number'],
      ['hs_meetings_count', 'Número de reuniones', 'number'],
      ['hs_tasks_count', 'Número de tareas abiertas', 'number'],
      ['num_associated_deals', 'Número de negocios asociados', 'number'],
      ['total_revenue', 'Ingresos totales', 'currency'],
      ['recent_deal_amount', 'Importe del negocio reciente', 'currency'],
      ['recent_deal_close_date', 'Fecha de cierre del negocio reciente', 'date'],
      ['first_deal_created_date', 'Fecha de creación del primer negocio', 'date'],
      ['closedate', 'Fecha de cierre', 'date'],
      ['days_to_close', 'Días para cerrar', 'number'],
    ]),
    g('Información del ciclo de vida', [
      ['hs_lifecyclestage_subscriber_date', 'Conversión en suscriptor', 'datetime'],
      ['hs_lifecyclestage_lead_date', 'Conversión en lead', 'datetime'],
      ['hs_lifecyclestage_marketingqualifiedlead_date', 'Conversión en lead calificado por marketing', 'datetime'],
      ['hs_lifecyclestage_salesqualifiedlead_date', 'Conversión en lead calificado por ventas', 'datetime'],
      ['hs_lifecyclestage_opportunity_date', 'Conversión en oportunidad', 'datetime'],
      ['hs_lifecyclestage_customer_date', 'Conversión en cliente', 'datetime'],
      ['hs_lifecyclestage_evangelist_date', 'Conversión en evangelista', 'datetime'],
      ['hs_date_entered_lead', 'Fecha de entrada en "Lead"', 'datetime'],
      ['hs_time_in_lead', 'Tiempo en "Lead" (días)', 'number'],
      ['hs_time_to_first_engagement', 'Tiempo hasta la primera interacción (días)', 'number'],
      ['hs_time_between_contact_creation_and_deal_creation', 'Tiempo entre creación de contacto y negocio (días)', 'number'],
      ['hs_time_between_contact_creation_and_deal_close', 'Tiempo entre creación de contacto y cierre (días)', 'number'],
    ]),
    g('Puntuación y cualificación', [
      ['hubspotscore', 'Puntuación de HubSpot', 'number'],
      ['hs_predictivecontactscore_v2', 'Puntuación de probabilidad de cierre', 'number'],
      ['hs_predictivescoringtier', 'Nivel de probabilidad de cierre', 'enum', ['Nivel 1', 'Nivel 2', 'Nivel 3', 'Nivel 4']],
      ['hs_likelihood_to_close', 'Probabilidad de cierre', 'percent'],
      ['hs_is_unworked', 'Sin trabajar', 'bool', YESNO],
      ['hs_ideal_customer_profile', 'Nivel de perfil de cliente ideal', 'enum', ['Nivel 1', 'Nivel 2', 'Nivel 3']],
    ]),
    g('Análisis web', [
      ['source', 'Fuente original', 'enum', SOURCES],
      ['hs_analytics_source_data_1', 'Datos adicionales de la fuente original 1', 'text'],
      ['hs_analytics_source_data_2', 'Datos adicionales de la fuente original 2', 'text'],
      ['hs_latest_source', 'Fuente más reciente', 'enum', SOURCES],
      ['hs_latest_source_data_1', 'Datos adicionales de la fuente más reciente 1', 'text'],
      ['hs_latest_source_data_2', 'Datos adicionales de la fuente más reciente 2', 'text'],
      ['hs_latest_source_timestamp', 'Fecha de la fuente más reciente', 'datetime'],
      ['hs_analytics_num_visits', 'Número de sesiones', 'number'],
      ['hs_analytics_num_page_views', 'Número de páginas vistas', 'number'],
      ['hs_analytics_num_event_completions', 'Número de eventos completados', 'number'],
      ['hs_analytics_average_page_views', 'Promedio de páginas vistas por sesión', 'number'],
      ['hs_analytics_first_visit_timestamp', 'Fecha de la primera visita', 'datetime'],
      ['hs_analytics_last_visit_timestamp', 'Fecha de la última visita', 'datetime'],
      ['hs_analytics_first_timestamp', 'Fecha de la primera actividad', 'datetime'],
      ['hs_analytics_last_timestamp', 'Fecha de la última actividad web', 'datetime'],
      ['hs_analytics_first_url', 'URL de la primera página vista', 'url'],
      ['hs_analytics_last_url', 'URL de la última página vista', 'url'],
      ['hs_analytics_first_referrer', 'URL de referencia de la primera visita', 'url'],
      ['hs_analytics_last_referrer', 'URL de referencia de la última visita', 'url'],
      ['hs_analytics_first_touch_converting_campaign', 'Campaña de conversión de primer contacto', 'text'],
      ['hs_analytics_last_touch_converting_campaign', 'Campaña de conversión de último contacto', 'text'],
      ['ip', 'Dirección IP', 'text'],
      ['hs_ip_timezone', 'Zona horaria según IP', 'enum', TIMEZONES],
      ['ip_city', 'Ciudad según IP', 'text'],
      ['ip_state', 'Estado/Región según IP', 'enum', REGIONS],
      ['ip_country', 'País según IP', 'enum', COUNTRIES],
      ['hs_google_click_id', 'ID de clic de Google Ads', 'text'],
      ['hs_facebook_click_id', 'ID de clic de Facebook', 'text'],
    ]),
    g('Información de la conversión', [
      ['first_conversion_event_name', 'Primera conversión', 'enum', ['Formulario de contacto', 'Solicitar presupuesto', 'Descarga de catálogo', 'Suscripción al boletín']],
      ['first_conversion_date', 'Fecha de la primera conversión', 'datetime'],
      ['recent_conversion_event_name', 'Conversión reciente', 'enum', ['Formulario de contacto', 'Solicitar presupuesto', 'Descarga de catálogo', 'Suscripción al boletín']],
      ['recent_conversion_date', 'Fecha de la conversión reciente', 'datetime'],
      ['num_conversion_events', 'Número de envíos de formularios', 'number'],
      ['num_unique_conversion_events', 'Número de formularios únicos enviados', 'number'],
      ['hs_first_outreach_date', 'Fecha del primer contacto saliente', 'datetime'],
    ]),
    g('Información del correo electrónico', [
      ['hs_email_delivered', 'Correos de marketing entregados', 'number'],
      ['hs_email_open', 'Correos de marketing abiertos', 'number'],
      ['hs_email_click', 'Correos de marketing con clics', 'number'],
      ['hs_email_bounce', 'Correos de marketing rebotados', 'number'],
      ['hs_email_replied', 'Correos de marketing respondidos', 'number'],
      ['hs_email_last_send_date', 'Fecha del último correo de marketing enviado', 'datetime'],
      ['hs_email_last_open_date', 'Fecha del último correo de marketing abierto', 'datetime'],
      ['hs_email_last_click_date', 'Fecha del último correo de marketing con clic', 'datetime'],
      ['hs_email_first_send_date', 'Fecha del primer correo de marketing enviado', 'datetime'],
      ['hs_email_last_email_name', 'Nombre del último correo de marketing', 'enum', ['Novedades de otoño', 'Guía de ventanas', 'Boletín mensual', 'Oferta de primavera']],
      ['hs_email_optout', 'Se dio de baja de todos los correos', 'bool', YESNO],
      ['hs_email_bad_address', 'Correo con rebote permanente', 'bool', YESNO],
      ['hs_email_quarantined', 'Correo en cuarentena', 'bool', YESNO],
      ['hs_email_is_ineligible', 'Correo no apto para envíos', 'bool', YESNO],
      ['hs_emailconfirmationstatus', 'Estado de confirmación del correo', 'enum', ['Confirmado', 'Pendiente', 'No confirmado']],
      ['hs_email_domain', 'Dominio del correo', 'text'],
      ['currentlyinworkflow', 'Actualmente en workflow', 'bool', YESNO],
      ['hs_marketable_status', 'Estado de contacto de marketing', 'enum', ['Contacto de marketing', 'Contacto que no es de marketing']],
      ['hs_marketable_reason_type', 'Motivo del estado de marketing', 'enum', ['Formulario', 'Importación', 'Manual', 'Workflow']],
      ['hs_marketable_until_renewal', 'De marketing hasta la próxima renovación', 'bool', YESNO],
      ['hs_legal_basis', 'Base legal para procesar los datos del contacto', 'enum', ['Consentimiento', 'Interés legítimo', 'Contrato']], // la escribe la importación (manual de importación, «base legal de procesamiento»)
    ]),
    g('Interacciones en redes sociales', [
      ['twitterhandle', 'Nombre de usuario de Twitter', 'text'],
      ['twitterbio', 'Biografía de Twitter', 'text'],
      ['followercount', 'Seguidores', 'number'],
      ['twitterprofilephoto', 'Foto de perfil de Twitter', 'url'],
      ['hs_twitter_clicks', 'Clics desde Twitter', 'number'],
      ['hs_facebook_clicks', 'Clics desde Facebook', 'number'],
      ['hs_linkedin_clicks', 'Clics desde LinkedIn', 'number'],
      ['hs_linkedinbio', 'Biografía de LinkedIn', 'text'],
      ['hs_social_num_broadcast_clicks', 'Clics en publicaciones sociales', 'number'],
      ['hs_social_last_engagement', 'Última interacción social', 'datetime'],
    ]),
    g('Información del portal del cliente y conversaciones', [
      ['hs_conversations_visitor_email', 'Correo del visitante de conversaciones', 'email'],
      ['hs_last_message_received', 'Último mensaje recibido', 'datetime'],
      ['hs_last_message_sent', 'Último mensaje enviado', 'datetime'],
      ['hs_whatsapp_phone_number', 'Número de WhatsApp', 'phone'],
      ['hs_sa_first_engagement_date', 'Primera interacción de servicio', 'datetime'],
      ['hs_content_membership_registered_at', 'Fecha de registro en el portal', 'datetime'],
    ]),
  ],

  deals: [
    // Real account metadata, GET /crm/v3/properties/deals (2026-11-19).
    g('Propiedades personalizadas de HubSpot', [
      ["hubspot_test_archivo","HubSpot test archivo","text"],
      ["ip__sync_extension__external_source_account_id","Source account ID","text"],
      ["ip__sync_extension__external_source_app_id","Source app ID","text"],
      ["mapsly","Mapsly","text"],
      ["metros_cuadrados","Metros cuadrados","number"],
      ["monto_de_canceleria","Monto de cancelería","number"],
      ["monto_de_inversion","Monto de inversión","number"],
      ["motivo_de_cierre_perdido","Motivo de cierre perdido","enum",["Precio","Flete caro","Duplicado","El cliente perdió el proyecto","No contesta","Desconocido","Falta de seguimiento","Cotización de ejercicio","Tiempo de entrega"]],
      ["niveles","Niveles","number"],
      ["pagina_web_del_proyecto","Pagina Web del proyecto","text"],
      ["presupuesto_del_proyecto","Presupuesto del proyecto","number"],
      ["representante","Representante","enum"],
      ["superficie_de_obra","Superficie de obra","number"],
      ["superficie_proyectada","Superficie proyectada","number"],
      ["tag","Tag","enum",["Vidrio Templado","Vidrio laminado","Vidrio Insulado","Impresión Digital","Puertas de Baño","Barandales","Cancelería Residencial","Cancelería Anti-Huracán","Fachada con Arañas","Fachada con sistema stick","Fachada Modular","Ingeniería  de fachadas","Vidrio Curvo"]],
      ["tipo_de_construccion","Tipo de Construcción","text"],
      ["tipo_de_loza","Tipo de Losa","text"],
      ["tipo_de_muro","Tipo de Muro","text"],
      ["tipo_de_obra","Tipo de Obra","text"],
      ["tipo_de_planos","Tipo de planos","text"],
      ["tipo_de_proyecto","Tipo de proyecto","text"],
      ["tipo_de_sistema_constructivo","Tipo de sistema constructivo","enum",["Cancelaria","Vidrio"]],
      ["tipo_sugerido","Tipo_sugerido","text"],
      ["ubicacion_del_proyecto_","Ubicación del Proyecto","text"],
      ["url_del_sitio_web","Pagina del proyecto","text"],
      ["url_google_maps","URL ubicación de Google Maps","text"],
      ["usuario_creador_easy_glass","Usuario Creador Easy-Glass","enum"],
      ["valor_del_proyecto","Valor del proyecto","number"],
      ["vendedor","Vendedor","text"],
    ]),
    g('Información del negocio', [
      ['name', 'Nombre del negocio', 'text'],
      ['amount', 'Importe', 'currency'],
      ['deal_currency_code', 'Moneda', 'enum', CURRENCIES],
      ['amount_in_home_currency', 'Importe en moneda de la empresa', 'currency'],
      ['pipeline', 'Pipeline', 'enum'], // the choices are the account's real pipelines (dealPipelineDefs), never a static list
      ['stage', 'Etapa del negocio', 'stage'],
      ['closeDate', 'Fecha de cierre', 'date'],
      ['owner', 'Propietario del negocio', 'user', OWNER_OPTS],
      ['hubspot_team', 'Equipo del propietario', 'enum', ['Ventas Norte', 'Ventas Sur']],
      ['type', 'Tipo de negocio', 'enum', DEAL_TYPES],
      ['priority', 'Prioridad', 'priority'],
      ['description', 'Descripción del negocio', 'text'],
      ['hs_next_step', 'Siguiente paso', 'enum', ['Enviar propuesta', 'Llamar al cliente', 'Visita técnica', 'Esperar firma', 'Reunión de cierre']],
      ['closedLostReason', 'Motivo del cierre perdido', 'text'],
      ['closed_lost_reason', 'Motivo de pérdida (anterior)', 'enum', LOST_REASONS],
      ['closedWonReason', 'Motivo del cierre ganado', 'text'],
      ['closed_won_reason', 'Motivo de ganancia (anterior)', 'enum', WON_REASONS],
      ['hs_deal_stage_probability', 'Probabilidad del negocio', 'percent'],
      ['hs_deal_score', 'Puntuación del negocio', 'number'],
      ['hs_campaign', 'Campaña', 'enum', ['Promoción otoño', 'Guía de ventanas', 'Feria Construmat', 'Sin campaña']],
      ['hs_tag_ids', 'Etiquetas del negocio', 'enum', ['Urgente', 'Gran cuenta', 'Reforma', 'Obra nueva']],
      ['company', 'Empresa asociada', 'text'],
      ['num_associated_contacts', 'Número de contactos asociados', 'number'],
      ['hs_num_of_associated_line_items', 'Número de líneas de pedido', 'number'],
      ['created', 'Fecha de creación', 'datetime'],
      ['hs_lastmodifieddate', 'Fecha de última modificación', 'datetime'],
      ['hs_object_id', 'ID del registro', 'id'],
      ['hs_object_source_label', 'Fuente del registro', 'enum', ['CRM UI', 'Importación', 'API', 'Workflow']],
      ['hs_created_by_user_id', 'Creado por el usuario', 'user', OWNER_OPTS],
      ['hs_updated_by_user_id', 'Actualizado por el usuario', 'user', OWNER_OPTS],
      ['hs_is_closed', 'Está cerrado', 'bool', YESNO],
      ['hs_is_closed_won', 'Está cerrado ganado', 'bool', YESNO],
      ['hs_closed_won_date', 'Fecha de cierre ganado', 'datetime'],
      ['hs_closed_lost_date', 'Fecha de cierre perdido', 'datetime'],
      ['days_to_close', 'Días para cerrar', 'number'],
      ['hs_deal_collaborators', 'Colaboradores del negocio', 'user', OWNER_OPTS],
      ['hs_import_ids', 'IDs de importación', 'text'],
    ]),
    g('Información de la actividad del negocio', [
      ['lastActivity', 'Fecha de la última actividad', 'datetime'],
      ['notes_last_contacted', 'Fecha del último contacto', 'datetime'],
      ['notes_next_activity_date', 'Fecha de la próxima actividad', 'date'],
      ['num_contacted_notes', 'Número de veces contactado', 'number'],
      ['num_notes', 'Número de actividades de ventas', 'number'],
      ['engagements_last_meeting_booked', 'Fecha de la última reunión reservada', 'datetime'],
      ['hs_sales_email_last_replied', 'Último correo de ventas respondido', 'datetime'],
      ['hs_latest_meeting_activity', 'Última actividad de reunión', 'datetime'],
      ['hs_calls_count', 'Número de llamadas', 'number'],
      ['hs_open_tasks_count', 'Número de tareas abiertas', 'number'],
    ]),
    g('Pronóstico e ingresos', [
      ['hs_forecast_amount', 'Importe del pronóstico', 'currency'],
      ['hs_forecast_category', 'Categoría de pronóstico', 'enum', FORECAST],
      ['hs_forecast_probability', 'Probabilidad del pronóstico', 'percent'],
      ['hs_projected_amount', 'Importe ponderado', 'currency'],
      ['hs_projected_amount_in_home_currency', 'Importe ponderado en moneda de la empresa', 'currency'],
      ['hs_manual_forecast_category', 'Categoría de pronóstico manual', 'enum', FORECAST],
      ['hs_arr', 'Ingresos recurrentes anuales', 'currency'],
      ['hs_mrr', 'Ingresos recurrentes mensuales', 'currency'],
      ['hs_acv', 'Valor anual del contrato', 'currency'],
      ['hs_tcv', 'Valor total del contrato', 'currency'],
      ['hs_exchange_rate', 'Tipo de cambio', 'number'],
      ['hs_likelihood_to_close', 'Probabilidad de cierre (IA)', 'percent'],
    ]),
    g('Etapas del pipeline', [
      ['hs_date_entered_current_stage', 'Fecha de entrada en la etapa actual', 'datetime'],
      ['hs_time_in_current_stage', 'Tiempo en la etapa actual (días)', 'number'],
      ['hs_date_entered_appointment', 'Fecha de entrada en "Cita programada"', 'datetime'],
      ['hs_time_in_appointment', 'Tiempo en "Cita programada" (días)', 'number'],
      ['hs_date_entered_qualified', 'Fecha de entrada en "Calificado para comprar"', 'datetime'],
      ['hs_time_in_qualified', 'Tiempo en "Calificado para comprar" (días)', 'number'],
      ['hs_date_entered_presentation', 'Fecha de entrada en "Presentación programada"', 'datetime'],
      ['hs_time_in_presentation', 'Tiempo en "Presentación programada" (días)', 'number'],
      ['hs_date_entered_decision', 'Fecha de entrada en "Decisión pendiente"', 'datetime'],
      ['hs_time_in_decision', 'Tiempo en "Decisión pendiente" (días)', 'number'],
      ['hs_date_entered_contract', 'Fecha de entrada en "Contrato enviado"', 'datetime'],
      ['hs_time_in_contract', 'Tiempo en "Contrato enviado" (días)', 'number'],
      ['hs_date_entered_won', 'Fecha de entrada en "Cerrado ganado"', 'datetime'],
      ['hs_date_entered_lost', 'Fecha de entrada en "Cerrado perdido"', 'datetime'],
      ['hs_v2_cumulative_time_in_stage', 'Tiempo acumulado en etapas (días)', 'number'],
      ['hs_num_times_stage_changed', 'Número de cambios de etapa', 'number'],
    ]),
    g('Información de análisis', [
      ['hs_analytics_source', 'Fuente original', 'enum', SOURCES],
      ['hs_analytics_source_data_1', 'Datos adicionales de la fuente original 1', 'text'],
      ['hs_analytics_source_data_2', 'Datos adicionales de la fuente original 2', 'text'],
      ['hs_analytics_latest_source', 'Fuente más reciente', 'enum', SOURCES],
      ['hs_analytics_latest_source_timestamp', 'Fecha de la fuente más reciente', 'datetime'],
      ['hs_analytics_latest_source_contact', 'Fuente más reciente (contacto)', 'enum', SOURCES],
      ['hs_analytics_latest_source_company', 'Fuente más reciente (empresa)', 'enum', SOURCES],
    ]),
    g('Pagos y cotizaciones', [
      ['hs_total_payments', 'Pagos totales', 'currency'],
      ['hs_last_payment_date', 'Fecha del último pago', 'date'],
      ['hs_num_quotes', 'Número de cotizaciones', 'number'],
      ['hs_latest_quote_status', 'Estado de la última cotización', 'enum', ['Borrador', 'Pendiente de aprobación', 'Publicada', 'Firmada', 'Caducada']],
      ['hs_invoice_status', 'Estado de la factura', 'enum', ['Sin factura', 'Borrador', 'Enviada', 'Pagada', 'Vencida']],
    ]),
  ],

  companies: [
    g('Información de la empresa', [
      ['name', 'Nombre de la empresa', 'text'],
      ['domain', 'Nombre de dominio de la empresa', 'url'],
      ['hs_additional_domains', 'Dominios adicionales', 'text'],
      ['website', 'URL del sitio web', 'url'],
      ['phone', 'Número de teléfono', 'phone'],
      ['owner', 'Propietario de la empresa', 'user', OWNER_OPTS],
      ['industry', 'Sector', 'enum', INDUSTRIES],
      ['type', 'Tipo', 'enum', ['Cliente potencial', 'Socio', 'Revendedor', 'Proveedor', 'Otro']],
      ['description', 'Descripción', 'text'],
      ['address', 'Dirección', 'text'],
      ['city', 'Ciudad', 'text'],
      ['state', 'Estado/Región', 'enum', REGIONS],
      ['zip', 'Código postal', 'text'],
      ['country', 'País/Región', 'enum', COUNTRIES],
      ['employees', 'Número de empleados', 'number'],
      ['revenue', 'Ingresos anuales', 'currency'],
      ['founded_year', 'Año de fundación', 'number'],
      ['lifecycle', 'Etapa del ciclo de vida', 'enum', LIFECYCLE],
      ['hs_lead_status', 'Estado del lead', 'enum', LEAD_STATUS],
      ['is_public', 'Cotiza en bolsa', 'bool', YESNO],
      ['linkedin_company_page', 'Página de LinkedIn', 'url'],
      ['twitterhandle', 'Nombre de usuario de Twitter', 'text'],
      ['hs_parent_company_id', 'Empresa matriz', 'text'],
      ['hs_num_child_companies', 'Número de empresas secundarias', 'number'],
      ['created', 'Fecha de creación', 'datetime'],
      ['hs_lastmodifieddate', 'Fecha de última modificación', 'datetime'],
      ['hs_object_id', 'ID del registro', 'id'],
    ]),
    g('Actividad y ventas', [
      ['lastActivity', 'Fecha de la última actividad', 'datetime'],
      ['notes_last_contacted', 'Fecha del último contacto', 'datetime'],
      ['notes_next_activity_date', 'Fecha de la próxima actividad', 'date'],
      ['num_contacted_notes', 'Número de veces contactado', 'number'],
      ['num_associated_contacts', 'Número de contactos asociados', 'number'],
      ['num_associated_deals', 'Número de negocios asociados', 'number'],
      ['total_revenue', 'Ingresos totales', 'currency'],
      ['recent_deal_amount', 'Importe del negocio reciente', 'currency'],
      ['recent_deal_close_date', 'Fecha de cierre del negocio reciente', 'date'],
      ['hs_analytics_source', 'Fuente original', 'enum', SOURCES],
      ['hs_analytics_num_visits', 'Número de sesiones', 'number'],
      ['hs_analytics_num_page_views', 'Número de páginas vistas', 'number'],
      ['hs_last_booked_meeting_date', 'Fecha de la última reunión reservada', 'datetime'],
      ['hs_last_logged_call_date', 'Fecha de la última llamada registrada', 'datetime'],
      ['hs_last_open_task_date', 'Fecha de la última tarea abierta', 'date'],
      ['hs_last_sales_activity_date', 'Fecha de la última actividad de ventas', 'datetime'],
      ['hs_last_sales_activity_type', 'Tipo de la última actividad de ventas', 'enum', ['Correo', 'Llamada', 'Reunión', 'Nota', 'Tarea']],
      ['hs_sales_email_last_replied', 'Fecha de la última respuesta a un correo de ventas', 'datetime'],
      ['num_notes', 'Número de actividades de ventas', 'number'],
      ['hs_num_open_deals', 'Número de negocios abiertos', 'number'],
      ['hs_num_blockers', 'Número de bloqueadores', 'number'],
      ['hs_num_decision_makers', 'Número de responsables de la decisión', 'number'],
      ['hs_num_contacts_with_buying_roles', 'Número de contactos con rol de compra', 'number'],
      ['engagements_last_meeting_booked', 'Última reunión reservada', 'datetime'],
      ['engagements_last_meeting_booked_campaign', 'Campaña de la última reserva en la herramienta de reuniones', 'text'],
      ['engagements_last_meeting_booked_medium', 'Medio de la última reserva en la herramienta de reuniones', 'text'],
      ['engagements_last_meeting_booked_source', 'Fuente de la última reserva en la herramienta de reuniones', 'text'],
      ['hs_time_in_lead', 'Tiempo en etapa Lead', 'number'],
      ['hs_time_in_customer', 'Tiempo en etapa Cliente', 'number'],
      ['hs_time_in_opportunity', 'Tiempo en etapa Oportunidad', 'number'],
      ['hs_date_entered_lead', 'Fecha de entrada en Lead', 'datetime'],
      ['hs_date_entered_customer', 'Fecha de entrada en Cliente', 'datetime'],
      ['hs_date_exited_lead', 'Fecha de salida de Lead', 'datetime'],
      ['closedate', 'Fecha de cierre', 'datetime'],
      ['first_deal_created_date', 'Fecha de creación del primer negocio', 'datetime'],
      ['days_to_close', 'Días para cerrar', 'number'],
      ['hs_customer_success_ticket_sentiment', 'Sentimiento de los tickets', 'enum', ['Positivo', 'Neutral', 'Negativo']],
      ['hs_is_target_account', 'Cuenta objetivo', 'bool', YESNO],
      ['hs_target_account_probability', 'Probabilidad de cuenta objetivo', 'percent'],
      ['hs_target_account_recommendation_state', 'Estado de la recomendación de cuenta objetivo', 'enum', ['Sin revisar', 'Aceptada', 'Descartada']],
      ['hs_ideal_customer_profile', 'Nivel de perfil de cliente ideal', 'enum', ['Nivel 1', 'Nivel 2', 'Nivel 3']],
      ['hs_predictivecontactscore_v2', 'Puntuación predictiva de la empresa', 'number'],
      ['hs_likelihood_to_close', 'Probabilidad de cierre', 'percent'],
      ['current_customer', 'Cliente actual', 'enum', YESNO],
      ['hs_pinned_engagement_id', 'ID de la actividad fijada', 'id'],
    ]),
    g('Información de la empresa (ampliada)', [
      ['about_us', 'Acerca de nosotros', 'text'],
      ['address2', 'Dirección 2', 'text'],
      ['hs_state_code', 'Código de estado/región', 'text'],
      ['hs_country_code', 'Código de país/región', 'text'],
      ['timezone', 'Zona horaria', 'text'],
      ['total_money_raised', 'Capital total recaudado', 'currency'],
      ['annualrevenue', 'Ingresos anuales estimados', 'currency'],
      ['hs_annual_revenue_currency_code', 'Código de divisa de los ingresos anuales', 'text'],
      ['hs_revenue_range', 'Rango de ingresos', 'enum', ['Menos de 1 M', '1-10 M', '10-50 M', '50-100 M', 'Más de 100 M']],
      ['numberofemployees', 'Rango de empleados', 'enum', ['1-10', '11-50', '51-200', '201-500', '501-1000', 'Más de 1000']],
      ['web_technologies', 'Tecnologías web', 'text'],
      ['hs_keywords', 'Palabras clave', 'text'],
      ['hs_logo_url', 'URL del logotipo', 'url'],
      ['hs_all_owner_ids', 'Todos los IDs de propietario', 'text'],
      ['hs_all_team_ids', 'Todos los IDs de equipo', 'text'],
      ['hs_all_accessible_team_ids', 'Todos los IDs de equipo con acceso', 'text'],
      ['hs_user_ids_of_all_owners', 'IDs de usuario de todos los propietarios', 'text'],
      ['hs_created_by_user_id', 'Creado por ID de usuario', 'id'],
      ['hs_updated_by_user_id', 'Actualizado por ID de usuario', 'number'],
      ['hs_merged_object_ids', 'IDs de registros fusionados', 'text'],
      ['hs_was_imported', 'Importado', 'bool', YESNO],
      ['hs_object_source', 'Fuente del registro', 'enum', ['CRM', 'Importación', 'API', 'Formulario', 'Integración']],
      ['hs_object_source_detail_1', 'Detalle 1 de la fuente del registro', 'text'],
      ['hs_object_source_label', 'Etiqueta de la fuente del registro', 'text'],
      ['hs_object_source_user_id', 'ID de usuario de la fuente del registro', 'id'],
      ['hs_read_only', 'Solo lectura', 'bool', YESNO],
      ['hs_avatar_filemanager_key', 'Clave del avatar', 'text'],
      ['hs_is_enriched', 'Enriquecida', 'bool', YESNO],
      ['hs_last_metered_enrichment_timestamp', 'Fecha del último enriquecimiento', 'datetime'],
      ['hs_csm_sentiment', 'Sentimiento del gestor de cuenta', 'enum', ['Positivo', 'Neutral', 'Negativo']],
      ['hs_notes_last_activity', 'Última nota de actividad', 'text'],
      ['hs_task_label', 'Etiqueta de tarea', 'text'],
      ['hs_latest_createdate_of_active_subscriptions', 'Fecha de la última suscripción activa', 'datetime'],
      ['hs_num_open_subscriptions', 'Suscripciones activas', 'number'],
      ['hs_quick_context', 'Contexto rápido', 'text'],
      ['hs_industry_group', 'Grupo del sector', 'text'],
      ['hs_employee_range', 'Rango de empleados (enriquecido)', 'text'],
      ['hs_gps_coordinates', 'Coordenadas GPS', 'text'],
      ['hs_gps_error', 'Error de GPS', 'text'],
      ['hs_import_ids', 'IDs de importación', 'text'],
    ]),
    g('Información sobre redes sociales', [
      ['linkedinbio', 'Biografía en LinkedIn', 'text'],
      ['twitterbio', 'Biografía en Twitter', 'text'],
      ['twitterfollowers', 'Seguidores en Twitter', 'number'],
      ['facebook_company_page', 'Página de Facebook', 'url'],
      ['facebookfans', 'Seguidores en Facebook', 'number'],
      ['googleplus_page', 'Página de Google Plus', 'url'],
      ['hs_linkedin_handle', 'Nombre de usuario de LinkedIn', 'text'],
      ['hs_facebook_handle', 'Nombre de usuario de Facebook', 'text'],
      ['hs_twitter_handle', 'Nombre de usuario de Twitter (enriquecido)', 'text'],
      ['hs_instagram_handle', 'Nombre de usuario de Instagram', 'text'],
      ['hs_youtube_handle', 'Canal de YouTube', 'text'],
      ['hs_tiktok_handle', 'Nombre de usuario de TikTok', 'text'],
    ]),
    g('Historial de análisis web', [
      ['hs_analytics_first_timestamp', 'Hora de la primera actividad', 'datetime'],
      ['hs_analytics_last_timestamp', 'Hora de la última actividad', 'datetime'],
      ['hs_analytics_first_visit_timestamp', 'Hora de la primera sesión', 'datetime'],
      ['hs_analytics_last_visit_timestamp', 'Hora de la última sesión', 'datetime'],
      ['hs_analytics_source_data_1', 'Detalle 1 de la fuente original', 'text'],
      ['hs_analytics_source_data_2', 'Detalle 2 de la fuente original', 'text'],
      ['hs_analytics_latest_source', 'Fuente más reciente', 'enum', SOURCES],
      ['hs_analytics_latest_source_data_1', 'Detalle 1 de la fuente más reciente', 'text'],
      ['hs_analytics_latest_source_data_2', 'Detalle 2 de la fuente más reciente', 'text'],
      ['hs_analytics_latest_source_timestamp', 'Fecha de la fuente más reciente', 'datetime'],
      ['hs_analytics_num_visits_total', 'Cantidad de sesiones', 'number'],
      ['first_contact_createdate', 'Fecha de creación del primer contacto', 'datetime'],
      ['hs_analytics_first_touch_converting_campaign', 'Campaña que generó una conversión en la primera interacción', 'text'],
      ['hs_analytics_last_touch_converting_campaign', 'Campaña que generó una conversión en la última interacción', 'text'],
      ['hs_analytics_num_conversions', 'Número de conversiones', 'number'],
      ['hs_analytics_first_conversion_date', 'Fecha de la primera conversión', 'datetime'],
      ['hs_analytics_first_conversion_event_name', 'Primera conversión', 'text'],
      ['hs_analytics_last_conversion_date', 'Fecha de la última conversión', 'datetime'],
      ['hs_analytics_last_conversion_event_name', 'Última conversión', 'text'],
      ['hs_analytics_average_page_views', 'Páginas vistas por sesión', 'number'],
      ['hs_analytics_bounce_rate', 'Tasa de rebote', 'percent'],
    ]),
    g('Información de la conversión', [
      ['first_conversion_event_name', 'Primera conversión (formulario)', 'text'],
      ['first_conversion_date', 'Fecha de la primera conversión (formulario)', 'datetime'],
      ['recent_conversion_event_name', 'Conversión reciente', 'text'],
      ['recent_conversion_date', 'Fecha de la conversión reciente', 'datetime'],
      ['num_conversion_events', 'Número de envíos de formularios', 'number'],
      ['num_unique_conversion_events', 'Número de formularios únicos enviados', 'number'],
      ['hs_num_landing_pages_viewed', 'Páginas de destino vistas', 'number'],
      ['hs_last_form_submission', 'Último formulario enviado', 'text'],
    ]),
  ],

  tickets: [
    g('Información del ticket', [
      ['name', 'Nombre del ticket', 'text'],
      ['description', 'Descripción del ticket', 'text'],
      ['pipeline', 'Pipeline', 'enum'], // the choices are the account's real pipelines (ticketPipelineDefs), never a static list
      ['status', 'Estado del ticket', 'status'],
      ['priority', 'Prioridad', 'priority'],
      ['owner', 'Propietario del ticket', 'user', OWNER_OPTS],
      ['source', 'Fuente', 'enum', CHANNELS],
      ['hs_ticket_category', 'Categoría', 'enum', TICKET_CATEGORIES],
      ['hs_resolution', 'Resolución', 'enum', ['Problema resuelto', 'Función solicitada', 'Sin acción', 'Duplicado']],
      // The account's 4 real custom ticket properties (HubSpot, hubspotDefined = false; see HUBSPOT_CUSTOM_METADATA.tickets
      // and src/custom-properties.js): always in the catalog, even before the custom_properties table has them.
      ['municipio', 'Municipio', 'text'],
      ['vendedor_solicitante', 'Vendedor solicitante', 'enum', ['Fernando L.', 'Sofía R.', 'Diego G.', 'Laura M.']],
      ['source_incoming_phone', 'Source Incoming Phone', 'text'],
      ['source_incoming_expired', 'Source Incoming Expired', 'number'],
      ['created', 'Fecha de creación', 'datetime'],
      ['closed_date', 'Fecha de cierre', 'datetime'],
      ['hs_lastmodifieddate', 'Fecha de última modificación', 'datetime'],
      ['hs_object_id', 'ID del ticket', 'id'],
      ['hs_import_ids', 'IDs de importación', 'text'],
    ]),
    g('Tiempos y actividad', [
      ['lastActivity', 'Fecha de la última actividad', 'datetime'],
      ['time_to_first_agent_reply', 'Tiempo hasta la primera respuesta (horas)', 'number'],
      ['time_to_close', 'Tiempo hasta el cierre (horas)', 'number'],
      ['hs_last_message_from_visitor', 'Último mensaje del visitante', 'datetime'],
      ['hs_num_times_contacted', 'Número de veces contactado', 'number'],
      ['hs_nps_score', 'Puntuación de satisfacción', 'number'],
      ['hs_sla_status', 'Estado del SLA', 'enum', ['Dentro del SLA', 'En riesgo', 'Fuera del SLA']],
    ]),
  ],

  tasks: [
    g('Información de la tarea', [
      ['name', 'Título', 'text'],
      ['type', 'Tipo de tarea', 'enum', ['Llamada', 'Correo', 'Tarea']],
      ['status', 'Estado', 'status'],
      ['priority', 'Prioridad', 'priority'],
      ['owner', 'Asignada a', 'user', OWNER_OPTS],
      ['due', 'Fecha de vencimiento', 'datetime'],
      ['reminderAt', 'Recordatorio', 'datetime'],
      ['hs_task_body', 'Notas', 'text'],
      ['created', 'Fecha de creación', 'datetime'],
      ['hs_lastmodifieddate', 'Fecha de última modificación', 'datetime'],
      ['hs_object_id', 'ID de la tarea', 'id'],
      ['hs_import_ids', 'IDs de importación', 'text'],
    ]),
  ],
};

// Custom properties (Configuración › Propiedades, inline ones from imports, the real Megaglass ones) join
// the catalog. With Supabase they live in the custom_properties table (supabase/custom-properties.sql):
// data.js reads them at start-up into this module and registers the writer that saves changes back.
// Without the table (local mode) they stay in localStorage, as before.
const CUSTOM_KEY = (type) => `crm:customprops:${type}`;
export { SEED_CONTACT_PROPERTIES, SEED_COMPANY_PROPERTIES, SEED_BY_TYPE, SEED_GROUP };
// Objects the table knows (its check constraint); tasks keep their custom properties in localStorage.
export const CUSTOM_OBJECT_NAME = { contacts: 'contact', companies: 'company', deals: 'deal', tickets: 'ticket' };
const TYPE_OF_OBJECT = Object.fromEntries(Object.entries(CUSTOM_OBJECT_NAME).map(([t, o]) => [o, t]));
const DEFAULT_GROUP = 'Propiedades personalizadas';
let remote = null; // { type: [props] } once the table has been read
let writer = null; // (type, list) => Promise — persists a whole object's list
export const customPropertiesLive = () => remote !== null;
// A table row ↔ the catalog's property shape ({ key, label, kind, options, group, desc, visible, archived });
// `visible` is the table's in_form (asked for in the create form).
export function customPropFromDb(r) {
  const options = Array.isArray(r.options) && r.options.length ? r.options : r.options && Array.isArray(r.options.values) ? r.options.values : undefined;
  return { ...(r.options?.rules || {}), key: r.name, label: r.label || r.name, kind: r.type || 'text', options, group: r.group_name || DEFAULT_GROUP, desc: r.description || '', visible: Boolean(r.in_form ?? r.visible), archived: Boolean(r.archived), archivedAt: r.archived ? r.archived_at || r.archivedAt || null : null, custom: true };
}
export function customPropToDb(type, p) {
  return { objeto: CUSTOM_OBJECT_NAME[type], name: p.key, label: p.label || p.key, type: p.kind || 'text', options: { values: Array.isArray(p.options) ? p.options : [], rules: { required: Boolean(p.required), unique: Boolean(p.unique), sensitive: Boolean(p.sensitive), readOnly: Boolean(p.readOnly), maxLength: p.maxLength || null } }, group_name: p.group || DEFAULT_GROUP, description: p.desc || '', in_form: Boolean(p.visible), archived: Boolean(p.archived), archived_at: p.archived ? p.archivedAt || new Date().toISOString() : null };
}
export function loadCustomProperties(rows) {
  remote = Object.fromEntries(Object.keys(CUSTOM_OBJECT_NAME).map((t) => [t, []]));
  (rows || []).forEach((r) => { const t = TYPE_OF_OBJECT[r.objeto]; if (t) remote[t].push(customPropFromDb(r)); });
}
export function setCustomPropertyWriter(fn) { writer = fn; }
// What is still in localStorage (the one-time migration to the table reads this, then clears it).
export function localCustomProperties(type) {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_KEY(type))) || [];
  } catch {
    return [];
  }
}
export function clearLocalCustomProperties(type) { localStorage.removeItem(CUSTOM_KEY(type)); }
// Without the table, the account's real contact properties still exist (they are part of the catalog).
const withSeed = (type, list) => (SEED_BY_TYPE[type] ? [...list, ...SEED_BY_TYPE[type].filter((s) => !list.some((p) => p && p.key === s.key)).map((s) => ({ ...s }))] : list);
export function customProperties(type) {
  if (remote && CUSTOM_OBJECT_NAME[type]) return (remote[type] || []).map((p) => ({ ...p }));
  return withSeed(type, localCustomProperties(type).filter((p) => p && p.key));
}
// Archiving stamps archivedAt (the 90-day purge counts from it); restoring clears it.
const stampArchived = (p) => (p && p.archived ? { ...p, archivedAt: p.archivedAt || new Date().toISOString() } : p && p.archivedAt ? { ...p, archivedAt: null } : p);
export function saveCustomProperties(type, listIn) {
  const list = Array.isArray(listIn) ? listIn.map(stampArchived) : listIn;
  if (remote && CUSTOM_OBJECT_NAME[type]) {
    const next = list.map((p) => ({ ...p }));
    // The catalog shows the change at once (a property created inline during an import must be mappable and
    // importable right away); a refused write puts the previous list back.
    const previous = remote[type];
    remote[type] = next;
    if (writer) return Promise.resolve(writer(type, next)).catch((e) => { remote[type] = previous; throw e; });
    return;
  }
  localStorage.setItem(CUSTOM_KEY(type), JSON.stringify(list));
}
// Archived properties older than `cutoff` (ISO) leave for good, as Configuración promises: the lists kept in
// localStorage (every object without the table; tasks always). The table's rows are purged by data.js.
export function purgeArchivedLocalProperties(cutoff) {
  let n = 0;
  for (const type of [...Object.keys(CUSTOM_OBJECT_NAME), 'tasks']) {
    if (remote && CUSTOM_OBJECT_NAME[type]) continue;
    const list = localCustomProperties(type);
    const keep = list.filter((p) => !(p && p.archived && p.archivedAt && String(p.archivedAt) < cutoff));
    if (keep.length === list.length) continue;
    n += list.length - keep.length;
    localStorage.setItem(CUSTOM_KEY(type), JSON.stringify(keep));
  }
  return n;
}
// Custom properties flagged for the create form (Crear contacto…), not archived.
export const formCustomProperties = (type) => customProperties(type).filter((p) => (p.visible || p.required) && !p.archived);
export function propertyGroups(type) {
  const base = PROPERTIES[type] || [];
  // A custom property that is also part of the base catalog (the account's real HubSpot ones) is listed once.
  const baseKeys = new Set(base.flatMap((g) => g.items.map((i) => i[0])));
  const custom = customProperties(type).filter((p) => !p.archived && !baseKeys.has(p.key));
  if (!custom.length) return base;
  const byGroup = {};
  custom.forEach((p) => {
    const title = p.group || 'Propiedades personalizadas';
    (byGroup[title] = byGroup[title] || []).push([p.key, p.label, p.kind, p.options]);
  });
  const groups = base.map((g) => (byGroup[g.title] ? { title: g.title, items: [...g.items, ...byGroup[g.title]] } : g));
  Object.entries(byGroup).forEach(([title, items]) => {
    if (!base.some((g) => g.title === title)) groups.push({ title, items });
  });
  return groups;
}

// Properties the system fills on its own (dates, counters, analytics, scores, conversion and e-mail stats…).
// They are shown everywhere but can't be edited by hand, in the lists or on the record page.
const SYSTEM_PATTERNS = [
  /^created$/, /^lastActivity$/, /^(hs_)?lastmodifieddate$/, /^closed_date$/, /^closedate$/, /^hs_import_ids$/, /^hs_object_(id|source|source_label|source_detail_1|source_user_id)$/,
  /^hs_(created|updated)_by_user_id$/, /^hs_merged_object_ids$/, /^hs_was_imported$/, /^hs_read_only$/, /^hs_all_/, /^hs_user_ids_of_all_owners$/,
  /^hs_pinned_engagement_id$/, /^hs_avatar_filemanager_key$/, /^hs_is_enriched$/, /^hs_last_metered_enrichment_timestamp$/,
  /^notes_/, /^engagements_/, /^num_/, /^hs_num_/, /_count$/, /^hs_(calls|meetings|tasks|open_tasks)_count$/, /^total_revenue$/, /^recent_deal_/, /^first_deal_created_date$/,
  /^days_to_close$/, /^hs_last_(sales_activity|booked_meeting|logged_call|open_task|message|form_submission|payment)/, /^hs_latest_meeting_activity$/, /^hs_sales_email_/, /^hs_sequences_/,
  /^hs_lifecyclestage_/, /^hs_date_(entered|exited)_/, /^hs_time_(in|to|between)_/, /^hs_v2_/, /^time_to_/,
  /^hubspotscore$/, /^hs_predictive/, /^hs_likelihood_to_close$/, /^hs_is_unworked$/, /^hs_target_account_(probability|recommendation_state)$/, /^hs_deal_(score|stage_probability)$/,
  /^hs_analytics_/, /^hs_latest_source/, /^ip(_|$)/, /^hs_ip_/, /^hs_(google|facebook)_click_id$/, /^(first|recent)_conversion_/, /^hs_first_outreach_date$/, /^first_contact_createdate$/,
  /^hs_email_(delivered|open|click|bounce|replied|last_|first_|bad_address|quarantined|is_ineligible|domain)/, /^hs_emailconfirmationstatus$/, /^currentlyinworkflow$/, /^hs_marketable_(reason_type|until_renewal)$/,
  /^followercount$/, /^twitterfollowers$/, /^facebookfans$/, /^hs_(twitter|facebook|linkedin)_clicks$/, /^hs_social_/, /^hs_conversations_visitor_email$/, /^hs_sa_first_engagement_date$/, /^hs_content_membership_registered_at$/,
  /^amount_in_home_currency$/, /^hs_is_closed/, /^hs_closed_(won|lost)_date$/, /^hs_forecast_(amount|probability)$/, /^hs_projected_amount/, /^hs_(arr|mrr|acv|tcv|exchange_rate)$/,
  /^hs_total_payments$/, /^hs_latest_quote_status$/, /^hs_invoice_status$/, /^hs_latest_createdate_of_active_subscriptions$/, /^hs_nps_score$/, /^hs_sla_status$/, /^hs_lead_status_date$/, /^associatedcompany$/,
];
// Keys whose meaning depends on the object: "Fuente original" is system-set for contacts, while a ticket's "Fuente" is chosen by hand.
const SYSTEM_BY_TYPE = { contacts: ['source', 'marketingOptOutAt', 'marketingOptOutReason'], companies: [], deals: [], tickets: [], tasks: [] };
export function isSystemProperty(type, key) {
  if (!key) return false;
  if (HUBSPOT_CUSTOM_METADATA[type]?.[key]?.readOnly) return true;
  if (customProperties(type).some((p) => p.key === key && p.readOnly)) return true;
  if ((SYSTEM_BY_TYPE[type] || []).includes(key)) return true;
  if (customProperties(type).some((p) => p.key === key)) return false;
  return SYSTEM_PATTERNS.some((re) => re.test(key));
}

export function propertyList(type) {
  const customKeys = new Set(customProperties(type).map((p) => p.key));
  return propertyGroups(type).flatMap((grp) => grp.items.map(([key, label, kind, options]) => withPropertyOverride(type, { ...customProperties(type).find((p) => p.key === key), key, label, kind, options, hubspot: HUBSPOT_CUSTOM_METADATA[type]?.[key], group: grp.title, system: isSystemProperty(type, key), custom: customKeys.has(key) })));
}
// Opciones efectivas de una propiedad de selección (catálogo + cambios de Configuración › Propiedades,
// src/property-options.js): `optionDefs` (todas, con `hidden`), `choices` ([valor, etiqueta] de las activas),
// `options` (valores activos: la forma que ya leían listas, fichas, filtros y formularios), `defaultValue` (al crear
// registros) y `overridden` (la persona cambió las opciones). Con metadatos de HubSpot, `hubspot.options` también
// refleja los cambios (la ficha los lee con su `hidden`). La descripción editada de una propiedad del sistema también.
function withPropertyOverride(type, p) {
  const ov = propertyOverride(type, p.key);
  const hasOptions = p.kind === 'enum' || Boolean(p.hubspot && Array.isArray(p.hubspot.options) && p.hubspot.options.length);
  if (!ov && !hasOptions) return p;
  const out = { ...p };
  if (ov) {
    if (ov.desc !== undefined && ov.desc !== null && !p.custom) out.desc = ov.desc;
    out.defaultValue = ov.default || '';
    out.overridden = Array.isArray(ov.options);
  }
  if (hasOptions) {
    const defs = applyOptionOverride(baseOptionDefs(p.hubspot, p.options), ov);
    out.optionDefs = defs;
    out.choices = defs.filter((d) => !d.hidden).map((d) => [d.value, d.label]);
    // `options` keeps every value (archived ones included, as the catalog always did); what is offered to choose
    // comes from `choices`.
    if (defs.length) out.options = defs.map((d) => d.value);
    if (p.hubspot && Array.isArray(p.hubspot.options) && p.hubspot.options.length) out.hubspot = { ...p.hubspot, options: defs.map((d, i) => ({ label: d.label, value: d.value, hidden: d.hidden, displayOrder: i })) };
  }
  return out;
}
// Etiqueta que muestra un valor guardado de una propiedad de selección (una opción renombrada o archivada sigue
// leyéndose con su etiqueta); sin definiciones, el valor tal cual.
export const optionLabel = (p, v) => (p && Array.isArray(p.optionDefs) && p.optionDefs.length ? optionLabelOf(p.optionDefs, v) : v);

export function propertyMap(type) {
  return Object.fromEntries(propertyList(type).map((p) => [p.key, p]));
}
