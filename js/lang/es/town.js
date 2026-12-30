// Spanish: the town project on the Plaza's lot (and its marks), the buildings it leaves, the town hall (its board of
// projects, its bingo), the news of a building built.
// Glossary: js/lang/es/core.js. A town project is an "obra del pueblo", the week's order a "pedido", a mark a "marca" (de
// bronce, de plata, de oro), the plaque of the top givers a "placa"; the bingo card is a "cartón" (a game card is a carta), a
// square a "casilla", a line a "línea" (fila, columna, diagonal).
export const FILES = ['js/ui/town.js', 'js/game/town.js', 'js/data/tuning/town.js', 'js/ui/townbuilt.js', 'js/game/townbuilt.js', 'js/data/townbuilt.js',
    'js/ui/bingo.js', 'js/game/bingo.js', 'js/data/tuning/bingo.js', 'js/data/townhall.js', 'js/ui/townnews.js'];
export const OPS = ['townGive', 'townMarks'];
export const STRICT = true;

/** Texts the scanner finds that are not words on screen. */
export const KEEP = ['BINGO',        // (js/ui/bingo.js: the card's head, one letter in each box)
    'built:{}',                        // (the key of the bell's notice of a building built: js/ui/townnews.js)
    'built:townhall', 'built:clocktower', 'built:garden'];     // (js/data/townhall.js: the pictures shown once each stands)

export default {
    // (before its level: js/game/ops.js townGive)
    'Town projects open at level {n}.': 'Las obras del pueblo abren en el nivel {n}.',
    // ---- the town project (js/ui/town.js; js/data/tuning/town.js: its marks and projects)
    'Bronze': 'Bronce',
    'Silver': 'Plata',
    'Gold': 'Oro',
    'Clock tower': 'Torre del reloj',
    'Flower garden': 'Jardín de flores',
    'Each pays {n} coins and counts {n2} for the plaque': 'Cada pieza paga {n} monedas y cuenta {n2} para la placa',
    // (' each' is the Market's: ' c/u')
    '{mark}: {n}% of the order. Pays everybody who gave {n2} points to this building, by letter.': '{mark}: {n}% del pedido. Paga a todos los que dieron {n2} puntos a esta obra, por mensaje.',
    'Give {n} points to this building (a junk piece 1, an uncommon 5, a rare 10) to share every mark': 'Da {n} puntos a esta obra (una pieza gastada 1, una poco común 5, una rara 10) para cobrar cada marca',
    // (every building built: the lot rests, js/ui/town.js; its plate over the map says 'All built')
    'Every building in town is built. New ones are coming.': 'Todos los edificios del pueblo están construidos. Llegarán otros nuevos.',
    'All built': 'Todo construido',
    // (the board in the town hall, js/ui/town.js: a place on it with no project posted, while others are)
    'Nothing posted': 'Nada colgado',
    'More buildings are coming.': 'Llegarán más edificios.',
    // ---- a building built (js/ui/townnews.js): the gold banner, and its notice under the bell
    'Built!': '¡Construido!',
    'In the Plaza': 'En la Plaza',
    '{}, in the Plaza': '{}, en la Plaza',
    'Top givers': 'Mayores donantes',
    'Cannot be read now.': 'No se puede leer ahora.',
    // a mark reached by the player's own gift (the toast)
    'Bronze mark reached!': '¡Marca de bronce alcanzada!',
    'Silver mark reached!': '¡Marca de plata alcanzada!',
    'Gold mark reached!': '¡Marca de oro alcanzada!',
    '{mark} mark reached!': '¡Marca de {mark} alcanzada!',
    // the rules' and the server's (js/game/town.js givesOf; js/game/ops.js townGive; server/play.js). 'Pick what to give.',
    // 'That is not a number to give.', 'You have {n} {name}.' and '{n}% built' are the forest area's: the catapult says them too
    'The town does not need that now.': 'El pueblo no necesita eso ahora.',
    'Your last town project is still being counted. Try again in a moment.': 'Aún se está contando tu última obra del pueblo. Inténtalo en un momento.',
    'The town has all it needs of that.': 'El pueblo ya tiene todo lo que necesita de eso.',
    'The town board cannot be reached now. Try again.': 'Ahora no se puede llegar al tablón del pueblo. Inténtalo de nuevo.',
    'The town board cannot be read now. Try again later.': 'Ahora no se puede leer el tablón del pueblo. Inténtalo más tarde.',

    // ---- the town hall's bingo (js/ui/bingo.js, js/game/bingo.js; its tasks: js/data/tuning/bingo.js)
    'Bingo': 'Bingo',
    'Bingo: {n}/{n2}': 'Bingo: {n}/{n2}',
    'The town hall is not built yet.': 'El ayuntamiento aún no está construido.',
    'Bingo square done: {task}!': '¡Casilla de bingo hecha: {task}!',
    'Bingo! {line}: {prize}': '¡Bingo! {line}: {prize}',
    // (what the whole card pays, said whole: the mine's lists ('{n} {a}, {n2} {b}': '5 Copper Ore, 1 Coal') caught it and
    // read '+2,500 × monedas' till 0.48.17: round 4's bug hunt, G3)
    '+{n} coins, {pack}, +{n2} Stardust': '+{n} monedas, {pack}, +{n2} Polvo estelar',
    '+{n} coins, +{n2} Stardust': '+{n} monedas, +{n2} Polvo estelar',
    'a letter in your mailbox': 'un mensaje en tu buzón',
    'The whole card': 'El cartón entero',
    'Row {n}': 'Fila {n}',
    'Column {n}': 'Columna {n}',
    'A diagonal': 'Una diagonal',
    '{task}: {n} of {n2}': '{task}: {n} de {n2}',
    '{task}: {n} of {n2}, first {player}': '{task}: {n} de {n2}, primero: {player}',
    // (the square tapped, under the card: its task, then these)
    '· {n}/{n2} this week': '· {n}/{n2} esta semana',
    '· first: {player}': '· primero: {player}',
    '· first: {player} and {n} more': '· primero: {player} y {n} más',
    'Each line of four pays everybody who did a square this week': 'Cada línea de cuatro paga a todos los que hicieron una casilla esta semana',
    'The whole card pays this on top': 'El cartón entero paga esto además',
    'Do one square this week to share every line': 'Haz una casilla esta semana para cobrar cada línea',
    '{n} squares': '{n} casillas',
    '1 square': '1 casilla',
    '{n} paid': '{n} cobradas',
    '1 paid': '1 cobrada',
    'The bingo card cannot be read now. Try again later.': 'Ahora no se puede leer el cartón de bingo. Inténtalo más tarde.',
    // the tasks
    'Catch fish': 'Pesca peces',
    'Win Forest fights': 'Gana combates en el Bosque',
    'Open packs': 'Abre sobres',
    'Shake trees, bushes and stones': 'Sacude árboles, arbustos y piedras',
    'Fight in the Cave': 'Combate en la Cueva',
    'Give points to the town project': 'Da puntos a la obra del pueblo',
    'Upgrade cards': 'Mejora cartas',
    'Craft at the Forge': 'Fabrica en la Forja',
    'Turn creatures into Stardust': 'Convierte criaturas en polvo estelar',
    'Send expeditions': 'Envía expediciones',
    'Find a card new to your Index': 'Encuentra una carta nueva para tu Índice',
    'Crack geodes': 'Abre geodas',
    'Bet chips at the casino': 'Apuesta fichas en el casino',
    'Clear stages of the Deep': 'Supera etapas del Abismo',
    'Open bottles at the River': 'Abre botellas en el Río',
    'Dig up a treasure map': 'Desentierra un mapa del tesoro',
    'Dry wood in the shed': 'Seca madera en el secadero',
    'Tap the beaver dam': 'Toca el dique de los castores',
    'Trade with a merchant': 'Comercia con un mercader',
    'Give to the Museum': 'Dona al Museo',
};
