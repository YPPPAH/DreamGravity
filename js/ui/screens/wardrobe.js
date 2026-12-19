// The wardrobe: hair, skin, height and clothes to try on, free for everybody, and the hats, capes, tops, hairstyles, hair dyes,
// boots and accessories that are the player's (the clothes shop sells them; the crown comes with the Sunken Crown treasure, and
// what js/data/looks.js REWARDS lists is earned: those wear a gold border). What was bought is shown as it looks, on the player.
// Opened at the clothes shop's mirror (Settings has no way to it since 0.47.9), where the player's outfits are kept too (looks put on at once). What is tried
// on shows on the figure only; Save makes it the player's look (the setProfile move), for the others to see too.
import { T } from '../../data/tuning.js';
import { HAIRS, HAIR_COLOURS, SKINS, CLOTHS, CAPES, TOPS, HAT_NAMES, HAT_NEEDS, BODIES, DYES, ACCESSORIES, REWARDS, bootCloth, clothName } from '../../data/looks.js';
import { PARTS, mayWear, ownLook, profileOf, readLook, writeLook } from '../../game/profile.js';
import { heroPicture, wearing } from '../hero.js';
import { h, icon, num, button } from '../dom.js';

const word = (id) => id[0].toUpperCase() + id.slice(1);
/** What is not sold but earned or given: its picture wears a gold border. */
const PRIZE = (id) => Object.hasOwn(REWARDS, id) || Object.hasOwn(HAT_NEEDS, id);

export function openWardrobe(ui, { mirror = false } = {}) {
    const me = profileOf(ui.store.save);
    const on = { ...readLook(me.look), hat: me.hat || null };
    const figure = h('div', { class: 'wr-stage' });
    const styles = h('div', { class: 'wr-hairs' });
    const picks = [];
    const press = (part, id) => { on[part] = part === 'hat' && id === 'none' ? null : id; draw(); };
    const pick = (part, id, label, attrs, ...kids) => {
        const el = h('button', { type: 'button', title: label, 'aria-label': label, data: { part, pick: id }, onClick: () => press(part, id), ...attrs }, ...kids);
        if (PRIZE(id)) el.classList.add('wr-hair--prize');
        picks.push(el);
        return el;
    };
    const hairs = PARTS.hair.filter((id) => mayWear(ui.store.save, 'hair', id)).map((id) => {
        const face = h('span', { class: 'wr-face' });
        styles.append(pick('hair', id, HAIRS[id], { class: 'wr-hair' }, face));
        return [id, face];
    });
    // (a hat is shown on its own head: the hair of the look under it; an accessory too)
    const heads = (part, ids, name) => ids.map((id) => {
        const face = h('span', { class: `wr-face ${part === 'hat' ? 'wr-face--hat' : ''}`.trim() });
        return { part, id, face, el: pick(part, id, name(id), { class: 'wr-hair' }, face) };
    });
    const hats = heads('hat', Object.keys(HAT_NAMES).filter((id) => mayWear(ui.store.save, 'hat', id)), (id) => HAT_NAMES[id]);
    const parts = Object.fromEntries(Object.keys(PARTS).map((part) => [part, PARTS[part].filter((id) => mayWear(ui.store.save, part, id))]));
    parts.body = Object.keys(BODIES);
    const faces = heads('face', parts.face.filter((id) => id !== 'none'), (id) => ACCESSORIES.face[id]);
    const necks = heads('neck', parts.neck.filter((id) => id !== 'none'), (id) => ACCESSORIES.neck[id]);
    // the height, and the tops and capes of the shop: each shown whole, on the player (a cape from behind)
    const whole = (part, ids, name, view = 'down') => ids.map((id) => {
        const box = h('span', { class: 'wr-face wr-face--whole' });
        return { part, id, view, box, el: pick(part, id, name(id), { class: 'wr-hair' }, box) };
    });
    const heights = whole('body', parts.body, (id) => `Height: ${BODIES[id]}`);
    const shopTops = whole('top', parts.top.filter((id) => TOPS[id]), (id) => TOPS[id].name);
    const shopCapes = whole('cape', parts.cape.filter((id) => CAPES[id]), (id) => CAPES[id].name, 'up');
    const look = () => wearing(writeLook(on), on.hat);
    function draw() {
        figure.replaceChildren(...['down', 'side', 'up'].map((view) => heroPicture(look(), { view, walk: true })));
        for (const w of hats) w.face.replaceChildren(heroPicture(wearing(writeLook(on), w.id)));
        for (const w of [...faces, ...necks]) w.face.replaceChildren(heroPicture(wearing(writeLook({ ...on, [w.part]: w.id }), on.hat)));
        for (const [id, face] of hairs) face.replaceChildren(heroPicture(writeLook({ ...on, hair: id })));
        for (const w of [...heights, ...shopTops, ...shopCapes]) w.box.replaceChildren(heroPicture(wearing(writeLook({ ...on, [w.part]: w.id }), on.hat), { view: w.view }));
        for (const el of picks) el.setAttribute('aria-pressed', String((on[el.dataset.part] || 'none') === el.dataset.pick));
        save.disabled = writeLook(on) === me.look && on.hat === (me.hat || null);
        if (mirror) drawOutfits();
    }
    const section = (name, ...kids) => h('section', { class: 'wr-part', role: 'group', 'aria-label': name }, h('h3', { class: 'wr-k' }, name), ...kids);
    const colours = (part, name, list, tone = (id) => list[id][part === 'skin' ? 0 : 1]) => h('div', { class: 'wr-colours' }, parts[part].filter((id) => id === 'none' || list[id] || part === 'boots').map((id) => (id === 'none' ? pick(part, id, 'No cape', { class: 'wr-colour wr-none' })
        : pick(part, id, `${name}: ${DYES[id] && part === 'hairc' ? DYES[id] : part === 'boots' ? clothName(id) || 'Leather boots' : word(id)}`, { class: 'wr-colour', style: { '--c': tone(id) } }))));
    const none = (part, label) => pick(part, 'none', label, { class: 'wr-hair wr-none' });
    const save = button('Save', () => { if (ui.act({ type: 'setProfile', look: writeLook(on), hat: on.hat })) { close(); ui.toast('Your new look is on.'); } }, { cls: 'btn--go' });
    const any = (list) => list[Math.floor(Math.random() * list.length)];

    // ---- the outfits, at the shop's mirror: a look kept in each, put on at once; more places to keep one are bought here
    const outfitsBox = h('div', { class: 'wr-outfits' });
    function drawOutfits() {
        const s = ui.store.save;
        const kept = s.outfits || [];
        const slots = s.outfitSlots || T.clothes.outfits.free;
        const boxes = Array.from({ length: slots }, (_, i) => {
            const o = kept[i];
            const worn = o && writeLook(on) === o.look && on.hat === (o.hat || null);
            return h('div', { class: 'wr-outfit' },
                o ? h('button', { type: 'button', class: 'wr-hair wr-outfit-pic', 'aria-pressed': String(!!worn), 'aria-label': `Put on outfit ${i + 1}`, title: `Outfit ${i + 1}`,
                    onClick: () => { Object.assign(on, readLook(ownLook(s, o.look)), { hat: o.hat && mayWear(s, 'hat', o.hat) ? o.hat : null }); draw(); } },
                h('span', { class: 'wr-face wr-face--whole' }, heroPicture(wearing(o.look, o.hat))))
                    : h('span', { class: 'wr-outfit-pic wr-outfit--empty' }, `${i + 1}`),
                button(o ? 'Keep this here' : 'Keep this look', () => { if (ui.act({ type: 'outfitSave', slot: i, look: writeLook(on), hat: on.hat })) { ui.toast(`Kept as outfit ${i + 1}.`); draw(); } }, { cls: 'wr-small' }));
        });
        const more = slots < T.clothes.outfits.most
            ? button(['One more outfit ', icon('coin', 'coins'), ` ${num(T.clothes.outfits.price)}`], () => { if (ui.act({ type: 'outfitBuy' })) draw(); }, { cls: 'wr-small', disabled: s.coins < T.clothes.outfits.price })
            : null;
        outfitsBox.replaceChildren(h('div', { class: 'wr-hairs wr-wholes' }, boxes), ...(more ? [more] : []));          // (all bought: no button, and no word for it)
    }

    const close = ui.modal(h('div', { class: 'wardrobe' },
        h('h2', { class: 'head' }, 'Your look'),
        figure,
        mirror ? section('Outfits', outfitsBox) : null,
        // each part in turn, what there is of it first (pictures: the hats, hairstyles, accessories, heights, the shop's capes and
        // tops) and its colours under it; a dye of the shop is a colour too, and shown as one, and so are boots
        hats.length ? section('Hat', h('div', { class: 'wr-hairs wr-hats' }, none('hat', 'No hat'), hats.map((w) => w.el))) : null,
        section('Hair', styles, colours('hairc', 'Hair colour', HAIR_COLOURS)),
        faces.length ? section('Face', h('div', { class: 'wr-hairs' }, none('face', 'Nothing on the face'), faces.map((w) => w.el))) : null,
        necks.length ? section('Neck', h('div', { class: 'wr-hairs' }, none('neck', 'Nothing round the neck'), necks.map((w) => w.el))) : null,
        section('Height', h('div', { class: 'wr-hairs wr-wholes' }, heights.map((w) => w.el))),
        section('Cape', shopCapes.length ? h('div', { class: 'wr-hairs wr-wholes' }, shopCapes.map((w) => w.el)) : null, colours('cape', 'Cape', CLOTHS)),
        section('Top', shopTops.length ? h('div', { class: 'wr-hairs wr-wholes' }, shopTops.map((w) => w.el)) : null, colours('top', 'Top', CLOTHS)),
        section('Trousers', colours('pants', 'Trousers', CLOTHS)),
        parts.boots.length > 1 ? section('Boots', colours('boots', 'Boots', CLOTHS, (id) => bootCloth(id)[1])) : null,
        section('Skin', colours('skin', 'Skin', SKINS)),
        h('div', { class: 'row wr-foot' }, save,
            button('Surprise me', () => { for (const part of Object.keys(parts)) on[part] = any(parts[part]); draw(); }),
            button('Cancel', () => close()))), { cls: 'sheet--wardrobe' });
    draw();
}
