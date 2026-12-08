// Plays this copy of the game on your own computer, without publishing anything: the page is served
// at http://localhost:8124 with the stand-in server the walk-through uses (the real server code,
// running inside the browser, its database in the browser's storage). Nothing reaches Supabase.
//
//   node tools/play-local.mjs            then open http://localhost:8124
//   http://localhost:8124/?level=15      also sets the player's level (the Lake opens at 7)
//   http://localhost:8124/?mail          puts letters holding prizes in the mailbox, to claim (any number of times)
//
// The game kept is this browser's own: clear the site's data to start again.
import { startServer } from './e2e/serve.mjs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2]) || 8124;
// ?level=N: once the game is up, the stand-in server's save gets that level's XP and the page asks again
const LEVEL = `
    <script type="module">
    const ask = new URLSearchParams(location.search);
    const want = Number(ask.get('level'));
    if (want > 0 || ask.has('mail')) {
        const { playerXpFor } = await import('./js/game/player.js');
        while (!window.__dg?.store?.save) await new Promise((r) => setTimeout(r, 200));
        await window.__dg.store.sync();                 // (what the page still has queued goes first)
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const save = cloud.db.saves[cloud.user.id].data;
        if (want > 0 && (save.player?.xp || 0) < playerXpFor(want)) save.player = { ...save.player, xp: playerXpFor(want) };
        if (ask.has('mail')) {
            // as the server writes them: a leaderboard prize (two tabs won) and the end of an event, held till claimed
            const at = Date.now(), day = new Date(at).toISOString().slice(0, 10);
            save.letters = [...(save.letters || []),
                { at: at - 2, kind: 'eventEnd', event: 'winter-2026', flakes: 40, coins: 120, read: false, held: true },
                { at: at - 1, kind: 'boardWon', board: 'most', day, packs: { mutated_advanced: 1 }, coins: 1000, read: false, held: true },
                { at, kind: 'boardWon', board: 'mastery', day, packs: { mutated_advanced: 1 }, coins: 1000, read: false, held: true }];
        }
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        await window.__dg.store.sync();
        history.replaceState(null, '', location.pathname + location.hash);
    }
    </script>`;
const server = await startServer(root, { test: true, port, extra: LEVEL });
console.log(`DreamGravity, played locally: ${server.url.replace('127.0.0.1', 'localhost')}   (add ?level=15 to jump ahead; Ctrl+C stops it)`);
