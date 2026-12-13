// Walking up to something and using it (a gift, a thing to shake, a wild creature): the server is asked a
// little before the hero gets there (LEAD_MS), not once there: the rest of the walk hides the wait. Asked no
// sooner, so whoever is nearer still gets there first; and a walk given up before then asks nothing. Once asked,
// the walk is kept to its end (world.commit): taps, keys and drags wait the last steps out.
//
// walkAsk(world, walk, ask, onThere):
//   walk(then)  starts the walk (world.goTo / world.approach), `then` called on arrival; false when none began
//   ask()       the request (a promise)
//   onThere()   what happens on arrival at once (a thing shaking), before the answer is in
// @returns null when nothing was asked (no walk began, or it was given up first); else, once the answer is
// in and the hero has arrived or given the walk up meanwhile: { r, there } (there: false for a walk given
// up after the asking: what it gave is the player's all the same), or { failed: true } when the server could
// not be reached.
export const LEAD_MS = 600;
const POLL_MS = 100;

export async function walkAsk(world, walk, ask, onThere = null) {
    let arrived = false;
    let wake = () => {};
    const began = walk(() => { arrived = true; onThere?.(); wake(); });
    if (!began) return null;
    const going = world.heading();
    // (each look: 'there', 'gone' for a walk given up, or 'near' / 'far')
    const where = () => (arrived ? 'there' : world.heading() !== going ? 'gone' : world.arrivingIn() <= LEAD_MS ? 'near' : 'far');
    const until = (want) => new Promise((res) => {
        const look = () => { const w = where(); if (want(w)) { wake = () => {}; res(w); } else setTimeout(look, POLL_MS); };
        wake = look;
        look();
    });
    if ((await until((w) => w !== 'far')) === 'gone') return null;
    // (asked: the last steps are kept to, so the walk cannot be given up now and what it brings, a fight, skipped)
    world.commit?.(true);
    const answer = ask().then((r) => ({ r }), () => ({ failed: true }));
    const reached = await until((w) => w === 'there' || w === 'gone');
    world.commit?.(false);
    const out = await answer;
    return out.failed ? out : { r: out.r, there: reached === 'there' };
}
