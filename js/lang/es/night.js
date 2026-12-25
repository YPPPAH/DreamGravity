// Spanish: night and the night market: night life (moonleaf, moths, shooting stars, fireflies).
// Glossary: js/lang/es/core.js (Mercado nocturno, Hoja Lunar, polillas, estrella fugaz, luciérnagas).
export const FILES = ['js/ui/night.js', 'js/ui/nightlife.js', 'js/ui/screens/nightmarket.js', 'js/game/night.js', 'js/game/nightlife.js',
    'js/data/tuning/night.js', 'js/data/night-spots.js', 'js/data/firefly-spots.js'];
export const OPS = ['nightBuy', 'leafPick', 'mothCatch', 'starCatch'];
export const STRICT = true;

/** Texts the scanner finds that are code (class names, css), or stay as they are. */
export const KEEP = [
    '5ae06a', '4aa8ff', '6ad0ff', '7ad8ff',     // (the colours of the bulbs that light up at night)
    'moth.{}.{}',                               // (a moth's key on the map)
];

export default {
    // ---- what the moves say (js/game/ops.js)
    'The night market opens at level {n}.': 'El mercado nocturno abre en el nivel {n}.',
    'The night market opens at night.': 'El mercado nocturno abre de noche.',
    'The night market has no such thing tonight.': 'El mercado nocturno no tiene eso esta noche.',
    'You have bought all you may of that tonight.': 'Ya compraste todo lo que podías de eso esta noche.',
    'Moonleaf glows at night only.': 'La Hoja Lunar solo brilla de noche.',
    'Nothing grows there now.': 'Ahí no crece nada ahora.',
    'The moths come out at night.': 'Las polillas salen de noche.',
    'No more moths tonight.': 'No hay más polillas esta noche.',
    'It flew off.': 'Se fue volando.',
    'Shooting stars come at night.': 'Las estrellas fugaces salen de noche.',
    'That was no shooting star.': 'Eso no era una estrella fugaz.',
    'It is gone.': 'Ya se fue.',
    'You caught that one.': 'Esa ya la atrapaste.',
    'No more stars tonight.': 'No hay más estrellas esta noche.',

    // ---- night life on the map (js/ui/nightlife.js)
    'It faded.': 'Se desvaneció.',

    // ---- the night market (js/ui/screens/nightmarket.js)
    'The night market is shut. It opens at night, at {time} (in {wait}).': 'El mercado nocturno está cerrado. Abre de noche, a las {time} (en {wait}).',
    'You got {name}.': 'Conseguiste {name}.',
    '{n} short': 'Faltan {n}',
    'Buy: {name}': 'Comprar: {name}',
};
