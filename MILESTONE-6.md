# The Foreman and the Shift Ledger

Start [both services](README.md#run-locally) and open [seed 1994](http://localhost:3000/?seed=1994) in solo mode. Press **H** to freeze ghosts while exploring. In co-op only the host controls this for everyone. The clock, batteries and interactions continue. Restarting with **R** re-enables ghosts.

## Walk the shift

1. Turn around at spawn and head south into Break Room & Lockers. Face the green fuse and press **E**. Pick up the office key farther down the aisle. The gate is beyond this room in the yard. Stay clear of it until ready to leave.
2. Return north through Weaving Hall. Pass left of the partition and force the jammed shutter. In Offices, face the power panel on the right and hold **E** for three seconds. Get the second fuse across the aisle and install it too.
3. Walk through the Boiler Room. Find the furnace on the west wall for later. Continue to Loading Dock, collect the third fuse on the left and return to Offices to restore power.
4. Beyond Loading Dock, open the Records Wing shutter. Unlock the inner office with the key, then open it. Keep one inventory slot free. Resume ghosts with **H** and take the ledger from the desk with **E**.
5. Listen for a bell and watch the lights go out. Keep a charged flashlight. Harlow follows the book even through darkness. Sprint to build distance. A pink SEALED shutter can be forced with **E** in two noisy seconds or waited out for seven seconds.

## Check each ending

Press **G** for the map, ledger location, door states and Harlow's target. The following shortcuts work in solo with debug open. **T** jumps to the next objective, **Y** advances an hour and **J** brings Harlow in immediately, granting the ledger when needed. Use an empty slot. For quick ending tests, press **H** before the shortcuts.

| Ending | Normal play | Quick check |
| --- | --- | --- |
| Leave it | Walk into the yard gate while nobody carries the book. The mill is demolished. | **U**, then walk forward. |
| Burn it | Bring the book to the furnace. Press **E** to open it. Hold **E** facing it for eight seconds to release the Hollow. | **L** gives the ledger. **K** takes you to the furnace. Release the hold halfway, check that progress clears, then repeat the full hold. |
| Take it out | The carrier walks through the yard gate. The crew gets paid and the carrier is bound. | **L**, **U**, then walk forward. |

Each outcome ends the shift for everyone. The host restarts with **R**. Each browser remembers seen endings in local storage. To check failure, advance to 6 AM before resolving an ending, even while carrying the ledger.

## Co-op pursuit

Create a room and join its code in a second tab or device. Start together. Before pickup, position one player near the furnace. Have the carrier select the glowing book with **1** or **2**, face away from interactions and press **E** to drop it. Check the map as the other player picks it up and runs. A caught carrier also spills the book. A survivor can recover it. A wipe restarts the shift.

For the burn test, have the teammate clank with **N** away from the furnace to draw Greta. Start burning with Harlow far enough away. Noise cannot redirect him. Moving away, releasing the key or being caught interrupts the burn. Verify the same ending on both screens.

## Tuning and audio

The server owns inventory, the furnace, gate outcomes and room state. The shared simulation in [foreman.mjs](game/sim/foreman.mjs) contains the pressure settings. Pickup raises alert by 42 and scales patrol timing by 1.45. After a five-second warning, Harlow pursues at 2.45 to 3.85 m/s along a quadratic curve toward dawn. Sprint speed is 5.65 m/s. Blackouts reuse room lighting.

The cues in [sound.js](game/sound.js) are synthesized. Suggested replacements are a single toll from [Mixkit church bells](https://mixkit.co/free-sound-effects/church-bell/), three heavy steps from [Thimras's Metal Footsteps on Concrete](https://opengameart.org/content/metal-footsteps-on-concrete) and a loop of motor hum from [The Shop](https://opengameart.org/content/the-shop). Check the linked licenses and update credits when importing.

## Verification and cost

Run `bun run test` and `bun run build`. With both services running and Chrome installed, run `node objectives-smoke.mjs` for endings and dawn. Compare `node bench.mjs` against `$env:BENCH_FOREMAN='1'; node bench.mjs` in PowerShell.

Chrome, RTX 3060 Ti, 1920×1080 viewport, 75% scale. Each Hall figure averages three short samples with ghosts moving.

| Preset | Walter and Greta | With Harlow | Inbound bytes/s before → after |
| --- | ---: | ---: | ---: |
| Low | 60.2 FPS | 59.8 FPS | 699 → 1099 |
| Medium | 59.8 FPS | 59.8 FPS | 713 → 1119 |
| High | 59.8 FPS | 60.2 FPS | 710 → 1154 |

Boiler Room and Yard spot checks with ghosts paused read 60 FPS on Low and Medium. The yard texture estimate was 86.9 MiB. Short samples around the display limit obscure small GPU differences. Test close pursuit through narrow shutters on weaker hardware and over a real network before tuning the burn window.
