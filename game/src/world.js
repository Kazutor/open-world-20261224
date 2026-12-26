// World simulation: the courier on foot, the delivery cart, Biscuit the
// dog, NPC villagers, the 12-quest chain, 12 lost parcels to recover, gold
// route finding over the road graph, and collisions.

import {
  WORLD_W, WORLD_H, NODES, ROADS, RIVER, BRIDGE, LANDMARKS, QUESTS,
  HOUSES, NPC_NAMES, NPC_COLORS, NPC_LINES, DOG_NAME, DOG_SNIFF_RADIUS,
  LOST_PARCELS, makeRng, dist, distToSegment,
} from './config.js';
import * as audio from './audio.js';

export function createWorld() {
  const rng = makeRng(20261224);
  const trees = scatterTrees(rng);
  const flowers = scatterFlowers(rng);
  const npcs = NPC_NAMES.map((name, i) => ({
    name, color: NPC_COLORS[i], line: NPC_LINES[name], talked: false,
    x: 1450 + rng() * 380, y: 1180 + rng() * 330,
    tx: 0, ty: 0, wait: rng() * 3, phase: rng() * 6.28, dir: 1, moving: false,
  }));
  npcs.forEach(n => { n.tx = n.x; n.ty = n.y; });
  const sheep = Array.from({ length: 9 }, () => ({
    x: 950 + rng() * 380, y: 1580 + rng() * 180, phase: rng() * 6.28, dir: rng() > 0.5 ? 1 : -1,
  }));
  const birds = Array.from({ length: 7 }, (_, i) => ({
    x: rng() * WORLD_W, y: 200 + rng() * 500, vx: 55 + rng() * 45, phase: i * 1.7,
  }));
  return {
    mode: 'start',           // start | play | pause | win
    time: 0, clock: 0, coins: 0, score: 0,
    questIndex: 0, carrying: null, toast: null, toastT: 0,
    discovered: new Set(['market']),
    player: { x: 1540, y: 1452, vx: 0, vy: 0, dir: 1, walkPhase: 0, moving: false, speed: 0 },
    // Biscuit starts at the courier's heels, tail already wagging.
    dog: { name: DOG_NAME, x: 1486, y: 1496, dir: 1, phase: 0, moving: false,
           sniffing: false, barkT: 0 },
    parcels: LOST_PARCELS.map(p => ({ x: p.x, y: p.y, found: false })),
    parcelsFound: 0,
    cart: { x: 1652, y: 1478, angle: -0.5, speed: 0, wheel: 0 },
    driving: false,
    moveTarget: null,
    cam: { x: 1600, y: 1330 },
    trees, flowers, npcs, sheep, birds,
    particles: [], confetti: [],
    route: [], routeKey: '',
    shotFrozen: false,
    // Day-night + weather: dayT 0..1 (0.30 = morning start, one full cycle
    // is 240 s of play); weather cycles sun -> clouds -> rain -> sun.
    dayT: 0.30, weather: 'sun', weatherT: 55, rainAmt: 0,
    talk: null, talkT: 0, talkedCount: 0,
  };
}

// 0 = deep night, 1 = full daylight; dusk/dawn sit in between.
export function daylight(world) {
  const t = world.dayT;
  const sun = Math.sin((t - 0.22) / 0.56 * Math.PI); // dawn 05:17, dusk 18:43
  return Math.max(0, Math.min(1, sun * 1.5));
}

export function clockLabel(world) {
  const hours = world.dayT * 24;
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

// Nearest villager in talking range, or null. On foot only — no shouting
// from the cart.
export function nearNpc(world) {
  if (world.driving || world.mode !== 'play') return null;
  let best = null, bestD = 118;
  for (const npc of world.npcs) {
    const d = dist(world.player.x, world.player.y, npc.x, npc.y);
    if (d < bestD) { bestD = d; best = npc; }
  }
  return best;
}

export function talkTo(world, npc) {
  const target = npc || nearNpc(world);
  if (!target) return false;
  world.talk = { name: target.name, line: target.line, x: target.x, y: target.y };
  world.talkT = 4.6;
  target.wait = Math.max(target.wait, 3.2);
  target.dir = world.player.x >= target.x ? 1 : -1;
  if (!target.talked) {
    target.talked = true;
    world.talkedCount += 1;
    world.score += 15;
  }
  audio.sfxPickup();
  return true;
}

function nearRoadOrRiver(x, y, pad) {
  for (const [a, b] of ROADS) if (distToSegment(x, y, NODES[a], NODES[b]) < pad) return true;
  for (let i = 0; i < RIVER.length - 1; i++) {
    if (distToSegment(x, y, RIVER[i], RIVER[i + 1]) < pad) return true;
  }
  return false;
}

function scatterTrees(rng) {
  const trees = [];
  let guard = 0;
  while (trees.length < 340 && guard++ < 6000) {
    const x = 90 + rng() * (WORLD_W - 180);
    const y = 90 + rng() * (WORLD_H - 180);
    if (nearRoadOrRiver(x, y, 95)) continue;
    if (LANDMARKS.some(l => dist(x, y, l.x, l.y) < 190)) continue;
    if (HOUSES.some(h => x > h[0] - 70 && x < h[0] + h[2] + 70 && y > h[1] - 70 && y < h[1] + h[3] + 70)) continue;
    const pine = y < 850 || x < 420;
    trees.push({ x, y, r: 26 + rng() * 22, pine, hue: rng() });
  }
  return trees;
}

function scatterFlowers(rng) {
  const colors = ['#ff5d8f', '#ffd166', '#ffffff', '#c77dff', '#ff8fa3'];
  return Array.from({ length: 420 }, () => ({
    x: 60 + rng() * (WORLD_W - 120), y: 60 + rng() * (WORLD_H - 120),
    color: colors[Math.floor(rng() * colors.length)], r: 2.5 + rng() * 2.5,
  })).filter(f => !nearRoadOrRiver(f.x, f.y, 52));
}

// --- Route finding: Dijkstra over the road graph -------------------------
export function findRoute(fromX, fromY, toX, toY) {
  const names = Object.keys(NODES);
  const nearest = (x, y) => names.reduce((best, n) =>
    dist(x, y, NODES[n].x, NODES[n].y) < dist(x, y, NODES[best].x, NODES[best].y) ? n : best, names[0]);
  const start = nearest(fromX, fromY);
  const goal = nearest(toX, toY);
  const adj = {};
  names.forEach(n => { adj[n] = []; });
  for (const [a, b] of ROADS) {
    const w = dist(NODES[a].x, NODES[a].y, NODES[b].x, NODES[b].y);
    adj[a].push([b, w]); adj[b].push([a, w]);
  }
  const cost = { [start]: 0 };
  const prev = {};
  const open = new Set(names);
  while (open.size) {
    let cur = null;
    for (const n of open) if (cost[n] !== undefined && (cur === null || cost[n] < cost[cur])) cur = n;
    if (cur === null || cur === goal) break;
    open.delete(cur);
    for (const [next, w] of adj[cur]) {
      const c = cost[cur] + w;
      if (cost[next] === undefined || c < cost[next]) { cost[next] = c; prev[next] = cur; }
    }
  }
  const path = [];
  let cur = goal;
  while (cur && cur !== start) { path.unshift(NODES[cur]); cur = prev[cur]; }
  path.unshift(NODES[start]);
  return [{ x: fromX, y: fromY }, ...path, { x: toX, y: toY }];
}

export function currentQuest(world) {
  return world.questIndex < QUESTS.length ? QUESTS[world.questIndex] : null;
}

export function actorPos(world) {
  return world.driving ? world.cart : world.player;
}

function onRoad(x, y) {
  return ROADS.some(([a, b]) => distToSegment(x, y, NODES[a], NODES[b]) < 62);
}

function inRiver(x, y) {
  if (x > BRIDGE.x && x < BRIDGE.x + BRIDGE.w && y > BRIDGE.y && y < BRIDGE.y + BRIDGE.h) return false;
  for (let i = 0; i < RIVER.length - 1; i++) {
    if (distToSegment(x, y, RIVER[i], RIVER[i + 1]) < 58) return true;
  }
  return false;
}

// Push a circle out of houses, trees, the river and the valley rim.
function collide(world, p, radius) {
  p.x = Math.max(70, Math.min(WORLD_W - 70, p.x));
  p.y = Math.max(70, Math.min(WORLD_H - 70, p.y));
  for (const h of HOUSES) {
    const cx = Math.max(h[0], Math.min(h[0] + h[2], p.x));
    const cy = Math.max(h[1], Math.min(h[1] + h[3], p.y));
    const d = dist(p.x, p.y, cx, cy);
    if (d < radius && d > 0.01) {
      p.x = cx + (p.x - cx) / d * radius;
      p.y = cy + (p.y - cy) / d * radius;
    } else if (d <= 0.01) { p.y = h[1] + h[3] + radius; }
  }
  for (const t of world.trees) {
    const d = dist(p.x, p.y, t.x, t.y);
    const min = radius + 13;
    if (d < min && d > 0.01) {
      p.x = t.x + (p.x - t.x) / d * min;
      p.y = t.y + (p.y - t.y) / d * min;
    }
  }
  if (inRiver(p.x, p.y)) {
    // Slide back toward the nearest bank point on the river centreline.
    let best = null, bestD = 1e9;
    for (let i = 0; i < RIVER.length - 1; i++) {
      const a = RIVER[i], b = RIVER[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      const qx = a.x + dx * t, qy = a.y + dy * t;
      const d = dist(p.x, p.y, qx, qy);
      if (d < bestD) { bestD = d; best = { qx, qy }; }
    }
    if (best && bestD > 0.01) {
      p.x = best.qx + (p.x - best.qx) / bestD * 60;
      p.y = best.qy + (p.y - best.qy) / bestD * 60;
    }
  }
}

function burst(world, x, y, colors, n, power) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * power;
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.7 + Math.random() * 0.7, t: 0,
      color: colors[i % colors.length], r: 3 + Math.random() * 4,
    });
  }
}

function completeQuest(world) {
  const quest = currentQuest(world);
  if (!quest) return;
  const isPickup = Boolean(quest.carryAfter) && quest.carryAfter !== world.carrying;
  world.coins += 50;
  world.score += 100;
  world.carrying = quest.carryAfter;
  world.toast = quest.say;
  world.toastT = 4.2;
  burst(world, quest.x, quest.y - 30, ['#ffd166', '#ff5d8f', '#ffffff', '#06d6a0'], 42, 240);
  world.questIndex += 1;
  world.routeKey = '';
  if (world.questIndex >= QUESTS.length) {
    world.mode = 'win';
    audio.sfxFanfare();
    for (let i = 0; i < 160; i++) {
      world.confetti.push({
        x: world.player.x + (Math.random() - 0.5) * 900,
        y: world.player.y - 320 - Math.random() * 300,
        vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 110,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8,
        color: ['#e4572e', '#f2b705', '#2e86ab', '#d6336c', '#06d6a0'][i % 5],
      });
    }
  } else if (isPickup) audio.sfxPickup();
  else audio.sfxDeliver();
}

// Biscuit's brain: ride the cart bed while driving; on foot, dash toward
// the nearest lost parcel inside sniffing range (nose up, barking), else
// trot to a heel spot behind the courier and sit-wag when caught up.
function updateDog(world, dt) {
  const dog = world.dog;
  if (dog.barkT > 0) dog.barkT -= dt;
  if (world.driving) {
    // Perched on the parcel bed, ears in the wind.
    dog.x = world.cart.x - Math.cos(world.cart.angle) * 34;
    dog.y = world.cart.y - Math.sin(world.cart.angle) * 34 - 6;
    dog.dir = Math.cos(world.cart.angle) >= 0 ? 1 : -1;
    dog.moving = world.cart.speed > 12;
    dog.sniffing = false;
    dog.phase += dt * (dog.moving ? 11 : 3);
    return;
  }
  const p = world.player;
  let target = null;
  let bestD = DOG_SNIFF_RADIUS;
  for (const parcel of world.parcels) {
    if (parcel.found) continue;
    const d = dist(p.x, p.y, parcel.x, parcel.y);
    if (d < bestD) { bestD = d; target = parcel; }
  }
  dog.sniffing = Boolean(target) && world.mode === 'play';
  if (dog.sniffing && dog.barkT <= 0 && bestD > 150) {
    dog.barkT = 5;
    world.toast = `${DOG_NAME} smells a lost parcel nearby!`;
    world.toastT = Math.max(world.toastT, 2.4);
  }
  const heelX = p.x - p.dir * 58;
  const heelY = p.y + 26;
  const tx = target ? target.x : heelX;
  const ty = target ? target.y + 18 : heelY;
  const d = dist(dog.x, dog.y, tx, ty);
  const stopAt = target ? 34 : 16;
  if (d > stopAt) {
    const speed = Math.min(430, 190 + d * 1.15);
    dog.x += (tx - dog.x) / d * speed * dt;
    dog.y += (ty - dog.y) / d * speed * dt;
    dog.moving = true;
    if (Math.abs(tx - dog.x) > 6) dog.dir = tx >= dog.x ? 1 : -1;
    dog.phase += dt * speed / 9;
    // No tree/house collision for Biscuit — a dog squeezes through gaps
    // that stop a courier, and he must never get stuck behind a trunk.
    dog.x = Math.max(60, Math.min(WORLD_W - 60, dog.x));
    dog.y = Math.max(60, Math.min(WORLD_H - 60, dog.y));
  } else {
    dog.moving = false;
    dog.phase += dt * 6; // happy tail-wag idle
    if (!target && Math.abs(p.x - dog.x) > 8) dog.dir = p.x >= dog.x ? 1 : -1;
  }
}

// Driving or walking over a lost parcel recovers it.
function collectParcels(world, actor) {
  for (const parcel of world.parcels) {
    if (parcel.found) continue;
    if (dist(actor.x, actor.y, parcel.x, parcel.y) < 76) {
      parcel.found = true;
      world.parcelsFound += 1;
      world.score += 30;
      world.coins += 10;
      burst(world, parcel.x, parcel.y - 18, ['#ffd166', '#d9a05b', '#ffffff'], 26, 190);
      world.toast = world.parcelsFound >= world.parcels.length
        ? `All ${world.parcels.length} lost parcels recovered — good dog, ${DOG_NAME}!`
        : `Lost parcel recovered ${world.parcelsFound}/${world.parcels.length}  (+30)`;
      world.toastT = 3.2;
      audio.sfxPickup();
    }
  }
}

export function toggleCart(world) {
  if (world.mode !== 'play') return;
  if (world.driving) {
    world.driving = false;
    world.player.x = world.cart.x + Math.cos(world.cart.angle + Math.PI / 2) * 62;
    world.player.y = world.cart.y + Math.sin(world.cart.angle + Math.PI / 2) * 62;
    world.cart.speed = 0;
    collide(world, world.player, 20);
    audio.sfxDoor();
    audio.setEngine(false, 0);
  } else if (dist(world.player.x, world.player.y, world.cart.x, world.cart.y) < 105) {
    world.driving = true;
    world.moveTarget = null;
    audio.sfxDoor();
  }
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.toastT > 0) world.toastT -= dt;
  if (world.talkT > 0) world.talkT -= dt;
  // The vale's day turns and its weather passes, even behind the menus.
  world.dayT = (world.dayT + dt / 240) % 1;
  world.weatherT -= dt;
  if (world.weatherT <= 0) {
    world.weather = world.weather === 'sun' ? 'clouds'
      : world.weather === 'clouds' ? 'rain' : 'sun';
    world.weatherT = world.weather === 'rain' ? 34 : 52;
    if (world.mode === 'play') {
      world.toast = world.weather === 'rain' ? 'Rain over the vale — mind the wet roads!'
        : world.weather === 'sun' ? 'The sun is back over Emberwick Vale.' : 'Clouds gathering...';
      world.toastT = 3;
    }
  }
  const rainTarget = world.weather === 'rain' ? 1 : 0;
  world.rainAmt += Math.max(-dt * 0.5, Math.min(dt * 0.5, rainTarget - world.rainAmt));

  // Ambient life always drifts, even behind the start and win screens.
  for (const npc of world.npcs) {
    npc.phase += dt * (npc.moving ? 9 : 2);
    if (npc.wait > 0) { npc.wait -= dt; npc.moving = false; continue; }
    const d = dist(npc.x, npc.y, npc.tx, npc.ty);
    if (d < 8) {
      npc.wait = 1 + Math.random() * 3;
      npc.tx = 1380 + Math.random() * 560;
      npc.ty = 1120 + Math.random() * 460;
    } else {
      npc.moving = true;
      npc.dir = npc.tx >= npc.x ? 1 : -1;
      npc.x += (npc.tx - npc.x) / d * 62 * dt;
      npc.y += (npc.ty - npc.y) / d * 62 * dt;
    }
  }
  for (const sheep of world.sheep) {
    sheep.phase += dt;
    sheep.x += Math.sin(sheep.phase * 0.35) * 14 * dt * sheep.dir;
  }
  for (const bird of world.birds) {
    bird.x += bird.vx * dt;
    bird.y += Math.sin(world.time * 1.4 + bird.phase) * 16 * dt;
    if (bird.x > WORLD_W + 80) { bird.x = -80; bird.y = 180 + Math.random() * 520; }
  }
  if (!world.shotFrozen) updateDog(world, dt);
  for (const p of world.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
  }
  world.particles = world.particles.filter(p => p.t < p.life);
  for (const c of world.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    if (c.y > world.player.y + 420) c.y = world.player.y - 380;
  }
  if (world.mode !== 'play') { audio.setEngine(false, 0); return; }
  world.clock += dt;

  // Desired movement direction: keys win, otherwise click-to-move target.
  let mx = input.x, my = input.y;
  const actor = actorPos(world);
  if (mx === 0 && my === 0 && world.moveTarget) {
    const d = dist(actor.x, actor.y, world.moveTarget.x, world.moveTarget.y);
    if (d < 26) world.moveTarget = null;
    else { mx = (world.moveTarget.x - actor.x) / d; my = (world.moveTarget.y - actor.y) / d; }
  }
  const mag = Math.hypot(mx, my);
  if (mag > 0) { mx /= mag; my /= mag; }

  if (world.driving) {
    const cart = world.cart;
    const road = onRoad(cart.x, cart.y);
    const top = (road ? 470 : 300) * (input.boost ? 1.35 : 1);
    if (mag > 0) {
      const want = Math.atan2(my, mx);
      let turn = want - cart.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      cart.angle += Math.max(-3.4 * dt, Math.min(3.4 * dt, turn * 7 * dt));
      cart.speed = Math.min(top, cart.speed + 520 * dt);
    } else {
      cart.speed = Math.max(0, cart.speed - 620 * dt);
    }
    cart.x += Math.cos(cart.angle) * cart.speed * dt;
    cart.y += Math.sin(cart.angle) * cart.speed * dt;
    cart.wheel += cart.speed * dt / 17;
    collide(world, cart, 34);
    world.player.x = cart.x; world.player.y = cart.y;
    world.player.dir = Math.cos(cart.angle) >= 0 ? 1 : -1;
    world.player.moving = cart.speed > 12;
    world.player.speed = cart.speed;
    if (cart.speed > 240 && Math.random() < 0.55) {
      world.particles.push({
        x: cart.x - Math.cos(cart.angle) * 46, y: cart.y - Math.sin(cart.angle) * 46 + 12,
        vx: -Math.cos(cart.angle) * 40, vy: -24, life: 0.55, t: 0,
        color: road ? 'rgba(210,190,150,0.8)' : 'rgba(140,190,110,0.8)', r: 6 + Math.random() * 7,
      });
    }
    audio.setEngine(true, cart.speed / 620);
  } else {
    const p = world.player;
    const road = onRoad(p.x, p.y);
    const top = (road ? 255 : 225) * (input.boost ? 1.45 : 1);
    p.vx += (mx * top - p.vx) * Math.min(1, dt * 10);
    p.vy += (my * top - p.vy) * Math.min(1, dt * 10);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.speed = Math.hypot(p.vx, p.vy);
    p.moving = p.speed > 24;
    if (p.moving) {
      p.walkPhase += dt * p.speed / 13;
      if (Math.abs(p.vx) > 18) p.dir = p.vx >= 0 ? 1 : -1;
      if (Math.floor(p.walkPhase / Math.PI) !== Math.floor((p.walkPhase - dt * p.speed / 13) / Math.PI)) {
        audio.sfxStep();
      }
    }
    collide(world, p, 20);
    audio.setEngine(false, 0);
  }

  // Landmark discovery + quest arrival.
  for (const lm of LANDMARKS) {
    if (!world.discovered.has(lm.id) && dist(actor.x, actor.y, lm.x, lm.y) < 300) {
      world.discovered.add(lm.id);
      world.score += 25;
      world.toast = 'Discovered: ' + lm.name + '  (+25)';
      world.toastT = 3;
    }
  }
  const quest = currentQuest(world);
  if (quest && dist(actor.x, actor.y, quest.x, quest.y) < 92) completeQuest(world);
  collectParcels(world, actor);

  // Refresh the gold route a few times a second.
  const key = world.questIndex + ':' + Math.round(actor.x / 90) + ':' + Math.round(actor.y / 90);
  if (quest && key !== world.routeKey) {
    world.routeKey = key;
    world.route = findRoute(actor.x, actor.y, quest.x, quest.y);
  }
  if (!quest) world.route = [];

  // Camera eases after the actor, looking a little ahead of travel.
  const lookX = actor.x + (world.driving ? Math.cos(world.cart.angle) * 90 : world.player.vx * 0.32);
  const lookY = actor.y + (world.driving ? Math.sin(world.cart.angle) * 60 : world.player.vy * 0.32);
  world.cam.x += (lookX - world.cam.x) * Math.min(1, dt * 4.2);
  world.cam.y += (lookY - world.cam.y) * Math.min(1, dt * 4.2);
}

export function routeDistance(world) {
  let total = 0;
  for (let i = 1; i < world.route.length; i++) {
    total += dist(world.route[i - 1].x, world.route[i - 1].y, world.route[i].x, world.route[i].y);
  }
  return Math.round(total / 10); // metres, for the quest banner
}
