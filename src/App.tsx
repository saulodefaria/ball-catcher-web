import { useCallback, useState } from "react";
import { Menu } from "./components/Menu";
import { Game } from "./components/Game";
import type { Level, Mode } from "./game/round";
import { playSound, type Sound } from "./game/sound";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Storage may be disabled. */
  }
}

export default function App() {
  const [best, setBest] = useState(() => Number(read("ball-catcher.best")) || 0);
  const [muted, setMuted] = useState(() => read("ball-catcher.muted") === "true");
  const [level, setLevel] = useState<Level>("Easy");
  const [session, setSession] = useState<{ mode: Mode; id: number } | null>(null);
  const sound = useCallback<Sound>(
    (name) => {
      if (!muted) playSound(name);
    },
    [muted],
  );

  function toggle() {
    save("ball-catcher.muted", String(!muted));
    if (muted) playSound("select");
    setMuted(!muted);
  }

  function record(score: number) {
    if (score > best) {
      save("ball-catcher.best", String(score));
      setBest(score);
    }
  }

  function start(mode: Mode) {
    sound("start");
    setSession({ mode, id: (session?.id ?? 0) + 1 });
  }

  const common = { best, level, muted, toggle, start };
  return session ? (
    <Game
      key={session.id}
      {...common}
      mode={session.mode}
      sound={sound}
      record={record}
      exit={() => setSession(null)}
    />
  ) : (
    <Menu
      {...common}
      select={(item) => {
        sound("select");
        setLevel(item);
      }}
    />
  );
}
