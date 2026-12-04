// Fetches every picture the game can show as soon as it starts, and keeps them in memory, so a card
// that is opened or turned over appears at once instead of waiting for its pictures to arrive.
import { T } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { OUTPOST } from '../data/outpost.js';
import { WORLDMAP } from '../data/worldmap.js';
import { SCENES, sceneArt } from './scenes.js';

const ICONS = ['arrow', 'arrow-strong', 'arrow-weak', 'coin', 'dmg', 'hp', 'xp', 'pack', 'gear', 'elder', 'star', 'kind-creature', 'kind-equipment', 'kind-blessing',
    'st-boost', 'st-burn', 'st-regen', 'st-shield', 'st-stun', 'st-taunt', 'st-weaken'];

const kept = [];                              // holding the images keeps the browser from dropping them

export function preloadImages() {
    const urls = [
        ...CARD_IDS.flatMap((id) => [`assets/art/${id}.png`, `assets/sil/${id}.png`]),
        ...[...new Set(CARD_IDS.map((id) => CARDS[id].rarity))].map((r) => `assets/frame/${r}.png`),
        ...Object.keys(T.packs).map((id) => `assets/pack/${id}.png`),
        ...ICONS.map((name) => `assets/icon/${name}.png`),
        ...T.elements.flatMap((el) => [`assets/icon/el-${el}.png`, `assets/icon/el-${el}-lg.png`]),
        'assets/card-back.png',
        // the outpost itself is on screen from the start; these are the pictures that show up later
        ...Object.values(OUTPOST.places).map((p) => p.open).filter(Boolean).map((name) => `assets/world/${name}.png`),
        ...Object.keys(OUTPOST.minis).map((id) => `assets/mini/${id}.png`),
        ...(OUTPOST.farm.dummySize ? ['assets/world/dummy.png'] : []),
        ...OUTPOST.hero.looks.map((look) => `assets/world/hero-${look}.png`),      // the cloaks other players wear
        // the Plaza is one step away: its pictures are fetched ahead, so it is there at once
        ...[SCENES.plaza.ground, SCENES.plaza.front, SCENES.plaza.tile, ...Object.values(SCENES.plaza.places).map((p) => p.sprite), ...SCENES.plaza.props.map((p) => p.sprite)].map((name) => sceneArt(SCENES.plaza, name)),
        'assets/map/ground.png', ...Object.keys(WORLDMAP.places).map((id) => `assets/map/${id}.png`),        // the world map
    ];
    for (const url of urls) {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        img.decode?.().catch(() => {});       // have it ready to draw, not only downloaded
        kept.push(img);
    }
    return urls.length;
}
