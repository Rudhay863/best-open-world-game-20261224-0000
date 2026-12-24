// terrainPainter.js — paints the vale once onto an offscreen canvas
// (meadows, fields, river, lake, roads, salt pans, harbour), then draws
// the standing things each frame: houses, trees, stalls and lamps,
// sorted by depth so the traveller walks behind roofs and under pines.

import {
  WORLD, RIVER, LAKE, BRIDGES, ROAD_NODES, ROAD_EDGES, DISTRICTS,
  seededRandom, buildFieldPatches,
} from './worldMap.js';

export function paintGround() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.w; canvas.height = WORLD.h;
  const ctx = canvas.getContext('2d');
  const rnd = seededRandom(4242);

  // Meadow base with soft tonal patches and crop fields.
  ctx.fillStyle = '#87a856';
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  for (const patch of buildFieldPatches()) {
    ctx.save();
    ctx.translate(patch.x, patch.y); ctx.rotate(patch.rot);
    ctx.fillStyle = patch.tone;
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(0, 0, patch.rx, patch.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // Crop rows on a few fields south of the market.
  ctx.strokeStyle = 'rgba(90,110,50,0.35)'; ctx.lineWidth = 4;
  for (const [fx, fy] of [[900, 2050], [1500, 1200], [2600, 1500]]) {
    for (let i = 0; i < 9; i++) {
      ctx.beginPath(); ctx.moveTo(fx - 170, fy + i * 26); ctx.lineTo(fx + 170, fy + i * 26 - 40); ctx.stroke();
    }
  }

  // Sandy shore along the south and west edges, harbour water beyond.
  const shore = ctx.createLinearGradient(0, WORLD.h - 420, 0, WORLD.h);
  shore.addColorStop(0, 'rgba(226,200,146,0)');
  shore.addColorStop(1, '#e2c892');
  ctx.fillStyle = shore; ctx.fillRect(0, WORLD.h - 420, WORLD.w, 420);
  ctx.fillStyle = '#3d7a8c';
  ctx.fillRect(0, WORLD.h - 120, 980, 120);
  ctx.fillRect(0, 0, 90, WORLD.h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 60; i++) {
    ctx.fillRect(rnd() * 940, WORLD.h - 110 + rnd() * 95, 26 + rnd() * 40, 3);
  }

  // Salt pans: a white glittering grid in the south-east.
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 6; col++) {
      const x = 2780 + col * 128, y = 2260 + row * 66;
      ctx.fillStyle = row % 2 ? '#efe8d2' : '#f7f2e2';
      ctx.fillRect(x, y, 116, 56);
      ctx.strokeStyle = '#c9b992'; ctx.lineWidth = 3; ctx.strokeRect(x, y, 116, 56);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.ellipse(x + 58, y + 34, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // District plazas: packed earth hearts where people gather.
  for (const d of DISTRICTS) {
    ctx.fillStyle = 'rgba(216,189,146,0.85)';
    ctx.beginPath(); ctx.ellipse(d.x, d.y, 150, 108, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(140,106,68,0.5)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(d.x, d.y, 150, 108, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = d.tint;
    ctx.beginPath(); ctx.arc(d.x, d.y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3e5c3';
    ctx.beginPath(); ctx.arc(d.x, d.y, 13, 0, Math.PI * 2); ctx.fill();
  }

  // The river and lake, with pale banks and moving-looking sparkle.
  paintWater(ctx, rnd);

  // Roads over the meadows: wide pale track, darker wheel lines.
  for (const pass of [[86, '#cbb27e'], [70, '#dcc491'], [46, '#e6d2a2']]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [a, b] of ROAD_EDGES) {
      ctx.beginPath();
      ctx.moveTo(ROAD_NODES[a][0], ROAD_NODES[a][1]);
      ctx.lineTo(ROAD_NODES[b][0], ROAD_NODES[b][1]);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(140,106,68,0.35)'; ctx.lineWidth = 4;
  for (const [a, b] of ROAD_EDGES) {
    const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    const px = -dy / len * 15, py = dx / len * 15;
    for (const side of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(ax + px * side, ay + py * side);
      ctx.lineTo(bx + px * side, by + py * side);
      ctx.stroke();
    }
  }

  // Bridges: stone arch north, timber cart bridge south.
  for (const bridge of BRIDGES) paintBridge(ctx, bridge);

  // Harbour docks and moored boats at Bellharbor.
  ctx.fillStyle = '#8c6a44';
  for (let i = 0; i < 4; i++) ctx.fillRect(210 + i * 190, WORLD.h - 170, 34, 120);
  for (let i = 0; i < 5; i++) {
    const x = 160 + i * 185, y = WORLD.h - 74 + (i % 2) * 26;
    ctx.fillStyle = ['#7d3a28', '#4d7d8c', '#b0622a'][i % 3];
    ctx.beginPath(); ctx.ellipse(x, y, 44, 15, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 58); ctx.stroke();
    ctx.fillStyle = '#f3e5c3';
    ctx.beginPath(); ctx.moveTo(x, y - 56); ctx.lineTo(x + 30, y - 8); ctx.lineTo(x, y - 8); ctx.closePath(); ctx.fill();
  }

  // Grass tufts and wildflowers for close-up texture.
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(74,107,58,0.55)' : 'rgba(150,175,90,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 9);
    ctx.moveTo(x + 4, y); ctx.lineTo(x + 7, y - 10);
    ctx.stroke();
    if (rnd() > 0.93) {
      ctx.fillStyle = ['#f3c96b', '#e8e2f0', '#e08a8a'][Math.floor(rnd() * 3)];
      ctx.beginPath(); ctx.arc(x, y - 11, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  return canvas;
}

function paintWater(ctx, rnd) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#dcc491'; ctx.lineWidth = 152;
  riverPath(ctx); ctx.stroke();
  ctx.strokeStyle = '#4d8fa3'; ctx.lineWidth = 128;
  riverPath(ctx); ctx.stroke();
  ctx.strokeStyle = '#3d7a8c'; ctx.lineWidth = 104;
  riverPath(ctx); ctx.stroke();
  ctx.fillStyle = '#dcc491';
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 22, LAKE.ry + 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d7a8c';
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4d8fa3';
  ctx.beginPath(); ctx.ellipse(LAKE.x - 60, LAKE.y - 40, LAKE.rx * 0.72, LAKE.ry * 0.66, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const t = rnd();
    const seg = Math.min(RIVER.length - 2, Math.floor(t * (RIVER.length - 1)));
    const x = RIVER[seg][0] + (rnd() - 0.5) * 70;
    const y = RIVER[seg][1] + rnd() * 340;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 24 + rnd() * 30, y); ctx.stroke();
  }
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.85;
    const x = LAKE.x + Math.cos(a) * LAKE.rx * r, y = LAKE.y + Math.sin(a) * LAKE.ry * r;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30 + rnd() * 36, y); ctx.stroke();
  }
  // Reed beds where water meets land.
  ctx.strokeStyle = 'rgba(74,107,58,0.8)'; ctx.lineWidth = 3;
  for (let i = 0; i < 160; i++) {
    const a = rnd() * Math.PI * 2;
    const x = LAKE.x + Math.cos(a) * (LAKE.rx + 8), y = LAKE.y + Math.sin(a) * (LAKE.ry + 8);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 8, y - 22 - rnd() * 16); ctx.stroke();
  }
}

function riverPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(RIVER[0][0], RIVER[0][1]);
  for (let i = 1; i < RIVER.length - 1; i++) {
    const mx = (RIVER[i][0] + RIVER[i + 1][0]) / 2;
    const my = (RIVER[i][1] + RIVER[i + 1][1]) / 2;
    ctx.quadraticCurveTo(RIVER[i][0], RIVER[i][1], mx, my);
  }
  ctx.lineTo(RIVER[RIVER.length - 1][0], RIVER[RIVER.length - 1][1]);
}

function paintBridge(ctx, bridge) {
  const stone = bridge.name === 'Arch Bridge';
  ctx.save();
  ctx.translate(bridge.x, bridge.y);
  ctx.fillStyle = 'rgba(40,30,18,0.25)';
  ctx.fillRect(-128, 16, 256, 26);
  ctx.fillStyle = stone ? '#b8a888' : '#8c6a44';
  ctx.fillRect(-132, -40, 264, 80);
  ctx.fillStyle = stone ? '#c9b992' : '#a87f52';
  ctx.fillRect(-132, -40, 264, 62);
  ctx.strokeStyle = stone ? 'rgba(90,74,52,0.6)' : 'rgba(70,48,28,0.65)';
  ctx.lineWidth = 3;
  for (let x = -120; x < 132; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x, 22); ctx.stroke();
  }
  ctx.fillStyle = stone ? '#9a8a72' : '#6b543a';
  ctx.fillRect(-132, -52, 264, 12);
  ctx.fillRect(-132, 28, 264, 12);
  for (let x = -124; x <= 124; x += 31) {
    ctx.fillRect(x, -64, 9, 16);
    ctx.fillRect(x, 36, 9, 16);
  }
  ctx.restore();
}

// ---- standing things, drawn per frame in depth order ----

export function drawHouse(ctx, house, night) {
  const { x, y, w, h } = house;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(40,30,18,0.26)';
  ctx.beginPath(); ctx.ellipse(10, h / 2 + 6, w * 0.62, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = house.wall;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = 'rgba(140,106,68,0.35)';
  ctx.fillRect(-w / 2, h / 2 - 8, w, 8);
  // Roof: two slopes with a ridge, the district colour on top.
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 9, -h / 2 + 4);
  ctx.lineTo(0, -h / 2 - h * 0.52);
  ctx.lineTo(w / 2 + 9, -h / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(0, -h / 2 - h * 0.52);
  ctx.lineTo(w / 2 + 9, -h / 2 + 4);
  ctx.lineTo(0, -h / 2 + 4);
  ctx.closePath(); ctx.fill();
  if (house.chimney) {
    ctx.fillStyle = '#9a8a72';
    ctx.fillRect(w * 0.22, -h / 2 - h * 0.44, 11, 22);
  }
  // Door and lit windows: the vale feels lived in after dark.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(-8, h / 2 - 30, 16, 30);
  ctx.fillStyle = night > 0.18 ? '#ffd678' : '#7fa8b5';
  ctx.fillRect(-w / 2 + 9, -6, 13, 15);
  ctx.fillRect(w / 2 - 22, -6, 13, 15);
  ctx.strokeStyle = 'rgba(90,64,40,0.7)'; ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2 + 9, -6, 13, 15);
  ctx.strokeRect(w / 2 - 22, -6, 13, 15);
  ctx.restore();
}

export function drawTree(ctx, tree, time) {
  const sway = Math.sin(time * 0.9 + tree.x * 0.01) * 2;
  ctx.save();
  ctx.translate(tree.x, tree.y);
  ctx.scale(tree.s, tree.s);
  ctx.fillStyle = 'rgba(40,30,18,0.24)';
  ctx.beginPath(); ctx.ellipse(8, 6, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(-4, -26, 8, 30);
  if (tree.pine) {
    const greens = ['#33512e', '#3f6338', '#4a7340'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i];
      const w = 46 - i * 11, top = -104 + i * 30;
      ctx.beginPath();
      ctx.moveTo(sway * (i + 1) * 0.4, top);
      ctx.lineTo(-w / 2, top + 52);
      ctx.lineTo(w / 2, top + 52);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const tones = ['#5a7d3a', '#6b8c46', '#7d9b4e'];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + tree.hue * 3;
      ctx.fillStyle = tones[i % 3];
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 20 + sway, -58 + Math.sin(a) * 15, 27, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#87a856';
    ctx.beginPath(); ctx.arc(sway, -66, 26, 0, Math.PI * 2); ctx.fill();
    if (tree.hue > 0.72) {
      ctx.fillStyle = '#e08a3c';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(Math.cos(i * 2.4 + tree.hue * 9) * 26, -58 + Math.sin(i * 2.4) * 20, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

export function drawProp(ctx, prop, time, night) {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  if (prop.kind === 'stall') {
    ctx.fillStyle = 'rgba(40,30,18,0.25)';
    ctx.beginPath(); ctx.ellipse(4, 20, 44, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8c6a44'; ctx.fillRect(-38, -6, 76, 26);
    ctx.fillStyle = '#6b543a';
    ctx.fillRect(-38, -34, 6, 30); ctx.fillRect(32, -34, 6, 30);
    const stripes = ['#c2543a', '#f3e5c3'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = stripes[i % 2];
      ctx.beginPath();
      ctx.moveTo(-44 + i * 15, -32);
      ctx.lineTo(-36 + i * 15, -52);
      ctx.lineTo(-21 + i * 15, -52);
      ctx.lineTo(-29 + i * 15, -32);
      ctx.closePath(); ctx.fill();
    }
    const goods = ['#e08a3c', '#c2543a', '#7d9b4e', '#f3c96b'];
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = goods[(i + Math.floor(prop.tone * 4)) % 4];
      ctx.beginPath(); ctx.arc(-28 + i * 10, -12 + (i % 2) * 6, 6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (prop.kind === 'lamp') {
    ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -52); ctx.stroke();
    if (night > 0.1) {
      const glow = ctx.createRadialGradient(0, -60, 3, 0, -60, 66);
      glow.addColorStop(0, `rgba(255,206,110,${0.5 * night})`);
      glow.addColorStop(1, 'rgba(255,206,110,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, -60, 66, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#5a4028'; ctx.fillRect(-9, -72, 18, 22);
    ctx.fillStyle = night > 0.1 ? '#ffd678' : '#e8d9b8';
    ctx.fillRect(-5.5, -68, 11, 14);
    ctx.fillStyle = '#4a3421';
    ctx.beginPath(); ctx.moveTo(-13, -72); ctx.lineTo(0, -84); ctx.lineTo(13, -72); ctx.closePath(); ctx.fill();
  } else if (prop.kind === 'crate') {
    ctx.fillStyle = '#a87f52'; ctx.fillRect(-16, -16, 32, 32);
    ctx.strokeStyle = '#6b543a'; ctx.lineWidth = 3; ctx.strokeRect(-16, -16, 32, 32);
    ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(16, 16); ctx.moveTo(16, -16); ctx.lineTo(-16, 16); ctx.stroke();
  } else if (prop.kind === 'barrel') {
    ctx.fillStyle = '#8c6a44';
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -8, 14, 5, 0, 0, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 8, 14, 5, 0, 0, Math.PI); ctx.stroke();
  } else if (prop.kind === 'hay') {
    ctx.fillStyle = '#d8b45c';
    ctx.beginPath(); ctx.ellipse(0, -6, 30, 20, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(160,120,50,0.7)'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 11, -24 + Math.abs(i) * 5); ctx.lineTo(i * 13, 8); ctx.stroke();
    }
  } else if (prop.kind === 'cart') {
    ctx.fillStyle = '#8c6a44'; ctx.fillRect(-30, -14, 60, 24);
    ctx.fillStyle = '#5a4028';
    ctx.beginPath(); ctx.arc(-18, 16, 11, 0, Math.PI * 2); ctx.arc(18, 16, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8b45c';
    ctx.beginPath(); ctx.ellipse(0, -18, 26, 13, 0, Math.PI, 0); ctx.fill();
  }
  ctx.restore();
}
