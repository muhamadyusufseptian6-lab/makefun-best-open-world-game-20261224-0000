// BELLWEATHER — an open-world courier game where bells change the weather
// and the weather changes the route. Static files, no network, keyboard+mouse.
import { LANDMARKS, landmarkById, WEATHERS } from './config.js';
import { buildWorld, collideBuildings, dist, onLowRoad, riverDist, insideIsland } from './world.js';
import { findRoute, routeLength } from './path.js';
import { setWeather, ringBell, tickWeather, cartTopSpeed, groundGrip } from './weather.js';
import { startRun, missionTarget, tickMission } from './missions.js';
import { drawWorld, cameraFor } from './render.js';
import { drawHud, drawBigMap, drawMenu, drawWon } from './hud.js';
import { attachInput, moveVector, sprinting } from './input.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

function freshState() {
  const post = landmarkById('post');
  return {
    mode: 'menu', time: 0, dayT: 0.18, shake: 0,
    world: buildWorld(seed),
    player: { x: post.x + 40, y: post.y + 70, vx: 0, vy: 0, angle: 0, walkPhase: 0 },
    cart: { x: post.x + 130, y: post.y + 66, angle: 0.1, speed: 0 },
    driving: false, drifting: false, stamina: 1,
    keys: new Set(), mouse: { x: 640, y: 360 },
    weatherIndex: 0, weather: WEATHERS[0], weatherTimer: 80,
    mission: null, runsDone: 0, coins: 25, shardsFound: 0, bellsRung: 0,
    talked: new Set(), dialog: null, dialogT: 0, prompt: '',
    message: '', messageT: 0, banner: '', bannerT: 0,
    waypoint: null, route: null, routeMeters: 0, routeDirty: true, routeTimer: 0,
    target: null, particles: [], mapOpen: false, paused: false,
    burst(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, sp = 40 + Math.random() * 130;
        this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 3 + Math.random() * 4, color, life: 0.9 });
      }
    },
  };
}
let state = freshState();

function nearestBell() {
  return LANDMARKS.filter((l) => l.bell)
    .map((l) => ({ l, d: dist(state.player.x, state.player.y, l.x + 62, l.y + 18) }))
    .sort((a, b) => a.d - b.d)[0];
}
function nearestNpc() {
  return state.world.npcs
    .map((n) => ({ n, d: dist(state.player.x, state.player.y, n.x, n.y) }))
    .sort((a, b) => a.d - b.d)[0];
}

function interact() {
  if (state.mode === 'menu') return startGame();
  if (state.mode === 'won') { state.mode = 'play'; return; }
  const bell = nearestBell();
  if (bell && bell.d < 105) { ringBell(state, bell.l.name); sfx.bell(); return; }
  const npc = nearestNpc();
  if (npc && npc.d < 80) {
    state.dialog = npc.n; state.dialogT = 5;
    if (!state.talked.has(npc.n.name)) {
      state.talked.add(npc.n.name);
      state.coins += 5;
      state.message = `${npc.n.name} shares island wisdom. +5 coins (${state.talked.size}/18 met)`;
      state.messageT = 3.5;
    }
    sfx.talk();
    return;
  }
  state.message = 'Nothing to ring or greet here — bells glow gold, islanders wave.';
  state.messageT = 2.6;
}
function toggleCart() {
  if (state.driving) {
    state.driving = false;
    state.player.x = state.cart.x + Math.cos(state.cart.angle + 1.57) * 52;
    state.player.y = state.cart.y + Math.sin(state.cart.angle + 1.57) * 52;
    state.message = 'On foot. The island is smaller than it looks.';
  } else if (dist(state.player.x, state.player.y, state.cart.x, state.cart.y) < 95) {
    state.driving = true;
    state.message = 'Drift-cart! W/S throttle, A/D steer, SHIFT drift.';
  } else {
    state.message = 'The drift-cart is elsewhere — orange dot on the minimap.';
  }
  state.messageT = 3.2; sfx.cart(state.driving);
}
function startGame() {
  state.mode = 'play';
  if (!state.mission && state.runsDone === 0) startRun(state, 0);
  sfx.unlock();
}
function restart() {
  const keepMode = 'play';
  const keys = state.keys, mouse = state.mouse;
  state = freshState();
  state.keys = keys; state.mouse = mouse;
  state.mode = keepMode;
  startRun(state, 0);
  setWeather(state, 0);
  state.bannerT = 0;
}

attachInput(state, canvas, {
  key(k) {
    sfx.unlock();
    if (k === 'enter') { if (state.mode !== 'play') startGame(); else if (state.mapOpen) state.mapOpen = false; }
    else if (k === 'e' || k === ' ') interact();
    else if (k === 'f') toggleCart();
    else if (k === 'm') state.mapOpen = !state.mapOpen;
    else if (k === 'escape') state.mapOpen = false;
    else if (k === 'r') restart();
    else if (k === 'p') state.paused = !state.paused;
  },
  click(mx, my) {
    sfx.unlock();
    if (state.mode === 'menu') return startGame();
    if (state.mapOpen) {
      const wx = (mx - 150) / 980 * 2560, wy = (my - 132) / 500 * 1600;
      if (wx > 0 && wx < 2560 && wy > 0 && wy < 1600) {
        state.waypoint = { x: wx, y: wy, name: 'Route pin' };
        state.routeDirty = true;
        state.message = 'Route pin set from the map. Follow the gold line.';
        state.messageT = 3;
      }
      return;
    }
    const cam = cameraFor(state);
    state.waypoint = { x: mx + cam.x, y: my + cam.y, name: 'Route pin' };
    state.routeDirty = true;
    state.message = 'Route pin dropped — gold line is the island-approved way.';
    state.messageT = 2.8;
  },
});

function blocked(x, y) {
  if (!insideIsland(x, y, 34)) return true;
  const nearBridge = [[1490, 880], [1520, 1140], [1480, 540]].some(([bx, by]) => dist(x, y, bx, by) < 100);
  return riverDist(x, y) < 46 && !nearBridge;
}

function update(dt) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 1.6);
  state.messageT = Math.max(0, state.messageT - dt);
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.dialogT = Math.max(0, state.dialogT - dt);
  if (state.dialogT === 0) state.dialog = null;
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 1.1; }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.mode !== 'play' || state.paused) return;
  state.dayT = Math.min(1, state.dayT + dt / 900);
  tickWeather(state, dt);
  tickMission(state, dt, sfx);

  const p = state.player, mv = moveVector(state);
  const flooded = state.weather.id === 'rain' && onLowRoad(p.x, p.y);
  if (state.driving) {
    const c = state.cart;
    const throttle = (state.keys.has('w') || state.keys.has('arrowup') ? 1 : 0) - (state.keys.has('s') || state.keys.has('arrowdown') ? 0.65 : 0);
    const steer = (state.keys.has('d') || state.keys.has('arrowright') ? 1 : 0) - (state.keys.has('a') || state.keys.has('arrowleft') ? 1 : 0);
    state.drifting = sprinting(state) && Math.abs(c.speed) > 150 && steer !== 0;
    const top = cartTopSpeed(state) * groundGrip(state, flooded);
    c.speed += throttle * 340 * dt;
    c.speed -= c.speed * (throttle ? 0.35 : 1.15) * dt;
    if (state.drifting) { c.speed -= c.speed * 0.55 * dt; if (Math.random() < 0.5) state.burst(c.x, c.y + 12, '#ffffff', 2); }
    c.speed = Math.max(-150, Math.min(top, c.speed));
    c.angle += steer * dt * (state.drifting ? 2.5 : 1.75) * Math.sign(c.speed || 1) * Math.min(1, Math.abs(c.speed) / 160 + 0.15);
    const nx = c.x + Math.cos(c.angle) * c.speed * dt;
    const ny = c.y + Math.sin(c.angle) * c.speed * dt;
    if (!blocked(nx, ny)) { c.x = nx; c.y = ny; } else c.speed *= -0.25;
    collideBuildings(state, c, 30);
    p.x = c.x; p.y = c.y; p.angle = c.angle;
  } else {
    const sprint = sprinting(state) && state.stamina > 0.03;
    const speed = (sprint ? 300 : 196) * groundGrip(state, flooded);
    if (sprint && mv.active) state.stamina = Math.max(0, state.stamina - dt * 0.32);
    else state.stamina = Math.min(1, state.stamina + dt * (state.weather.id === 'sun' ? 0.34 : 0.2));
    if (mv.active) {
      const nx = p.x + mv.x * speed * dt, ny = p.y + mv.y * speed * dt;
      if (!blocked(nx, p.y)) p.x = nx;
      if (!blocked(p.x, ny)) p.y = ny;
      p.angle = Math.atan2(mv.y, mv.x);
      p.walkPhase += dt * (sprint ? 13 : 9.5);
    }
    collideBuildings(state, p, 16);
    if (flooded && mv.active && Math.random() < 0.25) state.burst(p.x, p.y + 12, '#7fd0e0', 2);
  }

  // islanders stroll around their home landmark
  for (const n of state.world.npcs) {
    const d = dist(n.x, n.y, n.tx, n.ty);
    if (d < 8) {
      n.wait -= dt;
      if (n.wait <= 0) {
        n.tx = n.home.x + (Math.random() - 0.5) * 300;
        n.ty = n.home.y + (Math.random() - 0.5) * 220;
        n.wait = 1 + Math.random() * 3;
      }
    } else {
      n.x += (n.tx - n.x) / d * n.speed * dt;
      n.y += (n.ty - n.y) / d * n.speed * dt;
    }
  }
  // storm shards
  for (const s of state.world.shards) {
    if (!s.taken && dist(p.x, p.y, s.x, s.y) < 46) {
      s.taken = true; state.shardsFound++;
      state.coins += 12;
      state.message = `◆ Storm shard ${state.shardsFound}/24! +12 coins. The sky approves.`;
      state.messageT = 3.4; sfx.shard();
      state.burst(s.x, s.y, '#7fe7ff', 16);
    }
  }
  // prompt + route refresh
  const bell = nearestBell(), npc = nearestNpc();
  state.prompt = bell && bell.d < 105 ? `E — ring the ${bell.l.name} bell 🔔`
    : npc && npc.d < 80 ? `E — talk to ${npc.n.name}`
    : !state.driving && dist(p.x, p.y, state.cart.x, state.cart.y) < 95 ? 'F — drive the drift-cart'
    : '';
  state.target = state.waypoint || missionTarget(state);
  state.routeTimer -= dt;
  if (state.routeDirty || state.routeTimer <= 0) {
    if (state.target) {
      state.route = findRoute(state, state.target.x, state.target.y);
      state.routeMeters = routeLength(state.route) / 10;
    } else { state.route = null; state.routeMeters = 0; }
    state.routeDirty = false; state.routeTimer = 0.6;
  }
  if (state.waypoint && dist(p.x, p.y, state.waypoint.x, state.waypoint.y) < 52) {
    state.waypoint = null; state.routeDirty = true;
    state.message = 'Pin reached. The parcel route takes over again.';
    state.messageT = 2.8;
  }
}

// ---- screenshot poses: real game states, posed for the dossier ----
function pose(name) {
  state.mode = 'play';
  state.time = 12.4;
  const takeShards = (n) => state.world.shards.slice(0, n).forEach((s) => { s.taken = true; });
  if (name === 'cover') {
    state.runsDone = 2; state.coins = 186; state.shardsFound = 7; takeShards(7);
    state.bellsRung = 3; state.talked = new Set(['Mara', 'Pip', 'Sella', 'Bram', 'Wren']);
    setWeather(state, 2); state.weatherTimer = 54; state.bannerT = 3.6;
    startRun(state, 2);
    state.mission.phase = 'deliver'; state.mission.carrying = true; state.mission.timeLeft = 74;
    state.driving = true;
    state.cart = { x: 1090, y: 872, angle: -0.18, speed: 402 };
    state.player.x = state.cart.x; state.player.y = state.cart.y;
    state.message = 'Wind at your back — drift the market corner, library by the high road!';
    state.messageT = 5;
  } else if (name === 'rain') {
    state.runsDone = 5; state.coins = 342; state.shardsFound = 11; takeShards(11);
    state.bellsRung = 6; state.talked = new Set(['Mara', 'Pip', 'Sella', 'Bram', 'Wren', 'Ivo', 'Tansy', 'Corin']);
    setWeather(state, 1); state.weatherTimer = 47; state.bannerT = 3.6;
    startRun(state, 6);
    state.mission.phase = 'deliver'; state.mission.carrying = true; state.mission.timeLeft = 88;
    // standing on the flooded low road between Bathhouse and Orchard Gate
    state.player.x = 712; state.player.y = 1136; state.player.walkPhase = 2.2;
    state.cart = { x: 872, y: 1088, angle: 2.85, speed: 0 };
    const fern = state.world.npcs[14];
    fern.x = 772; fern.y = 1178;
    state.dialog = fern; state.dialogT = 9;
    state.prompt = '';
    state.message = 'Low road flooded — gold route climbs high to Orchard Gate.';
    state.messageT = 5;
  } else if (name === 'map') {
    state.runsDone = 4; state.coins = 298; state.shardsFound = 13; takeShards(13);
    state.bellsRung = 5;
    setWeather(state, 1); state.weatherTimer = 61; state.bannerT = 0;
    startRun(state, 4);
    state.mission.phase = 'deliver'; state.mission.carrying = true; state.mission.timeLeft = 92;
    const mill = landmarkById('windmill');
    state.player.x = mill.x + 70; state.player.y = mill.y + 96;
    state.cart = { x: mill.x + 150, y: mill.y + 140, angle: 0.7, speed: 0 };
    const quarry = landmarkById('quarry');
    state.waypoint = { x: quarry.x, y: quarry.y, name: 'Quarry Crane' };
    state.mapOpen = true;
    state.messageT = 0;
  } else if (name === 'fog') {
    state.runsDone = 8; state.coins = 611; state.shardsFound = 17; takeShards(17);
    state.bellsRung = 9; state.dayT = 0.8;
    state.talked = new Set(state.world.npcs.slice(0, 14).map((n) => n.name));
    setWeather(state, 3); state.weatherTimer = 39; state.bannerT = 3.6;
    startRun(state, 8);
    state.mission.phase = 'deliver'; state.mission.carrying = true; state.mission.timeLeft = 101;
    const wheel = landmarkById('sunwheel');
    state.player.x = wheel.x - 150; state.player.y = wheel.y + 96; state.player.walkPhase = 1.1;
    state.cart = { x: wheel.x - 236, y: wheel.y + 140, angle: -0.4, speed: 0 };
    const shard = state.world.shards.find((s) => !s.taken);
    if (shard) { shard.x = wheel.x - 84; shard.y = wheel.y + 58; }
    state.message = 'Final run in the fog — follow the beacon to the Sunwheel.';
    state.messageT = 5;
  } else if (name === 'menu') {
    state.mode = 'menu';
    setWeather(state, 0); state.bannerT = 0;
    const m = landmarkById('market');
    state.player.x = m.x - 120; state.player.y = m.y + 40;
    state.cart = { x: m.x - 30, y: m.y + 96, angle: -0.2, speed: 0 };
  }
  state.target = state.waypoint || missionTarget(state);
  if (state.target) {
    state.route = findRoute(state, state.target.x, state.target.y);
    state.routeMeters = routeLength(state.route) / 10;
  }
  state.routeDirty = false; state.routeTimer = 999;
}
const shot = params.get('shot');
if (shot) pose(shot);

let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  const step = 1 / 60;
  while (acc >= step) { update(step); acc -= step; }
  drawWorld(ctx, state);
  if (state.mode === 'menu') drawMenu(ctx, state);
  else {
    drawHud(ctx, state);
    if (state.mapOpen) drawBigMap(ctx, state);
    if (state.mode === 'won') drawWon(ctx, state);
    if (state.paused) {
      ctx.fillStyle = 'rgba(6,24,38,0.6)'; ctx.fillRect(0, 0, 1280, 720);
      ctx.font = '900 54px system-ui'; ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'center';
      ctx.fillText('PAUSED — P to resume', 640, 370);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__bellweather = { get state() { return state; }, pose, startGame, interact, toggleCart, restart };
