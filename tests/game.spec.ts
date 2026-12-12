import { test, expect } from "@playwright/test";

test("title and controls fit small portrait, landscape and desktop screens", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [768, 1024],
    [1280, 720],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { name: "Ball Catcher" })).toBeInViewport({ ratio: 1 });
    for (const button of await page.getByRole("button").all()) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  }
});

test("pointer mode survives rotation, pause, game over and replay without camera access", async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Keep all spawns in the left lane, away from the stationary glove.
    Math.random = () => 0.05;
  });
  await page.goto("/");
  const game = page.locator("main");
  await page.getByRole("button", { name: "Extreme" }).click();
  await page.getByText("Play with mouse").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Pause game" }).click();
  await expect(game).toHaveAttribute("data-phase", "paused");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByRole("button", { name: /resume/i }).click();
  await expect(game).toHaveAttribute("data-phase", "playing");
  await expect(game).toHaveAttribute("data-phase", "over", { timeout: 8000 });
  await page.getByRole("button", { name: /play again/i }).click();
  await expect(page.getByLabel("5 lives")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText("Main menu").click();
  await expect(page.getByRole("button", { name: "Extreme" })).toHaveAttribute("aria-pressed", "true");
  expect(page.workers()).toHaveLength(0);
});

test.describe("touch input", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("a tap moves the glove into the ball's path and saves the best score", async ({ page }) => {
    await page.addInitScript(() => {
      Math.random = () => 0.15;
    });
    await page.goto("/");
    await page.getByText("Play with touch").tap();
    await page.touchscreen.tap(80, 170);
    await expect(page.getByLabel("Score 1", { exact: true })).toBeVisible({ timeout: 8000 });
    await page.getByRole("button", { name: "Pause game" }).tap();
    await page.getByText("Main menu").tap();
    await page.reload();
    await expect(page.locator(".best b")).toHaveText("0001");
  });
});
