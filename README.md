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
  three Common equipment and a Rare one, and three blessings. Every card you get rolls one quality from 0 to 100: its stats are the design's base (at 0) up to
  the base plus 30% (at 100), and 100 is a perfect card, about one in 500. The top of a card
  shows its value, its level and its serial number. The value is the roll and the rarity; it does not
  change when the card levels up.
- **Packs.** There is one kind for now, the Starter Pack: three creatures of different elements. You
  win them by playing and buy them with coins. Equipment and blessings only come from expeditions.
- **Version.** The number under the game's name comes from `js/data/version.js`. Raise it with every
  change that goes out.
- **Elements.** Water beats Fire, Fire beats Air, Air beats Earth, Earth beats Water. Hitting the
  element you beat does 1.5x damage; hitting the one that beats you does 0.75x.
- **Battles.** Three against three, taking turns. A boss stage is one Elder alone: it takes a turn
  after each of yours and has about two creatures' health. A creature attacks, or uses its ability when it is
  charged. Auto can play for you, but only on stages you have already beaten.
- **Levels.** XP comes from the Farm and from feeding spare cards to a card. Each level adds 8% to a
  card's stats. A Common card stops at level 20 and a Rare one at level 30.
- **Feeding.** A card can absorb other cards and takes all of their XP plus a bonus. It is permanent.

## The server

The game is run by a server so that nobody can give themselves coins, cards or time. The browser
sends moves ("buy a pack", "attack that one"); the server plays them through the same rules
(`js/game`), with its own clock and its own dice, on its own copy of the save, and sends the save
back. The browser only keeps a copy for showing the game at once.

- **Players.** Everyone has an account from the first moment. A new player is a guest; adding an
  email in Settings keeps the same game and lets it be played anywhere. Sign-in is a link by email.
- **Card numbers.** One count per card for the whole game, so there is a single #1 of each. Every
  card ever created is in a ledger (`cards`) with the player it was created for.
- **Time.** The Farm, expeditions and the Daily Hunt go by the server's clock. The day changes at
  midnight UTC for everyone.
- **Offline.** The game opens and can be looked at, and squad changes are kept and sent later. New
  cards and battle results need the server.

The server is a Supabase project (free tier):

1. Create a project at supabase.com and run [`tools/supabase/schema.sql`](tools/supabase/schema.sql)
   in its SQL editor.
2. In Authentication > Sign In / Providers, switch on **anonymous sign-ins** (guests). In
   Authentication > URL Configuration, set the Site URL to where the game is hosted and add that
   address (and `http://localhost:8123`) to the redirect URLs.
3. Deploy the function: Edge Functions > Deploy a new function > Via Editor, name it `play`, paste
   the whole of [`supabase/functions/play/index.ts`](supabase/functions/play/index.ts), and switch
   **off** "Verify JWT with legacy secret" (the function checks the player itself). With the
   Supabase CLI: `supabase functions deploy play --no-verify-jwt`.
4. Put the project's URL and public key in [`js/data/cloud.js`](js/data/cloud.js).

After any change to `js/game`, `js/data` or `server/`, build the function again and deploy it,
otherwise the server plays by the old rules (a test fails when the built file is stale):

```
DG_NODE_MODULES=/path/to/node_modules node tools/build-server.mjs     # needs esbuild
```

[`tools/supabase/reset.sql`](tools/supabase/reset.sql) erases every save, card and number. It is for
the one time the game moves to the server, never after.

What is not covered: a player can still play their own battles as well as a computer could, and
can see what their next pack will hold by reading their save. Neither gives them anything the
rules would not.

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
server/           the server's side: moves in, save out (bundled into supabase/functions/play)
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

Friend duels and trading; cards rarer than Rare; sound.

## Credits

The pixel font is Silkscreen by Jason Kottke and the card font is Rubik by the Rubik Project Authors,
both under the SIL Open Font License ([`assets/fonts/OFL.txt`](assets/fonts/OFL.txt),
[`assets/fonts/OFL-Rubik.txt`](assets/fonts/OFL-Rubik.txt)).
