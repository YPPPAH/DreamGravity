// Spanish: the Mountains and the shared mine (built on the branch `mountain`: fill this in there).
// Part B: fill it in (the steps are in js/lang/es/index.js). Follow the glossary in js/lang/es/core.js.
// (Already here: the mine's texts that show in part A's done areas, the switches, the Outpost-style plates, the
// chest's Tools and the Swift Boots, the new cards' names: put in at the merge of part A, 2026-12-25.)
export const FILES = [
    'js/data/mine.js', 'js/data/mine2.js', 'js/data/mountains.js', 'js/data/tuning/boots.js', 'js/data/tuning/mining.js',
    'js/data/tuning/pickaxes.js', 'js/game/boots.js', 'js/game/mine.js', 'js/game/minework.js', 'js/game/pickaxes.js',
    'js/ui/boots.js', 'js/ui/mine.js', 'js/ui/screens/mountains.js', 'js/ui/xpfloat.js', 'js/ui/xps.js',
];
export const OPS = ['DOWN_HIDDEN', 'mineFloor', 'mineHit', 'smelt', 'kitMake', 'minePut', 'mineDown', 'orderFill', 'orderReroll', 'scrapSell'];
export const STRICT = false;          // (true once this area is done: tests/lang.test.js then holds its files to it)

export default {
    // the owner's switches (js/data/features.js)
    'The mine (Mountains)': 'La mina (Montañas)',
    'The mine': 'La mina',
    'The mine’s lower floor': 'El piso inferior de la mina',
    'The smelter': 'La fundición',
    'The tool shed': 'El cobertizo',
    'Pickaxes at the tool shed': 'Picos en el cobertizo',
    'The order board': 'El tablón de pedidos',
    'The cart': 'La carreta',
    'The geode cutter': 'El cortador de geodas',
    // the top bar's XP and the level sheet
    'Mining': 'Minería',
    'Mining level': 'Nivel de Minería',
    'Mining XP': 'XP de Minería',
    'Fishing XP': 'XP de Pesca',
    '{name} level: {n} of {n2} XP to level {n3}': 'Nivel de {name}: {n} de {n2} XP para el nivel {n3}',
    '{name} level: the highest': 'Nivel de {name}: el máximo',
    'Your level: the highest': 'Tu nivel: el máximo',
    'Shown here': 'Se muestra aquí',
    'Shown outside the casino': 'Se muestra fuera del casino',
    'shown here': 'se muestra aquí',
    'shown outside the casino': 'se muestra fuera del casino',
    'The Mountains': 'Las Montañas',
    // the Mountains' places, their plates and notes
    'Opens at Mining level {n}': 'Abre en el nivel {n} de Minería',
    'Smelter': 'Fundición',
    'Tool shed': 'Cobertizo',
    'Order board': 'Tablón de pedidos',
    'Cart': 'Carreta',
    'Geode cutter': 'Cortador de geodas',
    'Ore and coal into ingots': 'Mineral y carbón en lingotes',
    'Supplies for the mine': 'Suministros para la mina',
    '{n} to deliver': '{n} por entregar',
    'All delivered today': 'Todo entregado hoy',
    'Sells any material': 'Vende cualquier material',
    '{n} geodes to open': '{n} geodas por abrir',
    'Opens geodes': 'Abre geodas',
    'Three orders a day': 'Tres pedidos al día',
    'Opens geodes for coins': 'Abre geodas por monedas',
    // cards: where they come from
    'Made at the Smelter': 'Hecho en la Fundición',
    'From the deep mine': 'De la mina profunda',
    'Opened in the Mountains': 'Se abre en las Montañas',
    "Made at the Mountains' smelter": 'Hecho en la fundición de las Montañas',
    "Dug up on the mine's second floor": 'Desenterrado en el segundo piso de la mina',
    'Shaken out of a stone, or dug up in the mine. The geode cutter in the Mountains opens it for {n} coins:': 'Sale al sacudir una piedra, o se desentierra en la mina. El cortador de geodas de las Montañas la abre por {n} monedas:',
    // the new cards' names
    'Copper Ingot': 'Lingote de Cobre',
    'Tin Ingot': 'Lingote de Estaño',
    'Iron Ingot': 'Lingote de Hierro',
    'Bronze Ingot': 'Lingote de Bronce',
    'Gold Ingot': 'Lingote de Oro',
    'Glass': 'Vidrio',
    'Brick': 'Ladrillo',
    'Silver Ingot': 'Lingote de Plata',
    'Mithril Ingot': 'Lingote de Mithril',
    'Anthracite': 'Antracita',
    'Silver Ore': 'Mineral de Plata',
    'Fluorite': 'Fluorita',
    'Mithril Ore': 'Mineral de Mithril',
    // the chest's Items: the pickaxe in use, the Swift Boots
    'Tools': 'Herramientas',
    '{name}: in use': '{name}: en uso',
    'Swift Boots': 'Botas Veloces',
    'Walk {n}% faster': 'Camina un {n}% más rápido',
    'Swift Boots on: you walk {n}% faster. Tap to take them off': 'Botas Veloces puestas: caminas un {n}% más rápido. Toca para quitártelas',
    'Swift Boots off. Tap to put them on': 'Botas Veloces quitadas. Toca para ponértelas',
};
