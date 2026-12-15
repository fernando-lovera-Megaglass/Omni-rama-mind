// Avisos automáticos de negocios (manual Beereaders p.19), en la campana del propietario. Hecho por Orlando Genaro Flores (15-dic-2026).
//   · Oportunidad sin actividad: cierra en los próximos 30 días, sin actividad en los últimos 15 y nada programado.
//   · Fecha de cierre atrasada: ni ganado ni perdido y su fecha de cierre pasó hace 1 día o más.
//   · Revisar contacto o empresa asociados: el negocio no tiene contactos o no tiene empresa.
// Cada aviso sale una sola vez por situación (la clave lleva la fecha que lo causó). Si hay muchos de golpe se
// avisan los primeros y un resumen con el resto, para no llenar la campana.
import { allDeals, dealStageIsClosed, nextActivityOf, linkedIdsOf, accessIdentity } from './data.js';
import { addNotificationOnce, notifications, notifPrefs, recordHref } from './notifications.js';

const DAY = 86400000;
export const SOON_DAYS = 30;
export const IDLE_DAYS = 15;
export const MAX_PER_RUN = 10;
const startOfDay = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const ymd = (iso) => String(iso || '').slice(0, 10);

// Los avisos de un negocio hoy (`now` en milisegundos): [{ kind, key, title, text, href }].
export function alertsForDeal(d, now = Date.now()) {
  if (!d || dealStageIsClosed(d.pipeline, d.stage)) return [];
  const out = [];
  const name = d.name || `#${d.id}`;
  const href = recordHref('deals', d.id);
  const today = startOfDay(now);
  const close = Date.parse(d.closeDate || '');
  if (Number.isFinite(close)) {
    const closeDay = startOfDay(close);
    if (closeDay <= today - DAY) {
      out.push({ kind: 'overdue', key: `deal-alert:overdue:${d.id}:${ymd(d.closeDate)}`, title: `Fecha de cierre atrasada: «${name}»`, text: 'La fecha de cierre ya pasó y el negocio sigue abierto. Actualiza la fecha o ciérralo como ganado o perdido.', href });
    } else if (closeDay >= today && closeDay <= today + SOON_DAYS * DAY) {
      const last = Date.parse(d.lastActivity || '');
      const idle = !Number.isFinite(last) || last < now - IDLE_DAYS * DAY;
      if (idle && !nextActivityOf('deals', d.id)) {
        out.push({ kind: 'idle', key: `deal-alert:idle:${d.id}:${ymd(d.lastActivity) || 'nunca'}:${ymd(d.closeDate)}`, title: `Oportunidad sin actividad: «${name}»`, text: `Cierra en menos de ${SOON_DAYS} días, no tiene actividad en los últimos ${IDLE_DAYS} días y no hay nada programado.`, href });
      }
    }
  }
  const noContact = !linkedIdsOf(d, 'contacts').size;
  const noCompany = !linkedIdsOf(d, 'companies').size;
  if (noContact || noCompany) {
    const what = noContact && noCompany ? 'contactos ni empresa' : noContact ? 'contactos' : 'empresa';
    out.push({ kind: 'assoc', key: `deal-alert:assoc:${d.id}:${noContact ? 'c' : ''}${noCompany ? 'e' : ''}`, title: `Revisar contacto o empresa asociados: «${name}»`, text: `El negocio no tiene ${what} asociados.`, href });
  }
  return out;
}

// El propietario (nombre, como en los negocios) de la persona que usa Omni; '' si aún no se sabe.
export const alertsOwner = () => accessIdentity().name || '';

// Los avisos pendientes de los negocios de `owner` (por defecto, la persona que usa Omni).
export function pendingDealAlerts({ owner = accessIdentity().name, now = Date.now(), deals = allDeals() } = {}) {
  if (!owner) return [];
  const seen = new Set(notifications().map((n) => n.key).filter(Boolean));
  return deals.filter((d) => d.owner === owner).flatMap((d) => alertsForDeal(d, now)).filter((a) => !seen.has(a.key));
}

// Manda a la campana los avisos nuevos. Devuelve cuántos negocios avisó.
export function runDealAlerts(opts = {}) {
  if (notifPrefs().deal_alerts === false) return 0;
  const owner = opts.owner ?? accessIdentity().name;
  const pending = pendingDealAlerts({ ...opts, owner });
  if (!pending.length) return 0;
  const shown = pending.slice(0, MAX_PER_RUN);
  shown.forEach((a) => addNotificationOnce({ kind: 'deal-alert', to: owner, key: a.key, title: a.title, text: a.text, href: a.href }));
  const rest = pending.length - shown.length;
  if (rest > 0) {
    addNotificationOnce({ kind: 'deal-alert', to: owner, key: `deal-alert:summary:${ymd(new Date(opts.now ?? Date.now()).toISOString())}:${pending.length}`, title: `Tienes ${rest} avisos más de tus negocios`, text: 'Negocios sin actividad, con la fecha de cierre atrasada o sin contacto o empresa. Revísalos en Negocios.', href: 'deals/' });
    // los que no cupieron quedan pendientes: salen en la próxima revisión
  }
  return shown.length;
}
