// The Lake. The fishing spot (the rod at the pier's end): fishing mastery, Cast, and the rod that fishes
// by itself. A cast opens the needle game in a sheet of its own (it lives through the menu being drawn
// again): the float waits for a bite, then a needle swings along a bar and each tap must stop it in the
// green zone, three times; what was hooked is landed or gets away. The fish log (the board on the shore):
// every fish there is, how many were caught, and the mastery track. (The rules: js/game/fishing.js.)
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { masteryInfo, perksOf, needleOf, FISH_IDS, fishOdds, poolOdds, trackBetween } from '../../game/fishing.js';
import { h, button, icon, pix, num, fill } from '../dom.js';
import { cardEl } from '../card.js';
import { packImg, packName } from './packs.js';

const pct = (x) => `${Math.round(x)}%`;

/** Mastery: its level over a bar, and what it gives now. */
function masteryLine(save) {
    const m = masteryInfo(save.fishing.xp);
    const p = perksOf(m.level);
    return h('div', { class: 'fish-mastery' },
        h('div', { class: 'xpline' },
            h('span', { class: 'xpline-lv' }, `Mastery ${m.level}`),
            h('div', { class: 'xp-bar' }, h('div', { class: 'xp-fill', style: { width: m.max ? '100%' : pct(m.into * 100 / m.need) } })),
            h('span', { class: 'xpline-n' }, m.max ? 'Max' : `${num(m.into)}/${num(m.need)}`)),
        h('p', { class: 'fish-perks' }, `Rare fish x${p.rare.toFixed(2)} · zone +${p.zone.toFixed(1)}%`));
}

/** What a track step gives, in pictures. */
const rewardEl = (r) => h('span', { class: 'fish-reward' },
    Object.entries(r.packs || {}).map(([id, n]) => h('span', { title: packName(id) }, packImg(id, 'fish-reward-pack'), n > 1 ? `x${n}` : '')),
    Object.entries(r.items || {}).map(([id, n]) => h('span', { title: T.items[id].name }, icon(id, T.items[id].name), `x${n}`)),
    r.coins ? h('span', null, icon('coin', 'Coins'), num(r.coins)) : null);

/** The needle game and what comes of it, in a sheet: Cast again from there. */
export function openCast(ui) {
    const body = h('div', { class: 'cast' });
    let stopped = false;
    let raf = 0;
    let biteTimer = 0;
    let keysOff = () => {};
    const close = ui.modal(body, { cls: 'sheet--wide cast-sheet', onClose: () => { stopped = true; cancelAnimationFrame(raf); clearTimeout(biteTimer); keysOff(); } });

    const water = (cls, ...kids) => h('div', { class: `cast-water ${cls}`.trim() }, h('span', { class: 'cast-line' }), h('span', { class: 'cast-float' }), ...kids);

    async function cast() {
        if (stopped) return;
        fill(body, h('h2', { class: 'head' }, 'Casting...'), water('is-cast'));
        const r = await ui.ask({ type: 'fishCast' });
        if (stopped) return;
        if (!r) { result(null); return; }
        // the float bobs a while; then a bite
        fill(body, h('h2', { class: 'head' }, 'Wait for a bite...'), water('is-waiting'), h('p', { class: 'plain soft' }, 'Get ready to tap.'));
        biteTimer = setTimeout(() => needle(r.rarity), 1600 + Math.random() * 2400);
    }

    /** The needle swings; a tap stops it: in the zone, a hit, and the zone moves; out of it, the fish is gone. */
    function needle(rarity) {
        if (stopped) return;
        const level = masteryInfo(ui.store.save.fishing.xp).level;
        const { zonePct, sweepMs, hits: need } = needleOf(rarity, level);
        let hits = 0;
        let zoneAt = 0;
        const zone = h('span', { class: 'needle-zone' });
        const hand = h('span', { class: 'needle-hand' });
        const pips = h('span', { class: 'needle-pips' });
        const bar = h('div', { class: 'needle-bar', data: { rarity } }, zone, hand);
        const place = () => {
            zoneAt = 5 + Math.random() * (90 - zonePct);
            zone.style.left = `${zoneAt}%`;
            zone.style.width = `${zonePct}%`;
            fill(pips, Array.from({ length: need }, (_, i) => h('i', { class: i < hits ? 'is-on' : '' })));
        };
        const t0 = performance.now();
        const at = () => { const t = ((performance.now() - t0) / sweepMs) % 2; return (t < 1 ? t : 2 - t) * 100; };
        const frame = () => { if (stopped) return; hand.style.left = `${at()}%`; raf = requestAnimationFrame(frame); };
        let done = false;
        const tap = () => {
            if (done) return;
            const x = at();
            if (x >= zoneAt && x <= zoneAt + zonePct) {
                hits++;
                bar.classList.remove('is-hit');
                void bar.offsetWidth;
                bar.classList.add('is-hit');
                if (hits < need) { place(); return; }
            } else bar.classList.add('is-miss');
            done = true;
            cancelAnimationFrame(raf);
            fill(pips, Array.from({ length: need }, (_, i) => h('i', { class: i < hits ? 'is-on' : 'is-off' })));
            setTimeout(() => reel(hits), 450);
        };
        const tapBtn = button('Tap!', tap, { cls: 'btn--go btn--big needle-tap' });
        bar.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
        const keys = (e) => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); tap(); } };
        document.addEventListener('keydown', keys);
        keysOff = () => document.removeEventListener('keydown', keys);
        fill(body, h('h2', { class: 'head cast-bite' }, 'A bite!'), water('is-bite'),
            h('div', { class: 'needle' }, bar, pips), h('div', { class: 'row row--center' }, tapBtn));
        place();
        raf = requestAnimationFrame(frame);
        tapBtn.focus();
    }

    async function reel(hits) {
        keysOff();
        if (stopped) return;
        const r = await ui.ask({ type: 'fishReel', hits });
        if (!stopped) result(r);
    }

    function result(r) {
        if (stopped) return;
        const save = ui.store.save;
        const got = r?.caught;
        const card = got && r.cards?.[0] ? save.cards[r.cards[0].uid] : null;
        fill(body,
            h('h2', { class: 'head' }, !r ? 'No luck' : got ? 'Caught!' : 'It got away...'),
            got ? h('div', { class: 'cast-catch' },
                card ? cardEl(card, { size: 'full', badge: r.cards[0].isNew ? 'New' : null, cls: 'card--flip' })
                    : r.charm ? h('div', { class: 'cast-thing' }, icon('charm', T.items.charm.name), h('b', null, T.items.charm.name))
                        : r.pack ? h('div', { class: 'cast-thing' }, packImg(r.pack), h('b', null, packName(r.pack))) : null)
                : water('is-empty'),
            got ? h('p', { class: 'cast-xp' }, `+${num(r.xp)} mastery`, card && CARDS[card.id].kind === 'fish' ? h('span', null, ' · sells for ', icon('coin', 'Coins'), ` ${num(CARDS[card.id].price)}`) : null) : null,
            r?.levelUp ? h('div', { class: 'cast-level' }, h('b', null, `Mastery ${r.levelUp}!`), r.rewards?.map(rewardEl)) : null,
            masteryLine(save),
            h('div', { class: 'row row--center' },
                button('Cast again', () => cast(), { cls: 'btn--go btn--big' }),
                button('Done', () => close())));
    }

    cast();
}

/** The fishing spot. */
export function fishingScreen(ui) {
    const s = ui.store.save;
    const auto = ui.autoFish;
    const left = auto?.left() || 0;
    const autoBtn = button(auto?.on ? 'Stop the rod' : 'Let the rod fish', () => {
        if (auto.on) auto.stop(); else auto.start();
        ui.refresh();
    }, { cls: auto?.on ? 'fish-auto is-on' : 'fish-auto' });
    return {
        el: h('section', { class: 'screen fishing' },
            h('div', { class: 'panel fish-cast' },
                h('div', { class: 'fish-pond' }, h('span', { class: 'cast-line' }), h('span', { class: 'cast-float' })),
                h('div', { class: 'fish-cast-text' },
                    h('h2', { class: 'head' }, 'Fishing spot'),
                    masteryLine(s),
                    button('Cast', () => openCast(ui), { cls: 'btn--go btn--big fish-cast-btn' }))),
            h('div', { class: 'panel fish-autopanel' },
                h('h2', { class: 'head head--small' }, icon('rod', ''), ' The rod by itself'),
                h('p', { class: 'plain' }, `A catch every ${T.fishing.auto.ms / 60000} min while the game is open · rare x${T.fishing.auto.rarePct / 100} · mastery x${T.fishing.auto.xpPct / 100}`),
                h('div', { class: 'row' }, autoBtn, auto?.on ? h('span', { class: 'fish-next', data: { left } }, `Next catch in ${Math.ceil(left / 1000)} s`) : null))),
        onTick: () => { const el = document.querySelector('.fish-next'); if (el && auto?.on) el.textContent = `Next catch in ${Math.ceil(auto.left() / 1000)} s`; },
    };
}

/** The fish log: every fish, caught or not (a silhouette), with how many; and the mastery track. */
export function fishLogScreen(ui) {
    const s = ui.store.save;
    const m = masteryInfo(s.fishing.xp);
    const caught = FISH_IDS.filter((id) => s.index[id]).length;
    const odds = Object.fromEntries(fishOdds(m.level));
    const fishPart = poolOdds().find(([k]) => k === 'fish')[1] / 100;
    return {
        el: h('section', { class: 'screen fishlog' },
            h('div', { class: 'panel' }, h('h2', { class: 'head' }, `Fish log ${caught}/${FISH_IDS.length}`), masteryLine(s)),
            h('div', { class: 'grid fish-grid' }, FISH_IDS.map((id) => {
                const def = CARDS[id];
                const n = s.index[id]?.n || 0;
                return h('div', { class: `fish-entry ${n ? '' : 'is-unknown'}`.trim(), data: { fish: id } },
                    pix(n ? `assets/art/${id}.png` : `assets/sil/${id}.png`, n ? def.name : 'Not caught yet', 'fish-pic'),
                    h('b', null, n ? def.name : '???'),
                    h('span', { class: 'odds-tag', style: { '--c': RARITY[def.rarity].colors.tag } }, RARITY[def.rarity].name),
                    h('span', { class: 'fish-entry-n' }, n ? `x${num(n)}` : '—', ' · ', icon('coin', 'Coins'), num(def.price)),
                    h('span', { class: 'fish-entry-odds soft' }, `${(odds[def.rarity] * fishPart / FISH_IDS.filter((x) => CARDS[x].rarity === def.rarity).length).toFixed(1)}% a cast`));
            })),
            h('div', { class: 'panel' },
                h('h2', { class: 'head head--small' }, 'Mastery track'),
                h('div', { class: 'fish-track' }, trackBetween(0, T.fishing.maxLevel).map((r) => h('div', { class: `fish-step ${m.level >= r.level ? 'is-got' : ''}`.trim() },
                    h('b', null, r.level), rewardEl(r))))),
        ),
    };
}
