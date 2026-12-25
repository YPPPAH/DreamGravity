// Spanish: the Forest: wild creatures, its fights, the camp, the boss, the weekly Giant and its Hollow.
// Glossary: js/lang/es/core.js (jefe, combate, Gigante, golpe: a swing at it).
export const FILES = ['js/ui/hollow.js', 'js/data/hollow.js', 'js/ui/forest.js', 'js/data/forest-scene.js', 'js/game/forest.js', 'js/data/tuning/forest.js',
    'js/ui/screens/camp.js', 'js/ui/bossnote.js', 'js/ui/giant.js', 'js/game/giant.js', 'js/data/tuning/giant.js'];
export const OPS = ['giantBuild', 'giantCan', 'giantHit', 'giantPrize', 'forestBuddy', 'forestFight', 'forestGrass', 'forestClaim'];
export const STRICT = true;

/** Texts the scanner finds that are code (class names, css), or stay as they are. */
export const KEEP = [
    'boss:{}', 'find:{}', 'giant:{}',          // (the keys of the bell's notices)
];

export default {
    // ---- the Giant (js/game/giant.js)
    'Moss Giant': 'Gigante de Musgo',
    'Rockfall': 'Derrumbe',
    'Pick what to give.': 'Elige qué dar.',
    'The catapult does not take that.': 'La catapulta no acepta eso.',
    'That is not a number to give.': 'Esa no es una cantidad válida.',

    // ---- what the moves say (js/game/ops.js; the server's own, server/play.js)
    "Giant's Hollow opens at level {n}.": 'La Hondonada del Gigante abre en el nivel {n}.',
    'The Giant stands in the Forest: it opens at level {n}.': 'El Gigante está en el Bosque: abre en el nivel {n}.',
    'No swings left today. Come back tomorrow.': 'No te quedan golpes hoy. Vuelve mañana.',
    "Last week's Giant is still being counted. Try again in a moment.": 'El Gigante de la semana pasada aún se está contando. Inténtalo de nuevo en un momento.',
    'Only the server can swing at the Giant.': 'Solo el servidor puede golpear al Gigante.',
    'Add an email in Settings to fight the Giant.': 'Añade un correo en Ajustes para luchar contra el Gigante.',
    'The Giant is down this week. A new one comes on Monday.': 'El Gigante ya cayó esta semana. El lunes llega uno nuevo.',
    'The Giant cannot be reached now. Try again later.': 'Ahora no se puede llegar al Gigante. Inténtalo más tarde.',
    'The Giant cannot be seen now. Try again later.': 'Ahora no se puede ver al Gigante. Inténtalo más tarde.',
    'You have {n} {name}.': 'Solo tienes {n} × {name}.',
    'The catapult has all it needs of that.': 'La catapulta ya tiene todo lo que necesita de eso.',
    'The catapult cannot be reached now. Try again.': 'Ahora no se puede llegar a la catapulta. Inténtalo de nuevo.',
    'There is no such Giant.': 'Ese Gigante no existe.',
    'The Forest opens at level {n}.': 'El Bosque abre en el nivel {n}.',
    'No creature stands there now: they hide in the tall grass.': 'Ahora no hay ninguna criatura ahí: se esconden en la hierba alta.',
    'There is no such creature.': 'Esa criatura no existe.',
    'Bring a creature to the Forest first.': 'Primero trae una criatura al Bosque.',
    'That creature is not there any more.': 'Esa criatura ya no está ahí.',
    'Someone else got to it first.': 'Otro jugador llegó antes.',
    'Nothing lives in the grass.': 'En la hierba no vive nada.',
    'There is no such grass.': 'Esa hierba no existe.',
    'Nothing stirs in the grass yet.': 'Aún no se mueve nada en la hierba.',
    'There is no such boss fight.': 'Ese combate contra el jefe no existe.',
    'You already took what that fight gave.': 'Ya recogiste lo que dio ese combate.',
    'That fight was lost.': 'Ese combate se perdió.',
    'You were not in that fight.': 'No estabas en ese combate.',
    // joining the boss fight (the server's: server/play.js forestJoin)
    'The boss is not here.': 'El jefe no está aquí.',
    'The boss was beaten already.': 'El jefe ya fue vencido.',
    'The fight is starting without you. Try the next one.': 'El combate empieza sin ti. Prueba en el siguiente.',

    // ---- the Forest on the map (js/ui/forest.js)
    'Frost Elder': 'Gran Escarcha',
    '{name} Lv {n}': '{name} Nv {n}',
    'The boss is still standing.': 'El jefe sigue en pie.',
    'The boss was beaten: what it gave is yours.': 'El jefe fue vencido: lo que dio es tuyo.',
    'Bring a creature: pick one at the Camp.': 'Trae una criatura: elige una en el Campamento.',
    'Waiting for more players.': 'Esperando a más jugadores.',
    'The fight starts soon.': 'El combate empieza pronto.',
    '{name} escaped!': '¡{name} escapó!',
    '{name} beaten!': '¡Venciste a {name}!',
    'Packs x{n}': 'Sobres x{n}',
    'Night: creatures of the night in the tall grass, packs x{n}': 'Noche: criaturas nocturnas en la hierba alta, sobres x{n}',
    'Night: creatures of the night in the tall grass, packs x{n}; 1 moonleaf glowing somewhere': 'Noche: criaturas nocturnas en la hierba alta, sobres x{n}; 1 Hoja Lunar brilla por ahí',
    'Night: creatures of the night in the tall grass, packs x{n}; {n2} moonleaf glowing somewhere': 'Noche: criaturas nocturnas en la hierba alta, sobres x{n}; {n2} Hojas Lunares brillan por ahí',
    'Boss in': 'Jefe en',
    'To the River': 'Al Río',
    // (the camp, js/ui/screens/camp.js: its 'With you' is js/lang/es/plaza.js's)

    // ---- the boss's and the treasures' notices (js/ui/bossnote.js)
    'Forest boss!': '¡Jefe del Bosque!',
    '{name} · Lv {n}': '{name} · Nv {n}',
    'Hide this notice': 'Ocultar este aviso',
    'Treasure!': '¡Tesoro!',
    'fished up': 'pescó',
    'found': 'encontró',
    '{player} fished up {card} #{n}': '{player} pescó {card} #{n}',
    '{player} found {card} #{n}': '{player} encontró {card} #{n}',

    // ---- the Giant on the map (js/ui/giant.js)
    '{n}/{n2} swings': '{n}/{n2} golpes',
    'Giant felled': 'Gigante derribado',
    'next in {time}': 'el próximo en {time}',
    '{n}d {n2}h': '{n}d {n2}h',              // (days and hours, as they are: not a name and its mutation)
    '1 swing today · {n}% left': '1 golpe hoy · queda {n}%',
    '{n} swings today · {n2}% left': '{n} golpes hoy · queda {n2}%',
    'The Giant is down. A new one comes on Monday.': 'El Gigante cayó. El lunes llega uno nuevo.',
    'giant::With {player}': 'Con {player}',
    'Giant felled!': '¡Gigante derribado!',
    'Your share of its loot is in the mailbox.': 'Tu parte del botín está en el buzón.',
    'The Giant was felled': 'El Gigante fue derribado',
    'The Giant: {n}% left': 'El Gigante: queda {n}%',

    // ---- the catapult in Giant's Hollow (js/ui/hollow.js)
    'Built: a boulder with every swing': 'Construida: un peñasco con cada golpe',
    '{n}% built': '{n}% construida',
    'The catapult is built! Every swing this week throws a boulder.': '¡La catapulta está construida! Cada golpe de esta semana lanza un peñasco.',
    'You have {n}': 'Tienes {n}',
    'Give': 'Dar',
    'Built': 'Construida',
    'Built: every swing at this week’s Giant throws a boulder': 'Construida: cada golpe al Gigante de esta semana lanza un peñasco',
    'every swing': 'cada golpe',
    'Builders': 'Constructores',
    'Someone': 'Alguien',
    'Nobody yet': 'Nadie aún',
};
