// Tiny static server for the demo page: node src/serve.js -> http://localhost:4173
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('../public/index.html', import.meta.url));
createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(html); })
  .listen(4173, () => console.log('ShieldGuard demo at http://localhost:4173'));
