import { useEffect, useState, type ReactNode } from "react";

const paths = {
  sound: "M1 6h3V5h2V3h2V2h2v12H8v-1H6v-2H4v-1H1zM11 6h2v4h-2zM12 3h2v2h-2zM14 5h2v6h-2zM12 11h2v2h-2z",
  mute: "M0 6h3V5h2V3h2V2h2v12H7v-1H5v-2H3v-1H0zM10 5h2v2h-2zM14 5h2v2h-2zM12 7h2v2h-2zM10 9h2v2h-2zM14 9h2v2h-2z",
  expand: "M1 1h6v2H3v4H1zM9 1h6v6h-2V3H9zM1 9h2v4h4v2H1zM13 9h2v6H9v-2h4z",
  shrink: "M5 1h2v6H1V5h4zM9 1h2v4h4v2H9zM1 9h6v6H5v-4H1zM9 9h6v2h-4v4H9z",
  pause: "M3 2h4v12H3zM10 2h4v12h-4z",
  close:
    "M2 2h3v2H2zM4 4h3v2H4zM6 6h4v4H6zM9 4h3v2H9zM11 2h3v2h-3zM2 12h3v2H2zM4 10h3v2H4zM9 10h3v2H9zM11 12h3v2h-3z",
  play: "M3 1h2v1h2v2h3v2h3v1h2v2h-2v1h-3v2H7v2H5v1H3z",
  mouse:
    "M5 0h6v2H5zM3 2h2v2H3zM11 2h2v2h-2zM2 4h2v8H2zM12 4h2v8h-2zM7 3h2v4H7zM3 12h2v2H3zM11 12h2v2h-2zM5 14h6v2H5z",
  help: "M4 1h8v2H4zM2 3h3v3H2zM11 3h3v4h-3zM9 7h3v2H9zM6 8h3v3H6zM6 13h3v3H6z",
  camera: "M0 3h10v10H0zM10 6h2V5h2V4h2v8h-2v-1h-2v-1h-2z",
};
type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

export function Tool({ name, label, action }: { name: IconName; label: string; action: () => void }) {
  return (
    <button type="button" className="tool pixel" aria-label={label} title={label} onClick={action}>
      <Icon name={name} />
    </button>
  );
}

export function Toolbar({
  muted,
  toggle,
  children,
}: {
  muted: boolean;
  toggle: () => void;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const change = () => setExpanded(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  }
  return (
    <div className="tools">
      {children}
      <Tool name={muted ? "mute" : "sound"} label={muted ? "Turn sound on" : "Mute sound"} action={toggle} />
      {document.fullscreenEnabled && (
        <Tool
          name={expanded ? "shrink" : "expand"}
          label={expanded ? "Exit fullscreen" : "Fullscreen"}
          action={fullscreen}
        />
      )}
    </div>
  );
}

export function PointerButton({ action }: { action: () => void }) {
  const touch = matchMedia("(pointer: coarse)").matches;
  return (
    <button className="pointer-link" onClick={action}>
      {touch ? <img src="/art/glove.png" alt="" /> : <Icon name="mouse" />}
      Play with {touch ? "touch" : "mouse"}
    </button>
  );
}

export const points = (value: number) => String(value).padStart(4, "0");
