// Spanish: the Casino, both floors, its games and its leaderboard. Glossary: js/lang/es/core.js.
// Here: bet apuesta (to bet: apostar), pot bote, dealer crupier, the house la casa, cup (of the shell game) cubilete,
// spin (of a wheel) giro, cash out cobrar, rack (of chips) bandeja, heads / tails cara / cruz. The words drawn on the
// tables and machines are pictures: they stay as they are.
export const FILES = ['js/ui/screens/casino.js', 'js/ui/screens/casinoup.js', 'js/ui/screens/casinoboard.js', 'js/data/casino.js',
    'js/data/casinoup.js', 'js/game/casino.js', 'js/data/tuning/casino.js'];
export const OPS = ['stake', 'casinoOpen', 'casinoPrize', 'casinoBuy', 'casinoDrink', 'casinoCash', 'casinoFlip', 'casinoSlots',
    'casinoShell', 'casinoWheel', 'casinoRoulette', 'casinoDeal', 'casinoHit', 'casinoStand', 'casinoHiLo',
    'casinoDice', 'casinoDuel', 'twentyOneEnd'];
export const STRICT = true;

/** Texts the scanner finds that are code: css transforms of the chips' and drinks' moves, an error only a test can
 *  meet (js/game/casino.js returnOf), a key of the duel's picker. */
export const KEEP = ['translateY(-300%)', 'translateY(-500%)', 'translateY({}%)', 'translateY(700%)', 'translateY(400%)',
    'translateY(500%)', 'translateY(-900%) scale(.8)', 'translateY(60%) scale(1.6)', 'translateY(-40%)', 'no such game: {}', 'lend:{}'];

export default {
    // ---- the rooms (js/data/casino.js, js/data/casinoup.js) and the games' names (js/game/casino.js GAME_NAMES)
    'Ground floor': 'Planta baja',
    'Leaderboard': 'Ranking',
    'Slots': 'Tragaperras',
    'Wheel': 'Rueda',
    // the bar's drinks (T.casino.bar); on the bar's plates, the drink's own word only
    'Ember Punch': 'Ponche de Ascua',
    'Tide Fizz': 'Soda de Marea',
    'Moss Mojito': 'Mojito de Musgo',
    'Cloud Cream': 'Crema de Nube',
    'drink::Punch': 'Ponche',
    'drink::Fizz': 'Soda',
    'drink::Mojito': 'Mojito',
    'drink::Cream': 'Crema',

    // ---- what the places say in the rooms (casinoInfo, casinoUpInfo)
    'Bet {n} to {n2}': 'Apuesta de {n} a {n2}',
    '{n} chips': '{n} fichas',
    'A free spin today': 'Un giro gratis hoy',
    'A spin: {n} chips': 'Un giro: {n} fichas',
    'Pot {n} on the table': 'Bote de {n} en la mesa',
    'Up to the tables': 'Arriba, a las mesas',
    'Down to the cashier': 'Abajo, a la caja',
    'Your hand is on the table': 'Tu mano está en la mesa',
    'Top players': 'Mejores jugadores',
    '{name} in hand': '{name} en mano',
    'Drinks for chips': 'Bebidas por fichas',

    // ---- a bet (js/ui/screens/casino.js): the rack of chips, the ring
    'Not enough chips: the cashier sells them.': 'No tienes fichas suficientes: la caja las vende.',
    'The most on one bet is {n} chips.': 'Lo máximo en una apuesta son {n} fichas.',
    'The least on a bet is {n} chips.': 'Lo mínimo en una apuesta son {n} fichas.',
    'Put chips on the bet: tap them on your rack.': 'Pon fichas en la apuesta: tócalas en tu bandeja.',
    'A click takes the bet back, a right click one chip': 'Un clic retira la apuesta; un clic derecho, una ficha',
    'Put a {n} chip on the bet': 'Poner una ficha de {n} en la apuesta',
    'Change the bet': 'Cambiar la apuesta',
    'Bet {n}': 'Apuesta {n}',
    '+{n} chips!': '¡+{n} fichas!',

    // ---- the cashier
    '{n} / {n2} cashed out today': '{n} / {n2} cobradas hoy',
    'Buy {n} chips for {n2} coins': 'Comprar {n} fichas por {n2} monedas',
    'ALL': 'TODO',
    '= {n} coins': '= {n} monedas',
    'Cash out {n} chips': 'Cobrar {n} fichas',
    'Cash out all chips': 'Cobrar todas las fichas',

    // ---- the slot machines (the words in the machine's light: capitals; a reel's pictures say what they are)
    'slot::fire': 'fuego',
    'slot::water': 'agua',
    'slot::earth': 'tierra',
    'slot::air': 'aire',
    'slot::star': 'estrella',
    'slot::pack': 'sobre',
    'slot::fish': 'pez',
    'PULL': 'TIRA',
    'Pull the lever': 'Tirar de la palanca',
    'Spin': 'Girar',
    'WIN {n}': 'GANAS {n}',
    'NO LUCK': 'SIN SUERTE',

    // ---- the Wheel of Fortune
    'SPIN THE WHEEL': 'GIRA LA RUEDA',
    'Spin for {n} chips: prizes times {n2}': 'Girar por {n} fichas: premios x{n2}',
    'Free spin': 'Giro gratis',
    'The free spin is for players with a confirmed email.': 'El giro gratis es para jugadores con el correo confirmado.',
    'Your free spin is used today. Come back tomorrow.': 'Ya usaste el giro gratis de hoy. Vuelve mañana.',
    '+{n} CHIPS!': '¡+{n} FICHAS!',
    '{pack}!': '¡{pack}!',
    '{n} x {pack}!': '¡{n} x {pack}!',
    'For players with a confirmed email': 'Para jugadores con el correo confirmado',
    'One free spin a day': 'Un giro gratis al día',
    'Used today': 'Usado hoy',

    // ---- the shell game
    'Cup {n}': 'Cubilete {n}',
    'Bet, then shuffle': 'Apuesta y mezcla',
    'Shuffle': 'Mezclar',
    'Watch the cups…': 'Mira los cubiletes…',
    'Where is the gem?': '¿Dónde está la gema?',
    'Not there.': 'No está ahí.',

    // ---- the coin flip
    'The coin': 'La moneda',
    'Call heads': 'Pedir cara',
    'Call tails': 'Pedir cruz',
    'Take the pot': 'Llevarse el bote',
    'Heads': 'Cara',
    'Tails': 'Cruz',
    '{side}. Lost {n}.': '{side}. Pierdes {n}.',
    '{side}! +{n} chips!': '¡{side}! ¡+{n} fichas!',
    '{side}! Pot {n}': '¡{side}! Bote {n}',
    'TAKE {n}': 'TOMA {n}',
    'Take the pot, or call again': 'Llévate el bote o vuelve a pedir',
    'Bet, then call a side': 'Apuesta y pide un lado',

    // ---- the leaderboard (js/ui/screens/casinoboard.js)
    'Biggest win': 'Mayor premio',
    'Net won': 'Ganancia neta',
    'Total bet': 'Total apostado',
    'Play a game today to be on it': 'Juega hoy una partida para salir',
    'Play a game to be on it': 'Juega una partida para salir',
    'The first three when the day changes (midnight UTC): this, by letter (rows even share a place). Fewer than {n} on the tab: a smaller pack, half the chips': 'Los tres primeros cuando cambia el día (medianoche UTC): esto, por mensaje (los empates comparten puesto). Con menos de {n} en la pestaña: un sobre menor y la mitad de fichas',
    'Leaders': 'Líderes',

    // ---- roulette (js/ui/screens/casinoup.js)
    'The roulette wheel': 'La ruleta',
    'The table: tap where to put a chip': 'La mesa: toca donde poner una ficha',
    'A click puts a chip down, a right click takes one off': 'Un clic pone una ficha; un clic derecho quita una',
    'Take the chips back': 'Recoger las fichas',
    'The most on one spin is {n} chips.': 'Lo máximo en un giro son {n} fichas.',
    'Chips can go on {n} places at most.': 'Las fichas caben en {n} casillas como máximo.',
    'Place bets': 'Hagan juego',
    'The least on a spin is {n} chips.': 'Lo mínimo en un giro son {n} fichas.',
    'Pick a chip on your rack, then tap the table to put it down.': 'Elige una ficha en tu bandeja y toca la mesa para ponerla.',
    'Spinning…': 'Girando…',

    // ---- Twenty-One
    'Deal': 'Repartir',
    'Hit: one more card': 'Pedir: una carta más',
    'Stand': 'Plantarse',
    'Hit or stand?': '¿Pides o te plantas?',
    'Bet, then deal': 'Apuesta y reparte',
    'Over 21!': '¡Más de 21!',
    '21 in two! +{n}': '¡21 con dos! +{n}',
    'Dealer bust! +{n}': '¡El crupier se pasa! +{n}',
    'You win! +{n}': '¡Ganas! +{n}',
    'A tie: bet back': 'Empate: recuperas la apuesta',
    'Dealer: {n} to {n2}': 'Crupier: {n} a {n2}',

    // ---- high or low
    'Turn a card up': 'Voltear una carta',
    'Higher': 'Mayor',
    'Lower': 'Menor',
    'pot {n}': 'bote {n}',
    'Pot {n}': 'Bote {n}',
    'Guess again, or take the pot': 'Adivina otra vez o llévate el bote',
    'Higher or lower?': '¿Mayor o menor?',
    'Bet, then turn a card up': 'Apuesta y voltea una carta',
    'The same: the pot is lost': 'Igual: pierdes el bote',
    '{rank}: the pot is lost': '{rank}: pierdes el bote',
    'Five right! +{n}': '¡Cinco aciertos! +{n}',
    'Right! Again, or take it': '¡Bien! Otra o llévatelo',

    // ---- the dice
    'Bet, then pick one': 'Apuesta y elige',
    'Bet on beating the dealer: pays 2.15 times': 'Apostar a ganar al crupier: paga 2.15 veces',
    'Bet on doubles: pays 5.5 times': 'Apostar a dobles: paga 5.5 veces',
    '{n} each: the house': '{n} cada uno: gana la casa',
    'No doubles': 'Sin dobles',

    // ---- the creature duel
    'Choose the creature to put down': 'Elige la criatura que pones',
    'Duel': 'Duelo',
    'House': 'Casa',
    '{name}: choose another creature': '{name}: elige otra criatura',
    '{name}, lent by the house: choose another creature': '{name}, prestada por la casa: elige otra criatura',
    'Tap yours to change': 'Tócala para cambiarla',
    "{name} (the house's)": '{name} (de la casa)',
    '{name}, lent by the house': '{name}, prestada por la casa',
    'The page before': 'Página anterior',
    'The next page': 'Página siguiente',
    'None of yours: the house lends one': 'No tienes ninguna: la casa te presta una',
    'The dealer draws…': 'El crupier saca…',
    '{element} beats {element2}!': '¡{element} vence a {element2}!',
    '{element} beats {element2}': '{element} vence a {element2}',
    'Same element: dice!': 'Mismo elemento: ¡dados!',
    'Even: dice!': 'Empate: ¡dados!',

    // ---- the bar
    '{name} in hand: {n} min': '{name} en mano: {n} min',
    'In hand for 10 minutes': 'En mano durante 10 minutos',
    '{name}, {n} chips': '{name}, {n} fichas',

    // ---- the rules (js/game/ops.js stake, casinoOpen, casinoBuy ... casinoDuel; js/game/casino.js)
    'The casino only plays with the server.': 'El casino solo juega con el servidor.',
    'A bet is {n} to {n2} chips.': 'Una apuesta es de {n} a {n2} fichas.',
    'You do not have that many chips.': 'No tienes tantas fichas.',
    'The casino opens at level {n}.': 'El casino abre en el nivel {n}.',
    'That is not a number of chips.': 'Eso no es un número de fichas.',
    'The bar does not serve that.': 'El bar no sirve eso.',
    '{name} costs {n} chips.': '{name} cuesta {n} fichas.',
    'You have cashed out all the chips you can today: more tomorrow.': 'Hoy ya cobraste todas las fichas que podías: más mañana.',
    'You can cash out {n} more chips today.': 'Hoy puedes cobrar {n} fichas más.',
    'There is nothing on the table.': 'No hay nada en la mesa.',
    'Call heads or tails.': 'Pide cara o cruz.',
    'There is nothing on the table to flip again.': 'No hay nada en la mesa para lanzar otra vez.',
    'Take the pot on the table, or flip it again.': 'Llévate el bote de la mesa o lánzalo otra vez.',
    'Pick one of the three cups.': 'Elige uno de los tres cubiletes.',
    'A spin is bet {list} times over.': 'Un giro se apuesta {list} veces.',
    'The free spin is for players who have confirmed their email.': 'El giro gratis es para jugadores que confirmaron su correo.',
    'A spin costs {n} chips.': 'Un giro cuesta {n} fichas.',
    'Put chips on 1 to {n} places on the table.': 'Pon fichas en 1 a {n} casillas de la mesa.',
    'There is no such bet on the table.': 'Esa apuesta no existe en la mesa.',
    'A bet is a whole number of chips.': 'Una apuesta es un número entero de fichas.',
    'Finish the hand on the table first.': 'Termina primero la mano de la mesa.',
    'There is no hand on the table.': 'No hay ninguna mano en la mesa.',
    'There is nothing to take yet.': 'Aún no hay nada que llevarse.',
    'Guess the next card, or take the pot.': 'Adivina la siguiente carta o llévate el bote.',
    'Turn a card up first.': 'Primero voltea una carta.',
    'Guess higher or lower.': 'Di mayor o menor.',
    'Nothing is higher.': 'No hay nada mayor.',
    'Nothing is lower.': 'No hay nada menor.',
    'Bet on beating the dealer, or on doubles.': 'Apuesta a ganar al crupier, o a dobles.',
    'The house lends a creature of fire, water, earth or air.': 'La casa presta una criatura de fuego, agua, tierra o aire.',
    'Put down one of your creatures.': 'Pon una de tus criaturas.',
};
