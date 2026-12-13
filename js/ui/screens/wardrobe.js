// The wardrobe: hair, skin, height and clothes to try on, free for everybody, and the hats, capes, tops, hairstyles and hair
// dyes that are the player's (the clothes shop sells them; the crown comes with the Sunken Crown treasure). What was bought is
// shown as it looks, on the player. Opened from Settings, and at the shop's mirror. What is tried on shows
// on the figure only; Save makes it the player's look (the setProfile move), for the others to see too.
import { HAIRS, HAIR_COLOURS, SKINS, CLOTHS, CAPES, TOPS, HAT_NAMES, BODIES, DYES } from '../../data/looks.js';
import { PARTS, mayWear, profileOf, readLook, writeLook } from '../../game/profile.js';
import { heroPicture, wearing } from '../hero.js';
import { h, button } from '../dom.js';

const ROWS = [['hairc', 'Hair colour', HAIR_COLOURS], ['skin', 'Skin', SKINS], ['top', 'Top', CLOTHS], ['pants', 'Trousers', CLOTHS], ['cape', 'Cape', CLOTHS]];
const word = (id) => id[0].toUpperCase() + id.slice(1);

export function openWardrobe(ui) {
    const me = profileOf(ui.store.save);
    const on = { ...readLook(me.look), hat: me.hat || null };
    const figure = h('div', { class: 'wr-stage' });
    const styles = h('div', { class: 'wr-hairs', role: 'group', 'aria-label': 'Hair' });
    const picks = [];
    const press = (part, id) => { on[part] = part === 'hat' && id === 'none' ? null : id; draw(); };
    const pick = (part, id, label, attrs, ...kids) => {
        const el = h('button', { type: 'button', title: label, 'aria-label': label, data: { part, pick: id }, onClick: () => press(part, id), ...attrs }, ...kids);
        picks.push(el);
        return el;
    };
    const hairs = PARTS.hair.filter((id) => mayWear(ui.store.save, 'hair', id)).map((id) => {
        const face = h('span', { class: 'wr-face' });
        styles.append(pick('hair', id, HAIRS[id], { class: 'wr-hair' }, face));
        return [id, face];
    });
    // (a hat is shown on its own head: the hair of the look under it)
    const hats = Object.keys(HAT_NAMES).filter((id) => mayWear(ui.store.save, 'hat', id)).map((id) => {
        const face = h('span', { class: 'wr-face wr-face--hat' });
        return [id, face, pick('hat', id, HAT_NAMES[id], { class: 'wr-hair' }, face)];
    });
    const parts = Object.fromEntries(Object.keys(PARTS).map((part) => [part, PARTS[part].filter((id) => mayWear(ui.store.save, part, id))]));
    parts.body = Object.keys(BODIES);
    // the height, and the tops and capes of the shop: each shown whole, on the player (a cape from behind)
    const whole = (part, ids, name, view = 'down') => ids.map((id) => {
        const box = h('span', { class: 'wr-face wr-face--whole' });
        return { part, id, view, box, el: pick(part, id, name(id), { class: 'wr-hair' }, box) };
    });
    const heights = whole('body', parts.body, (id) => `Height: ${BODIES[id]}`);
    const shopTops = whole('top', parts.top.filter((id) => TOPS[id]), (id) => TOPS[id].name);
    const shopCapes = whole('cape', parts.cape.filter((id) => CAPES[id]), (id) => CAPES[id].name, 'up');
    function draw() {
        figure.replaceChildren(...['down', 'side', 'up'].map((view) => heroPicture(wearing(writeLook(on), on.hat), { view, walk: true })));
        for (const [id, face] of hats) face.replaceChildren(heroPicture(wearing(writeLook(on), id)));
        for (const [id, face] of hairs) face.replaceChildren(heroPicture(writeLook({ ...on, hair: id })));
        for (const w of [...heights, ...shopTops, ...shopCapes]) w.box.replaceChildren(heroPicture(wearing(writeLook({ ...on, [w.part]: w.id }), on.hat), { view: w.view }));
        for (const el of picks) el.setAttribute('aria-pressed', String((on[el.dataset.part] || 'none') === el.dataset.pick));
        save.disabled = writeLook(on) === me.look && on.hat === (me.hat || null);
    }
    const save = button('Save', () => { if (ui.act({ type: 'setProfile', look: writeLook(on), hat: on.hat })) { close(); ui.toast('Your new look is on.'); } }, { cls: 'btn--go' });
    const any = (list) => list[Math.floor(Math.random() * list.length)];
    const close = ui.modal(h('div', { class: 'wardrobe' },
        h('h2', { class: 'head' }, 'Your look'),
        figure,
        h('h3', { class: 'wr-k' }, 'Hair'), styles,
        hats.length ? [h('h3', { class: 'wr-k' }, 'Hat'), h('div', { class: 'wr-hairs wr-hats', role: 'group', 'aria-label': 'Hat' }, pick('hat', 'none', 'No hat', { class: 'wr-hair wr-none' }), hats.map(([, , el]) => el))] : null,
        h('h3', { class: 'wr-k' }, 'Height'), h('div', { class: 'wr-hairs wr-wholes', role: 'group', 'aria-label': 'Height' }, heights.map((w) => w.el)),
        shopTops.length || shopCapes.length ? [h('h3', { class: 'wr-k' }, 'From the clothes shop'),
            h('div', { class: 'wr-hairs wr-wholes', role: 'group', 'aria-label': 'From the clothes shop' }, [...shopTops, ...shopCapes].map((w) => w.el))] : null,
        // (plain colours: a dye of the shop is a colour too, and shown as one)
        h('div', { class: 'wr-rows' }, ROWS.map(([part, name, list]) => h('div', { role: 'group', 'aria-label': name },
            h('h3', { class: 'wr-k' }, name),
            h('div', { class: 'wr-colours' }, parts[part].filter((id) => id === 'none' || list[id]).map((id) => (id === 'none' ? pick(part, id, 'No cape', { class: 'wr-colour wr-none' })
                : pick(part, id, `${name}: ${DYES[id] && part === 'hairc' ? DYES[id] : word(id)}`, { class: 'wr-colour', style: { '--c': list[id][part === 'skin' ? 0 : 1] } }))))))),
        h('div', { class: 'row wr-foot' }, save,
            button('Surprise me', () => { for (const part of Object.keys(parts)) on[part] = any(parts[part]); draw(); }),
            button('Cancel', () => close()))), { cls: 'sheet--wardrobe' });
    draw();
}
