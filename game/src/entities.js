// Lanternwild — living things: Wren, Bramble the mare, the ferry skiff,
// villagers, thorn wolves and the Beacon Warden. Update rules live here so
// main.js only orchestrates screens and render.js only draws.

import { NPC_DEFS, QUESTS, SHRINES, WORLD } from './config.js';
import { clamp, dist, inLake, biomeAt, makeRng } from './world.js';

export function newGame() {
  return {
    mode: 'title',            // title | play | pause | map | talk | win | lose
    time: 0,                  // seconds played
    dayT: 0.34,               // 0 dawn … 0.5 noon … 1 midnight
    weather: 'clear', weatherT: 90,
    quest: 0, questCount: 0, questDone: [],
    shards: 0, herbs: 0, tonics: 2, coins: 12, xp: 0, level: 1,
    discovered: new Set(['village']),
    litShrines: new Set(['village']),
    beaconLit: false, kills: 0, distance: 0, rides: 0, sails: 0,
    toast: '', toastT: 0, banner: '', bannerT: 0,
    dialogue: null, waypoint: null,
    player: {
      x: 1450, y: 1560, vx: 0, vy: 0, face: 1, angle: -Math.PI / 2,
      hp: 100, maxHp: 100, stamina: 100, speed: 215,
      swingT: 0, hurtT: 0, walkPhase: 0, mounted: false, sailing: false,
    },
    mare: { x: 1530, y: 1560, face: -1, walkPhase: 0 },
    skiff: { x: 2030, y: 1300, angle: 0.4 },
    npcs: NPC_DEFS.map(d => ({ ...d, homeX: d.x, homeY: d.y, phase: Math.random() * 7, face: 1 })),
    enemies: spawnEnemies(),
  };
}

export function spawnEnemies() {
  const rng = makeRng(4242);
  const packs = [
    [620, 760, 4], [480, 980, 3], [900, 620, 3],           // Pinewood wolves
    [1050, 2050, 3], [1250, 2200, 2],                      // marsh lurkers
    [2920, 1980, 3], [2680, 2100, 2],                      // dune jackals
    [2780, 1180, 2], [1700, 700, 2],                       // road ambushes
  ];
  const out = [];
  for (const [cx, cy, n] of packs) {
    for (let i = 0; i < n; i++) {
      out.push({
        kind: cy > 1800 && cx > 2400 ? 'jackal' : cy > 1800 ? 'lurker' : 'wolf',
        x: cx + (rng() - 0.5) * 320, y: cy + (rng() - 0.5) * 260,
        homeX: cx, homeY: cy, hp: 34, maxHp: 34, face: 1,
        phase: rng() * 7, hurtT: 0, biteT: 0, dead: false, walkPhase: rng() * 7,
      });
    }
  }
  out.push({ kind: 'warden', x: 2810, y: 560, homeX: 2810, homeY: 560,
             hp: 120, maxHp: 120, face: -1, phase: 0, hurtT: 0, biteT: 0,
             dead: false, walkPhase: 0 });
  return out;
}

export function currentQuest(state) {
  return QUESTS[state.quest] || null;
}

export function toast(state, text) { state.toast = text; state.toastT = 4.2; }
export function banner(state, text) { state.banner = text; state.bannerT = 3.6; }

export function gainXp(state, amount, events) {
  state.xp += amount;
  const need = state.level * 60;
  if (state.xp >= need) {
    state.xp -= need; state.level++;
    state.player.maxHp += 12; state.player.hp = state.player.maxHp;
    banner(state, `Level ${state.level} — Wren grows bolder`);
    events.push('level');
  }
}

export function advanceQuest(state, events) {
  const q = currentQuest(state);
  if (!q) return;
  state.questDone.push(q.id);
  gainXp(state, 45, events);
  state.quest++; state.questCount = 0;
  const next = currentQuest(state);
  if (next) banner(state, `New quest — ${next.title}`);
  events.push('quest');
}

// Terrain speed: roads are fast, marsh and snow drag, water needs the skiff.
export function groundSpeed(state, x, y) {
  const p = state.player;
  if (p.sailing) return 1;
  const biome = biomeAt(x, y);
  let f = { marsh: 0.62, snow: 0.72, desert: 0.85, forest: 0.92 }[biome] ?? 1;
  if (p.mounted && biome !== 'forest') f *= 1.12;
  return f;
}

export function movePlayer(state, input, dt, events) {
  const p = state.player;
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (input.mouseHeld && input.mouseWorld) {
    const d = dist(p.x, p.y, input.mouseWorld.x, input.mouseWorld.y);
    if (d > 26) { dx = (input.mouseWorld.x - p.x) / d; dy = (input.mouseWorld.y - p.y) / d; }
  }
  const len = Math.hypot(dx, dy);
  const sprinting = input.sprint && len > 0 && p.stamina > 1 && !p.sailing;
  if (sprinting) p.stamina = Math.max(0, p.stamina - 26 * dt);
  else p.stamina = Math.min(100, p.stamina + 16 * dt);
  const base = p.sailing ? 300 : p.mounted ? 385 : p.speed;
  const speed = base * (sprinting ? 1.45 : 1) * groundSpeed(state, p.x, p.y);
  if (len > 0) {
    dx /= len || 1; dy /= len || 1;
    const nx = clamp(p.x + dx * speed * dt, 50, WORLD.w - 50);
    const ny = clamp(p.y + dy * speed * dt, 60, WORLD.h - 40);
    // On foot or horseback the lake is a wall; in the skiff land is.
    const blocked = p.sailing ? !inLake(nx, ny) && dist(nx, ny, 2030, 1300) > 120
                              : inLake(nx, ny);
    if (!blocked) {
      state.distance += dist(p.x, p.y, nx, ny);
      p.x = nx; p.y = ny;
    } else if (!p.sailing && inLake(nx, p.y) === false) {
      p.x = clamp(p.x + dx * speed * dt, 50, WORLD.w - 50);
    } else if (!p.sailing && inLake(p.x, ny) === false) {
      p.y = clamp(p.y + dy * speed * dt, 60, WORLD.h - 40);
    }
    p.angle = Math.atan2(dy, dx);
    if (dx) p.face = dx > 0 ? 1 : -1;
    p.walkPhase += dt * (p.mounted || p.sailing ? 9 : 11) * (sprinting ? 1.3 : 1);
    p.moving = true;
  } else p.moving = false;
  if (p.mounted) { state.mare.x = p.x; state.mare.y = p.y; state.mare.face = p.face; state.mare.walkPhase = p.walkPhase; }
  if (p.sailing) { state.skiff.x = p.x; state.skiff.y = p.y; state.skiff.angle = p.angle; }
  p.swingT = Math.max(0, p.swingT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  // Slow regeneration out of danger keeps exploration forgiving.
  if (p.hp > 0 && p.hurtT === 0) p.hp = Math.min(p.maxHp, p.hp + 1.6 * dt);
  return events;
}

export function swingSword(state, events) {
  const p = state.player;
  if (p.swingT > 0.12 || p.sailing) return;
  p.swingT = 0.34;
  events.push('swing');
  for (const e of state.enemies) {
    if (e.dead) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    const arc = Math.abs(Math.atan2(e.y - p.y, e.x - p.x) - p.angle);
    if (d < 92 && (arc < 1.25 || d < 44)) {
      e.hp -= 18 + state.level * 3;
      e.hurtT = 0.25;
      e.x += Math.cos(p.angle) * 26; e.y += Math.sin(p.angle) * 26;
      events.push('hit');
      if (e.hp <= 0) killEnemy(state, e, events);
    }
  }
}

function killEnemy(state, e, events) {
  e.dead = true; state.kills++;
  state.coins += e.kind === 'warden' ? 60 : 6;
  gainXp(state, e.kind === 'warden' ? 90 : 22, events);
  toast(state, e.kind === 'warden' ? 'The Beacon Warden yields the peak!'
                                   : `Drove off the ${e.kind}  ·  +6 coins`);
  events.push('kill');
  const q = currentQuest(state);
  if (q && q.id === 'wolves' && e.kind === 'wolf') {
    state.questCount++;
    if (state.questCount >= q.need) advanceQuest(state, events);
  }
}

export function updateEnemies(state, dt, events) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.dead) continue;
    e.hurtT = Math.max(0, e.hurtT - dt);
    e.biteT = Math.max(0, e.biteT - dt);
    const d = dist(e.x, e.y, p.x, p.y);
    const aggro = e.kind === 'warden' ? 330 : 265;
    let tx, ty, speed;
    if (d < aggro && !p.sailing && state.mode === 'play') {
      tx = p.x; ty = p.y; speed = e.kind === 'warden' ? 118 : 142;
      if (d < 52 && e.biteT === 0) {
        e.biteT = 0.9;
        if (!p.mounted || Math.random() < 0.6) {
          p.hp -= e.kind === 'warden' ? 14 : 8;
          p.hurtT = 1.4; events.push('hurt');
          if (p.hp <= 0) { p.hp = 0; state.mode = 'lose'; events.push('lose'); }
        }
      }
    } else {
      // Patrol a slow circle around the den.
      const a = state.time * 0.14 + e.phase;
      tx = e.homeX + Math.cos(a) * 95; ty = e.homeY + Math.sin(a) * 70;
      speed = 42;
    }
    const dd = dist(e.x, e.y, tx, ty);
    if (dd > 8) {
      e.x += (tx - e.x) / dd * speed * dt;
      e.y += (ty - e.y) / dd * speed * dt;
      e.face = tx >= e.x ? 1 : -1;
      e.walkPhase += dt * 10;
    }
  }
}

export function updateNpcs(state, dt) {
  for (const n of state.npcs) {
    const a = state.time * 0.11 + n.phase;
    const tx = n.homeX + Math.cos(a) * 46, ty = n.homeY + Math.sin(a) * 30;
    n.face = tx >= n.x ? 1 : -1;
    n.x += (tx - n.x) * Math.min(1, dt * 1.6);
    n.y += (ty - n.y) * Math.min(1, dt * 1.6);
  }
}

// What E would do right now — the HUD prompt and the action share this.
export function nearestInteract(state) {
  const p = state.player;
  const options = [];
  for (const n of state.npcs) {
    const d = dist(p.x, p.y, n.x, n.y);
    if (d < 86) options.push({ kind: 'talk', npc: n, d, label: `E — Talk to ${n.name}` });
  }
  if (!p.mounted && !p.sailing && dist(p.x, p.y, state.mare.x, state.mare.y) < 92)
    options.push({ kind: 'mount', d: dist(p.x, p.y, state.mare.x, state.mare.y),
                   label: 'E — Ride Bramble the mare' });
  if (p.mounted) options.push({ kind: 'dismount', d: 0, label: 'E — Dismount' });
  if (!p.sailing && !p.mounted && dist(p.x, p.y, state.skiff.x, state.skiff.y) < 130)
    options.push({ kind: 'sail', d: dist(p.x, p.y, state.skiff.x, state.skiff.y),
                   label: 'E — Board the ferry skiff' });
  if (p.sailing) options.push({ kind: 'dock', d: 0, label: 'E — Dock the skiff' });
  for (const s of SHRINES) {
    const d = dist(p.x, p.y, s.x, s.y);
    if (d < 92 && !p.mounted && !p.sailing)
      options.push({ kind: 'shrine', shrine: s, d,
                     label: state.litShrines.has(s.id)
                       ? `E — ${s.name} (lit — M to fast-travel)`
                       : `E — Light the ${s.name}` });
  }
  if (dist(p.x, p.y, 2860, 520) < 120 && !state.beaconLit)
    options.push({ kind: 'beacon', d: dist(p.x, p.y, 2860, 520),
                   label: 'E — Light the Beacon of First Light' });
  options.sort((a, b) => a.d - b.d);
  return options[0] || null;
}

export function doInteract(state, events) {
  const p = state.player;
  const it = nearestInteract(state);
  if (!it) return;
  if (it.kind === 'talk') {
    state.dialogue = { npc: it.npc, line: 0 };
    state.mode = 'talk'; events.push('talk');
    const q = currentQuest(state);
    if (q && q.id === 'elder' && it.npc.id === 'mira') advanceQuest(state, events);
  } else if (it.kind === 'mount') {
    p.mounted = true; p.x = state.mare.x; p.y = state.mare.y; state.rides++;
    toast(state, 'Riding Bramble — Shift to gallop, E to dismount');
    events.push('mount');
  } else if (it.kind === 'dismount') {
    p.mounted = false; state.mare.x = p.x + 40; state.mare.y = p.y + 14;
    events.push('dismount');
  } else if (it.kind === 'sail') {
    p.sailing = true; p.x = state.skiff.x; p.y = state.skiff.y; state.sails++;
    toast(state, 'Sailing Mirror Lake — E near a shore to dock');
    events.push('sail');
  } else if (it.kind === 'dock') {
    p.sailing = false;
    // Step ashore toward the nearest landmark side of the boat.
    p.x = clamp(p.x - 90, 60, WORLD.w - 60);
    if (inLake(p.x, p.y)) p.x = 1980, p.y = 1330;
    toast(state, 'Ashore. The skiff waits where you left it.');
    events.push('dock');
  } else if (it.kind === 'shrine') {
    if (!state.litShrines.has(it.shrine.id)) {
      state.litShrines.add(it.shrine.id);
      gainXp(state, 30, events);
      banner(state, `${it.shrine.name} lit — fast travel unlocked`);
      events.push('shrine');
    } else toast(state, `${it.shrine.name} hums. Press M and click a lit shrine.`);
    const q = currentQuest(state);
    if (q && q.id === 'ride' && it.shrine.id === 'spire') advanceQuest(state, events);
  } else if (it.kind === 'beacon') {
    const q = currentQuest(state);
    if (q && q.id === 'beacon') {
      state.beaconLit = true;
      advanceQuest(state, events);
      state.mode = 'win'; events.push('win');
    } else {
      toast(state, 'The Beacon needs five shards and the elder\u2019s blessing first.');
      events.push('denied');
    }
  }
}

export function collectPickups(state, pickups, events) {
  const p = state.player;
  for (const pk of pickups) {
    if (pk.taken || dist(p.x, p.y, pk.x, pk.y) > 46) continue;
    pk.taken = true;
    if (pk.kind === 'shard') {
      state.shards++; gainXp(state, 14, events); events.push('shard');
      toast(state, `Lantern shard ${state.shards} of 24 gathered`);
      const q = currentQuest(state);
      if (q && q.id === 'shards') {
        state.questCount = Math.min(q.need, state.shards);
        if (state.shards >= q.need) advanceQuest(state, events);
      }
    } else if (pk.kind === 'herb') {
      state.herbs++; events.push('herb');
      toast(state, `Moon herb gathered (${state.herbs}) — Tova trades tonics`);
      if (state.herbs % 3 === 0) { state.tonics++; toast(state, 'Three herbs brewed into a tonic! Press Q to drink.'); }
    } else if (pk.kind === 'chest') {
      state.coins += 25; state.tonics++; gainXp(state, 20, events);
      toast(state, 'Chest opened: +25 coins, +1 tonic');
      events.push('chest');
    }
  }
}

export function discoverLandmarks(state, landmarks, events) {
  const p = state.player;
  for (const l of landmarks) {
    if (!state.discovered.has(l.id) && dist(p.x, p.y, l.x, l.y) < 300) {
      state.discovered.add(l.id);
      banner(state, `${l.name} — ${l.blurb}`);
      gainXp(state, 12, events);
      events.push('discover');
    }
  }
}
