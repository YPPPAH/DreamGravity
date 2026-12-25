// Stardust, the Magic shop's money (the rules: js/game/magic.js). The shop's three tables open their panels in its room
// (js/ui/magictables.js); what is left here is Stardust's icon, drawn everywhere it is paid or won.
import { h } from '../dom.js';

/** Stardust, drawn: a small star of its own colour (no picture file: css/magic.css .dust-ico). */
export const dustIcon = () => h('span', { class: 'dust-ico', 'aria-hidden': 'true' });
