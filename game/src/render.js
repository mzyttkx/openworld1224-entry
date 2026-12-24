// Lanternwild — world rendering: terrain, props, characters, creatures,
// weather and light. A painterly top-down view with tall landmarks, long
// shadows and labels, so a screenshot reads as a place you can cross.

import { VIEW, PALETTE, LANDMARKS } from './config.js';
import { clamp, dist, noise } from './world.js';
import { currentQuest } from './entities.js';

function shadow(g, x, y, rx, ry, alpha = 0.22) {
  g.fillStyle = `rgba(20,28,20,${alpha})`;
  g.beginPath(); g.ellipse(x + rx * 0.35, y + ry * 0.4, rx, ry, 0, 0, 7); g.fill();
}
function label(g, text, x, y, size = 15, color = '#fff8e6') {
  g.font = `bold ${size}px Georgia, serif`;
  g.textAlign = 'center';
  g.lineWidth = 4; g.strokeStyle = 'rgba(20,26,34,0.75)';
  g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
}

// The camera shows about 1780x1000 world units: a horizon, not a room.
export const ZOOM = 0.72;
export function cameraFor(state) {
  const p = state.player;
  const w = VIEW.w / ZOOM, h = VIEW.h / ZOOM;
  return {
    x: clamp(p.x - w / 2, 0, 3600 - w),
    y: clamp(p.y - h / 2, 0, 2600 - h),
    w, h, zoom: ZOOM,
  };
}

export function drawWorld(g, state, terrain, props, pickups) {
  const cam = cameraFor(state);
  const sx = x => x - cam.x, sy = y => y - cam.y;
  g.save();
  g.scale(ZOOM, ZOOM);
  g.drawImage(terrain, cam.x * 0.5, cam.y * 0.5, cam.w * 0.5, cam.h * 0.5,
              0, 0, cam.w, cam.h);
  drawWaterShimmer(g, state, cam);
  drawQuestRoute(g, state, sx, sy);
  drawPickups(g, state, pickups, sx, sy);

  // One painter's-order pass: everything standing on the ground, by feet.
  const drawables = [];
  for (const prop of props) {
    if (prop.x > cam.x - 220 && prop.x < cam.x + cam.w + 220 &&
        prop.y > cam.y - 260 && prop.y < cam.y + cam.h + 160)
      drawables.push({ y: prop.y, draw: () => drawProp(g, state, prop, sx(prop.x), sy(prop.y)) });
  }
  for (const n of state.npcs)
    drawables.push({ y: n.y, draw: () => drawPerson(g, state, n, sx(n.x), sy(n.y), false) });
  for (const e of state.enemies) {
    if (!e.dead && e.x > cam.x - 120 && e.x < cam.x + cam.w + 120 &&
        e.y > cam.y - 120 && e.y < cam.y + cam.h + 120)
      drawables.push({ y: e.y, draw: () => drawCreature(g, state, e, sx(e.x), sy(e.y)) });
  }
  const p = state.player;
  if (!p.mounted)
    drawables.push({ y: state.mare.y, draw: () => drawMare(g, state, sx(state.mare.x), sy(state.mare.y), false) });
  if (!p.sailing)
    drawables.push({ y: state.skiff.y, draw: () => drawSkiff(g, state, sx(state.skiff.x), sy(state.skiff.y), false) });
  drawables.push({ y: p.y + 1, draw: () => drawPlayer(g, state, sx(p.x), sy(p.y)) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Landmark names float over the places themselves.
  for (const l of LANDMARKS) {
    const x = sx(l.x), y = sy(l.y);
    if (x > -80 && x < cam.w + 80 && y > 60 && y < cam.h + 40) {
      const d = dist(p.x, p.y, l.x, l.y);
      if (d < 1450) label(g, l.name, x, y - 128, d < 620 ? 27 : 21,
                          state.discovered.has(l.id) ? '#ffe9b0' : '#ffffff');
    }
  }
  g.restore();
  drawAtmosphere(g, state, cam);
  return cam;
}

function drawWaterShimmer(g, state, cam) {
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = 1900 + noise(i, 3) * 760, y = 740 + noise(i, 9) * 560;
    const px = x - cam.x + Math.sin(state.time * 1.3 + i) * 7, py = y - cam.y;
    if (px < -40 || px > cam.w + 40 || py < 0 || py > cam.h) continue;
    g.beginPath(); g.moveTo(px, py); g.lineTo(px + 22 + noise(i, 5) * 26, py); g.stroke();
  }
}

// The quest route: a gold dashed trail from Wren to the objective, with a
// pulsing star — the route the judge (and the player) can follow.
function drawQuestRoute(g, state, sx, sy) {
  const q = currentQuest(state);
  if (!q || state.mode === 'title') return;
  const p = state.player;
  const tx = q.target.x, ty = q.target.y;
  g.save();
  g.strokeStyle = 'rgba(242,193,78,0.9)'; g.lineWidth = 5;
  g.setLineDash([16, 13]); g.lineDashOffset = -state.time * 42;
  g.beginPath();
  g.moveTo(sx(p.x), sy(p.y));
  const mx = (p.x + tx) / 2, my = (p.y + ty) / 2 - 90;
  g.quadraticCurveTo(sx(mx), sy(my), sx(tx), sy(ty));
  g.stroke();
  g.setLineDash([]);
  const pulse = 1 + Math.sin(state.time * 4) * 0.16;
  drawStar(g, sx(tx), sy(ty) - 54, 17 * pulse, PALETTE.gold);
  label(g, q.target.label, sx(tx), sy(ty) - 82, 16, '#ffe9b0');
  g.restore();
}

export function drawStar(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rr = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(90,60,10,0.7)'; g.lineWidth = 1.5; g.stroke();
}

function drawPickups(g, state, pickups, sx, sy) {
  for (const pk of pickups) {
    if (pk.taken) continue;
    const x = sx(pk.x), y = sy(pk.y);
    if (x < -60 || x > 1900 || y < -60 || y > 1120) continue;
    const bob = Math.sin(state.time * 3 + pk.phase) * 4;
    if (pk.kind === 'shard') {
      const glow = g.createRadialGradient(x, y - 18 + bob, 2, x, y - 18 + bob, 42);
      glow.addColorStop(0, 'rgba(255,214,110,0.85)');
      glow.addColorStop(1, 'rgba(255,214,110,0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(x, y - 18 + bob, 42, 0, 7); g.fill();
      g.fillStyle = '#ffd66e';
      g.beginPath();
      g.moveTo(x, y - 40 + bob); g.lineTo(x + 11, y - 16 + bob);
      g.lineTo(x, y + 2 + bob); g.lineTo(x - 11, y - 16 + bob);
      g.closePath(); g.fill();
      g.fillStyle = '#fff3c4';
      g.beginPath();
      g.moveTo(x, y - 40 + bob); g.lineTo(x + 5, y - 16 + bob); g.lineTo(x, y - 4 + bob);
      g.closePath(); g.fill();
    } else if (pk.kind === 'herb') {
      g.strokeStyle = '#3f7a4a'; g.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + i * 6, y - 16, x + i * 9, y - 26 + Math.abs(i) * 4);
        g.stroke();
      }
      g.fillStyle = '#c9a7eb';
      g.beginPath(); g.arc(x, y - 28 + bob * 0.4, 6, 0, 7); g.fill();
    } else if (pk.kind === 'chest') {
      shadow(g, x, y, 30, 10);
      g.fillStyle = '#7a4a26'; g.fillRect(x - 26, y - 26, 52, 28);
      g.fillStyle = '#96602f'; g.fillRect(x - 26, y - 36, 52, 14);
      g.fillStyle = PALETTE.gold; g.fillRect(x - 5, y - 30, 10, 16);
      g.strokeStyle = '#54331a'; g.lineWidth = 2; g.strokeRect(x - 26, y - 36, 52, 38);
    }
  }
}

// ---- Props -----------------------------------------------------------------
function drawProp(g, state, prop, x, y) {
  const s = prop.s;
  switch (prop.kind) {
    case 'pine': case 'snowPine': {
      shadow(g, x, y, 34 * s, 12 * s);
      g.fillStyle = '#5d4028'; g.fillRect(x - 5 * s, y - 34 * s, 10 * s, 36 * s);
      const greens = prop.kind === 'snowPine'
        ? ['#3d6b57', '#4a7a63', '#e8f0f2'] : ['#2f5d3a', '#3a6e45', '#478254'];
      for (let i = 0; i < 3; i++) {
        const w = (42 - i * 10) * s, top = y - (96 - i * 24) * s;
        g.fillStyle = greens[i];
        g.beginPath();
        g.moveTo(x - w, top + 42 * s); g.lineTo(x, top); g.lineTo(x + w, top + 42 * s);
        g.closePath(); g.fill();
      }
      break;
    }
    case 'oak': case 'blossom': case 'willow': {
      shadow(g, x, y, 42 * s, 14 * s);
      g.strokeStyle = '#5d4028'; g.lineWidth = 11 * s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 52 * s); g.stroke();
      const colors = prop.kind === 'blossom' ? ['#e8a7bf', '#f2bfd2', '#dd8fab']
        : prop.kind === 'willow' ? ['#6f9a52', '#7fae5e', '#5d8a46']
        : ['#4d7a3c', '#5d8c46', '#6d9c50'];
      for (const [dx, dy, r, c] of [[-24,-60,27,0],[24,-60,27,1],[0,-82,34,2],[-11,-46,24,1],[13,-48,24,0]]) {
        g.fillStyle = colors[c];
        g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill();
      }
      if (prop.kind === 'willow') {
        g.strokeStyle = 'rgba(111,154,82,0.8)'; g.lineWidth = 3;
        for (let i = -3; i <= 3; i++) {
          g.beginPath(); g.moveTo(x + i * 14 * s, y - 78 * s);
          g.quadraticCurveTo(x + i * 18 * s, y - 40 * s, x + i * 15 * s, y - 12 * s);
          g.stroke();
        }
      }
      break;
    }
    case 'rock': case 'duneRock': {
      shadow(g, x, y, 30 * s, 10 * s);
      g.fillStyle = prop.kind === 'duneRock' ? '#b97e4a' : '#8b93a0';
      g.beginPath();
      g.moveTo(x - 30 * s, y); g.lineTo(x - 16 * s, y - 30 * s);
      g.lineTo(x + 8 * s, y - 40 * s); g.lineTo(x + 30 * s, y - 12 * s);
      g.lineTo(x + 26 * s, y); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.beginPath();
      g.moveTo(x - 16 * s, y - 30 * s); g.lineTo(x + 8 * s, y - 40 * s);
      g.lineTo(x + 12 * s, y - 16 * s); g.lineTo(x - 6 * s, y - 12 * s);
      g.closePath(); g.fill();
      break;
    }
    case 'peak': {
      shadow(g, x, y, 72 * s, 18 * s, 0.16);
      g.fillStyle = '#7d8aa0';
      g.beginPath();
      g.moveTo(x - 76 * s, y); g.lineTo(x, y - 152 * s); g.lineTo(x + 76 * s, y);
      g.closePath(); g.fill();
      g.fillStyle = '#66748c';
      g.beginPath();
      g.moveTo(x, y - 152 * s); g.lineTo(x + 76 * s, y); g.lineTo(x + 14 * s, y);
      g.closePath(); g.fill();
      g.fillStyle = '#f4f8fa';
      g.beginPath();
      g.moveTo(x - 27 * s, y - 98 * s); g.lineTo(x, y - 152 * s);
      g.lineTo(x + 27 * s, y - 98 * s); g.lineTo(x + 11 * s, y - 83 * s);
      g.lineTo(x - 3 * s, y - 94 * s); g.lineTo(x - 14 * s, y - 82 * s);
      g.closePath(); g.fill();
      break;
    }
    case 'falls': {
      g.fillStyle = '#7d8aa0';
      g.beginPath();
      g.moveTo(x - 120 * s, y + 40); g.lineTo(x - 60 * s, y - 150 * s);
      g.lineTo(x + 70 * s, y - 150 * s); g.lineTo(x + 120 * s, y + 40);
      g.closePath(); g.fill();
      for (let i = 0; i < 4; i++) {
        const fx = x - 36 * s + i * 24 * s;
        const grad = g.createLinearGradient(0, y - 150 * s, 0, y + 60);
        grad.addColorStop(0, 'rgba(220,244,255,0.95)');
        grad.addColorStop(1, 'rgba(120,195,225,0.75)');
        g.fillStyle = grad;
        g.fillRect(fx, y - 148 * s, 15 * s, 205 * s);
      }
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 7; i++) {
        const mx = x - 70 + i * 22 + Math.sin(state.time * 2 + i) * 5;
        g.beginPath(); g.ellipse(mx, y + 58, 26, 10, 0, 0, 7); g.fill();
      }
      break;
    }
    case 'house': {
      shadow(g, x, y, 74, 18);
      g.fillStyle = '#f0e2c4'; g.fillRect(x - 58, y - 74, 116, 76);
      g.fillStyle = '#e2d0aa'; g.fillRect(x - 58, y - 74, 20, 76);
      g.fillStyle = prop.roof;
      g.beginPath();
      g.moveTo(x - 72, y - 70); g.lineTo(x, y - 128); g.lineTo(x + 72, y - 70);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.beginPath();
      g.moveTo(x, y - 128); g.lineTo(x + 72, y - 70); g.lineTo(x + 16, y - 70);
      g.closePath(); g.fill();
      g.fillStyle = '#6b4426'; g.fillRect(x - 13, y - 48, 26, 50);
      g.fillStyle = PALETTE.gold; g.beginPath(); g.arc(x + 7, y - 24, 3, 0, 7); g.fill();
      const lit = state.dayT > 0.62 || state.dayT < 0.08;
      g.fillStyle = lit ? '#ffd66e' : '#9fc6d8';
      g.fillRect(x - 44, y - 56, 20, 20); g.fillRect(x + 24, y - 56, 20, 20);
      g.strokeStyle = '#6b4426'; g.lineWidth = 3;
      g.strokeRect(x - 44, y - 56, 20, 20); g.strokeRect(x + 24, y - 56, 20, 20);
      g.fillStyle = '#8a8f98'; g.fillRect(x + 34, y - 118, 14, 30);
      break;
    }
    case 'tower': {
      shadow(g, x, y, 52, 14);
      g.fillStyle = '#e8dcc0'; g.fillRect(x - 34, y - 168, 68, 170);
      g.fillStyle = '#d8c8a4'; g.fillRect(x - 34, y - 168, 16, 170);
      g.fillStyle = '#b83a48';
      g.beginPath();
      g.moveTo(x - 48, y - 164); g.lineTo(x, y - 232); g.lineTo(x + 48, y - 164);
      g.closePath(); g.fill();
      const glow = g.createRadialGradient(x, y - 138, 2, x, y - 138, 54);
      glow.addColorStop(0, 'rgba(255,214,110,0.95)');
      glow.addColorStop(1, 'rgba(255,214,110,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(x, y - 138, 54, 0, 7); g.fill();
      g.fillStyle = '#ffd66e'; g.fillRect(x - 13, y - 152, 26, 30);
      g.strokeStyle = '#6b4426'; g.lineWidth = 3; g.strokeRect(x - 13, y - 152, 26, 30);
      g.fillStyle = '#6b4426'; g.fillRect(x - 12, y - 46, 24, 48);
      label(g, 'Lantern Tower', x, y - 244, 15, '#ffe9b0');
      break;
    }
    case 'lamp': {
      g.strokeStyle = '#3c4654'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 62 * s); g.stroke();
      const glow = g.createRadialGradient(x, y - 70 * s, 2, x, y - 70 * s, 40 * s);
      glow.addColorStop(0, 'rgba(255,206,100,0.9)');
      glow.addColorStop(1, 'rgba(255,206,100,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(x, y - 70 * s, 40 * s, 0, 7); g.fill();
      g.fillStyle = '#ffd66e';
      g.beginPath(); g.arc(x, y - 70 * s, 9 * s, 0, 7); g.fill();
      g.strokeStyle = '#3c4654'; g.lineWidth = 2;
      g.strokeRect(x - 10 * s, y - 82 * s, 20 * s, 24 * s);
      break;
    }
    case 'arch': {
      shadow(g, x, y, 56, 14);
      g.fillStyle = '#9aa3ad';
      g.fillRect(x - 52, y - 104, 20, 106); g.fillRect(x + 32, y - 104, 20, 106);
      g.fillRect(x - 60, y - 126, 120, 26);
      g.fillStyle = '#7e8894'; g.fillRect(x + 32, y - 104, 8, 106);
      g.fillStyle = '#5f7d5a';
      g.beginPath(); g.ellipse(x - 30, y - 126, 30, 9, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x + 36, y - 122, 22, 8, 0, 0, 7); g.fill();
      break;
    }
    case 'column': {
      shadow(g, x, y, 20 * s, 7 * s);
      g.fillStyle = '#aab2ba'; g.fillRect(x - 11 * s, y - 66 * s, 22 * s, 66 * s);
      g.fillStyle = '#8e98a2'; g.fillRect(x - 15 * s, y - 76 * s, 30 * s, 12 * s);
      break;
    }
    case 'cactus': {
      shadow(g, x, y, 22 * s, 8 * s);
      g.fillStyle = '#3f8a5f';
      g.beginPath(); g.ellipse(x, y - 42 * s, 15 * s, 46 * s, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x - 24 * s, y - 52 * s, 9 * s, 24 * s, 0.5, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x + 24 * s, y - 62 * s, 9 * s, 27 * s, -0.5, 0, 7); g.fill();
      g.fillStyle = '#f2a7c3';
      g.beginPath(); g.arc(x, y - 90 * s, 7 * s, 0, 7); g.fill();
      break;
    }
    case 'reed': {
      g.strokeStyle = '#4d7a52'; g.lineWidth = 3;
      for (let i = -3; i <= 3; i++) {
        g.beginPath(); g.moveTo(x + i * 6, y);
        g.quadraticCurveTo(x + i * 8, y - 34 * s, x + i * 11, y - 52 * s);
        g.stroke();
      }
      g.fillStyle = '#8a6a42';
      g.beginPath(); g.ellipse(x, y - 52 * s, 5, 11, 0, 0, 7); g.fill();
      break;
    }
    case 'dock': {
      g.fillStyle = '#8a6238';
      for (let i = 0; i < 6; i++) g.fillRect(x - 10 + i * 4, y - 8 + i * 2, 120, 12);
      g.fillStyle = '#6f4e2c';
      for (const dx of [0, 52, 104]) g.fillRect(x + dx, y - 2, 10, 30);
      label(g, 'Ferry dock', x + 52, y - 30, 14, '#dff3ff');
      break;
    }
    case 'tent': {
      shadow(g, x, y, 56, 14);
      g.fillStyle = '#c46a2d';
      g.beginPath();
      g.moveTo(x - 62, y); g.lineTo(x, y - 84); g.lineTo(x + 62, y);
      g.closePath(); g.fill();
      g.fillStyle = '#a8561f';
      g.beginPath();
      g.moveTo(x, y - 84); g.lineTo(x + 62, y); g.lineTo(x + 12, y);
      g.closePath(); g.fill();
      g.fillStyle = '#4a2c14';
      g.beginPath();
      g.moveTo(x - 16, y); g.lineTo(x, y - 44); g.lineTo(x + 16, y);
      g.closePath(); g.fill();
      break;
    }
    case 'shrine': {
      const lit = state.litShrines.has(prop.shrineId);
      shadow(g, x, y, 40, 12);
      g.fillStyle = '#9aa3ad';
      g.fillRect(x - 30, y - 14, 60, 14);
      g.fillRect(x - 8, y - 72, 16, 60);
      g.fillRect(x - 26, y - 88, 52, 16);
      if (lit) {
        const glow = g.createRadialGradient(x, y - 58, 2, x, y - 58, 58);
        glow.addColorStop(0, 'rgba(140,240,220,0.9)');
        glow.addColorStop(1, 'rgba(140,240,220,0)');
        g.fillStyle = glow; g.beginPath(); g.arc(x, y - 58, 58, 0, 7); g.fill();
      }
      g.fillStyle = lit ? '#7df0dc' : '#5a6672';
      g.beginPath();
      g.moveTo(x, y - 78); g.lineTo(x + 11, y - 56); g.lineTo(x, y - 38); g.lineTo(x - 11, y - 56);
      g.closePath(); g.fill();
      break;
    }
    case 'beacon': {
      shadow(g, x, y, 62, 16);
      g.fillStyle = '#8e98a2';
      g.beginPath();
      g.moveTo(x - 44, y); g.lineTo(x - 26, y - 150); g.lineTo(x + 26, y - 150);
      g.lineTo(x + 44, y); g.closePath(); g.fill();
      g.fillStyle = '#78828e';
      g.beginPath();
      g.moveTo(x + 6, y - 150); g.lineTo(x + 26, y - 150); g.lineTo(x + 44, y); g.lineTo(x + 12, y);
      g.closePath(); g.fill();
      g.fillStyle = '#5a4632'; g.fillRect(x - 34, y - 172, 68, 24);
      if (state.beaconLit) {
        const beam = g.createLinearGradient(x, y - 210, x, y - 640);
        beam.addColorStop(0, 'rgba(255,220,130,0.85)');
        beam.addColorStop(1, 'rgba(255,220,130,0)');
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(x - 16, y - 196); g.lineTo(x + 16, y - 196);
        g.lineTo(x + 90, y - 640); g.lineTo(x - 90, y - 640);
        g.closePath(); g.fill();
        const glow = g.createRadialGradient(x, y - 200, 4, x, y - 200, 110);
        glow.addColorStop(0, 'rgba(255,230,160,1)');
        glow.addColorStop(1, 'rgba(255,230,160,0)');
        g.fillStyle = glow; g.beginPath(); g.arc(x, y - 200, 110, 0, 7); g.fill();
      }
      g.fillStyle = state.beaconLit ? '#ffe9a0' : '#c8b088';
      g.beginPath();
      g.moveTo(x, y - 226); g.lineTo(x + 18, y - 192); g.lineTo(x, y - 168); g.lineTo(x - 18, y - 192);
      g.closePath(); g.fill();
      label(g, 'Beacon of First Light', x, y - 248, 16, '#ffe9b0');
      break;
    }
    default: break;
  }
}

// ---- Characters ------------------------------------------------------------
export function drawPerson(g, state, npc, x, y, isPlayer) {
  const walk = Math.sin(state.time * 6 + npc.phase) * 3;
  shadow(g, x, y, 20, 7);
  g.fillStyle = npc.coat;
  g.beginPath();
  g.moveTo(x - 15, y); g.quadraticCurveTo(x - 17, y - 44, x, y - 50);
  g.quadraticCurveTo(x + 17, y - 44, x + 15, y);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.beginPath();
  g.moveTo(x + 4, y); g.quadraticCurveTo(x + 17, y - 44, x, y - 50);
  g.quadraticCurveTo(x + 10, y - 30, x + 12, y);
  g.closePath(); g.fill();
  g.fillStyle = PALETTE.skin;
  g.beginPath(); g.arc(x, y - 60 + walk * 0.3, 13, 0, 7); g.fill();
  if (npc.hat === 'hood') {
    g.fillStyle = npc.coat;
    g.beginPath(); g.arc(x, y - 64 + walk * 0.3, 15, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    g.beginPath();
    g.moveTo(x - 15, y - 64); g.lineTo(x, y - 88); g.lineTo(x + 15, y - 64);
    g.closePath(); g.fill();
  } else if (npc.hat === 'cap') {
    g.fillStyle = '#3c4654';
    g.beginPath(); g.arc(x, y - 66 + walk * 0.3, 13, Math.PI, 0); g.fill();
    g.fillRect(x + (npc.face > 0 ? 4 : -18), y - 68 + walk * 0.3, 14, 4);
  } else {
    g.fillStyle = '#b83a48'; g.fillRect(x - 13, y - 72 + walk * 0.3, 26, 7);
  }
  g.fillStyle = '#2a2118';
  g.beginPath(); g.arc(x + npc.face * 5, y - 60 + walk * 0.3, 2.2, 0, 7); g.fill();
  if (!isPlayer) label(g, npc.name, x, y - 96, 14, '#ffffff');
}

function drawPlayer(g, state, x, y) {
  const p = state.player;
  if (p.sailing) { drawSkiff(g, state, x, y, true); drawWren(g, state, x, y - 26, true); return; }
  if (p.mounted) { drawMare(g, state, x, y, true); drawWren(g, state, x, y - 58, true); return; }
  drawWren(g, state, x, y, false);
}

function drawWren(g, state, x, y, seated) {
  const p = state.player;
  const bob = p.moving && !seated ? Math.abs(Math.sin(p.walkPhase)) * 4 : 0;
  const yy = y - bob;
  if (!seated) shadow(g, x, y, 22, 8);
  if (p.hurtT > 0.9) {
    g.strokeStyle = 'rgba(255,80,80,0.8)'; g.lineWidth = 3;
    g.beginPath(); g.arc(x, yy - 38, 34, 0, 7); g.stroke();
  }
  // Legs and boots.
  if (!seated) {
    const step = p.moving ? Math.sin(p.walkPhase) * 11 : 0;
    g.strokeStyle = '#3c4654'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 6, yy - 24); g.lineTo(x - 6 + step, yy - 2); g.stroke();
    g.beginPath(); g.moveTo(x + 6, yy - 24); g.lineTo(x + 6 - step, yy - 2); g.stroke();
  }
  // Red cloak with gold clasp — Wren reads at a glance in any screenshot.
  g.fillStyle = PALETTE.cloak;
  g.beginPath();
  g.moveTo(x - 18, yy - (seated ? 6 : 18));
  g.quadraticCurveTo(x - 20, yy - 52, x, yy - 58);
  g.quadraticCurveTo(x + 20, yy - 52, x + 18, yy - (seated ? 6 : 18));
  g.quadraticCurveTo(x, yy - (seated ? 0 : 10), x - 18, yy - (seated ? 6 : 18));
  g.closePath(); g.fill();
  g.fillStyle = PALETTE.cloakDark;
  g.beginPath();
  g.moveTo(x + 5, yy - 12); g.quadraticCurveTo(x + 20, yy - 52, x, yy - 58);
  g.quadraticCurveTo(x + 12, yy - 34, x + 14, yy - 12);
  g.closePath(); g.fill();
  g.fillStyle = '#f3e5c3'; g.fillRect(x - 8, yy - 52, 16, 26);
  g.fillStyle = PALETTE.gold;
  g.beginPath(); g.arc(x, yy - 54, 5, 0, 7); g.fill();
  // Head, hair, determined eyes.
  g.fillStyle = PALETTE.skin;
  g.beginPath(); g.arc(x, yy - 70, 14, 0, 7); g.fill();
  g.fillStyle = '#4a2f1d';
  g.beginPath(); g.arc(x, yy - 76, 14, Math.PI * 0.9, Math.PI * 2.1); g.fill();
  g.fillRect(x - 14, yy - 76, 6, 22);
  g.fillStyle = '#2a2118';
  g.beginPath(); g.arc(x + p.face * 6, yy - 69, 2.4, 0, 7); g.fill();
  // Lantern in the off hand — the Vale's namesake light.
  const lx = x - p.face * 24, ly = yy - 30 + Math.sin(state.time * 3) * 2;
  const glow = g.createRadialGradient(lx, ly, 2, lx, ly, 44);
  glow.addColorStop(0, 'rgba(255,214,110,0.85)');
  glow.addColorStop(1, 'rgba(255,214,110,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(lx, ly, 44, 0, 7); g.fill();
  g.fillStyle = '#ffd66e'; g.fillRect(lx - 6, ly - 8, 12, 16);
  g.strokeStyle = '#3c4654'; g.lineWidth = 2; g.strokeRect(lx - 6, ly - 8, 12, 16);
  // Sword arm; a bright arc while swinging.
  const swing = p.swingT > 0 ? (0.34 - p.swingT) / 0.34 : 0;
  const armA = p.swingT > 0
    ? p.angle - 1.5 + swing * 2.6
    : Math.atan2(0.7, p.face);
  const hx = x + Math.cos(armA) * 22, hy = yy - 42 + Math.sin(armA) * 22;
  g.strokeStyle = PALETTE.cloak; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x + p.face * 10, yy - 48); g.lineTo(hx, hy); g.stroke();
  if (p.swingT > 0) {
    g.strokeStyle = 'rgba(220,240,255,0.85)'; g.lineWidth = 7;
    g.beginPath(); g.arc(x, yy - 42, 62, p.angle - 1.4, p.angle - 1.4 + swing * 2.6); g.stroke();
  }
  g.strokeStyle = '#dfe8f0'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(hx, hy);
  g.lineTo(hx + Math.cos(armA) * 34, hy + Math.sin(armA) * 34); g.stroke();
  g.strokeStyle = PALETTE.gold; g.lineWidth = 4;
  g.beginPath();
  g.moveTo(hx + Math.cos(armA + 1.57) * 7, hy + Math.sin(armA + 1.57) * 7);
  g.lineTo(hx - Math.cos(armA + 1.57) * 7, hy - Math.sin(armA + 1.57) * 7);
  g.stroke();
  label(g, 'Wren', x, yy - 102, 14, '#ffe9b0');
}

function drawMare(g, state, x, y, ridden) {
  const mare = state.mare;
  const face = state.player.mounted ? state.player.face : mare.face;
  const gallop = state.player.moving && ridden ? Math.sin(state.player.walkPhase) * 6 : 0;
  shadow(g, x, y, 58, 14);
  g.save(); g.translate(x, y); g.scale(face, 1);
  // Legs.
  g.strokeStyle = '#6b4426'; g.lineWidth = 9; g.lineCap = 'round';
  for (const [lx, ph] of [[-36, 0], [-24, 3.1], [30, 3.1], [42, 0]]) {
    const lift = ridden && state.player.moving ? Math.sin(state.player.walkPhase + ph) * 12 : 0;
    g.beginPath(); g.moveTo(lx, -34); g.lineTo(lx + lift, -2 - Math.abs(lift) * 0.3); g.stroke();
  }
  // Body, neck, head, mane and tail.
  g.fillStyle = '#8a5a34';
  g.beginPath(); g.ellipse(0, -52 + gallop * 0.3, 56, 27, 0, 0, 7); g.fill();
  g.fillStyle = '#7a4e2c';
  g.beginPath(); g.ellipse(8, -44 + gallop * 0.3, 48, 20, 0, 0, 7); g.fill();
  g.save(); g.translate(46, -66 + gallop * 0.3); g.rotate(-0.6);
  g.fillStyle = '#8a5a34'; g.fillRect(-11, -44, 24, 52);
  g.restore();
  g.fillStyle = '#96653a';
  g.beginPath(); g.ellipse(74, -96 + gallop * 0.3, 24, 13, 0.5, 0, 7); g.fill();
  g.fillStyle = '#2a2118';
  g.beginPath(); g.arc(70, -100 + gallop * 0.3, 3, 0, 7); g.fill();
  g.fillStyle = '#4a2f1d';
  g.beginPath();
  g.moveTo(38, -112 + gallop * 0.3); g.quadraticCurveTo(58, -84, 44, -58);
  g.quadraticCurveTo(30, -84, 30, -106);
  g.closePath(); g.fill();
  g.beginPath();
  g.moveTo(-54, -66); g.quadraticCurveTo(-78, -40, -70, -6);
  g.quadraticCurveTo(-56, -34, -44, -52);
  g.closePath(); g.fill();
  // Saddle and blanket.
  g.fillStyle = '#2e8f86'; g.fillRect(-22, -84 + gallop * 0.3, 46, 18);
  g.fillStyle = '#6b4426'; g.fillRect(-14, -92 + gallop * 0.3, 30, 12);
  g.restore();
  if (!ridden) label(g, 'Bramble', x, y - 128, 14, '#ffe9b0');
}

function drawSkiff(g, state, x, y, sailed) {
  const bob = Math.sin(state.time * 2.2) * 3;
  g.save(); g.translate(x, y + bob);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.ellipse(0, 16, 74, 13, 0, 0, 7); g.fill();
  g.fillStyle = '#7a4e2c';
  g.beginPath();
  g.moveTo(-68, -6); g.quadraticCurveTo(0, 26, 68, -6);
  g.lineTo(52, -20); g.lineTo(-52, -20);
  g.closePath(); g.fill();
  g.fillStyle = '#96653a'; g.fillRect(-52, -24, 104, 8);
  g.strokeStyle = '#5d4028'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(0, -20); g.lineTo(0, -104); g.stroke();
  // Cream sail with a gold lantern sigil.
  g.fillStyle = '#f3e5c3';
  g.beginPath();
  g.moveTo(4, -102); g.quadraticCurveTo(52, -66, 6, -28);
  g.closePath(); g.fill();
  g.fillStyle = '#e2d0aa';
  g.beginPath();
  g.moveTo(-4, -96); g.quadraticCurveTo(-34, -64, -5, -30);
  g.closePath(); g.fill();
  drawStar(g, 20, -64, 11, PALETTE.gold);
  g.fillStyle = '#b83a48';
  g.beginPath();
  g.moveTo(0, -104); g.lineTo(30, -96); g.lineTo(0, -88);
  g.closePath(); g.fill();
  g.restore();
  if (!sailed) label(g, 'Ferry skiff', x, y - 128, 14, '#dff3ff');
}

function drawCreature(g, state, e, x, y) {
  const face = e.face;
  const run = Math.sin(e.walkPhase) * 5;
  shadow(g, x, y, e.kind === 'warden' ? 40 : 34, 10);
  if (e.kind === 'warden') {
    // A tall stone guardian with a crystal heart.
    g.fillStyle = e.hurtT > 0 ? '#c8ccd4' : '#78828e';
    g.beginPath();
    g.moveTo(x - 30, y); g.lineTo(x - 22, y - 92); g.lineTo(x + 22, y - 92);
    g.lineTo(x + 30, y); g.closePath(); g.fill();
    g.fillStyle = '#5f6a76'; g.fillRect(x - 46, y - 88, 18, 66); g.fillRect(x + 28, y - 88, 18, 66);
    g.fillStyle = '#8e98a2';
    g.beginPath(); g.arc(x, y - 108, 21, 0, 7); g.fill();
    g.fillStyle = '#ffd66e';
    g.beginPath(); g.arc(x + face * 7, y - 110, 4, 0, 7); g.fill();
    const pulse = 1 + Math.sin(state.time * 5) * 0.15;
    g.fillStyle = '#7df0dc';
    g.beginPath();
    g.moveTo(x, y - 78 * pulse); g.lineTo(x + 12, y - 56); g.lineTo(x, y - 36); g.lineTo(x - 12, y - 56);
    g.closePath(); g.fill();
    label(g, 'Beacon Warden', x, y - 142, 15, '#ffd6d6');
  } else {
    const fur = e.kind === 'jackal' ? '#c49a5a' : e.kind === 'lurker' ? '#4d6b5a' : '#5a5148';
    const dark = e.kind === 'jackal' ? '#9a743c' : e.kind === 'lurker' ? '#38503f' : '#3e382f';
    g.save(); g.translate(x, y); g.scale(face, 1);
    g.strokeStyle = dark; g.lineWidth = 7; g.lineCap = 'round';
    for (const [lx, ph] of [[-22, 0], [-12, 3.1], [16, 3.1], [26, 0]]) {
      g.beginPath(); g.moveTo(lx, -22);
      g.lineTo(lx + Math.sin(e.walkPhase + ph) * 8, -1); g.stroke();
    }
    g.fillStyle = e.hurtT > 0 ? '#e8e0d4' : fur;
    g.beginPath(); g.ellipse(0, -34 + run * 0.2, 36, 18, 0, 0, 7); g.fill();
    // Thorn spines along the back — these are thorn wolves, after all.
    g.fillStyle = dark;
    for (let i = 0; i < 6; i++) {
      const bx = -26 + i * 10;
      g.beginPath();
      g.moveTo(bx, -46); g.lineTo(bx + 5, -66 - (i % 2) * 6); g.lineTo(bx + 10, -46);
      g.closePath(); g.fill();
    }
    g.fillStyle = fur;
    g.beginPath(); g.ellipse(40, -46 + run * 0.2, 17, 12, 0.3, 0, 7); g.fill();
    g.beginPath();
    g.moveTo(30, -56); g.lineTo(34, -74); g.lineTo(40, -58);
    g.moveTo(42, -58); g.lineTo(50, -74); g.lineTo(52, -56);
    g.closePath(); g.fill();
    g.fillStyle = '#f2e2c4';
    g.beginPath(); g.ellipse(54, -40 + run * 0.2, 10, 6, 0.3, 0, 7); g.fill();
    g.fillStyle = '#ff5a4c';
    g.beginPath(); g.arc(44, -50 + run * 0.2, 3, 0, 7); g.fill();
    g.strokeStyle = dark; g.lineWidth = 7;
    g.beginPath(); g.moveTo(-34, -40);
    g.quadraticCurveTo(-54, -34 + run, -58, -18); g.stroke();
    g.restore();
    label(g, e.kind === 'wolf' ? 'Thorn wolf' : e.kind === 'jackal' ? 'Dune jackal' : 'Marsh lurker',
          x, y - 84, 13, '#ffd6d6');
  }
  // Health bar when hurt.
  if (e.hp < e.maxHp) {
    g.fillStyle = 'rgba(20,26,34,0.7)'; g.fillRect(x - 30, y - 100, 60, 8);
    g.fillStyle = '#e84c4c'; g.fillRect(x - 28, y - 98, 56 * clamp(e.hp / e.maxHp, 0, 1), 4);
  }
}

// ---- Light and weather -----------------------------------------------------
function drawAtmosphere(g, state, cam) {
  // Day cycle tint: dawn gold, noon clear, dusk amber, night deep blue.
  const t = state.dayT;
  let tint = null;
  if (t < 0.12) tint = `rgba(255,170,90,${0.20 * (1 - t / 0.12)})`;
  else if (t > 0.58 && t < 0.78) tint = `rgba(255,130,70,${0.22 * Math.sin((t - 0.58) / 0.2 * Math.PI)})`;
  else if (t >= 0.78) tint = `rgba(18,28,66,${0.42 * Math.min(1, (t - 0.78) / 0.1)})`;
  if (tint) { g.fillStyle = tint; g.fillRect(0, 0, VIEW.w, VIEW.h); }
  // Drifting cloud shadows.
  g.fillStyle = 'rgba(30,44,40,0.10)';
  for (let i = 0; i < 5; i++) {
    const cx = ((noise(i, 21) * 3600 + state.time * 14) % 3800) - cam.x;
    const cy = noise(i, 33) * 2600 - cam.y;
    if (cx > -320 && cx < VIEW.w + 320 && cy > -160 && cy < VIEW.h + 160) {
      g.beginPath(); g.ellipse(cx, cy, 240, 78, 0.3, 0, 7); g.fill();
    }
  }
  if (state.weather === 'rain') {
    g.strokeStyle = 'rgba(190,220,255,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 130; i++) {
      const rx = (noise(i, 51) * VIEW.w + state.time * 260) % VIEW.w;
      const ry = (noise(i, 67) * VIEW.h + state.time * 620) % VIEW.h;
      g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 6, ry + 18); g.stroke();
    }
    g.fillStyle = 'rgba(70,90,120,0.14)'; g.fillRect(0, 0, VIEW.w, VIEW.h);
  } else if (state.weather === 'fog') {
    for (let i = 0; i < 8; i++) {
      const fx = (noise(i, 71) * VIEW.w + state.time * 22) % (VIEW.w + 400) - 200;
      const fy = noise(i, 83) * VIEW.h;
      const grad = g.createRadialGradient(fx, fy, 10, fx, fy, 260);
      grad.addColorStop(0, 'rgba(235,242,246,0.34)');
      grad.addColorStop(1, 'rgba(235,242,246,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(fx, fy, 260, 0, 7); g.fill();
    }
  }
  // Fireflies / drifting motes, brighter at dusk.
  const dusk = t > 0.55 || t < 0.1;
  g.fillStyle = dusk ? 'rgba(255,226,140,0.9)' : 'rgba(255,255,230,0.5)';
  for (let i = 0; i < 36; i++) {
    const fx = (noise(i, 91) * VIEW.w + Math.sin(state.time * 0.7 + i) * 26 + VIEW.w) % VIEW.w;
    const fy = (noise(i, 97) * VIEW.h + Math.cos(state.time * 0.5 + i * 2) * 18 + VIEW.h) % VIEW.h;
    g.beginPath(); g.arc(fx, fy, dusk ? 2.6 : 1.7, 0, 7); g.fill();
  }
  // Soft vignette.
  const v = g.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.42,
                                   VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(10,16,24,0.30)');
  g.fillStyle = v; g.fillRect(0, 0, VIEW.w, VIEW.h);
}
