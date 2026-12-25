// The Forge, two tabs, in the work window's layout (js/ui/work.js: the smelter's). Craft: what goes in (the recipe's
// materials, held/needed), the forge's fire and anvil (assets/forge, tools/art/forgework.py), the card it makes (a
// press shows it full size), Craft; the recipes as small cards under it, only those whose materials have all been found
// (and an event's while it is on: js/game/ops.js recipeListed). Upgrade: the player's equipment (blessings are
// upgraded at the Magic shop: js/ui/magic.js, in openUpgrade's sheet); a press on one puts it in the window: the card,
// its material and a Forge Charm to tap go in, the card at its next + comes out, its chance under the button.
// (The rules: js/data/tuning/forge.js, js/data/tuning.js.)
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { recipeState, recipeListed, upgradeMaterial } from '../../game/ops.js';
import { luckPts } from '../../game/luck.js';
import { isUpgradable, upgradeOf, upgradeCost, upgradeChance, valueOf, uidOf, exactStatsOf, statKeys, gotCard, heldOf } from '../../game/cards.js';
import { filteredGrid } from './cards.js';
import { h, button, pix, num, icon, fill } from '../dom.js';
import { workScreen, workSlot, workThing } from '../work.js';
import { cardEl, designEl, pickCard } from '../card.js';
import { now } from '../platform.js';

function showMade(ui, cards) {
    const save = ui.store.save;
    const close = ui.modal(h('div', { class: 'opening' },
        h('h2', { class: 'head' }, 'Forged'),
        h('div', { class: 'opening-cards' }, cards.map((c) => cardEl(gotCard(save, c), { badge: c.isNew ? 'New' : null, cls: 'card--flip' }))),
        h('div', { class: 'row row--center' }, button('Done', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}

/** A card that can be made, full size, to read. */
function showDesign(ui, def) {
    const close = ui.modal(h('div', { class: 'opening' },
        h('div', { class: 'opening-cards' }, designEl(def, { size: 'full' })),
        h('div', { class: 'row row--center' }, button('Close', () => close()))),
    { cls: 'sheet--wide' });
}

const pct = (x) => `${Math.round(x)}%`;
/** An upgrade's chance with the player's Luck level on top (js/game/luck.js), as the move works it out. */
const luckyChance = (s, x) => Math.min(100, x + luckPts(s, 'upgrade'));
const tenth = (x) => (Math.floor(x * 10 + 1e-6) / 10).toFixed(1);
const upView = { element: 'all', kind: 'all', sort: 'level' };       // the Upgrade tab's filters, kept between visits

/** What the next + gives: each stat now and after it, to a tenth (a blessing's in %). */
function gains(card, to) {
    const def = CARDS[card.id];
    const now = exactStatsOf(card), next = exactStatsOf({ ...card, u: to });
    const label = (key) => (key === 'damage' ? icon('dmg', 'Damage') : key === 'health' ? icon('hp', 'Health') : h('span', { class: 'up-gain-k' }, def.short));
    const unit = def.kind === 'blessing' ? '%' : '';
    return h('div', { class: 'up-gains' }, statKeys(card.id).map((key) => h('div', { class: 'up-gain', data: { stat: key } },
        label(key), h('span', null, `+${tenth(now[key])}${unit}`), h('span', { class: 'up-arrow', 'aria-label': 'to' }),
        h('strong', null, `+${tenth(next[key])}${unit}`), h('em', null, `(+${tenth(next[key] - now[key])})`))));
}

/** Ten pips, lit up to the card's +. */
export const pips = (u) => h('span', { class: 'up-pips', 'aria-label': `+${u} of +${T.upgrade.max}` },
    Array.from({ length: T.upgrade.max }, (_, i) => h('i', { class: i < u ? 'is-on' : '' })));

/** One equipment (at the Forge) or blessing (`at` 'magic': the Magic shop): its next +, what that costs and its chance; try it as often as wanted. */
export function openUpgrade(ui, uid, { at = 'forge' } = {}) {
    const body = h('div', { class: `upgrade${at === 'magic' ? ' upgrade--font' : ''}` });
    const close = ui.modal(body, { cls: `sheet--wide${at === 'magic' ? ' mg-sheet mg-sheet--font' : ''}` });          // (at the font: in its colours, css/magic.css)
    let charm = false;
    let busy = false;
    const draw = (fx = null) => {
        const s = ui.store.save;
        const card = s.cards[uid];
        if (!card) { close(); return; }
        const u = upgradeOf(card);
        const cost = upgradeCost(card);
        const charms = heldOf(s, T.upgrade.charm);                  // (Forge Charms: a count)
        if (!charms) charm = false;
        const mat = cost ? upgradeMaterial(s, cost.element, cost.material) : null;
        const mats = cost && mat ? heldOf(s, mat.id) : 0;
        const matId = mat?.id || cost?.material;                    // (an event's card: its event's own material, held or not)
        const pic = cardEl(card, { size: 'full', cls: fx ? `up-card up-card--${fx.ok ? 'win' : 'fail'}` : 'up-card' });
        const can = cost && s.coins >= cost.coins && mat && !busy;
        const why = !cost ? null : s.coins < cost.coins ? 'Not enough coins' : !mat ? (cost.material ? `Not enough ${CARDS[cost.material].name}.` : 'No material of its element') : null;
        fill(body,
            h('div', { class: 'up-stage' }, pic,
                fx ? h('div', { class: `up-burst up-burst--${fx.ok ? 'win' : 'fail'}`, 'aria-live': 'polite' },
                    fx.ok ? [h('b', null, `+${fx.to}`), h('span', { class: 'up-rays', 'aria-hidden': 'true' }, Array.from({ length: 8 }, () => h('i')))]
                        : [h('b', null, 'Failed')]) : null),
            h('div', { class: 'up-text' },
                h('h2', { class: 'head' }, `${CARDS[card.id].name}${u ? ` +${u}` : ''}`),
                pips(u),
                !cost ? h('p', { class: 'up-max' }, `At its highest: +${T.upgrade.max}`) : [
                    h('div', { class: 'up-step' }, h('span', null, `+${u}`), h('span', { class: 'up-arrow', 'aria-label': 'to' }), h('strong', null, `+${cost.to}`)),
                    gains(card, cost.to),
                    h('div', { class: 'up-chance', data: { chance: Math.round(luckyChance(s, upgradeChance(cost.to, charm, at, CARDS[card.id].rarity))) } },
                        h('span', { class: 'up-chance-n' }, pct(luckyChance(s, upgradeChance(cost.to, charm, at, CARDS[card.id].rarity)))),
                        h('span', { class: 'up-chance-bar' }, h('i', { style: { width: pct(luckyChance(s, upgradeChance(cost.to, charm, at, CARDS[card.id].rarity))) } }))),
                    h('div', { class: 'up-cost' },
                        h('span', { class: `up-pay ${s.coins >= cost.coins ? '' : 'is-short'}`.trim() }, icon('coin', 'Coins'), ` ${num(cost.coins)}`),
                        h('span', { class: `up-pay ${mat ? '' : 'is-short'}`.trim(), title: matId ? CARDS[matId].name : 'A material of its element' },
                            matId ? pix(`assets/art/${matId}.png`, CARDS[matId].name, 'up-mat')
                                : cost.element === 'any' ? 'any material' : icon(`el-${cost.element}-lg`, T.elementNames[cost.element]),
                            ` ${num(mats)}/1`),                   // (owned/needed, as everywhere)
                        // the Forge Charm, one more chip of the same kind: its picture and how many, tapped to use one
                        charms ? h('button', { type: 'button', class: `up-pay up-charm${charm ? ' is-on' : ''}`, 'aria-pressed': String(charm),
                            title: `${CARDS[T.upgrade.charm].name}: +${T.upgrade.charmPct}% (tap to use one)`, onClick: () => { if (busy) return; charm = !charm; draw(fx); } },
                            pix(`assets/art/${T.upgrade.charm}.png`, CARDS[T.upgrade.charm].name, 'up-mat'), ` ${num(charms)}${charm ? '/1' : ''}`,
                            h('i', null, `+${T.upgrade.charmPct}%`)) : null),
                    why ? h('p', { class: 'up-why' }, why) : null,
                ],
                h('div', { class: 'row row--wrap' },
                    cost ? button(`Upgrade to +${cost.to}`, async () => {
                        if (busy) return;                     // (one try at a time: a double tap pays once)
                        busy = true;
                        draw(fx);
                        let out = null;
                        try { out = await ui.ask({ type: 'upgrade', uid, ...(at === 'forge' ? {} : { at }), ...(charm ? { charm: true } : {}) }); }
                        finally { busy = false; }
                        draw(out || null);
                    }, { cls: 'btn--go up-go', disabled: !can }) : null,
                    button('Close', () => close()))));
    };
    draw();
}

/** Upgrade: every equipment held (`kind` 'blessing': every blessing, at the Magic shop), the most upgraded first.
 *  `onPick(uid)`: what a press on one does (default: its upgrade sheet); `picked`: the one shown picked. */
export function upgradeTab(ui, { kind = 'equipment', at = 'forge', onPick = null, picked = null } = {}) {
    const s = ui.store.save;
    const items = Object.values(s.cards).filter((card) => isUpgradable(card) && CARDS[card.id].kind === kind);
    if (!items.length) return h('div', { class: 'panel panel--call' }, h('p', { class: 'head' }, kind === 'blessing' ? 'No blessings yet' : 'No equipment yet'));
    const pick = onPick || ((uid) => openUpgrade(ui, uid, { at }));
    return h('div', { class: 'up-grid' }, filteredGrid(items, upView, (card) => pickCard(card, { uid: uidOf(card), on: uidOf(card) === picked, onClick: () => pick(uidOf(card)) }),
        { levelName: 'Upgrade' }));
}

const wait = (ms) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));
/** The forge's big picture: its fire burning (a flicker loop in css/forge.css), or its moment: the hammer coming down. */
const forgePic = (hot) => h('div', { class: `work-pic forge-pic${hot ? ' is-hot' : ''}`, role: 'img', 'aria-label': 'The forge' });
// what is picked, kept while the game is open (the window is drawn anew after every move)
const craftSt = { pick: null, n: 1, just: null };
const upSt = { pick: null, n: 1, just: null, uid: null, charm: false, fx: null };
let upRedraw = null;                       // (the Upgrade window's, for the charm's tap)
const drawn = { craft: '', up: '' };      // what each window showed of the save when it was last drawn (see onSync)
/** The recipes the Craft tab lists for a save, in the tuning file's order. */
const listed = (s) => Object.keys(T.recipes).filter((id) => recipeListed(s, id, now()));

function craftWork(ui, tabs) {
    const makes = (id) => CARDS[T.recipes[id].makes];
    return workScreen(ui, {
        st: craftSt,
        cls: 'forge-work forge-craft',
        ids: listed,
        none: 'Find materials to see recipes.',
        ins: (s, id) => recipeState(s, id).needs.map((n) => {
            const slot = workSlot(n.have >= n.need, workThing(s, n.id, `${num(n.have)}/${num(n.need)}`));
            slot.dataset.card = n.id;
            return slot;
        }),
        can: (s, id) => (recipeState(s, id).ok ? 1 : 0),
        card: (s, id) => designEl(makes(id), { onClick: () => showDesign(ui, makes(id)) }),
        pickCard: (s, id) => { const el = designEl(makes(id)); el.dataset.recipe = id; return el; },
        work: (s, id, hot) => forgePic(hot),
        // (a recipe that costs coins: its price on the button, as the Upgrade tab's)
        verb: (s, id) => {
            const coins = recipeState(s, id).coins;
            return coins ? [h('span', { class: `forge-price${s.coins >= coins ? '' : ' is-short'}` }, icon('coin', 'Coins'), ` ${num(coins)}`), ' Craft'] : 'Craft';
        },
        go: async (id) => {
            const out = await ui.ask({ type: 'craft', recipe: id });
            if (out) { await wait(650); showMade(ui, out.cards); }
            return out;
        },
        before: () => tabs,
        after: (s) => { drawn.craft = craftLook(s); return null; },
    });
}

/** The equipment picked at the Upgrade tab, in the work window: it, its material and a Forge Charm in; it at its next + out. */
function upgradeWork(ui) {
    const left = (s) => s.cards[upSt.uid];
    return workScreen(ui, {
        st: upSt,
        cls: 'forge-work forge-upwork',
        ids: (s) => (left(s) ? [upSt.uid] : []),
        ins: (s) => {
            const card = left(s);
            const cost = upgradeCost(card);
            const fx = upSt.fx && upSt.fx.uid === upSt.uid && Date.now() - upSt.fx.at < 2500 ? upSt.fx : null;
            const it = h('div', { class: 'work-need is-ok forge-up-card' },
                cardEl(card, { cls: fx ? `up-card up-card--${fx.ok ? 'win' : 'fail'}` : 'up-card' }),
                fx ? h('div', { class: `up-burst up-burst--${fx.ok ? 'win' : 'fail'}`, 'aria-live': 'polite' },
                    fx.ok ? [h('b', null, `+${fx.to}`), h('span', { class: 'up-rays', 'aria-hidden': 'true' }, Array.from({ length: 8 }, () => h('i')))]
                        : [h('b', null, 'Failed')]) : null);
            if (!cost) return [it];
            const mat = upgradeMaterial(s, cost.element, cost.material);
            const charms = heldOf(s, T.upgrade.charm);              // (Forge Charms: a count)
            if (!charms) upSt.charm = false;
            const matSlot = mat ? workSlot(true, workThing(s, mat.id, `${num(heldOf(s, mat.id))}/1`))
                : cost.material ? workSlot(false, workThing(s, cost.material, '0/1'))          // (an event's card: its event's own material)
                : workSlot(false, h('div', { class: 'forge-nomat', title: cost.element === 'any' ? 'any material' : T.elementNames[cost.element] },
                    cost.element === 'any' ? '?' : icon(`el-${cost.element}-lg`, T.elementNames[cost.element]), h('span', null, '0/1')));
            matSlot.classList.add('forge-up-mat');
            // the Forge Charm, tapped to use one (+charmPct%)
            const charm = charms ? h('button', { type: 'button', class: `work-need forge-charm${upSt.charm ? ' is-ok is-on' : ''}`, 'aria-pressed': String(upSt.charm),
                title: `${CARDS[T.upgrade.charm].name}: +${T.upgrade.charmPct}%`, onClick: (e) => { if (e.currentTarget.closest('.is-working')) return; upSt.charm = !upSt.charm; upRedraw?.(); } },
                workThing(s, T.upgrade.charm, upSt.charm ? `${num(charms)}/1` : `x${num(charms)}`)) : null;
            return [it, matSlot, charm].filter(Boolean);
        },
        can: (s) => {
            const card = left(s);
            const cost = card && upgradeCost(card);
            return cost && s.coins >= cost.coins && upgradeMaterial(s, cost.element, cost.material) ? 1 : 0;
        },
        card: (s) => {
            const card = left(s);
            const cost = upgradeCost(card);
            // (just made: the card as it is now; else its next + to come)
            const won = upSt.fx && upSt.fx.ok && upSt.fx.uid === upSt.uid && Date.now() - upSt.fx.at < 2500;
            return cardEl(cost && !won ? { ...card, u: cost.to } : card, { cls: 'up-next' });
        },
        work: (s, id, hot) => forgePic(hot),
        verb: (s) => {
            const cost = upgradeCost(left(s));
            if (!cost) return `+${T.upgrade.max}`;
            return [h('span', { class: `forge-price${s.coins >= cost.coins ? '' : ' is-short'}` }, icon('coin', 'Coins'), ` ${num(cost.coins)}`), ` Upgrade to +${cost.to}`];
        },
        go: async (uid) => {
            const charm = upSt.charm;
            const out = await ui.ask({ type: 'upgrade', uid, ...(charm ? { charm: true } : {}) });
            if (out) upSt.fx = { uid, ok: !!out.ok, to: out.to, at: Date.now() };
            return out && out.ok ? out : null;            // (failed: nothing new comes out)
        },
        after: (s) => {
            drawn.up = upLook(s);
            const card = left(s);
            const cost = upgradeCost(card);
            if (!cost) return h('p', { class: 'up-max' }, `At its highest: +${T.upgrade.max}`);
            const chance = luckyChance(s, upgradeChance(cost.to, upSt.charm, 'forge', CARDS[card.id].rarity));
            return h('div', { class: 'up-chance forge-chance', data: { chance: Math.round(chance) } },
                h('span', { class: 'up-chance-n' }, pct(chance)), h('span', { class: 'up-chance-bar' }, h('i', { style: { width: pct(chance) } })));
        },
    });
}

// what a window shows of the save, to draw it again only when that changed (a server answer comes often: cards swapped
// for new ones each time blink)
const craftLook = (s) => listed(s).map((id) => `${id}:${recipeState(s, id).needs.map((n) => n.have).join()}`).join('|') + `|${s.coins}`;
function upLook(s) {
    const card = s.cards[upSt.uid];
    const cost = card && upgradeCost(card);
    const mat = cost && upgradeMaterial(s, cost.element, cost.material);
    return JSON.stringify([card, s.coins, mat?.id, mat && heldOf(s, mat.id), heldOf(s, T.upgrade.charm)]);
}
const shape = (el) => el.outerHTML.replace(/--fit: [\d.]+;\s?/g, '').replace(/ style=""/g, '');

export function forgeScreen(ui) {
    const sub = ui.route[1] === 'upgrade' ? 'upgrade' : 'craft';
    const tab = (id, label) => h('button', { type: 'button', class: `seg-b ${sub === id ? 'is-on' : ''}`, onClick: () => ui.go(id === 'craft' ? 'forge' : 'forge/upgrade') }, label);
    const tabs = h('div', { class: 'seg forge-tabs' }, tab('craft', 'Craft'), tab('upgrade', 'Upgrade'));
    // (it keeps itself up to date where it is, but not while its moment plays: the window draws itself after it)
    const idle = (el) => !el.querySelector('.is-working') && !el.classList.contains('is-working');
    if (sub === 'craft') {
        const work = craftWork(ui, tabs);
        const onSync = () => { if (craftLook(ui.store.save) !== drawn.craft && idle(work.el)) work.redraw(); };
        return { el: h('section', { class: 'screen forge-screen' }, work.el), inPlace: true, onSync };
    }
    const el = h('section', { class: 'screen forge-screen forge-up' });
    let work = null, grid = null;
    const gridOf = () => upgradeTab(ui, { picked: upSt.uid, onPick: (uid) => {
        if (upSt.uid === uid) return;                 // (already shown: drawing it anew would let a second paid try in)
        if (work?.el.classList.contains('is-working')) return;
        upSt.uid = uid; upSt.charm = false; upSt.fx = null;
        draw();
        work?.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } });
    const draw = () => {
        if (upSt.uid && !ui.store.save.cards[upSt.uid]) upSt.uid = null;
        work = upSt.uid ? upgradeWork(ui) : null;
        work?.el.classList.remove('screen');
        grid = gridOf();
        fill(el, tabs, work?.el, grid);
    };
    upRedraw = () => work?.redraw();
    draw();
    const onSync = () => {
        if (upSt.uid && !ui.store.save.cards[upSt.uid]) { draw(); return; }
        const fresh = gridOf();
        if (shape(fresh) !== shape(grid)) { grid.replaceWith(fresh); grid = fresh; }
        if (work && upLook(ui.store.save) !== drawn.up && idle(work.el)) work.redraw();
    };
    return { el, inPlace: true, onSync };
}
