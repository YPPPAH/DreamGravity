// Draws a card: the picture under its rarity frame, with all text laid over in HTML.
// One CSS value (--u, the size of one art pixel) scales the whole thing; see css/card.css.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { levelOf, statsOf, valueOf, isPerfect, mutationOf, fits, upgradeOf, uidOf, isStack, maxLevelOf, isRelic } from '../game/cards.js';
import { h, append, pix, icon, num } from './dom.js';
import { t, tr } from '../lang/index.js';
import { abilityFace, passiveFace, blessingFace, blessingFaceAt, blessingRangeFace } from '../game/describe.js';
import { treasureBonuses } from '../game/event.js';
import { STONE, stoneLevelOf, stoneFloor, stoneTimes, stoneMax } from '../game/fortune.js';

const KIND_NAME = { creature: 'Creature', equipment: 'Equipment', blessing: 'Blessing', material: 'Material', fish: 'Fish', treasure: 'Treasure' };

/** What a treasure gives while held, short (T.fishing.treasureBonus, the mine's T.mining.treasureBonus, the Swift Boots'
 *  T.boots, the Giant's relics' T.giantRelics.bonus): '+10% coins'. */
export function treasureBonusText(id) {
    const b = treasureBonuses()[id] || {};
    return b.coinPct ? `+${b.coinPct}% coins` : b.xpPct ? `+${b.xpPct}% XP` : b.rarePct ? `+${b.rarePct}% rare fish`
        : b.autoPct ? `Auto rod ${b.autoPct}% faster` : b.dmgPct ? `+${b.dmgPct}% damage` : b.sellPct ? `+${b.sellPct}% fish coins` : b.foragePct ? `+${b.foragePct}% rare finds` : b.healPct ? `Heals ${b.healPct}% a turn` : b.hpPct ? `+${b.hpPct}% health`
            : b.fortunePct ? `Fortune: ${b.fortunePct}% chance of extra drops` : b.mineXpPct ? `+${b.mineXpPct}% Mining XP` : b.walkPct ? `Walk ${b.walkPct}% faster`
                // (the deep floors' relics: js/game/relics.js)
                : b.oreSee ? `Ore shows ${b.oreSee} cells off` : b.swingPct ? `Swings +${b.swingPct}%` : b.tipHard ? `Digs rock ${b.tipHard} harder` : b.gateMap ? 'Marks the way down'
                    : b.orderPct ? `Orders +${b.orderPct}% coins` : b.chestSee ? `Chests show ${b.chestSee} cells off` : b.geodePct ? `1 rock in ${Math.round(100 / b.geodePct)}: a Geode` 
                // (the Giant's relics: js/game/giantrelics.js)
                : b.slayPct ? `Giantslayer: +${b.slayPct}% damage to bigger foes` : b.endure ? 'Endure: survives a knockout once a fight'
                    : b.shockPct ? `Aftershock: knockouts hit all foes ${b.shockPct}%` : b.thornPct ? `Thorns: hits back for ${b.thornPct}% damage`
                        : b.hornPct ? `Battle cry: +${b.hornPct}% damage for ${T.giantRelics.hornTurns} turns` : b.quake ? 'Quake: a foe skips its first turn'
                            : b.swings ? `+${b.swings} Giant swing a day` : b.giantPayPct ? `x${1 + b.giantPayPct / 100} Giant coins and Stardust`
                                // (the merchants' treasure: js/game/merchant.js pricedFor)
                                : b.merchantPct ? `Merchants ${b.merchantPct}% cheaper` : '';
}
/** The pickaxe the player digs with (its id, or null), for the Fortune Stone's numbers, which go by it (the owner's R16-9,
 *  js/data/tuning/fortune.js byPick): set by the page (js/ui/main.js), as a card is drawn without its save. */
let digPick = () => null;
export const stonePickFrom = (f) => { digPick = f; };
export const stonePick = () => digPick();
/** What the Fortune Stone gives, short (js/game/fortune.js): a card's, at its level, the deepest floor it reaches and its
 *  finds there ('Floor 3 finds x3.7'); the design's, up to its top step; both for the pickaxe dug with. */
export const stoneText = (card = null) => {
    const level = card ? stoneLevelOf(card) : 0, f = stoneFloor(level || stoneMax()), pick = stonePick();
    return level ? t('Floor {n} finds x{n2}', { n: f, n2: stoneTimes(level, f, pick) }) : t('Deep finds up to x{n}', { n: stoneTimes(stoneMax(), f, pick) });
};
/** A treasure's line on its card, what it gives: a long one (the Heart of the Mountain's Fortune) on two lines, a little
 *  smaller, as a skill's. (`card`: the Stone's, by its level.) */
function bonusLine(id, card = null) {
    const text = id === STONE ? stoneText(card) : treasureBonusText(id);
    return h('div', { class: `card-line card-line--soft ${text.length > 24 ? 'card-line--skill' : ''}`.trim() }, text);
}

/** Where a material found in the world comes from (js/game/forage.js), in a word or two; the Geode says what to do with it. */
const FROM = { rock: 'From stones', tree: 'From trees', bush: 'From bushes', water: 'From the Lake', river: 'From the River', jeweler: 'Made at the Jeweler', smelter: 'Made at the Smelter', mine: 'From the deep mine' };
// (the Fortune Shard lies in every floor's rock, not the deep ones' only: js/game/fortune.js)
export const materialText = (def) => (def.id === 'geode' || def.id === 'small_geode' ? 'Open in the Mountains' : def.id === 'fortune_shard' ? 'From the mine' : def.wild ? FROM[def.source] : 'For crafting');

/**
 * The frame of a card (its name in assets/frame/): one for each rarity, whatever the card is (the owner's rule 17,
 * 2026-12-31: "a single rarity has only one border"), materials aside: a material of a higher tier wears the Material frame
 * with a rim of its tier's metal (the rule's exception, the owner's).
 */
// (the top rarities wear the frames drawn for the pickaxes, assets/frame/gear-<rarity>.png: tools/art/frames.py GEAR, the
// owner's picks of 2026-12-26; first the pickaxes', then the relics' too, then every card's of those rarities: the fish,
// 2026-12-31. The frames heroic/elite/legendary.png are no longer worn)
const TOP_FRAMES = new Set(['heroic', 'elite', 'legendary']);
export const frameOf = (def) => (def.kind === 'material' && def.wild && def.rarity !== 'junk' ? `material-${def.rarity}`
    : TOP_FRAMES.has(def.rarity) ? `gear-${def.rarity}` : def.rarity);

/** The picture of an edition's rosette: 'Winter 2026' -> 'edition-winter-2026'. */
export const editionIcon = (edition) => `edition-${edition.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

function shell(def, { size, onClick, cls = '', art = `assets/art/${def.id}.png` }) {
    const rarity = RARITY[def.rarity];
    const c = rarity.colors;
    const el = h(onClick ? 'button' : 'div', {
        class: `card card--${size} ${cls}`.trim(), type: onClick ? 'button' : null, onClick,
        data: { rarity: def.rarity, kind: def.kind, element: def.element },
        style: {
            '--c-top': c.top, '--c-bar': c.bar, '--c-tag': c.tag, '--c-text': c.text || '#1a1020',
            '--c-shadow': c.topShadow === 'none' ? 'none' : `calc(var(--uu) * 0.4) calc(var(--uu) * 0.4) 0 ${c.topShadow || '#1a1020'}`,
        },
    });
    append(el, [
        // an event card: confetti drifting round it, behind the card (tools/art/frames.py confetti_strip)
        def.rarity === 'event' ? h('span', { class: 'card-confetti', 'aria-hidden': 'true' }) : null,
        def.rarity === 'treasure' ? h('span', { class: 'card-shine card-shine--treasure', 'aria-hidden': 'true' }) : null,     // (a treasure gleams)
        pix(art, '', 'card-art'),
        pix(`assets/frame/${frameOf(def)}.png`, '', 'card-frame'),
        // (a treasure wears its own badge, a relic its own (an amulet: tools/art/icons.py); a foraged material its type,
        // instead of an element)
        def.kind === 'treasure' ? (isRelic(def.id) ? pix('assets/icon/type-relic.png', 'Relic', 'card-el') : pix('assets/icon/type-treasure.png', 'Treasure', 'card-el')) : def.wild ? pix(`assets/icon/type-${def.type}.png`, T.materialTypes[def.type], 'card-el') : pix(`assets/icon/el-${def.element}.png`, T.elementNames[def.element], 'card-el'),
        // an event's card wears its edition's rosette over the picture's corner (tools/art/icons.py)
        def.edition ? Object.assign(pix(`assets/icon/${editionIcon(def.edition)}.png`, def.edition, 'card-edition'), { title: tr(def.edition) }) : null,
        h('span', { class: 'card-name' }, h('span', { class: 'card-name-text' }, def.name)),
        // (a material of the first tier is a Common one)
        h('span', { class: 'card-tag' }, def.kind === 'material' && def.rarity === 'junk' ? 'Common' : rarity.name),
    ]);
    return el;
}

const stat = (name, alt, value) => h('span', { class: 'card-stat' }, icon(name, alt), h('span', null, value));

// A creature's name shares its bar with the damage and health numbers, which keep their size. A name
// too long for what is left of the bar is set smaller until it fits. That can only be measured on the
// page, so each such bar is watched: it is fitted when it first shows and whenever its size changes.
// A gear card's name (gearEl: the pickaxes, bait, rods, supplies) is fitted the same way, alone in its bar.
const FIT_MIN = 0.5;
function fitNames(bars) {
    const live = bars.filter((bar) => bar.isConnected && bar.clientWidth > 0);
    for (const bar of live) bar.style.setProperty('--fit', '1');
    const fits = live.map((bar) => {
        const text = bar.firstElementChild;
        // (scrollWidth is the name's full width when it does not fit, clientWidth the room it has)
        return text.scrollWidth > text.clientWidth ? Math.max(FIT_MIN, Math.floor(text.clientWidth / text.scrollWidth * 97) / 100) : 1;
    });
    live.forEach((bar, i) => { if (fits[i] < 1) bar.style.setProperty('--fit', String(fits[i])); });
}
const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => {
    fitNames(entries.map((e) => e.target));
    for (const e of entries) if (!e.target.isConnected) watcher.unobserve(e.target);
}) : null;
// (text is measured in the font it is drawn in: when a font arrives later, measure again)
// One dot of the screen, in CSS pixels (--px): cards round their art pixel to a whole number of dots
// (css/card.css --uu). It changes with the page's zoom, or when the window goes to another screen.
function dotSize() {
    const dpr = window.devicePixelRatio || 1;
    document.documentElement.style.setProperty('--px', `${1 / dpr}px`);
    matchMedia(`(resolution: ${dpr}dppx)`).addEventListener('change', dotSize, { once: true });
}
if (typeof window !== 'undefined' && window.matchMedia) dotSize();
if (typeof document !== 'undefined') document.fonts?.addEventListener?.('loadingdone', () => fitNames([...document.querySelectorAll('.card-name--stats, .card-name--fit')]));

/**
 * A small square with another card's picture in it: what a creature carries, or the creature that
 * carries this card. Without a card it is an empty place of that kind.
 */
export function socket(card, kind) {
    return h('span', { class: `sock sock--${kind} ${card ? '' : 'is-empty'}`.trim(), title: card ? CARDS[card.id].name : `No ${kind}` },
        card ? pix(`assets/art/${card.id}.png`, '') : icon(`kind-${kind}`, ''));
}

/**
 * A card the player owns, with its own rolled stats, value, level and serial number.
 * `links` (for a card in the squad) holds the cards that share its slot, { creature, equipment, blessing }:
 * a creature then shows what it carries, and an equipment or blessing shows who carries it.
 */
export function cardEl(card, { size = 'tile', onClick = null, badge = null, cls = '', links = null } = {}) {
    const def = CARDS[card.id];
    const s = statsOf(card);
    const level = levelOf(card.xp);
    const value = valueOf(card);
    const el = shell(def, { size, onClick, cls });
    const plain = def.kind === 'material' || def.kind === 'fish' || def.kind === 'treasure';     // nothing rolled, no levels
    const numbered = def.kind === 'treasure';          // (a treasure is so rare that its number is shown)
    el.append(
        // (a material or fish that came by the handful, `x`: a mining pack's ores: how many, as gearEl's count)
        h('span', { class: 'card-value' }, plain ? (card.x > 1 ? `x${num(card.x)}` : '') : num(value)),
        // (a material is one of many alike: it has no level and no number either. An equipment or blessing
        // has no level: its upgrades at the Forge, +1 and on, when it has some)
        h('span', { class: 'card-meta' },
            plain ? (def.id === STONE ? h('span', { class: 'card-up' }, `+${stoneLevelOf(card)}`) : null) : def.kind === 'creature' ? h('span', null, `LV ${level}`) : upgradeOf(card) ? h('span', { class: 'card-up' }, `+${upgradeOf(card)}`) : null,
            // (the Fortune Stone's level where an item's upgrades are; one still to make has no number yet: the tool shed's)
            (plain && !numbered) || !(card.n > 0) ? null : h('span', null, `#${card.n}`)),
    );
    const body = h('div', { class: 'card-body' });
    if (def.kind === 'creature') {
        // damage and health sit in the name's bar, to the right of the name
        const bar = el.querySelector('.card-name');
        bar.classList.add('card-name--stats');
        bar.append(h('span', { class: 'card-name-stats' }, stat('dmg', 'Damage', s.damage), stat('hp', 'Health', s.health)));
        watcher?.observe(bar);
        append(body, [
            // what the ability and the trait do, in a few words (their names are in the card's details)
            h('div', { class: 'card-line card-line--skill', title: def.ability.name }, abilityFace(def.ability)),
            def.passive ? h('div', { class: 'card-line card-line--skill card-line--soft', title: def.passive.name }, passiveFace(def.passive)) : null,
        ]);
    } else if (def.kind === 'equipment') {
        body.append(
            h('div', { class: 'card-stats' }, s.damage ? stat('dmg', 'Damage', `+${s.damage}`) : null, s.health ? stat('hp', 'Health', `+${s.health}`) : null),
            h('div', { class: 'card-line' }, 'Equipment'),
        );
    } else if (def.kind === 'treasure') {
        // (and who found it, for good: js/game/ops.js keeps their name on the card)
        append(body, [h('div', { class: 'card-line' }, isRelic(def.id) ? 'Relic' : 'Treasure'), bonusLine(def.id, card),
            card.by ? h('div', { class: 'card-line card-line--soft card-line--by', title: t('Found by {player}', { player: card.by }) }, t('Found by {player}', { player: card.by })) : null]);
    } else if (def.kind === 'fish') {
        body.append(h('div', { class: 'card-line' }, def.water === 'river' ? 'River fish' : 'Lake fish'), h('div', { class: 'card-line card-line--soft' }, icon('coin', 'Coins'), ` ${num(def.price)}`));
    } else if (plain && def.id === T.upgrade.charm) {
        body.append(h('div', { class: 'card-line' }, 'Charm'), h('div', { class: 'card-line card-line--soft' }, `Upgrade +${T.upgrade.charmPct}%`));
    } else if (plain) {
        body.append(h('div', { class: 'card-line' }, def.wild ? T.materialTypes[def.type] : 'Material'), h('div', { class: 'card-line card-line--soft' }, materialText(def)));
    } else {
        body.append(
            h('div', { class: 'card-line card-line--skill card-line--bless', title: def.short }, blessingFace(def, card)),
            h('div', { class: 'card-line card-line--soft' }, 'Blessing'),
        );
    }
    el.append(body);
    let with_ = '';
    if (links && def.kind === 'creature') {
        el.append(h('span', { class: 'card-socks' }, socket(links.equipment, 'equipment'), socket(links.blessing, 'blessing')));
        const carried = [links.equipment, links.blessing].filter(Boolean).map((c) => tr(CARDS[c.id].name));
        with_ = carried.length ? t(', carrying {list}', { list: carried.join(t(' and ')) }) : t(', carrying nothing');
    } else if (links && links.creature) {
        el.append(h('span', { class: 'card-socks' }, socket(links.creature, 'creature')));
        with_ = t(', carried by {name}', { name: CARDS[links.creature.id].name });
    }
    if (badge) el.append(h('span', { class: 'card-badge' }, badge));
    if (card.n && !isStack(card.id)) el.dataset.uid = uidOf(card);         // (a right click or long press on it: js/ui/cardmenu.js)
    else if (isStack(card.id)) el.dataset.stack = card.id;                  // (a fish or material held: its menu has Details only)
    // a creature's stars (the Magic shop: each one more level it reaches): a plate on its picture's bottom left, of
    // bronze, silver or gold from 5, 10 and 25 stars (STAR_CRESTS), so the grind shows on a friend's profile too
    if (def.kind === 'creature' && Number.isInteger(card.st) && card.st > 0) {
        const crest = starCrest(card.st);
        el.append(h('span', { class: `card-stars ${crest ? `card-stars--${crest}` : ''}`.trim(), title: `${card.st} ${card.st === 1 ? 'star' : 'stars'}: level cap ${maxLevelOf(card)}` }, num(card.st)));
    }
    // locked by the player: kept from feeding, the furnace, the Market and the Forge
    if (card.lock) el.append(h('span', { class: 'card-lock', title: 'Locked' }));
    const perfect = isPerfect(card);
    if (perfect) {
        el.classList.add('card--perfect');
        el.append(h('span', { class: 'card-shine', 'aria-hidden': 'true' }), h('span', { class: 'card-star', title: 'Perfect roll' }));
    }
    // a golden or rainbow card: two layers of colour between the frame and the text, one over the
    // frame and one over the picture. A golden one also has the band of light and a few sparkles.
    const mutation = mutationOf(card);
    if (mutation) tint(el, mutation.id, !perfect);
    // (what a screen reader says of it: "Ember Fox, Common creature, value 412, level 5, number 17", in the player's language)
    const said = plain ? (def.kind === 'fish' ? t('{name}, a fish, sells for {n} coins', { name: def.name, n: def.price })
        : def.id === STONE ? t('{name} +{n}, a relic: {what}', { name: def.name, n: stoneLevelOf(card), what: stoneText(card) })
            : def.kind === 'treasure' ? t(isRelic(def.id) ? '{name}, a relic, worth {n} coins, number {n2}' : '{name}, a treasure, worth {n} coins, number {n2}', { name: def.name, n: def.price, n2: card.n }) : t('{name}, a crafting material', { name: def.name }))
        : [t('{name}, {rarity} {kind}', { name: mutation ? t('{mutation} {name}', { mutation: mutation.name, name: def.name }) : def.name, rarity: RARITY[def.rarity].name, kind: KIND_NAME[def.kind].toLowerCase() }),
            t('value {n}', { n: value }),
            def.kind === 'creature' ? (card.st > 0 ? t(card.st === 1 ? 'level {n}, {n2} star' : 'level {n}, {n2} stars', { n: level, n2: card.st }) : t('level {n}', { n: level })) : `+${upgradeOf(card)}`,
            t('number {n}', { n: card.n })].join(', ') + (perfect ? t(', a perfect card') : '') + with_;
    el.setAttribute('aria-label', card.lock ? `${said}${t(', locked')}` : said);
    return el;
}

/**
 * Something that is not a card in the collection, drawn as one (the fishing shop's bait and rods): its
 * picture (assets/art/gear-<id>.png, tools/art/gear.py), its rarity's frame, and two lines of what it does.
 * `count`, top left (how many held).
 */
export function gearEl({ id, name, rarity, lines = [], count = '', size = 'tile', cls = '', onClick = null }) {
    const def = { id: `gear-${id}`, name, rarity, kind: 'gear', element: 'any' };
    const el = shell(def, { size, onClick, cls: `card--gear ${cls}`.trim() });
    // (a long name, as "Obsidian Pickaxe", set smaller until it fits rather than cut short: the owner, 2026-12-26)
    const bar = el.querySelector('.card-name');
    bar.classList.add('card-name--fit');
    watcher?.observe(bar);
    const [main, soft] = lines;
    el.append(h('span', { class: 'card-value' }, count), h('span', { class: 'card-meta' }),
        h('div', { class: 'card-body' }, h('div', { class: 'card-line' }, main), soft ? h('div', { class: 'card-line card-line--soft' }, soft) : null));
    el.setAttribute('aria-label', `${tr(name)}, ${tr(RARITY[rarity].name)}${main ? `: ${tr(main)}` : ''}${soft ? `, ${tr(soft)}` : ''}`);
    return el;
}

/**
 * A card to pick, in a grid of them (the squad, the Camp, expeditions, feeding): the card itself, glowing
 * gold when `on`, with a tag over its corner that says where it is or what it gives (`soft`: in grey).
 */
/**
 * Cards side by side (a grid, a rack, a team's slot): in a row, each drawn over the ones after it. A locked card's
 * padlock sits on its top right corner, a little out of it, where the next card's frame reaches out with its ornaments
 * and its glow (a frame picture is 8 units wider than its card each side: Epic and up, treasures): drawn after, those
 * covered the padlock, a whole row of locked relics in the Items tab (the owner, 2026-12-27). A row is still drawn over
 * the one above it, as before: the padlock's top is over that row's glow. The rows as laid out, again when the box's
 * width changes (columns come and go). css/card.css .over-next. @returns the box
 */
export function overNext(box) {
    box.classList.add('over-next');
    const order = () => {
        const all = [...box.children], tops = all.map((el) => el.offsetTop);     // (all read first, then all set)
        let row = 0, col = 0;
        all.forEach((el, i) => {
            if (i && Math.abs(tops[i] - tops[i - 1]) > 2) { row++; col = 0; }
            el.style.zIndex = String(row * 1000 + 999 - Math.min(col++, 998));
        });
    };
    if (typeof ResizeObserver === 'function') new ResizeObserver(order).observe(box);
    return box;
}

export function pickCard(card, { on = false, tag = null, soft = false, onClick, uid = null }) {
    const el = cardEl(card, { onClick, badge: tag, cls: `pick-card ${on ? 'is-on' : ''}`.trim() });
    if (uid) el.dataset.uid = uid;
    el.setAttribute('aria-pressed', String(on));
    if (soft) el.querySelector('.card-badge')?.classList.add('card-badge--soft');
    return el;
}

/** Gives a card the look of a variation ('gold' or 'rainbow'). `shine`: the band of light, unless the card has one already. */
function tint(el, id, shine = true) {
    el.classList.add(`card--${id}`);
    el.dataset.mutation = id;
    el.querySelector('.card-frame').after(
        h('span', { class: 'card-fx card-fx--frame', 'aria-hidden': 'true' }),
        h('span', { class: 'card-fx card-fx--art', 'aria-hidden': 'true' }));
    if (id === 'gold') {
        if (shine) el.append(h('span', { class: 'card-shine', 'aria-hidden': 'true' }));
        el.append(h('span', { class: 'card-sparks', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')));
    }
}

/**
 * A card design in the index: shows the range instead of a roll, or a silhouette when not found yet.
 * `mutation` ('gold' or 'rainbow'): the design as that variation. `named`: a design not found (as that
 * variation) whose name the player knows all the same.
 */
export function designEl(def, { found = true, size = 'tile', onClick = null, note = '', mutation = null, named = false } = {}) {
    // a card not found yet shows only its outline (assets/sil is drawn by tools/art/build.py)
    const el = shell(def, { size, onClick, cls: found ? 'card--design' : 'card--design card--hidden', art: found ? undefined : `assets/sil/${def.id}.png` });
    const range = (key) => `${def.stats[key][0]}-${def.stats[key][1]}`;
    const body = h('div', { class: 'card-body' });
    if (!found) {
        if (!named) el.querySelector('.card-name-text').textContent = '???';
        body.append(h('div', { class: 'card-line' }, 'Not found yet'));
    } else if (def.kind === 'creature') {
        body.append(
            h('div', { class: 'card-stats' }, stat('dmg', 'Damage', range('damage'))),
            h('div', { class: 'card-stats' }, stat('hp', 'Health', range('health'))),
        );
    } else if (def.kind === 'equipment') {
        // (an equipment has damage, health or both: `append` leaves out the one it does not have)
        append(body, [
            def.stats.damage ? h('div', { class: 'card-stats' }, stat('dmg', 'Damage', `+${range('damage')}`)) : null,
            def.stats.health ? h('div', { class: 'card-stats' }, stat('hp', 'Health', `+${range('health')}`)) : null,
            h('div', { class: 'card-line' }, 'Equipment'),
        ]);
    } else if (def.id === T.upgrade.charm) {
        body.append(h('div', { class: 'card-line' }, 'Charm'), h('div', { class: 'card-line card-line--soft' }, `Upgrade +${T.upgrade.charmPct}%`));
    } else if (def.kind === 'material') {
        body.append(h('div', { class: 'card-line' }, def.wild ? T.materialTypes[def.type] : 'Material'), h('div', { class: 'card-line card-line--soft' }, materialText(def)));
    } else if (def.kind === 'treasure') {
        body.append(h('div', { class: 'card-line' }, isRelic(def.id) ? 'Relic' : 'Treasure'), bonusLine(def.id));
    } else if (def.kind === 'fish') {
        body.append(h('div', { class: 'card-line' }, def.water === 'river' ? 'River fish' : 'Lake fish'), h('div', { class: 'card-line card-line--soft' }, icon('coin', 'Coins'), ` ${num(def.price)}`));
    } else {
        // what it does in a few words, with the range of its power, as a blessing held says it with its own (cardEl)
        body.append(h('div', { class: 'card-line card-line--skill card-line--bless', title: def.short }, blessingRangeFace(def)), h('div', { class: 'card-line card-line--soft' }, 'Blessing'));
    }
    el.append(h('span', { class: 'card-value card-value--note' }, note), body);
    if (mutation && found) tint(el, mutation);
    const name = mutation ? t('{mutation} {name}', { mutation: T.mutations[mutation].name, name: def.name }) : tr(def.name);
    el.setAttribute('aria-label', found ? t('{name}, {rarity} {kind}', { name, rarity: RARITY[def.rarity].name, kind: KIND_NAME[def.kind].toLowerCase() })
        : named ? t('{name}, not found yet', { name }) : t('A card you have not found yet'));
    return el;
}

/**
 * What an equipment or blessing gives the creature that carries it, in a few words (a blessing: what it does, as its
 * card's face says it, at the power it has on this creature). `mark`: '(x1.5)' after it when their elements match
 * (left off where the match tag says it: matchTag).
 */
export function bonusText(card, creature = null, { mark = true } = {}) {
    const def = CARDS[card.id];
    const s = statsOf(card);
    const match = matches(card, creature);
    const up = (n) => Math.floor(n * (match ? T.attach.matchPct : 100) / 100);
    const text = def.kind === 'equipment'
        ? [s.damage ? t('+{n} damage', { n: up(s.damage) }) : '', s.health ? t('+{n} health', { n: up(s.health) }) : ''].filter(Boolean).join(', ')
        : blessingFaceAt(def, up(s.power));
    return match && mark ? `${text} (${matchText})` : text;
}

/** Whether an equipment or blessing is of this creature's element (or of every one), and so counts x1.5 on it. */
export const matches = (card, creature) => !!(card && creature && CARDS[creature.id]?.kind === 'creature'
    && ['equipment', 'blessing'].includes(CARDS[card.id]?.kind) && fits(CARDS[card.id], CARDS[creature.id]));
// (the number is the rules' own: T.attach.matchPct, 150 -> x1.5)
const matchText = `x${T.attach.matchPct / 100}`;

/**
 * The match tag: a green tag that glows, 'x1.5', on an equipment or blessing that counts x1.5 on its creature (the same
 * element). It is the one picture of that rule wherever things are put on a creature: the Squad tab, its pickers and a
 * card's own window, so the sentence is only in its title. `inline`: in a line (a card's window), not on a card,
 * where it sits on the picture's bottom left (a creature has its stars there; an equipment or blessing has none).
 * Null when they do not match.
 */
export function matchTag(card, creature, { inline = false } = {}) {
    if (!matches(card, creature)) return null;
    const def = CARDS[card.id];
    const why = def.element === 'any' ? t('it fits every creature') : t('{element}, as {name}', { element: T.elementNames[def.element], name: CARDS[creature.id].name });
    return h('span', { class: `match-tag ${inline ? 'match-tag--inline' : ''}`.trim(), title: t('{x} on {name}: {why}. {gives}', { x: matchText, name: CARDS[creature.id].name, why, gives: bonusText(card, creature, { mark: false }) }) }, matchText);
}

/** Puts the match tag on a card drawn by cardEl, when it matches `creature` (and says so to a screen reader). */
export function markMatch(el, card, creature) {
    const tag = matchTag(card, creature);
    if (!tag) return el;
    el.append(tag);
    el.classList.add('is-match');
    el.setAttribute('aria-label', `${el.getAttribute('aria-label')}${t(', counts {x} on {name}', { x: matchText, name: CARDS[creature.id].name })}`);
    return el;
}

/** The steps of a creature's star mark: a bronze, silver or gold crest from this many stars (the Magic shop's). */
export const STAR_CRESTS = [['gold', 25], ['silver', 10], ['bronze', 5]];
/** The crest a creature's stars earn: 'bronze', 'silver', 'gold', or null below the first step. */
export const starCrest = (st) => STAR_CRESTS.find(([, at]) => st >= at)?.[0] || null;

/** The back of a card, for packs being opened. */
export function cardBack({ size = 'tile', onClick = null } = {}) {
    const el = h(onClick ? 'button' : 'div', { class: `card card--${size} card--back`, type: onClick ? 'button' : null, onClick, 'aria-label': 'A face-down card. Press to turn it over.' });
    el.append(pix('assets/card-back.png', '', 'card-frame'));
    return el;
}
