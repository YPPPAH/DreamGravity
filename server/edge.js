// The Supabase Edge Function around server/play.js: who is asking, the real database, the real clock.
// tools/build-server.mjs bundles this into supabase/functions/play/index.ts, which is what is deployed.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { play, LOCK_MS } from './play.js';
import { T } from '../js/data/tuning.js';
import { packCard, unpackCard } from '../js/game/cardrows.js';
import { tokenChecker } from './auth.js';

// (made once while the function runs: the project's public keys are kept between requests)
const checkToken = tokenChecker({ url: Deno.env.get('SUPABASE_URL') });

const iso = (ms) => new Date(ms).toISOString();

// (The function writes nothing to its logs: the owner's stats page has the speed of every move, server/record.js.)

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const must = ({ data, error }) => { if (error) throw new Error(`database: ${error.message}`); return data; };

/** What save_lock gave ({ data, rev, cards }), as play() takes it: the cards unpacked into the save, or `inline`
 * when the save still holds them itself (cards null: a save from before cards had rows). */
function saveOf({ data, rev, cards, owed }) {
    const more = owed === undefined ? {} : { owed: owed === null ? null : owed.map(owedOf) };
    if (cards == null) return { data, rev: Number(rev), inline: true, ...more };
    const held = {};
    for (const [uid, row] of Object.entries(cards)) held[uid] = unpackCard(uid, row);
    return { data: { ...data, cards: held }, rev: Number(rev), inline: false, ...more };
}
/** A row of market_owed as play() takes it. */
const owedOf = (r) => ({ id: Number(r.id), coins: Number(r.coins), cards: r.cards || [], what: r.what, item: r.item, n: r.n == null ? null : Number(r.n), count: r.count,
    listing: r.listing == null ? null : Number(r.listing), back: r.back, bidOf: r.bid_of == null ? null : Number(r.bid_of) });

function database(admin) {
    return {
        perRequest: true,          // (made anew for each request: what server/play.js keeps a while, it keeps under one key)
        async lock(user, now, fresh) {
            // (play_begin: the save locked and its cards read from their rows, the Market settled and what it keeps
            // for the player read, in one trip; null when another request holds the save, or there is none)
            const got = must(await admin.rpc('play_begin', { p_user: user, p_now: iso(now), p_until: iso(now + LOCK_MS) }));
            if (got) return saveOf(got);
            // no free row: either the player has no save yet, or another request holds it
            const made = await admin.from('saves').insert({ user_id: user, data: fresh(), rev: 1, lock_until: iso(now + LOCK_MS) }).select('data, rev');
            if (made.error) {
                if (made.error.code === '23505') return null;
                throw new Error(`database: ${made.error.message}`);
            }
            return { data: made.data[0].data, rev: 1, inline: true };
        },
        async mint(user, counts) {
            return must(await admin.rpc('mint_cards', { owner: user, ids: counts })).map(Number);
        },
        async write(user, rest, rev, { put = {}, drop = [], fresh = false, owed = [] } = {}) {
            // (save_write: the save, the cards that changed and the Market's payouts marked given, together or not at all)
            const rows = Object.fromEntries(Object.entries(put).map(([uid, card]) => [uid, packCard(uid, card)]));
            return Number(must(await admin.rpc('save_write', { p_user: user, p_data: rest, p_rev: rev, p_put: rows, p_drop: drop, p_fresh: fresh, p_owed: owed })));
        },
        async switchesOff() {
            return must(await admin.from('switches').select('id').eq('off', true)).map((r) => r.id);
        },
        // (the next update's time the owner set, or null: the switches' row 'nextupdate', off while set: server/play.js NEXT_UPDATE)
        async nextUpdate() {
            const row = must(await admin.from('switches').select('changed_at').eq('id', 'nextupdate').eq('off', true))[0];
            return row ? Date.parse(row.changed_at) : null;
        },
        // (the switches switched on again, or on for the first time: one that starts off is off until it is)
        async switchesOn() {
            return must(await admin.from('switches').select('id').eq('off', false)).map((r) => r.id);
        },
        async forestSpots() {
            const rows = must(await admin.from('forest_spots').select('spot, gen, gone_at'));
            return Object.fromEntries(rows.map((r) => [r.spot, { gen: Number(r.gen), gone: r.gone_at ? Date.parse(r.gone_at) : null }]));
        },
        async forestTake(spot, gen, now, respawnMs) {
            return must(await admin.rpc('forest_take', { p_spot: spot, p_gen: gen, p_now: new Date(now).toISOString(), p_respawn_ms: respawnMs })) === true;
        },
        async giftSpots(event) {
            const rows = must(await admin.from('gift_spots').select('slot, gen, gone_at').like('slot', `${event}/%`));
            return Object.fromEntries(rows.map((r) => [r.slot.slice(event.length + 1), { gen: Number(r.gen), gone: r.gone_at ? Date.parse(r.gone_at) : null }]));
        },
        async giftTake(slot, gen, now, respawnMs) {
            return must(await admin.rpc('gift_take', { p_slot: slot, p_gen: gen, p_now: new Date(now).toISOString(), p_respawn_ms: respawnMs })) === true;
        },
        async shakeSpots() {
            const rows = must(await admin.from('shake_spots').select('spot, gen, gone_at'));
            return Object.fromEntries((rows || []).map((r) => [r.spot, { gen: Number(r.gen), gone: r.gone_at ? Date.parse(r.gone_at) : null }]));
        },
        async shakeTake(key, gen, now, respawnMs) {
            return must(await admin.rpc('shake_take', { p_spot: key, p_gen: gen, p_now: new Date(now).toISOString(), p_respawn_ms: respawnMs })) === true;
        },
        async mineHit(user, day, cell, n, hp, oldest) {
            const r = must(await admin.rpc('mine_hit', { p_user: user, p_day: day, p_cell: cell, p_n: n, p_hp: hp, p_oldest: oldest }));
            return { hits: Number(r.hits), used: Number(r.used), broke: r.broke === true };
        },
        // (one short text for the whole day, "cell:hits,...|cell:code,...": no row cap, and little to send)
        async mineLook(day) {
            const [hits = '', things = ''] = String(must(await admin.rpc('mine_look', { p_day: day })) || '').split('|');
            return { hits: hits.split(',').filter(Boolean).map((p) => p.split(':').map(Number)),
                things: things.split(',').filter(Boolean).map((p) => { const [c, code] = p.split(':'); return [Number(c), code]; }) };
        },
        async minePut(user, day, cells, code, most) {
            return (must(await admin.rpc('mine_put', { p_user: user, p_day: day, p_cells: cells, p_code: code, p_most: most })) || []).map(Number);
        },
        async mineMine(user, days, got = {}) {
            const rows = must(await admin.rpc('mine_mine', { p_user: user, p_days: days, p_got: got }));
            return (rows || []).map(([day, cell, n, broke]) => [day, Number(cell), Number(n), broke === true]);
        },
        async seen(user, now) {
            must(await admin.from('players_seen').upsert({ user_id: user, seen_at: new Date(now).toISOString() }));
        },
        async onlineSince(since) {
            const r = await admin.from('players_seen').select('user_id', { count: 'exact', head: true }).gte('seen_at', new Date(since).toISOString());
            if (r.error) throw new Error(`database: ${r.error.message}`);
            return r.count || 0;
        },
        async forestBoss(now) {
            const B = T.forest.boss;
            const r = must(await admin.rpc('forest_boss_turn', { p_now: new Date(now).toISOString(), p_ms: B.ms, p_gap_ms: B.gapMs, p_min_gap_ms: B.minGapMs }));
            return { n: Number(r.n), start: Number(r.start), cut: Number(r.cut) };
        },
        async forestBossCut(ms) {
            must(await admin.rpc('forest_boss_cut', { p_ms: ms }));
        },
        async forestJoins(boss) {
            const rows = must(await admin.from('forest_joins').select('attempt, user_id, name, unit, joined_at').eq('boss', boss));
            return rows.map((r) => ({ attempt: Number(r.attempt), user: r.user_id, name: r.name, unit: r.unit, at: Date.parse(r.joined_at) }));
        },
        async forestJoin({ boss, attempt, user, name, unit, now, party, waitMs }) {
            return must(await admin.rpc('forest_join', {
                p_boss: boss, p_attempt: attempt, p_owner: user, p_name: name, p_unit: unit,
                p_now: new Date(now).toISOString(), p_party: party, p_wait_ms: waitMs,
            })) === true;
        },
        async boardSet(user, e) {
            // (a row: the day's numbers, fish 0 on a day with none, and those of all time, e_*)
            if (!e.fish && !e.ever?.fish) { must(await admin.from('fish_board').delete().eq('user_id', user)); return; }
            const ever = e.ever?.fish ? { e_best: e.ever.best, e_best_fish: e.ever.bestFish, e_fish: e.ever.fish, e_xp: e.ever.xp } : {};
            must(await admin.from('fish_board').upsert({ user_id: user, day: e.day, name: e.name, best: e.best, best_fish: e.bestFish, best_n: e.bestN || 0, fish: e.fish, xp: e.xp, ...ever, updated_at: new Date().toISOString() }));
        },
        async boardTop(user, n, day) {
            return must(await admin.rpc('fish_board_top', { p_user: user, p_n: n, p_day: day }));
        },
        async otterSet(user, row) {
            if (!row) { must(await admin.from('river_otters').delete().eq('user_id', user)); return; }
            must(await admin.from('river_otters').upsert({ user_id: user, name: row.name, rarity: row.rarity, skin: row.skin, since: new Date(row.since).toISOString(), full_at: new Date(row.fullAt).toISOString() }));
        },
        async ottersAt(since) {
            const rows = must(await admin.from('river_otters').select('user_id, name, rarity, skin, since, full_at').gte('full_at', new Date(since).toISOString()).limit(50));
            return (rows || []).map((r) => ({ user: r.user_id, name: r.name, rarity: r.rarity, skin: r.skin, since: Date.parse(r.since), fullAt: Date.parse(r.full_at) }));
        },
        // what happened, for the owner's stats page (tools/supabase/schema.sql, "stats")
        async statsAdd(user, day, { all, me, cards, stages }) {
            must(await admin.rpc('stats_add', { p_user: user, p_day: day, p_all: all, p_me: me, p_cards: cards, p_stages: stages }));
        },
        // the owner's polls (tools/supabase/schema.sql, "polls")
        async pollsFor(user, now) {
            return must(await admin.rpc('polls_for', { p_user: user, p_now: iso(now) }));
        },
        async pollVote(user, id, pick, now, note = null) {
            return must(await admin.rpc('poll_vote', { p_user: user, p_poll: id, p_pick: pick, p_now: iso(now), p_note: note }));
        },
        async pollDrop(user, id) {
            return must(await admin.rpc('poll_drop', { p_user: user, p_poll: id }));
        },
        // what the players tell the owner (tools/supabase/schema.sql, "feedback")
        async feedbackSend(user, kind, text, info, now) {
            return must(await admin.rpc('feedback_send', { p_user: user, p_kind: kind, p_body: text, p_info: info, p_now: iso(now) }));
        },
        async feedbackFor(user, now) {
            return must(await admin.rpc('feedback_for', { p_user: user, p_now: iso(now) }));
        },
        async feedbackDrop(user, id) {
            return must(await admin.rpc('feedback_drop', { p_user: user, p_id: id }));
        },
        async findAdd(e) {
            must(await admin.from('treasure_finds').insert({ user_id: e.user, name: e.name, card: e.card, n: e.n, at: new Date(e.at).toISOString() }));
        },
        async findsSince(since) {
            const rows = must(await admin.from('treasure_finds').select('id, user_id, name, card, n, at').gte('at', new Date(since).toISOString()).order('at', { ascending: false }).limit(20));
            return (rows || []).map((r) => ({ id: r.id, user: r.user_id, name: r.name, card: r.card, n: r.n, at: Date.parse(r.at) }));
        },
        async boardPrizes(user, day) {
            return must(await admin.rpc('fish_prizes_due', { p_user: user, p_day: day }));
        },
        // the casino's leaderboard (tools/supabase/schema.sql casino_board)
        async casinoSet(user, e) {
            must(await admin.from('casino_board').upsert({ user_id: user, name: e.name, day: e.date,
                d_bet: e.day?.bet ?? null, d_net: e.day?.net ?? null, d_win: e.day?.win ?? null, d_game: e.day?.game ?? null,
                e_bet: e.ever?.bet || 0, e_net: e.ever?.net || 0, e_win: e.ever?.win || 0, e_game: e.ever?.game ?? null, updated_at: new Date().toISOString() }));
        },
        async casinoTop(user, n, day) {
            return must(await admin.rpc('casino_board_top', { p_user: user, p_n: n, p_day: day }));
        },
        async casinoPrizes(user, day) {
            return must(await admin.rpc('casino_prizes_due', { p_user: user, p_day: day }));
        },
        // the mine's leaderboard (tools/supabase/schema.sql mine_board)
        async mineBoardSet(user, e) {
            must(await admin.from('mine_board').upsert({ user_id: user, name: e.name, day: e.date,
                d_cells: e.day?.cells ?? null, d_xp: e.day?.xp ?? null, e_cells: e.ever?.cells || 0, e_xp: e.ever?.xp || 0, updated_at: new Date().toISOString() }));
        },
        async mineBoardTop(user, n, day) {
            return must(await admin.rpc('mine_board_top', { p_user: user, p_n: n, p_day: day }));
        },
        async minePrizes(user, day) {
            return must(await admin.rpc('mine_prizes_due', { p_user: user, p_day: day }));
        },
        // the Deep's leaderboard (tools/supabase/schema.sql deep_board)
        async deepSet(user, e) {
            must(await admin.from('deep_board').upsert({ user_id: user, name: e.name, week: e.week, stage: e.stage, reached_ms: Math.round(e.at), ...(e.ever?.stage ? { e_stage: e.ever.stage, e_ms: Math.round(e.ever.at) } : {}), updated_at: new Date().toISOString() }));
        },
        async deepTop(user, n, week) {
            return must(await admin.rpc('deep_board_top', { p_user: user, p_n: n, p_week: week }));
        },
        async deepPrizes(user, week) {
            return must(await admin.rpc('deep_prizes_due', { p_user: user, p_week: week }));
        },
        // the Giant (tools/supabase/schema.sql giant_weeks, giant_hits): one atomic add, one look
        async giantHit(user, week, name, n, hp, now, oldest) {
            const r = must(await admin.rpc('giant_hit', { p_user: user, p_week: week, p_name: name, p_n: n, p_hp: hp, p_now: new Date(now).toISOString(), p_oldest: oldest }));
            return { dealt: Number(r.dealt), used: Number(r.used), fell: r.fell === true, hp: Number(r.hp) };
        },
        async giantLook(week, prev) {
            const r = must(await admin.rpc('giant_look', { p_week: week, p_prev: prev })) || {};
            // (`at`, each player's last swing, and `parts`, the week's catapult: Giant's Hollow's SQL; before it is run, none)
            return { hp: r.hp == null ? null : Number(r.hp), dealt: Number(r.dealt) || 0, fellAt: r.fell == null ? null : Number(r.fell), before: Number(r.before) || 0,
                by: (r.by || []).map(([user, name, n, at]) => ({ user, name: String(name || ''), n: Number(n) || 0, at: at == null ? null : Number(at) })),
                parts: (Array.isArray(r.parts) ? r.parts : []).map(([user, name, item, n]) => [user, String(name || ''), String(item || ''), Number(n) || 0]) };
        },
        // the two newest Giants (tools/supabase/schema.sql giant_lives, 0.48.21): which stands now is worked out from them
        async giantLives() {
            const r = must(await admin.rpc('giant_lives', {})) || [];
            return (Array.isArray(r) ? r : []).map((x) => ({ week: String(x.week || ''), hp: Number(x.hp) || 0, dealt: Number(x.dealt) || 0, fellAt: x.fell == null ? null : Number(x.fell),
                weekly: x.weekly === true }));
        },
        // Giant's Hollow's catapult (tools/supabase/schema.sql giant_parts, giant_build): a week's pieces as [[user, name, item, n]]
        async giantBuild(user, name, week, gives, caps) {
            const r = must(await admin.rpc('giant_build', { p_user: user, p_name: name, p_week: week, p_gives: gives, p_caps: caps }));
            return { used: r?.used || {}, rows: (r?.rows || []).map(([u, nm, item, n]) => [u, String(nm || ''), String(item || ''), Number(n) || 0]) };
        },
        // the museum's Hall of Firsts (tools/supabase/schema.sql museum_firsts): the first to give a find keeps it
        async museumFirst(user, name, find, at) {
            // (rows come back only for what was put in: none when somebody had given it first)
            const rows = must(await admin.from('museum_firsts').upsert({ find, user_id: user, name, at_ms: Math.round(at) }, { onConflict: 'find', ignoreDuplicates: true }).select('find'));
            if (rows.length > 0) return true;
            // (theirs already: a move tried again after its save was not written; a thing is given once, so not twice paid)
            const had = must(await admin.from('museum_firsts').select('user_id').eq('find', find).limit(1));
            return had[0]?.user_id === user;
        },
        async museumFirsts() {
            const rows = must(await admin.from('museum_firsts').select('find, user_id, name, at_ms').limit(500));
            return rows.map((r) => ({ find: r.find, user: r.user_id, name: r.name, at: Number(r.at_ms) }));
        },
        // town projects (tools/supabase/schema.sql town_gives, town_give, town_look): a week's gifts as [[user, name, item, n]]
        async townGive(user, name, week, gives, caps) {
            const r = must(await admin.rpc('town_give', { p_user: user, p_name: name, p_week: week, p_gives: gives, p_caps: caps }));
            return { used: r?.used || {}, rows: r?.rows || [] };
        },
        async townLook(week) {
            return must(await admin.rpc('town_look', { p_week: week })) || [];
        },
        // town buildings and the town hall's bingo (tools/supabase/schema.sql: town_built, bingo_done)
        async townBuilt() {
            return must(await admin.from('town_built').select('id')).map((r) => r.id).sort();
        },
        async townBuild(id, week) {
            return must(await admin.rpc('town_build', { p_id: id, p_week: week })) || [];
        },
        // (the buildings standing and the project the owner put on the lot: town_now)
        async townNow() {
            const r = must(await admin.rpc('town_now'));
            return { built: (r?.built || []).sort(), pick: r?.pick || null, begun: (r?.begun || []).sort() };      // (begun: the projects somebody gave to, js/game/town.js townPosted)
        },
        async bingoDo(user, name, look, hat, week, squares) {
            return must(await admin.rpc('bingo_do', { p_user: user, p_name: name, p_look: look, p_hat: hat, p_week: week, p_squares: squares })) || [];
        },
        async bingoLook(week) {
            return (must(await admin.rpc('bingo_look', { p_week: week })) || []).map((r) => [r[0], r[1], r[2], r[3], r[4], Number(r[5])]);
        },
        // the Market (tools/supabase/schema.sql: market_listings, market_orders, market_owed, market_sales)
        async tradeAdd(l) {
            const rows = must(await admin.from('market_listings').insert({ seller: l.seller, name: l.name, count: l.count, n: l.card.n, card: l.card, card_id: l.id, kind: l.kind, rarity: l.rarity,
                price: l.price, auction: !!l.auction, listed_at: iso(l.listed), ends_at: iso(l.ends) }).select('id'));
            return Number(rows[0].id);
        },
        async tradeGet(id, now) {
            const rows = must(await admin.from('market_listings').select('id, seller, price, auction, bid, bidder').eq('id', id).eq('state', 'open').gt('ends_at', iso(now)));
            const r = rows[0];
            return r ? { id: Number(r.id), seller: r.seller, price: Number(r.price), auction: r.auction, bid: Number(r.bid), bidder: r.bidder } : null;
        },
        async tradeBuy(id, buyer, now) {
            const r = must(await admin.rpc('market_buy', { p_id: id, p_buyer: buyer, p_now: iso(now) }));
            return r ? { id: Number(r.id), card: r.card, price: Number(r.price), seller: r.seller } : null;
        },
        async tradeUnbuy(id, buyer) {
            must(await admin.rpc('market_unbuy', { p_id: id, p_buyer: buyer }));
        },
        async tradeCancel(id, seller) {
            const rows = must(await admin.from('market_listings').update({ state: 'cancelled' }).eq('id', id).eq('seller', seller).eq('state', 'open').is('bidder', null).select('id'));
            return rows.length > 0;
        },
        async tradeBid(id, user, name, amount, now) {
            const r = must(await admin.rpc('market_bid', { p_id: id, p_user: user, p_name: name, p_amount: amount, p_now: iso(now), p_pct: T.trade.auction.stepPct, p_late_ms: T.trade.auction.late }));
            return r.why ? { why: r.why, least: r.least } : { ends: Number(r.ends) };
        },
        async tradeUnbid(id, user, amount) {
            must(await admin.rpc('market_unbid', { p_id: id, p_user: user, p_amount: amount }));
        },
        async marketSweep(now) {
            return must(await admin.rpc('market_sweep', { p_now: iso(now) }));
        },
        async marketOwed(user) {
            const rows = must(await admin.from('market_owed').select('id, coins, cards, what, item, n, count, listing, back, bid_of').eq('player', user).eq('state', 'open').order('id').limit(200));
            return rows.map(owedOf);
        },
        async marketOwedDone(user, ids) {
            must(await admin.from('market_owed').update({ state: 'given' }).eq('player', user).in('id', ids));
        },
        async tradePrices(now) {
            return must(await admin.rpc('market_prices', { p_now: iso(now) })) || {};
        },
        async tradeLeading(user) {
            const rows = must(await admin.from('market_listings').select('id').eq('state', 'open').eq('auction', true).eq('bidder', user).limit(1000));
            return rows.map((r) => Number(r.id));
        },
        async tradeBrowse(now, n) {
            const rows = must(await admin.from('market_listings').select('id, seller, name, card, price, auction, bid, bidder, bids, ends_at').eq('state', 'open').gt('ends_at', iso(now))
                .order('id', { ascending: false }).limit(n));
            return rows.map((r) => ({ id: Number(r.id), seller: r.seller, name: r.name, card: r.card, price: Number(r.price), auction: r.auction, bid: Number(r.bid), bidder: r.bidder,
                bids: r.bids, ends: Date.parse(r.ends_at) }));
        },
        async bazaarTrade({ user, name, item, side, price, qty = 0, budget = null, rest, now }) {
            const r = must(await admin.rpc('bazaar_trade', { p_user: user, p_name: name, p_item: item, p_side: side, p_price: price, p_qty: qty, p_cards: null,
                p_budget: Number.isFinite(budget) ? budget : null, p_rest: !!rest, p_now: iso(now) }));
            return { id: r.id == null ? null : Number(r.id), fills: (r.fills || []).map((f) => ({ price: Number(f.price) })), left: r.left };
        },
        async bazaarCancel(id, user) {
            const r = must(await admin.rpc('bazaar_cancel', { p_id: id, p_user: user }));
            return r ? { item: r.item, side: r.side, coins: Number(r.coins), count: Number(r.count) || 0 } : null;
        },
        async bazaarBook(depth) {
            return must(await admin.rpc('bazaar_book', { p_depth: depth })) || {};
        },
        async bazaarMine(user) {
            const rows = must(await admin.from('market_orders').select('id, side, item, price, qty, left_n, at').eq('player', user).eq('state', 'open').order('id'));
            return rows.map((r) => ({ id: Number(r.id), side: r.side, item: r.item, price: Number(r.price), qty: r.qty, left: r.left_n, at: Date.parse(r.at) }));
        },
        // (a request whose save was not written: what it took back is put up again, as it was. Nobody can touch a cancelled one)
        async tradeUncancel(id, seller) {
            must(await admin.from('market_listings').update({ state: 'open' }).eq('id', id).eq('seller', seller).eq('state', 'cancelled'));
        },
        async bazaarUncancel(id, user) {
            must(await admin.from('market_orders').update({ state: 'open' }).eq('id', id).eq('player', user).eq('state', 'cancelled'));
        },
        // (starting over: the old game's orders off the book, what its listings and bids bring marked given as it comes)
        async marketForget(user) {
            return must(await admin.rpc('market_forget', { p_user: user }));
        },
        // the post box (tools/supabase/schema.sql swap_offers): gifts and swaps between friends
        async swapPlayers(since, n) {
            return (must(await admin.rpc('swap_players', { p_since: iso(since), p_n: n })) || []).map((r) => ({ user: r.user, name: r.name ?? null, seed: Number(r.seed), xp: Number(r.xp) || 0, kept: Array.isArray(r.kept) ? r.kept : [] }));
        },
        async swapHeld(user) {
            const r = must(await admin.rpc('swap_held', { p_user: user }));
            return r ? saveOf({ data: r.data, rev: 0, cards: r.cards }).data : null;
        },
        async swapAdd({ from, fromName, to, toName, kind, give, ask, rev, now, ends, dayStart, perDay, open }) {
            const r = must(await admin.rpc('swap_add', { p_sender: from, p_sender_name: fromName, p_taker: to, p_taker_name: toName, p_kind: kind, p_give: give, p_ask: ask,
                p_rev: rev, p_now: iso(now), p_ends: iso(ends), p_day_start: iso(dayStart), p_per_day: perDay, p_open: open }));
            return r?.why ? { why: r.why } : { id: Number(r.id) };
        },
        async swapGet(id) {
            const r = must(await admin.rpc('swap_get', { p_id: id }));
            return r ? { ...r, id: Number(r.id) } : null;
        },
        async swapAccept(id, user, rev, now, day, took) {
            const r = must(await admin.rpc('swap_accept', { p_id: id, p_user: user, p_rev: rev, p_now: iso(now), p_day: day, p_took: took }));
            return r?.why ? { why: r.why } : { heart: r?.heart === true };
        },
        async swapEnd(id, user, how, now) {
            const r = must(await admin.rpc('swap_end', { p_id: id, p_user: user, p_how: how, p_now: iso(now) }));
            return r?.ok ? { ok: true } : { why: r?.why || 'That offer was answered already.' };
        },
        async swapSettle(user, now) {
            return must(await admin.rpc('swap_settle', { p_user: user, p_now: iso(now) }));
        },
        async swapList(user, now, dayStart) {
            const r = must(await admin.rpc('swap_list', { p_user: user, p_now: iso(now), p_day_start: iso(dayStart) }));
            const at = (o) => ({ ...o, id: Number(o.id), at: Number(o.at), ends: Number(o.ends) });
            return { in: (r?.in || []).map(at), out: (r?.out || []).map(at), today: Number(r?.today) || 0 };
        },
        async swapForget(user) {
            return must(await admin.rpc('swap_forget', { p_user: user }));
        },
        // helpers lent to friends (tools/supabase/schema.sql lend_helpers: server/lend.js)
        async lendSet(user, { handle, name, helper, now }) {
            must(await admin.rpc('lend_set', { p_user: user, p_handle: handle, p_name: name, p_helper: helper, p_now: iso(now) }));
        },
        async lendList(since, n) {
            return (must(await admin.rpc('lend_list', { p_since: iso(since), p_n: n })) || [])
                .map((r) => ({ user: r.user, handle: r.handle, name: r.name || '', helper: r.helper, week: r.week || '', wins: Number(r.wins) || 0 }));
        },
        async lendGet(handle, since) {
            const r = must(await admin.rpc('lend_get', { p_handle: handle, p_since: iso(since) }));
            if (!r) return null;
            const cards = {};
            for (const [uid, row] of Object.entries(r.cards || {})) cards[uid] = r.packed ? unpackCard(uid, row) : row;     // (save_cards' rows are packed)
            return { user: r.user, name: r.name || '', helper: r.helper, cards };
        },
        async lendWin(handle, from, fromName, week, most) {
            return must(await admin.rpc('lend_win', { p_handle: handle, p_from: from, p_from_name: fromName, p_week: week, p_most: most })) === true;
        },
        async lendMine(user) {
            const r = must(await admin.rpc('lend_mine', { p_user: user })) || {};
            return { total: Number(r.total) || 0, week: r.week || '', wins: Number(r.wins) || 0, by: Array.isArray(r.by) ? r.by : [], id: r.id ?? null };
        },
        async unlock(user, now) {
            // (only the lock that request took, `now` its start: once it ran out another request may have taken it)
            let q = admin.from('saves').update({ lock_until: null }).eq('user_id', user);
            if (now != null) q = q.eq('lock_until', iso(now + LOCK_MS));
            await q;
        },
    };
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return json(405, { error: 'POST only.' });
    try {
        const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
        const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
        // the sign-in token checked here, with the project's public key (server/auth.js); only when that cannot
        // tell, the sign-in service is asked, as before
        let who = null;
        const local = await checkToken(token).catch(() => null);
        if (local?.bad) return json(401, { error: 'Sign in first.' });
        if (local?.user) who = { user: local.user, verified: !local.user.is_anonymous && !!local.user.email };
        else {
            const { data, error: whoError } = await admin.auth.getUser(token);
            // (401 only when the sign-in is refused; when the check itself could not be made, the page is to try again)
            if (!data?.user) return whoError && !(whoError.status >= 400 && whoError.status < 500) ? json(503, { error: 'The sign-in could not be checked. Try again in a moment.' }) : json(401, { error: 'Sign in first.' });
            who = { user: data.user, verified: !data.user.is_anonymous && !!data.user.email && !!data.user.email_confirmed_at };
        }
        let body;
        try { body = await req.json(); } catch { return json(400, { error: 'Not a move list.' }); }
        const out = await play({
            user: who.user.id, ops: body?.ops ?? [], base: Number.isInteger(body?.base) ? body.base : null, seat: typeof body?.seat === 'string' ? body.seat : null, db: database(admin), now: Date.now(),
            ver: typeof body?.ver === 'string' ? body.ver : null,           // (a page before 0.48.53 says none: an old one, never played: server/play.js otherVersion)
            social: body?.social ?? null,           // (what the player did with the others, counted by the page: checked in server/record.js)
            // (a confirmed email, not a guest: only such players are on leaderboards. In a token, `email` is there only
            // once confirmed: an email being added waits elsewhere until its link is followed)
            verified: who.verified,
            // what others see of the player (leaderboards, otters) is finished after the answer has gone
            defer: (f) => { const p = f(); if (globalThis.EdgeRuntime?.waitUntil) globalThis.EdgeRuntime.waitUntil(p); else return p; },
            seed: () => crypto.getRandomValues(new Uint32Array(1))[0],
        });
        return json(out.status, out.body);
    } catch {
        return json(500, { error: 'The server had a problem. Try again.' });
    }
});
