// Route line: A* over a coarse grid. Roads are cheap, flooded low road is dear,
// river and rooftops are walls. Ringing a bell re-prices the island.
import { WORLD, BRIDGES } from './config.js';
import { onRoad, onLowRoad, riverDist, insideIsland, dist } from './world.js';

const CELL = 40, GW = Math.ceil(WORLD.w / CELL), GH = Math.ceil(WORLD.h / CELL);

function cellCost(state, gx, gy) {
  const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
  if (!insideIsland(x, y, 26)) return Infinity;
  const nearBridge = BRIDGES.some(([bx, by]) => dist(x, y, bx, by) < 95);
  if (riverDist(x, y) < 52 && !nearBridge) return Infinity;
  for (const b of state.world.buildings)
    if (Math.abs(b.x - x) < b.w / 2 + 12 && Math.abs(b.y - y) < b.h / 2 + 12) return Infinity;
  let cost = 3.2;
  if (onRoad(x, y, 8)) cost = 1;
  if (state.weather.id === 'rain' && onLowRoad(x, y)) cost = 14; // flooded: route climbs high
  if (state.weather.id === 'wind' && onRoad(x, y, 8)) cost = 0.8;
  return cost;
}

export function findRoute(state, tx, ty) {
  const sx = Math.max(0, Math.min(GW - 1, (state.player.x / CELL) | 0));
  const sy = Math.max(0, Math.min(GH - 1, (state.player.y / CELL) | 0));
  const gx = Math.max(0, Math.min(GW - 1, (tx / CELL) | 0));
  const gy = Math.max(0, Math.min(GH - 1, (ty / CELL) | 0));
  const key = (x, y) => y * GW + x;
  const open = [{ x: sx, y: sy, g: 0, f: 0 }];
  const came = new Map(), gScore = new Map([[key(sx, sy), 0]]);
  const seen = new Set();
  let guard = 0;
  while (open.length && guard++ < 9000) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    const ck = key(cur.x, cur.y);
    if (seen.has(ck)) continue;
    seen.add(ck);
    if (cur.x === gx && cur.y === gy) {
      const pts = [];
      let k = ck, node = cur;
      while (node) { pts.push({ x: node.x * CELL + CELL / 2, y: node.y * CELL + CELL / 2 }); node = came.get(k); k = node ? key(node.x, node.y) : -1; }
      pts.reverse();
      pts.push({ x: tx, y: ty });
      return pts;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const c = cellCost(state, nx, ny);
      if (!isFinite(c)) continue;
      const g = cur.g + c * (dx && dy ? 1.41 : 1);
      const nk = key(nx, ny);
      if (g < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, g);
        came.set(nk, cur);
        open.push({ x: nx, y: ny, g, f: g + Math.hypot(gx - nx, gy - ny) });
      }
    }
  }
  return [{ x: state.player.x, y: state.player.y }, { x: tx, y: ty }];
}

export function routeLength(pts) {
  let n = 0;
  for (let i = 1; i < pts.length; i++) n += dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
  return n;
}
