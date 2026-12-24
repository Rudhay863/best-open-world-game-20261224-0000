// questLedger.js — the Lantern Road quest chain and the people who give it.
// Six tasks carry the player across the whole vale: talk, carry, gather,
// light, drive, and ring the bell home. Side discoveries live beside them.

export const NPCS = [
  { id: 'sari', name: 'Keeper Sari', x: 560, y: 2020, cloak: '#b0622a', home: 'bellharbor',
    line: 'The vale lanterns are going dark, traveller. Help me relight the road?' },
  { id: 'bimo', name: 'Smith Bimo', x: 1120, y: 1520, cloak: '#7d3a28', home: 'copper-market',
    line: 'Copper sings when you hammer it right. Hear that? Almost in tune.' },
  { id: 'laras', name: 'Glassblower Laras', x: 2320, y: 1860, cloak: '#3d7a8c', home: 'glassworks',
    line: 'Mind the kiln yard — fresh lantern glass cools in the racks.' },
  { id: 'wira', name: 'Woodcutter Wira', x: 760, y: 660, cloak: '#4a6b3a', home: 'pinewatch',
    line: 'Pines lean toward the shrine. Old trees know the way uphill.' },
  { id: 'ayu', name: 'Shrine Tender Ayu', x: 2060, y: 700, cloak: '#6a5a8c', home: 'shrine-steps',
    line: 'Three stone lanterns, three small flames. The stair remembers kindness.' },
  { id: 'gita', name: 'Salt Farmer Gita', x: 3020, y: 2080, cloak: '#a8894e', home: 'saltfields',
    line: 'Salt, sun and patience. The causeway cart brings our sacks to market.' },
  { id: 'rani', name: 'Fisher Rani', x: 430, y: 2180, cloak: '#4d7d8c', home: 'bellharbor',
    line: 'Row out at dawn and the lake gives you mirror fish. Almost.' },
  { id: 'darma', name: 'Miller Darma', x: 1180, y: 500, cloak: '#8c6a44', home: 'pinewatch',
    line: 'Wind from the west today. The sails will earn their keep.' },
];

// Each quest: where the marker sits, what the tracker says, how it ends.
export const QUESTS = [
  { id: 'first-lantern', title: 'The First Lantern',
    task: 'Speak with Keeper Sari in Bellharbor',
    x: 560, y: 2020, npc: 'sari', reward: 20,
    done: 'Sari presses a brass lantern into your hands. "Now the road," she says.' },
  { id: 'bell-oil', title: 'Bell-Oil for the Market',
    task: 'Carry the bell-oil flask to Smith Bimo at Copper Market',
    x: 1120, y: 1520, npc: 'bimo', reward: 35,
    done: 'Bimo oils the dome bell. Its first note rolls over the stalls.' },
  { id: 'glass-shards', title: 'Glass for New Flames',
    task: 'Gather 3 lantern-glass shards in the Glassworks kiln yard',
    x: 2380, y: 1860, gather: 'shard', need: 3, reward: 45,
    done: 'Three clear shards, warm from the kiln. The shrine can shine again.' },
  { id: 'shrine-flames', title: 'Three Flames on the Stair',
    task: 'Light the 3 stone lanterns at the Sky Shrine',
    x: 2120, y: 620, gather: 'flame', need: 3, reward: 60,
    done: 'The stair glows step by step. Ayu bows to the evening.' },
  { id: 'salt-run', title: 'The Salt Run',
    task: 'Drive the sail-cart across the causeway to Gita in the Saltfields',
    x: 3020, y: 2080, npc: 'gita', vehicle: true, reward: 80,
    done: 'Salt sacks delivered. Gita pays in coin and dried plums.' },
  { id: 'ring-home', title: 'Ring the Fleet Home',
    task: 'Return to the Bell Lighthouse and ring the great bell',
    x: 300, y: 2320, reward: 120,
    done: 'The bell rolls over the harbour. Every lantern in the vale answers.' },
];

export const SHARD_SPOTS = [
  [2280, 1780], [2460, 1920], [2340, 1980], [2520, 1740],
];
export const FLAME_SPOTS = [
  [2030, 700], [2120, 640], [2210, 700],
];

// Lantern shards: 24 optional collectibles scattered off the roads,
// rewarding anyone who leaves the ribbon and looks around.
export const LANTERN_SHARDS = [
  [340, 1900], [900, 2200], [640, 1420], [980, 820], [420, 420], [1420, 300],
  [1560, 1080], [1980, 420], [2380, 380], [2920, 560], [3260, 900], [2620, 1420],
  [2960, 1640], [3300, 2380], [2760, 2360], [2140, 2260], [1500, 2240], [1040, 2380],
  [260, 1180], [560, 980], [1320, 1860], [2220, 1180], [2820, 1080], [1880, 900],
];

export function createQuestState() {
  return {
    stage: 0, gathered: 0, coins: 0, finished: false,
    shardsFound: new Set(), landmarksFound: new Set(),
    log: ['You arrive in Bellharbor with an empty lantern and a long road ahead.'],
  };
}

export function currentQuest(state) {
  return state.finished ? null : QUESTS[state.stage];
}

export function questObjectivePoint(state) {
  const quest = currentQuest(state);
  if (!quest) return null;
  if (quest.gather === 'shard') {
    const spot = SHARD_SPOTS[state.gathered] || SHARD_SPOTS[0];
    return { x: spot[0], y: spot[1] };
  }
  if (quest.gather === 'flame') {
    const spot = FLAME_SPOTS[state.gathered] || FLAME_SPOTS[0];
    return { x: spot[0], y: spot[1] };
  }
  return { x: quest.x, y: quest.y };
}

export function advanceQuest(state, events) {
  const quest = currentQuest(state);
  if (!quest) return;
  state.coins += quest.reward;
  state.log.push(quest.done);
  events.push({ kind: 'quest-done', title: quest.title, reward: quest.reward, text: quest.done });
  state.stage += 1;
  state.gathered = 0;
  if (state.stage >= QUESTS.length) {
    state.finished = true;
    events.push({ kind: 'vale-lit', text: 'The Lantern Road is lit from harbour to saltfields.' });
  } else {
    const next = QUESTS[state.stage];
    events.push({ kind: 'quest-new', title: next.title, text: next.task });
  }
}
