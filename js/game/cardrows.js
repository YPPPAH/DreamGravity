// A save's cards are kept apart from the rest of it: one database row a card (tools/supabase/schema.sql,
// save_cards), the rest of the save in one row (saves). A move then writes only the cards it changed, not
// the whole inventory: a player with 40,000 cards who catches a fish writes one row. The page too is sent
// only what changed in its cards, once it holds the save the server had (server/play.js, js/ui/store.js).
//
// A row holds its card packed: what the card's name tag already says (its kind, variation and number) and
// what is always empty on cards without stats (no qualities, no XP) is left out, and put back when read.
//   "asp#8": { g: 1360, n: 8, q: {}, at: 1796941041837, id: 'asp', xp: 0 }  ->  { g: 1360, at: 1796941041837 }
// Pure functions, no database: the same in the server, the stand-in database and the page.

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const tagOf = (uid) => {
    const at = uid.lastIndexOf('#');
    return { count: uid.slice(0, at), n: Number(uid.slice(at + 1)) };
};

/** A card as its row keeps it: what its name tag says, and empty qualities and no XP, left out. */
export function packCard(uid, card) {
    const out = { ...card };
    const { count, n } = tagOf(uid);
    if (card.n === n) delete out.n;
    const id = typeof card.id === 'string' && !card.id.includes('__') ? card.id : null;
    if (id && count === (card.m ? `${id}__${card.m}` : id)) { delete out.id; delete out.m; }
    if (isObj(card.q) && !Object.keys(card.q).length) delete out.q;
    if (card.xp === 0) delete out.xp;
    return out;
}

/** A card from its row, whole again (packCard undone). */
export function unpackCard(uid, row) {
    const { count, n } = tagOf(uid);
    const card = { ...row };
    if (card.id === undefined) {
        const cut = count.indexOf('__');
        card.id = cut < 0 ? count : count.slice(0, cut);
        if (cut >= 0) card.m = count.slice(cut + 2);
    }
    if (card.n === undefined) card.n = n;
    if (card.q === undefined) card.q = {};
    if (card.xp === undefined) card.xp = 0;
    return card;
}

/** The save without its cards (a new object; the save is left as it is). */
export function withoutCards(save) {
    const { cards, ...rest } = save;
    return rest;
}

/** What each card is, as text: to tell later which changed (`changesOf`). */
export function printsOf(cards) {
    const out = new Map();
    for (const [uid, card] of Object.entries(cards || {})) out.set(uid, JSON.stringify(card));
    return out;
}

/**
 * The cards that changed since `prints` (printsOf the cards before): { put: { uid: card }, drop: [uid] },
 * put the cards new or changed, drop those gone.
 */
export function changesOf(prints, cards) {
    const put = {};
    for (const [uid, card] of Object.entries(cards)) if (prints.get(uid) !== JSON.stringify(card)) put[uid] = card;
    const drop = [...prints.keys()].filter((uid) => !(uid in cards));
    return { put, drop };
}

/** The cards with `changes` (changesOf) made to them (a new object). */
export function withChanges(cards, { put = {}, drop = [] }) {
    const out = { ...cards };
    for (const uid of drop) delete out[uid];
    Object.assign(out, put);
    return out;
}
