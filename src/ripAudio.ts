export type RipSound = "tear" | "slide" | "hit" | "bigHit";

const key = "riponomics-rip-sound";
let context: AudioContext | undefined;

export function isRipSoundEnabled(): boolean {
  try {
    return (
      typeof window !== "undefined" && window.localStorage.getItem(key) === "on"
    );
  } catch {
    return false;
  }
}

export function setRipSoundEnabled(on: boolean): void {
  try {
    if (typeof window !== "undefined")
      window.localStorage.setItem(key, on ? "on" : "off");
  } catch {
    // Storage can be blocked by browser privacy settings.
  }
}

export function unlockRipAudio(): void {
  if (!isRipSoundEnabled()) return;
  try {
    const Audio =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Audio) return;
    if (!context || context.state === "closed") context = new Audio();
    if (context.state !== "running") void context.resume().catch(() => {});
  } catch {
    // Audio is optional even when the browser exposes the constructor.
  }
}

function noise(ctx: AudioContext, output: AudioNode, tear: boolean) {
  const duration = tear ? 0.25 : 0.15;
  const buffer = ctx.createBuffer(
    1,
    Math.floor(ctx.sampleRate * duration),
    ctx.sampleRate,
  );
  const data = buffer.getChannelData(0);
  let level = 1;
  for (let i = 0; i < data.length; i++) {
    if (tear && i % 320 === 0) level = 0.15 + Math.random() * 0.85;
    data[i] =
      (Math.random() * 2 - 1) * level * Math.sin((Math.PI * i) / data.length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(tear ? 4200 : 1300, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(
    tear ? 1700 : 400,
    ctx.currentTime + duration,
  );
  source.connect(filter).connect(output);
  source.start();
}

export function playRipSound(sound: RipSound): void {
  if (!isRipSoundEnabled()) return;
  try {
    const ctx = context;
    if (!ctx || ctx.state !== "running") return;
    const master = ctx.createGain();
    master.gain.value = 0.12;
    master.connect(ctx.destination);
    if (sound === "tear" || sound === "slide") {
      noise(ctx, master, sound === "tear");
      return;
    }
    const notes = sound === "bigHit" ? [659, 988, 1319] : [523, 784];
    const now = ctx.currentTime;
    notes.forEach((frequency, i) => {
      const start = now + i * 0.075;
      const tone = ctx.createOscillator();
      tone.frequency.value = frequency;
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(0.26, start + 0.009);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
      tone.connect(envelope).connect(master);
      tone.start(start);
      tone.stop(start + 0.37);
    });
  } catch {
    // A suspended or interrupted audio device must never block a reveal.
  }
}
