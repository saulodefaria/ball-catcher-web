import { test, expect } from "@playwright/test";

test("a failed model request retries, then waits for a hand", async ({ page }) => {
  let attempts = 0;
  await page.route("**/*.task", async (route) => {
    if (++attempts === 1) await route.abort();
    else await route.continue();
  });
  await page.goto("/");
  await page.getByRole("button", { name: /start game/i }).click();
  await expect(page.getByText("Retrying hand tracking")).toBeVisible();
  // Run the real model on Chromium's synthetic (hand-free) video stream.
  await expect(page.getByText("Show your hand")).toBeVisible({ timeout: 15000 });
  expect(attempts).toBe(2);
  await expect(page.locator("main")).toHaveAttribute("data-phase", "setup");
  await page.getByRole("button", { name: "Main menu" }).click();
  await expect.poll(() => page.workers().length).toBe(0);
});

test("slow initialization, first prediction and tracking loss gate gameplay", async ({ page }) => {
  await page.addInitScript(() => {
    // Hold worker startup and hand visibility independently of camera access.
    class Tracker extends EventTarget {
      onmessage?: (event: MessageEvent) => void;
      visible = false;
      constructor() {
        super();
        window.addEventListener("load-tracker", () => this.send("loaded"));
        window.addEventListener("toggle-hand", () => {
          this.visible = !this.visible;
        });
      }
      send(data: unknown) {
        this.onmessage?.(new MessageEvent("message", { data }));
      }
      postMessage(frame: ImageBitmap) {
        this.send({
          source: { width: frame.width, height: frame.height },
          hands: this.visible ? [{ x: 0.45, y: 0.4, width: 0.1, height: 0.2 }] : [],
        });
        frame.close();
      }
      terminate() {}
    }
    Object.defineProperty(window, "Worker", { value: Tracker });
  });
  await page.goto("/");
  await page.getByRole("button", { name: /start game/i }).click();
  const game = page.locator("main");
  await expect(page.getByText("Loading hand tracking")).toBeVisible();
  // Stay stalled past the old independent three-second countdown.
  await page.waitForTimeout(3500);
  await expect(game).toHaveAttribute("data-phase", "setup");
  await page.evaluate(() => window.dispatchEvent(new Event("load-tracker")));
  await expect(page.getByText("Show your hand")).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("toggle-hand")));
  await expect(game).toHaveAttribute("data-phase", "countdown");
  await expect(game).toHaveAttribute("data-phase", "playing");
  await page.evaluate(() => window.dispatchEvent(new Event("toggle-hand")));
  await expect(game).toHaveAttribute("data-phase", "setup");
  await expect(page.getByLabel("5 lives")).toBeVisible();
});

test("denied permission offers a camera-free game", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: /start game/i }).click();
  await expect(page.getByText("Camera blocked")).toBeVisible();
  await page.getByText("Play with mouse").click();
  await expect(page.locator("video")).toHaveCount(0);
  await expect(page.locator("main")).toHaveAttribute("data-phase", "countdown");
});
