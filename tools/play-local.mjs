// Plays this copy of the game on your own computer, without publishing anything: the page is served
// at http://localhost:8124 with the stand-in server the walk-through uses (the real server code,
// running inside the browser, its database in the browser's storage). Nothing reaches Supabase.
//
//   node tools/play-local.mjs            then open http://localhost:8124
//   http://localhost:8124/?level=15      also sets the player's level (the Lake opens at 7)
//
// The game kept is this browser's own: clear the site's data to start again.
import { startServer } from './e2e/serve.mjs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2]) || 8124;
// ?level=N: once the game is up, the stand-in server's save gets that level's XP and the page asks again
const LEVEL = `
    <script type="module">
    const want = Number(new URLSearchParams(location.search).get('level'));
    if (want > 0) {
        const { playerXpFor } = await import('./js/game/player.js');
        while (!window.__dg?.store?.save) await new Promise((r) => setTimeout(r, 200));
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const save = cloud.db.saves[cloud.user.id].data;
        if ((save.player?.xp || 0) < playerXpFor(want)) {
            save.player = { ...save.player, xp: playerXpFor(want) };
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
            await window.__dg.store.sync();
        }
        history.replaceState(null, '', location.pathname + location.hash);
    }
    </script>`;
const server = await startServer(root, { test: true, port, extra: LEVEL });
console.log(`DreamGravity, played locally: ${server.url.replace('127.0.0.1', 'localhost')}   (add ?level=15 to jump ahead; Ctrl+C stops it)`);
