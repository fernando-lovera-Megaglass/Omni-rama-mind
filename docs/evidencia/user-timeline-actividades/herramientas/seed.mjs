// Actividades de prueba para el contacto 1 en modo demo (clave crm:contacts:notes:1 de localStorage), con el reloj
// fijo de las pruebas (22-nov-2026 09:00): hoy, ayer y el mes en curso.
export const SEED = [
  { id: 'tl-1', type: 'note', when: new Date(2026, 10, 22, 8, 15).getTime(), who: 'Fernando L.', text: 'Llamar la próxima semana para cerrar la propuesta.', extra: {} },
  { id: 'tl-2', type: 'email', when: new Date(2026, 10, 21, 17, 40).getTime(), who: 'Fernando L.', text: 'Propuesta enviada con los precios actualizados.', extra: { subject: 'Propuesta Megaglass', direction: 'Saliente' } },
  { id: 'tl-3', type: 'call', when: new Date(2026, 10, 21, 11, 5).getTime(), who: 'Sofía R.', text: 'Llamada de seguimiento de la cotización.', extra: { outcome: 'Conectada', direction: 'Saliente', durationMin: 12 } },
  { id: 'tl-4', type: 'meeting', when: new Date(2026, 10, 10, 10, 0).getTime(), who: 'Fernando L.', text: 'Presentación del catálogo en sus oficinas.', extra: { title: 'Presentación', locationType: 'Presencial' } },
  { id: 'tl-5', type: 'task', when: new Date(2026, 10, 8, 9, 0).getTime(), who: 'Fernando L.', text: 'Enviar cotización de ventanas.', extra: { due: new Date(2026, 10, 15, 9, 0).toISOString(), status: 'open' } },
];
export const SEED_KEY = 'crm:contacts:notes:1';
