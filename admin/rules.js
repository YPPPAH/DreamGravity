// The owner's rules for Claude, as rules.md has them: the stats page shows them under Settings > Rules (admin/parts.js).
// Written by tools/admin-rules.mjs from rules.md: never by hand. A test fails when rules.md changed and that was not run.
export const RULES = [
    {"n":1,"given":"2026-12-04","changed":["2026-12-29"],"removed":null,"text":"Commit when a feature or fix works, not after every edit."},
    {"n":2,"given":"2026-12-07","changed":[],"removed":null,"text":"Small updates don't get an entry in the update log, but they raise the version."},
    {"n":3,"given":"2026-12-13","changed":[],"removed":null,"text":"Each batch adds 0.X.+1 to the version."},
    {"n":4,"given":"2026-12-14","changed":["2026-12-29"],"removed":null,"text":"When asked to build something, build the final result, not a sketch."},
    {"n":5,"given":"2026-12-18","changed":[],"removed":null,"text":"Remove the logging completely: the server writes no log lines."},
    {"n":6,"given":"2026-12-20","changed":[],"removed":null,"text":"Keep the zoom the same on all maps, so the character is always the same size."},
    {"n":7,"given":"2026-12-21","changed":[],"removed":null,"text":"Stop telling me to look for things in folders: I can't reach them."},
    {"n":8,"given":"2026-12-23","changed":["2026-12-31"],"removed":null,"text":"Follow the same card language; don't invent texts. What it means (the owner, 2026-12-31): \"R8 means that you use the card usual spots because in some cases you were putting texts were it should not be\". So a card's texts go only in its usual spots. Naming a new item is not inventing a text."},
    {"n":9,"given":"2026-12-24","changed":[],"removed":null,"text":"Save notes in git, because this place can be deleted at any time."},
    {"n":10,"given":"2026-12-24","changed":[],"removed":null,"text":"When I say I want to change items from a list, ask me how to do each one before building."},
    {"n":11,"given":"2026-12-29","changed":[],"removed":null,"text":"The Forest boss can't be done alone: 2 players at least."},
    {"n":12,"given":"2026-12-29","changed":[],"removed":null,"text":"Every place you can interact with should have its tooltip."},
    {"n":13,"given":"2026-12-29","changed":[],"removed":null,"text":"Locked cards are indestructible, but usable."},
    {"n":14,"given":"2026-12-30","changed":[],"removed":null,"text":"Never delete player data. Changing it from one format to another is fine, as long as nothing in it is lost."},
    {"n":15,"given":"2026-12-30","changed":[],"removed":null,"text":"Every feature of the game is tracked on the admin panel, in a useful way."},
    {"n":16,"given":"2026-12-31","changed":[],"removed":null,"text":"Balance all activities to give about the same amount of resources (coins and the rest) for the time played: PvE (Cave and Forest), fishing and mining alike."},
    {"n":17,"given":"2026-12-31","changed":[],"removed":null,"text":"A single rarity has only one border, whatever the card. Materials are the exception: they keep their own borders."},
];
