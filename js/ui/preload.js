// Fetches every picture the game can show as soon as it starts, and keeps them in memory, so a card
// that is opened or turned over appears at once instead of waiting for its pictures to arrive.
import { T } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { OUTPOST } from '../data/outpost.js';
import { WORLDMAP } from '../data/worldmap.js';
import { SCENES, sceneArt } from './scenes.js';
import { frameOf } from './card.js';

const ICONS = ['arrow', 'arrow-strong', 'arrow-weak', 'coin', 'dmg', 'hp', 'xp', 'pxp', 'pack', 'gear', 'elder', 'star', 'kind-creature', 'kind-equipment', 'kind-blessing',
    'st-boost', 'st-burn', 'st-regen', 'st-shield', 'st-stun', 'st-taunt', 'st-weaken'];

const kept = [];                              // holding the images keeps the browser from dropping them
// how many are fetched at a time (all at once is a burst the browser need not take)
const AT_ONCE = 16;

export function preloadImages() {
    const urls = [
        // (not the outlines of cards not found yet, assets/sil: small, only in the index's grids, and with them over
        // 1,400 pictures were more than the browser would take after a few quick reloads, 2026-12-13)
        ...CARD_IDS.map((id) => `assets/art/${id}.png`),
        ...[...new Set(CARD_IDS.map((id) => frameOf(CARDS[id])))].map((name) => `assets/frame/${name}.png`),        // (the frames the cards wear: js/ui/card.js)
        ...Object.keys(T.packs).map((id) => `assets/pack/${id}.png`),
        ...ICONS.map((name) => `assets/icon/${name}.png`),
        ...[...T.elements, 'any'].flatMap((el) => [`assets/icon/el-${el}.png`, `assets/icon/el-${el}-lg.png`]),
        'assets/card-back.png',
        // the outpost itself is on screen from the start; these are the pictures that show up later
        ...Object.values(OUTPOST.places).map((p) => p.open).filter(Boolean).map((name) => `assets/world/${name}.png`),
        ...Object.keys(OUTPOST.minis).map((id) => `assets/mini/${id}.png`),
        ...(OUTPOST.farm.dummySize ? ['assets/world/dummy.png'] : []),
        // the Plaza and the Library are a step away: their pictures are fetched ahead, so they are there at once
        ...[SCENES.cave, SCENES.plaza, SCENES.library, SCENES.casino, SCENES.casinoup, SCENES.clothes, SCENES.forest].flatMap((scene) => [scene.ground, scene.front, scene.tile, ...Object.values(scene.places).map((p) => p.sprite), ...scene.props.map((p) => p.sprite)].map((name) => sceneArt(scene, name))),
        'assets/clothes/hat-none.png', 'assets/clothes/cape-none.png',
        'assets/map/ground.png', ...Object.keys(WORLDMAP.places).map((id) => `assets/map/${id}.png`),        // the world map
    ];
    const queue = [...new Set(urls)];          // (the Forest's trees are a few pictures used many times)
    const next = () => {
        const url = queue.shift();
        if (!url) return;
        const img = new Image();
        img.decoding = 'async';
        img.onload = img.onerror = () => { img.onload = img.onerror = null; next(); };
        img.src = url;
        img.decode?.().catch(() => {});       // have it ready to draw, not only downloaded
        kept.push(img);
    };
    const n = queue.length;
    for (let i = 0; i < AT_ONCE; i++) next();
    return n;
}
