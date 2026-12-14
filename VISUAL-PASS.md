# Weaving Hall · Milestone 1 visual pass

## Comparison with the written brief

| Area | Starting scene | Revised scene |
| --- | --- | --- |
| Sightline | A near pillar and loom cut across the window row. The camera looked toward the floor. | The eye is 1.64 m high. The left supports now sit between bays, with a clear path to the doors. |
| Windows | A repeated frosted pattern and jagged dark shapes hid the exterior. | Six sections share a continuous forest silhouette. Each samples a different set of fractures and missing glass shapes. |
| Floor | Hard-edged grid, repeated noise, scattered cubes and paper. | The projection follows the windows. Its edges soften with distance. A tiled concrete material, roughness variation and clustered leaves break up the surface. |
| Architecture | High flat roof, thin columns, identical metal fixtures. | Lower concrete ceiling, thicker columns, crossbeams, looping cables and unlit fluorescent tubes. |
| Lighting | Strong red point and a roller shutter, with a synthetic reflection cube. | One red-orange fitting above closed steel double doors. Three haze cards diffuse the light. The floor uses the night HDRI on Medium and High. |
| Atmosphere | More even material fill, weaker vignette and long visibility. | Reduced indirect fill, denser blue-gray fog, darker corners and increased contrast. Medium and High add subtle animated grain and bloom. |

## Performance

Chrome on an RTX 3060 Ti, stationary spawn view, flashlight on, 1920 × 1080 viewport at 75% scale (1440 × 810 render buffer). Each row includes the preceding changes. Each number is the mean of three 750 ms samples after warm-up. All stages use the same 60 FPS target. The benchmark adds a render counter to the in-memory copy and applies the limiter to earlier snapshots.

| Cumulative change | Low FPS | Medium FPS | High FPS |
| --- | ---: | ---: | ---: |
| Original scene | 59.8 | 59.8 | 59.8 |
| Fog, contrast, vignette, grain and bloom | 60.2 | 59.8 | 60.2 |
| Window projection and lower fill | 60.2 | 59.8 | 59.9 |
| Concrete, rust, wet roughness and HDRI | 60.3 | 60.2 | 60.1 |
| Double doors and warmer emergency haze | 60.3 | 59.8 | 59.4 |
| Forest, cracks, ceiling, columns and leaves | 60.2 | 59.8 | 60.2 |
| Clearer window sightline and final light balance | 60.3 | 59.9 | 60.1 |
| Final build with reduced Low shader work | 59.9 | 60.2 | 59.9 |

Changes within about one FPS are indistinguishable from frame counting and scheduler noise here. A capped test cannot show the GPU time remaining below the 16.7 ms frame budget. The first uncapped runs varied substantially between trials and temporarily raised GPU load, so those numbers are excluded. The most important costs to check on slower hardware are normal map sampling, High's shadow and screen-space passes, and first-load texture decoding and shader compilation. Low skips normal sampling and the reflection probe but still loads their source files.

## Remaining differences

The forest and glass damage are flat artwork, so moving sideways gives no tree parallax. The far door seam and ceiling stains are difficult to distinguish from spawn. The damp floor uses a static window projection, including approximate reflected streaks. Only High adds screen-space reflections. The leaves are simplified folded meshes. The room has yet to be profiled on a weak laptop or physical phone.
