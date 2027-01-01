// Spanish: the travelling merchants. Glossary: js/lang/es/core.js.
export const FILES = ['js/ui/merchants.js', 'js/ui/screens/merchant.js', 'js/game/merchant.js', 'js/data/merchant-spots.js',
    'js/data/tuning/merchants.js'];
export const OPS = ['merchantTrade'];
export const STRICT = true;

/** Texts the scanner finds that are code: a notice's key. */
export const KEEP = ['merchant:{}:{}'];

export default {
    // ---- the merchants (T.merchants: js/data/tuning/merchants.js)
    'Pack Peddler': 'Buhonero de Sobres',
    'Fishmonger': 'Pescadero',
    'Collector': 'Coleccionista',
    'Curio Dealer': 'Anticuario',

    // ---- a merchant came: the banner and the bell's notice (js/ui/merchants.js)
    'the Outpost': 'el Puesto',
    'the Plaza': 'la Plaza',
    'the Forest': 'el Bosque',
    'the Lake': 'el Lago',
    'the River': 'el Río',
    'In {place}': 'En {place}',
    // (under the merchant's name: "BUHONERO DE SOBRES / ¡está aquí, en la Plaza!")
    'is here in {place}!': '¡está aquí, en {place}!',
    'was seen in {place}.': 'apareció en {place}.',

    // ---- the merchant's stall (js/ui/screens/merchant.js)
    'Packs, for coins. Some you will not find in any shop.': 'Sobres por monedas. Algunos no los encontrarás en ninguna tienda.',
    'Fish wanted! Your catch, for packs and more.': '¡Se buscan peces! Tu pesca, por sobres y más.',
    'Found something? Trade it up for something rarer.': '¿Encontraste algo? Cámbialo por algo más raro.',
    'Rare things, for coins and rare things.': 'Cosas raras, por monedas y cosas raras.',
    'The merchant has moved on. Another will come.': 'El mercader se fue. Ya vendrá otro.',
    'Leaves in {time}': 'Se va en {time}',
    'Rare find': 'Hallazgo raro',
    // (the Golden Balance held: the sign's hint, "Balanza Dorada: 25% menos")
    '{name}: {n}% less': '{name}: {n}% menos',
    'A mystery pack': 'Un sobre sorpresa',
    // (a material of a rarity, or fish of one: the rarity in brackets, as a variation is on a card's name)
    'A random {tier} material': 'Un material al azar ({tier})',
    '{n} {tier} fish': '{n} peces ({tier})',
    '1 {tier} fish': '1 pez ({tier})',
    '{n} {tier} material': '{n} material ({tier})',
    '{n} {tier} materials': '{n} materiales ({tier})',
    // (bait: how many, and its name; only the merchant's screen asks for it: js/ui/screens/merchant.js gotName)
    'bait::{n} {bait}': '{n} {bait}',
    // (the one pack a trade takes: '1 Starter Pack'; more are '{n} {pack}s', packs.js)
    'merchant::{n} {pack}': '{n} × {pack}',
    '{n} held': 'tienes {n}',
    'Buy x{n}': 'Comprar x{n}',
    // (a merchant's button holds the verb and how many are left: "Cambiar", short; "hay 3", not "quedan 3")
    'merchant::Trade': 'Cambiar',
    'stock::{n} left': 'hay {n}',
    'Trade x{n}': 'Cambiar x{n}',
    'Buy: {what}': 'Comprar: {what}',
    'Trade for: {what}': 'Cambiar por: {what}',
    'You do not have enough': 'No tienes suficiente',
    // what a trade gave (a toast)
    'They were: {list} In the chest.': 'Eran: {list}. Están en el cofre.',
    'It was a {pack}! In the chest.': '¡Era un {pack}! Está en el cofre.',
    '{what}: in your tackle at the Lake.': '{what}: en tus aparejos, en el Lago.',
    '{what} x{n}: in your tackle at the Lake.': '{what} x{n}: en tus aparejos, en el Lago.',
    // (a thing's name may be either gender: "se usa", not "úsalo")
    '{what}: use it from the chest, under Items.': '{what}: se usa desde el cofre, en Objetos.',
    '{what} x{n}: use it from the chest, under Items.': '{what} x{n}: se usan desde el cofre, en Objetos.',
    '{what}: it is in the chest.': '{what}: está en el cofre.',
    '{what} x{n}: it is in the chest.': '{what} x{n}: están en el cofre.',
    // the cards a trade gave, face down
    'Turn them over': 'Voltearlas',
    'Turn it over': 'Voltearla',
    '{name}: for you': '{name}: para ti',
    // picking the fish or materials to give
    'Pick {n} {tier} fish': 'Elige {n} peces ({tier})',
    'Pick 1 {tier} fish': 'Elige 1 pez ({tier})',
    'Pick {n} {tier} material': 'Elige {n} material ({tier})',
    'Pick {n} {tier} materials': 'Elige {n} materiales ({tier})',
    'You get: {what}. Tap a card to give one more of it, − for one less.': 'Recibes: {what}. Toca una carta para dar una más de ella, − para una menos.',
    'your last': 'tus últimas',
    'Trade {n} of {n2}': 'Cambiar {n} de {n2}',
    // (the pick made as the server would make it, to change by hand after)
    'Auto pick': 'Autoselección',
    'Picks the cheapest fish': 'Elige los peces más baratos',
    'Picks the ones you have most of': 'Elige los que más tienes',

    // ---- the rules (js/game/ops.js merchantTrade)
    'The merchant has moved on.': 'El mercader se fue.',
    'The travelling merchants come to you from level {n}.': 'Los mercaderes ambulantes vienen a ti desde el nivel {n}.',
    'The merchant has no such thing for you.': 'El mercader no tiene eso para ti.',
    'You have taken all you may of that.': 'Ya tomaste todo lo que podías de eso.',
    'That is not a number of times.': 'Eso no es un número de veces.',
    'You may take that {n} more times.': 'Puedes tomarlo {n} veces más.',
    'You may take that 1 more time.': 'Puedes tomarlo 1 vez más.',
    'You need {n} {pack}s.': 'Necesitas {n} × {pack}.',
    'You need 1 {pack}.': 'Necesitas 1 × {pack}.',
    'Those are not cards to trade.': 'Esas no son cartas para cambiar.',
    'Those cards are not what the merchant asks for.': 'Esas cartas no son las que pide el mercader.',
    'You do not have enough to trade.': 'No tienes suficiente para cambiar.',
    'You have it already.': 'Ya lo tienes.',
};
