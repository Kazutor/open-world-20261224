// All art is drawn in code on one 1280x720 canvas: the valley terrain, roads
// and river, 8 named landmarks, the courier, Biscuit the dog, the cart and
// 12 lost parcels, HUD quest banner with the parcel counter, minimap with
// the gold route, and the start-map / festival-complete screens.

import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, NODES, ROADS, RIVER, BRIDGE,
  LANDMARKS, QUESTS, HOUSES, FIELDS, TITLE, TAGLINE, dist,
} from './config.js';
import { currentQuest, actorPos, routeDistance, daylight, clockLabel, nearNpc } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(18,38,28,${alpha})`;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,209,102,0.9)';
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function labelPlate(ctx, str, x, y, color) {
  ctx.font = `800 17px ${FONT}`;
  const w = ctx.measureText(str).width + 26;
  rr(ctx, x - w / 2, y - 15, w, 30, 15);
  ctx.fillStyle = 'rgba(16,34,24,0.88)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.stroke();
  text(ctx, str, x, y + 1, 17, '#ffffff', 'center');
}

// --- Terrain --------------------------------------------------------------
function drawTerrain(ctx, world, cam) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#8fce62');
  grad.addColorStop(1, '#69ad4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y);

  // Mown grass stripes + meadow patches.
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let x = 0; x < WORLD_W; x += 260) ctx.fillRect(x, 0, 130, WORLD_H);
  const patches = [[500, 500, 420], [2500, 1500, 480], [1200, 2100, 520], [2900, 350, 380], [350, 1250, 360]];
  ctx.fillStyle = 'rgba(46,125,50,0.20)';
  for (const [x, y, r] of patches) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0.4, 0, 6.29); ctx.fill(); }

  // Crop fields with furrows.
  for (const f of FIELDS) {
    ctx.fillStyle = f.color;
    rr(ctx, f.x, f.y, f.w, f.h, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,0.35)';
    ctx.lineWidth = 5;
    for (let y = f.y + 26; y < f.y + f.h - 10; y += 34) {
      ctx.beginPath(); ctx.moveTo(f.x + 14, y); ctx.lineTo(f.x + f.w - 14, y); ctx.stroke();
    }
    if (f.crop === 'pumpkin') {
      ctx.fillStyle = '#e4572e';
      for (let i = 0; i < 26; i++) {
        const px = f.x + 40 + (i * 173) % (f.w - 80);
        const py = f.y + 40 + (i * 97) % (f.h - 80);
        ctx.beginPath(); ctx.ellipse(px, py, 15, 11, 0, 0, 6.29); ctx.fill();
      }
    }
  }

  // River with sandy banks and moving sparkle.
  const riverPath = (width, style) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(RIVER[0].x, RIVER[0].y);
    for (let i = 1; i < RIVER.length - 1; i++) {
      const mx = (RIVER[i].x + RIVER[i + 1].x) / 2;
      const my = (RIVER[i].y + RIVER[i + 1].y) / 2;
      ctx.quadraticCurveTo(RIVER[i].x, RIVER[i].y, mx, my);
    }
    ctx.lineTo(RIVER[RIVER.length - 1].x, RIVER[RIVER.length - 1].y);
    ctx.stroke();
  };
  riverPath(138, '#e8d29a');
  riverPath(112, '#3fa7d6');
  riverPath(78, '#5ec2e8');
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 5;
  ctx.setLineDash([26, 60]);
  ctx.lineDashOffset = -world.time * 55;
  riverPath(5, 'rgba(255,255,255,0.0)');
  ctx.beginPath();
  ctx.moveTo(RIVER[0].x - 24, RIVER[0].y);
  for (const p of RIVER) ctx.lineTo(p.x - 24, p.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Valley rim: a ring of soft hills so the world edge reads as a place.
  ctx.fillStyle = '#4e8f3f';
  for (let x = -40; x < WORLD_W + 80; x += 150) {
    hill(ctx, x, 26); hill(ctx, x + 70, WORLD_H - 20);
  }
  for (let y = 60; y < WORLD_H; y += 150) {
    hill(ctx, 24, y); hill(ctx, WORLD_W - 24, y + 70);
  }

  // Roads: pale dirt with a darker edge and centre dashes.
  for (const pass of [[104, '#b98d55'], [92, '#e3c188']]) {
    ctx.strokeStyle = pass[1];
    ctx.lineWidth = pass[0];
    ctx.lineCap = 'round';
    for (const [a, b] of ROADS) {
      ctx.beginPath();
      ctx.moveTo(NODES[a].x, NODES[a].y);
      ctx.lineTo(NODES[b].x, NODES[b].y);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255,251,235,0.75)';
  ctx.lineWidth = 6;
  ctx.setLineDash([34, 30]);
  for (const [a, b] of ROADS) {
    ctx.beginPath();
    ctx.moveTo(NODES[a].x, NODES[a].y);
    ctx.lineTo(NODES[b].x, NODES[b].y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Town plaza around the market.
  ctx.fillStyle = '#d9b77c';
  ctx.beginPath(); ctx.ellipse(1600, 1310, 330, 235, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(146,104,52,0.5)';
  ctx.lineWidth = 4;
  for (const r of [90, 170, 250]) {
    ctx.beginPath(); ctx.ellipse(1600, 1310, r * 1.35, r, 0, 0, 6.29); ctx.stroke();
  }

  // Flowers.
  for (const f of world.flowers) {
    if (Math.abs(f.x - cam.x) > 760 || Math.abs(f.y - cam.y) > 460) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function hill(ctx, x, y) {
  ctx.beginPath();
  ctx.ellipse(x, y, 105, 62, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.ellipse(x - 26, y - 18, 52, 26, -0.4, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#4e8f3f';
}

// --- Gold quest route ------------------------------------------------------
function drawRoute(ctx, world, cam) {
  if (world.route.length < 2) return;
  ctx.save();
  ctx.translate(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [width, style, dash] of [
    [13, 'rgba(70,45,0,0.55)', []],
    [8, '#ffd166', []],
    [8, '#fff3c4', [2, 30]],
  ]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = dash.length ? -world.time * 90 : 0;
    ctx.beginPath();
    ctx.moveTo(world.route[0].x, world.route[0].y);
    for (const p of world.route.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawObjectiveBeacon(ctx, world, cam) {
  const quest = currentQuest(world);
  if (!quest) return;
  const x = quest.x + VIEW_W / 2 - cam.x;
  const y = quest.y + VIEW_H / 2 - cam.y;
  const pulse = 1 + Math.sin(world.time * 4) * 0.14;
  ctx.save();
  if (x > -90 && x < VIEW_W + 90 && y > -90 && y < VIEW_H + 90) {
    ctx.strokeStyle = 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(x, y, 62 * pulse, 30 * pulse, 0, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, 44 * pulse, 21 * pulse, 0, 0, 6.29); ctx.stroke();
    const bob = Math.sin(world.time * 3.2) * 8;
    star(ctx, x, y - 104 + bob, 30, '#ffd166', '#8a5a00');
    // No name plate here: the landmark's own label and the quest banner name it.
  } else {
    // Off-screen: a gold arrow pinned to the screen edge.
    const cx = Math.max(56, Math.min(VIEW_W - 56, x));
    const cy = Math.max(120, Math.min(VIEW_H - 96, y));
    const ang = Math.atan2(y - VIEW_H / 2, x - VIEW_W / 2);
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#8a5a00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(34, 0); ctx.lineTo(-16, -22); ctx.lineTo(-6, 0); ctx.lineTo(-16, 22);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function star(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

// --- Buildings & landmarks --------------------------------------------------
function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,50,25,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}

function drawHouse(ctx, h) {
  const [x, y, w, hh, roof] = h;
  shadow(ctx, x + w / 2 + 8, y + hh + 8, w * 0.58, 16);
  ctx.fillStyle = '#fdf3d8';
  rr(ctx, x, y + hh * 0.34, w, hh * 0.66, 6); ctx.fill();
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + hh * 0.42);
  ctx.lineTo(x + w / 2, y - hh * 0.16);
  ctx.lineTo(x + w + 10, y + hh * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - hh * 0.16);
  ctx.lineTo(x + w + 10, y + hh * 0.42);
  ctx.lineTo(x + w / 2, y + hh * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a21';
  rr(ctx, x + w / 2 - 13, y + hh - 42, 26, 42, 5); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, x + 14, y + hh * 0.52, 22, 22, 4); ctx.fill();
  rr(ctx, x + w - 36, y + hh * 0.52, 22, 22, 4); ctx.fill();
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3;
  ctx.strokeRect(x + 14, y + hh * 0.52, 22, 22);
  ctx.strokeRect(x + w - 36, y + hh * 0.52, 22, 22);
}

function drawTree(ctx, t, time) {
  shadow(ctx, t.x + 7, t.y + t.r * 0.72, t.r * 0.9, t.r * 0.34);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(t.x - 5, t.y + t.r * 0.2, 10, t.r * 0.62);
  const sway = Math.sin(time * 1.3 + t.x * 0.01) * 2;
  if (t.pine) {
    const greens = ['#14532d', '#1b7a43', '#229954'];
    for (let i = 0; i < 3; i++) {
      const w = t.r * (1.25 - i * 0.3);
      const top = t.y - t.r * (0.55 + i * 0.52);
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(t.x - w + sway * i * 0.4, top + t.r * 0.78);
      ctx.lineTo(t.x + sway * (i + 1) * 0.4, top);
      ctx.lineTo(t.x + w + sway * i * 0.4, top + t.r * 0.78);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const greens = ['#2f9e44', '#37b24d', '#51cf66'];
    const blobs = [[0, -0.35, 1], [-0.62, 0.05, 0.72], [0.62, 0.05, 0.72], [0, 0.22, 0.8]];
    blobs.forEach(([dx, dy, s], i) => {
      ctx.fillStyle = greens[i % 3];
      ctx.beginPath();
      ctx.arc(t.x + dx * t.r + sway, t.y + dy * t.r, t.r * s * 0.78, 0, 6.29);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath(); ctx.arc(t.x - t.r * 0.3 + sway, t.y - t.r * 0.55, t.r * 0.34, 0, 6.29); ctx.fill();
    if (t.hue > 0.72) {
      ctx.fillStyle = '#e4572e';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(t.x + Math.cos(i * 2.4) * t.r * 0.55, t.y + Math.sin(i * 2.4) * t.r * 0.4, 4.5, 0, 6.29);
        ctx.fill();
      }
    }
  }
}

function drawMarket(ctx, world, lm) {
  const stalls = [[-190, -40, '#e4572e'], [-70, -78, '#2e86ab'], [60, -78, '#f2b705'],
                  [185, -40, '#7c4dbd'], [-130, 62, '#1b7a43'], [140, 62, '#d6336c']];
  for (const [dx, dy, color] of stalls) {
    const x = lm.x + dx, y = lm.y + dy;
    shadow(ctx, x + 6, y + 44, 62, 14);
    ctx.fillStyle = '#8a5a2b';
    rr(ctx, x - 52, y + 6, 104, 38, 6); ctx.fill();
    const goods = ['#e4572e', '#f2b705', '#51cf66', '#ff5d8f'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = goods[i % 4];
      ctx.beginPath(); ctx.arc(x - 38 + i * 15, y + 2, 8, 0, 6.29); ctx.fill();
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : color;
      ctx.beginPath();
      ctx.moveTo(x - 60 + i * 20, y - 6);
      ctx.lineTo(x - 50 + i * 20, y - 44);
      ctx.lineTo(x - 30 + i * 20, y - 44);
      ctx.lineTo(x - 40 + i * 20, y - 6);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 54, y - 6); ctx.lineTo(x - 54, y + 42);
    ctx.moveTo(x + 54, y - 6); ctx.lineTo(x + 54, y + 42); ctx.stroke();
  }
  // Festival bunting over the plaza.
  ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.lineWidth = 3;
  const flagColors = ['#e4572e', '#f2b705', '#2e86ab', '#d6336c', '#06d6a0'];
  for (const [x1, y1, x2, y2] of [[lm.x - 250, lm.y - 130, lm.x + 250, lm.y - 130],
                                 [lm.x - 270, lm.y + 120, lm.x + 270, lm.y + 120]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 52, x2, y2); ctx.stroke();
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      const fx = x1 + (x2 - x1) * t;
      const fy = y1 + 104 * t * (1 - t);
      ctx.fillStyle = flagColors[i % 5];
      ctx.beginPath();
      ctx.moveTo(fx - 11, fy); ctx.lineTo(fx + 11, fy); ctx.lineTo(fx, fy + 24);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawClocktower(ctx, world, lm) {
  shadow(ctx, lm.x + 14, lm.y + 108, 66, 17);
  ctx.fillStyle = '#e8dcc3';
  rr(ctx, lm.x - 42, lm.y - 96, 84, 204, 8); ctx.fill();
  ctx.fillStyle = '#c9b48a';
  rr(ctx, lm.x - 42, lm.y + 62, 84, 46, 8); ctx.fill();
  ctx.fillStyle = '#7c4dbd';
  ctx.beginPath();
  ctx.moveTo(lm.x - 56, lm.y - 92);
  ctx.lineTo(lm.x, lm.y - 176);
  ctx.lineTo(lm.x + 56, lm.y - 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(lm.x, lm.y - 182, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(lm.x, lm.y - 52, 34, 0, 6.29); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#5e35b1'; ctx.stroke();
  const mins = world.time * 0.5;
  ctx.strokeStyle = '#263238'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lm.x, lm.y - 52);
  ctx.lineTo(lm.x + Math.cos(mins - 1.57) * 24, lm.y - 52 + Math.sin(mins - 1.57) * 24); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(lm.x, lm.y - 52);
  ctx.lineTo(lm.x + 13, lm.y - 66); ctx.stroke();
  ctx.fillStyle = '#5e35b1';
  rr(ctx, lm.x - 16, lm.y + 40, 32, 68, 14); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, lm.x - 13, lm.y - 6, 26, 34, 12); ctx.fill();
}

function drawMill(ctx, world, lm) {
  shadow(ctx, lm.x + 16, lm.y + 112, 78, 18);
  ctx.fillStyle = '#fdf3d8';
  ctx.beginPath();
  ctx.moveTo(lm.x - 56, lm.y + 108);
  ctx.lineTo(lm.x - 34, lm.y - 84);
  ctx.lineTo(lm.x + 34, lm.y - 84);
  ctx.lineTo(lm.x + 56, lm.y + 108);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e86ab';
  ctx.beginPath();
  ctx.moveTo(lm.x - 46, lm.y - 80);
  ctx.lineTo(lm.x, lm.y - 138);
  ctx.lineTo(lm.x + 46, lm.y - 80);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a21';
  rr(ctx, lm.x - 16, lm.y + 52, 32, 56, 6); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, lm.x - 13, lm.y - 30, 26, 30, 5); ctx.fill();
  // Four turning sails.
  ctx.save();
  ctx.translate(lm.x, lm.y - 62);
  ctx.rotate(world.time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -128); ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,225,0.95)';
    ctx.beginPath();
    ctx.moveTo(4, -34); ctx.lineTo(44, -52); ctx.lineTo(44, -126); ctx.lineTo(4, -122);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b98d55'; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, 6.29); ctx.fill();
  ctx.restore();
  // Flour sacks.
  ctx.fillStyle = '#e8dcc3';
  for (const [dx, dy] of [[-86, 92], [-58, 104], [72, 98]]) {
    ctx.beginPath(); ctx.ellipse(lm.x + dx, lm.y + dy, 22, 16, 0, 0, 6.29); ctx.fill();
  }
}

function drawBridge(ctx, lm) {
  ctx.fillStyle = '#9e9e9e';
  rr(ctx, BRIDGE.x - 16, BRIDGE.y - 8, BRIDGE.w + 32, BRIDGE.h + 16, 14); ctx.fill();
  ctx.fillStyle = '#bdbdbd';
  rr(ctx, BRIDGE.x - 6, BRIDGE.y + 8, BRIDGE.w + 12, BRIDGE.h - 16, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(80,80,80,0.45)'; ctx.lineWidth = 3;
  for (let x = BRIDGE.x + 26; x < BRIDGE.x + BRIDGE.w; x += 44) {
    ctx.beginPath(); ctx.moveTo(x, BRIDGE.y + 10); ctx.lineTo(x, BRIDGE.y + BRIDGE.h - 10); ctx.stroke();
  }
  ctx.fillStyle = '#757575';
  for (const y of [BRIDGE.y - 14, BRIDGE.y + BRIDGE.h + 2]) {
    rr(ctx, BRIDGE.x - 20, y, BRIDGE.w + 40, 14, 7); ctx.fill();
    for (let x = BRIDGE.x - 6; x < BRIDGE.x + BRIDGE.w + 14; x += 52) {
      ctx.beginPath(); ctx.arc(x, y + 7, 10, 0, 6.29); ctx.fill();
    }
  }
  // Lamp posts.
  for (const x of [BRIDGE.x + 8, BRIDGE.x + BRIDGE.w - 8]) {
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, BRIDGE.y - 8); ctx.lineTo(x, BRIDGE.y - 58); ctx.stroke();
    ctx.fillStyle = '#ffe082';
    ctx.beginPath(); ctx.arc(x, BRIDGE.y - 66, 11, 0, 6.29); ctx.fill();
  }
}

function drawPineTower(ctx, lm) {
  shadow(ctx, lm.x + 12, lm.y + 96, 64, 16);
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  for (const [x1, x2] of [[-52, -30], [52, 30], [-52, 30], [52, -30]]) {
    ctx.beginPath(); ctx.moveTo(lm.x + x1, lm.y + 96); ctx.lineTo(lm.x + x2, lm.y - 52); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2b';
  rr(ctx, lm.x - 62, lm.y - 66, 124, 22, 6); ctx.fill();
  ctx.fillStyle = '#fdf3d8';
  rr(ctx, lm.x - 48, lm.y - 132, 96, 68, 6); ctx.fill();
  ctx.fillStyle = '#1b7a43';
  ctx.beginPath();
  ctx.moveTo(lm.x - 62, lm.y - 128);
  ctx.lineTo(lm.x, lm.y - 190);
  ctx.lineTo(lm.x + 62, lm.y - 128);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, lm.x - 30, lm.y - 116, 60, 36, 5); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(lm.x, lm.y - 190); ctx.lineTo(lm.x + 40, lm.y - 178); ctx.lineTo(lm.x, lm.y - 164);
  ctx.closePath(); ctx.fill();
}

function drawFarm(ctx, world, lm) {
  shadow(ctx, lm.x + 12, lm.y + 84, 104, 18);
  ctx.fillStyle = '#c0392b';
  rr(ctx, lm.x - 92, lm.y - 46, 184, 128, 8); ctx.fill();
  ctx.fillStyle = '#922b21';
  ctx.beginPath();
  ctx.moveTo(lm.x - 106, lm.y - 42);
  ctx.lineTo(lm.x, lm.y - 122);
  ctx.lineTo(lm.x + 106, lm.y - 42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7;
  ctx.strokeRect(lm.x - 38, lm.y + 8, 76, 74);
  ctx.beginPath();
  ctx.moveTo(lm.x - 38, lm.y + 8); ctx.lineTo(lm.x + 38, lm.y + 82);
  ctx.moveTo(lm.x + 38, lm.y + 8); ctx.lineTo(lm.x - 38, lm.y + 82);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, lm.x - 20, lm.y - 78, 40, 34, 5); ctx.fill();
  // Silo.
  ctx.fillStyle = '#cfd8dc';
  rr(ctx, lm.x + 118, lm.y - 88, 56, 168, 10); ctx.fill();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath(); ctx.ellipse(lm.x + 146, lm.y - 88, 28, 18, 0, Math.PI, 0); ctx.fill();
  // Sunflowers.
  for (let i = 0; i < 16; i++) {
    const x = lm.x - 250 + (i * 67) % 210;
    const y = lm.y + 30 + (i * 53) % 150;
    const sway = Math.sin(world.time * 1.6 + i) * 3;
    ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y + 34); ctx.lineTo(x + sway, y); ctx.stroke();
    ctx.fillStyle = '#f2b705';
    for (let p = 0; p < 8; p++) {
      const a = p * Math.PI / 4;
      ctx.beginPath();
      ctx.ellipse(x + sway + Math.cos(a) * 13, y + Math.sin(a) * 13, 9, 6, a, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath(); ctx.arc(x + sway, y, 10, 0, 6.29); ctx.fill();
  }
}

function drawFalls(ctx, world, lm) {
  // Rocky cliff, falling water, plunge pool, crystals.
  ctx.fillStyle = '#8d99ae';
  ctx.beginPath();
  ctx.moveTo(lm.x - 150, lm.y + 150);
  ctx.lineTo(lm.x - 118, lm.y - 150);
  ctx.lineTo(lm.x + 130, lm.y - 170);
  ctx.lineTo(lm.x + 165, lm.y + 150);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6c7a89';
  ctx.beginPath();
  ctx.moveTo(lm.x + 30, lm.y - 160);
  ctx.lineTo(lm.x + 130, lm.y - 170);
  ctx.lineTo(lm.x + 165, lm.y + 150);
  ctx.lineTo(lm.x + 55, lm.y + 150);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#69ad4b';
  ctx.beginPath(); ctx.ellipse(lm.x, lm.y - 162, 150, 34, 0, 0, 6.29); ctx.fill();
  const grad = ctx.createLinearGradient(0, lm.y - 150, 0, lm.y + 130);
  grad.addColorStop(0, '#b3e5fc');
  grad.addColorStop(1, '#29b6f6');
  ctx.fillStyle = grad;
  rr(ctx, lm.x - 46, lm.y - 152, 92, 282, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 6;
  ctx.setLineDash([30, 36]);
  ctx.lineDashOffset = -world.time * 260;
  for (const dx of [-26, 0, 26]) {
    ctx.beginPath(); ctx.moveTo(lm.x + dx, lm.y - 140); ctx.lineTo(lm.x + dx, lm.y + 122); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath(); ctx.ellipse(lm.x, lm.y + 148, 132, 42, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 7; i++) {
    const fx = lm.x - 70 + i * 23 + Math.sin(world.time * 5 + i * 2) * 5;
    ctx.beginPath(); ctx.ellipse(fx, lm.y + 132, 17, 8, 0, 0, 6.29); ctx.fill();
  }
  // Rainbow in the spray.
  const rainbow = ['rgba(231,76,60,0.5)', 'rgba(242,183,5,0.5)', 'rgba(46,204,113,0.5)', 'rgba(52,152,219,0.5)'];
  rainbow.forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(lm.x, lm.y + 138, 118 - i * 11, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  });
  for (const [dx, dy, s] of [[-128, 118, 1], [124, 104, 0.8], [-96, 156, 0.65]]) {
    ctx.fillStyle = '#b388ff';
    ctx.beginPath();
    ctx.moveTo(lm.x + dx, lm.y + dy - 44 * s);
    ctx.lineTo(lm.x + dx + 17 * s, lm.y + dy);
    ctx.lineTo(lm.x + dx - 17 * s, lm.y + dy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e1bee7';
    ctx.beginPath();
    ctx.moveTo(lm.x + dx, lm.y + dy - 44 * s);
    ctx.lineTo(lm.x + dx + 17 * s, lm.y + dy);
    ctx.lineTo(lm.x + dx, lm.y + dy);
    ctx.closePath(); ctx.fill();
  }
}

function drawBeacon(ctx, world, lm) {
  // Rocky hill + striped lantern tower; beam sweeps once it is lit (quest 4).
  ctx.fillStyle = '#7fb069';
  ctx.beginPath(); ctx.ellipse(lm.x, lm.y + 96, 210, 74, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#95c47c';
  ctx.beginPath(); ctx.ellipse(lm.x - 30, lm.y + 70, 150, 50, 0, 0, 6.29); ctx.fill();
  shadow(ctx, lm.x + 14, lm.y + 96, 62, 16);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#e4572e' : '#ffffff';
    const wTop = 40 - i * 3, wBot = 43 - i * 3;
    const yTop = lm.y - 118 + i * 52;
    ctx.beginPath();
    ctx.moveTo(lm.x - wTop, yTop);
    ctx.lineTo(lm.x + wTop, yTop);
    ctx.lineTo(lm.x + wBot, yTop + 52);
    ctx.lineTo(lm.x - wBot, yTop + 52);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#37474f';
  rr(ctx, lm.x - 34, lm.y - 158, 68, 42, 8); ctx.fill();
  const lit = world.questIndex > 4 || world.mode === 'win';
  ctx.fillStyle = lit ? '#ffe082' : '#90a4ae';
  ctx.beginPath(); ctx.arc(lm.x, lm.y - 137, 19, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.beginPath();
  ctx.moveTo(lm.x - 44, lm.y - 156);
  ctx.lineTo(lm.x, lm.y - 196);
  ctx.lineTo(lm.x + 44, lm.y - 156);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#37474f';
  rr(ctx, lm.x - 15, lm.y + 48, 30, 46, 12); ctx.fill();
  if (lit) {
    const ang = world.time * 0.7;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const a of [ang, ang + Math.PI]) {
      const grad = ctx.createRadialGradient(lm.x, lm.y - 137, 10, lm.x, lm.y - 137, 430);
      grad.addColorStop(0, 'rgba(255,224,130,0.5)');
      grad.addColorStop(1, 'rgba(255,224,130,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(lm.x, lm.y - 137);
      ctx.arc(lm.x, lm.y - 137, 430, a - 0.16, a + 0.16);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

const LANDMARK_DRAW = {
  market: drawMarket, clock: drawClocktower, mill: drawMill, bridge: drawBridge,
  pine: drawPineTower, farm: drawFarm, falls: drawFalls, beacon: drawBeacon,
};
const LABEL_DY = { market: -168, clock: -212, mill: -212, bridge: -118, pine: -226,
                   farm: -156, falls: -222, beacon: -232 };

// --- People, sheep, cart ----------------------------------------------------
function drawPerson(ctx, x, y, opts) {
  const { color, dir, phase, moving, scale = 1, hat = '#f2b705', label = null, carry = false } = opts;
  const bob = moving ? Math.abs(Math.sin(phase)) * 4 : Math.sin(phase * 0.5) * 1.2;
  const swing = moving ? Math.sin(phase) * 11 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * dir, scale);
  shadow(ctx, 0, 4, 21, 8);
  // Legs + boots.
  ctx.strokeStyle = '#37474f';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -22 - bob); ctx.lineTo(-4 + swing, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -22 - bob); ctx.lineTo(6 - swing, -2); ctx.stroke();
  // Cloak body.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-16, -16 - bob);
  ctx.quadraticCurveTo(-19, -52 - bob, 0, -56 - bob);
  ctx.quadraticCurveTo(19, -52 - bob, 16, -16 - bob);
  ctx.quadraticCurveTo(0, -8 - bob, -16, -16 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(-16, -16 - bob);
  ctx.quadraticCurveTo(-19, -52 - bob, -4, -56 - bob);
  ctx.lineTo(-2, -12 - bob);
  ctx.closePath(); ctx.fill();
  // Belt + satchel.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-15, -30 - bob, 30, 7);
  ctx.fillStyle = '#a9713a';
  rr(ctx, 8, -28 - bob, 15, 17, 4); ctx.fill();
  // Arms.
  ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(12, -48 - bob); ctx.lineTo(19 - swing * 0.7, -26 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, -48 - bob); ctx.lineTo(-18 + swing * 0.7, -26 - bob); ctx.stroke();
  // Parcel on the back when carrying.
  if (carry) {
    ctx.fillStyle = '#d9a05b';
    rr(ctx, -27, -62 - bob, 24, 24, 4); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-27, -50 - bob); ctx.lineTo(-3, -50 - bob);
    ctx.moveTo(-15, -62 - bob); ctx.lineTo(-15, -38 - bob);
    ctx.stroke();
  }
  // Head + hat.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(2, -66 - bob, 13.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4a2f1d';
  ctx.beginPath(); ctx.arc(8, -67 - bob, 2.2, 0, 6.29); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(1, -76 - bob, 19, 6.5, 0, 0, 6.29); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-11, -76 - bob);
  ctx.quadraticCurveTo(0, -94 - bob, 13, -76 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.fillRect(-11, -79 - bob, 24, 5);
  ctx.restore();
  if (label) {
    ctx.font = `800 ${label.size || 15}px ${FONT}`;
    const w = ctx.measureText(label.str).width + 18;
    rr(ctx, x - w / 2, y - 118 * scale, w, 25, 12);
    ctx.fillStyle = label.bg || 'rgba(16,34,24,0.85)';
    ctx.fill();
    text(ctx, label.str, x, y - 118 * scale + 13, label.size || 15, '#ffffff', 'center');
  }
}

function drawCart(ctx, world) {
  const cart = world.cart;
  ctx.save();
  ctx.translate(cart.x, cart.y);
  shadow(ctx, 4, 26, 62, 18);
  ctx.rotate(cart.angle);
  // Wheels.
  for (const [wx, wy] of [[-38, -30], [38, -30], [-38, 30], [38, 30]]) {
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(wx, wy, 17, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a = cart.wheel + i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 12, wy - Math.sin(a) * 12);
      ctx.lineTo(wx + Math.cos(a) * 12, wy + Math.sin(a) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(wx, wy, 5, 0, 6.29); ctx.fill();
  }
  // Wooden bed with parcels + teal cab.
  ctx.fillStyle = '#8a5a2b';
  rr(ctx, -62, -34, 76, 68, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,20,0.6)'; ctx.lineWidth = 3;
  for (const y of [-18, 0, 18]) {
    ctx.beginPath(); ctx.moveTo(-60, y); ctx.lineTo(12, y); ctx.stroke();
  }
  const parcels = [[-46, -20], [-18, -22], [-34, 6], [-6, 8]];
  for (const [px, py] of parcels) {
    ctx.fillStyle = '#d9a05b';
    rr(ctx, px, py, 26, 24, 4); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px, py + 12); ctx.lineTo(px + 26, py + 12);
    ctx.moveTo(px + 13, py); ctx.lineTo(px + 13, py + 24);
    ctx.stroke();
  }
  ctx.fillStyle = '#0e7c86';
  rr(ctx, 12, -32, 52, 64, 14); ctx.fill();
  ctx.fillStyle = '#12a5b4';
  rr(ctx, 20, -26, 36, 52, 10); ctx.fill();
  ctx.fillStyle = '#b3e5fc';
  rr(ctx, 34, -22, 22, 44, 8); ctx.fill();
  ctx.fillStyle = '#ffe082';
  ctx.beginPath(); ctx.arc(64, -20, 7, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(64, 20, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e4572e';
  rr(ctx, -66, -8, 8, 16, 3); ctx.fill();
  ctx.restore();
  // Driver head above the cab when driving; "E" prompt when parked nearby.
  if (world.driving) {
    const hx = cart.x + Math.cos(cart.angle) * 34;
    const hy = cart.y + Math.sin(cart.angle) * 34 - 16;
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath(); ctx.arc(hx, hy, 13, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.ellipse(hx, hy - 9, 18, 6, 0, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 11, hy - 9);
    ctx.quadraticCurveTo(hx, hy - 26, hx + 12, hy - 9);
    ctx.closePath(); ctx.fill();
  } else if (world.mode === 'play' &&
             dist(world.player.x, world.player.y, cart.x, cart.y) < 150) {
    labelPlate(ctx, 'E — drive the cart', cart.x, cart.y - 78, '#ffd166');
  }
}

// Biscuit: a small brown dog with a red bandana, floppy ears, a wagging
// tail and a name plate. Legs trot when moving; the nose lifts and a
// "sniff!" bubble pops when he has caught a lost parcel's scent.
function drawDog(ctx, world) {
  const dog = world.dog;
  const trot = dog.moving ? Math.sin(dog.phase) * 7 : 0;
  const bob = dog.moving ? Math.abs(Math.sin(dog.phase)) * 3 : Math.sin(world.time * 2.4) * 1;
  const wag = Math.sin(world.time * (dog.sniffing ? 16 : 9)) * 0.55;
  ctx.save();
  ctx.translate(dog.x, dog.y);
  ctx.scale(dog.dir, 1);
  shadow(ctx, 0, 12, 30, 9);
  // Tail, wagging hard.
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, -16 - bob);
  ctx.quadraticCurveTo(-40, -26 - bob, -38 + wag * 10, -40 - bob);
  ctx.stroke();
  // Legs.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 7;
  for (const [lx, ph] of [[-18, 0], [-8, Math.PI], [14, Math.PI], [23, 0]]) {
    const swing = dog.moving ? Math.sin(dog.phase + ph) * 8 : 0;
    ctx.beginPath();
    ctx.moveTo(lx, -8 - bob);
    ctx.lineTo(lx + swing, 10);
    ctx.stroke();
  }
  // Body with a cream chest patch.
  ctx.fillStyle = '#b07a3f';
  ctx.beginPath();
  ctx.ellipse(0, -18 - bob, 30, 17, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#f3e2c2';
  ctx.beginPath();
  ctx.ellipse(16, -13 - bob, 15, 11, 0.3, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(-12, -24 - bob, 13, 9, -0.3, 0, 6.29);
  ctx.fill();
  // Head: snout, nose, floppy ear, bright eye.
  const headLift = dog.sniffing ? -5 : 0;
  ctx.fillStyle = '#b07a3f';
  ctx.beginPath();
  ctx.arc(30, -32 - bob + headLift, 15, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#f3e2c2';
  ctx.beginPath();
  ctx.ellipse(43, -27 - bob + headLift, 11, 7.5, 0.15, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.beginPath();
  ctx.arc(52, -30 - bob + headLift, 4.2, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(34, -36 - bob + headLift, 3, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(35, -37 - bob + headLift, 1.2, 0, 6.29);
  ctx.fill();
  // Floppy ear, bouncing with the trot.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(22, -34 - bob + headLift + trot * 0.25, 8, 15, 0.5, 0, 6.29);
  ctx.fill();
  // Red bandana with a gold tag.
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(16, -24 - bob);
  ctx.lineTo(34, -22 - bob);
  ctx.lineTo(25, -8 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(25, -13 - bob, 3.4, 0, 6.29);
  ctx.fill();
  ctx.restore();
  // Name plate + sniff bubble.
  ctx.font = `800 13px ${FONT}`;
  const label = dog.sniffing ? `${dog.name} · sniff!` : dog.name;
  const w = ctx.measureText(label).width + 18;
  rr(ctx, dog.x - w / 2, dog.y - 82, w, 23, 11);
  ctx.fillStyle = dog.sniffing ? 'rgba(180,60,20,0.92)' : 'rgba(16,34,24,0.85)';
  ctx.fill();
  text(ctx, label, dog.x, dog.y - 70, 13, '#ffffff', 'center');
}

// A lost parcel: a taped crate with a pulsing gold ring so it reads at a
// glance, plus a tiny "?" tag — someone is waiting for this delivery.
function drawLostParcel(ctx, parcel, time) {
  const pulse = 1 + Math.sin(time * 3.4 + parcel.x * 0.01) * 0.14;
  shadow(ctx, parcel.x + 3, parcel.y + 14, 26, 9);
  ctx.strokeStyle = 'rgba(255,209,102,0.95)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(parcel.x, parcel.y + 8, 34 * pulse, 15 * pulse, 0, 0, 6.29);
  ctx.stroke();
  ctx.fillStyle = '#d9a05b';
  rr(ctx, parcel.x - 20, parcel.y - 26, 40, 34, 5);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(parcel.x - 20, parcel.y - 9);
  ctx.lineTo(parcel.x + 20, parcel.y - 9);
  ctx.moveTo(parcel.x, parcel.y - 26);
  ctx.lineTo(parcel.x, parcel.y + 8);
  ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.arc(parcel.x + 20, parcel.y - 30, 11, 0, 6.29);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  text(ctx, '?', parcel.x + 20, parcel.y - 29, 15, '#ffffff', 'center');
}

function drawSheep(ctx, sheep, time) {
  const graze = Math.sin(time * 0.8 + sheep.phase) > 0.35;
  shadow(ctx, sheep.x + 4, sheep.y + 16, 30, 9);
  ctx.fillStyle = '#ffffff';
  for (const [dx, dy, r] of [[-16, -8, 16], [0, -14, 19], [16, -8, 16], [0, -2, 17]]) {
    ctx.beginPath(); ctx.arc(sheep.x + dx, sheep.y + dy, r, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#37474f';
  const hx = sheep.x + 30 * sheep.dir;
  const hy = sheep.y + (graze ? 8 : -12);
  ctx.beginPath(); ctx.ellipse(hx, hy, 11, 8, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#37474f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const dx of [-14, 12]) {
    ctx.beginPath(); ctx.moveTo(sheep.x + dx, sheep.y + 6); ctx.lineTo(sheep.x + dx, sheep.y + 18); ctx.stroke();
  }
}

// --- Map (minimap + start screen share this) --------------------------------
export function drawMap(ctx, world, x, y, w, h, withLabels) {
  const sx = w / WORLD_W, sy = h / WORLD_H;
  const px = wx => x + wx * sx;
  const py = wy => y + wy * sy;
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#a5d98a');
  grad.addColorStop(1, '#7cbd5f');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  for (const f of FIELDS) {
    ctx.fillStyle = f.color;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(px(f.x), py(f.y), f.w * sx, f.h * sy);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#3fa7d6';
  ctx.lineWidth = Math.max(4, 100 * sx);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px(RIVER[0].x), py(RIVER[0].y));
  for (const p of RIVER) ctx.lineTo(px(p.x), py(p.y));
  ctx.stroke();
  ctx.strokeStyle = '#e3c188';
  ctx.lineWidth = Math.max(3, 84 * sx);
  for (const [a, b] of ROADS) {
    ctx.beginPath();
    ctx.moveTo(px(NODES[a].x), py(NODES[a].y));
    ctx.lineTo(px(NODES[b].x), py(NODES[b].y));
    ctx.stroke();
  }
  // Gold route.
  if (world.route.length > 1) {
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = withLabels ? 7 : 5;
    ctx.beginPath();
    ctx.moveTo(px(world.route[0].x), py(world.route[0].y));
    for (const p of world.route) ctx.lineTo(px(p.x), py(p.y));
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = withLabels ? 4.5 : 3;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -world.time * 40;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    ctx.fillStyle = lm.color;
    ctx.beginPath(); ctx.arc(px(lm.x), py(lm.y), withLabels ? 9 : 5.5, 0, 6.29); ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    if (withLabels) {
      // Market and Clocktower sit close together: one label below, one above.
      const below = lm.id === 'market' || lm.id === 'farm' || lm.id === 'beacon';
      ctx.font = `800 16px ${FONT}`;
      const tw = ctx.measureText(lm.name).width;
      const lx = Math.max(x + tw / 2 + 8, Math.min(x + w - tw / 2 - 8, px(lm.x)));
      const ly = below ? py(lm.y) + 14 : py(lm.y) - 38;
      rr(ctx, lx - tw / 2 - 7, ly, tw + 14, 24, 12);
      ctx.fillStyle = 'rgba(16,34,24,0.88)';
      ctx.fill();
      text(ctx, lm.name, lx, ly + 13, 16, '#ffffff', 'center');
    }
  }
  const quest = currentQuest(world);
  if (quest) star(ctx, px(quest.x), py(quest.y), withLabels ? 17 : 11, '#ffd166', '#8a5a00');
  // Lost parcels still out there: small orange crates on the map.
  for (const parcel of world.parcels) {
    if (parcel.found) continue;
    ctx.fillStyle = '#e4572e';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    const s = withLabels ? 9 : 7;
    rr(ctx, px(parcel.x) - s / 2, py(parcel.y) - s / 2, s, s, 2);
    ctx.fill(); ctx.stroke();
  }
  // Biscuit: a brown dot trotting beside you.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.arc(px(world.dog.x), py(world.dog.y), withLabels ? 6 : 4.5, 0, 6.29); ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  // Cart + player arrow.
  ctx.fillStyle = '#0e7c86';
  rr(ctx, px(world.cart.x) - 6, py(world.cart.y) - 4, 12, 8, 3); ctx.fill();
  const actor = actorPos(world);
  const ang = world.driving ? world.cart.angle
    : (world.player.moving ? Math.atan2(world.player.vy, world.player.vx) : -Math.PI / 2);
  ctx.save();
  ctx.translate(px(actor.x), py(actor.y));
  ctx.rotate(ang);
  ctx.fillStyle = '#e4572e';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-4, 0); ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  rr(ctx, x, y, w, h, 14);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,209,102,0.95)';
  ctx.stroke();
  text(ctx, 'N ↑', x + w - 30, y + 20, 17, '#123524', 'center');
}

// --- Sky: day-night tint, stars, lamps, rain ---------------------------------
function drawSky(ctx, world, cam) {
  const light = daylight(world);
  const dark = 1 - light;
  if (dark > 0.02) {
    // Dusk is amber, night is deep blue; blend by darkness.
    const dusk = Math.max(0, 1 - Math.abs(dark - 0.45) / 0.45);
    ctx.fillStyle = `rgba(255,122,40,${(dusk * 0.20).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = `rgba(10,18,58,${(dark * 0.52).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (dark > 0.55) {
    // Stars + moon fade in at night.
    const a = (dark - 0.55) / 0.45;
    ctx.fillStyle = `rgba(255,255,240,${(a * 0.9).toFixed(3)})`;
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173 + 41) % VIEW_W;
      const sy = (i * 97 + 23) % 330;
      const tw = 0.6 + 0.4 * Math.sin(world.time * 2 + i * 1.7);
      ctx.globalAlpha = a * tw;
      ctx.beginPath(); ctx.arc(sx, sy, i % 7 === 0 ? 2.4 : 1.4, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(250,246,220,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(VIEW_W - 430, 86, 27, 0, 6.29); ctx.fill();
    ctx.fillStyle = `rgba(10,18,58,${(a * 0.85).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(VIEW_W - 416, 78, 23, 0, 6.29); ctx.fill();
  }
  if (dark > 0.3) {
    // Village lamps + warm windows glow after dusk.
    const glow = Math.min(1, (dark - 0.3) / 0.5);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lamp = (wx, wy, r) => {
      const x = wx + VIEW_W / 2 - cam.x, y = wy + VIEW_H / 2 - cam.y;
      if (x < -r || x > VIEW_W + r || y < -r || y > VIEW_H + r) return;
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, `rgba(255,205,110,${(0.36 * glow).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    };
    for (const h of HOUSES) lamp(h[0] + h[2] / 2, h[1] + h[3] * 0.62, 105);
    lamp(1600, 1230, 260); lamp(1765, 1120, 170); lamp(2095, 900, 150);
    lamp(world.player.x, world.player.y - 40, 150); // courier lantern
    ctx.restore();
  }
  if (world.rainAmt > 0.02) {
    // Passing rain: slanted streaks + a grey veil + puddle rings.
    ctx.fillStyle = `rgba(70,90,115,${(world.rainAmt * 0.20).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = `rgba(190,220,245,${(world.rainAmt * 0.75).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const fall = (world.time * 780) % 90;
    for (let i = 0; i < 150; i++) {
      const x = ((i * 211 + 37) % (VIEW_W + 160)) - 80 + fall * 0.28;
      const y = ((i * 149 + fall * 3) % (VIEW_H + 90)) - 45;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 24);
    }
    ctx.stroke();
  }
}

// Speech bubble over the villager you are talking to + T prompt nearby.
function drawTalk(ctx, world, cam) {
  if (world.mode !== 'play') return;
  if (world.talkT > 0 && world.talk) {
    const npc = world.npcs.find(n => n.name === world.talk.name);
    const wx = npc ? npc.x : world.talk.x;
    const wy = npc ? npc.y : world.talk.y;
    const x = wx + VIEW_W / 2 - cam.x;
    const y = wy + VIEW_H / 2 - cam.y - 128;
    ctx.font = `700 17px ${FONT}`;
    const words = world.talk.line.split(' ');
    const lines = [''];
    for (const w of words) {
      if (ctx.measureText(lines[lines.length - 1] + ' ' + w).width > 300) lines.push(w);
      else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim();
    }
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 36;
    const h = 34 + lines.length * 23;
    const bx = Math.max(14, Math.min(VIEW_W - w - 14, x - w / 2));
    const by = Math.max(132, y - h);
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.talkT / 0.4);
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 10;
    rr(ctx, bx, by, w, h, 14);
    ctx.fillStyle = 'rgba(255,252,240,0.97)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(x - 10, by + h - 2); ctx.lineTo(x + 10, by + h - 2); ctx.lineTo(x, by + h + 16);
    ctx.closePath(); ctx.fill();
    text(ctx, world.talk.name, bx + 18, by + 19, 16, '#c24e1e');
    lines.forEach((l, i) => text(ctx, l, bx + 18, by + 44 + i * 23, 17, '#263238', 'left', 700));
    ctx.restore();
    return;
  }
  const npc = nearNpc(world);
  if (npc) {
    labelPlate(ctx, `T — talk to ${npc.name}`,
               npc.x + VIEW_W / 2 - cam.x, npc.y + VIEW_H / 2 - cam.y - 128, '#06d6a0');
  }
}

// --- HUD ---------------------------------------------------------------------
function drawHud(ctx, world) {
  const quest = currentQuest(world);
  // Quest banner, top-left (the win panel replaces it on the end screen).
  if (world.mode !== 'win') panel(ctx, 18, 16, 588, 104);
  if (quest && world.mode !== 'win') {
    star(ctx, 58, 52, 22, '#ffd166', '#8a5a00');
    text(ctx, `QUEST ${world.questIndex + 1} / ${QUESTS.length}`, 92, 42, 19, '#ffd166');
    text(ctx, `${quest.verb} — ${quest.place}`, 92, 74, 27, '#ffffff');
    const metres = routeDistance(world);
    const mode = world.driving ? 'driving the cart' : 'on foot';
    text(ctx, `Gold route: ${metres} m · ${mode}${world.carrying ? ' · carrying ' + world.carrying : ''}`,
         92, 102, 18, '#cfe8c9', 'left', 700);
  }
  // Minimap, top-right.
  panel(ctx, VIEW_W - 302, 16, 284, 232, 0.82);
  text(ctx, 'EMBERWICK VALE MAP', VIEW_W - 160, 38, 17, '#ffd166', 'center');
  drawMap(ctx, world, VIEW_W - 288, 52, 256, 192, false);
  // Bottom status + controls bar.
  panel(ctx, 18, VIEW_H - 58, VIEW_W - 36, 44, 0.82);
  const mins = Math.floor(world.clock / 60);
  const secs = Math.floor(world.clock % 60).toString().padStart(2, '0');
  const speed = Math.round((world.driving ? world.cart.speed : world.player.speed) / 9);
  const skyIcon = world.rainAmt > 0.4 ? 'RAIN' : daylight(world) < 0.35 ? 'NIGHT'
    : daylight(world) < 0.75 ? 'DUSK' : 'DAY';
  text(ctx, `Coins ${world.coins}  ★ ${world.score}  ${mins}:${secs}  parcels ${world.parcelsFound}/${world.parcels.length}  talked ${world.talkedCount}/10  ${world.discovered.size}/8 places  ${clockLabel(world)} ${skyIcon}`,
       36, VIEW_H - 36, 18, '#ffffff');
  text(ctx, 'WASD · E cart · T talk · SHIFT · CLICK · P/M/R',
       VIEW_W - 36, VIEW_H - 36, 16, '#cfe8c9', 'right', 700);
  // Toast.
  if (world.toastT > 0 && world.toast) {
    ctx.font = `800 24px ${FONT}`;
    const w = ctx.measureText(world.toast).width + 56;
    const alpha = Math.min(1, world.toastT / 0.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    panel(ctx, (VIEW_W - w) / 2, 138, w, 54, 0.92);
    text(ctx, world.toast, VIEW_W / 2, 166, 24, '#ffe9a8', 'center');
    ctx.restore();
  }
  if (world.moveTarget && world.mode === 'play') {
    const x = world.moveTarget.x + VIEW_W / 2 - world.cam.x;
    const y = world.moveTarget.y + VIEW_H / 2 - world.cam.y;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(x, y, 15 + Math.sin(world.time * 6) * 3, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.29); ctx.fill();
  }
}

// --- Screens ------------------------------------------------------------------
function drawStartScreen(ctx, world) {
  ctx.fillStyle = 'rgba(13,34,22,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 34, 30, 452, 660, 0.94);
  text(ctx, 'EMBERWICK', 260, 84, 54, '#ffd166', 'center');
  text(ctx, 'VALE COURIER', 260, 134, 54, '#ffffff', 'center');
  text(ctx, '1 open valley · 8 landmarks · 12 quests', 260, 168, 19, '#cfe8c9', 'center', 700);
  text(ctx, 'dog companion · 12 lost parcels to find', 260, 192, 19, '#cfe8c9', 'center', 700);
  text(ctx, 'You are the vale courier, and Biscuit is your dog.', 260, 218, 17.5, '#ffffff', 'center', 700);
  text(ctx, 'Cross one open valley on foot and by cart,', 260, 240, 17.5, '#ffffff', 'center', 700);
  text(ctx, 'morning to starlit night: follow the gold route,', 260, 262, 17.5, '#ffffff', 'center', 700);
  text(ctx, 'chat with villagers, recover every lost parcel.', 260, 284, 17.5, '#ffffff', 'center', 700);
  QUESTS.forEach((q, i) => {
    star(ctx, 62, 310 + i * 21, 9, '#ffd166', '#8a5a00');
    text(ctx, `${i + 1}. ${q.verb} — ${q.place}`, 84, 310 + i * 21, 14.5, '#ffffff');
  });
  text(ctx, 'WASD walk & drive · E cart · T talk', 260, 574, 17, '#ffe9a8', 'center');
  text(ctx, 'SHIFT hurry · CLICK go there · P/M/R pause/mute/restart', 260, 598, 15, '#ffe9a8', 'center', 700);
  // Start button.
  const pulse = 1 + Math.sin(world.time * 4) * 0.02;
  ctx.save();
  ctx.translate(260, 650);
  ctx.scale(pulse, pulse);
  rr(ctx, -150, -27, 300, 54, 27);
  ctx.fillStyle = '#e4572e';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();
  text(ctx, '▶  START DELIVERING', 0, 2, 25, '#ffffff', 'center');
  ctx.restore();
  // Big labelled map on the right.
  panel(ctx, 510, 30, 736, 660, 0.94);
  text(ctx, 'MAP OF EMBERWICK VALE — 8 LANDMARKS, 1 GOLD ROUTE', 878, 62, 21, '#ffd166', 'center');
  drawMap(ctx, world, 536, 88, 684, 513, true);
  text(ctx, '★ quest   ▲ you   ● Biscuit   ■ cart   ■ lost parcel   gold = route',
       878, 632, 18, '#cfe8c9', 'center', 700);
  text(ctx, 'Cross the Stonebridge, or the river will stop you!', 878, 660, 18, '#ffe9a8', 'center');
}

function drawWinScreen(ctx, world) {
  ctx.fillStyle = 'rgba(13,34,22,0.38)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 64, 64, 560, 592, 0.95);
  text(ctx, '🎉 FESTIVAL', 344, 118, 50, '#ffd166', 'center');
  text(ctx, 'COMPLETE!', 344, 168, 50, '#ffffff', 'center');
  text(ctx, 'You crossed the whole vale and lit the beacon.', 344, 206, 20, '#cfe8c9', 'center', 700);
  QUESTS.forEach((q, i) => {
    text(ctx, '✔', 104, 238 + i * 21.5, 18, '#06d6a0', 'center');
    text(ctx, `${q.verb} — ${q.place}`, 130, 238 + i * 21.5, 16, '#ffffff');
  });
  const mins = Math.floor(world.clock / 60);
  const secs = Math.floor(world.clock % 60).toString().padStart(2, '0');
  text(ctx, `Time ${mins}:${secs}    Coins ${world.coins}    Score ${world.score}`, 344, 512, 22, '#ffe9a8', 'center');
  text(ctx, `Landmarks ${world.discovered.size}/8 · chatted ${world.talkedCount}/10 · parcels ${world.parcelsFound}/${world.parcels.length}`, 344, 540, 19, '#cfe8c9', 'center', 700);
  const pulse = 1 + Math.sin(world.time * 4) * 0.02;
  ctx.save();
  ctx.translate(344, 600);
  ctx.scale(pulse, pulse);
  rr(ctx, -170, -24, 340, 48, 24);
  ctx.fillStyle = '#e4572e';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();
  text(ctx, '↻  COURIER AGAIN (R)', 0, 2, 23, '#ffffff', 'center');
  ctx.restore();
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(13,34,22,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 230, VIEW_H / 2 - 110, 460, 220, 0.95);
  text(ctx, 'PAUSED', VIEW_W / 2, VIEW_H / 2 - 52, 46, '#ffd166', 'center');
  text(ctx, 'The vale waits for you, courier.', VIEW_W / 2, VIEW_H / 2 + 2, 20, '#ffffff', 'center', 700);
  text(ctx, 'P — resume · M — mute · R — restart', VIEW_W / 2, VIEW_H / 2 + 48, 19, '#cfe8c9', 'center');
}

// --- Frame ---------------------------------------------------------------------
export function drawGame(ctx, world) {
  const cam = world.cam;
  drawTerrain(ctx, world, cam);
  drawRoute(ctx, world, cam);
  ctx.save();
  ctx.translate(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y);

  // Y-sorted drawables so people walk behind towers and in front of stalls.
  const items = [];
  for (const lm of LANDMARKS) items.push({ y: lm.y + 110, draw: () => LANDMARK_DRAW[lm.id](ctx, world, lm) });
  for (const h of HOUSES) items.push({ y: h[1] + h[3], draw: () => drawHouse(ctx, h) });
  for (const t of world.trees) {
    if (Math.abs(t.x - cam.x) < 820 && Math.abs(t.y - cam.y) < 520) {
      items.push({ y: t.y + t.r * 0.7, draw: () => drawTree(ctx, t, world.time) });
    }
  }
  for (const sheep of world.sheep) items.push({ y: sheep.y + 18, draw: () => drawSheep(ctx, sheep, world.time) });
  for (const parcel of world.parcels) {
    if (!parcel.found && Math.abs(parcel.x - cam.x) < 820 && Math.abs(parcel.y - cam.y) < 520) {
      items.push({ y: parcel.y + 10, draw: () => drawLostParcel(ctx, parcel, world.time) });
    }
  }
  // While driving Biscuit rides ON the cart bed, so he draws after it.
  items.push({ y: world.driving ? world.cart.y + 40 : world.dog.y + 6,
               draw: () => drawDog(ctx, world) });
  for (const npc of world.npcs) {
    items.push({
      y: npc.y,
      draw: () => drawPerson(ctx, npc.x, npc.y, {
        color: npc.color, dir: npc.dir, phase: npc.phase, moving: npc.moving,
        scale: 0.92, hat: '#fdf3d8', label: { str: npc.name, size: 13 },
      }),
    });
  }
  items.push({ y: world.cart.y + 30, draw: () => drawCart(ctx, world) });
  if (!world.driving) {
    const p = world.player;
    items.push({
      y: p.y,
      draw: () => drawPerson(ctx, p.x, p.y, {
        color: '#0e7c86', dir: p.dir, phase: p.walkPhase, moving: p.moving,
        scale: 1.12, hat: '#f2b705', carry: Boolean(world.carrying),
        label: { str: 'YOU · COURIER', size: 15, bg: 'rgba(180,60,20,0.92)' },
      }),
    });
  }
  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();

  // Landmark name plates above everything.
  for (const lm of LANDMARKS) {
    if (Math.abs(lm.x - cam.x) < 820 && Math.abs(lm.y - cam.y) < 560) {
      labelPlate(ctx, lm.name, lm.x, lm.y + LABEL_DY[lm.id], lm.color);
    }
  }

  // Particles + confetti.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const c of world.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-6, -3.5, 12, 7);
    ctx.restore();
  }
  // Birds.
  ctx.strokeStyle = 'rgba(38,50,56,0.8)';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  for (const bird of world.birds) {
    const flap = Math.sin(world.time * 9 + bird.phase) * 7;
    ctx.beginPath();
    ctx.moveTo(bird.x - 15, bird.y + flap);
    ctx.quadraticCurveTo(bird.x, bird.y - 6, bird.x + 2, bird.y);
    ctx.quadraticCurveTo(bird.x + 6, bird.y - 6, bird.x + 19, bird.y + flap);
    ctx.stroke();
  }
  // Drifting cloud shadows.
  ctx.fillStyle = 'rgba(30,70,40,0.10)';
  for (let i = 0; i < 4; i++) {
    const cx = ((world.time * 22 + i * 900) % (WORLD_W + 700)) - 350;
    const cy = 300 + i * 560;
    ctx.beginPath(); ctx.ellipse(cx, cy, 300, 105, 0.2, 0, 6.29); ctx.fill();
  }
  ctx.restore();

  drawObjectiveBeacon(ctx, world, cam);
  drawSky(ctx, world, cam);
  drawTalk(ctx, world, cam);

  // Warm vignette.
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vig.addColorStop(0, 'rgba(255,190,80,0)');
  vig.addColorStop(1, 'rgba(60,35,5,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (world.mode === 'start') drawStartScreen(ctx, world);
  else {
    drawHud(ctx, world);
    if (world.mode === 'win') drawWinScreen(ctx, world);
    if (world.mode === 'pause') drawPause(ctx);
  }
}
