# The Hollow Shift · Milestone 1

One walkable Weaving Hall. Single-player visual prototype. No backend, accounts, objectives, enemies or battery simulation.

## Run locally

Use Bun and Node 22 or newer. From this folder run

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://localhost:3000 in a WebGL2 browser. Next hot reloads the shell. After changes in game/ run `bun run game` and refresh. For production run `bun run build` followed by `bun run start`. The game bundle is generated locally. All seven CC0 assets are included. See [CREDITS.md](CREDITS.md) for authors, licenses, filenames and direct download links.

- Click the canvas for mouse look. Move with WASD, toggle the light with F, release the cursor with Esc. P toggles FPS.
- On touch screens use the left stick and drag the scene to look. Tap the flashlight at bottom right. Landscape gives the widest view.
- Rendering targets 60 FPS and pauses when the document is hidden. P reports rendered frames, excluding skipped browser callbacks.
- Medium is the default at 75% of CSS pixel dimensions. The scale slider changes both dimensions. Try Low at 60% first on a weak GPU.

## Source map

- app/ holds the Next.js layout, controls and CSS.
- game/main.js sets up the render loop, fog, flashlight and quality settings.
- game/hall.js builds geometry, static collision rectangles, lighting and the reflection probe. One world unit represents one meter.
- game/textures.js loads local PBR textures and the HDRI, then generates window artwork, projected window lighting and the flashlight mask.
- game/input.js handles desktop and touch controls plus collision sliding.
- game/babylon.js limits the engine modules included in the bundle.
- smoke.mjs loads the production files through Playwright's local route handler. Run `node smoke.mjs` after a build with Chrome installed. Inspect test-results/ for visual regressions.

## Acceptance checks

1. Walk diagonally into pillars, the double doors and looms. Check that you slide along them. Turn around and explore the back corners.
2. Toggle the beam at a nearby wall. Check that the beam tracks the view and the emergency lamp stays visible when the flashlight is off.
3. Cycle quality several times. Low keeps vignette, fog and the roughness maps. Medium adds normal maps, the night reflection probe, rays, grain, bloom and slight chromatic aberration. High adds flashlight shadows and, on WebGL2 with multiple render targets, SSAO and SSR.
4. On a weak laptop and a phone, measure FPS while looking across the full hall and then toward a wall. Watch for dips below 60 FPS, shader compilation pauses, touch cancellation, overheating and memory growth after repeated preset changes.

The procedural floor lighting is generated at startup and is specific to this layout. It approximates reflections even when SSR is disabled. Moving windows or the shutter requires updating the projection. A future Blender bake could replace it. High is the most GPU-intensive preset. Screen-space effects can miss objects outside the viewport. The one-room test cannot predict performance for a full run.

## Measuring frame rate

After building, run `node bench.mjs` with Chrome installed. This counts actual scene renders, using an in-memory copy of the game bundle with a frame counter. It records three 750 ms samples per preset in `test-results/display.jsonl`. See [the visual pass report](VISUAL-PASS.md) for the comparison. The test does not change the served game.
