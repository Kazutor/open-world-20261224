// Emberwick Vale Courier III — world data: one open valley, 8 named
// landmarks, a road graph for the gold quest route, and a 12-quest courier
// chain that runs through a full day-night cycle with passing rain, 10
// villagers you can stop and talk to, Biscuit the dog at your heels, and
// 12 lost parcels scattered along the roads for him to sniff out.
// Everything is original and drawn in code.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3200;
export const WORLD_H = 2400;

export const TITLE = 'EMBERWICK VALE COURIER';
export const TAGLINE = '1 open valley · 8 landmarks · 12 quests · dog companion · 12 lost parcels';

// Road graph nodes. The gold route line is a shortest path over these.
export const NODES = {
  market:    { x: 1600, y: 1330 },
  westFork:  { x: 980,  y: 1300 },
  millRoad:  { x: 620,  y: 1040 },
  farmRoad:  { x: 760,  y: 1760 },
  southFork: { x: 1600, y: 1920 },
  northFork: { x: 1600, y: 660 },
  pineRoad:  { x: 1240, y: 560 },
  bridgeW:   { x: 1960, y: 960 },
  bridgeE:   { x: 2200, y: 960 },
  eastFork:  { x: 2380, y: 1330 },
  fallsRoad: { x: 2540, y: 900 },
  beaconRoad:{ x: 2480, y: 1820 },
};

export const ROADS = [
  ['market', 'westFork'], ['westFork', 'millRoad'], ['westFork', 'farmRoad'],
  ['farmRoad', 'southFork'], ['southFork', 'market'], ['market', 'northFork'],
  ['northFork', 'pineRoad'], ['northFork', 'bridgeW'], ['bridgeW', 'bridgeE'],
  ['bridgeE', 'fallsRoad'], ['bridgeE', 'eastFork'], ['eastFork', 'market'],
  ['eastFork', 'beaconRoad'], ['beaconRoad', 'southFork'], ['fallsRoad', 'eastFork'],
];

// The river the Stonebridge crosses; it blocks walking and driving elsewhere.
export const RIVER = [
  { x: 2190, y: -80 }, { x: 2080, y: 420 }, { x: 2060, y: 960 },
  { x: 2140, y: 1450 }, { x: 2330, y: 1950 }, { x: 2500, y: 2480 },
];
export const BRIDGE = { x: 1950, y: 905, w: 290, h: 110 };

export const LANDMARKS = [
  { id: 'market',   name: 'Emberwick Market', x: 1600, y: 1230, icon: 'stall',  color: '#e4572e' },
  { id: 'clock',    name: 'Clocktower Square', x: 1765, y: 1120, icon: 'tower', color: '#7c4dbd' },
  { id: 'mill',     name: 'Willow Mill',       x: 520,  y: 880,  icon: 'mill',   color: '#2e86ab' },
  { id: 'bridge',   name: 'Stonebridge',       x: 2095, y: 860,  icon: 'bridge', color: '#8d6e63' },
  { id: 'pine',     name: 'Pinewatch Tower',   x: 1100, y: 470,  icon: 'pine',   color: '#1b7a43' },
  { id: 'farm',     name: 'Sunflower Farm',    x: 700,  y: 1880, icon: 'farm',   color: '#f2b705' },
  { id: 'falls',    name: 'Crystal Falls',     x: 2680, y: 680,  icon: 'falls',  color: '#29b6f6' },
  { id: 'beacon',   name: 'Beacon Hill',       x: 2620, y: 1900, icon: 'beacon', color: '#ff7043' },
];

// Twelve courier quests that criss-cross the whole valley from morning to
// night: walk the town, drive the long roads, ring the pine bell, round up
// stray sheep with Biscuit, cross the Stonebridge in the rain, light the
// beacon, fetch the festival pies, come home for the festival.
// carryAfter = what is on your back once this quest completes.
export const QUESTS = [
  { verb: 'Pick up 3 parcels', place: 'Emberwick Market', x: 1600, y: 1330, carryAfter: '3 parcels',
    say: 'Parcels loaded! The miller is waiting west.' },
  { verb: 'Deliver the parcels', place: 'Willow Mill', x: 560, y: 990, carryAfter: 'flour sacks',
    say: 'Flour sacks traded. Pinewatch wants its share!' },
  { verb: 'Deliver flour, ring the bell', place: 'Pinewatch Tower', x: 1100, y: 600, carryAfter: null,
    say: 'Bell rung! The farm has lantern oil ready.' },
  { verb: 'Collect lantern oil', place: 'Sunflower Farm', x: 760, y: 1800, carryAfter: 'lantern oil',
    say: 'Oil secured. Biscuit smells stray sheep nearby!' },
  { verb: 'Round up the stray sheep', place: "Shepherd's Meadow", x: 1150, y: 1660, carryAfter: 'lantern oil',
    say: 'Sheep penned — good dog, Biscuit! Now the beacon.' },
  { verb: 'Light the great lantern', place: 'Beacon Hill', x: 2620, y: 1980, carryAfter: null,
    say: 'The beacon blazes! One crystal for the festival.' },
  { verb: 'Collect a festival crystal', place: 'Crystal Falls', x: 2620, y: 820, carryAfter: 'festival crystal',
    say: 'Crystal in hand. The bridge keeper needs a word!' },
  { verb: 'Warn the bridge keeper', place: 'Stonebridge', x: 2095, y: 1010, carryAfter: 'festival crystal',
    say: 'Keeper warned. River pearls glint on the east bank!' },
  { verb: 'Collect river pearls', place: 'Stonebridge East Bank', x: 2300, y: 1040, carryAfter: 'crystal + pearls',
    say: 'Pearls pocketed. Sunflowers for the festival table!' },
  { verb: 'Gather festival sunflowers', place: 'Sunflower Farm', x: 845, y: 1830, carryAfter: 'crystal + sunflowers',
    say: 'Flowers picked. The market pies are out of the oven!' },
  { verb: 'Fetch the festival pies', place: 'Emberwick Market', x: 1600, y: 1330, carryAfter: 'pies + crystal',
    say: 'Pies aboard, still warm. Home to the Clocktower!' },
  { verb: 'Return for the festival', place: 'Clocktower Square', x: 1765, y: 1210, carryAfter: null,
    say: 'The whole vale is celebrating under the stars!' },
];

// Biscuit, the courier's dog. He trots at your heels on foot, rides the
// cart bed when you drive, and dashes toward any lost parcel he can smell.
export const DOG_NAME = 'Biscuit';
export const DOG_SNIFF_RADIUS = 460;

// Twelve parcels that fell off carts along the vale's roads. Walk or drive
// over one to recover it (+30 score, +10 coins); the HUD counts them, the
// minimap marks the ones still lost, and Biscuit points his nose at the
// nearest one whenever you come within sniffing range.
export const LOST_PARCELS = [
  { x: 1240, y: 1245 },  // west road out of town
  { x: 760,  y: 1150 },  // mill road bend
  { x: 1010, y: 1585 },  // shepherd's meadow edge
  { x: 1620, y: 980 },   // north road
  { x: 1330, y: 610 },   // below Pinewatch
  { x: 2050, y: 860 },   // Stonebridge deck
  { x: 2460, y: 1010 },  // falls road
  { x: 2620, y: 1520 },  // beacon road
  { x: 1980, y: 1870 },  // south-east road
  { x: 1600, y: 2070 },  // south fork
  { x: 980,  y: 2060 },  // wheat field track
  { x: 2820, y: 1180 },  // far east lane
];

export const NPC_NAMES = ['Mabel', 'Tomas', 'Pip', 'Sana', 'Old Bram', 'Wren', 'Ivo', 'Lulu', 'Fen', 'Ada'];

// Every villager has something to say — walk up and press T (or tap them).
// Lines double as gentle hints about the vale and the quest chain.
export const NPC_LINES = {
  Mabel: 'Morning, courier! Parcels first, gossip second. That is the rule.',
  Tomas: 'Rain later, mark my words. The cart handles wet roads fine.',
  Pip: 'I counted 340 trees in the vale. Twice. Race you to the mill?',
  Sana: 'The gold line on your map always knows the road. Trust it.',
  'Old Bram': 'Stonebridge is the only dry crossing. River takes the rest.',
  Wren: 'Ring the Pinewatch bell loud — I want to hear it from here!',
  Ivo: 'Beacon oil, festival crystal, sunflowers... a proper courier day.',
  Lulu: 'When night falls the lamps come on. Prettiest vale in the world.',
  Fen: 'Sheep graze west of town. They judge everyone. Even you.',
  Ada: 'Talk to everyone, dear. A courier who chats never gets lost.',
};
export const NPC_COLORS = ['#e4572e', '#2e86ab', '#f2b705', '#7c4dbd', '#1b7a43',
                           '#d6336c', '#0ca678', '#e8590c', '#1971c2', '#a61e4d'];

// Houses: [x, y, w, h, roofColor] clusters around the market, farm and beacon.
export const HOUSES = [
  [1360, 1120, 120, 92, '#c0392b'], [1500, 1090, 110, 88, '#2471a3'],
  [1880, 1180, 118, 90, '#b9770e'], [1885, 1330, 108, 86, '#6c3483'],
  [1370, 1400, 112, 88, '#117a65'], [1850, 1480, 120, 92, '#c0392b'],
  [1450, 1520, 104, 84, '#2471a3'], [1720, 1525, 108, 86, '#b9770e'],
  [420, 1080, 104, 84, '#2471a3'], [640, 1120, 98, 80, '#c0392b'],
  [480, 1980, 110, 88, '#b9770e'], [920, 1960, 102, 82, '#117a65'],
  [2400, 2020, 106, 84, '#6c3483'], [2820, 2040, 112, 88, '#c0392b'],
  [1240, 760, 100, 80, '#117a65'], [2500, 1120, 104, 84, '#2471a3'],
];

export const FIELDS = [
  { x: 240, y: 1500, w: 520, h: 300, color: '#e9c46a', crop: 'wheat' },
  { x: 820, y: 1520, w: 460, h: 280, color: '#a7c957', crop: 'rows' },
  { x: 300, y: 300, w: 520, h: 300, color: '#8ecae6', crop: 'flax' },
  { x: 2260, y: 240, w: 560, h: 280, color: '#f4a261', crop: 'pumpkin' },
  { x: 900, y: 2020, w: 560, h: 260, color: '#e9c46a', crop: 'wheat' },
];

// Deterministic RNG so the valley (and every screenshot) is identical per load.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

export function distToSegment(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2));
  return dist(px, py, a.x + dx * t, a.y + dy * t);
}
