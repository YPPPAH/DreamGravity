// A stand-in for Supabase Realtime, for the check of the game's live link (tools/e2e/run.mjs link).
// It is a WebSocket server that speaks just enough of the service's protocol for the real client
// library (assets/vendor/supabase.js) to connect, join a channel, keep its connection alive and write
// a presence record. It keeps what every client said, and it can cut all connections, as a network does.
//
// The protocol, as the library speaks it (version 2.0.0): each message is a JSON list
// [join_ref, ref, topic, event, payload]; what players broadcast comes as a binary message.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';        // the WebSocket handshake's fixed text (RFC 6455)

/** One WebSocket frame from server to client (never masked). */
function frame(data, opcode = 1) {
    const body = Buffer.from(data);
    let head;
    if (body.length < 126) head = Buffer.from([0x80 | opcode, body.length]);
    else if (body.length < 65536) head = Buffer.from([0x80 | opcode, 126, body.length >> 8, body.length & 255]);
    else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(body.length), 2); }
    return Buffer.concat([head, body]);
}

/**
 * Takes the whole frames out of what a client has sent so far. (The messages here are short and
 * come one frame each: a message in several frames is not put together.)
 * @returns {{frames: {opcode: number, data: Buffer}[], rest: Buffer}}
 */
function unframe(buf) {
    const frames = [];
    let at = 0;
    while (buf.length - at >= 2) {
        const opcode = buf[at] & 15;
        const masked = (buf[at + 1] & 128) !== 0;
        let len = buf[at + 1] & 127;
        let head = 2;
        if (len === 126) {
            if (buf.length - at < 4) break;
            len = buf.readUInt16BE(at + 2);
            head = 4;
        } else if (len === 127) {
            if (buf.length - at < 10) break;
            len = Number(buf.readBigUInt64BE(at + 2));
            head = 10;
        }
        const maskAt = at + head;
        const dataAt = maskAt + (masked ? 4 : 0);
        if (buf.length < dataAt + len) break;
        const data = Buffer.from(buf.subarray(dataAt, dataAt + len));
        if (masked) for (let i = 0; i < len; i++) data[i] ^= buf[maskAt + (i & 3)];
        frames.push({ opcode, data });
        at = dataAt + len;
    }
    return { frames, rest: buf.subarray(at) };
}

/**
 * Starts it on a free local port.
 * @returns {Promise<{url: string, heard: object[], open: () => number, cut: () => void, close: () => Promise<void>}>}
 *   url     what the client is given as its project address
 *   heard   everything clients said, in order: { conn, topic, event, payload } (`conn` numbers the connections)
 *   open()  how many connections are open now
 *   cut()   drops every connection without a word
 */
export function startRealtime() {
    const sockets = new Set();
    const heard = [];
    let conns = 0;
    let refs = 0;
    const server = createServer((req, res) => { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not here'); });
    server.on('upgrade', (req, socket) => {
        const key = req.headers['sec-websocket-key'];
        if (!key || !req.url.startsWith('/realtime/v1/websocket')) { socket.destroy(); return; }
        const accept = createHash('sha1').update(key + GUID).digest('base64');
        const proto = String(req.headers['sec-websocket-protocol'] || '').split(',')[0].trim();
        socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n${proto ? `Sec-WebSocket-Protocol: ${proto}\r\n` : ''}\r\n`);
        const conn = ++conns;
        const keys = new Map();             // topic -> the presence key its join asked for
        let buf = Buffer.alloc(0);
        sockets.add(socket);
        const send = (joinRef, ref, topic, event, payload) => socket.write(frame(JSON.stringify([joinRef, ref, topic, event, payload])));
        socket.on('data', (chunk) => {
            const got = unframe(Buffer.concat([buf, chunk]));
            buf = got.rest;
            for (const f of got.frames) {
                if (f.opcode === 8) { socket.end(frame('', 8)); continue; }                      // close
                if (f.opcode === 9) { socket.write(frame(f.data, 10)); continue; }               // ping -> pong
                if (f.opcode === 2) { heard.push({ conn, topic: '', event: 'broadcast', payload: null }); continue; }
                if (f.opcode !== 1) continue;
                let message;
                try { message = JSON.parse(f.data.toString()); } catch { continue; }
                if (!Array.isArray(message)) continue;
                const [joinRef, ref, topic, event, payload] = message;
                heard.push({ conn, topic, event, payload });
                const ok = (response = {}) => send(joinRef, ref, topic, 'phx_reply', { status: 'ok', response });
                if (event === 'heartbeat') ok();
                else if (event === 'phx_join') {
                    keys.set(topic, payload?.config?.presence?.key || `conn-${conn}`);
                    ok({ postgres_changes: [] });
                    send(joinRef, null, topic, 'presence_state', {});
                } else if (event === 'presence') {
                    ok();
                    if (payload?.event === 'track') {
                        send(joinRef, null, topic, 'presence_diff', { joins: { [keys.get(topic)]: { metas: [{ phx_ref: `r${++refs}`, ...payload.payload }] } }, leaves: {} });
                    }
                } else if (event === 'phx_leave') {
                    ok();
                    send(joinRef, ref, topic, 'phx_close', {});
                }
            }
        });
        const gone = () => sockets.delete(socket);
        socket.on('close', gone);
        socket.on('error', gone);
    });
    return new Promise((ready) => server.listen(0, '127.0.0.1', () => ready({
        url: `http://127.0.0.1:${server.address().port}`,
        heard,
        open: () => sockets.size,
        cut() { for (const socket of sockets) socket.destroy(); },
        close: () => new Promise((done) => { for (const socket of sockets) socket.destroy(); server.close(done); server.closeAllConnections?.(); }),
    })));
}
