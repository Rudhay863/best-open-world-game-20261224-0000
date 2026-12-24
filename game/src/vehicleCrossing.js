// vehicleCrossing.js — crossing the vale faster than feet allow.
// The sail-cart rides the roads and causeway; the rowboat crosses the
// lake and river. Both are boarded with E and steered with WASD.

import { isOnRoad, isWater } from './worldMap.js';

export function createVehicles() {
  return [
    { id: 'sail-cart', kind: 'cart', name: 'Sail-Cart', x: 1260, y: 1580, angle: -0.4,
      speed: 0, rider: false, color: '#b0622a' },
    { id: 'lake-boat', kind: 'boat', name: 'Lake Rowboat', x: 2470, y: 1120, angle: 0.2,
      speed: 0, rider: false, color: '#4d7d8c' },
    { id: 'harbor-boat', kind: 'boat', name: 'Harbour Rowboat', x: 390, y: 2260, angle: -0.8,
      speed: 0, rider: false, color: '#7d5a3a' },
  ];
}

export function nearestVehicle(vehicles, x, y, radius = 95) {
  let best = null, bestD = radius;
  for (const v of vehicles) {
    const d = Math.hypot(x - v.x, y - v.y);
    if (d < bestD) { bestD = d; best = v; }
  }
  return best;
}

// Driving model: throttle, steering that bites with speed, terrain drag.
// Carts crawl off-road and refuse deep water; boats need water under them.
export function driveVehicle(vehicle, input, dt, particles) {
  const onRoad = isOnRoad(vehicle.x, vehicle.y);
  const inWater = isWater(vehicle.x, vehicle.y);
  const topSpeed = vehicle.kind === 'cart' ? (onRoad ? 560 : 240) : 330;
  const accel = vehicle.kind === 'cart' ? 430 : 300;
  if (input.up) vehicle.speed += accel * dt;
  if (input.down) vehicle.speed -= accel * 0.8 * dt;
  vehicle.speed -= vehicle.speed * (input.up || input.down ? 0.35 : 1.1) * dt;
  vehicle.speed = Math.max(-topSpeed * 0.4, Math.min(topSpeed, vehicle.speed));
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  vehicle.angle += steer * dt * 1.9 * Math.min(1, Math.abs(vehicle.speed) / 220)
    * (vehicle.speed < 0 ? -1 : 1);
  const nx = vehicle.x + Math.cos(vehicle.angle) * vehicle.speed * dt;
  const ny = vehicle.y + Math.sin(vehicle.angle) * vehicle.speed * dt;
  const blocked = vehicle.kind === 'cart' ? isWater(nx, ny) : !isWater(nx, ny);
  if (!blocked) {
    vehicle.x = nx; vehicle.y = ny;
  } else {
    vehicle.speed *= 0.4;
  }
  vehicle.x = Math.max(50, Math.min(3550, vehicle.x));
  vehicle.y = Math.max(50, Math.min(2550, vehicle.y));
  vehicle.onRoad = onRoad; vehicle.inWater = inWater;
  if (Math.abs(vehicle.speed) > 130 && particles) {
    particles.push({
      x: vehicle.x - Math.cos(vehicle.angle) * 34,
      y: vehicle.y - Math.sin(vehicle.angle) * 34 + 12,
      vx: -Math.cos(vehicle.angle) * 30 + (Math.random() - 0.5) * 30,
      vy: -14 - Math.random() * 22, life: 0.8, max: 0.8,
      kind: vehicle.kind === 'boat' ? 'wake' : 'dust',
    });
  }
  return vehicle;
}

export function drawVehicle(ctx, vehicle, time, night) {
  ctx.save();
  ctx.translate(vehicle.x, vehicle.y);
  ctx.fillStyle = 'rgba(40,30,18,0.30)';
  ctx.beginPath(); ctx.ellipse(6, 18, 52, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(vehicle.angle);
  if (vehicle.kind === 'cart') drawSailCart(ctx, vehicle, time, night);
  else drawRowboat(ctx, vehicle, time);
  ctx.restore();
  if (!vehicle.rider) {
    ctx.save();
    ctx.font = '600 15px "Avenir Next","Segoe UI",sans-serif';
    ctx.textAlign = 'center';
    const label = `${vehicle.name} · E to ride`;
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(43,33,24,0.80)';
    ctx.beginPath(); ctx.roundRect(vehicle.x - w / 2, vehicle.y - 118, w, 26, 13); ctx.fill();
    ctx.fillStyle = '#f7ecd2';
    ctx.fillText(label, vehicle.x, vehicle.y - 100);
    ctx.restore();
  }
}

function drawSailCart(ctx, vehicle, time, night) {
  const roll = time * vehicle.speed * 0.02;
  // Wheels with spokes, turning with travel.
  for (const [wx, wy] of [[-26, 20], [26, 20]]) {
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(roll);
    ctx.fillStyle = '#5a4028';
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8bd92'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -14, Math.sin(a) * -14);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Bed, salt sacks and crates.
  ctx.fillStyle = '#8c6a44'; ctx.fillRect(-44, -16, 88, 34);
  ctx.fillStyle = '#a87f52'; ctx.fillRect(-44, -16, 88, 8);
  ctx.fillStyle = '#f0e6cc';
  for (const [sx, sy] of [[-28, -8], [-8, -12], [12, -8]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#6b543a'; ctx.fillRect(24, -14, 18, 18);
  // Mast and the patched sail that names the cart.
  ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(2, -112); ctx.stroke();
  const billow = 16 + Math.sin(time * 2.2) * 4 + Math.abs(vehicle.speed) * 0.03;
  ctx.fillStyle = '#f3e5c3';
  ctx.beginPath();
  ctx.moveTo(2, -110);
  ctx.quadraticCurveTo(-38 - billow, -76, -34, -34);
  ctx.quadraticCurveTo(-14, -52, 2, -30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c2543a';
  ctx.beginPath();
  ctx.moveTo(2, -110);
  ctx.quadraticCurveTo(-20 - billow * 0.6, -92, -24, -66);
  ctx.quadraticCurveTo(-8, -78, 2, -64);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,40,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(2, -110); ctx.lineTo(42, -14); ctx.stroke();
  // Front lantern.
  ctx.fillStyle = night > 0.15 ? '#ffd678' : '#c9a86a';
  ctx.beginPath(); ctx.arc(48, -8, 7, 0, Math.PI * 2); ctx.fill();
}

function drawRowboat(ctx, vehicle, time) {
  const rock = Math.sin(time * 1.8 + vehicle.x * 0.01) * 0.03;
  ctx.rotate(rock);
  ctx.fillStyle = vehicle.color;
  ctx.beginPath();
  ctx.moveTo(-52, -14); ctx.quadraticCurveTo(30, -22, 58, 0);
  ctx.quadraticCurveTo(30, 22, -52, 14);
  ctx.quadraticCurveTo(-64, 0, -52, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8d9b8';
  ctx.beginPath();
  ctx.moveTo(-44, -9); ctx.quadraticCurveTo(26, -15, 48, 0);
  ctx.quadraticCurveTo(26, 15, -44, 9);
  ctx.quadraticCurveTo(-52, 0, -44, -9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8c6a44';
  ctx.fillRect(-26, -11, 10, 22); ctx.fillRect(8, -11, 10, 22);
  // Oars resting over the sides.
  ctx.strokeStyle = '#6b543a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const dip = Math.abs(vehicle.speed) > 30 ? Math.sin(time * 4) * 8 : 0;
  ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(-22, -38 + dip); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-22, 38 - dip); ctx.stroke();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(52, 0, 5, 0, Math.PI * 2); ctx.fill();
}
