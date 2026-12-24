// Lanternwild — world constants, landmarks, quests and palette.
// The Sunken Vale is one continuous map, 3600 x 2600 world units, crossed
// on foot, on the mare Bramble, or by the little ferry skiff on Mirror Lake.

export const WORLD = { w: 3600, h: 2600 };
export const VIEW = { w: 1280, h: 720 };

export const PALETTE = {
  ink: '#1c2430', parchment: '#f3e5c3', gold: '#f2c14e', ember: '#ff8a4c',
  teal: '#2e8f86', cloak: '#b83a48', cloakDark: '#7e2633', skin: '#f0c297',
  panel: 'rgba(24,30,42,0.82)', panelEdge: 'rgba(242,193,78,0.55)',
};

export const LANDMARKS = [
  { id: 'village', name: 'Lantern Village', x: 1450, y: 1500, kind: 'village',
    blurb: 'Warm windows, a market green and Elder Mira.' },
  { id: 'lake', name: 'Mirror Lake', x: 2150, y: 1050, kind: 'lake',
    blurb: 'Still water under the Sunspire; the ferry skiff waits here.' },
  { id: 'pinewood', name: 'Pinewood Deep', x: 620, y: 760, kind: 'forest',
    blurb: 'Old pines, thorn wolves and the Moss Shrine.' },
  { id: 'ruins', name: 'Sunken Ruins', x: 1050, y: 2050, kind: 'ruins',
    blurb: 'Drowned arches in the marsh, older than the village.' },
  { id: 'dunes', name: 'Ember Dunes', x: 2920, y: 1980, kind: 'desert',
    blurb: 'Red sand, glass cacti and the Dune Shrine.' },
  { id: 'sunspire', name: 'Sunspire Peak', x: 2860, y: 520, kind: 'peak',
    blurb: 'Snow, wind and the unlit Beacon of First Light.' },
  { id: 'falls', name: 'Veil Falls', x: 1780, y: 420, kind: 'falls',
    blurb: 'A river drops out of the north hills in white ribbons.' },
  { id: 'harbor', name: 'Skiff Harbor', x: 1980, y: 1320, kind: 'harbor',
    blurb: 'Board the ferry skiff and cross Mirror Lake by water.' },
];

// The road network: one great loop with spurs to every landmark. The dashed
// quest route is drawn along these polylines, so the map and the ground agree.
export const ROADS = [
  [[1450,1500],[1700,1400],[1980,1320],[2150,1180],[2400,980],[2650,760],[2860,560]],
  [[1450,1500],[1200,1320],[900,1080],[640,800],[620,760]],
  [[1450,1500],[1300,1780],[1080,2020],[1050,2050]],
  [[1450,1500],[1850,1620],[2300,1780],[2680,1920],[2920,1980]],
  [[1450,1500],[1560,1120],[1700,700],[1780,440]],
  [[2150,1180],[2300,1500],[2300,1780]],
  [[640,800],[900,620],[1250,520],[1700,700]],
];

export const SHRINES = [
  { id: 'village', name: 'Village Shrine', x: 1520, y: 1430 },
  { id: 'moss', name: 'Moss Shrine', x: 700, y: 690 },
  { id: 'dune', name: 'Dune Shrine', x: 2840, y: 1900 },
  { id: 'spire', name: 'Sunspire Shrine', x: 2790, y: 620 },
  { id: 'ruin', name: 'Ruin Shrine', x: 980, y: 1980 },
];

export const QUESTS = [
  { id: 'elder', title: 'The Cold Beacon', giver: 'Elder Mira',
    text: 'Speak with Elder Mira on the market green.',
    target: { x: 1450, y: 1460, label: 'Elder Mira' }, need: 1 },
  { id: 'shards', title: 'Shards of First Light', giver: 'Elder Mira',
    text: 'Gather 5 lantern shards scattered across the Vale.',
    target: { x: 1980, y: 1320, label: 'Shard country' }, need: 5 },
  { id: 'wolves', title: 'Thorns in the Pinewood', giver: 'Warden Bram',
    text: 'Drive off 3 thorn wolves in Pinewood Deep.',
    target: { x: 620, y: 760, label: 'Pinewood Deep' }, need: 3 },
  { id: 'ride', title: 'The Long Road East', giver: 'Elder Mira',
    text: 'Ride Bramble or sail the skiff, then reach the Sunspire Shrine.',
    target: { x: 2790, y: 620, label: 'Sunspire Shrine' }, need: 1 },
  { id: 'beacon', title: 'Light the Beacon', giver: 'The Vale',
    text: 'Climb Sunspire Peak and light the Beacon of First Light.',
    target: { x: 2860, y: 520, label: 'Beacon' }, need: 1 },
];

export const NPC_DEFS = [
  { id: 'mira', name: 'Elder Mira', role: 'Village elder', x: 1450, y: 1460,
    coat: '#6d4c9f', hat: 'hood',
    lines: ['The Beacon went cold three nights ago, Wren.',
            'Gather five lantern shards and the road east will open to you.',
            'Bramble is saddled by the green. She knows every road in the Vale.'] },
  { id: 'bram', name: 'Warden Bram', role: 'Pinewood warden', x: 1580, y: 1540,
    coat: '#3f6b4f', hat: 'cap',
    lines: ['Thorn wolves den in Pinewood Deep, west past the old pines.',
            'Swing with Space. Roll your shoulders, not your wrists.'] },
  { id: 'tova', name: 'Tova the Smith', role: 'Smith', x: 1360, y: 1560,
    coat: '#8a5a34', hat: 'band',
    lines: ['Shards sing when the wind is right. Follow the gold glints.',
            'Bring me herbs and I will trade you a tonic, fair and square.'] },
  { id: 'pip', name: 'Pip', role: 'Ferry child', x: 1980, y: 1300,
    coat: '#2e8f86', hat: 'cap',
    lines: ['The skiff crosses Mirror Lake faster than any horse!',
            'Press E at the dock and mind the reeds.'] },
  { id: 'sable', name: 'Sable', role: 'Dune trader', x: 2860, y: 1960,
    coat: '#c46a2d', hat: 'hood',
    lines: ['Glass cacti bloom after rain. Rare, that.',
            'The Dune Shrine remembers every road. Touch it and travel free.'] },
  { id: 'orun', name: 'Orun', role: 'Ruins keeper', x: 1100, y: 2000,
    coat: '#4c5f7a', hat: 'hood',
    lines: ['These arches sank before your grandmother was born.',
            'Chests in the marsh hold tonics. The marsh holds grudges.'] },
];

export const CONTROLS = [
  ['W A S D / arrows', 'Walk (hold mouse to steer)'],
  ['Shift', 'Sprint — spends stamina'],
  ['E', 'Talk · ride Bramble · board skiff · use shrine / beacon'],
  ['Space / F / click', 'Sword swing'],
  ['M or Tab', 'Full map — click a lit shrine to fast-travel'],
  ['Q', 'Drink a tonic'],
  ['P / Esc', 'Pause'],
  ['N', 'Sound on / off'],
];
