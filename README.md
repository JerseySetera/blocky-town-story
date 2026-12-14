# Blocky town story

A Claude Code skill that turns an idea into a finished vertical story video: original blocky 3D characters, narration,
big captions, fast cuts, meme zooms, music and sound effects. You talk, Claude makes it.

![The cast](assets/cast/_lineup.png)

![28 faces](assets/cast/_faces.png)

## Install

1. Click **Code > Download ZIP** and unzip it, or run
   `git clone https://github.com/JerseySetera/blocky-town-story.git`. Make sure the folder is called `blocky-town-story`
   (remove `-main`), then put it in one of these places:
   - every project: `C:\Users\<you>\.claude\skills\` (Windows) or `~/.claude/skills/` (Mac, Linux)
   - one project only: `<project>/.claude/skills/`
2. Install what it needs: [Node 22+](https://nodejs.org), [Google Chrome](https://www.google.com/chrome/),
   [ffmpeg](https://ffmpeg.org/download.html) and [Python 3](https://www.python.org). Then run
   `python -m pip install edge-tts numpy`.
3. Restart Claude Code and say: **"Check that the blocky town story skill is ready."**

## Try it

- "Make a short: in this town, if you say you're five minutes away, you have five minutes."
- "Write me three funny story ideas for my desk lamp, then make the best one."
- "Add a product link card at the end."
- "Make a new character with green hair and a raincoat."

## Good to know

- It runs on your computer and has no account or API key. The narration text is sent to Microsoft's free text-to-speech.
- It was made and tested on Windows 11. Mac and Linux should work but haven't been tested.
- It never posts anything. Before you publish, check the voice service's commercial terms and the platform's rules for
  promotional and AI-made content.
- Not connected to or approved by Roblox. The characters, places and faces are original.

Credits: [LICENSES.md](LICENSES.md).
