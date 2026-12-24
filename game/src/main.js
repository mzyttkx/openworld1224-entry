// Lanternwild — The Sunken Vale. Game loop and screen orchestration.
// An open world crossed on foot, on Bramble the mare, or by ferry skiff:
// five quests from Lantern Village to the Beacon on Sunspire Peak, with
// shrines to light, shards to gather, wolves to drive off, a day cycle,
// weather, and a map that matches the ground.

import { VIEW, LANDMARKS, SHRINES, WORLD } from './config.js';
import { paintTerrain, scatterProps, scatterPickups, clamp, dist } from './world.js';
import {
  newGame, movePlayer, swingSword, updateEnemies, updateNpcs,
  doInteract, collectPickups, discoverLandmarks, toast, banner,
} from './entities.js';
import { drawWorld, cameraFor } from './render.js';
import {
  drawHud, drawFullMap, drawTitle, drawPause, drawDialogue, drawEnd, mapRect,
} from './hud.js';
import { createInput, drainActions } from './input.js';
import { playEvent, setMuted, isMuted } from './audio.js';
import { applyShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const terrain = paintTerrain();
const props = scatterProps();
let pickups = scatterPickups();
let state = newGame();
const input = createInput(canvas, VIEW);
const shot = shotFromUrl();
if (shot) applyShot(state, pickups, shot);

function resetGame() {
  pickups = scatterPickups();
  state = newGame();
  state.mode = 'play';
  banner(state, 'Lantern Village — speak with Elder Mira');
}

function fastTravel(shrine) {
  const p = state.player;
  p.mounted = false; p.sailing = false;
  p.x = shrine.x + 70; p.y = shrine.y + 40;
  state.mare.x = p.x + 70; state.mare.y = p.y + 20;
  state.mode = 'play';
  banner(state, shrine.name);
  playEvent('shrine');
}

function handleAction(action) {
  const p = state.player;
  if (action === 'mute') {
    setMuted(!isMuted());
    toast(state, isMuted() ? 'Sound off' : 'Sound on');
    return;
  }
  if (state.mode === 'title') {
    if (action === 'confirm' || action === 'click' || action === 'interact') {
      state.mode = 'play';
      banner(state, 'Lantern Village — speak with Elder Mira');
      playEvent('quest');
    }
    return;
  }
  if (state.mode === 'win' || state.mode === 'lose') {
    if (action === 'restart') resetGame();
    else if (action === 'confirm' || action === 'click') {
      if (state.mode === 'lose') {
        p.hp = p.maxHp; p.x = 1590; p.y = 1470;
        p.mounted = false; p.sailing = false;
        toast(state, 'You wake at the Village Shrine.');
      }
      state.mode = 'play';
    }
    return;
  }
  if (action === 'restart' && state.mode === 'pause') { resetGame(); return; }
  if (action === 'pause') {
    state.mode = state.mode === 'pause' ? 'play'
      : state.mode === 'map' || state.mode === 'talk' ? 'play' : 'pause';
    return;
  }
  if (action === 'map') {
    state.mode = state.mode === 'map' ? 'play' : 'map';
    return;
  }
  if (state.mode === 'map') {
    if (action === 'click') {
      const r = mapRect();
      for (const s of SHRINES) {
        if (!state.litShrines.has(s.id)) continue;
        const px = r.x + s.x / WORLD.w * r.w;
        const py = r.y + s.y / WORLD.h * r.h;
        if (dist(input.mouseScreen.x, input.mouseScreen.y, px, py) < 34) {
          fastTravel(s);
          return;
        }
      }
    }
    return;
  }
  if (state.mode === 'talk') {
    if (action === 'interact' || action === 'confirm' || action === 'click') {
      const d = state.dialogue;
      if (d && d.line < d.npc.lines.length - 1) {
        d.line++; playEvent('talk');
      } else {
        state.dialogue = null; state.mode = 'play';
      }
    }
    return;
  }
  if (state.mode !== 'play') return;
  const events = [];
  if (action === 'interact') doInteract(state, events);
  else if (action === 'swing') swingSword(state, events);
  else if (action === 'click') {
    // A click is a sword swing toward the cursor; holding steers Wren.
    const cam = cameraFor(state);
    const wx = input.mouseScreen.x / cam.zoom + cam.x;
    const wy = input.mouseScreen.y / cam.zoom + cam.y;
    p.angle = Math.atan2(wy - p.y, wx - p.x);
    p.face = wx >= p.x ? 1 : -1;
    if (dist(p.x, p.y, wx, wy) < 150) swingSword(state, events);
  } else if (action === 'tonic') {
    if (state.tonics > 0 && p.hp < p.maxHp) {
      state.tonics--;
      p.hp = Math.min(p.maxHp, p.hp + 45);
      toast(state, `Tonic drunk — health ${Math.ceil(p.hp)}/${p.maxHp}`);
      playEvent('herb');
    } else toast(state, state.tonics ? 'Health already full' : 'No tonics — gather moon herbs');
  }
  for (const e of events) playEvent(e);
}

function update(dt) {
  for (const action of drainActions(input)) handleAction(action);
  if (state.frozen) return; // screenshot poses hold still
  state.toastT = Math.max(0, state.toastT - dt);
  state.bannerT = Math.max(0, state.bannerT - dt);
  if (state.mode === 'title') {
    // Slow pan across the village green behind the title.
    state.time += dt;
    state.player.x = 1450 + Math.sin(state.time * 0.07) * 260;
    state.player.y = 1520 + Math.cos(state.time * 0.05) * 90;
    updateNpcs(state, dt);
    return;
  }
  if (state.mode !== 'play' && state.mode !== 'talk') return;
  state.time += dt;
  // A full day lasts about six minutes; weather turns every ~90 seconds.
  state.dayT = (state.dayT + dt / 360) % 1;
  state.weatherT -= dt;
  if (state.weatherT <= 0) {
    state.weatherT = 75 + Math.random() * 60;
    const roll = Math.random();
    state.weather = roll < 0.62 ? 'clear' : roll < 0.84 ? 'rain' : 'fog';
    if (state.weather !== 'clear')
      toast(state, state.weather === 'rain' ? 'Rain sweeps the Vale…' : 'Fog rolls off Mirror Lake…');
  }
  const cam = cameraFor(state);
  input.mouseWorld = {
    x: clamp(input.mouseScreen.x / cam.zoom + cam.x, 0, WORLD.w),
    y: clamp(input.mouseScreen.y / cam.zoom + cam.y, 0, WORLD.h),
  };
  const events = [];
  if (state.mode === 'play') {
    movePlayer(state, input, dt, events);
    collectPickups(state, pickups, events);
    discoverLandmarks(state, LANDMARKS, events);
  }
  updateEnemies(state, dt, events);
  updateNpcs(state, dt);
  for (const e of events) playEvent(e);
}

function draw() {
  g.clearRect(0, 0, VIEW.w, VIEW.h);
  drawWorld(g, state, terrain, props, pickups);
  if (state.mode === 'title') { drawTitle(g, state); return; }
  drawHud(g, state, terrain);
  if (state.mode === 'map') drawFullMap(g, state, terrain);
  else if (state.mode === 'pause') drawPause(g, state);
  else if (state.mode === 'talk') drawDialogue(g, state);
  else if (state.mode === 'win') drawEnd(g, state, true);
  else if (state.mode === 'lose') drawEnd(g, state, false);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for play-testing in the console; harmless in the browser.
window.lanternwild = { get state() { return state; }, resetGame };
