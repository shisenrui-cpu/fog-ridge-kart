// All drawing: the ink-wash night ridge, the lantern-lit road, karts with
// drift smoke and boost flames, and the HUD (position, lap, minimap, item).

import { centerline, scenery, lanterns, TRACK_WIDTH, SAMPLES } from "./track.js";
import { itemBoxes, inkSlicks, TALISMANS } from "./items.js";

export const VIEW_W = 1280, VIEW_H = 720;

function roadPath(ctx, width) {
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i += 3) {
    const p = centerline[i % SAMPLES];
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function drawScenery(ctx, cam, t) {
  for (const s of scenery) {
    if (Math.abs(s.x - cam.x) > 900 || Math.abs(s.y - cam.y) > 620) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.s, s.s);
    if (s.kind === "pine") {
      ctx.fillStyle = "rgba(6,26,24,0.9)";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, -34 + i * 16);
        ctx.lineTo(20 - i * 3, 6 + i * 12);
        ctx.lineTo(-20 + i * 3, 6 + i * 12);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#2b2118";
      ctx.fillRect(-2.5, 26, 5, 12);
    } else if (s.kind === "bamboo") {
      ctx.strokeStyle = "rgba(24,84,58,0.95)";
      ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 7, 26);
        ctx.quadraticCurveTo(i * 9, -8, i * 12, -38);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "rgba(52,60,86,0.95)";
      ctx.beginPath();
      ctx.moveTo(-22, 14); ctx.lineTo(-8, -14); ctx.lineTo(12, -20);
      ctx.lineTo(24, 8); ctx.lineTo(8, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(140,160,205,0.35)";
      ctx.beginPath();
      ctx.moveTo(-8, -14); ctx.lineTo(12, -20); ctx.lineTo(6, -2);
      ctx.lineTo(-12, 2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // Lantern posts with a warm halo.
  for (const l of lanterns) {
    if (Math.abs(l.x - cam.x) > 900 || Math.abs(l.y - cam.y) > 620) continue;
    const flicker = 0.85 + 0.15 * Math.sin(t * 7 + l.x * 0.05);
    const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 52 * flicker);
    g.addColorStop(0, "rgba(255,190,90,0.55)");
    g.addColorStop(1, "rgba(255,160,60,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(l.x, l.y, 52 * flicker, 0, 7); ctx.fill();
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(l.x - 1.5, l.y, 3, 16);
    ctx.fillStyle = "#ffb84d";
    ctx.beginPath(); ctx.ellipse(l.x, l.y - 4, 7, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(l.x - 4, l.y - 14, 8, 3);
    ctx.fillRect(l.x - 4, l.y + 4, 8, 3);
  }
}

export function drawKart(ctx, k, t) {
  ctx.save();
  ctx.translate(k.x, k.y);
  // Soft shadow
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(3, 6, 24, 15, 0, 0, 7); ctx.fill();
  ctx.rotate(k.angle);

  // Boost flames
  if (k.boostTime > 0) {
    const len = 34 + Math.sin(t * 40 + k.id) * 9;
    const g = ctx.createLinearGradient(-20, 0, -20 - len, 0);
    g.addColorStop(0, "rgba(255,230,160,0.95)");
    g.addColorStop(0.45, "rgba(255,140,50,0.85)");
    g.addColorStop(1, "rgba(230,57,70,0)");
    ctx.fillStyle = g;
    for (const oy of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(-19, oy - 5); ctx.lineTo(-20 - len, oy);
      ctx.lineTo(-19, oy + 5); ctx.closePath(); ctx.fill();
    }
  }
  // Wheels
  ctx.fillStyle = "#14161f";
  for (const [wx, wy] of [[13, -15], [13, 15], [-14, -16], [-14, 16]]) {
    ctx.beginPath(); ctx.roundRect(wx - 7, wy - 5, 14, 10, 3); ctx.fill();
  }
  // Body
  ctx.fillStyle = k.color;
  ctx.beginPath(); ctx.roundRect(-21, -14, 44, 28, 9); ctx.fill();
  ctx.fillStyle = k.accent;
  ctx.beginPath(); ctx.roundRect(6, -14, 17, 28, 8); ctx.fill();
  ctx.fillStyle = "rgba(10,12,24,0.85)";
  ctx.beginPath(); ctx.roundRect(-12, -9, 18, 18, 6); ctx.fill();
  // Driver helmet
  ctx.fillStyle = k.accent;
  ctx.beginPath(); ctx.arc(-3, 0, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(10,12,24,0.9)";
  ctx.beginPath(); ctx.roundRect(1, -6, 7, 12, 3); ctx.fill();
  // Rear wing
  ctx.fillStyle = k.color;
  ctx.beginPath(); ctx.roundRect(-26, -17, 7, 34, 3); ctx.fill();
  ctx.restore();

  // Jade shield bubble
  if (k.shieldTime > 0) {
    ctx.strokeStyle = "rgba(128,237,153,0.85)";
    ctx.fillStyle = "rgba(128,237,153,0.13)";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(k.x, k.y, 34 + Math.sin(t * 5) * 2, 0, 7);
    ctx.fill(); ctx.stroke();
  }
  // Name tag
  ctx.font = "bold 13px 'Segoe UI',sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(5,8,20,0.55)";
  const w = ctx.measureText(k.name).width + 12;
  ctx.beginPath(); ctx.roundRect(k.x - w / 2, k.y - 52, w, 19, 6); ctx.fill();
  ctx.fillStyle = k.id === 0 ? "#ffd166" : "#e8e4d8";
  ctx.fillText(k.name, k.x, k.y - 38);
}

export function drawWorld(ctx, state, t) {
  const cam = state.camera;
  // Night ridge ground: layered ink washes
  const bg = ctx.createRadialGradient(cam.x, cam.y, 100, cam.x, cam.y, 1100);
  bg.addColorStop(0, "#1d2a4d");
  bg.addColorStop(0.6, "#14203e");
  bg.addColorStop(1, "#0b1229");
  ctx.fillStyle = bg;
  ctx.fillRect(cam.x - VIEW_W / 2 - 60, cam.y - VIEW_H / 2 - 60, VIEW_W + 120, VIEW_H + 120);
  // Drifting fog banks
  ctx.fillStyle = "rgba(190,205,235,0.05)";
  for (let i = 0; i < 7; i++) {
    const fx = cam.x + ((i * 397 + t * 14) % 1500) - 750;
    const fy = cam.y + ((i * 263) % 800) - 400;
    ctx.beginPath(); ctx.ellipse(fx, fy, 300, 62, 0.2, 0, 7); ctx.fill();
  }

  drawScenery(ctx, cam, t);

  // Road: pale ink edge, dark slate surface, worn center dashes
  ctx.strokeStyle = "#c9b48a";
  roadPath(ctx, TRACK_WIDTH + 14);
  ctx.strokeStyle = "#2e3550";
  roadPath(ctx, TRACK_WIDTH);
  ctx.strokeStyle = "rgba(233,220,190,0.5)";
  ctx.setLineDash([26, 34]);
  ctx.lineDashOffset = -t * 0; // static dashes
  roadPath(ctx, 4);
  ctx.setLineDash([]);

  // Start / finish checker band + lantern gate
  const s0 = centerline[0];
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.ty, s0.tx));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 12; c++) {
      ctx.fillStyle = (r + c) % 2 ? "#10131f" : "#f2ead8";
      ctx.fillRect(-9 + r * 7, -TRACK_WIDTH / 2 + c * (TRACK_WIDTH / 12),
        7, TRACK_WIDTH / 12);
    }
  }
  ctx.restore();

  // Ink slicks
  for (const s of inkSlicks) {
    ctx.fillStyle = "rgba(12,10,26,0.88)";
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 26, 19, s.x * 0.01, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(199,125,255,0.5)";
    ctx.beginPath(); ctx.ellipse(s.x - 6, s.y - 4, 10, 6, 0.4, 0, 7); ctx.fill();
  }

  // Talisman boxes: floating paper charms
  for (const b of itemBoxes) {
    if (!b.active) continue;
    if (Math.abs(b.x - cam.x) > 820 || Math.abs(b.y - cam.y) > 540) continue;
    const bob = Math.sin(t * 3.2 + b.x * 0.03) * 4;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.rotate(Math.sin(t * 2 + b.y * 0.02) * 0.14);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    g.addColorStop(0, "rgba(255,209,102,0.5)");
    g.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill();
    ctx.fillStyle = "#f7e8b0";
    ctx.beginPath(); ctx.roundRect(-13, -19, 26, 38, 3); ctx.fill();
    ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-13, -19, 26, 38, 3); ctx.stroke();
    ctx.fillStyle = "#c0392b";
    ctx.font = "bold 19px serif";
    ctx.textAlign = "center";
    ctx.fillText("符", 0, 7);
    ctx.restore();
  }

  // Drift smoke particles
  for (const p of state.particles) {
    ctx.fillStyle = `rgba(210,218,240,${p.life * 0.35})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }

  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, t);

  // Player fog blindness overlay
  const me = state.karts[0];
  if (me.fogTime > 0) {
    ctx.fillStyle = "rgba(200,214,240,0.34)";
    ctx.fillRect(cam.x - VIEW_W / 2, cam.y - VIEW_H / 2, VIEW_W, VIEW_H);
  }
}

function fmtTime(sec) {
  if (!isFinite(sec)) return "--:--.-";
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

export function drawHUD(ctx, state) {
  const me = state.karts[0];
  const pos = state.positions.get(0);
  ctx.textAlign = "left";

  // Position + lap, top left
  ctx.fillStyle = "rgba(8,11,26,0.72)";
  ctx.beginPath(); ctx.roundRect(18, 16, 252, 104, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.5)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(18, 16, 252, 104, 12); ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.font = "900 52px 'Segoe UI',sans-serif";
  ctx.fillText(`${pos}`, 34, 76);
  ctx.font = "bold 22px 'Segoe UI',sans-serif";
  ctx.fillText(["st", "nd", "rd", "th", "th", "th"][pos - 1] + " / 6", 78, 76);
  ctx.fillStyle = "#f5ead2";
  ctx.font = "bold 21px 'Segoe UI',sans-serif";
  ctx.fillText(`LAP ${Math.min(me.lap, state.totalLaps)} / ${state.totalLaps}`, 34, 108);
  ctx.font = "15px 'Segoe UI',sans-serif";
  ctx.fillStyle = "#b9c4e4";
  ctx.fillText(`TIME ${fmtTime(state.raceTime)}   BEST ${fmtTime(me.bestLap)}`, 132, 46);

  // Standings tower, right
  ctx.fillStyle = "rgba(8,11,26,0.66)";
  ctx.beginPath(); ctx.roundRect(VIEW_W - 196, 16, 178, 34 + 6 * 27, 12); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 15px 'Segoe UI',sans-serif";
  ctx.fillText("STANDINGS", VIEW_W - 180, 40);
  state.standings.forEach((k, i) => {
    const y = 66 + i * 27;
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.roundRect(VIEW_W - 180, y - 13, 16, 16, 4); ctx.fill();
    ctx.fillStyle = k.id === 0 ? "#ffd166" : "#e8e4d8";
    ctx.font = `${k.id === 0 ? "bold " : ""}16px 'Segoe UI',sans-serif`;
    ctx.fillText(`${i + 1}. ${k.name}`, VIEW_W - 156, y);
    ctx.textAlign = "right";
    ctx.fillStyle = "#93a3cc";
    ctx.font = "13px 'Segoe UI',sans-serif";
    ctx.fillText(k.finished ? "FIN" : `L${Math.min(k.lap, state.totalLaps)}`,
      VIEW_W - 30, y);
    ctx.textAlign = "left";
  });

  // Minimap, bottom right
  const mx = VIEW_W - 252, my = VIEW_H - 252, ms = 0.059;
  ctx.fillStyle = "rgba(8,11,26,0.66)";
  ctx.beginPath(); ctx.roundRect(mx - 8, my - 8, 240, 240, 12); ctx.fill();
  ctx.strokeStyle = "rgba(201,180,138,0.85)";
  ctx.lineWidth = 7; ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i += 6) {
    const p = centerline[i % SAMPLES];
    const x = mx + 112 + p.x * ms, y = my + 112 + p.y * ms;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  for (const k of state.karts) {
    ctx.fillStyle = k.color;
    ctx.strokeStyle = "#0b1026"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx + 112 + k.x * ms, my + 112 + k.y * ms, k.id === 0 ? 6 : 4.5, 0, 7);
    ctx.fill(); ctx.stroke();
  }

  // Speed + drift charge, bottom left
  const kmh = Math.round(Math.abs(me.speed) * 0.42);
  ctx.fillStyle = "rgba(8,11,26,0.72)";
  ctx.beginPath(); ctx.roundRect(18, VIEW_H - 118, 236, 100, 12); ctx.fill();
  ctx.fillStyle = "#f5ead2";
  ctx.font = "900 46px 'Segoe UI',sans-serif";
  ctx.fillText(`${kmh}`, 34, VIEW_H - 58);
  ctx.font = "bold 16px 'Segoe UI',sans-serif";
  ctx.fillStyle = "#b9c4e4";
  ctx.fillText("km/h", 128, VIEW_H - 58);
  ctx.fillText(me.boostTime > 0 ? "BOOST!" : me.drifting ? "DRIFT CHARGE" : "DRIFT: SPACE + STEER",
    34, VIEW_H - 92);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(34, VIEW_H - 44, 200, 12, 6); ctx.fill();
  const charge = me.boostTime > 0 ? 1 : Math.min(1, me.driftCharge / 1.1);
  ctx.fillStyle = charge >= 0.5 ? "#ff9f43" : "#ffd166";
  if (charge > 0) {
    ctx.beginPath(); ctx.roundRect(34, VIEW_H - 44, 200 * charge, 12, 6); ctx.fill();
  }

  // Talisman slot, bottom center
  const sx = VIEW_W / 2 - 118;
  ctx.fillStyle = "rgba(8,11,26,0.72)";
  ctx.beginPath(); ctx.roundRect(sx, VIEW_H - 92, 236, 74, 12); ctx.fill();
  if (me.item) {
    const tal = TALISMANS[me.item];
    ctx.fillStyle = "#f7e8b0";
    ctx.beginPath(); ctx.roundRect(sx + 16, VIEW_H - 82, 34, 54, 4); ctx.fill();
    ctx.fillStyle = "#c0392b";
    ctx.font = "bold 26px serif"; ctx.textAlign = "center";
    ctx.fillText(tal.glyph, sx + 33, VIEW_H - 46);
    ctx.textAlign = "left";
    ctx.fillStyle = tal.color;
    ctx.font = "bold 19px 'Segoe UI',sans-serif";
    ctx.fillText(tal.label, sx + 62, VIEW_H - 56);
    ctx.fillStyle = "#b9c4e4";
    ctx.font = "14px 'Segoe UI',sans-serif";
    ctx.fillText("press E to use", sx + 62, VIEW_H - 34);
  } else {
    ctx.fillStyle = "#93a3cc";
    ctx.font = "16px 'Segoe UI',sans-serif";
    ctx.fillText("Drive through a 符 talisman box", sx + 22, VIEW_H - 48);
  }

  // Center banner (countdown / lap / finish messages)
  if (state.banner && state.bannerTime > 0) {
    ctx.textAlign = "center";
    ctx.font = "900 84px 'Segoe UI',sans-serif";
    ctx.fillStyle = "rgba(5,8,20,0.55)";
    ctx.fillText(state.banner, VIEW_W / 2 + 3, 243);
    ctx.fillStyle = "#ffd166";
    ctx.fillText(state.banner, VIEW_W / 2, 240);
    ctx.textAlign = "left";
  }
}

export function drawTitle(ctx, state, t) {
  // Overlay only — caller draws the world (translated) first.
  ctx.fillStyle = "rgba(6,9,24,0.42)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "900 92px 'Segoe UI',sans-serif";
  ctx.shadowColor = "rgba(255,150,50,0.8)"; ctx.shadowBlur = 34;
  ctx.fillText("FOG RIDGE KART", VIEW_W / 2, 196);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#f5ead2";
  ctx.font = "600 34px serif";
  ctx.fillText("山 海 雾 岭 夜 赛", VIEW_W / 2, 252);
  ctx.font = "20px 'Segoe UI',sans-serif";
  ctx.fillStyle = "#d7def5";
  ctx.fillText("3 laps · 5 rivals · drift to charge your boost · talismans turn races around",
    VIEW_W / 2, 302);

  // Controls card
  ctx.fillStyle = "rgba(8,11,26,0.78)";
  ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 330, 356, 660, 196, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.55)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 330, 356, 660, 196, 16); ctx.stroke();
  ctx.font = "19px 'Segoe UI',sans-serif";
  ctx.fillStyle = "#f5ead2";
  const lines = [
    "Drive ............  W A S D  /  Arrow keys",
    "Drift boost ......  hold SPACE while steering, release to boost",
    "Talisman .........  drive through 符 boxes, press E to use",
    "风 Wind Boost    护 Jade Shield    雾 Ridge Fog    墨 Ink Slick",
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 402 + i * 40));

  const pulse = 0.75 + 0.25 * Math.sin(t * 4);
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = "900 34px 'Segoe UI',sans-serif";
  ctx.fillText("▶  PRESS ENTER OR CLICK TO RACE", VIEW_W / 2, 630);
  ctx.textAlign = "left";
}

export function drawResults(ctx, state, t) {
  ctx.fillStyle = "rgba(6,9,24,0.62)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const me = state.karts[0];
  const pos = state.finalPosition;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "900 76px 'Segoe UI',sans-serif";
  ctx.fillText(pos === 1 ? "🏮 YOU WIN THE RIDGE!" : `FINISHED ${pos}${["st","nd","rd","th","th","th"][pos-1]}`,
    VIEW_W / 2, 150);
  ctx.fillStyle = "#f5ead2";
  ctx.font = "22px 'Segoe UI',sans-serif";
  ctx.fillText(`Race time ${fmtTime(me.finishTime)}   ·   Best lap ${fmtTime(me.bestLap)}`,
    VIEW_W / 2, 196);

  ctx.fillStyle = "rgba(8,11,26,0.85)";
  ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 300, 232, 600, 330, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.55)";
  ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 300, 232, 600, 330, 16); ctx.stroke();
  state.standings.forEach((k, i) => {
    const y = 288 + i * 48;
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 262, y - 24, 30, 30, 7); ctx.fill();
    ctx.textAlign = "left";
    ctx.fillStyle = k.id === 0 ? "#ffd166" : "#e8e4d8";
    ctx.font = `${k.id === 0 ? "bold " : ""}26px 'Segoe UI',sans-serif`;
    ctx.fillText(`${i + 1}.  ${k.name}`, VIEW_W / 2 - 214, y);
    ctx.textAlign = "right";
    ctx.fillStyle = "#b9c4e4";
    ctx.font = "20px 'Segoe UI',sans-serif";
    ctx.fillText(k.finished ? fmtTime(k.finishTime) : `lap ${Math.min(k.lap, state.totalLaps)}`,
      VIEW_W / 2 + 262, y);
    ctx.textAlign = "center";
  });
  const pulse = 0.75 + 0.25 * Math.sin(t * 4);
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = "900 30px 'Segoe UI',sans-serif";
  ctx.fillText("PRESS ENTER TO RACE AGAIN", VIEW_W / 2, 640);
  ctx.textAlign = "left";
}
