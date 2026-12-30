// Spanish: the Forge (crafting, upgrades) and the Blacksmith (anvil, grindstone, furnace).
// Glossary: js/lang/es/core.js (mejorar, relanzar, fundir, fabricar, Talismán de Forja; team: formación).
export const FILES = ['js/ui/screens/forge.js', 'js/data/tuning/forge.js', 'js/ui/smithy.js', 'js/ui/smeltgames.js', 'js/data/smithy.js',
    'js/game/smithy.js', 'js/data/tuning/smithy.js', 'js/ui/work.js'];
export const OPS = ['craft', 'upgrade', 'smithReroll', 'smithSmelt'];
export const STRICT = true;

/** Texts the scanner finds that are code (class names, css), or stay as they are. */
export const KEEP = [
    'up-card up-card--{}',      // (a class name)
];

export default {
    'A perfect card is not ground again.': 'Una carta perfecta no se vuelve a relanzar.',
    // ---- what the moves say (js/game/ops.js)
    'There is no such recipe.': 'Esa receta no existe.',
    'The Forge opens at level {n}.': 'La Forja abre en el nivel {n}.',
    'That recipe is for the event only.': 'Esa receta es solo para el evento.',
    'You need a {name} for that.': 'Necesitas 1 × {name} para eso.',
    'You need {n} {name} for that.': 'Necesitas {n} × {name} para eso.',
    'You need a {name} (not locked) for that.': 'Necesitas 1 × {name} (sin bloquear) para eso.',
    'You need {n} {name} (not locked) for that.': 'Necesitas {n} × {name} (sin bloquear) para eso.',
    'The blacksmith opens at level {n}.': 'La herrería abre en el nivel {n}.',
    'The Magic shop opens at level {n}.': 'La Tienda de magia abre en el nivel {n}.',
    'Blessings are upgraded at the Magic shop.': 'Las bendiciones se mejoran en la tienda de magia.',
    'The Magic shop upgrades blessings only.': 'La tienda de magia solo mejora bendiciones.',
    'It is at its highest already.': 'Ya está al máximo.',
    'Only equipment and blessings are upgraded.': 'Solo se mejoran el equipo y las bendiciones.',
    'You need a material.': 'Necesitas un material.',
    'You need a material of {element}.': 'Necesitas un material de {element}.',
    'You need a material of fire.': 'Necesitas un material de fuego.',
    'You need a material of water.': 'Necesitas un material de agua.',
    'You need a material of earth.': 'Necesitas un material de tierra.',
    'You need a material of air.': 'Necesitas un material de aire.',
    'You have no Forge Charm.': 'No tienes ningún Talismán de Forja.',
    'Only equipment is ground again.': 'Solo se relanza el equipo.',
    'It takes 1 Forge Charm.': 'Necesitas 1 Talismán de Forja.',
    'It takes {n} Forge Charms.': 'Necesitas {n} Talismanes de Forja.',
    'Only equipment is smelted.': 'Solo se funde el equipo.',
    'A locked card cannot be smelted. Unlock it first.': 'Una carta bloqueada no se puede fundir. Desbloquéala primero.',
    'That is in a team or out on an expedition. Take it out first.': 'Eso está en una formación o en una expedición. Sácalo primero.',
    'That is not a heat.': 'Esa no es una fundición válida.',

    // ---- the Forge (js/ui/screens/forge.js)
    'Forged': 'Forjado',
    '+{n} of +{n2}': '+{n} de +{n2}',
    'to': 'a',
    'No material of its element': 'No hay material de su elemento',
    'Failed': 'Falló',
    'At its highest: +{n}': 'Al máximo: +{n}',
    'A material of its element': 'Un material de su elemento',
    'any material': 'cualquier material',
    '{name}: +{n}% (tap to use one)': '{name}: +{n}% (toca para usar uno)',
    '{name}: +{n}%': '{name}: +{n}%',
    'Upgrade to +{n}': 'Mejorar a +{n}',
    'No blessings yet': 'Aún no hay bendiciones',
    'No equipment yet': 'Aún no hay equipo',
    'The forge': 'La forja',
    'Find materials to see recipes.': 'Encuentra materiales para ver recetas.',
    'Craft': 'Fabricar',

    // ---- the blacksmith (js/ui/smithy.js, js/data/smithy.js)
    'The smith: upgrades': 'El herrero: mejoras',
    'Grind stats again': 'Relanzar estadísticas',
    'The smith': 'El herrero',
    'You have no equipment yet.': 'Aún no tienes equipo.',
    '+{n}! Two at once!': '¡+{n}! ¡Dos de golpe!',
    'Not this time': 'Esta vez no',
    'a {element} material': 'un material de {element}',
    'a fire material': 'un material de fuego',
    'a water material': 'un material de agua',
    'a earth material': 'un material de tierra',
    'a air material': 'un material de aire',
    '{n}% it takes': '{n}% de éxito',
    'Strike!': '¡Golpea!',
    'was {n}%': 'antes {n}%',
    '{n} keep': '{n} protegen',
    '{name}: {n} used, and no stat falls (tap to use them)': '{name}: se usan {n} y ninguna estadística baja (toca para usarlos)',
    'Stat quality (0–100%)': 'Calidad de estadística (0–100%)',
    'No stat will fall.': 'Ninguna estadística bajará.',
    'Grind': 'Relanzar',
    '{n} of {n2}': '{n} de {n2}',
    'Your work': 'Tu trabajo',
    'Smelt another': 'Fundir otro',
    'You have no equipment free to smelt.': 'No tienes equipo libre para fundir.',
    'Fire it up': 'Encender',
    'Choose at least one equipment.': 'Elige al menos un equipo.',
    'Equipment to smelt': 'Equipo para fundir',
    'Smelt {n} pieces of equipment?': '¿Fundir {n} piezas de equipo?',
    'Smelt them': 'Fundirlas',
    'It is gone for good.': 'Desaparece para siempre.',
    // the furnace's games (js/ui/smeltgames.js)
    'Hold the heat': 'Mantén el calor',
    'Pour the mould': 'Llena el molde',
    'Skim the slag': 'Quita la escoria',
    'Hold the button': 'Mantén pulsado el botón',
    'Hold Space or the button': 'Mantén pulsado Espacio o el botón',
    'Pump': 'Soplar',
    '{hold} to pump: the heat rises while held and falls when let go. Keep its edge in the white band.': '{hold} para soplar: el calor sube mientras lo mantienes y baja al soltarlo. Mantén su borde en la franja blanca.',
    'Pour': 'Verter',
    '{hold} to tip the crucible; let go when the metal reaches the line. It runs a moment after.': '{hold} para inclinar el crisol; suelta cuando el metal llegue a la línea. Sigue cayendo un momento después.',
    'Slag': 'Escoria',
    'Click': 'Haz clic',
    'Tap the lumps of slag before they sink.': 'Toca los grumos de escoria antes de que se hundan.',
    'Click the lumps of slag before they sink.': 'Haz clic en los grumos de escoria antes de que se hundan.',

    // ---- the work window (js/ui/work.js: the Forge's, the River's, the smelter's; its 'Make' is js/lang/es/plaza.js's)
    'Most ({n})': 'Máx. ({n})',
};
