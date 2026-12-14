// The player's own pet in the world (js/game/pets.js): a tap on it feeds it if it is hungry and there is food (the best meal
// there is: it eats from a dish), and pats it once a day for a gift, better after better food (it hops, hearts and the gift rise); hungry with no food, it says where food is. Keeps what others see of it in step as
// it grows hungry (no move marks that: the time does).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { PETS } from '../data/pets.js';
import { following, isFed, mayPat, mealsOf } from '../game/pets.js';
import { num } from './dom.js';
import { now } from './platform.js';

/** @param {{ ui, store, world: () => any, dressed: () => void, trial?: () => string | null }} o  (the world calls `tap`: its onAnimal; `trial`: a pet of the shop on trial) */
export const MEAL_NAMES = { plain: 'Pet food', kibble: 'Kibble', berry_mash: 'Berry mash', apple_crunch: 'Apple crunch', honey_treat: 'Honey treat' };

/** What a gift is, as a picture rising over the pet ([src, w, h] in art pixels) and in words. */
const giftShown = (g) => (g.pack ? [[`assets/pack/${g.pack}.png`, 10, 13], `a ${T.packs[g.pack].name}`]
    : [[`assets/art/${g.material}.png`, 16, 12, true], CARDS[g.material].name]);

export function createPetCare({ ui, store, world, dressed, trial = () => null }) {
    let busy = false;
    async function tap() {
        if (trial()) { ui.toast(`Pay the keeper and the ${PETS[trial()].name} is yours.`); return; }
        const s = store.save, pet = following(s);
        if (!pet || busy) return;
        const name = PETS[pet].name;
        let fed = null;
        if (!isFed(s, pet, now())) {
            if (!mealsOf(s)) { ui.toast(`Your ${name} is hungry. Pet food is at the pet shop, at the Plaza.`); return; }
            const r = ui.act({ type: 'petFeed' });
            if (!r) return;
            fed = r;
            busy = true;
            await world().eat(r.meal);                   // (it eats from its dish first: then the hearts, the hop, the gift)
            busy = false;
            if (r.grown) ui.toast(`Your ${name} is grown! Its tag gives ${T.pets.bonus.grown}% now.`);
        }
        world().hearts();
        if (!mayPat(store.save, now())) {
            world().brought(null);
            if (fed && !fed.grown) ui.toast(`${MEAL_NAMES[fed.meal]}. ${num(mealsOf(store.save))} meals left.`);
            return;
        }
        const g = ui.act({ type: 'petPat' });
        if (!g) return;
        const [pic, what] = giftShown(g);
        world().brought(...pic);
        ui.toast(`${fed ? `${MEAL_NAMES[fed.meal]}, then a pat` : 'Patted'}: your ${name} brought ${what}.`);
    }
    // fed turns hungry with time alone: what is drawn (and sent to the others) follows
    setInterval(dressed, 30000);
    return { tap };
}
