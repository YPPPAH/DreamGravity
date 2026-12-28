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
// drives it with. The real site never has this. (`cover`: how long the loading screen shows between places, js/ui/loading.js;
// the walk-through has none, but where it looks at it; played locally, as the real site.)
const TEST_MODE = (cover) => `<script>window.__dgTest = {${cover == null ? '' : ` cover: ${Number(cover)} `}};</script>\n    <script type="module">import { fakeBackend } from './tools/e2e/cloud-fake.js'; window.__dgTest.cloud = fakeBackend();</script>\n    `;

// The same for the owner's stats page: the numbers come from the stand-in database (tools/e2e/admin-fake.js).
const TEST_ADMIN = `<script type="module">import { fakeAdmin } from './tools/e2e/admin-fake.js'; window.__dgTest = fakeAdmin();</script>\n`;

/**
 * The outpost's live channel for the walk-through: what Supabase Realtime is to the real game. One
 * channel; a message goes to everybody but its sender, at once; presence is one record per
 * connection, and a change of it reaches the others only after a moment (the real service was
 * measured at 1 to 3 seconds; whoever joins gets the state as it is at once). It also counts what
 * was said, and what the real server would have punished (`broken`), for the walk-through to look at
 * (GET /__lobby/stats).
 */
const PRESENCE_LAG_MS = 1200;
function lobbyRelay() {
    const clients = new Map();                  // id -> { key, res, record, tracks: [when] }
    const stats = { said: {}, tracks: 0, joins: 0, broken: [], log: [] };        // log: the last things said, word for word
    const emit = (c, event, data) => c.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    const presence = () => {
        const out = {};
        for (const c of clients.values()) if (c.record) (out[c.key] ||= []).push(c.record);
        return out;
    };
    let pending = null;
    /** Tells everybody who is here: `first` (who caused the change) at once, the others a moment later. */
    const sync = (first = null) => {
        if (first) emit(first, 'presence', presence());
        pending ||= setTimeout(() => { pending = null; const all = presence(); for (const c of clients.values()) emit(c, 'presence', all); }, PRESENCE_LAG_MS);
    };
    return {
        stats,
        listen(req, res, query) {
            const id = query.get('id');
            const client = { key: query.get('key'), res, record: null, tracks: [] };
            res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
            clients.set(id, client);
            stats.joins++;
            emit(client, 'ready', {});
            emit(client, 'presence', presence());
            req.on('close', () => { if (clients.delete(id)) sync(); });
        },
        say(body) {
            const client = clients.get(body.id);
            if (!client) return;
            stats.log.push(JSON.stringify(body.track ? { track: body.track } : { event: body.event, payload: body.payload }));
            if (stats.log.length > 400) stats.log.shift();
            if (body.track) {
                // Supabase Realtime: at most 5 presence calls per client in 30 seconds, and 10 keys in a record
                const t = Date.now();
                client.tracks = client.tracks.filter((when) => t - when < 30000);
                client.tracks.push(t);
                if (client.tracks.length > 5) stats.broken.push(`${client.key} wrote its presence ${client.tracks.length} times in 30 seconds`);
                if (Object.keys(body.track).length > 10) stats.broken.push(`${client.key} has a presence record of ${Object.keys(body.track).length} keys`);
                stats.tracks++;
                client.record = body.track;
                sync(client);
                return;
            }
            stats.said[body.event] = (stats.said[body.event] || 0) + 1;
            for (const other of clients.values()) if (other !== client) emit(other, 'said', { event: body.event, payload: body.payload });
        },
        close() { clearTimeout(pending); for (const c of clients.values()) c.res.end(); clients.clear(); },
    };
}

export function startServer(root, { test = false, port = 0, extra = '', cover = null } = {}) {
    const base = resolve(root);
    const relay = test ? lobbyRelay() : null;
    const server = createServer(async (req, res) => {
        try {
            const url = new URL(req.url, 'http://x');
            if (relay && url.pathname.startsWith('/__lobby/')) {
                if (url.pathname === '/__lobby/listen') { relay.listen(req, res, url.searchParams); return; }
                if (url.pathname === '/__lobby/say') {
                    let text = '';
                    for await (const chunk of req) text += chunk;
                    relay.say(JSON.parse(text));
                }
                res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
                res.end(JSON.stringify(url.pathname === '/__lobby/stats' ? relay.stats : {}));
                return;
            }
            let path = decodeURIComponent(url.pathname);
            if (path.endsWith('/')) path += 'index.html';
            const file = normalize(join(base, path));
            if (file !== base && !file.startsWith(base + sep)) throw Object.assign(new Error('outside root'), { code: 'ENOENT' });
            let body = await readFile(file);
            if (test && path === '/index.html') body = String(body).replace('<script type="module" src="js/ui/main.js">', `${TEST_MODE(cover)}<script type="module" src="js/ui/main.js">`).replace('</body>', `${extra}</body>`);
            if (test && path === '/admin.html') body = String(body).replace('<script type="module" src="admin/admin.js">', `${TEST_ADMIN}<script type="module" src="admin/admin.js">`);
            res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
            res.end(body);
        } catch (e) {
            res.writeHead(e.code === 'ENOENT' || e.code === 'EISDIR' ? 404 : 500, { 'content-type': 'text/plain' });
            res.end(String(e.message));
        }
    });
    return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({
        url: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((done) => { relay?.close(); server.close(done); server.closeAllConnections?.(); }),
    })));
}
