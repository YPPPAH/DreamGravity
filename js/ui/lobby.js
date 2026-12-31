// The live outpost: who else is here, and where they are walking.
//
// It is only for show. Nothing in here touches a save, and nothing another player sends is believed
// further than "draw a character there": cards, coins and battles stay with the server (server/play.js).
//
// How it talks, over one channel all players share (a `link`, see js/ui/cloud.js):
//   presence      who is here. Each player keeps one small record there: { name, look, x, y, n }, and
//                 z: 1 while the player is away from the game (AFK); the look carries the badge worn by
//                 the name, if any (wornLook, below). The server allows only a few
//                 changes of it per half minute, so it is written when a player arrives, when their
//                 name or cloak changes and when they go away or come back, never for walking.
//   'hi'          { k, x, y, n, s }: "I am player k, at (x, y) in place s. Where is everybody?" Said once on arriving.
//   'all'         { who: { k: [x, y, n] } }: the answer: where everybody stands, as far as the sender
//                 knows. ONE player answers: each waits a moment that depends on its place among the
//                 keys, and stays quiet when an answer that has it right was given meanwhile. So a
//                 newcomer costs one message, not one per player.
//   'go'          { k, x, y, n, r, s, f }: player k walks (r: runs) to (x, y) in place s. One per tap; every
//                 browser finds the way and plays the walk itself (f: so many times as fast as anyone, the Swift
//                 Boots worn; none: 1). (The place goes with it: presence may be
//                 written only a few times per half minute, and a player changing places fast is not left
//                 walking in the place they left.)
//   'did'         { k, w }: something to show over k's head for a moment (a pack opened, a boss beaten).
//   'fight'       { k, f }: player k fights a wild creature in the Forest; f is what it takes to play
//                 the same fight again (js/ui/forest.js), so whoever passes by sees it.
//   'gift'        { k, g }: player k took the gift g ('<scene>.<slot>.<gen>'): it is gone for everybody
//   'shake'       { k, g }: player k shook the sparkle g ('<scene>.<kind>.<slot>.<gen>', js/game/forage.js): gone for everybody
//   'snow'        { k, t }: player k threw a snowball at player t, just to be seen
//   'tr'          { k, t, i, w, ... }: a live trade's message from player k to player t alone (js/game/livetrade.js says
//                 what each is; nothing of it is believed here further than "it is from k, for this player")
//   'chat'        { k, m }: player k says m (the chat: one line, CHAT_MAX letters at most; everybody
//                 hears it, wherever they are). Its name is the one k's presence record gives.
//   'boss'        { k, w }: player k joined the fight against the Forest's boss: whoever is in the Forest
//                 asks the server how it stands now, instead of in a while. With `w` (1): k's party beat it:
//                 everybody, wherever they are, asks, and its notice goes.
//                 With `g` (1), the same for the Giant (js/ui/giant.js): k swung at it (whoever is in the Forest
//                 looks at its bar again); with `w` too, k's swing felled it (everybody looks, and hears of it).
//
// The record also says which opening of the game it is (o: '<account tag>.<when it was opened, base 36>'; the tag is
// made from the account's id, never the id itself). An older opening of the same account that is away (a phone in a
// pocket, its page out of sight, never told that the game went on elsewhere) is a ghost: the others leave it out, and
// that page itself leaves the channel when it sees the newer one. (Only one that is away: a record anyone could copy
// can hide no more than an AFK character.)
//
// In the Forest the presence record also says which creature walks with the player (b in w, below: its design).
// It also says which build of the page the player is on (v): a game that sees a newer one asks its host
// for it at once (onBuild, js/ui/update.js).
//
// `n` counts a player's moves. For each player the highest `n` wins, so news that arrives late or
// twice never puts anybody back where they were. A player who has moved since the record that says
// "away" was written is not away any more, whatever the record still says.
//
// What this player does with the others is counted for the owner's stats page (js/ui/social.js, js/game/social.js): each
// chat line said, wave, heart and snowball thrown, each snowball that hits this player, and each other player met here
// (in the same place, neither of them away: by their account's tag, else their key). Only how many: nothing said.
import { HAT_NAMES } from '../data/looks.js';
import { T } from '../data/tuning.js';
import { hashSeed } from '../game/rng.js';
import { cleanName, isLook, PLAIN_LOOK } from '../game/profile.js';
import { BUILD } from '../data/build.js';
import { cleanSheet, isBadge } from '../game/sheet.js';
import { readPetWord } from '../game/pets.js';
import { NIGHT_KINDS, SHAKE_KINDS } from '../game/forage.js';
import { socialCount, socialMet } from './social.js';

export const MOMENTS = ['pack', 'boss', 'perfect', 'fish', 'treasure', 'shake', 'fight', 'wave', 'heart', 'gem'];      // what can be shown over a head (wave, heart: the player menu; gem: a find in the mine)
export const MAX_PLAYERS = 40;          // more than this are not drawn
const MAX_N = 1e9;
const TRACKS = 4;                       // presence records written per TRACK_WINDOW at most (the server closes the channel at more than 5)
const TRACK_WINDOW = 30000;
export const RECORD_KEYS = 10;          // keys in a presence record at most (the real channel's limit, tools/e2e/serve.mjs counts it)
const GO_GAP = 250;                     // at least this long between two 'go' messages
const SAY_GAP = 1500;
const SNOW_GAP = 1000;                  // a snowball a second at most
const TRADE_MOST = 8000;                // letters in a trade message at most (an offer of a dozen cards is far under it)
const TRADE_HEARD = 40;                 // trade messages taken from one player in TRADE_WINDOW at most (more: a flood, dropped)
const TRADE_WINDOW = 10000;
export const CHAT_MAX = 120;            // letters in a chat line
const PROFILE_MS = 4000;                // a profile asked for that has not come in this long: not coming
const PROFILE_GAP = 1000;               // a player's profile asked for, or sent to the same player, once a second at most
const CHAT_GAP = 1500;                  // a line every 1.5 s at most (said: more are not sent)
const HEARD_GAP = CHAT_GAP / 2;         // (heard: lines from one player closer than this are a flood, dropped; less than the
                                        //  gap a line is said at, so one late on the way and the next on time both arrive)

// The badge a player wears by their name (js/game/sheet.js wornBadge) rides on their look's word, after a '~'
// ('pony.ginger.light.cream.grey.teal~cave-boss'), so that the presence record takes no key more (RECORD_KEYS). (A game
// of before reads such a word as no look, and draws the plain one, till it loads the newer build: onBuild.)
const WORN = '~';
// The Giant's Crown held (js/game/giantrelics.js: a crown over the head, js/ui/world.js setCrown) rides after the badge
// the same way, a third part ('pony...teal~cave-boss~crown', '...teal~~crown' with no badge): a game of before reads the
// look and the badge as ever, and leaves it out.
const CROWN_MARK = 'crown';
/** A look's word with the badge worn after it, and the Giant's Crown (none: the word as it is). */
export const wornLook = (look, badge, crown = false) => (badge || crown ? `${look}${WORN}${badge || ''}${crown ? `${WORN}${CROWN_MARK}` : ''}` : look);
/** What a record's look says: { look (PLAIN_LOOK when it is none), badge (a badge's id, or null), crown (true, only when held) }. */
export function readWorn(word) {
    const [look, badge, mark] = typeof word === 'string' ? word.split(WORN, 3) : [];
    return { look: isLook(look) ? look : PLAIN_LOOK, badge: isBadge(badge) ? badge : null, ...(mark === CROWN_MARK ? { crown: true } : {}) };
}

// What else a player has on them rides in one key of the record, `w`, as one short word: the creature walking with them in
// the Forest (b), the hat (h), the rod (r), until when a treasure's fire burns (a), a drink from the bar and until when (d),
// the pet from the pet shop (p): 'h:beanie,d:punch:mjx5k0a8,p:puppy.g.f'. So the record keeps to RECORD_KEYS keys with all
// of them on, and the opening's mark (o) too. (A game of before reads none of them from it and draws the player without
// them, till it loads the newer build: onBuild. A record from such a game, with a key for each, is still read.)
const WEAR_KEYS = ['b', 'h', 'r', 'a', 'd', 'p'];
/** The word `w` for what a player has on them at `t` ('' when nothing). */
export function packWear({ pet, hat, rod, aura, drink, animal }, t) {
    const said = (v) => typeof v === 'string' && v !== '' && !/[,:]/.test(v);
    return [said(pet) && `b:${pet}`, said(hat) && `h:${hat}`, said(rod) && `r:${rod}`, aura > t && `a:${Math.floor(aura).toString(36)}`,
        said(drink?.id) && drink.until > t && `d:${drink.id}:${Math.floor(drink.until).toString(36)}`, said(animal) && `p:${animal}`].filter(Boolean).join(',');
}
/** A word `w` read back as the keys a record of before had for each ({ b, h, r, a, d, du, p }: still to be checked one by one). */
export function readWear(word) {
    const out = {};
    for (const part of typeof word === 'string' ? word.slice(0, 400).split(',') : []) {
        const [k, v, until] = part.split(':');
        if (!WEAR_KEYS.includes(k) || !v || Object.hasOwn(out, k)) continue;
        if (k === 'a') out.a = parseInt(v, 36);
        else if (k === 'd') { out.d = v; out.du = parseInt(until, 36); }
        else out[k] = v;
    }
    return out;
}

/** A chat line made safe to show and short: one line, no control characters, CHAT_MAX letters at most ('' when nothing is left). */
export const cleanChat = (m) => (typeof m === 'string' ? m.replace(/[\p{Cc}\u2028\u2029]/gu, ' ').replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX) : '');
export const HATS = Object.keys(HAT_NAMES);          // the hats there are
const ANSWER_MS = 150;                  // the first in line answers a 'hi' after this long,
const ANSWER_STEP = 250;                // the next ones this much later each, if it is still needed

/**
 * What other players know a player by: short, and never the account's own id. (It is made from the
 * id and something that differs with every opening of the game, so the same account on two devices
 * is two characters, not two devices pulling at one.)
 */
export const publicKey = (...parts) => hashSeed('outpost', ...parts).toString(16).padStart(8, '0');
/** What the openings of one account have in common in their presence records (`o`): made from its id, not the id. */
export const seatTag = (userId) => publicKey('seat', userId);

// what a 'shake' names: '<scene>.<kind>.<slot>.<gen>', of a thing to shake or of the fireflies at night (js/game/forage.js)
const SHAKEN = new RegExp(`^[a-z]{1,16}\\.(${[...SHAKE_KINDS, ...NIGHT_KINDS].join('|')})\\.\\d{1,3}\\.\\d{1,7}$`);

const timer = (fn, ms) => { const id = setTimeout(fn, ms); return () => clearTimeout(id); };

const HOME = 'outpost';                 // the place everybody starts in

/**
 * @param {object} o
 * @param {string} o.key          this player's public key
 * @param {() => {name: string, look: string}} o.me   this player's name and cloak, as they are now
 * @param {[number, number]} o.at     where this player stands at the start
 * @param {[number, number]} o.size   the size of the world; a place outside it becomes its edge
 * @param {(handlers: object) => ?object} o.open   opens the link: ({ key, onStatus, onPresence, onMessage })
 *        -> { track(record), send(event, payload), close() }, or null when there is no live channel.
 *        onStatus('on') when it is ready, ('off', why) while it is not, ('gone', why) when it has given up and closed.
 * @param {() => number} [o.now]
 * @param {() => void} [o.onChange]   the players, or the state of the link, changed
 * @param {(key: string, what: string) => void} [o.onMoment]
 * @param {(key: string, f: object) => void} [o.onFight]   another player here fights in the Forest (what they sent: not believed further than drawing it)
 * @param {(beaten: boolean) => void} [o.onBoss]   another player here joined the boss fight, or one anywhere beat the boss
 * @param {(fell: boolean, key: string) => void} [o.onGiant]   another player here swung at the Giant, or one anywhere felled it (key: who)
 * @param {(key: string, g: string) => void} [o.onGift]   another player here took a gift ('<scene>.<slot>.<gen>')
 * @param {(key: string, g: string) => void} [o.onShake]  another player here shook a sparkle ('<scene>.<kind>.<slot>.<gen>')
 * @param {(key: string, cells: Array) => void} [o.onDig]   another player here hit the mine's rock: [[cell, everybody's hits as they know it]]
 * @param {(from: string, to: string) => void} [o.onSnow]   another player here threw a snowball (to: a key, or 'me')
 * @param {(from: string, m: object) => void} [o.onTrade]   a live trade's message for this player (js/ui/livetrade.js)
 * @param {(build: number) => void} [o.onBuild]   the newest build another player in the channel is on
 * @param {(fn: Function, ms: number) => Function} [o.later]   a timer that returns its own cancel (tests pass their own)
 * @param {?string} [o.seat]   this account's tag (seatTag): with it, an older opening of the same account that is away is left out
 * @param {() => number} [o.seatClock]   the clock this opening's time is read from (the server's, as far as the page knows it)
 * @param {(kind: string) => void} [o.count]   counts what this player did with the others (js/ui/social.js socialCount)
 * @param {(id: string, day: string) => void} [o.met]   another player met here, on the server's day (socialMet)
 */
export function createLobby({ key, me, at, size, open, seat = null, seatClock = Date.now, now = Date.now, onChange: changed = () => {}, onMoment = () => {}, onFight = () => {}, onBoss = () => {}, onGiant = () => {}, onGift = () => {}, onShake = () => {}, onDig = () => {}, onSnow = () => {}, onTrade = () => {}, onChat = () => {}, onBuild = () => {}, sheet = () => null, later = timer, count = socialCount, met = socialMet }) {
    const players = new Map();          // key -> { key, name, look, x, y, n, run, awayAt }: everybody but this player
    const early = new Map();            // news about players presence has not shown yet: key -> { x, y, n, run }
    let link = null;
    let opening = false;
    let gone = false;
    let state = 'off';                  // 'off' | 'joining' | 'on'
    let why = '';                       // what the link said when it last went off
    let mine = { x: Math.round(at[0]), y: Math.round(at[1]), n: 1, run: false };
    let away = false;                   // this player is away from the game
    let room = HOME;                    // the place this player walks around in: only those in the same one are shown
    let tracks = [];                    // when the presence record was last written
    let cancelTrack = null;
    let cancelTell = null;
    let cancelGo = null;
    let goAt = -Infinity;
    let saidAt = -Infinity;
    let foughtAt = -Infinity;
    let bossAt = -Infinity;
    let snowAt = -Infinity;
    let chatAt = -Infinity;
    const heardAt = new Map();          // (each player's last line, to drop a flood)
    const tradeHeard = new Map();       // (when each player's last trade messages came, to drop a flood)
    const asked = new Map();            // profiles asked for: key -> { done(sheet or null), at }
    const sentTo = new Map();           // (when this player's profile was last sent to each who asked)
    const live = () => state === 'on' && link !== null;
    /** The others here now, neither away: each met (counted once a day each, js/ui/social.js). */
    function meet() {
        if (!live() || away) return;
        const day = new Date(seatClock()).toISOString().slice(0, 10);       // (the server's day, as far as the page knows it)
        for (const p of players.values()) if (p.room === room && !(p.awayAt > 0 && p.awayAt >= p.n)) met(p.tag || p.key, day);
    }
    /** The players, or the link, changed: those met are counted, then the page is told. */
    const onChange = () => { meet(); changed(); };
    let seatAt = 0;                     // when this opening of the game first said it was here (seatClock)
    let ousted = false;                 // a newer opening of this account is here and this one is away: this one stays out

    /** The 'o' of a presence record: { tag, at }, or null. */
    function seatOf(o) {
        const m = typeof o === 'string' ? /^([0-9a-f]{8})\.([0-9a-z]{1,11})$/.exec(o) : null;
        return m ? { tag: m[1], at: parseInt(m[2], 36) } : null;
    }

    // ---- reading what others send: nothing is taken as it comes
    const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    function spot(x, y, n) {
        x = num(x);
        y = num(y);
        if (x === null || y === null || !Number.isInteger(n) || n < 1 || n > MAX_N) return null;
        return { x: Math.max(0, Math.min(size[0], Math.round(x))), y: Math.max(0, Math.min(size[1], Math.round(y))), n };
    }
    function nameOf(raw) {
        try { return cleanName(raw); } catch { return 'Player'; }
    }
    const isKey = (k) => typeof k === 'string' && /^[0-9a-z-]{4,40}$/i.test(k);
    const isMine = (pos) => pos.n === mine.n && pos.x === mine.x && pos.y === mine.y;
    /** How much faster than anyone a player walks, as said with their walk (the Swift Boots: js/ui/boots.js): 1 to 2. */
    const paceOf = (f) => (typeof f === 'number' && f > 1 && f <= 2 ? Math.round(f * 100) / 100 : 1);

    /** Takes a position for a player if it is newer than what is known. @returns whether it changed anything */
    function place(k, pos, run, where = null) {
        const p = players.get(k);
        if (!p) {
            // heard about before presence has shown them: kept for when it does
            if (!(early.get(k)?.n >= pos.n)) {
                early.delete(k);
                if (early.size >= MAX_PLAYERS * 2) early.delete(early.keys().next().value);
                early.set(k, { ...pos, run, where });
            }
            return false;
        }
        if (pos.n <= p.n) return false;
        Object.assign(p, { x: pos.x, y: pos.y, n: pos.n, run, pace: pos.pace || 1 });
        // the place said with the move (a newer word than a presence record written before it: see onPresence)
        if (where) { p.room = where; p.roomN = pos.n; }
        return true;
    }
    /** A place's name as said by another player (null: none said, or not one). */
    const placeOf = (s) => (typeof s === 'string' && /^[a-z][a-z0-9]{0,15}$/.test(s) ? s : null);       // (a mine's floor below: 'mine2')

    /**
     * Something on the channel puts this player where it is not. Only this player's own browser says
     * where it is, so that is not honest news; it says where it is again, with a higher count.
     */
    function heal(n) {
        if (n < mine.n || n >= MAX_N) return;
        mine = { ...mine, n: n + 1 };
        sendGo();
    }

    // ---- telling
    function track() {
        cancelTrack?.();
        cancelTrack = null;
        if (!live()) return;
        const t = now();
        tracks = tracks.filter((when) => t - when < TRACK_WINDOW);
        if (tracks.length >= TRACKS) {
            cancelTrack = later(track, tracks[0] + TRACK_WINDOW - t + 100);
            return;
        }
        tracks.push(t);
        const { name, look, pet, hat, rod, aura, drink, animal, badge, crown } = me();
        if (seat && !seatAt) seatAt = Math.max(1, Math.floor(seatClock()));
        const wear = packWear({ pet, hat, rod, aura, drink, animal }, now());
        // (which opening this is: o. Ten keys with everything on, the channel's most: RECORD_KEYS)
        const record = { name, look: wornLook(look, badge, crown === true), x: mine.x, y: mine.y, n: mine.n, ...(away ? { z: 1 } : {}), ...(room !== HOME ? { s: room } : {}), ...(wear ? { w: wear } : {}), ...(seat ? { o: `${seat}.${seatAt.toString(36)}` } : {}), v: BUILD };
        link.track(record);
    }

    function sendGo() {
        cancelGo?.();
        cancelGo = null;
        if (!live()) return;
        const wait = goAt + GO_GAP - now();
        if (wait > 0) { cancelGo = later(sendGo, wait); return; }
        goAt = now();
        link.send('go', { k: key, x: mine.x, y: mine.y, n: mine.n, r: mine.run ? 1 : 0, s: room, ...(mine.pace > 1 ? { f: mine.pace } : {}) });
    }

    function tellAll() {
        cancelTell = null;
        if (!live()) return;
        const who = { [key]: [mine.x, mine.y, mine.n] };
        for (const p of players.values()) who[p.key] = [p.x, p.y, p.n];
        link.send('all', { who });
    }

    /** Somebody asked where everybody is. The lower this player's key among those here, the sooner it answers. */
    function answerSoon(asker) {
        if (!live() || cancelTell) return;
        const ahead = [...players.keys()].filter((k) => k !== asker && k < key).length;
        cancelTell = later(tellAll, ANSWER_MS + Math.min(ahead, 8) * ANSWER_STEP);
    }

    function stopTimers() {
        for (const cancel of [cancelTrack, cancelTell, cancelGo]) cancel?.();
        cancelTrack = cancelTell = cancelGo = null;
    }

    /** The link is ready (for the first time, or again after a break): say who and where this player is. */
    function arrive() {
        track();
        link.send('hi', { k: key, x: mine.x, y: mine.y, n: mine.n, s: room });
    }

    // ---- what the link reports
    function onStatus(next, reason = '') {
        if (next === 'on') {
            state = 'on';
            why = '';
            if (link) arrive();         // (a link that is ready before join() has it arrives there)
        } else {
            if (next === 'gone') { link = null; gone = true; }
            state = link || (opening && !gone) ? 'joining' : 'off';
            why = String(reason || '').slice(0, 200);
            players.clear();
            stopTimers();
        }
        onChange();
    }

    function onPresence(records) {
        if (!records || typeof records !== 'object') return;
        const here = new Set();
        let newest = 0;
        // each account's newest opening, by its tag (this page's own included)
        const latest = new Map();
        const seats = new Map();            // key -> { tag, at }
        for (const k of Object.keys(records).filter(isKey)) {
            for (const meta of Array.isArray(records[k]) ? records[k] : []) {
                const o = meta && typeof meta === 'object' ? seatOf(meta.o) : null;
                if (!o) continue;
                seats.set(k, o);
                if (!(latest.get(o.tag) >= o.at)) latest.set(o.tag, o.at);
            }
        }
        // this opening is away and a newer one of the same account is here: it is the ghost, and goes
        if (seat && seatAt && away && latest.get(seat) > seatAt) {
            api.leave();
            ousted = true;              // (until somebody is at this page again: then it may say so, see setAway)
            return;
        }
        for (const k of Object.keys(records).filter((k) => k !== key && isKey(k)).sort().slice(0, MAX_PLAYERS)) {
            // one record per connection; should a key ever have two, the newest counts
            let best = null;
            for (const meta of Array.isArray(records[k]) ? records[k] : []) {
                const pos = meta && typeof meta === 'object' ? spot(meta.x, meta.y, meta.n) : null;
                if (pos && (!best || pos.n > best.pos.n)) best = { pos, meta };
            }
            if (!best) continue;
            here.add(k);
            if (Number.isInteger(best.meta.v) && best.meta.v > newest) newest = best.meta.v;
            const name = nameOf(best.meta.name);
            // the look, and the badge worn by the name with it (one there is, or none), and the Giant's Crown over the head
            const { look, badge, crown = false } = readWorn(best.meta.look);
            // away since the move this record was written at (0: not away)
            const awayAt = best.meta.z === 1 ? best.pos.n : 0;
            // an older opening of an account that is open again somewhere else, and away: left out (its page goes too)
            const o = seats.get(k);
            const known = players.get(k);
            if (o && latest.get(o.tag) > o.at && awayAt && !(known && known.n > awayAt)) continue;
            // what they have on them (in one word, or a key each from a game of before)
            const wear = typeof best.meta.w === 'string' ? readWear(best.meta.w) : best.meta;
            // the place they are in (a game from before there were two says nothing: the outpost)
            const where = placeOf(best.meta.s) || HOME;
            // the creature walking with them (only a name of a design: what it is, js/ui/world.js checks)
            const pet = typeof wear.b === 'string' && /^[a-z0-9_-]{1,40}$/.test(wear.b) ? wear.b : null;
            // the hat on their head (only one there is: a sheet of that name must exist, js/ui/world.js)
            const hat = HATS.includes(wear.h) ? wear.h : null;
            // the rod in their hands, fishing at the Lake (a name only: js/ui/waterfish.js draws it if it is a rod)
            const rod = typeof wear.r === 'string' && /^[a-z]{1,16}$/.test(wear.r) ? wear.r : null;
            // until when a fire of gold burns round them (a treasure found: a time, no more than an hour and a bit off)
            const aura = Number.isFinite(wear.a) && wear.a > 0 && wear.a < now() + T.profile.auraMs + 600000 ? wear.a : 0;
            // a drink from the casino's bar in hand, and until when (one the bar serves; no more than its time off)
            const drink = typeof wear.d === 'string' && Object.hasOwn(T.casino.bar.drinks, wear.d) && Number.isFinite(wear.du)
                && wear.du < now() + T.casino.bar.ms + 600000 ? { id: wear.d, until: wear.du } : null;
            // the pet from the pet shop following them (its word: js/game/pets.js petWord)
            const animal = readPetWord(wear.p) ? wear.p : null;
            const p = players.get(k);
            if (!p) {
                players.set(k, { key: k, name, look, ...best.pos, run: false, pace: 1, awayAt, room: where, pet, hat, rod, aura, drink, animal, badge, crown, tag: o?.tag || null });
                const heard = early.get(k);
                early.delete(k);
                if (heard) place(k, heard, heard.run, heard.where);
            } else {
                p.name = name;
                p.look = look;
                p.awayAt = awayAt;
                // (a record written before the place they said with a later move: that move's place stands)
                if (!(p.roomN > best.pos.n)) p.room = where;
                p.pet = pet;
                p.hat = hat;
                p.rod = rod;
                p.aura = aura;
                p.drink = drink;
                p.animal = animal;
                p.badge = badge;
                p.crown = crown;
                p.tag = o?.tag || null;
                place(k, best.pos, false);
            }
        }
        for (const k of [...players.keys()]) if (!here.has(k)) players.delete(k);
        onChange();
        if (newest) onBuild(newest);
    }

    function onMessage(event, payload) {
        if (!payload || typeof payload !== 'object') return;
        if (event === 'go' || event === 'hi') {
            const pos = isKey(payload.k) ? spot(payload.x, payload.y, payload.n) : null;
            if (!pos) return;
            if (payload.k === key) {
                if (!isMine(pos)) heal(pos.n);
                return;
            }
            if (event === 'go') pos.pace = paceOf(payload.f);
            const moved = place(payload.k, pos, event === 'go' && payload.r === 1, placeOf(payload.s));
            if (event === 'hi') answerSoon(payload.k);
            if (moved) onChange();
        } else if (event === 'all') {
            const who = payload.who && typeof payload.who === 'object' ? payload.who : {};
            let moved = false;
            for (const k of Object.keys(who).slice(0, MAX_PLAYERS * 2)) {
                const pos = isKey(k) && Array.isArray(who[k]) ? spot(who[k][0], who[k][1], who[k][2]) : null;
                if (!pos) continue;
                if (k !== key) moved = place(k, pos, false) || moved;
                else if (isMine(pos)) {
                    // whoever asked has been told where this player is: no need to say it again
                    cancelTell?.();
                    cancelTell = null;
                } else heal(pos.n);
            }
            if (moved) onChange();
        } else if (event === 'did') {
            if (players.get(payload.k)?.room === room && MOMENTS.includes(payload.w)) onMoment(payload.k, payload.w);
        } else if (event === 'fight') {
            if (players.get(payload.k)?.room === room && payload.f && typeof payload.f === 'object') onFight(payload.k, payload.f);
        } else if (event === 'boss') {
            // (`w`: it was beaten: told to everybody online, wherever they are, as the notice of it is)
            if (!(payload.w === 1 ? players.has(payload.k) : players.get(payload.k)?.room === room)) return;
            if (payload.g === 1) onGiant(payload.w === 1, payload.k);
            else onBoss(payload.w === 1);
        } else if (event === 'gift') {
            if (players.get(payload.k)?.room === room && typeof payload.g === 'string' && /^[a-z]{1,16}\.\d{1,3}\.\d{1,7}$/.test(payload.g)) onGift(payload.k, payload.g);
        } else if (event === 'shake') {
            if (players.get(payload.k)?.room === room && typeof payload.g === 'string' && SHAKEN.test(payload.g)) onShake(payload.k, payload.g);
        } else if (event === 'dig') {
            if (players.get(payload.k)?.room === room && Array.isArray(payload.c) && payload.c.length <= 60) onDig(payload.k, payload.c);
        } else if (event === 'chat') {
            const p = players.get(payload.k);
            const m = cleanChat(payload.m);
            if (!p || !m || now() - (heardAt.get(payload.k) ?? -Infinity) < HEARD_GAP) return;
            heardAt.set(payload.k, now());
            onChat({ key: payload.k, name: p.name, here: p.room === room, badge: p.badge || null }, m);
        } else if (event === 'pa') {
            // someone here asks for this player's profile: sent to them alone (to = their key), once a second at most
            if (payload.t !== key || !players.has(payload.k) || now() - (sentTo.get(payload.k) ?? -Infinity) < PROFILE_GAP) return;
            sentTo.set(payload.k, now());
            const mine = sheet();
            if (mine && live()) link.send('pr', { k: key, t: payload.k, p: mine });
        } else if (event === 'pr') {
            // a profile this player asked for: checked before anything is drawn of it
            const wait = payload.t === key ? asked.get(payload.k) : null;
            if (!wait) return;
            asked.delete(payload.k);
            wait.done(cleanSheet(payload.p));
        } else if (event === 'tr') {
            // a live trade's message: only one for this player, from a player here (who is "here" for a trade, and
            // all the rest of it: js/ui/livetrade.js)
            if (payload.t !== key || !players.has(payload.k)) return;
            const t = now();
            const recent = (tradeHeard.get(payload.k) || []).filter((when) => t - when < TRADE_WINDOW);
            if (recent.length >= TRADE_HEARD) return;
            recent.push(t);
            tradeHeard.set(payload.k, recent);
            const { k, t: _t, ...m } = payload;
            onTrade(k, m);
        } else if (event === 'snow') {
            // a snowball from k at t (t: another player's key, or this one's)
            if (players.get(payload.k)?.room === room && isKey(payload.t) && (payload.t === key || players.get(payload.t)?.room === room)) {
                if (payload.t === key) count('hit');
                onSnow(payload.k, payload.t === key ? 'me' : payload.t);
            }
        }
    }

    const api = {
        key,
        /** Enters the outpost's channel. Does nothing when already in it (or on the way), or when there is none, or when
         *  a newer opening of this account took this one's place while nobody is at this one. */
        join() {
            if (link || opening || (ousted && away)) return;
            ousted = false;
            state = 'joining';
            why = '';
            gone = false;
            opening = true;
            const made = open({ key, onStatus, onPresence, onMessage }) || null;
            opening = false;
            link = gone ? null : made;
            if (!link) {
                state = 'off';
                why ||= 'This game has no live channel.';
            } else if (state === 'on') arrive();
            onChange();
        },
        /** Leaves it: for the others, this player is gone. */
        leave() {
            ousted = false;
            stopTimers();
            const was = link;
            link = null;
            state = 'off';
            why = '';
            players.clear();
            early.clear();
            was?.close();
            onChange();
        },
        /** This player walks (or is put) somewhere (`pace`: so many times as fast as anyone: the Swift Boots worn). */
        go(x, y, run = false, pace = 1) {
            x = Math.round(x);
            y = Math.round(y);
            if (x === mine.x && y === mine.y && !!run === mine.run) return;
            mine = { x, y, n: mine.n + 1, run: !!run, pace: paceOf(pace) };
            sendGo();
        },
        /** This player's name or cloak changed. */
        refresh() {
            if (!live() || cancelTrack) return;
            cancelTrack = later(track, 1000);         // several changes in a row are written once
        },
        /**
         * This player went away from the game (nobody at it, or it is out of sight), or came back. The
         * others see "AFK" over the head. Going away is told at once, because a page that is put away
         * may not get another chance; coming back waits a moment like any other change.
         */
        setAway(on) {
            on = !!on;
            if (on === away) return;
            away = on;
            // somebody is at this page again after it left for a newer opening: it is no ghost, it comes back (if the game
            // did go on elsewhere, the server says so at its next request and the page stops: js/ui/main.js takenOver)
            if (!on && ousted) { ousted = false; api.join(); return; }
            if (!live()) return;
            if (on) track(); else if (!cancelTrack) cancelTrack = later(track, 1000);
        },
        get away() { return away; },
        /**
         * This player went to another place (the Plaza, or back to the outpost) and stands at (x, y)
         * there. The others are told at once; from now on only those in the same place are listed.
         */
        setRoom(id, x, y) {
            room = id;
            mine = { x: Math.round(x), y: Math.round(y), n: mine.n + 1, run: false };
            sendGo();
            track();
            onChange();
        },
        get room() { return room; },
        /** Shows something over this player's head on everybody else's screen. @returns whether it was told (not too soon after the last) */
        say(what) {
            if (!live() || !MOMENTS.includes(what) || (what !== 'treasure' && now() - saidAt < SAY_GAP)) return false;    // (a treasure is always told: it may come right after the shake that found it)
            saidAt = now();
            link.send('did', { k: key, w: what });
            if (what === 'wave' || what === 'heart') count(what);
            return true;
        },
        /** Tells everybody here of a fight this player has: what to play again (js/ui/forest.js). */
        fight(f) {
            if (!live() || now() - foughtAt < SAY_GAP) return;
            foughtAt = now();
            link.send('fight', { k: key, f });
        },
        /** Tells everybody here that this player took a gift ('<scene>.<slot>.<gen>'): it is gone for them too. */
        gift(g) {
            if (live()) link.send('gift', { k: key, g });
        },
        /** Tells everybody here that this player shook a sparkle ('<scene>.<kind>.<slot>.<gen>'): it is gone for them too. */
        shake(g) {
            if (live()) link.send('shake', { k: key, g });
        },
        /** Tells everybody in the mine of this player's hits: [[cell, everybody's hits on it as this player knows it]]. */
        dig(cells) {
            if (live() && /^mine\d*$/.test(room)) link.send('dig', { k: key, c: cells.slice(0, 60) });     // (each floor its own room)
        },
        /** Says a line in the chat, to everybody. @returns the line as sent, or '' (not live, too soon, or nothing to say) */
        chat(text) {
            const m = cleanChat(text);
            if (!live() || !m || now() - chatAt < CHAT_GAP) return '';
            if (link.send('chat', { k: key, m }) === false) return '';       // (the link is down, not yet told: the line went nowhere)
            chatAt = now();
            count('chat');
            return m;
        },
        /** Throws a snowball at another player here (by key), for everybody to see. @returns whether it flew */
        snow(target) {
            if (!live() || now() - snowAt < SNOW_GAP || !players.has(target)) return false;
            snowAt = now();
            link.send('snow', { k: key, t: target });
            count('snow');
            return true;
        },
        /** Sends a live trade's message to one other player (`target`: their key; m: { i, w, ... }). @returns whether it went */
        trade(target, m) {
            if (!live() || !isKey(target)) return false;
            const payload = { k: key, t: target, ...m };
            if (JSON.stringify(payload).length > TRADE_MOST) return false;
            return link.send('tr', payload) !== false;
        },
        /**
         * Asks another player here for their profile (js/game/sheet.js): their game answers with it.
         * @returns {Promise<object|null>} the sheet, checked; null when it did not come (gone, an old game, offline)
         */
        profile(target) {
            if (!live() || !players.has(target)) return Promise.resolve(null);
            const was = asked.get(target);
            if (was && now() - was.at < PROFILE_MS) return was.promise;
            let done;
            const promise = new Promise((resolve) => { done = resolve; });
            const wait = { at: now(), promise, done: (v) => { cancel(); done(v); } };
            const cancel = later(() => { if (asked.get(target) === wait) asked.delete(target); done(null); }, PROFILE_MS);
            asked.set(target, wait);
            link.send('pa', { k: key, t: target });
            return promise;
        },
        /** Tells everybody here that this player joined the boss fight; with `beaten`, everybody online that its party beat the boss. */
        boss(beaten = false) {
            if (!live() || (!beaten && now() - bossAt < SAY_GAP)) return;
            bossAt = now();
            link.send('boss', beaten ? { k: key, w: 1 } : { k: key });
        },
        /** Tells everybody here that this player swung at the Giant; with `fell`, everybody online that the swing felled it. */
        giant(fell = false) {
            if (!live() || (!fell && now() - bossAt < SAY_GAP)) return;
            bossAt = now();
            link.send('boss', fell ? { k: key, w: 1, g: 1 } : { k: key, g: 1 });
        },
        /** Everybody else who is here: [{ key, name, look, x, y, n, run, pace, afk, pet, hat, rod, aura, drink, animal, badge }] */
        get players() { return [...players.values()].filter((p) => p.room === room).map(({ awayAt, room: _, roomN: _n, tag: _t, ...p }) => ({ ...p, afk: awayAt > 0 && awayAt >= p.n })); },
        /** Everybody else online, wherever they are: [{ key, name, look, hat, room, afk }] */
        get everyone() { return [...players.values()].map((p) => ({ key: p.key, name: p.name, look: p.look, hat: p.hat, room: p.room ?? HOME, afk: p.awayAt > 0 && p.awayAt >= p.n })); },
        /** state: 'on' | 'joining' | 'off'; why: what the link said when it went off; others: how many else are here */
        get status() { return { state, why, others: [...players.values()].filter((p) => p.room === room).length }; },
    };
    return api;
}
