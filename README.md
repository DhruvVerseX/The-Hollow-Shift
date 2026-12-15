# The Hollow Shift · Milestone 7

Escape empty-handed, burn the Shift Ledger or carry it through the gate before dawn. Picking up the book summons Edmund Harlow. Follow the [Milestone 6 playtest guide](MILESTONE-6.md) for the updated route, three endings, debug controls and performance measurements. The [power walkthrough](MILESTONE-5B.md) and [layout guide](MILESTONE-5A.md) describe earlier builds. Next.js serves the client. A separate Colyseus process owns the shared simulation. Read [the co-op guide](MILESTONE-3.md) for tests and [the setup guide](DEPLOY.md) for LAN, Railway and Vercel instructions.

See [Greta's playtest guide](MILESTONE-4.md) for sound ranges, decoy controls, stamina, server settings and measurements. Each run selects two ghosts on Relaxed, two or three on Normal and three on Hard. Harlow joins after ledger pickup. The solo room can also run [Greta alone](http://localhost:3000/?ghosts=listener) or [Walter alone](http://localhost:3000/?ghosts=punch-in).

See [the encounter guide](MILESTONE-2.md) for the patrol schedule, cover tests, sound replacement and performance comparison.

## Milestone 7 playtests

Start both services below. A host can start with two, three or four connected players. The crew slots are the radio names. Each run assigns distinct check-in words. The opening notice hints at the selected ghosts. **G** shows the roster, water and Director tension. With **V** enabled the JSON log includes the starting roster. Host **H** pauses ghost updates and scheduled copies. Players, water, the clock and tools keep working.

- **Radio** — Open **Z** for the code list. Press **3** Here, **4** Need help, **5** Fuse found, **6** Danger or **7** Check in. Arrows are relative to your view. The server accepts one preset per second. There is no microphone or voice capture.
- **[Echo and Dyer practice](http://127.0.0.1:3000/?seed=1994&ghosts=echo,dyer)** — Press **Q** to equip your issued tape recorder, stand still and press **7**. Listen for crackle about 0.4 seconds before the repeat. Expect INVALID on a wrong check-in and STATIC about 1.5 seconds after the copy. Other preset messages carry no code. Walk to interrupt analysis. Nearby footsteps register within 24 m before attenuation. Radio is heard via the receiver. Recorder hiss carries 4 m.
- **[Echo and Greta](http://127.0.0.1:3000/?seed=1994&ghosts=echo,listener)** — Sprint and stop. Compare the delayed rings in G with your own footsteps. Greta can follow the replay if within range. Compare with **H** on and off.
- **Dyer** — On seed 1994 the new room is between Loading Dock and Records. In solo debug press **G**, then **I** for the south catwalk. Wait out hunt grace with H off. The middle grating stays dry. Walk three metres forward and strafe left into the blue pool. Watch for the chemical tint, listen for drips and retreat to the grating. Hold **E** at the corresponding amber wheel for two seconds. Return to that pool to confirm that it stays dry. Repeat at the other two wheels. Dock and locker-room puddles are permanent and avoidable.
- **Director** — [Pacing settings](game/sim/director.mjs) redirect an idle patrol toward a room landmark or play a distant rattle after 55 safe seconds or a spare battery for the lowest-charge player after 18 seconds of pursuit. Interventions share a 75-second cooldown. Only one reserve can exist at once.
- **Tests** — Run `bun run test`, then `node seven-smoke.mjs` and `node coop-smoke.mjs` against the local services with Chrome installed. Solo query overrides are for controlled tests. The server chooses the roster in co-op.

Chrome spot checks on an RTX 3060 Ti at 1920×1080 and 75% scale held 60 FPS in the Dye House on Low and Medium. Two 1050×660 tabs sampled 60 FPS on Low and 57–60 on Medium. A solo recorder check-in and its copy averaged 314 bytes/s in and 79 out. A short active Dyer sample averaged 454 in and 61 out. These are WebSocket payloads on loopback. The client frame cap limits the precision of comparisons.

Audio uses synthesized placeholders. Suggested recordings include [short radio static and longer crackle for the intercom](https://mixkit.co/free-sound-effects/radio/) and [a cave drip and a small splash for runoff](https://mixkit.co/free-sound-effects/splash/). Review licenses and update credits before importing.

## Balance playtests

On first launch, read the photosensitivity warning and choose Continue. Open settings with **O** or release the mouse with **Esc** and click Settings. Master controls all sound. Music controls the ambient motor and drone, and Effects controls discrete sounds including taps, bell and footsteps. The shift continues while settings are open.

Choose difficulty **before creating a room**. Everyone follows the creator's profile. Restart keeps the same rules. Leave and create another room to change them. The [balance file](game/sim/balance.mjs) defines these values. Night length assumes the standard clock without a solo URL override.

| Profile | Night | Fuses × hold | Battery | Hunt / hearing grace | Alert gain | Harlow warning | Speed at start → dawn | Burn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Relaxed | 48 min | 2 × 2 s | 20 min | 18 / 12 s | 65% | 8 s | 2.00 → 3.25 m/s | 6 s |
| Normal | 40 min | 3 × 3 s | 15 min | 9 / 6 s | 100% | 5 s | 2.45 → 3.85 m/s | 8 s |
| Hard | 32 min | 3 × 4 s | 12 min | 6 / 4 s | 125% | 4 s | 2.75 → 4.35 m/s | 9 s |

**V** toggles recording locally. Enable it before entering the mill for complete coverage. Open **O → Download JSON** before refreshing or closing the tab. The file groups runs by room and round and includes the seed, starting player count, difficulty, elapsed simulation seconds and game clock seconds from midnight (values above 86400 indicate the next day). Player numbers refer to crew slots. Captures include the ghost ID. Logging starts off on every page load and cannot recover earlier events.

To compare profiles, use [seed 1994](http://127.0.0.1:3000/?seed=1994) without debug jumps. Track how often players reach the first fuse, the time between pickup and capture, and how often the crew burns the book versus escaping. If early captures dominate, try 12 seconds of hunt grace before lowering alert gain. If solo burns rarely succeed, try a seven-second burn before slowing Harlow across the entire chase.

Run `node balance-smoke.mjs` against both services with Chrome installed to check preferences, the download and Low at 50%. For a manual check select Low, set scale to 50%, enter the hall and press **B**. Compare steady frame times with the 16.67 ms budget for 60 FPS. Repeat while opening shutters. The first visit builds meshes on demand and can take longer than steady rendering. Distant rooms release geometry and individual floor materials. Shared assets, shutter models and the hall's baked light map stay resident.

## Run locally

Use Bun and Node 22 or newer. From this folder run

```sh
bun install --frozen-lockfile
bun run dev --hostname 127.0.0.1
```

For both solo and co-op, start `bun run server` in a second terminal. The server listens on port 2567 on all interfaces by default. Use the loopback instructions in [DEPLOY.md](DEPLOY.md) to keep it local. The client defaults to its own hostname on port 2567.

Open http://localhost:3000 in a WebGL2 browser. Next hot reloads the shell. After changes in game/ run `bun run game` and refresh. For production run `bun run build` followed by `bun run start`. The game bundle is generated locally. All seven CC0 assets are included. See [CREDITS.md](CREDITS.md) for authors, licenses, filenames and direct download links.

- Click the canvas for mouse look. Move with WASD, toggle the light with F, release the cursor with Esc. P toggles FPS. C toggles crouch, N makes a clank, G shows patrol debug and R restarts the shift. Esc releases the cursor while the clock continues.
- Press H to stop or resume ghosts as host, or release the mouse with Esc and use the Stop ghosts button. The clock continues.
- Select an inventory slot with 1 or 2. Face an object and press E to interact. Look away and press E to drop. Hold E at the fuse panel for 3 seconds. Hold X to replace a battery.
- Hold Shift to sprint. E operates a nearby shutter or picks up and drops the reusable tin can near spawn. Aim and left-click to throw. G displays ghost targets, hearing and recent noise rings.
- On touch screens use the left stick and drag the scene to look. Tap the flashlight at bottom right. Landscape gives the widest view.
- Rendering targets 60 FPS and pauses when the document is hidden. P reports rendered frames, excluding skipped browser callbacks.
- Medium is the default at 75% of CSS pixel dimensions. The scale slider changes both dimensions. Try Low at 50% first on a weak GPU.

## Source map

- server/ runs room membership, movement authority, targeting, round outcomes and delta state updates.
- game/network.js handles prediction, replay, presentation snapshots and reconnects. game/crew.js draws teammates.
- app/ holds the Next.js layout, controls and CSS.
- game/sim/ holds the standalone clock, perception, decision making, shared obstacle data and tests.
- game/shift.js connects input, audio, the debug map and both animated ghost models to the simulation.
- game/main.js sets up the render loop, fog, flashlight and quality settings.
- game/sim/chunks.mjs and game/sim/world.mjs define the seed layout, portals and door rules. game/mill.js builds and hides the wings.
- game/hall.js builds geometry, static collision rectangles, lighting and the reflection probe. One world unit represents one meter.
- game/textures.js loads local PBR textures and the HDRI, then generates window artwork, projected window lighting and the flashlight mask.
- game/input.js collects controls. game/sim/move.mjs provides the common movement and collision rules.
- game/babylon.js limits the engine modules included in the bundle.
- smoke.mjs exercises the running localhost page and room service. Run `node smoke.mjs` after a build with Chrome installed. Use `node smoke.mjs patrol` for the catch and restart check and `node --test game/sim/night.test.mjs` for the standalone simulation. Inspect test-results/ for visual regressions.

## Acceptance checks

1. Walk diagonally into pillars, the double doors and looms. Check that you slide along them. Turn around and explore the back corners.
2. Toggle the beam at a nearby wall. Check that the beam tracks the view and the emergency lamp stays visible when the flashlight is off.
3. Cycle quality several times. Low keeps vignette, fog and the roughness maps. Medium adds normal maps, the night reflection probe, rays, grain, bloom and slight chromatic aberration. High adds flashlight shadows and, on WebGL2 with multiple render targets, SSAO and SSR.
4. On a weak laptop and a phone, measure FPS while looking across the full hall and then toward a wall. Watch for dips below 60 FPS, shader compilation pauses, touch cancellation, overheating and memory growth after repeated preset changes.

The procedural floor lighting is generated at startup and is specific to this layout. It approximates reflections even when SSR is disabled. Moving windows or the shutter requires updating the projection. A future Blender bake could replace it. High is the most GPU-intensive preset. Screen-space effects can miss objects outside the viewport. Room benchmarks cover the current five-chunk layout.

## Measuring frame rate

Use B for ten seconds of frame-time, draw-call, triangle and estimated texture memory readings with the application cap removed. Browser refresh limits still apply. B stops an active sample, hides the results on the next press and starts a new run after that. P shows FPS. M shows co-op network diagnostics.

With both local services running, run `node bench.mjs` with Chrome installed. This counts actual scene renders, using an in-memory copy of the game bundle with a frame counter. It records three 750 ms samples per preset in `test-results/display.jsonl`. See [the visual pass report](VISUAL-PASS.md) for the original baseline. The test does not change the served game.
