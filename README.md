# DreamGravity

A 2D card game for the browser. Collect creature cards from packs, build a squad of three, and fight
turn-based battles. First build: single-player, saved in your browser.

## Play it

The game is a folder of plain files with no build step. It only needs to be served over HTTP:

```
python3 -m http.server 8123 --directory /path/to/this/folder
```

Then open `http://localhost:8123`. Any static web host works the same way (all links are relative).

## How the game works

There are three ways to play, and each gives something different:

| Mode | Counts when | Gives |
|---|---|---|
| Farm | All the time once started, also while the game is closed (up to 8 hours per absence) | XP for your squad and coins, from one Auto fight straight after another. Coins buy packs. |
| Expeditions | Spare creatures are sent away for 30 minutes to 8 hours | One equipment or blessing per creature, of its element. Longer trips find more Rares. |
| Trail and Daily Hunt | You fight yourself | Starter Packs: one per new stage, two per boss, one for the Daily Hunt |

- **Cards.** 52 cards: for each of Fire, Water, Earth and Air, five Common creatures and a Rare one,
  three Common equipment and a Rare one, and three blessings. Every card you get rolls its own stats inside its design's range. The top of a card
  shows its value, its level and its serial number. The value is the roll and the rarity; it does not
  change when the card levels up.
- **Packs.** There is one kind for now, the Starter Pack: three creatures of different elements. You
  win them by playing and buy them with coins. Equipment and blessings only come from expeditions.
- **Version.** The number under the game's name comes from `js/data/version.js`. Raise it with every
  change that goes out.
- **Elements.** Water beats Fire, Fire beats Air, Air beats Earth, Earth beats Water. Hitting the
  element you beat does 1.5x damage; hitting the one that beats you does 0.75x.
- **Battles.** Three against three, taking turns. A creature attacks, or uses its ability when it is
  charged. Auto can play for you, but only on stages you have already beaten.
- **Levels.** XP comes from the Farm and from feeding spare cards to a card. Each level adds 8% to a
  card's stats. A Common card stops at level 20 and a Rare one at level 30.
- **Feeding.** A card can absorb other cards and takes all of their XP plus a bonus. It is permanent.

## Cloud saves

The game needs a Supabase project (free tier): card numbers come from it, and players can sign in
by email to keep their save there. To set one up:

1. Create a project at supabase.com.
2. In its SQL editor, run [`tools/supabase/schema.sql`](tools/supabase/schema.sql). It creates one
   table, `saves`, with rules that let each player read and write only their own row.
3. In Authentication > URL Configuration, set the Site URL to the address the game is served from,
   and add that address to the redirect URLs (add `http://localhost:8123` too for local play).
4. Paste the project's URL and its public ("anon" or "publishable") key into
   [`js/data/cloud.js`](js/data/cloud.js). That key is meant to be public.

With the cloud on, card numbers come from one count shared by all players (the `serials` table and
the `take_serials` function), for guests as well, so there is a single #1 of each card. Opening a
pack or collecting an expedition then needs a connection. The game never numbers cards by itself.

A "Cloud save" panel appears in Settings. The save is still written to the browser first; the
cloud copy carries a revision number, and when two devices have drifted apart the player chooses
which game to keep. Supabase's built-in email sender only allows a few sign-in emails an hour; for
more than a handful of players, connect your own SMTP sender in the project's settings.

There is no debug mode in the game. The walk-through's own test server (`tools/e2e/serve.mjs`) hands
the game a stand-in cloud (`tools/e2e/cloud-fake.js`) and a separate save, so tests never touch the
real database.

## Changing the numbers

Every economy and balance number is in [`js/data/tuning.js`](js/data/tuning.js): pack prices, coin
rates, XP curves, how fast stages get harder, the rarity table. The cards themselves are in
[`js/data/cards.js`](js/data/cards.js). Saves never store levels or values, only XP and rolled stats,
so changing a number takes effect on reload without breaking anyone's save.

After a change, run the tests and the balance report:

```
node --test "tests/*.test.js"
node tools/balance.mjs            # early game, creature balance, a 30-day player, growth per block
node tools/battle-cli.mjs 5 1 careful 6 ember_fox,river_otter,wild_boar    # read one battle as text
```

`tools/balance.mjs` takes several minutes. Pass `early`, `mirror`, `journey` or `blocks` to run one part.

## Adding a card

1. Add an entry to `js/data/cards.js`. Abilities and passives are built from a small set of blocks
   listed at the top of that file.
2. Draw its picture in `tools/art/` (see the creature files there) and add its id to `ORDER` in
   `tools/art/build.py`.
3. Run `python3 tools/art/build.py`. It redraws every image under `assets/` and writes contact sheets
   to `build/sheets/` for looking at them.

A card of a rarer tier needs nothing else: all 24 rarity frames are already in `assets/frame/`, and
packs start rolling a rarity as soon as one card has it.

## Layout

```
index.html        the one page
css/              base.css, card.css, screens.css
js/data/          tuning.js, cards.js, statuses.js       numbers and card definitions
js/game/          the rules: pure functions, no page, clock, storage or Math.random
js/ui/            the screens, built on the rules
assets/           pictures, frames, icons, packs, fonts
tools/art/        Python generators that draw every image (standard library only)
tools/balance.mjs balance and progression report
tools/e2e/        browser walk-through that takes screenshots
tests/            automated tests for the rules
```

The rules in `js/game/` get the time, the random seed and the save handed to them, and
`js/game/ops.js` is the only place a save changes. That keeps them testable, and means the same code
can run on a server later, which is what shared serial numbers, trading and friend duels will need.

## Browser walk-through

`tools/e2e/run.mjs` plays a new save through the whole loop in a headless browser at phone and
desktop size and saves screenshots to `build/shots/`. The repo has no dependencies, so point it at a
`node_modules` folder that has `playwright-core` and `@sparticuz/chromium`:

```
DG_NODE_MODULES=/path/to/node_modules node tools/e2e/run.mjs
```

## Not in this build

Friend duels, trading and shared serial numbers; cards rarer than Rare; sound. The cloud copy of a
save is trusted as the player sends it: nothing checks it for cheating.

## Credits

The pixel font is Silkscreen by Jason Kottke and the card font is Rubik by the Rubik Project Authors,
both under the SIL Open Font License ([`assets/fonts/OFL.txt`](assets/fonts/OFL.txt),
[`assets/fonts/OFL-Rubik.txt`](assets/fonts/OFL-Rubik.txt)).
