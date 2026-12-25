// Spanish: the Magic shop: the star altar, the cauldron, the blessing font.
// Part B: fill it in (the steps are in js/lang/es/index.js). Follow the glossary in js/lang/es/core.js.
export const FILES = ['js/ui/screens/magic.js', 'js/data/magicroom.js', 'js/game/magic.js', 'js/data/tuning/magic.js'];
export const OPS = ['magicDust', 'magicStar'];
export const STRICT = true;

export default {
    // ---- the moves' messages (js/game/ops.js magicDust, magicStar)
    'The Magic shop opens at level {n}.': 'La Tienda de magia abre en el nivel {n}.',
    'Choose at least one creature.': 'Elige al menos una criatura.',
    '{n} at once at most.': 'Como mucho {n} a la vez.',
    'Only creatures turn into Stardust.': 'Solo las criaturas se convierten en Polvo estelar.',
    'A locked card is kept. Unlock it first.': 'Una carta bloqueada se guarda. Desbloquéala primero.',
    'That is in a team or out on an expedition. Take it out first.': 'Está en una formación o de expedición. Sácala primero.',
    'A creature with stars is kept.': 'Una criatura con estrellas se guarda.',
    'Only creatures get stars.': 'Solo las criaturas reciben estrellas.',
    'You need {n} more Stardust.': 'Te faltan {n} de Polvo estelar.',
    'This star also takes another {name}.': 'Esta estrella también pide otra copia de {name}.',
    'That copy is in a team or out on an expedition. Take it out first.': 'Esa copia está en una formación o de expedición. Sácala primero.',

    // ---- the star altar: a creature's next star
    'Star {n}!': '¡Estrella {n}!',
    'Level {n} of {n2}': 'Nivel {n} de {n2}',
    'Takes a spare {name} (#{n})': 'Pide una copia libre de {name} (#{n})',
    'Takes another {name}, not locked, in no team': 'Pide otra copia de {name}, sin bloquear y fuera de formación',
    'Add a star': 'Añadir estrella',
    'No creatures yet': 'Aún no hay criaturas',

    // ---- the cauldron: spare creatures into Stardust
    'No spare creatures': 'No hay criaturas libres',
    'Creatures in a team, out on an expedition, locked or with stars are kept.': 'Se guardan las criaturas en una formación, de expedición, bloqueadas o con estrellas.',
    'Turn into Stardust': 'Hacer Polvo estelar',
    'give': 'dan',
    'Turn {n} creature into Stardust? They are gone for good.': '¿Hacer Polvo estelar con {n} criatura? Desaparece para siempre.',
    'Turn {n} creatures into Stardust? They are gone for good.': '¿Hacer Polvo estelar con {n} criaturas? Desaparecen para siempre.',
    'Turn them': 'Hacerlo',
    'All {rarity}': '{rarity}: todas',
    'None': 'Ninguna',

    // ---- what each table says at its top
    'Lay a star on a creature: one level more it can reach.': 'Pon una estrella a una criatura: podrá subir un nivel más.',
    'Spare creatures go in. Stardust comes out.': 'Entran criaturas que sobran. Sale Polvo estelar.',
    'Dip a blessing in the font to make it stronger.': 'Sumerge una bendición en la pila para hacerla más fuerte.',
};
