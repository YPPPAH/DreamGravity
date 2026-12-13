// The wardrobe: hair, skin and clothes to try on, free for everybody, and the hats, capes, tops and hairstyles that are the
// player's (the clothes shop sells them). Opened from Settings, and at the shop's mirror. What is tried on shows
// on the figure only; Save makes it the player's look (the setProfile move), for the others to see too.
import { HAIRS, HAIR_COLOURS, SKINS, CLOTHS, CAPES, TOPS, HAT_NAMES, capeCloth, topCloth } from '../../data/looks.js';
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
    const hats = (ui.store.save.closet || []).filter((id) => HAT_NAMES[id] && mayWear(ui.store.save, 'hat', id)).map((id) => {
        const face = h('span', { class: 'wr-face wr-face--hat' });
        return [id, face, pick('hat', id, HAT_NAMES[id], { class: 'wr-hair' }, face)];
    });
    const parts = Object.fromEntries(Object.keys(PARTS).map((part) => [part, PARTS[part].filter((id) => mayWear(ui.store.save, part, id))]));
    function draw() {
        figure.replaceChildren(...['down', 'side', 'up'].map((view) => heroPicture(wearing(writeLook(on), on.hat), { view, walk: true })));
        for (const [id, face] of hats) face.replaceChildren(heroPicture(wearing(writeLook(on), id)));
        for (const [id, face] of hairs) face.replaceChildren(heroPicture(writeLook({ ...on, hair: id })));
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
        h('div', { class: 'wr-rows' }, ROWS.map(([part, name, list]) => h('div', { role: 'group', 'aria-label': name },
            h('h3', { class: 'wr-k' }, name),
            h('div', { class: 'wr-colours' }, parts[part].map((id) => (id === 'none' ? pick(part, id, 'No cape', { class: 'wr-colour wr-none' })
                : pick(part, id, (part === 'cape' && CAPES[id]?.name) || (part === 'top' && TOPS[id]?.name) || `${name}: ${word(id)}`,
                    { class: `wr-colour ${(part === 'cape' && CAPES[id]) || (part === 'top' && TOPS[id]) ? 'wr-own' : ''}`.trim(), style: { '--c': (part === 'cape' ? capeCloth(id) : part === 'top' ? topCloth(id) : list[id])[part === 'skin' ? 0 : 1] } }))))))),
        h('div', { class: 'row wr-foot' }, save,
            button('Surprise me', () => { for (const part of Object.keys(parts)) on[part] = any(parts[part]); draw(); }),
            button('Cancel', () => close()))), { cls: 'sheet--wardrobe' });
    draw();
}
