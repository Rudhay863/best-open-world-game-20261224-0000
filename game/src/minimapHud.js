// minimapHud.js — every piece of chrome the traveller reads: the round
// minimap with its route, the parchment world map (M), the compass strip,
// quest tracker, health and stamina, dialogue and the quest ledger (Tab).
// The map is drawn from the same data as the ground, so it never lies.

import { WORLD, DISTRICTS, RIVER, LAKE, ROAD_NODES, ROAD_EDGES } from './worldMap.js';
import { LANDMARKS } from './landmarkLore.js';
import { QUESTS } from './questLedger.js';
import { drawRouteRibbon, roundRect } from './routeRibbon.js';
import { clockLabel } from './weatherClock.js';

const INK = '#2b2118', PARCHMENT = '#f3e5c3', COPPER = '#e08a3c';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.save();
  ctx.fillStyle = 'rgba(43,33,24,0.84)';
  roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(243,229,195,0.55)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, r); ctx.stroke();
  ctx.restore();
}

// Shared world-to-map drawing: meadows, river, lake, roads, districts.
function paintMapBase(ctx, x, y, w, h, detailed) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = detailed ? '#e9d9ae' : '#7d9b4e';
  ctx.fillRect(0, 0, w, h);
  if (detailed) {
    ctx.fillStyle = '#a8b878';
    ctx.fillRect(0, 0, w * 0.42, h * 0.46); // pine country
    ctx.fillStyle = '#e2c892';
    ctx.fillRect(0, h * 0.86, w, h * 0.14); // southern shore
    ctx.fillStyle = '#efe8d2';
    ctx.fillRect(w * 0.76, h * 0.84, w * 0.24, h * 0.16); // salt pans
    // District territories and pine-country texture, so no corner is blank.
    for (const d of DISTRICTS) {
      ctx.fillStyle = d.tint + '55';
      ctx.beginPath();
      ctx.ellipse(d.x * sx, d.y * sy, d.r * sx, d.r * sy, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(51,81,46,0.55)';
    for (let i = 0; i < 130; i++) {
      const tx = ((i * 137) % 1400) * sx, ty = ((i * 251) % 1050) * sy;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 7); ctx.lineTo(tx - 5, ty + 5); ctx.lineTo(tx + 5, ty + 5);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(194,169,92,0.5)';
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.ellipse(((i * 389) % 3400 + 100) * sx, ((i * 613) % 2400 + 100) * sy, 34, 16, i, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // River and lake.
  ctx.strokeStyle = '#3d7a8c'; ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(4, 120 * sx);
  ctx.beginPath();
  ctx.moveTo(RIVER[0][0] * sx, RIVER[0][1] * sy);
  for (const [rx, ry] of RIVER.slice(1)) ctx.lineTo(rx * sx, ry * sy);
  ctx.stroke();
  ctx.fillStyle = '#3d7a8c';
  ctx.beginPath();
  ctx.ellipse(LAKE.x * sx, LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  // Roads.
  ctx.strokeStyle = detailed ? '#b89a68' : 'rgba(230,210,162,0.9)';
  ctx.lineWidth = detailed ? 5 : 3;
  for (const [a, b] of ROAD_EDGES) {
    ctx.beginPath();
    ctx.moveTo(ROAD_NODES[a][0] * sx, ROAD_NODES[a][1] * sy);
    ctx.lineTo(ROAD_NODES[b][0] * sx, ROAD_NODES[b][1] * sy);
    ctx.stroke();
  }
  // District hearts.
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.tint;
    ctx.beginPath(); ctx.arc(d.x * sx, d.y * sy, detailed ? 13 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PARCHMENT;
    ctx.beginPath(); ctx.arc(d.x * sx, d.y * sy, detailed ? 5.5 : 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return { sx, sy };
}

export function drawMinimap(ctx, view, state) {
  const cx = view.w - 118, cy = view.h - 118, r = 96;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43,33,24,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(243,229,195,0.7)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  // Local window: 1500 world units across, centred on the traveller.
  const span = 1500, scale = (r * 2) / span;
  const ox = cx - state.player.x * scale, oy = cy - state.player.y * scale;
  ctx.save();
  ctx.translate(ox, oy); ctx.scale(scale, scale);
  paintMapBase(ctx, 0, 0, WORLD.w, WORLD.h, false);
  if (state.route) drawRouteRibbon(ctx, state.route, state.time, 46);
  // Objective diamond.
  if (state.objective) {
    ctx.save();
    ctx.translate(state.objective.x, state.objective.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffb84d';
    ctx.fillRect(-27, -27, 54, 54);
    ctx.fillStyle = '#fff0c8';
    ctx.fillRect(-13, -13, 26, 26);
    ctx.restore();
  }
  for (const lm of LANDMARKS) {
    ctx.fillStyle = state.quest.landmarksFound.has(lm.id) ? '#f3c96b' : 'rgba(243,229,195,0.65)';
    ctx.beginPath(); ctx.arc(lm.x, lm.y, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Traveller arrow at the centre, pointing the way they face.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.player.angle);
  ctx.fillStyle = '#fff0c8';
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-5, 0); ctx.lineTo(-10, 9);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PARCHMENT;
  ctx.font = '700 17px "Avenir Next","Segoe UI",sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - r + 20);
  ctx.font = '600 14px "Avenir Next","Segoe UI",sans-serif';
  ctx.fillText(state.districtName || 'The Lantern Road', cx, cy + r - 10);
  ctx.restore();
}

// The full parchment map: districts named, landmarks marked, route drawn.
export function drawWorldMap(ctx, view, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,18,12,0.62)';
  ctx.fillRect(0, 0, view.w, view.h);
  const mw = Math.min(980, view.w - 90), mh = mw * WORLD.h / WORLD.w;
  const mx = (view.w - mw) / 2, my = (view.h - mh) / 2 - 6;
  // Parchment sheet with a copper frame.
  ctx.fillStyle = '#e9d9ae';
  roundRect(ctx, mx - 16, my - 16, mw + 32, mh + 32, 18); ctx.fill();
  ctx.strokeStyle = '#b0622a'; ctx.lineWidth = 4;
  roundRect(ctx, mx - 16, my - 16, mw + 32, mh + 32, 18); ctx.stroke();
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 10); ctx.clip();
  const { sx, sy } = paintMapBase(ctx, mx, my, mw, mh, true);
  ctx.save();
  ctx.translate(mx, my); ctx.scale(sx, sy);
  if (state.route) drawRouteRibbon(ctx, state.route, state.time, 34);
  ctx.restore();
  // Landmark pins and names.
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    const x = mx + lm.x * sx, y = my + lm.y * sy;
    const found = state.quest.landmarksFound.has(lm.id);
    ctx.fillStyle = found ? '#b0622a' : 'rgba(90,64,40,0.55)';
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PARCHMENT;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.font = '600 13px "Avenir Next","Segoe UI",sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(found ? lm.name : '?', x, y - 13);
  }
  // District names in the display serif.
  ctx.font = '600 21px "Iowan Old Style",Palatino,Georgia,serif';
  for (const d of DISTRICTS) {
    const x = mx + d.x * sx, y = my + d.y * sy;
    ctx.fillStyle = 'rgba(243,229,195,0.85)';
    const w = ctx.measureText(d.name).width + 18;
    roundRect(ctx, x - w / 2, y + 12, w, 28, 14); ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(d.name, x, y + 32);
  }
  // Objective and traveller.
  if (state.objective) {
    const x = mx + state.objective.x * sx, y = my + state.objective.y * sy;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffb84d'; ctx.fillRect(-13, -13, 26, 26);
    ctx.fillStyle = '#fff0c8'; ctx.fillRect(-6.5, -6.5, 13, 13);
    ctx.restore();
  }
  const px = mx + state.player.x * sx, py = my + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.angle);
  ctx.fillStyle = '#c2543a'; ctx.strokeStyle = PARCHMENT; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(17, 0); ctx.lineTo(-12, -10); ctx.lineTo(-6, 0); ctx.lineTo(-12, 10);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  // Title and legend.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '600 30px "Iowan Old Style",Palatino,Georgia,serif';
  ctx.fillText('Lanternfall Vale', mx + 4, my - 30);
  ctx.font = '15px "Avenir Next","Segoe UI",sans-serif';
  ctx.fillStyle = PARCHMENT;
  const quest = QUESTS[state.quest.stage];
  const legend = quest && !state.quest.finished
    ? `Route to: ${quest.title} — ${quest.task}    ·    M closes the map`
    : 'Every lantern lit. The vale is yours to wander.    ·    M closes the map';
  ctx.fillText(legend, mx + 4, my + mh + 44);
  ctx.restore();
}

export function drawCompass(ctx, view, state) {
  const w = 420, x = (view.w - w) / 2, y = 16;
  panel(ctx, x, y, w, 40, 20);
  ctx.save();
  roundRect(ctx, x, y, w, 40, 20); ctx.clip();
  const heading = state.player.angle;
  const points = [[0, 'E'], [Math.PI / 2, 'S'], [Math.PI, 'W'], [-Math.PI / 2, 'N'],
    [Math.PI / 4, 'SE'], [3 * Math.PI / 4, 'SW'], [-3 * Math.PI / 4, 'NW'], [-Math.PI / 4, 'NE']];
  ctx.textAlign = 'center';
  for (const [angle, label] of points) {
    let diff = angle - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.25) continue;
    const px = view.w / 2 + diff * 190;
    const cardinal = label.length === 1;
    ctx.fillStyle = label === 'N' ? COPPER : PARCHMENT;
    ctx.font = cardinal ? '700 19px "Avenir Next",sans-serif' : '600 14px "Avenir Next",sans-serif';
    ctx.fillText(label, px, y + 27);
  }
  if (state.objective) {
    const target = Math.atan2(state.objective.y - state.player.y, state.objective.x - state.player.x);
    let diff = target - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= 1.25) {
      const px = view.w / 2 + diff * 190;
      ctx.save(); ctx.translate(px, y + 20); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffb84d'; ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    }
  }
  ctx.restore();
  ctx.fillStyle = COPPER;
  ctx.beginPath();
  ctx.moveTo(view.w / 2 - 7, y + 40); ctx.lineTo(view.w / 2 + 7, y + 40); ctx.lineTo(view.w / 2, y + 50);
  ctx.closePath(); ctx.fill();
}

export function drawQuestTracker(ctx, view, state) {
  const quest = QUESTS[state.quest.stage];
  panel(ctx, 18, 16, 348, quest && !state.quest.finished ? 128 : 76);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = COPPER;
  ctx.font = '700 14px "Avenir Next","Segoe UI",sans-serif';
  ctx.fillText(state.quest.finished ? 'THE VALE IS LIT' : `TASK ${state.quest.stage + 1} OF ${QUESTS.length}`, 36, 42);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '600 22px "Iowan Old Style",Palatino,Georgia,serif';
  ctx.fillText(state.quest.finished ? 'Wander freely, lantern-keeper' : quest.title, 36, 70);
  if (quest && !state.quest.finished) {
    ctx.font = '15px "Avenir Next","Segoe UI",sans-serif';
    ctx.fillStyle = '#e2c892';
    wrapText(ctx, quest.task, 36, 94, 314, 19);
    if (state.objective) {
      const dist = Math.round(Math.hypot(state.objective.x - state.player.x, state.objective.y - state.player.y) / 10);
      ctx.fillStyle = '#ffb84d';
      ctx.font = '700 15px "Avenir Next",sans-serif';
      ctx.fillText(`${dist} m along the road`, 36, 132);
    }
  }
  ctx.restore();
}

export function drawVitals(ctx, view, state) {
  const x = 18, y = view.h - 104;
  panel(ctx, x, y, 300, 86);
  ctx.save();
  ctx.textAlign = 'left';
  // Health hearts.
  for (let i = 0; i < 5; i++) {
    const hx = x + 30 + i * 34, hy = y + 30;
    ctx.fillStyle = state.player.health > i * 20 ? '#c2543a' : 'rgba(243,229,195,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 10);
    ctx.bezierCurveTo(hx - 14, hy - 4, hx - 7, hy - 15, hx, hy - 6);
    ctx.bezierCurveTo(hx + 7, hy - 15, hx + 14, hy - 4, hx, hy + 10);
    ctx.fill();
  }
  // Stamina bar.
  ctx.fillStyle = 'rgba(243,229,195,0.22)';
  roundRect(ctx, x + 18, y + 50, 180, 11, 6); ctx.fill();
  ctx.fillStyle = '#93a854';
  roundRect(ctx, x + 18, y + 50, 180 * Math.max(0, state.player.stamina / 100), 11, 6); ctx.fill();
  ctx.fillStyle = PARCHMENT;
  ctx.font = '600 15px "Avenir Next",sans-serif';
  ctx.fillText(`✦ ${state.quest.shardsFound.size}/24 shards`, x + 208, y + 61);
  ctx.fillStyle = '#f3c96b';
  ctx.fillText(`◉ ${state.quest.coins} coin`, x + 18, y + 80);
  ctx.fillStyle = '#e2c892';
  ctx.fillText(`⌂ ${state.quest.landmarksFound.size}/7 landmarks`, x + 150, y + 80);
  ctx.restore();
}

export function drawClockChip(ctx, view, state) {
  const { time, name } = clockLabel(state.clock.hour);
  const label = `Day ${state.clock.day} · ${time} ${name}${state.clock.rain > 0.3 ? ' · rain' : ''}`;
  ctx.save();
  ctx.font = '600 16px "Avenir Next",sans-serif';
  const w = ctx.measureText(label).width + 34;
  panel(ctx, view.w - w - 18, 16, w, 40, 20);
  ctx.fillStyle = PARCHMENT;
  ctx.textAlign = 'center';
  ctx.fillText(label, view.w - w / 2 - 18, 42);
  ctx.restore();
}

export function drawDialogue(ctx, view, dialogue) {
  if (!dialogue) return;
  const w = Math.min(760, view.w - 80), x = (view.w - w) / 2, y = view.h - 168;
  panel(ctx, x, y, w, 92, 16);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = COPPER;
  ctx.font = '700 16px "Avenir Next",sans-serif';
  ctx.fillText(dialogue.speaker, x + 24, y + 32);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '18px "Iowan Old Style",Palatino,Georgia,serif';
  wrapText(ctx, dialogue.text, x + 24, y + 60, w - 48, 24);
  ctx.restore();
}

export function drawPrompt(ctx, view, text) {
  if (!text) return;
  ctx.save();
  ctx.font = '600 17px "Avenir Next",sans-serif';
  const w = ctx.measureText(text).width + 40;
  panel(ctx, (view.w - w) / 2, view.h - 226, w, 42, 21);
  ctx.fillStyle = PARCHMENT;
  ctx.textAlign = 'center';
  ctx.fillText(text, view.w / 2, view.h - 199);
  ctx.restore();
}

export function drawBanner(ctx, view, banner) {
  if (!banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, banner.left);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(43,33,24,0.55)';
  const w = Math.max(420, ctx.measureText(banner.title).width + 160);
  roundRect(ctx, (view.w - w) / 2, 118, w, banner.sub ? 92 : 64, 16); ctx.fill();
  ctx.fillStyle = PARCHMENT;
  ctx.font = '600 34px "Iowan Old Style",Palatino,Georgia,serif';
  ctx.fillText(banner.title, view.w / 2, 162);
  if (banner.sub) {
    ctx.font = '16px "Avenir Next",sans-serif';
    ctx.fillStyle = '#e2c892';
    ctx.fillText(banner.sub, view.w / 2, 190);
  }
  ctx.restore();
}

export function drawLedger(ctx, view, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,18,12,0.62)';
  ctx.fillRect(0, 0, view.w, view.h);
  const w = 640, h = 560, x = (view.w - w) / 2, y = (view.h - h) / 2;
  ctx.fillStyle = '#e9d9ae';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#b0622a'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '600 32px "Iowan Old Style",Palatino,Georgia,serif';
  ctx.fillText('Quest Ledger — the Lantern Road', x + 36, y + 54);
  let cy = y + 100;
  QUESTS.forEach((quest, i) => {
    const done = i < state.quest.stage || state.quest.finished;
    const active = i === state.quest.stage && !state.quest.finished;
    ctx.font = '700 19px "Avenir Next",sans-serif';
    ctx.fillStyle = done ? '#4a6b3a' : active ? '#b0622a' : 'rgba(43,33,24,0.45)';
    ctx.fillText(done ? '✓' : active ? '◆' : '○', x + 36, cy);
    ctx.font = '600 20px "Iowan Old Style",Palatino,Georgia,serif';
    ctx.fillStyle = done || active ? INK : 'rgba(43,33,24,0.5)';
    ctx.fillText(quest.title, x + 70, cy);
    ctx.font = '15px "Avenir Next",sans-serif';
    ctx.fillStyle = 'rgba(43,33,24,0.75)';
    ctx.fillText(quest.task, x + 70, cy + 23);
    cy += 58;
  });
  ctx.font = '16px "Avenir Next",sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Lantern shards ${state.quest.shardsFound.size}/24 · Landmarks ${state.quest.landmarksFound.size}/7 · Coin ${state.quest.coins}`, x + 36, cy + 16);
  ctx.fillStyle = 'rgba(43,33,24,0.7)';
  ctx.fillText('Tab closes the ledger. M opens the map. The ribbon always shows the road.', x + 36, cy + 44);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word; cy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
}
