# Walter Pruett · The Punch-In

## Playtest

Run `bun run dev` and open http://localhost:3000. Click to start, or move on touch. The clock starts at 10 PM. Esc releases the cursor without pausing. R resets the player, torch, crouch, clock and AI. G toggles the overhead map. Blue is the player, orange is Walter and the dotted route is his patrol. The shaded cone is clipped by the room and cover. Check LOS for the exact player sight test.

1. **Catch and restart.** Stay still with the torch on. A mechanical double strike sounds about 3.75 seconds after entry. Walter appears at 5 seconds. Watch Suspicious, Search and Hunt. The current build also protects the first nine seconds from Hunt. After the screen fades, press R or click Restart shift.
2. **Darkness and quiet.** Restart and immediately press F. Range drops from 16 m to 7.68 m. Watch him patrol until he gets closer. C toggles crouch, silences footsteps and multiplies the current detection range by 0.72. Neither option grants invisibility.
3. **Noise.** Turn off the torch and crouch. After the first appearance, tap N repeatedly outside the cone. The map reports CLANK and Heard NO. Alert stays at zero. Compare the same run without N.
4. **Cover.** From spawn, walk forward and slightly left to the near side of the low trolley. Stand near its middle, a little to the right, and tap C before the clock punch. Keep the torch on. Stand up as Walter appears to expose yourself. The tested crouch position is x −4.08, z 8.85. Use full-height pillars or a loom to break sight at either height.
5. **Recovery.** From spawn, turn off the torch and sidestep out of the cone as suspicion starts. Stay out of view. He inspects the last visible position and nearby points, cools down and resumes the route. More alert means shorter confirmation time and larger, longer searches.
6. **Clock.** At 01, 21 and 41 minutes past each hour he starts a route leg from a scheduled point. The bell at the hour clears alert and returns him to Idle. One game hour lasts five minutes by default. For a 90-second hour use http://localhost:3000/?clock=40 and stay behind the door assembly at the back of the hall. The query accepts 1–40 game seconds per real second. Change the default and appointments in game/sim/punch-in.mjs.

## Simulation contract

`createNight(map, configs, clock)` creates independent actor state and one navigation graph. Call `step({player, sounds, ledger, signals})` at 20 Hz. Positions use x and z in metres, yaw uses radians. A player provides x, z, light and crouched. Sounds are one-tick events with kind, x and z. Optional signal values are target positions. The return value is an event list. Read state.ghosts for movement, state, active flag and alert. No DOM, Web Audio, Babylon or wall clock enters the simulation.

Each config declares vision, hearing, weakness, movement, activation, investigation and hunt conditions. Use named signals or a config module's optional decide function for special behavior. A new sensory input or world effect still needs a producer or consumer in the game. Hearing-only activation and non-hunting settings are covered by a synthetic test config. No second ghost is implemented.

## Audio

The double strike is synthesized and stereo-panned toward the next appointment. For a recorded replacement, [Time Clock Clunks](https://www.prosoundeffects.com/sound-effects/PSE_KCV2/meSOp/Time-Clock-Clunks) is a paid Amano time-clock recording. License it before use, trim one card stamp to a short mono clip and replace the punch branch of game/sound.js. The recording is optional and is not included.

## Measured performance

Chrome, RTX 3060 Ti, 1920 × 1080 viewport at 75% scale, debug hidden and 60 FPS target. The capped benchmark starts each tier with a reset at clock scale 30 and samples three 750 ms windows during a pursuit.

| Preset | Prior hall | With Walter | Difference |
| --- | ---: | ---: | ---: |
| Low | 59.9 | 60.2 | +0.3 |
| Medium | 60.2 | 60.2 | 0.0 |
| High | 59.9 | 59.8 | −0.1 |

Differences fall within sampling noise. This is a short RTX desktop test and does not establish GPU headroom or weak-device FPS. The debug overlay does extra sight tests at 10 Hz. The navigation graph assumes static rectangles. Dynamic doors would require graph invalidation. In Milestone 3, appointments and hourly resets wait for the end of the encounter. Before changing the scope, playtest the nine-second opening grace period, the close-range turning behavior and the audibility of the warning on a phone.
