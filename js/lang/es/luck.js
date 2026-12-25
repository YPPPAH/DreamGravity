// Spanish: Luck levels (the clover in the top bar, its sheet).
// Glossary: js/lang/es/core.js (Suerte, nivel de suerte, fichas, relanzar).
export const FILES = ['js/ui/screens/luck.js', 'js/game/luck.js', 'js/data/tuning/luck.js'];
export const OPS = [];
export const STRICT = true;

export default {
    // ---- the Luck sheet, and the wiki's table (js/ui/screens/luck.js)
    'Gamble': 'Apuesta',
    'Pack opened': 'Sobre abierto',
    'Upgrade try': 'Intento de mejora',
    'Regrind': 'Relanzamiento',
    'Mystery pack': 'Sobre misterioso',
    'Casino: {n} chips bet': 'Casino: {n} fichas apostadas',
    '· {n} left today': '· quedan {n} hoy',
    'casino': 'casino',
    '/ {n} casino XP left today': '/ {n} XP de casino quedan hoy',
    // a level reached: 'Luck 10! +1 Lucky Pack, +1 Pack of Packs' (js/ui/screens/luck.js luckUpText: each pack, then the line)
    'luck::+{n} {pack}': '+{n} {pack}',
    'Luck {n}! {list}': '¡Suerte {n}! {list}',
};
