// The wardrobe: hair, skin and clothes to try on, free for everybody. Opened from Settings. What is tried on shows
// on the figure only; Save makes it the player's look (the setProfile move), for the others to see too.
import { HAIRS, HAIR_COLOURS, SKINS, CLOTHS } from '../../data/looks.js';
import { PARTS, profileOf, readLook, writeLook } from '../../game/profile.js';
import { heroPicture, wearing } from '../hero.js';
import { h, button } from '../dom.js';

const ROWS = [['hairc', 'Hair colour', HAIR_COLOURS], ['skin', 'Skin', SKINS], ['top', 'Top', CLOTHS], ['pants', 'Trousers', CLOTHS], ['cape', 'Cape', CLOTHS]];
const word = (id) => id[0].toUpperCase() + id.slice(1);

export function openWardrobe(ui) {
    const me = profileOf(ui.store.save);
    const on = readLook(me.look);
    const figure = h('div', { class: 'wr-stage' });
    const styles = h('div', { class: 'wr-hairs', role: 'group', 'aria-label': 'Hair' });
    const picks = [];
    const press = (part, id) => { on[part] = id; draw(); };
    const pick = (part, id, label, attrs, ...kids) => {
        const el = h('button', { type: 'button', title: label, 'aria-label': label, data: { part, pick: id }, onClick: () => press(part, id), ...attrs }, ...kids);
        picks.push(el);
        return el;
    };
    const hairs = PARTS.hair.map((id) => {
        const face = h('span', { class: 'wr-face' });
        styles.append(pick('hair', id, HAIRS[id], { class: 'wr-hair' }, face));
        return [id, face];
    });
    function draw() {
        figure.replaceChildren(...['down', 'side', 'up'].map((view) => heroPicture(wearing(writeLook(on), me.hat), { view, walk: true })));
        for (const [id, face] of hairs) face.replaceChildren(heroPicture(writeLook({ ...on, hair: id })));
        for (const el of picks) el.setAttribute('aria-pressed', String(on[el.dataset.part] === el.dataset.pick));
        save.disabled = writeLook(on) === me.look;
    }
    const save = button('Save', () => { if (ui.act({ type: 'setProfile', look: writeLook(on) })) { close(); ui.toast('Your new look is on.'); } }, { cls: 'btn--go' });
    const any = (list) => list[Math.floor(Math.random() * list.length)];
    const close = ui.modal(h('div', { class: 'wardrobe' },
        h('h2', { class: 'head' }, 'Your look'),
        figure,
        h('h3', { class: 'wr-k' }, 'Hair'), styles,
        h('div', { class: 'wr-rows' }, ROWS.map(([part, name, list]) => h('div', { role: 'group', 'aria-label': name },
            h('h3', { class: 'wr-k' }, name),
            h('div', { class: 'wr-colours' }, PARTS[part].map((id) => (id === 'none' ? pick(part, id, 'No cape', { class: 'wr-colour wr-none' })
                : pick(part, id, `${name}: ${word(id)}`, { class: 'wr-colour', style: { '--c': list[id][part === 'skin' ? 0 : 1] } }))))))),
        h('div', { class: 'row wr-foot' }, save,
            button('Surprise me', () => { for (const part of Object.keys(PARTS)) on[part] = any(PARTS[part]); draw(); }),
            button('Cancel', () => close()))), { cls: 'sheet--wardrobe' });
    draw();
}
