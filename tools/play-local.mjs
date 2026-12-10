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
//   http://localhost:8124/?goods         some of everything: every material, fish, treasure, pack, thing to use
//                                        and bait, and 20,000 coins
//   http://localhost:8124/?market        puts some 40 cards up at the Market by made-up players (creatures, gear,
//                                        materials, fish, treasures; several alike, some golden), with sales of
//                                        the last week for the averages. Each time it is used, more.
//   (together: /?level=15&treasure&regrow=20)
//   Here a guest counts as having a confirmed email: the Market, the casino's free spin and the leaderboards
//   work without adding one. (?guest: as a real guest, without)
//
// The game kept is this browser's own: clear the site's data to start again.
import { startServer } from './e2e/serve.mjs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2]) || 8124;
// ?level=N: once the game is up, the stand-in server's save gets that level's XP and the page asks again
const LEVEL = `
    <script>if (!new URLSearchParams(location.search).has('guest')) window.DG_LOCAL_VERIFIED = true;</script>
    <script type="module">
    const ask = new URLSearchParams(location.search);
    // ?treasure, ?regrow: the stand-in server runs in this page with the page's own numbers, so changing them
    // here changes what it rolls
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
    const want = Number(ask.get('level'));
    if (want > 0 || ask.has('mail') || ask.has('goods') || ask.has('market')) {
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
        if (ask.has('goods')) {
            // some of everything: 3 of every material (found and crafted), 2 of every fish, every treasure,
            // 3 of every pack, 3 of every thing to use (a relic: 1), 20 of every bait, 20,000 coins, 1,000 chips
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
            if (save.casino) save.casino.chips = Math.max(save.casino.chips, 1000);        // (the casino's chips)
        }
        if (ask.has('market')) {
            // cards up by made-up players, and what alike ones sold for lately (the Market's averages)
            const { CARDS } = await import('./js/data/cards.js');
            const { statKeys, countOf } = await import('./js/game/cards.js');
            const db = cloud.db;
            db.trade = db.trade || [];
            const sellers = ['Ember 12', 'Moss 87', 'Tide 40', 'Gale 5', 'Fern 230', 'Ash 61'];
            const pick = (kind) => Object.values(CARDS).filter((c) => c.kind === kind);
            const by = { creature: pick('creature'), equipment: pick('equipment'), material: pick('material'), fish: pick('fish'), treasure: pick('treasure') };
            let id = Math.max(0, ...db.trade.map((l) => l.id)) + 1, n = 80000 + id * 10;
            const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
            const any = (list) => list[r(0, list.length - 1)];
            const now = Date.now();
            const up = (def, price, extra = {}) => {
                const card = { id: def.id, n: n++, q: Object.fromEntries((def.base ? statKeys(def.id) : []).map((k) => [k, r(10, 100)])), xp: 0, at: now, ...(def.kind === 'fish' ? { g: r(80, 4000) } : {}), ...extra.card };
                db.trade.push({ id: id++, seller: 'made-up-' + r(1, 6), name: any(sellers), count: countOf(def.id, card.m), card, kind: def.kind, rarity: def.rarity, price,
                    listed: now - r(0, 40) * 3600000, ends: now + r(1, 71) * 3600000, state: extra.state || 'open', buyer: null, ...(extra.soldAt ? { soldAt: extra.soldAt, buyerName: 'Someone' } : {}) });
            };
            const price = () => r(5, 400) * 10;
            for (let i = 0; i < 12; i++) up(any(by.creature), price(), i % 5 === 0 ? { card: { m: 'gold' } } : {});
            const fox = by.creature[0];
            for (let i = 0; i < 4; i++) up(fox, r(30, 90) * 10);                         // several of one creature
            for (let i = 0; i < 6; i++) up(any(by.equipment), price());
            const mat = any(by.material.filter((d) => d.rarity === 'epic')) || by.material[0];
            for (let i = 0; i < 5; i++) up(mat, r(60, 140) * 10);                        // a stack of one material
            for (let i = 0; i < 5; i++) up(any(by.material), price());
            const fish = by.fish[0];
            for (let i = 0; i < 4; i++) up(fish, r(2, 30) * 10);                         // a stack of one fish
            for (let i = 0; i < 2; i++) up(any(by.treasure), r(50, 300) * 10000);
            // sold lately: a few of each stacked card, over the week
            for (const def of [fox, mat, fish]) for (let i = 0; i < 4; i++) up(def, r(30, 120) * 10, { state: 'paid', soldAt: now - r(1, 160) * 3600000 });
        }
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        await window.__dg.store.sync();
        ask.delete('level'); ask.delete('mail'); ask.delete('goods'); ask.delete('market');          // (?treasure, ?regrow and ?merchant stay: they hold while the address has them)
        history.replaceState(null, '', location.pathname + (ask.size ? '?' + ask : '') + location.hash);
    }
    </script>`;
const server = await startServer(root, { test: true, port, extra: LEVEL });
console.log(`DreamGravity, played locally: ${server.url.replace('127.0.0.1', 'localhost')}   (add ?level=15 to jump ahead; Ctrl+C stops it)`);
