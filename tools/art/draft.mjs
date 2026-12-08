#!/usr/bin/env node
// Draft card pictures from the Claude API: it writes each picture as a drawing function, the way the
// ones in tools/art/creatures_<element>.py are written, then is shown what its code drew and improves it.
//
//   DG_AI_MODULES=<node_modules with @anthropic-ai/sdk> ANTHROPIC_API_KEY=... \
//       node tools/art/draft.mjs <briefs.json> [--rounds 3] [--model claude-opus-5-5]
//
// briefs.json: [{ "id": "storm_roc", "name": "Storm Roc", "element": "air", "rarity": "exotic",
//                 "look": "what is in the picture", "kind": "creature" }, ...]
// `kind` is creature (when left out), equipment, blessing, material (a foraged or fished material: its
// rarity is its tier, junk being the commonest) or treasure. Creatures up to Superior are real animals
// with a touch of their element; from Exotic up they are creatures of fantasy.
//
// For every creature and every round, build/drafts/ (ignored by git) gets <id>-r<n>.py, <id>-r<n>.png
// and <id>-r<n>-card.png. Nothing under assets/ or in the creature files changes: a draft worth keeping
// is copied into its creatures_<element>.py by hand, then finished there.
// The key is read from the environment and from nowhere else. It is never written anywhere.
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', '..', 'build', 'drafts');
const ELEMENTS = ['fire', 'water', 'earth', 'air'];
const PRICE = { 'claude-opus-5-5': [4, 20], 'claude-fable-5-2': [8, 40], 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.1, 0.5] };   // $ per million tokens in, out

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const rounds = Number(flag('--rounds', 3));
const model = flag('--model', 'claude-opus-5-5');
const size = flag('--size', '48x36');          // a bigger picture (a trial: 128x96): drawn whole, without scenes.py
const [W, H] = size.split('x').map(Number);
const big = size !== '48x36';
if (args.length !== 1 || !(rounds >= 1 && rounds <= 6) || !(W >= 16 && W <= 256 && H >= 12 && H <= 192 && W * 3 === H * 4)) {
    console.error('usage: node tools/art/draft.mjs <briefs.json> [--rounds 1..6] [--model id] [--size WxH, 4:3]');
    process.exit(2);
}
if (!process.env.DG_AI_MODULES) {
    console.error('Set DG_AI_MODULES to a node_modules folder that has @anthropic-ai/sdk.');
    process.exit(2);
}
const { default: Anthropic } = await import(pathToFileURL(join(process.env.DG_AI_MODULES, '@anthropic-ai', 'sdk', 'index.mjs')).href);
const client = new Anthropic();

const kindOf = (brief) => brief.kind || 'creature';
const KINDS = ['creature', 'equipment', 'blessing', 'material', 'treasure'];
const briefs = JSON.parse(await readFile(args[0], 'utf8'));
for (const b of briefs) {
    if (!/^[a-z][a-z0-9_]*$/.test(b.id || '') || !ELEMENTS.includes(b.element) || !b.name || !b.look || !KINDS.includes(kindOf(b))) {
        console.error(`a brief needs id (snake_case), name, element (${ELEMENTS.join(', ')}) and look, and its kind is ${KINDS.join(', ')}: ${JSON.stringify(b)}`);
        process.exit(2);
    }
}
await mkdir(OUT, { recursive: true });

const source = (name) => readFile(join(HERE, name), 'utf8');
const [px, sprite, scenes] = await Promise.all(['px.py', 'sprite.py', 'scenes.py'].map(source));

// The tiers whose creatures are real animals. Every tier after them is fantasy: the user's direction of 2026-12-05.
const REAL = ['junk', 'worn', 'common', 'basic', 'uncommon', 'rare', 'superior'];
const fantasy = (brief) => kindOf(brief) === 'creature' && !REAL.includes(brief.rarity || 'common');
const subject = (brief) => (kindOf(brief) === 'creature' ? 'creature' : kindOf(brief) === 'blessing' ? 'emblem' : kindOf(brief) === 'material' ? 'material' : 'object');
// the file of finished pictures shown as the standard, and the frame a draft is shown in
const examplesOf = (brief) => (kindOf(brief) === 'creature' ? `creatures_${brief.element}.py` : kindOf(brief) === 'treasure' ? 'treasures.py' : 'items.py');
const frameOf = (brief) => (kindOf(brief) === 'material' && (brief.rarity || 'junk') !== 'junk' ? `material_${brief.rarity}_a` : kindOf(brief) === 'material' ? 'junk' : brief.rarity || 'common');

const GOOD = {
    real: `- It shows a real animal with a touch of its element, and the animal is recognisable at once at this tiny size. One clear pose, a readable outline, an eye.
- The creature fills the picture: about a third to a half of its pixels, not a small figure lost in scenery.`,
    fantasy: `- It shows a creature of fantasy, not an animal that exists: a beast out of a myth or one nobody has seen, made of or wielding its element. It may borrow parts of real animals, but nobody should take it for one. It still reads at once at this tiny size: one clear pose, a readable outline, an eye.
- The creature fills the picture: about a third to a half of its pixels, not a small figure lost in scenery.`,
    equipment: `- It shows one object and nothing else: a weapon, a piece of armour or a charm, lying or standing alone, with no creature and no hand holding it. It is recognisable at once at this tiny size.
- The object fills the picture: about a fifth to a third of its pixels, set at a slant where that reads better.`,
    material: `- It shows the material itself, plainly, as the finished Charcoal, Driftwood, Pebble and Feather do: one thing or a small heap of it (a nugget, a log, a handful of berries), alone, with no creature and no hand. It is recognisable at once at this tiny size, by its shape and colours, without any text.
- The material fills the picture: about a fifth to two fifths of its pixels. Rarer tiers may shine or glow a little more; a common one is plain.`,
    treasure: `- It shows one precious object found by chance, the way the finished treasures do: alone, no creature and no hand, lit so it looks like a rare find, with a soft glow round it.
- The object fills the picture: about a fifth to a third of its pixels.`,
    blessing: `- It shows a glowing emblem inside a ring of light, the way the examples' blessings do: call _aura(...) for the light, then draw one simple emblem in the middle that says what the blessing does.
- The emblem is bold and simple: a tenth to a fifth of the picture's pixels, readable as a shape before any detail.`,
};
const rules = (brief) => (big ? bigRules(brief) : '') + `You draw the card pictures of DreamGravity, a collectible card game in pixel art. A picture is 48x36 pixels and is written as a Python function, not painted: the function builds a backdrop from scenes.py, draws the ${subject(brief)} as a Sprite on it and returns the picture. You are given the three library files and, as the standard to reach, ${kindOf(brief) === 'creature' ? 'the finished creatures of one element' : kindOf(brief) === 'treasure' ? 'the finished treasures' : 'the finished equipment, blessings and materials'}.

What makes a picture good here:
${GOOD[fantasy(brief) ? 'fantasy' : kindOf(brief) === 'creature' ? 'real' : kindOf(brief)]}
- Few colours used with intent: a base, a light and a shade for each material, a dark outline (OUT) round the ${subject(brief)}.
${kindOf(brief) === 'material' ? `- The backdrop is the place the material is found, as it is: scenes.found(<where>, v). Nothing is laid over it (no tint, halo, cloud or wind); only the material's own shadow on the ground (y 28 and below).` : `- The backdrop is quiet and of the element, and darker or paler than the ${subject(brief)} so the ${subject(brief)} stands out.`}

How to write it:
- One top-level function named exactly as the id you are given, with no arguments, returning the 48x36 picture. Helpers may be defined inside it.
- Write it like the examples: start from a ${kindOf(brief) === 'material' ? 'scenes.found(...)' : 'scenes.<element>(...)'} backdrop, build the ${subject(brief)} with Sprite (blob, line, outline, erase, img.blit, img.rect ...), then sp.onto(s, 0, 0) and return s. Everything the examples' file has at hand is at hand for you too (scenes, Sprite, E, hx, OUT, _pts and the file's other helpers and names), and math. Import nothing else, and do not read or write files.
- The picture must come out fully opaque and exactly 48x36.
- Coordinates are easy to get wrong blind. You will be shown what your code drew and asked to improve it, so look at the render honestly: say in a sentence or two what reads badly, then fix that.

Answer with the complete function in one \`\`\`python block each time, after at most a few sentences. The last python block in your answer is the one that is run.`;

// A bigger picture: the same game and standard, but the backdrop is drawn by hand, as scenes.py only fits 48x36.
const bigRules = (brief) => `IMPORTANT, this picture is a trial of a bigger size: it is ${W}x${H} pixels, not 48x36. Everything below
that says 48x36 means ${W}x${H} here. scenes.py's backdrops (and its helpers that draw into a whole picture)
are made for 48x36 and must NOT be used: draw the backdrop yourself on Img(${W}, ${H}) (rect, put, blend and the
other px.py tools) and the ${subject(brief)} with Sprite(${W}, ${H}, ox, oy, 1). Treat the examples as the style
to reach, at more detail: at this size there is room for real light and shade, texture and a deeper scene,
but it stays pixel art: hard pixels, no gradients by noise, a 1-pixel dark outline (OUT) round the
${subject(brief)}, each material a base, a light and a shade (two or three more tones on a big smooth
surface), a quiet darker backdrop with the light falling on the ${subject(brief)}. Mind the time: no per-pixel
loops over more than the whole picture a few times.

`;

const run = (cmd, argv) => new Promise((done) => {
    execFile(cmd, argv, { timeout: 60000, maxBuffer: 1 << 20 }, (err, stdout, stderr) => done({ ok: !err, out: String(stdout).trim(), err: String(stderr).trim() || (err ? String(err.message) : '') }));
});

const used = { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 };

async function ask(system, messages) {
    const stream = client.beta.messages.stream({
        model,
        max_tokens: 32000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',                       // a declined request is tried again on another model in the same call
        output_config: { effort: 'high' },
        cache_control: { type: 'ephemeral' },
        system,
        messages,
    });
    const message = await stream.finalMessage();
    used.in += message.usage.input_tokens;
    used.out += message.usage.output_tokens;
    used.cacheRead += message.usage.cache_read_input_tokens || 0;
    used.cacheWrite += message.usage.cache_creation_input_tokens || 0;
    return message;
}

async function draft(brief) {
    const file = examplesOf(brief);
    const examples = await source(file);
    const system = [
        { type: 'text', text: rules(brief) },
        { type: 'text', text: `px.py:\n\n${px}\n\nsprite.py:\n\n${sprite}\n\nscenes.py:\n\n${scenes}` },
        { type: 'text', text: `${kindOf(brief) === 'creature' ? `The finished ${brief.element} creatures` : kindOf(brief) === 'treasure' ? 'The finished treasures' : 'The finished equipment, blessings and materials'}, ${file}:\n\n${examples}` },
    ];
    const messages = [{
        role: 'user',
        content: `Draw this card.\n\nid: ${brief.id}\nname: ${brief.name}\nkind: ${kindOf(brief)}\nelement: ${brief.element}\ntier: ${brief.rarity || 'common'}${brief.source ? `\nfound: ${brief.source} (the backdrop: scenes.found('${brief.source}', v))` : ''}\nin the picture: ${brief.look}`,
    }];
    let best = null;
    for (let round = 1; round <= rounds; round++) {
        const message = await ask(system, messages);
        if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
            console.log(`${brief.id} round ${round}: stopped (${message.stop_reason})`);
            break;
        }
        messages.push({ role: 'assistant', content: message.content });
        const text = message.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
        const blocks = [...text.matchAll(/```python\n([\s\S]*?)```/g)];
        const base = join(OUT, `${brief.id}-r${round}`);
        let feedback;
        if (!blocks.length) {
            feedback = [{ type: 'text', text: 'There was no ```python block in that answer. Send the complete function in one.' }];
            console.log(`${brief.id} round ${round}: no code in the answer`);
        } else {
            await writeFile(`${base}.py`, blocks[blocks.length - 1][1]);
            const drawn = await run('python3', [join(HERE, 'draft.py'), brief.element, brief.id, `${base}.py`, base, frameOf(brief), kindOf(brief), ...(big ? [size] : [])]);
            if (drawn.ok) {
                best = round;
                console.log(`${brief.id} round ${round}: drawn, ${drawn.out}`);
                const image = async (file) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: (await readFile(file)).toString('base64') } });
                feedback = [
                    await image(`${base}.png`),
                    await image(`${base}-card.png`),
                    { type: 'text', text: `That is what your code drew: ${big ? 'the picture 4 times its size, then 2 times (about as big as on a card)' : 'the picture 8 times its size, then as it sits on a card'}. ${drawn.out}. Look at it as a player would at card size. Is it at once ${kindOf(brief) === 'material' ? 'recognisable as' : 'a'} ${brief.name}? What reads badly: the outline, the proportions, the ${kindOf(brief) === 'creature' ? 'pose' : 'shape'}, the colours against the backdrop, stray pixels? Name it briefly, then send the complete improved function.` },
                ];
            } else {
                const why = drawn.err.split('\n').slice(-12).join('\n');
                console.log(`${brief.id} round ${round}: did not draw (${why.split('\n').pop()})`);
                feedback = [{ type: 'text', text: `Your code did not draw:\n\n${why}\n\nFix it and send the complete function again.` }];
            }
        }
        if (round < rounds) messages.push({ role: 'user', content: feedback });
    }
    return { id: brief.id, best };
}

const results = await Promise.allSettled(briefs.map(draft));
results.forEach((r, i) => {
    if (r.status === 'rejected') {
        const e = r.reason;
        const kind = e instanceof Anthropic.AuthenticationError ? 'the key was not accepted'
            : e instanceof Anthropic.RateLimitError ? 'rate limited'
            : e instanceof Anthropic.APIError ? `API error ${e.status}`
            : 'failed';
        console.log(`${briefs[i].id}: ${kind}: ${e.message}`);
    } else if (r.value.best) console.log(`${r.value.id}: last good draft is round ${r.value.best}: ${join(OUT, `${r.value.id}-r${r.value.best}-card.png`)}`);
    else console.log(`${r.value.id}: no draft that draws`);
});
const [pin, pout] = PRICE[model] || [0, 0];
const cost = (used.in * pin + used.cacheWrite * pin * 1.25 + used.cacheRead * pin * 0.1 + used.out * pout) / 1e6;
console.log(`tokens: ${used.in} in, ${used.cacheWrite} cached, ${used.cacheRead} read from cache, ${used.out} out${pin ? `; about $${cost.toFixed(2)}` : ''}`);
process.exit(results.some((r) => r.status === 'rejected') ? 1 : 0);
