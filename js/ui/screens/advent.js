// The advent calendar under the Plaza's Christmas tree: a door for each day, a pack behind it.
import { T } from '../../data/tuning.js';
import { PLAZA } from '../../data/plaza.js';
import { adventDay, adventPack, adventOpened } from '../../game/advent.js';
import { h, pix, button } from '../dom.js';
import { dateKey } from '../platform.js';
import { openPacks, packImg, packName } from './packs.js';

export function adventScreen(ui) {
    const s = ui.store.save;
    const key = dateKey();
    const today = adventDay(key);
    if (!today) {
        return { el: h('section', { class: 'screen advent' }, h('div', { class: 'panel' }, h('p', { class: 'plain' }, 'The advent calendar is closed. It opens in December.'))) };
    }
    const opened = adventOpened(s, today.year);
    const dayKey = (day) => `${key.slice(0, 8)}${String(day).padStart(2, '0')}`;
    const open = () => {
        const r = ui.act({ type: 'openAdvent' });
        if (!r) return;
        const pack = r.pack;
        const close = ui.modal(h('div', { class: 'advent-got' },
            h('h2', { class: 'head head--win' }, `Door ${today.day}`),
            packImg(pack, 'pack-img--big'),
            h('p', { class: 'plain center' }, packName(pack)),
            h('div', { class: 'row row--center' },
                button('Open it', () => { close(); openPacks(ui, pack); }, { cls: 'btn--go' }),
                button('Later', () => close()))),
        { cls: 'sheet--small' });
    };
    const doors = [];
    for (let day = 1; day <= T.advent.days; day++) {
        const isOpen = opened.includes(day);
        const state = isOpen ? 'open' : day === today.day ? 'today' : day < today.day ? 'missed' : 'shut';
        // every door is a present, wrapped in one of a few papers; an opened one stands open with its pack over it
        const paper = (day * 5 + 2) % PLAZA.gifts;
        const face = [pix(`assets/plaza/gift-${paper}${isOpen ? '-open' : ''}.png`, '', 'door-gift'), isOpen ? packImg(adventPack(s.seed, dayKey(day))) : null, h('b', null, String(day))];
        const label = { open: `Door ${day}: opened, ${isOpen ? packName(adventPack(s.seed, dayKey(day))) : ''}`, today: `Door ${day}: open it`, missed: `Door ${day}: missed`, shut: `Door ${day}: not yet` }[state];
        doors.push(state === 'today'
            ? h('button', { type: 'button', class: 'door door--today', data: { day }, 'aria-label': label, onClick: open }, face)
            : h('span', { class: `door door--${state}`, data: { day }, role: 'img', 'aria-label': label }, face));
    }
    return {
        el: h('section', { class: 'screen advent' },
            h('div', { class: 'calendar' }, h('p', { class: 'calendar-head', 'aria-hidden': 'true' }, 'December'), h('div', { class: 'doors' }, doors)),
            opened.includes(today.day)
                ? h('p', { class: 'plain center' }, 'Come back tomorrow for the next door.')
                : button(`Open door ${today.day}`, open, { cls: 'btn--go btn--big' })),
    };
}
