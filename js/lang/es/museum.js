// Spanish: the Museum: its wings, the dragon, the Hall of Firsts, the visitors.
// Part B: fill it in (the steps are in js/lang/es/index.js). Follow the glossary in js/lang/es/core.js.
import { MUSEUM } from '../../data/museum.js';

export const FILES = ['js/ui/museum.js', 'js/data/museum.js', 'js/game/museum.js', 'js/data/tuning/museum.js'];
export const OPS = ['museumGive', 'museumWish', 'museumClaim', 'museumFirst'];
export const STRICT = true;

/** Texts the scanner finds that are code: the room's props are drawn when the player's museum has a find ('m:minnow',
 *  'm:bones3': js/data/museum.js `when`), never shown. */
export const KEEP = MUSEUM.props.map((p) => p.when).filter(Boolean);

export default {
    // ---- the moves' messages (js/game/ops.js museumGive, museumWish, museumClaim, museumFirst)
    'There is no such visitor.': 'No existe ese visitante.',
    'This visitor has had a find from you today. Come back tomorrow.': 'Este visitante ya recibió un hallazgo tuyo hoy. Vuelve mañana.',
    'The museum opens at level {n}.': 'El Museo abre en el nivel {n}.',
    'The museum does not take that.': 'El Museo no acepta eso.',
    '{name} is in your museum already.': '{name} ya está en tu Museo.',
    'That card is not yours.': 'Esa carta no es tuya.',
    'No spare {name}: one that is locked, in a team, out on an expedition or with stars is kept.': 'Ninguna copia libre de {name}: se guardan las bloqueadas, en una formación, de expedición o con estrellas.',
    'The dragon holds nothing for you yet.': 'El dragón aún no guarda nada para ti.',
    // ---- the visitors (js/ui/museum.js visitor; the room's places: js/data/museum.js)
    'Visitor': 'Visitante',
    'Thanked you today': 'Hoy ya te dio las gracias',
    'Wants a {name}': 'Quiere: {name}',
    "I'd love a {name} for my own collection!": '¡Me encantaría esto para mi colección: {name}!',
    "Thank you! Come back tomorrow, I'll want something else.": '¡Gracias! Vuelve mañana: querré otra cosa.',
    'Give one': 'Dar uno',
    'Oh, wonderful! Thank you!': '¡Oh, maravilloso! ¡Gracias!',
    'The museum does not have that from you.': 'El Museo no tiene eso de tu parte.',

    // ---- the plates over its things (js/ui/museum.js museumInfo)
    'Rewards to claim at the dragon': 'Recompensas por reclamar en el dragón',
    '{n} of {n2} given': '{n} de {n2} donados',
    '{n} to give': '{n} por donar',
    '{n} of {n2} bones. Rewards to claim': '{n} de {n2} huesos. Recompensas por reclamar',
    '{n} of {n2} bones': '{n} de {n2} huesos',

    // ---- a wing: its things, each given on its own
    'Rewards:': 'Recompensas:',
    'Give which {name}?': '¿Qué {name} donas?',
    'This {name} is +{n}: its upgrades go to the museum with it.': 'Tu {name} es +{n}: sus mejoras también van al museo.',
    'It goes to the museum for good. Locked cards, cards in a team or out, and cards with stars are kept.': 'Se queda en el Museo para siempre. Las cartas bloqueadas, en una formación o fuera y con estrellas se guardan.',
    '#{n} · Lv {n2}': '#{n} · Nv {n2}',
    '#{n} · golden · Lv {n2}': '#{n} · dorada · Nv {n2}',
    '#{n} · rainbow · Lv {n2}': '#{n} · arcoíris · Nv {n2}',
    // (an upgraded copy's line since 0.48.13: its golden and rainbow forms had no Spanish till 0.48.17: round 4's bug hunt, G7)
    '#{n} · golden · +{n2}': '#{n} · dorada · +{n2}',
    '#{n} · rainbow · +{n2}': '#{n} · arcoíris · +{n2}',
    'museum::Give': 'Donar',
    'museum::Choose': 'Elegir',
    'Given': 'Donado',
    'Every one you have is locked, in a team, out on an expedition or has stars.': 'Todas tus copias están bloqueadas, en una formación, de expedición o con estrellas.',
    'All in use': 'En uso',
    'Next gift, whatever it is.': 'Siguiente donación, sea cual sea.',
    'One of each, given for good. Every gift pays the same, a little more each time: claim it at the dragon. The first player to give a thing is named in the Hall of Firsts, and gets its rewards twice more.': 'Uno de cada cosa, donado para siempre. Cada donación paga lo mismo, un poco más cada vez: reclámalo en el dragón. El primer jugador que dona algo sale en el Salón de los Primeros y recibe su recompensa dos veces más.',

    // ---- the curator
    'Bring me one of everything: creatures, equipment, blessings, fish, materials, food.': 'Tráeme uno de todo: criaturas, equipo, bendiciones, peces, materiales, comida.',
    'Give each at its case. The dragon holds what every gift pays, a little more each time: claim it there.': 'Dona cada uno en su vitrina. El dragón guarda lo que paga cada donación, un poco más cada vez: reclámalo allí.',

    // ---- the dragon
    'Its bones go up as the museum fills: {n} of {n2} things given.': 'Sus huesos se montan a medida que el Museo se llena: {n} de {n2} cosas donadas.',
    'Whole at last: everything is given.': 'Por fin completo: todo está donado.',
    'Your gift {n} pays': 'Tu donación {n} paga',
    'It holds what every gift pays, whatever it is, till you claim it here: the same, and a little more each time.': 'Guarda lo que paga cada donación, sea cual sea, hasta que lo reclames aquí: lo mismo, y un poco más cada vez.',
    'Gift {n}': 'Donación {n}',

    // ---- the Hall of Firsts
    'The Hall of Firsts cannot be read now.': 'Ahora no se puede leer el Salón de los Primeros.',
    'Reading the names…': 'Leyendo los nombres…',
    'The first of everybody to give each thing': 'El primero de todos en donar cada cosa',
    'Add an email in Settings to have your name here.': 'Añade un correo en Ajustes para que tu nombre salga aquí.',
};
