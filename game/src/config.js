// BELLWEATHER island data: 3 districts, 12 named landmarks, 9 parcel runs, 4 weathers.
export const WORLD = { w: 2560, h: 1600, cx: 1280, cy: 800, rx: 1210, ry: 720 };
export const TITLE = 'BELLWEATHER';
export const TAGLINE = 'ring a bell, change the weather, reroute the island';

export const DISTRICTS = [
  { id: 'sunward', name: 'SUNWARD FIELDS', x: 470, y: 620, tint: '#8fce62', deep: '#5da244' },
  { id: 'coral', name: 'CORAL ROWS', x: 1230, y: 760, tint: '#f2c879', deep: '#d99a4e' },
  { id: 'mistral', name: 'MISTRAL HEIGHTS', x: 1980, y: 600, tint: '#7fc7b2', deep: '#4d9785' },
];

// kind drives the little landmark building drawn in render.js
export const LANDMARKS = [
  { id: 'post', name: 'Bellweather Post', short: 'POST', x: 620, y: 820, kind: 'post', bell: true, color: '#e4572e' },
  { id: 'clock', name: 'Clocktower Steps', short: 'CLOCK', x: 1120, y: 520, kind: 'clock', color: '#f2b134' },
  { id: 'windmill', name: 'Windmill Reach', short: 'MILL', x: 420, y: 380, kind: 'windmill', bell: true, color: '#fff3d6' },
  { id: 'observatory', name: 'Observatory Dome', short: 'DOME', x: 2050, y: 360, kind: 'dome', bell: true, color: '#7b6fd6' },
  { id: 'market', name: 'Coral Market', short: 'MARKET', x: 1280, y: 860, kind: 'market', color: '#ef6f6c' },
  { id: 'bath', name: 'Bathhouse Steam', short: 'BATHS', x: 980, y: 1080, kind: 'bath', color: '#4fb3bf' },
  { id: 'orchard', name: 'Orchard Gate', short: 'ORCHARD', x: 560, y: 1180, kind: 'orchard', color: '#e4572e' },
  { id: 'quarry', name: 'Quarry Crane', short: 'QUARRY', x: 2180, y: 980, kind: 'crane', color: '#c96f2e' },
  { id: 'station', name: 'Tide Station', short: 'STATION', x: 1620, y: 1180, kind: 'station', color: '#2e86ab' },
  { id: 'library', name: 'Library of Routes', short: 'LIBRARY', x: 1420, y: 560, kind: 'library', color: '#8a5a44' },
  { id: 'sunwheel', name: 'The Sunwheel', short: 'WHEEL', x: 1840, y: 760, kind: 'wheel', color: '#f2b134' },
  { id: 'glasshouse', name: 'Glasshouse Rows', short: 'GLASS', x: 860, y: 300, kind: 'glass', color: '#9be15d' },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Road segments [x1,y1,x2,y2,width,lowRoad]. The low road floods in rain.
export const ROADS = [
  [300, 820, 620, 820, 54, 0], [620, 820, 980, 860, 54, 0], [980, 860, 1280, 860, 58, 0],
  [1280, 860, 1620, 900, 54, 0], [1620, 900, 1840, 820, 54, 0], [1840, 820, 2180, 980, 50, 0],
  [420, 380, 620, 820, 46, 0], [620, 820, 560, 1180, 46, 0], [560, 1180, 980, 1080, 46, 1],
  [980, 1080, 1280, 860, 46, 0], [980, 1080, 1620, 1180, 48, 1], [1620, 1180, 2180, 980, 48, 0],
  [1120, 520, 1280, 860, 48, 0], [1120, 520, 860, 300, 42, 0], [860, 300, 420, 380, 42, 0],
  [1120, 520, 1420, 560, 46, 0], [1420, 560, 1840, 760, 46, 0], [1840, 760, 2050, 360, 44, 0],
  [2050, 360, 1420, 560, 40, 0], [1280, 860, 1420, 560, 40, 0], [620, 820, 1120, 520, 40, 0],
  [1620, 900, 1620, 1180, 44, 0], [300, 820, 420, 380, 40, 0], [2180, 980, 2050, 360, 38, 0],
  [560, 1180, 300, 820, 38, 1], [1840, 820, 1840, 760, 44, 0],
];
// River polyline; bridges are where roads cross it.
export const RIVER = [[1500, 90], [1460, 420], [1540, 700], [1500, 980], [1580, 1300], [1540, 1540]];
export const BRIDGES = [[1490, 880], [1520, 1140], [1480, 540]];

export const WEATHERS = [
  { id: 'sun', name: 'SUN', icon: '☀', color: '#f2b134', note: 'shards sparkle · stamina returns fast' },
  { id: 'rain', name: 'RAIN', icon: '☂', color: '#4fb3bf', note: 'the low road floods · route reroutes high' },
  { id: 'wind', name: 'WIND', icon: '≋', color: '#9be15d', note: 'drift-cart +35% top speed · mill races' },
  { id: 'fog', name: 'FOG', icon: '≊', color: '#b8c7d9', note: 'landmark beacons light · follow the route' },
];

// 9 chained parcel runs: pick up at `from`, deliver to `to` before the timer.
export const MISSIONS = [
  { from: 'post', to: 'market', parcel: 'a crate of clock springs', secs: 95, coins: 40 },
  { from: 'market', to: 'bath', parcel: 'hot towels, still steaming', secs: 90, coins: 45 },
  { from: 'bath', to: 'library', parcel: 'a map that redraws itself', secs: 105, coins: 55 },
  { from: 'library', to: 'observatory', parcel: 'lens cloths for the big eye', secs: 120, coins: 70 },
  { from: 'observatory', to: 'quarry', parcel: 'star charts, handle flat', secs: 115, coins: 70 },
  { from: 'quarry', to: 'station', parcel: 'one very smug granite egg', secs: 95, coins: 60 },
  { from: 'station', to: 'orchard', parcel: 'tide tables for the bees', secs: 125, coins: 80 },
  { from: 'orchard', to: 'windmill', parcel: 'plums, counted twice', secs: 110, coins: 75 },
  { from: 'windmill', to: 'sunwheel', parcel: 'the last bell-rope of summer', secs: 130, coins: 120 },
];

export const NPCS = [
  ['Mara', 'Ring a bell when the road looks wrong. The sky listens.'],
  ['Old Fen', 'Rain takes the low road first. Always has.'],
  ['Pip', 'Wind days are cart days. Drift the market corner!'],
  ['Sella', 'Fog? Follow the beacons, courier. They never lie.'],
  ['Bram', 'Twenty-four storm shards fell last spring. Still out there.'],
  ['Ivo', 'The Sunwheel turns for whoever finishes nine runs.'],
  ['Tansy', 'My plums reach the mill or nobody eats pie.'],
  ['Corin', 'Bells buy you time. Ten seconds a ring, fair trade.'],
  ['Wren', 'Click the map in your head — no, click the ground. Route draws itself.'],
  ['Hob', 'Quarry crane lifts anything except my mood.'],
  ['Liss', 'Library maps redraw when the weather turns. Watch yours.'],
  ['Gannet', 'Station clock is tide, not time. Do not argue with it.'],
  ['Odile', 'Bathhouse steam means the towels are winning.'],
  ['Rook', 'Observatory saw a storm shard by the dome. Just saying.'],
  ['Fern', 'Orchard gate sticks. Shoulder it like you mean it.'],
  ['Moss', 'Glasshouse rows hum when fog comes in. Pretty, that.'],
  ['Juno', 'Clocktower steps: best view, worst knees.'],
  ['Ash', 'Post office motto: weather is just a route with opinions.'],
];

export const SYSTEMS = [
  ['1', 'WEATHER BELLS', 'ring to reroute'],
  ['2', 'PARCEL RUNS', '9 chained deliveries'],
  ['3', 'DRIFT-CART', 'foot or wheels'],
  ['4', 'ROUTE MAP', 'click sets the line'],
  ['5', 'NPC HINTS', '18 islanders'],
  ['6', 'STORM SHARDS', '24 to find'],
];
