# Two-player shift

## Run a local session

See [DEPLOY.md](DEPLOY.md) to start the two local services, use a second device or configure Railway and Vercel.

1. Open [localhost:3000](http://localhost:3000) in two tabs. Two windows side by side make movement easier to compare because hidden tabs pause rendering. The server clock keeps running.
2. Choose **Co-op · 2 players** in both tabs. Select **Create room** in the first, then type its six-character code in the second and select **Join**. The code is private to the room, not an account credential.
3. Once both players are listed, the host selects **Start shift**. Click the hall for mouse look. Use WASD, C for crouch, F for flashlight and N to make a clank. Listen from the other player's position. Walter still ignores sound.
4. Use G to see Walter's route and state. He chooses the closest visible crew member. The cone shows the viewing client's light and stance thresholds. The LOS flag is true when he sees any player.
5. Leave one player in view, then hide the other behind the window-side trolley. The caught player sits out. The survivor continues. When all connected players are out, the server restarts after five seconds. The host may reset the whole shift with R after the first second. A caught host can use the restart button. A guest cannot reset the room.
6. Reload the guest tab during play. The server reserves a dropped seat for 20 seconds, excludes the disconnected player from targeting and transfers host controls to a connected player. The client attempts to reconnect automatically. A reload in the same tab can reuse the stored token. Leave intentionally releases the seat. A running room is locked to new joins. Start a new room to replace an expired seat.
7. On touch screens use the stick, drag to look, and tap Crouch or the lamp. The desktop N noise test needs a keyboard.

## Controls and tuning

- In game/sim/punch-in.mjs, graceSeconds defaults to nine real seconds. Walter can see and investigate during grace but cannot enter Hunt. Clock appointments and hourly resets queue during Suspicious, Search, Hunt and Cooldown. A deferred appearance gets a fresh warning once Walter resumes his route.
- In server/room.mjs, defaults define capacity, minimum crew, reconnect window, teamWipeOnCatch and restartSeconds. Set teamWipeOnCatch to true to end the round on the first catch. The room model has four slots. Only two-player play is tested.
- M opens network diagnostics. Press Esc to release the pointer and drag the sliders. Latency is one-way delay for commands and presentation. The ping includes the modeled return delay. Loss discards input samples and decoded presentation snapshots. Reliable WebSocket patches are still decoded in order. This models missing updates at the application level. It does not emulate TCP congestion. The meter counts incoming and outgoing WebSocket payload bytes without framing. Tick rate is an observed average. The correction count tracks position errors over 1.5 cm.
- B removes the game's frame limiter for up to ten seconds at the current quality and scale. It can increase GPU usage. B again stops early and hiding the tab restores the limiter. Each row reports a recent frame interval average, draw calls, active triangles and a texture memory estimate. Change preset or scale to collect another row. The estimate excludes driver overhead and exact multisample storage. Frame time includes browser scheduling and is not a GPU timestamp.

## Authority and timing

The server owns a 20 Hz fixed loop. Inputs contain a round, sequence, direction, yaw, pitch, crouch, flashlight and optional noise impulse. The server checks finite values and ranges and consumes at most one bounded movement step per player per tick. It computes collision, sight, target, capture, clock and round outcomes. Compact Colyseus schema patches carry the changed state, including the last processed sequence. The client replays remaining movement against the authoritative position and blends visible corrections. Remote poses and Walter use a 100 ms snapshot buffer. game/sim contains shared plain JavaScript, with no renderer imports.

## Verification and limits

Run `bun run test` for the simulation and real Colyseus client integration tests. With both local services running and Chrome installed, run `node coop-smoke.mjs` for the browser test. Use `bun run build`, `node smoke.mjs`, `node smoke.mjs patrol` and `node bench.mjs` for the solo regression tests. Screenshots and benchmark outputs go under test-results/.

In the final two-client Chrome run on an RTX 3060 Ti, each client had a 1050 × 660 viewport at 75% scale. Four one-second HUD samples per client gave the following results with normal frame limiting.

| Preset | Host FPS | Guest FPS | Combined mean |
| --- | --- | --- | ---: |
| Low | 60, 60, 60, 60 | 60, 60, 60, 60 | 60 |
| Medium | 60, 60, 60, 60 | 60, 60, 60, 60 | 60 |
| High | 60, 57, 60, 60 | 60, 59, 58, 60 | 59.25 |

An earlier High sample dipped to 52 FPS. The final build reduces High's SSAO samples and SSR steps and uses medium shadow filtering. In a separate 1920 × 1080 solo run at 75%, the three preset means were 60.2, 60.2 and 59.8 FPS. Capped measurements cannot establish GPU headroom. No physical phone, weak laptop, live cloud server or real WAN was tested.

- **Cheating and abuse.** Room codes and input validation are a prototype baseline. Add identity, request quotas, server-side visibility filtering and a disconnect policy before public release. Players can currently evade detection by disconnecting temporarily. The debug feed exposes Walter's state.
- **Latency.** Test jitter, packet stalls and mobile backgrounding on real networks. Large corrections can be visible. Consider adaptive interpolation and stricter queue expiry after collecting traces.
- **Scale.** Rooms live in one process and vanish on restart. Load-test simultaneous shifts before adding replicas, shared presence or routing. The current renderer uses simplified crew silhouettes and cosmetic beams.
