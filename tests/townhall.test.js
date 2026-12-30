// The town hall's room (0.48.48, the owner's idea of 2026-12-30: "inside the th we could do a board where multiple projects
// are posted and when one is fulfilled it drops in the game"): its door on the Plaza leads in once it stands, the town's
// projects are posted on the board there (three posters, js/data/townhall.js; js/game/town.js townPosted), the bingo board
// beside it; a building built is told to everybody once (js/ui/townnews.js); the stats page says what is on the board.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { TOWNHALL } from '../js/data/townhall.js';
import { TOWN_BUILT } from '../js/data/townbuilt.js';
import { SWITCHES, setLiveOff } from '../js/data/features.js';
import { setBuilt, setTownPick, setTownBegun } from '../js/game/townbuilt.js';
import { unlockLevel, isOpen, playerXpFor } from '../js/game/player.js';
import { newSave } from '../js/game/save.js';
import { memoryDb } from '../server/memory-db.js';
import { adminTown } from '../server/admin.js';

// just enough of a page for js/ui/townnews.js to put up a banner: elements that keep their children
class Text { constructor(t) { this.nodeType = 3; this.data = String(t); } get textContent() { return this.data; } }
class El {
    constructor(tag) {
        Object.assign(this, { nodeType: 1, tag, kids: [], attrs: {}, dataset: {}, className: '', style: { setProperty() {} } });
        this.classList = { add: (c) => { this.className = `${this.className} ${c}`.trim(); }, toggle() {}, remove() {} };
    }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    removeAttribute(k) { delete this.attrs[k]; }
    addEventListener() {}
    append(...kids) { this.kids.push(...kids.flat().filter((k) => k != null).map((k) => (typeof k === 'object' ? k : new Text(k)))); }
    remove() {}
    get textContent() { return this.kids.map((k) => k.textContent).join(''); }
    set textContent(t) { this.kids = [new Text(t)]; }
}
globalThis.document ??= { createElement: (tag) => new El(tag), createTextNode: (t) => new Text(t) };
const kept = new Map();
globalThis.localStorage ??= { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };

const T0 = Date.UTC(2027, 0, 4, 12);

test('the room: three posters on the project board, every project\'s at each mark and an empty one; the bingo board; the door out to the Plaza', () => {
    const P = TOWNHALL.places;
    assert.deepEqual(Object.keys(P).sort(), ['bingo', 'door', 'town', 'town2', 'town3']);
    assert.equal(P.door.to, 'plaza');
    const xs = ['town', 'town2', 'town3'].map((id) => P[id].spot[0]);
    assert.ok(xs[0] < xs[1] && xs[1] < xs[2], 'left to right, the projects\' order');
    for (const id of ['town', 'town2', 'town3']) {
        const p = P[id];
        assert.deepEqual(Object.keys(p.stages).sort(), T.town.projects.map((x) => x.id).sort(), `${id}: a poster for every project`);
        for (const list of Object.values(p.stages)) assert.equal(list.length, T.town.marks.length + 1, 'the plan, then one a mark');
        assert.equal(p.sprite, p.empty, 'bare till the page puts its project up');
        for (const sprite of [p.empty, ...Object.values(p.stages).flat()]) assert.ok(existsSync(new URL(`../assets/townhall/${sprite}.png`, import.meta.url)), sprite);
    }
    // every place can be stood at (the room's walk: '1' open)
    const cellAt = ([x, y]) => TOWNHALL.walk[Math.floor(y / TOWNHALL.cell)][Math.floor(x / TOWNHALL.cell)];
    for (const [id, p] of Object.entries(P)) assert.equal(cellAt(p.spot), '1', `${id} is reached`);
    // the Plaza's town hall leads in, and takes the lot's place away
    assert.equal(TOWN_BUILT.townhall.to, 'townhall');
    assert.equal(TOWN_BUILT.townhall.takes, 'town');
    // (layout B, the owner's pick of 2026-12-30, then "it feels like a church and the desk is facing the void") the board
    // up at the back, the clerk's counter beside it facing the hall, the council's table in the middle: no pews
    const prop = (sprite) => TOWNHALL.props.filter((q) => q.sprite === sprite);
    const [board] = prop('board'), [desk] = prop('desk'), [table] = prop('table');
    assert.equal(prop('pew').length, 0, 'no pews');
    assert.ok(board.base < table.at[1], 'the board behind the table');
    assert.ok(desk.at[0] + desk.size[0] <= board.at[0] && desk.base < table.base, 'the clerk at the back, left of the board');
    // (in front of the counter, the floor: one can stand there and be served)
    const front = [desk.at[0] + desk.size[0] / 2, desk.base + 6];
    assert.equal(cellAt(front), '1', 'open floor in front of the counter');
    // a picture on the wall for each project, shown once its building stands
    const hung = TOWNHALL.props.filter((q) => q.when);
    assert.deepEqual(hung.map((q) => q.when).sort(), T.town.projects.map((x) => `built:${x.id}`).sort());
    for (const q of hung) {
        assert.equal(q.sprite, q.when.replace(':', '-'));
        assert.ok(q.at[1] + q.size[1] < board.base && existsSync(new URL(`../assets/townhall/${q.sprite}.png`, import.meta.url)), q.sprite);
    }
});

test('the room opens while the town hall stands and town buildings show, at the town\'s level; the posters with the town\'s projects, the bingo board with bingo', async (t) => {
    const { sceneOpen, SHOPS, INDOORS } = await import('../js/ui/scenes.js');
    t.after(() => { setLiveOff([]); setBuilt([]); });
    assert.ok(SHOPS.includes('townhall') && INDOORS.includes('townhall'), 'a room of the Plaza: no loading screen through its door, no snow');
    const s = newSave(3, T0);
    s.player.xp = playerXpFor(unlockLevel('town'));
    setLiveOff([]);
    setBuilt([]);
    assert.equal(sceneOpen(s, 'townhall'), false, 'not built: shut');
    setBuilt(['townhall']);
    assert.equal(sceneOpen(s, 'townhall'), true);
    setLiveOff(['buildings']);
    assert.equal(sceneOpen(s, 'townhall'), false, 'town buildings switched off: it does not stand');
    setLiveOff(['bingo', 'town']);
    assert.equal(sceneOpen(s, 'townhall'), true, 'its bingo and projects off: the hall still open, their places shut');
    assert.deepEqual(['town', 'town2', 'town3', 'bingo', 'townhall'].map(unlockLevel), Array(5).fill(unlockLevel('town')));
    const low = newSave(3, T0);
    assert.equal(isOpen(low, 'town2') || sceneOpen(low, 'townhall'), unlockLevel('town') <= 1);
    const covers = (id) => SWITCHES.find((w) => w.id === id).covers;
    assert.deepEqual(covers('town'), ['town', 'town2', 'town3']);
    assert.deepEqual(covers('bingo'), ['bingo']);
});

test('a building built is told once on each device: a gold banner and a notice under the bell; what stood when the device first heard is only noted', async (t) => {
    const { builtNews } = await import('../js/ui/townnews.js');
    t.after(() => { setLiveOff([]); setBuilt([]); kept.clear(); });
    setLiveOff([]);
    kept.clear();
    const el = new El('div'), notes = [];
    const news = builtNews({ el, onNote: (n) => notes.push(n) });
    const told = () => new Promise((r) => setTimeout(r, 10));
    setBuilt(['townhall']);
    news.heard();
    await told();
    assert.equal(el.kids.length, 0, 'the first answer on a device: the town hall stood before, nobody is told');
    assert.equal(notes.length, 0);
    setBuilt(['clocktower', 'townhall']);
    news.heard();
    await told();
    assert.equal(el.kids.length, 1, 'the clock tower built: a banner');
    assert.match(el.kids[0].textContent, /Built!.*Clock tower.*In the Plaza/);
    assert.equal(el.kids[0].dataset.built, 'clocktower');
    assert.deepEqual(notes.map((n) => [n.key, n.title, n.text, n.go]), [['built:clocktower', 'Built!', 'Clock tower, in the Plaza', 'plaza']]);
    news.heard();
    builtNews({ el, onNote: (n) => notes.push(n) }).heard();
    await told();
    assert.equal(el.kids.length, 1, 'told once, on this device, whatever is loaded again');
    // town buildings switched off: none stands, none told; on again, a building built meanwhile is told then
    setLiveOff(['buildings']);
    setBuilt(['clocktower', 'garden', 'townhall']);
    news.heard();
    await told();
    assert.equal(el.kids.length, 1);
    setLiveOff([]);
    news.heard();
    await told();
    assert.deepEqual(el.kids.map((k) => k.dataset.built), ['clocktower', 'garden']);
});

test('a Built! banner is up its twelve seconds once it can be seen: not counted while a window over it hides it', async (t) => {
    const { builtNews } = await import('../js/ui/townnews.js');
    t.after(() => { setLiveOff([]); setBuilt([]); kept.clear(); });
    setLiveOff([]);
    kept.clear();
    t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
    let hidden = true;                          // (the giver is still in the window they gave in)
    const el = new El('div');
    const news = builtNews({ el, seen: () => !hidden });
    setBuilt(['townhall']);
    news.heard();
    setBuilt(['garden', 'townhall']);
    news.heard();
    t.mock.timers.tick(0);
    const [banner] = el.kids;
    assert.equal(banner.dataset.built, 'garden');
    let gone = false;
    Object.assign(banner, { isConnected: true, remove: () => { gone = true; } });
    t.mock.timers.tick(60 * 1000);
    assert.equal(gone, false, 'a minute in the window: still up, unseen');
    hidden = false;                             // the window closed
    t.mock.timers.tick(11 * 1000);
    assert.equal(gone, false, 'seen 11 s');
    t.mock.timers.tick(1000);
    t.mock.timers.tick(400);
    assert.equal(gone, true, 'seen 12 s: gone');
});

test('the stats page: before the town hall stands, the lot\'s project and "Put on the lot"; once it stands, what is on the board and "Next up"', async (t) => {
    const { townList, townState } = await import('../admin/town.js');
    t.after(() => { setBuilt([]); setTownPick(null); setTownBegun([]); });
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    value = { owners: ['boss'] };
    const ask = (town) => adminTown({ user: 'boss', verified: true, town, now: T0, db });
    const was = T.town.projects;
    T.town.projects = [...was, { id: 'well', name: 'Well', rows: was[1].rows }, { id: 'bridge', name: 'Bridge', rows: was[2].rows }];
    t.after(() => { T.town.projects = was; });
    let got = (await ask({ do: 'list' })).body;
    assert.deepEqual([got.begun, got.board], [[], false]);
    townState.got = got;
    let page = townList();
    assert.match(page, /<b>Town hall<\/b><small>On the lot now<\/small>/);
    assert.match(page, /data-town-pick="clocktower"[^>]*>Put on the lot</);
    // the town hall built, town buildings on: three on the board, the pick up next
    await ask({ do: 'set', id: 'townhall', built: true });
    await db.switchAdmin('boss', 'buildings', false, T0);
    value.town = { bridge: { 'u|bark': { name: 'Ana', n: 3 } } };          // (somebody gave to the bridge: begun)
    got = (await ask({ do: 'pick', id: 'well' })).body;
    assert.deepEqual([got.begun, got.board, got.pick], [['bridge'], true, 'well']);
    townState.got = got;
    page = townList();
    assert.match(page, /<b>Clock tower<\/b><small>On the board now<\/small>/);
    assert.match(page, /<b>Well<\/b><small>On the board now · your pick<\/small>/);
    assert.match(page, /<b>Bridge<\/b><small>On the board now · given to<\/small>/);
    assert.match(page, /<b>Flower garden<\/b><small>Waiting its turn<\/small>[^]*?data-town-pick="garden"[^>]*>Next up</);
    assert.match(page, new RegExp(`up to ${T.town.posted} projects are posted on the board`));
    // town buildings switched off: the lot again, one at a time
    await db.switchAdmin('boss', 'buildings', true, T0);
    townState.got = (await ask({ do: 'list' })).body;
    assert.match(townList(), /<b>Well<\/b><small>On the lot now · your pick<\/small>/);
});
