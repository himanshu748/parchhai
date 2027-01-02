# How a crossing works

A stone that has already sunk can carry the next bridge. Reconstructing the lake from the ordered list of landings keeps that rule consistent in the board, solver, preview, replay and postcard.

## Steering a letter

The optional Night Post prologue uses a separate simulation in src/current.mjs. It integrates a damped steering velocity with a lateral current in normalized lake coordinates. A frame contributes at most 125 ms, in steps of 1/90 s or less. The current eases near a tapped target so a player can land even with a coarse pointer. Lotus contact adds drag without taking away steering. Tests drive all courses at three frame rates and four starting phases.

src/river-paint.js draws the folded hull, glow, lily pads and wake over the same landscape plates used by the campaign. src/river.js owns pointer capture, keyboard steering, pause and best clean times. It never writes a campaign checkpoint. The main frame loop gives it control only while the boat is visible.

The first steering input starts simulation time. Aiming at the next lamp within 550 ms of a pickup gives 520 ms of extra speed. Overlapping a lotus counts once until the hull leaves it. Steering, drag, tides and contact checks all use the same clock.

src/wake.mjs samples position and lean in normalized coordinates at roughly 45 ms intervals and at lamp pickups. At 900 samples it keeps every other frame and doubles the interval. Lamp times are recorded separately. The best run per course is chosen by snag count, then duration. Replay interpolates by binary search and never writes to the simulation. A malformed record is ignored. Storage failure leaves a session record in memory. No route leaves the browser.

## One move through the game

1. **Aim**. src/controls.js sends a direction to src/play.js. src/run.mjs asks next() in src/levels.mjs whether there is a destination. Left and right may repeat. Holding the crossing button previews legal exits in src/preview.js and consumes the release. Keyboard input, focus loss and resizing cancel an outstanding press.
2. **Step**. Run.begin() returns a frozen move. The source remains in the route while src/stage.js draws the crossing. A second press cannot open another move. During the final 150 ms of a full walk the most recent left or right tap may set one direction for after landing. Blur, hiding the page, resize or context loss clears it. Losing the graphics context or hiding the tab suspends elapsed time.
3. **Land**. Run.land() accepts the same move object once. The game immediately saves the new route or records the win. The gate ceremony and the letter can take as long as they need. No delayed callback awards a medal.
4. **Read the result**. src/hud.js shows the active Keeper and remaining long shadows. src/thread.js projects only completed steps. The chapter reader in src/book.js and the route views in src/replay.js, src/trace.js and src/album.js use the recorded route or chapter results. Reading and replaying never issue live moves.

The two starts occupy the first two route entries in Twins. The next actor is the stone two entries from the end. The last stone is occupied by the other Keeper and blocks a ray. Each new entry pairs with the one two places before it. This also tells the trail which two points to join. A long shadow is charged only when those points are two squares apart. Truncating the route refunds the right number automatically.

## Persistence

src/progress.mjs accepts a Storage-compatible object. It keeps the latest route in the original parchhai.run key and the remaining routes in parchhai.otherRuns in order of use. A save carries a chapter number, directions, current aim and help counts. Loading reconstructs the board and replays the directions. Invalid, illegal or completed paths are discarded independently. Asking for help before the first move and undoing all the way to the start still count until a restart.

Medals use parchhai.v2, with the first eight chapters also readable by the earlier v1 counter. A second assisted win preserves existing gold. Daily results use their UTC date. A paper boat has its own draft and never writes a campaign result. Storage errors leave the in-memory game usable. Multiple tabs do not synchronize progress.

## Loading a scene

Both editions use the same entry point and game rules. The offline page embeds every asset. The hosted build assigns content hashes to the files in `dist/assets/`. Its HTML must remain below 320,000 bytes after gzip. This budget covers the engine, UI, fonts, rules and asset paths. The cover is a separate image. To regenerate the AVIF from the original WebP, run `node prepare/cover.mjs` with the optional preparation dependencies installed.

On the title screen the cover loads first. The opening shore follows it. Starting the story fetches the four board models during the boat ride. The game waits for delivery or a skip before decoding textures and building meshes, keeping this work off the main thread during steering. A failed prefetch gets another attempt at the shore. Opening the collection also requests the earlier Keeper study. A chapter link skips the cover. The renderer can draw a legal move with built-in geometry while files are in flight. Each scene paint has a revision so a late image cannot replace the current shore. Failed requests are removed from the cache to allow a later retry.

To compare builds, run `python performance.py dist --samples 5 --mbps 10 --latency 60` and substitute the other build directory for `dist`. Set `CHROME` to select a local Chromium executable. The harness serves gzipped HTML, opens a fresh browser context with a 390 × 844 touch viewport at 2× scale, waits for the cover paint signal and taps the start button. It measures canvas draws during the opening boat ride with software rendering. Device refresh rate and GPU performance require separate measurements on hardware. Run `python network.py` to exercise the slow and failed download paths.

## Drawing the lake

- src/paintings.js loads the illustrations. src/city.js and src/lake.js draw the shoreline, lit windows and the water. src/sound.js controls the sound effects and their lifetime.
- src/assets.js decodes the models once per successful load. src/sculpt.js supplies the procedural stonework and fallback geometry. src/gallery.js uses the original models. src/stride.js prepares two stride poses on a separate geometry so the Keeper and shadow share a single pair of animation weights.
- src/stage.js owns the camera and every scene node. Its view objects point to board cells. The rule engine can run without a DOM or WebGL. src/bridge.js owns the woven crossing.
- src/batches.js copies visible world matrices for pieces sharing geometry and material. It frees instance buffers on each board change. Order-sensitive glows stay separate. Changing a shared material affects every copy. Give a unique prop a separate material if it needs independent paint.

### Reproduce the drawing comparison

With Python Playwright and Chromium installed, run the following in a checkout that also has the earlier commit.

```sh
git show 7b543d4:docs/index.html > /tmp/parchhai-before.html
python rendercheck.py /tmp/parchhai-before.html
python rendercheck.py
```

Both runs wait for the illustrations, models and fonts, face east on the opening of First Dawn and measure one frame at 390 × 844 with reduced motion. Only the playfield WebGL context is counted. The reference run submitted 86,520 triangles in 87 calls. The first batching pass brought it to 46 calls with the same triangle count. The version with three architectural forms submitted 84,416 triangles in 49 calls. With both new sisters the same scene submits 87,936 triangles in 49 calls, six of them instanced. Timing, battery life and physical phone performance need separate testing.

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

## From the steps to the tea stall

The room in src/ghat.js is built once. A perspective camera looks out through a lobed sandstone arch. The animated figures share geometry and surface materials with the board. Their morph weights stay local to the scene. The far lamp and the corresponding bell cues share a clock. The vignette controller caps time lost during shader compilation and discounts time spent in a hidden tab.

src/score.js decodes Two Tugs on the first sound gesture. Its low-pass cutoff, stereo position and gain respond to crossings, landings and story scenes. The score and procedural effects share one output. Muting affects both and sound remains optional.

A WebGL 2 check runs on the gameplay canvas. If the context is unavailable, src/lithograph.js draws a second interpretation in Canvas 2D. It implements the same screen projection and hit-testing interface. Rules, landing checks, storage, replays, gestures and hints all stay on the common path. The ink board skips the 3D story interludes and uses a fixed overhead replay. The collection also works without WebGL. src/miniature.js rasterizes triangles from the real glTF files in software with a depth buffer, vertex normals and interpolated UVs. The ink board caches these projected views and the collection supports turning the full mesh.

## Comparing boat designs

src/boats.mjs counts every winning path. The Routes dialog asks src/paths.mjs for a separate bounded set of examples only when opened. Each sign constrains the departure from a stone. For two Keepers that destination is two positions later in the interleaved route. The viewer saves the surviving path even when it falls outside the first 32 examples. Selecting a route never writes to the draft or campaign.


## Two cameras and one board

The orthographic camera in src/stage.js owns overhead hit testing and coordinates for the thread and forecast. src/reflections.js projects broken bands of light below each standing court. The perspective camera in src/waterline.js is created on the first moving replay or live water-level crossing. In this view src/lens.js uses pointer drags for orbit and hides overlays tied to the overhead camera. A landing keeps the live view and eases camera lead toward the next target. The gate holds the live shot for 720 ms before the letter. Overhead remains available with V, Escape or the view button. It tracks the same character that performs the crossing and hides intervening towers for that frame. A mirrored camera draws the geometry above the water into a 480 × 270 texture, transposed in portrait. The mirror uses a scissor rectangle to skip pixels beyond the projected horizon. A shader offsets each sample using the wave phase at its world position. Rendering restores the previous target, clipping planes and water visibility even if a pass throws. Reduced motion and software rendering keep replays overhead. The live water-level option requires WebGL.

src/mirror.mjs watches the live camera frame interval. After four slow frames, only the architecture stays in the reflected pass. The main camera retains the characters and props. A stationary shot can reuse a sample for 55 ms at full quality and 110 ms in the adaptive pass. The waves still move every frame. Movement, sinking, camera changes and replay bypass reuse. A change of orbit, board or landing invalidates it. Thirty short frames restore the full pass. Replays reset this state.

src/city.js samples the far bank once when the panorama changes. The reflected strips and the live 3D mirror occupy different layers. src/patina.js bakes one 256-pixel square mineral texture and one soft contact patch. Both are shared across the board. The wick follows the current character’s rotation. The small floating diyas in src/reflections.js and src/diyas.js are derived from the interleaved landing history so undo removes exactly the affected lights.

src/footfall.mjs maps stride phase to bridge contacts. During a slow frame only the last crossed contact sounds. The footprint pans towards the destination while the splash remains on the bank that sank. Filtered noise uses the existing master gain, mute and visibility controls.

src/courts.mjs maps a cell to its masonry. Both renderers use the same mapping. src/terraces.js merges the individual carvings into a static mesh for each variant, and the existing batcher reuses each geometry. Only the rule engine determines which moves are legal.

src/lessons.mjs picks the first lesson based on chapter, current sign and board features. It filters unrelated rules out of custom and daily puzzles. src/primer.js owns the drawings and the page controls. The guide only reads the active run.


## Two Tugs

src/tugs.mjs defines two groups of four patterns and their letters. A ring key indexes the upper left corner of a two-by-two block on the four-column board. src/knots.mjs derives the state from the route on demand. Each short diagonal through the ring sets the corresponding sister’s bit. Occupancy prevents either sister from reusing the same diagonal. The gate cannot accept either sister until both bits are set at every ring and every lamp has been collected. Movement, hint search, forecast and both renderers use this rule. Removing a landing automatically removes its contribution. src/eyelets.js locates rings from two projected corners. The storage key `parchhai.tugs` contains only the best medal on each pattern.

The Mending uses the same diagonal test. Its available stretches equal the number of completed rings minus the number of two-cell moves in the route. Neither balance nor ring state needs a separate undo stack. Its medals live under `parchhai.mending`. The tests enumerate all legal routes in both sets.

src/drag.js enumerates legal directions from the active Keeper without consulting the solver. The coral warning checks a single turn for a complete route or any legal exit. Victory always takes precedence. A selected halo remains active for up to 75 ms after a small slip into the water. Touching another stone or leaving the outer bound immediately clears that grace period. Pointer cancellation, a lost capture, a resize or a keyboard command discards the gesture.
