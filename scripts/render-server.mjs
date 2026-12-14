// Stateless Render server: inquiry content is forwarded by email, never stored.
import {createServer} from 'node:http';
import {readdir, readFile} from 'node:fs/promises';
import {dirname, extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Readable} from 'node:stream';
import {createWorker} from '../worker/index.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const portArgument = process.argv.indexOf('--port');
const port = Number(process.env.PORT || (portArgument === -1 ? 10000 : process.argv[portArgument + 1]));
const origin = new URL(process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL || `http://127.0.0.1:${port}`).origin;
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port.');
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml'};
async function collect(directory, prefix = '') {
  const assets = {};
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const key = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) Object.assign(assets, await collect(join(directory, entry.name), key));
    else {
      const type = types[extname(entry.name)];
      if (!type) throw new Error(`Unsupported preview asset: ${key}`);
      assets[key] = {type, body: await readFile(join(directory, entry.name), 'utf8')};
    }
  }
  return assets;
}
const assets = await collect(join(root, 'dist/client'));
const server = createServer(async (req, res) => {
  try {
    if (req.url === '/healthz') {
      res.writeHead(200, {'Content-Type':'text/plain'}); res.end('ok'); return;
    }
    const request = new Request(origin + req.url, {
      method: req.method,
      headers: req.headers,
      ...(!['GET', 'HEAD'].includes(req.method) ? {body: Readable.toWeb(req), duplex: 'half'} : {}),
    });
    // Render does not supply Cloudflare country metadata: unknown defaults to English.
    // Do not trust caller-supplied Cloudflare or ChatGPT identity headers.
    request.headers.delete('CF-Connecting-IP');
    request.headers.delete('oai-authenticated-user-id');
    const response = await createWorker(assets).fetch(request, {RESEND_API_KEY:process.env.RESEND_API_KEY, CONTACT_FROM:process.env.CONTACT_FROM});
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error('Request failed');
    res.writeHead(500, {'Content-Type': 'text/plain'});
    res.end('Service temporarily unavailable.');
  }
});
server.listen(port, '0.0.0.0', () => console.log(`Portfolio listening on port ${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => {process.exit(0);}));
