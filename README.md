# 西遊麻將 Pilgrim's Mahjong

A multiplayer Hong Kong–style mahjong game for Android, with a story campaign based on *Journey to the West*.

You play as Sun Wukong. You start on Flower Fruit Mountain, settle disputes with demons and gods at the mahjong table along the road west, and finish at Vulture Peak.

## Features

- **Full mahjong rules (Hong Kong style).** 144 tiles with flowers and seasons; chow, pung and kong (claimed, concealed and added); self-draw and discard wins; claim priority; replacement draws; exhaustive draws; dealer rotation and prevailing winds.
- **Faan scoring.** Covers 30+ patterns: all chows, all pungs, mixed and pure one suit, the dragon and wind hands, seven pairs, thirteen orphans, the limit hands, blossom on the kong, moon from the sea bottom, flower bonuses and more.
- **Story mode.** 12 illustrated chapters: The Stone Monkey, the Dragon King's treasure, Havoc in Heaven, the Buddha's palm, Zhu Bajie, Sha Wujing, the White Bone Demon, Red Boy, the Flaming Mountain, the Spider Cave, the Six-Eared Macaque and Vulture Peak. Each chapter has its own opponents with distinct AI personalities, its own goals (finish first, survive, win by self-draw, reach a score) and skins to unlock.
- **AI opponents.** Six personalities: balanced, greedy, flush-chaser, defensive, trickster and honor-hunter. There are four skill levels. The AI only sees what a human in its seat would see.
- **Online multiplayer.** Quick match (empty seats fill with AI after 15 s), or private rooms with a 4-letter code. The host can add or remove AI seats. There are turn timers, and if a player disconnects, an AI takes over the seat until they reconnect. Also: chat and emotes.
- **Skins.** 12 tile sets, including Imperial Jade, Peach of Immortality, Golden Cudgel, White Bone, Flaming Mountain, Dragon King's Pearl, Silken Web, Buddha's Lotus and Moonlit Pilgrim. There are 8 tables, from Flower Fruit Mountain to the Thunderclap Monastery. You unlock them through the story or buy them with 🍑 peaches earned by winning.
- **Mobile touches.** Landscape fullscreen, haptics, synthesized sound effects, a "waiting on" hint when you're one tile from winning, and an in-app rules and faan reference.

## Repository layout

```
packages/engine   Rules engine (TypeScript, no dependencies): tiles, hand analysis,
                  scoring, game state machine, AI bots, network protocol types
server            Authoritative WebSocket game server (Node + ws)
app               The game client (Preact + Vite), wrapped for Android with Capacitor
app/android       Generated Android Studio project
```

The engine is shared, so offline games and online games run exactly the same rules code.

## Building the Android app

Requirements: Node 24+, JDK 21, and the Android SDK (platform 37). Set `ANDROID_HOME`, or put `sdk.dir` in `app/android/local.properties`.

```bash
npm install
npm test                         # engine tests (includes 25 full AI-vs-AI matches)
VITE_DEFAULT_SERVER=wss://your-server.example.com npm -w app run android:apk
# → app/android/app/build/outputs/apk/debug/app-debug.apk
```

You can also open `app/android` in Android Studio after running `npm -w app run android:sync`.

Every push also builds the APK on GitHub Actions (`.github/workflows/build.yml`). Download it from the run's **Artifacts**. To bake your server address into those builds, set a repository variable `MAHJONG_SERVER_URL`.

For a release build, create a signing key and use `./gradlew assembleRelease` or `bundleRelease` (for Google Play). See Android's app signing docs.

## Running the multiplayer server

```bash
npm -w server run dev            # development, port 8080
npm -w server run build && PORT=8080 npm -w server start
```

Or with Docker, from the repo root:

```bash
docker build -f server/Dockerfile -t pilgrims-mahjong-server .
docker run -p 8080:8080 pilgrims-mahjong-server
```

`GET /health` returns status JSON. In production, put the server behind TLS (any host that supports WebSockets works: Fly.io, Render, a VPS with Caddy or nginx) and use a `wss://` address.

**Pointing the app at your server:** in the app, go to **Settings → Online server**. For example, `ws://192.168.1.20:8080` works for LAN play with the server on your computer. To change the default for everyone, build with `VITE_DEFAULT_SERVER`.

To test the server end to end:

```bash
SERVER=ws://localhost:8080 npx tsx server/scripts/smoke.ts
```

This runs two scripted clients that create a room, join it and play a match.

## Developing

```bash
npm -w app run dev               # http://localhost:5173 — use a landscape phone viewport
npm -w server run dev            # in another terminal for online play
npm run typecheck
```

`app/scripts/gen-android-assets.cjs` regenerates the launcher icon and splash screens.

## Rules notes

- Default table: 4 hands, minimum 1 faan, flowers on, 2,000 starting points.
- Payouts: 8 × (1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384) by faan, capped at the 13-faan limit. On a self-draw, every other player pays; on a discard win, the discarder pays double.
- Robbing the kong is not implemented.
