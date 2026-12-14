# Local network and deployment guide

No cloud service is required for local play. Publishing requires an explicit decision from the project owner. The server keeps live rooms in memory. For this build use one server replica and expect active shifts to end on redeploy.

## Localhost

Use Node 22 or newer and Bun. In the repository root run `bun install --frozen-lockfile`. Start `bun run dev --hostname 127.0.0.1` in one terminal. Start the following in a second PowerShell terminal.

```powershell
$env:GAME_HOST='127.0.0.1'
bun run server
```

Open [the client](http://localhost:3000) in two tabs. Check [the room service](http://127.0.0.1:2567/health) for `ok`. If the services are already running, use those URLs directly.

## A second device on trusted Wi-Fi

Use the following alternate ports to avoid disturbing the loopback servers. Run `ipconfig` on the host and find the active Wi-Fi or Ethernet adapter's IPv4 address. Replace the example IP below in both terminals. The browser bundle receives the server address at build time.

In a new PowerShell terminal at the repository root run

```powershell
$env:GAME_HOST='192.168.1.42'
$env:PORT='2568'
bun run server
```

In another new PowerShell terminal at the repository root run

```powershell
$env:NEXT_PUBLIC_GAME_URL='ws://192.168.1.42:2568'
bun run build
bun run start --hostname 192.168.1.42 --port 3001
```

Open `http://192.168.1.42:3001` on both devices, using your actual address. Verify `http://192.168.1.42:2568/health` on the second device if joining fails. Both devices need to reach the same host. Guest Wi-Fi can isolate clients. Limit any firewall allowance to the private network and these two ports. No router port forwarding is needed. Stop both temporary servers with Ctrl+C and close those terminals. Rebuild with the normal environment before reusing that production bundle.

## Railway game service

1. Once approved, push the tested commits to the intended GitHub branch. In Railway create a project and an empty service, then configure its source as the repository and branch. Keep the build context at the repository root.
2. Before deploying, set `RAILWAY_DOCKERFILE_PATH=Dockerfile.railway` in service variables. Leave the build and start command overrides empty. The Dockerfile installs the server-only lock with Node 22 and starts `node server/index.mjs`. It excludes Babylon.js and the client assets. [Railway custom Dockerfile paths](https://docs.railway.com/guides/dockerfiles)
3. Set the healthcheck path to `/health`, replicas to one, and use a region near both players. Leave `PORT` to Railway. The container binds to `0.0.0.0` and reads the injected port. [Railway healthchecks](https://docs.railway.com/guides/healthchecks)
4. Deploy the service. In Settings → Networking → Public Networking choose Generate Domain. Use the detected service port. Check that `https://YOUR-DOMAIN/health` returns `ok`. The same domain serves matchmaking and WebSocket connections. [Railway public networking](https://docs.railway.com/guides/public-networking)

## Vercel browser client

1. After approval, import the same repository and branch as a Next.js project. Keep the root directory at the repository root. Choose Node 22.x and the Next.js preset.
2. Set the install command to `bun install --frozen-lockfile`, build command to `bun run build`, and leave the output directory on the framework default. The build creates `public/hall.js` before Next builds the pages. [Vercel build settings](https://vercel.com/docs/deployments/configure-a-build)
3. Before building, set `NEXT_PUBLIC_GAME_URL=wss://YOUR-DOMAIN` in the desired Production and Preview environments. Use the Railway hostname without a path or trailing slash. This address is public. Keep credentials out of it. Redeploy the client when changing the URL. [Vercel environment variables](https://vercel.com/docs/environment-variables)
4. Deploy. Open the HTTPS URL in two independent tabs and repeat the room, noise, catch and reconnect tests. Verify the browser network panel shows a successful secure WebSocket connection to Railway. If preview and production must be isolated, use separate game servers and environment values.

The Dockerfile was prepared for Railway. The Docker daemon was unavailable locally. The production dependency lock, HTTP health endpoint and room creation were checked in an isolated Node environment.
