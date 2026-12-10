// What each place in the outpost, the Plaza and the Library opens, what (if anything) floats over it,
// and the one-line hint under the world.
import { isOpen, unlockLevel } from '../game/player.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { stageInfo, stageEnemies, dailyReward } from '../game/stages.js';
import { T } from '../data/tuning.js';
import { squadUnits, recipeState } from '../game/ops.js';
import { returnsAt } from '../game/expeditions.js';
import { adventDay, adventWaiting } from '../game/advent.js';
import { num } from './dom.js';
import { now, dateKey } from './platform.js';
import { shopScreen } from './screens/shop.js';
import { chestScreen } from './screens/chest.js';
import { bookScreen, forgeBookScreen, materialBookScreen, MATERIAL_IDS } from './screens/cards.js';
import { forgeScreen } from './screens/forge.js';
import { wikiScreen, orbScreen } from './screens/library.js';
import { farmScreen } from './screens/play.js';
import { squadScreen } from './screens/squad.js';
import { tripsScreen, timeLeft } from './screens/expeditions.js';
import { settingsScreen } from './screens/settings.js';
import { merchantScreen } from './screens/merchant.js';
import { cashierScreen, slotsScreen, wheelScreen, shellScreen, flipScreen, casinoInfo } from './screens/casino.js';
import { rouletteScreen, twentyOneScreen, hiloScreen, diceScreen, duelScreen, barScreen, casinoUpInfo } from './screens/casinoup.js';
import { casinoBoardScreen } from './screens/casinoboard.js';
import { marketScreen, marketInfo } from './screens/market.js';
import { mapScreen } from './screens/map.js';
import { adventScreen } from './screens/advent.js';
import { campScreen } from './screens/camp.js';
import { eventScreen } from './screens/event.js';
import { fishShopScreen, fishLogScreen, fishMasteryScreen, fishBoardScreen } from './screens/fishing.js';
import { mailScreen } from './screens/mail.js';
import { masteryLevel, FISH_IDS } from '../game/fishing.js';
import { eventAt } from '../game/event.js';
import { buddyOf } from '../game/forest.js';
import { awayUids } from '../game/expeditions.js';

// The id is the first part of the address (#/shop, #/chest/squad). All but `settings` are places in
// js/data/outpost.js, js/data/plaza.js, js/data/library.js or js/data/forest-scene.js; settings is the gear in the top bar. (A place
// that leads somewhere else to walk around in, like the Library's door, opens nothing and is not here.)
export const PLACES = {
    shop: { title: 'Shop', screen: shopScreen },
    forge: { title: 'Forge', screen: forgeScreen },
    tent: { title: 'Camp', screen: squadScreen },             // (the Cave's camp: the squad, its teams and what each carries)
    trips: { title: 'Trips', screen: tripsScreen },
    book: { title: 'Index', screen: bookScreen },
    forgebook: { title: 'Forge index', screen: forgeBookScreen },
    matbook: { title: 'Materials', screen: materialBookScreen },
    wiki: { title: 'Wiki', screen: wikiScreen },
    orb: { title: 'Crystal ball', screen: orbScreen },
    chest: { title: 'Chest', screen: chestScreen },
    farm: { title: 'Farm', screen: farmScreen },
    map: { title: 'World map', screen: mapScreen },
    advent: { title: 'Advent', screen: adventScreen },
    camp: { title: 'Camp', screen: campScreen },
    event: { title: 'Event Shop', screen: eventScreen },
    fishshop: { title: 'Fishing shop', screen: fishShopScreen },
    tackle: { title: 'Fishing mastery', screen: fishMasteryScreen },
    fishlog: { title: 'Fish log', screen: fishLogScreen },
    fishboard: { title: 'Fishing leaderboard', screen: fishBoardScreen },
    mail: { title: 'Mailbox', screen: mailScreen },
    settings: { title: 'Settings', screen: settingsScreen },
    merchant: { title: 'Merchant', screen: merchantScreen },
    cashier: { title: 'Cashier', screen: cashierScreen },      // (the casino's ground floor)
    slots: { title: 'Slot machine', screen: slotsScreen },     // (four machines, one game: each its own colour)
    slots_purple: { title: 'Slot machine', screen: slotsScreen },
    slots_blue: { title: 'Slot machine', screen: slotsScreen },
    slots_gold: { title: 'Slot machine', screen: slotsScreen },
    wheel: { title: 'Wheel of Fortune', screen: wheelScreen },
    shell: { title: 'Shell game', screen: shellScreen },        // (three shell tables and three coin tables: one game each, their own dealers)
    shell_blue: { title: 'Shell game', screen: shellScreen },
    shell_gold: { title: 'Shell game', screen: shellScreen },
    coinflip: { title: 'Coin flip', screen: flipScreen },
    coinflip_green: { title: 'Coin flip', screen: flipScreen },
    coinflip_teal: { title: 'Coin flip', screen: flipScreen },
    roulette: { title: 'Roulette', screen: rouletteScreen },   // (the casino's upper floor)
    twentyone: { title: 'Twenty-One', screen: twentyOneScreen },
    hilo: { title: 'High or low', screen: hiloScreen },
    dice: { title: 'Dice', screen: diceScreen },
    duel: { title: 'Creature duel', screen: duelScreen },
    bar: { title: 'Bar', screen: barScreen },
    casinoboard: { title: 'Casino leaderboard', screen: casinoBoardScreen },
    market: { title: 'Market', screen: marketScreen },          // (the Plaza's stall)
};

const SOON = { status: 'Coming soon', plate: { name: true, text: 'Coming soon' } };
const BUILDING = { status: 'Coming soon' };
/** A place the player's level has not opened yet says the level it opens at. */
const shut = (id) => ({ status: `Opens at level ${unlockLevel(id)}`, plate: { text: `Level ${unlockLevel(id)}` } });
const CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
const ITEMS = CARD_IDS.filter((id) => !['creature', 'fish', 'treasure'].includes(CARDS[id].kind) && !CARDS[id].source);        // equipment, blessings and materials: the Library's second index (fish and treasures: the Fish log; materials found in the world: the Index)
/** Whether the Forge can make something now. */
const canCraft = (save) => isOpen(save, 'forge') && Object.keys(T.recipes).some((id) => recipeState(save, id).ok);
const packsHeld = (save) => Object.values(save.packs).reduce((a, b) => a + b, 0);
const found = (save, ids) => `${ids.filter((id) => save.index[id]).length}/${ids.length}`;
const backNow = (save) => save.expeditions.filter((e) => returnsAt(e) <= now()).length;
const hasSquad = (save) => squadUnits(save).some(Boolean);
/** Whether today's Daily Hunt is still to be won. */
const huntOpen = (save) => hasSquad(save) && !(save.daily.date === dateKey() && save.daily.done);

/**
 * How each place stands. `status` is for a screen reader, read with the place's name. `plate` is what
 * floats over the place in the world, and only a few kinds of place have one: the cave says the next
 * stage (in the black of its mouth), the Farm shows swords while it runs and z's while it is stopped,
 * the signpost shows the time until an expedition is back and then an exclamation mark, and a place
 * that is not open yet says so. The others are known by their pictures; what waits in them is told
 * by the hint.
 */
export function worldInfo(save) {
    const packs = packsHeld(save);
    const next = stageInfo(save.progress.cleared + 1);
    const back = backNow(save);
    const waiting = adventWaiting(save, dateKey()).length;
    const buddy = buddyOf(save, awayUids(save));
    const soonest = save.expeditions.length ? Math.min(...save.expeditions.map(returnsAt)) : null;
    const info = {
        chest: { status: packs ? (packs === 1 ? '1 pack to open' : `${num(packs)} packs to open`) : `${num(Object.keys(save.cards).length)} cards` },
        cave: { status: `Stage ${num(next.n)}${next.boss ? ', boss' : ''}${huntOpen(save) ? '. The Daily Hunt is open' : ''}`, plate: { head: 'Stage', text: num(next.n), inside: true } },
        // the signpost: the time until the first expedition is back, then an exclamation mark; nothing while nobody is out
        trips: { status: back ? 'Back!' : soonest ? timeLeft(soonest - now()) : 'Nobody out', plate: back ? { mark: 'alert' } : soonest ? { text: timeLeft(soonest - now()) } : null },
        forge: { status: canCraft(save) ? 'Something can be made' : 'Nothing to make yet' },
        mail: unreadMail(save) ? { status: `${unreadMail(save)} new`, plate: { mark: 'alert' } } : { status: 'No new mail' },
        // "12 games won in stage 3" while it runs (the count starts again when the stage is changed)
        farm: { status: save.farm.on ? `${num(save.farm.wins)} ${save.farm.wins === 1 ? 'game' : 'games'} won in stage ${num(save.farm.stage)}` : 'Stopped', plate: { mark: save.farm.on ? 'fight' : 'sleep' } },
        map: { status: 'World map' },
        // the Cave's inside: its camp
        tent: { status: hasSquad(save) ? 'Choose your squad' : 'Your squad is empty' },
        // the Plaza
        library: { status: 'Go in' }, sell: SOON, market: marketInfo(save), ranks: SOON,
        // the shops to come, behind their building sites (their signs say "soon": no plate)
        museum: BUILDING, petshop: BUILDING, smithy: BUILDING, jeweler: BUILDING, clothes: BUILDING, nightshop: BUILDING,
        // the Library's inside
        book: { status: found(save, CREATURES) },
        forgebook: { status: found(save, ITEMS) },
        matbook: { status: found(save, MATERIAL_IDS) },
        wiki: { status: 'What is worth knowing' },
        orb: { status: 'What anybody has found' },
        door: { status: 'To the Plaza' },
        // the Forest
        camp: { status: buddy ? CARDS[save.cards[buddy.c].id].name : 'No creature with you' },
        event: { status: eventAt(now()) ? `${num(save.event?.id === eventAt(now()).id ? save.event.flakes : 0)} ${eventAt(now()).currency.toLowerCase()}` : 'Closed' },
        // the Lake
        rod: { status: `Fishing mastery ${masteryLevel(save.fishing.xp)}` },
        fishshop: { status: 'Bait, rods, fish sold' },
        tackle: { status: `Mastery ${masteryLevel(save.fishing.xp)}` },
        fishlog: { status: found(save, FISH_IDS) },
        fishboard: { status: 'Top fishers' },
        // (a present waiting under the tree: the alert mark bobs over it, as over the mailbox with a new letter)
        advent: adventDay(dateKey()) ? (waiting ? { status: waiting === 1 ? '1 present' : `${waiting} presents`, plate: { mark: 'alert' } } : { status: 'All opened' }) : { status: 'Closed' },
    };
    Object.assign(info, casinoInfo(save), casinoUpInfo(save));     // (the casino, and what stands inside it, on both floors)
    for (const id of Object.keys(info)) if (!isOpen(save, id)) info[id] = shut(id);
    return info;
}

/**
 * The next thing worth doing, in one line, or null. It stands in for a tutorial. `scene` is where the
 * player is; `boss`: in the Forest, whether its boss stands there now (not beaten yet).
 */
/** How many letters wait in the mailbox, not read yet. */
const unreadMail = (save) => (save.letters || []).filter((l) => !l.read || l.held).length;

export function worldHint(save, scene = 'outpost', { boss = false } = {}) {
    if (scene === 'library') return null;
    if (scene === 'casino') return save.casino.chips || save.casino.flip ? null : 'Chips are sold at the cashier, on the right.';
    if (scene === 'casinoup') return save.casino.chips || save.casino.bj || save.casino.hl ? null : 'Chips are sold at the cashier, downstairs.';
    if (scene === 'cave') {
        if (!hasSquad(save)) return 'Your squad is empty. Choose one at the camp.';
        const next = stageInfo(save.progress.cleared + 1);
        return `Tap the monsters at the back to fight stage ${num(next.n)}${next.boss ? ', a boss' : ''}.`;
    }
    if (scene === 'forest') {
        if (!buddyOf(save, awayUids(save))) return 'Pick the creature you bring at the Camp.';
        return boss ? 'The boss is on the old stones in the middle. Tap it to join the fight.' : neverShook(save) ? 'Tap a creature to fight it, or a sparkle to shake it.' : 'Tap a creature to fight it.';
    }
    if (scene !== 'outpost') {
        if (unreadMail(save)) return 'Mail came. The mailbox is in the Outpost.';
        if (adventWaiting(save, dateKey()).length) return 'A present of the advent calendar is waiting under the tree.';
        return neverShook(save) && scene !== 'library' ? SHAKE_HINT : null;
    }
    if (!Object.keys(save.cards).length) return packsHeld(save) ? 'Your first pack is in the chest. Tap the chest.' : 'The shop sells packs of creatures.';
    if (!hasSquad(save)) return 'Your squad is empty. Build one at the chest.';
    if (unreadMail(save)) return 'Mail came. Tap the mailbox.';
    if (packsHeld(save)) return 'A pack is waiting in the chest.';
    if (!save.progress.cleared) return 'The cave is where you fight. Walk in: stage 1 is waiting.';
    if (backNow(save)) return 'An expedition is back. Collect it at the signpost.';
    if (canCraft(save)) return 'You hold every material: the Forge can make something of them.';
    if (!save.farm.on) return 'Start the Farm at the training ring: it earns XP and coins all the time.';
    if (huntOpen(save)) return `Today's Daily Hunt is open in the cave: a win gives ${dailyReward().count === 1 ? 'a pack' : `${num(dailyReward().count)} packs`}.`;
    if (adventWaiting(save, dateKey()).length) return 'The advent calendar in the Plaza has a pack for you. The campfire\'s map leads there.';
    return neverShook(save) ? SHAKE_HINT : null;
}

// foraging (js/ui/forage.js): told until the player first shakes something
const neverShook = (save) => !save.counters.shake;
const SHAKE_HINT = 'Trees, bushes and stones that sparkle can be shaken. Tap one.';

/** Who is seen in the training ring: the squad against the stage being farmed. */
export function ringOf(save) {
    const mine = save.squad.map((slot) => save.cards[slot.c]?.id).filter(Boolean);
    if (!save.farm.on || !mine.length || save.farm.stage < 1) return { on: false };
    return { on: true, mine, foes: stageEnemies(save.farm.stage).filter(Boolean).map((u) => u.cardId) };
}
