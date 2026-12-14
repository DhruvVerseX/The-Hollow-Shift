# Milestone 5A · Mill routes and shutters

Start the [local services](README.md#run-locally) in two terminals. The server owns the seed, shutters, movement, sounds and both ghosts. Open [the normal game](http://localhost:3000) or [seed 1994 with a slow clock and Walter only](http://localhost:3000/?seed=1994&clock=1&ghosts=punch-in). Click to enter. Use a fresh tab or Leave to switch runs. Reload tries to restore an existing seat.

## Walkthrough for seed 1994

- Press **G**. The map shows the seed, barriers, current crew, ghost routes, active ghosts, vision, hearing and sounds. North is up. The seed reproduces geometry and starting door states. Ghost decisions depend on player actions.
- **South** is behind spawn. Turn around, approach the striped shutter and press **E** to enter the Break Room & Lockers. Move clear of the threshold before closing. A body or loose can in the opening prevents closure. The touch prompt works like E.
- **North** follows the windows. Pass the trolley, then go left around the red-lit partition in the Hall. The old double doors on the partition are scenery. Find the shutter on the far wall, near the window side. Press **E** once to force the jam. It takes two seconds. Try walking through before it clears. Once open, this door closes and reopens normally.
- Walk through Offices into the Loading Dock. The last shutter reads **Records Wing**. Press E to confirm it stays locked. The placeholder has no accessible interior.
- Try a normal shift with both ghosts. Walter starts south and enters on his clock. Greta starts in the first north room. Both can open unlocked shutters. A normal shutter strike has an 18 m noise radius, a forced one 24 m. Stand near Greta's door after the opening grace period and listen for faster taps. Watch the amber rings. A closed shutter blocks vision and reduces sound crossing its slab to 18% of normal reach. A strike on the shutter itself radiates to both sides.
- For co-op, create a room, join by code in a second window and start. Compare G on both screens. Open and close the south shutter from one side, check the other screen, then stand clear and let Walter reopen it. Only the host can restart with R. Co-op always uses a server-selected seed. Copy it into a solo URL such as [seed 1994](http://localhost:3000/?seed=1994) to reproduce the layout.

## Architecture

[Chunk definitions](game/sim/chunks.mjs) store local coordinates, sizes, door sockets, solids, patrol, navigation, spawn and item points, exposure and fog. [Assembly](game/sim/world.mjs) aligns the sockets and transforms the shared data. A seeded shuffle selects three distinct wings. One sits south of the Hall, the others connect north in sequence. The locked endpoint always comes last. The current pool provides six orders. To add another candidate, add a wing descriptor and register a local geometry function in the builders table in [mill.js](game/mill.js). Keep the central path and socket approaches clear. Expand traversal tests to include the new pool.

The 20 Hz server checks E against actual proximity. Replication uses one unsigned seed and a byte per changed shutter. Values 0–3 represent closed, open, locked and jammed. Higher values encode the remaining jam ticks plus three. The server plans through operable gates, tests each movement segment against the live barriers and waits for a forced opening. Static walls and the permanent lock remain in the navigation graph. Clients use the same live geometry for input prediction. No Babylon imports are needed on the server.

## Verification

Run `bun run test` for simulation and two-client server coverage. With Chrome and both services running, run `node world-smoke.mjs` to traverse seed 1994, check prompts and sample FPS. Run `node bench.mjs` for the Hall and `node coop-smoke.mjs` for two clients. Screenshots and benchmark logs go under test-results/.

### Local cost

Chrome on an RTX 3060 Ti at 75% render scale, normal 60 FPS cap. The stationary Hall runs used 1920 × 1080, both ghosts and three 750 ms samples per preset. Baseline figures are from [Milestone 4](MILESTONE-4.md). The two-client run used two 1050 × 660 windows. The cap and short sampling windows obscure small differences in GPU cost.

| Preset | Hall before | Hall now | Two windows now | Hall inbound payload now |
| --- | ---: | ---: | ---: | ---: |
| Low | 60.2 FPS | 60.2 FPS | 60 FPS | 702 B/s |
| Medium | 60.4 FPS | 59.9 FPS | 60 FPS | 645 B/s |
| High | 60.2 FPS | 60.2 FPS | 60 FPS | 661 B/s |

Average inbound payload increased by roughly 45 B/s per stationary client across these samples. Door activity and AI movement vary between runs. The guided seed 1994 walkthrough used the slower solo clock and Walter only. At each stop in Offices, Loading Dock and Break Room & Lockers, all three one-second samples on both Low and Medium read 60 FPS. These spot checks do not capture every frame during a crossing.

## Limits

The current world is a linear chain. All geometry stays resident. The client enables the current room and its adjacent rooms through open or opening shutters. Through multiple aligned open shutters, distant scenery can appear as you cross the next threshold. Fog and exposure change at room boundaries. The acoustic test follows a straight line and does not simulate diffraction. Clock appointments can relocate Walter. Longer stress tests with repeated closures, disconnects and simultaneous approaches would give more confidence in crowded doorways. Weak GPUs, phones and internet latency remain unmeasured.
