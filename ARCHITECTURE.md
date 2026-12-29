# How a crossing works

A stone that has already sunk can carry the next bridge. Reconstructing the lake from the ordered list of landings keeps that rule consistent in the board, solver, preview, replay and postcard.

## One move through the game

1. **Aim**. src/controls.js sends a direction to src/play.js. src/run.mjs asks next() in src/levels.mjs whether there is a destination. Left and right may repeat. Holding the crossing button previews legal exits in src/preview.js and consumes the release. Keyboard input, focus loss and resizing cancel an outstanding press.
2. **Step**. Run.begin() returns a frozen move. The source remains in the route while src/stage.js draws the crossing. A second press cannot open another move. Losing the graphics context or hiding the tab suspends elapsed time.
3. **Land**. Run.land() accepts the same move object once. The game immediately saves the new route or records the win. The gate ceremony and the letter can take as long as they need. No delayed callback awards a medal.
4. **Read the result**. src/hud.js shows the active Keeper and remaining long shadows. src/thread.js projects only completed steps. The chapter reader in src/book.js and the route views in src/replay.js, src/trace.js and src/album.js use the recorded route or chapter results. Reading and replaying never issue live moves.

The two starts occupy the first two route entries in Twins. The next actor is the stone two entries from the end. The last stone is occupied by the other Keeper and blocks a ray. Each new entry pairs with the one two places before it. This also tells the trail which two points to join. A long shadow is charged only when those points are two squares apart. Truncating the route refunds the right number automatically.

## Persistence

src/progress.mjs accepts a Storage-compatible object. It keeps the latest route in the original parchhai.run key and the remaining routes in parchhai.otherRuns in order of use. A save carries a chapter number, directions, current aim and help counts. Loading reconstructs the board and replays the directions. Invalid, illegal or completed paths are discarded independently. Asking for help before the first move and undoing all the way to the start still count until a restart.

Medals use parchhai.v2, with the first eight chapters also readable by the earlier v1 counter. A second assisted win preserves existing gold. Daily results use their UTC date. A paper boat has its own draft and never writes a campaign result. Storage errors leave the in-memory game usable. Multiple tabs do not synchronize progress.

## Drawing the lake

- src/paintings.js loads the illustrations. src/city.js and src/lake.js draw the shoreline, lit windows and the water. src/sound.js controls the sound effects and their lifetime.
- src/assets.js decodes the embedded models. src/sculpt.js supplies the procedural stonework and fallback geometry. src/gallery.js uses the original models. src/stride.js prepares two stride poses on a separate geometry so the Keeper and shadow share a single pair of animation weights.
- src/stage.js owns the camera and every scene node. Its view objects point to board cells. The rule engine can run without a DOM or WebGL. src/bridge.js owns the woven crossing.
- src/batches.js copies visible world matrices for pieces sharing geometry and material. It frees instance buffers on each board change. Order-sensitive glows stay separate. Changing a shared material affects every copy. Give a unique prop a separate material if it needs independent paint.

### Reproduce the drawing comparison

With Python Playwright and Chromium installed, run the following in a checkout that also has the earlier commit.

```sh
git show 7b543d4:docs/index.html > /tmp/parchhai-before.html
python rendercheck.py /tmp/parchhai-before.html
python rendercheck.py
```

Both runs wait for the illustrations, models and fonts, face east on the opening of First Dawn and measure one frame at 390 × 844 with reduced motion. Only the playfield WebGL context is counted. The reference run submitted 86,520 triangles in 87 calls. Reusing identical props brought it to 46 calls with the same triangle count. Timing, battery life and physical phone performance need separate testing.

## Where to test a change

| Change | First check | End-to-end check |
| --- | --- | --- |
| Movement, hints or rewind | node --test test/run.test.mjs | python gold.py and python recovery.py |
| Touch, keyboard, pause or resizing | python lookahead.py | python journey.py and python motion.py |
| Progress or reading | node --test test/run.test.mjs | python resume.py and python storybook.py |
| Camera or materials | python rendercheck.py | python journey.py and python album.py |
| Custom lakes in src/boats.mjs or src/workshop.js | node check-boats.mjs | python paper.py |
| Daily rotation in src/daily.mjs | node calendar.mjs and node check.mjs --daily | python encore.py |

Run npm run verify before packaging. Compare Parchhai.html and docs/index.html byte for byte. The self-contained page should work from disk, with no account or web service.
