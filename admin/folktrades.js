// The stats page's "Townsfolk trades" (part 70, beside the townsfolk's own: 56): every trade the townsfolk may offer a
// player, and what each pays: the requests (things asked, how many, their coins), the quests (tasks and goals), and the
// gift drawn besides (js/game/bonus.js), by the player level. The owner, 2026-12-30: "the available trades". Worked out
// from the game's own tables (T.folk, T.bonus), so it is always what the game does.
import { CARDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { FOLK, person, askCoins } from '../js/game/folk.js';
import { partFrom } from '../js/game/bonus.js';
import { PICK_IDS, pickPrice } from '../js/game/pickaxes.js';
import { art, esc, grid, num, rows } from './view.js';

const F = () => T.folk, B = () => T.bonus;
const range = (lo, hi) => (lo === hi ? num(lo) : `${num(lo)}–${num(hi)}`);
const nameOf = (id) => CARDS[id]?.name || id;
/** Where a thing asked for comes from, as js/game/folk.js canGet: the place that must be open. */
const fromOf = (id) => { const c = CARDS[id]; return c.kind === 'fish' ? (c.water === 'river' ? 'River' : 'Lake') : c.source === 'water' ? 'Lake' : c.source === 'river' ? 'River' : 'Forest'; };
/** A thing asked for: its picture, how many, the coins. */
function thing(id) {
    const [lo, hi] = F().ask.count[CARDS[id].rarity] || [1, 1];
    return `<span class="ft-thing" title="${esc(`${nameOf(id)}: ${range(lo, hi)}, from the ${fromOf(id)}`)}">${art(id)}<small>x${range(lo, hi)}</small><small class="ft-coins">${range(askCoins(id, lo), askCoins(id, hi))}</small></span>`;
}
const KIND = { pick: 'Some of the next pickaxe\'s things', ore: 'Ores', geode: 'A geode', dust: 'Stardust', pack: 'A pack' };
const KIND_WHEN = { pick: 'Mountains open, a pickaxe still to make, one of its things open at the player level', ore: 'Mountains open (level 16)', geode: 'Mountains open (level 16)', dust: 'Magic tower open (level 9)', pack: 'always' };

export const folkTradesPart = () => {
    const P = F().people, asks = FOLK.filter((id) => P[id].asks?.length), quests = FOLK.filter((id) => P[id].quests?.length);
    const w = B().weights, sum = Object.values(w).reduce((a, b) => a + b, 0);
    const askRows = asks.map((id) => ({ id, name: P[id].name, job: P[id].job, n: P[id].asks.length, things: P[id].asks }));
    const questRows = quests.flatMap((id) => P[id].quests.map((task) => ({ id, name: P[id].name, job: P[id].job, task, title: T.bingo.tasks[task]?.name || task, pic: T.bingo.tasks[task]?.pic, goal: F().quest.goals[task] })));
    const oreLine = (list) => list.map(([lv, id, lo, hi]) => `<span class="ft-ore" title="${esc(nameOf(id))}">${art(id)}<small>LV ${lv}: ${esc(nameOf(id))} x${range(lo, hi)}</small></span>`).join('');
    // (each pickaxe still to make: its things, the player level each may be a gift from, how many: js/game/bonus.js partFrom)
    const pickLine = (pick) => `<span class="ft-ore" title="${esc(`${T.pickaxes.tiers[pick].name} next`)}"><img class="art" src="assets/art/gear-pick_${pick}.png" alt=""><small>${esc(T.pickaxes.tiers[pick].name)} next</small></span>`
        + Object.entries(pickPrice(pick).needs).map(([id, n]) => { const lv = partFrom(id), x = `${esc(nameOf(id))} x${num(Math.max(1, Math.ceil(n / B().pickShare)))}`;
            return `<span class="ft-ore" title="${esc(nameOf(id))}">${art(id)}<small>${Number.isFinite(lv) ? `LV ${lv}: ${x}` : `Never: ${x}`}</small></span>`; }).join('');
    return `<p class="lead">Each day a player is offered <b>${F().asks}</b> requests and <b>${F().quests}</b> quests, drawn from these (only what the places open to them can give)</p>
    <p class="sub">Requests: bring things, get paid</p>
    ${grid('foltrades', { by: 'name', list: askRows, cols: [
        { k: 'name', n: 'Person', show: (r) => `<span class="lab"><img class="ic" src="assets/folk/mark-ask.png" alt=""><span>${esc(r.name)} <small>${esc(r.job)}</small></span></span>` },
        { k: 'things', n: 'May ask for (how many, coins paid)', by: (r) => r.n, show: (r) => `<span class="ft-things">${r.things.filter((id) => CARDS[id]).map(thing).join('')}</span>` }] })}
    <p class="quiet">Pay for a request: the coins shown (${F().ask.coinsPct}% of the things' worth), ${F().ask.xpPct}% of the player's level in player XP, and a gift (below). How many, by rarity: ${Object.entries(F().ask.count).map(([r, [lo, hi]]) => `${esc(r)} ${range(lo, hi)}`).join(' · ')}.</p>
    <p class="sub">Quests: do a task, get paid</p>
    ${grid('folquests', { by: 'name', list: questRows, cols: [
        { k: 'name', n: 'Person', show: (r) => `<span class="lab"><img class="ic" src="assets/folk/mark-quest.png" alt=""><span>${esc(r.name)} <small>${esc(r.job)}</small></span></span>` },
        { k: 'title', n: 'Task', show: (r) => `<span class="lab">${r.pic ? `<img class="art" src="${esc(r.pic)}" alt="">` : ''}<span>${esc(r.title)}</span></span>` },
        { k: 'goal', n: 'How many', show: (r) => num(r.goal) }] })}
    <p class="quiet">Pay for a quest: ${num(F().quest.coins)} coins + ${num(F().quest.coinsPerLevel)} a player level (level 20: ${num(F().quest.coins + F().quest.coinsPerLevel * 20)}), ${F().quest.xpPct}% of the player's level in player XP, and a gift. ${esc(T.bingo.tasks.cave.name)} counts a fight of the Cave, the Deep or the Daily Hunt as it ends, won or lost (given up: lost), not as it begins (the owner, 2026-12-31); the bingo's square too.</p>
    <p class="sub">The gift each one pays besides, in % (the Mountains' orders pay one too)</p>
    ${rows(Object.entries(w).map(([k, v]) => ({ lab: `<span>${KIND[k]} <small>${KIND_WHEN[k]}</small></span>`, v: Math.round((v / sum) * 100) })), 'min(300px, 45vw)')}
    <p class="quiet">The share of each when all are open to the player; a kind not open yet is left out and the others share its part. A pack: the player's pack of the day (an order's: its own; ${Object.values(T.folk.people).filter((p) => p.packs).map((p) => `${esc(p.name)}'s: ${p.packs.map(([lv, id]) => `${esc(T.packs[id]?.name || id)} from level ${lv}`).join(', then ')}`).join('; ')}). Stardust: ${num(B().dust[0])} + ${B().dust[1]} a player level. The pickaxe's things: a third of one thing it takes, rounded up, one the player is short of first, of those whose ore the player level has opened (below; none: the kind is left out). Each gift is drawn as the player's day begins (an order's, as it is drawn) and kept for the day.</p>
    <p class="quiet">Ores and geodes go by the player level: one of the ${B().recent} newest rows open to it.</p>
    <div class="ft-ores">${oreLine(B().ores)}</div><div class="ft-ores">${oreLine(B().geodes)}</div>
    <p class="quiet">The pickaxe's things go by the player level too, as the ores do (the owner, 2026-12-31): each by its ore's row above (an ingot by what it is smelted from, a Wood Log with the first row). The deep floors' things have no row: never a gift.</p>
    ${PICK_IDS.filter((id) => pickPrice(id)).map((id) => `<div class="ft-ores">${pickLine(id)}</div>`).join('')}`;
};
