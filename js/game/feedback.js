// Messages from the players: a button under the bell opens a small form (js/ui/feedback.js), the owner reads them on the
// stats page (admin/feedback.js) and may answer, and the answer waits in that player's mailbox. Only players with an
// email may send (a guest account is made by anybody, as often as they like). They are no part of a save: rows of their
// own in the database (tools/supabase/schema.sql, "feedback").

/** What a message may be. (The database checks the same.) perDay: how many one player may send in 24 hours. */
export const FEEDBACK = { kinds: ['bug', 'idea', 'feedback', 'balance', 'question', 'other'], text: 1000, reply: 1000, perDay: 10 };
/** Each kind as the players see it, with what its box asks for. */
export const FEEDBACK_KINDS = {
    bug: ['Bug', 'What happened, and what did you expect? Where were you?'],
    idea: ['Idea', 'What would you like in the game?'],
    feedback: ['Feedback', 'What do you like, or not like?'],
    balance: ['Balance', 'What is too strong, too weak, too slow or too costly?'],
    question: ['Question', 'What would you like to know?'],
    other: ['Other', 'Write anything.'],
};
/** A player's messages stay in their mailbox this long. */
export const FEEDBACK_SHOWN_MS = 60 * 86400000;

/** Text that may run over lines: no control letters, at most one empty line in a row, no spaces at the ends. */
export function cleanText(x, max) {
    return String(x ?? '').replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : ''))
        .split('\n').map((l) => l.trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}
const word = (x, n) => String(x ?? '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/** What the page sends with a message, so a bug can be found: the version, the place, the screen and the browser. Nothing else is kept. */
export function cleanInfo(info) {
    const i = info && typeof info === 'object' ? info : {};
    const out = { v: word(i.v, 20), place: word(i.place, 24), screen: word(i.screen, 20), ua: word(i.ua, 160) };
    return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
}

/** A message as a player wrote it, made clean: { kind, text, info }. Throws with what is wrong with it. */
export function cleanFeedback({ kind, text, info } = {}) {
    if (!FEEDBACK.kinds.includes(kind)) throw new Error('Pick what it is about.');
    const out = { kind, text: cleanText(text, FEEDBACK.text + 1), info: cleanInfo(info) };
    if (!out.text) throw new Error('Write something first.');
    if (out.text.length > FEEDBACK.text) throw new Error(`A message has ${FEEDBACK.text} letters at most.`);
    return out;
}

/** The owner's answer, made clean ('' for none). Throws when it is too long. */
export function cleanReply(x) {
    const out = cleanText(x, FEEDBACK.reply + 1);
    if (out.length > FEEDBACK.reply) throw new Error(`An answer has ${FEEDBACK.reply} letters at most.`);
    return out;
}
