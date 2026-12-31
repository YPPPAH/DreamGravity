// Spanish: the game's frame. The top bar, menus, Settings, the common words and buttons, the server's general
// messages, and the rule messages every screen can meet (js/game/ops.js checkOp, applyOp...).
//
// ==== GLOSSARY: every Spanish file follows it =================================================================
// Neutral Spanish, informal "tú" ("Abre", "Elige", "Tienes"; never "usted", never "vosotros"). Short words on buttons:
// the pixel font is wide and phones are 390 px. No regional words ("coger": say "tomar" or "recoger").
// Write like the English: few words, plain. Capitals: only the first word of a sentence, a heading or a button
// ("Mapa del mundo"), and the game's proper names: places on the map, packs, card names (main words capitalised,
// "Bendición de Llama", "Sobre Inicial"). Numbers stay as the game writes them (1,234; 95%).
// Spanish punctuation: ¿...? and ¡...! ("¡Nivel 5!"). Quotes as the English has them.
// A game word is always the same Spanish word, and no Spanish word stands for two game words:
//
//   DreamGravity ......... DreamGravity (never translated)
//   card ................. carta                    pack ................ sobre (Pack of Packs: Sobre de Sobres)
//   creature ............. criatura                 equipment ........... equipo (an equipment card: never "team")
//   blessing ............. bendición                material ............ material
//   fish ................. pez (peces)              treasure ............ tesoro
//   squad ................ grupo (the 3 that fight) team (a kept squad) .. formación (Formación 1)
//   expedition loadout ... cuadrilla                slot (of the squad) . posición (Posición 1; 1st: 1.º)
//   chest ................ cofre                    Items (tab) ......... Objetos
//   coins ................ monedas                  chips (casino) ...... fichas
//   Stardust ............. Polvo estelar            star (of a creature)  estrella
//   currencies ........... divisas                  Snowflakes .......... Copos de nieve
//   level ................ nivel  (LV on cards and the bar: NV; Max/MAX: Máx./MÁX.)
//   XP ................... XP (Luck XP: XP de suerte; player level: nivel de jugador)
//   rarity ............... rareza; the rarities are feminine (la carta): Material, Gastada, Común, Básica, Poco común,
//                          Rara, Superior, Exótica, Épica, Heroica, Élite, Legendaria, Mítica, Ancestral, Divina,
//                          Celestial, Trascendente, Suprema, Única, Secreta, Limitada, Evento, Maldita, Corrupta,
//                          Prismática, Tesoro
//   element .............. elemento: Fire Fuego, Water Agua, Earth Tierra, Air Aire, Every element Todo elemento
//   Golden / Rainbow ..... Dorada / Arcoíris        mutated ............. mutado/mutada
//   value ................ valor                    quality ............. calidad   perfect ... perfecta
//   damage (dmg) ......... daño                     health (HP) ......... vida (PV)
//   ability .............. habilidad                passive (trait) ..... pasiva
//   family ............... familia                  stats ............... estadísticas
//   shield ............... escudo                   burn ................ quemadura (on a card face: quema)
//   weaken ............... debilitar                boost (in a fight) .. potenciar
//   stun ................. aturdir                  taunt / guard ....... provocar / en guardia
//   cleanse .............. purificar                lifesteal ........... robo de vida    pierce ... perforar
//   lock / locked ........ bloquear / bloqueada     unlock .............. desbloquear
//   feed (a card, for XP)  alimentar                upgrade ............. mejorar / mejora
//   reroll ............... relanzar                 smelt ............... fundir         craft ... fabricar
//   fight / battle ....... combate                  round / turn ........ ronda / turno
//   stage (of the Cave) .. etapa                    boss ................ jefe
//   Victory / Defeat ..... Victoria / Derrota       enemy / ally ........ enemigo / aliado
//   reward ............... recompensa               prize ............... premio
//   Daily Hunt ........... Caza diaria              boost (an item) ..... impulso (Boosts: Impulsos)
//   player ............... jugador                  friend .............. amigo
//   letter (mail) ........ mensaje                  notice (the bell) ... aviso
//   leaderboard .......... ranking (rankings)       Hall of Firsts ...... Salón de los Primeros
//   Guest ................ Invitado                 AFK ................. AFK
//   profile .............. perfil                   Settings ............ Ajustes
// Places (names on the map and over doors, capitalised as names):
//   Outpost Puesto, Plaza Plaza, Cave Cueva, The Deep El Abismo, Farm Granja (Auto: Auto), Forest Bosque, Lake Lago,
//   River Río, Beach Playa, Mountains Montañas, Lumberyard Aserradero, Neighborhood Barrio, World map Mapa del mundo,
//   Shop Tienda, Forge Forja, Chest Cofre, Mailbox Buzón, Expeditions Expediciones (the signpost: el letrero),
//   Camp Campamento, Library Biblioteca, Index Índice, Wiki Wiki, Crystal ball Bola de cristal, Market Mercado,
//   Bazaar Bazar (auction: subasta), Casino Casino (Cashier: Caja), Magic shop Tienda de magia, Star altar Altar estelar,
//   Cauldron Caldero, Blessing font Pila de bendiciones, Blacksmith Herrería (anvil yunque, grindstone piedra de afilar,
//   furnace horno), Jeweler Joyería, Museum Museo, Pet shop Tienda de mascotas (pet: mascota), Clothes shop Tienda de
//   ropa, Night market Mercado nocturno, Event Shop Tienda del evento, Advent Adviento, Leaderboards Rankings.
// Buttons: Back Volver, Close Cerrar, Go Ir, Collect Recoger, Open Abrir, Buy Comprar, Sell Vender, Cancel Cancelar,
//   Yes Sí, No No, Use Usar, Details Detalles, Edit Editar, Change Cambiar, Start Iniciar, Stop Parar, Claim Reclamar,
//   Give Dar, Take Tomar, Fill Llenar, Reset Restablecer, New Nuevo (NEW: NUEVO).
// Phrases that come back: "Opens at level {n}" Abre en el nivel {n}; "Closed for now" Cerrado por ahora;
//   "Coming soon" Próximamente; "{n} left" quedan {n}; "x{n}" stays x{n}.
// ===============================================================================================================
//
// How a language works (js/lang/index.js): each area file is { 'English text': 'Spanish text' }, keyed by the text
// exactly as the code writes it (or as it reaches the screen). A key with {name} placeholders is a template: the
// finished English text ("You need 40 more coins.") is matched against it, and each value caught is translated
// too when the dictionary has it (a card's name inside a message). The Spanish keeps every placeholder of its key.
// FILES: the code files this area answers for (tools/lang-missing.mjs; tests/lang.test.js holds them to it while
// STRICT). OPS: the moves of js/game/ops.js whose messages are this area's.

export const FILES = ['js/ui/main.js', 'js/ui/dom.js', 'js/ui/purse.js', 'js/ui/xplist.js', 'js/ui/screens/settings.js',
    'js/ui/screens/level.js', 'js/ui/update.js', 'js/ui/keys.js', 'js/ui/moving.js', 'js/data/features.js', 'js/ui/store.js', 'js/ui/cloud.js',
    'js/ui/platform.js', 'js/ui/clock.js', 'js/ui/looks.js', 'js/ui/hero.js', 'js/ui/preload.js', 'js/data/build.js',
    'js/data/version.js', 'js/data/cloud.js', 'js/data/tuning/level.js', 'js/game/player.js', 'js/game/rng.js', 'js/game/idle.js',
    'js/game/season.js', 'js/game/rewards.js', 'js/game/stock.js', 'js/game/cardrows.js', 'js/game/ai.js',
    'js/game/fightstats.js', 'js/game/preview.js', 'js/game/levelups.js', 'js/ui/nextupdate.js', 'js/data/loading.js'];
/** Files that stay English: only the owner's stats page shows what they write (admin/). */
export const ENGLISH = ['js/game/uses.js'];
export const OPS = ['applyOp', 'checkOp', 'noBattle', 'addCards', 'setProfile', 'seePlace', 'rateArt'];
export const STRICT = true;

/** Texts the scanner finds that are not words on screen, or stay as they are. */
export const KEEP = ['OS', 'Dead', 'Unidentified', 'Process', 'postMessage(1)', 'card_id, n', 'Busy', 'XP', 'Esc', 'you@example.com', 'ico {}'];

export default {
    // ---- names that stay (said here so a page in Spanish does not count them as missing)
    'DreamGravity': 'DreamGravity',
    'XP': 'XP',
    'Esc': 'Esc',

    // ---- common words and buttons
    'Yes': 'Sí',
    'No': 'No',
    'Cancel': 'Cancelar',
    'Close': 'Cerrar',
    'Back': 'Volver',
    'Exit': 'Salir',
    'Go': 'Ir',
    'Collect': 'Recoger',
    'Later': 'Más tarde',
    'Try again': 'Reintentar',
    'Change it': 'Cambiarlo',
    'Are you sure?': '¿Seguro?',
    'On': 'Sí',
    'Off': 'No',
    'none': 'ninguna',
    'always': 'siempre',
    'Max': 'Máx.',
    'MAX': 'MÁX.',
    'LV {n}': 'NV {n}',
    'Level {n}': 'Nivel {n}',
    'Level': 'Nivel',
    '{n} XP': '{n} XP',
    'less than a minute': 'menos de un minuto',
    '{n} min': '{n} min',
    '{n} h': '{n} h',
    '{n} h {n2} min': '{n} h {n2} min',
    '{n} min left': 'quedan {n} min',
    '1 min left': 'queda 1 min',
    'Coins': 'Monedas',
    '{what}: {n}': '{what}: {n}',
    'Chips': 'Fichas',
    'Casino chips': 'Fichas del casino',
    'Stardust': 'Polvo estelar',
    'Luck XP': 'XP de suerte',
    'Packs to open': 'Sobres por abrir',
    'Player': 'Jugador',
    'Fishing': 'Pesca',
    'Luck': 'Suerte',
    'Guest': 'Invitado',
    'Profile': 'Perfil',
    'Settings': 'Ajustes',
    'greet::Wave': 'Saludar',          // (a wave to another player; 'Wave' alone is the Wave Blessing's, js/lang/es/names.js)
    'Heart': 'Corazón',
    'Trade': 'Intercambiar',
    'Trading': 'Intercambios',
    'Waiting': 'Esperando',
    'Ready': 'Listo',
    'A card': 'Una carta',
    'your account': 'tu cuenta',
    // (a card with its number: the name translated, the number kept)
    '{name} #{n}': '{name} #{n}',

    // ---- starting the game (js/ui/main.js boot)
    'Connecting': 'Conectando',
    'Connecting...': 'Conectando...',
    'Fetching your game': 'Cargando tu partida',
    'No connection': 'Sin conexión',
    'DreamGravity keeps your game on its server, so it needs a connection to start. ({why})': 'DreamGravity guarda tu partida en su servidor, así que necesita conexión para empezar. ({why})',
    "The game's server could not be reached. ({why})": 'No se pudo conectar con el servidor del juego. ({why})',
    'The game was updated': 'El juego se actualizó',
    'The game is being updated': 'El juego se está actualizando',
    // (the next update's note at the top of the screen: js/ui/nextupdate.js)
    'Update: ': 'Actualización: ',
    ' · in {time}': ' · en {time}',
    'under a minute': 'menos de un minuto',
    '{n} d {n2} h': '{n} d {n2} h',
    'Continued in another tab': 'Sigue en otra pestaña',
    'Continued on another device': 'Sigue en otro dispositivo',
    "DreamGravity is now open in a newer tab, and your game goes on there. This tab has stopped so the two cannot get in each other's way.": 'DreamGravity se abrió en una pestaña más nueva y tu partida sigue allí. Esta pestaña se detuvo para que las dos no choquen.',
    "Your game was opened on another device, and goes on there. This one has stopped so the two cannot get in each other's way.": 'Tu partida se abrió en otro dispositivo y sigue allí. Este se detuvo para que los dos no choquen.',
    'Play here instead': 'Jugar aquí',
    'This browser is not keeping a copy of the game, so it will need a connection every time it opens.': 'Este navegador no guarda una copia del juego: necesitará conexión cada vez que se abra.',
    'You were signed out of {email}. Your game is safe on the server: sign in again with that email to get it back.': 'Se cerró tu sesión de {email}. Tu partida está a salvo en el servidor: vuelve a entrar con ese correo para recuperarla.',
    'Sign in': 'Entrar',

    // ---- the top bar
    'offline': 'sin conexión',
    'updating': 'actualizando',
    'reload': 'recarga',
    'The server cannot be reached. Your moves are kept and sent when it can.': 'No hay conexión con el servidor. Tus jugadas se guardan y se envían cuando la haya.',
    'Your level: {n} of {n2} XP to level {n3}': 'Tu nivel: {n} de {n2} XP para el nivel {n3}',
    'Luck {n}: {n2} of {n3} XP to {n4}': 'Suerte {n}: {n2} de {n3} XP para el {n4}',
    'Luck level': 'Nivel de suerte',
    'Your levels': 'Tus niveles',
    'The version you are playing. Press to see what is new.': 'La versión que juegas. Púlsala para ver las novedades.',
    'Version {v}: what is new': 'Versión {v}: novedades',
    'Settings: you are playing as a guest': 'Ajustes: juegas como invitado',
    'All your currencies': 'Todas tus divisas',
    'Your currencies': 'Tus divisas',
    'Show in the bar': 'Mostrar en la barra',
    'Show {name} in the bar': 'Mostrar {name} en la barra',
    '{name} level': 'Nivel de {name}',
    '{name} {n}: the highest': '{name} {n}: el máximo',
    '{name} {n}: {into} of {need} XP to {n2}': '{name} {n}: {into} de {need} XP para el {n2}',
    '{name}: {n}. All your currencies': '{name}: {n}. Todas tus divisas',
    'In the level': 'En el nivel',
    '{name}: in the level': '{name}: en el nivel',
    'Leave the Cave': 'Salir de la Cueva',
    'Finish the fight first.': 'Termina el combate primero.',
    // the boosts running (bottom right)
    'Boosts running': 'Impulsos activos',
    'Your creatures hit {n}% harder': 'Tus criaturas pegan un {n}% más fuerte',
    'x{n} coins from fights and the Farm': 'x{n} monedas de combates y la Granja',
    'x{n} XP from fights and the Farm': 'x{n} XP de combates y la Granja',
    '{name}: {gives}, {n} min left': '{name}: {gives}, quedan {n} min',
    '{name} (food): {gives}, {n} min left': '{name} (comida): {gives}, quedan {n} min',

    // ---- messages
    'That needs the server: {why}': 'Eso necesita el servidor: {why}',
    '{place}: closed for now.': '{place}: no disponible por ahora.',
    '{place}: opens at level {n}.': '{place}: abre en el nivel {n}.',
    'Night market: opens at night, at {time} (in {wait}).': 'Mercado nocturno: abre de noche, a las {time} (en {wait}).',
    'Night falls. The night market is open in the Plaza.': 'Cae la noche. El mercado nocturno abrió en la Plaza.',
    'Day breaks. The night market has closed.': 'Amanece. El mercado nocturno cerró.',
    'Level {n}!': '¡Nivel {n}!',
    'Level {n}! Now open: {list}.': '¡Nivel {n}! Ya abre: {list}.',
    'The server did not accept a move ({why}) Your game was brought back in step.': 'El servidor no aceptó una jugada ({why}). Tu partida se puso al día.',
    'Earned: {list}. It is in your wardrobe.': 'Ganaste: {list}. Está en tu armario.',
    'A pet came to you: {list}! It follows you, or call it at the pet shop.': '¡Llegó una mascota: {list}! Te sigue, o llámala en la tienda de mascotas.',
    // the bell's notices
    'A question for you': 'Una pregunta para ti',
    'An answer for you': 'Una respuesta para ti',
    'An offer for you': 'Una oferta para ti',
    'Mail came': 'Llegó correo',
    'A letter waits in the mailbox, in the Outpost': 'Te espera un mensaje en el buzón, en el Puesto',
    '{n} letters wait in the mailbox, in the Outpost': 'Te esperan {n} mensajes en el buzón, en el Puesto',
    'News from the Market': 'Noticias del Mercado',
    'Auction won': 'Subasta ganada',
    'Outbid': 'Puja superada',
    'Sold at the Market': 'Vendida en el Mercado',
    'Sold at the Bazaar': 'Vendida en el Bazar',
    'Your buy order filled': 'Tu orden de compra se cumplió',
    'Not sold': 'Sin vender',
    'A letter came': 'Llegó un mensaje',
    '{what} · in the mailbox': '{what} · en el buzón',
    '{what} · {n} more · in the mailbox': '{what} · {n} más · en el buzón',
    '{card} is yours': '{card}: es tuya',
    'Outbid on {card}': 'Puja superada: {card}',
    '{card} sold': '{card}: vendida',
    '{card} sold (+{n} coins)': '{card}: vendida (+{n} monedas)',
    '{card} bought': '{card}: comprada',
    '{card} came back': '{card}: volvió',
    'An expedition is back': 'Volvió una expedición',
    '{n} expeditions are back': 'Volvieron {n} expediciones',
    'Collect at the signpost, in the Outpost': 'Recoge en el letrero, en el Puesto',

    // ---- the name, asked once
    'Your name': 'Tu nombre',
    'This is the name everyone sees: by your character, in the Hall of Firsts, on the leaderboards and at the Market.': 'Es el nombre que todos ven: junto a tu personaje, en el Salón de los Primeros, en los rankings y en el Mercado.',
    'Choose it well: it will be hard to change later.': 'Elígelo bien: luego será difícil cambiarlo.',
    'This is my name': 'Este es mi nombre',
    'You will be called this from now on. It cannot be changed in the game later.': 'Te llamarás así desde ahora. Luego no se puede cambiar en el juego.',
    'Yes, that is me': 'Sí, así me llamo',

    // ---- while you were away
    'While you were away': 'Mientras no estabas',
    'Time away': 'Tiempo fuera',
    'Farm fights won': 'Combates ganados en la Granja',
    'XP for each card of the squad': 'XP para cada carta del grupo',
    'XP for your own level': 'XP para tu nivel',
    '{place}: {n} waiting. Go there': '{place}: {n} esperando. Ir allí',

    // ---- Settings
    'Language': 'Idioma',
    'Controls': 'Controles',
    'Tap a key to change it, then press the new one. Backspace leaves it empty.': 'Toca una tecla para cambiarla y pulsa la nueva. Retroceso la deja vacía.',
    '{action}, key {n}: {key}. Change it': '{action}, tecla {n}: {key}. Cambiarla',
    'Close a window': 'Cerrar una ventana',
    'Press a key': 'Pulsa una tecla',
    '{key} cannot be used.': '{key} no se puede usar.',
    '{key} was {from}: now {to}.': '{key} era {from}: ahora {to}.',
    'Key hints': 'Pistas de teclas',
    // (Settings, Moving: js/ui/moving.js)
    'Moving': 'Moverse',
    'Tap': 'Tocar',
    'Drag': 'Arrastrar',
    'Joystick': 'Joystick',
    'Tap where to go, or hold and drag toward it.': 'Toca adónde ir, o mantén pulsado y arrastra hacia allí.',
    'Press anywhere and drag the way to go: the further, the faster.': 'Pulsa en cualquier sitio y arrastra hacia donde ir: cuanto más lejos, más rápido.',
    'A joystick in the corner: push it the way to go.': 'Un joystick en la esquina: empújalo hacia donde ir.',
    'Small lines while fishing, like "Space to start fishing".': 'Líneas cortas al pescar, como "Espacio para empezar a pescar".',
    'Start over? Every card and all progress in this game will be erased.': '¿Empezar de nuevo? Se borrarán todas las cartas y todo el progreso de esta partida.',
    'Erase everything': 'Borrar todo',
    'Are you sure? This cannot be undone.': '¿Seguro? No se puede deshacer.',
    'Yes, erase': 'Sí, borrar',
    'A new game has started.': 'Empezó una partida nueva.',
    'Your email address': 'Tu correo electrónico',
    'Type your email address first.': 'Escribe primero tu correo.',
    'That email has a game already. Signing in to it replaces the guest game on this device.': 'Ese correo ya tiene una partida. Entrar en ella reemplaza la partida de invitado de este dispositivo.',
    'A link is on its way to {email}. Open it on this device to finish.': 'Te enviamos un enlace a {email}. Ábrelo en este dispositivo para terminar.',
    'Sign out? Your game stays on the server, and this device starts a new guest game.': '¿Cerrar sesión? Tu partida queda en el servidor y este dispositivo empieza una partida de invitado.',
    'Sign out': 'Cerrar sesión',
    'Could not sign out: {why}': 'No se pudo cerrar la sesión: {why}',
    'Account': 'Cuenta',
    'You are playing as a guest: your game is on the server, but only this browser can reach it. Type your email to keep it and play on any device, or to sign in to the game you already have. No password: you get a link by email.': 'Juegas como invitado: tu partida está en el servidor, pero solo este navegador puede abrirla. Escribe tu correo para conservarla y jugar en cualquier dispositivo, o para entrar en la partida que ya tienes. Sin contraseña: recibes un enlace por correo.',
    'Signed in as {email}. Your game is saved on the server after every move.': 'Sesión iniciada como {email}. Tu partida se guarda en el servidor tras cada jugada.',
    'Nobody else is in the outpost right now.': 'No hay nadie más en el puesto ahora.',
    '1 other player is in the outpost right now.': 'Hay 1 jugador más en el puesto ahora.',
    '{n} other players are in the outpost right now.': 'Hay {n} jugadores más en el puesto ahora.',
    'Looking for the other players...': 'Buscando a los demás jugadores...',
    'The other players cannot be seen right now.': 'Ahora no se ve a los demás jugadores.',
    'The other players cannot be seen right now. ({why})': 'Ahora no se ve a los demás jugadores. ({why})',
    'Battle speed': 'Velocidad de combate',
    'Normal': 'Normal',
    'Fast': 'Rápida',
    'Shake finds': 'Hallazgos al sacudir',
    'Card': 'Carta',
    'Line': 'Línea',
    'Chat': 'Chat',
    'Talk and drops together, or apart under two tabs.': 'Charla y hallazgos juntos, o separados en dos pestañas.',
    'One tab': 'Una pestaña',
    'People + Drops': 'Gente + Hallazgos',
    'Treasure fire': 'Fuego del tesoro',
    'A gold fire round you for an hour after you find a treasure.': 'Un fuego dorado a tu alrededor durante una hora tras encontrar un tesoro.',
    'Start over': 'Empezar de nuevo',
    'Erases this game and begins a new one.': 'Borra esta partida y empieza una nueva.',
    'Erase my game': 'Borrar mi partida',
    'Reset': 'Restablecer',
    'Send me a link': 'Envíame un enlace',
    'About': 'Acerca de',
    'DreamGravity {v}. Fonts: Silkscreen by Jason Kottke and Rubik by the Rubik Project Authors, under the SIL Open Font License (see assets/fonts).': 'DreamGravity {v}. Fuentes: Silkscreen de Jason Kottke y Rubik de los autores del Rubik Project, con la licencia SIL Open Font License (ver assets/fonts).',
    'What is new': 'Novedades',
    // the keys (js/ui/keys.js)
    'Walk up': 'Subir',
    'Walk down': 'Bajar',
    'Walk left': 'Ir a la izquierda',
    'Walk right': 'Ir a la derecha',
    'Go in / use': 'Entrar / usar',
    'Open the chat': 'Abrir el chat',
    'Cast and reel': 'Lanzar y recoger',
    'Space': 'Espacio',
    'Up': 'Arriba',
    'Down': 'Abajo',
    'Left': 'Izquierda',
    'Right': 'Derecha',
    'Enter': 'Intro',
    'Backspace': 'Retroceso',
    'Del': 'Supr',
    'no key': 'sin tecla',

    // ---- the player's level (the top bar's LV)
    'Your level': 'Tu nivel',
    'A win': 'Una victoria',
    ' for you': ' para ti',
    'Farm': 'Granja',
    'Stage {n}': 'Etapa {n}',
    'stage {n}': 'etapa {n}',
    'again, by hand': 'otra vez, a mano',
    'the first time': 'la primera vez',
    'Daily Hunt': 'Caza diaria',
    'once a day': 'una vez al día',
    // (the level sheet's second table: the player XP of the other levels and the orders, js/ui/screens/level.js)
    'Also': 'También',
    'each one reached': 'cada uno alcanzado',
    'An order': 'Un pedido',
    "the mine's board, the fisher's": 'el tablón de la mina, el del pescador',
    'Opens': 'Abre',
    'Gives': 'Da',
    'open': 'abierto',
    'reached': 'alcanzado',
    'Daily Hunt: {pack}': 'Caza diaria: {pack}',
    'Daily Hunt ': 'Caza diaria ',
    'Level {n} reward: {list}': 'Premio del nivel {n}: {list}',
    'Level rewards {n}-{n2}: {list}': 'Premios de los niveles {n}-{n2}: {list}',
    '+{n} {pack}': '+{n} {pack}',
    'The Forest': 'El Bosque',
    'The Lake: fishing': 'El Lago: pesca',
    'Pet shop': 'Tienda de mascotas',
    'Blacksmith': 'Herrería',
    'Jeweler': 'Joyería',
    'Advent calendar': 'Calendario de Adviento',

    // ---- a new version (js/ui/update.js)
    'Updating the game': 'Actualizando el juego',
    'A new version is out. Reload the page to get it.': 'Hay una versión nueva. Recarga la página para tenerla.',
    'A new version is out. The game loads it when you close this.': 'Hay una versión nueva. El juego la carga cuando cierres esto.',

    // ---- the owner's switches (js/data/features.js): a place closed for a while
    '{name} is temporarily unavailable.': '{name}: no disponible por ahora.',
    '{name} are temporarily unavailable.': '{name}: no disponibles por ahora.',
    'The Casino': 'El Casino',
    'The Market': 'El Mercado',
    'Fishing at the Lake': 'La pesca en el Lago',
    'The River': 'El Río',
    'The Deep': 'El Abismo',
    'The Museum': 'El Museo',
    'The Magic tower': 'La torre de magia',
    'The Blacksmith': 'La Herrería',
    'The Jeweler': 'La Joyería',
    'The Clothes shop': 'La tienda de ropa',
    'The Pet shop': 'La tienda de mascotas',
    'The Night market': 'El mercado nocturno',
    'The Forge': 'La Forja',
    'Expeditions': 'Expediciones',
    'Travelling merchants': 'Mercaderes ambulantes',
    'Town projects': 'Obras del pueblo',
    'The Giant': 'El Gigante',
    'Luck levels': 'Niveles de suerte',
    'Badges by the name': 'Insignias junto al nombre',
    'Helpers lent to friends': 'Ayudantes prestados a amigos',
    'Languages': 'Idiomas',
    'The anvil': 'El yunque',
    'The grindstone': 'La piedra de afilar',
    'The furnace': 'El horno',
    'The jeweler’s counter': 'El mostrador de la joyería',
    'The polishing wheel': 'La pulidora',
    'The star altar': 'El altar estelar',
    'The cauldron': 'El caldero',
    'The blessing font': 'La pila de bendiciones',
    'Pets': 'Mascotas',
    'Pet tags': 'Placas de mascota',
    'Pet food': 'Comida de mascota',
    'The mixing table': 'La mesa de mezclas',
    'The slot machines': 'Las tragaperras',
    'The Wheel of Fortune': 'La Rueda de la Fortuna',
    'The shell games': 'Los triles',
    'The coin flips': 'Cara o cruz',
    'Roulette': 'Ruleta',
    'Giant\u2019s Hollow': 'Hondonada del Gigante',
    'Town buildings': 'Edificios del pueblo',
    'Town bingo': 'Bingo del pueblo',
    // (a town building the owner locked: js/data/features.js LOCKS)
    'The Town hall': 'El Ayuntamiento',
    'The Clock tower': 'La torre del reloj',
    'The Flower garden': 'El jardín de flores',
    'Twenty-One': 'Veintiuno',
    'High or low': 'Mayor o menor',
    'Dice': 'Dados',
    'Creature duels': 'Duelos de criaturas',
    'The bar': 'El bar',
    'The Lake’s fishing spot': 'El sitio de pesca del Lago',
    'The fishing shop': 'La tienda de pesca',
    'Fishing at the River': 'La pesca en el Río',
    'The mill': 'El molino',
    'The rod workshop': 'El taller de cañas',
    'The otters': 'Las nutrias',
    'The old fisher’s hut': 'La cabaña del viejo pescador',
    'The campfire': 'La hoguera',
    'The beaver dam': 'El dique de los castores',
    'The drying shed': 'El secadero',
    'Giving to the Museum': 'Donar al Museo',
    'The visitors': 'Los visitantes',
    'Crafting at the Forge': 'Fabricar en la Forja',
    'Upgrades at the Forge': 'Mejoras en la Forja',

    // ---- the connection (js/ui/store.js, js/ui/cloud.js) and the server's general messages (server/play.js, server/edge.js)
    'The game is open in another tab.': 'El juego está abierto en otra pestaña.',
    'Reconnecting: your last moves are still waiting to be sent. Try again in a moment.': 'Reconectando: tus últimas jugadas aún esperan para enviarse. Inténtalo en un momento.',
    'The server sent changes to a save this page does not have.': 'El servidor mandó cambios de una partida que esta página no tiene.',
    'That did not go through. Try again.': 'No se pudo. Inténtalo de nuevo.',
    'The game could not load its connection code.': 'El juego no pudo cargar su código de conexión.',
    'The connection to the other players broke.': 'Se cortó la conexión con los demás jugadores.',
    'The server took too long to answer.': 'El servidor tardó demasiado en responder.',
    'The server closed the channel.': 'El servidor cerró el canal.',
    'The server did not answer.': 'El servidor no respondió.',
    'The server could not be reached.': 'No se pudo conectar con el servidor.',
    'Your game goes on on another device.': 'Tu partida sigue en otro dispositivo.',
    'The server did not accept the sign-in. Try again in a moment.': 'El servidor no aceptó el inicio de sesión. Inténtalo en un momento.',
    'The game was updated. Reload this page to play on.': 'El juego se actualizó. Recarga esta página para seguir jugando.',
    'The game is being updated: this page and the server are on different versions. Try again in a few minutes.': 'El juego se está actualizando: esta página y el servidor tienen versiones distintas. Inténtalo en unos minutos.',
    'The game was updated before your last moves could be sent: they were not kept.': 'El juego se actualizó antes de que se enviaran tus últimas jugadas: no se guardaron.',
    'That move went wrong, and was not made.': 'Esa jugada falló y no se hizo.',
    'Too many moves at once.': 'Demasiadas jugadas a la vez.',
    'Another move is still being worked on. Try again.': 'Aún se está procesando otra jugada. Inténtalo de nuevo.',
    'Too many at once. Try again in a minute.': 'Demasiadas a la vez. Inténtalo en un minuto.',
    'That took too long: the rest of your moves were not made. Try again.': 'Eso tardó demasiado: el resto de tus jugadas no se hizo. Inténtalo de nuevo.',
    'Sign in first.': 'Inicia sesión primero.',
    'The sign-in could not be checked. Try again in a moment.': 'No se pudo comprobar el inicio de sesión. Inténtalo en un momento.',
    'Not a move list.': 'No es una lista de jugadas.',
    'The server had a problem. Try again.': 'El servidor tuvo un problema. Inténtalo de nuevo.',

    // ---- the rules' messages every screen can meet (js/game/ops.js)
    'Finish the battle first.': 'Termina el combate primero.',
    'That card number is already in your collection.': 'Ese número de carta ya está en tu colección.',
    'That move went wrong.': 'Esa jugada falló.',
    'That move is not allowed.': 'Esa jugada no está permitida.',
    'You do not have that card.': 'No tienes esa carta.',
    'You have not found that card.': 'Aún no encontraste esa carta.',
    'That is not a vote.': 'Eso no es un voto.',
    'Your name is already chosen. Write to us to change it.': 'Tu nombre ya está elegido. Escríbenos para cambiarlo.',
    'There is no such look.': 'Ese aspecto no existe.',
    'That {thing} is not yours yet.': 'Aún no tienes {thing}.',
    'hairstyle': 'ese peinado',
    'hair colour': 'ese color de pelo',
    'pair of boots': 'esas botas',
    'accessory': 'ese accesorio',
    'piece of jewellery': 'esa joya',
    'There is no such hat.': 'Ese sombrero no existe.',
    'That hat is not yours yet.': 'Aún no tienes ese sombrero.',
    'No such place.': 'Ese lugar no existe.',
};
