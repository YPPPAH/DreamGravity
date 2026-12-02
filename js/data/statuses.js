// Temporary conditions a creature can carry in battle.
//   tick  = acts at the start of the bearer's turn and then counts down
//   timed = counts down at the end of each of the bearer's turns
export const STATUSES = {
    burn: { name: 'Burning', kind: 'tick', bad: true, icon: 'st-burn', text: 'Takes {power} damage at the start of its turn.' },
    weaken: { name: 'Weakened', kind: 'timed', bad: true, icon: 'st-weaken', text: 'Deals {power}% less damage.' },
    boost: { name: 'Boosted', kind: 'timed', bad: false, icon: 'st-boost', text: 'Deals {power}% more damage.' },
    stun: { name: 'Stunned', kind: 'timed', bad: true, icon: 'st-stun', text: 'Skips its next turn.' },
    taunt: { name: 'Guarding', kind: 'timed', bad: false, icon: 'st-taunt', text: 'Enemies must target it.' },
    primed: { name: 'Primed', kind: 'timed', bad: false, icon: 'st-boost', text: 'Its next attack hits double.' },
};
