// Kart physics and the five AI rivals. A kart is a heading plus a velocity
// vector; grip pulls velocity toward the heading, and drifting loosens that
// grip while charging a boost you release by letting go of the drift key.

import { centerline, nearestSample, pointAt, TRACK_WIDTH, SAMPLES } from "./track.js";

export const RACERS = [
  { name: "YOU",   color: "#e63946", accent: "#ffd166", skill: 1.0 },
  { name: "MEI",   color: "#2a9d8f", accent: "#e9f5ec", skill: 0.985 },
  { name: "BO",    color: "#4361ee", accent: "#caf0f8", skill: 0.975 },
  { name: "LAN",   color: "#9b5de5", accent: "#f1c0e8", skill: 0.965 },
  { name: "QING",  color: "#f4a259", accent: "#fff3e2", skill: 0.955 },
  { name: "YUE",   color: "#e9c46a", accent: "#264653", skill: 0.945 },
];

export function makeKart(i) {
  // Staggered grid behind the start line (sample 0), two abreast.
  const row = Math.floor(i / 2), col = i % 2;
  const idx = SAMPLES - 14 - row * 13;
  const p = pointAt(idx, col === 0 ? -38 : 38);
  return {
    id: i, name: RACERS[i].name, color: RACERS[i].color,
    accent: RACERS[i].accent, skill: RACERS[i].skill,
    x: p.x, y: p.y, angle: p.angle, vx: 0, vy: 0,
    sample: idx, progress: idx - SAMPLES, lap: 1,
    driftCharge: 0, drifting: false, boostTime: 0,
    spinTime: 0, shieldTime: 0, fogTime: 0,
    item: null, finished: false, finishTime: 0,
    lapStart: 0, bestLap: Infinity, lastLap: 0,
    aiOffset: (i - 2.5) * 22, aiPhase: i * 1.7, itemTimer: 4 + i,
    offroad: false, speed: 0,
  };
}

const MAX_SPEED = 430;        // world units / second on road
const ACCEL = 340;
const TURN = 2.55;            // rad / second at full lock

export function stepKart(k, input, dt, raceTime) {
  const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
  const forward = k.vx * fx + k.vy * fy;
  k.speed = forward;

  if (k.spinTime > 0) {
    k.spinTime -= dt;
    k.angle += dt * 11;
    k.vx *= Math.pow(0.12, dt); k.vy *= Math.pow(0.12, dt);
  } else {
    const steer = input.steer;                     // -1 left, +1 right
    const wantDrift = input.drift && steer !== 0 && forward > 150;
    if (wantDrift && !k.drifting) k.drifting = true;
    if (!input.drift && k.drifting) {
      // Release: spend the charge as a boost burst.
      if (k.driftCharge > 0.55) k.boostTime = Math.max(k.boostTime, 0.55 + k.driftCharge * 0.55);
      k.drifting = false; k.driftCharge = 0;
    }
    if (k.drifting) {
      k.driftCharge = Math.min(1.6, k.driftCharge + dt);
      k.angle += steer * TURN * 1.45 * dt * Math.min(1, Math.abs(forward) / 220);
    } else {
      k.angle += steer * TURN * dt * Math.min(1, Math.abs(forward) / 200)
        * (forward < 0 ? -1 : 1);
    }

    let cap = MAX_SPEED * (k.offroad ? 0.52 : 1);
    if (k.boostTime > 0) { cap = 610; k.boostTime -= dt; }
    if (k.fogTime > 0) { cap *= 0.72; k.fogTime -= dt; }
    if (input.throttle && forward < cap) {
      k.vx += fx * ACCEL * dt; k.vy += fy * ACCEL * dt;
    }
    if (input.brake) {
      const dec = forward > 12 ? 520 : 190;        // brake, then reverse
      k.vx -= fx * dec * dt; k.vy -= fy * dec * dt;
    }
    if (!input.throttle && !input.brake) {
      k.vx *= Math.pow(0.55, dt); k.vy *= Math.pow(0.55, dt);
    }
  }
  if (k.shieldTime > 0) k.shieldTime -= dt;

  // Grip: kill sideways velocity, less of it while drifting.
  const nfx = Math.cos(k.angle), nfy = Math.sin(k.angle);
  const f = k.vx * nfx + k.vy * nfy;
  const lat = k.vx * -nfy + k.vy * nfx;
  const grip = k.drifting ? 2.1 : 9.5;
  const latKept = lat * Math.exp(-grip * dt);
  k.vx = nfx * f + -nfy * latKept;
  k.vy = nfy * f + nfx * latKept;

  k.x += k.vx * dt; k.y += k.vy * dt;

  // Progress along the loop; unwrap sample jumps into total progress.
  const near = nearestSample(k.x, k.y, k.sample);
  let delta = near.index - k.sample;
  if (delta > SAMPLES / 2) delta -= SAMPLES;
  if (delta < -SAMPLES / 2) delta += SAMPLES;
  k.progress += delta;
  k.sample = near.index;
  k.offroad = near.dist > TRACK_WIDTH / 2;

  const lapNow = Math.floor(k.progress / SAMPLES) + 1;
  if (lapNow > k.lap && !k.finished) {
    k.lastLap = raceTime - k.lapStart;
    if (k.lap >= 1 && k.lastLap > 5) k.bestLap = Math.min(k.bestLap, k.lastLap);
    k.lapStart = raceTime;
    k.lap = lapNow;
  }
}

// AI driver: aim at a point ahead on the centerline, drift the sharp ones,
// use talismans when it has one, mild rubber-banding keeps the pack honest.
export function aiInput(k, leaderProgress, dt) {
  const look = 26 + Math.abs(k.speed) * 0.055;
  const wobble = Math.sin(k.progress * 0.012 + k.aiPhase) * 26;
  const target = pointAt(k.sample + Math.round(look), k.aiOffset + wobble);
  let diff = Math.atan2(target.y - k.y, target.x - k.x) - k.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  const sharp = Math.abs(diff) > 0.62 && k.speed > 240;
  const gap = leaderProgress - k.progress;
  const pace = k.skill * (gap > 260 ? 1.045 : gap < -260 ? 0.965 : 1);
  k.paceCap = pace;
  k.itemTimer -= dt;
  return {
    steer,
    throttle: true,
    brake: Math.abs(diff) > 1.15 && k.speed > 300,
    drift: sharp,
    useItem: k.item !== null && k.itemTimer <= 0,
  };
}

// Cap AI top speed by skill without touching the player's physics.
export function applyPaceCap(k) {
  if ((k.id === 0 && !k.demoCap) || k.boostTime > 0) return;
  const cap = MAX_SPEED * (k.paceCap || k.skill) * (k.offroad ? 0.52 : 1);
  const sp = Math.hypot(k.vx, k.vy);
  if (sp > cap) { k.vx *= cap / sp; k.vy *= cap / sp; }
}

// Kart-to-kart bumps: soft separation, the faster kart shoves the slower.
export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 42 * 42 || d2 === 0) continue;
      const d = Math.sqrt(d2), push = (42 - d) / 2;
      const ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push;
      b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) {
        a.vx += ux * rel * 0.42; a.vy += uy * rel * 0.42;
        b.vx -= ux * rel * 0.42; b.vy -= uy * rel * 0.42;
      }
    }
  }
}

export { centerline };
