# The Hollow Shift

A first-person horror game for one to four players. Your shift starts outside Greywater Mill. Restore power, find the office key and recover the ledger before dawn. What you do with it determines the ending.

Greta follows light and noise. Throw a tin to draw her away. If she catches you, search the locked room for a lockpick and time your attempts at the door.

## Run locally

Install Bun and Node.js 22 or newer. From the repository root, install dependencies and start the room server in PowerShell.

```powershell
bun install --frozen-lockfile
$env:GAME_HOST='127.0.0.1'
bun run server
```

In a second terminal, start the browser client.

```sh
bun run dev --hostname 127.0.0.1
```

Open [the game](http://127.0.0.1:3000) in a WebGL2 browser. Solo and multiplayer both need the room server on port 2567. After editing files in `game/`, run `bun run game` and refresh the browser. Next.js reloads changes in `app/`.

For production, run `bun run build` followed by `bun run start`. See the [deployment guide](DEPLOY.md) for LAN and hosted configurations.

## Play with friends

Select **Multiplayer → Create room** and share the six-character room code. Friends open the same game link and enter the code under **Multiplayer**. The host starts the shift when everyone has joined.

For a temporary public link, start both services above using the production build. Leave `NEXT_PUBLIC_GAME_URL` unset when building. Run these commands in separate terminals with ngrok configured.

```sh
node server/share.mjs
ngrok http http://127.0.0.1:3067 --inspect=false
```

The gateway routes the game page, matchmaking and WebSocket connections through one HTTPS address. Share the ngrok address with your group and stop ngrok when you finish. Anyone with the link can access the game while the tunnel runs.

## Controls

| Action | Input |
| --- | --- |
| Move and look | WASD and mouse |
| Sprint or crouch | Hold Shift or tap C |
| Search, pick up or operate a door | E |
| Repair or operate equipment | Hold E |
| Select an item or drop it | 1 or 2, then Delete to drop |
| Throw a tin | Left click |
| Flashlight or battery change | F or hold X |
| Journal | Tab |
| Settings or release cursor | O or Esc |
| Mute or restore audio | Shift + M |

## Development

- `app/` contains the Next.js shell, menus and styles.
- `game/` contains the Babylon.js renderer, input, network client and sound mix. Shared movement, AI and world rules live in `game/sim/`.
- `server/` runs the authoritative Colyseus simulation. Rooms live in memory and end when the server stops.
- `bun run game` generates the browser bundle and audio index. Keep the sound sprite and cue table together. See [asset credits](CREDITS.md) and the [audio inventory](public/audio/MANIFEST.md).
- `bun run test` runs simulation and room tests. The smoke scripts and benchmark use Chrome and the running services. Local captures go in `test-results/`.
