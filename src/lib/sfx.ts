// Every sound is synthesised, so there are no audio files to load. Nothing plays, and no
// AudioContext exists, until the visitor has turned sound on.
import { prefs } from './prefs';

let ctx: AudioContext | undefined;
let out: GainNode;

function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.22;
    out.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

interface Note { from: number; to?: number; at?: number; len: number; type?: OscillatorType; gain?: number }

const SOUNDS = {
  tap: [{ from: 520, to: 380, len: 0.05, type: 'triangle' }],
  on: [{ from: 440, len: 0.07 }, { from: 660, at: 0.06, len: 0.1 }],
  off: [{ from: 560, len: 0.07 }, { from: 370, at: 0.06, len: 0.1 }],
  tick: [{ from: 1500, len: 0.012, type: 'square', gain: 0.15 }],
  plug: [{ from: 170, to: 80, len: 0.09, type: 'square', gain: 0.5 }, { from: 330, at: 0.13, len: 0.12 }, { from: 495, at: 0.22, len: 0.2 }],
  done: [{ from: 523, len: 0.12 }, { from: 659, at: 0.1, len: 0.12 }, { from: 784, at: 0.2, len: 0.28 }],
} satisfies Record<string, Note[]>;

export type Sound = keyof typeof SOUNDS;

export function play(name: Sound) {
  if (prefs.get().sound !== 'on') return;
  const ac = audio();
  for (const n of SOUNDS[name] as Note[]) {
    const t = ac.currentTime + (n.at ?? 0);
    const osc = ac.createOscillator();
    const env = ac.createGain();
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.from, t);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, t + n.len);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(n.gain ?? 0.8, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + n.len);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + n.len + 0.02);
  }
}

/** A continuous motor whine. Call set() as speed changes and stop() when the motor rests. */
export function motorHum() {
  let osc: OscillatorNode[] = [];
  let gain: GainNode | undefined;
  return {
    /** speed and load both run from 0 to 1. */
    set(speed: number, load: number) {
      if (prefs.get().sound !== 'on') return this.stop();
      const ac = audio();
      if (!gain) {
        gain = ac.createGain();
        gain.gain.value = 0;
        gain.connect(out);
        osc = [1, 2.02, 6].map((_, i) => {
          const o = ac.createOscillator();
          o.type = i ? 'sine' : 'triangle';
          o.connect(gain!);
          o.start();
          return o;
        });
      }
      const base = 60 + speed * 420;
      [1, 2.02, 6].forEach((m, i) => osc[i].frequency.setTargetAtTime(base * m, ac.currentTime, 0.08));
      gain.gain.setTargetAtTime(speed < 0.01 ? 0 : 0.05 + 0.12 * load, ac.currentTime, 0.1);
    },
    stop() {
      if (!gain || !ctx) return;
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      osc.forEach((o) => o.stop(ctx!.currentTime + 0.3));
      gain = undefined;
      osc = [];
    },
  };
}
