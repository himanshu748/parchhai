# A light across the lake

The 30-second film opens during the first crossing. The replay camera follows the Keeper to the gate. The second shot follows a letter through the first Night Post course, captured from the game with pointer clicks. The aiming view then shows how a lamp unlocks a crossing, and how the missing stone in Vanishing Steps opens a route back across the lake. The last two scenes follow the sisters to tea.

The camera tool imports the game's scene, models, paintings, movement rules and solver. Each shot uses a legal route from the named chapter. It draws at 1920 × 1080 with a fixed 24 fps clock, hides interface controls and retimes some turns for clarity. This is a trailer. Its frame rate does not measure real-time game performance. The title is captured from the game's title screen. The music is the original OpenAI Sound score in artwork/two-tugs.mp3. The edit adds timed bell, step and water effects and English captions. There is no narration.

## Rebuild from the repository root

Use Node 22.13 or newer, Python 3.11 or newer and FFmpeg with libx264, drawtext and gradients. Use an isolated Python environment. Set CHROME to a local Chromium executable if Playwright has no browser installed.

```sh
npm ci
npm run build
python -m pip install playwright numpy scipy fonttools brotli
python -m playwright install chromium
node reel/sheet.mjs
python reel/record.py all
python reel/edit.py
```

To inspect framing first, run `python reel/record.py sample`. To repeat a shot, pass its name from sequence.py. The frames and intermediate audio are ignored by Git. The final command replaces docs/gameplay.mp4. It needs all seven shots plus the title frame. Rebuild after changing game geometry or animation.

## Check the edit

```sh
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames docs/gameplay.mp4
ffmpeg -v error -xerror -i docs/gameplay.mp4 -f null -
```

Expect 720 video frames and 30 seconds of stereo audio. For the game on a web host, keep gameplay.mp4 next to index.html. The offline HTML runs independently and omits the trailer button.
