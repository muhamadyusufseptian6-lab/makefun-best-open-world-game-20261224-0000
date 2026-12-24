// Seeded island dressing: buildings, trees, storm shards, wandering islanders.
import { WORLD, ROADS, LANDMARKS, RIVER, NPCS } from './config.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
  return dist(px, py, x1 + dx * t, y1 + dy * t);
}
export const onRoad = (x, y, pad = 0) =>
  ROADS.some(([x1, y1, x2, y2, w]) => distToSegment(x, y, x1, y1, x2, y2) < w / 2 + pad);
export const onLowRoad = (x, y) =>
  ROADS.some(([x1, y1, x2, y2, w, low]) => low && distToSegment(x, y, x1, y1, x2, y2) < w / 2 + 6);
export function riverDist(x, y) {
  let best = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++)
    best = Math.min(best, distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
  return best;
}
export const insideIsland = (x, y, shrink = 0) => {
  const dx = (x - WORLD.cx) / (WORLD.rx - shrink), dy = (y - WORLD.cy) / (WORLD.ry - shrink);
  return dx * dx + dy * dy < 1;
};

const ROOFS = ['#e4572e', '#ef6f6c', '#f2b134', '#2e86ab', '#7b6fd6', '#4fb3bf', '#c96f2e', '#8a5a44'];
const WALLS = ['#fff3d6', '#ffe3c2', '#f7e8c9', '#e8f0e2', '#fde2d9', '#e2ecf7'];

export function buildWorld(seed = 7) {
  const rng = makeRng(seed);
  const buildings = [], trees = [], shards = [], flowers = [];
  const clusters = [[1230, 780, 300, 46], [640, 840, 190, 16], [1900, 700, 240, 18], [980, 1040, 150, 10], [1620, 1120, 150, 10]];
  for (const [cx, cy, rad, n] of clusters) {
    let placed = 0, guard = 0;
    while (placed < n && guard++ < n * 40) {
      const x = cx + (rng() - 0.5) * 2 * rad, y = cy + (rng() - 0.5) * 2 * rad * 0.72;
      const w = 44 + rng() * 42, h = 36 + rng() * 34;
      if (!insideIsland(x, y, 70) || onRoad(x, y, 34) || riverDist(x, y) < 95) continue;
      if (LANDMARKS.some((l) => dist(x, y, l.x, l.y) < 105)) continue;
      if (buildings.some((b) => Math.abs(b.x - x) < (b.w + w) / 2 + 14 && Math.abs(b.y - y) < (b.h + h) / 2 + 14)) continue;
      buildings.push({ x, y, w, h, tall: 14 + rng() * 30, roof: ROOFS[(rng() * ROOFS.length) | 0], wall: WALLS[(rng() * WALLS.length) | 0], seed: rng() });
      placed++;
    }
  }
  let guard = 0;
  while (trees.length < 170 && guard++ < 6000) {
    const x = 140 + rng() * (WORLD.w - 280), y = 120 + rng() * (WORLD.h - 240);
    if (!insideIsland(x, y, 55) || onRoad(x, y, 16) || riverDist(x, y) < 70) continue;
    if (LANDMARKS.some((l) => dist(x, y, l.x, l.y) < 72)) continue;
    trees.push({ x, y, r: 15 + rng() * 17, hue: rng(), pine: rng() < 0.34 });
  }
  guard = 0;
  while (flowers.length < 260 && guard++ < 6000) {
    const x = 140 + rng() * (WORLD.w - 280), y = 120 + rng() * (WORLD.h - 240);
    if (!insideIsland(x, y, 45) || onRoad(x, y, 4) || riverDist(x, y) < 55) continue;
    flowers.push({ x, y, c: ROOFS[(rng() * ROOFS.length) | 0], r: 2.5 + rng() * 3 });
  }
  // 24 storm shards: ringed around landmarks and tucked off the roads.
  for (let i = 0; i < 24; i++) {
    const l = LANDMARKS[i % LANDMARKS.length];
    const a = rng() * Math.PI * 2, d = 120 + rng() * 190;
    let x = l.x + Math.cos(a) * d, y = l.y + Math.sin(a) * d * 0.8;
    if (!insideIsland(x, y, 70) || riverDist(x, y) < 70) { x = l.x + 130; y = l.y + 90; }
    shards.push({ x, y, taken: false, phase: rng() * 6.28 });
  }
  const npcs = NPCS.map(([name, line], i) => {
    const l = LANDMARKS[i % LANDMARKS.length];
    return {
      name, line, x: l.x + 70 + rng() * 90, y: l.y + 60 + rng() * 70,
      tx: 0, ty: 0, wait: rng() * 3, speed: 34 + rng() * 26,
      color: ROOFS[i % ROOFS.length], phase: rng() * 6.28, home: l,
    };
  });
  for (const n of npcs) { n.tx = n.x; n.ty = n.y; }
  return { buildings, trees, shards, flowers, npcs };
}

export function collideBuildings(state, p, radius) {
  for (const b of state.world.buildings) {
    const dx = p.x - b.x, dy = p.y - b.y;
    const ox = b.w / 2 + radius - Math.abs(dx), oy = b.h / 2 + radius - Math.abs(dy);
    if (ox > 0 && oy > 0) {
      if (ox < oy) p.x += dx >= 0 ? ox : -ox; else p.y += dy >= 0 ? oy : -oy;
    }
  }
  for (const l of LANDMARKS) {
    const d = dist(p.x, p.y, l.x, l.y);
    if (d < 44 + radius && d > 0.01) { p.x = l.x + (p.x - l.x) / d * (44 + radius); p.y = l.y + (p.y - l.y) / d * (44 + radius); }
  }
}
