# What's new 0.49: saved for the push

**Done 2027-01-01:** this entry went into `js/data/changelog.js` as 0.49.0 (with four more pictures: the Fortune
Stone, the townsfolk, the Town hall, the two rods and Heroic fish; 0.43.0 dropped), its Spanish into `js/lang/es/news.js`.
Kept for the list of what changed since 0.48.40.

The owner, 2026-12-30: "dont do 49", then "save the thing and when we push on friday we put this on 49 with the
changes". So the deeper floors went into the game as 0.48.40 with no What's new entry of their own, and this entry
waits here. On the push day (Friday 2027-01-01):

1. Put the entry below at the top of `CHANGELOG` in `js/data/changelog.js` (version `0.49.0`, that day's date), and
   add to it what changed between 0.48.40 and the push (a picture each for the big things, a note for the rest).
2. The list keeps at most 6 entries (tests/data.test.js): drop the oldest, 0.43.0, and its Spanish.
3. Put the Spanish below at the top of `js/lang/es/news.js`.
4. Set `js/data/version.js` to `0.49.0`, then stamp-page and build-server as usual.

What changed between 0.48.40 and 0.48.69, for step 1 (the big ones first):

- 0.48.69: the Fortune Stone by the pickaxe (R16-9): with the Adamantite Pickaxe x1.6 / x3.3 / x6.8 / x8.5 / x28.6 and
  the Orichalcum Pickaxe x1.2 / x3.0 / x6.0 / x6.1 / x18.5 on floors 2 to 6 (they break rock so fast that the Stone's
  own numbers paid far more than fishing), the others as before; its card shows the numbers for the pickaxe held.
  Fortune Shards likelier each floor down (R16-10): 1 rock in 250 / 150 / 90 / 50 / 30 / 12 on floors 1 to 6, so the
  Stone is raised on the floor you mine; +4 and +5 take 50 and 80 shards (were 25 and 35). The stats page's All cards
  has a Relics tab: the relics are off the Treasures tab.
- 0.48.68: the Fortune Stone (Epic relic, made and raised at the Mountains' tool shed from Fortune Shards, found in 1
  rock in 250 on any floor, plus ingots and coins): while held, the deeper floors' rocks give their finds many times
  over (+1: floor 2 x1.6; +2: floor 3 x3.7; +3: floor 4 x9.4; +4: floor 5 x11.7; +5: floor 6 x28.6), so a deeper floor
  pays about what the one above does (rule 16). The Heart of the Mountain's Fortune is 50% (was 20%).
- 0.48.67: townsfolk quests pay player XP by the task: 1% of a level for a task done in one go (upgrade, craft,
  open packs...), 2% for one of a few minutes (fish, Forest and Cave fights, shaking); it was 5% for any. Each
  fishing level reached gives 4% of a player level (was 1%), as its levels take 4 times the XP since 0.48.64.
- 0.48.65: two rods above the Leaping Salmon Rod, made at the River's mill, never sold: the Stormcaller Rod (Heroic,
  fishing 45: the Leaping rod, its 3 parts from the fish run, 2 Heroic fish, 3 Sapphires, 150,000 coins; rarer fish x2.6,
  zone +16%) and the Leviathan Rod (Elite, fishing 50: the Stormcaller, its 3 parts, 5 Heroic fish, 2 of each mine gem,
  400,000 coins; x3, zone +18%). The rarer fish (Uncommon up) come 15% less often for everybody (rule 16).

- 0.48.64: each fishing level takes 4 times the XP (B35): levels 1 to 50 take about 15 hours of fishing, not 4. Nobody
  loses a level: every player's fishing XP is multiplied by 4 with it, so levels and bars stay where they were.

- 0.48.63: the Forest pays more for the time (rule 16): more coins a win (10 + 1.2 a level), Materials, packs and
  Forge Charms likelier, and still fair when the creature brought is well above the wild one; the inner ring's
  creatures grow with the creature brought (12 levels under it to 2 over). The rod fishing by itself takes twice as
  long (the best rods 2 minutes; Smoked Fish, the Golden Reel and pets still cut it); otters too.
- 0.48.62: one frame for each rarity (rule 17): the Heroic fish wear the frame of the Heroic pickaxes and relics.
  0.48.61: packs while fishing and mining: a Fishing Pack on about 1 catch in 40 (the Advanced one now and then from
  fishing level 30), a Mining Pack in 1 rock in 700 (one in ten the Advanced one from Mining 30). The Mining Packs cost
  what they hold: 2,500 and 3,700 at the Pack Peddler (one swaps for one Advanced). 0.48.60: every leaderboard may pay a
  fishing or mining pack (a quarter of the days); relics wear the pickaxes’ frames. 0.48.59: the chest’s Items tab opens
  again.
- 0.48.57: townsfolk ask for what a player holds most of (likely, not sure), from 1 up to 15% of the pile (at most
  50), and pay in the things of their kind the player holds least of, worth the same, plus packs worth about half (a
  pack of what the player misses, now and then a random one), in place of coins; kept for the day. Giant relics that
  change hands can't change hands again for 7 days (a warning says so first). An Auto pick button on the merchants' pick
  sheets. The Index pays more (mutated packs on the rainbow rows, +300 Stardust per Epic on family pages), the Deep
  goes about twice as deep (2 Trail stages a step), three Forge blessings take Moonleaf or Rare Petals (night plants give
  Nightshade too), the Blasting Charge takes starmetal ore, the mystery pack costs 225. A townsperson's window keeps the
  hero in view. Stats page: Players together (part 72), finished town buildings locked instead of taken down.
  0.48.58: a request's XP and gift follow its size (a few stones, little XP and seldom a gift); the chest's Tools show
  every pickaxe and rod owned; Heroic cards lose the red banner.
- 0.48.56: the Mining leaderboard pays its first three each day, on both tabs (Most blocks broken, Mining level), by
  letter like the other boards. Four new packs: Fishing Pack and Advanced Fishing Pack (3 fish of the Lake and the River),
  Mining Pack and Advanced Mining Pack (3 ores, a handful of each): leaderboard prizes, Marina's and Dusty's gifts, the
  order board and the Peddler. A new fish rarity above Epic, Heroic: five at the Lake, five at the River. Plus about 70
  fixes from a bug hunt (townsfolk shown after a reload, gifts kept for the day, the update screen, phone layouts).
- 0.48.50: townsfolk: ten people who walk about the Outpost, Plaza, Forest, Lake, River and Mountains by the hour
  (Paris time; home at night but for the night guard), the same for everybody. Each day three ask a player for a few
  things (fish or materials) and two give a small task (win Forest fights, open packs, craft...); each pays coins,
  player XP and a gift (0.48.53: some of what the next pickaxe takes, ores, a geode, Stardust or a pack). A "!" or "?"
  over the name shows who has a job (a big one: worth a picture).
- 0.48.55: between places the loading screen shows the place's own scene (the mine for the Mountains, the River's,
  the Forest's, the Hollow's...; the snowman's too in winter); while the game is being updated, the loading screen
  says so instead of a bare page; the update's time shows for a while when the game is opened or come back to, and
  stays in the last half hour; the townsfolk walk all over the maps; ores from the townsfolk and the order board go by
  the player level.
- 0.48.54: four more loading scenes: the mine (a geode breaks out of the rock), the River at dusk (an otter with a
  trout, a salmon over the dam), the Forest's tall grass (a wolf leaps out) and Giant's Hollow (the Giant wakes, the
  catapult fires); nine in all (worth a picture).
- 0.48.53: the Mountains' order board pays a gift with every order (the same kinds); the crafting windows' button row
  is slimmer, so the recipes show; the fisher's hut window without the picture of the hut; the update's day and time
  shown at the top of the screen when the owner sets it; a page on another version than the server's cannot play.
- 0.48.49 and 0.48.51: the Town hall's room redrawn: the board up at the back under the clock, the clerk's counter
  beside it facing the hall, the council's table in the middle, a red rug at the door, the bingo board near the back
  wall (0.48.53); a picture of each building built hangs on the wall once it stands.
- 0.48.48: the Town hall is wider and has a room inside: a board with up to three town projects at once, a gold
  "Built!" banner for everybody when one is built; the bingo board moved in there (a big one: worth a picture).
- (0.48.52: the stats page only: a part for each feature, rule 15; not for players. The page now keeps the language
  played in, in the save.)
- 0.48.47: the mine's way down sits in a small room of its own, with a boosted chest beside the ladder.
- 0.48.46: the Leaping Salmon Rod a little better than the Golden Rod.
- 0.48.45: the furnace smelts several pieces at once, as the cauldron does.
- 0.48.41: Giant's Hollow walled by rock (no background round it).
- (0.48.42 to 0.48.44: rules and the stats page only, nothing for players.)

The four pictures are in the repo already, unused till then: `assets/news/floors.png`, `pickaxes.png`,
`mineitems.png`, `deeprelics.png` (168 x 100, taken from the game at x2; how: the shoot script of 2026-12-30 hid the
counts and the bar's numbers, and used the cavern's sides for the pickaxes and plain dark for the relics).

## The entry

```js
    {
        v: '0.49.0', date: '2027-01-01', title: 'The deeper floors',
        shows: [
            { pic: 'floors', name: 'Four deeper floors', at: 'The mine', lines: ['Floors 3 to 6, at Mining 20, 30, 40 and 50', 'Harder rock, new ores, gems and orders'] },
            { pic: 'pickaxes', name: 'Two new pickaxes', at: 'Tool shed', lines: ['Adamantite at Mining 40, Orichalcum at 50', 'Each one digs all of its floor\u2019s rock'] },
            { pic: 'mineitems', name: 'Eight new mine items', at: 'Tool shed', lines: ['Flare, Rope Ladder, Drill, Warp Stone and more', 'A Blasting Charge for rock too hard for dynamite'] },
            { pic: 'deeprelics', name: 'Relics in deep chests', at: 'Floors 3 to 6', lines: ['Two to find on each floor, kept for good', 'Double finds, a map to the way down and more'] },
        ],
        notes: [
            'Also new: treasures twice as strong (fight ones half again), dynamite by rock hardness, the way down anywhere below.',
            'Settings, Moving: walk by tapping, by dragging, or with a joystick.',
        ],
    },
```

## Its Spanish

```js
    // ---- 0.49.0
    'The deeper floors': 'Los pisos profundos',
    'Four deeper floors': 'Cuatro pisos más hondos',
    'Floors 3 to 6, at Mining 20, 30, 40 and 50': 'Pisos 3 a 6, con minería 20, 30, 40 y 50',
    'Harder rock, new ores, gems and orders': 'Roca más dura, nuevos minerales, gemas y pedidos',
    'Two new pickaxes': 'Dos picos nuevos',
    'Adamantite at Mining 40, Orichalcum at 50': 'Adamantita con minería 40, Oricalco con 50',
    'Each one digs all of its floor\u2019s rock': 'Cada uno pica toda la roca de su piso',
    'Eight new mine items': 'Ocho objetos nuevos de mina',
    'Flare, Rope Ladder, Drill, Warp Stone and more': 'Destello, Escala de Cuerda, Taladro, Piedra de Retorno y más',
    'A Blasting Charge for rock too hard for dynamite': 'Una Carga Explosiva para la roca que la dinamita no rompe',
    'Relics in deep chests': 'Reliquias en cofres hondos',
    'Floors 3 to 6': 'Pisos 3 a 6',
    'Two to find on each floor, kept for good': 'Dos por piso, para siempre',
    'Double finds, a map to the way down and more': 'Hallazgos dobles, un mapa a la bajada y más',
    'Also new: treasures twice as strong (fight ones half again), dynamite by rock hardness, the way down anywhere below.': 'También nuevo: tesoros el doble de fuertes (los de combate, la mitad más), dinamita según la dureza y la bajada en cualquier sitio más abajo.',
    'Settings, Moving: walk by tapping, by dragging, or with a joystick.': 'Ajustes, Moverse: anda tocando, arrastrando o con un joystick.',
```
