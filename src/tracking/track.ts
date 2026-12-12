import { visibleHands, type Detection } from "../game/geometry";
import type { TrackerMessage } from "./hand.worker";

export const messages = {
  permission: ["Allow camera access", "Use your front camera to play. Video stays on this device."],
  loading: ["Loading hand tracking", "Getting the camera and hand tracker ready…"],
  retry: ["Retrying hand tracking", "Your game will wait while we reconnect."],
  waiting: ["Show your hand", "Hold an open palm in view of the camera."],
  blocked: ["Camera blocked", "Allow camera access in your browser settings, then try again."],
  unavailable: ["Camera unavailable", "Check your camera connection and close other apps using it."],
  insecure: ["Camera unavailable", "Open this game on HTTPS or localhost to enable your camera."],
  unsupported: ["Tracking unavailable", "Try a newer browser or play without a camera."],
};

export type Status = keyof typeof messages | "ready";

export function track(
  video: HTMLVideoElement,
  status: (state: Status) => void,
  update: (result: Detection | null) => void,
) {
  let stopped = false;
  let stream: MediaStream | undefined;
  let stopWorker: (() => void) | undefined;
  let retryTimer: number;
  let playbackTimer: number;
  let failures = 0;

  function disconnect() {
    stopped = true;
    clearTimeout(playbackTimer);
    clearTimeout(retryTimer);
    stopWorker?.();
    stream?.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    update(null);
  }

  function startWorker() {
    let worker: Worker | undefined;
    let frameId: number;
    let watchdog: number;
    let stallTimer: number;
    let closed = false;
    let lastTime = -1;
    let lastFrame = -Infinity;
    let lastSeen = -Infinity;

    stopWorker = () => {
      closed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(stallTimer);
      clearTimeout(watchdog);
      worker?.terminate();
    };

    function retry() {
      if (closed) return;
      stopWorker?.();
      update(null);
      status("retry");
      const delay = Math.min(8000, 750 * 2 ** failures++);
      retryTimer = window.setTimeout(startWorker, delay);
    }

    // Request another frame only after the previous prediction, so a slow
    // phone never accumulates a queue of old camera frames.
    async function sendFrame(now: number) {
      if (closed) return;
      if (document.hidden || video.readyState < 2 || video.currentTime === lastTime || now - lastFrame < 33) {
        frameId = requestAnimationFrame(sendFrame);
        return;
      }
      lastFrame = now;
      lastTime = video.currentTime;
      try {
        const frame = await createImageBitmap(video);
        if (closed) frame.close();
        else worker!.postMessage(frame, [frame]);
      } catch {
        retry();
      }
    }

    try {
      worker = new Worker(new URL("./hand.worker.ts", import.meta.url), { type: "module" });
      worker.onerror = retry;
      worker.onmessageerror = retry;
      // Give slow networks more time on subsequent attempts.
      watchdog = window.setTimeout(retry, Math.min(120000, 30000 * (failures + 1)));
      worker.onmessage = ({ data }: MessageEvent<TrackerMessage>) => {
        if (closed) return;
        if (data === "error") return retry();
        clearTimeout(watchdog);
        clearTimeout(stallTimer);
        if (data !== "loaded") {
          stallTimer = window.setTimeout(() => {
            update(null);
            status("loading");
          }, 1200);
          failures = 0;
          update(data);
          const now = performance.now();
          const field = { width: video.clientWidth, height: video.clientHeight };
          if (visibleHands(data, field).length) lastSeen = now;
          status(now - lastSeen < 1500 ? "ready" : "waiting");
        }
        watchdog = window.setTimeout(retry, 4000);
        frameId = requestAnimationFrame(sendFrame);
      };
    } catch {
      retry();
    }
  }

  async function openCamera() {
    if (!window.isSecureContext) return status("insecure");
    if (
      !navigator.mediaDevices?.getUserMedia ||
      !window.Worker ||
      !window.createImageBitmap ||
      !window.OffscreenCanvas
    ) {
      return status("unsupported");
    }
    status("permission");
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.getVideoTracks()[0].onended = () => {
        if (stopped) return;
        disconnect();
        status("unavailable");
      };
      status("loading");
      video.srcObject = stream;
      // A stalled play() must not leave setup waiting indefinitely.
      playbackTimer = window.setTimeout(() => {
        disconnect();
        status("unavailable");
      }, 12000);
      await video.play();
      clearTimeout(playbackTimer);
      if (!stopped) startWorker();
    } catch (error) {
      if (stopped) return;
      disconnect();
      status(error instanceof DOMException && error.name === "NotAllowedError" ? "blocked" : "unavailable");
    }
  }
  void openCamera();
  return disconnect;
}
