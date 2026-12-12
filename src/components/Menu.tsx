import { useRef } from "react";
import { levels, type Level, type Mode } from "../game/round";
import { Icon, PointerButton, points, Tool, Toolbar } from "./Controls";
import "./menu.css";

function Scenery() {
  return (
    <div className="scenery" aria-hidden="true">
      {["aqua", "heart", "gold", "pink", "lime"].map((name) => (
        <div key={name} className={`pickup ${name}`}>
          <img src={`/art/${name}.png`} alt="" />
          <i />
          <i />
          <i />
        </div>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <span className="spark" key={i} />
      ))}
    </div>
  );
}

type MenuProps = {
  best: number;
  level: Level;
  select: (level: Level) => void;
  start: (mode: Mode) => void;
  muted: boolean;
  toggle: () => void;
};

export function Menu({ best, level, select, start, muted, toggle }: MenuProps) {
  const help = useRef<HTMLDialogElement>(null);
  return (
    <main className="menu sky">
      <Scenery />
      <header className="topbar">
        <div className="best">
          <img src="/art/cup.png" alt="" />
          <span>
            Best <b>{points(best)}</b>
          </span>
        </div>
        <Toolbar muted={muted} toggle={toggle}>
          <Tool name="help" label="How to play" action={() => help.current?.showModal()} />
        </Toolbar>
      </header>
      <div className="menu-content">
        <h1>
          <img src="/art/title.png" alt="Ball Catcher" />
        </h1>
        <p className="tagline">Catch falling balls with your hands!</p>
        <div className="level-box" role="group" aria-labelledby="label">
          <h2 id="label">Difficulty</h2>
          <div className="levels">
            {(Object.keys(levels) as Level[]).map((item, index) => (
              <button
                className="pixel level"
                key={item}
                aria-pressed={level === item}
                onClick={() => select(item)}
              >
                <span className="bars" aria-hidden="true">
                  {Array.from({ length: 4 }, (_, i) => (
                    <i key={i} className={i > index ? "dim" : ""} />
                  ))}
                </span>
                {item}
              </button>
            ))}
          </div>
        </div>
        <button className="pixel primary start" onClick={() => start("camera")}>
          <Icon name="play" />
          Start game
        </button>
        <PointerButton action={() => start("pointer")} />
      </div>
      <dialog ref={help} aria-labelledby="help-title" className="panel help">
        <h2 id="help-title">How to play</h2>
        <p>
          <Icon name="camera" />
          <span>
            Choose <strong>Start game</strong>, allow camera access and show an open palm. Video stays on your
            device.
          </span>
        </p>
        <p>
          <img src="/art/aqua.png" alt="" />
          <span>Move either hand to catch balls for one point each. Miss a ball and lose a life.</span>
        </p>
        <p>
          <img src="/art/heart.png" alt="" />
          <span>Catch hearts to refill your five lives. At zero lives the round ends.</span>
        </p>
        <p>
          <img src="/art/glove.png" alt="" />
          <span>No camera? Pick mouse or touch mode and move the glove over the balls.</span>
        </p>
        <button className="pixel primary" onClick={() => help.current?.close()}>
          Got it
        </button>
      </dialog>
    </main>
  );
}
