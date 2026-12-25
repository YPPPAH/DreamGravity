// Who is online: a button at the bottom right of the world, with how many are, that opens the list of
// everybody (this player first): their look, name, the place they are in and whether they are away (AFK).
// A name opens that player's profile; Go takes this player to the same place, when they may be there (js/ui/scenes.js
// sceneOpen: by level, the River by fishing level, the casino's upper floor with the casino...).
// Only for a signed-in player (one with an email): a guest sees no button.
import { h, icon, setText } from './dom.js';
import { heroPicture } from './hero.js';
import { placeName } from './profile.js';
import { sceneOpen } from './scenes.js';

/**
 * @param {object} o
 * @param {object} o.lobby                       js/ui/lobby.js (`everyone`)
 * @param {() => object} o.me                    this player: { name, look, hat }
 * @param {() => string} o.here                  the place this player is in
 * @param {() => object} o.save                  the save (which places are open)
 * @param {(id: string) => void} o.go            to a place
 * @param {(p: object) => void} o.profile        opens a player's profile ({ key, name, room, afk })
 * @param {() => boolean} o.allowed              whether this player may see it (signed in, not a guest)
 */
export function createOnline({ lobby, me, here, save, go, profile, allowed }) {
    let open = false;
    const count = h('span', { class: 'online-n' });
    const btn = h('button', { type: 'button', class: 'online-btn', 'aria-label': 'Who is online', title: 'Who is online', 'aria-expanded': 'false', onClick: () => show(!open) }, icon('people', ''), count);
    const list = h('div', { class: 'online-list' });
    const head = h('b', null, 'Online');
    const panel = h('div', { class: 'online-panel', hidden: true, role: 'dialog', 'aria-label': 'Who is online' },
        h('div', { class: 'online-head' }, head, h('button', { type: 'button', class: 'online-x', 'aria-label': 'Close', onClick: () => show(false) }, '×')),
        list);
    const el = h('div', { class: 'online' }, panel, btn);

    function show(on) {
        open = on;
        panel.hidden = !on;
        btn.setAttribute('aria-expanded', String(on));
        draw();
    }

    const face = (look, hat) => h('span', { class: 'online-face' }, heroPicture(hat ? `${look}-${hat}` : look));
    function row(p, mine) {
        const there = p.room === here();
        const can = !mine && !there && sceneOpen(save(), p.room);
        return h('div', { class: `online-row${mine ? ' is-me' : ''}`, data: { player: mine ? 'me' : p.key } },
            face(p.look, p.hat),
            h('span', { class: 'online-who' },
                // (a name as its player wrote it: never translated)
                mine ? h('b', { translate: 'no' }, p.name, h('span', { class: 'online-you' }, ' (you)'))
                    : h('button', { type: 'button', class: 'online-name', translate: 'no', onClick: () => { show(false); profile(p); } }, p.name),
                h('span', { class: 'online-where' }, there && !mine ? 'Here, in ' : 'In ', placeName(p.room), p.afk ? h('span', { class: 'online-afk' }, 'AFK') : null)),
            can ? h('button', { type: 'button', class: 'btn btn--go online-go', onClick: () => { show(false); go(p.room); } }, 'Go') : null);
    }

    function draw() {
        const ok = allowed();
        el.hidden = !ok;
        if (!ok) { if (open) show(false); return; }
        const others = lobby.everyone;
        count.textContent = String(others.length + 1);
        if (!open) return;
        setText(head, `Online ${others.length + 1}`);
        // the ones in the same place first, then by place, then by name
        const h0 = here();
        others.sort((a, b) => (b.room === h0) - (a.room === h0) || a.room.localeCompare(b.room) || a.name.localeCompare(b.name));
        list.replaceChildren(row({ ...me(), room: h0, afk: false }, true), ...others.map((p) => row(p, false)),
            ...(others.length ? [] : [h('p', { class: 'online-empty' }, 'Nobody else is online right now.')]));
    }
    draw();

    return { el, draw, get open() { return open; } };
}
