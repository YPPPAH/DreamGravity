// What stats_read (tools/supabase/schema.sql) gives the owner's stats page, worked out from the stand-in
// database's stored value, for the tests and local play. The same keys, the same orders.
const DAY = 86400000;
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const by = (...keys) => (a, b) => { for (const k of keys) { const [x, y] = [k(a), k(b)]; if (x < y) return -1; if (x > y) return 1; } return 0; };
const group = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m]; };
const avg = (list) => (list.length ? Math.round(sum(list) / list.length) : null);

/** A day of the mine in short, as mine_days keeps it: [broken ('cell,cell'), hits, players, things]. */
export function mineDayOf(m) {
    const cells = Object.entries(m?.cells || {});
    return [cells.filter(([, c]) => c.hits >= c.hp).map(([cell]) => cell).join(','), cells.reduce((a, [, c]) => a + c.hits, 0),
        new Set(Object.keys(m?.by || {}).map((k) => k.split('/')[1])).size, Object.keys(m?.things || {}).length];
}

export function statsOf(db, days, now, skip) {
    const d1 = dayOf(now);
    const d0 = days > 0 ? dayOf(now - (days - 1) * DAY) : '2000-01-01';
    const was = days > 0 ? dayOf(Date.parse(d0) - days * DAY) : d0;
    const t0 = Date.parse(d0), tw = Date.parse(was);
    const st = { days: {}, users: {}, cards: {}, stages: {}, ...(db.stats || {}) };
    const design = (count) => count.split('__')[0];
    const uidsOf = (user) => { const data = db.saves[user].data; return Object.keys('cards' in data ? data.cards : db.saveCards?.[user] || {}); };
    const ids = Object.keys(db.saves).sort();

    const held = {};
    for (const user of ids) for (const uid of uidsOf(user)) {
        const count = uid.split('#')[0], id = design(count);
        if (skip.has(id)) continue;
        const h = (held[id] ||= { n: 0, users: new Set(), gold: 0, rainbow: 0 });
        h.n++; h.users.add(user);
        if (count.endsWith('__gold')) h.gold++;
        if (count.endsWith('__rainbow')) h.rainbow++;
    }
    const made = db.cards.filter((c) => c.at && !skip.has(design(c.card)));          // (a local game from before 2026-12-12 has cards without their time)
    const userRows = Object.entries(st.users).flatMap(([day, users]) => Object.entries(users).flatMap(([user, o]) => Object.entries(o).map(([k, v]) => ({ day, user, k, v }))));
    const odd = group(userRows.filter((r) => ['opened', 'refused', 'max.coins'].includes(r.k) && r.day > dayOf(now - 7 * DAY)), (r) => r.k).sort(by((g) => g[0]))
        .flatMap(([, rows]) => rows.sort(by((r) => -r.v, (r) => r.day, (r) => r.user)).slice(0, 5)
            .map((r) => [r.k, r.day, r.user, r.v, avg(userRows.filter((o) => o.k === r.k && o.user === r.user && o.day < r.day).map((o) => o.v))]));
    const sums = {};
    for (const [day, o] of Object.entries(st.days)) if (day >= d0 && day <= d1) for (const [k, v] of Object.entries(o)) sums[k] = k.startsWith('max.') ? Math.max(sums[k] || 0, v) : (sums[k] || 0) + v;
    const fights = {};
    for (const [day, o] of Object.entries(st.cards)) if (day >= d0 && day <= d1) for (const [k, c] of Object.entries(o)) {
        const f = (fights[k] ||= {});
        for (const [x, v] of Object.entries(c)) f[x] = (f[x] || 0) + v;
    }

    const price = (l) => (l.auction ? l.bid : l.price);
    const gone = db.trade.filter((l) => l.state === 'sold' || l.state === 'won');
    const sold = gone.filter((l) => l.soldAt >= t0);
    const lately = [...sold].sort(by((l) => -l.soldAt, (l) => -l.id));
    const waits = sold.map((l) => l.soldAt - l.listed).sort((a, b) => a - b);
    const mid = (waits.length - 1) / 2;
    const orders = db.orders.filter((o) => o.state === 'open' && o.left > 0);
    const buys = orders.filter((o) => o.side === 'buy');
    const swaps = db.swaps || [];               // (the post box's offers: server/memory-db.js swapAdd)
    const traders = {};
    for (const l of sold) {
        (traders[l.seller] ||= [0, 0])[0] += price(l);
        if (l.buyer) (traders[l.buyer] ||= [0, 0])[1] += price(l);
    }
    const top = [...gone].sort(by((l) => -price(l), (l) => l.id))[0];
    const most = userRows.filter((r) => r.k === 'opened').sort(by((r) => -r.v, (r) => r.day))[0];
    return {
        now, days, today: d1, live: Object.keys(st.days).sort()[0] || null,
        players: ids.map((user) => {
            const s = db.saves[user].data;
            const heavy = Object.entries(s.index || {}).filter(([, x]) => x.g != null).sort(by(([, x]) => -x.g, ([id]) => id))[0];
            return { user, seed: s.seed, profile: s.profile ?? null, created: s.createdAt, coins: s.coins, xp: s.player?.xp ?? null, cleared: s.progress?.cleared ?? null, fish: s.fishing?.xp ?? null, mine: s.mining?.xp ?? null, mineCells: s.mining?.cells ?? null, mineWork: s.mining ? (({ got, found, orders, at, ...w }) => w)(s.mining) : null,
                today: s.fishing?.today ?? null, counters: s.counters, stacks: s.stacks ?? null, squad: s.squad, hat: s.hat ?? null, closet: s.closet ?? null, index: Object.fromEntries(Object.entries(s.index || {}).map(([id, x]) => [id, x.n])),
                heavy: heavy ? [heavy[0], heavy[1].g] : null, cards: uidsOf(user).length, seen: Math.max(db.seen[user] || 0, db.saves[user].at || 0) || null };
        }),
        bags: ids.flatMap((user) => { const data = db.saves[user].data, cards = 'cards' in data ? data.cards : db.saveCards?.[user] || {};
            return Object.entries(cards).filter(([uid]) => !skip.has(design(uid.split('#')[0]))).map(([uid, card]) => [user, uid, card]); }),
        held: Object.entries(held).sort(by(([id]) => id)).map(([id, h]) => [id, h.n, h.users.size, h.gold, h.rainbow]),
        made: group(made, (c) => dayOf(c.at)).sort(by((g) => g[0])).map(([day, l]) => [day, l.length]),
        madeOf: Object.fromEntries(group(made.filter((c) => c.at >= t0), (c) => design(c.card)).map(([id, l]) => [id, l.length])),
        daily: Object.entries(st.days).sort(by((x) => x[0])).map(([day, o]) => {
            const all = (f) => sum(Object.entries(o).filter(([k]) => (typeof f === 'string' ? k === f : f.test(k))).map(([, v]) => v));
            return [day, all(/^coin\+\./), all(/^coin-\./), all(/^gone\./), all('move.n'), all('move.slow'), all('error'), all('refused'), all(/^pack-\./), all(/^in\./), all(/^out\./)];
        }),
        hours: Object.entries(st.hours || {}).map(([h, o]) => [Number(h), o]).filter(([h]) => h >= now - 48 * 3600000).sort(by((x) => x[0]))
            .map(([h, o]) => [h, ...['coin+', 'coin-', 'gone', 'move.n', 'move.slow', 'error', 'refused', 'pack-', 'in', 'out'].map((k) => o[k] || 0)]),
        hourPlayers: Object.entries(st.hourUsers || {}).map(([h, u]) => [Number(h), Object.keys(u).length]).filter(([h]) => h >= now - 48 * 3600000).sort(by((x) => x[0])),
        hourMade: group(made.filter((c) => c.at >= now - 48 * 3600000), (c) => Math.floor(c.at / 3600000) * 3600000).sort(by((g) => g[0])).map(([h, l]) => [h, l.length]),
        sums, todaySums: Object.fromEntries(Object.entries(st.days[d1] || {}).filter(([k]) => /^(move|max)\./.test(k))),
        played: Object.entries(st.users).sort(by((x) => x[0])).map(([day, users]) => [day, Object.keys(users).length]),
        did: group(userRows.filter((r) => r.day >= was && r.day <= d1 && !r.k.startsWith('max.')), (r) => r.k).sort(by((g) => g[0])).map(([k, l]) => {
            const in_ = l.filter((r) => r.day >= d0);
            return [k, in_.length, new Set(in_.map((r) => r.user)).size, sum(in_.map((r) => r.v)), l.length - in_.length];
        }),
        odd, mostPacks: most ? [most.day, most.user, most.v] : null,
        fights: Object.entries(fights).map(([k, c]) => [...k.split('.'), ...['n', 'w', 'en', 'ew', 'ex', 'dn', 'dmg', 'team', 'taken', 'heal', 'alive'].map((x) => c[x] || 0)]).sort(by((f) => f[0], (f) => f[1])),
        stages: Object.keys(st.stages).sort().flatMap((user) => Object.entries(st.stages[user]).map(([stage, t]) => [user, Number(stage), t.tries, t.wonAt])),
        up: db.trade.filter((l) => l.state === 'open' && l.ends > now).sort((a, b) => b.id - a.id).slice(0, 300)
            .map((l) => ({ seller: l.seller, card: l.card, price: l.price, auction: l.auction, bid: l.bid, bids: l.bids, ends: l.ends })),
        sold: lately.slice(0, 400).map((l) => ({ seller: l.seller, buyer: l.buyer ?? null, card: l.card, price: price(l), auction: l.auction, bids: l.bids, at: l.soldAt })),
        bz: group(db.sales.filter((x) => x.listing == null && x.at >= t0), (x) => `${x.item} ${Math.floor(x.at / 60000)}`)
            .map(([, l]) => [l[0].item, l.length, sum(l.map((x) => x.price)), Math.max(...l.map((x) => x.at))]).sort(by((x) => -x[3], (x) => x[0])).slice(0, 60),
        traded: group(db.sales, (x) => dayOf(x.at)).sort(by((g) => g[0])).map(([day, l]) => [day, sum(l.filter((x) => x.listing != null).map((x) => x.price)), sum(l.filter((x) => x.listing == null).map((x) => x.price))]),
        hourTraded: group(db.sales.filter((x) => x.at >= now - 48 * 3600000), (x) => Math.floor(x.at / 3600000) * 3600000).sort(by((g) => g[0]))
            .map(([h, l]) => [h, sum(l.filter((x) => x.listing != null).map((x) => x.price)), sum(l.filter((x) => x.listing == null).map((x) => x.price))]),
        items: group(db.sales.filter((x) => x.at >= tw), (x) => x.item).map(([item, l]) => [item, l.filter((x) => x.at >= t0).length, avg(l.filter((x) => x.at >= t0).map((x) => x.price)), avg(l.filter((x) => x.at < t0).map((x) => x.price))])
            .filter((x) => x[1] > 0).sort(by((x) => -x[1], (x) => x[0])),
        shelf: { put: db.trade.filter((l) => l.listed >= t0).length, sold: sold.length, back: db.trade.filter((l) => ['back', 'cancelled'].includes(l.state) && l.listed >= t0).length,
            half: waits.length ? Math.floor((waits[Math.floor(mid)] + waits[Math.ceil(mid)]) / 2) : null },
        traders: Object.entries(traders).map(([u, [a, b]]) => [u, a, b]).sort(by((x) => -(x[1] + x[2]), (x) => x[0])),
        topSale: top ? { seller: top.seller, buyer: top.buyer ?? null, card: top.card, price: price(top), at: top.soldAt } : null,
        book: group(orders, (o) => o.item).map(([item, l]) => {
            const side = (k) => l.filter((o) => o.side === k);
            return [item, side('sell').length ? Math.min(...side('sell').map((o) => o.price)) : null, sum(side('sell').map((o) => o.left)), side('buy').length ? Math.max(...side('buy').map((o) => o.price)) : null, sum(side('buy').map((o) => o.left))];
        }).sort(by((x) => -(x[2] + x[4]), (x) => x[0])),
        waiting: [sum(buys.map((o) => o.price * o.left)), new Set(buys.map((o) => o.user)).size],
        casino: Object.entries(db.casino).sort(by((x) => x[0])).map(([user, r]) => ({ user, day: r.date, bet: r.day?.bet ?? null, net: r.day?.net ?? null, allBet: r.ever?.bet || 0, allNet: r.ever?.net || 0, win: r.ever?.win || 0, game: r.ever?.game ?? null })),
        finds: [...db.finds].sort(by((f) => -f.at, (f) => -(f.id || 0))).slice(0, 200).map((f) => [f.user, f.card, f.n, f.at]),
        mine: [...Object.entries(db.mine || {}).map(([day, m]) => [day, ...mineDayOf(m)]),
            ...Object.entries(db.mineDays || {}).filter(([day]) => !db.mine?.[day]).map(([day, d]) => [day, ...d])]
            .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0)).slice(0, 60),
        // trades between players (the post box, live trades too), by when they were sent
        swaps: swaps.filter((o) => o.state === 'done' && o.at >= t0).sort(by((o) => -o.at, (o) => -o.id)).slice(0, 400)
            .map((o) => ({ from: o.from, to: o.to, kind: o.kind, give: o.give, took: o.took || {}, heart: !!o.heart, at: o.at })),
        swapEnds: Object.fromEntries(group(swaps.filter((o) => o.at >= t0), (o) => o.state).map(([k, l]) => [k, l.length])),
        swapDays: group(swaps.filter((o) => o.state === 'done'), (o) => dayOf(o.at)).sort(by((g) => g[0])).map(([d, l]) => [d, ...kinds(l)]),
        swapHours: group(swaps.filter((o) => o.state === 'done' && o.at >= now - 48 * 3600000), (o) => Math.floor(o.at / 3600000) * 3600000).sort(by((g) => g[0])).map(([h, l]) => [h, ...kinds(l)]),
        // what players did with each other, by the day: [day, { key: n }]
        social: Object.entries(st.days).sort(by((x) => x[0])).map(([day, o]) => [day, Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith('social.')))])
            .filter(([, o]) => Object.keys(o).length),
    };
}
/** Swaps and gifts of a list of offers: [swaps, gifts]. */
const kinds = (l) => [l.filter((o) => o.kind === 'swap').length, l.filter((o) => o.kind === 'gift').length];
