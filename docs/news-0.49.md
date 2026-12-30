# What's new 0.49: saved for the push

The owner, 2026-12-30: "dont do 49", then "save the thing and when we push on friday we put this on 49 with the
changes". So the deeper floors went into the game as 0.48.40 with no What's new entry of their own, and this entry
waits here. On the push day (Friday 2027-01-01):

1. Put the entry below at the top of `CHANGELOG` in `js/data/changelog.js` (version `0.49.0`, that day's date), and
   add to it what changed between 0.48.40 and the push (a picture each for the big things, a note for the rest).
2. The list keeps at most 6 entries (tests/data.test.js): drop the oldest, 0.43.0, and its Spanish.
3. Put the Spanish below at the top of `js/lang/es/news.js`.
4. Set `js/data/version.js` to `0.49.0`, then stamp-page and build-server as usual.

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
