// routeRibbon.js — the traveller's route: Dijkstra over the road graph,
// drawn as a glowing ribbon on the ground, the minimap and the big map.
// Choosing a route is the game, so the ribbon always shows the road way,
// never a straight line through the river.

import { ROAD_NODES, ROAD_EDGES } from './worldMap.js';

const adjacency = new Map();
for (const [a, b] of ROAD_EDGES) {
  const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
  const w = Math.hypot(bx - ax, by - ay);
  if (!adjacency.has(a)) adjacency.set(a, []);
  if (!adjacency.has(b)) adjacency.set(b, []);
  adjacency.get(a).push({ to: b, w });
  adjacency.get(b).push({ to: a, w });
}

function nearestNode(x, y) {
  let best = null, bestD = Infinity;
  for (const [name, [nx, ny]] of Object.entries(ROAD_NODES)) {
    const d = Math.hypot(x - nx, y - ny);
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}

// Full route as world points: player, road nodes in order, objective.
export function planRoute(fromX, fromY, toX, toY) {
  const start = nearestNode(fromX, fromY);
  const goal = nearestNode(toX, toY);
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => (dist.get(a) ?? Infinity) - (dist.get(b) ?? Infinity));
    const node = queue.shift();
    if (node === goal) break;
    for (const edge of adjacency.get(node) || []) {
      const next = (dist.get(node) ?? Infinity) + edge.w;
      if (next < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, next);
        prev.set(edge.to, node);
        queue.push(edge.to);
      }
    }
  }
  const names = [goal];
  let cursor = goal;
  while (cursor !== start && prev.has(cursor)) {
    cursor = prev.get(cursor);
    names.unshift(cursor);
  }
  const points = [[fromX, fromY]];
  for (const name of names) points.push(ROAD_NODES[name]);
  points.push([toX, toY]);
  return points;
}

export function routeLength(points) {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  }
  return total;
}

// The ribbon itself: a warm dashed line with a soft under-glow, marching
// toward the objective so direction reads without any legend.
export function drawRouteRibbon(ctx, points, time, width = 7) {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(224,138,60,0.30)';
  ctx.lineWidth = width + 9;
  ctx.setLineDash([]);
  pathOf(ctx, points); ctx.stroke();
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = width;
  ctx.setLineDash([26, 20]);
  ctx.lineDashOffset = -time * 60;
  pathOf(ctx, points); ctx.stroke();
  ctx.setLineDash([]);
  // Chevron beads along the way, pointing at the objective.
  ctx.fillStyle = '#fff0c8';
  let carry = (time * 90) % 150;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    for (let d = carry; d < len; d += 150) {
      const x = ax + (bx - ax) * d / len, y = ay + (by - ay) * d / len;
      ctx.beginPath(); ctx.arc(x, y, width * 0.62, 0, Math.PI * 2); ctx.fill();
    }
    carry = (carry - len) % 150;
    if (carry < 0) carry += 150;
  }
  ctx.restore();
}

function pathOf(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
}

// Objective beacon: a pillar of light and a bobbing diamond over the goal.
export function drawObjectiveBeacon(ctx, x, y, time, label) {
  ctx.save();
  const bob = Math.sin(time * 2.4) * 8;
  const grad = ctx.createLinearGradient(x, y - 260, x, y);
  grad.addColorStop(0, 'rgba(255,200,90,0)');
  grad.addColorStop(1, 'rgba(255,200,90,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - 17, y - 260, 34, 260);
  ctx.strokeStyle = 'rgba(255,200,90,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y + 6, 44 + Math.sin(time * 3) * 7, 15, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.translate(x, y - 118 + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffb84d';
  ctx.fillRect(-17, -17, 34, 34);
  ctx.fillStyle = '#fff0c8';
  ctx.fillRect(-9, -9, 18, 18);
  ctx.rotate(-Math.PI / 4);
  if (label) {
    ctx.font = '600 21px "Avenir Next","Segoe UI",sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 26;
    ctx.fillStyle = 'rgba(43,33,24,0.85)';
    roundRect(ctx, -w / 2, -64, w, 34, 17); ctx.fill();
    ctx.fillStyle = '#f7ecd2';
    ctx.fillText(label, 0, -41);
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
