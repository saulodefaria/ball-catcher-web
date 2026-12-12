const sounds = {
  select: [740],
  start: [440, 660, 880],
  catch: [880, 1320],
  miss: [165, 110],
  heart: [659, 830, 988, 1319],
  over: [440, 392, 330, 220],
  tick: [494],
};

let context: AudioContext | undefined;

export function playSound(name: keyof typeof sounds) {
  if (!window.AudioContext) return;
  const audio = (context ??= new AudioContext());
  if (audio.state === "suspended") void audio.resume();
  const beat = name === "over" ? 0.15 : 0.07;
  sounds[name].forEach((frequency, i) => {
    const at = audio.currentTime + i * beat;
    const wave = audio.createOscillator();
    wave.type = "square";
    wave.frequency.value = frequency;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.035, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + beat * 1.4);
    wave.connect(gain).connect(audio.destination);
    wave.start(at);
    wave.stop(at + beat * 1.4);
  });
}

export type Sound = typeof playSound;
