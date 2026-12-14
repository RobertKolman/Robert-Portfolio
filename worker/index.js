const MAX_BODY_BYTES = 16_384;
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function json(data, status, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {...securityHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra},
  });
}

export function countryLanguage(request) {
  return request.cf?.country === 'CZ' ? 'cs' : 'en';
}

async function readJson(request) {
  if (!request.body || Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) throw new Error('validation');
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error('validation');
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function validateInquiry(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || input.consent !== true) return null;
  if (input.website !== undefined && input.website !== '') return null;
  const values = {};
  for (const [key, min, max] of [['name', 2, 120], ['email', 3, 254], ['service', 1, 80], ['budget', 1, 80], ['message', 10, 6000]]) {
    if (typeof input[key] !== 'string') return null;
    const value = input[key].trim();
    if (value.length < min || value.length > max || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value)) return null;
    if (key !== 'message' && /[\r\n\t]/.test(value)) return null;
    values[key] = value;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) return null;
  if (!['web', 'application', 'consulting'].includes(values.service)) return null;
  if (!['discuss', 'under-50', '50-150', '150-plus'].includes(values.budget)) return null;
  return values;
}

async function receiveInquiry(request, env) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({error:'forbidden'},403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) return json({error:'validation'},400);
  let values;
  try { values = validateInquiry(await readJson(request)); } catch { return json({error:'validation'},400); }
  if (!values) return json({error:'validation'},400);
  if (!env.RESEND_API_KEY || !env.CONTACT_FROM) return json({error:'unavailable'},503);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method:'POST',
      headers:{'Authorization':`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},
      body:JSON.stringify({
        from:env.CONTACT_FROM,
        to:['KolmanRobert@seznam.cz'],
        reply_to:values.email,
        subject:`Poptávka z portfolia: ${values.name}`,
        text:`Jméno: ${values.name}\nE-mail: ${values.email}\nSlužba: ${values.service}\nRozpočet: ${values.budget}\n\n${values.message}`,
      }),
      signal:AbortSignal.timeout(10000),
    });
    const result = await response.json();
    if (!response.ok || !result.id) return json({error:response.status===429?'rate_limit':'unavailable'},response.status===429?429:503);
    return json({ok:true,id:result.id},200);
  } catch { return json({error:'unavailable'},503); }
}

export function createWorker(assets) {
  return {
    async fetch(request, env = {}) {
      const path = new URL(request.url).pathname;
      if (path === '/api/inquiries') {
        if (request.method !== 'POST') return json({error: 'method_not_allowed'}, 405, {Allow: 'POST'});
        return receiveInquiry(request, env);
      }
      if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', {status: 405, headers: {...securityHeaders, Allow: 'GET, HEAD'}});
      const asset = assets[path === '/' ? '/index.html' : path];
      if (!asset) return new Response('Not found', {status: 404, headers: securityHeaders});
      const headers = {...securityHeaders, 'Content-Type': asset.type};
      let body = asset.body;
      if (path === '/' || path === '/index.html') {
        const language = countryLanguage(request);
        body = body.replace('<html lang="en">', `<html lang="${language}">`);
        headers['Cache-Control'] = 'private, no-store';
        headers['Content-Language'] = language;
      } else {
        headers['Cache-Control'] = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
      }
      return new Response(request.method === 'HEAD' ? null : body, {headers});
    },
  };
}
