// easyglass-quotes: los presupuestos reales de EasyGlass para el menú «Cotizaciones» del correo (src/compose.js).
// Hecho por Orlando Genaro Flores (15-dic-2026). Decisión del usuario: las cotizaciones salen de EasyGlass.
//
// POST (Authorization: Bearer <JWT de Supabase>) { q?: string, folio?: number, limite?: number }
//   → { quotes: [{ id, folio, cliente, proyecto, total, moneda, fecha, estatus }] }
//
// EasyGlass se consulta por su servidor MCP (HTTP, JSON-RPC: initialize + tools/call «buscar_presupuestos», que
// solo LEE). Su dirección lleva una clave, por eso vive en un secreto de Supabase y nunca en la página:
//   supabase secrets set EASYGLASS_MCP_URL="https://cotizador.megaglass.us:8010/mcp/<clave>"
// Sin ese secreto responde 503 { code: 'not_configured' } y Omni dice que EasyGlass no está conectado.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (error: string, status: number, code: string) => json({ error, code }, status);

async function signedIn(req: Request): Promise<boolean> {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (!jwt || !url || !anon) return false;
  const c = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${jwt}` } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await c.auth.getUser(jwt);
  return !error && Boolean(data.user);
}

// A JSON-RPC answer, plain JSON or Server-Sent Events (the MCP «streamable HTTP» transport may use either).
async function rpcBody(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if ((res.headers.get('Content-Type') || '').includes('text/event-stream')) {
    const lines = text.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).filter(Boolean);
    for (const l of lines.reverse()) { try { const m = JSON.parse(l); if (m && (m.result || m.error)) return m; } catch { /* next */ } }
    return {};
  }
  return text ? JSON.parse(text) : {};
}

async function buscarPresupuestos(endpoint: string, args: Record<string, unknown>) {
  const base = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  const init = await fetch(endpoint, { method: 'POST', headers: base, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'omni-crm', version: '1' } } }) });
  if (!init.ok) throw new Error(`EasyGlass no respondió (HTTP ${init.status}).`);
  await rpcBody(init);
  const session = init.headers.get('Mcp-Session-Id');
  const headers: Record<string, string> = session ? { ...base, 'Mcp-Session-Id': session } : base;
  await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) }).then((r) => r.text()).catch(() => '');
  const res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'buscar_presupuestos', arguments: args } }) });
  if (!res.ok) throw new Error(`EasyGlass no respondió (HTTP ${res.status}).`);
  const msg = await rpcBody(res) as { result?: { content?: { type: string; text?: string }[]; isError?: boolean }; error?: { message?: string } };
  if (msg.error) throw new Error(msg.error.message || 'EasyGlass devolvió un error.');
  const text = (msg.result?.content || []).find((c) => c.type === 'text')?.text || '{}';
  if (msg.result?.isError) throw new Error(text);
  const parsed = JSON.parse(text) as { datos?: Record<string, unknown>[] };
  return (parsed.datos || []).map((d) => ({ id: d.id, folio: d.folio, cliente: d.cliente, proyecto: d.proyecto, total: d.total, moneda: d.moneda, fecha: d.fecha, estatus: d.estatus }));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail('Usa POST', 405, 'method');
  try {
    if (!(await signedIn(req))) return fail('Inicia sesión en Omni para ver las cotizaciones.', 401, 'auth');
    const endpoint = Deno.env.get('EASYGLASS_MCP_URL');
    if (!endpoint) return fail('EasyGlass no está conectado: falta el secreto EASYGLASS_MCP_URL en Supabase.', 503, 'not_configured');
    const b = await req.json().catch(() => ({})) as { q?: string; folio?: number; limite?: number };
    const q = String(b.q || '').trim().slice(0, 100);
    const folio = Number(b.folio) || 0;
    if (!folio && q.length < 2) return json({ quotes: [] });
    const limite = Math.min(Math.max(Number(b.limite) || 10, 1), 25);
    const quotes = await buscarPresupuestos(endpoint, folio ? { folio } : { q, limite });
    return json({ quotes });
  } catch (e) {
    console.error(e);
    return fail((e as Error).message || 'No se pudieron leer las cotizaciones de EasyGlass.', 502, 'easyglass');
  }
});
