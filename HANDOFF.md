# Handoff notes (read first, update after every change)

Play: https://shaikzayanahmed.github.io/ARmonster_game/

## Working rules
- Run `git pull` first.
- Edit `src/` and `models/` only. The `publish` workflow rebuilds `index.html` on each push to `main`.

## Change log
- 24 Dec: real hand drawn in front of enemies; view direction kept on sensor switch; enemies spawn around the player, hold their spot until within 3.5 m or hit, and no longer line up.
- Not yet tested on a phone.
- 26 Dec: walls and furniture block attacks and aim (`occlude.js`); monsters follow your footsteps (`nav.js`); directional sound and behind-you warning (`audio.js`). Tests: `tests/cover.py`, `follow.py`, `audio.py`. Not yet tested on a phone; co-op enemy bolts ignore cover.
- 29-30 Dec: APK work paused; web game is room AR only ("Enter the Rift"). Removed camera mode, no-camera mode, swarm and friend play. Added a hand shield with energy and a SHIELD button; Void lance, Gravity well and Sanctuary; Ember Wisp, Rift Crawler, Grave Priest and Frost Herald; 11 waves. Fixed: taps and health bars skewed by off-centre AR projection, endless mode unreachable in AR, "play again" needing a rescan, "Wave 0" at the start. All tests pass. Not yet tested on a phone.
- 30 Dec: all 14 monsters rebuilt with sculpted bodies (`models/_sculpt.js` for the tools, `models/h1.js`-`h3.js` for the creatures). Each keeps its old rig and animation, which still lives in `m1.js`-`m4.js`. About 4k-48k triangles each; all 14 take about 7 s to build on a desktop, spread over the menu, so a phone may stutter if a fight starts at once. Not yet tested on a phone.
- 30 Dec: speed. Models are built in a background worker (build.js gives them their own script tag, which the page reads back). AR resolution adapts to frame time, shader and overlay are cheaper, depth map is read every other frame, hand tracking idles when no hand is seen. No monster was removed. Phone frame rate still unmeasured.
