// A tiny static file server for the checks, so they do not depend on anything being started first.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf',
    '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};

/** Serves `root` on a free local port. @returns {Promise<{url: string, close: () => Promise<void>}>} */
// Put in front of the game's own script on the test server only: it hands the game a stand-in server
// (the real server code, on a database inside the browser) and switches on the hooks the walk-through
// drives it with. The real site never has this.
const TEST_MODE = `<script>window.__dgTest = {};</script>\n    <script type="module">import { fakeBackend } from './tools/e2e/cloud-fake.js'; window.__dgTest.cloud = fakeBackend();</script>\n    `;

export function startServer(root, { test = false } = {}) {
    const base = resolve(root);
    const server = createServer(async (req, res) => {
        try {
            let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
            if (path.endsWith('/')) path += 'index.html';
            const file = normalize(join(base, path));
            if (file !== base && !file.startsWith(base + sep)) throw Object.assign(new Error('outside root'), { code: 'ENOENT' });
            let body = await readFile(file);
            if (test && path === '/index.html') body = String(body).replace('<script type="module" src="js/ui/main.js">', `${TEST_MODE}<script type="module" src="js/ui/main.js">`);
            res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
            res.end(body);
        } catch (e) {
            res.writeHead(e.code === 'ENOENT' || e.code === 'EISDIR' ? 404 : 500, { 'content-type': 'text/plain' });
            res.end(String(e.message));
        }
    });
    return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({
        url: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((done) => server.close(done)),
    })));
}
