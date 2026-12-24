// World rendering: sea, island, districts, roads, river, 2.5D buildings,
// named landmarks, islanders, courier and drift-cart. Camera follows the player.
import { WORLD, DISTRICTS, LANDMARKS, ROADS, RIVER, BRIDGES } from './config.js';
import { dist } from './world.js';

export const VIEW = { w: 1280, h: 720 };
export function cameraFor(state) {
  const p = state.player;
  const x = Math.max(0, Math.min(WORLD.w - VIEW.w, p.x - VIEW.w / 2));
  const y = Math.max(0, Math.min(WORLD.h - VIEW.h, p.y - VIEW.h / 2));
  const sh = state.shake > 0 ? (Math.random() - 0.5) * 8 * state.shake : 0;
  return { x: x + sh, y: y + sh * 0.6 };
}
const inView = (cam, x, y, m = 160) => x > cam.x - m && x < cam.x + VIEW.w + m && y > cam.y - m && y < cam.y + VIEW.h + m;

function islandPath(ctx) {
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const wob = 1 + 0.035 * Math.sin(a * 5 + 1.3) + 0.025 * Math.cos(a * 8);
    const x = WORLD.cx + Math.cos(a) * WORLD.rx * wob;
    const y = WORLD.cy + Math.sin(a) * WORLD.ry * wob;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}

export function drawWorld(ctx, state) {
  const cam = cameraFor(state);
  const t = state.time;
  ctx.save();
  // sea
  const sea = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sea.addColorStop(0, '#1b6f8e'); sea.addColorStop(1, '#0e4d6e');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.translate(-cam.x, -cam.y);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const wx = cam.x + ((i * 173 + t * 22) % (VIEW.w + 160)) - 80;
    const wy = cam.y + ((i * 97) % VIEW.h);
    ctx.beginPath(); ctx.arc(wx, wy, 22 + (i % 4) * 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  // island + beach + grass
  islandPath(ctx); ctx.fillStyle = '#f4dc9a'; ctx.fill();
  ctx.save(); ctx.translate(0, -14); islandPath(ctx); ctx.fillStyle = '#79bd57'; ctx.fill(); ctx.restore();
  for (const d of DISTRICTS) {
    const g = ctx.createRadialGradient(d.x, d.y, 60, d.x, d.y, 640);
    g.addColorStop(0, d.tint + 'cc'); g.addColorStop(1, d.tint + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(d.x, d.y, 660, 470, 0, 0, 7); ctx.fill();
  }
  // fields / plaza texture
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 40; i++) {
    const fx = 260 + (i * 389) % 2050, fy = 220 + (i * 271) % 1160;
    if (inView(cam, fx, fy, 220)) { ctx.beginPath(); ctx.ellipse(fx, fy, 90 + (i % 5) * 26, 34 + (i % 3) * 14, i, 0, 7); ctx.fill(); }
  }
  for (const f of state.world.flowers) {
    if (!inView(cam, f.x, f.y, 20)) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
  }
  drawRiver(ctx, state, cam);
  drawRoads(ctx, state);
  // district names painted on the land
  ctx.textAlign = 'center';
  for (const d of DISTRICTS) {
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(20,50,30,0.20)';
    ctx.fillText(d.name, d.x, d.y - 300);
  }
  // depth-sorted things
  const things = [];
  for (const b of state.world.buildings) if (inView(cam, b.x, b.y)) things.push({ y: b.y + b.h / 2, fn: () => drawBuilding(ctx, b, state) });
  for (const tr of state.world.trees) if (inView(cam, tr.x, tr.y)) things.push({ y: tr.y + 8, fn: () => drawTree(ctx, tr, state) });
  for (const l of LANDMARKS) if (inView(cam, l.x, l.y, 260)) things.push({ y: l.y + 46, fn: () => drawLandmark(ctx, l, state) });
  for (const n of state.world.npcs) if (inView(cam, n.x, n.y)) {
    const near = dist(n.x, n.y, state.player.x, state.player.y) < 310;
    things.push({ y: n.y + 10, fn: () => drawPerson(ctx, n.x, n.y, n.color, t * 6 + n.phase, near ? n.name : '', false) });
  }
  things.push({ y: state.cart.y + 14, fn: () => drawCart(ctx, state) });
  if (!state.driving) things.push({ y: state.player.y + 12, fn: () => drawCourier(ctx, state) });
  things.sort((a, b) => a.y - b.y).forEach((o) => o.fn());
  drawRoute(ctx, state);
  drawShards(ctx, state, cam);
  drawTargetPin(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  drawWeatherOverlay(ctx, state);
}

function drawRiver(ctx, state, cam) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, c] of [[104, '#3d9db8'], [84, '#57b8cf'], [52, '#7fd0e0']]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
    RIVER.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([16, 26]);
  ctx.lineDashOffset = -state.time * 46;
  ctx.beginPath(); RIVER.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.setLineDash([]);
  for (const [bx, by] of BRIDGES) {
    if (!inView(cam, bx, by, 200)) continue;
    ctx.save(); ctx.translate(bx, by);
    ctx.fillStyle = '#a9743f'; ctx.fillRect(-86, -30, 172, 60);
    ctx.fillStyle = '#c98d52';
    for (let i = -4; i <= 4; i++) ctx.fillRect(i * 19 - 7, -30, 14, 60);
    ctx.fillStyle = '#7c5228'; ctx.fillRect(-86, -36, 172, 8); ctx.fillRect(-86, 28, 172, 8);
    ctx.restore();
  }
}

function drawRoads(ctx, state) {
  ctx.lineCap = 'round';
  for (const pass of [0, 1, 2]) {
    for (const [x1, y1, x2, y2, w, low] of ROADS) {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      if (pass === 0) { ctx.strokeStyle = '#b98a52'; ctx.lineWidth = w + 10; }
      if (pass === 1) { ctx.strokeStyle = low ? '#e8c98f' : '#f0d7a4'; ctx.lineWidth = w; }
      if (pass === 2) {
        ctx.strokeStyle = 'rgba(122,84,40,0.55)'; ctx.lineWidth = 4;
        ctx.setLineDash([22, 20]);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  if (state.weather.id === 'rain') {
    // flooded low road: blue glass over the tarmac, route must climb high
    for (const [x1, y1, x2, y2, w, low] of ROADS) {
      if (!low) continue;
      ctx.strokeStyle = 'rgba(63,150,200,0.72)'; ctx.lineWidth = w - 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3; ctx.setLineDash([10, 30]);
      ctx.lineDashOffset = -state.time * 60;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    }
  }
}

function drawRoute(ctx, state) {
  if (!state.route || state.route.length < 2) return;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(11,34,51,0.9)'; ctx.lineWidth = 13;
  ctx.beginPath(); state.route.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 7.5; ctx.setLineDash([20, 15]);
  ctx.lineDashOffset = -state.time * 70;
  ctx.beginPath(); state.route.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  ctx.setLineDash([]);
}

function drawBuilding(ctx, b, state) {
  const { x, y, w, h, tall } = b;
  ctx.fillStyle = 'rgba(30,60,30,0.28)';
  ctx.beginPath(); ctx.ellipse(x + 10, y + h / 2 + 8, w * 0.62, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = b.wall; ctx.fillRect(x - w / 2, y - h / 2 - tall, w, h + tall);
  ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(x + w / 2 - 10, y - h / 2 - tall, 10, h + tall);
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 7, y - h / 2 - tall); ctx.lineTo(x, y - h / 2 - tall - 22); ctx.lineTo(x + w / 2 + 7, y - h / 2 - tall);
  ctx.lineTo(x + w / 2 - 4, y - h / 2 - tall + 13); ctx.lineTo(x - w / 2 + 4, y - h / 2 - tall + 13);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = state.weather.id === 'fog' || state.dayT > 0.72 ? '#ffe9a3' : '#bfe3ef';
  const cols = Math.max(1, (w / 24) | 0);
  for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++)
    ctx.fillRect(x - w / 2 + 9 + i * 24, y - h / 2 - tall + 18 + j * 26, 12, 15);
  ctx.fillStyle = '#6b4632'; ctx.fillRect(x - 8, y + h / 2 - 24, 16, 24);
  // chimney, striped awning and a hedge: town detail so roofs are not clones
  ctx.fillStyle = '#9c6644'; ctx.fillRect(x + w / 4, y - h / 2 - tall - 18, 11, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(x + w / 4 + 5, y - h / 2 - tall - 24 - Math.sin(state.time * 2 + b.seed * 9) * 2, 5.5, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#fff8e6' : b.roof;
    ctx.beginPath();
    ctx.moveTo(x - 26 + i * 11, y + h / 2 - 26); ctx.lineTo(x - 20 + i * 11, y + h / 2 - 38); ctx.lineTo(x - 15 + i * 11, y + h / 2 - 26);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#3f9e4d';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - w / 2 + 8 + i * (w / 3.4), y + h / 2 + 7, 8, 0, 7); ctx.fill(); }
}

function drawTree(ctx, tr, state) {
  const sway = state.weather.id === 'wind' ? Math.sin(state.time * 3 + tr.x) * 4 : Math.sin(state.time + tr.x) * 1.2;
  ctx.fillStyle = 'rgba(30,60,30,0.25)';
  ctx.beginPath(); ctx.ellipse(tr.x + 6, tr.y + 8, tr.r, tr.r * 0.36, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7c5228'; ctx.fillRect(tr.x - 3, tr.y - 6, 6, 16);
  if (tr.pine) {
    ctx.fillStyle = '#2e7d4f';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(tr.x - tr.r + i * 5 + sway * i * 0.4, tr.y - 4 - i * 17);
      ctx.lineTo(tr.x + sway * (i + 1) * 0.5, tr.y - 34 - i * 17);
      ctx.lineTo(tr.x + tr.r - i * 5 + sway * i * 0.4, tr.y - 4 - i * 17);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const greens = ['#3f9e4d', '#57b84e', '#2e8b57', '#7ac74f'];
    ctx.fillStyle = greens[(tr.hue * 4) | 0];
    ctx.beginPath(); ctx.arc(tr.x + sway, tr.y - tr.r, tr.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath(); ctx.arc(tr.x - tr.r * 0.35 + sway, tr.y - tr.r * 1.35, tr.r * 0.45, 0, 7); ctx.fill();
    if (tr.hue > 0.8) { ctx.fillStyle = '#e4572e'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(tr.x + Math.cos(i * 2.4) * tr.r * 0.6, tr.y - tr.r + Math.sin(i * 2.4) * tr.r * 0.55, 3.4, 0, 7); ctx.fill(); } }
  }
}

function label(ctx, x, y, text, color = '#0b2233') {
  ctx.font = '800 17px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(255,248,230,0.94)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 15, w, 30, 15); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawLandmark(ctx, l, state) {
  const t = state.time;
  ctx.fillStyle = 'rgba(30,60,30,0.30)';
  ctx.beginPath(); ctx.ellipse(l.x + 8, l.y + 48, 66, 16, 0, 0, 7); ctx.fill();
  // plaza
  ctx.fillStyle = '#e9d3a2'; ctx.beginPath(); ctx.ellipse(l.x, l.y + 30, 74, 30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(122,84,40,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); ctx.translate(l.x, l.y);
  const wall = '#fff3d6';
  if (l.kind === 'clock' || l.kind === 'post') {
    ctx.fillStyle = wall; ctx.fillRect(-30, -118, 60, 150);
    ctx.fillStyle = l.color;
    ctx.beginPath(); ctx.moveTo(-42, -118); ctx.lineTo(0, -168); ctx.lineTo(42, -118); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.arc(0, -88, 24, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0b2233'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -88);
    ctx.lineTo(Math.cos(t * 0.2 - 1.57) * 15, -88 + Math.sin(t * 0.2 - 1.57) * 15);
    ctx.moveTo(0, -88); ctx.lineTo(Math.cos(t * 1.4 - 1.57) * 20, -88 + Math.sin(t * 1.4 - 1.57) * 20); ctx.stroke();
    ctx.fillStyle = '#6b4632'; ctx.fillRect(-11, -6, 22, 38);
    if (l.kind === 'post') { ctx.fillStyle = '#e4572e'; ctx.fillRect(-52, -52, 104, 24); ctx.fillStyle = '#fff'; ctx.font = '900 17px system-ui'; ctx.textAlign = 'center'; ctx.fillText('POST ✉', 0, -35); }
  } else if (l.kind === 'windmill') {
    ctx.fillStyle = wall; ctx.beginPath(); ctx.moveTo(-30, 34); ctx.lineTo(-17, -96); ctx.lineTo(17, -96); ctx.lineTo(30, 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c96f2e'; ctx.beginPath(); ctx.moveTo(-24, -96); ctx.lineTo(0, -128); ctx.lineTo(24, -96); ctx.closePath(); ctx.fill();
    const speed = state.weather.id === 'wind' ? 2.6 : 0.7;
    ctx.save(); ctx.translate(0, -88); ctx.rotate(t * speed);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fff8e6'; ctx.fillRect(-6, -86, 20, 80);
      ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 3; ctx.strokeRect(-6, -86, 20, 80);
    }
    ctx.restore();
    ctx.fillStyle = '#6b4632'; ctx.beginPath(); ctx.arc(0, -88, 9, 0, 7); ctx.fill();
  } else if (l.kind === 'dome') {
    ctx.fillStyle = wall; ctx.fillRect(-46, -40, 92, 74);
    ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(0, -40, 50, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff8e6'; ctx.fillRect(-7, -96, 14, 30);
    ctx.save(); ctx.translate(18, -78); ctx.rotate(-0.6);
    ctx.fillStyle = '#f2b134'; ctx.fillRect(0, -8, 64, 16);
    ctx.fillStyle = '#0b2233'; ctx.fillRect(56, -10, 12, 20); ctx.restore();
    ctx.fillStyle = '#6b4632'; ctx.fillRect(-11, -2, 22, 36);
  } else if (l.kind === 'market') {
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#8a5a44'; ctx.fillRect(i * 58 - 26, -16, 52, 46);
      ctx.fillStyle = ['#ef6f6c', '#f2b134', '#4fb3bf'][i + 1];
      for (let s = 0; s < 5; s++) { ctx.beginPath(); ctx.moveTo(i * 58 - 34 + s * 14, -16); ctx.lineTo(i * 58 - 27 + s * 14, -48); ctx.lineTo(i * 58 - 20 + s * 14, -16); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#e4572e';
      for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.arc(i * 58 - 16 + f * 11, 2, 5, 0, 7); ctx.fill(); }
    }
  } else if (l.kind === 'wheel') {
    ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-42, 36); ctx.lineTo(0, -44); ctx.lineTo(42, 36); ctx.stroke();
    ctx.save(); ctx.translate(0, -58); ctx.rotate(t * 0.22);
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, 7); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 74, Math.sin(a) * 74); ctx.stroke();
      ctx.fillStyle = ['#f2b134', '#4fb3bf', '#ef6f6c', '#9be15d'][i % 4];
      ctx.beginPath(); ctx.roundRect(Math.cos(a) * 74 - 13, Math.sin(a) * 74 - 4, 26, 20, 6); ctx.fill();
    }
    ctx.restore();
  } else if (l.kind === 'crane') {
    ctx.fillStyle = '#b9a48c'; ctx.beginPath(); ctx.moveTo(-70, 36); ctx.lineTo(-30, -34); ctx.lineTo(36, -34); ctx.lineTo(74, 36); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c96f2e'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-8, 30); ctx.lineTo(-8, -118); ctx.lineTo(86, -118); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#0b2233';
    const sway = Math.sin(t * 0.9) * 12;
    ctx.beginPath(); ctx.moveTo(72, -118); ctx.lineTo(72 + sway, -52); ctx.stroke();
    ctx.fillStyle = '#8a8f98'; ctx.fillRect(56 + sway, -52, 32, 26);
  } else if (l.kind === 'glass') {
    ctx.fillStyle = 'rgba(155,225,93,0.55)';
    ctx.beginPath(); ctx.moveTo(-62, 34); ctx.lineTo(-62, -34); ctx.quadraticCurveTo(0, -96, 62, -34); ctx.lineTo(62, 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4d9785'; ctx.lineWidth = 4; ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 26, 34); ctx.quadraticCurveTo(i * 18, -60, i * 10, -72); ctx.stroke(); }
    ctx.fillStyle = '#3f9e4d';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-42 + i * 17, 16, 11, 0, 7); ctx.fill(); }
  } else {
    // bath / orchard / station / library: signed hall with a coloured roof
    ctx.fillStyle = wall; ctx.fillRect(-54, -52, 108, 86);
    ctx.fillStyle = l.color;
    ctx.beginPath(); ctx.moveTo(-66, -52); ctx.lineTo(0, -96); ctx.lineTo(66, -52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bfe3ef';
    for (let i = -1; i <= 1; i++) ctx.fillRect(i * 32 - 10, -34, 20, 26);
    ctx.fillStyle = '#6b4632'; ctx.fillRect(-11, -4, 22, 38);
    if (l.kind === 'bath') {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-26 + i * 26, -104 - Math.sin(t * 2 + i) * 6, 13, 0, 7); ctx.fill(); }
    }
    if (l.kind === 'station') {
      ctx.fillStyle = '#0b2233'; ctx.fillRect(-58, 18, 116, 16);
      ctx.fillStyle = '#f2b134'; for (let i = 0; i < 6; i++) ctx.fillRect(-50 + i * 19, 21, 12, 10);
    }
    if (l.kind === 'orchard') {
      for (const dx of [-78, 78]) {
        ctx.fillStyle = '#3f9e4d'; ctx.beginPath(); ctx.arc(dx, -26, 30, 0, 7); ctx.fill();
        ctx.fillStyle = '#e4572e'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(dx + Math.cos(i * 2.2) * 19, -26 + Math.sin(i * 2.2) * 17, 4.5, 0, 7); ctx.fill(); }
      }
    }
  }
  ctx.restore();
  if (l.bell) drawBell(ctx, l.x + 62, l.y + 18, state);
  label(ctx, l.x, l.y + 74, (l.bell ? '♪ ' : '') + l.name, l.bell ? '#b97a0e' : '#0b2233');
  if (state.weather.id === 'fog') {
    const g = ctx.createRadialGradient(l.x, l.y - 60, 4, l.x, l.y - 60, 90);
    g.addColorStop(0, 'rgba(255,210,63,0.85)'); g.addColorStop(1, 'rgba(255,210,63,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.y - 60, 90, 0, 7); ctx.fill();
  }
}

function drawBell(ctx, x, y, state) {
  ctx.fillStyle = '#8a5a44'; ctx.fillRect(x - 4, y - 58, 8, 62);
  ctx.fillRect(x - 24, y - 64, 48, 8);
  const swing = Math.sin(state.time * 2.2) * 0.16;
  ctx.save(); ctx.translate(x, y - 56); ctx.rotate(swing);
  ctx.fillStyle = '#f2b134';
  ctx.beginPath(); ctx.moveTo(-16, 26); ctx.quadraticCurveTo(-14, -8, 0, -12);
  ctx.quadraticCurveTo(14, -8, 16, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98d1e'; ctx.fillRect(-18, 24, 36, 7);
  ctx.beginPath(); ctx.arc(0, 38, 6, 0, 7); ctx.fill();
  ctx.restore();
  const pulse = 30 + Math.sin(state.time * 3) * 6;
  ctx.strokeStyle = 'rgba(242,177,52,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y - 30, pulse, 0, 7); ctx.stroke();
}

export function drawPerson(ctx, x, y, color, phase, name, isPlayer) {
  const bob = Math.abs(Math.sin(phase)) * 3;
  ctx.fillStyle = 'rgba(30,60,30,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y + 16, 15, 5.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 3, y + 2); ctx.lineTo(x - 3 + Math.sin(phase) * 8, y + 16);
  ctx.moveTo(x + 3, y + 2); ctx.lineTo(x + 3 - Math.sin(phase) * 8, y + 16);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x - 11, y - 20 - bob, 22, 26, 8); ctx.fill();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 30 - bob, 10.5, 0, 7); ctx.fill();
  ctx.fillStyle = isPlayer ? '#e4572e' : '#33404f';
  ctx.beginPath(); ctx.arc(x, y - 34 - bob, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 13, y - 36 - bob, 26, 4.5);
  if (name) {
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(11,34,51,0.78)';
    const w = ctx.measureText(name).width + 14;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 64 - bob, w, 19, 9); ctx.fill();
    ctx.fillStyle = '#fff8e6'; ctx.fillText(name, x, y - 50 - bob);
  }
}

function drawCourier(ctx, state) {
  const p = state.player;
  drawPerson(ctx, p.x, p.y, '#2e86ab', p.walkPhase, 'YOU · courier', true);
  // parcel backpack
  ctx.fillStyle = '#c98d52'; ctx.fillRect(p.x - 13, p.y - 18, 10, 16);
  ctx.strokeStyle = '#7c5228'; ctx.lineWidth = 2; ctx.strokeRect(p.x - 13, p.y - 18, 10, 16);
  ctx.beginPath(); ctx.moveTo(p.x - 13, p.y - 10); ctx.lineTo(p.x - 3, p.y - 10); ctx.stroke();
  if (state.mission?.carrying) {
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('✉', p.x + 16, p.y - 34 + Math.sin(state.time * 5) * 3);
  }
  ctx.strokeStyle = 'rgba(255,210,63,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y + 4, 24 + Math.sin(state.time * 4) * 3, 0, 7); ctx.stroke();
}

function drawCart(ctx, state) {
  const c = state.cart;
  if (Math.abs(c.speed) > 240) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const bx = c.x - Math.cos(c.angle) * 62, by = c.y - Math.sin(c.angle) * 62 + i * 20;
      ctx.beginPath(); ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.cos(c.angle) * (46 + Math.abs(c.speed) * 0.12), by - Math.sin(c.angle) * 46 + i * 6);
      ctx.stroke();
    }
  }
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle); ctx.scale(1.3, 1.3);
  ctx.fillStyle = 'rgba(30,60,30,0.32)';
  ctx.beginPath(); ctx.ellipse(4, 10, 46, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#263238';
  for (const [wx, wy] of [[-26, -22], [26, -22], [-26, 22], [26, 22]]) {
    ctx.beginPath(); ctx.arc(wx, wy, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.arc(wx, wy, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#263238';
  }
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.roundRect(-44, -24, 88, 48, 16); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.roundRect(-44, -24, 88, 13, 8); ctx.fill();
  ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.roundRect(18, -24, 26, 48, 14); ctx.fill();
  ctx.fillStyle = '#fff8e6'; ctx.fillRect(-44, -3, 88, 6);
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath(); ctx.arc(42, -14, 6, 0, 7); ctx.arc(42, 14, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#8ecfe0'; ctx.beginPath(); ctx.roundRect(-16, -18, 34, 36, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.moveTo(-12, 14); ctx.lineTo(4, -16); ctx.lineTo(12, -16); ctx.lineTo(-4, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.roundRect(-42, -17, 20, 34, 7); ctx.fill();
  ctx.fillStyle = '#c98d52'; ctx.fillRect(-40, -12, 15, 11); ctx.fillRect(-40, 2, 15, 11);
  if (state.driving) {
    ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(2, 0, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(2, -3, 10.5, Math.PI, 0); ctx.fill();
  }
  ctx.fillStyle = '#fff8e6'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('POST', -2, 30);
  ctx.restore();
  if (!state.driving) label(ctx, c.x, c.y - 58, 'drift-cart · F to drive', '#e4572e');
  else label(ctx, c.x, c.y - 62, 'YOU · drift-cart', '#e4572e');
  if (state.drifting) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '900 19px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('DRIFT!', c.x, c.y - 46);
  }
}

function drawShards(ctx, state, cam) {
  for (const s of state.world.shards) {
    if (s.taken || !inView(cam, s.x, s.y, 60)) continue;
    const bob = Math.sin(state.time * 3 + s.phase) * 5;
    const glow = state.weather.id === 'sun' ? 30 : 19;
    const g = ctx.createRadialGradient(s.x, s.y + bob, 2, s.x, s.y + bob, glow);
    g.addColorStop(0, 'rgba(127,231,255,0.85)'); g.addColorStop(1, 'rgba(127,231,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y + bob, glow, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(s.x, s.y + bob); ctx.rotate(state.time * 1.6 + s.phase);
    ctx.fillStyle = '#7fe7ff';
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(8, 0); ctx.lineTo(0, 15); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e6fbff'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(8, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawTargetPin(ctx, state) {
  const tgt = state.target;
  if (!tgt) return;
  const bob = Math.sin(state.time * 4) * 7;
  ctx.strokeStyle = 'rgba(228,87,46,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(tgt.x, tgt.y, 46 + Math.sin(state.time * 4) * 8, 0, 7); ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(tgt.x, tgt.y - 6 + bob);
  ctx.quadraticCurveTo(tgt.x - 24, tgt.y - 44 + bob, tgt.x, tgt.y - 66 + bob);
  ctx.quadraticCurveTo(tgt.x + 24, tgt.y - 44 + bob, tgt.x, tgt.y - 6 + bob);
  ctx.fill();
  ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.arc(tgt.x, tgt.y - 46 + bob, 12, 0, 7); ctx.fill();
  ctx.fillStyle = '#e4572e'; ctx.font = '900 16px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('✉', tgt.x, tgt.y - 40 + bob);
  if (tgt.name) label(ctx, tgt.x, tgt.y - 92 + bob, tgt.name, '#e4572e');
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWeatherOverlay(ctx, state) {
  const t = state.time;
  if (state.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(190,230,255,0.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (i * 97 + t * 260) % (VIEW.w + 80) - 40;
      const y = (i * 61 + t * 720) % (VIEW.h + 60) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,80,120,0.16)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  } else if (state.weather.id === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const x = (i * 211 + t * 520) % (VIEW.w + 240) - 120;
      const y = 60 + (i * 83) % (VIEW.h - 120);
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 46, y - 12, x + 96, y + Math.sin(t * 3 + i) * 8); ctx.stroke();
    }
    ctx.fillStyle = '#9be15d';
    for (let i = 0; i < 26; i++) {
      const x = (i * 149 + t * 380) % (VIEW.w + 40) - 20;
      const y = (i * 71 + Math.sin(t * 2 + i) * 26 + VIEW.h) % VIEW.h;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 4 + i); ctx.fillRect(-5, -2.5, 10, 5); ctx.restore();
    }
  } else if (state.weather.id === 'fog') {
    const p = state.player, cam = cameraFor(state);
    const px = p.x - cam.x, py = p.y - cam.y;
    const g = ctx.createRadialGradient(px, py, 110, px, py, 520);
    g.addColorStop(0, 'rgba(214,226,238,0)');
    g.addColorStop(0.45, 'rgba(214,226,238,0.72)');
    g.addColorStop(1, 'rgba(196,212,228,0.97)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    for (let i = 0; i < 9; i++) {
      const x = (i * 331 + t * 26) % (VIEW.w + 420) - 210;
      ctx.beginPath(); ctx.ellipse(x, 90 + (i * 97) % 540, 210, 42, 0, 0, 7); ctx.fill();
    }
  } else {
    const g = ctx.createRadialGradient(1120, 60, 20, 1120, 60, 420);
    g.addColorStop(0, 'rgba(255,224,130,0.5)'); g.addColorStop(1, 'rgba(255,224,130,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  // dusk tint as the day runs down
  if (state.dayT > 0.62) {
    ctx.fillStyle = `rgba(255,120,60,${(state.dayT - 0.62) * 0.34})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}
export { dist };
