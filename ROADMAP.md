# Elemental Rift roadmap

**Goal:** a polished, well-optimised phone AR monster battler that people want to replay and share, built so new enemies, powers and modes are easy to add.

Work top to bottom. A phase is finished only when its checks pass **on a real phone**.

## Where we are (25 Dec 2026)
Built. "Sim" means tested only with simulated sensors in a desktop browser.

| Feature | Status |
|---|---|
| 10 modelled, animated enemies, 9-wave campaign, 2 bosses, endless, swarm, bestiary | Sim |
| Powers: bolt, meteor bomb, chain lightning, frost nova | Sim |
| Hand gestures (camera mode and floor AR) | Sim |
| Floor AR: room scan, walking, furniture avoidance (Android) | Gyro reported working on phone |
| Wall and furniture hiding | Sim |
| Co-op, 2-4 phones (camera mode) | Sim, two fake players |
| Camera mode aiming | Phone showed "No motion data"; fix not yet confirmed |

### Known gaps
- Frame rate has never been measured on a phone.
- Health bars show through walls found by depth only, and aim assist can lock onto those enemies.
- Co-op does not work in floor AR, and alignment between phones is approximate.
- iPhone Safari has no floor AR.
- Tests are not saved in the repository.
- `src/game.js` does too many jobs, so agents working in parallel would collide.
- Hand tracking and co-op download libraries from the internet.

## Phase 0: Prove it on a phone (you, about 30 minutes)
- [ ] Note phone model, Android and Chrome versions
- [ ] Floor AR: scan, walk around a monster, stand behind furniture
- [ ] Hand gestures: pick each power, charge, push
- [ ] Walls: does a monster disappear behind one?
- [ ] Co-op with one friend: join, fight, how far off are positions?
- [ ] Screen-record problems

## Phase 1: Foundation (one agent, before any swarm)
- [ ] Split `game.js` into `core`, `enemies`, `ai`, `xr`, `input`, `ui`, `audio`
- [ ] Move enemy stats and waves into data files
- [ ] Save browser tests in `tests/` and run them in the publish workflow
- [ ] On-screen FPS and draw-call counter (`?debug`)

## Phase 2: Performance
- [ ] 30+ FPS with 15 enemies on your phone
- [ ] Lower detail for distant models; skip off-screen ones
- [ ] Automatic quality levels (resolution, particles)
- [ ] Hand tracking in a worker
- [ ] Installable web app with offline cache

## Phase 3: Game feel (what makes people replay)
- [ ] 60-second tutorial
- [ ] Spatial sound, music, footsteps and growls behind you
- [ ] Hit-stop, stronger death effects, damage direction
- [ ] Difficulty curve from playtests
- [ ] Score, combos, unlockable powers, saved progress

## Phase 4: Realism
- [ ] Match monster lighting to the room (AR light estimation)
- [ ] Contact shadows on real surfaces, scorch marks that stay
- [ ] Portals that open on real walls
- [ ] Finish wall occlusion for health bars and aim
- [ ] Higher-quality models and textures (glTF) if procedural ones are not enough

## Phase 5: Multiplayer
- [ ] Shared position: every player taps the same two floor points in floor AR
- [ ] Co-op in floor AR
- [ ] Reconnect, revive a friend, team powers
- [ ] Relay server for networks that block direct connections

## Phase 6: Content (repeatable)
- [ ] New enemy: one model file plus one data entry
- [ ] New power and gesture
- [ ] Boss arenas, daily challenge

## Phase 7: Release
- [ ] Test on several Android phones and an iPhone
- [ ] Name, icon, share link, short trailer
- [ ] Privacy note (camera stays on the phone)
- [ ] Decide on a native app (Unity AR Foundation) for iPhone floor AR and app stores

## Agent lanes (after Phase 1)
| Lane | Owns |
|---|---|
| Rendering | `engine.js`, `occlude.js` |
| Creatures | `models/`, enemy data |
| AI and balance | `ai.js`, wave data |
| Hands and powers | `powers.js` |
| AR and input | `xr.js`, `input.js` |
| Multiplayer | `net.js` |
| Interface and audio | `ui.js`, `audio.js`, page HTML |

### Rules for every agent
0. Commits are authored as `Shaik Zayan Ahmed <246018316+shaikzayanahmed@users.noreply.github.com>`. Set this with `git config` in the repo before committing. Claude may be listed only as co-author.
1. Edit only your own files.
2. One small task at a time; run tests; commit and push before the next.
3. `node build.js && cp dist/index.html .`
4. Say what was not tested.
5. Run one or two agents at a time. Three or more have repeatedly hit the usage limit before saving work.
