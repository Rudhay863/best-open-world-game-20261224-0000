// lanternRoadMain.js — Lanternfall Vale, the game itself.
// You are the lantern-keeper's runner, crossing one dense vale of six
// districts on foot, by sail-cart and by rowboat, relighting the Lantern
// Road quest by quest. WASD + mouse, M for the map, Tab for the ledger.

import {
  WORLD, districtAt, isWater, isOnRoad,
  buildHouses, buildTrees, buildProps,
} from './worldMap.js';
import { LANDMARKS, landmarkNear, drawLandmark } from './landmarkLore.js';
import { planRoute, drawRouteRibbon, drawObjectiveBeacon } from './routeRibbon.js';
import {
  NPCS, QUESTS, SHARD_SPOTS, FLAME_SPOTS, LANTERN_SHARDS,
  createQuestState, currentQuest, questObjectivePoint, advanceQuest,
} from './questLedger.js';
import { drawPerson, drawNamePlate, drawShadeMite } from './characterRig.js';
import { createVehicles, nearestVehicle, driveVehicle, drawVehicle } from './vehicleCrossing.js';
import { paintGround, drawHouse, drawTree, drawProp } from './terrainPainter.js';
import { createClock, advanceClock, nightAmount, paintSky, paintStars } from './weatherClock.js';
import { createAmbience } from './ambientAudio.js';
import {
  drawMinimap, drawWorldMap, drawCompass, drawQuestTracker, drawVitals,
  drawClockChip, drawDialogue, drawPrompt, drawBanner, drawLedger,
} from './minimapHud.js';

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const view = { w: 1280, h: 800 };
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const ground = paintGround();
const houses = buildHouses();
const trees = buildTrees();
const props = buildProps();
const ambience = createAmbience();

const state = {
  time: 0,
  clock: createClock(9.2),
  quest: createQuestState(),
  player: {
    x: 520, y: 2140, angle: -Math.PI / 2, facing: 1, speedNow: 0,
    health: 100, stamina: 100, cloak: '#3f6338', scarf: '#e08a3c',
    hair: '#2b2118', skin: '#d9a06b', hasLantern: true, phase: 0,
    swing: 0, hurt: 0,
  },
  camera: { x: 520, y: 2080, zoom: 1 },
  vehicles: createVehicles(),
  riding: null,
  npcs: NPCS.map((npc, i) => ({
    ...npc, homeX: npc.x, homeY: npc.y, phase: i * 1.7,
    wanderAngle: i * 2.1, speedNow: 0, facing: 1,
  })),
  mites: [],
  particles: [],
  route: null,
  objective: null,
  districtName: 'Bellharbor',
  lastDistrict: 'bellharbor',
  dialogue: null,
  banner: { title: 'Bellharbor', sub: 'Fishing docks under the lighthouse bell', left: 4 },
  prompt: null,
  mapOpen: false,
  ledgerOpen: false,
  started: false,
};
state.objective = questObjectivePoint(state.quest);
state.route = planRoute(state.player.x, state.player.y, state.objective.x, state.objective.y);

const keys = {};
let mouse = { x: view.w / 2, y: view.h / 2, down: false };
let routeTimer = 0;
let miteTimer = 4;

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys[key] = true;
  if (key === 'tab') { event.preventDefault(); state.ledgerOpen = !state.ledgerOpen; }
  if (key === 'm') state.mapOpen = !state.mapOpen;
  if (key === 'e') interact();
  if (key === ' ') { event.preventDefault(); swingLantern(); }
  beginPlay();
});
addEventListener('keyup', (event) => { keys[event.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * view.w;
  mouse.y = (event.clientY - rect.top) / rect.height * view.h;
});
canvas.addEventListener('mousedown', () => { mouse.down = true; beginPlay(); swingLantern(); });
addEventListener('mouseup', () => { mouse.down = false; });

function beginPlay() {
  if (!state.started) {
    state.started = true;
    document.getElementById('title-card').classList.add('hidden');
    ambience.start();
  }
}

function say(speaker, text, seconds = 5) {
  state.dialogue = { speaker, text, left: seconds };
}

function showBanner(title, sub) {
  state.banner = { title, sub, left: 4 };
}

function refreshRoute() {
  state.objective = questObjectivePoint(state.quest);
  state.route = state.objective
    ? planRoute(state.player.x, state.player.y, state.objective.x, state.objective.y)
    : null;
}

function handleQuestEvents(events) {
  for (const event of events) {
    if (event.kind === 'quest-done') {
      ambience.chime();
      showBanner(`${event.title} — complete`, `+${event.reward} coin`);
      say('The Lantern Road', event.text, 6);
      burst(state.player.x, state.player.y - 30, '#ffd678', 26);
    }
    if (event.kind === 'quest-new') {
      setTimeout(() => say(`New task: ${event.title}`, event.text, 6), 400);
    }
    if (event.kind === 'vale-lit') {
      ambience.bell();
      showBanner('The Vale Is Lit', 'Every lantern from harbour to saltfields burns again');
    }
  }
  refreshRoute();
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 130;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      life: 0.9, max: 0.9, kind: 'spark', color,
    });
  }
}

function swingLantern() {
  if (state.riding || state.player.swing > 0) return;
  state.player.swing = 0.32;
  ambience.swing();
  const aim = Math.atan2(
    mouse.y - view.h / 2 + (state.player.y - state.camera.y),
    mouse.x - view.w / 2 + (state.player.x - state.camera.x),
  );
  state.player.angle = aim;
  for (const mite of state.mites) {
    const dist = Math.hypot(mite.x - state.player.x, mite.y - state.player.y);
    const toMite = Math.atan2(mite.y - state.player.y, mite.x - state.player.x);
    let diff = Math.abs(toMite - aim);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (dist < 150 && diff < 1.2) {
      mite.health -= 1;
      mite.x += Math.cos(toMite) * 70;
      mite.y += Math.sin(toMite) * 70;
      burst(mite.x, mite.y, '#b8a8e8', 12);
      if (mite.health <= 0) {
        state.quest.coins += 4;
        say('Shade mite scattered', 'It dissolves into moths and four copper coins.', 3);
      }
    }
  }
  state.mites = state.mites.filter(m => m.health > 0);
}

function interact() {
  beginPlay();
  const player = state.player;
  if (state.riding) {
    const vehicle = state.riding;
    vehicle.rider = false;
    state.riding = null;
    player.x = vehicle.x + 56;
    player.y = vehicle.y + 30;
    if (isWater(player.x, player.y) && vehicle.kind === 'cart') player.x = vehicle.x - 56;
    say(vehicle.name, 'You step down. The road is yours on foot again.', 3);
    refreshRoute();
    return;
  }
  const vehicle = nearestVehicle(state.vehicles, player.x, player.y);
  const quest = currentQuest(state.quest);
  // Quest conversations first, then any neighbour, then vehicles.
  const npc = state.npcs
    .map(n => ({ n, d: Math.hypot(n.x - player.x, n.y - player.y) }))
    .filter(({ d }) => d < 110)
    .sort((a, b) => a.d - b.d)[0]?.n;
  if (npc) {
    if (quest && quest.npc === npc.id) {
      const events = [];
      advanceQuest(state.quest, events);
      handleQuestEvents(events);
    } else {
      say(npc.name, npc.line, 5);
    }
    return;
  }
  if (quest && quest.id === 'ring-home'
      && Math.hypot(player.x - 300, player.y - 2320) < 170) {
    const events = [];
    advanceQuest(state.quest, events);
    handleQuestEvents(events);
    ambience.bell();
    return;
  }
  if (vehicle) {
    state.riding = vehicle;
    vehicle.rider = true;
    say(vehicle.name, vehicle.kind === 'cart'
      ? 'The sail fills. W to roll, A and D to steer, E to step down.'
      : 'Oars in. W to row, A and D to turn, E to step ashore.', 4);
    refreshRoute();
  }
}

function updatePlayer(dt) {
  const player = state.player;
  const input = {
    up: keys.w || keys.arrowup, down: keys.s || keys.arrowdown,
    left: keys.a || keys.arrowleft, right: keys.d || keys.arrowright,
  };
  if (state.riding) {
    driveVehicle(state.riding, input, dt, state.particles);
    player.x = state.riding.x;
    player.y = state.riding.y - 6;
    player.angle = state.riding.angle;
    player.facing = Math.cos(player.angle) >= 0 ? 1 : -1;
    player.speedNow = Math.abs(state.riding.speed);
    return;
  }
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const running = (keys.shift) && player.stamina > 2 && (dx || dy);
  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    player.angle = Math.atan2(dy, dx);
    player.facing = dx < -0.1 ? -1 : dx > 0.1 ? 1 : player.facing;
  }
  const inWaterNow = isWater(player.x, player.y);
  const speed = (running ? 385 : 238) * (inWaterNow ? 0.45 : 1);
  player.speedNow = (dx || dy) ? speed : 0;
  const nx = player.x + dx * speed * dt;
  const ny = player.y + dy * speed * dt;
  // Houses are solid; water slows wading but bridges and shallows pass.
  const blocked = (x, y) => houses.some(h =>
    Math.abs(x - h.x) < h.w / 2 + 8 && Math.abs(y - h.y) < h.h / 2 + 4);
  if (!blocked(nx, player.y)) player.x = Math.max(36, Math.min(WORLD.w - 36, nx));
  if (!blocked(player.x, ny)) player.y = Math.max(36, Math.min(WORLD.h - 36, ny));
  player.stamina = Math.max(0, Math.min(100,
    player.stamina + (running ? -26 : 17) * dt));
  player.health = Math.min(100, player.health + dt * 0.7);
  if (player.swing > 0) player.swing -= dt;
  if (player.hurt > 0) player.hurt -= dt;
}

function updateNpcs(dt) {
  for (const npc of state.npcs) {
    npc.wanderAngle += (Math.random() - 0.5) * dt * 1.4;
    const homeDist = Math.hypot(npc.x - npc.homeX, npc.y - npc.homeY);
    if (homeDist > 150) {
      npc.wanderAngle = Math.atan2(npc.homeY - npc.y, npc.homeX - npc.x);
    }
    const walking = Math.sin(state.time * 0.24 + npc.phase) > -0.25;
    npc.speedNow = walking ? 42 : 0;
    if (walking) {
      npc.x += Math.cos(npc.wanderAngle) * 42 * dt;
      npc.y += Math.sin(npc.wanderAngle) * 42 * dt;
      npc.facing = Math.cos(npc.wanderAngle) >= 0 ? 1 : -1;
    }
  }
}

function updateMites(dt, night) {
  miteTimer -= dt;
  if (night > 0.45 && miteTimer <= 0 && state.mites.length < 4) {
    miteTimer = 9;
    const a = Math.random() * Math.PI * 2;
    state.mites.push({
      x: state.player.x + Math.cos(a) * 520,
      y: state.player.y + Math.sin(a) * 420,
      health: 2, phase: Math.random() * 9,
    });
  }
  for (const mite of state.mites) {
    const dist = Math.hypot(state.player.x - mite.x, state.player.y - mite.y);
    const speed = dist > 70 ? 118 : 30;
    mite.x += (state.player.x - mite.x) / Math.max(1, dist) * speed * dt;
    mite.y += (state.player.y - mite.y) / Math.max(1, dist) * speed * dt;
    if (dist < 52 && state.player.hurt <= 0 && !state.riding) {
      state.player.health -= 12;
      state.player.hurt = 1.1;
      ambience.thud();
      burst(state.player.x, state.player.y - 20, '#c2543a', 10);
      if (state.player.health <= 0) {
        state.player.health = 70;
        state.player.x = 520; state.player.y = 2140;
        state.mites = [];
        say('Keeper Sari', 'Found you by your lantern light. Rest, then walk on.', 5);
        refreshRoute();
      }
    }
  }
  if (night < 0.2) state.mites = [];
}

function updateDiscoveries() {
  const player = state.player;
  const district = districtAt(player.x, player.y);
  state.districtName = district ? district.name : 'The Lantern Road';
  if (district && district.id !== state.lastDistrict) {
    state.lastDistrict = district.id;
    showBanner(district.name, district.blurb);
  }
  const landmark = landmarkNear(player.x, player.y, 240);
  if (landmark && !state.quest.landmarksFound.has(landmark.id)) {
    state.quest.landmarksFound.add(landmark.id);
    state.quest.coins += 15;
    showBanner(landmark.name, landmark.lore);
    ambience.pickup();
  }
  LANTERN_SHARDS.forEach(([x, y], i) => {
    if (!state.quest.shardsFound.has(i)
        && Math.hypot(player.x - x, player.y - y) < 52) {
      state.quest.shardsFound.add(i);
      state.quest.coins += 6;
      ambience.pickup();
      burst(x, y - 24, '#ffd678', 16);
      say('Lantern shard', `${state.quest.shardsFound.size} of 24 shards gathered.`, 3);
    }
  });
  // Gathering quests complete by reaching each marked spot.
  const quest = currentQuest(state.quest);
  if (quest && quest.gather) {
    const spots = quest.gather === 'shard' ? SHARD_SPOTS : FLAME_SPOTS;
    const spot = spots[state.quest.gathered];
    if (spot && Math.hypot(player.x - spot[0], player.y - spot[1]) < 78) {
      state.quest.gathered += 1;
      ambience.pickup();
      burst(spot[0], spot[1] - 30, quest.gather === 'flame' ? '#ffb84d' : '#bfe8ec', 22);
      if (state.quest.gathered >= quest.need) {
        const events = [];
        advanceQuest(state.quest, events);
        handleQuestEvents(events);
      } else {
        say(quest.title, `${state.quest.gathered} of ${quest.need}. The ribbon shows the next.`, 3.5);
        refreshRoute();
      }
    }
  }
}

function updatePrompt() {
  const player = state.player;
  const quest = currentQuest(state.quest);
  if (state.riding) {
    state.prompt = `Riding the ${state.riding.name} · E to step down`;
    return;
  }
  const npc = state.npcs.find(n => Math.hypot(n.x - player.x, n.y - player.y) < 110);
  if (npc) { state.prompt = `E — talk with ${npc.name}`; return; }
  if (quest && quest.id === 'ring-home'
      && Math.hypot(player.x - 300, player.y - 2320) < 170) {
    state.prompt = 'E — ring the great bell';
    return;
  }
  const vehicle = nearestVehicle(state.vehicles, player.x, player.y);
  state.prompt = vehicle ? `E — ride the ${vehicle.name}` : null;
}

function update(dt) {
  state.time += dt;
  advanceClock(state.clock, dt);
  if (!state.mapOpen && !state.ledgerOpen) {
    updatePlayer(dt);
    updateNpcs(dt);
    updateMites(dt, nightAmount(state.clock.hour));
    updateDiscoveries();
  }
  updatePrompt();
  routeTimer -= dt;
  if (routeTimer <= 0) { routeTimer = 0.8; refreshRoute(); }
  if (state.dialogue) {
    state.dialogue.left -= dt;
    if (state.dialogue.left <= 0) state.dialogue = null;
  }
  if (state.banner) state.banner.left -= dt;
  for (const particle of state.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += (particle.kind === 'spark' ? 160 : -30) * dt;
  }
  state.particles = state.particles.filter(p => p.life > 0);
  // Camera: eased follow with a look toward the objective, wider on wheels.
  const targetZoom = state.riding ? 0.8 : 1;
  state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, dt * 2.4);
  let lookX = state.player.x, lookY = state.player.y;
  if (state.objective) {
    const dx = state.objective.x - state.player.x;
    const dy = state.objective.y - state.player.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    lookX += dx / dist * 90;
    lookY += dy / dist * 70;
  }
  state.camera.x += (lookX - state.camera.x) * Math.min(1, dt * 3.2);
  state.camera.y += (lookY - state.camera.y) * Math.min(1, dt * 3.2);
  ambience.update({
    nearWater: isWater(state.player.x, state.player.y)
      || Math.abs(state.player.x - 1800) < 260,
    inMarket: state.districtName === 'Copper Market',
    night: nightAmount(state.clock.hour),
    rain: state.clock.rain,
  });
}

function drawGatherSpots(night) {
  const quest = currentQuest(state.quest);
  if (quest && quest.gather === 'shard') {
    SHARD_SPOTS.forEach(([x, y], i) => {
      if (i < state.quest.gathered) return;
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = 'rgba(160,220,228,0.35)';
      ctx.beginPath(); ctx.arc(0, -16, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bfe8ec';
      ctx.beginPath();
      ctx.moveTo(0, -52); ctx.lineTo(15, -14); ctx.lineTo(0, 2); ctx.lineTo(-15, -14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(6, -16); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
  }
  // Shrine stone lanterns: lit once their flame quest step is done.
  FLAME_SPOTS.forEach(([x, y], i) => {
    const lit = state.quest.stage > 3
      || (state.quest.stage === 3 && i < state.quest.gathered);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(40,30,18,0.28)';
    ctx.beginPath(); ctx.ellipse(4, 8, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a7a5c'; ctx.fillRect(-9, -58, 18, 62);
    ctx.fillStyle = '#6a5a44'; ctx.fillRect(-20, -86, 40, 30);
    if (lit) {
      const glow = ctx.createRadialGradient(0, -71, 3, 0, -71, 88);
      glow.addColorStop(0, 'rgba(255,190,90,0.65)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, -71, 88, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffd678' : '#4a4038';
    ctx.fillRect(-12, -80, 24, 18);
    ctx.fillStyle = '#5a4d78';
    ctx.beginPath(); ctx.moveTo(-26, -86); ctx.lineTo(0, -108); ctx.lineTo(26, -86); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  // Optional lantern shards twinkle off the roads.
  LANTERN_SHARDS.forEach(([x, y], i) => {
    if (state.quest.shardsFound.has(i)) return;
    const bob = Math.sin(state.time * 2.6 + i) * 5;
    ctx.save(); ctx.translate(x, y + bob);
    ctx.fillStyle = 'rgba(255,200,90,0.30)';
    ctx.beginPath(); ctx.arc(0, -18, 26, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffb84d'; ctx.fillRect(-10, -28, 20, 20);
    ctx.fillStyle = '#fff0c8'; ctx.fillRect(-5, -23, 10, 10);
    ctx.restore();
  });
  void night;
}

function drawWorld() {
  const night = nightAmount(state.clock.hour);
  const zoom = state.camera.zoom;
  const camX = state.camera.x, camY = state.camera.y;
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);
  const left = camX - view.w / 2 / zoom - 80;
  const top = camY - view.h / 2 / zoom - 80;
  const right = camX + view.w / 2 / zoom + 80;
  const bottom = camY + view.h / 2 / zoom + 80;
  const visible = (x, y, pad = 160) => x > left - pad && x < right + pad && y > top - pad && y < bottom + pad;

  ctx.drawImage(ground, 0, 0);
  if (state.route && !state.mapOpen) drawRouteRibbon(ctx, state.route, state.time, 7);
  drawGatherSpots(night);
  if (state.objective) {
    const quest = currentQuest(state.quest);
    drawObjectiveBeacon(ctx, state.objective.x, state.objective.y, state.time,
      quest ? quest.title : '');
  }

  // Everything standing, depth-sorted with the traveller among them.
  const standing = [];
  for (const house of houses) if (visible(house.x, house.y)) standing.push({ y: house.y + house.h / 2, draw: () => drawHouse(ctx, house, night) });
  for (const tree of trees) if (visible(tree.x, tree.y)) standing.push({ y: tree.y, draw: () => drawTree(ctx, tree, state.time) });
  for (const prop of props) if (visible(prop.x, prop.y)) standing.push({ y: prop.y, draw: () => drawProp(ctx, prop, state.time, night) });
  for (const lm of LANDMARKS) if (visible(lm.x, lm.y, 420)) standing.push({ y: lm.y + 16, draw: () => drawLandmark(ctx, lm, state.time, night) });
  for (const vehicle of state.vehicles) {
    if (visible(vehicle.x, vehicle.y)) standing.push({ y: vehicle.y + 14, draw: () => drawVehicle(ctx, vehicle, state.time, night) });
  }
  for (const npc of state.npcs) {
    if (!visible(npc.x, npc.y)) continue;
    standing.push({
      y: npc.y + 14,
      draw: () => {
        drawPerson(ctx, npc, state.time, night);
        drawNamePlate(ctx, npc.x, npc.y - 96, npc.name, npc.cloak);
        const quest = currentQuest(state.quest);
        if (quest && quest.npc === npc.id) {
          ctx.save();
          ctx.fillStyle = '#ffb84d';
          ctx.font = '700 30px "Avenir Next",sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('!', npc.x, npc.y - 112 + Math.sin(state.time * 3) * 4);
          ctx.restore();
        }
      },
    });
  }
  for (const mite of state.mites) {
    standing.push({ y: mite.y + 14, draw: () => drawShadeMite(ctx, mite, state.time) });
  }
  standing.push({
    y: state.player.y + 16,
    draw: () => {
      if (!state.riding) drawPerson(ctx, state.player, state.time, night);
      else drawPerson(ctx, { ...state.player, y: state.player.y - 26, speedNow: 0 }, state.time, night);
      if (state.player.swing > 0) {
        ctx.save();
        ctx.translate(state.player.x, state.player.y - 24);
        ctx.rotate(state.player.angle);
        const sweep = (0.32 - state.player.swing) / 0.32;
        ctx.strokeStyle = 'rgba(255,214,120,0.85)';
        ctx.lineWidth = 13; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, 86, -1.1 + sweep * 1.6, -0.25 + sweep * 1.6);
        ctx.stroke();
        ctx.restore();
      }
      if (state.player.hurt > 0.6) {
        ctx.fillStyle = 'rgba(194,84,58,0.35)';
        ctx.beginPath(); ctx.arc(state.player.x, state.player.y - 24, 44, 0, Math.PI * 2); ctx.fill();
      }
    },
  });
  standing.sort((a, b) => a.y - b.y);
  for (const item of standing) item.draw();

  // Particles: sparks, cart dust, boat wake.
  for (const particle of state.particles) {
    const alpha = Math.max(0, particle.life / particle.max);
    ctx.fillStyle = particle.kind === 'spark'
      ? particle.color
      : particle.kind === 'wake'
        ? `rgba(230,245,248,${alpha * 0.7})`
        : `rgba(216,189,146,${alpha * 0.55})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.kind === 'spark' ? 4 : 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const { night: nightNow } = paintSky(ctx, view.w, view.h, state.clock, state.time);
  paintStars(ctx, view.w, nightNow, state.time);
  if (isOnRoad(state.player.x, state.player.y) && state.riding) {
    // A quiet hint that roads are faster, drawn as part of the prompt.
  }
}

function drawHud() {
  drawQuestTracker(ctx, view, state);
  drawCompass(ctx, view, state);
  drawClockChip(ctx, view, state);
  drawVitals(ctx, view, state);
  drawMinimap(ctx, view, state);
  if (state.banner && state.banner.left > 0) drawBanner(ctx, view, state.banner);
  drawPrompt(ctx, view, state.prompt);
  drawDialogue(ctx, view, state.dialogue);
  if (state.mapOpen) drawWorldMap(ctx, view, state);
  if (state.ledgerOpen) drawLedger(ctx, view, state);
}

// Screenshot scenes: deterministic staged moments of the real game,
// reached with ?shot=1..4 so the maker can photograph the vale.
function stageShot(which) {
  document.getElementById('title-card').style.display = 'none';
  document.getElementById('help-bar').style.display = 'none';
  state.started = true;
  state.time = 14.35;
  const player = state.player;
  if (which === '1') {
    // Cover: on foot in Copper Market, dome ahead, route ribbon east.
    state.quest.stage = 2; state.quest.coins = 55;
    state.quest.shardsFound = new Set([0, 1, 2, 3, 4, 5]);
    state.quest.landmarksFound = new Set(['lighthouse', 'copper-dome']);
    player.x = 990; player.y = 1590; player.angle = -0.55; player.facing = 1;
    player.speedNow = 238; player.stamina = 78;
    state.clock.hour = 9.7;
    state.camera.x = 1060; state.camera.y = 1470;
    state.districtName = 'Copper Market';
    state.banner = null;
    say('Smith Bimo', 'Glass shards at the kiln yard, traveller. Follow the ribbon east, over Cart Bridge.', 99);
  } else if (which === '2') {
    // The parchment map: whole vale, districts, landmarks, route.
    state.quest.stage = 3; state.quest.coins = 100;
    state.quest.shardsFound = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    state.quest.landmarksFound = new Set(['lighthouse', 'copper-dome', 'windmill', 'stone-arch']);
    player.x = 1180; player.y = 1480; player.angle = 0.1;
    state.clock.hour = 11.4;
    state.camera.x = 1180; state.camera.y = 1480;
    state.mapOpen = true;
    state.banner = null;
  } else if (which === '3') {
    // The task being done: lighting the shrine lanterns at dusk.
    state.quest.stage = 3; state.quest.gathered = 1; state.quest.coins = 100;
    state.quest.shardsFound = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    state.quest.landmarksFound = new Set(['lighthouse', 'copper-dome', 'windmill', 'stone-arch', 'sky-shrine']);
    player.x = 2060; player.y = 725; player.angle = -0.4; player.facing = 1;
    player.speedNow = 180; player.stamina = 64;
    state.clock.hour = 17.65;
    state.camera.x = 2140; state.camera.y = 665;
    state.districtName = 'Shrine Steps';
    state.banner = null;
    say('Shrine Tender Ayu', 'One flame lit. Two to go — the stair is remembering its light.', 99);
  } else if (which === '4') {
    // Crossing by vehicle: sail-cart on the causeway at nightfall.
    state.quest.stage = 4; state.quest.coins = 160;
    state.quest.shardsFound = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    state.quest.landmarksFound = new Set(['lighthouse', 'copper-dome', 'windmill', 'stone-arch', 'sky-shrine', 'glass-spire']);
    const cart = state.vehicles[0];
    cart.x = 2540; cart.y = 1925; cart.angle = 0.42; cart.speed = 520; cart.rider = true;
    state.riding = cart;
    player.x = cart.x; player.y = cart.y - 6; player.angle = 0.42; player.facing = 1;
    player.speedNow = 520; player.stamina = 88;
    state.clock.hour = 18.05;
    state.camera.x = 2620; state.camera.y = 1975; state.camera.zoom = 0.8;
    state.districtName = 'The Causeway';
    state.banner = null;
    say('The Salt Run', 'Salt sacks aboard, sail full — crossing the causeway to Gita in the Saltfields.', 99);
    for (let i = 0; i < 26; i++) {
      state.particles.push({
        x: cart.x - 40 - i * 9, y: cart.y + 16 + (i % 5) * 4,
        vx: -30, vy: -12, life: 0.8, max: 0.8, kind: 'dust',
      });
    }
  }
  refreshRoute();
  updatePrompt();
}

if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  ctx.clearRect(0, 0, view.w, view.h);
  drawWorld();
  drawHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
