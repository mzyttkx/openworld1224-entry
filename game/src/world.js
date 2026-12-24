// Lanternwild — procedural terrain, props and pickups for the Sunken Vale.
// Everything is seeded, so the Vale is the same world on every visit and in
// every screenshot; the minimap and the full map are painted from this data.

import { WORLD, ROADS, LANDMARKS, SHRINES } from './config.js';

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const lerp = (a, b, t) => a + (b - a) * t;

// Smooth value noise from a hashed lattice — hills, woods and dune drift.
function hash2(x, y) {
  let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(
    lerp(hash2(xi, yi), hash2(xi + 1, yi), u),
    lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}

const LAKE = { x: 2280, y: 1020, rx: 430, ry: 300 };
export function lakeAmount(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy;
}
export function inLake(x, y) { return lakeAmount(x, y) < 0.92; }

export function biomeAt(x, y) {
  if (inLake(x, y)) return 'lake';
  // Noise-jittered borders, so biomes feather into each other instead of
  // ending on surveyor's straight lines.
  const n = noise(x / 420, y / 420);
  const jx = (noise(x / 300, y / 300 + 40) - 0.5) * 420;
  const jy = (noise(x / 300 + 80, y / 300) - 0.5) * 380;
  if (x + jx > 2480 && y + jy < 920 && n > 0.32) return 'snow';
  if (x + jx > 2400 && y + jy > 1520) return 'desert';
  if (x + jx < 1180 && y + jy < 1280) return 'forest';
  if (x + jx < 1420 && y + jy > 1780) return 'marsh';
  if (y + jy < 540) return 'hills';
  return 'meadow';
}

const BIOME_COLORS = {
  meadow: ['#84b35c', '#8ab862', '#7eae58', '#90bd68'],
  forest: ['#527f49', '#57854d', '#4e7a45', '#5c8a51'],
  hills: ['#8cab63', '#87a65f', '#91b068', '#8aa861'],
  marsh: ['#64825f', '#688763', '#607d5b', '#6d8c67'],
  desert: ['#e3ae63', '#e7b56a', '#dfa95c', '#ebb971'],
  snow: ['#edf1f3', '#e7edf0', '#f2f5f6', '#e0e9ed'],
  lake: ['#4393b1', '#4899b6', '#3f8dab', '#4da0bc'],
  shore: ['#e8d199', '#ecd69f', '#e4cb92', '#eedaa6'],
};

export function distToRoads(x, y) {
  let best = 1e9;
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const dx = bx - ax, dy = by - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      best = Math.min(best, dist(x, y, ax + dx * t, ay + dy * t));
    }
  }
  return best;
}

// Pre-render the whole Vale at half scale: biome tiles with noise mottling,
// the road network, the river from Veil Falls, and Mirror Lake with a shore.
export function paintTerrain() {
  const scale = 0.5;
  const c = document.createElement('canvas');
  c.width = WORLD.w * scale; c.height = WORLD.h * scale;
  const g = c.getContext('2d');
  const tile = 34;
  for (let y = 0; y < WORLD.h; y += tile) {
    for (let x = 0; x < WORLD.w; x += tile) {
      const cx = x + tile / 2, cy = y + tile / 2;
      let biome = biomeAt(cx, cy);
      if (biome !== 'lake' && lakeAmount(cx, cy) < 1.18) biome = 'shore';
      const colors = BIOME_COLORS[biome];
      const pick = Math.floor(noise(cx / 130, cy / 130) * 3.99);
      g.fillStyle = colors[pick];
      g.fillRect(x * scale - 1, y * scale - 1, tile * scale + 2, tile * scale + 2);
      // Speckle so fields and dunes read as texture, not flat paint.
      const rng = makeRng((cx * 31 + cy * 17) | 0);
      g.fillStyle = biome === 'lake' ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)';
      for (let i = 0; i < 5; i++) {
        g.fillRect((x + rng() * tile) * scale, (y + rng() * tile) * scale, 3, 2);
      }
      if (biome === 'meadow' && noise(cx / 90, cy / 90) > 0.78) {
        g.fillStyle = 'rgba(255,214,120,0.5)';
        g.beginPath(); g.arc(cx * scale, cy * scale, 7, 0, 7); g.fill();
      }
    }
  }
  // River: Veil Falls down to Mirror Lake.
  g.strokeStyle = '#4b9dbd'; g.lineCap = 'round';
  g.lineWidth = 34 * scale;
  g.beginPath();
  g.moveTo(1780 * scale, 380 * scale);
  g.bezierCurveTo(1900 * scale, 620 * scale, 2020 * scale, 760 * scale, 2120 * scale, 900 * scale);
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 7 * scale;
  g.beginPath();
  g.moveTo(1786 * scale, 400 * scale);
  g.bezierCurveTo(1906 * scale, 620 * scale, 2026 * scale, 760 * scale, 2124 * scale, 890 * scale);
  g.stroke();
  // Roads: dark edge, packed earth, pale centre wear.
  for (const [width, color] of [[52, 'rgba(96,72,44,0.55)'], [40, '#c8a165'], [26, '#d8b47a']]) {
    g.strokeStyle = color; g.lineWidth = width * scale; g.lineJoin = 'round';
    for (const road of ROADS) {
      g.beginPath();
      road.forEach(([x, y], i) => i ? g.lineTo(x * scale, y * scale) : g.moveTo(x * scale, y * scale));
      g.stroke();
    }
  }
  // Village green and market plaza.
  g.fillStyle = '#a8c46e';
  g.beginPath(); g.ellipse(1450 * scale, 1500 * scale, 210 * scale, 150 * scale, 0, 0, 7); g.fill();
  g.fillStyle = '#d9bd8a';
  g.beginPath(); g.ellipse(1450 * scale, 1500 * scale, 120 * scale, 82 * scale, 0, 0, 7); g.fill();
  return c;
}

// ---- Props: trees, houses, rocks, ruins, cacti, lamps, fences -------------
export function scatterProps() {
  const rng = makeRng(20261224);
  const props = [];
  const clearOf = (x, y, r) =>
    distToRoads(x, y) > r && !inLake(x, y) &&
    dist(x, y, 2860, 520) > 130 &&
    SHRINES.every(s => dist(x, y, s.x, s.y) > 85) &&
    LANDMARKS.every(l => dist(x, y, l.x, l.y) > 110 || l.kind === 'forest');
  const add = (kind, x, y, s = 1, extra = {}) =>
    props.push({ kind, x, y, s, seed: rng(), ...extra });

  for (let i = 0; i < 1500; i++) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    const biome = biomeAt(x, y);
    if (!clearOf(x, y, 58)) continue;
    const density = noise(x / 360, y / 360);
    if (biome === 'forest' && density > 0.46) add('pine', x, y, 0.85 + rng() * 0.55);
    else if (biome === 'meadow' && rng() < 0.16) add(rng() < 0.3 ? 'blossom' : 'oak', x, y, 0.8 + rng() * 0.6);
    else if (biome === 'hills' && rng() < 0.3) add(rng() < 0.6 ? 'pine' : 'rock', x, y, 0.8 + rng() * 0.8);
    else if (biome === 'marsh' && rng() < 0.4) add(rng() < 0.7 ? 'reed' : 'willow', x, y, 0.8 + rng() * 0.5);
    else if (biome === 'desert' && rng() < 0.22) add(rng() < 0.55 ? 'cactus' : 'duneRock', x, y, 0.8 + rng() * 0.7);
    else if (biome === 'snow' && rng() < 0.3) add(rng() < 0.5 ? 'snowPine' : 'peak', x, y, 0.9 + rng() * 0.9);
  }
  // Mountain silhouettes ringing the north and the Sunspire.
  for (let x = 150; x < WORLD.w; x += 230) add('peak', x + rng() * 70, 100 + rng() * 60, 1.1 + rng() * 0.6);
  add('peak', 2860, 430, 1.9); add('peak', 2640, 500, 1.4); add('peak', 3080, 560, 1.5);
  add('falls', 1780, 420, 1.6);
  // Lantern Village: houses around the green, lamps along the plaza.
  const houses = [
    [1280, 1380, '#a34a3c'], [1620, 1380, '#3f6b8a'], [1260, 1620, '#7a5a9e'],
    [1640, 1630, '#4d7a44'], [1450, 1320, '#b83a48'], [1330, 1500, '#c46a2d'],
    [1580, 1500, '#2e8f86'], [1450, 1690, '#8a5a34'],
  ];
  for (const [x, y, roof] of houses) add('house', x, y, 1, { roof });
  add('tower', 1450, 1405, 1.15);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    add('lamp', 1450 + Math.cos(a) * 150, 1500 + Math.sin(a) * 105, 1);
  }
  // Sunken Ruins arches and broken columns.
  for (const [x, y] of [[980,1960],[1050,2050],[1140,1960],[1010,2140],[1120,2130]]) add('arch', x, y, 1);
  for (let i = 0; i < 10; i++) add('column', 940 + rng() * 260, 1920 + rng() * 280, 0.7 + rng() * 0.6);
  // Harbor dock, dune tents, shrines and the Beacon.
  add('dock', 1980, 1340, 1);
  add('tent', 2800, 2050, 1); add('tent', 2980, 1900, 1);
  for (const s of SHRINES) add('shrine', s.x, s.y, 1, { shrineId: s.id });
  add('beacon', 2860, 520, 1.4);
  // Roadside lanterns so the route glows at dusk.
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const steps = Math.floor(dist(ax, ay, bx, by) / 330);
      for (let k = 1; k <= steps; k++) {
        const t = k / (steps + 1);
        add('lamp', lerp(ax, bx, t) + 34, lerp(ay, by, t) + 10, 0.85);
      }
    }
  }
  return props;
}

// ---- Pickups: lantern shards, herbs, chests, coins -------------------------
export function scatterPickups() {
  const rng = makeRng(777);
  const pickups = [];
  const shardSpots = [
    [1980, 1240], [760, 620], [1120, 1980], [2900, 1860], [2400, 980],
    [1700, 700], [900, 1080], [2300, 1620], [620, 980], [2680, 760],
    [1300, 1780], [3050, 2100], [480, 480], [1780, 520], [2150, 1420],
    [1050, 2220], [2500, 2050], [350, 1500], [3200, 1100], [1500, 950],
    [850, 1600], [2750, 1250], [1950, 2150], [1250, 420],
  ];
  shardSpots.forEach(([x, y], i) =>
    pickups.push({ kind: 'shard', x, y, id: 'shard' + i, taken: false, phase: rng() * 7 }));
  for (let i = 0; i < 26; i++) {
    const x = 150 + rng() * (WORLD.w - 300), y = 150 + rng() * (WORLD.h - 300);
    if (inLake(x, y) || biomeAt(x, y) === 'snow') continue;
    pickups.push({ kind: 'herb', x, y, id: 'herb' + i, taken: false, phase: rng() * 7 });
  }
  const chests = [[700, 560], [1180, 2100], [2960, 2040], [1760, 600], [2380, 900], [420, 1080]];
  chests.forEach(([x, y], i) =>
    pickups.push({ kind: 'chest', x, y, id: 'chest' + i, taken: false, phase: 0 }));
  return pickups;
}
