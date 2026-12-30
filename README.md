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

To try changes before publishing them, without touching the real server:

```
node tools/play-local.mjs        # then open http://localhost:8124 (add ?level=15 to jump ahead, &treasure to find treasures)
```

It plays against the same stand-in server as the walk-through (the real server code, run inside the
browser, its database in the browser's storage).

## The outpost

The game opens on a small world seen a little from above. Tap a place (or walk there with the arrow
keys or WASD and press Enter) and the character walks to it and its menu opens. Tap the place a
second time and the character runs. A tap on the ground just walks there; press and drag (a finger or
the mouse) and the character walks toward it for as long as it is held. The menu's Back button,
Escape and the browser's own Back all return to the world.

A new player (level 3 or under) gets a short tutorial: a box at the bottom of the Outpost and an
arrow over the place it is about (the Chest, the Cave, the Farm, the signpost, the Shop, the campfire), moved on by going in or by
Next. Skip ends it; Settings shows it again (`js/ui/guide.js`, remembered on the device). The
right-click menu is off over the game, but not in text boxes.

| Place | Opens |
|---|---|
| Cave | Leads inside the Cave, where the fights you play yourself are (below) |
| Training ring | The Farm. While it runs, one of your squad is seen sparring there with one of the stage's creatures, and the pair changes every few seconds |
| Signpost | Expeditions |
| Chest | Your cards, your squad with its five teams, and your items: the packs waiting to be opened and your materials |
| Forge | Crafting (a recipe: its materials, an arrow and the card it makes; `recipes` in `js/data/tuning.js`) and upgrades: equipment and blessings go +1 to +10, each try with a chance. It opens at player level 7: until then its plate says "Level 7". A try for +2 and up is 15 points less likely there than at the blacksmith's anvil |
| Mailbox | The letters (prizes, the end of an event): newest first, new ones marked. A prize waits in its letter until **Claim** (or Claim all); such a letter is never dropped for newer ones. Claimed letters go when the mailbox is closed. While one waits unread, envelopes stick out of its open door and its flag waves |
| Cottage | The shop: the packs and their prices. A press on a pack's picture shows what it holds. A pack bought goes to the chest, under Items |
| Campfire | The world map: the Outpost (where you are), the Plaza, the Lake and the Forest, which a press takes you to, and places still to come: the Neighborhood, the Lumberyard in the woods above the Forest, the Beach on the shore at the far left, and in the east the Mountains and the River (a water mill). Drag the map (finger or mouse) to see the rest of the land |

The gear in the top bar opens the settings. Nothing is written over most places: the pictures say
what they are. A few have something. The cave says the next stage ("Stage 7"), written in the black of its mouth. The
Farm shows two swords meeting while it runs and z's while it is stopped (`mark-fight.png` and
`mark-sleep.png` in `assets/icon`, drawn by `tools/art/icons.py`). A place that is not open yet
says "Coming soon" under its name. And the signpost shows the time until the first expedition is
back ("29 min"), then an exclamation mark (`mark-alert.png`) until it is collected. Nothing stands under the world: the
map takes the whole screen below the top bar (the marks over the places say what waits there).

On a phone held upright the whole outpost fits the screen and stays still. On a screen too small for
that (a phone on its side) the view follows the character instead.

The world is data: `js/data/outpost.js` holds the size, where each place stands, where the character
stops to use it, and the grid of ground that can be walked on. That file and every picture of the
world are written by `tools/art/world.py` (run through `tools/art/build.py`), so the pictures and the
places can never drift apart. To move a place, change it there and run the build. `js/ui/world.js`
draws the world and moves the character, `js/ui/path.js` finds the way, and `js/ui/places.js` says
what each place opens and what floats over it (`worldInfo`).

The world map is made the same way: `tools/art/worldmap.py` draws the land and each place on it and
the build writes `js/data/worldmap.js`. Which places can be visited is one line in
`tools/art/worldmap.py` (`OPEN`); a place not in it shows paler, with "Coming soon" on its name plate.
The land has four parts: the shore at the far left (`shore_land`: a meadow, wide sand, the Beach), the woods
to the west (the Forest, the Lumberyard above it), the near land round the Outpost, and the east
(`east_land`: snowy mountains, a river down to the sea, woods). The map fills its menu,
without the wooden frame: a gilt border, the title and Back on parchment plates over the land.

### The Plaza and its seasons

The Plaza is a second place to walk around in, a town square reached by the world map, walled to the
south only: the meadow round it and its houses can be walked to (the houses stand solid in it). It is
larger than a phone's screen, so the view follows the character there (`view` in its data). Its
signpost opens the map again, which leads back. `tools/art/plaza.py` draws it and writes `js/data/plaza.js`;
`js/ui/scenes.js` hands it to the same `js/ui/world.js` that shows the outpost. The Market stall opens at
level 10 and the casino at level 20 (see below); the Leaderboards and the Sell shop stand there and can be
walked to, but open nothing yet (`soon` in the data).
The other houses are shops to come (`SITES` in `tools/art/plaza.py`; their hand-drawn pictures in
`tools/art/shops/`, each with a winter twin; the `-cover` building sites beside them are not used since
0.47.8). Every shop stands as itself, open or not: one not in `OPENED` is a `soon` place (no plate; walked to,
it says it is closed for now), one the player's level has not opened has a plate with that level.

### The Cave

The Outpost's cave mouth leads inside: a room drawn with PixelLab (`tools/art/cave-room.png`; `tools/art/cave.py`
adds the camp, the sign, the rune circle and the mat at the way out, and writes `js/data/cave.js`). It is
seen 10% closer than it fits (`zoom` in `js/ui/scenes.js`), and the view follows the player.

| In the room | What it is |
|---|---|
| The arena | An oval of sand with the next stage written in it. That stage's three monsters wait at its back, each with its level, health and damage over it |
| The rune circle | Today's Daily Hunt waits in it, under a sign. Gone once won for the day |
| The camp | A tent and a fire on the left: it opens the squad, to pick the team and what each carries |
| The mat | The way out, to the front of the cave mouth |

A tap on a waiting monster starts that fight; a right click (a finger held on a phone) shows that one
monster's numbers, ability and passive. The fight is played where it stands (`js/ui/cave.js`,
`js/ui/arena.js`, `js/ui/screens/battle.js`): the player walks behind the arena and stands still, their
three creatures step out in front of the monsters, and the view comes close. Under every fighter a plate
shows its health, element, damage, shield, the ability's charge and each status with its turns left. A
panel under the world holds the turn order (who acts now and the next five) and, beside it, the last
three turns: one band a turn, its side's colour on the left, then each move or passive (marked PASSIVE)
with what it did, face by face. A bubble with the move's name stands over the one making it. Each button
says its move in one line; an ability with no target takes a second press, **Use**. The speed is in the
settings. A win offers **Next stage** (the pack waits in the chest), a loss **Retry**; both also offer
**Exit**. While a fight is on the player cannot move, and the door says "Finish the fight first". A
fight still on when the page is loaded again brings the player into the Cave and plays on. Others in the
Cave see the player there, with a sword over their head, but not the fight.

**Helpers lent to friends** (`js/game/lend.js`, `js/ui/lend.js`, `server/lend.js`; numbers in
`js/data/tuning/lend.js`; behind the `lend` switch, which starts off until the owner switches it on once its SQL is
run). The squad (the camp, the chest's Squad tab) has a **Helpers** panel after its slots: a "+" lends one of the
player's creatures to their friends (players with a confirmed email seen in the last 30 days), and under it a row of
the friends' helpers, each with its friend's name. A tap takes one into slot 3 for the trail and the Daily Hunt (not
the Deep, nor the Farm): it fights in place of the player's own slot 3, as its owner's card as it is when the fight
starts (its level, and the gear it carries in its owner's squad), with its friend's name over it in the arena. It
stays its owner's. Each fight won with it gives its owner 2 Stardust, 50 a week at most, by letter ("Your helper").
A helper whose creature is gone (or no longer lent) goes home when the next fight starts: the player is told, and
their own slot 3 fights.

### The Library

Walking to the Library leads inside: a room of its own, the third place to walk around in
(`tools/art/library.py` draws it and writes `js/data/library.js`). A place with `to` in its data opens no
menu, it leads to another place: the Library of the Plaza leads into the room, and the mat at the
room's door leads back, to the spot in front of the Library. Players in the room see each other there.

| In the room | Opens |
|---|---|
| Lectern | The index of every creature, with a tab for the golden and one for the rainbow cards: found ones in their colours, the others as outlines. The save's index counts them (`gold`, `rainbow` beside `n`) |
| Iron stand | The Forge index: every equipment, blessing and material, and what the Forge makes |
| Reading table (left), materials laid out on it | The Materials book: every material shaken out or fished up, by where it is found (Stones, Trees, Bushes, Lake), a row a tier, and the treasures |
| Desk with the question mark | The wiki: packs and their odds, elements, tiers and rolls, the Farm and expeditions, the player's level, fishing, foraging and events. Every number is read from the rules (`js/data/tuning.js`, the cards), so it cannot go out of date |
| Crystal ball | How many of each creature exist in the whole game: plain, golden and rainbow. A creature you have not found stays an outline, and nobody is named. The numbers are the shared card counts (`serials` in the database, which everybody may read: no change on the server) |

The whole square follows the season, **one word in `js/data/tuning.js`: `season`**.

| `season` | The middle of the square | Everything else |
|---|---|---|
| `'normal'` | A fountain | Grass, green firs |
| `'winter'` | A Christmas tree with presents: the advent calendar | Snow on the ground, the roofs, the firs and the forest round it; a snowman |

Both are always drawn by the art build, so changing the word needs no new pictures: change it,
rebuild the server file (the advent calendar's rule reads it too) and put both live.

**The advent calendar** (`advent` in the tuning file, `js/game/advent.js`): in winter, each of the
first 24 days of December has a present. It can be opened on its day or on any later day of the
calendar, so a missed day is not lost. Inside is one of the game's eight packs of creatures, each as
likely (`advent.packs`, in how many presents of a hundred: 12.5 each, for the Starter, Beginner,
Advanced and Epic Packs and their four mutated ones); the calendar does not show them. Which pack
a day holds is fixed by the save's seed and that day's date, and the save keeps the pack each
opened door gave (`advent.got`), so changing the chances never changes a door already opened.
Its menu has a frame of its own (not the wooden one of the other places) and the whole sheet is
the calendar: the presents are `assets/plaza/gift-*.png`.

### The Forest

The fourth place to walk around in, in the woods west of the Plaza on the world map, open from player level 5.
It is about ten times the Plaza (`tools/art/forest.py` draws it and writes `js/data/forest-scene.js`).
The player brings **one** creature: the squad's first, or another picked at the **Camp** by the way in.
It walks behind them.

```
 edge ─────────── outer ring   14 spots   Lv 1–12    Common, Basic
   (Camp, campfire) middle     10 spots   Lv 12–25   Uncommon, Rare
                    inner       6 spots   Lv 25–40   Rare, Superior
                    old stones             the boss, now and then
```

- **Wild creatures are shared.** Every player sees the same one in a spot (it follows from the spot
  and how often it was fought). Whoever fights it takes it, won or lost; 5 minutes later a new one
  stands there. Two players tapping the same one: the server gives it to the first, the other is
  told "Someone else got to it first."
- **A fight** is a tap: the player walks up and it plays where the creature stands, on Auto, with
  health bars and numbers, no menu. A lost one: "escaped!", and the creature is gone too.
- **Loot** of a win, in a bubble: coins by the creature's level, and the Material of its element (40%)
  and a pack (6%) when the player's creature is no higher than the wild one; each level it is above
  takes 2% and 0.3% off (4% and 0.5% at least), so an even fight pays best. The pack goes by the wild
  creature's level: Starter under 12, Beginner under 25, Advanced above. At night the pack comes twice as
  often and is one of the eight creature packs (`night.life.forest.packOdds`, by that band: its day pack
  most often, better ones rarer, rarer in a lower band); a pack the Shop does not sell yet at the
  player's level gives its share to the day pack, so a night win is never a worse pack than by day.
  XP as a Farm win of the same strength, for the player and the creature.
- **Others see it.** The live channel carries each fight, so a player passing by sees it played at
  that spot, and the creature walking with each player.
- **The boss** stands for 30 minutes, the same for everybody. The next comes 40 minutes after it
  went; every Forest win of anybody takes 15 s off that wait, down to 10 minutes (the server keeps
  the last boss and the time cut: `forest_boss`). The sign in the middle counts down to the next. A tap on it joins the fight:
  three at most, and it starts when three have joined or a minute after the second. One alone cannot
  start it. Everybody in the Forest sees the fight; each who won gets an Advanced Pack (one in four:
  a Mutated Advanced Pack), 150 coins and 2 Materials. A lost fight leaves the boss for the next party.

The numbers are `forest` in `js/data/tuning.js`; `node tools/balance.mjs forest` shows what one
creature wins in each ring, and its coins an hour beside the Farm's.

### The Lake

Open from player level 10, on the world map east of the Outpost (`tools/art/lake.py` draws it and
writes `js/data/lake.js`; the rules are `js/game/fishing.js`, the numbers `fishing` in `js/data/tuning.js`).

```
            ~ ~  fish under the water, a frog on the lily pads  ~ ~
   ┌──────────────────────────────┐
   │  🎣     🎣     🎣     🎣     🎣  │  the pier's end: five spots, the first free one is yours
   └────────────┐     ┌───────────┘
   Fish log     │pier │    Fishing shop   Leaderboard
   Fishing level│     │
   Chest        way out (the world map)
```

- **Fishing** has no menu: tap the rod, the hero takes it, the buttons come up by them. Cast; when it
  bites, tap three times with the needle in the green. Auto: the rod fishes by itself (slower, less
  rare) while you stay; a bite left a minute (counted down on it) turns Auto on. Stop puts the rod back.
- **What bites**: mostly fish (30, in six tiers: the five Epic ones are of fantasy), sometimes a
  material of the water's pool (Common 90%, Uncommon 9%, Rare 0.8%, Epic 0.2%: Foraging, below), a Forge Charm, a water creature or a pack (Starter; Materials from fishing level 5,
  Beginner from 10, Advanced from 25, Epic from 40; 5% of them mutated). Bait and better rods make rarer things bite; both open by fishing level.
- **Weight**: every fish is weighed (`fishGrams` in `js/game/fishing.js`, its own draw of the cast), in
  its rarity's range (`kg` in `js/data/tuning.js`; they overlap), the heavy end rarer. The Silver Minnow
  (Superior bait, fishing level 30) makes rarer fish x2 and weighs each three times, keeping the heaviest. The fish card keeps its weight (`g`, grams).

  | Common | Basic | Uncommon | Rare | Superior | Epic |
  |---|---|---|---|---|---|
  | 0.1-1.5 kg | 0.3-3 | 0.8-6 | 2-12 | 5-25 | 12-60 |
- **Treasures** (3), numbered: one cast in a million, before anything else is rolled; nothing changes
  the chance. Held, each gives a bonus for good (`treasureBonus` in `js/data/tuning.js`): Sunken Crown
  +10% coins, Drowned Idol +10% XP (fights and the Farm), Tide Pearl +10% chance of rarer fish (not treasures).
  One fished up is told to every player for ten minutes (a gold banner:
  who, which, its number, and a gold line in the chat): the server keeps it in `treasure_finds` for a day and the page asks
  (`findLook`) with its once-a-minute look for the Forest's boss (`js/ui/bossnote.js`).
  Whoever finds a treasure (fished or shaken) burns in a gold fire for an hour (`aura` in the save, sent with
  the cloak to the others; off in the settings: Treasure fire).
- **Fishing level** (1 to 50): every catch gives XP; each level makes rarer fish likelier and the green
  wider. Rewards on a timeline: every fifth level, and every level from 25.
- **The shop** sells bait and rods and buys fish. **The Fish log** shows the fish found, with a prize
  for each tier completed.
- **The leaderboard** (verified accounts only) is **of one day** (UTC) and starts from 0 at midnight: best
  catch (the heaviest fish caught that day: its weight goes in `fish_board.best`, in grams), most fish that day, fishing XP got that
  day. Players even on a tab share its place. At midnight each tab's first (all who share it) gets a
  Mutated Advanced Pack and 1,000 coins in a letter (`fish_board`, a row a player with its `day`, and
  `fish_prizes` on the server; the save counts the day's catches in `fishing.today`). Its **All time** switch
  (since 0.47.9, no prizes) shows the same three tabs of all time: the heaviest fish ever and the fish got in all
  (from the save's index: `everStats` in `js/game/fishing.js`), the fishing XP in all (`fish_board.e_*`; a row
  stays while a player has any fish, its day's `fish` 0 on a day with none).
- **Others**: everyone fishes in their own save; the others see you at your spot with the rod in hand.

### The River

Its own place on the world map, open from fishing level 30 (`tools/art/river.py` draws it and writes
`js/data/river.js`; the rules are `js/game/river.js` and `js/game/fishing.js`, the numbers
`fishing.river` in `js/data/tuning.js`, the page `js/ui/riverfish.js`, `js/ui/riverthings.js`,
`js/ui/riverlife.js` and `js/ui/screens/river.js`). The Library's wiki has a River tab with every number.

```
   fields   mill + wheel        ~ river ~          woods: drying shed + woodcutter
   Workshop  Otter house     ~ stepping stones ~   campfire       dig spot (a map's X)
   Fish log  basket          ~ fishing spots ~     beaver dam     old fisher's hut
```

- **Fishing** from the bank or a few steps back from it (the float still lands out in the water; the Lake: from
  its pier, its whole deck and its shore near deep water). 30 fish of its own (none of
  the Lake's), its own Fish log and records, its own finds (10 materials) and treasure (the Golden Reel:
  the rod by itself 10% faster). Same needle, odds, prices and XP as the Lake.
- **Fishing spots** (`run`): one for everyone, moving every 10 min. A cast on it: fishing XP x1.5, and
  sometimes a run creature (3, Superior), a fisher otter, a rod part (four make the Leaping Salmon Rod
  at the Workshop, with 50,000 coins) or Golden Roe bait.
- **Otters**: one works at a time with a rod bought for them, fishing while you are away into the
  basket by the Otter house (no treasures, no fishing XP). Everyone sees everyone's otter: the server
  keeps who works in `river_otters` (run the end of `tools/supabase/schema.sql`).
- **Woods**: a campfire (dishes cooked from River fish, on pans), a drying shed (wood dried a tier up, on
  racks; more pans and racks for materials), the old fisher's daily request, a beaver dam to tap every
  30 min, bottles drifting by with notes and map pieces (four make a Treasure Map; dig at its X).
- Only for the eye: the water running, otters fishing and sleeping, beavers, ducks, a heron, birds.

### Foraging

Trees, bushes and stones that glow gold can be shaken, on every map (the rules are `js/game/forage.js`,
the numbers `forage` in `js/data/tuning.js`, the page `js/ui/forage.js`).

```
 tap a glowing one → walk up → it shakes → a card floats up ("Gravel"), or "Only leaves fell."
 shared: the first to shake it gets it; later one glows again, on another of that map's kind:
 players online   1       2       3       4       6       9+
 back after       30 min  21 min  17 min  15 min  12 min  10 min     (30 min ÷ √players, never under 10)
```

| Map | Glowing at once | Of (`js/data/shake-spots.js`) |
|---|---|---|
| Forest | 30 trees · 30 bushes · 30 stones | 339 trees · 60 bushes · 51 stones |
| Lake | 3 trees · 2 bushes · 2 stones | 8 · 5 · 4 |
| Outpost | 2 trees · 2 bushes | 6 · 4 (the edge trees: shaken from the nearest ground) |
| Plaza | 3 trees | 14 firs: six below the side rows, a clump of four in the top right corner, four in planters on the square |

- **A shake**: nothing 49.5199%, Common 45%, Uncommon 5%, Rare 0.4%, Epic 0.08%, a treasure
  0.0001% (one in a million, as at the Lake). What falls out comes of the shaker's own save seed, the
  slot and its count, so the page and the server agree; the server numbers the card.
- **The pools**: stones, trees, bushes and the Lake's water each have their own materials (67 new; Pebble,
  Feather and Driftwood are in them too and still come in packs), shown in the Library's Materials book (the reading table with materials on it).
  None comes in a pack or as Forest loot (`wild` in `js/data/cards.js`). They wait for recipes.
- **Types, not elements**: a foraged material wears its type's badge (`T.materialTypes`, `type-*` in
  `tools/art/icons.py`). The Forge does not take them; Charcoal, Driftwood, Pebble and Feather keep their
  elements for it.

  | Type | Materials |
  |---|---|
  | Stone | Cobblestone, Gravel, Flint, Coal, Obsidian Shard, Fossil, Ammonite, Geode (+ Pebble) |
  | Soil | Sand, Clay, River Mud |
  | Metal | Copper Ore, Iron Ore, Tin Ore, Gold Nugget |
  | Gem | Salt Crystals, Quartz, Ruby, Sapphire, Emerald, Amethyst, Sea Glass, Amber |
  | Wood | Log, Sticks, Bark, Resin, Hardwood, Heartwood, Petrified Wood (+ Driftwood) |
  | Plant | Leaves, Sapling, Vine, Mushroom, Lichen, Plant Fiber, Herbs, Grass Tuft, Mint, Wild Onion, Thorns, Cotton, Seaweed, Reed |
  | Flower | Thistle, Dye Flowers, Rare Petals, Nectar, Nightshade |
  | Fruit & Seed | Wild Apple, Acorn, Pine Cone, Seeds, Wild Berries, Ancient Seed |
  | Animal | Honeycomb, Bird Egg, Silk, Snail Shell, Fish Bone, River Clam, Coral (+ Feather) |
  | Magic | Rune Stone, Dryad Seed, Fairy Dust, Moonleaf, Mermaid Scale |

- **The Geode** (a Rare stone): Open it in the chest's Items: an Epic gem 35%, else it breaks into an
  Uncommon (35%) or a common (30%) stone material.
- **Treasures of the land**, held for good: Meteorite Shard +10% damage in every fight, Ancient Coin
  +10% coins for fish sold, Golden Acorn +10% chance of rarer things shaken out, Golden Apple +10% health for
  every creature, Moonbloom: every creature heals 2% of its health each turn, Sunpetal +10% coins from
  fights and the Farm (with the Sunken Crown: +20%). Told to all, like the Lake's.
- **The server** keeps one row a slot in `shake_spots` (`'<scene>.<kind>.<slot>'`: how often, when last)
  and takes it with `shake_take`, as for the gifts; `tools/supabase/schema.sql` has both. **Online** is
  a player whose page asked in the last 2½ minutes (every open page asks about once a minute, wherever it
  is): `players_seen` keeps when each last asked. The regrowing time is worked out when it is asked, so it
  changes for everything already shaken as players come and go (`respawnFor` in `js/game/forage.js`).
- **Trying it at home**: `node tools/play-local.mjs`, then `http://localhost:8124/?level=15&treasure&regrow=20`:
  every shake and every cast finds a treasure (`?treasure=100`: one in 100), and what was shaken glows
  again after 20 seconds.
- **The maps** mark what can be shaken (`shake` on a prop); `tools/art/shakespots.py` writes where each
  stands and where it is shaken from, and stops the build if there are too few to reach.

### Controls

The keys are the player's to change (Settings, Controls; `js/ui/keys.js`, kept on the device):

| Action | Keys at first |
|---|---|
| Walk | W A S D, the arrow keys |
| Go in / use | E, Enter |
| Open the chat | T |
| Cast and reel | Space |
| Close a window | Esc (fixed) |

A key given to an action leaves the one that had it. In the chat, a letter is always typed (a fishing key
that is a letter does not cast from there).

### Who is online

For a signed-in player (one with an email; a guest has none), the button at the bottom right of the world
(`js/ui/online.js`) counts everybody online, this player too,
and opens their list from the lobby's presence (`lobby.everyone`, every place):

```
 [look] Zoë B (you)            In the Outpost
 [look] Owl 444                Here, in the Outpost
 [look] Fox 12  AFK            In the Plaza           [Go]    ← Go: only to a place this player's level opens
```

A name opens that player's profile. Those in the same place come first, then by place and name.

### Notices

The big banners at the top (a Forest boss out, a treasure found, a merchant come) go after a few seconds;
each is also kept under the bell at the top right of the world for as long as what it tells of lasts
(`js/ui/inbox.js`, on the device: a reload keeps them).

| Notice | Kept until | Go |
|---|---|---|
| Forest boss | it leaves (30 min) | the Forest |
| Treasure found | 24 h after (also one found while away) | - |
| Merchant | it moves on (20 min) | its map |

### Travelling merchants

Now and then a merchant comes to the Plaza, the Forest, the Lake or the River with a cart, stays 20 minutes and
trades (the rules are `js/game/merchant.js`, the numbers `merchants` in `js/data/tuning.js`, the page
`js/ui/merchants.js` and `js/ui/screens/merchant.js`).

```
 every hour, 60 in 100: a merchant, the same for everybody → a banner: "Fishmonger is here in the Lake!" [Go]
 its cart stands at that map's one merchant spot (tools/art/merchantspots.py: near where the player arrives)
 walk up → the stall: 3 or 4 of its trades, picked for this player (the visit and the save's seed)
```

| Merchant | How often | Trades |
|---|---|---|
| Pack Peddler | 35 in 100 | the packs for coins (a shop's for less), 3 of a pack for 1 of the next tier, a mystery pack |
| Fishmonger | 25 | fish for packs, coins, bait, a Lucky Charm and Hot Cocoa |
| Collector | 28 | found materials traded up a tier, or for packs and coins |
| Curio Dealer | 12 | boosts, the Forge Charm and rare packs, for coins and a found material |

- **The trades are made, not listed.** `poolOf` builds each merchant's from the game's data by the rules
  in the tuning file, so a new pack, fish rarity, bait, boost or tier of materials brings its own.
- **No database.** When and who come from the clock alone (the hour's number decides it); what was taken
  is kept in the save (`merchant`: the visit last traded with and how often each trade was taken).
- **Picking.** A trade that takes found materials lets the player pick which (the move's `cards`); fish
  are picked for them, the cheapest first. A card got is shown face down and turned over. A trade made several
  times over (x2, x3) is one move (`times`): all of them, or none.
- **Two packs only merchants have.** The Advanced Materials Pack (3 materials, found ones of every tier
  too) and the Pack of Packs: one pack of creatures, each as likely (no materials pack). It is a rare trade (`rare`, weight 0.12)
  of the Collector and the Curio Dealer: about one visit of theirs in 14.
- **Trying it at home**: `node tools/play-local.mjs`, then
  `http://localhost:8124/?level=15&goods&merchant=curio&where=plaza&rare`: a merchant always about
  (`=kind`, `&where=map` to choose), its rare trades among its offers, and some of everything to trade.

### Night and the night market

```
 Paris 06:00 ────────── day ────────── 20:00 ───── night ───── 06:00
                                        │ maps outdoors go dark blue, lamps and fires glow
                                        │ the night market (Plaza) opens: 1 to 5 dear things, new every night
```

- **When.** From 20:00 to 06:00 in Paris (`night.zone`, summer time and all), the same moment for every
  player (`night` in the tuning file, `js/game/night.js`). A night is named by the day it began on there:
  02:00 on the 11th is the night of the 10th. The page and the server read the hour with `Intl`.
  Locally, `tools/play-local.mjs` takes `?night` (night all the time) and `?day` (never).
- **The look** (`js/ui/night.js`). Every map outdoors (Outpost, Plaza, Forest, Lake, River) and the
  world map are multiplied by a deep blue; campfires, lanterns, torches, the forge's glow, strings of
  lights and the night market's stall cut warm pools into it (found by their pictures' names). Lit windows and bulbs are drawn over all
  that, less the shape of whoever stands in front of them (`cover`). The
  Cave and the Library are indoors and stay as they are. The page checks every 15 seconds and says
  when night falls or day breaks.
- **The night market** (the Plaza's right-hand row). It opens at player level 20 (`player.unlocks`):
  till then it stands as itself with a level plate, lit at night like the others, and the server refuses
  its moves. It is a plain house with its
  shutters closed by day. At night the shutters open into a stall (`night` in its place: `nightshop-open[-snow]`). It sells 1 to 5
  (`count`, `countWeights`) of the things of `night.market.pool`, picked by weight from the night's name
  alone, so everybody sees the same. All are of the best and dear, one of each a player a night:

  | Thing | Coins |
  |---|---|
  | Mutated Epic Pack | 15,000 |
  | Pack of Packs | 6,750 |
  | Golden Epic creature (tonight's, `pick`) | 20,000 |
  | Rainbow Epic creature (tonight's) | 35,000 |
  | Epic material (tonight's) | 5,000 |
  | Riverside Feast | 4,000 |
  | Mutated Advanced Pack | 6,000 |
  | Golden Superior creature (tonight's) | 7,500 |
  | Rainbow Superior creature (tonight's) | 18,000 |
  | Hunter's Stew | 2,500 |

  A thing with `pick` is a card of that kind and rarity, drawn from the night's name too (`m`: golden or
  rainbow, numbered among those). No treasure: one sells for a million coins. By day a tap says when it opens (on the player's clock).
  The move is `nightBuy` (`item`); the save keeps `night: { key, bought }` (save version 21).
- **Night life's own** (`night.life.moonleaf`, `.moths`, `.stars`; `js/game/nightlife.js`, `js/ui/nightlife.js`). Each is a
  player's own (not shared, as the fireflies are), so many a night, and what it gives is the server's dice (`DICE`):

  ```
   Forest          3 moonleaf a night, glowing (same spots for all)   walk in → Moonleaf 4 : Rare Petals 1
   Plaza, Outpost  moths round the lamps, 3 and 2 out at once          walk in → 1–3 Stardust   (5 a night)
   Lake, River     a shooting star in 60% of 3-minute turns, 4 s       tap     → XP, a random kind (5 a night)
                   Player 1–2% · Fishing 5–10% · Luck 5–10% of the next level (a kind done or off: never)
  ```

  Moves `leafPick` (`spot`), `mothCatch` (`scene`, `lamp`), `starCatch` (`star`: its turn); the save keeps
  `night: { key, bought, leaf, moths, stars }` (no new save version: absent is nothing done). Where: `js/data/night-spots.js`
  (`tools/art/nightspots.py`); pictures `assets/night/` (`tools/art/nightlife.py`). A new XP kind (Mining) is one line in
  `XP_KINDS`, its giving in `starCatch` and its numbers in `night.life.stars.xp`. Locally `?stars`: one every 20 seconds.

### Winter: the first event

The season goes by the date, the same for everybody (UTC): **winter is 23 November to 18 January**,
every year (`seasons` in `js/data/tuning.js`, `js/game/season.js`). In winter:

```
 Outpost, Plaza, Forest, map   under snow, snow falling; lights on the shop, a snowman
 gifts 🎁   Outpost 3 · Plaza 4 · Forest 8 lying about at once, ❄ 3–7 each
            the first to tap one takes it; 10 min later another lies in that slot, somewhere else
 Event Shop (the Plaza's top right house)   ❄ → packs of any level (Epic too), Mutated packs up to Epic (limited each week, new on Monday 00:00 UTC), Material,
            Candy Cane, Santa Hat (1, worn at once), Gift Compass (1, a relic: kept, points to the nearest gift), Hot Cocoa, Fury, Lucky Charm, Study Lamp
            one thing a day at half price, the same for everyone
 Forge      Candy Canes → Frost Stag (16), Ginger Golem (8), Yule Boar (12), Holly Robin (10),
            Peppermint Blade (6), Yule Blessing (6): a creature of each element
 Frost Elder  the Forest boss, icy: +60 ❄ to each winner
 18 Jan     each ❄ left becomes 3 coins; a letter says so
```

- **Event cards** have the tier Event (level 40 at most) and an **edition**, "Winter 2026" (named "First Winter" till 0.48.34): a rosette
  over the picture's corner (`assets/icon/edition-<edition>.png`). Each event's cards are balanced
  for that event, not against another's.
- **Gifts are shared** like the Forest's creatures: which box lies where follows from the slot and
  how often it was taken (`js/game/event.js`, the spots in `js/data/gift-spots.js`, written by
  `tools/art/giftspots.py`); the server keeps the counts (`gift_spots`).
- **Boosts** run 30 minutes (using one again adds 30) and count in every fight meanwhile, the Farm by
  the share of its time they ran.
- **Snowballs** and the hat travel through the live channel; they are only for the show.
- Everything the shop sells is `event.winter` in `js/data/tuning.js`; the boosts and Hot Cocoa are `items`.

## Other players

Everybody who has the game open is in the same outpost, and you see each other walk about. There is
nothing to switch on. Players in the Plaza see each other there, and not those in the outpost: a
player's record in the live channel says which of the two they are in (`s`, absent for the outpost).

- **What you see of the others.** Their character walking and standing at places, their name over
  its head, and for a moment a small picture when something good happened to them: a pack when they
  opened one, a star for a perfect card, a crown for a boss beaten for the first time. A count in the
  corner ("3 here") shows while somebody else is there.
- **Chat.** The button at the bottom left opens it: one line of 120 letters at most, one every 1.5 s,
  to everybody online wherever they are, and as a blob over the speaker's head for a few seconds
  (your own too). The panel keeps the lines heard while the game is open; a reload empties it.
  Nothing is kept on the server: who comes later does not see it. What is new is counted on the button and the
  tabs, talk in red and drops in gold. A line is shown as text, and its name is the one
  the speaker's presence record gives (`chat` in `js/ui/lobby.js`, the panel `js/ui/chat.js`).
- **Profiles.** A right click on a player (a long press on a phone; on yourself too) opens a small
  menu; **Profile** shows their outfit, name, level, Cave stage, the day they started, where they are
  (and AFK), their badges, the creatures found by element, their numbers (fights, packs, fish, fishing
  fishing level, expeditions, crafts, best catch), their squad and their treasures. It is asked of that
  player's own game over the live channel (`pa`, answered with `pr`, once a second at most) and
  checked on arrival (`cleanSheet` in `js/game/sheet.js`): drawn, never stored, nothing on the server.
  So a player shows only while online, and a doctored game could show a doctored sheet: it changes
  nothing. Badges (`BADGES` there) are all read from what a save keeps: a Cave boss, a Forest boss,
  each fish set, a treasure held, a perfect, golden or rainbow card, first on the fishing leaderboard,
  and Winter 2026 (every advent door was one till 0.48.34).
- **Your name and look.** Settings has both: a name of 2 to 14 letters, digits, spaces and `. _ - '`,
  and the wardrobe ("Change look"): hat, hair, its colour, face and neck accessories, height (usual or tall), cape, top, trousers, boots and skin. The plain colours (white and
  black among them), the natural hair colours (`FREE_HAIR_COLOURS`) and one hairstyle (`FREE_HAIRS`) are free for everybody; the other hairstyles, the hair
  dyes, and the hats, capes, tops, boots and accessories of the clothes shop, once bought (the shop's tops and capes are shown on you there, as
  they look). A few things are never sold but earned, and wear a gold border there (`REWARDS` in `js/data/looks.js`, given by
  `js/game/rewards.js` after any move): the Captain's cap at fishing level 21, the Miner helmet for the Cave's first boss,
  the Knight helmet for a Forest party boss won, the Frost crown for all 24 advent doors, the Galaxy cape at player level 30. The crown is not sold: it is in the wardrobe for whoever holds the Sunken Crown treasure (`HAT_NEEDS` in
  `js/data/looks.js`), and while the treasure is not held, nobody sees it on you.
  Until you choose, you are an animal and a number ("Otter 142") with a look, both made from your game.
  The server checks both like any other move, and they stay with you when you start over.
- **The clothes shop.** A long, wide room of the Plaza, from level 6 (`js/ui/clothes.js`, the room itself by
  `tools/art/clothesshop.py`, `STANDS` there): hats on the left, capes and tops on the right, hairstyles on wooden heads
  (tried on in your own hair colour) and bottles of hair dye by the door; palms, lamps, shelves and a barber's corner along the walls and between
  the rows (`DECOR`). What a player wore before the shop opened stays theirs (the save's step to version 24). One price for each kind (`T.clothes.prices`);
  what is yours has no price on its stand. It has no menu: you walk up to a stand and have on what was on it, the stand left
  empty; walk up to it again and it is back. The tailor at the counter adds up what you are trying on and takes the
  coins (the move `clothesBuy`); what is not paid for stays behind when you leave, and the others
  see only what you own. What you own (`closet` in the save) is put on and taken off at its stand, or in the wardrobe,
  which the mirror opens too; at the mirror the wardrobe also keeps outfits, looks put on at once (`outfitSave`; one place
  free, more bought up to five with `outfitBuy`, `T.clothes.outfits`). The Santa hat of the Event Shop is kept the same way.
  An arch at the end of the runner leads into the back room (`tools/art/clothesback.py`, `js/data/clothesback.js`), where
  the stock changes with the date (`js/game/stock.js`, UTC, the same for everyone): the season's corner (`SEASONAL`:
  March-May, June-August, September-November, December-February), the week's stands (`WEEKLY`, `T.clothes.weekly`: four hats,
  two capes, two tops, new each Monday, every one in its turn), glass cases of face and neck accessories, and boots in the ten
  cloth colours; the back accessories hang on the wall, not sold yet (`NOT_SOLD_YET`). Each day three stands of what a player
  has not got are 20% cheaper for them (`T.clothes.sale`); the server sells only what is on the stands, at that price, and
  still sells what stood there ten minutes after the day or the week turned.
- **Pets.** From the Plaza's pet shop, level 8: twelve to buy (10,000 coins each, bought a baby) and three
  earned, never sold (a phoenix chick for the first treasure, a slime for 1,000 shakes, a baby dragon for the Cave's fifth boss).
  One follows you at a time, everywhere, and the others see it ([`js/game/pets.js`](js/game/pets.js) says it in one word,
  sent with the rest of you). Its bonus is the tag on its collar (5,000 coins a kind, yours for good, put on any pet): more
  coins, XP, rare fish, a faster auto rod, more for fish sold, rarer finds, more damage or more health, 3% as a baby and 6%
  grown, counted where the treasures' bonuses are (`treasurePct` in `js/game/event.js`), and only while it is fed. A meal
  (200 coins, or made of fish and fruit at the shop's table) keeps it fed a day; hungry, it sits with a bubble over it. Fed on
  seven different days, it is grown. Tap it in the world: it is fed if it is hungry and there is food (the best meal you have:
  honey treat, apple crunch, berry mash, kibble, then the shop's plain food; it eats from a dish put down in front of it), and
  once a day patted: it hops and brings a gift, a material or a pack (never coins), rarer the better its last meal
  (`T.pets.gift`, by meal: up to rare and epic materials and an Epic Pack after a honey treat, each pack as likely as its
  mutated version, no Materials packs; the table's tabs show it in
  stars). A batch at the table takes ten fish (twenty for kibble). Meals are kept by kind (`pets.food`: { meal: how many }; a
  save of before the kinds has its one count as plain food). A tap on the pet over a way out takes the way out. Its drawings are in [`js/data/pets.js`](js/data/pets.js) (three
  views, four poses, two sizes), drawn by [`js/ui/pets.js`](js/ui/pets.js); the numbers in `js/data/tuning/pets.js`.
  The shop is a room with no menu ([`js/ui/petshop.js`](js/ui/petshop.js); drawn by `tools/art/petshop.py`, which also
  writes `js/data/pets.js` from `tools/art/pets.json`): walk up to a pen and its baby follows you on trial (again: back in);
  one of yours is called out or sent back; a tag on the wall or the sacks go on the bill; the mixing table's panel makes
  food of what it takes; the keeper adds it up and takes the coins. Leave without paying and it stays in the shop. What is
  taken in a shop and not paid for is in a basket ([`js/ui/basket.js`](js/ui/basket.js)): the hero holds it, and its list,
  with an x a line, is in the room's corner.
- **The blacksmith.** On the Plaza, level 12 ([`js/ui/smithy.js`](js/ui/smithy.js); the room drawn by
  `tools/art/smithy.py`; the rules in [`js/game/smithy.js`](js/game/smithy.js), the numbers in `js/data/tuning/smithy.js`).
  It sells no equipment: two fine tables stand on its floor for the crafting to come (for now they only stand there).
  The smith at the anvil upgrades equipment as the Forge does, +1 to +10, likelier than at the Forge (`upgrade` with
  `at: 'anvil'`), the hammer going; a Forge Charm can be used there too (at both, it is one more chip among the costs,
  its picture and how many, tapped to use one: +15%); at the grindstone an
  equipment's stats are rolled again for coins and a material by its rarity: Cobblestone, Tin Ore, Copper Ore, Obsidian Shard,
  a Gold Nugget above (`smithReroll`: its +, level and number kept, the new roll better or worse). At the furnace an equipment
  not in a team nor on an expedition is smelted (`smithSmelt`): first a game at the fire, one of three at random
  ([`js/ui/smeltgames.js`](js/ui/smeltgames.js), each scored 0 to 3, harder for rarer equipment): holding the heat in a
  drifting band, pouring a mould to its line, skimming slag; then the equipment is gone and one material comes out, and one more for each point, drawn from a pool of stones, ores and gems with odds by the equipment's rarity
  (`T.smithy.smelt`).
- **The jeweler.** On the Plaza, level 14 ([`js/ui/jeweler.js`](js/ui/jeweler.js); the room drawn by `tools/art/jeweler.py`;
  the rules in [`js/game/jeweler.js`](js/game/jeweler.js), the numbers in `js/data/tuning/jeweler.js`). At the polishing wheel
  a found gem (quartz, amber, ruby, sapphire, emerald, amethyst) and coins make a polished one (`jewelPolish`); the two
  glass counters hold six pieces of jewellery in miniature (on a cushion, a bust, a roll, an easel, a stand): walk up to one to
  order it, and the jeweler at the counter makes it of polished gems, gold nuggets and coins (`jewelMake`). Both are counts,
  `made` in `js/data/cards.js`: no pack, merchant, shake or gift gives them. Their pictures are drawn by hand in
  `tools/art/jewels.py`. At the standing mirror, or the chest of gem drawers, one piece held is put on, or taken off: it is the look's `jewel`, one word
  more at its end (left out while none is worn, so the word is as before), drawn on the character (`js/data/hero-jewels.js`),
  and it gives a small bonus like a treasure's while it is held (`T.jeweler.wear`: the bracelet +3% coins, the amulet +3% XP,
  the ring +5% damage, the pendant +5% health, the brooch +5% rarer fish, the studs +5% for fish sold). The Jewelled Crown
  is decoration for now, on a little glass case of its own by the jeweler: not made, not worn.
- **How a character is drawn.** Out of layers of pixels written as text in [`js/data/hero.js`](js/data/hero.js),
  coloured by [`js/data/looks.js`](js/data/looks.js), onto a canvas ([`js/ui/hero.js`](js/ui/hero.js)): no picture
  files. A look is one short word ("pony.ginger.light.cream.grey.teal", `js/game/profile.js`), in the save and
  on its way to the others; with boots or an accessory four words more ("...teal.redboots.shades.none.none"). The clothes the
  shop added later and the accessories' layers are in `js/data/hero-clothes.js`; a frame is one pixel wider all round than its
  layers (`HERO.pad`), so a hat as wide as the frame still has its outline. A new hairstyle is three views in `hero.js` and its name in `looks.js`; a hat the
  same under `HATS`, with how far down it hides the hair (and its name in `looks.js`); a cape what is sewn on it, under `CAPE_MARKS`; a top of the shop its own torso, under `TOP_CUTS`. A new thing to sell
  is also a place in the room's `STANDS`. A tall body is the same layers with some rows drawn twice (`HERO.stretch`): its
  look word ends in ".tall".
  The art code reads the same two files (`tools/art/herodata.py`), so a stand shows what is worn. The people of the world (the casino's dealers, the
  merchants) are still the small hooded figures of `tools/art/world.py`.
- **Away.** A player who has not touched the game for two minutes, or whose game has gone out of
  sight (another tab, a window behind others), has "AFK zzz" over the head, the z's moving, and
  stands still and pale, on their own screen too. A touch, a key or a walk ends it.
- **Coming and going.** You are in the outpost for as long as the game is open, on screen or not:
  a game left open in the background keeps its character there, with the mark, and only closing the
  tab takes it away. The same account open on two devices is two characters.
- **Staying connected out of sight.** A browser does two things to a hidden page that would cut a
  character off, and `js/ui/cloud.js` sees to both. It slows the page's timers, so the word that
  keeps the connection open is sent from a worker instead. And the client library does not mend a
  broken connection while its page is hidden, so the link asks for it itself. What no page can do
  anything about: a phone that is locked, a computer that sleeps or a browser that puts the tab to
  sleep stops the game itself. The connection then ends after a short while, the character goes,
  and it is back as soon as the game runs again.
- **It is for show only.** Nothing another player sends can touch your cards, coins or battles: it
  is only ever used to draw a character, and names and places are checked before they are drawn. But
  the server does not check who says what there, so somebody who changes their browser's code could
  make a character stand where its player is not, or wear another player's name.

How it works: one private channel of Supabase Realtime, called `outpost`, which only signed-in
players can join (the two rules at the end of `tools/supabase/schema.sql`). A walk is one small
message that says where the player is going; every browser finds the way and plays the walk itself.
Who is here is the channel's presence: one record per player with name, look, place and whether
the player is away, written when the player arrives, changes name or look, or goes away or comes
back, and never for walking (Supabase allows five such writes per half minute; the game makes four
at most, and a walk seen after an "away" record counts as being back). A newcomer says hi and one player answers with where everybody is.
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
| Expeditions | Spare creatures are sent away for 30 minutes to 8 hours | One equipment or blessing per creature, of its element: Common, Basic, Uncommon or Rare. Longer trips find more of the rarer ones, and so does a luckier creature: luck = points for its rarity (Common 0 … Epic 45) + its level; each rarity step's odds are multiplied by (1 + luck/50) (`T.expedition.luck`). The send bar shows each chosen one's chance of a Rare. |
| Trail and Daily Hunt | You fight yourself | One pack per new stage, two per boss: a better one every ten stages, the first five plain and the next five mutated (`rewards.trail`: Starter 1-5, Mutated Starter 6-10, Beginner, Mutated Beginner, Advanced, Mutated Advanced, Epic 31-35, Mutated Epic from 36 on). A boss gives a Pack of Packs on top (`bossExtra`). One Starter Pack for the Daily Hunt. Every second Daily Hunt win gives a Mutated Starter Pack instead |

- **Cards.** 143 cards, 86 of them creatures. For each of Fire, Water, Earth and Air: five Common,
  four Basic, four Uncommon, five Rare and four Superior creatures (Earth has three Superior, Air
  four Rare), twenty equipment and twenty blessings (five each of Common, Basic, Uncommon and Rare)
  and one material. The 42 creatures and 24 of the items were drafted with `tools/art/draft.mjs`;
  the 108 items added on 2026-12-13 are drawn in `tools/art/items_<element>.py` from the shapes in
  `tools/art/itemkit.py`. Up to Superior a creature is a real animal
  with a touch of its element; the tiers after it (Exotic and up, none has a card yet) are to be
  far more fantasy and far less reality, and the draft tool asks for that by the brief's tier. Every stat of every card you get rolls a quality of its own, from 0 to 100: the stat is
  the design's base (at 0) up to the base plus 30% (at 100). So one copy of a creature can hit hard
  and be frail, and the next the other way round. About one card in 500 is perfect: every stat at
  100, which no stat reaches any other way. A card's face does not show the qualities; its details
  do, stat by stat. The top of a card shows its value, its level and its serial number, and a
  creature's damage and health stand beside its name. The value is the rolls and the rarity; it does
  not change when the card levels up.
- **Teams.** Five squads are kept (`teams.count` in the tuning file), so there can be one for each
  kind of enemy. One is in use: it is the squad that fights and farms. The row of numbers on the
  Squad tab and at the Cave's camp changes it; each number shows the elements of that team's creatures. A
  card may be in several teams. A card in any team cannot be fed away. A creature of a team that is
  not in use may go on an expedition, and that team cannot be taken into use until it is back. In
  the save, `squad` is the team in use, `team` its number, and `teams` the others.
- **Tiers.** A rarer creature is a stronger design, counts for more, and can reach a higher level:

  | Tier | Value | Highest level |
  |---|---|---|
  | Common | x1.0 | 20 |
  | Basic | x1.1 | 25 |
  | Uncommon | x1.2 | 30 |
  | Rare | x1.3 | 35 |
  | Superior | x1.4 | 40 |
  | Epic | x1.75 | 45 |

  Below them is Material, the tier of the crafting materials. Exotic (between Superior and Epic) and the
  tiers above Epic have frames and no cards yet.
- **Packs.** Two kinds, each three creatures of different elements. Each of the three rolls its
  tier by the pack's odds:

  | Pack | Coins | Sold from player level | Common | Basic | Uncommon | Rare | Superior | Epic | On top |
  |---|---|---|---|---|---|---|---|---|---|
  | Starter Pack | 150 | 1 | 60% | 27% | 13% | | | | |
  | Beginner Pack | 200 | 4 | | 60% | 30% | 10% | | | 4%: one material as a fourth card |
  | Advanced Pack | 400 | 10 | | | 60% | 30% | 10% | | 4%: one material as a fourth card |
  | Epic Pack | 800 | 20 | | | 30% | 45% | 22% | 3% | 8%: a Materials Pack, 2%: an Advanced Materials Pack (`bonus`) |

  Packs are also won by playing (the Trail's get better every ten stages); the Beginner and later ones are sold only from their level
  (`player.unlocks`; a pack that was given, by the advent calendar say, can be opened at any level).
  A pack that is not open yet shows in the shop with its level in place of its price. A press on a
  pack's picture shows its odds. Equipment and blessings only come from expeditions.
  Superior is the tier after Rare (value x1.4, highest level 40, an orange border of its own in
  `tools/art/frames.py`); its creatures come from the Advanced and Epic Packs. Epic creatures (five an
  element, beasts of myth: the tiers after Superior are fantasy) come from the Epic Pack only. A share for a tier that
  has no creature counts for nothing, and the first creature of that tier starts coming out with
  no other change.
- **Golden and rainbow cards.** A variation of a card is the same design with stronger stats and a
  look of its own: a golden card's stats count 1.25 times, a rainbow card's 1.5 times
  (`mutations` in the tuning file), and its value number rises with them. The card holds it as
  `m` (`gold` or `rainbow`). Only the four mutated packs hold them. Each is a pack that is sold,
  mutated (the Mutated Starter, Beginner, Advanced and Epic Pack): three creatures by the same tiers,
  each golden 85 times in 100 and rainbow 15, and no material or pack on top. They are not sold. The
  Mutated Advanced Pack is in no shop: the advent calendar, prizes and the travelling merchants give it.
  The Mutated Epic Pack comes from the advent calendar, the Pack of Packs and the merchants
  (the peddler swaps three Mutated Advanced Packs for one). Every pack's ends and ring are white,
  a mutated pack's yellow (`PLAIN` and `MUTATED` in `tools/art/packs.py`). The day's first Daily Hunt
  win gives a Mutated Starter Pack in place of its Starter Pack, 50 times in 100
  (`rewards.dailyBonus`); which days
  is fixed by the save's seed and the date. A variation is numbered in a count of its own (`countOf`
  in `js/game/cards.js`): a design has a plain #1, a golden #1 and a rainbow #1, and the card's key
  says which (`ember_fox#1`, `ember_fox__gold#1`, `ember_fox__rainbow#1`). The look is drawn in CSS over the card
  (`.card--gold`, `.card--rainbow` in `css/card.css`), so it needs no pictures of its own.
- **Materials.** Charcoal, Driftwood, Pebble and Feather: Material cards with a number like any other
  card and no stats or levels. They cannot fight, be carried, be fed or be fed to. They are for
  crafting. In the chest they lie under Items, with the packs.
- **Crafting.** The Forge makes one thing so far: one of each material gives an **Elemental Totem**, a
  Rare equipment of every element (`element: 'any'`), so it counts x1.5 on any creature (`fits` in
  `js/game/cards.js`). It comes from no pack and no expedition. The materials used are the oldest held;
  the totem rolls its stats like any card and takes the next number of its count from the server.
- **Version and what is new.** The number under the game's name comes from `js/data/version.js`.
  Raise it with every change that goes out, and add an entry at the top of `js/data/changelog.js`
  (a test fails when the newest entry is not the version). The number is a button: it opens the
  list of the last updates, and is marked NEW until the player has looked.
- **Elements.** Water beats Fire, Fire beats Air, Air beats Earth, Earth beats Water. Hitting the
  element you beat does 1.5x damage; hitting the one that beats you does 0.75x.
- **Battles.** Three against three, taking turns. A boss stage is one Elder alone: it takes a turn
  after each of yours and has about two creatures' health. A creature attacks, or uses its ability when it is
  charged. Auto can play for you, but only on stages you have already beaten. Nothing says what a move
  will do before it is made; the player finds out by hitting. The Farm's fights are still played on a
  board of their own (`js/ui/board.js`); the Cave's are played on the map (below).
- **Levels.** XP comes from the Farm and from feeding spare cards to a card. Each level adds 8% to a
  card's stats. A card stops at the highest level of its tier (the table above).
- **XP a win.** A Farm win gives 15 XP plus 1 for every stage (`farm.xpBase`, `farm.xpPerStage`), so
  every stage gives more than the one before it. `xpPerStage` must stay a whole number for that. (Up to
  save version 9 XP was counted five times coarser and a win gave 3, 3, 4, 4, 4, 4, 4, 5...: several
  stages in a row gave the same. Version 10 multiplied every XP number by five, level costs included,
  so nobody's level moved.)
- **The player's level.** The player has a level of their own, shown in the top bar ("LV 12" over a
  bar that fills towards the next one; a press shows what gives XP and what the levels open). Every
  fight won gives player XP, times the stage's number (`player` in the tuning file, the rules in
  `js/game/player.js`):

  | A win | Player XP at stage n |
  |---|---|
  | On the Farm | n |
  | A beaten stage again, by hand | 20 x n |
  | A stage for the first time | 1,000 x n (a boss: twice that) |
  | The day's first Daily Hunt | 1,500 x the next stage |

  A level costs 2,500 x L^1.4. The scripted player of `tools/balance.mjs` is level 4 to 5 after a day,
  15 after a week and about 25 after a month; fighting by hand is much the faster way.
  **What a level opens** is `player.unlocks`: packs, places and `forge: 7`.
  A key that is a place's id shuts that place: its plate says the level, walking to it says so, its
  address leads back to the world, and the server refuses its moves (`craft` for the Forge). To open
  something else by level, add its id there. A save from before levels (version 10) starts with the
  XP of the stages it has beaten and of the Farm fights it has had.
- **Staying on the newest build.** The page has a build number (`js/data/build.js`) that goes up by
  one with every change to any of its files: `node tools/stamp-page.mjs` gives it, and a test fails
  when the page changed and that was not run. An open game asks its host for that file every five
  minutes and when it comes back into sight, never from the browser's cache (`js/ui/update.js`). When
  the number there is higher than its own, the game loads itself again: at once if nothing is open, else as soon as
  the battle or sheet in the way is closed (a line says so meanwhile). Before it does, it fetches the
  page and every file it has loaded past the browser's cache, so the new page is not put together
  from new and old files. A game that is still old after that (the host gave old files) does not try a
  second time; it asks the player to reload. When the server says the page is behind, it asks every
  half minute; and the start screen for "different versions" puts itself right the same way.
  The version number has no part in it, so a small fix reaches open games without a new version.
  (A game opened before this was in, 0.19.1 or older, has to be reloaded by hand one last time.)
- **No catching up.** (Removed in 0.26.7.) Every card in the squad gains the same Farm XP. What the old
  x4 catching up gave a card stays counted in `cx` in the save: fed to another card, it passes on only
  the XP its wins gave by themselves.
- **Feeding.** A card can absorb other cards and takes all of their XP plus a bonus, and more for a rarer card
  (`T.feed.rarityXp`: 100 for a common up to 3,200 for an epic, so one with no XP yet is still worth it). It is permanent.
- **Expedition loadouts** ([`js/ui/loadouts.js`](js/ui/loadouts.js)): 3 groups of up to 3 creatures, shown, filled and
  chosen at the top of the Expeditions signpost (and on the Squad tab). Each has a marker: Ready, Chosen, "2 of 3 free",
  Out (with the time left), In squad, Empty; a creature that cannot go is dimmed (blue corner: out, red: in the squad).
  Creatures picked by hand can be kept as a loadout from the Send bar. Choosing a loadout's creatures, each wears a
  marker too: Chosen, Out (time left), In squad, or the other loadout it is in.
- **Locking.** Lock on a card's sheet (or right click a card, or hold a finger on it) keeps it: a padlock on it, and it cannot be fed, put up at the Market nor
  used at the Forge until it is unlocked (the server checks too).

## The server

The game is run by a server so that nobody can give themselves coins, cards or time. The browser
sends moves ("buy a pack", "attack that one"); the server plays them through the same rules
(`js/game`), with its own clock and its own dice, on its own copy of the save, and sends the save
back. The browser only keeps a copy for showing the game at once.

- **Players.** Everyone has an account from the first moment. A new player is a guest; adding an
  email in Settings keeps the same game and lets it be played anywhere. Sign-in is a link by email.
- **Card numbers.** One count per card for the whole game, so there is a single #1 of each. The
  golden cards of a design have a count of their own, and so have the rainbow ones. Every card ever
  created is in a ledger (`cards`) with the player it was created for, under its count
  (`ember_fox`, `ember_fox__gold`). A save from before the separate counts (version 6) has its
  golden and rainbow cards numbered anew by the server the first time it is opened; the numbers
  they held in the plain count are not given again.
- **Saves and their cards.** A save is one row (`saves`), and each card it holds a row of its own
  (`save_cards`, packed: [`js/game/cardrows.js`](js/game/cardrows.js)). A move writes the save and
  only the cards it changed, so a big inventory costs nothing extra; the page, once it holds the save
  the server had, is sent only the cards that changed too. A save from before this holds its cards
  itself, and they move to rows the next time it is played. (Do not go back to a function from
  before 0.42.0 once saves have moved: it would see them without cards.)
- **Fish and materials are counts.** Since 0.43.0 (save version 23) they are not cards with numbers
  but `stacks: { id: n }` in the save (`isStack` in [`js/game/cards.js`](js/game/cards.js)); a fish's
  heaviest is kept in the index (`g`). They take no number from the shared count and have no rows in
  `save_cards` or the `cards` ledger (old ledger rows stay, as history). The Bazaar trades them by
  how many. Do not go back to a function before 0.43.0 once saves have moved.
- **Time.** The Farm, expeditions and the Daily Hunt go by the server's clock. The day changes at
  midnight UTC for everyone.
- **The Forest.** What all players share there is kept by the server too: how often each spot was
  fought and when (`forest_spots`), and who joined which boss fight with which creature
  (`forest_joins`, the creature made from the player's own save). Two functions take a creature or
  a place in a fight in one step, so two players can never both get it.
- **Gifts.** How often each gift slot was taken and when (`gift_spots`); `gift_take` takes one in one
  step, so a gift goes to one player only.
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

### The owner's stats page

[`admin.html`](admin.html) shows how the game is doing, to its owner alone: players, coins, the Market, cards and
packs, how strong each card is, the casino, the server's speed. It only reads, its polls aside. It is turned on once:

1. Run `tools/supabase/schema.sql` again (its "stats" part), **then** deploy `play` again: from then on it counts
   what happens, a few rows a day ([`server/record.js`](server/record.js)).
2. Name the owner, in the SQL editor, with the email you play with:
   `insert into public.owners (user_id) select id from auth.users where email = 'YOUR EMAIL' on conflict do nothing;`
3. Deploy a second function the same way as `play`, named `admin`, from
   [`supabase/functions/admin/index.ts`](supabase/functions/admin/index.ts) ("Verify JWT with legacy secret" off too).
4. Sign in to the game with that email, and open `/admin.html` in the same browser.

The page's files are public, and hold no numbers: the database itself gives them to nobody but an account in
`owners` (`stats_read`), and no account id, email or seed goes out with them. Deploy `admin` again when
`server/admin.js` or `server/admin-edge.js` changed, or the game got new fish or materials.

Under Settings > Rules the page lists the owner's rules for Claude ([`rules.md`](rules.md)), from a copy in
`admin/rules.js`: run `node tools/admin-rules.mjs` after changing `rules.md` (a test fails until then).

- **All cards** ([`admin/cards.js`](admin/cards.js)): every creature, equipment, blessing, material, fish and treasure,
  how many players hold of it (golden and rainbow apart), and a box with its ability, stats, worth, and every way to
  get it with its chance, all worked out from the rules themselves. **Picture votes:** a card's details in the game ask
  "Do you like the picture?" (Yes / No, pressed again to take it back; only of a card found or held). The vote is
  kept in the save (`artVotes`, move `rateArt`) and each change is counted by the day as `art.up.<card>` /
  `art.down.<card>` (server/record.js), so it needs no table of its own. The gallery shows each card's likes and
  dislikes in the span chosen, and its "Picture votes" button lists only the cards with any.
  Its last switch, **Clothes** ([`admin/clothes.js`](admin/clothes.js)), shows every hat, cape, top, hairstyle, dye,
  pair of boots and accessory on a player, where it comes from (always in the shop, a season, the week's stands,
  earned, an event's shop, not yet) and how many players have it and wear it. Those two numbers need the stats query
  from `schema.sql` that sends each save's `hat` and `closet`; before it runs, the page says they are not counted.
- **Polls** ([`admin/polls.js`](admin/polls.js), rules in [`js/game/polls.js`](js/game/polls.js)): a question with 2 to 6
  answers goes into every player's mailbox ([`js/ui/polls.js`](js/ui/polls.js)). Players with a confirmed email vote
  once and may change it while it is open; they see how it stands after voting. Only totals are ever sent out. A poll
  may also let players write up to 200 letters with their vote: each sees only their own, and the owner reads them
  all on the stats page, never who wrote which. The
  polls and votes are tables of their own (`polls`, `poll_votes`), no part of a save. New polls need `schema.sql` run
  again and both functions deployed.
- **Messages** ([`admin/feedback.js`](admin/feedback.js), rules in [`js/game/feedback.js`](js/game/feedback.js)): the
  button under the bell ([`js/ui/feedback.js`](js/ui/feedback.js)) lets a player with a confirmed email write to the
  owner: Bug, Idea, Feedback, Balance, Question or Other, up to 1,000 letters, 10 a day. The game version, the place,
  the screen size and the browser go with it. The stats page lists them by kind, to answer, answered or put away,
  with the sender's name and level; an answer goes to that player's mailbox with a notice under the bell (changed:
  sent anew; emptied: taken back). The table `feedback` is no part of a save; it needs `schema.sql` run again and
  both functions deployed.
- **What is counted from that day on**: coins earned and spent, packs, cards used up, what people play, fights, the
  server's speed. The rest comes from what the game keeps anyway, and is there at once.
- **24 hours**: the last 24 hours by the hour, the one going on now the last: players, coins, cards and fish and
  materials created and removed, the Market, slow moves. (What is only counted by the day shows the server's day so
  far, from midnight UTC, and says so.) The hours are kept 3 days (`stats_hours`, `stats_hour_users`), counted from the day
  `schema.sql` is run again with them; **Created and removed** shows cards, or fish and materials (counts got and
  used up), by the day too.
- **Worth of all bags**: every card, fish and material players hold, at the worth in coins the game shows for it
  (`coinsOf`). The database hands the cards to the `admin` function, which adds them up and sends only the totals.
- **Every casino table**: rounds, chips bet and paid back (`chip.<table>.*`), next to what its rules keep in the long run
  (`returnOf` in `js/game/casino.js`). Packs from the wheel and its free spins are counted apart.
- **How a card is judged**: after a fight by hand or in the Forest the server plays it out 24 times with other cards
  of the same tier, level and upgrades in the squad. Only fights won 25% to 75% of the time that way judge a card.
- **The Fair test** is played in the browser, in workers ([`admin/fair.js`](admin/fair.js)), once for each build.
- **Trying it at home**: `node tools/play-local.mjs`, play a little, then `/admin.html` (the player there is the
  owner). `/admin.html?sample`: a made-up month of 14 players; `&fresh`: counted only since yesterday; `?stranger`,
  `?signedout`: what anybody else sees.

What is not covered: a player can still play their own battles as well as a computer could, and
can see what their next pack will hold by reading their save. Neither gives them anything the
rules would not.

## Changing the numbers

Every economy and balance number is in [`js/data/tuning.js`](js/data/tuning.js), and each feature's own in
[`js/data/tuning/`](js/data/tuning/) (fishing, river, merchants, casino, market, night, event, forage, forest): pack prices and
odds, coin rates, XP curves and level limits, how fast stages get harder, the rarity table. The cards themselves are in
[`js/data/cards.js`](js/data/cards.js). Saves never store levels, stats or values, only XP and the
quality each stat rolled, so changing a number takes effect on reload without breaking anyone's save.

After a change, run the tests and the balance report:

```
node --test "tests/*.test.js"
node tools/stamp-page.mjs         # after any change to the page: gives it its next build number (a test fails without it)
node tools/balance.mjs            # early game, creature balance, a 30-day player, growth per block
node tools/battle-cli.mjs 5 1 careful 6 ember_fox,river_otter,wild_boar    # read one battle as text
```

`tools/balance.mjs` takes several minutes. Pass `early`, `mirror`, `journey` or `blocks` to run one part.

## Adding a card

1. Add an entry to `js/data/cards.js`. Abilities and passives are built from a small set of blocks
   listed at the top of that file.
2. Draw its picture in `tools/art/` (see the creature files there) and add its id to `ORDER` in
   `tools/art/build.py`. While drawing, `python3 tools/art/preview.py <id>` puts the picture, the
   picture in a card frame and its outline into `build/preview/`, without touching `assets/`.
3. Run `python3 tools/art/build.py`. It redraws every image under `assets/` and writes contact sheets
   to `build/sheets/` for looking at them.

### Bigger pictures (128x96)

A card's picture may also be a 128x96 PNG (made with Retro Diffusion, for now the Golden Acorn and the
Golden Apple): put it at `tools/art/hd/<id>.png` and run the build, which copies it to `assets/art/` in
place of the drawn 48x36 one. The card shows it in the same window, with finer pixels. The drawn picture
stays: it gives the card its silhouette in the index. `draft.mjs --size 128x96` asks the Claude API for
one, its backdrop drawn by hand.

### A first draft of a picture from the Claude API

`tools/art/draft.mjs` asks the Claude API to write a picture's drawing function, shows it what the
code drew, and lets it improve the picture for a few rounds:

```
DG_AI_MODULES=<a node_modules folder with @anthropic-ai/sdk> ANTHROPIC_API_KEY=<your key> \
    node tools/art/draft.mjs briefs.json --rounds 3
```

`briefs.json` is a list of `{ "id", "name", "element", "rarity", "look", "kind" }`, where `look` says what is
in the picture and `kind` is creature (when left out), equipment, blessing, material or treasure. A material also takes `source` (rock, tree, bush, water): its backdrop is `scenes.found(source)`, the place it is found. Every round's code and picture land in `build/drafts/`, which git ignores; nothing in
`assets/` or in the creature files changes. A draft worth keeping is copied into its
`creatures_<element>.py` by hand and finished there. A run of four creatures, three rounds each, cost
about $1.60 with Claude Opus 5.5. The key is read from the environment only: keep it out of the repo.
The code that comes back is read before it runs (`tools/art/draft.py`): it may import nothing but
`math` and may not touch files or the system.

A card of a rarer tier needs a frame, which all 24 tiers already have in `assets/frame/`, and a
pack that gives it: a pack only holds the tiers its `odds` in the tuning file name. Give the new
tier a highest level there too (`level.max`); a tier without one has no limit.

## Layout

```
index.html        the one page
css/              base.css, card.css, screens.css, world.css (shared); forest, lake, library, event, merchant,
                  casino, market, river .css (each feature's own)
js/data/          tuning.js (+ tuning/ a file a feature), cards.js, statuses.js   numbers and card definitions
                  features.js                            features switched off while they are built
                  outpost.js, plaza.js, library.js, worldmap.js   the places' and the map's layout (written by the art build)
                  version.js, changelog.js               the version, and what changed in the last ones
js/game/          the rules: pure functions, no page, clock, storage or Math.random
js/ui/            world.js (the outpost, the Plaza and the Library's room), scenes.js (which of them, and its season),
                  places.js (what each place opens), screens/ (the menus),
                  lobby.js (the other players), cloud.js (the link to the server)
server/           the server's side: moves in, save out (bundled into supabase/functions/play)
admin.html, admin/ the owner's stats page: numbers.js (worked out), parts.js (its 55 parts), view.js (charts, tables), rules.js (rules.md)
assets/           pictures, frames, icons, packs, fonts
tools/art/        Python generators that draw every image (standard library only)
tools/balance.mjs balance and progression report
tools/e2e/        browser walk-through that takes screenshots
tests/            automated tests for the rules
```

The rules in `js/game/` get the time, the random seed and the save handed to them, and
`js/game/ops.js` is the only place a save changes. That keeps them testable, and means the same code
can run on a server later, which is what shared serial numbers, trading and friend duels will need.

## Several features at once

Features are built side by side (often by different agents, each in a git worktree of its own), and
merged into `main` small and often, not once at the end:

1. **A branch, a worktree.** `git worktree add ../dream-<feature> -b <feature>`; local play on a port of
   its own (`node tools/play-local.mjs 8126`).
2. **Switched off till it is ready.** Its place or scene id goes in [`js/data/features.js`](js/data/features.js)
   as `<id>: false`: merged into `main`, players see it as coming soon and the server takes nobody there.
   Local play shows it with `?features=on`. Switching it on (removing the line) is its release.
3. **Merge both ways, often.** `git merge main` into the branch at the start of each batch, and the
   branch into `main` (`git merge --ff-only <feature>` after that) once a batch is done and its tests pass.
   A branch a few commits from `main` merges without trouble; one 60 commits behind does not.
4. **Its own files.** A feature keeps to files of its own, so two features rarely change the same lines:
   - styles in `css/<feature>.css` (one `<link>` line in `index.html`), not at the end of `screens.css`
     or `world.css`;
   - numbers in `js/data/tuning/<feature>.js` (one `import` line and its key in `js/data/tuning.js`);
   - rules in `js/game/<feature>.js`, the page in `js/ui/<feature>.js` and `js/ui/screens/<feature>.js`,
     tests in `tests/<feature>.test.js`, art in `tools/art/<feature>.py`.
   What is shared by nature (`js/ui/main.js`, `js/game/ops.js`, `js/data/cards.js`) gets a few lines, and
   the feature's code goes in its own file.
5. **Release steps only on `main`.** The version (`js/data/version.js`), the changelog entry, the page's
   build number (`node tools/stamp-page.mjs`) and the server bundle (`tools/build-server.mjs`) are done on
   `main` when something goes out, never on a branch: on a branch the tests of the build number and the
   bundle fail, and that is expected. The two made files merge without stopping (`.gitattributes`, once
   `git config merge.ours.driver true` in a clone): build them again after a merge.
6. **Never stamp while the walk-through runs.** Open games load a new build by themselves, the test
   pages too: `tools/e2e/run.mjs` then fails for nothing.

## Browser walk-through

`tools/e2e/run.mjs` plays a new save through the whole loop in a headless browser at phone and
desktop size, walking the outpost from place to place, and saves screenshots to `build/shots/`. It
then checks the server side, puts several players in the outpost at once, each in a browser of
their own, and last checks the live link by itself. The repo has no dependencies, so point it at a
`node_modules` folder that has `playwright-core` and `@sparticuz/chromium`:

```
DG_NODE_MODULES=/path/to/node_modules node tools/e2e/run.mjs                # everything
DG_NODE_MODULES=/path/to/node_modules node tools/e2e/run.mjs lobby          # one part: phone, desktop, server, lobby or link
```

The walk-through never touches the real server. It gets a stand-in for it (`tools/e2e/cloud-fake.js`:
the real server code on a database inside the browser) and a stand-in for the live channel (a relay
in `tools/e2e/serve.mjs` that keeps to Supabase Realtime's ways, and fails the run if the game does
something the real service would punish).

The `link` part is the one check that runs the real client library (`assets/vendor/supabase.js`): the
game's own link code joins a channel of `tools/e2e/realtime-fake.mjs`, a small server that speaks the
live service's protocol. It checks that a hidden page keeps its connection alive while its timers
are slowed, and is back in the channel by itself after the connection is cut. Run it after putting
a newer client library into `assets/vendor/`.

### The casino

A house in the Plaza's left-hand row (`OPENED` in `tools/art/plaza.py`), opened at player level 20 (as the
night market; till then it stands with a level plate). Its door leads to two floors to walk around in
(`js/data/casino.js`, `js/data/casinoup.js`, drawn by `tools/art/casinoroom.py`; stairs between them).

- **Chips.** Bought and cashed at the cashier, 10 coins each both ways (`casino.chipCoins`); at most
  1,000 cashed out a day (`cashCap`). Every game is a move on the server (`casino*` in `server/play.js`
  MOVES), with the house's edge in the tuning file; the save keeps `casino` (save version 22).
- **Taking a bet back.** A right click on a table (a finger held on the bet) takes one chip off, a click on the
  bet all of it; at roulette, the chip on the place pointed at.
- **Ground floor:** the cashier, slot machines, the wheel of fortune (a free spin a day with a confirmed
  email), the shell game and a coin flip. **Upstairs:** roulette, Twenty-One (a deck of creature cards),
  high or low, a dice table, a creature duel, the bar (drinks that last a while) and the leaderboard.
- **Leaderboard** (`casino_board`, `casino_prizes` in the SQL): biggest win, net won and total bet, of the
  day and of all time. The first three of each tab when the day changes get a prize by letter.

### The Market

The Plaza's stall, from player level 10 (`market` in `player.unlocks`); trading needs a confirmed email.
One window: Buy, Sell and Yours. A card's sheet has two parts: the card (its stats and their quality,
0 to 100), then the Market (`js/ui/screens/market.js`).

```
 numbered cards (creatures, gear, treasures) ── the Auction House: each on its own
     buy now (up 3 days) │ auction (1/6/12/24/48 h; a bid 10% over the last; one in the last minute adds a minute)
 materials and fish ─────────────────────────── the Bazaar: an order book per card
     buy now · sell now · a buy order (its coins held) · a sell offer (its cards held); orders meet at the waiting one's price
```

- **The rules** are `js/game/trade.js` and the `trade*` / `bazaar*` moves in `js/game/ops.js`; the
  numbers are `trade` in the tuning file: a price from 2 coins (`least`), and the Market keeps 1% of
  each piece sold, rounded down but 1 coin at least (`fee`; the same in `market_fee`, schema.sql), so
  from 2 to 199 coins it is 1 coin. The sheet shows it by "You get": `-1%`, or under 100 coins (where the
  1 coin is more than 1%) the coins kept, with the coin icon. A card's
  value is shown as a guide only. The search bar (`js/game/marketsearch.js`) reads words like
  `fox rare <500`, `dmg90`, `hp70`, `q80` (every stat's quality on average), `#42`.
  On Buy, "Hide yours" leaves out the player's own cards and orders (kept on the device).
- **The server** keeps what is up and what is owed in the database (`market_listings`, `market_orders`,
  `market_owed`, `market_sales` and their functions in `tools/supabase/schema.sql`; the stand-in
  `server/memory-db.js` does the same for the tests). On every request it settles any listing whose
  time is up, for everybody, then gives the player what is owed to them (`marketGot`): coins for what
  sold, cards bought, won or come back, a bid outdone, with one letter. Who sold or bought is never shown.
  The ledger (`public.cards`) follows every card that changes hands.
- **Known gap:** a Bazaar trade is not undone if the player's save then fails to be written (the other
  Market moves are).
- Locally, `?market` puts made-up players' cards, auctions, orders and sales up.

## Not in this build

Friend duels; cards rarer than Superior; a wardrobe for hats;
the Neighborhood, the Mountains, the Lumberyard and the Beach; what the Plaza's Leaderboards and Sell shop open; sound.

## Credits

The pixel font is Silkscreen by Jason Kottke and the card font is Rubik by the Rubik Project Authors,
both under the SIL Open Font License ([`assets/fonts/OFL.txt`](assets/fonts/OFL.txt),
[`assets/fonts/OFL-Rubik.txt`](assets/fonts/OFL-Rubik.txt)).
