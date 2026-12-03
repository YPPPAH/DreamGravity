# DreamGravity

A 2D card game for the browser. Collect creature cards from packs, build a squad of three, and fight
turn-based battles. You get around by walking a small character through an outpost: each place in it
opens one part of the game, and everybody else who is playing walks about in it too.

## Play it

The game is a folder of plain files with no build step. It only needs to be served over HTTP:

```
python3 -m http.server 8123 --directory /path/to/this/folder
```

Then open `http://localhost:8123`. Any static web host works the same way (all links are relative).

## The outpost

The game opens on a small world seen a little from above. Tap a place (or walk there with the arrow
keys or WASD and press Enter) and the character walks to it and its menu opens. Tap the place a
second time and the character runs. A tap on the ground just walks there. The menu's Back button,
Escape and the browser's own Back all return to the world.

| Place | Opens |
|---|---|
| Cave | The Trail and the Daily Hunt: the fights you play yourself |
| Training ring | The Farm. While it runs, one of your squad is seen sparring there with one of the stage's creatures, and the pair changes every few seconds |
| Signpost | Trips (expeditions). Its name plate shows the time left |
| Chest | Your cards, your squad, and packs waiting to be opened |
| Book | The index of every creature |
| Forge | The index of every equipment and blessing |
| Cottage | The shop |

The gear in the top bar opens the settings. Each place has a name plate with a second line that
changes with the game ("Stage 7 · Hunt", "2 packs to open", "29 min", "Back!"), and a one-line hint
under the world tells a new player what to do next.

On a phone held upright the whole outpost fits the screen and stays still. On a screen too small for
that (a phone on its side) the view follows the character instead.

The world is data: `js/data/outpost.js` holds the size, where each place stands, where the character
stops to use it, and the grid of ground that can be walked on. That file and every picture of the
world are written by `tools/art/world.py` (run through `tools/art/build.py`), so the pictures and the
places can never drift apart. To move a place, change it there and run the build. `js/ui/world.js`
draws the world and moves the character, `js/ui/path.js` finds the way, and `js/ui/places.js` says
what each place opens and what its name plate shows.

## Other players

Everybody who has the game open is in the same outpost, and you see each other walk about. There is
nothing to switch on.

- **What you see of the others.** Their character walking and standing at places, their name over
  its head, and for a moment a small picture when something good happened to them: a pack when they
  opened one, a star for a perfect card, a crown for a boss beaten for the first time. A count in the
  corner ("3 here") shows while somebody else is there. There is no chat.
- **Your name and cloak.** Settings has both: a name of 2 to 14 letters, digits, spaces and `. _ - '`,
  and six cloak colours (`assets/world/hero-<colour>.png`). Until you choose, you are an animal and
  a number ("Otter 142") in a colour, both made from your game. The server checks the name like any
  other move, and both stay with you when you start over.
- **Coming and going.** You are in the outpost while the game is on screen. Half a minute after it
  goes out of sight (another tab, a locked phone) you are gone for the others, and back when you
  look again. The same account open on two devices is two characters.
- **It is for show only.** Nothing another player sends can touch your cards, coins or battles: it
  is only ever used to draw a character, and names and places are checked before they are drawn. But
  the server does not check who says what there, so somebody who changes their browser's code could
  make a character stand where its player is not, or wear another player's name.

How it works: one private channel of Supabase Realtime, called `outpost`, which only signed-in
players can join (the two rules at the end of `tools/supabase/schema.sql`). A walk is one small
message that says where the player is going; every browser finds the way and plays the walk itself.
Who is here is the channel's presence: one record per player with name, cloak and place, written
when the player arrives or changes name or cloak, and never for walking (Supabase allows five such
writes per half minute). A newcomer says hi and one player answers with where everybody is.
Players are known there by a short random-looking key, never by their account. `js/ui/lobby.js` has
the rules and what is believed of what arrives, `outpostLink` in `js/ui/cloud.js` is the connection,
and `js/ui/world.js` draws the others with the same code as your own character, a step to one side
of where they stand so that a crowd at one place is a group and not a pile. At most 40 others are
drawn.

On the free plan Supabase allows 200 players connected at once and 2 million messages a month. A
walk seen by five players counts as five messages.

## How the game works

There are three ways to play, and each gives something different:

| Mode | Counts when | Gives |
|---|---|---|
| Farm | All the time once started, also while the game is closed (up to 8 hours per absence) | XP for your squad and coins, from one Auto fight straight after another. Coins buy packs. |
| Expeditions | Spare creatures are sent away for 30 minutes to 8 hours | One equipment or blessing per creature, of its element. Longer trips find more Rares. |
| Trail and Daily Hunt | You fight yourself | Starter Packs: one per new stage, two per boss, one for the Daily Hunt |

- **Cards.** 52 cards: for each of Fire, Water, Earth and Air, five Common creatures and a Rare one,
  three Common equipment and a Rare one, and three blessings. Every stat of every card you get rolls
  a quality of its own, from 0 to 100: the stat is the design's base (at 0) up to the base plus 30%
  (at 100). So one copy of a creature can hit hard and be frail, and the next the other way round.
  About one card in 500 is perfect: every stat at 100, which no stat reaches any other way. A card's
  face does not show the qualities; its details do, stat by stat. The top of a card shows its value,
  its level and its serial number, and a creature's damage and health stand beside its name. The
  value is the rolls and the rarity; it does not change when the card levels up.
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
   in its SQL editor. (Run it again whenever it has changed: it is safe to repeat. Its last part
   lets players see each other; without it the game still works, and everybody plays alone.) Then,
   under Realtime > Settings, switch **off** "Allow public access", so the project carries the
   game's one channel and no others.
2. In Authentication > Sign In / Providers, switch on **anonymous sign-ins** (guests). In
   Authentication > URL Configuration, set the Site URL to where the game is hosted and add that
   address (and `http://localhost:8123`) to the redirect URLs.
3. Deploy the function: Edge Functions > Deploy a new function > Via Editor, name it `play`, paste
   the whole of [`supabase/functions/play/index.ts`](supabase/functions/play/index.ts), and switch
   **off** "Verify JWT with legacy secret" (the function checks the player itself). With the
   Supabase CLI: `supabase functions deploy play --no-verify-jwt`.
4. Put the project's URL and public key in [`js/data/cloud.js`](js/data/cloud.js).

After any change to `js/game`, `js/data` or `server/`, build the function again and deploy it,
otherwise the server plays by the old rules. The built file names the files it was made from and
carries a fingerprint of them, and a test fails as soon as one of them has changed since the build:

```
DG_NODE_MODULES=/path/to/node_modules node tools/build-server.mjs     # needs esbuild
```

The page and the function are brought up to date one after the other, in either order. While they
are on different versions of the save, the page plays no move and sends none (the server would play
it by its own rules, unseen). When the server is the one behind, the top bar shows "updating" and
the page carries on by itself once the function is deployed. A page somebody still has open from
before the update shows "reload", and has to be loaded again.

[`tools/supabase/reset.sql`](tools/supabase/reset.sql) erases every save, card and number. It is for
the one time the game moves to the server, never after.

What is not covered: a player can still play their own battles as well as a computer could, and
can see what their next pack will hold by reading their save. Neither gives them anything the
rules would not.

## Changing the numbers

Every economy and balance number is in [`js/data/tuning.js`](js/data/tuning.js): pack prices, coin
rates, XP curves, how fast stages get harder, the rarity table. The cards themselves are in
[`js/data/cards.js`](js/data/cards.js). Saves never store levels, stats or values, only XP and the
quality each stat rolled, so changing a number takes effect on reload without breaking anyone's save.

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
css/              base.css, card.css, screens.css, world.css
js/data/          tuning.js, cards.js, statuses.js       numbers and card definitions
                  outpost.js                             the world's layout (written by the art build)
js/game/          the rules: pure functions, no page, clock, storage or Math.random
js/ui/            world.js (the outpost), places.js (what each place opens), screens/ (the menus),
                  lobby.js (the other players), cloud.js (the link to the server)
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
desktop size, walking the outpost from place to place, and saves screenshots to `build/shots/`. It
then checks the server side, and last puts three players in the outpost at once, each in a browser of
their own. The repo has no dependencies, so point it at a
`node_modules` folder that has `playwright-core` and `@sparticuz/chromium`:

```
DG_NODE_MODULES=/path/to/node_modules node tools/e2e/run.mjs                # everything
DG_NODE_MODULES=/path/to/node_modules node tools/e2e/run.mjs lobby          # one part: phone, desktop, server or lobby
```

The walk-through never touches the real server. It gets a stand-in for it (`tools/e2e/cloud-fake.js`:
the real server code on a database inside the browser) and a stand-in for the live channel (a relay
in `tools/e2e/serve.mjs` that keeps to Supabase Realtime's ways, and fails the run if the game does
something the real service would punish).

## Not in this build

Friend duels and trading; chat; cards rarer than Rare; sound.

## Credits

The pixel font is Silkscreen by Jason Kottke and the card font is Rubik by the Rubik Project Authors,
both under the SIL Open Font License ([`assets/fonts/OFL.txt`](assets/fonts/OFL.txt),
[`assets/fonts/OFL-Rubik.txt`](assets/fonts/OFL-Rubik.txt)).
