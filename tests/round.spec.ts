import { test, expect } from "@playwright/test";
import { projectHand, visibleHands } from "../src/game/geometry";
import { advance, newRound, position, radius } from "../src/game/round";

const field = { width: 360, height: 640 };
const source = { width: 640, height: 480 };

test("portrait video crops the sides and mirrors the visible area", () => {
  const hand = { x: 0.5, y: 0.25, width: 0.125, height: 0.5 };
  const rect = projectHand(hand, source, field);
  expect(rect.x).toBeCloseTo(180 - (80 * 640) / 480);
  expect(rect.x + rect.width).toBeCloseTo(180);
  expect(rect.y).toBeCloseTo(160);
  expect(rect.height).toBeCloseTo(320);
  expect(visibleHands({ source, hands: [{ ...hand, x: 0 }] }, field)).toHaveLength(0);
});

test("wide screens crop vertically and use the same mirror transform", () => {
  const rect = projectHand({ x: 0.1, y: 0.25, width: 0.2, height: 0.25 }, source, {
    width: 1280,
    height: 720,
  });
  expect(rect.x).toBeCloseTo(896);
  expect(rect.y).toBeCloseTo(120);
  expect(rect.width).toBeCloseTo(256);
  expect(rect.height).toBeCloseTo(240);
});

test("rotation keeps all lanes reachable and preserves fall progress", () => {
  for (const size of [field, { width: 844, height: 390 }, { width: 1920, height: 1080 }]) {
    for (const lane of [0, 0.1, 0.5, 0.9, 1]) {
      const { x, y } = position({ lane, progress: 0.5, item: "pink" }, size);
      expect(x).toBeGreaterThanOrEqual(radius(size));
      expect(x).toBeLessThanOrEqual(size.width - radius(size));
      expect(y).toBeCloseTo(size.height / 2);
    }
  }
});

test("two hands catch one ball only once and hearts cap at five lives", () => {
  const round = newRound("Easy");
  round.nextBall = 100;
  round.drops = [
    { lane: 0.5, progress: 0.5, item: "aqua" },
    { lane: 0.5, progress: 0.5, item: "heart" },
  ];
  const palm = { x: 140, y: 280, width: 80, height: 80 };
  advance(round, "Easy", 16, field, [palm, palm], () => {});
  expect(round.score).toBe(1);
  expect(round.lives).toBe(5);
  expect(round.drops).toHaveLength(0);
});

test("each miss costs one life and the last miss ends play immediately", () => {
  const round = newRound("Medium");
  round.lives = 2;
  round.drops = [
    { lane: 0, progress: 0.999, item: "gold" },
    { lane: 1, progress: 0.999, item: "pink" },
    { lane: 0.5, progress: 0.5, item: "heart" },
  ];
  advance(round, "Medium", 16, field, [{ x: 100, y: 240, width: 160, height: 200 }], () => {});
  expect(round.lives).toBe(0);
});
