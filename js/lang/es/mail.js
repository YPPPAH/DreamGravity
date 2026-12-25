// Spanish: the mailbox and its letters, and the "What is new" window (its entries are the news area's: js/lang/es/news.js).
// Glossary: js/lang/es/core.js. A letter is a "mensaje"; Sender, Subject, Reward: Remitente, Asunto, Premio.
export const FILES = ['js/ui/screens/mail.js', 'js/ui/screens/changelog.js'];
export const OPS = ['readLetters', 'dropClaimed', 'dropLetters', 'claimLetter'];
export const STRICT = true;

/** Texts the scanner finds that are code. */
export const KEEP = ['UTC'];          // (a time zone: toLocaleDateString's timeZone)

export default {
    // ---- a letter's lines (js/ui/screens/mail.js letterBody)
    'Sender': 'Remitente',
    'Subject': 'Asunto',
    'mail::none': 'ninguno',          // (Premio: ninguno; 'none' alone is core's, feminine)
    'mail::Trade': 'Intercambios',    // (the trades' letters: their sender and filter; 'Trade' alone is the button, Intercambiar)
    // who sends them, and what about
    '{name} event': 'Evento de {name}',
    'The event': 'El evento',
    'event currency': 'moneda del evento',
    'The event is over: {n} {currency} became coins': 'El evento terminó: {n} {currency} se volvieron monedas',
    'The event is over: 1 snowflakes became coins': 'El evento terminó: 1 copo de nieve se volvió monedas',
    'Your party beat the {name}': 'Tu grupo venció a {name}',
    'Your party beat the boss': 'Tu grupo venció al jefe',
    '{n} flakes': '{n} copos',
    '{n} x {name}': '{n} x {name}',
    // a leaderboard's prize: the place, the tab, the day
    '#{n} on {board}': '#{n} en {board}',
    '#{n} on {board} ({day})': '#{n} en {board} ({day})',
    '#{n} on Fishing level': '#{n} en Nivel de pesca',              // (else core's '{name} level' wins: 'Nivel de #3 en Pesca')
    '#{n} on Fishing level ({day})': '#{n} en Nivel de pesca ({day})',
    // (the casino's tabs and '{n} chips' are the casino area's, 'Events' the Library's, '+1 heart' the Market's)
    '#{n} of the week of {day}': '#{n} de la semana del {day}',
    'Felled! Your share: {n}%': '¡Derribado! Tu parte: {n}%',
    'First to give {list}: your name is in the Hall of Firsts': 'Primero en donar {list}: tu nombre está en el Salón de los Primeros',
    'First to give {list} and {n} more: your name is in the Hall of Firsts': 'Primero en donar {list} y {n} más: tu nombre está en el Salón de los Primeros',
    // the town project's marks (js/data/tuning/town.js: Bronze, Silver, Gold)
    'The town': 'El pueblo',
    'Bronze mark': 'Marca de bronce',
    'Silver mark': 'Marca de plata',
    'Gold mark': 'Marca de oro',
    'A mark': 'Una marca',
    'Bronze mark for the {project}': 'Marca de bronce: {project}',
    'Silver mark for the {project}': 'Marca de plata: {project}',
    'Gold mark for the {project}': 'Marca de oro: {project}',
    'A mark for the {project}': 'Una marca: {project}',
    // the helper lent to friends: what it won, and for whom (their names as they wrote them)
    '{name} won {n} fights': '{name} ganó {n} combates',
    '{name} won {n} fight': '{name} ganó {n} combate',
    '{name} won {n} fights for {player}': '{name} ganó {n} combates para {player}',
    '{name} won {n} fight for {player}': '{name} ganó {n} combate para {player}',
    'The town hall': 'El ayuntamiento',
    'Bingo! {line}': '¡Bingo! {line}',
    // what the Market kept while the player was away
    'a card': 'una carta',
    'You won the auction for {card}: it is in your cards': 'Ganaste la subasta de {card}: ya está en tus cartas',
    '{card} did not sell: it is back in your cards': '{card} no se vendió: volvió a tus cartas',
    'Outbid on {card}: your bid came back': 'Te superaron en la puja por {card}: tu puja volvió',
    // (said of the player, not of the thing: a material's or a fish's name may be either gender)
    '{card} sold at the Bazaar': 'Vendiste {card} en el Bazar',
    '{n} {card} sold at the Bazaar': 'Vendiste {card} x{n} en el Bazar',          // (a count as the game writes it: Guijarro x3)
    '{card} bought by your buy order: in your cards': 'Tu orden de compra compró {card}: en tus cartas',
    '{n} {card} bought by your buy order: in your cards': 'Tu orden de compra compró {card} x{n}: en tus cartas',
    'and {n} more': 'y {n} más',
    // the trades' letters
    'Trade done': 'Intercambio hecho',
    'Your gift was taken': 'Tu regalo fue aceptado',
    'Declined: back in your cards': 'Rechazado: vuelve a tus cartas',
    'Not answered: back in your cards': 'Sin respuesta: vuelve a tus cartas',
    '1 heart': '1 corazón',

    // ---- the mailbox's filters and buttons
    'Show': 'Mostrar',
    'Polls': 'Encuestas',
    'Messages': 'Mensajes',
    'To claim ({n})': 'Por reclamar ({n})',
    'Town': 'Pueblo',
    'Helper': 'Ayudante',
    'Delete all': 'Borrar todo',
    'Claim all ({n})': 'Reclamar todo ({n})',
    'Claimed': 'Reclamado',
    'No letters yet.': 'Aún no hay mensajes.',
    // Delete all, asked first: what goes, and what stays
    'Delete {what}?': '¿Borrar {what}?',
    'Delete {what}? {stay}': '¿Borrar {what}? {stay}',          // (what stays: one of the two below)
    '{n} letters': '{n} mensajes',
    '1 letter': '1 mensaje',
    '{n} answers': '{n} respuestas',
    '1 answer': '1 respuesta',
    '{n} letters and {n2} answers': '{n} mensajes y {n2} respuestas',
    '{n} letters and 1 answer': '{n} mensajes y 1 respuesta',
    '1 letter and {n} answers': '1 mensaje y {n} respuestas',
    '1 letter and 1 answer': '1 mensaje y 1 respuesta',
    'The letter with a prize to claim stays.': 'El mensaje con un premio por reclamar se queda.',
    'The {n} letters with a prize to claim stay.': 'Los {n} mensajes con un premio por reclamar se quedan.',
    'mail::Keep them': 'Conservarlos',      // (the letters: 'Keep them' alone is the cards', Conservarlas)
    // the rules' (js/game/ops.js dropLetters, claimLetter)
    'No such letters.': 'Esos mensajes no existen.',
    'There is nothing to claim.': 'No hay nada que reclamar.',
    'That letter holds nothing to claim.': 'Ese mensaje no tiene nada que reclamar.',
};
