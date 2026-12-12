export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
export type Rect = Point & Size;
export type Detection = { source: Size; hands: Rect[] };

// Landmarks are normalized in the unmirrored video. Match the centered
// object-fit: cover crop, then reflect across the playfield's vertical axis.
export function projectHand(hand: Rect, source: Size, field: Size): Rect {
  const scale = Math.max(field.width / source.width, field.height / source.height);
  const width = source.width * scale;
  const height = source.height * scale;
  return {
    x: field.width / 2 + (0.5 - hand.x - hand.width) * width,
    y: field.height / 2 + (hand.y - 0.5) * height,
    width: hand.width * width,
    height: hand.height * height,
  };
}

export function visibleHands({ hands, source }: Detection, field: Size) {
  return hands
    .map((hand) => projectHand(hand, source, field))
    .filter(
      (hand) =>
        hand.x < field.width && hand.x + hand.width > 0 && hand.y < field.height && hand.y + hand.height > 0,
    );
}

export function touches(hand: Rect, center: Point, radius: number) {
  const dx = Math.max(hand.x - center.x, 0, center.x - hand.x - hand.width);
  const dy = Math.max(hand.y - center.y, 0, center.y - hand.y - hand.height);
  return dx * dx + dy * dy <= radius * radius;
}
