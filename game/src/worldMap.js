// worldMap.js — the vale itself: districts, the road graph, river, lake and
// every placed thing a traveller can bump into. One seeded layout, so the
// minimap, the big map and the ground always agree with each other.

export const WORLD = { w: 3600, h: 2600 };

// Deterministic random: the same vale on every load and in every screenshot.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const DISTRICTS = [
  { id: 'bellharbor', name: 'Bellharbor', x: 520, y: 2080, r: 330, tint: '#c98d54',
    blurb: 'Fishing docks under the lighthouse bell.' },
  { id: 'copper-market', name: 'Copper Market', x: 1180, y: 1480, r: 360, tint: '#b0622a',
    blurb: 'Stalls, smiths and the great copper dome.' },
  { id: 'glassworks', name: 'The Glassworks', x: 2380, y: 1800, r: 320, tint: '#5f97a3',
    blurb: 'Kilns that pour the vale its lantern glass.' },
  { id: 'pinewatch', name: 'Pinewatch', x: 720, y: 620, r: 360, tint: '#4a6b3a',
    blurb: 'Woodcutters, resin smoke and tall pines.' },
  { id: 'shrine-steps', name: 'Shrine Steps', x: 2120, y: 620, r: 330, tint: '#8a6fae',
    blurb: 'Stone stairs climbing to the sky shrine.' },
  { id: 'saltfields', name: 'Saltfields', x: 3080, y: 2140, r: 340, tint: '#d8cfae',
    blurb: 'White pans glittering beside the causeway.' },
];

// The river runs north to south and splits the vale; two bridges cross it.
export const RIVER = [
  [1760, -60], [1680, 340], [1820, 760], [1700, 1180],
  [1860, 1560], [1740, 1980], [1880, 2380], [1800, 2680],
];
export const LAKE = { x: 2820, y: 1080, rx: 430, ry: 300 };
export const BRIDGES = [
  { x: 1785, y: 760, name: 'Arch Bridge' },
  { x: 1790, y: 1560, name: 'Cart Bridge' },
];

// Road graph nodes: district hearts, junctions and both bridge decks.
// routeRibbon.js runs Dijkstra over this graph to draw the traveller's route.
export const ROAD_NODES = {
  bellharbor: [520, 2080], harborGate: [860, 1900], southFork: [1080, 1760],
  market: [1180, 1480], marketNorth: [1120, 1120], pinewatch: [720, 620],
  windmillHill: [1240, 430], archWest: [1560, 760], archBridge: [1785, 760],
  archEast: [2020, 760], shrine: [2120, 620], shrineFoot: [2160, 980],
  lakeDock: [2460, 1180], glassworks: [2380, 1800], cartWest: [1520, 1560],
  cartBridge: [1790, 1560], cartEast: [2060, 1600], causeway: [2620, 1980],
  saltfields: [3080, 2140], lighthouse: [300, 2320], pineSouth: [820, 1040],
};
export const ROAD_EDGES = [
  ['bellharbor', 'harborGate'], ['harborGate', 'southFork'], ['southFork', 'market'],
  ['market', 'marketNorth'], ['marketNorth', 'pineSouth'], ['pineSouth', 'pinewatch'],
  ['pinewatch', 'windmillHill'], ['windmillHill', 'archWest'], ['archWest', 'archBridge'],
  ['archBridge', 'archEast'], ['archEast', 'shrine'], ['shrine', 'shrineFoot'],
  ['shrineFoot', 'lakeDock'], ['lakeDock', 'glassworks'], ['glassworks', 'causeway'],
  ['causeway', 'saltfields'], ['market', 'cartWest'], ['cartWest', 'cartBridge'],
  ['cartBridge', 'cartEast'], ['cartEast', 'glassworks'], ['bellharbor', 'lighthouse'],
  ['marketNorth', 'archWest'], ['shrineFoot', 'cartEast'],
];

export function districtAt(x, y) {
  let best = null;
  for (const d of DISTRICTS) {
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < d.r && (!best || dist < best.dist)) best = { ...d, dist };
  }
  return best;
}

export function distanceToRiver(x, y) {
  let best = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)));
  }
  return best;
}

export function isWater(x, y) {
  const onBridge = BRIDGES.some(b => Math.abs(x - b.x) < 120 && Math.abs(y - b.y) < 46);
  if (onBridge) return false;
  if (distanceToRiver(x, y) < 62) return true;
  const lx = (x - LAKE.x) / LAKE.rx, ly = (y - LAKE.y) / LAKE.ry;
  return lx * lx + ly * ly < 1;
}

export function isOnRoad(x, y, radius = 44) {
  for (const [a, b] of ROAD_EDGES) {
    const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    if (Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < radius) return true;
  }
  return false;
}

// Buildings: houses ring each district heart with district roof colours.
export function buildHouses() {
  const rnd = seededRandom(7411);
  const roofs = {
    bellharbor: ['#9c4a2f', '#b0622a', '#7d5a3a'], 'copper-market': ['#a85a28', '#8c4a24', '#c07a38'],
    glassworks: ['#4d7d8c', '#5f97a3', '#3d6a78'], pinewatch: ['#5a4630', '#6b543a', '#4a3a28'],
    'shrine-steps': ['#6a5a8c', '#7d6aa3', '#5a4d78'], saltfields: ['#c9b992', '#b8a888', '#d8cfae'],
  };
  const houses = [];
  for (const d of DISTRICTS) {
    const count = d.id === 'copper-market' ? 26 : 17;
    for (let i = 0; i < count; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = 90 + rnd() * (d.r - 130);
      const x = d.x + Math.cos(ang) * rad, y = d.y + Math.sin(ang) * rad * 0.82;
      if (isWater(x, y) || isOnRoad(x, y)) continue;
      houses.push({
        x, y, w: 54 + rnd() * 44, h: 44 + rnd() * 34,
        roof: roofs[d.id][Math.floor(rnd() * 3)],
        wall: ['#e8d9b8', '#dfc9a0', '#f0e2c4', '#d8bd92'][Math.floor(rnd() * 4)],
        chimney: rnd() > 0.45, district: d.id,
      });
    }
  }
  return houses;
}

// Trees: pine forest in the north-west, round trees scattered elsewhere.
export function buildTrees() {
  const rnd = seededRandom(90210);
  const trees = [];
  for (let i = 0; i < 900; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    const pineBias = x < 1500 && y < 1150 ? 0.92 : 0.18;
    const inDistrict = DISTRICTS.some(d => Math.hypot(x - d.x, y - d.y) < d.r * 0.72);
    if (isWater(x, y) || isOnRoad(x, y, 96) || inDistrict) continue;
    if (rnd() > (x < 1500 && y < 1150 ? 0.95 : 0.34)) continue;
    trees.push({ x, y, s: 0.75 + rnd() * 0.8, pine: rnd() < pineBias, hue: rnd() });
  }
  return trees;
}

export function buildFieldPatches() {
  const rnd = seededRandom(5150);
  const patches = [];
  const tones = ['#7d9b4e', '#93a854', '#c2a95c', '#6b8c46', '#a8b060'];
  for (let i = 0; i < 130; i++) {
    patches.push({
      x: rnd() * WORLD.w, y: rnd() * WORLD.h,
      rx: 130 + rnd() * 320, ry: 80 + rnd() * 200,
      tone: tones[Math.floor(rnd() * tones.length)], rot: rnd() * Math.PI,
    });
  }
  return patches;
}

// Market stalls, crates, barrels, lamps: the small furniture of the districts.
export function buildProps() {
  const rnd = seededRandom(31337);
  const props = [];
  for (const d of DISTRICTS) {
    for (let i = 0; i < 16; i++) {
      const ang = rnd() * Math.PI * 2, rad = 60 + rnd() * (d.r - 90);
      const x = d.x + Math.cos(ang) * rad, y = d.y + Math.sin(ang) * rad * 0.8;
      if (isWater(x, y)) continue;
      const kind = d.id === 'copper-market' && i < 8 ? 'stall'
        : ['crate', 'barrel', 'lamp', 'cart', 'hay'][Math.floor(rnd() * 5)];
      props.push({ x, y, kind, tone: rnd() });
    }
  }
  // Road lamps along every road, so night routes glow.
  for (const [a, b] of ROAD_EDGES) {
    const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
    const len = Math.hypot(bx - ax, by - ay);
    for (let t = 90; t < len; t += 190) {
      props.push({ x: ax + (bx - ax) * t / len + 34, y: ay + (by - ay) * t / len + 20, kind: 'lamp', tone: 0.5 });
    }
  }
  return props;
}
