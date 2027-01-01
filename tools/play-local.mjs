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
//   http://localhost:8124/?coins=99999   at least that many coins
//   http://localhost:8124/?luck=9        the Luck level 9, one XP short of 10 (its prizes up to 9 counted paid: js/game/luck.js)
//   http://localhost:8124/?mining=10     the Mining level 10 (the mine's floor 2 opens at 10: js/data/tuning/mining.js floors)
//   http://localhost:8124/?gate          today's way down from the mine's first floor found, as if a player had: a tunnel
//                                        dug from the start into its room, the ladder there in the top rows, the boosted
//                                        chest beside it whole (to try floor 2: /?level=40&mining=10&gate)
//   http://localhost:8124/?gate=4        the same on every floor above the fourth (a tunnel to each floor's way down from
//                                        the rope), and the save climbed down to the third today: the shafts lead
//                                        down floor by floor, or straight to the fourth (to try floor 6:
//                                        /?level=40&mining=50&pick=obsidian&gate=6)
//   http://localhost:8124/?pick=obsidian the pickaxe held (js/data/tuning/pickaxes.js tiers)
//   http://localhost:8124/?shards        200 Fortune Shards and 10 of every ingot the Fortune Stone's steps ask for, to make
//                                        it at the tool shed and raise it to +5 (?shards=50: 50; the coins: ?coins=300000;
//                                        the tool shed: /?level=40&mining=50&pick=orichalcum&shards&coins=300000)
//   http://localhost:8124/?instamine     instamine: every rock of every floor gives way at one swing (a rock two or more
//                                        harder than the pickaxe still not: with pick=orichalcum all of them; the finds,
//                                        XP a hit and dynamite as ever). Held while the address has it. To walk the
//                                        floors: /?level=40&mining=50&pick=orichalcum&gate=6&instamine
//   http://localhost:8124/?market        made-up players at the Market: some 40 cards at the Auction House (to buy
//                                        now, and auctions, some bid on; several alike, some golden), sell offers
//                                        and buy orders on a dozen materials and fish at the Bazaar, and sales of
//                                        the last week for the averages. Each time it is used, more.
//   http://localhost:8124/?otters      the River's fisher otters: one of every skin (two of each rarity), the
//                                        Wooden Rod for them and 60,000 coins (for their rods, the workshop)
//   http://localhost:8124/?otterfast   an otter at work makes a catch every 3 seconds (its basket full in a
//                                        minute or so) and walks to another spot every 8-12 s; while the address has it
//   http://localhost:8124/?spots       a cast on a River fishing spot often hooks its own things: an otter,
//                                        a rod part or Golden Roe 1 in 4 each, a creature 1 in 10; while the address has it
//   http://localhost:8124/?features=on  every feature switched off while it is built (js/data/features.js) on; or ?features=river,casino
//   http://localhost:8124/?townhall    the town hall standing, as if a project had built it, with town buildings and bingo
//                                        switched on (as the owner does on the stats page): its door on the Plaza leads into
//                                        its room, the town's projects posted on the board there (to give to them:
//                                        /?level=15&townhall&goods). Locked or switched off on the stats page here, it
//                                        stays so till an address asks again (?townhall=all: the clock tower and the flower garden
//                                        standing too)
//   http://localhost:8124/?maps        the treasure map: one piece short of a map, a bottle every 15 seconds, each with a piece
//   http://localhost:8124/?night       night all the time (the maps dark, the night market open from level 20, night life:
//                                        the Forest's night creatures, the night fish, fireflies over the Plaza);
//                                        ?day: never night. Without either, night is 20:00 to 06:00 in Paris
//   http://localhost:8124/?stars       a shooting star every 20 seconds, over the Lake or the River (night life's: with ?night
//                                        to see them by day too); while the address has it
//   http://localhost:8124/?giantdown  the Giant standing felled at once, as if the players had (to see what a felled Giant
//                                        shows: when the next comes, a day later, on the world map and over its place;
//                                        nobody's loot is added); ?giantup: the newest standing again, its health whole;
//                                        ?giantnext: felled a day ago, so the next one stands now (its health as it comes)
//   Giant's Hollow is switched on here, as the owner switches it on with the publish (once: switched off on the stats
//   page here, it stays off)
//   http://localhost:8124/admin.html  the owner's stats page for the game played here; ?sample: a made-up month instead
//   (together: /?level=15&treasure&regrow=20; the otters: /?level=15&mastery=30&otters&otterfast)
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
    // ?night: it is night all the time (the night market open), ?day: never (to see either now)
    if (ask.has('night') || ask.has('day')) {
        const { T } = await import('./js/data/tuning.js');
        Object.assign(T.night, ask.has('night') ? { from: 0, to: 24 } : { from: 0, to: 0 });
    }
    // ?stars: a shooting star in every turn of 20 seconds (js/game/nightlife.js), to catch one soon
    if (ask.has('stars')) {
        const { T } = await import('./js/data/tuning.js');
        Object.assign(T.night.life.stars, { everyMs: 20 * 1000, chance: 100 });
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
    if (ask.has('features')) {
        // features switched off while they are built (js/data/features.js): on, all of them or those named
        const { FEATURES, setFeature } = await import('./js/data/features.js');
        const named = ask.get('features').split(',').filter(Boolean);
        for (const id of named.includes('on') || !named.length ? Object.keys(FEATURES) : named) setFeature(id, true);
    }
    if (ask.has('maps')) {
        // the treasure map: a bottle every 15 seconds, each with a map piece (and the save starts one piece short of a map)
        const { T } = await import('./js/data/tuning.js');
        Object.assign(T.fishing.river.bottle, { everyMs: 15000, pieceIn: 1 });
    }
    if (ask.has('instamine')) {
        // (a rock's strength is T.mining.hp[kind] eighths of a hit x8, times deeper.hp a floor down: js/game/mine.js hpOf.
        // Made one eighth on every floor, so that any swing that counts at all breaks it)
        const { T } = await import('./js/data/tuning.js');
        for (const k of Object.keys(T.mining.hp)) T.mining.hp[k] = 1 / 8;
        T.mining.deeper.hp = 1;
    }
    if (ask.has('otterfast') || ask.has('spots')) {
        const { T } = await import('./js/data/tuning.js');
        const R = T.fishing.river;
        // (an otter's catch comes every 'slow' times its rod's autoMs: made 3 seconds whatever the rod)
        if (ask.has('otterfast')) for (const o of Object.values(R.otters)) if (o?.skins) o.slow = 3000 / T.fishing.rods.wooden.autoMs;
        if (ask.has('otterfast')) R.otters.moveMs = [8000, 12000];                 // (and it changes spot often)
        if (ask.has('spots')) Object.assign(R.run, { otterIn: 4, partIn: 4, roeIn: 4, creatureIn: 10 });
    }
    // Giant's Hollow: on, as the owner switches it on with the publish ('hollow' starts off: js/data/features.js): a row in
    // the stand-in's switches, put there once (switched off on the stats page here, it stays off). A new game's database is
    // made at its first answer: then, once it is up (seen at the stand-in's next read of its switches, within 15 seconds).
    {
        const hollowOn = () => {
            const kept = JSON.parse(localStorage.getItem('dreamgravity.fakecloud') || 'null');
            if (!kept?.db) return false;
            if (kept.db.switches?.hollow) return true;
            kept.db.switches = { ...kept.db.switches, hollow: { off: false, at: Date.now() } };
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(kept));
            return true;
        };
        if (!hollowOn()) (async () => { while (!window.__dg?.store?.save) await new Promise((r) => setTimeout(r, 200)); hollowOn(); })();
    }
    const want = Number(ask.get('level'));
    const mastery = Number(ask.get('mastery'));
    const purse = Number(ask.get('coins'));
    const luckAt = Number(ask.get('luck'));
    const miningAt = Number(ask.get('mining'));
    if (want > 0 || mastery > 0 || purse > 0 || luckAt > 0 || miningAt > 0 || ask.has('gate') || ask.has('pick') || ask.has('giantdown') || ask.has('giantup') || ask.has('giantnext') || ask.has('mail') || ask.has('goods') || ask.has('shards') || ask.has('market') || ask.has('otters') || ask.has('townhall') || (ask.has('maps') && ask.get('maps') !== 'on')) {
        const { playerXpFor } = await import('./js/game/player.js');
        while (!window.__dg?.store?.save) await new Promise((r) => setTimeout(r, 200));
        await window.__dg.store.sync();                 // (what the page still has queued goes first)
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const save = cloud.db.saves[cloud.user.id].data;
        if (want > 0 && (save.player?.xp || 0) < playerXpFor(want)) save.player = { ...save.player, xp: playerXpFor(want) };
        if (purse > 0) save.coins = Math.max(save.coins, Math.floor(purse));
        if (luckAt > 0) {
            const { luckXpFor } = await import('./js/game/luck.js');
            save.luck = { xp: luckXpFor(Math.floor(luckAt) + 1) - 1, paid: Math.floor(luckAt) };
        }
        if (miningAt > 0) {
            const { miningXpFor, miningInfo } = await import('./js/game/mine.js');
            let xp = 0;
            for (let l = 1; l < miningAt; l++) xp += miningXpFor(l);
            save.mining = save.mining || {};
            if (miningInfo(save.mining.xp || 0).level < miningAt) save.mining.xp = xp;
        }
        if (ask.has('pick')) {
            const { T } = await import('./js/data/tuning.js');
            if (T.pickaxes.tiers[ask.get('pick')]) save.mining = { ...save.mining, pick: ask.get('pick') };
        }
        if (ask.has('gate')) {
            // (the stand-in server's shared rock, server/memory-db.js mineHit: a tunnel today from the floor reached from the
            // way in to the way down's room, the shortest through the rock, round its boosted chest: the ladder shows once
            // reached, js/ui/mine.js shaftShow. ?gate=N: so on every floor above the Nth, and the climb down to the floor
            // above it counted today, as the server counts it: js/game/ops.js mineDown)
            const { gateOf, hpAt, mineKey, mineLayout, reachedFloor, sides, isRock, lastFloor } = await import('./js/game/mine.js');
            const day = new Date(Date.now()).toISOString().slice(0, 10);
            const deepest = Math.max(2, Math.min(lastFloor(), Math.floor(Number(ask.get('gate'))) || 2));
            if (deepest > 2) save.mining = { ...save.mining, down: { ...(save.mining?.down || {}), [day]: Math.max(save.mining?.down?.[day] || 0, deepest - 1) } };
            for (let f = 1; f < deepest; f++) {
                const cell = gateOf(day, f);
                if (cell === null) continue;
                const m = ((cloud.db.mine ||= {})[mineKey(day, f)] ||= { cells: {}, by: {} });
                const lay = mineLayout(day, f);
                const broke = (i) => { m.cells[i] = { hits: hpAt(lay, i), hp: hpAt(lay, i) }; };
                const hits = new Map(Object.entries(m.cells).map(([i, c]) => [Number(i), c.hits]));
                const from = new Map(), todo = [];
                for (const i of reachedFloor(lay, hits)) if (i !== cell) { from.set(i, -1); todo.push(i); }
                for (let k = 0; k < todo.length && !from.has(cell); k++) {
                    for (const j of sides(todo[k], lay.g)) if (!from.has(j) && lay.kinds[j] !== 'wall' && j !== lay.bigChest) { from.set(j, todo[k]); todo.push(j); }
                }
                for (let i = from.get(cell); i !== undefined && i !== -1; i = from.get(i)) if (isRock(lay.kinds[i])) broke(i);
            }
        }
        if (mastery > 0) {
            const { masteryXpFor, masteryLevel } = await import('./js/game/fishing.js');
            let xp = 0;
            for (let l = 1; l < mastery; l++) xp += masteryXpFor(l);
            save.fishing = save.fishing || {};
            if (masteryLevel(save.fishing.xp || 0) < mastery) save.fishing.xp = xp;
        }
        if (ask.has('mail')) {
            // as the server writes them: a leaderboard prize (two tabs won), the mine's (two tabs) and the end of an event, held till claimed
            const at = Date.now(), day = new Date(at).toISOString().slice(0, 10);
            save.letters = [...(save.letters || []),
                { at: at - 2, kind: 'eventEnd', event: 'winter-2026', flakes: 40, coins: 120, read: false, held: true },
                { at: at - 1, kind: 'boardWon', board: 'most', day, packs: { mutated_advanced: 1 }, coins: 1000, read: false, held: true },
                { at, kind: 'boardWon', board: 'mastery', day, packs: { mutated_advanced: 1 }, coins: 1000, read: false, held: true },
                { at: at + 1, kind: 'mineWon', board: 'blocks', day, place: 1, packs: { mining_advanced: 1 }, coins: 0, read: false, held: true },
                { at: at + 2, kind: 'mineWon', board: 'level', day, place: 3, packs: { fishing: 1 }, coins: 0, read: false, held: true }];
        }
        if (ask.has('goods')) {
            // some of everything: 3 of every material (found and crafted), 2 of every fish, every treasure,
            // 3 of every pack, 3 of every thing to use (a relic: 1), 20 of every bait, 20,000 coins, 1,000 chips
            const { CARDS } = await import('./js/data/cards.js');
            const { T } = await import('./js/data/tuning.js');
            let n = 90000;
            // (since 0.42.0 a save's cards are rows of their own, server/memory-db.js saveCards: put there, unless
            // this save still holds them itself)
            const { packCard } = await import('./js/game/cardrows.js');
            const rows = save.cards ? null : ((cloud.db.saveCards ||= {})[cloud.user.id] ||= {});
            const add = (id) => {
                const uid = id + '#' + n, card = { id, n: n++, q: {}, xp: 0, at: Date.now() };
                if (rows) rows[uid] = packCard(uid, card); else save.cards[uid] = card;
            };
            // (fish and materials are counts since 0.43.0: save.stacks)
            save.stacks = save.stacks || {};
            for (const [id, d] of Object.entries(CARDS)) {
                if (d.kind === 'material' || d.kind === 'fish') save.stacks[id] = (save.stacks[id] || 0) + (d.kind === 'material' ? 3 : 2);
                if (d.kind === 'treasure') add(id);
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
        if (ask.has('shards')) {
            // the Fortune Stone's makings, to try it (the owner, 2027-01-01: "i cant test the fortune shards": one rock in 250
            // on the first floor, and ?goods gave 3): the shards, and 10 of every other thing its steps ask for (5 each)
            const { T } = await import('./js/data/tuning.js');
            const n = Math.max(1, Math.floor(Number(ask.get('shards'))) || 200);
            save.stacks = save.stacks || {};
            save.stacks.fortune_shard = (save.stacks.fortune_shard || 0) + n;
            for (const step of T.fortune.steps) for (const id of Object.keys(step.needs)) if (id !== 'fortune_shard') save.stacks[id] = Math.max(save.stacks[id] || 0, 10);
        }
        if (ask.has('market')) {
            // made-up players at the Market: cards to buy now and auctions (some bid on) at the Auction House, sell
            // offers and buy orders at the Bazaar, and what cards sold for lately (the averages)
            const { CARDS } = await import('./js/data/cards.js');
            const { statKeys, countOf } = await import('./js/game/cards.js');
            const { isBazaar } = await import('./js/game/trade.js');
            const db = cloud.db;
            for (const k of ['trade', 'sales', 'orders']) db[k] = db[k] || [];
            const sellers = ['Ember 12', 'Moss 87', 'Tide 40', 'Gale 5', 'Fern 230', 'Ash 61'];
            const pick = (kind) => Object.values(CARDS).filter((c) => c.kind === kind);
            const by = { creature: pick('creature'), equipment: pick('equipment'), material: pick('material'), fish: pick('fish'), treasure: pick('treasure') };
            let id = Math.max(0, ...db.trade.map((l) => l.id)) + 1, oid = Math.max(0, ...db.orders.map((o) => o.id)) + 1, n = 80000 + (id + oid) * 40;
            const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
            const any = (list) => list[r(0, list.length - 1)];
            const now = Date.now();
            const who = () => { const k = r(0, 5); return { user: 'made-up-' + k, name: sellers[k] }; };
            const make = (def, extra = {}) => ({ id: def.id, n: n++, q: Object.fromEntries((def.base ? statKeys(def.id) : []).map((k) => [k, r(10, 100)])), xp: 0, at: now, ...(def.kind === 'fish' ? { g: r(80, 4000) } : {}), ...extra });
            const up = (def, price, { card = {}, auction = false, bids = 0 } = {}) => {
                const c = make(def, card), w = who();
                const l = { id: id++, seller: w.user, name: w.name, count: countOf(def.id, c.m), card: c, kind: def.kind, rarity: def.rarity, price, auction,
                    bid: 0, bidder: null, bidderName: '', bids: 0, listed: now - r(0, 40) * 3600000, ends: now + (auction ? r(2, 300) * 60000 : r(1, 71) * 3600000), state: 'open' };
                for (let i = 0; i < bids; i++) Object.assign(l, { bid: l.bid ? Math.ceil(l.bid * 1.2) : price, bidder: 'made-up-' + r(0, 5), bidderName: any(sellers), bids: l.bids + 1 });
                db.trade.push(l);
            };
            const order = (item, side, price, qty) => {
                const w = who();
                db.orders.push({ id: oid++, user: w.user, name: w.name, side, item, price, qty, left: qty, state: 'open', at: now - r(0, 48) * 3600000 });
            };
            const sold = (item, price) => db.sales.push({ item, price, at: now - r(1, 160) * 3600000 });
            const price = () => r(5, 400) * 10;
            // the Auction House: numbered cards only
            for (let i = 0; i < 12; i++) up(any(by.creature), price(), i % 5 === 0 ? { card: { m: 'gold' } } : {});
            const fox = by.creature[0];
            for (let i = 0; i < 4; i++) up(fox, r(30, 90) * 10);                         // several of one creature
            for (let i = 0; i < 3; i++) up(fox, r(20, 40) * 10, { auction: true, bids: i });   // and auctions of it
            for (let i = 0; i < 5; i++) up(any(by.creature), price(), { auction: true, bids: r(0, 3) });
            for (let i = 0; i < 6; i++) up(any(by.equipment), price());
            for (let i = 0; i < 2; i++) up(any(by.treasure), r(50, 300) * 10000);
            up(any(by.treasure), r(20, 60) * 10000, { auction: true, bids: 1 });
            for (const def of [fox, ...by.equipment.slice(0, 2)]) for (let i = 0; i < 4; i++) sold(def.id, r(30, 120) * 10);
            // the Bazaar: materials and fish, an order book each (sell offers above, buy orders below)
            const bz = [...by.material.filter((d) => isBazaar(d.id)).sort(() => Math.random() - 0.5).slice(0, 8), ...by.fish.slice(0, 4)];
            for (const def of bz) {
                const mid = r(3, 80) * 5;
                for (let i = 0; i < r(1, 4); i++) order(def.id, 'sell', mid + r(0, 6) * 5, r(1, 25));
                for (let i = 0; i < r(0, 3); i++) order(def.id, 'buy', Math.max(1, mid - r(1, 6) * 5), r(1, 40));
                for (let i = 0; i < 6; i++) sold(def.id, Math.max(1, mid + r(-4, 4) * 5));
            }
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
        if (ask.has('giantdown') || ask.has('giantup') || ask.has('giantnext')) {
            // the Giant standing felled at once, as if the players had (no swing of anybody's added: no loot for it), or the
            // newest standing again with its health whole (the stand-in's giant rows, as server/memory-db.js giantHit keeps
            // them; which stands: js/game/giant.js giantLife, as the server works it out)
            const { giantLife } = await import('./js/game/giant.js');
            const { T } = await import('./js/data/tuning.js');
            const rows = cloud.db.giant ||= {};
            const lives = Object.keys(rows).sort().reverse().slice(0, 2).map((week) => ({ week, hp: rows[week].hp, dealt: rows[week].dealt, fellAt: rows[week].fellAt ?? null,
                weekly: rows[week].weekly !== false }));
            const life = giantLife(lives, Date.now());
            const g = rows[life.week] ||= { hp: life.hp, dealt: 0, fellAt: null, weekly: false, by: {} };
            if (ask.has('giantdown')) Object.assign(g, { dealt: g.hp, fellAt: g.fellAt ?? Date.now() });
            else if (ask.has('giantnext')) Object.assign(g, { dealt: g.hp, fellAt: Date.now() - T.giant.rest - 1000 });
            else Object.assign(g, { dealt: 0, fellAt: null });
        }
        if (ask.has('townhall')) {
            // (the stand-in's town_built and switches, as server/memory-db.js keeps them; read again at the next answer)
            // (built the week it is, as by its project: a building that is locked, never taken down, on the stats page)
            const { weekKey } = await import('./js/game/deep.js');
            // (?townhall=all: the clock tower and the flower garden standing too)
            const { TOWN_BUILT } = await import('./js/data/townbuilt.js');
            for (const id of ask.get('townhall') === 'all' ? Object.keys(TOWN_BUILT) : ['townhall']) cloud.db.townBuilt = { ...cloud.db.townBuilt, [id]: cloud.db.townBuilt?.[id] || { week: weekKey(Date.now()), at: Date.now() } };
            cloud.db.switches = { ...cloud.db.switches, buildings: { off: false, at: Date.now() }, bingo: { off: false, at: Date.now() } };
            const { forgetBuilt, forgetSwitches } = await import('./server/play.js');
            forgetBuilt();
            forgetSwitches();
        }
        if (save.folk && (want > 0 || mastery > 0)) {
            // (the townsfolk's jobs of the day are drawn at the day's first level: drawn again at the level jumped to)
            const { playerLevel } = await import('./js/game/player.js');
            const { riverOpen } = await import('./js/game/fishing.js');
            save.folk = { ...save.folk, level: playerLevel(save), river: riverOpen(save) };
            delete save.folk.gifts;                     // (and their gifts, at the next move: js/game/folk.js folkDay)
        }
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        await window.__dg.store.sync();
        const cardsAdded = ask.has('goods') && !save.cards;     // (cards put in their rows behind the page's back: it is told only of changes, so it starts again)
        ask.delete('lang'); ask.delete('level'); ask.delete('mastery'); ask.delete('mining'); ask.delete('gate'); ask.delete('pick'); ask.delete('giantdown'); ask.delete('giantup'); ask.delete('giantnext'); ask.delete('coins'); ask.delete('mail'); ask.delete('goods'); ask.delete('shards'); ask.delete('market'); ask.delete('otters'); ask.delete('townhall');          // (?treasure, ?regrow, ?merchant, ?otterfast, ?spots and ?instamine stay: they hold while the address has them)
        history.replaceState(null, '', location.pathname + (ask.size ? '?' + ask : '') + location.hash);
        if (cardsAdded) location.reload();
    }
    </script>`;
const server = await startServer(root, { test: true, port, extra: LEVEL });
console.log(`DreamGravity, played locally: ${server.url.replace('127.0.0.1', 'localhost')}   (add ?level=15 to jump ahead; Ctrl+C stops it)`);
