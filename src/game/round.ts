import { touches, type Rect, type Size } from "./geometry";

export const levels = {
  Easy: { every: 1000, duration: 5300, heart: 5000 },
  Medium: { every: 500, duration: 3600, heart: 5000 },
  Hard: { every: 300, duration: 2700, heart: 10000 },
  Extreme: { every: 200, duration: 1900, heart: 10000 },
};
export type Level = keyof typeof levels;
export type Mode = "camera" | "pointer";
export const maxLives = 5;
export const balls = ["aqua", "gold", "pink", "lime", "purple"] as const;
type Item = (typeof balls)[number] | "heart";

// Store progress through the fall instead of absolute pixels. A resize
// should neither teleport an item offscreen nor change its time to land.
type Drop = { lane: number; progress: number; item: Item };
export type Round = {
  lives: number;
  score: number;
  drops: Drop[];
  nextBall: number;
  nextHeart: number;
};

export function newRound(level: Level): Round {
  return { lives: maxLives, score: 0, drops: [], nextBall: 0, nextHeart: levels[level].heart };
}

export function radius(field: Size) {
  return Math.min(35, Math.max(17, Math.min(field.width, field.height) * 0.037));
}

export function position(drop: Drop, field: Size) {
  const r = radius(field);
  const padding = r + field.width * 0.035;
  return {
    x: padding + drop.lane * (field.width - padding * 2),
    y: drop.progress * (field.height + 2 * r) - r,
  };
}

export function advance(
  round: Round,
  level: Level,
  ms: number,
  field: Size,
  hands: Rect[],
  effect: (x: number, y: number, event: "catch" | "heart" | "miss") => void,
) {
  const rules = levels[level];
  round.nextBall -= ms;
  round.nextHeart -= ms;
  if (round.nextBall <= 0) {
    const item = balls[Math.floor(Math.random() * balls.length)];
    round.drops.push({ lane: Math.random(), progress: 0, item });
    round.nextBall += rules.every;
  }
  if (round.nextHeart <= 0) {
    round.drops.push({ lane: Math.random(), progress: 0, item: "heart" });
    round.nextHeart += rules.heart;
  }

  round.drops = round.drops.filter((drop) => {
    if (!round.lives) return false;
    const heart = drop.item === "heart";
    drop.progress += (ms / rules.duration) * (heart ? 0.7 : 1);
    const center = position(drop, field);
    if (hands.some((hand) => touches(hand, center, radius(field)))) {
      if (heart) round.lives = Math.min(maxLives, round.lives + 1);
      else round.score++;
      effect(center.x, center.y, heart ? "heart" : "catch");
      return false;
    }
    if (drop.progress < 1) return true;
    if (!heart) {
      round.lives--;
      effect(center.x, field.height, "miss");
    }
    return false;
  });
}
