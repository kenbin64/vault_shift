# Vault Shift

A 3D turn-based fantasy adventure with rotating hexes, autonomous characters, puzzles, and cooperative multiplayer.

## Play

Open `Vault-Shift-v106.html` in a modern browser for self-contained offline play; choose a race/class and solo or local participants/bots. For local WebSocket play use Node.js 22.15+ (tested with Node 24) and the following commands:

```sh
npm install
npm test
npm run build
npm start
```

Visit http://127.0.0.1:7920/vault-shift/play. Create a lobby, share its ten-character code or copied invitation link, and optionally fill empty slots with bots. The host starts the room. Local server binds loopback, so invitations work on this machine; external devices need a suitable hosted server. The planned public portal is playbutterflyfx.com, with a kensgames.com redirect; this repository does not itself deploy either site.

## The adventure

Explore a shifting hex forest, face the imp, gnome and fairy trials, earn the Ankh from the Fairy Queen, then navigate the dungeon and castle. Fight or negotiate according to each creature's own traits. Gather provisions, use magical and mundane equipment allowed by class, trade, hire a paid courier, and make or break alliances. Every committed action takes a turn. The Red Dragon requires its quest kit; the living King surrenders after royal guards are neutralized, defeated or allied. Players do not fight one another.

## Verification

Release v106 passed 82/82 TestThisPuppy-driven Node behavioral tests, including nine complete seeded class/race campaigns. Exact FastTrack colors are selectable, with automatic unique bot colors and race/class-specific 3D avatars. Local real WebSocket matrix exercised one through four clients, turn ordering, synchronization and stale action rejection. Chrome fixture views confirmed dungeon rock and castle granite/crenellated walls with zero page errors. `npm run test:socket` repeats the local protocol test on port 7920 (close other local instances first). Cross-Internet invitations, physical VR/gamepad, full human playthroughs and frame-rate/load benchmarks are not verified. Earlier two-browser bonus-token interaction was inconclusive; engine bonus-token tests passed.

Three.js is vendored with its license at `portal/vault-shift/three/LICENSE`. Original game score and assets are included. No separate license grant for project code is implied by the public repository.

