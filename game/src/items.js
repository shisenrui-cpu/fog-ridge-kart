// Talisman item boxes （符箓） strung across the road. Drive through one to
// draw a talisman: Wind Boost, Jade Shield, Ridge Fog or an Ink Slick you
// drop behind you. Comeback weighting: racers further back draw stronger
// talismans more often.

import { pointAt } from "./track.js";

export const TALISMANS = {
  boost:  { label: "WIND BOOST", glyph: "风", color: "#ffd166" },
  shield: { label: "JADE SHIELD", glyph: "护", color: "#80ed99" },
  fog:    { label: "RIDGE FOG", glyph: "雾", color: "#caf0f8" },
  ink:    { label: "INK SLICK", glyph: "墨", color: "#c77dff" },
};

// Rows of three boxes at set points around the lap.
const ROWS = [70, 190, 315, 440, 560, 660];
export const itemBoxes = [];
for (const s of ROWS) {
  for (const lat of [-46, 0, 46]) {
    const p = pointAt(s, lat);
    itemBoxes.push({ x: p.x, y: p.y, sample: s, active: true, respawn: 0 });
  }
}

export const inkSlicks = [];   // dropped hazards {x, y, owner, age}

export function resetItems() {
  for (const b of itemBoxes) { b.active = true; b.respawn = 0; }
  inkSlicks.length = 0;
}

function drawTalisman(position) {
  // position 1..6 — the back of the field gets the good paper.
  const r = Math.random();
  if (position <= 2) return r < 0.45 ? "ink" : r < 0.75 ? "shield" : "boost";
  if (position <= 4) return r < 0.4 ? "boost" : r < 0.65 ? "ink" : r < 0.85 ? "shield" : "fog";
  return r < 0.45 ? "boost" : r < 0.75 ? "fog" : "shield";
}

export function stepItems(karts, positions, dt, events) {
  for (const b of itemBoxes) {
    if (!b.active) {
      b.respawn -= dt;
      if (b.respawn <= 0) b.active = true;
      continue;
    }
    for (const k of karts) {
      if (k.item || k.finished) continue;
      if ((k.x - b.x) ** 2 + (k.y - b.y) ** 2 < 34 * 34) {
        k.item = drawTalisman(positions.get(k.id));
        k.itemTimer = 2.5 + Math.random() * 4;
        b.active = false; b.respawn = 7;
        if (k.id === 0) events.push({ type: "pickup", item: k.item });
        break;
      }
    }
  }
  for (let i = inkSlicks.length - 1; i >= 0; i--) {
    const s = inkSlicks[i];
    s.age += dt;
    if (s.age > 22) { inkSlicks.splice(i, 1); continue; }
    for (const k of karts) {
      if (k.id === s.owner && s.age < 1.2) continue;
      if (k.spinTime > 0 || k.finished) continue;
      if ((k.x - s.x) ** 2 + (k.y - s.y) ** 2 < 30 * 30) {
        if (k.shieldTime > 0) {
          k.shieldTime = 0;
          events.push({ type: "blocked", kart: k });
        } else {
          k.spinTime = 1.15;               // exactly one spin
          events.push({ type: "spin", kart: k });
        }
        inkSlicks.splice(i, 1);
        break;
      }
    }
  }
}

export function useTalisman(k, karts, events) {
  if (!k.item) return;
  const item = k.item;
  k.item = null;
  if (item === "boost") {
    k.boostTime = Math.max(k.boostTime, 1.5);
  } else if (item === "shield") {
    k.shieldTime = 9;
  } else if (item === "fog") {
    // Fog rolls over everyone ahead of you: they slow and drive half-blind.
    for (const o of karts) {
      if (o.id !== k.id && o.progress > k.progress && !o.finished) {
        if (o.shieldTime > 0) o.shieldTime = 0;
        else o.fogTime = 3.2;
      }
    }
  } else if (item === "ink") {
    inkSlicks.push({
      x: k.x - Math.cos(k.angle) * 44,
      y: k.y - Math.sin(k.angle) * 44,
      owner: k.id, age: 0,
    });
  }
  events.push({ type: "use", kart: k, item });
}
