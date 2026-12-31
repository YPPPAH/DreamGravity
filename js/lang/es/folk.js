// Spanish: the townsfolk walking about the maps, their jobs of the day (requests and small quests) and their window.
// Glossary: js/lang/es/core.js. The townsfolk are "vecinos", a request an "encargo", a quest a "recado"/"tarea".
export const FILES = ['js/ui/folk.js', 'js/game/folk.js', 'js/data/tuning/folk.js', 'js/game/bonus.js', 'js/ui/bonus.js', 'js/data/tuning/bonus.js'];
export const OPS = ['folkGive', 'folkClaim'];
export const STRICT = true;

/** Texts the scanner finds that stay as they are: the townsfolk's names. */
export const KEEP = ['Rosa', 'Bram', 'Marina', 'Dusty', 'Hazel', 'Tom', 'Quill', 'Pip', 'Iris', 'Otto'];

export default {
    // ---- the switch (js/data/features.js)
    'Townsfolk': 'Vecinos',
    // ---- who they are (js/data/tuning/folk.js)
    'Baker': 'Panadera',
    'Gardener': 'Jardinero',
    'Sailor': 'Marinera',
    'Miner': 'Minero',
    'Herbalist': 'Herbolaria',
    'Postman': 'Cartero',
    'Professor': 'Profesor',
    'Kid': 'Niña',
    'Painter': 'Pintora',
    'Night guard': 'Sereno',
    // ---- what they say when they have nothing for the player
    'Fresh bread at dawn, every day.': 'Pan recién hecho al alba, cada día.',
    'The oven never sleeps!': '¡El horno nunca duerme!',
    'The roses are coming along nicely.': 'Las rosas van muy bien.',
    'Mind the flower beds!': '¡Cuidado con los parterres!',
    'The wind is good today.': 'Hoy sopla buen viento.',
    'I\'ve sailed every water there is.': 'He navegado todas las aguas que hay.',
    'Deeper is darker, and richer.': 'Cuanto más hondo, más oscuro y más rico.',
    'Watch your head in the mine.': 'Cuidado con la cabeza en la mina.',
    'Every leaf heals something.': 'Cada hoja cura algo.',
    'The forest is generous today.': 'Hoy el bosque es generoso.',
    'Letters, letters, letters!': '¡Cartas, cartas y más cartas!',
    'My feet know every road.': 'Mis pies conocen todos los caminos.',
    'Knowledge is the best treasure.': 'El saber es el mejor tesoro.',
    'Have you read the Library\'s books?': '¿Has leído los libros de la Biblioteca?',
    'Have you seen the Giant? It\'s huge!': '¿Has visto al Gigante? ¡Es enorme!',
    'Race you to the fountain!': '¡Te echo una carrera hasta la fuente!',
    'I found a shiny pebble today.': 'Hoy he encontrado una piedrecita brillante.',
    'The light is lovely today.': 'Hoy la luz es preciosa.',
    'I\'m painting the town hall.': 'Estoy pintando el Ayuntamiento.',
    'Have you been to the Museum?': '¿Has ido al Museo?',
    'All quiet tonight.': 'Todo tranquilo esta noche.',
    'Mind the fireflies, they tickle.': 'Cuidado con las luciérnagas, hacen cosquillas.',
    'Off to bed, the sun is coming.': 'A la cama, que sale el sol.',
    // ---- their window (js/ui/folk.js)
    'Request': 'Encargo',
    'Could you bring me these? I\'ll make it worth your while.': '¿Me traerías esto? Te compensaré bien.',
    'I have a little task for you, if you have the time.': 'Tengo una tarea para ti, si tienes tiempo.',
    // (the Deliver button's tooltip, a request's things held)
    'Give {n} {name} to {who}': 'Da {n} × {name} a {who}',
    // ---- a job not done (js/game/ops.js folkGive, folkClaim)
    'There is nobody of that name.': 'No hay nadie con ese nombre.',
    '{name} has gone home for the night.': '{name} se ha ido a casa a dormir.',
    '{name} has nothing for you today.': '{name} no tiene nada para ti hoy.',
    '{name} thanks you again. Come back tomorrow!': '{name} te da las gracias otra vez. ¡Vuelve mañana!',
    '{task}: {n} of {goal}.': '{task}: {n} de {goal}.',
};
