// A stand-in for the database, for the tests and the browser walk-through. `store` is any object with
// get() and set(value) that keeps one plain value: { saves: {}, saveCards: {}, serials: {}, cards: [], spots: {}, joins: [], gifts: {}, boss: null }.
// It does what tools/supabase/schema.sql does, the Forest's and the gifts' functions included.
import { LOCK_MS } from './play.js';
import { bossTurn } from '../js/game/forest.js';
import { BOARDS, boardRanks } from '../js/game/fishing.js';
import { CASINO_BOARDS, casinoRanks } from '../js/game/casino.js';
import { deepRanks } from '../js/game/deep.js';
import { MINE_BOARDS, MINE_BOARD_ON, mineRanks } from '../js/game/minelog.js';
import { countOf } from '../js/game/cards.js';
import { T } from '../js/data/tuning.js';
import { nextBid, afterFee } from '../js/game/trade.js';
import { packCard, unpackCard } from '../js/game/cardrows.js';
import { statsOf, mineDayOf } from './memory-stats.js';
import { POLL_SHOWN_MS, pollOpen } from '../js/game/polls.js';
import { FEEDBACK, FEEDBACK_SHOWN_MS } from '../js/game/feedback.js';

export function memoryDb(store) {
    /** The ledger: a card is `owner`'s now. */
    const own = (db, card, owner) => {
        const c = db.cards.find((x) => x.card === countOf(card.id, card.m) && x.n === card.n);
        if (c) c.owner = owner;
    };
    /** Something kept for a player until they come (the Market's). */
    const owe = (db, user, row) => {
        db.owed.push({ id: (db.owed.at(-1)?.id || 0) + 1, user, coins: 0, cards: [], count: 1, listing: null, back: false, n: null, state: 'open', ...row });
        // (as the trigger market_owed_forget: what a listing or a bid of a game started over brings is given to nobody)
        const of = row.listing ?? row.bidOf;
        if (of != null && (db.forgotten || []).some((f) => f.user === user && f.listing === of
            && (f.bid == null || (row.what === 'outbid' && row.coins === f.bid) || (row.what === 'won' && row.paid === f.bid)))) db.owed.at(-1).state = 'given';
    };
    /** What an offer held goes back to its sender (the post box: taken back, declined, not answered in time). */
    const swapBack = (db, o, what) => owe(db, o.from, { cards: swapThings(o.give), what, item: swapFirst(o.give), count: Math.max(1, swapN(o.give)), back: true });
    const read = () => ({ saves: {}, serials: {}, cards: [], spots: {}, joins: [], gifts: {}, board: {}, prizes: {}, casino: {}, casinoPrizes: {}, deep: {}, deepPrizes: {}, firsts: {}, trade: [], owed: [], sales: [], orders: [], finds: [], shakes: {}, seen: {}, otters: {}, mine: {}, ...(store.get() || {}) });
    const api = {
        async lock(user, now, fresh) {
            const db = read();
            let row = db.saves[user];
            if (!row) row = db.saves[user] = { data: fresh(), rev: 1, lockUntil: 0 };
            if (row.lockUntil > now) return null;
            row.lockUntil = now + LOCK_MS;
            store.set(db);
            // (as save_lock: a save that still holds its cards itself is `inline`; otherwise they come from their rows)
            // (as play_begin: the Market settled and what it keeps for the player read in the same step)
            let owed = null;
            try { await api.marketSweep(now); owed = await api.marketOwed(user); } catch { owed = null; }
            if ('cards' in row.data) return { data: structuredClone(row.data), rev: row.rev, inline: true, owed };
            const rows = db.saveCards?.[user] || {};
            const cards = Object.fromEntries(Object.entries(rows).map(([uid, r]) => [uid, unpackCard(uid, structuredClone(r))]));
            return { data: { ...structuredClone(row.data), cards }, rev: row.rev, inline: false, owed };
        },
        async mint(user, counts) {
            // (as the real one, tools/supabase/schema.sql mint_cards)
            if (!Array.isArray(counts) || counts.length < 1 || counts.length > 12) throw new Error('mint_cards: between 1 and 12 cards at a time');
            const db = read();
            const out = counts.map((id) => {
                const n = db.serials[id] = (db.serials[id] || 0) + 1;
                db.cards.push({ card: id, n, owner: user, at: Date.now() });
                return n;
            });
            store.set(db);
            return out;
        },
        async write(user, rest, rev, { put = {}, drop = [], fresh = false, owed = [] } = {}) {
            // (as save_write: the save without its cards, and its cards' rows changed, together; only over the save
            // this request read: one that took longer than its lock may find another request wrote it meanwhile)
            const db = read();
            if (db.saves[user]?.rev !== rev) throw new Error('save_write: the save was written meanwhile');
            db.saveCards = db.saveCards || {};
            const rows = fresh ? {} : { ...(db.saveCards[user] || {}) };
            for (const uid of drop) delete rows[uid];
            for (const [uid, card] of Object.entries(put)) rows[uid] = packCard(uid, structuredClone(card));
            db.saveCards[user] = rows;
            const { cards, ...data } = structuredClone(rest);
            db.saves[user] = { data, rev: rev + 1, lockUntil: 0 };
            for (const o of db.owed) if (o.user === user && owed.includes(o.id)) o.state = 'given';
            store.set(db);
            return rev + 1;
        },
        async forestSpots() {
            const db = read();
            return Object.fromEntries(Object.entries(db.spots).map(([spot, r]) => [spot, { gen: r.gen, gone: r.gone }]));
        },
        async forestTake(spot, gen, now, respawnMs) {
            const db = read();
            const r = db.spots[spot] || { gen: 0, gone: null };
            if (r.gen !== gen || (r.gone != null && r.gone + respawnMs > now)) return false;
            db.spots[spot] = { gen: gen + 1, gone: now };
            store.set(db);
            return true;
        },
        async giftSpots(event) {
            const db = read();
            return Object.fromEntries(Object.entries(db.gifts).filter(([slot]) => slot.startsWith(`${event}/`)).map(([slot, r]) => [slot.slice(event.length + 1), { gen: r.gen, gone: r.gone }]));
        },
        async giftTake(slot, gen, now, respawnMs) {
            const db = read();
            const r = db.gifts[slot] || { gen: 0, gone: null };
            if (r.gen !== gen || (r.gone != null && r.gone + respawnMs > now)) return false;
            db.gifts[slot] = { gen: gen + 1, gone: now };
            store.set(db);
            return true;
        },
        // the sparkles of trees, bushes and stones (js/game/forage.js): { 'scene.kind.slot': { gen, gone } }
        async shakeSpots() {
            return Object.fromEntries(Object.entries(read().shakes).map(([k, r]) => [k, { gen: r.gen, gone: r.gone }]));
        },
        async shakeTake(key, gen, now, respawnMs) {
            const db = read();
            const r = db.shakes[key] || { gen: 0, gone: null };
            if (r.gen !== gen || (r.gone != null && r.gone + respawnMs > now)) return false;
            db.shakes[key] = { gen: gen + 1, gone: now };
            store.set(db);
            return true;
        },
        // the mine's shared rock (js/game/mine.js): { 'day': { cells: { cell: { hits, hp } }, by: { 'cell/user': { n, broke } },
        // things: { cell: [code, user] } } }; a day gone is kept in short in mineDays (as mine_days)
        async mineHit(user, day, cell, n, hp, oldest) {
            if (n < 1 || n > 10000 || hp < 1) throw new Error('mine_hit: not a hit');    // (as the SQL's: 10,000 at most a call)
            const db = read();
            db.mineDays ||= {};
            for (const d of Object.keys(db.mine)) if (d < oldest) { db.mineDays[d] ??= mineDayOf(db.mine[d]); delete db.mine[d]; }
            const m = db.mine[day] || (db.mine[day] = { cells: {}, by: {} });
            const c = m.cells[cell] || (m.cells[cell] = { hits: 0, hp });
            const used = Math.max(0, Math.min(n, c.hp - c.hits));
            if (used) {
                c.hits += used;
                const k = `${cell}/${user}`;
                const b = m.by[k] || { n: 0, broke: false };
                m.by[k] = { n: b.n + used, broke: b.broke || c.hits >= c.hp };
            }
            store.set(db);
            return { hits: c.hits, used, broke: used > 0 && c.hits >= c.hp };
        },
        async mineLook(day) {
            const m = read().mine[day];
            return { hits: m ? Object.entries(m.cells).map(([cell, c]) => [Number(cell), c.hits]) : [],
                things: Object.entries(m?.things || {}).map(([cell, [code]]) => [Number(cell), code]) };
        },
        async minePut(user, day, cells, code, most) {
            const db = read();
            const m = db.mine[day] || (db.mine[day] = { cells: {}, by: {} });
            const things = m.things || (m.things = {});
            const done = [];
            for (const cell of new Set(cells)) {
                if (Object.keys(things).length >= most) break;
                if (things[cell]) continue;
                things[cell] = [code, user];
                done.push(cell);
            }
            store.set(db);
            return done;
        },
        async mineMine(user, days, got = {}) {
            const db = read();
            const out = [];
            for (const day of days) {
                const m = db.mine[day];
                if (!m) continue;
                for (const [k, b] of Object.entries(m.by)) {
                    const [cell, who] = k.split('/');
                    const c = m.cells[cell];
                    if (who === user && c && c.hits >= c.hp && !(got[day] || []).includes(Number(cell))) out.push([day, Number(cell), b.n, b.broke]);
                }
            }
            return out;
        },
        // who is online: when each player's page last asked
        async seen(user, now) {
            const db = read();
            db.seen = { ...(db.seen || {}), [user]: now };
            store.set(db);
        },
        async onlineSince(since) {
            return Object.values(read().seen || {}).filter((t) => t >= since).length;
        },
        async forestBoss(now) {
            const db = read();
            const rec = bossTurn(db.boss || null, now);
            if (rec !== db.boss) { db.boss = rec; store.set(db); }
            return { ...rec };
        },
        async forestBossCut(ms) {
            const db = read();
            if (!db.boss) return;
            db.boss = { ...db.boss, cut: db.boss.cut + ms };
            store.set(db);
        },
        async forestJoins(boss) {
            return read().joins.filter((j) => j.boss === boss).map(({ attempt, user, name, unit, at }) => ({ attempt, user, name, unit: structuredClone(unit), at }));
        },
        async forestJoin({ boss, attempt, user, name, unit, now, party, waitMs }) {
            const db = read();
            db.joins = db.joins.filter((j) => j.at >= now - 2 * 86400000);
            const these = db.joins.filter((j) => j.boss === boss && j.attempt === attempt).sort((a, b) => a.at - b.at || (a.user < b.user ? -1 : 1));
            if (these.some((j) => j.user === user)) return true;
            if (these.length >= party) return false;
            if (these.length >= 2 && these[1].at + waitMs <= now) return false;
            db.joins.push({ boss, attempt, user, name: String(name).slice(0, 20), unit: structuredClone(unit), at: now });
            store.set(db);
            return true;
        },
        // the fisher otters at work at the River, one a player: { name, rarity, skin, since, fullAt }
        async otterSet(user, row) {
            const db = read();
            if (row) db.otters[user] = { ...row };
            else delete db.otters[user];
            store.set(db);
        },
        async ottersAt(since) {
            return Object.entries(read().otters).filter(([, o]) => o.fullAt >= since).map(([user, o]) => ({ user, ...o })).slice(0, 50);
        },
        // treasures fished up, told to everybody: { user, name, card, n, at }; the last day's, newest first
        // the owner's polls (as polls_for, poll_vote and poll_admin)
        async pollsFor(user, now) {
            return (read().polls || []).filter((p) => !p.hidden?.[user] && (pollOpen(p, now) || p.ends > now - POLL_SHOWN_MS)).reverse()
                .sort((a, b) => Number(pollOpen(b, now)) - Number(pollOpen(a, now))).slice(0, 10).sort((a, b) => b.id - a.id).map(({ votes, notes, hidden, ...p }) => {
                const pick = votes[user] ?? null;          // (only this player's own note: nobody else's)
                return { ...p, write: !!p.write, note: (notes || {})[user]?.[0] ?? null, pick, counts: pick !== null || !pollOpen(p, now) ? p.options.map((_, i) => Object.values(votes).filter((v) => v === i).length) : null };
            });
        },
        async pollVote(user, id, pick, now, note = null) {
            const db = read(), p = (db.polls || []).find((x) => x.id === id);
            if (!p || !pollOpen(p, now) || !p.options[pick]) return false;
            p.votes[user] = pick;
            p.notes ||= {};
            const n = p.write ? String(note ?? '').trim().slice(0, 200) : '';
            if (n) p.notes[user] = [n, now]; else delete p.notes[user];
            store.set(db);
            return true;
        },
        async pollDrop(user, id) {
            const db = read(), p = (db.polls || []).find((x) => x.id === id);
            if (!p) return false;
            (p.hidden ||= {})[user] = true;
            store.set(db);
            return true;
        },
        async pollAdmin(user, what, poll, now) {
            const db = read();
            if (!(db.owners || []).includes(user)) return null;
            db.polls ||= [];
            const p = db.polls.find((x) => x.id === poll.id);
            if (what === 'new') db.polls.push({ id: (db.polls.at(-1)?.id || 0) + 1, q: poll.q, options: poll.options, at: now, ends: poll.days ? now + poll.days * 86400000 : null, votes: {}, write: !!poll.write, notes: {} });
            if (what === 'end' && p && pollOpen(p, now)) p.ends = now;
            if (what === 'delete') db.polls = db.polls.filter((x) => x !== p);
            if (what !== 'list') store.set(db);
            return db.polls.slice().reverse().slice(0, 50).map(({ votes, notes, hidden, ...x }) => ({ ...x, write: !!x.write, counts: x.options.map((_, i) => Object.values(votes).filter((v) => v === i).length),
                notes: x.write ? Object.entries(notes || {}).map(([u, [n, at]]) => [votes[u], n, at]).sort((a, b) => b[2] - a[2]).slice(0, 200) : null }));
        },
        // what the players tell the owner (as feedback_send, feedback_for, feedback_drop and feedback_admin)
        async feedbackSend(user, kind, text, info, now) {
            const db = read();
            db.feedback ||= [];
            if (db.feedback.filter((m) => m.user === user && m.at > now - 86400000).length >= FEEDBACK.perDay) return 'many';
            db.feedback.push({ id: (db.feedback.at(-1)?.id || 0) + 1, user, kind, text, info: info || {}, at: now, reply: null, replied: null, done: false, hidden: false });
            store.set(db);
            return 'ok';
        },
        async feedbackFor(user, now) {
            return (read().feedback || []).filter((m) => m.user === user && !m.hidden && m.at > now - FEEDBACK_SHOWN_MS).reverse()
                .sort((a, b) => Number(!!b.reply) - Number(!!a.reply)).slice(0, 30).sort((a, b) => b.id - a.id)
                .map(({ id, kind, text, at, reply, replied }) => ({ id, kind, text, at, reply, replied }));
        },
        async feedbackDrop(user, id) {
            const db = read();
            const m = (db.feedback || []).find((x) => x.id === id && x.user === user && x.reply);
            if (!m) return false;
            m.hidden = true;
            store.set(db);
            return true;
        },
        async feedbackAdmin(user, what, arg, now) {
            const db = read();
            if (!(db.owners || []).includes(user)) return null;
            db.feedback ||= [];
            const m = db.feedback.find((x) => x.id === arg.id);
            if (what === 'reply' && m) { const r = String(arg.reply ?? '').trim(); m.reply = r || null; m.replied = r ? now : null; m.hidden = false; }
            if (what === 'done' && m) m.done = arg.done !== false;
            if (what === 'completed' && m) m.completed = arg.completed !== false;
            if (what === 'delete') db.feedback = db.feedback.filter((x) => x !== m);
            if (what !== 'list') store.set(db);
            return db.feedback.slice().reverse().slice(0, 300).map(({ user: u, ...x }) => {
                const s = db.saves[u]?.data;
                return { ...x, seed: s?.seed ?? null, profile: s?.profile ?? null, level: s?.player?.xp ?? null };
            });
        },
        async findAdd(e) {
            const db = read();
            db.finds = [...db.finds, { id: (db.finds.at(-1)?.id || 0) + 1, ...e }].slice(-200);
            store.set(db);
        },
        async findsSince(since) {
            return read().finds.filter((f) => f.at >= since).reverse().slice(0, 20);
        },
        // the fishing leaderboard: one row a player ({ day, name, best, bestFish, bestN, fish, xp }: their
        // numbers of that day, fish 0 on a day with none; `ever`: those of all time); none without a fish ever
        async boardSet(user, e) {
            const db = read();
            if (!e.fish && !e.ever?.fish) delete db.board[user];
            else db.board[user] = { day: e.day, name: e.name, best: e.best, bestFish: e.bestFish, bestN: e.bestN || 0, fish: e.fish, xp: e.xp, ever: e.ever?.fish ? e.ever : db.board[user]?.ever || null };
            store.set(db);
        },
        // the first n rows of each tab of `day` ({ ..., k: its place, rows even sharing one }), and where `user` stands;
        // `ever`: the same of all time
        async boardTop(user, n, day) {
            const all = Object.entries(read().board);
            const tabs = (rows) => {
                const out = { mine: {} };
                for (const tab of Object.keys(BOARDS)) {
                    const ranked = boardRanks(rows, tab);
                    out[tab] = ranked.slice(0, n).map(({ user: u, ...r }) => ({ ...r, me: u === user }));
                    out.mine[tab] = ranked.find((r) => r.user === user)?.k ?? null;
                }
                return out;
            };
            const day_ = tabs(all.filter(([, r]) => r.day === day && r.fish > 0).map(([u, { day: _, ever: __, ...r }]) => ({ user: u, bestN: 0, ...r })));
            const ever = tabs(all.filter(([, r]) => r.ever?.fish > 0).map(([u, r]) => ({ user: u, name: r.name, bestN: 0, ...r.ever })));
            return { ...day_, ever };
        },
        // a day's first look decides who was first on each tab of the day before; a player is told the
        // prizes of theirs from the last 30 days (the save keeps which it was paid)
        async boardPrizes(user, day) {
            const db = read();
            if (!db.prizes[day]) {
                const before = lastPlayed(Object.values(db.board).filter((r) => r.fish > 0).map((r) => r.day), Object.keys(db.prizes), day);
                const rows = Object.entries(db.board).filter(([, r]) => r.day === before && r.fish > 0).map(([u, r]) => ({ user: u, ...r }));
                // (the first three of each tab, [user, place]: rows even share a place)
                db.prizes[day] = rows.length ? Object.fromEntries(Object.keys(BOARDS).map((tab) => [tab, boardRanks(rows, tab).filter((r) => r.k <= 3).map((r) => [r.user, r.k, rows.length])])) : {};
                store.set(db);
            }
            const from = new Date(Date.parse(day) - 30 * 86400000).toISOString().slice(0, 10);
            return Object.entries(db.prizes).filter(([d]) => d >= from && d <= day)
                // (a day kept before 0.42.4: its tab's first, by name only)
                .flatMap(([d, tabs]) => Object.entries(tabs).flatMap(([board, list]) => [].concat(list).map((x) => (Array.isArray(x) ? x : [x, 1]))
                    .filter(([u]) => u === user).map(([, place, of]) => ({ day: d, board, place, of: of ?? null }))));
        },
        // the casino's leaderboard: one row a player ({ date, name, day: that date's { bet, net, win, game } or
        // null, ever: all time's })
        async casinoSet(user, e) {
            const db = read();
            db.casino[user] = { date: e.date, name: e.name, day: e.day || null, ever: e.ever || null };
            store.set(db);
        },
        // the first n rows of each tab, of the day `date` (`day`) and of all time (`ever`), and where `user` stands on each
        async casinoTop(user, n, date) {
            const all = Object.entries(read().casino);
            const out = {};
            for (const when of ['day', 'ever']) {
                const rows = all.filter(([, r]) => r[when] && (when === 'ever' || r.date === date)).map(([u, r]) => ({ user: u, name: r.name, ...r[when] }));
                out[when] = { mine: {} };
                for (const tab of Object.keys(CASINO_BOARDS)) {
                    const ranked = casinoRanks(rows, tab);
                    out[when][tab] = ranked.slice(0, n).map(({ user: u, ...r }) => ({ ...r, me: u === user }));
                    out[when].mine[tab] = ranked.find((r) => r.user === user)?.k ?? null;
                }
            }
            return out;
        },
        // a day's first look decides the first three on each tab of the day before; a player is told theirs
        // of the last 30 days ([{ day, board, place }]; the save keeps which it was paid)
        async casinoPrizes(user, day) {
            const db = read();
            if (!db.casinoPrizes[day]) {
                const before = lastPlayed(Object.values(db.casino).map((r) => r.date), Object.keys(db.casinoPrizes), day);
                const rows = Object.entries(db.casino).filter(([, r]) => r.date === before && r.day).map(([u, r]) => ({ user: u, ...r.day }));
                // (a prize for a win, or chips won, only above nothing)
                const counts = { win: (r) => r.win > 0, net: (r) => r.net > 0, bet: (r) => r.bet > 0 };
                db.casinoPrizes[day] = Object.fromEntries(Object.keys(CASINO_BOARDS).map((tab) => { const on = rows.filter(counts[tab]); return [tab, casinoRanks(on, tab).filter((r) => r.k <= 3).map((r) => [r.user, r.k, on.length])]; }));
                store.set(db);
            }
            const from = new Date(Date.parse(day) - 30 * 86400000).toISOString().slice(0, 10);
            return Object.entries(db.casinoPrizes).filter(([d]) => d >= from && d <= day)
                .flatMap(([d, tabs]) => Object.entries(tabs).flatMap(([board, list]) => list.filter(([u]) => u === user).map(([, place, of]) => ({ day: d, board, place, of: of ?? null }))));
        },
        // the mine's leaderboard (js/game/minelog.js; as tools/supabase/schema.sql mine_board): one row a player ({ date, name,
        // day: that date's { cells, xp } or null, ever: all time's })
        async mineBoardSet(user, e) {
            const db = read();
            (db.mineBoard ||= {})[user] = { date: e.date, name: e.name, day: e.day || null, ever: e.ever || null };
            store.set(db);
        },
        // a day's first look decides the first three on each tab of the day before (the last day mined, as the casino's;
        // a tab's number above nothing); a player is told theirs of the last 30 days ([{ day, board, place, of }])
        async minePrizes(user, day) {
            const db = read();
            const won = (db.minePrizes ||= {});
            if (!won[day]) {
                const rows0 = Object.entries(db.mineBoard || {});
                const before = lastPlayed(rows0.map(([, r]) => r.date), Object.keys(won), day);
                const rows = rows0.filter(([, r]) => r.date === before && r.day).map(([u, r]) => ({ user: u, name: r.name, ...r.day }));
                won[day] = Object.fromEntries(Object.keys(MINE_BOARDS).map((tab) => {
                    const on = rows.filter(MINE_BOARD_ON[tab]);
                    return [tab, mineRanks(on, tab).filter((r) => r.k <= 3).map((r) => [r.user, r.k, on.length])];
                }));
                store.set(db);
            }
            const from = new Date(Date.parse(day) - 30 * 86400000).toISOString().slice(0, 10);
            return Object.entries(won).filter(([d]) => d >= from && d <= day)
                .flatMap(([d, tabs]) => Object.entries(tabs).flatMap(([board, list]) => list.filter(([u]) => u === user).map(([, place, of]) => ({ day: d, board, place, of: of ?? null }))));
        },
        // the first n rows of each tab, of the day `date` (`day`) and of all time (`ever`), and where `user` stands on each
        async mineBoardTop(user, n, date) {
            const all = Object.entries(read().mineBoard || {});
            const out = {};
            for (const when of ['day', 'ever']) {
                const rows = all.filter(([, r]) => r[when] && (when === 'ever' || r.date === date)).map(([u, r]) => ({ user: u, name: r.name, ...r[when] }));
                out[when] = { mine: {} };
                for (const tab of Object.keys(MINE_BOARDS)) {
                    const ranked = mineRanks(rows, tab);
                    out[when][tab] = ranked.slice(0, n).map(({ user: u, ...r }) => ({ ...r, me: u === user }));
                    out[when].mine[tab] = ranked.find((r) => r.user === user)?.k ?? null;
                }
            }
            return out;
        },
        // the Deep's leaderboard (js/game/deep.js): one row a player, of the week it was last written in
        // ({ week, name, stage, at }; `ever`: { stage, at } the deepest of any week)
        async deepSet(user, e) {
            const db = read();
            db.deep[user] = { week: e.week, name: e.name, stage: e.stage, at: e.at, ever: e.ever?.stage ? { stage: e.ever.stage, at: e.ever.at } : db.deep[user]?.ever || null };
            store.set(db);
        },
        // the first n rows of the week `week` ({ name, stage, at, me, k }), and where `user` stands; `ever`: the same of all time
        async deepTop(user, n, week) {
            const all = Object.entries(read().deep);
            const tab = (rows) => {
                const ranked = deepRanks(rows);
                return { rows: ranked.slice(0, n).map(({ user: u, ...r }) => ({ ...r, me: u === user })), mine: ranked.find((r) => r.user === user)?.k ?? null };
            };
            const ever = tab(all.filter(([, r]) => r.ever?.stage > 0).map(([u, r]) => ({ user: u, name: r.name, stage: r.ever.stage, at: r.ever.at })));
            return { week, ...tab(all.filter(([, r]) => r.week === week && r.stage > 0).map(([u, { week: _w, ever: _e, ...r }]) => ({ user: u, ...r }))), ever };
        },
        // a week's first look decides the first three of the week before it was played; a player is told theirs
        // of the last five weeks ([{ week: the week won, place }]; the save keeps which it was paid)
        async deepPrizes(user, week) {
            const db = read();
            if (!db.deepPrizes[week]) {
                const before = lastPlayed(Object.values(db.deep).map((r) => r.week), Object.keys(db.deepPrizes), week);
                const rows = Object.entries(db.deep).filter(([, r]) => r.week === before && r.stage > 0).map(([u, r]) => ({ user: u, ...r }));
                db.deepPrizes[week] = { won: before, list: deepRanks(rows).filter((r) => r.k <= 3).map((r) => [r.user, r.k, rows.length]) };
                store.set(db);
            }
            const from = new Date(Date.parse(week) - 35 * 86400000).toISOString().slice(0, 10);
            return Object.entries(db.deepPrizes).filter(([w, d]) => w >= from && w <= week && d.won)
                .flatMap(([, d]) => d.list.filter(([u]) => u === user).map(([, place, of]) => ({ week: d.won, place, of: of ?? null })));
        },
        // the Giant (js/game/giant.js; as tools/supabase/schema.sql giant_hit, giant_look): { week (the day it came): { hp, dealt,
        // fellAt, by: { user: { name, n, swings } } } }. A hit takes no more than the Giant has left, none once it fell.
        async giantHit(user, week, name, n, hp, now, oldest) {
            if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(hp) || hp < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(week)) throw new Error('giant_hit: not a hit');
            const db = read();
            db.giant ||= {};
            for (const w of Object.keys(db.giant)) if (w < oldest) delete db.giant[w];
            const g = db.giant[week] || (db.giant[week] = { hp, dealt: 0, fellAt: null, weekly: false, by: {} });
            const used = g.fellAt == null ? Math.max(0, Math.min(n, g.hp - g.dealt)) : 0;
            g.dealt += used;
            const fell = g.fellAt == null && g.dealt >= g.hp;
            if (fell) g.fellAt = now;
            const me = g.by[user] || (g.by[user] = { name, n: 0, swings: 0 });
            Object.assign(me, { name: String(name || '').slice(0, 40), n: me.n + used, swings: me.swings + 1, at: now });
            // (Giant's Hollow: the catapults of weeks no longer kept go too)
            for (const w of Object.keys(db.giantParts || {})) if (w < oldest) delete db.giantParts[w];
            store.set(db);
            return { dealt: g.dealt, used, fell, hp: g.hp };
        },
        // (`at`: each player's last swing, for swings together; `parts`: the week's catapult, [[user, name, item, n]])
        async giantLook(week, prev) {
            const db = read();
            const all = db.giant || {};
            const g = all[week];
            return { hp: g?.hp ?? null, dealt: g?.dealt || 0, fellAt: g?.fellAt ?? null, before: Object.keys(all[prev]?.by || {}).length,
                by: Object.entries(g?.by || {}).map(([user, r]) => ({ user, name: r.name, n: r.n, at: r.at ?? null })).sort((a, b) => b.n - a.n),
                parts: partRows(db.giantParts?.[week] || {}) };
        },
        // the two newest Giants (as tools/supabase/schema.sql giant_lives): [{ week, hp, dealt, fellAt, weekly }], the newest
        // first (`weekly`: one of the weekly Giants of before: a row without the mark, made before 0.48.23, as the SQL marks
        // every row it finds the first time it is run)
        async giantLives() {
            const all = read().giant || {};
            return Object.keys(all).sort().reverse().slice(0, 2).map((week) => ({ week, hp: all[week].hp, dealt: all[week].dealt, fellAt: all[week].fellAt ?? null,
                weekly: all[week].weekly !== false }));
        },
        // Giant's Hollow's catapult (js/game/giant.js; as tools/supabase/schema.sql giant_parts, giant_build): { week: { 'user|item':
        // { name, n } } }. A player's pieces given to a week's catapult, each row only up to what it still asks (`caps`:
        // { item: need }): { used: { item: n }, rows: [[user, name, item, n]] }
        async giantBuild(user, name, week, gives, caps) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) throw new Error('giant_build: not a gift');
            const db = read();
            db.giantParts ||= {};
            const w = db.giantParts[week] || (db.giantParts[week] = {});
            const used = {};
            for (const [item, n] of Object.entries(gives)) {
                if (!Number.isInteger(n) || n < 0 || !Object.hasOwn(caps, item)) throw new Error('giant_build: not a gift');
                const had = Object.entries(w).filter(([k]) => k.endsWith(`|${item}`)).reduce((a, [, r]) => a + r.n, 0);
                const k = Math.max(0, Math.min(n, (caps[item] || 0) - had));
                if (!k) continue;
                const key = `${user}|${item}`;
                w[key] = { name: String(name || '').slice(0, 40), n: (w[key]?.n || 0) + k };
                used[item] = k;
            }
            for (const [key, r] of Object.entries(w)) if (key.startsWith(`${user}|`)) r.name = String(name || '').slice(0, 40);
            store.set(db);
            return { used, rows: partRows(w) };
        },
        // the museum's Hall of Firsts (js/game/museum.js): who gave each find first ({ find: { user, name, at } });
        // museumFirst says whether this player is now named (they were the first)
        async museumFirst(user, name, find, at) {
            const db = read();
            if (db.firsts[find]) return db.firsts[find].user === user;    // (theirs already: a move tried again after its save was not written)
            db.firsts[find] = { user, name, at };
            store.set(db);
            return true;
        },
        async museumFirsts() {
            return Object.entries(read().firsts).map(([find, r]) => ({ find, ...r }));
        },
        // town projects (js/game/town.js; as tools/supabase/schema.sql town_gives, town_give, town_look): { week: { 'user|item':
        // { name, n } } }. townGive adds a player's gifts of a week, each up to what its row still asks (`caps`: { item: need }),
        // and says what it took and how the week stands: { used: { item: n }, rows: [[user, name, item, n]] }
        async townGive(user, name, week, gives, caps) {
            const db = read();
            db.town ||= {};
            const w = db.town[week] || (db.town[week] = {});
            const used = {};
            for (const [item, n] of Object.entries(gives)) {
                const had = Object.entries(w).filter(([k]) => k.endsWith(`|${item}`)).reduce((a, [, r]) => a + r.n, 0);
                const k = Math.max(0, Math.min(n, (caps[item] || 0) - had));
                if (!k) continue;
                const key = `${user}|${item}`;
                w[key] = { name, n: (w[key]?.n || 0) + k };
                used[item] = k;
            }
            for (const [key, r] of Object.entries(w)) if (key.startsWith(`${user}|`)) r.name = name;
            store.set(db);
            return { used, rows: townRows(w) };
        },
        async townLook(week) {
            return townRows(read().town?.[week] || {});
        },
        // ---- town buildings (as tools/supabase/schema.sql town_built, town_build, town_built_admin): { id: { week, at } }
        async townBuilt() {
            return Object.keys(read().townBuilt || {}).sort();
        },
        // (as town_now, town_pick, town_pick_admin: the buildings standing and the project the owner put on the lot)
        async townNow() {
            const db = read();
            // (`begun`: the projects somebody gave to, as town_now: their places on the town hall's board)
            const begun = Object.entries(db.town || {}).filter(([k, w]) => /^[a-z]{1,24}$/.test(k) && Object.values(w).some((g) => g.n > 0)).map(([k]) => k).sort();
            return { built: Object.keys(db.townBuilt || {}).sort(), pick: db.townPick?.id || null, begun };
        },
        async townPickAdmin(user, id, now) {
            const db = read();
            if (!(db.owners || []).includes(user)) return null;
            if (id === '') delete db.townPick;
            else if (id) db.townPick = { id, at: now };
            if (id !== null) store.set(db);
            return { pick: db.townPick?.id || null };
        },
        async townBuild(id, week) {
            const db = read();
            db.townBuilt ||= {};
            if (!db.townBuilt[id]) { db.townBuilt[id] = { week, at: Date.now() }; store.set(db); }
            return Object.keys(db.townBuilt).sort();
        },
        async townBuiltAdmin(user, id, built, now) {
            const db = read();
            if (!(db.owners || []).includes(user)) return null;
            db.townBuilt ||= {};
            if (id && built) db.townBuilt[id] ||= { week: '', at: now };
            // (taken down: only one built here, as town_built_admin. Its project starts again from nothing: what was given to it
            // is kept on record, no longer counted (townOld: [{ week, gone, gifts }], as town_gives_old))
            if (id && !built && db.townBuilt[id]?.week === '') {
                delete db.townBuilt[id];
                if (db.town?.[id]) { (db.townOld ||= []).push({ week: id, gone: now, gifts: db.town[id] }); delete db.town[id]; }
            }
            if (id) store.set(db);
            return Object.entries(db.townBuilt).sort(([a], [b]) => (a < b ? -1 : 1)).map(([bid, b]) => ({ id: bid, week: b.week, at: b.at }));
        },
        // ---- the town hall's bingo (as bingo_done, bingo_look, bingo_do): { week: [[square, user, name, look, hat, at], ...] }
        async bingoDo(user, name, look, hat, week, squares) {
            const db = read();
            db.bingo ||= {};
            const rows = db.bingo[week] ||= [];
            let at = Date.now();
            for (const q of squares) {
                if (!Number.isInteger(q) || q < 0 || q > 15 || rows.some((r) => r[0] === q && r[1] === user)) continue;
                at = Math.max(at, ...rows.map((r) => r[5] + 1));          // (as clock_timestamp(): each later than the one before)
                rows.push([q, user, String(name).slice(0, 40), String(look).slice(0, 200), String(hat).slice(0, 40), at]);
            }
            store.set(db);
            return bingoRows(rows);
        },
        async bingoLook(week) {
            return bingoRows(read().bingo?.[week] || []);
        },
        // ---- the owner's switches (as tools/supabase/schema.sql switches, switch_admin): { id: { off, at } }
        async switchesOff() {
            return Object.entries(read().switches || {}).filter(([, w]) => w.off).map(([id]) => id);
        },
        async switchesOn() {
            return Object.entries(read().switches || {}).filter(([, w]) => !w.off).map(([id]) => id);
        },
        // (the next update's time, as the switches' row 'nextupdate' holds it: server/play.js NEXT_UPDATE)
        async nextUpdate() {
            const w = read().switches?.nextupdate;
            return w?.off ? w.at : null;
        },
        async switchAdmin(user, id, off, now) {
            const db = read();
            if (!(db.owners || []).includes(user)) return null;
            db.switches ||= {};
            // (as switch_admin: the Market on again, its listings get the time it was off)
            const was = db.switches.market;
            if (id === 'market' && !off && was?.off) for (const l of db.trade) if (l.state === 'open' && l.ends > was.at) l.ends += now - was.at;
            if (id) { db.switches[id] = { off: !!off, at: now }; store.set(db); }
            return Object.entries(db.switches).map(([sid, w]) => ({ id: sid, off: w.off, at: w.at }));
        },
        // ---- the Market (as the real one: tools/supabase/schema.sql market_listings, market_orders, market_owed,
        // market_sales). A listing (the Auction House): { id, seller, name, count, card, kind, rarity, price, auction,
        // bid, bidder, bidderName, bids, listed, ends, state }; state open, sold (bought now), won (an auction's
        // winner had it), back (its time up), cancelled. An order (the Bazaar): { id, user, name, side, item, price,
        // qty, left, cards (a sell's, still held), state (open, done, cancelled), at }. What is owed to a player who
        // was not there: { id, user, coins, cards, what, item, n, count, listing, back, state (open, given) }.
        async tradeAdd(l) {
            const db = read();
            const id = (db.trade.at(-1)?.id || 0) + 1;
            db.trade.push({ id, seller: l.seller, name: l.name, count: l.count, card: l.card, kind: l.kind, rarity: l.rarity, price: l.price, auction: !!l.auction,
                bid: 0, bidder: null, bidderName: '', bids: 0, listed: l.listed, ends: l.ends, state: 'open' });
            store.set(db);
            return id;
        },
        async tradeGet(id, now) {
            const l = read().trade.find((x) => x.id === id && x.state === 'open' && x.ends > now);
            return l ? { id: l.id, seller: l.seller, price: l.price, auction: l.auction, bid: l.bid, bidder: l.bidder } : null;
        },
        // buying now: the listing is sold, the card the buyer's in the ledger, the seller owed its price
        async tradeBuy(id, buyer, now) {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.state === 'open' && !x.auction && x.ends > now && x.seller !== buyer);
            if (!l) return null;
            Object.assign(l, { state: 'sold', buyer, soldAt: now });
            own(db, l.card, buyer);
            owe(db, l.seller, { coins: afterFee(l.price), what: 'sold', item: l.card.id, n: l.card.n, listing: l.id });      // (the Market's fee kept: market_fee)
            db.sales.push({ item: l.card.id, price: l.price, at: now, listing: l.id });
            store.set(db);
            return { id: l.id, card: l.card, price: l.price, seller: l.seller };
        },
        async tradeUnbuy(id, buyer) {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.state === 'sold' && x.buyer === buyer);
            if (!l) return;
            // (only while its seller has not been paid: once they were, the buy stands and the card is kept for its buyer)
            if (!db.owed.some((o) => o.listing === l.id && o.what === 'sold' && o.state === 'open')) {
                owe(db, buyer, { cards: [l.card], what: 'bought', item: l.card.id, n: l.card.n });
                store.set(db);
                return;
            }
            Object.assign(l, { state: 'open', buyer: null, soldAt: null });
            own(db, l.card, l.seller);
            db.owed = db.owed.filter((o) => !(o.listing === l.id && o.state === 'open'));
            db.sales = db.sales.filter((x) => x.listing !== l.id);
            store.set(db);
        },
        // taken back by its seller: while it is up, and (an auction) no one has bid
        async tradeCancel(id, seller) {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.seller === seller && x.state === 'open' && !x.bidder);
            if (!l) return false;
            l.state = 'cancelled';
            store.set(db);
            return true;
        },
        // a bid: the auction still on, not the seller's, at least the least next bid, not the top bidder's own.
        // The bid before it is owed back to its bidder. One in the last moments gives everyone that long again.
        async tradeBid(id, user, name, amount, now) {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.state === 'open' && x.ends > now);
            if (!l || !l.auction) return { why: 'That auction is over.' };
            if (l.seller === user) return { why: 'That auction is yours.' };
            if (l.bidder === user) return { why: 'You have the top bid already.' };
            const least = nextBid(l.price, l.bid);
            if (amount < least) return { why: `The least bid now is ${least}.`, least };
            const prev = { bid: l.bid, bidder: l.bidder, bidderName: l.bidderName, ends: l.ends };
            if (l.bidder) owe(db, l.bidder, { coins: l.bid, what: 'outbid', item: l.card.id, n: l.card.n, bidOf: l.id });
            Object.assign(l, { bid: amount, bidder: user, bidderName: name, bids: l.bids + 1, ends: Math.max(l.ends, now + T.trade.auction.late), prev });
            store.set(db);
            return { ends: l.ends };
        },
        // a bid whose bidder's save could not be written: as if it was never made
        async tradeUnbid(id, user, amount) {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.state === 'open' && x.bidder === user && x.bid === amount && x.prev);
            if (!l) {
                // (outbid since: the bid's coins owed back to it, never paid, are not given either)
                const o = db.owed.findLast((x) => x.bidOf === id && x.user === user && x.what === 'outbid' && x.coins === amount && x.state === 'open');
                if (o) { db.owed = db.owed.filter((x) => x !== o); store.set(db); }
                return;
            }
            // (the bid before, owed back to its bidder: once they took it, theirs is not the top bid again: the auction has none)
            const back = l.prev.bidder && db.owed.findLast((o) => o.bidOf === l.id && o.user === l.prev.bidder && o.coins === l.prev.bid && o.state === 'open');
            if (l.prev.bidder && !back) Object.assign(l, { bid: 0, bidder: null, bidderName: '', ends: l.prev.ends, bids: l.bids - 1, prev: null });
            else {
                if (back) db.owed = db.owed.filter((o) => o !== back);
                Object.assign(l, { bid: l.prev.bid, bidder: l.prev.bidder, bidderName: l.prev.bidderName, ends: l.prev.ends, bids: l.bids - 1, prev: null });
            }
            store.set(db);
        },
        // every listing whose time is up: an auction with a bid goes to its winner (the seller owed the bid), any
        // other back to its seller
        async marketSweep(now) {
            const db = read();
            if (db.switches?.market?.off) return 0;           // (as market_sweep: the Market's time stands while it is off)
            let n = 0;
            for (const l of db.trade) {
                if (l.state !== 'open' || l.ends > now) continue;
                n++;
                if (l.auction && l.bidder) {
                    Object.assign(l, { state: 'won', buyer: l.bidder, soldAt: now });
                    own(db, l.card, l.bidder);
                    owe(db, l.bidder, { cards: [l.card], what: 'won', item: l.card.id, n: l.card.n, coins: 0, paid: l.bid, bidOf: l.id });
                    owe(db, l.seller, { coins: afterFee(l.bid), what: 'sold', item: l.card.id, n: l.card.n, listing: l.id });
                    db.sales.push({ item: l.card.id, price: l.bid, at: now, listing: l.id });
                } else {
                    l.state = 'back';
                    owe(db, l.seller, { cards: [l.card], back: true, what: 'back', item: l.card.id, n: l.card.n, listing: l.id });
                }
            }
            if (n) store.set(db);
            return n;
        },
        async marketOwed(user) {
            return read().owed.filter((o) => o.user === user && o.state === 'open')
                .map(({ id, coins, cards, what, item, n, count, listing, back, bidOf = null }) => ({ id, coins, cards, what, item, n, count, listing, back, bidOf }));
        },
        async marketOwedDone(user, ids) {
            const db = read();
            for (const o of db.owed) if (o.user === user && ids.includes(o.id)) o.state = 'given';
            store.set(db);
        },
        // what each card sold for in the last day and the last week: { id: { d1, n1, d7, n7 } } (d: the average price)
        async tradePrices(now) {
            const out = {};
            for (const x of read().sales) {
                if (!(x.at > now - 7 * 86400000)) continue;
                const p = (out[x.item] ||= { s1: 0, n1: 0, s7: 0, n7: 0 });
                p.s7 += x.price; p.n7++;
                if (x.at > now - 86400000) { p.s1 += x.price; p.n1++; }
            }
            return Object.fromEntries(Object.entries(out).map(([id, p]) => [id, { d1: p.n1 ? Math.round(p.s1 / p.n1) : 0, n1: p.n1, d7: Math.round(p.s7 / p.n7), n7: p.n7 }]));
        },
        // every card up at the Auction House (its time not up), newest first
        async tradeLeading(user) {
            return read().trade.filter((l) => l.state === 'open' && l.auction && l.bidder === user).map((l) => l.id);
        },
        async tradeBrowse(now, n) {
            return read().trade.filter((l) => l.state === 'open' && l.ends > now).reverse().slice(0, n)
                .map((l) => ({ id: l.id, seller: l.seller, name: l.name, card: l.card, price: l.price, auction: l.auction, bid: l.bid, bidder: l.bidder, bids: l.bids, ends: l.ends }));
        },
        // ---- the Bazaar: a trade of `user` on the card `item`. side buy: up to `qty` from the cheapest sell
        // offers (not their own) at up to `price` each, while `budget` lasts; side sell: `cards` to the best buy
        // orders at `price` each at least. What meets nothing waits as an order (`rest`), else is left. The other
        // side of each fill is owed to its player (coins to a seller, cards to a buyer). Returns { id: the order
        // kept or null, fills: [{ price, card? }], left }.
        async bazaarTrade({ user, name, item, side, price, qty = 0, budget = Infinity, rest, now }) {
            // (fish and materials are counts: an order holds how many are left, a fill moves one)
            const db = read();
            const fills = [];
            const other = db.orders.filter((o) => o.state === 'open' && o.item === item && o.user !== user && o.side !== side
                && (side === 'buy' ? o.price <= price : o.price >= price))
                .sort((a, b) => (side === 'buy' ? a.price - b.price : b.price - a.price) || a.id - b.id);
            let want = qty;
            let left = budget;
            for (const o of other) {
                let got = 0;
                while (want > 0 && o.left > 0 && (side === 'sell' || left >= o.price)) {
                    fills.push({ price: o.price });
                    if (side === 'buy') left -= o.price;
                    db.sales.push({ item, price: o.price, at: now });
                    o.left--; want--; got++;
                }
                if (got) owe(db, o.user, side === 'buy' ? { coins: got * afterFee(o.price), what: 'bzSold', item, count: got } : { cards: [], what: 'bzBought', item, count: got, coins: 0 });
                if (!o.left) o.state = 'done';
                if (!want || (side === 'buy' && left < o.price)) break;
            }
            let id = null;
            if (rest && want > 0) {
                id = (db.orders.at(-1)?.id || 0) + 1;
                db.orders.push({ id, user, name, side, item, price, qty: want, left: want, state: 'open', at: now });
            }
            store.set(db);
            return { id, fills, left: rest ? want : 0 };
        },
        // an order taken back: what it still held
        async bazaarCancel(id, user) {
            const db = read();
            const o = db.orders.find((x) => x.id === id && x.user === user && x.state === 'open');
            if (!o) return null;
            o.state = 'cancelled';
            store.set(db);
            return { item: o.item, side: o.side, coins: o.side === 'buy' ? o.price * o.left : 0, count: o.side === 'sell' ? o.left : 0 };
        },
        // the book: for each card with orders, its sell offers (cheapest first) and buy orders (dearest first),
        // as [price, how many, how many orders], `depth` prices each side
        async bazaarBook(depth) {
            const book = {};
            for (const o of read().orders) {
                if (o.state !== 'open' || !o.left) continue;
                const b = (book[o.item] ||= { sell: new Map(), buy: new Map() });
                const at = b[o.side].get(o.price) || [o.price, 0, 0];
                at[1] += o.left; at[2]++;
                b[o.side].set(o.price, at);
            }
            return Object.fromEntries(Object.entries(book).map(([item, b]) => [item, {
                sell: [...b.sell.values()].sort((x, y) => x[0] - y[0]).slice(0, depth),
                buy: [...b.buy.values()].sort((x, y) => y[0] - x[0]).slice(0, depth),
                sellN: [...b.sell.values()].reduce((a, x) => a + x[1], 0), buyN: [...b.buy.values()].reduce((a, x) => a + x[1], 0) }]));
        },
        async bazaarMine(user) {
            return read().orders.filter((o) => o.user === user && o.state === 'open')
                .map((o) => ({ id: o.id, side: o.side, item: o.item, price: o.price, qty: o.qty, left: o.left, at: o.at }));
        },
        // (as the real ones: what a request whose save was not written took back, put up again)
        async tradeUncancel(id, seller) {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.seller === seller && x.state === 'cancelled');
            if (l) { l.state = 'open'; store.set(db); }
        },
        async bazaarUncancel(id, user) {
            const db = read();
            const o = db.orders.find((x) => x.id === id && x.user === user && x.state === 'cancelled');
            if (o) { o.state = 'open'; store.set(db); }
        },
        // (as market_forget: a game started over leaves the Market. Its orders off the book; its listings stay up for
        // others, and what they and the auctions it leads bring it is marked given as it comes)
        async marketForget(user) {
            const db = read();
            for (const o of db.orders) if (o.user === user && o.state === 'open') o.state = 'cancelled';
            db.forgotten = (db.forgotten || []).filter((f) => f.user !== user || !db.trade.some((l) => l.id === f.listing && l.state === 'open'));
            for (const l of db.trade) {
                if (l.state !== 'open') continue;
                if (l.seller === user) db.forgotten.push({ user, listing: l.id, bid: null });
                else if (l.auction && l.bidder === user) db.forgotten.push({ user, listing: l.id, bid: l.bid });
            }
            store.set(db);
            return { ok: true };
        },
        // what happened, for the owner's stats page (as stats_add): { days: { day: { key: n } }, users: { day: { user: { key: n } } },
        // cards: { day: { 'mode.card': {...} } }, stages: { user: { stage: { tries, wonAt } } } }
        async statsAdd(user, day, { all, me, cards, stages }) {
            const db = read();
            const st = (db.stats ||= { days: {}, users: {}, cards: {}, stages: {} });
            const into = (to, from) => { for (const [k, v] of Object.entries(from)) to[k] = k.startsWith('max.') ? Math.max(to[k] || 0, v) : (to[k] || 0) + v; };
            into(st.days[day] ||= {}, all);
            if (Object.keys(me).length) into((st.users[day] ||= {})[user] ||= {}, me);
            for (const [k, v] of Object.entries(cards)) into((st.cards[day] ||= {})[k] ||= {}, v);
            for (const { stage, won } of stages) {
                const t = ((st.stages[user] ||= {})[stage] ||= { tries: 0, wonAt: null });
                t.tries++;
                if (won) t.wonAt ??= Date.now();
            }
            // by the hour, the last 3 days (as stats_add): a few totals, and who played
            const hour = Math.floor(Date.now() / 3600000) * 3600000;
            const H = (st.hours ||= {}), HU = (st.hourUsers ||= {});
            for (const [k, v] of Object.entries(all)) {
                const key = /^(coin\+|coin-|gone|in|out|pack-)\./.exec(k)?.[1] || (['move.n', 'move.slow', 'error', 'refused'].includes(k) ? k : null);
                if (key) (H[hour] ||= {})[key] = (H[hour]?.[key] || 0) + v;
            }
            if (Object.keys(me).length) (HU[hour] ||= {})[user] = 1;
            for (const h of Object.keys(H)) if (Number(h) < Date.now() - 3 * 86400000) delete H[h];
            for (const h of Object.keys(HU)) if (Number(h) < Date.now() - 3 * 86400000) delete HU[h];
            store.set(db);
        },
        // everything the owner's stats page shows (as stats_read), or null for anybody else
        async statsRead(user, days, now, skip) {
            const db = read();
            if (!(db.owners || []).includes(user)) return null;
            return statsOf(db, days, now, new Set(skip));
        },
        // ---- the post box (as tools/supabase/schema.sql swap_offers, swap_hearts and their functions). An offer: { id, from,
        // fromName, to, toName, kind (gift, swap), give, ask, took (what the taker gave, as it was), state (open, accepted,
        // done, void, cancelled, declined, expired, gone), live, sentRev, tookRev, heart, at, ends }
        async swapPlayers(since, n) {
            const db = read();
            return Object.entries(db.seen || {}).filter(([u, t]) => t >= since && db.saves[u]).sort((a, b) => b[1] - a[1]).slice(0, n)
                .map(([u]) => { const d = db.saves[u].data; return { user: u, name: d.profile?.name ?? null, seed: d.seed, xp: d.player?.xp ?? 0, kept: d.player?.kept ?? [] }; });
        },
        async swapHeld(user) {
            const db = read();
            const row = db.saves[user];
            if (!row) return null;
            if ('cards' in row.data) return structuredClone(row.data);
            const rows = db.saveCards?.[user] || {};
            return { ...structuredClone(row.data), cards: Object.fromEntries(Object.entries(rows).map(([uid, r]) => [uid, unpackCard(uid, structuredClone(r))])) };
        },
        async swapAdd({ from, fromName, to, toName, kind, give, ask, rev, now, ends, dayStart, perDay, open }) {
            const db = read();
            const all = (db.swaps ||= []);
            if (from === to) return { why: 'That is you.' };
            if (all.filter((o) => o.from === from && o.at >= dayStart && !['void', 'cancelled'].includes(o.state)).length >= perDay) return { why: `You have sent ${perDay} today. More tomorrow.` };
            if (all.filter((o) => o.from === from && ['open', 'accepted'].includes(o.state)).length >= open) return { why: `You have ${open} offers waiting already.` };
            const id = (all.at(-1)?.id || 0) + 1;
            all.push({ id, from, fromName: String(fromName).slice(0, 40), to, toName: String(toName).slice(0, 40), kind, give: structuredClone(give), ask: structuredClone(ask), took: null,
                state: 'open', live: false, sentRev: rev, tookRev: null, heart: false, at: now, ends });
            store.set(db);
            return { id };
        },
        async swapGet(id) {
            const o = (read().swaps || []).find((x) => x.id === id);
            return o ? structuredClone({ id: o.id, from: o.from, to: o.to, fromName: o.fromName, toName: o.toName, kind: o.kind, give: o.give, ask: o.ask, state: o.state, live: o.live }) : null;
        },
        async swapAccept(id, user, rev, now, day, took) {
            const db = read();
            const o = (db.swaps || []).find((x) => x.id === id);
            if (!o || o.to !== user || o.state !== 'open' || o.ends <= now) return { why: 'That offer is gone.' };
            const on = swapLive(db, o);
            if (on !== 'live') { store.set(db); return { why: on === 'void' ? 'That offer is gone.' : 'That offer is still on its way. Try again in a moment.' }; }
            let heart = false;
            if (o.kind === 'gift') {
                const [a, b] = [o.from, o.to].sort();
                db.swapHearts ||= [];
                if (!db.swapHearts.some((x) => x.a === a && x.b === b && x.day === day)) { db.swapHearts.push({ a, b, day, offer: o.id }); heart = true; }
            }
            Object.assign(o, { state: 'accepted', tookRev: rev, took: structuredClone(took), heart });
            store.set(db);
            return { heart };
        },
        async swapEnd(id, user, how, now) {
            const db = read();
            const o = (db.swaps || []).find((x) => x.id === id);
            if (!o || o.state !== 'open') return { why: 'That offer was answered already.' };
            if ((how === 'cancel' ? o.from : o.to) !== user) return { why: 'That offer is not yours.' };
            const on = swapLive(db, o);
            if (on !== 'live') { store.set(db); return { why: on === 'void' ? 'That offer is gone.' : 'That offer is still on its way. Try again in a moment.' }; }
            o.state = how === 'cancel' ? 'cancelled' : 'declined';
            swapBack(db, o, how === 'cancel' ? 'swapBack' : 'declined');
            store.set(db);
            return { ok: true };
        },
        async swapSettle(user, now) {
            const db = read();
            let k = 0;
            for (const o of db.swaps || []) {
                if (o.from !== user && o.to !== user) continue;
                if (o.state === 'open' && !o.live && swapLive(db, o) === 'void') { k++; continue; }
                if (o.state === 'open' && o.live && o.ends <= now) {
                    o.state = 'expired';
                    swapBack(db, o, 'expired');
                    k++;
                } else if (o.state === 'accepted') {
                    const t = db.saves[o.to];
                    if (!(t && t.rev > o.tookRev)) continue;
                    k++;
                    if ((t.data.swap?.took || []).includes(o.id)) {
                        o.state = 'done';
                        for (const c of o.give.cards || []) own(db, c, o.to);
                        for (const c of o.took?.cards || []) own(db, c, o.from);
                        owe(db, o.from, { cards: swapThings(o.took), what: o.kind, item: swapFirst(o.took), count: Math.max(1, swapN(o.took)) });
                        if (o.heart) owe(db, o.from, { what: 'heart', item: 'heart' });
                    } else {
                        Object.assign(o, { state: 'open', tookRev: null, took: null, heart: false });
                        db.swapHearts = (db.swapHearts || []).filter((x) => x.offer !== o.id);
                    }
                }
            }
            store.set(db);
            return k;
        },
        async swapList(user, now, dayStart) {
            const all = read().swaps || [];
            const view = (o) => ({ id: o.id, kind: o.kind, give: structuredClone(o.give), ask: structuredClone(o.ask), at: o.at, ends: o.ends });
            return {
                in: all.filter((o) => o.to === user && o.state === 'open' && o.live && o.ends > now).reverse().slice(0, 50).map((o) => ({ ...view(o), from: o.fromName })),
                out: all.filter((o) => o.from === user && ['open', 'accepted'].includes(o.state)).reverse().slice(0, 50).map((o) => ({ ...view(o), to: o.toName, state: o.state, live: o.live })),
                today: all.filter((o) => o.from === user && o.at >= dayStart && !['void', 'cancelled'].includes(o.state)).length,
            };
        },
        async swapForget(user) {
            const db = read();
            for (const o of db.swaps || []) if (o.from === user && o.state === 'open') o.state = 'gone';
            store.set(db);
            return true;
        },
        // ---- helpers lent to friends (as tools/supabase/schema.sql lend_helpers, lend_set, lend_list, lend_get, lend_win and
        // lend_mine): { user: { handle, name, helper, week, wins, total, by, at } }. A player is seen lately by their page's
        // looks (seen) or by their helper changed.
        async lendSet(user, { handle, name, helper, now }) {
            const db = read();
            const was = (db.lend ||= {})[user] || { week: '', wins: 0, total: 0, by: [] };
            db.lend[user] = { ...was, handle, name: String(name || '').slice(0, 40), helper: helper ? structuredClone(helper) : null, at: now };
            store.set(db);
        },
        async lendList(since, n) {
            const db = read();
            const at = (u, r) => Math.max(r.at, db.seen?.[u] ?? r.at);
            return Object.entries(db.lend || {}).filter(([u, r]) => r.helper && at(u, r) >= since).sort((a, b) => at(b[0], b[1]) - at(a[0], a[1])).slice(0, n)
                .map(([u, r]) => ({ user: u, handle: r.handle, name: r.name, helper: structuredClone(r.helper), week: r.week, wins: r.wins }));
        },
        async lendGet(handle, since) {
            const db = read();
            const [hit] = Object.entries(db.lend || {}).filter(([u, r]) => r.handle === handle && r.helper && Math.max(r.at, db.seen?.[u] ?? r.at) >= since).sort((a, b) => b[1].at - a[1].at);
            if (!hit || !db.saves[hit[0]]) return null;
            const [u, r] = hit;
            const data = db.saves[u].data;
            const cards = {};
            for (const uid of [r.helper.uid, r.helper.e, r.helper.b].filter((x) => typeof x === 'string')) {
                const row = 'cards' in data ? data.cards[uid] : db.saveCards?.[u]?.[uid] && unpackCard(uid, db.saveCards[u][uid]);
                if (row) cards[uid] = structuredClone(row);
            }
            return { user: u, name: r.name, helper: structuredClone(r.helper), cards };
        },
        async lendWin(handle, from, fromName, week, most) {
            const db = read();
            const [hit] = Object.entries(db.lend || {}).filter(([, r]) => r.handle === handle).sort((a, b) => b[1].at - a[1].at);
            if (!hit || hit[0] === from) return false;
            const r = hit[1];
            const same = r.week === week;
            if (same && r.wins >= most) return false;
            const name = String(fromName || '').slice(0, 40);
            const by = (same ? r.by : []).filter((x) => x !== name);
            Object.assign(r, { week, wins: same ? r.wins + 1 : 1, total: r.total + 1, by: name ? [...by, name].slice(-5) : by });
            store.set(db);
            return true;
        },
        async lendMine(user) {
            const r = read().lend?.[user];
            return r ? { total: r.total, week: r.week, wins: r.wins, by: [...r.by], id: r.helper?.cards?.[r.helper.uid]?.id ?? null } : { total: 0, week: '', wins: 0, by: [], id: null };
        },
        async unlock(user, now) {
            // (only the lock that request took: once it ran out another request may have taken it)
            const db = read();
            if (db.saves[user] && (now == null || db.saves[user].lockUntil === now + LOCK_MS)) db.saves[user].lockUntil = 0;
            store.set(db);
        },
    };
    return api;
}

// ---- the post box's helpers (as swap_things, swap_first, swap_count and the checks in swap_settle)
/** What one side of an offer holds, as market_owed's cards: its numbered cards, then { id, count } for each stack. */
const swapThings = (side) => [...(side?.cards || []), ...Object.entries(side?.stacks || {}).map(([id, count]) => ({ id, count }))];
const swapFirst = (side) => side?.cards?.[0]?.id || Object.keys(side?.stacks || {})[0] || 'gift';
const swapN = (side) => (side?.cards?.length || 0) + Object.values(side?.stacks || {}).reduce((a, n) => a + n, 0);
/** Whether an offer is on its way to its taker: 'live' (its sender's save without its things was written), 'void' (it
 *  was not, and never will be: nothing was taken from them; marked so), or 'wait' (not known yet). */
function swapLive(db, o) {
    if (o.live) return 'live';
    const s = db.saves[o.from];
    if (!(s && s.rev > o.sentRev)) return 'wait';
    if ((s.data.swap?.sent || []).includes(o.id)) { o.live = true; return 'live'; }
    o.state = 'void';
    return 'void';
}

/** The day a day's prizes are decided from (as fish_prizes_due): the last before it that had players, and not one an
 * earlier day decided already (`decided`: the days whose prizes were worked out). */
function lastPlayed(days, decided, day) {
    const since = decided.filter((d) => d < day).sort().at(-1) || '';
    return days.filter((d) => typeof d === 'string' && d < day && d >= since).sort().at(-1) ?? null;
}

/** The cards a player holds, from the stand-in database's stored value (for tests): their rows, unpacked (or the
 * save's own, if it still holds them). */
export function heldCards(value, user) {
    const data = value?.saves?.[user]?.data;
    if (data && 'cards' in data) return data.cards;
    return Object.fromEntries(Object.entries(value?.saveCards?.[user] || {}).map(([uid, r]) => [uid, unpackCard(uid, r)]));
}

/** A week's catapult (Giant's Hollow) as the database sends it: [[user, name, item, n]]. */
function partRows(w) {
    return Object.entries(w).filter(([, r]) => r.n > 0).map(([key, r]) => {
        const [user, item] = key.split('|');
        return [user, r.name, item, r.n];
    });
}

/** A week's town gifts as the database sends them: [[user, name, item, n]]. */
/** A week's bingo squares done, as bingo_look gives them: by square, then the first first. */
const bingoRows = (rows) => rows.map((r) => [...r]).sort((a, b) => a[0] - b[0] || a[5] - b[5] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
function townRows(w) {
    return Object.entries(w).map(([key, r]) => {
        const [user, item] = key.split('|');
        return [user, r.name, item, r.n];
    });
}
