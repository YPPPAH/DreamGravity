// What the travelling merchant here sells or trades (js/game/merchant.js): each offer as a tile, what it
// gives on it, what it takes under it (with how much of that the player has), and how many more times it
// can be taken this visit. Packs and things to use go to the chest; cards to the collection.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { offersOf, tradesLeft, heldOf, pricedFor, autoPick } from '../../game/merchant.js';
import { tierName } from '../../game/forage.js';
import { h, button, icon, num, duration, fill, setText } from '../dom.js';
import { t } from '../../lang/index.js';
import { now } from '../platform.js';
import { packImg } from './packs.js';
import { designEl, gearEl, cardEl, cardBack } from '../card.js';
import { itemLines } from './event.js';
import { gotCard } from '../../game/cards.js';

const ABOUT = {
    peddler: 'Packs, for coins. Some you will not find in any shop.',
    fishmonger: 'Fish wanted! Your catch, for packs and more.',
    collector: 'Found something? Trade it up for something rarer.',
    curio: 'Rare things, for coins and rare things.',
};

// The window is the merchant's stall: its cart's awning across the top (the colours of tools/art/merchants.py
// KINDS: awning, stripe), the merchant talking, and the trades as price tags on a shelf.
const AWNING = {
    peddler: ['#c8382a', '#f6ecd8'],
    fishmonger: ['#2f6fc8', '#e6ecf8'],
    collector: ['#4a7a3a', '#e8d4b0'],
    curio: ['#3d2a6b', '#b08ae0'],
};

const fishTier = (t) => RARITY[t]?.name || t;

/** What an offer gives, by name. */
function gotName(get) {
    if (get.pack) return get.n > 1 ? `${get.n} ${T.packs[get.pack].name}s` : T.packs[get.pack].name;
    if (get.item) return T.items[get.item].name;
    if (get.card) return CARDS[get.card].name;
    if (get.coins) return `${num(get.coins)} coins`;
    if (get.mat) return `A random ${tierName(get.mat)} material`;
    if (get.bait) return t('{n} {bait}', { n: get.bait[1], bait: T.fishing.bait[get.bait[0]].name }, 'bait');
    if (get.mystery) return 'A mystery pack';
    return '';
}

/** Its picture. */
function gotPic(get) {
    if (get.pack) return packImg(get.pack);
    if (get.card) return designEl(CARDS[get.card], { size: 'tile' });
    if (get.item) {
        const def = T.items[get.item];
        return gearEl({ id: get.item, name: def.name, rarity: def.rarity || 'basic', lines: itemLines(def) });
    }
    if (get.coins) return h('span', { class: 'merchant-big' }, icon('coin', 'Coins'));
    if (get.bait) {                                            // a card, as in the tackle and the fishing shop
        const [id, n] = get.bait;
        const b = T.fishing.bait[id];
        return gearEl({ id, name: b.name, rarity: b.rarity, lines: ['Bait', `Rare fish x${b.rare}`], count: `x${n}` });
    }
    if (get.mystery) return h('span', { class: 'merchant-big merchant-mystery merchant-mystery--pack' }, icon('pack', ''), h('b', null, '?'));
    return h('span', { class: `merchant-big merchant-mystery merchant-mystery--${get.mat}` }, '?');
}

/** What an offer takes, part by part: [icon, words, whether the player has enough]. */
function gives(save, give) {
    const out = [];
    if (give.coins) out.push([icon('coin', 'Coins'), `${num(give.coins)}`, save.coins >= give.coins, `${num(save.coins)} held`]);
    if (give.packs) {
        const [id, n] = give.packs;
        const held = save.packs[id] || 0;
        out.push([icon('pack', 'Packs'), n === 1 ? t('{n} {pack}', { n, pack: T.packs[id].name }, 'merchant') : `${n} ${T.packs[id].name}s`, held >= n, `${num(held)} held`]);
    }
    if (give.fish) {
        const [tier, n] = give.fish;
        const held = heldOf(save, 'fish', tier);
        out.push([icon('fish', 'Fish'), `${n} ${fishTier(tier)} fish`, held >= n, `${num(held)} held`]);
    }
    if (give.mat) {
        const [tier, n] = give.mat;
        const held = heldOf(save, 'mat', tier);
        out.push([icon('type-stone', 'Materials'), `${n} ${tierName(tier)} ${n === 1 ? 'material' : 'materials'}`, held >= n, `${num(held)} held`]);
    }
    return out;
}

/** How many times over a save can pay for `give` (coins, packs, fish, found materials), at most `cap`. */
function affordable(save, give, cap) {
    let k = cap;
    if (give.coins) k = Math.min(k, Math.floor(save.coins / give.coins));
    if (give.packs) k = Math.min(k, Math.floor((save.packs[give.packs[0]] || 0) / give.packs[1]));
    if (give.fish) k = Math.min(k, Math.floor(heldOf(save, 'fish', give.fish[0]) / give.fish[1]));
    if (give.mat) k = Math.min(k, Math.floor(heldOf(save, 'mat', give.mat[0]) / give.mat[1]));
    return Math.max(0, k);
}

/** The fish or found materials ('fish' | 'mat') of a tier a save holds, by design: [[id, how many]], the designs held most first. */
function heldBy(save, kind, tier) {
    return Object.entries(save.stacks || {}).filter(([id]) => {
        const d = CARDS[id];
        return d.rarity === tier && (kind === 'fish' ? d.kind === 'fish' : d.kind === 'material' && d.source && !d.made);
    }).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}
/** A pick as the move takes it: { id: how many }, from a list of ids. */
const pickOf = (ids) => { const out = {}; for (const id of ids) out[id] = (out[id] || 0) + 1; return out; };

export function merchantScreen(ui) {
    const s = ui.store.save;
    const v = ui.merchant?.();
    if (!v || v.scene !== ui.scene) return { el: h('section', { class: 'screen merchant' }, h('p', { class: 'plain' }, 'The merchant has moved on. Another will come.')) };

    // (one trade at a time: taps while one is on its way do nothing; the buttons are dimmed meanwhile)
    let busy = false;
    const dim = (on) => document.querySelectorAll('.merchant .offer-buy, .merchant .merchant-times button').forEach((b) => { b.classList.toggle('is-wait', on); });

    /** The trade made `times` times over, at once (`cards`: a pick of times x the fish or materials asked: their ids). */
    async function trade(offer, times = 1, cards = null) {
        if (busy) return;
        busy = true;
        dim(true);
        let r = null;
        try {
            r = await ui.ask({ type: 'merchantTrade', visit: v.id, offer: offer.id, ...(times > 1 ? { times } : {}), ...(cards ? { cards: pickOf(cards) } : {}) });
        } finally {
            busy = false;
            dim(false);
        }
        if (!r) return;
        const get = offer.get;
        const got = r.cards || [];
        const packs = r.packs || (r.pack ? [r.pack] : []);
        const done = r.times || 1;
        if (got.length) { showGot(got); return; }
        const x = done > 1 ? ` x${done}` : '';
        if (get.coins) return;                    // (the coins show under the top bar's money: js/ui/purse.js)
        ui.toast(get.mystery ? `${packs.length > 1 ? `They were: ${packs.map((p) => T.packs[p].name).join(', ')}` : `It was a ${T.packs[packs[0]].name}!`} In the chest.`
            : get.bait ? `${gotName(get)}${x}: in your tackle at the Lake.`
            : get.item ? `${gotName(get)}${x}: use it from the chest, under Items.` : `${gotName(get)}${x}: it is in the chest.`);
    }

    /** The cards the trades gave, face down: the player turns them over. */
    function showGot(list) {
        const body = h('div', { class: 'opening' });
        const close = ui.modal(body, { cls: 'sheet--wide', dismissable: false });
        const row = h('div', { class: 'opening-cards' });
        const footer = h('div', { class: 'row row--center' });
        let hidden = list.length;
        const finish = () => { fill(footer, button('Done', close, { cls: 'btn--go' })); footer.querySelector('button').focus(); };
        const backs = list.map((got) => {
            const back = cardBack({ size: 'tile', onClick: () => {
                back.replaceWith(cardEl(gotCard(ui.store.save, got), { size: 'tile', badge: got.isNew ? 'New' : null, cls: 'card--flip' }));
                if (--hidden === 0) finish();
            } });
            return back;
        });
        row.append(...backs);
        fill(footer, button(list.length > 1 ? 'Turn them over' : 'Turn it over', () => backs.forEach((b) => b.isConnected && b.click()), { cls: 'btn--go' }));
        fill(body, h('h2', { class: 'head' }, `${v.name}: for you`), row, footer);
        footer.querySelector('button').focus();
    }

    /** The fish or found materials a trade (made `times` times) takes, picked by the player: none picked at first. A trade
     *  that takes both (the Curio Dealer's Golden Scales): the fish first, Next, then the materials (`kinds`, `before`: the
     *  ones picked already). (Until 0.48.38 only the fish: the trade was refused, bug hunt 5.) Auto pick fills it as the
     *  server would pick with none given (js/game/merchant.js autoPick: the cheapest fish, the materials held most), to
     *  change by hand after: the Golden Scales' 400 took 400 taps before (the owner's pick, 2026-12-31). */
    function pickMats(offer, times = 1, kinds = ['fish', 'mat'].filter((k) => offer.give[k]), before = []) {
        const kind = kinds[0], last = kinds.length === 1;
        const [tier, per] = offer.give[kind];
        const n = per * times;
        const held = heldBy(s, kind, tier);
        const count = {};
        const total = () => Object.values(count).reduce((a, b) => a + b, 0);
        const auto = autoPick(s, offer, kind, times);
        const autoTip = kind === 'fish' ? 'Picks the cheapest fish' : 'Picks the ones you have most of';
        const body = h('div', { class: 'matpick' });
        const close = ui.modal(body, { cls: 'sheet--wide' });
        // (a pick or an unpick redraws the sheet where it was scrolled: the sheet and the grid keep their place)
        const draw = () => {
            const scrolled = [];
            for (let e = body; e; e = e.parentElement) if (e.scrollTop) scrolled.push([e, e.scrollTop]);
            const gridAt = body.querySelector('.matpick-grid')?.scrollTop || 0;
            fill(body,
                h('h2', { class: 'head' }, kind === 'fish' ? `Pick ${n} ${RARITY[tier].name} fish` : `Pick ${n} ${tierName(tier)} material${n === 1 ? '' : 's'}`),
                h('p', { class: 'plain center' }, `You get: ${gotName(offer.get)}. Tap a card to give one more of it, − for one less.`),
                h('div', { class: 'matpick-grid' }, held.map(([id, have]) => {
                    const k = count[id] || 0;
                    const more = k < have && total() < n;
                    return h('div', { class: `matpick-one ${k ? 'is-on' : ''}`.trim(), data: { id } },
                        designEl(CARDS[id], { size: 'tile', onClick: more ? () => { count[id] = k + 1; draw(); } : null }),
                        h('div', { class: 'matpick-n' },
                            button('−', () => { count[id] = k - 1; draw(); }, { cls: 'matpick-less', disabled: !k, title: 'One less' }),
                            h('b', null, `${k} of ${have}`),
                            k === have ? h('small', null, 'your last') : null));
                })),
                h('div', { class: 'row row--center' },
                    button('Auto pick', () => {
                        for (const id of Object.keys(count)) delete count[id];
                        Object.assign(count, auto);
                        draw();
                    }, { cls: 'matpick-auto', disabled: !auto, title: autoTip }),
                    button(last ? `Trade ${total()} of ${n}` : 'Next', () => {
                        if (busy) return;
                        close();
                        const ids = [...before, ...held.flatMap(([id]) => Array(count[id] || 0).fill(id))];
                        if (last) trade(offer, times, ids); else pickMats(offer, times, kinds.slice(1), ids);
                    }, { cls: 'btn--go', disabled: total() !== n }),
                    button('Cancel', close, { cls: 'btn--quiet' })));
            const grid = body.querySelector('.matpick-grid');
            if (grid) grid.scrollTop = gridAt;
            for (const [e, t] of scrolled) e.scrollTop = t;
        };
        draw();
    }

    const tile = (offer) => {
        const left = tradesLeft(s, v, offer);
        const parts = gives(s, offer.give);
        const short = parts.some(([, , ok]) => !ok);
        const swap = !!(offer.give.fish || offer.give.mat || offer.give.packs);
        // a trade the merchant makes more than once: how many times at once (as many as are left and can be paid)
        const most = offer.get.item && T.items[offer.get.item]?.relic ? 1 : affordable(s, offer.give, left);
        let times = 1;
        const timesRow = most > 1 ? h('div', { class: 'row merchant-times' }) : null;
        const go = () => { if (busy) return; if (offer.give.mat || offer.give.fish) pickMats(offer, times); else trade(offer, times); };
        const btn = left <= 0 ? button('Sold out', () => {}, { cls: 'offer-buy', disabled: true })
            : button([h('span', { class: 'merchant-verb' }, swap ? t('Trade', null, 'merchant') : 'Buy'), h('small', { class: 'event-left' }, t('{n} left', { n: left }, 'stock'))], go,
                { cls: short ? 'offer-buy' : 'offer-buy btn--go', disabled: short, title: short ? 'You do not have enough' : `${swap ? 'Trade for' : 'Buy'}: ${gotName(offer.get)}` });
        const pickTimes = (k) => {
            times = k;
            for (const b of timesRow.children) b.classList.toggle('is-on', Number(b.dataset.k) === k);
            setText(btn.querySelector('.merchant-verb'), k > 1 ? `${swap ? 'Trade' : 'Buy'} x${k}` : swap ? t('Trade', null, 'merchant') : 'Buy');
        };
        if (timesRow) {
            timesRow.append(...Array.from({ length: most }, (_, i) => h('button', { type: 'button', class: `merchant-x ${i === 0 ? 'is-on' : ''}`.trim(), data: { k: String(i + 1) }, onClick: () => pickTimes(i + 1) }, `x${i + 1}`)));
        }
        const rare = offer.id.startsWith('rare:');                     // a trade the merchant only seldom brings (T.merchants `rare`)
        return h('div', { class: `offer event-offer merchant-offer merchant-tag ${rare ? 'is-rare' : ''} ${left <= 0 ? 'is-gone' : ''}`.replace(/ +/g, ' ').trim(), data: { offer: offer.id } },
            left <= 0 ? h('span', { class: 'event-tag event-tag--gone' }, 'Sold out') : rare ? h('span', { class: 'event-tag merchant-rare' }, 'Rare find') : null,
            h('div', { class: 'event-pic' }, gotPic(offer.get)),
            h('h3', { class: 'head head--small offer-name' }, gotName(offer.get)),
            h('ul', { class: 'merchant-gives' }, parts.map(([ic, words, ok, held]) => h('li', { class: ok ? '' : 'is-short', title: held }, ic, h('span', null, words), h('small', null, held)))),
            timesRow,
            btn);
    };

    const [awn, stripe] = AWNING[v.kind] || AWNING.peddler;
    // the Golden Scales held: every trade asks less (js/game/merchant.js pricedFor), said once, on a sign of its own
    const cut = pricedFor(s, { id: '', give: { coins: 100 }, get: {} }).cut;
    return {
        el: h('section', { class: `screen event merchant merchant--${v.kind}`, style: { '--awn': awn, '--stripe': stripe } },
            h('div', { class: 'merchant-awning', 'aria-hidden': 'true' }),
            h('div', { class: 'merchant-top' },
                h('span', { class: 'merchant-face' }, h('img', { class: 'pix', src: `assets/merchant/${v.kind}.png`, alt: '' })),
                h('span', { class: 'merchant-says' }, h('b', null, v.name), h('span', null, ABOUT[v.kind] || '')),
                h('span', { class: 'merchant-signs' },
                    h('span', { class: 'merchant-sign event-ends' }, `Leaves in ${duration(Math.max(60000, v.end - now()))}`),
                    cut ? h('span', { class: 'merchant-sign merchant-cut', title: `${CARDS.golden_scales.name}: ${cut}% less` }, h('img', { class: 'pix', src: 'assets/art/golden_scales.png', alt: '' }), `−${cut}%`) : null)),
            h('div', { class: 'merchant-counter', 'aria-hidden': 'true' }),
            h('div', { class: 'offers merchant-shelf' }, offersOf(v, s.seed).map((o) => tile(pricedFor(s, o))))),
    };
}
