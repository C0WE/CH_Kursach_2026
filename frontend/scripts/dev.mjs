import { createServer, request } from 'node:http';
import { stat, readFile } from 'node:fs/promises';
import { dirname, extname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const frontend = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
export function createDevServer({ root = frontend, ports = { auth: 3001, campaigns: 3002, donations: 3003 } } = {}) {
  root = resolve(root);
  return createServer(async (req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end('Bad URL'); return; }
    const apiMatch = pathname.match(/^\/api\/(auth|campaigns|donations)(?:\/|$)/);
    if (apiMatch) {
      const upstream = request({ hostname: '127.0.0.1', port: ports[apiMatch[1]], method: req.method, path: req.url, headers: req.headers }, response => {
        res.writeHead(response.statusCode, response.headers); response.pipe(res);
      });
      upstream.setTimeout(12000, () => upstream.destroy(new Error('Upstream timeout')));
      upstream.on('error', () => {
        if (res.headersSent) { res.destroy(); return; }
        res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ message: 'Сервис временно недоступен' }));
      });
      req.on('aborted', () => upstream.destroy());
      req.pipe(upstream); return;
    }
    if (pathname.startsWith('/api/')) { res.writeHead(404).end('Not found'); return; }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
    let filename = resolve(root, '.' + pathname);
    const local = relative(root, filename);
    if (local.startsWith('..') || isAbsolute(local) || pathname.includes('\0') || pathname.includes('\\')) { res.writeHead(403).end('Forbidden'); return; }
    // Expose only the browser entry point and source assets, never package files.
    if (pathname === '/') filename = resolve(root, 'index.html');
    else if (!pathname.startsWith('/src/')) {
      if (extname(pathname) || !req.headers.accept?.includes('text/html')) { res.writeHead(404).end('Not found'); return; }
      filename = resolve(root, 'index.html');
    }
    try {
      if (!(await stat(filename)).isFile()) { res.writeHead(404).end('Not found'); return; }
      const content = await readFile(filename);
      res.writeHead(200, { 'Content-Type': types[extname(filename)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch { res.writeHead(404).end('Not found'); }
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createDevServer();
  const host = process.env.HOST || '127.0.0.1', port = Number(process.env.PORT || 5173);
  server.listen(port, host, () => console.log(`Frontend: http://${host}:${port}; API proxies: 3001, 3002, 3003`));
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
}
