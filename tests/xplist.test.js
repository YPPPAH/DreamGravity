// The level's list of every XP (js/ui/xplist.js): a box to tick on each, a ticked XP shown in the top bar beside the
// level. The ticks are settings.xps (the rows' keys, by commas), kept with the save; the server takes any XP's key and
// nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tickedXps, xpsTicked, XPS_AT_FIRST } from '../js/ui/xplist.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = 1_800_000_000_000;

test('never ticked, the bar shows Luck beside the level, as it did before the boxes came; a tick keeps the list\'s order', () => {
    assert.deepEqual(XPS_AT_FIRST, ['luck']);
    assert.deepEqual(tickedXps(newSave(1, NOW)), ['luck'], 'a new save: the Luck clover, as before');
    assert.deepEqual(tickedXps({ settings: { xps: '' } }), [], 'all unticked: nothing but the level');
    assert.deepEqual(tickedXps({ settings: { xps: 'fish,luck' } }), ['fish', 'luck']);
    assert.deepEqual(tickedXps({}), ['luck'], 'a save with no settings');
    const order = ['pxp', 'fish', 'luck'];
    assert.equal(xpsTicked(['luck'], 'fish', true, order), 'fish,luck', 'in the list\'s order, whichever was ticked first');
    assert.equal(xpsTicked(['fish', 'luck'], 'luck', false, order), 'fish');
    assert.equal(xpsTicked(['fish'], 'fish', false, order), '');
    assert.equal(xpsTicked(['fish'], 'fish', true, order), 'fish', 'ticked twice: once');
    // an XP not listed now (the Mountains' Mining on a page without them, Luck switched off) keeps its tick
    assert.equal(xpsTicked(['mine', 'luck'], 'fish', true, order), 'fish,luck,mine');
    assert.equal(xpsTicked(['luck'], 'mine', true, ['pxp', 'fish', 'mine', 'luck']), 'mine,luck');
});

test('the ticks go into the save\'s settings, on the page and on the server; a value that is not a list of keys is refused', async () => {
    const s = newSave(1, NOW);
    assert.equal(applyOp(s, { type: 'setting', key: 'xps', value: 'fish,luck' }, { now: NOW }).save.settings.xps, 'fish,luck');
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const send = (op, n) => play({ user: 'ana', verified: true, ops: [{ type: 'setting', key: 'xps', ...op }], db, now: NOW + n * 1000, seed: () => 7 });
    await play({ user: 'ana', verified: true, ops: [], db, now: NOW, seed: () => 7 });
    let n = 0;
    for (const good of ['fish', 'fish,luck', 'luck', '', 'pxp,fish,mine,luck']) {
        const r = await send({ value: good }, ++n);
        assert.deepEqual(r.body.results, [{ result: {} }], `'${good}' is taken`);
        assert.equal(value.saves.ana.data.settings.xps, good);
    }
    await send({ value: 'fish,luck' }, ++n);
    for (const bad of ['Fish', 'fish;luck', 'fish,', ',luck', 'fish luck', 'abcdefghi', Array(13).fill('luck').join(), 5, null, ['fish'], { fish: 1 }]) {
        const r = await send({ value: bad }, ++n);
        assert.deepEqual(r.body.results, [{ error: 'That move is not allowed.' }], `${JSON.stringify(bad)} is refused`);
        assert.equal(value.saves.ana.data.settings.xps, 'fish,luck', 'and the ticks stay as they were');
    }
    // the coins' ticks are as they were
    const w = await play({ user: 'ana', verified: true, ops: [{ type: 'setting', key: 'wallet', value: 'dust,packs' }, { type: 'setting', key: 'wallet', value: 'fish' }], db, now: NOW + ++n * 1000, seed: () => 7 });
    assert.deepEqual(w.body.results, [{ result: {} }, { error: 'That move is not allowed.' }]);
    assert.equal(value.saves.ana.data.settings.wallet, 'dust,packs');
});
