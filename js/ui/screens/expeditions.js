// Expeditions: send spare creatures away for a while; each comes back with an equipment or a blessing
// of its own element.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf, gotCard } from '../../game/cards.js';
import { squadUids } from '../../game/ops.js';
import { tierOf, returnsAt, awayUids, oddsOf, luckOf } from '../../game/expeditions.js';
import { h, button, duration } from '../dom.js';
import { t as say, said } from '../../lang/index.js';
import { now } from '../platform.js';
import { cardEl, socket } from '../card.js';
import { loadoutRows, loadoutOfTrip, againOps } from '../loadouts.js';

// what goes: the creatures of the loadout pressed (they are chosen only through a loadout), and the duration
const pick = { tier: T.expedition.tiers[0].id, cards: new Set() };

/** "12 s", "25 min", "1 h 20 min": how long is left. */
export const timeLeft = (ms) => (ms < 60000 ? `${Math.max(1, Math.ceil(ms / 1000))} s` : duration(ms));

/**
 * What came back, face up (several trips: every card as a tile, the best first, as the packs opened at once).
 * 'Send again': the same creatures on the same length (js/ui/loadouts.js againOps), when they can go.
 */
function showLoot(ui, cards, trips) {
    const save = ui.store.save;
    const again = againOps(save, trips);
    const many = trips.length > 1;
    const order = (c) => RARITY[CARDS[gotCard(save, c)?.id]?.rarity]?.order ?? 0;
    if (many) cards = [...cards].sort((a, b) => order(b) - order(a));
    const resend = () => {
        let sent = 0;
        for (const op of again) { if (!ui.act(op)) break; sent++; }
        if (sent) close();
    };
    const close = ui.modal(h('div', { class: 'opening' },
        h('h2', { class: 'head' }, many ? `Back from ${trips.length} expeditions` : 'Back from the expedition'),
        h('div', { class: `opening-cards ${many ? 'opening-cards--many' : ''}`.trim() }, cards.map((c) => cardEl(gotCard(save, c), many ? { size: 'tile', badge: c.isNew ? 'New' : null } : { badge: c.isNew ? 'New' : null, cls: 'card--flip' }))),
        h('div', { class: 'row row--center' },
            again.length ? button(again.length > 1 ? `Send again (${again.length})` : 'Send again', resend, { cls: 'btn--go exp-again' }) : null,
            button('Done', () => close(), { cls: again.length ? 'exp-done' : 'btn--go exp-done' }))),
    { cls: 'sheet--wide' });
}

let claiming = false;
/** Collects these trips (one request for several, as packs opened at once) and shows what came back. */
async function claim(ui, trips) {
    if (claiming || !trips.length) return;
    claiming = true;
    let rs;
    try {
        rs = trips.length === 1 ? [await ui.ask({ type: 'claimExpedition', no: trips[0].no })]
            : await ui.askMany(trips.map((e) => ({ type: 'claimExpedition', no: e.no })));
    } finally { claiming = false; }
    const back = trips.filter((_, i) => rs?.[i]);
    if (back.length) showLoot(ui, rs.filter(Boolean).flatMap((r) => r.cards || []), back);
}

/** Every trip that is back, collected at once (a tap on the signpost while it shows '!'; Collect all). */
export const collectBack = (ui) => claim(ui, ui.store.save.expeditions.filter((e) => returnsAt(e) <= now()));

/** The signpost: expeditions. */
export function tripsScreen(ui) {
    const part = expeditionsPart(ui);
    return { el: h('section', { class: 'screen play' }, part.el), onTick: part.onTick };
}

function expeditionsPart(ui) {
    const s = ui.store.save;
    const busy = new Set([...squadUids(s), ...awayUids(s)]);
    const spare = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature' && !busy.has(uidOf(c)));
    for (const uid of [...pick.cards]) if (!spare.some((c) => uidOf(c) === uid)) pick.cards.delete(uid);
    const free = T.expedition.slots - s.expeditions.length;
    const timers = [];
    const collect = async (e, btn) => {
        btn.disabled = true;
        await claim(ui, [e]);
        btn.disabled = false;
    };
    const back = s.expeditions.filter((e) => returnsAt(e) <= now()).length;

    // a trip is shown on its loadout (Out · time, then Collect there); one whose creatures are in no loadout
    // (sent before loadouts, or its loadout changed since) gets a row of its own
    const others = s.expeditions.filter((e) => loadoutOfTrip(s, e) < 0).map((e) => {
        const time = h('span', { class: 'exp-time' });
        const claim = button('Collect', () => collect(e, claim), { cls: 'btn--go' });
        const update = () => {
            const ms = returnsAt(e) - now();
            claim.hidden = ms > 0;
            time.hidden = ms <= 0;
            time.textContent = say('{time} left', { time: timeLeft(ms) }, 'trip');
        };
        timers.push(update);
        update();
        return h('div', { class: 'exp' },
            h('span', { class: 'exp-socks' }, e.cards.map((uid) => socket(s.cards[uid], 'creature'))),
            h('span', { class: 'exp-name' }, tierOf(e.tier).name), time, claim);
    });

    const send = button('Send', () => {
        if (ui.act({ type: 'startExpedition', tier: pick.tier, cards: [...pick.cards] })) { pick.cards.clear(); }
    }, { cls: 'btn--go btn--big', disabled: !pick.cards.size });
    // the loadouts: one press picks the creatures of one that can go now
    const loadouts = loadoutRows(ui, {
        chosen: pick.cards, noSlot: free <= 0, left: timeLeft, onCollect: collect,
        onChoose: (can, l, i) => {
            pick.cards = new Set(can);
            if (can.length < l.length) ui.toast(`${l.length - can.length} of Loadout ${i + 1} cannot go now (in your squad or out).`);
            ui.refresh();
        },
    });
    timers.push(loadouts.onTick);
    // (and how often each one chosen brings a Rare back on this trip: rarer, higher-level creatures more)
    const odds = [...pick.cards].map((uid) => `${Math.round(100 * (oddsOf(pick.tier, luckOf(s.cards[uid]), CARDS[s.cards[uid].id].element).find(([r]) => r === 'rare')?.[1] || 0))}%`);

    // one panel, in the order it is done: how long, which loadout, Send
    return {
        el: h('div', { class: 'panel exp-panel' },
            // (the sheet's title says Expeditions: here only how many are out)
            h('div', { class: 'row exp-top' }, h('p', { class: 'mode-when' }, `${s.expeditions.length} of ${T.expedition.slots} out`),
                // two or more back: all collected with one press (as the packs' 'Open N at once')
                back > 1 ? button(`Collect all (${back})`, (ev) => { ev.currentTarget.disabled = true; collectBack(ui); }, { cls: 'btn--go exp-all' }) : null),
            free > 0 ? h('div', { class: 'exp-tiers', role: 'group', 'aria-label': 'How long' }, T.expedition.tiers.map((t) =>
                h('button', { type: 'button', class: `chip chip--tall exp-tier ${t.id === pick.tier ? 'is-on' : ''}`, 'aria-pressed': String(t.id === pick.tier), onClick: () => { pick.tier = t.id; ui.refresh(); } },
                    // (on a phone only the first word: "Short", "Long", "Far")
                    h('strong', { title: t.name }, say(t.name.split(' ')[0], null, 'trip'), h('span', { class: 'exp-more' }, t.name.includes(' ') ? said(` ${say(t.name.slice(t.name.indexOf(' ') + 1), null, 'trip')}`) : '')), h('span', { class: 'exp-info' }, say('{time} · ', { time: duration(t.ms) }, 'trip'), h('span', { class: 'exp-rare' }, `x${t.rarePct / 100}`))))) : null,
            // (no words on how: the length chips show the time and the Rare chance, a loadout is pressed, Send)
            free > 0 || back ? null : h('p', { class: 'plain exp-how' }, `All ${T.expedition.slots} expeditions are out: a loadout can go when one is back.`),
            loadouts.el,
            others.length ? h('div', { class: 'exps' }, others) : null,
            free > 0 ? h('div', { class: 'row send-bar exp-send' }, send,
                h('span', { class: 'plain exp-count' }, `${pick.cards.size} of ${T.expedition.maxCards} chosen`,
                    odds.length ? h('small', { class: 'exp-luck', title: 'The chance of a Rare item, for each creature chosen' }, say('Rare {odds}', { odds: odds.join(' · ') }, 'trip')) : null)) : null),
        onTick() { for (const update of timers) update(); },
    };
}
