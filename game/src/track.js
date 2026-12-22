// Fog Ridge circuit: a closed ink-wash mountain loop defined by control
// points, sampled into a smooth centerline the whole game measures against.

export const TRACK_WIDTH = 168;          // road width in world units
export const SAMPLES = 720;              // centerline samples per lap

// Control points of the ridge road (world units, y down). The loop has a
// fast northern sweep, an eastern hairpin, a southern S-bend and a climb
// back to the lantern gate start line.
const CONTROL = [
  [0, -1470], [780, -1410], [1410, -1140], [1680, -630], [1470, -180],
  [1770, 330], [1590, 840], [1050, 1050], [645, 780], [270, 1140],
  [-240, 1320], [-780, 1080], [-840, 570], [-1350, 450], [-1680, -60],
  [-1470, -630], [-840, -840], [-570, -1290],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export const centerline = [];
{
  const n = CONTROL.length;
  for (let i = 0; i < SAMPLES; i++) {
    const u = (i / SAMPLES) * n;
    const seg = Math.floor(u) % n;
    const t = u - Math.floor(u);
    const p = catmullRom(
      CONTROL[(seg - 1 + n) % n], CONTROL[seg],
      CONTROL[(seg + 1) % n], CONTROL[(seg + 2) % n], t);
    centerline.push({ x: p[0], y: p[1] });
  }
  // Tangents and left normals per sample.
  for (let i = 0; i < SAMPLES; i++) {
    const a = centerline[(i - 1 + SAMPLES) % SAMPLES];
    const b = centerline[(i + 1) % SAMPLES];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    centerline[i].tx = dx / len; centerline[i].ty = dy / len;
    centerline[i].nx = -dy / len; centerline[i].ny = dx / len;
  }
}

// Cumulative arc length, for lap timing and AI pace.
export const arcLength = [0];
for (let i = 1; i <= SAMPLES; i++) {
  const a = centerline[i - 1], b = centerline[i % SAMPLES];
  arcLength.push(arcLength[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
}
export const LAP_LENGTH = arcLength[SAMPLES];

// Nearest centerline sample to (x,y), searched in a window around `hint`
// so a kart can never teleport its progress across the loop.
export function nearestSample(x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = ((hint + k) % SAMPLES + SAMPLES) % SAMPLES;
    const p = centerline[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function pointAt(index, lateral) {
  const p = centerline[((index % SAMPLES) + SAMPLES) % SAMPLES];
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral,
           angle: Math.atan2(p.ty, p.tx) };
}

// Deterministic scenery scatter (seeded, so every load looks the same):
// pines, rocks and lantern posts placed off the road.
function mulberry(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const scenery = [];
{
  const rnd = mulberry(20261223);
  for (let i = 0; i < 340; i++) {
    const x = -2250 + rnd() * 4500, y = -1875 + rnd() * 3750;
    let clear = true;
    for (let s = 0; s < SAMPLES; s += 6) {
      const p = centerline[s];
      if ((p.x - x) ** 2 + (p.y - y) ** 2 < (TRACK_WIDTH * 0.85) ** 2) {
        clear = false; break;
      }
    }
    if (!clear) continue;
    const kind = rnd();
    scenery.push({ x, y, s: 0.7 + rnd() * 0.9,
      kind: kind < 0.62 ? "pine" : kind < 0.85 ? "rock" : "bamboo" });
  }
}

// Lantern posts hugging both edges of the road — the night markers that
// make the racing line readable at speed.
export const lanterns = [];
for (let i = 0; i < SAMPLES; i += 18) {
  const side = (i / 18) % 2 === 0 ? 1 : -1;
  lanterns.push(pointAt(i, side * (TRACK_WIDTH / 2 + 26)));
}
