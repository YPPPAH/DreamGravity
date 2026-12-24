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
- **Grass and mystery-pack luck known beforehand:** what a grass fight drops and what a merchant's mystery pack holds
  come from the save's seed, which the page knows (`hashSeed(save.seed, 'forest', ...)`, `merchant.js mysteryPack`).
  A changed page can work it out first and only fight, or buy, when it pays.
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
