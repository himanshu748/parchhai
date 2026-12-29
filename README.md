![Parchhai, a tale of light and shadow](docs/cover.jpg)

# Parchhai

A red-hooded Keeper carries the last lantern across a lake of sinking courtyards. Sixteen story chapters and a daily puzzle, playable with touch, mouse or keyboard.

[Gameplay · 22 seconds](docs/gameplay.mp4) &nbsp; / &nbsp; [How a Shadow Became a Bridge · 42 seconds](docs/making-of.mp4) &nbsp; / &nbsp; [Model credits](models/README.md)

## Play offline

Download the repository ZIP and extract it. Open [docs/index.html](docs/index.html) in a WebGL 2 browser. The HTML includes the game, effects, fonts and licenses. Sound starts muted and remembers your choice on your next interaction. Every chapter is playable immediately. Wins and gold seals are saved locally when browser storage is available. Resume restores a single unfinished route, including the turn, help history and long shadows. Starting another chapter replaces that save. Continue opens the earliest unfinished chapter. File previews in some apps disable scripts, so use a browser to play.

At the end of a chapter, **Save postcard** creates a 1200 × 1500 PNG with the view from that chapter, your actual route, the closing line and your result. Gold and blue paths trace the two Keepers separately. Each print is drawn locally. Nothing is uploaded.

Choose **Watch crossing** after a win for a water-level replay of the actual route. Space pauses or resumes it. Escape returns to the letter. Reduced motion keeps an overhead view with stepped moves. **Chapters → Save atlas** exports a 1440 × 2000 illustrated map with your completion marks and gold seals. The atlas leaves out the solutions.

**Daily** opens a common puzzle for the current UTC date. It rotates through 365 unique boards, then repeats. The clock is local to your device. A puzzle already in play stays put at midnight. Daily play leaves your story save untouched. Return to the title to start a new day's lake. Use #daily to launch directly. There is no server, account or leaderboard.

Choose Collection on the title screen to rotate the three models by dragging or using the arrow keys. Compare Paint, Clay and Wire to see the texture, surface and triangle structure.

For a quick tour, start at The Broken Pier, then open First Dawn. A fresh page load accepts #chapter=9, #chapter=16 or #collection at the end of its URL.

Rotate the light. Your shadow becomes a bridge when it reaches a neighbouring lamp. Visit each lamp once, then reach the turquoise dome. Each platform you leave sinks. A gold plus allows only horizontal and vertical exits. A blue cross allows only diagonals.

| Action | Touch or mouse | Keyboard |
| --- | --- | --- |
| Turn one step | Swipe left or right, or use the circle arrows | Left / right or A / D |
| Aim at a lamp | Tap a neighbouring lamp | Turn until the bridge lights up |
| Move | Tap the aligned lamp or press Cross | Space or Enter |
| Undo | Curved back arrow | Z |
| Find a viable next move | Light bulb | H |
| Pause or read rules | Question mark | Escape |
| Return to title | Back arrow at top left | Focus the arrow and press Enter |

The hint button aims at a viable crossing. When a route becomes impossible, it offers to rewind to the nearest point with a winning continuation. At a dead end that option appears automatically. A new attempt earns gold if you reach the gate without hints or undo. Getting a hint never blocks a win. The game respects reduced motion preferences.

## The four acts

| Act | Chapters | What changes |
| --- | --- | --- |
| Sunrise | I–IV | The platform behind you sinks. Collect every light. The first gold cross limits how you can leave a stone. |
| Signs | V–VIII | A cyan × forces a diagonal departure. Plan your exit before committing. |
| Dusk | IX–XII | A long shadow spans exactly one empty space. A courtyard that sinks creates a new gap. Long shadows are limited, even on the final crossing. |
| Twins | XIII–XVI | You control two Keepers in alternating turns. Follow the diamond. Both must enter the same gate. In the last two chapters they share a supply of long shadows. |

A long crossing is automatic when the nearest stone has sunk or the space is water, the next stone is reachable, and at least one long shadow remains. The button changes to Stretch. A standing stone, the other Keeper or the locked gate blocks a long crossing. Undo restores the correct turn and budget. Use the question mark for rules, chapter choice or a fresh run.

For the shortest tour of the game, see SHOWCASE.md.

## Edit and test

Use Node 22 or 24. Run these commands inside the extracted folder.

```sh
npm ci
npm test
npm run build
```

The build writes Parchhai.html at the project root and refreshes docs/index.html. Both contain the same game.

The daily calendar is deterministic. Run `node calendar.mjs --write` to rebuild it. A candidate must have exactly one winning route, at least six branching positions and require its entire long-shadow budget. The extra searches run at build or test time. Players load the compact maps directly. Tests count 14,443 campaign path prefixes and 71,449 daily path prefixes.

The independent checker explores every legal move sequence, tests early gate access, movement, budgets and turns, and checks that hints lead to a winning continuation whenever one exists. The checker does not simulate human difficulty.

For browser tests install Python Playwright and its Chromium browser. Optionally set CHROME to a local Chromium executable.

| Command | Coverage |
| --- | --- |
| python encore.py | Export the atlas, finish a two-Keeper daily across midnight, check its dated postcard, exit a paused replay and resume the saved story to gold. |
| python album.py | Check the illustrated menu, sound controls and postcard downloads from the first and last chapters. |
| python resume.py | Check launch links, saved routes, restored turns, gallery modes and invalid save handling. |
| python campaign.py | Finish 16 chapters through the hint controls and verify all route traces. |
| python gold.py | Use solver-derived routes with the directional controls. Check all 16 gold awards without pressing hint or undo. |
| python recovery.py | Test twin alternation, stretch refunds, rewind and progress on a phone viewport. |
| python motion.py | Check regular motion, gallery, keyboard, tapping and save persistence. |
| python smoke.py | Longer mixed touch and desktop run across all chapters. |

- src/levels.mjs contains the maps, legal moves and route solver.
- src/play.js handles input, progress, sound effects and the play loop.
- src/city.js draws the skyline, water, birds and traveller in the opening.
- src/lake.js paints flowering branches, mirrored water, drifting petals and floating lamps.
- src/album.js draws the chapter panoramas and route postcards.
- src/sculpt.js builds the stonework, dome and fallback geometry.
- src/assets.js loads the embedded models shared by the playfield and the gallery.
- src/gallery.js renders the interactive Collection view.
- src/stage.js controls the lighting, projected shadow, camera and movement.

## Artwork and credits

The skyline, architecture, cloth in the opening illustration, wind and lamp sounds are procedural. The playable Keeper, ordinary lamps and gate lock use three pre-existing models from the connected Meshy account. The Keeper’s mesh also creates the projected shadow. The game animates the Keeper’s steps, turns the lock to follow the sun and lifts it when the gate opens. Directional symbols retain their distinct geometric shapes.

See models/README.md for model credits and models/sources.json for task IDs, the source descriptions and export settings. The Collection page lets a player inspect the assets inside the running game. The game has no external runtime dependencies. It uses Three.js, Cormorant Garamond and Jost. Their license texts are embedded in the HTML. No credentials or billing configuration are needed.

Game by Himanshu Kumar. Developed with OpenAI Codex for implementation, puzzle search, automated testing and editing. The three source models were created with Meshy and adapted for the game. See [the collection records](models/README.md) for attribution and changes.
