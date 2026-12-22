// Tiny WebAudio synth: engine hum, drift squeal, talisman chimes and a
// finish gong. No audio files, everything is generated in the browser.

let ctx = null, engineOsc = null, engineGain = null;

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 620;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function engineSound(speedRatio, drifting, running) {
  if (!ctx) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(58 + speedRatio * 165 + (drifting ? 26 : 0), t, 0.06);
  engineGain.gain.setTargetAtTime(running ? 0.028 + speedRatio * 0.03 : 0, t, 0.1);
}

function tone(freq, dur, type = "sine", vol = 0.12, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur);
}

export const sfx = {
  pickup: () => { tone(880, 0.14); tone(1318, 0.2, "sine", 0.1, 0.07); },
  boost: () => tone(220, 0.4, "sawtooth", 0.05),
  spin: () => { tone(520, 0.16, "square", 0.06); tone(340, 0.24, "square", 0.06, 0.12); },
  shield: () => tone(660, 0.3, "triangle", 0.1),
  fog: () => tone(196, 0.7, "triangle", 0.09),
  count: () => tone(440, 0.18, "square", 0.08),
  go: () => tone(880, 0.45, "square", 0.1),
  lap: () => { tone(784, 0.16); tone(1046, 0.26, "sine", 0.1, 0.1); },
  finish: () => { tone(523, 0.5, "triangle", 0.14); tone(659, 0.5, "triangle", 0.14, 0.16);
                 tone(784, 0.8, "triangle", 0.16, 0.32); },
};
