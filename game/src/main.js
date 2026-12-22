// Fog Ridge Kart — 山海雾岭夜赛. A 3-lap night race against five rivals on a
// lantern-lit ink-wash ridge. Drift to charge boost, grab 符 talismans,
// finish first. States: title → countdown → racing → results.

import { makeKart, stepKart, aiInput, applyPaceCap, collideKarts, RACERS } from "./karts.js";
import { stepItems, useTalisman, resetItems } from "./items.js";
import { drawWorld, drawHUD, drawTitle, drawResults, VIEW_W, VIEW_H } from "./render.js";
import { initAudio, engineSound, sfx } from "./audio.js";
import { SAMPLES } from "./track.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const TOTAL_LAPS = 3;
const params = new URLSearchParams(location.search);
const DEMO = params.get("demo");   // "race" | "finish" — screenshot staging

const state = {
  mode: "title", karts: [], camera: { x: 0, y: -1470 },
  raceTime: 0, countdown: 0, banner: "", bannerTime: 0,
  positions: new Map(), standings: [], particles: [],
  totalLaps: TOTAL_LAPS, finalPosition: 0, titleAngle: 0,
};

function resetRace() {
  state.karts = RACERS.map((_, i) => makeKart(i));
  resetItems();
  state.raceTime = 0;
  state.particles = [];
  state.banner = ""; state.bannerTime = 0;
  updateStandings();
  snapCamera();
}

function updateStandings() {
  state.standings = [...state.karts].sort((a, b) =>
    (b.finished - a.finished) ||
    (a.finished && b.finished ? a.finishTime - b.finishTime
                               : b.progress - a.progress));
  state.positions = new Map(state.standings.map((k, i) => [k.id, i + 1]));
}

function snapCamera() {
  const me = state.karts[0];
  state.camera.x = me.x; state.camera.y = me.y;
}

// ---- input ---------------------------------------------------------------
const keys = new Set();
addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code))
    e.preventDefault();
  keys.add(e.code);
  initAudio();
  if (e.code === "Enter" && (state.mode === "title" || state.mode === "results"))
    startCountdown();
  if (e.code === "KeyR" && state.mode === "racing") startCountdown();
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.addEventListener("pointerdown", () => {
  initAudio();
  if (state.mode === "title" || state.mode === "results") startCountdown();
});

function playerInput() {
  const left = keys.has("ArrowLeft") || keys.has("KeyA");
  const right = keys.has("ArrowRight") || keys.has("KeyD");
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: keys.has("ArrowUp") || keys.has("KeyW"),
    brake: keys.has("ArrowDown") || keys.has("KeyS"),
    drift: keys.has("Space"),
    useItem: keys.has("KeyE") || keys.has("ShiftLeft") || keys.has("ShiftRight"),
  };
}

function startCountdown() {
  resetRace();
  state.mode = "countdown";
  state.countdown = 3.999;
  state.banner = "3"; state.bannerTime = 1;
  sfx.count();
}

// ---- race step -----------------------------------------------------------
function stepRace(dt) {
  state.raceTime += dt;
  const events = [];
  const leader = Math.max(...state.karts.map((k) => k.progress));
  const me = state.karts[0];
  const prevLap = me.lap;

  for (const k of state.karts) {
    if (k.finished) { // victory lap cruise
      stepKart(k, aiInput(k, leader, dt), dt, state.raceTime);
      continue;
    }
    const input = k.id === 0 && !DEMO
      ? playerInput()
      : aiInput(k, leader, dt);
    if (input.useItem) useTalisman(k, state.karts, events);
    stepKart(k, input, dt, state.raceTime);
    applyPaceCap(k);
    if (k.lap > TOTAL_LAPS && !k.finished) {
      k.finished = true;
      k.finishTime = state.raceTime;
      if (k.id === 0) {
        updateStandings();
        state.finalPosition = state.positions.get(0);
        state.mode = "results";
        sfx.finish();
      }
    }
  }
  collideKarts(state.karts);
  stepItems(state.karts, state.positions, dt, events);
  updateStandings();

  if (me.lap > prevLap && me.lap <= TOTAL_LAPS && !me.finished) {
    state.banner = me.lap === TOTAL_LAPS ? "FINAL LAP!" : `LAP ${me.lap}`;
    state.bannerTime = 1.6;
    sfx.lap();
  }
  for (const e of events) {
    if (e.type === "pickup") sfx.pickup();
    if (e.type === "spin" && e.kart.id === 0) { state.banner = "SPUN OUT!"; state.bannerTime = 1.2; sfx.spin(); }
    if (e.type === "use" && e.kart.id === 0) {
      if (e.item === "boost") sfx.boost();
      if (e.item === "shield") sfx.shield();
      if (e.item === "fog") sfx.fog();
    }
  }

  // Drift smoke
  for (const k of state.karts) {
    if (k.drifting && Math.random() < 0.75) {
      state.particles.push({
        x: k.x - Math.cos(k.angle) * 18 + (Math.random() - 0.5) * 14,
        y: k.y - Math.sin(k.angle) * 18 + (Math.random() - 0.5) * 14,
        r: 5 + Math.random() * 8, life: 1,
      });
    }
  }
  for (const p of state.particles) { p.life -= dt * 1.6; p.r += dt * 16; }
  state.particles = state.particles.filter((p) => p.life > 0);

  // Camera: lead the player a little in the facing direction.
  const tx = me.x + Math.cos(me.angle) * 70;
  const ty = me.y + Math.sin(me.angle) * 70;
  const ease = 1 - Math.exp(-4.2 * dt);
  state.camera.x += (tx - state.camera.x) * ease;
  state.camera.y += (ty - state.camera.y) * ease;

  engineSound(Math.min(1, Math.abs(me.speed) / 560), me.drifting, true);
}

// ---- main loop -----------------------------------------------------------
resetRace();
if (DEMO === "race" || DEMO === "finish") {
  // Stage a live mid-race scene (used for the entry screenshots): run the
  // simulation headlessly with the AI driving everyone, then hold.
  state.mode = "racing";
  state.karts[0].demoCap = true;
  state.karts[0].skill = 0.972;
  const steps = DEMO === "race" ? 60 * 16 : 60 * 260;
  for (let i = 0; i < steps && state.mode === "racing"; i++) stepRace(1 / 60);
  if (DEMO === "race") {
    state.karts[0].item = "boost";
    state.karts[0].fogTime = 0;
    state.banner = ""; state.bannerTime = 0;
  }
  snapCamera();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (state.bannerTime > 0) state.bannerTime -= dt;

  if (state.mode === "title") {
    state.titleAngle += dt * 0.05;
    state.camera.x = Math.sin(state.titleAngle) * 260;
    state.camera.y = -1470 + Math.cos(state.titleAngle * 0.7) * 90;
    ctx.save();
    ctx.translate(VIEW_W / 2 - state.camera.x, VIEW_H / 2 - state.camera.y);
    drawWorld(ctx, state, t);
    ctx.restore();
    drawTitle(ctx, state, t);
  } else if (state.mode === "countdown") {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    const after = Math.ceil(state.countdown);
    if (after !== before && after >= 1) { state.banner = String(after); state.bannerTime = 1; sfx.count(); }
    if (state.countdown <= 0) {
      state.mode = "racing";
      state.banner = "GO!"; state.bannerTime = 0.9;
      for (const k of state.karts) k.lapStart = 0;
      sfx.go();
    }
    ctx.save();
    ctx.translate(VIEW_W / 2 - state.camera.x, VIEW_H / 2 - state.camera.y);
    drawWorld(ctx, state, t);
    ctx.restore();
    drawHUD(ctx, state);
  } else if (state.mode === "racing") {
    if (!DEMO) stepRace(dt);
    ctx.save();
    ctx.translate(VIEW_W / 2 - state.camera.x, VIEW_H / 2 - state.camera.y);
    drawWorld(ctx, state, t);
    ctx.restore();
    drawHUD(ctx, state);
  } else if (state.mode === "results") {
    ctx.save();
    ctx.translate(VIEW_W / 2 - state.camera.x, VIEW_H / 2 - state.camera.y);
    drawWorld(ctx, state, t);
    ctx.restore();
    drawResults(ctx, state, t);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
