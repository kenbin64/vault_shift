# Vault Shift v119

A 3D turn-based fantasy adventure for one to four adventurers, with rotating hexes, autonomous characters, seeded puzzles, voluntary alliances, and shared multiplayer quests.

## Play

[Play v119 live on ButterflyFX Games](https://playbutterflyfx.com/vault-shift/play).

For a self-contained local solo game, open `Vault-Shift-v119.html` in a modern WebGL browser. The prior v106 standalone is retained as an archive.

For local socket multiplayer, install Node.js 24 or later, then run:

```sh
npm install
npm test
npm run build
npm start
```

Visit http://127.0.0.1:7938/vault-shift/play or run `Play.cmd` on Windows. Create a lobby, share its invitation, optionally fill open seats with bots, and start as host. The local server binds loopback only; use the hosted game for remote players. Set `VAULT_PORT` to an unused local port for an isolated test server. `VAULT_SAVE_DIR` sets its private checkpoint directory. Never share your campaign checkpoint or resume credential.

## Adventure and mechanics

- Explore the forest, three dungeon floors, and three castle floors. Imp, gnome and fairy trials lead to the Fairy Queen and Ankh. Earn a credential at every major transition; the dragon guardian, masquerade jewel, gears, and King's surrender are integral to the story.
- One committed action per turn. Dice appear for genuinely uncertain outcomes. A question and its response, or a negotiated trade, are one transaction for the initiator; the responding player does not lose a turn.
- Customize wooden adventurers with unique player colors, race/class restrictions, and local character presets. Visible equipment reflects earned or equipped gear.
- Rotate chambers to connect paths, solve geometric hex mosaic, memory, rune, Eye of Horus, pyramid and totem challenges, or try fishing, darts and other optional activities. Side quests can be joined remotely without revealing another player's map or replacing your original location.
- Autonomous NPCs have faction preferences, individual traits, finite supplies and voluntary loyalties. Hire eligible couriers, consult companions, trade or barter, free prisoners, and earn rewards through deeds. Forest natives remain in their territory.
- Strength, stamina, armor, shields and earned helmets affect combat. Healing and magic draw from finite reserves. Single-use scouting relics or mana reveal adjacent information privately; the Ankh warns of nearby danger and remains at the castle gate. Players never fight one another.
- Castle nobles can endorse a claim, while the unique disguised noble spy grants the jewel through a dance. The mask is required; the jewel stops the gauntlet gears. The living King may surrender if sufficiently respected and supported.
- Allies share maps only by consent while co-located. Observers see the acting adventurer's current hex without receiving hidden maps or private inventory. Rewards, private questions, trade terms and earned secrets are scoped to their participants.
- Save a campaign as host and resume using private credentials. Offline solo supports portable checkpoint export/import; local socket campaigns persist to a private file-backed directory. A disconnected host pauses the game.

## Verification

Release v119 passed 203/203 TestThisPuppy-driven native Node.js behavioral tests, in 29 test files, with zero failures, skips, cancellations, or review findings. This includes complete seeded class/race campaigns, puzzle solvability, optional activities, finite resources, social actions, loot ownership and credential-gated progression.

Actual local multiplayer checks included three WebSocket clients negotiating private one-turn questions and atomic trades, plus two separate Chromium browsers verifying masquerade dancer selection, private reveal, live turn viewing and emoji reactions. Checkpoint export/reload and socket restart/reconnection were verified. Re-run the portable protocol checks with:

```sh
npm run test:socket
```

Use an unused `VAULT_PORT` if the normal local server is running. The deployed v119 also passed a live WebSocket smoke test with two human clients and two bots, pause/rejoin, and private resume credentials. These are scoped deterministic tests, not proof of a defect-free game or a substitute for independent remote human playtesting, accessibility and device testing.

Three.js is vendored with its license at `portal/vault-shift/three/LICENSE`. Original game score and assets are included. No separate license grant for project code is implied by the public repository.