import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { createField } from "../game/field";
import { maxLives, type Level, type Mode } from "../game/round";
import type { Sound } from "../game/sound";
import { messages, track, type Status } from "../tracking/track";
import { Icon, PointerButton, points, Tool, Toolbar } from "./Controls";
import "./game.css";

type Props = {
  level: Level;
  mode: Mode;
  best: number;
  muted: boolean;
  sound: Sound;
  toggle: () => void;
  start: (mode: Mode) => void;
  record: (score: number) => void;
  exit: () => void;
};

function Countdown({ sound, finish }: { sound: Sound; finish: () => void }) {
  const [count, setCount] = useState(3);
  const tick = useEffectEvent(() => {
    if (count === 1) {
      sound("start");
      finish();
    } else {
      sound("tick");
      setCount(count - 1);
    }
  });
  useEffect(() => {
    const timer = window.setTimeout(tick, 1000);
    return () => clearTimeout(timer);
  }, [count]);
  return (
    <div className="countdown" aria-live="polite">
      <b key={count}>{count}</b>
    </div>
  );
}

export function Game({ level, mode, sound, muted, best, start, record, toggle, exit }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const field = useRef<ReturnType<typeof createField> | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(maxLives);
  const [status, setStatus] = useState<Status>(mode === "camera" ? "permission" : "ready");
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const over = lives === 0;
  const phase = over
    ? "over"
    : paused
      ? "paused"
      : status !== "ready"
        ? "setup"
        : playing
          ? "playing"
          : "countdown";
  const audio = useEffectEvent(sound);
  const update = useEffectEvent((next: number, health: number) => {
    setScore(next);
    setLives(health);
    record(next);
    if (!health) sound("over");
  });

  useEffect(() => {
    const game = createField(canvas.current!, mode, level, update, audio);
    field.current = game;
    return () => {
      field.current = null;
      game.destroy();
    };
  }, [level, mode]);

  useEffect(() => {
    if (mode !== "camera" || over || paused) return;
    return track(
      video.current!,
      (state) => {
        if (state !== "ready") setPlaying(false);
        setStatus(state);
      },
      (detection) => field.current?.setDetection(detection),
    );
  }, [mode, attempt, over, paused]);

  useEffect(() => {
    field.current?.setPlaying(phase === "playing");
  }, [phase]);

  const pause = useCallback(() => {
    setPlaying(false);
    setPaused(true);
    if (mode === "camera") setStatus("permission");
  }, [mode]);

  useEffect(() => {
    if (over) return;
    const hide = () => {
      if (document.hidden) pause();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (paused) setPaused(false);
        else pause();
      }
    };
    document.addEventListener("visibilitychange", hide);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      document.removeEventListener("keydown", escape);
    };
  }, [pause, paused, over]);

  const issue = ["blocked", "unavailable", "unsupported", "insecure"].includes(status);
  return (
    <main className={`game sky ${mode}`} data-phase={phase}>
      {mode === "camera" && <video muted playsInline ref={video} />}
      <canvas ref={canvas} aria-label="Ball Catcher playfield" />
      {!over && !paused && (
        <header className="topbar">
          <div className="hud">
            <b aria-label={`Score ${score}`}>{points(score)}</b>
            <span role="img" aria-label={`${lives} lives`}>
              {Array.from({ length: maxLives }, (_, i) => (
                <img key={i} className={lives > i ? "" : "lost"} src="/art/heart.png" alt="" />
              ))}
            </span>
          </div>
          <Toolbar muted={muted} toggle={toggle}>
            {phase === "setup" ? (
              <Tool name="close" label="Main menu" action={exit} />
            ) : (
              <Tool name="pause" label="Pause game" action={pause} />
            )}
          </Toolbar>
        </header>
      )}
      {phase === "setup" && status !== "ready" && (
        <div className={`setup ${status}`}>
          <section className="panel">
            {status === "waiting" ? (
              <img className="wave" src="/art/glove.png" alt="" />
            ) : issue ? (
              <Icon name="camera" />
            ) : (
              <div className="loader" />
            )}
            <div role="status">
              <h2>{messages[status][0]}</h2>
              <p>{messages[status][1]}</p>
            </div>
            {issue && status !== "unsupported" && status !== "insecure" && (
              <button className="pixel primary" onClick={() => setAttempt(attempt + 1)}>
                Try again
              </button>
            )}
            <PointerButton action={() => start("pointer")} />
          </section>
        </div>
      )}
      {phase === "countdown" && <Countdown finish={() => setPlaying(true)} sound={sound} />}
      {(over || paused) && (
        <div className="overlay">
          <section className="panel">
            <div className="round-level">{level}</div>
            <h2>{over ? "Game over" : "Paused"}</h2>
            <div className="results">
              <span>
                Score <b>{points(score)}</b>
              </span>
              <span>
                Best <b>{points(best)}</b>
              </span>
            </div>
            <button className="pixel primary" onClick={() => (over ? start(mode) : setPaused(false))}>
              <Icon name="play" />
              {over ? "Play again" : "Resume"}
            </button>
            <button className="pointer-link" onClick={exit}>
              Main menu
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
