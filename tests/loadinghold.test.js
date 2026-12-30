// The loading screen held over the game (js/ui/loading.js holdLoading: the page and the server on different versions, the
// new version coming): going to another place does not take it away, nothing under it can be played (the rest of the
// page out of reach, keys stopped), a second hold takes it over, and the game's own screen when it stops takes it away.
import test from 'node:test';
import assert from 'node:assert/strict';

// just enough of a page: elements with classes, children, a few selectors ('.class', 'tag')
class El {
    constructor(tag) { Object.assign(this, { nodeType: 1, tagName: tag.toUpperCase(), children: [], parentNode: null, attrs: {}, dataset: {}, text: '', inert: false }); this.classes = new Set(); }
    get classList() { const c = this.classes; return { add: (...a) => a.forEach((x) => c.add(x)), remove: (...a) => a.forEach((x) => c.delete(x)), contains: (x) => c.has(x) }; }
    set className(s) { this.classes = new Set(String(s).split(' ').filter(Boolean)); }
    get className() { return [...this.classes].join(' '); }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    removeAttribute(k) { delete this.attrs[k]; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    append(...kids) { for (const k of kids) { if (typeof k === 'string') { this.text += k; continue; } k.parentNode?.children.splice(k.parentNode.children.indexOf(k), 1); k.parentNode = this; this.children.push(k); } }
    remove() { if (this.parentNode) { this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; } }
    get isConnected() { let e = this; while (e.parentNode) e = e.parentNode; return e === document.body; }
    set textContent(s) { this.text = String(s); this.children = []; }
    get textContent() { return this.text + this.children.map((k) => k.textContent).join(''); }
    contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
    matches(sel) { return sel.startsWith('.') ? this.classes.has(sel.slice(1)) : this.tagName === sel.toUpperCase(); }
    querySelectorAll(sel) { const out = []; const walk = (e) => { for (const k of e.children) { if (k.matches(sel)) out.push(k); walk(k); } }; walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    cloneNode() { const c = new El(this.tagName); Object.assign(c, { attrs: { ...this.attrs }, dataset: { ...this.dataset }, text: this.text }); c.classes = new Set(this.classes); for (const k of this.children) c.append(k.cloneNode()); return c; }
    focus() { document.activeElement = this; }
    addEventListener() {}
}
const keys = new Set();
globalThis.document = { body: new El('body'), createElement: (tag) => new El(tag), createTextNode: (s) => s, activeElement: null, querySelector: (s) => document.body.querySelector(s), querySelectorAll: (s) => document.body.querySelectorAll(s) };
globalThis.window = { addEventListener: (type, f) => { if (type === 'keydown') keys.add(f); }, removeEventListener: (type, f) => keys.delete(f) };
globalThis.location = { search: '' };
globalThis.__dgTest = { cover: 20 };
/** A key pressed: whether it went on past the page (to the game's own listeners). */
const pressed = () => { let on = true; const e = { target: document.body, stopImmediatePropagation: () => { on = false; } }; for (const f of keys) f(e); return on; };

const { keepLoading, travelCover, holdLoading, dropHold } = await import('../js/ui/loading.js');

// the page as it opened: the loading screen in #app (its scene, its title, its line), kept; then the game in its place
const app = new El('div');
document.body.append(app);
const loading = new El('div');
loading.className = 'loading';
loading.dataset.scenes = 'road plaza';
const say = new El('p');
say.className = 'loading-say';
loading.append(say);
app.append(loading);
keepLoading(app);
loading.remove();
const game = new El('div');
game.className = 'stage';
app.append(game);

test('the hold stays when the player goes to another place, and nothing under it can be played', async () => {
    assert.equal(pressed(), true, 'keys reach the game');
    const again = new El('button');
    const hold = holdLoading(null, 'The game is being updated', again);
    const held = () => document.querySelectorAll('.loading--hold');
    assert.equal(held().length, 1);
    assert.equal(hold.up, true);
    assert.equal(held()[0].classList.contains('loading--travel'), false, 'not a cover between places');
    assert.equal(app.inert, true, 'the game cannot be reached');
    assert.equal(pressed(), false, 'a key goes no further');
    assert.equal(document.activeElement, again, 'its button has the keyboard');
    travelCover('plaza');
    assert.equal(held().length, 1, 'going to another place leaves it');
    assert.equal(document.querySelectorAll('.loading--travel').length, 0, 'and shows no cover over it');
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(held().length, 1);
    // another hold (the new version coming) takes it over: one screen, its words; only the one holding it closes it
    const update = holdLoading(null, 'Updating the game');
    assert.equal(held().length, 1);
    assert.equal(held()[0].querySelector('.loading-say').textContent, 'Updating the game');
    assert.equal(held()[0].querySelectorAll('button').length, 0);
    hold.close();
    assert.equal(held().length, 1, 'the first one no longer holds it');
    assert.equal(hold.up, true);
    update.close();
    assert.equal(held().length, 0);
    assert.equal(hold.up, false);
    assert.equal(app.inert, false, 'the game can be reached again');
    assert.equal(pressed(), true);
    // taken away by something else: not up, and the next hold makes a new one
    const third = holdLoading(null, 'The game is being updated');
    held()[0].remove();
    assert.equal(third.up, false);
    holdLoading(null, 'The game is being updated');
    assert.equal(held().length, 1);
    assert.equal(app.inert, true);
    // the game stopped (another tab has it): its own screen is not hidden
    dropHold();
    assert.equal(held().length, 0);
    assert.equal(app.inert, false);
    assert.equal(pressed(), true);
});

test('with no hold, a cover between places shows for a moment, as before', async () => {
    travelCover('plaza');
    const cover = document.querySelector('.loading--travel');
    assert.ok(cover);
    assert.equal(cover.dataset.scene, 'plaza', 'the place\'s own scene');
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(document.querySelectorAll('.loading--travel').length, 0);
});
