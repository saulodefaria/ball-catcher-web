# Ball Catcher

[Play Ball Catcher](https://catch.saulofaria.com) in your browser. Reach for falling balls with either hand, or play with a mouse or touchscreen.

The game uses React and TypeScript with Vite. Canvas renders the arcade scene, and MediaPipe tracks your hands on your device.

![Ball Catcher title screen](docs/ball-catcher.png)

## Play

Pick a difficulty and press **Start game**. Allow camera access and hold a hand in view. The mint brackets show the catch area. The countdown starts when the tracker sees a hand. If it loses sight of both hands for 1.5 seconds, the round freezes until a hand returns.

Each ball is worth one point. A missed ball costs a life. Hearts restore one life up to five. Use the pause button or Escape to take a break. The best score and sound preference are saved in the browser.

## Run locally

Use Node.js 22.19 or later.

```sh
git clone https://github.com/saulodefaria/ball-catcher-web.git
cd ball-catcher-web
npm ci
npm run dev
```

Open the local URL printed by Vite. No API keys or environment variables are needed. Camera play requires a secure context, so use localhost on the same device or HTTPS to test from a phone. Mouse and touch mode skip the camera and model download entirely.

## How it works

- **Hand tracking** runs in a dedicated Web Worker using [MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web). Vite serves the [pinned model](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) and WebAssembly runtime from the same origin. Camera frames stay on the device. Only one frame is in flight at a time.
- **Startup and recovery** wait for camera playback, a working prediction and a visible hand. A failed or stalled worker is terminated and retried with increasing delays. Pausing, leaving the game or switching tabs releases the camera.
- **Geometry** maps normalized landmarks into the mirrored video after accounting for the centered crop. The canvas uses CSS pixels for hit testing and scales its backing buffer for high-density displays.
- **Gameplay** uses elapsed time and normalized fall progress so resizing preserves the time left to catch each ball. One animation loop handles movement, collisions and effects.

## Verify and deploy

```sh
npx playwright install chromium
npm test
npm run build
npm run preview
```

Playwright exercises the real worker with a synthetic camera and an interrupted model request. Separate tests cover delayed startup, tracking loss, permissions, mobile layout, touch input, scoring and replay. For a hardware check, start a camera round, reach toward each edge, then rotate the phone and check that the brackets still follow your hand.

The build type-checks the project and writes static assets to `dist/`. Wrangler previews the build at [localhost:8787](http://localhost:8787). `npm run deploy` publishes to Cloudflare Workers Static Assets at `catch.saulofaria.com`.

[Watch the original gameplay demo](https://www.loom.com/share/1dd3c0434f2e4cdd998974a5ced44f15?sid=6818d17d-1384-40a8-81f8-da972e41fbe1) for an earlier version of the game.
