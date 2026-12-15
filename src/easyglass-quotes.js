// Cotizaciones reales de EasyGlass para el menú «Cotizaciones» del correo (hecho por Orlando Genaro Flores).
// El navegador nunca ve la dirección de EasyGlass: pregunta a la función de Supabase easyglass-quotes,
// que guarda el acceso en el secreto EASYGLASS_MCP_URL y busca con la herramienta buscar_presupuestos.
import { supabase } from './supabaseClient.js';

let client = supabase;
// Las pruebas inyectan un cliente falso con functions.invoke.
export const setQuotesClient = (c) => { client = c; };

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const NOT_CONNECTED = 'EasyGlass no está conectado';

const money = (total, moneda) => {
  const n = Number(total);
  const amount = Number.isFinite(n) ? n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
  return [moneda, amount].filter(Boolean).join(' ');
};

export const quoteLabel = (q) => [`Folio ${q.folio}`, q.proyecto, money(q.total, q.moneda), q.estatus ? `(${q.estatus})` : ''].filter(Boolean).join(' — ').replace(/ — \(/, ' (');

// Lo que se inserta en el correo: folio, proyecto, cliente, importe y fecha (sin el id interno).
export const quoteHtml = (q) => `<p>🧾 <strong>Cotización folio ${esc(q.folio)}</strong>${q.proyecto ? ` — ${esc(q.proyecto)}` : ''}<br>${q.cliente ? `${esc(q.cliente)} · ` : ''}${esc(money(q.total, q.moneda))}${q.fecha ? ` · ${esc(q.fecha)}` : ''}</p>`;

const statusOf = (error) => (error && error.context && typeof error.context.status === 'number' ? error.context.status : 0);
const bodyOf = async (error) => {
  try { return error && error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch { return null; }
};

// → { ok: true, quotes } | { ok: false, reason: 'not_configured' | 'auth' | 'error', message }
export async function fetchQuotes({ q = '', limite = 10 } = {}) {
  if (!client || !client.functions) return { ok: false, reason: 'not_configured', message: NOT_CONNECTED };
  try {
    const { data, error } = await client.functions.invoke('easyglass-quotes', { body: { q: String(q || '').trim(), limite } });
    if (error) {
      const body = await bodyOf(error);
      const status = statusOf(error);
      if (status === 503 || (body && body.code === 'not_configured')) return { ok: false, reason: 'not_configured', message: NOT_CONNECTED };
      if (status === 401 || (body && body.code === 'auth')) return { ok: false, reason: 'auth', message: 'Inicia sesión en Omni para ver las cotizaciones' };
      return { ok: false, reason: 'error', message: (body && body.error) || 'No se pudieron leer las cotizaciones de EasyGlass' };
    }
    return { ok: true, quotes: Array.isArray(data && data.quotes) ? data.quotes : [] };
  } catch {
    return { ok: false, reason: 'error', message: 'No se pudieron leer las cotizaciones de EasyGlass' };
  }
}
