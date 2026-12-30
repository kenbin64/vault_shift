# Vault Shift v126

A 3D turn-based fantasy adventure for one to four adventurers, with rotating hexes, autonomous characters, seeded puzzles, voluntary alliances, and shared multiplayer quests.

## Play

[Play the published version on ButterflyFX Games](https://playbutterflyfx.com/vault-shift/play).

The current web and local socket source is v126. Earlier standalone HTML releases (including v122) are kept as archives.

For local socket multiplayer, install Node.js 24 or later, then run:

```sh
npm ci
npm test
npm run build
npm start
```

Visit http://127.0.0.1:7938/vault-shift/play or run `Play.cmd` on Windows. Create a lobby, share its invitation, optionally fill open seats with bots, and start as host. The local server binds loopback only; use the hosted game for remote players. Set `VAULT_PORT` to an unused local port for an isolated test server. `VAULT_SAVE_DIR` sets its private checkpoint directory. Never share your campaign checkpoint or resume credential.

## Adventure and mechanics

- Begin in a private cottage in unnumbered Home Territory. Each adventurer turns their own home hex, departs for the shared merchant clearing, gathers supplies, and pays the merchant to open the Enchanted Forest portal. No adventurer can see or enter another player's home.
- Explore the forest, three dungeon floors, and three castle floors. Imp, gnome and fairy trials lead to the Fairy Queen and Ankh. Earn a credential at every major transition; the dragon guardian, masquerade jewel, gears, and King's surrender are integral to the story.
- One committed action per turn. Dice appear only for genuinely uncertain outcomes; click the colored die to submit the authorized action. A question and its response, or a negotiated trade, are one transaction for the initiator; the responding player does not lose a turn.
- Customize wooden adventurers with unique player colors, race/class restrictions, and local character presets. Visible equipment reflects earned or equipped gear.
- Rotate your occupied hex clockwise to the first alignment with a new usable outlet. If none exists, leave the current path unchanged without spending a turn. In an ordinary disconnected chamber, retrace the actual incoming trail when legal; quest locks and guards still apply. Solve geometric hex mosaic, memory, rune, Eye of Horus, pyramid and totem challenges, or try fishing, darts and other optional activities. Side quests can be joined remotely without revealing another player's map or replacing your original location.
- Autonomous NPCs have faction preferences, individual traits, finite supplies and voluntary loyalties. Hire eligible couriers, consult companions, trade or barter, free prisoners, and earn rewards through deeds. Forest natives remain in their territory.
- Strength, stamina, armor, shields and earned helmets affect combat. Healing and magic draw from finite reserves. Single-use scouting relics or mana reveal adjacent information privately; the Ankh warns of nearby danger and remains at the castle gate. Players never fight one another.
- Castle nobles can endorse a claim, while the unique disguised noble spy grants the jewel through a dance. The mask is required; the jewel stops the gauntlet gears. The living King may surrender if sufficiently respected and supported.
- Allies share maps only by consent while co-located. Remote non-allied observers see the acting character and action only; co-located adventurers and allies may view common contents, never private rewards or map history. Rewards, private questions, trade terms and earned secrets are scoped to their participants.
- Save a campaign as host and resume using private credentials. Offline solo supports portable checkpoint export/import; local socket campaigns persist to a private file-backed directory. A disconnected host pauses the game.

## Verification

Run `npm test` for engine and local multiplayer socket checks, or `npm run test:engine` for engine-only checks. Use a free `VAULT_PORT` and a temporary `VAULT_SAVE_DIR` for testing. Browser flows can be checked locally with TestThisPuppy against `/vault-shift/play`. The website link above points to the published game and may differ from this build.

Three.js is vendored with its license at `portal/vault-shift/three/LICENSE`. Original game score and assets are included. No separate license grant for project code is implied by the public repository.
## v121 release verification

- TestThisPuppy: 251/251 engine tests passed, no failures or skipped tests.
- Four local WebSocket suites passed, including 1-4 players, bots, private transactions and campaign pause/resume.
- Portal: 8/8 TestThisPuppy checks passed.
- Carved item models, contextual decisions, private directional signs and mobile-first drawers are included.
- The saved game compatibility mode remains separate from new free-rotation campaigns.
- The existing standalone builder uses the historical output filename; the v121 release artifact is published as Vault-Shift-v121.html.

## v123 release verification

- Carved Gold figures and themed forest villages, lake fishing and fairy court, Renaissance lettering and restored original intro art.
- Starter area provides class-appropriate gear, food, water, healing potion, currency and bag upgrades.
- Required dialogue Close and Escape both restore legal actions; smart rotation skips empty angles, keeps the sole open path, and supports safe retracing without bypassing locked gates.
- TestThisPuppy ran 282 native tests with 282 passed, zero failed or skipped. 78 JavaScript files passed syntax. Two pre-existing static-review categories remain flagged. Two separate actual browser scenarios passed. A deterministic full campaign reached all seven levels and earned the crown.
- Local multiplayer socket suites passed (1-4 players, 2 humans and 2 bots, social/trade, campaign restart and resume, invitation readiness and modal stacking).
