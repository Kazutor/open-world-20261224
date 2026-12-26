// Emberwick Vale Courier — entry point: keyboard + mouse input, the game
// loop, deterministic ?shot= states for screenshots, and a small __game
// handle so automated playtests can read (not fake) the simulation.

import { VIEW_W, VIEW_H, QUESTS } from './config.js';
import { createWorld, updateWorld, toggleCart, findRoute, talkTo } from './world.js';
import { drawGame } from './render.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let world = createWorld();
const keys = new Set();
let birdTimer = 4;

function startGame() {
  audio.ensureAudio();
  if (world.mode === 'start') {
    world.mode = 'play';
    world.toast = 'Quest 1: pick up the parcels at Emberwick Market!';
    world.toastT = 4;
  }
}

function restart() {
  const fresh = createWorld();
  fresh.mode = 'play';
  fresh.toast = 'A new day in Emberwick Vale. Quest 1 awaits!';
  fresh.toastT = 3.5;
  world = fresh;
  expose();
}

function inputVector() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  return { x, y, boost: keys.has('shift') };
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  audio.ensureAudio();
  if (key === 'enter' || key === ' ') {
    if (world.mode === 'start') startGame();
    else if (world.mode === 'win') restart();
    return;
  }
  if (key === 'e') { toggleCart(world); return; }
  if (key === 't') { talkTo(world); return; }
  if (key === 'p' || key === 'escape') {
    if (world.mode === 'play') world.mode = 'pause';
    else if (world.mode === 'pause') world.mode = 'play';
    return;
  }
  if (key === 'm') {
    const muted = audio.toggleMute();
    world.toast = muted ? 'Sound off' : 'Sound on';
    world.toastT = 1.6;
    return;
  }
  if (key === 'r' && world.mode !== 'start') { restart(); return; }
  keys.add(key);
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

canvas.addEventListener('pointerdown', (event) => {
  audio.ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const sx = (event.clientX - rect.left) / rect.width * VIEW_W;
  const sy = (event.clientY - rect.top) / rect.height * VIEW_H;
  if (world.mode === 'start') { startGame(); return; }
  if (world.mode === 'win') { restart(); return; }
  if (world.mode !== 'play') return;
  // Clicking the minimap sends the courier to that part of the vale.
  if (sx > VIEW_W - 288 && sx < VIEW_W - 32 && sy > 52 && sy < 244) {
    world.moveTarget = {
      x: (sx - (VIEW_W - 288)) / 256 * 3200,
      y: (sy - 52) / 192 * 2400,
    };
    return;
  }
  const wx = sx - VIEW_W / 2 + world.cam.x;
  const wy = sy - VIEW_H / 2 + world.cam.y;
  // Tapping a villager talks to them instead of walking there.
  const npc = world.npcs.find(n => Math.hypot(n.x - wx, n.y - 40 - wy) < 62);
  if (npc && !world.driving) { talkTo(world, npc); return; }
  world.moveTarget = { x: wx, y: wy };
});

// Deterministic screenshot states: ?shot=cover|start|play|end
function spreadNpcs() {
  const spots = [[1520, 1205], [1705, 1375], [1415, 1335], [1810, 1265], [1560, 1520],
                 [1330, 1210], [1870, 1445], [1470, 1180], [1740, 1530], [1385, 1490]];
  world.npcs.forEach((npc, i) => {
    npc.x = spots[i][0]; npc.y = spots[i][1];
    npc.tx = npc.x; npc.ty = npc.y; npc.moving = i % 3 === 0; npc.phase = i * 1.3;
  });
}

function applyShot(name) {
  world.shotFrozen = true;
  world.time = 12.4;
  spreadNpcs();
  if (name === 'start') {
    world.mode = 'start';
    world.questIndex = 1;
    world.carrying = '3 parcels';
    world.route = findRoute(world.player.x, world.player.y, QUESTS[1].x, QUESTS[1].y);
    return;
  }
  if (name === 'cover') {
    // Golden dusk at the market: courier chatting with Mabel, Biscuit at
    // his heels, loaded cart beside them, lamps coming on, quest 2 route
    // west on the minimap and lost parcels still marked orange.
    world.mode = 'play';
    world.dayT = 0.70; world.weather = 'sun'; world.rainAmt = 0;
    world.questIndex = 1;
    world.carrying = '3 parcels';
    world.coins = 80; world.score = 230; world.clock = 74;
    world.talkedCount = 1;
    world.parcelsFound = 3;
    world.parcels.forEach((p, i) => { p.found = i < 3; });
    world.dog.x = 1342; world.dog.y = 1492; world.dog.dir = 1;
    world.dog.moving = true; world.dog.phase = 2.6;
    world.player.x = 1462; world.player.y = 1408; world.player.dir = 1;
    world.player.walkPhase = 2.2; world.player.moving = true; world.player.speed = 180;
    world.cart.x = 1618; world.cart.y = 1468; world.cart.angle = -0.38;
    world.cam.x = 1590; world.cam.y = 1292;
    world.discovered = new Set(['market', 'clock']);
    world.toast = null; world.toastT = 0;
    // Mabel stands right by the courier, mid-conversation.
    const mabel = world.npcs[0];
    mabel.x = 1396; mabel.y = 1412; mabel.tx = mabel.x; mabel.ty = mabel.y;
    mabel.dir = 1; mabel.moving = false; mabel.talked = true;
    world.talk = { name: mabel.name, line: mabel.line, x: mabel.x, y: mabel.y };
    world.talkT = 4.6;
    world.route = findRoute(world.player.x, world.player.y, QUESTS[1].x, QUESTS[1].y);
    return;
  }
  if (name === 'play') {
    // Driving the cart west on the mill road through passing rain,
    // Biscuit riding the parcel bed, a lost parcel waiting up the road.
    world.mode = 'play';
    world.dayT = 0.56; world.weather = 'rain'; world.rainAmt = 1;
    world.questIndex = 1;
    world.carrying = '3 parcels';
    world.coins = 90; world.score = 270; world.clock = 168;
    world.parcelsFound = 4;
    world.parcels.forEach((p, i) => { p.found = i < 4 && i !== 1; });
    world.driving = true;
    world.cart.x = 845; world.cart.y = 1148; world.cart.angle = Math.PI + 0.42;
    world.cart.speed = 430; world.cart.wheel = 9;
    world.dog.x = world.cart.x - Math.cos(world.cart.angle) * 34;
    world.dog.y = world.cart.y - Math.sin(world.cart.angle) * 34 - 6;
    world.dog.dir = -1; world.dog.moving = true; world.dog.phase = 4.1;
    world.player.x = world.cart.x; world.player.y = world.cart.y;
    world.cam.x = 780; world.cam.y = 988;
    world.discovered = new Set(['market', 'clock', 'pine']);
    world.toast = null; world.toastT = 0;
    world.route = findRoute(world.cart.x, world.cart.y, QUESTS[1].x, QUESTS[1].y);
    return;
  }
  if (name === 'end') {
    // Starlit festival night: lamps, moon, all 12 quests checked and
    // every lost parcel recovered, Biscuit celebrating beside you.
    world.mode = 'win';
    world.dayT = 0.86; world.weather = 'sun'; world.rainAmt = 0;
    world.questIndex = QUESTS.length;
    world.coins = 720; world.score = 1960; world.clock = 754;
    world.talkedCount = 10;
    world.parcelsFound = world.parcels.length;
    world.parcels.forEach(p => { p.found = true; });
    world.player.x = 2025; world.player.y = 1385; world.player.dir = -1;
    world.dog.x = 1938; world.dog.y = 1448; world.dog.dir = 1;
    world.dog.moving = false; world.dog.phase = 1.2;
    world.cart.x = 1975; world.cart.y = 1510; world.cart.angle = -0.3;
    world.cam.x = 1720; world.cam.y = 1210;
    world.discovered = new Set(['market', 'clock', 'mill', 'bridge', 'pine', 'farm', 'falls', 'beacon']);
    world.route = [];
    for (let i = 0; i < 130; i++) {
      world.confetti.push({
        x: 1250 + (i * 37) % 950,
        y: 830 + (i * 53) % 620,
        vx: 0, vy: 0, rot: i * 0.7, vr: 0,
        color: ['#e4572e', '#f2b705', '#2e86ab', '#d6336c', '#06d6a0'][i % 5],
      });
    }
  }
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) applyShot(shot);

function expose() {
  window.__game = {
    get world() { return world; },
    start: startGame,
    restart,
    toggleCart: () => toggleCart(world),
  };
}
expose();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!world.shotFrozen) {
    updateWorld(world, inputVector(), dt);
    birdTimer -= dt;
    if (birdTimer < 0) { birdTimer = 5 + Math.random() * 7; audio.sfxBird(); }
  }
  drawGame(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
