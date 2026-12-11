# Ball Catcher

Use your webcam and your hands to catch falling balls. Choose Easy, Medium, Hard, or Extreme. Each catch earns a point, a missed ball costs a life, and catching a heart restores a life up to a maximum of five. [Watch the gameplay demo](https://www.loom.com/share/1dd3c0434f2e4cdd998974a5ced44f15?sid=6818d17d-1384-40a8-81f8-da972e41fbe1).

## Local development

Install Node.js 22.19 or later, then run `npm ci`. Create `.env.local` in the project root with your Roboflow **publishable** browser key for the `distress-detection-a0xh3` model, version 3.

```dotenv
VITE_INFERENCEJS_API_KEY=your_publishable_key
VITE_DEBUG=false
```

Set `VITE_DEBUG=true` to display hand detection boxes. Vite embeds these variables in the browser bundle at build time. If migrating an existing environment, rename `NEXT_PUBLIC_INFERENCEJS_API_KEY` and `NEXT_PUBLIC_DEBUG` to the names above. The obsolete server-side `HAND_DETECTION_API_KEY` can be omitted.

Run `npm run dev` and open the local URL printed by Vite. Allow camera access and choose a difficulty. Gameplay needs a WebRTC-capable browser, a camera, and network access to load the model. React Webcam supplies frames to InferenceJS, which runs detection in the browser.

## Static build and preview

```sh
npm run typecheck
npm run build
npm run preview
```

Vite builds the React 19 and TypeScript app into `dist/`. Tailwind CSS 3 runs through PostCSS. Wrangler serves that directory locally at `http://localhost:8787`.

`npm run deploy` builds the app and deploys the Workers Static Assets to `catch.saulofaria.com` (and the `ball-catcher.<account-subdomain>.workers.dev` preview URL).
