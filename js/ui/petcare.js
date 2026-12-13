// The player's own pet in the world (js/game/pets.js): a tap on it feeds it if it is hungry and there is food, and pats it
// once a day for a gift (hearts rise); hungry with no food, it says where food is. Keeps what others see of it in step as
// it grows hungry (no move marks that: the time does).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { PETS } from '../data/pets.js';
import { following, isFed, mayPat } from '../game/pets.js';
import { num } from './dom.js';
import { now } from './platform.js';

/** @param {{ ui, store, world: () => any, dressed: () => void, trial?: () => string | null }} o  (the world calls `tap`: its onAnimal; `trial`: a pet of the shop on trial) */
export function createPetCare({ ui, store, world, dressed, trial = () => null }) {
    function tap() {
        if (trial()) { ui.toast(`Pay the keeper and the ${PETS[trial()].name} is yours.`); return; }
        const s = store.save, pet = following(s);
        if (!pet) return;
        const name = PETS[pet].name;
        let fed = false;
        if (!isFed(s, pet, now())) {
            if (!(s.pets.food > 0)) { ui.toast(`Your ${name} is hungry. Pet food is at the pet shop, at the Plaza.`); return; }
            const r = ui.act({ type: 'petFeed' });
            if (!r) return;
            fed = true;
            const grown = r.grown;
            if (!mayPat(store.save, now())) {
                ui.toast(grown ? `Your ${name} is grown! Its tag gives ${T.pets.bonus.grown}% now.` : `Fed. ${num(store.save.pets.food)} meals left.`);
                world().hearts();
                return;
            }
            if (grown) ui.toast(`Your ${name} is grown! Its tag gives ${T.pets.bonus.grown}% now.`);
        }
        world().hearts();
        if (!mayPat(store.save, now())) return;
        const r = ui.act({ type: 'petPat' });
        if (!r) return;
        const g = r;
        const what = g.coins ? `${num(g.coins)} coins` : g.pack ? `a ${T.packs[g.pack].name}` : `a find: ${CARDS[g.material].name}`;
        ui.toast(`${fed ? 'Fed and patted' : 'Patted'}: your ${name} brought ${what}.`);
    }
    // fed turns hungry with time alone: what is drawn (and sent to the others) follows
    setInterval(dressed, 30000);
    return { tap };
}
