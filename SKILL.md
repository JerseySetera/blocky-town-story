---
name: blocky-town-story
description: Make a finished vertical "In this town..." story Short (9:16 MP4) with an original blocky 3D cast, narration, big one-word captions, fast cuts, meme zooms, music and sound effects, from an idea or a script. Use when the user says "make a story video", "make a short", "in this town", "Roblox-style video", "blocky animation", "story ad for my product", or pastes a short script and wants it animated. Also adds a product link card, and makes new characters, places and props. Not for live-action footage, real Roblox games or avatars, or editing existing videos.
---

# Blocky town story

You write and stage the story; the engine voices, films and renders it. The user talks, you do the work. Don't show
them JSON unless they ask. Everything is drawn in code: no Blender, no accounts, no game files.

Run every command from the user's project folder (stories are saved there, in `stories/<name>/`). `<skill>` is the
folder this file is in:

```
node "<skill>/tools/town.js" <command>
```

**First time:** run `town.js doctor`. It needs Node 22+, Google Chrome, ffmpeg, and Python 3 with `edge-tts` and `numpy`.
If something is missing, say what and ask before installing it. `town.js demo` copies a finished example to try.

## Steps

1. **Story.** If they pasted a script, use their words exactly. If they gave an idea, write it with
   [references/script-guide.md](references/script-guide.md), then show the plain text and get a yes. If they asked
   you to just make it, go ahead. First video: 20-40 s.
2. **Start:** `town.js new <name> --text "<script>"` makes one beat per sentence. `town.js cast` lists characters;
   look at `assets/cast/_lineup.png` to choose.
3. **Stage it:** read [references/plan-format.md](references/plan-format.md), then fill in `plan.json`.
   `examples/five-minutes/plan.json` is a complete working example. Give quoted lines their own beat with a
   `speaker`, so the character says it in their own voice with moving lips.
4. **Voice:** `town.js voice <name> [--target 30]`. Run it again after any change to the words. `rate` and `pitch` in
   `cast.json` tune each voice. If a word sounds wrong, spell it differently in the beat's `say`.
5. **Check:** `town.js check <name>`. Fix every problem and repeat until it says `No problems`.
6. **Look:** `town.js sheet <name>` saves one picture per shot to `sheet.jpg`. Read it yourself. Does each picture show
   what its line says? Are faces visible and uncut? Does a caption cover the product? Does the first second move? Give
   times to look closer: `town.js sheet <name> 0.1 0.4 0.8`. The checker can't judge this; you must.
7. **Render:** `town.js video <name>` (about 2-3 times the video's length on a PC with a graphics card) -> `out.mp4`.
   Changed only effects or music? `town.js sound <name>` takes seconds.
8. **Deliver** the file. Say you checked pictures and volume but can't hear it, so ask them to listen once.

## Rules

- **Never post or send the video yourself.** That is the user's decision. Keep the `note` label on samples; remove it only
  when the user approves a public version.
- **Original characters only.** No Roblox names, logos, avatars or catalogue items, no anime or brand items. This skill is
  not connected to or approved by Roblox; don't put its name in a video or suggest a link. When the user shares an avatar
  or photo as a reference, borrow colours and general style, never the exact item, and never use real usernames.
- **Adults, made for adults.** Characters are adults with adult problems (rent, roommates, work, Mom visiting). Family-safe.
- **Products:** `product`, `bedlamp` and `giftbox` are stand-ins. Say so on screen, claim nothing unproven, never promise
  luck, wealth or health. A public version needs the platform's promotional label and, where required, its AI label.
- **Music:** use the built-in tracks or music the user has the rights to. Never rip songs from YouTube or other sites.
- **Voices** are Microsoft's free text-to-speech: only the script text is sent. Check its commercial terms before
  publishing, or record your own.

## New characters

Add an entry to `cast.json` (copy the closest one). Options are in plan-format.md. Then run `town.js castbook`, which
draws `assets/cast/<name>/`: front, three-quarter, side and back pictures with no background, every face, and a `.glb`
3D model that opens in Blender or Canva. Look at the result before showing it.

## If something breaks

- Run `town.js doctor` first. The voice step also needs internet.
- New place, prop or action: add it to `engine/world.js` (SETS, PROPS) or `engine/stage.js` (POSE or the `switch`), then
  list its name in `engine/timeline.js`. Everything must depend only on time `t`; never use random numbers or the clock.
- New sound effect: add it to `EXTRA` in `tools/sound.js`. `SFX_TEST=1 node tools/sound.js <story folder>` checks them all.

Credits and licences: [LICENSES.md](LICENSES.md).
