#!/usr/bin/env node
// Draft card pictures from the Claude API: it writes each picture as a drawing function, the way the
// ones in tools/art/creatures_<element>.py are written, then is shown what its code drew and improves it.
//
//   DG_AI_MODULES=<node_modules with @anthropic-ai/sdk> ANTHROPIC_API_KEY=... \
//       node tools/art/draft.mjs <briefs.json> [--rounds 3] [--model claude-opus-5-5]
//
// briefs.json: [{ "id": "storm_roc", "name": "Storm Roc", "element": "air", "rarity": "exotic",
//                 "look": "what is in the picture" }, ...]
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
if (args.length !== 1 || !(rounds >= 1 && rounds <= 6)) {
    console.error('usage: node tools/art/draft.mjs <briefs.json> [--rounds 1..6] [--model id]');
    process.exit(2);
}
if (!process.env.DG_AI_MODULES) {
    console.error('Set DG_AI_MODULES to a node_modules folder that has @anthropic-ai/sdk.');
    process.exit(2);
}
const { default: Anthropic } = await import(pathToFileURL(join(process.env.DG_AI_MODULES, '@anthropic-ai', 'sdk', 'index.mjs')).href);
const client = new Anthropic();

const briefs = JSON.parse(await readFile(args[0], 'utf8'));
for (const b of briefs) {
    if (!/^[a-z][a-z0-9_]*$/.test(b.id || '') || !ELEMENTS.includes(b.element) || !b.name || !b.look) {
        console.error(`a brief needs id (snake_case), name, element (${ELEMENTS.join(', ')}) and look: ${JSON.stringify(b)}`);
        process.exit(2);
    }
}
await mkdir(OUT, { recursive: true });

const source = (name) => readFile(join(HERE, name), 'utf8');
const [px, sprite, scenes] = await Promise.all(['px.py', 'sprite.py', 'scenes.py'].map(source));

const RULES = `You draw the card pictures of DreamGravity, a collectible card game in pixel art. A picture is 48x36 pixels and is written as a Python function, not painted: the function builds a backdrop from scenes.py, draws the creature as a Sprite on it and returns the picture. You are given the three library files and, as the standard to reach, the finished creatures of one element.

What makes a picture good here:
- It shows a real animal with a touch of its element, and the animal is recognisable at once at this tiny size. One clear pose, a readable outline, an eye.
- The creature fills the picture: about a third to a half of its pixels, not a small figure lost in scenery.
- Few colours used with intent: a base, a light and a shade for each material, a dark outline (OUT) round the creature.
- The backdrop is quiet and of the element, and darker or paler than the creature so the creature stands out.

How to write it:
- One top-level function named exactly as the id you are given, with no arguments, returning the 48x36 picture. Helpers may be defined inside it.
- Write it like the examples: start from a scenes.<element>(...) backdrop, build the creature with Sprite (blob, line, outline, erase, img.blit, img.rect ...), then sp.onto(s, 0, 0) and return s. Everything the examples' file has at hand is at hand for you too (scenes, Sprite, E, hx, blend, OUT, _pts, _recolour, _paint and the file's other helpers), and math. Import nothing else, and do not read or write files.
- The picture must come out fully opaque and exactly 48x36.
- Coordinates are easy to get wrong blind. You will be shown what your code drew and asked to improve it, so look at the render honestly: say in a sentence or two what reads badly, then fix that.

Answer with the complete function in one \`\`\`python block each time, after at most a few sentences. The last python block in your answer is the one that is run.`;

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
    const examples = await source(`creatures_${brief.element}.py`);
    const system = [
        { type: 'text', text: RULES },
        { type: 'text', text: `px.py:\n\n${px}\n\nsprite.py:\n\n${sprite}\n\nscenes.py:\n\n${scenes}` },
        { type: 'text', text: `The finished ${brief.element} creatures, creatures_${brief.element}.py:\n\n${examples}` },
    ];
    const messages = [{
        role: 'user',
        content: `Draw this card.\n\nid: ${brief.id}\nname: ${brief.name}\nelement: ${brief.element}\ntier: ${brief.rarity || 'common'}\nin the picture: ${brief.look}`,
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
            const drawn = await run('python3', [join(HERE, 'draft.py'), brief.element, brief.id, `${base}.py`, base, brief.rarity || 'common']);
            if (drawn.ok) {
                best = round;
                console.log(`${brief.id} round ${round}: drawn, ${drawn.out}`);
                const image = async (file) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: (await readFile(file)).toString('base64') } });
                feedback = [
                    await image(`${base}.png`),
                    await image(`${base}-card.png`),
                    { type: 'text', text: `That is what your code drew: the picture 8 times its size, then as it sits on a card. ${drawn.out}. Look at it as a player would at card size. Is it at once a ${brief.name}? What reads badly: the outline, the proportions, the pose, the colours against the backdrop, stray pixels? Name it briefly, then send the complete improved function.` },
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
