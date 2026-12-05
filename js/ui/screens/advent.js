// The advent calendar under the Plaza's Christmas tree: a present for each day, a pack inside it.
// The whole menu is the calendar (css/screens.css dresses its frame for it): there is no board in it.
import { T } from '../../data/tuning.js';
import { PLAZA } from '../../data/plaza.js';
import { adventDay, adventOdds, adventOpened, adventGot } from '../../game/advent.js';
import { h, pix, button } from '../dom.js';
import { dateKey } from '../platform.js';
import { openPacks, packImg, packName } from './packs.js';

export function adventScreen(ui) {
    const s = ui.store.save;
    const key = dateKey();
    const today = adventDay(key);
    if (!today) {
        return { el: h('section', { class: 'screen advent' }, h('p', { class: 'plain center' }, 'The advent calendar is closed. It opens in December.')) };
    }
    const opened = adventOpened(s, today.year);
    const open = (day) => {
        const r = ui.act({ type: 'openAdvent', day });
        if (!r) return;
        const close = ui.modal(h('div', { class: 'advent-got' },
            h('h2', { class: 'head head--win' }, `Day ${day}`),
            packImg(r.pack, 'pack-img--big'),
            h('p', { class: 'plain center' }, packName(r.pack)),
            h('div', { class: 'row row--center' },
                button('Open it', () => { close(); openPacks(ui, r.pack); }, { cls: 'btn--go' }),
                button('Later', () => close()))),
        { cls: 'sheet--small' });
    };
    const doors = [];
    for (let day = 1; day <= T.advent.days; day++) {
        const isOpen = opened.includes(day);
        // open: its pack was taken. ready: it can be opened now (today's, or a day that was missed). shut: a day to come
        const state = isOpen ? 'open' : day <= today.day ? 'ready' : 'shut';
        const pack = isOpen ? adventGot(s, today.year, day) : null;
        // every door is a present, wrapped in one of a few papers; an opened one stands open with its pack over it
        const paper = (day * 5 + 2) % PLAZA.gifts;
        const face = [pix(`assets/plaza/gift-${paper}${isOpen ? '-open' : ''}.png`, '', 'door-gift'), pack ? packImg(pack) : null, h('b', null, String(day))];
        const label = { open: `Day ${day}: opened, ${pack ? packName(pack) : ''}`, ready: `Day ${day}: open it`, shut: `Day ${day}: not yet` }[state];
        doors.push(state === 'ready'
            ? h('button', { type: 'button', class: `door door--ready ${day === today.day ? 'door--today' : ''}`.trim(), data: { day }, 'aria-label': label, onClick: () => open(day) }, face)
            : h('span', { class: `door door--${state}`, data: { day }, role: 'img', 'aria-label': label }, face));
    }
    // over the presents: what one may hold, each pack and in how many presents of a hundred
    const pct = (n) => `${Math.round(n)}%`;
    const odds = h('ul', { class: 'advent-odds', 'aria-label': 'What a present may hold' },
        adventOdds().map(([id, n]) => h('li', { data: { pack: id }, title: `${packName(id)}: ${pct(n)}` }, packImg(id), h('b', null, pct(n)))));
    return { el: h('section', { class: 'screen advent' }, odds, h('div', { class: 'doors' }, doors)) };
}
