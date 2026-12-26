/**
 * Optional AI mode for Taktstokk.
 * Not deployed. No API key is stored in this file.
 *
 *   wrangler secret put AI_API_KEY
 *   wrangler secret put ALLOWED_ORIGIN   # or set it under [vars]
 *
 * The browser sends { locale, transcript }. This worker returns
 * { utterance, done }. The key stays in the Worker secret.
 * POST /interview requires a browser Origin equal to ALLOWED_ORIGIN.
 * The key is sent only to an https host listed in AI_ALLOWED_HOSTS
 * (default: api.openai.com).
 */

const MAX_BODY = 100_000;

function corsHeaders(origin) {
  if (!origin) return { vary: 'Origin' };
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'Origin'
  };
}

export function upstreamBase(env) {
  const raw = String(env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  const allowed = String(env.AI_ALLOWED_HOSTS || 'api.openai.com')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  if (!allowed.includes(url.hostname.toLowerCase())) return null;
  return raw;
}

export default {
  async fetch(request, env) {
    const origin = String(env.ALLOWED_ORIGIN || '').trim();
    const requestOrigin = request.headers.get('origin');
    const matched = Boolean(origin) && requestOrigin === origin;
    const headers = matched ? corsHeaders(origin) : { vary: 'Origin' };

    if (request.method === 'OPTIONS') {
      if (!matched) return new Response(null, { status: 403, headers });
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      return Response.json({
        ok: true,
        service: 'taktstokk',
        configured: Boolean(env.AI_API_KEY && origin)
      }, { headers: { 'content-type': 'application/json', vary: 'Origin' } });
    }

    if (request.method !== 'POST' || url.pathname !== '/interview') {
      return Response.json({ error: 'not_found' }, { status: 404, headers });
    }
    if (!matched) {
      return Response.json({ error: 'origin_rejected' }, { status: 403, headers });
    }
    if (!env.AI_API_KEY) {
      return Response.json({ error: 'missing_secret' }, { status: 503, headers });
    }
    const base = upstreamBase(env);
    if (!base) {
      return Response.json({ error: 'upstream_not_allowed' }, { status: 503, headers });
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY) {
      return Response.json({ error: 'body_too_large' }, { status: 413, headers });
    }
    let body;
    try {
      body = JSON.parse(raw || '{}');
    } catch {
      return Response.json({ error: 'bad_json' }, { status: 400, headers });
    }

    const transcript = Array.isArray(body.transcript) ? body.transcript.slice(-30) : [];
    const locale = body.locale === 'en' ? 'en' : 'nb';
    const model = env.AI_MODEL || 'gpt-4.1-mini';
    const system = locale === 'en'
      ? 'You are Maestro, interviewing one person about how their work actually runs. Ask one short question at a time about role, recurring tasks, frequency, active minutes, tools, hand-offs, manual copy-paste or spreadsheets, waiting and errors. Return JSON only: {"utterance":"...","done":false}. Never invent numbers the person did not say.'
      : 'Du er Maestro og kartlegger hvordan arbeidet faktisk gjøres. Still ett kort spørsmål om gangen om rolle, gjentakende oppgaver, frekvens, aktive minutter, verktøy, overlevering, manuell kopiering eller regneark, venting og feil. Svar kun med JSON: {"utterance":"...","done":false}. Ikke finn på tall personen ikke har sagt.';

    let upstream;
    try {
      upstream = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${env.AI_API_KEY}`
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: system },
            ...transcript.map((turn) => ({
              role: turn.role === 'guide' ? 'assistant' : 'user',
              content: String(turn.text || '').slice(0, 2000)
            }))
          ]
        })
      });
    } catch {
      return Response.json({ error: 'upstream_unreachable' }, { status: 502, headers });
    }
    if (!upstream.ok) {
      return Response.json({ error: 'upstream_failed' }, { status: 502, headers });
    }

    const data = await upstream.json();
    const content = data?.choices?.[0]?.message?.content || '{}';
    let parsed = {};
    try { parsed = JSON.parse(content); } catch { parsed = {}; }
    return Response.json({
      utterance: String(parsed.utterance || '').slice(0, 600),
      done: Boolean(parsed.done)
    }, { headers });
  }
};
