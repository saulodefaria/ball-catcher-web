import { HandLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_module_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url";
import modelAssetPath from "./hand_landmarker.task?url";
import type { Detection } from "../game/geometry";

export type TrackerMessage = "loaded" | "error" | Detection;

async function load() {
  // Begin streaming the weights while MediaPipe loads and compiles WASM.
  const model = await fetch(modelAssetPath);
  if (!model.ok || !model.body) throw new Error(`Hand model returned HTTP ${model.status}`);
  const tracker = await HandLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    { baseOptions: { modelAssetBuffer: model.body.getReader() }, runningMode: "VIDEO", numHands: 2 },
  );

  self.onmessage = ({ data: frame }: MessageEvent<ImageBitmap>) => {
    try {
      const { landmarks } = tracker.detectForVideo(frame, performance.now());
      const hands = landmarks.map((points) => {
        const xs = points.map((point) => point.x);
        const ys = points.map((point) => point.y);
        const x = Math.min(...xs);
        const y = Math.min(...ys);
        return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
      });
      self.postMessage({
        source: { width: frame.width, height: frame.height },
        hands,
      } satisfies Detection);
    } finally {
      frame.close();
    }
  };
  self.postMessage("loaded");
}

load().catch((error) => {
  console.warn("Could not load the hand tracker", error);
  self.postMessage("error");
});
