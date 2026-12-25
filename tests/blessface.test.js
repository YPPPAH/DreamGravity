// A blessing's design (the Index, the Forge's recipes, a shop's offer) says what it does with the range of its power, as a
// blessing held says it with its own (0.47.28: the names stay in the details), and what a blessing gives the creature
// that carries it is said in the same words (js/ui/card.js designEl, bonusText; js/game/describe.js blessingRangeFace).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { blessingRangeFace, blessingFace, passiveFace } from '../js/game/describe.js';
import { evenQuality, unitOf } from '../js/game/cards.js';

// just enough of a page for js/ui/card.js to draw a card with: elements that keep their classes and children
class Text { constructor(t) { this.nodeType = 3; this.data = String(t); } get textContent() { return this.data; } }
class El {
    constructor(tag) {
        Object.assign(this, { nodeType: 1, tag, kids: [], attrs: {}, dataset: {}, className: '', style: { setProperty() {} } });
        this.classList = { add: (c) => { this.className = `${this.className} ${c}`.trim(); } };
    }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener() {}
    append(...kids) { this.kids.push(...kids); }
    after() {}
    get textContent() { return this.kids.map((k) => k.textContent).join(''); }
    set textContent(t) { this.kids = [new Text(t)]; }
    get all() { return this.kids.filter((k) => k instanceof El).flatMap((k) => [k, ...k.all]); }
    querySelectorAll(sel) { return this.all.filter((e) => e.className.split(/\s+/).includes(sel.replace(/^\./, ''))); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
globalThis.document ??= { createElement: (tag) => new El(tag), createTextNode: (t) => new Text(t) };
const { designEl, bonusText } = await import('../js/ui/card.js');

const BLESSINGS = CARD_IDS.filter((id) => CARDS[id].kind === 'blessing');

test('a blessing design\'s face is what it does with the range of its power, never its short name', () => {
    assert.ok(BLESSINGS.length >= 80);
    for (const id of BLESSINGS) {
        const def = CARDS[id];
        const [lo, hi] = def.stats.power;
        const el = designEl(def);
        const face = el.querySelector('.card-line--bless');
        const lines = el.querySelector('.card-body').kids.map((k) => k.textContent);
        assert.ok(face, `${id}: a face line`);
        assert.equal(face.textContent, blessingRangeFace(def), id);
        assert.deepEqual(lines, [blessingRangeFace(def), 'Blessing'], `${id}: what it does, then 'Blessing' under it, as a blessing held`);
        assert.ok(face.textContent.includes(lo === hi ? `${lo}%` : `${lo}-${hi}%`) && !/undefined|NaN|null/.test(face.textContent), `${id}: "${face.textContent}"`);
        // (its old face: "Dragon 30-39%", the short name and the range)
        assert.ok(!el.textContent.includes(`${def.short} ${lo}`) && el.querySelector('.card-stat') === null, `${id}: "${el.textContent}"`);
        // the same words as its card once held, the low number for the range
        assert.equal(face.textContent.replace(`${lo}-${hi}%`, `${lo}%`), blessingFace(def), id);
    }
});

test('the Forge\'s Rare blessings read as what they do: Dragon Blessing gives damage at battle start', () => {
    const [lo, hi] = CARDS.dragon_blessing.stats.power;
    assert.equal(blessingRangeFace(CARDS.dragon_blessing), `Start: +${lo}-${hi}% dmg`);
    for (const id of Object.values(T.recipes).map((r) => r.makes).filter((m) => CARDS[m].kind === 'blessing')) {
        assert.ok(!blessingRangeFace(CARDS[id]).startsWith(CARDS[id].short), `${id}: "${blessingRangeFace(CARDS[id])}"`);
    }
    // a range of one number is that number ("3%", not "3-3%")
    const one = { grant: { triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'weakestAlly', pctMax: '$' }] }] }, stats: { power: [3, 3] } };
    assert.equal(blessingRangeFace(one), 'Each turn: 3% ally heal');
});

test('what a blessing gives its creature is what it does, at the power it fights with there (x1.5 on its element)', () => {
    const creatureOf = (element) => CARD_IDS.find((id) => CARDS[id].kind === 'creature' && CARDS[id].element === element);
    const card = (id, q) => ({ id, n: 1, q: evenQuality(id, q), xp: 0 });
    for (const id of BLESSINGS.filter((i) => CARDS[i].element !== 'any')) {
        const def = CARDS[id];
        const other = T.elements.find((e) => e !== def.element);
        for (const c of [card(creatureOf(def.element), 50), card(creatureOf(other), 50)]) {
            const b = card(id, 100);
            const words = bonusText(b, c, { mark: false });
            assert.equal(words, passiveFace(unitOf(c, null, b).passives.at(-1)), `${id} on ${c.id}`);
            assert.ok(!words.startsWith(`${def.short} `), `${id}: "${words}"`);
        }
    }
    const fire = card(creatureOf('fire'), 50), water = card(creatureOf('water'), 50), dragon = card('dragon_blessing', 100);
    const best = CARDS.dragon_blessing.stats.power[1];
    assert.equal(bonusText(dragon, water), `Start: +${best}% dmg`);
    assert.equal(bonusText(dragon, fire), `Start: +${Math.floor(best * T.attach.matchPct / 100)}% dmg (x${T.attach.matchPct / 100})`);
});
