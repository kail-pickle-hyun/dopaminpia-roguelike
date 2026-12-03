"use client";

export type Sfx =
  | "click"
  | "card"
  | "hit"
  | "block"
  | "poison"
  | "heal"
  | "coin"
  | "transform"
  | "rule"
  | "win"
  | "lose"
  | "enemy_hit";

let ctx: AudioContext | null = null;
let muted = false;
let initialized = false;

export function initAudio() {
  if (initialized) return;
  initialized = true;
  if (typeof window === "undefined") return;
  try {
    const saved = window.localStorage.getItem("dopaminpia-muted");
    muted = saved === "1";
  } catch {
    muted = false;
  }
}

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setMuted(v: boolean) {
  muted = v;
  try {
    window.localStorage.setItem("dopaminpia-muted", v ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function isMuted() {
  return muted;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, vol = 0.08, slideTo?: number) {
  const c = ac();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), c.currentTime + start + dur);
  gain.gain.setValueAtTime(0.0001, c.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(c.currentTime + start);
  osc.stop(c.currentTime + start + dur + 0.02);
}

function noise(start: number, dur: number, vol = 0.06, hp = 800) {
  const c = ac();
  if (!c) return;
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = hp;
  const gain = c.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(c.currentTime + start);
}

export function sfx(kind: Sfx) {
  initAudio();
  if (muted) return;
  switch (kind) {
    case "click":
      tone(520, 0, 0.05, "square", 0.05);
      break;
    case "card":
      tone(660, 0, 0.06, "square", 0.05, 880);
      break;
    case "hit":
      noise(0, 0.12, 0.08, 600);
      tone(180, 0, 0.1, "square", 0.07, 80);
      break;
    case "block":
      tone(300, 0, 0.07, "square", 0.05, 220);
      break;
    case "poison":
      tone(880, 0, 0.12, "triangle", 0.05, 320);
      tone(440, 0.06, 0.12, "triangle", 0.04, 180);
      break;
    case "heal":
      tone(523, 0, 0.08, "triangle", 0.05);
      tone(659, 0.08, 0.08, "triangle", 0.05);
      tone(784, 0.16, 0.12, "triangle", 0.05);
      break;
    case "coin":
      tone(988, 0, 0.06, "square", 0.05);
      tone(1319, 0.06, 0.1, "square", 0.05);
      break;
    case "transform":
      [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.16, "square", 0.06));
      noise(0.1, 0.3, 0.05, 300);
      break;
    case "rule":
      tone(233, 0, 0.18, "sawtooth", 0.05, 175);
      tone(311, 0.1, 0.2, "sawtooth", 0.04, 233);
      break;
    case "enemy_hit":
      noise(0, 0.16, 0.09, 400);
      tone(140, 0, 0.14, "square", 0.07, 60);
      break;
    case "win":
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.22, "square", 0.06));
      break;
    case "lose":
      [440, 349, 294, 196].forEach((f, i) => tone(f, i * 0.16, 0.3, "triangle", 0.06));
      break;
    default:
      break;
  }
}
