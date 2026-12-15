# The Hollow Shift · Milestone 6

Escape empty-handed, burn the Shift Ledger or carry it through the gate before dawn. Picking up the book summons Edmund Harlow. Follow the [Milestone 6 playtest guide](MILESTONE-6.md) for the updated route, three endings, debug controls and performance measurements. The [power walkthrough](MILESTONE-5B.md) and [layout guide](MILESTONE-5A.md) describe earlier builds. Next.js serves the client. A separate Colyseus process owns the shared simulation. Read [the co-op guide](MILESTONE-3.md) for tests and [the setup guide](DEPLOY.md) for LAN, Railway and Vercel instructions.

See [Greta's playtest guide](MILESTONE-4.md) for sound ranges, decoy controls, stamina, server settings and measurements. The default shift runs both ghosts. The solo room can also run [Greta alone](http://localhost:3000/?ghosts=listener) or [Walter alone](http://localhost:3000/?ghosts=punch-in).

See [the encounter guide](MILESTONE-2.md) for the patrol schedule, cover tests, sound replacement and performance comparison.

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
- Medium is the default at 75% of CSS pixel dimensions. The scale slider changes both dimensions. Try Low at 60% first on a weak GPU.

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
