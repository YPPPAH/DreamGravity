// Spanish: shaking trees, bushes and stones in the world, and geodes.
// Glossary: js/lang/es/core.js (sacudir, Geoda, tesoro).
export const FILES = ['js/ui/forage.js', 'js/game/forage.js', 'js/data/tuning/forage.js', 'js/data/shake-spots.js'];
export const OPS = ['shake', 'openGeode'];
export const STRICT = true;

export default {
    // ---- what the moves say (js/game/ops.js; the server's own, server/play.js)
    'There is nothing to shake there.': 'Ahí no hay nada que sacudir.',
    'The fireflies come out at night.': 'Las luciérnagas salen de noche.',
    'Someone got to it first.': 'Alguien llegó antes.',
    'You have no Geode.': 'No tienes ninguna Geoda.',

    // ---- what fell out (js/ui/forage.js)
    'Only leaves fell.': 'Solo cayeron hojas.',
    'Only a few leaves fell.': 'Solo cayeron unas hojas.',
    'Nothing under it.': 'No había nada debajo.',
    'They flew off.': 'Se fueron volando.',
    'A treasure! {name} #{n}': '¡Un tesoro! {name} #{n}',
    'A relic! {name} #{n}': '¡Una reliquia! {name} #{n}',
};
