// Lanternwild — HUD, minimap, full map and screens. The minimap is the real
// terrain painting shrunk down, so the map always matches the world.

import { VIEW, WORLD, PALETTE, LANDMARKS, SHRINES, CONTROLS } from './config.js';
import { clamp, dist } from './world.js';
import { currentQuest, nearestInteract } from './entities.js';
import { drawStar } from './render.js';

function panel(g, x, y, w, h, r = 14) {
  g.fillStyle = PALETTE.panel;
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  g.strokeStyle = PALETTE.panelEdge; g.lineWidth = 2; g.stroke();
}
function text(g, str, x, y, size = 16, color = '#f3e5c3', align = 'left', bold = false) {
  g.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  g.textAlign = align; g.fillStyle = color;
  g.fillText(str, x, y);
}
function bar(g, x, y, w, h, frac, color, labelText) {
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
  g.fillStyle = color;
  if (frac > 0) {
    g.beginPath(); g.roundRect(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); g.fill();
  }
  if (labelText) {
    text(g, labelText, x + w / 2 + 1, y + h - 2, 12, 'rgba(20,26,34,0.85)', 'center', true);
    text(g, labelText, x + w / 2, y + h - 3, 12, '#ffffff', 'center', true);
  }
}

export function drawHud(g, state, terrain) {
  const p = state.player;
  // Wren's plate: portrait, health, stamina, experience.
  panel(g, 18, 16, 308, 104);
  g.fillStyle = PALETTE.cloak;
  g.beginPath(); g.arc(58, 62, 30, 0, 7); g.fill();
  g.fillStyle = PALETTE.skin;
  g.beginPath(); g.arc(58, 56, 17, 0, 7); g.fill();
  g.fillStyle = '#4a2f1d';
  g.beginPath(); g.arc(58, 49, 17, Math.PI * 0.9, Math.PI * 2.1); g.fill();
  g.fillStyle = PALETTE.gold;
  g.beginPath(); g.arc(58, 86, 6, 0, 7); g.fill();
  text(g, `Wren · Lv ${state.level}`, 100, 44, 19, '#ffe9b0', 'left', true);
  bar(g, 100, 54, 206, 17, p.hp / p.maxHp, '#e84c5a', `${Math.ceil(p.hp)} / ${p.maxHp}`);
  bar(g, 100, 76, 206, 13, p.stamina / 100, '#57c785');
  bar(g, 100, 94, 206, 9, state.xp / (state.level * 60), '#7db8e8');

  // Quest tracker, top centre.
  const q = currentQuest(state);
  if (q) {
    panel(g, VIEW.w / 2 - 265, 16, 530, 92);
    drawStar(g, VIEW.w / 2 - 228, 46, 15, PALETTE.gold);
    text(g, q.title, VIEW.w / 2 - 202, 54, 22, '#ffe9b0', 'left', true);
    const progress = q.need > 1 ? `  (${Math.min(state.questCount, q.need)}/${q.need})` : '';
    text(g, q.text + progress, VIEW.w / 2, 84, 16, '#f3e5c3', 'center');
    const d = Math.round(dist(p.x, p.y, q.target.x, q.target.y) / 10);
    text(g, `${q.target.label} · ${d} paces`, VIEW.w / 2 + 238, 54, 14, '#bcd6ea', 'right');
  } else {
    panel(g, VIEW.w / 2 - 265, 16, 530, 62);
    text(g, 'The Beacon burns — the Vale is yours to roam',
         VIEW.w / 2, 56, 19, '#ffe9b0', 'center', true);
  }

  drawMinimap(g, state, terrain);

  // Satchel, bottom left.
  panel(g, 18, VIEW.h - 96, 330, 78);
  text(g, `◆ Shards ${state.shards}/24`, 36, VIEW.h - 62, 17, '#ffd66e', 'left', true);
  text(g, `● Coins ${state.coins}`, 190, VIEW.h - 62, 17, '#ffe9b0');
  text(g, `✿ Herbs ${state.herbs}   ⚗ Tonics ${state.tonics} (Q)`,
       36, VIEW.h - 34, 16, '#cdeac0');
  const mountLabel = p.sailing ? 'Sailing Mirror Lake'
    : p.mounted ? 'Riding Bramble the mare' : 'On foot — Bramble & skiff await';
  text(g, mountLabel, 18, VIEW.h - 108, 15, '#ffffff', 'left', true);

  // Clock, weather and compass, bottom right.
  panel(g, VIEW.w - 238, VIEW.h - 74, 220, 56);
  const hour = Math.floor((5 + state.dayT * 20) % 24);
  const mins = Math.floor((state.dayT * 20 * 60) % 60);
  const phase = state.dayT < 0.1 ? 'Dawn' : state.dayT < 0.45 ? 'Morning'
    : state.dayT < 0.58 ? 'Afternoon' : state.dayT < 0.78 ? 'Dusk' : 'Night';
  const wx = state.weather === 'rain' ? '☂ Rain' : state.weather === 'fog' ? '≋ Fog' : '☀ Clear';
  text(g, `${phase} ${String(hour).padStart(2, '0')}:${String(mins).padStart(2, '0')} · ${wx}`,
       VIEW.w - 128, VIEW.h - 40, 16, '#f3e5c3', 'center');
  text(g, 'M map · P pause · N sound', VIEW.w - 128, VIEW.h - 62, 13, '#bcd6ea', 'center');

  // Interact prompt and toast.
  const it = state.mode === 'play' ? nearestInteract(state) : null;
  if (it) {
    const w = 420;
    panel(g, VIEW.w / 2 - w / 2, VIEW.h - 92, w, 44, 22);
    text(g, it.label, VIEW.w / 2, VIEW.h - 63, 18, '#ffe9b0', 'center', true);
  }
  if (state.toastT > 0) {
    g.globalAlpha = clamp(state.toastT, 0, 1);
    panel(g, VIEW.w / 2 - 330, VIEW.h - 168, 660, 42, 21);
    text(g, state.toast, VIEW.w / 2, VIEW.h - 140, 17, '#ffffff', 'center');
    g.globalAlpha = 1;
  }
  if (state.bannerT > 0) {
    g.globalAlpha = clamp(state.bannerT / 1.2, 0, 1);
    text(g, state.banner, VIEW.w / 2, 168, 30, '#ffe9b0', 'center', true);
    g.globalAlpha = 1;
  }
  // Damage flash.
  if (p.hurtT > 1.1) {
    g.fillStyle = `rgba(200,40,40,${(p.hurtT - 1.1) * 0.5})`;
    g.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}

export function drawMinimap(g, state, terrain) {
  const w = 286, h = 206, x = VIEW.w - w - 18, y = 16;
  panel(g, x - 8, y - 8, w + 16, h + 42);
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.clip();
  g.drawImage(terrain, 0, 0, terrain.width, terrain.height, x, y, w, h);
  const mx = wx => x + wx / WORLD.w * w;
  const my = wy => y + wy / WORLD.h * h;
  // Quest route on the minimap too.
  const q = currentQuest(state);
  if (q) {
    g.strokeStyle = 'rgba(242,193,78,0.95)'; g.lineWidth = 3;
    g.setLineDash([7, 6]);
    g.beginPath();
    g.moveTo(mx(state.player.x), my(state.player.y));
    g.lineTo(mx(q.target.x), my(q.target.y));
    g.stroke(); g.setLineDash([]);
    drawStar(g, mx(q.target.x), my(q.target.y), 10, PALETTE.gold);
  }
  for (const l of LANDMARKS) {
    g.fillStyle = state.discovered.has(l.id) ? '#ffe9b0' : 'rgba(255,255,255,0.65)';
    g.beginPath(); g.arc(mx(l.x), my(l.y), 4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,26,34,0.8)'; g.lineWidth = 1.5; g.stroke();
  }
  for (const s of SHRINES) {
    if (!state.litShrines.has(s.id)) continue;
    g.fillStyle = '#7df0dc';
    g.beginPath(); g.arc(mx(s.x), my(s.y), 4.5, 0, 7); g.fill();
  }
  // Wren's arrow.
  const px = mx(state.player.x), py = my(state.player.y);
  g.save(); g.translate(px, py); g.rotate(state.player.angle);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(11, 0); g.lineTo(-7, -7); g.lineTo(-4, 0); g.lineTo(-7, 7);
  g.closePath(); g.fill();
  g.strokeStyle = PALETTE.cloak; g.lineWidth = 2; g.stroke();
  g.restore();
  g.restore();
  text(g, 'THE SUNKEN VALE', x + w / 2, y + h + 24, 14, '#ffe9b0', 'center', true);
  text(g, 'N ↑', x + w - 16, y + 20, 14, '#ffffff', 'center', true);
}

// Full map: every landmark named, lit shrines clickable for fast travel.
export function mapRect() {
  const w = 850, h = w * WORLD.h / WORLD.w;
  return { x: (VIEW.w - w) / 2, y: 66, w, h };
}
export function drawFullMap(g, state, terrain) {
  g.fillStyle = 'rgba(14,20,30,0.72)';
  g.fillRect(0, 0, VIEW.w, VIEW.h);
  const r = mapRect();
  panel(g, r.x - 14, r.y - 52, r.w + 28, r.h + 92, 18);
  text(g, 'Map of the Sunken Vale', VIEW.w / 2, r.y - 18, 28, '#ffe9b0', 'center', true);
  g.save();
  g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 12); g.clip();
  g.drawImage(terrain, 0, 0, terrain.width, terrain.height, r.x, r.y, r.w, r.h);
  const mx = wx => r.x + wx / WORLD.w * r.w;
  const my = wy => r.y + wy / WORLD.h * r.h;
  const q = currentQuest(state);
  if (q) {
    g.strokeStyle = 'rgba(242,193,78,0.95)'; g.lineWidth = 5;
    g.setLineDash([14, 11]);
    g.beginPath();
    g.moveTo(mx(state.player.x), my(state.player.y));
    g.quadraticCurveTo(mx((state.player.x + q.target.x) / 2),
                       my((state.player.y + q.target.y) / 2) - 34,
                       mx(q.target.x), my(q.target.y));
    g.stroke(); g.setLineDash([]);
    drawStar(g, mx(q.target.x), my(q.target.y), 16, PALETTE.gold);
  }
  for (const l of LANDMARKS) {
    g.fillStyle = '#ffe9b0';
    g.beginPath(); g.arc(mx(l.x), my(l.y), 6, 0, 7); g.fill();
    g.strokeStyle = '#1c2430'; g.lineWidth = 2; g.stroke();
    g.font = 'bold 17px Georgia, serif'; g.textAlign = 'center';
    g.lineWidth = 4; g.strokeStyle = 'rgba(20,26,34,0.8)';
    g.strokeText(l.name, mx(l.x), my(l.y) - 14);
    g.fillStyle = '#ffffff'; g.fillText(l.name, mx(l.x), my(l.y) - 14);
  }
  for (const s of SHRINES) {
    const lit = state.litShrines.has(s.id);
    g.fillStyle = lit ? '#7df0dc' : 'rgba(160,170,180,0.8)';
    const px = mx(s.x), py = my(s.y);
    g.beginPath();
    g.moveTo(px, py - 8); g.lineTo(px + 6, py); g.lineTo(px, py + 8); g.lineTo(px - 6, py);
    g.closePath(); g.fill();
    g.strokeStyle = '#1c2430'; g.lineWidth = 1.5; g.stroke();
    if (lit) {
      g.font = '13px Georgia, serif'; g.textAlign = 'center';
      g.lineWidth = 3; g.strokeStyle = 'rgba(20,26,34,0.8)';
      g.strokeText(s.name, px, py + 26);
      g.fillStyle = '#bff5ea'; g.fillText(s.name, px, py + 26);
    }
  }
  const px = mx(state.player.x), py = my(state.player.y);
  g.save(); g.translate(px, py); g.rotate(state.player.angle);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(15, 0); g.lineTo(-10, -10); g.lineTo(-5, 0); g.lineTo(-10, 10);
  g.closePath(); g.fill();
  g.strokeStyle = PALETTE.cloak; g.lineWidth = 2.5; g.stroke();
  g.restore();
  text(g, 'Wren', px, py - 20, 15, '#ffffff', 'center', true);
  g.restore();
  text(g, 'Click a lit shrine (teal diamond) to fast-travel · M / Esc to close',
       VIEW.w / 2, r.y + r.h + 30, 16, '#bcd6ea', 'center');
}

export function drawTitle(g, state) {
  const grad = g.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(16,24,40,0.18)');
  grad.addColorStop(0.55, 'rgba(16,24,40,0.42)');
  grad.addColorStop(1, 'rgba(16,24,40,0.78)');
  g.fillStyle = grad; g.fillRect(0, 0, VIEW.w, VIEW.h);
  text(g, 'LANTERNWILD', VIEW.w / 2, 150, 92, '#ffe9b0', 'center', true);
  text(g, '— The Sunken Vale —', VIEW.w / 2, 198, 30, '#ffffff', 'center');
  text(g, 'One open world: village, lake, pinewood, ruins, dunes and a snow peak.',
       VIEW.w / 2, 240, 19, '#e8f0f8', 'center');
  text(g, 'Ride Bramble, sail the ferry skiff, light the shrines, relight the Beacon.',
       VIEW.w / 2, 268, 19, '#e8f0f8', 'center');
  panel(g, VIEW.w / 2 - 330, 300, 660, 252);
  text(g, 'How to play', VIEW.w / 2, 338, 22, '#ffe9b0', 'center', true);
  CONTROLS.forEach(([key, what], i) => {
    const y = 372 + i * 22;
    text(g, key, VIEW.w / 2 - 300, y, 16, '#ffd66e', 'left', true);
    text(g, what, VIEW.w / 2 - 60, y, 16, '#f3e5c3', 'left');
  });
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  g.globalAlpha = pulse;
  text(g, 'Press Enter or click to begin', VIEW.w / 2, 614, 28, '#ffffff', 'center', true);
  g.globalAlpha = 1;
}

export function drawPause(g, state) {
  g.fillStyle = 'rgba(14,20,30,0.62)';
  g.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(g, VIEW.w / 2 - 300, 150, 600, 400);
  text(g, 'Paused', VIEW.w / 2, 214, 44, '#ffe9b0', 'center', true);
  text(g, `Quests done ${state.questDone.length}/5 · Shards ${state.shards}/24 · ` +
          `Shrines lit ${state.litShrines.size}/5`,
       VIEW.w / 2, 254, 17, '#f3e5c3', 'center');
  CONTROLS.forEach(([key, what], i) => {
    const y = 300 + i * 24;
    text(g, key, VIEW.w / 2 - 260, y, 15, '#ffd66e', 'left', true);
    text(g, what, VIEW.w / 2 - 40, y, 15, '#f3e5c3', 'left');
  });
  text(g, 'P / Esc to resume · R to restart the Vale',
       VIEW.w / 2, 522, 16, '#bcd6ea', 'center');
}

export function drawDialogue(g, state) {
  const d = state.dialogue;
  if (!d) return;
  panel(g, 150, VIEW.h - 196, VIEW.w - 300, 158, 18);
  g.fillStyle = d.npc.coat;
  g.beginPath(); g.arc(232, VIEW.h - 118, 42, 0, 7); g.fill();
  g.fillStyle = PALETTE.skin;
  g.beginPath(); g.arc(232, VIEW.h - 128, 24, 0, 7); g.fill();
  g.fillStyle = d.npc.coat;
  g.beginPath(); g.arc(232, VIEW.h - 138, 25, Math.PI * 0.9, Math.PI * 2.1); g.fill();
  text(g, `${d.npc.name} · ${d.npc.role}`, 300, VIEW.h - 148, 21, '#ffe9b0', 'left', true);
  wrapText(g, d.npc.lines[d.line], 300, VIEW.h - 112, VIEW.w - 500, 27, 19);
  text(g, d.line < d.npc.lines.length - 1 ? 'E / Enter — next' : 'E / Enter — farewell',
       VIEW.w - 190, VIEW.h - 58, 15, '#bcd6ea', 'right');
}

function wrapText(g, str, x, y, maxW, lineH, size) {
  g.font = `${size}px Georgia, serif`; g.textAlign = 'left'; g.fillStyle = '#ffffff';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (g.measureText(line + word).width > maxW && line) {
      g.fillText(line, x, yy); line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line) g.fillText(line, x, yy);
}

export function drawEnd(g, state, won) {
  g.fillStyle = won ? 'rgba(30,26,12,0.45)' : 'rgba(30,12,16,0.62)';
  g.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(g, VIEW.w / 2 - 360, 130, 720, 440, 20);
  text(g, won ? '☀ The Beacon Burns Again' : 'The Vale Goes Dark…',
       VIEW.w / 2, 216, 44, won ? '#ffe9b0' : '#ffb0b0', 'center', true);
  text(g, won
    ? 'Light spills from Sunspire Peak across lake, pinewood and dunes.'
    : 'Wren wakes at the Village Shrine, lantern still lit. The road remains.',
    VIEW.w / 2, 258, 18, '#f3e5c3', 'center');
  const mins = Math.floor(state.time / 60), secs = Math.floor(state.time % 60);
  const rows = [
    ['Quests completed', `${state.questDone.length} / 5`],
    ['Lantern shards', `${state.shards} / 24`],
    ['Shrines lit', `${state.litShrines.size} / 5`],
    ['Landmarks discovered', `${state.discovered.size} / ${LANDMARKS.length}`],
    ['Creatures driven off', `${state.kills}`],
    ['Distance crossed', `${Math.round(state.distance / 10)} paces`],
    ['Rides on Bramble / sails', `${state.rides} / ${state.sails}`],
    ['Time in the Vale', `${mins}:${String(secs).padStart(2, '0')}`],
    ['Level reached', `${state.level}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 308 + i * 27;
    text(g, k, VIEW.w / 2 - 250, y, 17, '#bcd6ea', 'left');
    text(g, v, VIEW.w / 2 + 250, y, 17, '#ffffff', 'right', true);
  });
  text(g, won ? 'Enter — keep roaming the Vale · R — new journey'
              : 'Enter — wake at the Village Shrine · R — new journey',
       VIEW.w / 2, 548, 17, '#ffe9b0', 'center', true);
}
