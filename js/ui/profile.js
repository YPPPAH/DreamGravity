// A player's menu and profile. A right click on a player in the world (a long press on a phone) opens a
// small menu at the pointer; its "Profile" opens a sheet of who that is: their outfit, name, level and
// stage, where they are, their badges, monster collection, numbers, squad and treasures. Another
// player's sheet is asked of their game over the live channel (js/ui/lobby.js profile()), the player's
// own is made here. Everything in a sheet is drawn as text and pictures of known ids, never as markup.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { WORLDMAP } from '../data/worldmap.js';
import { BADGES, BADGE_GROUPS, CREATURES_BY_ELEMENT } from '../game/sheet.js';
import { h, button, icon, num, pix } from './dom.js';
import { cardEl } from './card.js';
import { heroPicture } from './hero.js';
import { plateEl, plateSrc, badgesOn } from './badges.js';
import { LANG } from '../lang/index.js';
import { isRelic } from '../game/cards.js';
import { featureOn } from '../data/features.js';
import { luckOff } from '../game/luck.js';

let menuEl = null;
let menuOff = null;

/** Closes the menu, if one is open. */
export function closeMenu() {
    menuOff?.abort();
    menuOff = null;
    menuEl?.remove();
    menuEl = null;
}

/**
 * A small menu at (x, y) on the screen: [{ label, run }]. An item may also have a picture (`pic`: its src), a note on
 * its right (`note`; `ok`: drawn green) and be shut (`off`: shown, not pressed; no `run`: a line that only says).
 * A press anywhere else, Escape, or the window changing closes it. `asIs`: the label is a player's name, kept as they wrote it.
 */
export function openMenu(x, y, items, label = 'Player', cls = '', { asIs = false } = {}) {
    closeMenu();
    const off = new AbortController();
    menuOff = off;
    menuEl = h('div', { class: `pmenu ${cls}`.trim(), role: 'menu', 'aria-label': asIs ? null : label },
        h('p', { class: 'pmenu-head', translate: asIs ? 'no' : null }, label),
        // (an item may be a small heading, { head }, and have a `kind` that styles it: 'unlock' or 'cost')
        items.map((it) => it.head ? h('p', { class: `pmenu-sub ${it.kind ? `pmenu-sub--${it.kind}` : ''}`.trim(), role: 'presentation' }, it.head) : h('button', { type: 'button', class: `pmenu-item ${it.pic || it.note != null ? 'has-pic' : ''} ${it.go ? 'is-go' : ''} ${it.kind ? `pmenu-item--${it.kind}` : ''}`.trim(), role: 'menuitem', disabled: !!it.off || !it.run, onClick: () => { closeMenu(); it.run(); } },
            it.pic ? pix(it.pic, '', 'pmenu-pic') : null, h('span', { class: 'pmenu-label' }, it.label),
            it.note != null ? h('span', { class: `pmenu-note ${it.ok ? 'is-ok' : ''} ${it.kind === 'cost' && !it.ok ? 'is-short' : ''}`.trim() }, it.note) : null)));
    if (asIs) menuEl.setAttribute('aria-label', label);
    document.body.append(menuEl);
    const box = menuEl.getBoundingClientRect();
    menuEl.style.left = `${Math.max(4, Math.min(x, innerWidth - box.width - 4))}px`;
    menuEl.style.top = `${Math.max(4, Math.min(y, innerHeight - box.height - 4))}px`;
    menuEl.querySelector('.pmenu-item:not(:disabled)')?.focus({ preventScroll: true });
    const away = (e) => { if (!menuEl?.contains(e.target)) closeMenu(); };
    setTimeout(() => {
        if (off.signal.aborted) return;
        document.addEventListener('pointerdown', away, { capture: true, signal: off.signal });
        document.addEventListener('contextmenu', away, { capture: true, signal: off.signal });
    }, 0);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); }, { signal: off.signal });
    addEventListener('resize', closeMenu, { signal: off.signal });
    addEventListener('blur', closeMenu, { signal: off.signal });
}

export const placeName = (id) => (/^mine\d+$/.test(id) ? `the mine, floor ${id.slice(4)}` : id === 'library' ? 'the Library' : id === 'casino' || id === 'casinoup' ? 'the Casino' : id === 'cave' ? 'the Cave' : id === 'clothes' || id === 'clothesback' ? 'the Clothes shop' : id === 'petshop' ? 'the Pet shop' : id === 'smithy' ? 'the Blacksmith' : id === 'jeweler' ? 'the Jeweler' : id === 'magicroom' ? 'the Magic shop' : id === 'museum' ? 'the Museum' : id === 'townhall' ? 'the Town hall' : id === 'hollow' ? WORLDMAP.places.hollow.name : `the ${WORLDMAP.places[id]?.name || id}`);
// (the day in the player's language: '14 Dec 2026', '14 dic 2026')
const since = (ms) => new Date(ms).toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
/** A card of theirs keeps the card itself, for its sheet on a right click (js/ui/cardmenu.js). */
const looked = (el, card, links = null) => { el.look = { card, links }; el.classList.add('has-look'); return el; };
const section = (title, ...kids) => h('section', { class: 'prof-part' }, h('h3', { class: 'prof-title' }, title), ...kids);

/**
 * The sheet's body, for a sheet that came (js/game/sheet.js cleanSheet's shape). `where`: { room, afk } when known.
 * `own`: the player's own sheet, { wear(id or null) }: a badge of theirs tapped is worn by their name (again: taken off).
 */
export function sheetView(p, where = null, own = null) {
    const total = Object.values(CREATURES_BY_ELEMENT).reduce((a, ids) => a + ids.length, 0);
    const have = Object.values(p.col).reduce((a, n) => a + n, 0);
    const look = p.hat ? `${p.look}-${p.hat}` : p.look;
    // (a number under its title, its icon (or a picture) beside them)
    const stat = (ico, value, title, cls = '') => h('div', { class: `prof-stat ${cls}`.trim() }, typeof ico === 'string' ? icon(ico, '') : ico,
        h('h4', { class: 'prof-stat-k' }, title), h('b', null, value));
    const best = p.s.best ? CARDS[p.s.best] : null;
    const pick = !!own && badgesOn();             // (badges to wear: none while the owner has them switched off)
    // (the treasures and relics held, each card three across as the squad's)
    const treasures = p.tr.filter((x) => !isRelic(x.id)), relics = p.tr.filter((x) => isRelic(x.id));
    const shelf = (list) => h('div', { class: 'prof-squad prof-treasures' }, list.map((x) => h('div', { class: 'prof-slot' },
        ((card) => looked(cardEl(card, { cls: 'prof-card' }), card))({ id: x.id, n: x.n, q: {}, xp: 0, at: 0, ...(x.by ? { by: x.by } : {}) }))));
    return h('div', { class: 'prof' },
        h('header', { class: 'prof-head' },
            h('div', { class: 'prof-outfit' }, heroPicture(look)),
            h('div', { class: 'prof-who' },
                h('h2', { class: 'prof-name', translate: 'no' }, plateEl(p.w, 'prof-worn'), p.name),        // (the name as its player wrote it)
                h('p', { class: 'prof-line' }, h('span', { class: 'prof-lv' }, `LV ${num(p.lv)}`), ` Stage ${num(p.st)}`),
                p.since ? h('p', { class: 'prof-soft' }, `Playing since ${since(p.since)}`) : null,
                where ? h('p', { class: 'prof-soft' }, `In ${placeName(where.room)}`, where.afk ? h('span', { class: 'prof-afk' }, 'AFK') : null) : null)),
        section(`Badges ${p.b.length}/${BADGES.length}`,
            // (on one's own: a badge of theirs tapped is worn by their name, js/ui/badges.js)
            pick && p.b.length ? h('p', { class: 'prof-soft prof-pickhint' }, 'Tap one to wear it by your name.') : null,
            // (in their groups: Bosses, Fish, Treasure, Collection, Event, Leaderboard, Plaza; each its plate, tools/art/badges.py)
            h('div', { class: 'prof-badgegroups' }, BADGE_GROUPS.map((g) => h('div', { class: 'prof-badgegroup' },
                h('span', { class: 'prof-badgegroup-k' }, g),
                h('div', { class: 'prof-badges' }, BADGES.filter((b) => b.group === g).map((b) => {
                    const on = p.b.includes(b.id), worn = on && p.w === b.id;
                    const cls = `prof-badge ${on ? 'is-on' : ''} ${worn ? 'is-worn' : ''}`.trim();
                    if (pick && on) {
                        return h('button', { type: 'button', class: `${cls} is-pick`, data: { badge: b.id }, title: worn ? `${b.name} (worn: tap to take it off)` : b.name,
                            'aria-label': b.name, 'aria-pressed': worn ? 'true' : 'false', onClick: () => own.wear(worn ? null : b.id) }, pix(plateSrc(b.id), '', 'prof-plate'));
                    }
                    return h('span', { class: cls, title: on ? b.name : `${b.name} (not yet)`, role: 'img', 'aria-label': on ? b.name : `${b.name}, not yet` }, pix(plateSrc(b.id), '', 'prof-plate'));
                })))))),
        section(`Collection ${have}/${total}`,
            h('div', { class: 'prof-col' }, Object.entries(CREATURES_BY_ELEMENT).map(([el, ids]) =>
                h('div', { class: 'prof-colrow', title: `${T.elementNames[el]}: ${p.col[el]} of ${ids.length} creatures found` },
                    icon(`el-${el}-lg`, T.elementNames[el]),
                    h('span', { class: `prof-bar prof-bar--${el}` }, h('span', { style: { width: `${Math.round(p.col[el] * 100 / Math.max(1, ids.length))}%` } })),
                    h('span', { class: 'prof-n' }, `${p.col[el]}/${ids.length}`))))),
        section('Numbers',
            h('div', { class: 'prof-stats' },
                stat('dmg', num(p.s.fights), 'Fights'), stat('pack', num(p.s.packs), 'Packs opened'), stat('fish', num(p.s.fish), 'Fish caught'),
                // (the player's other levels, with the top bar's icons: Mining and Luck only from a game of 0.48.30 on, each while it is on)
                stat('fxp', num(p.s.mastery), 'Fishing level'),
                p.s.mining && featureOn('mountains') ? stat('mxp', num(p.s.mining), 'Mining level') : null,
                p.s.luck && !luckOff() ? stat('luck', num(p.s.luck), 'Luck level') : null,
                stat('compass-arrow', num(p.s.trips), 'Expeditions'), stat('anvil', num(p.s.crafts), 'Crafted'), stat('heart', num(p.s.hearts || 0), 'Hearts'),
                // (the best catch: the fish's own picture, its name in its rarity's colour; a row of its own where there are three across)
                best ? stat(pix(`assets/art/${p.s.best}.png`, '', 'prof-fish'), h('span', { style: { color: RARITY[best.rarity].colors.tag } }, best.name), 'Best catch', 'prof-stat--best') : null)),
        section('Squad',
            // (the creature, and its equipment and blessing small under it; a right click or long press on any: its sheet)
            p.sq.some((slot) => slot[0]) ? h('div', { class: 'prof-squad' }, p.sq.map(([c, e, b]) => h('div', { class: 'prof-slot' },
                c ? looked(cardEl(c, { cls: 'prof-card' }), c, { equipment: e, blessing: b }) : h('div', { class: 'prof-empty' }, 'Empty'),
                e || b ? h('div', { class: 'prof-gear' }, [e, b].map((x, i) => (x
                    ? looked(cardEl(x, { cls: 'prof-card prof-mini' }), x)
                    : h('div', { class: 'prof-mini-empty', title: i ? 'No blessing' : 'No equipment' }, icon(i ? 'kind-blessing' : 'kind-equipment', ''))))) : null)))
                : h('p', { class: 'prof-soft' }, 'No squad yet.')),
        section(`Treasures ${treasures.length}`,
            // (the cards themselves, three across as the squad's; who found each on its third line)
            treasures.length ? shelf(treasures) : h('p', { class: 'prof-soft' }, 'None yet.')),
        // (the relics, no treasures (js/game/cards.js isRelic): a shelf of their own, there when there are some)
        relics.length ? section(`Relics ${relics.length}`, shelf(relics)) : null);
}

/**
 * Opens the profile sheet. `load` gives the sheet (a promise: another player's comes over the channel),
 * null when it could not be had. `own`: the player's own, { wear(id or null) -> whether it was worn }: the sheet is
 * drawn again after it, the badge just tapped keeping the focus. @returns a function that closes it
 */
export function openProfile(ui, name, load, where = null, own = null) {
    const body = h('div', { class: 'prof-body' }, h('p', { class: 'prof-wait' }, `Asking ${name} for their profile...`));
    const close = ui.modal(h('div', { class: 'prof-sheet' }, body,
        h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' }))), { cls: 'sheet--profile' });
    const wear = own && { wear: (id) => { if (own.wear(id)) show(id ?? body.querySelector('.prof-badge.is-worn')?.dataset.badge); } };
    const show = (focus = null) => Promise.resolve(load()).then((p) => {
        if (!body.isConnected) return;          // (closed meanwhile)
        body.replaceChildren(p ? sheetView(p, where, wear) : h('p', { class: 'prof-wait' }, `${name}'s profile could not be read. Their game may be out of reach, or older than yours.`));
        if (focus) body.querySelector(`.prof-badge[data-badge="${focus}"]`)?.focus({ preventScroll: true });
    });
    show();
    return close;
}
