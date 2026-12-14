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

function emailFailure(code, providerStatus) {
  // Log only known diagnostic codes, never keys, addresses, or message bodies.
  console.error(JSON.stringify({event:'inquiry_email_failed',code,...(providerStatus?{providerStatus}:{})}));
  return json({error:code==='email_rate_limit'?'rate_limit':'unavailable',code},code==='email_rate_limit'?429:503);
}

export function providerFailureCode(status, result) {
  const message = typeof result?.message === 'string' ? result.message : '';
  if (status===429) return 'email_rate_limit';
  if (/domain.*not verified/i.test(message)) return 'email_sender_unverified';
  if (/only send testing emails/i.test(message)) return 'email_test_recipient_restricted';
  if (status===401 || /api key.*(?:invalid|not active|suspended)/i.test(message)) return 'email_auth_failed';
  if (status===403) return 'email_permission_denied';
  if (status===400 || status===422) return 'email_request_rejected';
  return 'email_provider_unavailable';
}

async function receiveInquiry(request, env) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({error:'forbidden'},403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) return json({error:'validation'},400);
  let values;
  try { values = validateInquiry(await readJson(request)); } catch { return json({error:'validation'},400); }
  if (!values) return json({error:'validation'},400);
  const apiKey = env.RESEND_API_KEY?.trim();
  const sender = env.CONTACT_FROM?.trim();
  if (!apiKey) return emailFailure('email_api_key_missing');
  if (!sender) return emailFailure('email_sender_missing');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method:'POST',
      headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},
      body:JSON.stringify({
        from:sender,
        to:['KolmanRobert@seznam.cz'],
        reply_to:values.email,
        subject:`Poptávka z portfolia: ${values.name}`,
        text:`Jméno: ${values.name}\nE-mail: ${values.email}\nSlužba: ${values.service}\nRozpočet: ${values.budget}\n\n${values.message}`,
      }),
      signal:AbortSignal.timeout(10000),
    });
    const result = await response.json().catch(()=>null);
    if (!response.ok) return emailFailure(providerFailureCode(response.status,result),response.status);
    if (!result?.id) return emailFailure('email_invalid_response',response.status);
    return json({ok:true,id:result.id},200);
  } catch (error) {
    return emailFailure(['TimeoutError','AbortError'].includes(error?.name)?'email_timeout':'email_network_error');
  }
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
        headers['Cache-Control'] = 'private, no-store';
      } else {
        headers['Cache-Control'] = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
      }
      return new Response(request.method === 'HEAD' ? null : body, {headers});
    },
  };
}
