# Left for later

Found by the bug hunts, explained to the owner, and left as they are for now (the owner's word, 2026-12-24: "note those
3 and we will handle them if needed"). Each one says what happens, where in the code, and how it could be fixed.

## 1. The pet bonus while away is judged at the end only

- **What happens:** a fed pet makes the Farm pay more while the player is away. Whether the pet is fed is looked at
  once, at the moment the player comes back. A pet fed for the first day of a three-day absence gives no bonus for any
  of the three days.
- **Who it hurts:** only the player, a little. Nobody can get more than they should.
- **Where:** `js/game/ops.js` farmRun (the away time) calls `treasurePct` at the end of the span
  (`js/game/event.js`).
- **Fix if wanted:** split the away span at the moment the pet got hungry, and pay the fed part with the bonus.

## 2. Cheats that need a changed page

These only work for someone who edits the game's code in their browser. A normal player cannot do them.

- **Furnace heat score:** the blacksmith's furnace game is played in the page, and the server takes the score it is
  sent (`smithSmelt` `hits`, `js/game/ops.js`; `js/ui/smeltgames.js`). A changed page can always send the best score.
- **Tall grass:** the server takes the ring the page says the player stands in (`forestGrass` `op.ring`), so a
  changed page can claim the best ring from anywhere, every 8 seconds.
- **Grass luck known beforehand:** what a grass fight drops comes from the save's seed, which the page knows
  (`hashSeed(save.seed, 'forest', ...)`). A changed page can work it out first and only fight when it pays. (The
  merchant's mystery pack and minted cards, crafts, event and night-market buys and expedition loot are the server's
  dice since 2026-12-24: `DICE` in `server/play.js`.)
- **Fix if wanted:** let the server roll these with its own luck (as dice do: `DICE` in `server/play.js`), and cap
  the furnace score by the time the game took.

## 3. The lobby believes what other players send

- **What happens:** the messages players send each other (where they walk, chat, profile, emotes) go straight between
  pages over the live channel; the server never checks who sent them. A changed page can send messages in another
  player's name: pin their figure somewhere (`all` with a huge `n`), or write chat under their name.
- **Where:** `js/ui/lobby.js` (`payload.k` is believed; `place()` keeps the highest `n`), the broadcast rights in
  `tools/supabase/schema.sql`.
- **Fix if wanted:** ignore a jump of `n` far above the last one seen, and send chat through the server (an edge
  function that stamps the sender), or sign each player's messages.

## 4. Market corners left after the fourth bug hunt (2026-12-24)

- **What happens:** rare cases where a server request fails half way:
  - a listing bought just before its seller's save failed to write leaves the card with both players;
  - an auction that ends while its bidder's request is still running still pays out after that request is undone;
  - a Bazaar trade filled at once (`bazaarSell` / `bazaarBuy`, or an order's instant fill) is not undone when the
    database fails right after it.
  The 7.5 s move limit added then (`MOVES_MS` in `server/play.js`) means a player can no longer cause these at will.
- **Fix if wanted:** a debt row (or a forced save rewrite) for the first two; a fill-reversal SQL function for the third.

## 5. Moves made in the last 400 ms before the tab closes

- **What happens:** moves are sent in batches; one made just before the tab closes is shown done in the cached copy but
  never reaches the server.
- **Where:** `js/ui/store.js` (another agent's file).
- **Fix if wanted:** send what is waiting on `pagehide` with `navigator.sendBeacon` or `fetch(..., { keepalive: true })`.

## Town projects: what the first step leaves out (2026-12-24)

The first step of idea 9 (`docs/balance-ideas-2026-12-24.md`): a weekly shared order at the Plaza's lot, its picture
growing with the bronze, silver and gold marks (`js/game/town.js`, `js/data/tuning/town.js`, `js/ui/town.js`).

- **A finished project opens a place:** for now a project only pays and shows its picture for the week. Later a gold
  mark could open one of the map's 'coming soon' places for good (and keep its picture on the Plaza).
- **Smelter things in the orders:** the rows use materials nothing else uses and none of the Mountain's. Once the
  `mountain` branch is merged, add rows such as `['brick']`, `['glass']`, `['iron_ingot', 'copper_ingot']` to the
  projects in `js/data/tuning/town.js` (and a `rowWorth` for their rarity if it is new). Nothing else changes.
## 6. The post box (now live trades): hearts, and what was left out (2026-12-24)

- **Hearts do nothing yet.** The first gift of a day between two players gives both a heart (`save.swap.hearts`,
  shown on the post box and the profile). No reward is tied to them: the owner may add some later (a title, a frame, a
  pack at 10, 25, 50...). Numbers in `js/data/tuning/swap.js`.
- **Friends are everybody seen lately.** The post box lists verified players at the Market's level seen in the last
  30 days (at most 60), not a list of chosen friends. If the game grows, a real friends list (ask, accept) would be
  needed, and a search by name.
- **No coins in offers.** Only cards, fish and materials. Coins would make it a way round the Market's fee.
- **An offer's cards are gone from the sender's grid while it waits** (escrow, as Market listings). Taken back,
  declined or not answered in 7 days, they come back by the mailbox (the Market's owed path, `market_owed`).

Since the live trade (a right click on a player, Trade: `js/ui/livetrade.js`) the post box in the Plaza is gone; a
trade is made of one of its offers, made and taken at once. What that leaves open:

- **3 trades a day.** The post box's `perDay` (offers made a day) holds for trades too: counted on the side that
  makes the offer (the one who asked, or the giver of a gift). Raise it in `js/data/tuning/swap.js` if live trading
  wants more; offers taken back (a trade stopped) do not count.
- **Who can be traded with** is still the post box's friend rule: a verified player at the Market's level, seen in
  the last 30 days and among the 60 seen last. A player outside that is answered "The trade did not go through."
- **The sender gets a 'Trade done' letter** with what came in (the server's swap letter, as for the post box), though
  they just saw it happen. Dropping it needs a change on the server.
- **A card changed in the moment between the check and the taking** (a reroll by the other page) goes as it is then:
  the server checks the card is held, not its numbers. The window shows the change, but the offer may already be made.

## Luck levels: what the first step leaves out (2026-12-24)

The Luck level (`js/game/luck.js`, numbers in `js/data/tuning/luck.js`): Luck XP from every gamble, +0.01 a level on
the good side of every chance (at most +1 at the casino), a Lucky Pack each level and a Pack of Packs each 10th.

- **The Mountain and Luck XP:** the geode cutter on `mountain` is the same `openGeode` move, so it gives its +1
  Luck XP once merged. Smelting is not a gamble (ore always makes its ingot) and gives none.
- **Casino games without one plain chance to win** (slots, roulette, Twenty-One, high or low, the wheel) take no
  luck: a flat point on a 1-in-37 or 1-in-13 bet would pay more than is bet. They still give Luck XP.
- **Other chances left as they were:** expedition loot, fishing, shaking, the Forest's drops, a merchant's mystery
  pack (it gives XP, its pack is drawn as before), the Epic Pack's bonus pack, the blacksmith's furnace.
- **Luck shown on a pack's odds:** the wiki and the Shop show a pack's written odds, not the player's own shifted ones.

## Ideas the owner put off (2026-12-24, from docs/balance-ideas-2026-12-24.md)

- **Friend duels (idea 8): later.** First the Plaza needs its PvP building: the duels and their weekly board go in
  there when it is built.
- **Spring, summer and autumn events (idea 12): built when each season comes**, as the Winter Event was (pick-ups, a
  currency, a shop and edition cards each).
- **Limited Exotic creatures (idea 13): not yet.** The game has not got far enough for hard-play-only numbered
  creatures (#7/25); come back to it when players reach the end of what is there.
- **Champions' statues on the Plaza (round 2, I17, 2026-12-25): "don't do it but keep the idea".** Each week's
  winners (the Deep, the Giant, the town, fishing) would stand on the Plaza as stone statues of their hero, kept by
  the server (SQL). Not built; the owner keeps it for later.

## Forge recipes: what the first step leaves out (2026-12-24)

Balance idea 3 (`docs/balance-ideas-2026-12-24.md`): twelve recipes for Rare equipment and blessings of every element
from the materials nothing else takes (`js/data/tuning/forge.js`), each listed once all it takes has been found, the
winter's only while the event is on.

- **Ingots:** none on `bugs` yet. Once `mountain` is merged, a recipe or two could take an ingot (an iron one for a
  blade, a bronze one for a crown) in place of some of the coins.
- **Heartwood and Ancient Seed** are still taken by nothing: twelve recipes was the most asked for. They could make
  Superior items, once there are any, or the next recipes.
- **Recipes opened by a Forge level** (the owner's idea: an upgrade that opens recipes rather than slots): not built.
  Recipes open by the materials found only.

## Helpers lent to friends: what the first step leaves out (2026-12-25)

Idea I19 (`js/game/lend.js`). Built: one helper lent per player, taken into slot 3 for the trail and the Daily Hunt,
2 Stardust a win for its owner, 50 a week at most, behind the `lend` switch.

- **A friend's profile** (the right click on a player) does not show their helper yet: the squad's panel is the only
  place it is seen.
- **Friends are everybody** with a confirmed email seen in the last 30 days (the post box's rule), the 40 seen last.
  There is no friend list to choose from yet: with many players, the row will want one (or a search by name).
- **No limit per friend**: one friend may give all 25 wins of a week (and a beaten stage on Auto counts). The weekly cap
  is what keeps it small; a cap per friend could follow.
- **The Deep and the Giant take no helper**: the Deep's weekly race is of a player's own creatures. A boss of the
  Forest (a party fight already) neither.

## Town buildings and the town hall's bingo: what the first step leaves out (2026-12-25)

Idea I18: a town project's building stands for good once its gifts reach its last mark (`js/game/townbuilt.js`,
drawn by `tools/art/townbuilt.py`), and the town hall opens a weekly 4 x 4 bingo card (`js/game/bingo.js`,
`js/data/tuning/bingo.js`, `js/ui/bingo.js`). Both behind switches (`buildings`, `bingo`), off till their SQL runs.

- **Since 0.48.36 (owner, 2026-12-30): one project at a time.** A project's gifts count for as many weeks as it takes
  (one a week before: a week that ended short of gold built nothing). Built, the lot goes on to the next in order, or to
  the one the owner put on it (stats page, part 37); all built, it rests till new projects are added. The Town hall
  kept the week of 21 December's gifts (`ORDER_WEEK`, `CARRIED` in `js/game/town.js`; the SQL copies them once).
- **A walk-in town hall (owner's idea, 2026-12-30, the next step):** a room inside with the bingo and a spot for giving
  to the town, so that later projects are given in there instead of on new lots around town.
- **The clock tower and the flower garden** stand as pictures only: nothing opens in them yet.
- **Mine rocks in the bingo:** once `mountain` is merged, add a task (rocks broken, ores found) to `tasks` in
  `js/data/tuning/bingo.js` with `from: '<the Monday after>'`, its count in `COUNTS` (`js/game/bingo.js`) and a
  picture (an ore's card, or one drawn in `tools/art/bingotiles.py`).
- **A new building (the tavern):** its project in `js/data/tuning/town.js` (with `from`), its lot stages in
  `tools/art/townlot.py` `BUILDS`, an entry in `tools/art/townbuilt.py` `BUILT` (where it stands; the right side's
  lower lot is free), then `python3 tools/art/townbuilt.py`; its rules ask `builtTown('tavern')`.
- **The garden on bare paving** looks a little odd: a patch of lawn under it would sit better.

## The Farm's board in the walk-through (2026-12-26)

- **What happens:** now and then the walk-through's Farm checks fail ("the fight on the Farm's board should come to
  its end", "a fight just won on the board should count at once"): the board runs a fight or two ahead of the
  server's count, and once (0.48.0's run) its fight number stepped back, 5 to 4. Other runs pass; no change of
  0.47.137 to 0.48.0 touched the Farm.
- **Where:** the board plays fights to catch up with the server's clock (`js/ui` Farm board, `farm.creditMs`); the
  walk-through gives the Farm its time in jumps.
- **To find out:** whether only the walk-through's jumps do it, or a player can see the count step back after a long
  time away; if so, the board should never show a lower fight number than it has shown.

## Card frames and a pickaxe kept for later (2026-12-26)

- **The laurel:** a gold laurel over a frame's top, drawn for the Heroic pickaxe frame and saved by the owner "for another
  rarity". `tools/art/frames.py` laurel(c, side, kmax) draws one branch (side -1 or 1; kmax 90 meets in the middle).
- **Wings grow with the rarity** (the owner): the Legendary pickaxe frame has one pair of wings by its crown; Divine is to
  have two pairs and Godly three.
- **A Legendary pickaxe:** its frame is drawn (`assets/frame/gear-legendary.png`, used by `js/ui/card.js` frameOf as soon as
  a pickaxe is Legendary) and so is its picture, of starmetal, the sixth floor's metal: `tools/art/pickaxes.py`
  ('starmetal' in TIERS, kept out of the game by LATER; `python3 tools/art/pickaxes.py later out.png` draws it). Starmetal
  breaks at half pace with the Orichalcum Pickaxe (hardness 7), so a hardness-8 pickaxe would be its natural next step.
- **The element mark and the line under the top bar:** the new pickaxe frames stop that line a pixel short of the mark;
  the game's own Elite frame (creature cards) still runs it up to the mark (`frames.py` t_elite, `c.rect(4, 9, 45, 9, ...)`).


## What's new 0.49: saved for the push (2026-12-30)

The deeper floors' What's new entry (four pictures and two notes, with its Spanish) waits in `docs/news-0.49.md`: the
owner put it on the push day (Friday 2027-01-01) as 0.49, "with the changes" made by then. That file says how to
put it in.


## The casino wheel's Stardust (B26, put off by the owner on 2026-12-31)

One slice in 24 of the casino wheel is a Mutated Advanced Pack, and spins are unlimited: a spin costs 500 coins of chips
and gives about half back, so each Stardust from it costs about 134 coins (an hour of fishing at level 40 buys about 190
there, as much as an hour of Forest fights at night). The proposal on the picks page (B26): that slice pays 150 chips
instead, so the wheel stays a coin game and Stardust comes from playing (Stardust a spin 1.85 -> 0, chips a spin gives
back 50% -> 63%). The owner chose "Later".
