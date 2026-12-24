// Lanternwild — screenshot poses. Each ?shot= state is a real moment of the
// game (same world, same systems), arranged so the cover shows the map, the
// character, the route, landmarks and the current task at a glance.

export function applyShot(state, pickups, name) {
  const p = state.player;
  state.mode = 'play';
  state.frozen = true;
  if (name === 'cover') {
    // On Bramble on the east road: village behind, Mirror Lake and the
    // Sunspire ahead, quest route and minimap telling the story.
    state.quest = 3; state.questCount = 0; state.shards = 7;
    state.questDone = ['elder', 'shards', 'wolves'];
    state.level = 4; state.coins = 88; state.herbs = 2;
    p.x = 1760; p.y = 1395; p.mounted = true; p.face = 1; p.angle = -0.35;
    p.moving = true; p.walkPhase = 1.2;
    state.mare.x = p.x; state.mare.y = p.y;
    state.dayT = 0.30; state.weather = 'clear'; state.time = 42;
    state.discovered = new Set(['village', 'harbor', 'lake', 'falls', 'pinewood']);
    state.litShrines = new Set(['village', 'moss']);
    state.toast = 'Riding Bramble east — Mirror Lake and Sunspire ahead';
    state.toastT = 9;
  } else if (name === 'map') {
    // The full map: every landmark named, shrines lit, route drawn.
    state.quest = 3; state.questCount = 0; state.shards = 7;
    state.questDone = ['elder', 'shards', 'wolves'];
    state.level = 4; state.coins = 88;
    p.x = 1980; p.y = 1320; p.face = 1; p.angle = -0.5;
    state.dayT = 0.36; state.weather = 'clear'; state.time = 300;
    state.discovered = new Set(['village', 'harbor', 'lake', 'falls', 'pinewood', 'ruins', 'dunes']);
    state.litShrines = new Set(['village', 'moss', 'ruin', 'dune']);
    state.mode = 'map';
  } else if (name === 'quest') {
    // Dusk in Pinewood Deep: sword out, thorn wolves closing, lantern lit.
    state.quest = 2; state.questCount = 1; state.shards = 5;
    state.questDone = ['elder', 'shards'];
    state.level = 3; state.coins = 52; state.tonics = 3;
    p.x = 830; p.y = 950; p.face = 1; p.angle = -0.4; p.swingT = 0.2;
    state.mare.x = 745; state.mare.y = 1025;
    state.dayT = 0.62; state.weather = 'clear'; state.time = 180;
    state.discovered = new Set(['village', 'pinewood']);
    state.litShrines = new Set(['village', 'moss']);
    const wolves = state.enemies.filter(e => e.kind === 'wolf').slice(0, 3);
    const spots = [[970, 880], [1010, 1010], [700, 840]];
    wolves.forEach((w, i) => {
      w.x = spots[i][0]; w.y = spots[i][1]; w.face = -1;
      if (i === 0) w.hp = 16;
    });
    state.toast = 'Thorn wolves in Pinewood Deep — Space to swing';
    state.toastT = 9;
  } else if (name === 'summit') {
    // Dawn on Sunspire Peak, Beacon lit: the journey's end, results behind.
    state.quest = 5; state.questCount = 0; state.shards = 14;
    state.questDone = ['elder', 'shards', 'wolves', 'ride', 'beacon'];
    state.level = 6; state.coins = 164; state.kills = 11;
    state.distance = 28400; state.rides = 4; state.sails = 2; state.time = 940;
    p.x = 2700; p.y = 580; p.face = 1; p.angle = -0.6;
    state.mare.x = 2560; state.mare.y = 670;
    state.dayT = 0.06; state.weather = 'clear';
    state.beaconLit = true;
    state.discovered = new Set(['village', 'harbor', 'lake', 'falls',
                                'pinewood', 'ruins', 'dunes', 'sunspire']);
    state.litShrines = new Set(['village', 'moss', 'ruin', 'dune', 'spire']);
    const warden = state.enemies.find(e => e.kind === 'warden');
    if (warden) warden.dead = true;
    state.toast = 'The Beacon of First Light burns again';
    state.toastT = 9;
  } else if (name === 'title') {
    state.mode = 'title';
    p.x = 1450; p.y = 1560; state.dayT = 0.3; state.time = 12;
  }
  // A few shards already gathered in later poses, for honest counters.
  let toTake = Math.max(0, state.shards - 3);
  for (const pk of pickups) {
    if (toTake <= 0) break;
    if (pk.kind === 'shard' && !pk.taken) { pk.taken = true; toTake--; }
  }
  return state;
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}
