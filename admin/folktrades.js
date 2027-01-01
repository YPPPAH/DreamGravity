// The stats page's "Townsfolk trades" (part 70, beside the townsfolk's own: 56): every trade the townsfolk may offer a
// player, and what each pays: the requests (things asked, how likely, how many, and the things and packs they pay: the
// owner's ask of 2026-12-31), the quests (tasks and goals), and the gift drawn besides (js/game/bonus.js), by the player
// level. The owner, 2026-12-30: "the available trades". Worked out from the game's own tables (T.folk, T.bonus), so it is
// always what the game does.
import { CARDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { FOLK, person, askWorth, askKind, askTop, kindPack, randomPacks, payThings } from '../js/game/folk.js';
import { packCoins } from '../js/game/merchant.js';
import { partFrom } from '../js/game/bonus.js';
import { PICK_IDS, pickPrice } from '../js/game/pickaxes.js';
import { playerXpForNext } from '../js/game/player.js';
import { art, esc, grid, icon, num, packPic, rows } from './view.js';

const F = () => T.folk, B = () => T.bonus;
const range = (lo, hi) => (lo === hi ? num(lo) : `${num(lo)}–${num(hi)}`);
const nameOf = (id) => CARDS[id]?.name || id;
/** Where a thing asked for comes from, as js/game/folk.js canGet: the place that must be open. */
const fromOf = (id) => { const c = CARDS[id]; return c.kind === 'fish' ? (c.water === 'river' ? 'River' : 'Lake') : c.source === 'water' ? 'Lake' : c.source === 'river' ? 'River' : 'Forest'; };
/** A thing asked for: its picture, how many (the most with few held; more with a pile), what one is worth. */
function thing(id) {
    const hi = askTop(id, 0), A = F().ask;
    const says = `${nameOf(id)}: 1 to ${hi} (or ${A.share}% of those held, at most ${A.most}), from the ${fromOf(id)}; worth ${askWorth(id)} each`;
    return `<span class="ft-thing" title="${esc(says)}">${art(id)}<small>x${range(1, hi)}+</small><small class="ft-coins">${num(askWorth(id))}</small></span>`;
}
const KINDS = { fish: 'Fish', ore: 'Ores (those the Mining Pack holds)', material: 'Other materials' };
const packName = (id) => esc(T.packs[id]?.name || id);
/** The packs of a kind a request may pay, by the player level. */
const kindPacks = (kind) => F().ask.packs[kind].map(([lv, id]) => `${packName(id)}${lv > 1 ? ` from level ${lv}` : ''}`).join(', ');
/** A request worked out as the game draws it (js/game/folk.js askOf), for a player of `level` holding `held` of `id`
 *  and none of the person's others: the most it asks, and what that pays. */
function example(who, id, held, level) {
    const A = F().ask, n = askTop(id, held), worth = n * askWorth(id), share = (worth * A.packPct) / 100;
    const others = person(who).asks.filter((x) => x !== id && askWorth(x) > askWorth(id)).slice(0, A.kinds);
    const pack = kindPack(askKind(others[0] || id), level, share), k = share / packCoins(pack), more = Math.round((k % 1) * 100);
    const things = Object.entries(payThings(others, worth)).map(([x, k]) => `${num(k)} ${esc(nameOf(x))}`).join(' and ');
    return `${esc(person(who).name)}, a player of level ${level} holding ${num(held)} ${esc(nameOf(id))}, none of ${esc(others.map(nameOf).join(' or '))} and some of the rest: she asks 1 to ${num(n)}. ${num(n)} (worth ${num(worth)}) pay ${things}, and packs worth ${num(share)}: ${num(Math.floor(k))} ${packName(pack)}${more ? ` and a ${more}% chance of one more` : ''} (or, 1 time in ${A.randomOneIn}, as much in one of the ${Object.keys(randomPacks(share)).length} Pack Peddler packs it pays for).`;
}
/** What a person's requests may pay (as js/game/folk.js askOf): their other things, the packs of the kinds of their things
 *  (by the player level) or now and then a Pack Peddler pack, player XP up to T.folk.ask.xpPct % of a level, and a gift. */
function pays(who) {
    const kinds = [...new Set(person(who).asks.filter((id) => CARDS[id]).map(askKind))];
    const packs = kinds.flatMap((k) => F().ask.packs[k].map(([lv, id]) => `<span class="ft-pk" title="${packName(id)}${lv > 1 ? ` (from level ${lv})` : ''}">${packPic(id)}${lv > 1 ? `<small>LV ${lv}</small>` : ''}</span>`));
    return `<span class="ft-pays"><b>Pays:</b> their other things · ${packs.join('')} <small>(1 in ${F().ask.randomOneIn}: a Pack Peddler pack)</small> · ${icon('pxp')} up to ${F().ask.xpPct}% of a level · a gift</span>`;
}
/** What a quest pays (js/game/folk.js folkJobs): coins by the player level, player XP a share of a level, and a gift. */
const questXp = (task) => F().quest.xpPct[task] ?? 1;
const questPays = (task) => `<b>Pays:</b> ${icon('coin')} ${num(F().quest.coins)} + ${num(F().quest.coinsPerLevel)} a level · ${icon('pxp')} ${questXp(task)}% of a level · a gift`;
/** A quest's pay at a player level, in words. */
const questAt = (level) => `level ${level}: ${num(Math.max(5, Math.round((F().quest.coins + F().quest.coinsPerLevel * level) / 5) * 5))} coins, and ${[...new Set(Object.values(F().quest.xpPct))].sort((a, b) => a - b).map((p) => `${num(Math.round((playerXpForNext(level) * p) / 100))} XP (${p}%)`).join(' or ')}`;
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
    <p class="sub">Requests: bring things, get other things and packs</p>
    ${grid('foltrades', { by: 'name', list: askRows, first: 99, cls: 'ftg', cols: [
        { k: 'name', n: 'Person', show: (r) => `<span class="lab"><img class="ic" src="assets/folk/mark-ask.png" alt=""><span>${esc(r.name)} <small>${esc(r.job)}</small></span></span>` },
        { k: 'things', n: 'Asks for, and pays', by: (r) => r.n, show: (r) => `<span class="ft-things">${r.things.filter((id) => CARDS[id]).map(thing).join('')}</span>${pays(r.id)}` }] })}
    <p class="quiet">Under each thing: how many it may ask for, and (in gold) what one is worth.</p>
    <p class="quiet"><b>Which thing:</b> of the person's things the player can come by, each as likely as 1 + the square root of how many they hold (none held: 1, 25: 6, 100: 11, 400: 21), so a big pile is likely asked for, not surely. <b>How many:</b> any number from 1 to the larger of the rarity's top (${Object.entries(F().ask.count).map(([r, [, hi]]) => `${esc(r)} ${hi}`).join(' · ')}) and ${F().ask.share}% of what they hold of it, at most ${F().ask.most}, each as likely.</p>
    <p class="quiet"><b>Pay for a request</b> (no coins): the person's other things the player holds least of, of those worth no more than what is given (one or two kinds; none: the cheapest one), as many whole ones as come nearest to what is given is worth (fish: their price; materials: ${Object.entries(T.market.material).map(([r, v]) => `${esc(r)} ${num(v)}`).join(', ')}), at least one; and packs worth about ${F().ask.packPct}% of it, as many as that pays for and one more as likely as what is left: the pack of the kind of the thing held least, the costliest open one it pays for once (${Object.entries(KINDS).map(([k, words]) => `${words}: ${kindPacks(k)}`).join('; ')}), or 1 time in ${F().ask.randomOneIn} any pack the Pack Peddler sells that it pays for once, the cheaper ones likelier (as its mystery pack). Then ${F().ask.xpPct}% of the player's level in player XP and a gift (below), both in proportion to the request: one worth ${num(F().ask.fullPerLevel)} coins a player level or more (level 20: ${num(F().ask.fullPerLevel * 20)}) pays them whole, a smaller one that share of the XP (at least 1) and the gift as likely as that share (the owner, 2026-12-31: 3 stones paid as much as a big request). Each request is drawn as the player's day begins, from what they hold then, and kept for the day: what it shows is what it asks and pays.</p>
    <p class="quiet">For example: ${example('rosa', 'seeds', 200, 20)}</p>
    <p class="sub">Quests: do a task, get paid</p>
    ${grid('folquests', { by: 'name', list: questRows, first: 99, cls: 'ftg', cols: [
        { k: 'name', n: 'Person', show: (r) => `<span class="lab"><img class="ic" src="assets/folk/mark-quest.png" alt=""><span>${esc(r.name)} <small>${esc(r.job)}</small></span></span>` },
        { k: 'title', n: 'Task, and pay', show: (r) => `<span class="lab">${r.pic ? `<img class="art" src="${esc(r.pic)}" alt="">` : ''}<span>${esc(r.title)}</span></span><span class="ft-pays">${questPays(r.task)}</span>` },
        { k: 'goal', n: 'How many', show: (r) => num(r.goal) }] })}
    <p class="quiet">Pay for a quest: ${num(F().quest.coins)} coins + ${num(F().quest.coinsPerLevel)} a player level, a share of the player's level in player XP by the task (${[...new Set(Object.values(F().quest.xpPct))].sort((a, b) => a - b).map((p) => `${p}%: ${Object.keys(F().quest.xpPct).filter((t) => F().quest.xpPct[t] === p).map((t) => esc(T.bingo.tasks[t]?.name || t)).join(', ')}`).join('; ')}; till 0.48.66 5% each), and a gift (below). At ${[20, 40, 60].map(questAt).join('; at ')}. ${esc(T.bingo.tasks.cave.name)} counts a fight of the Cave, the Deep or the Daily Hunt as it ends, won or lost (given up: lost), not as it begins (the owner, 2026-12-31); the bingo's square too.</p>
    <p class="sub">The gift each one pays besides, in % (the Mountains' orders pay one too)</p>
    ${rows(Object.entries(w).map(([k, v]) => ({ lab: `<span>${KIND[k]} <small>${KIND_WHEN[k]}</small></span>`, v: Math.round((v / sum) * 100) })), 'min(300px, 45vw)')}
    <p class="quiet">The share of each when all are open to the player; a kind not open yet is left out and the others share its part. A pack: the player's pack of the day (an order's: its own; ${Object.values(T.folk.people).filter((p) => p.packs).map((p) => `${esc(p.name)}'s: ${p.packs.map(([lv, id]) => `${esc(T.packs[id]?.name || id)} from level ${lv}`).join(', then ')}`).join('; ')}). Stardust: ${num(B().dust[0])} + ${B().dust[1]} a player level. The pickaxe's things: a third of one thing it takes, rounded up, one the player is short of first, of those whose ore the player level has opened (below; none: the kind is left out). Each gift is drawn as the player's day begins (an order's, as it is drawn) and kept for the day.</p>
    <p class="quiet">Ores and geodes go by the player level: one of the ${B().recent} newest rows open to it.</p>
    <div class="ft-ores">${oreLine(B().ores)}</div><div class="ft-ores">${oreLine(B().geodes)}</div>
    <p class="quiet">The pickaxe's things go by the player level too, as the ores do (the owner, 2026-12-31): each by its ore's row above (an ingot by what it is smelted from, a Log with the first row). The deep floors' things have no row: never a gift.</p>
    ${PICK_IDS.filter((id) => pickPrice(id)).map((id) => `<div class="ft-ores">${pickLine(id)}</div>`).join('')}`;
};
