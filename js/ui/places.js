// What each place in the outpost, the Plaza and the Library opens, what (if anything) floats over it,
// and the one-line hint under the world.
import { isOpen, unlockLevel } from '../game/player.js';
import { lockPlate } from './locks.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { stageInfo, stageEnemies } from '../game/stages.js';
import { T } from '../data/tuning.js';
import { squadUnits, recipeState, recipeListed } from '../game/ops.js';
import { returnsAt } from '../game/expeditions.js';
import { adventDay, adventWaiting } from '../game/advent.js';
import { bookDue } from '../game/book.js';
import { num } from './dom.js';
import { heldOf } from '../game/cards.js';
import { now, dateKey } from './platform.js';
import { shopScreen } from './screens/shop.js';
import { shopDeal } from '../game/shop.js';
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
import { ranksScreen } from './screens/ranks.js';
import { deepScreen } from './screens/deep.js';
import { marketScreen, marketInfo } from './screens/market.js';
import { swapScreen } from './screens/swap.js';
import { mapScreen } from './screens/map.js';
import { adventScreen } from './screens/advent.js';
import { campScreen } from './screens/camp.js';
import { eventScreen } from './screens/event.js';
import { nightMarketScreen } from './screens/nightmarket.js';
import { isNight, nightTurn } from '../game/night.js';
import { clockAt } from './night.js';
import { fishShopScreen, fishLogScreen, fishMasteryScreen, fishBoardScreen } from './screens/fishing.js';
import { mailScreen } from './screens/mail.js';
import { smelterScreen, toolshedScreen, ordersScreen, cartScreen, geodesScreen } from './screens/mountains.js';
import { mineLogScreen, mineBoardScreen, minelogStatus } from './screens/minelog.js';
import { miningLevelScreen } from './screens/mininglevel.js';
import { miningInfo } from '../game/mine.js';
import { boardOrders } from '../game/minework.js';
import { hutScreen, campfireScreen, otterHouseScreen, workshopScreen, shedScreen } from './screens/river.js';
import { basketOf, damNext, fisherOrders, fisherReady } from '../game/river.js';
import { riverUpStatus } from './riverups.js';
import { masteryLevel, FISH_IDS, fishOf, partsWanted } from '../game/fishing.js';
import { eventAt } from '../game/event.js';
import { buddyOf } from '../game/forest.js';
import { awayUids } from '../game/expeditions.js';
import { standInfo } from './clothes.js';
import { petShopInfo } from './petshop.js';
import { smithInfo } from './smithy.js';
import { jewelInfo } from './jeweler.js';
import { museumInfo } from './museum.js';
import { townScreen, townInfo } from './town.js';
import { presentScreen } from './screens/present.js';
import { presentReady } from '../game/present.js';
import { bingoScreen, bingoInfo } from './bingo.js';
import { catapultScreen, catapultInfo } from './hollow.js';
import { featureOn } from '../data/features.js';
import { SCENES, sceneOpen } from './scenes.js';
import { WORLDMAP } from '../data/worldmap.js';

// The id is the first part of the address (#/shop, #/chest/squad). All but `settings` are places in
// js/data/outpost.js, js/data/plaza.js, js/data/library.js or js/data/forest-scene.js; settings is the gear in the top bar. (A place
// that leads somewhere else to walk around in, like the Library's door, opens nothing and is not here.)
export const PLACES = {
    shop: { title: 'Shop', screen: shopScreen },
    forge: { title: 'Forge', screen: forgeScreen },
    // (the Magic shop: the Plaza's tower leads into its room, where each table opens its panel there and then: js/ui/magictables.js)
    tent: { title: 'Camp', screen: squadScreen },
    deepboard: { title: 'The Deep', screen: deepScreen },        // (the Cave's weekly season, its room's sign: js/game/deep.js)             // (the Cave's camp: the squad, its teams and what each carries)
    trips: { title: 'Expeditions', screen: tripsScreen },
    book: { title: 'Index', screen: bookScreen },
    forgebook: { title: 'Forge index', screen: forgeBookScreen },
    matbook: { title: 'Materials', screen: materialBookScreen },
    wiki: { title: 'Wiki', screen: wikiScreen },
    orb: { title: 'Crystal ball', screen: orbScreen },
    chest: { title: 'Chest', screen: chestScreen },
    farm: { title: 'Farm', screen: farmScreen },
    map: { title: 'World map', screen: mapScreen },
    advent: { title: 'Advent', screen: adventScreen },
    present: { title: 'Christmas present', screen: presentScreen },
    camp: { title: 'Camp', screen: campScreen },
    event: { title: 'Event Shop', screen: eventScreen },
    nightshop: { title: 'Night market', screen: nightMarketScreen },
    fishshop: { title: 'Fishing shop', screen: fishShopScreen },
    mill: { title: 'Mill', screen: fishShopScreen },          // (the River's fishing shop)
    workshop: { title: 'Rod workshop', screen: workshopScreen },
    riverlog: { title: 'River fish log', screen: fishLogScreen },
    otters: { title: 'Otter house', screen: otterHouseScreen },
    hut: { title: "Old fisher's hut", screen: hutScreen },
    campfire: { title: 'Campfire', screen: campfireScreen },
    shed: { title: 'Drying shed', screen: shedScreen },
    // (the beaver dam and the otters' basket open no menu: a tap there helps the beavers, or empties the basket: js/ui/riverthings.js)
    tackle: { title: 'Fishing level', screen: fishMasteryScreen },
    // (the Mountains' stands by the mine: js/ui/screens/mountains.js)
    smelter: { title: 'Smelter', screen: smelterScreen },
    toolshed: { title: 'Tool shed', screen: toolshedScreen },
    orders: { title: 'Order board', screen: ordersScreen },
    cart: { title: 'Cart', screen: cartScreen },
    geodes: { title: 'Geode cutter', screen: geodesScreen },
    minelog: { title: 'Mine log', screen: mineLogScreen },
    mineboard: { title: 'Mining leaderboard', screen: mineBoardScreen },
    picks: { title: 'Mining level', screen: miningLevelScreen },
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
    swap: { title: 'Trade', screen: swapScreen },               // (a live trade's window: js/ui/livetrade.js; no place in the world opens it)
    ranks: { title: 'Leaderboards', screen: ranksScreen },      // (the Plaza's board: every leaderboard in one place)
    town: { title: 'Town project', screen: townScreen },         // (the Plaza's lot, or the first poster on the board in the town hall: js/ui/town.js)
    town2: { title: 'Town project', screen: townScreen },        // (the board's second and third posters)
    town3: { title: 'Town project', screen: townScreen },
    bingo: { title: 'Bingo', screen: bingoScreen },              // (in the town hall, once built for good: the week's card, js/ui/bingo.js)
    catapult: { title: 'Catapult', screen: catapultScreen },    // (Giant's Hollow: built together for the week's Giant, js/ui/hollow.js)
};

/** A place that opens nothing yet: no plate over it (the Plaza shows its buildings as they are, none "coming soon"). */
const SOON = { status: 'Closed for now' };
/** A place the player's level has not opened yet says the level it opens at: the padlock, "LV 7" (js/ui/locks.js). */
const shut = (id) => ({ status: `Opens at level ${unlockLevel(id)}`, plate: lockPlate('level', unlockLevel(id)) });
const CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
const ITEMS = CARD_IDS.filter((id) => !['creature', 'fish', 'treasure'].includes(CARDS[id].kind) && !CARDS[id].source);        // equipment, blessings and materials: the Library's second index (fish and treasures: the Fish log; materials found in the world: the Index)
/** Whether the Forge can make something now. */
const canCraft = (save) => isOpen(save, 'forge') && Object.keys(T.recipes).some((id) => recipeListed(save, id, now()) && recipeState(save, id).ok);
const packsHeld = (save) => Object.values(save.packs).reduce((a, b) => a + b, 0);
const found = (save, ids) => `${ids.filter((id) => save.index[id]).length}/${ids.length}`;
export const backNow = (save) => save.expeditions.filter((e) => returnsAt(e) <= now()).length;
const hasSquad = (save) => squadUnits(save).some(Boolean);
/** Whether today's Daily Hunt is still to be won. */
const huntOpen = (save) => hasSquad(save) && isOpen(save, 'hunt') && !(save.daily.date === dateKey() && save.daily.done);

/**
 * How each place stands. `status` is for a screen reader, read with the place's name. `plate` is what
 * floats over the place in the world, and only a few kinds of place have one: the cave says the next
 * stage (in the black of its mouth), the Farm shows swords while it runs and z's while it is stopped,
 * the signpost shows the time until an expedition is back and then an exclamation mark, and a place
 * that is not open yet says so. The others are known by their pictures; what waits in them is told
 * by the hint. `verified`: the player's email is confirmed (the casino's free spin is only for them).
 */
export function worldInfo(save, { verified = true } = {}) {
    const packs = packsHeld(save);
    const next = stageInfo(save.progress.cleared + 1);
    const back = backNow(save);
    const waiting = adventWaiting(save, dateKey()).length;
    const claims = bookDue(save).length;          // (whole rows and family pages of the Index, not claimed yet: js/game/book.js)
    const buddy = buddyOf(save, awayUids(save));
    const soonest = save.expeditions.length ? Math.min(...save.expeditions.map(returnsAt)) : null;
    const info = {
        chest: { status: packs ? (packs === 1 ? '1 pack to open' : `${num(packs)} packs to open`) : `${num(Object.keys(save.cards).length)} cards` },
        shop: { status: shopDeal(save, dateKey()) ? `Today's deal: ${T.packs[shopDeal(save, dateKey())].name}` : 'Packs' },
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
        deep: { status: 'Down to the Deep' },          // (its way down: the level padlock over it till the level opens it)
        // the Plaza
        // (a whole row or family page of the Index to claim: the alert mark over the Library, and over the lectern inside)
        library: claims ? { status: 'A reward to claim in the Index', plate: { mark: 'alert' } } : { status: 'Go in' }, magic: { status: 'Go in' }, altar: { status: 'Stars' }, cauldron: { status: `${num(save.dust || 0)} Stardust` }, font: { status: 'Blessings' }, market: marketInfo(save), ranks: { status: 'Every leaderboard' },
        ...museumInfo(save),             // (the museum, and what is inside it)
        ...townInfo(save),               // (the town's lot, or the posters on the board in the town hall)
        ...bingoInfo(save),              // (in the town hall, once built: its bingo)
        townhall: { status: 'Go in' },
        ...catapultInfo(save),           // (Giant's Hollow: the catapult, as far as it is built)
        clothes: { status: 'Go in' }, mirror: { status: 'Change your look' }, tailor: { status: 'Pay here' }, ...standInfo(save, now()),        // (the clothes shop, and what stands inside it)
        ...petShopInfo(save, now()),     // (the pet shop, and what is inside it)
        ...smithInfo(save, now()),       // (the blacksmith, and what is inside it)
        ...jewelInfo(save),              // (the jeweler, and what is inside it)
        // (no time over it, by day or by night: the owner's ask, 2026-12-25; a press by day says when it opens: js/ui/main.js)
        nightshop: isNight(now()) ? { status: `Open, ${timeLeft(nightTurn(now()) - now())} left` } : { status: `Opens at night, at ${clockAt(nightTurn(now()))}` },
        // the Library's inside
        book: claims ? { status: `${found(save, CREATURES)}. ${claims} to claim`, plate: { mark: 'alert' } } : { status: found(save, CREATURES) },
        forgebook: { status: found(save, ITEMS) },
        matbook: { status: found(save, MATERIAL_IDS) },
        wiki: { status: 'What is worth knowing' },
        orb: { status: 'What anybody has found' },
        door: { status: 'To the Plaza' },
        // the Forest
        camp: { status: buddy ? CARDS[save.cards[buddy.c].id].name : 'No creature with you' },
        event: { status: eventAt(now()) ? `${num(save.event?.id === eventAt(now()).id ? save.event.flakes : 0)} ${eventAt(now()).currency.toLowerCase()}` : 'Closed' },
        // the Mountains (js/ui/screens/mountains.js)
        smelter: { status: 'Ore and coal into ingots' }, toolshed: { status: 'Supplies for the mine' },
        orders: { status: (() => { const left = boardOrders(save, dateKey()).filter((o) => !o.done).length; return left ? `${left} to deliver` : 'All delivered today'; })() },
        cart: { status: 'Sells any material' },
        geodes: { status: heldOf(save, 'geode') + heldOf(save, 'small_geode') ? `${num(heldOf(save, 'geode') + heldOf(save, 'small_geode'))} geodes to open` : 'Opens geodes' },
        minelog: { status: minelogStatus(save) },
        mineboard: { status: 'Top miners' },
        picks: { status: `Level ${miningInfo(save.mining?.xp).level}` },
        // the Lake
        rod: { status: `Fishing level ${masteryLevel(save.fishing.xp)}` },
        fishshop: { status: 'Bait, rods, fish sold' },
        tackle: { status: `Level ${masteryLevel(save.fishing.xp)}` },
        fishlog: { status: found(save, fishOf('lake')) },
        fishboard: { status: 'Top fishers' },
        // the River
        mill: { status: 'Bait, rods, fish sold' },
        // (the parts of the next rod to build held, of how many; once the last rod is built, no more parts come)
        workshop: { status: (() => { const want = partsWanted(save.fishing.rod); return want.rod ? `${want.parts.filter((k) => save.river?.parts?.[k] > 0).length}/${want.parts.length} rod parts` : 'Rod built'; })() },
        otters: save.river?.otters?.length ? { status: `${num(save.river.otters.length)} otter${save.river.otters.length === 1 ? '' : 's'}` } : { status: 'No otters yet' },
        riverlog: { status: found(save, fishOf('river')) },
        basket: (() => { const b = save.river ? basketOf(save, now()) : { n: 0 }; return b.full ? { status: 'Full', plate: { mark: 'alert' } } : { status: b.n ? `${num(b.n)} in it` : 'Empty' }; })(),
        // (the old fisher's board, as the mine's; the alert mark while an order can be given)
        hut: (() => {
            const list = fisherOrders(save, dateKey()), left = list.filter((o) => !o.done).length;
            return left ? { status: `${left} to deliver`, ...(list.some((o) => fisherReady(save, o)) ? { plate: { mark: 'alert' } } : {}) } : { status: 'All delivered today' };
        })(),
        // (something left on a pan or a rack from when they took time: the alert mark)
        campfire: save.river?.pans?.length ? { status: 'A dish is ready', plate: { mark: 'alert' } } : { status: 'Cook River fish' },
        shed: save.river?.shed?.length ? { status: 'Wood is dry', plate: { mark: 'alert' } } : { status: 'Dry wood into better wood' },
        fireup: save.river ? riverUpStatus(save, 'fireup') : null,
        shedup: save.river ? riverUpStatus(save, 'shedup') : null,
        // (a timer on it as on the Trips: when the beavers will have something again)
        dam: !save.river || damNext(save) <= now() ? { status: 'The beavers have something', plate: { mark: 'alert' } }
            : { status: `Busy: ${timeLeft(damNext(save) - now())}`, plate: { text: timeLeft(damNext(save) - now()) } },
        // (a present waiting under the tree: the alert mark bobs over it, as over the mailbox with a new letter)
        advent: adventDay(dateKey()) ? (waiting ? { status: waiting === 1 ? '1 present' : `${waiting} presents`, plate: { mark: 'alert' } } : { status: 'All opened' }) : { status: 'Closed' },
        // the big present in front of the tree (js/game/present.js): there only while it can be claimed, from the 25th to
        // the 31st of December till this player opens it, the alert mark over it (`gone`: js/ui/world.js update). The
        // owner, 2027-01-01: "remove the big present when it cant be claimed" (till then drawn closed before its days and
        // open after them, or once opened)
        present: presentReady(save, dateKey()) ? { status: 'Open it', plate: { mark: 'alert' } } : { status: 'Opened', gone: true },
    };
    Object.assign(info, casinoInfo(save, verified), casinoUpInfo(save));     // (the casino, and what stands inside it, on both floors)
    for (const id of Object.keys(info)) if (!isOpen(save, id)) info[id] = shut(id);
    // a feature switched off while it is built (js/data/features.js): its place says so, and nothing more
    for (const id of Object.keys(info)) if (!featureOn(id)) info[id] = SOON;
    return info;
}

/** Each scene that is a place on the world map, and the rooms one goes into from it (the Cave and the Deep in the
 *  Outpost, the shops in the Plaza): found by walking the doors out from the map's places. { scene: map place } */
let tops = null;
function topOf(id) {
    if (!tops) {
        tops = {};
        const queue = Object.keys(WORLDMAP.places).filter((id) => SCENES[id]);
        for (const id of queue) tops[id] = id;
        for (let i = 0; i < queue.length; i++) {
            for (const p of Object.values(SCENES[queue[i]].places)) {
                if (!p.to || !SCENES[p.to] || tops[p.to]) continue;
                tops[p.to] = tops[queue[i]];
                queue.push(p.to);
            }
        }
    }
    return tops[id] || null;
}

/**
 * What waits where, for the world map and the 'while you were away' sheet: the places showing the alert mark
 * (worldInfo's plates: a dish ready, an expedition back, a full basket...), by the world map's place they are in
 * (a room counts for the place its door is in). Scenes the player cannot go to yet are left out.
 * `info`: worldInfo's answer, or one with more in it (js/ui/main.js placesNow). @returns { outpost: ['trips', ...], ... }
 */
export function alertsByScene(save, info = worldInfo(save)) {
    const out = {};
    for (const [sid, scene] of Object.entries(SCENES)) {
        const top = topOf(sid);
        if (!top || !sceneOpen(save, sid) || !sceneOpen(save, top)) continue;
        for (const [id, p] of Object.entries(scene.places)) {
            if (info[id]?.plate?.mark !== 'alert') continue;
            // (a door's mark tells of what waits in its room, the Library's of the Index: counted there, once)
            if (p.to && SCENES[p.to] && sceneOpen(save, p.to) && Object.keys(SCENES[p.to].places).some((k) => info[k]?.plate?.mark === 'alert')) continue;
            const list = (out[top] ||= []);
            if (!list.includes(id)) list.push(id);
        }
    }
    return out;
}

/** How many letters wait in the mailbox, not read yet (told under the bell, js/ui/main.js). */
export const unreadMail = (save) => (save.letters || []).filter((l) => !l.read || l.held).length;

/** Who is seen in the training ring: the squad against the stage being farmed. */
export function ringOf(save) {
    const mine = save.squad.map((slot) => save.cards[slot.c]?.id).filter(Boolean);
    if (!save.farm.on || !mine.length || save.farm.stage < 1) return { on: false };
    return { on: true, mine, foes: stageEnemies(save.farm.stage).filter(Boolean).map((u) => u.cardId) };
}
