# The Listener · Greta Voss, Floor Inspector

## Playtest

Keep both the Next.js client and the Colyseus service running, even for a solo shift. See [local setup](DEPLOY.md). Use a fresh tab or Leave before switching ghost lists. Refreshing an active shift attempts to reconnect to that same room.

1. **Listen first.** Open [Greta alone](http://localhost:3000/?ghosts=listener), click to enter and press G. Wait six real seconds for investigation grace to expire. Hear a soft double tap about every 1.9 seconds during Patrol. Her tap direction follows the camera and loudness falls with distance. She cannot hunt in the first nine seconds.
2. **Make noise.** Hold Shift and W into the central aisle for about one second. The amber sprint rings should draw her toward the last audible location. Stand still or break away to see Suspicious → Search → Cooldown. Her maximum hearing radius is 22 m. A player making repeated noise within 4.5 m can trigger Hunt, with a tap about every 0.4 seconds. Hold Shift to outrun her. A full stamina bar gives roughly four seconds. After exhaustion, recover to 25% before sprinting again.
3. **Hide.** With F off and C toggled, move past Greta. Her 28° confirmation cone has zero reach against a crouching player in darkness. A crouch step has a 0.22 m sound radius. Stop making louder sounds and leave her last search area. Standing in front of a patrolling Greta without making a sound should not start an investigation. Her 2.1 m sight can confirm someone she has already heard.
4. **Divert her.** Tap E within 1.85 m of the can near spawn. E again drops it. Wait out grace, press N and watch the map for your crew number. Aim down an empty aisle away from your escape route and left-click. When the can lands its yellow marker emits an amber ring and her target becomes decoy. Crouch away before making another noise. You can recover the can. Obstacles can shorten a throw. Touch players can hold Sprint and use the pickup and throw buttons.
5. **Compare ghosts.** Open [both ghosts](http://localhost:3000) and press G. Walter is red, Greta green, the local player cyan, teammates blue and the can yellow. Dotted lines show patrol anchors. Greta's outer ring shows maximum hearing range. The 22 m circle can extend beyond the panel. Amber rings represent the original noise radius before attenuation. Look for an alert or target change as the rings expand. Walter still requires sight. To isolate him, open [Walter alone](http://localhost:3000/?ghosts=punch-in).
6. **Two clients.** Open two windows, create a co-op room, join by code and start. Both players should turn off their torches, crouch and move out of Walter's route. After six seconds, only one player should press N near Greta. Check that her target on both maps is that crew member. Repeat with the other player sprinting. When sounds coincide, she chooses the nearest audible event. Try throwing the can from the second window and watch for the same landing point. M shows network diagnostics, P shows FPS, and R lets the host restart.

## Tuning and boundaries

The server owns stamina, accepted travel, footfalls, item ownership, flight, impacts, taps, proximity tests and capture. Clients predict movement and interpolate server poses. One reusable can is shared by the crew. The server drops it on disconnect or capture. The original caught rule still applies. A captured player sits out until the round resets.

Edit [the ghost list and Listener config](game/sim/listener.mjs) for movement, timing, hearing and weakness values. The default room contains punch-in and listener. Set the server environment variable GHOSTS to a comma-separated subset before startup to restrict all rooms. Solo selection can narrow that list. The [shared state machine](game/sim/brain.mjs) uses hearing memory to follow reported locations. A silent player's live position is only used for sight confirmation and proximity checks. The current map has one hall. Greta varies her approach to anchors across its aisles and behind the records partition. Cross-room routes require additional room geometry.

[Noise radii](game/sim/noise.mjs) are in metres. A blocked path reduces effective hearing range to 62% once, irrespective of the number of obstacles. Door open and close entries are ready for future integration. No doors were made interactive.

| Action | Radius |
| --- | ---: |
| Crouch step | 0.22 |
| Walk | 5 |
| Pickup / drop | 8 / 10 |
| Door open / close | 18 |
| Sprint | 19 |
| N clank | 22 |
| Can impact | 24 |

Greta walks at 0.78 m/s, investigates at 1.8 and hunts at 3.9. Players sprint at 5.65. Searches end after a timeout. An invalid or unreachable goal releases the investigation. Moving ghosts reserve 0.75 m of separation and sidestep around each other. An occupied clock spawn waits until the spot clears.

## Checks

- Run `bun run test` for simulation tests and a live Colyseus test with two clients.
- With both services running and Chrome installed, run `node listener-smoke.mjs`, `node coop-smoke.mjs`, `node smoke.mjs patrol` and `node smoke.mjs`. Outputs are under test-results/.
- To compare frame rates and game socket bytes, run `node bench.mjs` once with BENCH_GHOSTS set to punch-in and once set to punch-in,listener. B is the separate interactive uncapped benchmark. The automated tests keep the normal 60 FPS limiter.

### Local benchmark

Chrome on an RTX 3060 Ti, 75% render scale. Solo used a stationary player at 1920 × 1080 with three 750 ms samples per preset. Values slightly above 60 reflect short sampling windows. Co-op used two 1050 × 660 windows on the same machine with both ghosts.

| Preset | Solo Walter FPS | Solo both FPS | Solo inbound B/s, Walter → both | Co-op mean FPS | Co-op minimum FPS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 60.2 | 60.2 | 264 → 620 | 60 | 60 |
| Medium | 60.3 | 60.4 | 265 → 622 | 60 | 60 |
| High | 60.3 | 60.2 | 265 → 631 | 58.1 | 52 |

Greta added about 360 B/s of inbound game WebSocket payload per stationary client. Mean outbound payload rose from 77 to 84 B/s. These measurements exclude transport overhead. Movement, extra sounds and can flight increase traffic. The cap limits how much GPU cost this comparison reveals. High recovered to 60 after the dip. Medium is the safer choice for two windows. Phones, weak GPUs and real wide-area connections remain untested.

## Remaining risks

- The hall test uses static colliders. More complex layouts need longer navigation soak tests and dynamic path invalidation.
- The simplified sound model uses distance and a single obstruction penalty. It does not simulate echoes or audio diffraction. Tap timing is quantized to 50 ms ticks and arrival jitter can affect playback.
- Sprint and throw decisions are authoritative. High latency may delay the pickup indicator or impact. The optional application-level loss test can drop a one-shot action, which then needs another press.
- The can follows a ballistic arc with conservative horizontal collision checks. It stops at cover instead of bouncing. The server sends updated coordinates during flight. Further tuning should start with hiding and distraction playtests on real phones and slower networks.
