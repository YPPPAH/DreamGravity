// Spanish: fishing at the Lake (and the fishing shared with the River): the pier, the shop, the log, levels, the leaderboard.
// Glossary: js/lang/es/core.js (caña, cebo, sitio de pesca, XP de pesca, nivel de pesca).
export const FILES = ['js/ui/screens/fishing.js', 'js/ui/waterfish.js', 'js/ui/autofish.js', 'js/ui/lakelife.js', 'js/ui/hints.js',
    'js/data/lake.js', 'js/game/fishing.js', 'js/data/tuning/fishing.js'];
export const OPS = ['waterCheck', 'fishCast', 'fishReel', 'fishAutoOn', 'fishAuto', 'buyRod', 'buyBait', 'setBait', 'payOwed', 'sellFish'];
export const STRICT = true;

/** Texts the scanner finds that are code (class names, css), or stay as they are. */
export const KEEP = [
    // (the Auto tag's running light: an svg drawn into it)
    '<svg class="fish-run" viewBox="0 0 32 13" aria-hidden="true"><rect x=".5" y=".5" width="31" height="12"/><rect class="is-head" x=".5" y=".5" width="31" height="12"/></svg>',
];

export default {
    // ---- rods and bait (js/data/tuning/fishing.js)
    'Wooden Rod': 'Caña de Madera',
    'Bamboo Rod': 'Caña de Bambú',
    'Carbon Rod': 'Caña de Carbono',
    'Golden Rod': 'Caña Dorada',
    'Leaping Salmon Rod': 'Caña del Salmón',
    'Stormcaller Rod': 'Caña de Tormenta',
    'Leviathan Rod': 'Caña Leviatán',
    'Worms': 'Lombrices',
    'Sweetcorn': 'Maíz Dulce',
    'Shrimp': 'Camarones',
    'Golden Lure': 'Señuelo Dorado',
    'Silver Minnow': 'Piscardo Plateado',
    'Golden Roe': 'Huevas Doradas',
    'Golden Roe x{n}': 'Huevas Doradas x{n}',
    'Fishing spot': 'Sitio de pesca',
    // (a fish in the log: how many, its heaviest; numbers only, so as it is, not taken apart as a name)
    'x{n} · {n2} kg': 'x{n} · {n2} kg',
    '{n} kg': '{n} kg',

    // ---- what the moves say (js/game/ops.js)
    'The Lake opens at level {n}.': 'El Lago abre en el nivel {n}.',
    'Wait a moment before casting again.': 'Espera un momento antes de volver a lanzar.',
    'Cast first.': 'Primero lanza.',
    'That is not a reel.': 'Eso no vale como recogida.',
    'Too quick: wait for a bite.': 'Muy rápido: espera a que piquen.',
    'Reel in the cast first.': 'Primero recoge el sedal.',
    'The rod is still waiting for a bite.': 'La caña aún espera a que piquen.',
    'There is no such rod.': 'Esa caña no existe.',
    "The {name} is not sold: it is built at the River's mill.": 'La {name} no se vende: se construye en el molino del Río.',
    'You have that rod or a better one.': 'Ya tienes esa caña o una mejor.',
    '{name}: fishing level {n} first.': '{name}: primero llega al nivel de pesca {n}.',
    'There is no such bait.': 'Ese cebo no existe.',
    'That is not a number of bait.': 'Esa no es una cantidad de cebo válida.',
    '{name} is sold from fishing level {n}.': '{name} se vende desde el nivel de pesca {n}.',
    'You have none of that bait.': 'No tienes ese cebo.',
    'You have no fish to sell.': 'No tienes peces para vender.',
    // the leaderboard asked of the server (server/play.js boardLook)
    'The leaderboard cannot be read now. Try again later.': 'Ahora no se puede leer el ranking. Inténtalo más tarde.',

    // ---- the rod fishing by itself (js/ui/autofish.js)
    'Your rod caught {thing}.': 'Tu caña pescó {thing}.',
    'Your rod caught a {name}.': 'Tu caña pescó: {name}.',
    'Your rod caught a pack.': 'Tu caña pescó un sobre.',
    'Your rod caught a catch.': 'Tu caña pescó algo.',
    'Your rod caught something.': 'Tu caña pescó algo.',
    'Fishing level {n}!': '¡Nivel de pesca {n}!',
    'a pack': 'un sobre',
    'something': 'algo',

    // ---- fishing on the pier and the bank (js/ui/waterfish.js)
    'Fishing XP': 'XP de pesca',
    'The rod fishes by itself, without bait': 'La caña pesca sola, sin cebo',
    'Night: rarer fish, and more of {list}': 'Noche: peces más raros y más de {list}',
    'Rare x{n}': 'Raros x{n}',
    // the small line under the hero (cut at ' · ' into lines of their own: each line, and the whole)
    'Tap the water to fish': 'Toca el agua para pescar',
    '{key} to start fishing': '{key} para empezar a pescar',
    'Tap the water to cast · tap yourself to stop': 'Toca el agua para lanzar · toca a tu personaje para parar',
    '{key} to cast · Esc to stop fishing': '{key} para lanzar · Esc para dejar de pescar',
    'Tap the water to cast': 'Toca el agua para lanzar',
    'tap yourself to stop': 'toca a tu personaje para parar',
    '{key} to cast': '{key} para lanzar',
    'Tap yourself to stop': 'Toca a tu personaje para parar',
    'Esc to stop fishing': 'Esc para dejar de pescar',
    // the bait under the hero
    'No bait': 'Sin cebo',
    '{name}: rare fish x{n}. Tap for another': '{name}: peces raros x{n}. Toca para cambiar',
    'No bait chosen ({place} sells some). Tap to choose': 'Sin cebo elegido (lo vende {place}). Toca para elegir',
    'No bait: {place} sells some.': 'No tienes cebo: lo vende {place}.',
    'the fishing shop by the pier': 'la tienda de pesca del muelle',
    'the mill': 'el molino',
    'XP x3': 'XP x3',
    'XP x1.5': 'XP x1.5',
    'A fishing spot: more XP here': 'Un sitio de pesca: aquí más XP',
    // the bite: its box over the water
    'A bite!': '¡Pica!',
    'Tap to reel in': 'Toca para recoger',
    '{key} or tap to reel in': '{key} o toca para recoger',
    'Or leave it: in {time} the rod goes on by itself': 'O déjalo: en {time} la caña sigue sola',
    'a minute': 'un minuto',
    // what came of it
    'It got away...': 'Se escapó...',
    'A {rarity} fisher otter!': '¡Una nutria pescadora {rarity}!',
    'An otter! (no room: it swam off)': '¡Una nutria! (no hay sitio: se fue nadando)',
    'a fisher otter': 'una nutria pescadora',
    'Caught: {name}, {n} fishing XP': 'Captura: {name}, {n} XP de pesca',
    '+{n} fishing XP': '+{n} XP de pesca',
    'What it weighed': 'Lo que pesó',
    'All {rarity} fish!': '¡Todos los peces de rareza {rarity}!',
    'All {rarity} River fish!': '¡Todos los peces del Río de rareza {rarity}!',
    'All the rod parts for the {rod}! Take them to the mill.': '¡Todas las piezas de la {rod}! Llévalas al molino.',
    'Give your otter a rod at the mill, and it will fish for you.': 'Dale una caña a tu nutria en el molino y pescará para ti.',

    // ---- the fishing shop (js/ui/screens/fishing.js)
    'Rods': 'Cañas',
    'Sell fish': 'Vender peces',
    'Sell': 'Vender',
    'Sell all': 'Vender todo',
    'From fishing spots': 'De sitios de pesca',
    'Rare x{n} · zone +{n2}%': 'Raros x{n} · zona +{n2}%',
    'Fishing spot x{n}': 'Sitio de pesca x{n}',
    'Auto {time}': 'Auto {time}',
    'Workshop': 'Taller',
    'Built at the mill': 'Se hace en el molino',
    'Made into the {rod}': 'Convertida en la {rod}',
    'Owned': 'Tuya',
    '{name} +{n}': '{name} +{n}',
    '{name}!': '¡{name}!',
    'No fish yet: cast from the bank.': 'Aún no hay peces: lanza desde la orilla.',
    'No fish yet: catch some at the end of the pier.': 'Aún no hay peces: pesca alguno al final del muelle.',
    // the fish log
    '{name} {n}/{n2}': '{name} {n}/{n2}',
    'Given: every one was caught': 'Entregado: los pescaste todos',
    'For catching every one': 'Por pescarlos todos',
    // the fishing level
    'You: Level {n}': 'Tú: nivel {n}',
    'All rewards': 'Todos los premios',
    'Rare fish': 'Peces raros',
    'Green zone': 'Zona verde',
    'Next': 'Siguiente',
    '{label}: Level {n}': '{label}: nivel {n}',
    'Rod': 'Caña',
    'Bigger fish': 'Peces más grandes',
    // the leaderboard
    'Best catch': 'Mejor captura',
    'Most fish': 'Más peces',
    'The heaviest fish caught today: a {name}': 'El pez más pesado de hoy: {name}',
    'The heaviest fish caught ever: a {name}': 'El pez más pesado de siempre: {name}',
    'Fishing XP in all': 'XP de pesca en total',
    'Fishing XP got today': 'XP de pesca de hoy',
    'You': 'Tú',
    'At midnight UTC the first of the day get the prize, and everyone starts again from 0': 'A medianoche UTC los primeros del día reciben el premio y todos empiezan de nuevo desde 0',
    'today · new in {time}': 'hoy · nuevo en {time}',
    'Guests are not on it': 'Los invitados no aparecen',
    'Add an email': 'Añade un correo',
    'Catch a fish to be on it': 'Pesca un pez para aparecer',
    'Catch a fish today to be on it': 'Pesca un pez hoy para aparecer',
    'Today': 'Hoy',
    'All time': 'Histórico',
    'The first three when the day changes (midnight UTC): this, by letter (rows even share a place). Fewer than {n} on the tab: a smaller pack':
        'Los tres primeros al cambiar el día (medianoche UTC): esto, por mensaje (los empates comparten puesto). Menos de {n} en la pestaña: un sobre más pequeño',
    'All time · no prizes': 'Histórico · sin premios',
    'The leaderboard cannot be read now.': 'Ahora no se puede leer el ranking.',
    'Loading...': 'Cargando...',
    'All time is not there yet.': 'El histórico aún no está.',
    'Nobody yet.': 'Nadie aún.',
    'Nobody yet today.': 'Nadie aún hoy.',
};
