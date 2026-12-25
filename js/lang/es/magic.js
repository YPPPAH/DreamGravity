// Spanish: the Magic shop: the star altar, the cauldron, the blessing font.
// Part B: fill it in (the steps are in js/lang/es/index.js). Follow the glossary in js/lang/es/core.js.
export const FILES = ['js/ui/screens/magic.js', 'js/ui/magictables.js', 'js/data/magicroom.js', 'js/game/magic.js', 'js/data/tuning/magic.js'];
export const OPS = ['magicDust', 'magicStar'];
export const STRICT = true;

export default {
    // ---- the moves' messages (js/game/ops.js magicDust, magicStar)
    'Choose at least one creature.': 'Elige al menos una criatura.',
    '{n} at once at most.': 'Como mucho {n} a la vez.',
    'Only creatures turn into Stardust.': 'Solo las criaturas se convierten en Polvo estelar.',
    'A locked card is kept. Unlock it first.': 'Una carta bloqueada se guarda. Desbloquéala primero.',
    'A creature with stars is kept.': 'Una criatura con estrellas se guarda.',
    'Only creatures get stars.': 'Solo las criaturas reciben estrellas.',
    'You need {n} more Stardust.': 'Te faltan {n} de Polvo estelar.',
    'This star also takes another {name}.': 'Esta estrella también pide otra copia de {name}.',
    'That copy is in a team or out on an expedition. Take it out first.': 'Esa copia está en una formación o de expedición. Sácala primero.',

    // ---- the star altar's panel (js/ui/magictables.js): a creature's next star
    'Star {n}!': '¡Estrella {n}!',
    'Another {name}': 'Otra copia de {name}',
    'Add a star': 'Añadir estrella',

    // ---- the cauldron's panel: spare creatures into Stardust
    'No spare creatures': 'No hay criaturas libres',
    'Creatures in a team, out on an expedition, locked or with stars are kept.': 'Se guardan las criaturas en una formación, de expedición, bloqueadas o con estrellas.',
    'Spare creatures': 'Criaturas libres',
    'Turn into Stardust': 'Hacer Polvo estelar',
    'Turn {n} creature into Stardust?': '¿Hacer Polvo estelar con {n} criatura?',
    'Turn {n} creatures into Stardust?': '¿Hacer Polvo estelar con {n} criaturas?',
    'Turn them': 'Hacerlo',
    'All {rarity}': '{rarity}: todas',
    'None': 'Ninguna',

    // ---- the blessing font's panel: upgrades, as at the anvil
    'Dip!': '¡Sumerge!',
};
