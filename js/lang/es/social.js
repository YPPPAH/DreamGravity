// Spanish: the other players: chat, who is online, the lobby, profiles and badges, polls, messages to the owner, notices under the bell, helpers lent to friends.
// Glossary: js/lang/es/core.js. What players write (chat lines, names, notes with a vote, messages to us) and what the owner
// writes (poll questions and answers, answers to messages) stays as typed: translate: 'no' on what holds it, {player} or
// {typed} in a template. A helper is an "ayudante", a notice an "aviso", a poll an "encuesta", a badge an "insignia".
export const FILES = ['js/ui/chat.js', 'js/ui/online.js', 'js/ui/lobby.js', 'js/ui/profile.js', 'js/ui/badges.js', 'js/game/sheet.js',
    'js/ui/polls.js', 'js/game/polls.js', 'js/ui/feedback.js', 'js/game/feedback.js', 'js/ui/inbox.js',
    'js/ui/lend.js', 'js/game/lend.js', 'js/data/tuning/lend.js', 'js/ui/social.js', 'js/game/social.js'];
export const OPS = ['lendSet', 'lendTake', 'lendPaid'];
export const STRICT = true;

/** Texts the scanner finds that are code, or that only the owner reads. */
export const KEEP = [
    'poll:{}', 'reply:{}',              // (the keys of the bell's notices)
    'UTC',                              // (a time zone: toLocaleDateString's timeZone)
    'the {}',                           // (js/ui/profile.js placeName: each place it names has its own key below, with its article)
    // the owner's poll form and answer box only (admin/polls.js, admin/feedback.js: the stats page stays English)
    'Write the question first.', 'A question has {} letters at most.', 'Give at least {} answers.', 'Give {} answers at most.',
    'An answer has {} letters at most.', 'Two answers are the same.', 'Pick how long it stays open.',
];

export default {
    // ---- the chat (js/ui/chat.js): its tabs, its line, the drops told in it
    'People': 'Gente',
    'Drops': 'Hallazgos',
    'Say something': 'Di algo',
    'A line for the chat': 'Una línea para el chat',
    'Close the chat': 'Cerrar el chat',
    'New lines': 'Líneas nuevas',
    'New drops': 'Hallazgos nuevos',
    'Chat (T)': 'Chat (T)',
    'Offline: the chat comes back with the connection.': 'Sin conexión: el chat vuelve con la conexión.',
    // (a treasure found: "Ana pescó [picture] Pez Luna #3"; the name and the card are their own)
    ' fished up ': ' pescó ',
    ' found ': ' encontró ',
    'You found ': 'Encontraste ',

    // ---- who is online (js/ui/online.js), and where (js/ui/profile.js placeName: each with its article)
    'Who is online': 'Quién está conectado',
    'Online': 'Conectados',
    'Online {n}': 'Conectados {n}',
    ' (you)': ' (tú)',
    'Here, in ': 'Aquí, en ',
    'In ': 'En ',
    'AFK': 'AFK',
    'Nobody else is online right now.': 'No hay nadie más conectado ahora.',
    // ('the Outpost', 'the Plaza', 'the Forest', 'the Lake', 'the River' and 'In {place}' are the merchants' area's)
    'the Beach': 'la Playa',
    'the Mountains': 'las Montañas',
    'the Lumberyard': 'el Aserradero',
    'the Neighborhood': 'el Barrio',
    'the deep': 'el Abismo',
    'the Library': 'la Biblioteca',
    'the Casino': 'el Casino',
    'the Cave': 'la Cueva',
    'the Clothes shop': 'la tienda de ropa',
    'the Pet shop': 'la tienda de mascotas',
    'the Blacksmith': 'la Herrería',
    'the Jeweler': 'la Joyería',
    'the Magic shop': 'la Tienda de magia',
    'the Museum': 'el Museo',
    'the Town hall': 'el Ayuntamiento',
    // the live channel (js/ui/lobby.js), said in the Settings' line about the other players
    'This game has no live channel.': 'Este juego no tiene canal en vivo.',

    // ---- a profile (js/ui/profile.js)
    'Playing since {date}': 'Jugando desde el {date}',
    'Badges {n}/{n2}': 'Insignias {n}/{n2}',
    'Tap one to wear it by your name.': 'Toca una para llevarla junto a tu nombre.',
    '{badge} (worn: tap to take it off)': '{badge} (puesta: toca para quitártela)',
    '{badge} (not yet)': '{badge} (aún no)',
    '{badge}, not yet': '{badge}, aún no',
    'Collection {n}/{n2}': 'Colección {n}/{n2}',
    '{element}: {n} of {n2} creatures found': '{element}: {n} de {n2} criaturas encontradas',
    'Numbers': 'Cifras',
    'Packs opened': 'Sobres abiertos',
    'Fish caught': 'Capturas',
    'Crafted': 'Fabricados',
    'Hearts': 'Corazones',
    'No squad yet.': 'Aún sin grupo.',
    'Treasures {n}': 'Tesoros {n}',
    'Relics {n}': 'Reliquias {n}',
    'None yet.': 'Ninguno aún.',
    'Asking {player} for their profile...': 'Pidiendo su perfil a {player}...',
    "{player}'s profile could not be read. Their game may be out of reach, or older than yours.": 'No se pudo leer el perfil de {player}. Puede que su partida no esté al alcance, o que sea más antigua que la tuya.',

    // ---- the badges (js/game/sheet.js): their groups, and each one's name (said of the player who has it)
    'Bosses': 'Jefes',
    'Collection': 'Colección',          // ('Leaderboard' is the casino's, 'Fights' the Library's)
    'Beat a Cave boss': 'Venció a un jefe de la Cueva',
    'Beat a Forest boss': 'Venció a un jefe del Bosque',
    'Every Lake fish': 'Todos los peces del Lago',
    'Every River fish': 'Todos los peces del Río',
    'Holds a treasure': 'Tiene un tesoro',
    'A perfect card': 'Una carta perfecta',
    'Found a golden card': 'Encontró una carta dorada',
    'Found a rainbow card': 'Encontró una carta arcoíris',
    'First on the fishing leaderboard': 'Primer puesto del ranking de pesca',
    'First on the casino leaderboard': 'Primer puesto del ranking del casino',
    'Deepest of a week in the Deep': 'Primer puesto de una semana en el Abismo',
    'Among the first three of a week in the Deep': 'Entre los tres primeros de una semana en el Abismo',
    'Every {family} creature': 'Toda la familia {family}',
    'Helped fell the Giant': 'Ayudó a derribar al Gigante',
    'An item at +{n}': 'Un objeto a +{n}',
    'First to give a find to the Museum': 'Donó un hallazgo al Museo antes que nadie',
    'Built a town project to its gold mark': 'Llevó una obra del pueblo a su marca de oro',

    // ---- the owner's polls in the mailbox (js/ui/polls.js); the question and the answers are the owner's own words
    '{typed} Vote in the mailbox, in the Outpost': '{typed} Vota en el buzón, en el Puesto',
    'Delete this poll from your mailbox?': '¿Borrar esta encuesta de tu buzón?',
    'Delete': 'Borrar',
    'Deleted.': 'Borrado.',
    'Write something too (if you like)': 'Escribe algo también (si quieres)',
    'Your own words': 'Tus propias palabras',
    'You wrote: ': 'Escribiste: ',
    'Your answer': 'Tu respuesta',
    ' Your vote': ' Tu voto',
    'Nobody sees who picked what': 'Nadie ve quién eligió qué',
    '{n} votes': '{n} votos',
    '1 vote': '1 voto',
    'closes in {time}': 'cierra en {time}',
    'closed': 'cerrada',
    'Vote': 'Vota',
    'Change': 'Cambiar',
    'Delete this poll': 'Borrar esta encuesta',
    // the server's (server/play.js pollVote, pollDrop, pollLook)
    'Add an email in Settings to vote.': 'Añade un correo en Ajustes para votar.',
    'There is no such answer.': 'Esa respuesta no existe.',
    'That poll is closed.': 'Esa encuesta está cerrada.',
    'Your vote did not get through. Try again.': 'Tu voto no llegó. Inténtalo de nuevo.',
    'Add an email in Settings first.': 'Primero añade un correo en Ajustes.',
    'There is no such letter.': 'Ese mensaje no existe.',
    'The letter could not be deleted. Try again.': 'No se pudo borrar el mensaje. Inténtalo de nuevo.',
    'The polls cannot be read now.': 'Ahora no se pueden leer las encuestas.',

    // ---- messages to us (js/ui/feedback.js, js/game/feedback.js), and the owner's answers in the mailbox
    'Write to us': 'Escríbenos',
    'Write to us: a bug, an idea, anything': 'Escríbenos: un error, una idea, lo que sea',
    'What it is about': 'De qué se trata',
    'First pick what it is about.': 'Primero elige de qué se trata.',
    'Your message': 'Tu mensaje',
    'Answers come to your mailbox. Your version, where you are and your screen size go with it, to help find bugs.': 'Las respuestas llegan a tu buzón. Con el mensaje van tu versión, dónde estás y el tamaño de tu pantalla, para ayudar a encontrar errores.',
    'Only players with an email can send messages.': 'Solo los jugadores con correo pueden enviar mensajes.',
    'Add an email in Settings': 'Añade un correo en Ajustes',
    'Sent. Thank you! An answer would come to your mailbox.': 'Enviado. ¡Gracias! Si hay respuesta, llegará a tu buzón.',
    'Your message was answered. Read it in the mailbox, in the Outpost': 'Tu mensaje tiene respuesta. Léela en el buzón, en el Puesto',
    'Delete this answer from your mailbox?': '¿Borrar esta respuesta de tu buzón?',
    'An answer to your message': 'Una respuesta a tu mensaje',
    'You wrote': 'Escribiste',
    'The answer': 'La respuesta',
    'Delete this answer': 'Borrar esta respuesta',
    // what a message is about, and what its box asks
    'Bug': 'Error',
    'What happened, and what did you expect? Where were you?': '¿Qué pasó y qué esperabas? ¿Dónde estabas?',
    'Idea': 'Idea',
    'What would you like in the game?': '¿Qué te gustaría tener en el juego?',
    'Feedback': 'Opinión',
    'What do you like, or not like?': '¿Qué te gusta y qué no?',
    'Balance': 'Equilibrio',
    'What is too strong, too weak, too slow or too costly?': '¿Qué es demasiado fuerte, débil, lento o caro?',
    'Question': 'Pregunta',
    'What would you like to know?': '¿Qué te gustaría saber?',
    'Other': 'Otro',
    'Write anything.': 'Escribe lo que quieras.',
    // the rules' and the server's (js/game/feedback.js cleanFeedback; server/play.js feedbackSend, feedbackLook)
    'Pick what it is about.': 'Elige de qué se trata.',
    'Write something first.': 'Primero escribe algo.',
    'A message has {n} letters at most.': 'Un mensaje tiene {n} letras como máximo.',
    'Add an email in Settings to send messages.': 'Añade un correo en Ajustes para enviar mensajes.',
    'That is a lot of messages for one day. Try again tomorrow.': 'Son muchos mensajes para un día. Vuelve a intentarlo mañana.',
    'Your message did not get through. Try again.': 'Tu mensaje no llegó. Inténtalo de nuevo.',
    'Your messages cannot be read now.': 'Ahora no se pueden leer tus mensajes.',

    // ---- the notices under the bell (js/ui/inbox.js)
    'Notices': 'Avisos',
    '{n} h {n2} min left': 'quedan {n} h {n2} min',
    'Put this notice away': 'Quitar este aviso',
    'Nothing going on right now.': 'No hay avisos ahora mismo.',

    // ---- helpers lent to friends (js/ui/lend.js; the moves lendSet, lendTake; server/lend.js)
    'Helpers': 'Ayudantes',
    'Add an email in Settings to lend and take helpers.': 'Añade un correo en Ajustes para prestar y tomar ayudantes.',
    'Lend a creature to your friends': 'Presta una criatura a tus amigos',
    'Lend': 'Prestar',
    "Stardust from your helper's wins for friends this week ({n} a win, {n2} at most)": 'Polvo estelar de las victorias de tu ayudante para tus amigos esta semana ({n} por victoria, {n2} como máximo)',
    'lend::Yours': 'Tuyo',              // (the player's own helper, under its card; the Market's 'Yours' is its own)
    "Your friends' helpers cannot be seen now.": 'Ahora no se ven los ayudantes de tus amigos.',
    'No friend lends a helper yet.': 'Ningún amigo presta un ayudante aún.',
    "Friends' helpers": 'Ayudantes de amigos',
    'A friend': 'Un amigo',
    'Friend': 'Amigo',
    "In the Cave's fights, {player}'s helper fights in this slot": 'En los combates de la Cueva, el ayudante de {player} lucha en esta posición',
    "In the Cave's fights, your friend's helper fights in this slot": 'En los combates de la Cueva, el ayudante de tu amigo lucha en esta posición',
    'Slot 3': 'Posición 3',            // (a friend's helper taken: it fights in slot 3)
    'Lent': 'Prestado',
    'Your helper': 'Tu ayudante',
    'Lend none': 'No prestar',
    "{player}'s helper went home. Your own slot 3 fights.": 'El ayudante de {player} se fue a casa. Lucha tu propia posición 3.',
    "Your friend's helper went home. Your own slot 3 fights.": 'El ayudante de tu amigo se fue a casa. Lucha tu propia posición 3.',
    "{player}'s helper has won all its Stardust this week": 'El ayudante de {player} ya ganó todo su polvo estelar de esta semana',
    "{player}'s helper won Stardust for {player}": 'El ayudante de {player} ganó polvo estelar para {player}',
    'There is no such helper.': 'Ese ayudante no existe.',
    "Your friends' helpers cannot be seen now. Try again later.": 'Ahora no se ven los ayudantes de tus amigos. Inténtalo más tarde.',
};
