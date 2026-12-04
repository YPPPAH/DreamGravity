// Expeditions: send spare creatures away for a while; each comes back with an equipment or a blessing
// of its own element.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { levelOf, valueOf, uidOf } from '../../game/cards.js';
import { squadUids, teamsWith } from '../../game/ops.js';
import { tierOf, returnsAt, awayUids } from '../../game/expeditions.js';
import { h, button, icon, pix, num, duration } from '../dom.js';
import { now } from '../platform.js';
import { cardEl, socket } from '../card.js';

const pick = { tier: T.expedition.tiers[0].id, cards: new Set() };

/** "12 s", "25 min", "1 h 20 min": how long is left. */
export const timeLeft = (ms) => (ms < 60000 ? `${Math.max(1, Math.ceil(ms / 1000))} s` : duration(ms));

function showLoot(ui, cards) {
    const save = ui.store.save;
    const close = ui.modal(h('div', { class: 'opening' },
        h('h2', { class: 'head' }, 'Back from the expedition'),
        h('div', { class: 'opening-cards' }, cards.map((c) => cardEl(save.cards[c.uid], { badge: c.isNew ? 'New' : null, cls: 'card--flip' }))),
        h('div', { class: 'row row--center' }, button('Done', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}

/** The signpost: expeditions. */
export function tripsScreen(ui) {
    const part = expeditionsPart(ui);
    return { el: h('section', { class: 'screen play' }, part.el), onTick: part.onTick };
}

function expeditionsPart(ui) {
    const s = ui.store.save;
    const busy = new Set([...squadUids(s), ...awayUids(s)]);
    const spare = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature' && !busy.has(uidOf(c))).sort((a, b) => valueOf(a) - valueOf(b));
    for (const uid of [...pick.cards]) if (!spare.some((c) => uidOf(c) === uid)) pick.cards.delete(uid);
    const free = T.expedition.slots - s.expeditions.length;
    const timers = [];

    const running = s.expeditions.map((e) => {
        const time = h('span', { class: 'exp-time' });
        const claim = button('Collect', async () => { claim.disabled = true; const r = await ui.ask({ type: 'claimExpedition', no: e.no }); claim.disabled = false; if (r) showLoot(ui, r.cards); }, { cls: 'btn--go' });
        const update = () => {
            const ms = returnsAt(e) - now();
            claim.hidden = ms > 0;
            time.hidden = ms <= 0;
            time.textContent = `${timeLeft(ms)} left`;
        };
        timers.push(update);
        update();
        return h('div', { class: 'exp' },
            h('span', { class: 'exp-socks' }, e.cards.map((uid) => socket(s.cards[uid], 'creature'))),
            h('span', { class: 'exp-name' }, tierOf(e.tier).name),
            time, claim);
    });

    const send = button('Send', () => {
        if (ui.act({ type: 'startExpedition', tier: pick.tier, cards: [...pick.cards] })) { pick.cards.clear(); ui.toast('They are on their way.'); }
    }, { cls: 'btn--go btn--big', disabled: !pick.cards.size });
    const rows = h('div', { class: 'pick-list' }, spare.map((c) => {
        const uid = uidOf(c);
        const def = CARDS[c.id];
        return h('button', { type: 'button', class: `pick-row ${pick.cards.has(uid) ? 'is-on' : ''}`, 'aria-pressed': String(pick.cards.has(uid)),
            onClick: () => {
                if (pick.cards.has(uid)) pick.cards.delete(uid);
                else if (pick.cards.size < T.expedition.maxCards) pick.cards.add(uid);
                else ui.toast(`An expedition takes ${T.expedition.maxCards} creatures at most.`);
                ui.refresh();
            } },
        pix(`assets/art/${def.id}.png`, '', 'thumb'),
        h('span', { class: 'pick-text' },
            h('span', { class: 'pick-name' }, icon(`el-${def.element}-lg`, T.elementNames[def.element]), ` ${def.name}`, h('span', { class: 'soft' }, ` #${c.n}`)),
            h('span', { class: 'pick-sub' }, `LV ${levelOf(c.xp)}  Value ${num(valueOf(c))}`)),
        // a creature of a team that is not in use may go: its team waits for it
        pick.cards.has(uid) ? h('span', { class: 'pick-where' }, 'Going') : teamsWith(s, uid).length ? h('span', { class: 'pick-where pick-where--soft' }, `Team ${teamsWith(s, uid).map((i) => i + 1).join(', ')}`) : null);
    }));

    return {
        el: h('div', null,
            h('div', { class: 'panel' },
                h('p', { class: 'mode-when' }, `${s.expeditions.length} of ${T.expedition.slots} out`),
                h('h1', { class: 'title' }, 'Expeditions'),
                h('p', { class: 'plain' }, 'Each creature you send brings back one equipment or blessing of its own element. Creatures in your squad stay home.'),
                running.length ? h('div', { class: 'exps' }, running) : null),
            free > 0 ? h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Send a new one'),
                h('div', { class: 'chips' }, T.expedition.tiers.map((t) =>
                    h('button', { type: 'button', class: `chip chip--tall ${t.id === pick.tier ? 'is-on' : ''}`, 'aria-pressed': String(t.id === pick.tier), onClick: () => { pick.tier = t.id; ui.refresh(); } },
                        h('strong', null, t.name), h('span', null, `${duration(t.ms)} · rare x${t.rarePct / 100}`)))),
                spare.length ? rows : h('p', { class: 'plain' }, 'You have no spare creatures. Packs give more; anything not in your squad can go.'),
                h('div', { class: 'row' }, send, h('span', { class: 'plain' }, `${pick.cards.size} of ${T.expedition.maxCards} chosen`))) : null),
        onTick() { for (const update of timers) update(); },
    };
}

