// Spanish: the River: the mill, the rod workshop, otters, the old fisher's hut, the campfire, the drying shed, the beaver dam, bottles and digging.
// Glossary: js/lang/es/core.js. Counts in a message as '{n} × {thing}' (as packs.js: no gender to agree).
export const FILES = ['js/ui/screens/river.js', 'js/ui/riverthings.js', 'js/ui/riverlife.js', 'js/ui/riverups.js', 'js/ui/basket.js',
    'js/ui/quest.js', 'js/data/river.js', 'js/data/river-spots.js', 'js/game/river.js', 'js/data/tuning/river.js'];
export const OPS = ['buildRod', 'buyOtterRod', 'otterWork', 'otterStop', 'otterBasket', 'riverBottle', 'riverDig', 'hutTake', 'hutGive', 'hutReroll',
    'damTap', 'dry', 'rackAdd', 'shedTake', 'cook', 'panAdd', 'cookTake'];
export const STRICT = true;

/** Texts the scanner finds that are code (class names, css), or stay as they are. */
export const KEEP = [
    'Your', 'An',               // (the first word of 'Your otter', 'An otter': the whole names are translated)
];

export default {
    // ---- the rod parts, the otters' looks (js/data/tuning/river.js). The parts' names are short: a card's name bar in the
    // workshop's grid holds some 13 letters on a phone (and the rod's, js/lang/es/fishing.js, some 16)
    'Ironwood Blank': 'Vara Férrea',
    'Silver Reel': 'Carrete Plata',
    'Silk Line': 'Sedal de Seda',
    'Leaping Lure': 'Señuelo Ágil',
    // (the Stormcaller Rod's parts and the Leviathan Rod's, 2027-01-01)
    'Storm Blank': 'Vara Tormenta',
    'Thunder Reel': 'Carrete Trueno',
    'Lightning Line': 'Sedal Rayo',
    'Abyss Blank': 'Vara Abismal',
    'Deep Reel': 'Carrete Hondo',
    'Kraken Line': 'Sedal Kraken',
    'Brown': 'Parda',
    'Sandy': 'Arenosa',
    'Dark': 'Oscura',
    'Spotted': 'Moteada',
    'Straw Hat': 'Sombrero de Paja',
    'Albino': 'Albina',
    'Fisher Cap': 'Gorra de Pescador',
    'River Spirit': 'Espíritu del Río',
    // an otter's name: its look and 'otter' (here, in the chest, on the map)
    'Brown otter': 'Nutria Parda',
    'Sandy otter': 'Nutria Arenosa',
    'Grey otter': 'Nutria Gris',
    'Dark otter': 'Nutria Oscura',
    'Spotted otter': 'Nutria Moteada',
    'Straw Hat otter': 'Nutria con Sombrero',
    'Albino otter': 'Nutria Albina',
    'Fisher Cap otter': 'Nutria con Gorra',
    'Golden otter': 'Nutria Dorada',
    'River Spirit otter': 'Nutria Espíritu del Río',
    'Your otter': 'Tu nutria',
    'An otter': 'Una nutria',
    "{player}'s otter": 'Nutria de {player}',

    // ---- what the moves say (js/game/ops.js)
    // (a message that lists things is written out for each length of list: a card's name in each hole, its count
    // before it; a list caught whole would be taken apart by other templates)
    'You have the {name}.': 'Ya tienes la {name}.',
    'Still missing: {a} (fishing spots give them).': 'Aún falta: {a} (la dan los sitios de pesca).',
    'Still missing: {a}, {b} (fishing spots give them).': 'Aún faltan: {a} y {b} (los dan los sitios de pesca).',
    'Still missing: {a}, {b}, {c} (fishing spots give them).': 'Aún faltan: {a}, {b} y {c} (los dan los sitios de pesca).',
    'Still missing: {a}, {b}, {c}, {d} (fishing spots give them).': 'Aún faltan: {a}, {b}, {c} y {d} (los dan los sitios de pesca).',
    // (a rod of the workshop made of the one before: every rod's name is 'Caña ...', so 'la')
    'You have a better rod than the {rod}.': 'Ya tienes una caña mejor que la {rod}.',
    'The {rod} is made of the {from}: build that first.': 'La {rod} se hace con la {from}: constrúyela primero.',
    'You need {n} {rarity} fish for that.': 'Necesitas {n} peces de rareza {rarity} para eso.',
    'The otters have that rod or a better one.': 'Las nutrias ya tienen esa caña o una mejor.',
    "Empty the otters' basket first.": 'Primero vacía la cesta de las nutrias.',
    'There is no such otter.': 'Esa nutria no existe.',
    'Buy the otters a rod at the mill first.': 'Primero compra una caña para las nutrias en el molino.',
    'No otter is at work.': 'Ninguna nutria está trabajando.',
    'The basket is empty.': 'La cesta está vacía.',
    'No bottle has drifted by yet.': 'Aún no ha pasado ninguna botella.',
    'You have no Treasure Map.': 'No tienes ningún Mapa del Tesoro.',
    'Nothing is buried here. The map marks another place.': 'Aquí no hay nada enterrado. El mapa marca otro lugar.',
    'The old fisher wants {n} {fish} and {n2} {fish2}.': 'El viejo pescador quiere {n} × {fish} y {n2} × {fish2}.',
    'The old fisher has that one already.': 'El viejo pescador ya tiene ese.',
    'That one is given from your bag: nothing to take on.': 'Ese se entrega desde tu bolsa: no hay nada que aceptar.',
    'You have taken that one on already.': 'Ya has aceptado ese.',
    'Catch {n} more {fish}.': 'Pesca {n} × {fish} más.',
    'Take that one on first, then catch them.': 'Acéptalo primero y luego péscalos.',
    'The beavers are busy. Come back a little later.': 'Los castores están ocupados. Vuelve un poco más tarde.',
    'That does not dry into anything.': 'Eso no se puede secar.',
    'The shed needs an upgrade for that.': 'El secadero necesita una mejora para eso.',
    'From 1 to {n} at one go.': 'De 1 a {n} de una vez.',
    'The shed is upgraded all the way.': 'El secadero está mejorado al máximo.',
    'The upgrade takes {n} {a}.': 'Para la mejora necesitas {n} × {a}.',
    'The upgrade takes {n} {a}, {n2} {b}.': 'Para la mejora necesitas {n} × {a} y {n2} × {b}.',
    'The upgrade takes {n} {a}, {n2} {b}, {n3} {c}.': 'Para la mejora necesitas {n} × {a}, {n2} × {b} y {n3} × {c}.',
    'The upgrade takes {n} {a}, {n2} {b}, {n3} {c}, {n4} {d}.': 'Para la mejora necesitas {n} × {a}, {n2} × {b}, {n3} × {c} y {n4} × {d}.',
    'Nothing is drying there.': 'Ahí no se está secando nada.',
    'There is no such dish.': 'Ese plato no existe.',
    'The campfire needs an upgrade for that.': 'La hoguera necesita una mejora para eso.',
    '{dish} needs {n} {rarity} River fish.': '{dish}: necesitas {n} peces del Río ({rarity}).',
    '{dish} needs {n} {rarity} River fish, {n2} {a}.': '{dish}: necesitas {n} peces del Río ({rarity}) y {n2} × {a}.',
    '{dish} needs {n} {rarity} River fish, {n2} {a}, {n3} {b}.': '{dish}: necesitas {n} peces del Río ({rarity}), {n2} × {a} y {n3} × {b}.',
    '{dish} needs {n} {rarity} River fish, {n2} {a}, {n3} {b}, {n4} {c}.': '{dish}: necesitas {n} peces del Río ({rarity}), {n2} × {a}, {n3} × {b} y {n4} × {c}.',
    // (a dish's fish, by its rarity's id: 'Grilled Dace needs 3 common River fish')
    'common': 'Común',
    'basic': 'Básica',
    'uncommon': 'Poco común',
    'rare': 'Rara',
    'superior': 'Superior',
    'epic': 'Épica',
    'The campfire is upgraded all the way.': 'La hoguera está mejorada al máximo.',
    'Nothing is cooking there.': 'Ahí no se está cocinando nada.',
    // the notes in the bottles (js/game/river.js NOTES)
    'If you find this, the trout are biting by the stones at dawn. — M.': 'Si encuentras esto: las truchas pican junto a las piedras al amanecer. — M.',
    'Dear finder: I lost my best lure up here. Keep what you find instead!': 'Querido descubridor: perdí mi mejor señuelo por aquí arriba. ¡Quédate con lo que encuentres!',
    'Day 12 on the river. The otters stole my lunch again.': 'Día 12 en el río. Las nutrias me robaron el almuerzo otra vez.',
    'The old fisher says the big ones leap where the water shines.': 'El viejo pescador dice que los grandes saltan donde brilla el agua.',
    'Hello from upstream! Pass it on.': '¡Hola desde río arriba! Pásalo.',
    'Whoever reads this: the beavers know more than they let on.': 'Quien lea esto: los castores saben más de lo que parece.',
    'Four pieces make the map. I only ever found three.': 'Cuatro trozos forman el mapa. Yo solo encontré tres.',
    'The mill wheel sings at night. Or maybe that was me.': 'La rueda del molino canta de noche. O quizá era yo.',

    // ---- the River's menus (js/ui/screens/river.js)
    // the otters' house
    'Full: the otter waits until it is emptied.': 'Llena: la nutria espera a que la vacíes.',
    'Next catch in {time}. Full in {time2}.': 'Próxima captura en {time}. Llena en {time2}.',
    'A catch every {time}': 'Una captura cada {time}',
    'Needs a rod': 'Necesita una caña',
    'Stop work': 'Parar',
    'Its catches go to you first': 'Primero recibes sus capturas',
    'Put to work': 'A trabajar',
    'Buy the otters a rod first': 'Primero compra una caña para las nutrias',
    "The basket's catches go to you first": 'Primero recibes las capturas de la cesta',
    // (the basket emptied: js/ui/screens/river.js puts the line together from these, its packs each '{n} {pack}')
    'The basket held 1 catch': 'La cesta tenía 1 captura',
    'The basket held {n} catches': 'La cesta tenía {n} capturas',
    'basket::{n} {pack}': '{n} × {pack}',
    'basket::{held} and {packs}': '{held} y {packs}',
    // (a clock in a line: '2h 05m', as it is; not taken for a name and its mutation)
    '{n}h {n2}m': '{n}h {n2}m',
    'You have no otters yet.': 'Aún no tienes nutrias.',
    'Try fishing on a fishing spot.': 'Prueba a pescar en un sitio de pesca.',
    'The basket': 'La cesta',
    'Basket: {n}/{n2}': 'Cesta: {n}/{n2}',
    'Claim on the basket, outside by the house.': 'Recógelas en la cesta, fuera junto a la casa.',
    'The otters fish with a {rod}.': 'Las nutrias pescan con una {rod}.',
    'The otters need a rod first.': 'Primero las nutrias necesitan una caña.',
    // the rod workshop
    'Rod part': 'Pieza de caña',
    'The rod bench': 'El banco de cañas',
    'Build': 'Construir',
    'rod::Built': 'Construida',
    'Any fish': 'Cualquier pez',
    'Lake or River': 'Lago o Río',
    // (the Build button's tooltip, when it is shut: why)
    'Made of the {rod}: build that first': 'Se hace con la {rod}: constrúyela primero',
    'Rod parts come from fishing spots': 'Las piezas de caña salen de los sitios de pesca',
    '{n} {rarity} fish needed': 'Se necesitan {n} peces de rareza {rarity}',
    'More {name} needed': 'Se necesita más {name}',
    // the old fisher's hut, his board (a paper's head: what it asks)
    'fisher::Bring': 'Trae',
    'fisher::Catch': 'Pesca',
    'Take on': 'Aceptar',
    'Player XP': 'XP de jugador',
    'Completed': 'Completado',
    'Accept': 'Aceptar',
    // the drying shed and the campfire
    'Take': 'Tomar',
    'Dry!': '¡Seco!',
    'Dry': 'Secar',
    'Ready!': '¡Listo!',
    'Any River fish': 'Cualquier pez del Río',
    'fish::Any {rarity}': 'Rareza {rarity}',

    // ---- on the River's map (js/ui/riverthings.js)
    'A fishing spot: cast here': 'Un sitio de pesca: lanza aquí',
    'A message in a bottle!': '¡Un mensaje en una botella!',
    'Four pieces: a map!': '¡Cuatro trozos: un mapa!',
    'Follow the red arrow': 'Sigue la flecha roja',
    'A bottle with a letter': 'Una botella con un mensaje',
    'OK': 'OK',
    'The Treasure Map marks this spot: dig!': 'El Mapa del Tesoro marca este sitio: ¡cava!',
    'A Buried Chest!': '¡Un Cofre Enterrado!',
    'The beavers are busy: {time}': 'Los castores están ocupados: {time}',
    'The beavers share:': 'Los castores comparten:',
    'Nothing yet': 'Nada aún',
    "The otters' basket: {n}": 'La cesta de las nutrias: {n}',

    // ---- the campfire's and the shed's upgrades (js/ui/riverups.js)
    'Upgraded all the way': 'Mejorado al máximo',
    'Upgrade ready': 'Mejora lista',
    '{n}/{n2} upgrades': '{n}/{n2} mejoras',
    'Unlocks': 'Desbloquea',
    'Costs': 'Cuesta',
    '{place} upgrade {n}/{n2}': '{place}: mejora {n}/{n2}',

    // ---- the basket of things picked in a shop (js/ui/basket.js; its 'Put back' lines are js/lang/es/plaza.js's)
    'Basket': 'Cesta',

    // ---- the old fisher's request, at the top left (js/ui/quest.js)
    "The old fisher's hut is at the River, in the woods.": 'La cabaña del viejo pescador está en el Río, en el bosque.',
    "The old fisher's request: show the way to his hut": 'El encargo del viejo pescador: muestra el camino a su cabaña',
    'Bring them to the hut': 'Llévalos a la cabaña',
    'Fish them at the River': 'Péscalos en el Río',
};
