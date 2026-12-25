// Spanish: the Shop and opening packs; the packs' names. Glossary: js/lang/es/core.js.
export const FILES = ['js/ui/screens/shop.js', 'js/ui/screens/packs.js', 'js/game/shop.js', 'js/game/packs.js', 'js/data/tuning/shop.js'];
export const OPS = ['openPack', 'buyPack'];
export const STRICT = true;

export default {
    // ---- the packs (T.packs: js/data/tuning.js)
    'Starter Pack': 'Sobre Inicial',
    'Beginner Pack': 'Sobre de Principiante',
    'Advanced Pack': 'Sobre Avanzado',
    'Epic Pack': 'Sobre Épico',
    'Mutated Starter Pack': 'Sobre Inicial Mutado',
    'Mutated Beginner Pack': 'Sobre de Principiante Mutado',
    'Mutated Advanced Pack': 'Sobre Avanzado Mutado',
    'Mutated Epic Pack': 'Sobre Épico Mutado',
    'Materials Pack': 'Sobre de Materiales',
    'Advanced Materials Pack': 'Sobre de Materiales Avanzado',
    'Pack of Packs': 'Sobre de Sobres',
    'Lucky Pack': 'Sobre de la Suerte',
    // a pack or some, in a sentence ("It held a Starter Pack!"; plural pack names are not made in Spanish: "2 × Sobre Inicial")
    'a {pack}': 'un {pack}',
    'an {pack}': 'un {pack}',
    '{n} {pack}s': '{n} × {pack}',
    '{n} × {pack}': '{n} × {pack}',
    // what a pack holds ("3 creatures, 1 equipment, 1 blessing")
    '{n} creature': '{n} criatura',
    '{n} creatures': '{n} criaturas',
    '{n} equipment': '{n} de equipo',
    '{n} blessing': '{n} bendición',
    '{n} blessings': '{n} bendiciones',
    '{n} material': '{n} material',
    '{n} materials': '{n} materiales',
    '{n} card of any kind': '{n} carta de cualquier tipo',
    '{n} cards of any kind': '{n} cartas de cualquier tipo',
    'card of any kind': 'carta de cualquier tipo',
    'cards of any kind': 'cartas de cualquier tipo',

    // ---- the Shop (js/ui/screens/shop.js)
    'under 1%': 'menos del 1%',
    ' creatures': ' criaturas',
    'One extra card, in that many packs of a hundred': 'Una carta extra, en tantos sobres de cada cien',
    'Turns into the {pack} as it opens, in that many packs of a hundred': 'Se convierte en {pack} al abrirse, en tantos sobres de cada cien',
    'Turns into the {pack}: {n}%': 'Se convierte en {pack}: {n}%',
    'Sold out': 'Agotado',
    'New stock on Monday': 'Género nuevo el lunes',
    'This week: {n} of {n2}': 'Esta semana: {n} de {n2}',
    '{n} left': 'quedan {n}',
    '{n} coins short': 'faltan {n} monedas',
    'Buy a {pack}': 'Comprar {pack}',
    "Today's deal": 'Oferta del día',
    'Daily deal': 'Oferta diaria',
    '{pack}: what is in it': '{pack}: qué trae',
    '{n} days': '{n} días',
    'New stock in {time}': 'Género nuevo en {time}',

    // ---- opening packs (js/ui/screens/packs.js)
    'Open the {pack}': 'Abrir el {pack}',
    'Tap the pack to open it. {n} of these left.': 'Toca el sobre para abrirlo. Quedan {n} como este.',
    'Tap the pack to open it.': 'Toca el sobre para abrirlo.',
    'Open {n} at once': 'Abrir {n} a la vez',
    '{n} turned into a better pack as it opened!': '¡{n} se convirtió en un sobre mejor al abrirse!',
    '{n} turned into a better pack as they opened!': '¡{n} se convirtieron en un sobre mejor al abrirse!',
    'New': 'Nuevo',
    ' + {what}! In the chest.': ' + {what}. ¡En el cofre!',
    'Open next ({n} left)': 'Siguiente (quedan {n})',
    'Done': 'Listo',
    'Your first cards are in your squad.': 'Tus primeras cartas ya están en tu grupo.',
    'It held {what}!': '¡Traía {what}!',
    'Turn all over': 'Voltear todas',
    ' + {pack}! It is in the chest.': ' + {pack}. ¡Está en el cofre!',
    ' Your {pack} turned into a {pack2}!': ' ¡Tu {pack} se convirtió en {pack2}!',
    'You have no packs to open.': 'No tienes sobres por abrir.',

    // ---- the rules (js/game/packs.js, js/game/ops.js openPack, buyPack)
    'unknown pack: {id}': 'sobre desconocido: {id}',
    'That pack has nothing to give.': 'Ese sobre no tiene nada que dar.',
    'There is no such pack.': 'Ese sobre no existe.',
    'You have no pack of that kind.': 'No tienes un sobre de ese tipo.',
    'That pack is not for sale.': 'Ese sobre no está a la venta.',
    'The Shop sells the {pack} from level {n}.': 'La Tienda vende el {pack} desde el nivel {n}.',
    'You have bought all you may of that this week.': 'Ya compraste todo lo que podías de eso esta semana.',
    'You need {n} more coins.': 'Te faltan {n} monedas.',
};
