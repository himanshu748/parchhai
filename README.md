![Parchhai, a light across the lake](docs/cover.jpg)

# Parchhai

**Local Astra review.** Run `npm ci && npm run build` and open `Parchhai.html` for this revision. The links below point to earlier public editions.

For seven monsoons you’ve lit a lamp for your sister. Tonight her window answers.

Turn the sun. Walk across the lake on your shadow. Each stone sinks as you leave it. By the time the moon rises, the gap you made might be the only way home.

Cross the lake on foot or sail a folded letter through the lotus beds. Sixteen illustrated chapters tell the sisters’ story. Eight more puzzles tell two small stories, one before the flood and one on the way home. There’s also a daily lake and a folding table where you can make a puzzle for a friend. Play with touch, mouse or keyboard.

[Public preview](https://parchhai-waterline.vercel.app/) &nbsp; / &nbsp; [YouTube trailer](https://youtu.be/jcAF_3R7UEw) &nbsp; / &nbsp; [1080p MP4](https://parchhai-waterline.vercel.app/gameplay.mp4) &nbsp; / &nbsp; [YC listing](https://astra-games.ycombinator.com/g/parchhai-2ik) &nbsp; / &nbsp; [Original YC build](https://parchhai-lake.vercel.app/original/) &nbsp; / &nbsp; [How a Shadow Became a Bridge · 42 seconds](docs/making-of.mp4) &nbsp; / &nbsp; [Model credits](models/README.md)

[Start at water level](https://parchhai-waterline.vercel.app/#water) and press **Cross**. Drag to look around the shrine. Keep crossing at water level using the turn arrows and Cross, or choose Overhead to see the whole board. A floating diya marks the stone that sank. The same link starts on the illustrated board if your browser lacks WebGL.

Turn on sound for **Two Tugs**, an original score made with OpenAI Sound. Choose **Cross the lake** to start with the shadow bridge ready. Choose **Night Post** for the boat prologue. In the 3D version, look through the sandstone arch when the bells ring. Escape skips a cinematic and pauses a boat. Reduced motion skips the cinematics.

Try **Paper Boats → Routes** to compare the five ways out of the opening example. Step through the diagrams to see where the proposed sign cuts off a path. Then choose **Make unique** and test the remaining route yourself.

## Play offline

Download the repository ZIP and extract it. Open [docs/index.html](docs/index.html) in a modern browser. WebGL 2 gives you the full 3D version. Browsers without WebGL can play the same puzzles on a Canvas board with software-rendered 3D models. Select **3D collection** to rotate them and switch between paint, clay and wireframe, even without WebGL. The hosted game includes a **Watch film** button for the recorded trailer. The HTML includes the game, effects, fonts and licenses. Sound starts muted and remembers your choice on your next interaction. Every chapter is playable immediately. Wins and gold seals are saved locally when browser storage is available. Each chapter keeps its own unfinished crossing, including turns, help history and long shadows. Resume opens the most recent one. Pick any other route marked Resume under Chapters. Restart clears that route and leaves earned medals intact. If storage is unavailable the game remembers your progress for this session. Continue opens the earliest unfinished chapter. File previews in some apps disable scripts, so use a browser to play.

**Chapters → Read story** opens the illustrated pages you’ve earned. Swipe a painting, choose Previous or Next, or use the left and right arrow keys. You can play the puzzles out of order. The book keeps its pages in chapter order and skips missing pages. After collecting a second page you can also open the book from a win and return to that crossing. Reading never changes a route or a medal.

At the end of a chapter, **Save postcard** creates a 1200 × 1500 PNG with the view from that chapter, your actual route, the closing line and your result. Gold and blue paths trace the two Keepers separately. Each print is drawn locally. Nothing is uploaded.

Choose **Watch crossing** after a win for a water-level replay of the actual route. Space pauses or resumes it. Escape returns to the letter. Reduced motion keeps an overhead view with stepped moves. **Chapters → Save atlas** exports a 1440 × 2000 illustrated map with your completion marks and gold seals. The atlas leaves out the solutions.

**Daily** opens a common puzzle for the current UTC date. It rotates through 365 unique boards, then repeats. The clock is local to your device. A puzzle already in play stays put at midnight. Daily play leaves your story save untouched. Return to the title to start a new day's lake. Use #daily to launch directly. There is no server, account or leaderboard.

## Night Post

**Night Post** puts you at the helm of a paper boat. Tap the glowing diya, drag across the lake or steer with the arrow keys or WASD. The next light flares when you arrive. Lotus stems slow the boat. A steady hand can follow the current to a clean passage. Press P or Escape to pause.

**Cross on foot** starts the first chapter after your letter arrives. **Skip to chapter 1** goes straight to the puzzles. A saved crossing takes priority the next time you play. Choose [Night Post](https://parchhai-waterline.vercel.app/#river) from the cover for three deliveries with their own currents, letters and local best times.

Turn towards the next lamp while the blue ring is fading to catch a tailwind. Link turns to keep the wind in your sails. Each delivery ends with a letter and a map of your passage. Take as long as you like.

**Race your wake** sends a blue paper boat along your best route. Each lamp tells you how far ahead or behind you are. The clock starts when you steer and stops when you pause. Fewer snags win, then the faster time. The game keeps one route per letter on this device. Hide the wake for a quiet crossing. Reduced motion keeps the time comparisons and the map. Tap the circular arrow or press R to relaunch.

## Two Tugs

[Play The Hem](https://parchhai-waterline.vercel.app/#tugs=1) or open **Two Tugs** on the title screen. Two sisters have gone to the fair with their scarves pinned together. A kite catches on a clock tower. One of the girls runs after it.

Take turns with Sun and Moon. Each gold ring sits between four stones. Cross it on one short diagonal with Sun and the other with Moon. Their threads can arrive several turns apart. The first thread colours the ring. The second ties a knot and reveals a star. Long jumps and the walk into the gate do not count. Both sisters need to reach the gate after all the lamps are lit and all the knots are tied.

Each of the four patterns has one solution. Start anywhere with `#tugs=1` through `#tugs=4`. Your best result for each pattern is kept separately. Leaving mid-pattern keeps your campaign bookmark and starts the pattern over next time.

## The Mending

[Play A Loose End](https://parchhai-waterline.vercel.app/#mend=1) or choose **Two Tugs → The Mending**. On the walk home Tara tears her good sleeve. The sisters borrow a guava and set to work.

Here you begin with **no long shadows**. Each knot earns one stretch for either sister. Decide who needs it and when. Undo a stretch to get it back. Undo a knot and you lose the stretch it earned. Each of the four patterns has exactly one solution. Open them directly with `#mend=1` through `#mend=4`. They have their own medals.

## Paper Boats

Open the paper boat at the bottom of the title screen. On the Solo example there are five ways home. Choose **Make unique**. A single lamp changes to a diagonal sign and only one route remains. Use Undo to see the difference. Solo and Twins have independent local drafts. The grid allows nine lamps and up to two long shadows.

- Choose a brush and tap a square. The sun, moon and gate are fixed. A second tap with the same brush removes a lamp or sign.
- **Play lake** and **Share puzzle** become available when at least one winning route exists. Multiple solutions are welcome. **Make unique** appears only if placing signs can isolate a single route.
- **Share puzzle** creates a code or a link on a web host. Save invitation makes a PNG with the question and its code. A Daily win also offers a spoiler-free invitation, even after that UTC date has passed.
- **Open code** accepts a code or a complete puzzle URL. Try `24GH-ZJ2A` for the one-sign solo example or `22YG-HK4J` for the twin challenge. Add `#boat=22YG-HK4J` to the game address on a fresh load. Opening a code goes straight to play. Choosing to edit the lake loads it into the corresponding draft with Undo available.
- The code records the square types, start configuration and stretch allowance plus a check character for typos. It carries no solution, player details or file path. Completion, hints and undo in a boat leave your story progress and daily result alone.

### How the editor finds the fewest signs

Each solution records one bit per plain lamp, indicating whether the departure is diagonal. A sign keeps only the routes whose bit at that lamp agrees with the sign. The editor searches subsets of lamps in ascending order of size and stops as soon as one route can be isolated. Two routes with identical departure bits can never be distinguished by adding signs. If every route has a match, the editor suggests moving a lamp. This calculation runs locally on an edit.

## Playing the story

Open **?** or press **Esc** to see a short illustrated lesson. It starts with the current chapter’s mechanic. On a marked stone it starts with the exit rule instead. The arrows turn pages. Use Resume or Esc to return to the board. Daily lakes and Paper Boats use the rules on their own maps.

In Overhead, drag from the Keeper and release on a highlighted stone to cross in one gesture. When travelling alone, drag through the centre of a lamp and onto a second stone to cross both in one stroke. Slide back to the first lamp to shorten the path. Both landings count separately, and Undo takes back one step at a time. The two sisters still take one turn each. Drag clear of the halo into open water to cancel. From **Cross the lake**, press Cross or Space once for the lamp and again for the gate. In the chapter selector version of First Light, first turn right once to aim. The first chapter teaches you to cross. The second teaches you what it costs to leave.

A gold diya follows Sun and a blue one follows Moon. These floating lights show where stones used to be. You can stretch across the gap.

With WebGL, aim a bridge and choose **Water view** or press V. Drag to look around, then press Cross to walk with the Keeper. The camera stays at water level between crossings until the chapter is complete. Turn the shadow with the arrow controls and cross. Tap Overhead, or press V or Escape, to return without spending a move. Tap aiming, the hold preview, and the hint, undo and rules views still use the overhead board.

Choose 3D collection on the title screen to rotate the five models by dragging or using the arrow keys. Compare Paint, Clay and Wire to see the texture, surface and triangle structure.

For a quick tour, start at The Broken Pier, then open First Dawn. A fresh page load accepts #chapter=9, #chapter=16 or #collection at the end of its URL.

Rotate the light. Your shadow becomes a bridge when it reaches a neighbouring lamp. Visit each lamp once, then reach the turquoise dome. Each platform you leave sinks. A gold plus allows only horizontal and vertical exits. A blue cross allows only diagonals.

| Action | Touch or mouse | Keyboard |
| --- | --- | --- |
| Turn one step | Swipe left or right, or use the circle arrows | Left / right or A / D |
| Aim at a lamp | Tap a neighbouring lamp | Turn until the bridge lights up |
| Move | Tap the aligned lamp or press Cross | Space or Enter |
| Switch between overhead and water level | Water view or Overhead | V |
| Preview one turn | Hold Cross or Stretch, then release | Hold P |
| Show or hide your trail | Tap the lamp count after landing | T |
| Undo | Curved back arrow | Z |
| Find a viable next move | Light bulb | H |
| Pause or read rules | Question mark | Escape |
| Return to title | Back arrow at top left | Focus the arrow and press Enter |

The red thread traces Sun and the blue thread traces Moon. In Twins, the newest stitch gives two tugs as the turn passes. You can leave the threads on while you plan. Undo takes out the last stitch. Looking at your trail costs nothing.

During the last 150 ms of a walk, a single left or right press sets up your next direction. You still choose when to cross. A coral button or broken coral ring means the next player would have no legal exit. Other routes can still lead to trouble later.

Hold a lit crossing to see all legal exits on the next turn. In Twins the arrows start at the other Keeper. A blue line spans a gap. The two downward chevrons show which stone will sink. Release to return with your gold eligibility intact. The preview uses movement rules only and makes no prediction about how a later choice will turn out.

The hint button aims at a viable crossing. When a route becomes impossible, it offers to rewind to the nearest point with a winning continuation. At a dead end that option appears automatically. Choose **Restart for gold** or press R while the rewind offer is visible to start fresh. A new attempt earns gold if you reach the gate without hints or undo. Getting a hint never blocks a win. The game respects reduced motion preferences.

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

Use Node 22.13 or later. Run these commands inside the extracted folder.

```sh
npm ci
npm run verify
```

The verification command checks lint and formatting, runs the tests and builds the game. The build writes Parchhai.html at the project root and refreshes docs/index.html. Both files are self-contained for offline play. For web hosting, publish the entire `dist/` directory instead. Its smaller entry page loads the paintings and models as you play. Keep the relative paths under `assets/` intact.

The daily calendar is deterministic. Run `node calendar.mjs --write` to rebuild it. A candidate must have exactly one winning route, at least six branching positions and require its entire long-shadow budget. The extra searches run at build or test time. Players load the compact maps directly. Tests count 14,443 campaign path prefixes and 71,449 daily path prefixes.

The independent checker explores every legal move sequence, tests early gate access, movement, budgets and turns, and checks that hints lead to a winning continuation whenever one exists. The checker does not simulate human difficulty.

For browser tests install Python Playwright and its Chromium browser. Optionally set CHROME to a local Chromium executable.

| Command | Coverage |
| --- | --- |
| node check-boats.mjs | Check 1,460 editor cases. Validate route counts, single-symbol typo detection, sign changes and minimum sign counts on a sample of multi-sign puzzles. |
| python paper.py | Check a complete invitation round trip, two-Keeper solve, responsive layouts and URL reopening. |
| python journey.py | Recover two chapter saves, cancel a mixed keyboard and pointer press, resize the trail and interrupt a crossing with a simulated WebGL reset. |
| python rendercheck.py | Count actual WebGL calls and triangles on the east-facing opening of First Dawn. Pass a previous HTML path to measure that version for comparison. |
| python lookahead.py | Check previews, short taps, long-shadow budgets, keyboard input, turn handoff and gold. |
| python encore.py | Export the atlas, finish a two-Keeper daily across midnight, check its dated postcard, exit a paused replay and resume the saved story to gold. |
| python storybook.py | Check touch aiming, drag cancellation, key repeat, undo, story locks, swipe navigation, save preservation and compact layouts. |
| python album.py | Check the illustrated menu, sound controls and postcard downloads from the first and last chapters. |
| python resume.py | Check launch links, saved routes, restored turns, gallery modes and invalid save handling. |
| python campaign.py | Finish 16 chapters through the hint controls and verify all route traces. |
| python lessons.py | Check illustrated chapters and navigation with touch and keyboard across five sizes. |
| python waterline.py | Check the replay camera, turn timing, resizing, pause and save isolation. |
| python crossing_review.py | Check direct entry, sound choice, orbit, gate timing, reduced motion and Canvas 2D. |
| python first_light.py | Launch at water level and on Canvas, confirm audio output and mute, and earn gold. |
| python mending.py | Earn and spend stretches, rewind a dead end, test a late turn and win all four new patterns. |
| python wake.py | Race a saved boat, compare splits, retry, resize and reload with and without reduced motion. |
| python tugs.py | Drag, cancel, untie and restore a knot. Complete all four patterns through the controls. |
| python lens.py | Check orbit, resize, return and gold from water level. |
| python river.py | Deliver three letters with keyboard and touch, pause, retry, enter chapter one, resize and steer with the mouse. |
| python prove10.py | Verify the 3D collection with software rendering and test all menu buttons at four sizes. |
| python ink.py | Run the entire campaign and verify every illustrated page with WebGL disabled. |
| python routes.py | Check the route comparison, keyboard dismissal and four responsive layouts. |
| python network.py | Check the hosted build with delayed and missing artwork, with and without WebGL. |
| python performance.py dist --samples 5 | Measure cold starts and drawing during boat steering under a simulated 10 Mbps connection. |
| python gold.py | Use solver-derived routes with the directional controls. Check all 16 gold awards without pressing hint or undo, then turn through all 16 distinct pages. |
| python recovery.py | Test twin alternation, stretch refunds, rewind and progress on a phone viewport. |
| python motion.py | Check regular motion, gallery, keyboard, tapping and save persistence. |
| python smoke.py | Longer mixed touch and desktop run across all chapters. |

## Working on the game

Start with [the architecture guide](ARCHITECTURE.md) for move, save and rendering invariants. To change a chapter, edit its map or letter in src/levels.mjs. Use npm test to check its solution and python gold.py to walk it through the browser controls. Change the landing total in the tests only after verifying the intended new route lengths. The build works offline once dependencies are installed.

## Widescreen edition

The [trailer build](reel/README.md) renders each crossing using the same geometry and legal movement as the game. The replay follows the Keeper with a perspective camera. The aiming view stays overhead so your taps line up with the turns. Lotus platforms mark the sisters’ starting places. Some lamps stand on octagonal balconies. The gate rises above a flight of steps. These carved forms use original geometry and never change an exit.

## Artwork and credits

The sisters’ cover, four landscape lake paintings, four portrait compositions, skyline strips and sixteen story illustrations in artwork/ were generated with OpenAI ImageGen for Parchhai. The live camera and story scenes use the skyline strips. The overhead puzzles use a separate shore for each act, with moving reflections and weather. The painted backgrounds sit behind live 3D geometry. The woven bridge, domed gate, courtyards, water glints, drifting petals, lights and sound effects are built in code. The separate making-of film documents an earlier stage of development. Use the gameplay film for the illustrated edition. Chutki carries a brass diya. Tara wears jasmine in her hair and holds a lotus. Both are new textured Meshy models created for this game. Their own meshes cast their shadows. The lamp pickups and gate lock also use Meshy models. The earlier hooded study is in the collection. The game animates the Keeper’s steps, turns the lock to follow the sun and lifts it when the gate opens. Directional symbols retain their distinct geometric shapes.

See models/README.md for model credits and models/sources.json for task IDs, the source descriptions and export settings. The Collection page lets a player inspect the assets inside the running game. The game has no external runtime dependencies. It uses Three.js, Cormorant Garamond and Jost. Their license texts are embedded in the HTML. No credentials or billing configuration are needed.

Game by Himanshu Kumar. Developed with OpenAI Codex for implementation, puzzle search, automated testing and editing. The five source models were created with Meshy and adapted for the game. See [the collection records](models/README.md) for attribution and changes.
