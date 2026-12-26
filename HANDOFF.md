# Handoff notes (read first, update after every change)

Play: https://shaikzayanahmed.github.io/ARmonster_game/

## Working rules
- Run `git pull` first.
- Edit `src/` and `models/` only. The `publish` workflow rebuilds `index.html` on each push to `main`.
- `tools/apply.js` holds the 24 Dec fixes. Once its commits are in the history it can be deleted.

## Change log
- 24 Dec: real hand drawn in front of enemies; view direction kept on sensor switch; enemies spawn around the player, hold their spot until within 3.5 m or hit, and no longer line up.
- Not yet tested on a phone.
- 26 Dec: walls and furniture block attacks and aim (`occlude.js`); monsters follow your footsteps (`nav.js`); directional sound and behind-you warning (`audio.js`). Tests: `tests/cover.py`, `follow.py`, `audio.py`. Not yet tested on a phone; co-op enemy bolts ignore cover.
