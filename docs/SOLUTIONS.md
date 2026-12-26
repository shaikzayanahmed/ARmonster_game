# Problems and solutions

From reading the code at `fcdf465` (26 Dec 2026). Nothing here was run on a phone. Line numbers refer to that commit.

**Key:** Impact and Effort are H/M/L. **Check** = `sim` (testable in Node or a desktop browser), `part` (logic in sim, feel on phone), `phone`.

## A. Likely to ruin a real-room fight (fix first)

**A1. Bosses can be outside your room.** The dragon circles at 7.5 m (`src/game.js:193`); bosses spawn 6.5-8 m away (`:124`). Indoors with occlusion on, that is behind the wall: invisible, and shots stop on detected planes (`:241`). The wave may not be finishable.
Fix: derive an arena radius from the mapped floor cells and walls; clamp boss orbit, spawn and keep-distance values (`dist>5`, `dist>6`, mage 3.5-5.5) to it. In a small room the dragon hovers high near you. *H / M / game.js / sim*

**A2. Teleports and crowding ignore walls.** Wraith and mage blink to random points (`:186`, `:189`). Separation and "spread around the player" (`:222-224`) run after the wall push and can move monsters through walls.
Fix: one `placeFree(x,z)` test used by spawn, teleport and declump; run obstacle collision last. *H / L / game.js / sim*

**A3. Monsters cannot really follow you.** Movement is straight at the player plus push-away and "try sliding" (`:212-219`). L-shaped walls and doorways trap them. Fliers and bosses skip obstacles entirely (`:216`).
Fix, **breadcrumb hunting**: record your position every 0.3 m. A monster without a clear line follows the newest crumb it can see. Your own path is proven walkable, so they come through the doorway after you, with no room mesh needed. Add a small flow-field (BFS over floor cells from you) later if needed. *H / M / new `src/nav.js`, game.js, build.js / sim*

**A4. They stand still until you are 3.5 m away** (`:207`), which contradicts "enemies that follow you".
Fix: also wake after being on screen and unblocked for about 1 s, or after a timeout; give each a wake roar. *H / L / game.js / sim*

**A5. Walls hide monsters but do not stop gameplay.** Enemy bolts fly through walls (`:248-249`); melee, lightning, frost and meteors ignore them (`:176`, `powers.js:20-42`). `blocked()` knows only detected planes (`occlude.js:28-32`), so health bars and aim assist leak through depth-only cover (`game.js:143,288`).
Fix: keep the depth grid already sampled each frame and let `blocked(a,b)` project points into it; fall back to planes off screen. Use `blocked` for bolts, melee, powers. Cover then becomes a mechanic: **duck behind your sofa to dodge**. *H / M / occlude.js, game.js, powers.js / sim with a fake depth grid; accuracy needs phone*

**A6. Stale planes can hide visible monsters.** Vertical planes are always drawn as occluders, even when depth works (`occlude.js:14,23-24`). A plane polygon spanning an open doorway hides whatever is in it.
Fix: use planes for drawing and blocking only when depth is unavailable or the point is beyond depth range. *M / L / occlude.js / part*

**A7. The floor can drop mid-fight.** `floorY` is the minimum of all candidates, recomputed every 300 ms (`:114`, `:369`). One bad low plane sinks every monster, and depth then hides them.
Fix: lock the height when the rift opens; afterwards move slowly and only on many agreeing hits. *M / L / game.js / sim*

## B. Hands and aiming

**B1. Accidental casts.** Any 24% shrink of the hand within 450 ms casts, fist or not (`powers.js:69`). Tilting or lowering your hand after choosing a power looks the same.
Fix: require a fist held 200 ms before a push counts; reject when the hand centre moves fast sideways or the palm ratio changes (rotation). Record landmark sequences as test fixtures. *H / L / powers.js / part*

**B2. The orb follows your hand but shots go to screen centre** (`powers.js:18,51` vs `game.js:409`).
Fix: aim along the ray through the hand, smoothed (one-euro filter), with a visible reticle. Keep centre aim as a setting. *H / L / powers.js, game.js / part*

**B3. Tracking stalls the render loop.** `detectForVideo` is synchronous on the main thread; floor AR also does a blocking `readPixels` plus `putImageData` every 80 ms (`powers.js:92,114-116,121`).
Fix: first capture at 256 px and track at 10 Hz when no hand is seen. Then try a worker; MediaPipe in workers is fiddly, so prototype before committing. *H / M-H / powers.js / phone*

**B4. Ghost hand in floor AR.** The stale low-resolution camera crop is redrawn over the live view (`powers.js:127`).
Fix: in floor AR draw a glowing skeleton only; depth already puts your real hand in front. *M / L / powers.js / phone*

**B5. Inventive gestures** (after B1): open palm held = **shield** that reflects bolts; fist pulled toward chest then thrown = bigger meteor. *M / M / powers.js, game.js / part*

## C. Performance (unmeasured; measure before tuning)

**C1. No numbers exist.** Add `?debug`: FPS, frame-time percentiles, draw calls, hand-tracking ms, depth ms, plus a "copy report" button the owner can paste back. *H / L / new `src/debug.js`, build.js / part*

**C2. Pixel cost.** DPR up to 2 (`game.js:295`) with a heavy fragment shader (`engine.js:97-137`); XR uses the default framebuffer scale (`game.js:356`).
Fix: automatic quality: drop render scale (XR `framebufferScaleFactor`, chosen at session start), DPR cap 1.5, particle cap, when frames exceed 33 ms. *H / M / game.js, engine.js / phone*

**C3. CPU cost.** 4,165 `getDepthInMeters` calls per view per frame (`occlude.js:19`); every monster scans every blocked cell (`game.js:216`); matrices and arrays allocated per part (`engine.js:184`); each debris piece is its own draw (`game.js:276`).
Fix: halve the depth grid or update at 20 Hz with reprojection; look up only neighbouring cells; reuse matrices; cap debris at 30. *M / M / occlude.js, game.js, engine.js / sim for CPU time*

**C4. Soft occlusion (realism).** The 48x84 mesh gives blocky edges and skirts where invalid samples meet valid ones. Upload depth as a texture and fade monster pixels against it in the shader. *M / H / occlude.js, engine.js / phone*

**C5. Lost GL context leaves a black screen** (no handler anywhere). Show "tap to reload". *L / L / game.js / sim*

## D. Camera mode and realism

**D1. "No motion data".** Cause not knowable from code. Plausible: an in-app browser, or Chrome/Brave motion-sensor permission off (floor AR uses ARCore, so its gyro working does not rule this out). The diagnostic counts only relative events (`game.js:42,59-60`).
Fix: count absolute events too, show browser and permission state in a copyable line, and make floor AR the main button where supported. *M / L / game.js, src/index.html / part*

**D2. Objects may swim in camera mode.** Virtual field of view is fixed (`game.js:75`); the real camera and the `cover` crop differ by phone.
Fix: derive it from video size with a one-time slider: "line this ring up with a corner, turn, adjust". *M / L / game.js, index.html / part*
Inventive: if no sensor responds, estimate turning from camera frames (small optical flow). *L / M / new file / sim with recorded video*

**D3. Lighting never matches the room** (fixed sun, `engine.js:112`). Use WebXR `light-estimation` where present; in camera mode tint from the average video colour. *M / M / engine.js, game.js / phone*

**D4. Flat sound.** Use `PannerNode` HRTF for spawn, growl and footsteps, so you hear one **behind you**. Probably the cheapest realism gain. *H / M / new `src/audio.js`, game.js, build.js / part (headphones)*

**D5. Inventive, after A:** monsters **emerge from your real wall** through a portal on a detected plane; scorch marks that stay on the floor; wraith peeks from behind furniture before attacking. *M / M / game.js, nav.js / part*

## E. Co-op

**E1. Positions are assumed, not shared.** Each phone faces "the same wall" with fixed side offsets (`net.js:6,103`); heading and step counting drift.
Fix: in floor AR, everyone taps the same two floor marks; convert positions in net.js (one rotation plus offset). Offer "realign" mid-game. *H / M / net.js, game.js / sim with two fake frames; accuracy needs 2 phones*

**E2. Snapshots go over a reliable channel** (`net.js:35,60,97`), so one lost packet delays all later ones. Send snapshots on an unreliable channel, hits and events on the reliable one. *M / M / net.js / part*

**E3. Host switching apps freezes everyone** (the frame loop stops; no host migration). Tell guests "host paused" after 2 s of silence. *M / L / net.js / sim*

## F. Adding enemies and safe teamwork

**F1. A new enemy touches three places:** stats in `game.js:6-17`, a model, and the hard-coded list in `build.js:2`. Endless mode uses `ORDER.slice(0,8)` (`game.js:262`) and co-op sends the list index (`net.js:61`), so order matters.
Fix: stats live in `R.define(...)`; build reads all of `models/`; endless filters `!boss`; AI is a behaviour table. *H / M / game.js, build.js, models/* / sim*

**F2. No tests in the repo.** Add Node tests for nav, occlusion maths, gestures and net transforms, plus one headless smoke run, and run them in `publish.yml` before committing `index.html`. *H / M / tests/, .github/ / sim*

## What browsers cannot do (do not promise these)
- No floor AR on iPhone Safari. It needs a native app.
- No shared cloud anchors on the web, so co-op alignment stays manual and approximate.
- No full 3D room mesh on these phones: only a coarse depth image and some planes. Glass, mirrors, dark or blank walls fail; not every Android phone has depth.
- Monsters cannot know about rooms you have not looked at (breadcrumbs soften this).
- Camera mode cannot track walking; step counting is a guess.
- Nothing runs while the app is in the background.
- Peer-to-peer fails on some networks without a relay (TURN) server, which costs money to run.

## Next 6 tasks, ranked

Run 1-2 agents at a time. `game.js` is the collision point: only one task that lists it may run at once. New files must be added to `build.js:2`, so the owner of `build.js` is named.

| # | Task | Owns | Can run alongside | Done when |
|---|---|---|---|---|
| 1 | Room-safe enemies: A1, A2, A4, A7 | `src/game.js` | 2 | Node or browser test with a fake 3x4 m room: nothing spawns, blinks or orbits outside it |
| 2 | Gestures: B1, B4, B2 (B2 uses the existing `__game.pointAt`) | `src/powers.js`, `tests/gestures.*` | 1 | Fixtures: push casts; tilt and lower do not |
| 3 | Debug overlay and phone report: C1 | `src/debug.js`, `build.js` | 1 or 2 | `?debug` shows numbers; owner sends one report |
| 4 | Depth-aware cover: A5, A6 (after 1 and 2) | `src/occlude.js`, `src/game.js`, `src/powers.js` | none | Fake depth grid blocks bolts, bars, aim |
| 5 | Breadcrumb following: A3 (after 1, 4) | `src/nav.js`, `src/game.js`, `build.js` | none | Simulated monster passes an L wall and a doorway |
| 6 | Spatial audio: D4 (after 5) | `src/audio.js`, `src/game.js`, `build.js` | none | Sounds pan with head direction |

Then: C2/C3 using real numbers from task 3, E1 floor-AR co-op, F1 data-driven enemies.
