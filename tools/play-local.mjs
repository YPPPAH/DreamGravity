// Plays this copy of the game on your own computer, without publishing anything: the page is served
// at http://localhost:8124 with the stand-in server the walk-through uses (the real server code,
// running inside the browser, its database in the browser's storage). Nothing reaches Supabase.
//
//   node tools/play-local.mjs            then open http://localhost:8124
//   http://localhost:8124/?level=15      also sets the player's level (the Lake opens at 7)
//   http://localhost:8124/?mail          puts letters holding prizes in the mailbox, to claim (any number of times)
//   http://localhost:8124/?treasure      every shake and every cast finds a treasure (?treasure=100: one in 100),
//                                        told to all as a real one is; for as long as the address has it
//   http://localhost:8124/?regrow=20     what was shaken sparkles again after 20 seconds (to shake again soon)
//   http://localhost:8124/?merchant      a travelling merchant is always about (a new one every 20 minutes);
//                                        ?merchant=curio: always that one; &where=forest: always there;
//                                        &rare: its rare trades (the Pack of Packs) always among its offers
//   http://localhost:8124/?mastery=30    also sets the fishing mastery (the River opens at 30)
//   http://localhost:8124/?goods         some of everything: every material, fish, treasure, pack, thing to use
//                                        and bait, and 20,000 coins
//   http://localhost:8124/?otters      the River's fisher otters: one of every skin (two of each rarity), the
//                                        Wooden Rod for them and 60,000 coins (for their rods, the workshop)
//   http://localhost:8124/?otterfast   an otter at work makes a catch every 3 seconds (its basket full in a
//                                        minute or so) and walks to another spot every 8-12 s; while the address has it
//   http://localhost:8124/?spots       a cast on a River fishing spot often hooks its own things: an otter,
//                                        a rod part or Golden Roe 1 in 4 each, a creature 1 in 10; while the address has it
//   http://localhost:8124/?maps        the treasure map: one piece short of a map, a bottle every 15 seconds, each with a piece
//   http://localhost:8124/?night       night all the time (the maps dark, the night market open from level 20);
//                                        ?day: never night. Without either, night is 20:00 to 06:00 in Paris
//   (together: /?level=15&treasure&regrow=20; the otters: /?level=15&mastery=30&otters&otterfast)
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
    // ?treasure, ?regrow: the stand-in server runs in this page with the page's own numbers, so changing them
    // here changes what it rolls
    // ?night: it is night all the time (the night market open), ?day: never (to see either now)
    if (ask.has('night') || ask.has('day')) {
        const { T } = await import('./js/data/tuning.js');
        Object.assign(T.night, ask.has('night') ? { from: 0, to: 24 } : { from: 0, to: 0 });
    }
    if (ask.has('merchant')) {
        const { T } = await import('./js/data/tuning.js');
        const m = T.merchants;
        Object.assign(m, { everyMs: 20 * 60 * 1000, arriveMs: 1, stayMs: 20 * 60 * 1000, chance: 1 });
        const kind = ask.get('merchant');
        if (m.kinds[kind]) for (const k of Object.keys(m.kinds)) m.kinds[k].weight = k === kind ? 1 : 0;
        const where = ask.get('where');
        if (m.scenes[where]) for (const k of Object.keys(m.scenes)) m.scenes[k] = k === where ? 1 : 0;
        if (ask.has('rare')) for (const k of Object.keys(m.kinds)) for (const t of Object.values(m[k]?.rare || {})) t.weight = 1000;
    }
    if (ask.has('treasure') || ask.has('regrow')) {
        const { T } = await import('./js/data/tuning.js');
        if (ask.has('treasure')) T.forage.treasureIn = T.fishing.treasureIn = Math.max(1, Number(ask.get('treasure')) || 1);
        if (ask.has('regrow')) T.forage.respawnMs = T.forage.respawnMinMs = Math.max(1, Number(ask.get('regrow')) || 20) * 1000;
    }
    if (ask.has('maps')) {
        // the treasure map: a bottle every 15 seconds, each with a map piece (and the save starts one piece short of a map)
        const { T } = await import('./js/data/tuning.js');
        Object.assign(T.fishing.river.bottle, { everyMs: 15000, pieceIn: 1 });
    }
    if (ask.has('otterfast') || ask.has('spots')) {
        const { T } = await import('./js/data/tuning.js');
        const R = T.fishing.river;
        // (an otter's catch comes every 'slow' times its rod's autoMs: made 3 seconds whatever the rod)
        if (ask.has('otterfast')) for (const o of Object.values(R.otters)) if (o?.skins) o.slow = 3000 / T.fishing.rods.wooden.autoMs;
        if (ask.has('otterfast')) R.otters.moveMs = [8000, 12000];                 // (and it changes spot often)
        if (ask.has('spots')) Object.assign(R.run, { otterIn: 4, partIn: 4, roeIn: 4, creatureIn: 10 });
    }
    const want = Number(ask.get('level'));
    const mastery = Number(ask.get('mastery'));
    if (want > 0 || mastery > 0 || ask.has('mail') || ask.has('goods') || ask.has('otters') || (ask.has('maps') && ask.get('maps') !== 'on')) {
        const { playerXpFor } = await import('./js/game/player.js');
        while (!window.__dg?.store?.save) await new Promise((r) => setTimeout(r, 200));
        await window.__dg.store.sync();                 // (what the page still has queued goes first)
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const save = cloud.db.saves[cloud.user.id].data;
        if (want > 0 && (save.player?.xp || 0) < playerXpFor(want)) save.player = { ...save.player, xp: playerXpFor(want) };
        if (mastery > 0) {
            const { masteryXpFor, masteryLevel } = await import('./js/game/fishing.js');
            let xp = 0;
            for (let l = 1; l < mastery; l++) xp += masteryXpFor(l);
            save.fishing = save.fishing || {};
            if (masteryLevel(save.fishing.xp || 0) < mastery) save.fishing.xp = xp;
        }
        if (ask.has('mail')) {
            // as the server writes them: a leaderboard prize (two tabs won) and the end of an event, held till claimed
            const at = Date.now(), day = new Date(at).toISOString().slice(0, 10);
            save.letters = [...(save.letters || []),
                { at: at - 2, kind: 'eventEnd', event: 'winter-2026', flakes: 40, coins: 120, read: false, held: true },
                { at: at - 1, kind: 'boardWon', board: 'most', day, packs: { mutated_advanced: 1 }, coins: 1000, read: false, held: true },
                { at, kind: 'boardWon', board: 'mastery', day, packs: { mutated_advanced: 1 }, coins: 1000, read: false, held: true }];
        }
        if (ask.has('goods')) {
            // some of everything: 3 of every material (found and crafted), 2 of every fish, every treasure,
            // 3 of every pack, 3 of every thing to use (a relic: 1), 20 of every bait, 20,000 coins
            const { CARDS } = await import('./js/data/cards.js');
            const { T } = await import('./js/data/tuning.js');
            let n = 90000;
            const add = (id) => { save.cards[id + '#' + n] = { id, n: n++, q: {}, xp: 0, at: Date.now() }; };
            for (const [id, d] of Object.entries(CARDS)) {
                const k = d.kind === 'material' ? 3 : d.kind === 'fish' ? 2 : d.kind === 'treasure' ? 1 : 0;
                for (let i = 0; i < k; i++) add(id);
            }
            for (const id of Object.keys(T.packs)) save.packs[id] = (save.packs[id] || 0) + 3;
            save.items = save.items || {};
            for (const [id, d] of Object.entries(T.items)) save.items[id] = d.relic ? 1 : (save.items[id] || 0) + 3;
            save.fishing = save.fishing || {};
            save.fishing.bait = save.fishing.bait || {};
            for (const id of Object.keys(T.fishing.bait)) save.fishing.bait[id] = (save.fishing.bait[id] || 0) + 20;
            save.coins = Math.max(save.coins, 20000);
        }
        if (ask.has('otters')) {
            const { T } = await import('./js/data/tuning.js');
            const { newRiver } = await import('./js/game/river.js');
            const r = save.river = { ...newRiver(), ...(save.river || {}) };
            r.otters = [...(r.otters || [])];
            for (const [rarity, o] of Object.entries(T.fishing.river.otters)) {
                for (const skin of o?.skins || []) {
                    if (r.otters.some((x) => x.skin === skin) || r.otters.length >= T.fishing.river.otters.keep) continue;
                    r.otters.push({ no: r.otterNo, rarity, skin });
                    r.otterNo += 1;
                }
            }
            r.otterRod = r.otterRod || 'wooden';
            save.coins = Math.max(save.coins, 60000);
        }
        if (ask.has('maps') && ask.get('maps') !== 'on') {
            const { T } = await import('./js/data/tuning.js');
            const { newRiver } = await import('./js/game/river.js');
            const r = save.river = { ...newRiver(), ...(save.river || {}) };
            r.pieces = Math.max(r.pieces || 0, T.fishing.river.map.pieces - 1);
            r.bottleAt = 0;
            ask.set('maps', 'on');                      // (done once; the fast bottles stay while the address has it)
        }
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        await window.__dg.store.sync();
        ask.delete('level'); ask.delete('mastery'); ask.delete('mail'); ask.delete('goods'); ask.delete('otters');          // (?treasure, ?regrow, ?merchant, ?otterfast and ?spots stay: they hold while the address has them)
        history.replaceState(null, '', location.pathname + (ask.size ? '?' + ask : '') + location.hash);
    }
    </script>`;
const server = await startServer(root, { test: true, port, extra: LEVEL });
console.log(`DreamGravity, played locally: ${server.url.replace('127.0.0.1', 'localhost')}   (add ?level=15 to jump ahead; Ctrl+C stops it)`);
