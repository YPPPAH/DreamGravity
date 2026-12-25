// Spanish: rare messages: a save that cannot be read, a broken card. Glossary: js/lang/es/core.js (a save is a "partida").
export const FILES = ['js/game/save.js'];
export const OPS = [];
export const STRICT = true;

export default {
    // ---- a save that cannot be used (js/game/save.js validate, migrate): the message, and each reason in it
    'This save cannot be used: {why}.': 'Esta partida no se puede usar: {why}.',
    'This save cannot be used: it is from before card numbers were shared, when everyone started again.': 'Esta partida no se puede usar: es de antes de que los números de las cartas fueran compartidos, cuando todos empezaron de nuevo.',
    'it is not a save': 'no es una partida',
    'its version is not supported': 'su versión no es compatible',
    'the seed is missing': 'falta la semilla',
    'the coin count is broken': 'la cuenta de monedas está rota',
    '"{field}" is missing': 'falta "{field}"',
    'the squad is broken': 'el grupo está roto',
    'the expeditions are broken': 'las expediciones están rotas',
    'it holds an unknown card ({id})': 'tiene una carta desconocida ({id})',
    'card {id} has broken XP': 'la carta {id} tiene la XP rota',
    'card {id} is mislabelled': 'la carta {id} está mal etiquetada',
    'card {id} has no quality': 'la carta {id} no tiene calidad',
    'two of its cards are {id}': 'dos de sus cartas son {id}',
    'the clock is broken': 'el reloj está roto',
    'the progress is broken': 'el progreso está roto',
    'it is not readable': 'no se puede leer',
    'it is not a DreamGravity save': 'no es una partida de DreamGravity',
    'it comes from a newer version of the game': 'viene de una versión más nueva del juego',
    'the step from version {n} is broken': 'el paso desde la versión {n} está roto',
};
