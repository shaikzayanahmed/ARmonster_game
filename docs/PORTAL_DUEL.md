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
