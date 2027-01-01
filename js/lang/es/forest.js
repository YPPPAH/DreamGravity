// Spanish: the Forest: wild creatures, its fights, the camp, the boss, the weekly Giant and its Hollow.
// Glossary: js/lang/es/core.js (jefe, combate, Gigante, golpe: a swing at it).
export const FILES = ['js/ui/hollow.js', 'js/data/hollow.js', 'js/ui/forest.js', 'js/data/forest-scene.js', 'js/game/forest.js', 'js/data/tuning/forest.js',
    'js/ui/screens/camp.js', 'js/ui/bossnote.js', 'js/ui/giant.js', 'js/game/giant.js', 'js/data/tuning/giant.js',
    'js/game/giantrelics.js', 'js/data/tuning/giantrelics.js'];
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
    'The Giant opens at level {n}.': 'El Gigante abre en el nivel {n}.',
    'No swings left today. Come back tomorrow.': 'No te quedan golpes hoy. Vuelve mañana.',
    'The last Giant is still being counted. Try again in a moment.': 'El último Gigante aún se está contando. Inténtalo de nuevo en un momento.',
    'Only the server can swing at the Giant.': 'Solo el servidor puede golpear al Gigante.',
    'Add an email in Settings to fight the Giant.': 'Añade un correo en Ajustes para luchar contra el Gigante.',
    'The Giant is down. A new one comes a day after it falls.': 'El Gigante cayó. Llega uno nuevo un día después de caer.',
    'The Giant is down. Build the catapult when the next one comes.': 'El Gigante cayó. Construye la catapulta cuando llegue el próximo.',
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
    'Relic!': '¡Reliquia!',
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
    'The Giant is down. A new one comes in {time}.': 'El Gigante cayó. Llega uno nuevo en {time}.',
    'giant::With {player}': 'Con {player}',
    'Giant felled!': '¡Gigante derribado!',
    'Your share of its loot is in the mailbox.': 'Tu parte del botín está en el buzón.',
    'The Giant was felled': 'El Gigante fue derribado',
    'The Giant: {n}% left': 'El Gigante: queda {n}%',

    // ---- the catapult in Giant's Hollow (js/ui/hollow.js)
    'Built: a boulder with every swing': 'Construida: un peñasco con cada golpe',
    '{n}% built': '{n}% construida',
    'The catapult is built! Every swing at this Giant throws a boulder.': '¡La catapulta está construida! Cada golpe a este Gigante lanza un peñasco.',
    'You have {n}': 'Tienes {n}',
    'Give': 'Dar',
    'Built': 'Construida',
    'Built: every swing at this Giant throws a boulder that takes {n}% of its health': 'Construida: cada golpe a este Gigante lanza un peñasco que le quita el {n}% de su salud',
    'The Giant is down. The next one gets a catapult of its own: build it when it comes.': 'El Gigante cayó. El próximo tendrá su propia catapulta: constrúyela cuando llegue.',
    'every swing': 'cada golpe',
    'Builders': 'Constructores',
    'Someone': 'Alguien',
    'Nobody yet': 'Nadie aún',

    // ---- the Giant's relics (js/game/giantrelics.js): their names (js/data/cards.js), what each gives while held (the
    // card's line, js/ui/card.js: short, it fits a tile; its page, js/ui/screens/cards.js), the Library's part, the letter's
    // claim (js/ui/screens/mail.js). K.O.: a creature knocked out (js/lang/es/battle.js 'fainted::Down').
    "Giant's Tooth": 'Diente del Gigante',
    'Moss Heart': 'Corazón de Musgo',
    'Earthshaker Club': 'Garrote Sacudetierra',
    'Bramble Beard': 'Barba de Zarzas',
    'War Horn': 'Cuerno de Guerra',
    'Quake Drum': 'Tambor del Temblor',
    "Giant's Fist": 'Puño del Gigante',
    "Giant's Crown": 'Corona del Gigante',
    'Giantslayer: +{n}% damage to bigger foes': 'Matagigantes: +{n}% de daño a enemigos mayores',
    'Endure: survives a knockout once a fight': 'Aguante: resiste un K.O. por combate',
    'Aftershock: knockouts hit all foes {n}%': 'Réplica: cada K.O. golpea a todos un {n}%',
    'Thorns: hits back for {n}% damage': 'Espinas: devuelve un {n}% de daño',
    'Battle cry: +{n}% damage for {n2} turns': 'Grito de guerra: +{n}% de daño {n2} turnos',
    'Quake: a foe skips its first turn': 'Temblor: un enemigo pierde su primer turno',
    '+{n} Giant swing a day': '+{n} golpe al Gigante al día',
    'x{n} Giant coins and Stardust': 'x{n} monedas y Polvo estelar del Gigante',
    'your creatures deal {n}% more damage to a foe with more health than they have (Giantslayer)': 'tus criaturas hacen un {n}% más de daño a un enemigo con más vida que ellas (Matagigantes)',
    'once a fight, the first of your creatures to be knocked out lives through that blow, with 1 health left (Endure)': 'una vez por combate, la primera de tus criaturas que caería K.O. resiste ese golpe y se queda con 1 de vida (Aguante)',
    'when one of your creatures knocks out a foe, rocks fall on every other foe, {n}% of its damage each, and a foe they knock out brings down more (Aftershock)': 'cuando una de tus criaturas deja K.O. a un enemigo, caen rocas sobre todos los demás, un {n}% de su daño a cada uno, y un enemigo que dejen K.O. hace caer más (Réplica)',
    'whoever hits one of your creatures takes {n}% of its damage back (Thorns)': 'quien golpee a una de tus criaturas recibe un {n}% del daño de esa criatura (Espinas)',
    'as every fight starts, your whole squad deals {n}% more damage for {n2} turns (Battle cry)': 'al empezar cada combate, todo tu grupo hace un {n}% más de daño durante {n2} turnos (Grito de guerra)',
    'as every fight starts, one foe at random skips its first turn (Quake)': 'al empezar cada combate, un enemigo al azar pierde su primer turno (Temblor)',
    'one more swing at the Giant every day': 'un golpe más al Gigante cada día',
    "the Giant's letter pays {n}% more coins and Stardust, and a gold crown floats over your head on every map, for everybody to see": 'el mensaje del Gigante paga un {n}% más de monedas y Polvo estelar, y una corona de oro flota sobre tu cabeza en todos los mapas, a la vista de todos',
    'A relic the Giant dropped as it fell.': 'Una reliquia que el Gigante soltó al caer.',
    'Giant\u2019s relics': 'Reliquias del Gigante',
    'Felled: a relic for the top hitter': 'Derribado: una reliquia para quien más daño hizo',
    'For the others, from': 'Para los demás, desde',
    'of its health': 'de su vida',
    // (one that changed hands rests before it can again: "Intercambiada: puede volver a intercambiarse tras 7 días")
    'Traded: it can be traded again after': 'Intercambiada: puede volver a intercambiarse tras',
    '{name} #{n}: it is in the chest.': '{name} #{n}: está en el cofre.',
};
