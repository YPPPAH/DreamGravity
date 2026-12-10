// Fetches every picture the game can show as soon as it starts, and keeps them in memory, so a card
// that is opened or turned over appears at once instead of waiting for its pictures to arrive.
import { T } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { OUTPOST } from '../data/outpost.js';
import { WORLDMAP } from '../data/worldmap.js';
import { SCENES, sceneArt } from './scenes.js';

const ICONS = ['arrow', 'arrow-strong', 'arrow-weak', 'coin', 'dmg', 'hp', 'xp', 'pxp', 'pack', 'gear', 'elder', 'star', 'kind-creature', 'kind-equipment', 'kind-blessing',
    'st-boost', 'st-burn', 'st-regen', 'st-shield', 'st-stun', 'st-taunt', 'st-weaken'];

const kept = [];                              // holding the images keeps the browser from dropping them

export function preloadImages() {
    const urls = [
        ...CARD_IDS.flatMap((id) => [`assets/art/${id}.png`, `assets/sil/${id}.png`]),
        ...[...new Set(CARD_IDS.map((id) => CARDS[id].rarity))].map((r) => `assets/frame/${r}.png`),
        ...Object.keys(T.packs).map((id) => `assets/pack/${id}.png`),
        ...ICONS.map((name) => `assets/icon/${name}.png`),
        ...[...T.elements, 'any'].flatMap((el) => [`assets/icon/el-${el}.png`, `assets/icon/el-${el}-lg.png`]),
        'assets/card-back.png',
        // the outpost itself is on screen from the start; these are the pictures that show up later
        ...Object.values(OUTPOST.places).map((p) => p.open).filter(Boolean).map((name) => `assets/world/${name}.png`),
        ...Object.keys(OUTPOST.minis).map((id) => `assets/mini/${id}.png`),
        ...(OUTPOST.farm.dummySize ? ['assets/world/dummy.png'] : []),
        ...OUTPOST.hero.looks.map((look) => `assets/world/hero-${look}.png`),      // the cloaks other players wear
        // the Plaza and the Library are a step away: their pictures are fetched ahead, so they are there at once
        ...[SCENES.cave, SCENES.plaza, SCENES.library, SCENES.casino, SCENES.casinoup, SCENES.forest].flatMap((scene) => [scene.ground, scene.front, scene.tile, ...Object.values(scene.places).map((p) => p.sprite), ...scene.props.map((p) => p.sprite)].map((name) => sceneArt(scene, name))),
        'assets/map/ground.png', ...Object.keys(WORLDMAP.places).map((id) => `assets/map/${id}.png`),        // the world map
    ];
    for (const url of new Set(urls)) {          // (the Forest's trees are a few pictures used many times)
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        img.decode?.().catch(() => {});       // have it ready to draw, not only downloaded
        kept.push(img);
    }
    return new Set(urls).size;
}
