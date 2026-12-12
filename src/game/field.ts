import { visibleHands, type Detection, type Point, type Rect } from "./geometry";
import { advance, balls, newRound, position, radius, type Level, type Mode } from "./round";
import type { Sound } from "./sound";

const sprites = new Map<string, HTMLImageElement>();
for (const name of [...balls, "heart", "glove"]) {
  const image = new Image();
  image.src = "/art/" + name + ".png";
  sprites.set(name, image);
}

function drawHands(ctx: CanvasRenderingContext2D, hands: Rect[], mode: Mode) {
  for (const { x, y, width, height } of hands) {
    if (mode === "pointer") {
      ctx.drawImage(sprites.get("glove")!, x, y, width, height);
      continue;
    }
    const length = Math.min(24, width / 3, height / 3);
    ctx.beginPath();
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        const a = dx === 1 ? x : x + width;
        const b = dy === 1 ? y : y + height;
        ctx.moveTo(a + dx * length, b);
        ctx.lineTo(a, b);
        ctx.lineTo(a, b + dy * length);
      }
    }
    ctx.strokeStyle = "#161336";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = "#5fffcf";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

type Flash = Point & { age: number; event: "catch" | "heart" | "miss" };

function burst(ctx: CanvasRenderingContext2D, { x, y, age, event }: Flash) {
  const t = age / 480;
  ctx.globalAlpha = Math.min(1, (1 - t) * 3);
  ctx.fillStyle = event === "miss" ? "#ff4269" : event === "heart" ? "#ff95b6" : "#fff69a";
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    const length = Math.sqrt(t) * (i % 2 ? 47 : 64);
    ctx.fillRect(x + Math.cos(a) * length, y + Math.sin(a) * length, 7 - 5 * t, 7 - 5 * t);
  }
  if (event !== "miss") {
    ctx.font = '18px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#181139";
    const label = event === "catch" ? "+1" : "♥";
    ctx.strokeText(label, x, y - t * 42);
    ctx.fillText(label, x, y - t * 42);
  }
  ctx.globalAlpha = 1;
}

export function createField(
  canvas: HTMLCanvasElement,
  mode: Mode,
  level: Level,
  onScore: (score: number, lives: number) => void,
  sound: Sound,
) {
  const ctx = canvas.getContext("2d")!;
  const round = newRound(level);
  const size = { width: 0, height: 0 };
  const pointer = { x: 0.5, y: 0.72 };
  let detection: Detection | null = null;
  let flashes: Flash[] = [];
  let playing = false;
  let frame: number | undefined;
  let lastTime = 0;

  // Outside gameplay, redraw only on input or resize.
  function requestDraw() {
    frame ??= requestAnimationFrame(draw);
  }

  function resize() {
    size.width = canvas.clientWidth;
    size.height = canvas.clientHeight;
    const scale = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(size.width * scale);
    canvas.height = Math.round(size.height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    requestDraw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function move(event: PointerEvent) {
    const bounds = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - bounds.left) / bounds.width;
    pointer.y = (event.clientY - bounds.top) / bounds.height;
    requestDraw();
  }
  if (mode === "pointer") {
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", move);
  }

  function draw(now: number) {
    frame = undefined;
    const ms = Math.max(0, Math.min(now - lastTime, 80));
    lastTime = now;
    const { width, height } = size;
    const r = radius(size);
    const side = r * 2.6;
    const hands =
      mode === "pointer"
        ? [
            {
              x: pointer.x * width - side / 2,
              y: pointer.y * height - side / 2,
              width: side,
              height: side,
            },
          ]
        : detection
          ? visibleHands(detection, size)
          : [];

    if (playing && width && height) {
      const { score, lives } = round;
      advance(round, level, ms, size, hands, (x, y, event) => {
        flashes.push({ x, y, age: 0, event });
        sound(event);
      });
      if (score !== round.score || lives !== round.lives) onScore(round.score, round.lives);
    }

    ctx.clearRect(0, 0, width, height);
    drawHands(ctx, hands, mode);
    for (const drop of round.drops) {
      const { x, y } = position(drop, size);
      const h = drop.item === "heart" ? 0.88 * r : r;
      ctx.drawImage(sprites.get(drop.item)!, x - r, y - h, r * 2, h * 2);
    }
    flashes = flashes.filter((flash) => {
      flash.age += ms;
      if (flash.age >= 480) return false;
      burst(ctx, flash);
      return true;
    });
    if (playing && round.lives > 0) requestDraw();
  }

  return {
    setPlaying(active: boolean) {
      playing = active;
      lastTime = performance.now();
      requestDraw();
    },
    setDetection(result: Detection | null) {
      detection = result;
      requestDraw();
    },
    destroy() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
    },
  };
}
