// The Magic shop's three tables (the room: js/data/magicroom.js; the rules: js/game/magic.js and the upgrades of
// js/game/cards.js; the numbers: js/data/tuning/magic.js). No menu: one walks up to a table, as at the blacksmith
// (js/ui/smithy.js), and its panel opens over the room in the work layout (js/ui/work.js's classes, css/magic.css):
// what goes in, the table up close (assets/magicroom/work: tools/art/magicwork.py), what comes out; under it the price
// and the button on a plate; under that the cards on a rack to pick from.
//   the star altar     a star for a creature: one level more it can reach (Stardust, coins, every few stars a copy of it)
//   the cauldron       spare creatures, tapped on the rack to choose, turned into Stardust
//   the blessing font  a blessing's upgrade, as at the anvil (+1 to +10, a Forge Charm for more)
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { MAGICROOM } from '../data/magicroom.js';
import { busyUids, upgradeMaterial } from '../game/ops.js';
import { uidOf, upgradeOf, upgradeCost, upgradeChance, heldOf, isUpgradable, maxLevelOf, levelOf, valueOf, qualityOf } from '../game/cards.js';
import { starPrice, starsOf, dustOf } from '../game/magic.js';
import { luckPts } from '../game/luck.js';
import { h, icon, num, button } from './dom.js';
import { cardEl, overNext } from './card.js';
import { workSlot, workThing } from './work.js';
import { dustIcon } from './screens/magic.js';

export const MAGIC_ROOMS = ['magicroom'];
const TABLES = ['altar', 'cauldron', 'font'];
const AWAY = 24;                                                 // art pixels from a table at which its panel closes
const HOT_MS = 900;                                              // a moment at a table: its hot pictures (css/magic.css)
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Whether a place of the Magic shop is one of its tables (no menu is seen there: it sparkles never). */
export const isMagicThing = (place) => TABLES.includes(place);

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createMagic({ ui, store, world, onChange }) {
    let here = false;
    let talk = 0, shown = null, shownEl = null, busy = false;
    let charm = false;                           // a Forge Charm to be used on the next dip
    const picked = { altar: null, font: null };  // the card picked at each, kept while in the room
    const chosen = new Set();                    // the cauldron's: the creatures to go in
    const save = () => store.save;

    function hush() { clearInterval(talk); talk = 0; shown = null; shownEl = null; world().setPanel(null); }
    /** A panel that stays while the hero stands by `place`. */
    function panel(el, place) {
        world().setPanel(el, hush);
        shown = place;
        shownEl = el;
        clearInterval(talk);
        const [x, y] = MAGICROOM.places[place].spot;
        talk = setInterval(() => { const me = world().hero; if (!here || Math.hypot(me.x - x, me.y - y) > AWAY) hush(); }, 200);
    }
    /** The table played fast in the room while its moment plays here. */
    async function moment(at) {
        world().setSprite(at, at, Math.round(MAGICROOM.places[at].ms / 3));
        await wait(HOT_MS);
        world().setSprite(at, at, MAGICROOM.places[at].ms);
    }

    // ------------------------------------------------------------ the work layout, in a panel
    const dustHeld = () => h('span', { class: 'mg-pay mg-held', title: 'Stardust' }, dustIcon(), h('b', null, num(save().dust)));
    /** The panel of table `at`: its name on a banner, the Stardust held, then its rows. */
    function room(at, ...rows) {
        panel(h('div', { class: 'tailor magic-work work', data: { at }, role: 'dialog', 'aria-label': MAGICROOM.places[at].name },
            h('div', { class: 'mgw-bar' }, h('b', { class: 'mgw-title' }, MAGICROOM.places[at].name), dustHeld()),
            ...rows.filter(Boolean)), at);
    }
    const arrow = () => h('i', { class: 'work-arrow', 'aria-hidden': 'true' });
    /** The table up close: its picture, its moment (`hot`). */
    const picOf = (at, hot = false) => h('i', { class: `work-pic mgw-pic mgw-pic--${at}${hot ? ' is-hot' : ''}`, 'aria-hidden': 'true' });
    function row(ins, pic, outs, outCls = '') {
        const inEl = h('div', { class: 'work-in' }, ...ins.filter(Boolean));
        inEl.style.setProperty('--n', inEl.childElementCount || 1);
        const outEl = h('div', { class: `work-out ${outCls}`.trim() }, ...outs.filter(Boolean));
        outEl.style.setProperty('--n', Math.min(2, outEl.childElementCount || 1));
        return h('div', { class: 'work-row' }, inEl, arrow(), pic, arrow(), outEl);
    }
    const none = (at, words, more = null) => h('div', { class: 'work-row work-row--none' }, picOf(at),
        h('div', { class: 'mgw-none' }, h('p', null, words), more ? h('p', { class: 'mgw-more' }, more) : null));
    const plate = (...kids) => h('div', { class: 'work-go' }, ...kids.filter(Boolean));
    const coins = (have, need) => h('span', { class: `mgw-pay${have < need ? ' is-short' : ''}`, title: 'Coins' }, icon('coin', ''), h('b', null, num(need)));
    const dustPay = (have, need) => h('span', { class: `mgw-pay${have < need ? ' is-short' : ''}`, title: 'Stardust' }, dustIcon(), h('b', null, num(need)));
    /** Cards on a rack, the ones shown lifted (`on`: a uid, or a Set of them). */
    function picks(list, on, onPick) {
        const isOn = (uid) => (on instanceof Set ? on.has(uid) : uid === on);
        const el = h('div', { class: 'work-picks mgw-rack' }, list.map((c) => {
            const uid = uidOf(c);
            const tag = on instanceof Set ? h('b', { class: 'mgw-tag' }, '+', dustIcon(), num(dustOf(c))) : null;
            return h('button', { class: `work-pick is-ok${isOn(uid) ? ' is-on' : ''}`, type: 'button', 'aria-pressed': String(isOn(uid)), disabled: busy,
                data: { uid }, onclick: () => { if (!busy) onPick(uid); } }, cardEl(c), tag);
        }));
        overNext(el);                                               // (a padlock not under the next card's frame)
        // (one row that slides sideways: a mouse's wheel turns it)
        el.addEventListener('wheel', (e) => { if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
        if (!(on instanceof Set)) {
            requestAnimationFrame(() => {                            // (the picked one in sight; the panel itself stays put)
                const on_ = el.querySelector('.is-on');
                if (on_) el.scrollLeft = on_.offsetLeft - el.offsetLeft - (el.clientWidth - on_.offsetWidth) / 2;
            });
        }
        return el;
    }
    /** The card picked at `at` among `list` (the one kept, else the first). */
    function pickOf(at, list, uid) {
        const s = save();
        const card = (uid && s.cards[uid] && list.find((c) => uidOf(c) === uid)) || list[0] || null;
        picked[at] = card ? uidOf(card) : null;
        return card;
    }
    /** The Forge Charm as one more card among what goes in, tapped to use it (as at the anvil). */
    const charmCard = (s, on, onTap) => h('button', {
        type: 'button', class: `work-need mgw-charm${on ? ' is-on is-ok' : ''}`, 'aria-pressed': String(on), disabled: busy,
        title: `${CARDS[T.upgrade.charm].name}: +${T.upgrade.charmPct}% (tap to use one)`, onClick: () => { if (!busy) onTap(); } },
    workThing(s, T.upgrade.charm, `${num(heldOf(s, T.upgrade.charm))}${on ? '/1' : ''}`), h('i', null, `+${T.upgrade.charmPct}%`));

    // ------------------------------------------------------------ the star altar
    /** A spare creature: not in a team, not out, not locked, with no stars (the cauldron's, and a star's copy). */
    const spare = () => {
        const busyNow = busyUids(save());
        return Object.entries(save().cards).filter(([uid, c]) => CARDS[c.id].kind === 'creature' && !busyNow.has(uid) && !c.lock && !starsOf(c));
    };
    /** The copy a star would take: the least good spare one of the same creature (not the card itself). */
    const copyFor = (uid) => spare().filter(([u, c]) => u !== uid && c.id === save().cards[uid].id)
        .sort((a, b) => valueOf(a[1]) - valueOf(b[1]) || qualityOf(a[1]) - qualityOf(b[1]))[0]?.[0] || null;
    /** Every creature, the furthest on first (its level, its stars, its worth). */
    const creatures = () => Object.values(save().cards).filter((c) => CARDS[c.id].kind === 'creature')
        .sort((a, b) => levelOf(b.xp) - levelOf(a.xp) || starsOf(b) - starsOf(a) || valueOf(b) - valueOf(a));

    function altar(uid = picked.altar, result = null) {
        const s = save(), all = creatures();
        const card = pickOf('altar', all, uid);
        if (!card) { room('altar', none('altar', 'You have no creatures yet.')); return; }
        uid = uidOf(card);
        const price = starPrice(card);
        const copy = price.copy ? copyFor(uid) : null;
        const ok = s.dust >= price.dust && s.coins >= price.coins && (!price.copy || copy) && !busy;
        // out: the creature with its new star (after one: as it came out, the burst over it)
        const out = h('div', { class: `work-need is-ok mgw-card${result ? ' is-win' : ''}` },
            cardEl(result ? card : { ...card, st: starsOf(card) + 1 }),
            result ? h('b', { class: 'mgw-burst' }, `Star ${starsOf(card)}!`) : null);
        room('altar',
            row([workSlot(true, cardEl(card)),
                price.copy ? (copy ? workSlot(true, cardEl(s.cards[copy])) : workSlot(false, h('span', { class: 'mgw-want' }, `Another ${CARDS[card.id].name}`))) : null],
            picOf('altar', busy), [out], result ? 'is-new' : ''),
            plate(dustPay(s.dust, price.dust), coins(s.coins, price.coins),
                h('b', { class: 'mgw-step' }, `LV ${maxLevelOf(card)}`, h('span', { class: 'up-arrow', 'aria-label': 'to' }), `LV ${price.cap}`),
                button('Add a star', () => star(uid, copy), { cls: 'btn--go btn--big', disabled: !ok })),
            picks(all, uid, (id) => altar(id)));
    }
    async function star(uid, copy) {
        if (busy) return;
        busy = true;
        altar(uid);                                                  // (the star flaring in the panel)
        const r = ui.act({ type: 'magicStar', uid, ...(copy ? { copy } : {}) });
        await moment('altar');
        busy = false;
        onChange();
        if (here && shown === 'altar') altar(uid, r ? true : null); else redraw();
    }

    // ------------------------------------------------------------ the cauldron
    /** The cauldron's top row: the chosen ones in (the first few as cards, how many in all), the pot, the Stardust out. */
    function cauldronRow(result = null) {
        const s = save();
        const dust = [...chosen].reduce((n, uid) => n + dustOf(s.cards[uid]), 0);
        const first = [...chosen].slice(0, 3);
        const ins = first.length
            ? [h('div', { class: 'work-need is-ok mgw-pile', style: { '--k': first.length } }, first.map((uid) => cardEl(s.cards[uid])),
                h('b', { class: 'work-count' }, `x${num(chosen.size)}`))]
            : [workSlot(false, h('span', { class: 'mgw-want' }, 'Spare creatures'))];
        const outs = result
            ? [h('div', { class: 'work-need is-ok mgw-dust is-win' }, dustIcon(), h('b', null, `+${num(result)}`))]
            : [h('div', { class: `work-need mgw-dust${chosen.size ? ' is-ok' : ''}` }, dustIcon(), h('b', null, `+${num(dust)}`))];
        return row(ins, picOf('cauldron', busy), outs, result ? 'is-new' : '');
    }
    const cauldronPlate = () => plate(h('b', { class: 'mgw-count' }, `${num(chosen.size)}/${num(T.magic.dustMost)}`),
        button('Turn into Stardust', () => brew(), { cls: 'btn--go btn--big', disabled: !chosen.size || busy }));
    function cauldron(result = null) {
        const list = spare().sort((a, b) => valueOf(a[1]) - valueOf(b[1]));
        for (const uid of [...chosen]) if (!list.some(([u]) => u === uid)) chosen.delete(uid);
        if (!list.length && !result) {
            room('cauldron', none('cauldron', 'No spare creatures', 'Creatures in a team, out on an expedition, locked or with stars are kept.'));
            return;
        }
        const rarities = [...new Set(list.map(([, c]) => CARDS[c.id].rarity))].sort((a, b) => RARITY[a].valuePct - RARITY[b].valuePct);
        const pickAll = (r) => { for (const [uid, c] of list) if (CARDS[c.id].rarity === r && chosen.size < T.magic.dustMost) chosen.add(uid); choiceChanged(); };
        room('cauldron',
            cauldronRow(result),
            cauldronPlate(),
            list.length ? h('div', { class: 'mgw-quick' },
                rarities.map((r) => h('button', { type: 'button', class: 'chip', style: { '--c': RARITY[r].colors.tag }, disabled: busy, onClick: () => pickAll(r) }, `All ${RARITY[r].name}`)),
                h('button', { type: 'button', class: 'chip mgw-clear', disabled: busy || !chosen.size, onClick: () => { chosen.clear(); choiceChanged(); } }, 'None')) : null,
            list.length ? picks(list.map(([, c]) => c), chosen, (uid) => {
                if (chosen.has(uid)) chosen.delete(uid); else if (chosen.size < T.magic.dustMost) chosen.add(uid);
                choiceChanged();
            }) : null);
    }
    /** The cauldron's choice changed (a creature tapped, All, None): the panel brought up to it where it is, its rack
     *  kept as it is (where it was slid to, the panel's own scroll on a phone, and no card drawn again). */
    function choiceChanged() {
        const el = shown === 'cauldron' && shownEl?.isConnected ? shownEl : null;
        const top = el?.querySelector(':scope > .work-row'), go = el?.querySelector(':scope > .work-go');
        // (drawn whole again if a chosen one has gone meanwhile, sold at the Market, say: the rack without it)
        if (!top || !go || [...chosen].some((uid) => !save().cards[uid])) { cauldron(); return; }
        top.replaceWith(cauldronRow());
        go.replaceWith(cauldronPlate());
        const clear = el.querySelector('.mgw-clear');
        if (clear) clear.disabled = busy || !chosen.size;
        for (const b of el.querySelectorAll('.mgw-rack .work-pick')) {
            const on = chosen.has(b.dataset.uid);
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', String(on));
        }
    }
    async function brew() {
        if (busy || !chosen.size) return;
        const n = chosen.size;
        const yes = await ui.confirm(`Turn ${n} ${n === 1 ? 'creature' : 'creatures'} into Stardust?`, 'Turn them');
        if (!yes || busy) return;
        const uids = [...chosen];
        const dust = uids.reduce((a, uid) => a + (save().cards[uid] ? dustOf(save().cards[uid]) : 0), 0);
        busy = true;
        cauldron();                                                  // (the brew boiling up in the panel)
        const r = ui.act({ type: 'magicDust', uids });
        if (r) chosen.clear();
        await moment('cauldron');
        busy = false;
        onChange();
        if (here && shown === 'cauldron') cauldron(r ? dust : null); else redraw();
    }

    // ------------------------------------------------------------ the blessing font: upgrades, as at the anvil
    const blessings = () => Object.values(save().cards).filter((c) => CARDS[c.id].kind === 'blessing' && isUpgradable(c))
        .sort((a, b) => upgradeOf(b) - upgradeOf(a) || qualityOf(b) - qualityOf(a) || (CARDS[a.id].name < CARDS[b.id].name ? -1 : 1));
    function font(uid = picked.font, result = null) {
        const s = save(), all = blessings();
        const card = pickOf('font', all, uid);
        if (!card) { room('font', none('font', 'No blessings yet')); return; }
        uid = uidOf(card);
        const cost = upgradeCost(card);
        const mat = cost ? upgradeMaterial(s, cost.element, cost.material) : null;
        const charms = heldOf(s, T.upgrade.charm);
        if (!charms) charm = false;
        const chance = cost ? Math.round(Math.min(100, upgradeChance(cost.to, charm, 'magic', CARDS[card.id].rarity) + luckPts(s, 'upgrade'))) : 0;
        const can = cost && s.coins >= cost.coins && mat && !busy;
        const win = result?.ok;
        const outCard = win || !cost ? card : { ...card, u: cost.to };
        const out = h('div', { class: `work-need is-ok mgw-card${result ? (win ? ' is-win' : ' is-fail') : ''}` }, cardEl(outCard),
            result ? h('b', { class: `mgw-burst${result.two ? ' is-two' : ''}` }, win ? (result.two ? `+${result.to}! Two at once!` : `+${result.to}!`) : 'Not this time') : null);
        room('font',
            row([workSlot(true, cardEl(card)),
                cost ? (mat ? workSlot(heldOf(s, mat.id) >= 1, workThing(s, mat.id, `${num(heldOf(s, mat.id))}/1`))
                    : cost.material ? workSlot(false, workThing(s, cost.material, '0/1'))          // (an event's card: its event's own material)
                    : workSlot(false, h('span', { class: 'mgw-want' }, cost.element === 'any' ? 'a material' : `a ${T.elementNames[cost.element].toLowerCase()} material`))) : null,
                cost && charms ? charmCard(s, charm, () => { charm = !charm; font(uid); }) : null],
            picOf('font', busy), [out], result && !win ? 'is-missed' : result ? 'is-new' : ''),
            plate(cost ? coins(s.coins, cost.coins) : null,
                cost ? h('b', { class: 'mgw-chance' }, `${chance}% it takes`) : h('b', { class: 'mgw-chance' }, `At its highest: +${T.upgrade.max}`),
                cost ? button('Dip!', () => dip(uid), { cls: 'btn--go btn--big', disabled: !can }) : null),
            picks(all, uid, (id) => font(id)));
    }
    async function dip(uid) {
        if (busy) return;
        busy = true;
        font(uid);
        const [out] = await Promise.all([ui.ask({ type: 'upgrade', uid, at: 'magic', ...(charm ? { charm: true } : {}) }), moment('font')]);
        busy = false;
        onChange();
        if (here && shown === 'font') font(uid, out); else redraw();
    }
    /** The table shown drawn again (one walked up to while another's moment played was drawn with it all held). */
    function redraw() {
        if (!here) return;
        if (shown === 'altar') altar(); else if (shown === 'cauldron') cauldron(); else if (shown === 'font') font();
    }

    return {
        /** Walked up to a place of the Magic shop. @returns whether it was one of its tables (not the door) */
        visit(place) {
            hush();
            if (place === 'altar') { altar(); return true; }
            if (place === 'cauldron') { chosen.clear(); cauldron(); return true; }
            if (place === 'font') { font(); return true; }
            return false;
        },
        /** Came into the Magic shop, or left it. */
        setHere(yes) {
            if (yes === here) return;
            if (!yes) { clearInterval(talk); talk = 0; shown = null; picked.altar = picked.font = null; chosen.clear(); }
            here = yes;
            charm = false;
            onChange();
        },
    };
}
