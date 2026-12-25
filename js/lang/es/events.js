// Spanish: events: the Winter event and its shop, the advent calendar, the Christmas present, gifts lying about.
// Glossary: js/lang/es/core.js. The event's currency is "copos de nieve" (lowercase in running text, as the English).
export const FILES = ['js/ui/screens/event.js', 'js/ui/screens/advent.js', 'js/ui/screens/present.js', 'js/ui/gifts.js',
    'js/game/event.js', 'js/game/advent.js', 'js/game/present.js', 'js/data/tuning/event.js', 'js/data/gift-spots.js'];
export const OPS = ['openAdvent', 'openPresent', 'pickGift', 'eventBuy'];
export const STRICT = true;

export default {
    // ---- the event's currency (js/data/tuning/event.js), also on the Event Shop's place line ("120 snowflakes")
    'Snowflakes': 'Copos de nieve',
    'snowflakes': 'copos de nieve',
    '{n} snowflakes': '{n} copos de nieve',
    '1 snowflakes': '1 copo de nieve',

    // ---- the Event Shop (js/ui/screens/event.js)
    'Santa Hat': 'Gorro de Papá Noel',
    'The Event Shop is closed until the next event.': 'La Tienda del evento está cerrada hasta el próximo evento.',
    'Bought {n} × {item}': 'Compraste {n} × {item}',
    'event::Owned': 'Comprado',        // (the hat or a relic: 'Owned' alone is the fishing shop's rod, Tuya)
    'This week': 'Esta semana',          // ('{n} short' is the night market's: js/lang/es/night.js)
    'Buy: {item}': 'Comprar: {item}',
    'Buy {n} ·': 'Comprar {n} ·',
    'Buy {n}: {n2} {currency}': 'Comprar {n}: {n2} {currency}',
    'Ends in {time}': 'Termina en {time}',
    // the rules' (js/game/ops.js eventBuy, pickGift)
    'The event shop is closed.': 'La tienda del evento está cerrada.',
    'You have it already.': 'Ya lo tienes.',
    'You need {n} more {currency}.': 'Te faltan {n} {currency}.',
    'That cannot be bought.': 'Eso no se puede comprar.',
    'There are no gifts now.': 'Ahora no hay regalos.',
    'There is no such gift.': 'Ese regalo no existe.',

    // ---- the advent calendar (js/ui/screens/advent.js; js/game/ops.js openAdvent)
    'The advent calendar is closed. It opens in December.': 'El calendario de Adviento está cerrado. Abre en diciembre.',
    'Day {n}': 'Día {n}',
    'Day {n}: opened, {pack}': 'Día {n}: abierto, {pack}',
    'Day {n}: opened,': 'Día {n}: abierto,',
    'Day {n}: open it': 'Día {n}: ábrelo',
    'Day {n}: not yet': 'Día {n}: aún no',
    'The advent calendar is not open today.': 'El calendario de Adviento no está abierto hoy.',
    'The advent calendar opens at level {n}.': 'El calendario de Adviento abre en el nivel {n}.',
    'The calendar has no such door.': 'El calendario no tiene esa puerta.',
    'That door cannot be opened yet.': 'Esa puerta aún no se puede abrir.',
    'You have opened that door.': 'Ya abriste esa puerta.',

    // ---- the Christmas present (js/ui/screens/present.js; js/game/ops.js openPresent)
    'Next {n} December': 'El próximo {n} de diciembre',
    '{n} December': '{n} de diciembre',
    'The present opens on {n} December.': 'El regalo se abre el {n} de diciembre.',
    "You have opened this year's present.": 'Ya abriste el regalo de este año.',
};
