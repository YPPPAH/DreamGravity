// The Forge, two tabs. Craft: what can be made there, each recipe one short row: the card it makes, small
// (a press shows it full size), its name, the materials it takes with how many are held, and the button
// that makes it. Upgrade: the player's equipment (blessings are upgraded at the Magic shop: js/ui/magic.js); a press on one opens its upgrade: what
// the next + costs, its chance, a Forge Charm to raise it, and the button. (The rules: js/data/tuning.js.)
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { recipeState, upgradeMaterial } from '../../game/ops.js';
import { isUpgradable, upgradeOf, upgradeCost, upgradeChance, valueOf, uidOf, exactStatsOf, statKeys, gotCard, heldOf } from '../../game/cards.js';
import { filteredGrid } from './cards.js';
import { h, button, pix, num, icon, fill } from '../dom.js';
import { cardEl, designEl, pickCard } from '../card.js';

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
        const mat = cost ? upgradeMaterial(s, cost.element) : null;
        const mats = cost && mat ? heldOf(s, mat.id) : 0;
        const pic = cardEl(card, { size: 'full', cls: fx ? `up-card up-card--${fx.ok ? 'win' : 'fail'}` : 'up-card' });
        const can = cost && s.coins >= cost.coins && mat && !busy;
        const why = !cost ? null : s.coins < cost.coins ? 'Not enough coins' : !mat ? 'No material of its element' : null;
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
                    h('div', { class: 'up-chance', data: { chance: Math.round(upgradeChance(cost.to, charm, at, CARDS[card.id].rarity)) } },
                        h('span', { class: 'up-chance-n' }, pct(upgradeChance(cost.to, charm, at, CARDS[card.id].rarity))),
                        h('span', { class: 'up-chance-bar' }, h('i', { style: { width: pct(upgradeChance(cost.to, charm, at, CARDS[card.id].rarity)) } }))),
                    h('div', { class: 'up-cost' },
                        h('span', { class: `up-pay ${s.coins >= cost.coins ? '' : 'is-short'}`.trim() }, icon('coin', 'Coins'), ` ${num(cost.coins)}`),
                        h('span', { class: `up-pay ${mat ? '' : 'is-short'}`.trim(), title: mat ? CARDS[mat.id].name : 'A material of its element' },
                            mat ? pix(`assets/art/${mat.id}.png`, CARDS[mat.id].name, 'up-mat')
                                : cost.element === 'any' ? 'any material' : icon(`el-${cost.element}-lg`, T.elementNames[cost.element]),
                            ` ${num(mats)}/1`),                   // (owned/needed, as everywhere)
                        // the Forge Charm, one more chip of the same kind: its picture and how many, tapped to use one
                        charms ? h('button', { type: 'button', class: `up-pay up-charm${charm ? ' is-on' : ''}`, 'aria-pressed': String(charm),
                            title: `${CARDS[T.upgrade.charm].name}: +${T.upgrade.charmPct}% (tap to use one)`, onClick: () => { charm = !charm; draw(); } },
                            pix(`assets/art/${T.upgrade.charm}.png`, CARDS[T.upgrade.charm].name, 'up-mat'), ` ${num(charms)}${charm ? '/1' : ''}`,
                            h('i', null, `+${T.upgrade.charmPct}%`)) : null),
                    why ? h('p', { class: 'up-why' }, why) : null,
                ],
                h('div', { class: 'row row--wrap' },
                    cost ? button(`Upgrade to +${cost.to}`, async () => {
                        busy = true;
                        const out = await ui.ask({ type: 'upgrade', uid, ...(at === 'forge' ? {} : { at }), ...(charm ? { charm: true } : {}) });
                        busy = false;
                        draw(out || null);
                    }, { cls: 'btn--go up-go', disabled: !can }) : null,
                    button('Close', () => close()))));
    };
    draw();
}

/** Upgrade: every equipment held (`kind` 'blessing': every blessing, at the Magic shop), the most upgraded first. */
export function upgradeTab(ui, { kind = 'equipment', at = 'forge' } = {}) {
    const s = ui.store.save;
    const items = Object.values(s.cards).filter((card) => isUpgradable(card) && CARDS[card.id].kind === kind);
    if (!items.length) return h('div', { class: 'panel panel--call' }, h('p', { class: 'head' }, kind === 'blessing' ? 'No blessings yet' : 'No equipment yet'));
    return h('div', { class: 'up-grid' }, filteredGrid(items, upView, (card) => pickCard(card, { uid: uidOf(card), onClick: () => openUpgrade(ui, uidOf(card), { at }) }),
        { levelName: 'Upgrade' }));
}

export function forgeScreen(ui) {
    const sub = ui.route[1] === 'upgrade' ? 'upgrade' : 'craft';
    const tab = (id, label) => h('button', { type: 'button', class: `seg-b ${sub === id ? 'is-on' : ''}`, onClick: () => ui.go(id === 'craft' ? 'forge' : 'forge/upgrade') }, label);
    const tabs = h('div', { class: 'seg forge-tabs' }, tab('craft', 'Craft'), tab('upgrade', 'Upgrade'));
    if (sub === 'upgrade') return { el: h('section', { class: 'screen forge-up' }, tabs, upgradeTab(ui)) };
    const s = ui.store.save;
    const recipes = Object.keys(T.recipes).map((id) => {
        const state = recipeState(s, id);
        const make = button('Craft', async () => {
            make.disabled = true;
            const out = await ui.ask({ type: 'craft', recipe: id });
            if (out) showMade(ui, out.cards); else make.disabled = false;
        }, { cls: state.ok ? 'btn--go recipe-btn' : 'recipe-btn', disabled: !state.ok, title: state.ok ? `Make ${CARDS[state.makes].name}` : 'You do not hold every material yet' });
        const def = CARDS[state.makes];
        return h('div', { class: `recipe ${state.ok ? 'is-ready' : ''}`.trim(), data: { recipe: id, ready: state.ok ? '1' : '0' } },
            h('button', { type: 'button', class: 'recipe-makes', onClick: () => showDesign(ui, def), 'aria-label': `${def.name}: see the card` }, designEl(def)),
            h('div', { class: 'recipe-body' },
                h('h3', { class: 'head head--small recipe-title' }, def.name),
                h('div', { class: 'recipe-needs' }, state.needs.map((n) => h('div', { class: `recipe-need ${n.have >= n.need ? 'is-ok' : ''}`.trim(), data: { card: n.id }, title: CARDS[n.id].name },
                    pix(`assets/art/${n.id}.png`, CARDS[n.id].name),
                    h('span', { class: 'recipe-count', 'aria-label': `${CARDS[n.id].name}: ${num(n.have)} of ${num(n.need)}` }, `${num(n.have)}/${num(n.need)}`)))),
                make));
    });
    return { el: h('section', { class: 'screen forge-craft' }, tabs, h('div', { class: 'forge' }, recipes)) };
}
