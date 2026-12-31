# Rules

The owner's rules for Claude. Follow them always. Only rules the owner gives go here, each with the date it was given. If at some point there are conflicts (between rules, or between a request and a rule), tell the owner.

Each rule keeps its number for good, so "rule 4" always means the same rule, and on GitHub `rules.md#rule-4` links straight to it. A new rule takes the next number. A rule that is taken back keeps its number and is marked as removed.

The owner's stats page shows these rules too (Settings > Rules). After changing this file, run `node tools/admin-rules.mjs` (a test fails until it is run).

## Rule 1

**2026-12-04, changed 2026-12-29**: Commit when a feature or fix works, not after every edit.

## Rule 2

**2026-12-07**: Small updates don't get an entry in the update log, but they raise the version.

## Rule 3

**2026-12-13**: Each batch adds 0.X.+1 to the version.

## Rule 4

**2026-12-14, changed 2026-12-29**: When asked to build something, build the final result, not a sketch.

## Rule 5

**2026-12-18**: Remove the logging completely: the server writes no log lines.

## Rule 6

**2026-12-20**: Keep the zoom the same on all maps, so the character is always the same size.

## Rule 7

**2026-12-21**: Stop telling me to look for things in folders: I can't reach them.

## Rule 8

**2026-12-23, changed 2026-12-31**: Follow the same card language; don't invent texts.

What it means (the owner, 2026-12-31): "R8 means that you use the card usual spots because in some cases you were putting texts were it should not be". So a card's texts go only in its usual spots. Naming a new item is not inventing a text.

## Rule 9

**2026-12-24**: Save notes in git, because this place can be deleted at any time.

## Rule 10

**2026-12-24**: When I say I want to change items from a list, ask me how to do each one before building.

## Rule 11

**2026-12-29**: The Forest boss can't be done alone: 2 players at least.

## Rule 12

**2026-12-29**: Every place you can interact with should have its tooltip.

## Rule 13

**2026-12-29**: Locked cards are indestructible, but usable.

## Rule 14

**2026-12-30**: Never delete player data. Changing it from one format to another is fine, as long as nothing in it is lost.

## Rule 15

**2026-12-30**: Every feature of the game is tracked on the admin panel, in a useful way.

## Rule 16

**2026-12-31**: Balance all activities to give about the same amount of resources (coins and the rest) for the time played: PvE (Cave and Forest), fishing and mining alike.

## Rule 17

**2026-12-31**: A single rarity has only one border, whatever the card. Materials are the exception: they keep their own borders.
