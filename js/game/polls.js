// Polls: the owner asks the players something on the stats page (admin/polls.js), it waits in everybody's mailbox
// (js/ui/polls.js), and a press on an answer is a vote. They are no part of a save: the questions and the votes are
// rows of their own in the database (tools/supabase/schema.sql, "polls").

/** What a poll may be. (The database checks the same.) */
export const POLL = { q: 160, answer: 60, min: 2, max: 10, days: [1, 3, 7, 14, 0], note: 200 };          // days it stays open; 0: until it is closed; note: what a player may write
/** A closed poll still shows its result in the mailbox this long. */
export const POLL_SHOWN_MS = 7 * 86400000;

const line = (x) => String(x ?? '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim();

/**
 * A new poll as the owner wrote it, made clean: { q, options, days }. Answers left empty are dropped.
 * Throws with what is wrong with it.
 */
export function cleanPoll({ q, options, days, write } = {}) {
    const out = { q: line(q), options: (Array.isArray(options) ? options : []).map(line).filter(Boolean), days: Number(days), write: write === true };
    if (!out.q) throw new Error('Write the question first.');
    if (out.q.length > POLL.q) throw new Error(`A question has ${POLL.q} letters at most.`);
    if (out.options.length < POLL.min) throw new Error(`Give at least ${POLL.min} answers.`);
    if (out.options.length > POLL.max) throw new Error(`Give ${POLL.max} answers at most.`);
    if (out.options.some((o) => o.length > POLL.answer)) throw new Error(`An answer has ${POLL.answer} letters at most.`);
    if (new Set(out.options.map((o) => o.toLowerCase())).size < out.options.length) throw new Error('Two answers are the same.');
    if (!POLL.days.includes(out.days)) throw new Error('Pick how long it stays open.');
    return out;
}

/** What a player wrote with their vote, made clean: one line, POLL.note letters at most ('' for nothing). */
export const cleanNote = (x) => line(x).slice(0, POLL.note);

/** Whether a poll ({ ends: ms or null }) still takes votes. */
export const pollOpen = (poll, now) => poll.ends == null || poll.ends > now;
/** Whether it waits for this player's vote. */
export const pollWaits = (poll, now) => pollOpen(poll, now) && poll.pick == null;
/** Each answer's share of the votes, whole percents: [50, 25, 25] (all 0 before a vote). */
export function pollShares(counts) {
    const all = counts.reduce((a, b) => a + b, 0);
    return counts.map((n) => (all ? Math.round((n * 100) / all) : 0));
}
