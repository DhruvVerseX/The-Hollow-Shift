# Milestone 5B · Restore power

Start [both services](README.md#run-locally) and open [seed 1994](http://localhost:3000/?seed=1994). Click to enter. Press **H** to stop the ghosts or press Esc and click **Stop ghosts** beside the clock. In co-op, only the host can toggle the whole room. The clock, battery, item interactions and repairs continue. Ghosts resume from their frozen state. Leave space before resuming near a hunt. Restarts re-enable them.

## Walk the route

For this seed the rooms run south to north in this order.

1. **Break Room & Lockers** is behind spawn. Go through the south shutter. Collect the green fuse near the centre aisle and brass office key toward the far end. Leave the tin can at spawn if you want both slots.
2. **Weaving Hall** leads north. Follow the windows past the trolley and around the left side of the partition with the red light. Force the jammed shutter with E and wait two seconds.
3. **Offices** has the MILL POWER panel on the right wall about six metres inside. Stand still facing it and hold E for three seconds. Moving, looking away or releasing E interrupts insertion. The second fuse is across the aisle near this panel. Insert it too.
4. **Loading Dock** has the remaining fuse on the left near the first stack of pallets. Carry it back to Offices. At 3/3 the generator starts, rooms light up in sequence and the outer Records shutter unlocks. Walter gains 35% vision range against targets in powered rooms.
5. **Records Wing** is beyond the dock. Open the outer shutter. Use E on the inner office shutter to quietly consume the key, then E again to open it. Opening is loud. Walk up to the desk and press E on the ledger. The placeholder message stops play. Press R as host to restart.

Other seeds shuffle the wings, item positions and key room. All three non-spawn wings contain one fuse and one battery each. A server-side route check runs before play. The two slots hold any combination of supplies and tin can. Select with 1/2 or tap the slot. Face a pickup and press E. To drop, step away from other interactions and press E. Caught and disconnected players spill their inventory. A carried fuse glows on the teammate's shoulder.

F toggles the torch. A fresh charge lasts 15 real minutes of continuous use. Flicker starts at 20%. Hold X for 1.5 seconds while still to consume a replacement, then press F if the torch went out. The default shift lasts 40 real minutes, 10 PM to 6 AM. The HUD countdown is in game time. Dawn before pickup fails the room and restarts after five seconds.

## Debug checks

- G displays the seed, locks, fuse count, staged lighting, crew and ghost information. F marks fuses, K the key, B batteries, P the panel and L the ledger. Gold marks the can.
- With G visible in solo play, T moves to the next objective and Y advances one in-game hour. T only moves and orients you. Use E for the actual action. Test interruption by releasing E after one second. Use Y eight times from spawn to test dawn. Normal multiplayer rooms reject both shortcuts.
- In two windows, have the host create a room, join by code and start. Carry a fuse while your partner uses N near Greta after her grace period. Confirm the target on G and the glow on the carrier. Check that either player can insert a fuse and both see the count. Let Walter catch a carrier and have the survivor recover the dropped item.
- [Objective configuration](game/sim/objectives.mjs) controls the clock deadline, drain duration, stage order and interaction times. [Walter's config](game/sim/punch-in.mjs) sets the vision multiplier. [Server actions](server/tasks.mjs) enforce holds, battery and drops. [Room authority](server/room.mjs) owns outcomes and host controls.

## Measurements and limits

Run `bun run test` and `bun run build`. With Chrome and both services running, use `node objectives-smoke.mjs`, `node bench.mjs` and `node coop-smoke.mjs`. The objective smoke test uses the debug jumps on seed 1994 with ghosts stopped. It checks interruption, the shutters, completion and dawn. The Hall and two-window checks run with both ghosts active.

Local Chrome on RTX 3060 Ti at 75% resolution scale. Solo used a 1920 × 1080 viewport. Two windows used 1050 × 660 each.

| Scene | Low FPS | Medium FPS | Estimated resident textures |
| --- | ---: | ---: | ---: |
| Hall, both active | 60.1 | 59.8 | — |
| Powered Offices, panel | 60 | 60 | 83.9 MiB |
| Records, ledger desk | 60 | 60 | 83.9 MiB |
| Two co-op windows | 60 | 60 | — |

Short capped samples do not establish worst-case performance. The separate uncapped probe reported 23/29 draws in Offices and 12/18 at the ledger on Low/Medium. Chrome reported 36–84 MiB of used JS heap across these samples. Heap usage varies with garbage collection. Texture estimates exclude driver overhead and are not total VRAM. A transition sample during the first fuse interaction showed 55 FPS. No weak GPU, phone, long memory soak or WAN test was performed.

The renderer retains room meshes, disables distant neighbors and hides items outside visible rooms. Powered lighting uses one local light and room exposure. Changes across lighting zones can be noticeable. The validator checks traversability, not survival difficulty. Crowding, item visibility on small screens and hold interruptions on poor connections need playtesting. No post-ledger game logic is included.
