// The Forge's recipes (js/data/tuning/forge.js; js/game/ops.js craft and recipeListed): Rare equipment and blessings of
// every element out of the materials nothing else takes, each listed once all it takes has been found, an event's only
// while that event is on (balance idea 3, docs/balance-ideas-2026-12-24.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { applyOp, recipeListed, recipeState, mintPlan } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { eventAt } from '../js/game/event.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const WINTER = Date.UTC(2026, 11, 10, 12);          // the winter event is on
const SPRING = Date.UTC(2027, 3, 10, 12);           // no event
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const op = (s, o, now = SPRING) => applyOp(s, o, ctxAt(now));
const NEW = Object.keys(T.recipes).filter((id) => id !== 'totem' && !T.recipes[id].event);
const worth = (needs) => Object.entries(needs).reduce((a, [id, n]) => a + (T.market.material[CARDS[id].rarity] ?? T.market.material.junk) * n, 0);

/** A save at the Forge's level, with coins. */
function forger(now = SPRING) {
    const s = newSave(7, now);
    s.player.xp = playerXpFor(unlockLevel('forge'));
    s.coins = 100_000;
    return s;
}

/** Every material another place of the game takes (T walked, the Forge's recipes left out), with where. */
function usedElsewhere() {
    const out = new Map();
    const seen = new Set();
    const walk = (node, path) => {
        if (!node || typeof node !== 'object' || seen.has(node)) {
            if (typeof node === 'string' && CARDS[node]?.kind === 'material') out.set(node, path);
            return;
        }
        seen.add(node);
        for (const [k, v] of Object.entries(node)) {
            if (path === 'T' && k === 'recipes') continue;
            if (k === 'loot' && path.startsWith('T.mining')) continue;   // (what the mine gives, not what it takes)
            if (k === 'finds' && path === 'T.night.life.moonleaf') continue;   // (what the night plant gives)
            if (CARDS[k]?.kind === 'material') out.set(k, `${path}.${k}`);
            walk(v, `${path}.${k}`);
        }
    };
    walk(T, 'T');
    return out;
}
// what the Mountains' mine and smelter take (branch mountain, not merged yet: js/data/tuning/mining.js there): none of
// these is a recipe's, so the two do not fight over them once merged
const MOUNTAIN = ['cobblestone', 'gravel', 'sand', 'clay', 'flint', 'coal', 'copper_ore', 'iron_ore', 'tin_ore', 'salt_crystals', 'lichen', 'gold_nugget', 'quartz', 'obsidian_shard', 'fossil', 'geode', 'wood_log'];
const DRIED = ['wood_log', 'hardwood', 'bog_oak'];                  // (the drying shed's: T.fishing.river.shed.dry)
const ELEMENTS = ['charcoal', 'driftwood', 'pebble', 'feather'];    // (the elements' own materials, the Materials Pack's)
// the three blessings of the night plant's common finds, in the place of an Epic material (the owner, 2026-12-31): the
// town's garden takes Moonleaf and Rare Petals too
const NIGHT = { verdant_blessing: 'moonleaf', titan_blessing: 'moonleaf', aurora_blessing: 'rare_petals' };

test('8 to 12 new recipes, each an existing Rare equipment or blessing, every element both ways', () => {
    assert.ok(NEW.length >= 8 && NEW.length <= 12, `${NEW.length} new recipes`);
    for (const [id, r] of Object.entries(T.recipes)) {
        assert.ok(CARDS[r.makes], `${id} makes a card there is`);
        for (const need of Object.keys(r.needs)) assert.ok(CARDS[need], `${id}: ${need}`);
        if (r.event) assert.ok(T.event[r.event], `${id}: its event ${r.event} is one there is`);
    }
    for (const id of NEW) {
        const def = CARDS[T.recipes[id].makes];
        assert.equal(def.rarity, 'rare', id);
        assert.ok(['equipment', 'blessing'].includes(def.kind), id);
    }
    for (const el of T.elements) {
        const of = NEW.map((id) => CARDS[T.recipes[id].makes]).filter((def) => def.element === el);
        assert.deepEqual([...new Set(of.map((def) => def.kind))].sort(), ['blessing', 'equipment'], `${el}: an equipment and a blessing`);
    }
    assert.equal(new Set(NEW.map((id) => T.recipes[id].makes)).size, NEW.length, 'no card made by two recipes');
    // the winter's six are the event's
    assert.deepEqual(Object.keys(T.recipes).filter((id) => T.recipes[id].event), ['stag', 'golem', 'boar', 'robin', 'peppermint', 'yule']);
    assert.ok(Object.keys(T.recipes).filter((id) => T.recipes[id].event).every((id) => T.recipes[id].event === 'winter'));
});

test('the new recipes take the materials nothing else takes, with dried wood and the elements\' own; three blessings the night plant\'s finds', () => {
    const used = usedElsewhere();
    const free = new Set();
    for (const id of NEW.filter((x) => !NIGHT[x])) {
        const needs = Object.keys(T.recipes[id].needs);
        const own = needs.filter((m) => !DRIED.includes(m) && !ELEMENTS.includes(m));
        assert.ok(own.length >= 1, `${id} takes at least one material nothing else uses`);
        for (const m of own) {
            assert.ok(!used.has(m), `${id}: ${m} is taken by ${used.get(m)}`);
            assert.ok(!MOUNTAIN.includes(m), `${id}: ${m} is the Mountains'`);
            assert.equal(CARDS[m].kind, 'material', `${id}: ${m}`);
            free.add(m);
        }
    }
    assert.ok(free.size >= 6, `${[...free].join()}: most of the materials nothing used`);
    // the night plant's blessings: five of its find and two of the element's own; Nightshade, the fang's and the abyss
    // blade's, comes from the night plant now too
    for (const [id, m] of Object.entries(NIGHT)) {
        const r = T.recipes[id];
        assert.equal(r.needs[m], 5, id);
        assert.deepEqual(Object.keys(r.needs).filter((x) => x !== m).map((x) => [ELEMENTS.includes(x), r.needs[x]]), [[true, 2]], id);
        assert.ok(T.night.life.moonleaf.finds[m] > 0, `${id}: ${m} grows at night`);
        assert.equal(r.coins, undefined, `${id}: no coins, as before`);
    }
    assert.deepEqual(T.night.life.moonleaf.finds, { moonleaf: 3, nightshade: 1, rare_petals: 1 });
});

test('a Rare equipment takes about the totem\'s 580 of Market worth, a blessing about 1,000', () => {
    const totem = worth(T.recipes.totem.needs) + T.recipes.totem.coins;
    assert.equal(totem, 580);
    for (const id of NEW) {
        const r = T.recipes[id];
        const total = worth(r.needs) + (r.coins || 0);
        const kind = CARDS[r.makes].kind;
        if (kind === 'equipment') assert.equal(total, totem, `${id}: ${total}`);
        else assert.ok(total >= 1000 && total <= 1100, `${id}: ${total}`);
        assert.ok(worth(r.needs) >= total / 2, `${id}: materials, not coins, are most of it`);
    }
});

test('a recipe is listed once every card it takes has been found: in the index, held, or as a card', () => {
    let s = forger();
    const r = T.recipes.dragon_fang;
    assert.equal(recipeListed(s, 'dragon_fang', SPRING), false, 'nothing found');
    assert.equal(recipeListed(s, 'totem', SPRING), false, 'the totem too: its four materials found first');
    const [first, ...rest] = Object.keys(r.needs);
    s.stacks[first] = 1;
    assert.equal(recipeListed(s, 'dragon_fang', SPRING), false, 'one of three found');
    for (const id of rest) s.index[id] = { n: 1, first: SPRING, best: 0 };      // (found once, none held now)
    assert.equal(recipeListed(s, 'dragon_fang', SPRING), true, 'all found, though not all held');
    assert.equal(recipeState(s, 'dragon_fang').ok, false, 'listed is not makeable');
    assert.equal(recipeListed(s, 'nothing', SPRING), false);
    // a creature a recipe took (the lock test's kind) counts when held as a card
    const t = forger();
    t.cards['ember_fox#1'] = { id: 'ember_fox', n: 1, q: {}, xp: 0, at: SPRING };
    T.recipes.__forge_test = { makes: 'river_otter', needs: { ember_fox: 2 } };
    try { assert.equal(recipeListed(t, '__forge_test', SPRING), true); }
    finally { delete T.recipes.__forge_test; }
});

test('an event\'s recipe is listed and made only while its event is on, Candy Canes held or not', () => {
    assert.ok(eventAt(WINTER) && !eventAt(SPRING));
    let s = forger(WINTER);
    s.stacks.candy_cane = 20;
    for (const id of ['stag', 'golem', 'boar', 'robin', 'peppermint', 'yule']) {
        assert.equal(recipeListed(s, id, WINTER), true, `${id} in winter`);
        assert.equal(recipeListed(s, id, SPRING), false, `${id} out of it`);
    }
    assert.throws(() => op(s, { type: 'craft', recipe: 'peppermint' }, SPRING), /for the event only/);
    const out = op(s, { type: 'craft', recipe: 'peppermint' }, WINTER);
    assert.equal(out.save.cards[out.result.cards[0].uid].id, 'peppermint_blade');
    assert.equal(out.save.stacks.candy_cane, 14);
    // the others go by the found rule only, in any season
    for (const id of Object.keys(T.recipes.totem.needs)) s.stacks[id] = 1;
    assert.deepEqual([recipeListed(s, 'totem', WINTER), recipeListed(s, 'totem', SPRING)], [true, true]);
});

test('crafting a new recipe uses its materials and coins up and makes its Rare card', () => {
    let s = forger();
    const r = T.recipes.oak_crown;
    for (const [id, n] of Object.entries(r.needs)) s.stacks[id] = n;
    s.stacks.leaves += 3;                                   // (a spare stays)
    assert.equal(recipeState(s, 'oak_crown').ok, true);
    assert.deepEqual(mintPlan(s, { type: 'craft', recipe: 'oak_crown' }), ['oak_crown']);
    const out = op(s, { type: 'craft', recipe: 'oak_crown', serials: [7] });
    const made = out.save.cards['oak_crown#7'];
    assert.ok(made && made.id === 'oak_crown' && CARDS[made.id].element === 'earth');
    assert.deepEqual(out.save.stacks, { leaves: 3 }, 'all it takes is used up');
    assert.equal(out.save.coins, s.coins - (r.coins || 0));
    // with coins: a refusal for coins uses nothing up
    let t = forger();
    const fang = T.recipes.dragon_fang;
    for (const [id, n] of Object.entries(fang.needs)) t.stacks[id] = n;
    t.coins = fang.coins - 1;
    assert.throws(() => op(t, { type: 'craft', recipe: 'dragon_fang' }), /more coins/);
    t.coins = fang.coins;
    const got = op(t, { type: 'craft', recipe: 'dragon_fang' });
    assert.deepEqual([got.save.coins, got.save.stacks, got.save.cards[got.result.cards[0].uid].id], [0, {}, 'dragon_fang']);
    // a blessing, of one epic material and two of its element's
    let b = forger();
    for (const [id, n] of Object.entries(T.recipes.siren_blessing.needs)) b.stacks[id] = n;
    const bl = op(b, { type: 'craft', recipe: 'siren_blessing' });
    assert.deepEqual([CARDS[bl.save.cards[bl.result.cards[0].uid].id].kind, bl.save.coins], ['blessing', b.coins]);
});

test('through the server: a new recipe is made, and an event\'s refused out of its event', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    let n = 40;
    await play({ user: 'eve', ops: [], db, now: SPRING, seed: () => n++ });
    const v = structuredClone(value);
    const sv = v.saves.eve.data;
    sv.player = { ...sv.player, xp: playerXpFor(unlockLevel('forge')) };
    sv.coins = 1000;
    sv.stacks = { ...sv.stacks, ...T.recipes.storm_bow.needs, candy_cane: 10 };
    value = v;
    const r = await play({ user: 'eve', ops: [{ type: 'craft', recipe: 'storm_bow' }, { type: 'craft', recipe: 'yule' }], db, now: SPRING + 1000, seed: () => n++ });
    const [bow, yule] = r.body.results;
    assert.ok(bow.result, bow.error);
    assert.equal(r.body.save.cards[bow.result.cards[0].uid].id, 'storm_bow');
    assert.equal(r.body.save.coins, 1000 - T.recipes.storm_bow.coins);
    assert.match(yule.error || '', /for the event only/);
    assert.equal(r.body.save.stacks.candy_cane, 10, 'the canes are kept');
});
