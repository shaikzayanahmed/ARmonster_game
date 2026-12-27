# Rift Duel: plan (analysis only, nothing built yet)

Source: a reference reel the owner shared (frames and captions reviewed). Two players, two rooms.
Each phone makes a simple 3D copy of its room. A glowing hole in your wall looks into your friend's
copy, live. You shoot through it, they duck behind their couch, and the hole can move.

Owner's twist: magic instead of drones. Shields and spell powers, played with friends.

## The idea that makes it work
Only the room's shapes (boxes) and the player's position are sent, never camera video. That is
a few kilobytes once, then small messages. It also keeps each home private.

## Pieces
| Piece | How | Already in the game | Risk |
|---|---|---|---|
| Room copy | Depth points grouped into boxes; tap to mark corners and couch as backup | floor map, occlude.js, depth | High. Plane detection is a developer trial in Chrome, so we cannot depend on it |
| Connect friends | PeerJS room code | net.js | Medium. Some mobile networks may block the connection |
| See your friend | Their phone pose, ~20 per second, smoothed, drawn as a mage | pose tracking | Low |
| Hole in the wall | Stencil mask on a tapped wall, their room drawn behind it | none | Medium |
| Shoot through | Bolt entering the hole is moved into their room's coordinates | bolts, powers | Medium |
| Cover | Their boxes block shots; the defender's phone decides hits | blocked() | Medium |
| Powers by hand | MediaPipe gestures | powers.js | Medium. Untested on a real phone |

The reel's white mesh scan is not available to phone browsers as far as we found (no mesh detection
listed for Chrome on Android). Our copy will be chunky boxes, which suits the style in the reel.

## Phones
Both players need an Android phone that supports ARCore, in Chrome. iPhone Safari has no WebXR AR.
An iPhone could later join with a gyro-only view and a hand-drawn room, without real cover.

## Powers
| Power | Gesture | Effect | Counter |
|---|---|---|---|
| Arcane bolt | fist, push | Straight shot through the hole | Shield, cover |
| Shield | open palm | Blocks for 2.5 s, 6 s cooldown | Wait, or move the hole |
| Meteor | 2 fingers, push | Lobbed arc that drops behind a couch | Move |
| Seeker | 3 fingers | Curves slowly around cover | Shield |
| Frost | 4 fingers | Freezes their shield and powers for 2 s | Stay out of the hole's view |
| Move rift | pinch and drag (new) | Your hole opens elsewhere in their room, even behind them | Turn around; sound warns |
| Reflect (later) | palm just before impact | Sends the bolt back | Feint |

## Round
3 lives each, first to win two rounds. Under 3 minutes. Solo practice against a bot in a saved room.

## Real rooms through the portal (27 Dec 2026)

The friend's room is shown from a **textured mesh scan** of that room, not drawn boxes.

1. Scan the room with a scanning app (Scaniverse, KIRI Engine or Polycam).
2. Export it as a **mesh in GLB format** (not a Gaussian splat, no Draco compression).
3. In the test app press **Load room scan** and choose the file. It is remembered.

The app draws the scan behind the portal with its own textures, and the Rust core uses the
same triangles for cover. Until a scan is loaded a made-up sample room is shown.

Go / no-go test (owner): if a real scan of his room does not look like his room through the
portal, the idea is dropped or rethought.

The scan is a snapshot: a chair moved after scanning stays where it was.

## Build order (each phase must work on two real phones before the next)
1. **Prove it:** two phones connect and each sees the other's position in a plain test box.
2. **Room copy:** scan, adjust by tapping, save, send.
3. **The hole:** tap a wall, look through into the friend's room, live.
4. **Fight:** bolt, shield, cover, lives.
5. **Powers and moving rift.**
6. **Feel:** effects, sound, rematch, tutorial.

Biggest unknown: whether the room copy is good enough to hide behind. Test that first, in phase 2.
The current monster game stays; Rift Duel is a new mode in the menu.

## References
- WebXR features in Chrome: https://developers.google.com/ar/develop/webxr/arcore-comparison
- WebKit WebXR tracking: https://bugs.webkit.org/show_bug.cgi?id=208988

## Decision (26 Dec 2026): Rust
The owner chose Rust for the native app, replacing the Kotlin recommendation below. SceneView is a
Kotlin library, so the Android shell must reach ARCore from Rust through its C API, or keep a thin
Kotlin layer around the Rust core. To be settled by the first test APK. Core is in `rust/`.

## Native app research (26 Dec 2026)
The team is free to leave the web. Constraint: the owner has no laptop, so builds must happen in the cloud.

| Option | For | Against |
|---|---|---|
| **Android native: Kotlin + ARCore + Filament (SceneView)** (recommended) | Full plane finding and Depth API; no engine licence; APK can be built by GitHub Actions | Android only; game code must be rewritten |
| Unity + AR Foundation | Android and iPhone; strongest game tools | Cloud builds need a Unity licence, and manual activation of Personal licences was dropped; hard without a computer |
| Godot | Free, light | Phone AR support not confirmed by this research |
| Niantic Spatial SDK | Made for spatial meshing | Lightship is winding down and shared AR stopped in NSDK 3.17; phone meshing and price not confirmed |
| iPhone native | LiDAR models can mesh a room | Needs a Mac-based build and paid Apple developer account to share |

What native does not fix: without a depth sensor, the room copy stays approximate.
Not verified: that SceneView covers everything needed, and that our APK builds in Actions. Prove both first.

### Phase 0 for native
A small APK that opens the camera, finds floor and walls, and draws the room as boxes.
Built by GitHub Actions, downloaded and installed on the owner's phone.

References:
- https://developers.google.com/ar/develop/unity-arf/features
- https://github.com/sceneview/sceneview
- https://discussions.unity.com/t/unity-no-longer-supports-manual-activation-of-personal-licenses/926760
- https://www.reactvision.xyz/niantic-lightship-alternative/ (a competitor's page)
