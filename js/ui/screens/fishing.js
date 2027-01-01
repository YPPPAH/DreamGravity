// The Lake's menus. (Fishing itself is done on the pier, in the world: js/ui/waterfish.js.)
// The fishing shop, at the pier's foot: bait, better rods (opened by fishing level, bought with coins)
// and fish sold, every one of them a card with its price under it. The fish log (the board on the shore):
// every fish there is as a card, a row for each rarity, the ones not caught yet as outlines.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS, CARD_IDS } from '../../data/cards.js';
import { masteryInfo, masteryLevel, FISH_IDS, TREASURE_IDS, rodOf, baitOf, baitOpen, ROD_IDS, perksOf, dayStats, everStats, kgText, fishOf, setKey, setOf, nextBuilt } from '../../game/fishing.js';
import { dateKey, now } from '../platform.js';
import { cardEl, designEl, gearEl } from '../card.js';
import { h, button, icon, pix, num, duration, setText } from '../dom.js';
import { tr, t as say } from '../../lang/index.js';
import { prizeFor, nextDayKey } from '../../game/prizes.js';
import { packImg, packName } from './packs.js';
import { lockTag } from '../locks.js';

const clock = (ms) => { const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
/** A rod's card: what it does to the catch, and its auto rod's pace (the shop's, and the chest's Tools). */
export const rodEl = (id) => { const r = T.fishing.rods[id]; return gearEl({ id, name: r.name, rarity: r.rarity, lines: [`Rare x${r.rare} · zone +${r.zone}%`, `Auto ${clock(r.autoMs)}`] }); };
const RARITIES = ['common', 'basic', 'uncommon', 'rare', 'superior', 'epic', 'heroic', 'treasure'];      // (the last row: the treasures)
const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];

/** The shop's tabs and their addresses: at the Lake's shop (`fishshop`) or the River's mill (`mill`). */
const tabsOf = (base) => ({ bait: base, rods: `${base}/rods`, sell: `${base}/sell` });

/** A card with what can be done with it under it. */
const item = (card, ...under) => h('div', { class: 'shop-item' }, card, h('div', { class: 'shop-under' }, ...under));

/** The fishing shop. */
export function fishShopScreen(ui) {
    const s = ui.store.save;
    const base = ui.route[0] === 'mill' ? 'mill' : 'fishshop';
    const TABS = tabsOf(base);
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'bait';
    const level = masteryInfo(s.fishing.xp).level;
    // (fish are held as counts: save.stacks)
    const fishIds = Object.keys(s.stacks || {}).filter((id) => CARDS[id].kind === 'fish');
    const fishN = fishIds.reduce((a, id) => a + s.stacks[id], 0);
    const seg = (id, label, n) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(TABS[id]) }, label, n != null ? h('span', { class: 'seg-n' }, n) : null);
    // (at the mill, the River's shop: said with the move, so only the River's switch shuts it)
    const buy = (op, text) => { const r = ui.act(base === 'mill' ? { ...op, water: 'river' } : op); if (r) ui.toast(text); };

    const baitCard = (id) => {
        const b = T.fishing.bait[id];
        const held = s.fishing.bait[id] || 0;
        // (a bait never sold, the fish run's: only shown when held)
        if (b.sold === false) {
            return h('div', { data: { bait: id }, class: `shop-cell ${baitOf(s) === id ? 'is-on' : ''}`.trim() }, item(
                gearEl({ id, name: b.name, rarity: b.rarity, lines: baitLines(b), count: `x${num(held)}` }),
                h('span', { class: 'shop-tag shop-tag--soft' }, 'From fishing spots')));
        }
        // (a bait that needs more fishing level: shut, the level named)
        if (!baitOpen(s, id)) {
            return h('div', { data: { bait: id }, class: 'shop-cell is-shut' }, item(
                gearEl({ id, name: b.name, rarity: b.rarity, lines: baitLines(b) }),
                h('span', { class: 'shop-tag shop-tag--shut' }, lockTag('fishing', b.mastery))));
        }
        return h('div', { data: { bait: id }, class: `shop-cell ${baitOf(s) === id ? 'is-on' : ''}`.trim() }, item(
            gearEl({ id, name: b.name, rarity: b.rarity, lines: baitLines(b), count: held ? `x${num(held)}` : '' }),
            button(coins(b.price), () => buy({ type: 'buyBait', bait: id, n: 1 }, `${b.name} +1`), { cls: 'btn--go', disabled: s.coins < b.price }),
            button(['x10', ...coins(b.price * 10)], () => buy({ type: 'buyBait', bait: id, n: 10 }, `${b.name} +10`), { cls: 'btn--go', disabled: s.coins < b.price * 10 })));
    };

    const rodCard = (id) => {
        const r = T.fishing.rods[id];
        const owned = ROD_IDS.indexOf(id) <= ROD_IDS.indexOf(rodOf(s).id);
        const using = rodOf(s).id === id;
        const shut = level < r.mastery;
        // (a rod of the mill's workshop: built there, not sold; once made into the next one, Built)
        if (r.built && !using) {
            return h('div', { data: { rod: id }, class: `shop-cell ${owned ? '' : 'is-shut'}`.trim() }, item(
                gearEl({ id, name: r.name, rarity: r.rarity, lines: [`Rare x${r.rare} · zone +${r.zone}%`, `Fishing spot x${r.runWide}`] }),
                owned ? h('span', { class: 'shop-tag shop-tag--soft', title: `Made into the ${T.fishing.rods[nextBuilt(id)]?.name}` }, say('Built', null, 'rod'))
                    : base === 'mill' ? button('Workshop', () => ui.pointAt('workshop'), { cls: 'btn--go' }) : h('span', { class: 'shop-tag shop-tag--shut' }, 'Built at the mill')));
        }
        return h('div', { data: { rod: id }, class: `shop-cell ${using ? 'is-on' : ''} ${shut && !owned ? 'is-shut' : ''}`.trim() }, item(
            rodEl(id),
            using ? h('span', { class: 'shop-tag' }, 'In use') : owned ? h('span', { class: 'shop-tag shop-tag--soft' }, 'Owned')
                : shut ? h('span', { class: 'shop-tag shop-tag--shut' }, lockTag('fishing', r.mastery))
                    : button(coins(r.price), () => buy({ type: 'buyRod', rod: id }, `${r.name}!`), { cls: 'btn--go', disabled: s.coins < r.price })));
    };

    // fish held: one card a kind with how many, the dearest first
    const stacks = new Map(fishIds.map((id) => [id, s.stacks[id]]));
    const sellCard = ([id, n]) => h('div', { data: { fish: id }, class: 'shop-cell' }, item(
        cardEl({ id, n: 0, q: {}, xp: 0 }, { badge: `x${num(n)}` }),
        button(['Sell', ...coins(CARDS[id].price * n)], () => sell(id), { cls: 'btn--go' })));
    async function sell(id = null) {
        await ui.ask({ type: 'sellFish', ...(id ? { id } : {}) });
    }
    const worth = fishIds.reduce((a, id) => a + CARDS[id].price * s.stacks[id], 0);

    return {
        el: h('section', { class: 'screen fishshop' },
            h('div', { class: 'seg' }, seg('bait', 'Bait'), seg('rods', 'Rods'), seg('sell', 'Sell fish', fishN ? num(fishN) : null),
            ),
            tab === 'bait' ? h('div', { class: 'grid shop-grid' }, Object.keys(T.fishing.bait).filter((id) => T.fishing.bait[id].sold !== false || s.fishing.bait[id] > 0).map(baitCard))
                : tab === 'rods' ? h('div', { class: 'grid shop-grid' }, ROD_IDS.map(rodCard))
                    : stacks.size ? [
                        stacks.size > 1 ? h('div', { class: 'row row--center' }, button(['Sell all', ...coins(worth)], () => sell(), { cls: 'btn--go btn--big shop-sellall' })) : null,
                        h('div', { class: 'grid shop-grid' }, [...stacks].sort((a, b) => CARDS[b[0]].price - CARDS[a[0]].price).map(sellCard)),
                    ] : h('p', { class: 'plain' }, base === 'mill' ? 'No fish yet: cast from the bank.' : 'No fish yet: catch some at the end of the pier.')),
    };
}

/** The fish log: every fish as a card, a row for each rarity; one not caught yet is its outline. */
export function fishLogScreen(ui) {
    const s = ui.store.save;
    // (the River's own log is the `riverlog` board: its fish, its sets, its treasures)
    const water = ui.route[0] === 'riverlog' ? 'river' : 'lake';
    const all = fishOf(water);
    const treasures = water === 'lake' ? TREASURE_IDS : CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && CARDS[id].source === 'river');
    const caught = all.filter((id) => s.index[id]).length;
    return {
        el: h('section', { class: 'screen fishlog' },
            h('h2', { class: 'head' }, `${water === 'river' ? 'River fish log' : 'Fish log'} ${caught}/${all.length}`),
            RARITIES.filter((r) => r !== 'treasure' || treasures.length).map((r) => {
                const ids = (r === 'treasure' ? treasures : all).filter((id) => CARDS[id].rarity === r);
                // what catching every one of them gives (each water its own: setOf), ticked once given
                const set = setOf(water, r);
                const done = s.fishing.sets.includes(setKey(water, r));
                return h('div', { class: 'fish-row', data: { rarity: r } },
                    h('div', { class: 'fish-row-head' },
                        h('span', { class: 'odds-tag fish-row-tag', style: { '--c': RARITY[r].colors.tag } }, RARITY[r].name, ` ${ids.filter((id) => s.index[id]).length}/${ids.length}`),
                        set ? h('span', { class: `fish-set ${done ? 'is-done' : ''}`.trim(), title: done ? 'Given: every one was caught' : 'For catching every one' },
                            ...Object.entries(set.packs || {}).map(([p, n]) => h('span', null, packImg(p, 'fish-set-pack'), n > 1 ? `x${n}` : '')),
                            set.coins ? h('span', null, icon('coin', 'Coins'), ` ${num(set.coins)}`) : null,
                            done ? h('b', { class: 'fish-set-tick' }, '✓') : null) : null),
                    h('div', { class: 'fish-cards' }, ids.map((id) => {
                        const n = s.index[id]?.n || 0;
                        // how many caught, and the heaviest of them (a fish's own weight is only kept so)
                        const g = s.index[id]?.g;
                        const el = designEl(CARDS[id], { found: !!n, note: n ? `x${num(n)}${g ? ` · ${kgText(g)}` : ''}` : '' });
                        if (g) el.title = tr(`Your heaviest: ${kgText(g)}`);
                        el.dataset.fish = id;
                        el.classList.add('fish-entry');
                        if (!n) el.classList.add('is-unknown');
                        return el;
                    })));
            })),
    };
}

/**
 * The fishing level (the bucket of rods and bait by the fish log): its level and how far to the next,
 * what it gives now, and the next rod it opens at the shop.
 */
export function fishMasteryScreen(ui) {
    const s = ui.store.save;
    const m = masteryInfo(s.fishing.xp);
    const p = perksOf(m.level);
    const tab = ui.route[1] === 'all' ? 'all' : 'now';
    const levels = rewardLevels();
    const next = levels.find((lv) => lv > m.level);
    const pct = (x) => `${Math.round(x)}%`;
    // where the player stands on the timeline; the tab opens scrolled to it (not when it is only drawn anew)
    const you = h('div', { class: 'mr-you' }, h('span', { class: 'mr-dot' }), h('span', { class: 'mr-you-tag' }, icon('fxp', ''), ` You: Level ${num(m.level)}`));
    if (tab === 'all') {
        if (!allLive) requestAnimationFrame(() => you.isConnected && you.scrollIntoView({ block: 'center' }));
        allLive++;
    }
    const seg = (id, label) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(id === 'all' ? 'tackle/all' : 'tackle') }, label);
    return {
        el: h('section', { class: 'screen fishmastery' },
            h('div', { class: 'seg' }, seg('now', 'Level'), seg('all', 'All rewards')),
            tab === 'all'
                // every level that brings something, down a timeline: green up to the player, who is marked on it
                ? h('div', { class: 'mr-line' }, levels.flatMap((lv, i) => [
                    m.level >= (levels[i - 1] || 0) && m.level < lv ? you : null,
                    masteryRow(lv, m.level)]), m.level >= levels[levels.length - 1] ? you : null)
                : [
                    h('div', { class: 'panel mastery-top' },
                        h('span', { class: 'mastery-lv' }, h('small', null, 'Level'), h('b', null, num(m.level))),
                        h('div', { class: 'mastery-bar' }, h('div', { class: 'xp-bar' }, h('div', { class: 'xp-fill', style: { width: m.max ? '100%' : pct(m.into * 100 / m.need) } })),
                            h('span', { class: 'mastery-n' }, m.max ? 'Max' : `${num(m.into)} / ${num(m.need)}`))),
                    // what it gives now, as two big numbers
                    h('div', { class: 'mastery-perks' },
                        h('div', { class: 'mastery-perk' }, h('b', null, `x${p.rare.toFixed(2)}`), h('span', null, 'Rare fish')),
                        h('div', { class: 'mastery-perk' }, h('b', null, `+${p.zone.toFixed(1)}%`), h('span', null, 'Green zone'))),
                    // the next level that brings something: all of it
                    next ? h('div', { class: 'mastery-next' }, masteryRow(next, m.level, 'Next')) : null,
                ]),
        unmount() { if (tab === 'all') allLive--; },
    };
}
let allLive = 0;               // (timeline screens on the page: one drawn anew while another shows does not scroll)

/** The mastery levels that bring something: a reward (T.fishing.track), or a rod or bait sold from then on. */
function rewardLevels() {
    const F = T.fishing;
    return [...new Set([...Object.keys(F.track).map(Number), ...Object.values(F.rods).map((r) => r.mastery), ...Object.values(F.bait).map((b) => b.mastery || 1)])]
        .filter((lv) => lv > 1).sort((a, b) => a - b);
}

/** What a mastery level brings, as cards: its packs, cards and coins, then the rods and bait it opens at the shop. */
function masteryThings(lv) {
    const F = T.fishing;
    const r = F.track[lv] || {};
    const out = [];
    for (const [p, n] of Object.entries(r.packs || {})) {
        out.push(h('div', { class: 'mr-pack', title: packName(p) }, packImg(p), n > 1 ? h('span', { class: 'held-n' }, `x${n}`) : null, h('span', { class: 'held-name' }, packName(p))));
    }
    for (const [id, n] of Object.entries(r.cards || {})) out.push(designEl(CARDS[id], { note: n > 1 ? `x${n}` : '' }));
    for (const [id, rod] of Object.entries(F.rods)) if (rod.mastery === lv) out.push(gearEl({ id, name: rod.name, rarity: rod.rarity, lines: ['Rod', `Rare fish x${rod.rare}`] }));
    for (const [id, b] of Object.entries(F.bait)) if ((b.mastery || 1) === lv) out.push(gearEl({ id, name: b.name, rarity: b.rarity, lines: baitLines(b) }));
    return out;
}

/** A level's row: its tag, its coins (beside it) and a tick once reached, over the cards it brings (a level of coins only is one line). */
function masteryRow(lv, level, label = '') {
    const got = lv <= level;
    const coins = T.fishing.track[lv]?.coins;
    const things = masteryThings(lv);
    return h('div', { class: `fish-row mr-row ${got ? 'is-got' : ''} ${things.length ? '' : 'is-coins'}`.trim(), data: { level: lv } },
        h('span', { class: 'mr-dot' }),
        h('div', { class: 'mr-body' },
        h('div', { class: 'fish-row-head' },
            h('span', { class: 'odds-tag fish-row-tag mr-tag' }, label ? `${label}: Level ${lv}` : `Level ${lv}`),
            coins ? h('span', { class: 'fish-set mr-coins' }, icon('coin', 'Coins'), ` ${num(coins)}`) : null,
            got ? h('b', { class: 'fish-set-tick' }, '✓') : null),
        things.length ? h('div', { class: 'fish-cards' }, things) : null));
}

// ---------------------------------------------------------------- the fishing leaderboard
// Asked of the server (`boardLook`) when opened and every little while it stays open; the last answer is
// kept, so the menu is drawn at once the next time. Only players with a confirmed email are on it. Today (prizes)
// or All time (no prizes: the heaviest fish ever, the fish got in all, the fishing XP in all).
const BOARD_TABS = { best: 'Best catch', most: 'Most fish', mastery: 'Level' };
const BOARD_MS = 30000;
let board = { at: 0, data: null, asking: false, failed: false };

async function askBoard(ui) {
    if (board.asking) return;
    board.asking = true;
    try {
        const [r] = await ui.store.look([{ type: 'boardLook' }]);
        board = { at: Date.now(), data: r?.result || board.data, asking: false, failed: !r?.result };
    } catch {
        board = { ...board, asking: false, failed: true, at: Date.now() };
    }
    if (ui.route[0] === 'fishboard') ui.refresh();
}

/** What a bait's card says: what it is, its rarer fish, and bigger fish when it weighs more. */
const baitLines = (b) => ['Bait', b.rare > 1 ? `Rare fish x${b.rare}` : null, b.big ? 'Bigger fish' : null].filter(Boolean);

/**
 * What a row of a tab shows on its right: the heaviest fish (its picture, its rarity, what it weighed),
 * how many fish, or the fishing XP in all.
 */
function boardValue(tab, r, when = 'day') {
    if (tab === 'best') {
        const card = CARDS[r.bestFish];
        return card ? h('span', { class: 'fb-val' }, pix(`assets/art/${r.bestFish}.png`, card.name, 'fb-fish'),
            h('span', { class: 'odds-tag', style: { '--c': RARITY[card.rarity].colors.tag } }, RARITY[card.rarity].name),
            h('span', { class: 'fb-kg', title: `The heaviest fish caught ${when === 'ever' ? 'ever' : 'today'}: a ${card.name}` }, kgText(Math.max(0, r.best)))) : h('span', { class: 'fb-val' }, '-');
    }
    if (tab === 'most') return h('span', { class: 'fb-val fb-num' }, num(r.fish));
    return h('span', { class: 'fb-val fb-num', title: when === 'ever' ? 'Fishing XP in all' : 'Fishing XP got today' }, icon('fxp', 'Fishing XP'), ` ${num(r.xp)} XP`);
}

/** A leaderboard row's name (every board's: css/boards.css), with a tag on the player's own. */
// (a player's name as they wrote it; the player's own row, named 'You' by the page, in the player's language)
export const boardName = (r) => h('span', { class: 'fb-name' }, h('span', { class: 'fb-nm', translate: 'no' }, r.me && r.name === 'You' ? tr('You') : r.name), r.me ? h('b', { class: 'fb-me' }, 'You') : null);

/** "new in 5 h 12 min": the time to the next prize and a new board (midnight UTC), kept up to date while it is on screen. */
export function prizeClock() {
    const el = h('span', { class: 'fb-daily', title: 'At midnight UTC the first of the day get the prize, and everyone starts again from 0' });
    const show = () => {
        const t = now();
        const next = Math.floor(t / 86400000) * 86400000 + 86400000;
        setText(el, `today · new in ${duration(next - t + 59999)}`);        // (minutes rounded up: never "in 0 min")
    };
    show();
    const timer = setInterval(() => { if (!el.isConnected) { clearInterval(timer); return; } show(); }, 15000);
    return el;
}

export function fishBoardScreen(ui) {
    const s = ui.store.save;
    const tab = BOARD_TABS[ui.route[1]] ? ui.route[1] : 'best';
    const when = ui.route[2] === 'ever' ? 'ever' : 'day';
    if (!board.asking && Date.now() - board.at > BOARD_MS) setTimeout(() => askBoard(ui), 0);
    const all = board.data;
    const d = when === 'ever' ? all?.ever : all;           // (`ever`: none from a server of before 0.47.9)
    // (k: the row's place; rows even share one)
    const row = (r, k) => h('div', { class: `fb-row ${k <= 3 ? `fb-${k}` : ''} ${r.me ? 'is-me' : ''}`.trim() },
        h('span', { class: 'fb-k' }, `${k}`), boardName(r), boardValue(tab, r, when));
    // (where the player stands: their row when on it; else why not)
    const mineAt = d?.mine?.[tab];
    const mine = when === 'ever' ? everStats(s) : dayStats(s, dateKey());
    const me = !d ? null : !all.verified
        ? h('div', { class: 'fb-you fb-guest' }, h('span', null, 'Guests are not on it'), button('Add an email', () => ui.go('settings'), { cls: 'btn--go' }))
        : mineAt ? (!d[tab].some((r) => r.me) ? h('div', { class: 'fb-you' }, row({ name: 'You', me: true, ...mine }, mineAt)) : null)
            : h('div', { class: 'fb-you' }, h('span', null, when === 'ever' ? 'Catch a fish to be on it' : 'Catch a fish today to be on it'));
    const go = (t, w) => ui.go(`fishboard/${t}${w === 'ever' ? '/ever' : ''}`);
    const seg = (id) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => go(id, when) }, BOARD_TABS[id]);
    const whenB = (id, label) => h('button', { type: 'button', class: `seg-b ${when === id ? 'is-on' : ''}`, onClick: () => go(tab, id) }, label);
    return {
        el: h('section', { class: 'screen fishboard' },
            h('div', { class: 'seg fb-when' }, whenB('day', 'Today'), whenB('ever', 'All time')),
            h('div', { class: 'seg' }, Object.keys(BOARD_TABS).map(seg)),
            // the day's prizes, as a picture: #1, #2, #3 -> their pack (as the casino's board); all time has none
            when === 'day'
                ? h('div', { class: 'fb-prize cb-prize', title: `The first three when the day changes (midnight UTC): this, by letter (rows even share a place). Fewer than ${T.prizes.quiet} on the tab: a smaller pack` },
                    ...T.fishing.board.prizes.map((b, i) => prizeFor('daily', `fishing.${tab}`, nextDayKey(now()), i + 1, null, b)).map((p, i) => h('span', { class: 'fb-thing' }, h('span', { class: `fb-cup cb-${i + 1}` }, `#${i + 1}`),
                        ...Object.entries(p.packs || {}).map(([id, n]) => [packImg(id, 'fb-pack'), n > 1 ? `x${n}` : '']),
                        p.coins ? [icon('coin', 'Coins'), ` ${num(p.coins)}`] : null)),
                    prizeClock())
                : h('div', { class: 'fb-prize' }, h('span', { class: 'fb-daily' }, 'All time · no prizes')),
            !all ? h('p', { class: 'plain fb-wait' }, board.failed ? 'The leaderboard cannot be read now.' : 'Loading...')
                : !d ? h('p', { class: 'plain fb-wait' }, 'All time is not there yet.')
                    : d[tab].length ? h('div', { class: 'fb-list' }, d[tab].map((r, i) => row(r, r.k ?? i + 1)))
                        : h('p', { class: 'plain fb-wait' }, when === 'ever' ? 'Nobody yet.' : 'Nobody yet today.'),
            me),
        onSync() {},                       // (what it shows comes from its own question, not the save)
    };
}
