# plan.json

```json
{
  "title": "Five Minutes Away",
  "note": "SAMPLE · AI VOICES",          small label on every frame; leave out for none
  "cast": { "me": "hero", "mom": "mom" },        role -> character in cast.json
  "narrator": "me",                                whose voice tells the story
  "bpm": 138,                                      optional music speed
  "beats": [ ... ]                                 one per sentence, in order
}
```

## A beat

```json
{ "text": "He had not even left the house.",
  "set": "street",
  "place": { "grump": [0, 0.5, 0], "me": [-1.5, -0.4, 25, "angry"] },
  "do":    [ { "who": "grump", "do": "drop", "at": "w1" } ],
  "props": [ { "prop": "suitcase", "pos": [1.2, 0, 0.2], "yaw": -15 } ] }
```

- **text**: spoken and captioned. `say`: optional different spelling for the voice only.
- **speaker**: a role who says this line with moving lips, in their own voice (captions turn yellow). Animals can't speak.
- **place**: who is in the picture: `[x, z, yaw, face]`. x is left/right (-1.7 to 1.7 fits a wide shot), z is toward the
  camera (-1 back, 1 front), yaw 0 faces the camera, positive turns to the picture's right. Only placed roles appear.
  People are about 2 wide with their arms, so keep them 2 or more apart. Each beat starts fresh from `place`.
- **set**: `apartment`, `street`, `park`, `shop`, and at night `night_room` (mine) and `night_next` (next door).
- **light** (night sets): `"dark"`, or switched on a word: `[["dark", 0], ["big", "w5"]]`. `big` = ceiling light, `soft` = only the `bedlamp` glows,
  `fridge` = only an open `fridge` (its `open` option is when the door swings). Show the place the line names.
- **life**: passers-by, 0-5 (street and park only; default 4 and 3). Use 0-2 when the picture feels busy.
- **hold**: extra seconds of silence after the line, for a joke. `gap`: pause before it.
- **music**: `"stop"` silences the music for that beat. Best just before a punchline.
- **sfx**: `[["ding", "w3", 0.5]]`: ding, boing, pop, whoosh, thud, bwomp, scratch, sparkle, boom. Also: spray, sniff, fan, knock, heartbeat,
  tada, womp (sad trombone), record (music-stop scratch), glass, ring, riser, slap, click, fridge. Actions already have sounds.

## Times

`"w3"` = the start of the 4th word (counting from 0), `"w3+0.2"`, `"end-0.5"`, or seconds from the beat's start.
**`fall` and `drop` land ON their time**, so put them on the word that should hit.

## Actions

| action | options |
|---|---|
| `run`, `walk` | `to: [x, z]`, `until`, `then` (yaw after arriving) |
| `fall`, `drop` (from the sky: `height`, `land: "feet"`), `get_up` | flops sideways, face to camera |
| `launch` (shoots up), `jump` (`height`), `sink`, `pop` (appears), `grow` (`by`), `spin` (`turns`), `shake` (`until`) | |
| `wave`, `point`, `cheer`, `shock`, `think`, `shrug`, `plead`, `dance`, `sit`, `rest` | last until the next action or `until` |
| `hold` | `item`, `until`: phone, mug, coin, bottle in one hand; pizza_box, suitcase, crate, product in two |
| `face`, `look` (`dir: [x, y]`, -1 to 1), `turn` (`yaw`), `nod`, `no`, `hide`, `show` | |

Any action can also carry `"face"`. There are 28 hand-drawn faces (pictures: `assets/cast/_faces.png`):
laugh grit sly smirk happy shock uneasy / chill upset glare suspicious bruh smug pain / scream rage sparkle think panic content
nervous / joy sideeye angry sob flat scared awkward. Older names (sad, love, confused, worried, ...) point to the closest one.
They are cut from `assets/faces/_sheet.webp` by `tools/faces.py` (needs `pip install pillow`). Its tables fit this sheet only, so a
different sheet needs new ones.
Animals can move, jump, drop, launch, shake, pop, grow, look and make a shocked face; not arm poses.

## Props

phone, bottle, pizza_box, suitcase, product, table, sign (`text`, `\n` for lines), crate, coin, mug, plant, balloon
(`color`), bed, lamp, sock, stink (green puffs), bedlamp (stand-in soft light, can be held), fridge, giftbox (stand-in product, can be held; `open` lifts the lid), bigbox (a person fits inside), bow (`"wear": "me"` puts it on a head, with `pos` as the offset from the face), scent (floating petals). Aim a camera at a raised prop with `ly` (height). Options: `pos: [x, height, z]`, `yaw`, `scale`, `at` (when it appears), `until`, `name`,
`do: "drop"` or `"pop"`. A product stands on a table: `pos: [0, 0.865, 1]`.

## Camera

Leave `shots` out and cuts happen about every 1.5 s on words, following the action. Add them to fix or sharpen a moment:

```json
"shots": [ { "on": "grump", "size": "wide", "height": "low", "at": 0 },
           { "on": ["grump", "me"], "size": "medium", "az": 12, "at": "w4" } ]
```

`"meme": true` on a shot slams the camera in, tilts it and adds a boom. One every 5 seconds at most. `tilt` sets the angle.
`on`: a role, several, or `"prop:suitcase"`. `size`: xclose, close, medium, wide, full. `az`: side angle, -35 to 35.
`height`: low, chest, high. One line, one idea: go close for a reaction, wide for a fall.

## What `check` reports

| tag | fix |
|---|---|
| HOOK | start beat 1 with run, drop, launch, fall or pop in the first second; shorten the line |
| FACE ... out of frame | wider size, or move them toward x 0 |
| FACE ... blocked by X | move them apart, or change `az` |
| FACE ... not visible | they launched or haven't dropped yet: cut to someone else |
| LONG / SHORT | add a cut / move or remove one |

## cast.json `look`

`skin`, `top`, `pants`, `shoe`, `hair` (colours); `hairStyle`: mop, bun, spiky (with `cap`, `band`), mohawk (`crest`,
`crest2`), messy, fluffy, swept (`hair2`); clothes: `tee` (cat print), `hoodie` (`top2`), `cardigan`, `tie`, `bag`, `skirt`,
`cuff`, `patch` (shoulder), `emblem`, `pouch` (accent colours), `sole`, `fore` (bare forearm colour), `shin` (shorts); `wide` (1 = normal). Outside `look`: `height` (1.2 = tall), `face`
(`stubble`, `glasses`, `lash`, `blush`, `brow`, `browC`, `eye`), `voice` (a Microsoft voice `name`, `rate`, `pitch`).


## Music

The default is a sneaky comedy groove. `"music": "dream"` at the top of the plan (with `"bpm": 96`) plays our own hazy, nostalgic
track. Both are synthesized, so there is nothing to license. To use a track the user has the rights to, save it as
`audio/music.mp3` in the story folder. Never rip songs from YouTube or other sites.

## Product link card (call to action)

Put this on the last beats. The card pops in, stays, and points down to where the platform shows the link:

```json
"cta": { "title": "WANT THE SAME ONE?", "button": "PRODUCT LINK BELOW", "link": "[ your product link here ]", "at": "w0" }
```

It is a picture, so nobody can tap it: add the real link in the post itself. Use `link` for a short web address or a placeholder.
