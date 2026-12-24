// HUD: title bar, task card, minimap, six system chips, big map, menu, grade.
import { WORLD, DISTRICTS, LANDMARKS, ROADS, RIVER, SYSTEMS, TITLE, TAGLINE } from './config.js';
import { gradeFor } from './missions.js';

const INK = '#0b2233', CREAM = '#fff8e6', GOLD = '#ffd23f', CORAL = '#e4572e';
function panel(ctx, x, y, w, h, fill = 'rgba(11,34,51,0.88)', stroke = 'rgba(255,248,230,0.35)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, s, x, y, size, color = CREAM, weight = 800, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

export function drawHud(ctx, state) {
  // top bar
  panel(ctx, 14, 12, 1252, 58);
  text(ctx, TITLE, 32, 52, 34, GOLD, 900);
  text(ctx, TAGLINE, 296, 50, 15, CREAM, 700);
  const w = state.weather;
  panel(ctx, 756, 20, 182, 42, w.color, INK);
  text(ctx, `${w.icon} ${w.name}  ${Math.ceil(state.weatherTimer)}s`, 847, 49, 20, INK, 900, 'center');
  const hh = 8 + Math.floor(state.dayT * 11), mm = Math.floor((state.dayT * 11 % 1) * 60);
  text(ctx, `🕗 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 1012, 50, 20, CREAM, 900, 'center');
  text(ctx, `🪙 ${state.coins}`, 1112, 50, 20, GOLD, 900, 'center');
  text(ctx, `◆ ${state.shardsFound}/24`, 1206, 50, 20, '#7fe7ff', 900, 'center');

  drawTaskCard(ctx, state);
  drawMinimap(ctx, state, 1018, 84, 248, 168);
  drawSystems(ctx, state);
  drawStatus(ctx, state);

  if (state.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerT);
    panel(ctx, 340, 84, 600, 46, 'rgba(228,87,46,0.94)', CREAM);
    text(ctx, state.banner, 640, 115, 21, '#ffffff', 900, 'center');
    ctx.globalAlpha = 1;
  }
  if (state.messageT > 0) {
    panel(ctx, 290, 626, 700, 40, 'rgba(255,248,230,0.95)', CORAL);
    text(ctx, state.message, 640, 653, 17.5, INK, 800, 'center');
  }
  if (state.dialog) {
    panel(ctx, 330, 540, 620, 74);
    text(ctx, state.dialog.name, 356, 570, 19, GOLD, 900);
    text(ctx, `“${state.dialog.line}”`, 356, 598, 17, CREAM, 600);
  }
  if (state.prompt) {
    const py = state.dialog ? 492 : 576;
    panel(ctx, 450, py, 380, 38, GOLD, INK);
    text(ctx, state.prompt, 640, py + 25, 18, INK, 900, 'center');
  }
}

function drawTaskCard(ctx, state) {
  panel(ctx, 14, 84, 330, 150);
  text(ctx, '✉ PARCEL RUNS', 32, 112, 17, GOLD, 900);
  text(ctx, `${state.runsDone}/9 delivered`, 326, 112, 16, CREAM, 800, 'right');
  // run pips
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i < state.runsDone ? '#9be15d' : i === state.runsDone ? GOLD : 'rgba(255,248,230,0.28)';
    ctx.beginPath(); ctx.arc(42 + i * 32, 132, 10, 0, 7); ctx.fill();
    text(ctx, String(i + 1), 42 + i * 32, 137, 12, INK, 900, 'center');
  }
  const m = state.mission;
  if (m) {
    const target = m.phase === 'pickup' ? m.from : m.to;
    text(ctx, m.phase === 'pickup' ? `Collect at ${m.from.name}` : `Deliver to ${m.to.name}`, 32, 168, 20, CREAM, 900);
    text(ctx, m.def.parcel, 32, 192, 15.5, '#cfe3ef', 600);
    const d = Math.round(Math.hypot(state.player.x - target.x, state.player.y - target.y) / 10);
    text(ctx, `🧭 ${d} m · route ${Math.round(state.routeMeters)} m`, 32, 218, 16, GOLD, 800);
    if (m.phase === 'deliver') {
      const frac = Math.max(0, m.timeLeft / m.def.secs);
      ctx.fillStyle = 'rgba(255,248,230,0.25)'; ctx.beginPath(); ctx.roundRect(190, 204, 132, 14, 7); ctx.fill();
      ctx.fillStyle = frac < 0.25 ? '#ef6f6c' : '#9be15d';
      ctx.beginPath(); ctx.roundRect(190, 204, 132 * frac, 14, 7); ctx.fill();
      text(ctx, `${Math.ceil(m.timeLeft)}s`, 256, 200, 15, CREAM, 900, 'center');
    } else {
      text(ctx, `then ${m.to.name} · ${m.def.secs}s · 🪙${m.def.coins}`, 190, 218, 14.5, '#cfe3ef', 700);
    }
  } else {
    text(ctx, 'All nine runs delivered!', 32, 176, 20, '#9be15d', 900);
    text(ctx, 'Free roam: shards, bells, islanders.', 32, 202, 15.5, '#cfe3ef', 600);
  }
}

export function drawMinimap(ctx, state, x, y, w, h, big = false) {
  panel(ctx, x - 6, y - 6, w + 12, h + 12, 'rgba(11,34,51,0.92)');
  const sx = (wx) => x + (wx / WORLD.w) * w, sy = (wy) => y + (wy / WORLD.h) * h;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  ctx.fillStyle = '#1b6f8e'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#79bd57';
  ctx.beginPath(); ctx.ellipse(sx(WORLD.cx), sy(WORLD.cy), (WORLD.rx / WORLD.w) * w, (WORLD.ry / WORLD.h) * h, 0, 0, 7); ctx.fill();
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.tint + '99';
    ctx.beginPath(); ctx.ellipse(sx(d.x), sy(d.y), w * 0.24, h * 0.3, 0, 0, 7); ctx.fill();
    if (big) text(ctx, d.name, sx(d.x), sy(d.y) - h * 0.24, 17, 'rgba(11,34,51,0.75)', 900, 'center');
  }
  ctx.strokeStyle = '#57b8cf'; ctx.lineWidth = big ? 13 : 6; ctx.lineCap = 'round';
  ctx.beginPath(); RIVER.forEach(([rx, ry], i) => i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))); ctx.stroke();
  for (const [x1, y1, x2, y2, rw, low] of ROADS) {
    ctx.strokeStyle = low && state.weather.id === 'rain' ? '#3f96c8' : '#f0d7a4';
    ctx.lineWidth = big ? 7 : 3.4;
    ctx.beginPath(); ctx.moveTo(sx(x1), sy(y1)); ctx.lineTo(sx(x2), sy(y2)); ctx.stroke();
  }
  if (state.route) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = big ? 6 : 3.6; ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -state.time * 26;
    ctx.beginPath(); state.route.forEach((p, i) => i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y))); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = l.bell ? GOLD : '#fff8e6';
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), big ? 8 : 4.6, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    if (big) {
      const off = { library: [26, 32], glasshouse: [-34, -16], clock: [-30, 32], market: [0, 32], sunwheel: [34, -16], bath: [0, 32] }[l.id] || [0, -14];
      text(ctx, (l.bell ? '♪ ' : '') + l.name, sx(l.x) + off[0], sy(l.y) + off[1], 16.5, INK, 900, 'center');
    }
  }
  for (const s of state.world.shards) {
    if (s.taken) continue;
    ctx.fillStyle = '#7fe7ff';
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), big ? 4.6 : 2.6, 0, 7); ctx.fill();
  }
  // cart + player
  ctx.fillStyle = CORAL;
  ctx.beginPath(); ctx.arc(sx(state.cart.x), sy(state.cart.y), big ? 8 : 5, 0, 7); ctx.fill();
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, big ? 11 : 7.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#2e86ab'; ctx.beginPath(); ctx.arc(px, py, big ? 7 : 4.8, 0, 7); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(px, py, (big ? 16 : 11) + Math.sin(state.time * 4) * 2.4, 0, 7); ctx.stroke();
  ctx.restore();
  if (!big) text(ctx, 'MAP · M', x + w - 6, y + 20, 14, CREAM, 900, 'right');
  text(ctx, 'N ↑', x + 22, y + 22, 15, CREAM, 900, 'center');
}

function drawSystems(ctx, state) {
  const counts = [
    `${state.bellsRung} rung`, `${state.runsDone}/9 done`,
    state.driving ? `${Math.abs(Math.round(state.cart.speed * 0.36))} km/h` : 'on foot',
    `${Math.round(state.routeMeters)} m`, `${state.talked.size}/18 met`, `${state.shardsFound}/24`,
  ];
  SYSTEMS.forEach(([n, name, sub], i) => {
    const x = 14 + i * 209, y = 672;
    panel(ctx, x, y, 200, 40, 'rgba(11,34,51,0.86)');
    ctx.fillStyle = [GOLD, '#ef6f6c', CORAL, '#4fb3bf', '#9be15d', '#7fe7ff'][i];
    ctx.beginPath(); ctx.arc(x + 22, y + 20, 14, 0, 7); ctx.fill();
    text(ctx, n, x + 22, y + 26, 16, INK, 900, 'center');
    text(ctx, name, x + 44, y + 19, 14.5, CREAM, 900);
    text(ctx, `${sub} · ${counts[i]}`, x + 44, y + 35, 12, '#cfe3ef', 600);
  });
}

function drawStatus(ctx, state) {
  panel(ctx, 14, 246, 220, 76);
  text(ctx, state.driving ? '🚗 DRIFT-CART' : '🥾 ON FOOT', 30, 272, 16, GOLD, 900);
  const frac = state.driving ? Math.abs(state.cart.speed) / 470 : state.stamina;
  ctx.fillStyle = 'rgba(255,248,230,0.25)'; ctx.beginPath(); ctx.roundRect(30, 282, 188, 13, 6); ctx.fill();
  ctx.fillStyle = state.drifting ? CORAL : '#9be15d';
  ctx.beginPath(); ctx.roundRect(30, 282, 188 * Math.min(1, frac), 13, 6); ctx.fill();
  text(ctx, state.driving ? 'SHIFT drift · F step out' : 'SHIFT sprint · F drive', 30, 314, 13.5, '#cfe3ef', 700);
  panel(ctx, 14, 332, 220, 40, 'rgba(11,34,51,0.62)');
  text(ctx, 'WASD · click route · E talk · M map', 124, 357, 12.5, '#e8f2f8', 700, 'center');
}

export function drawBigMap(ctx, state) {
  ctx.fillStyle = 'rgba(6,24,38,0.82)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 90, 36, 1100, 648);
  text(ctx, '🗺 BELLWEATHER ISLE — 3 districts · 12 landmarks · 3 bells', 640, 84, 28, GOLD, 900, 'center');
  text(ctx, `${state.weather.icon} ${state.weather.name}: ${state.weather.note}   ·   gold line = your route   ·   ◆ = storm shard`, 640, 114, 17, CREAM, 700, 'center');
  drawMinimap(ctx, state, 150, 132, 980, 500, true);
  text(ctx, 'Click the map to set a route pin · M or ESC to close', 640, 668, 17, '#cfe3ef', 700, 'center');
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(6,24,38,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 240, 92, 800, 536, 'rgba(11,34,51,0.94)', GOLD);
  text(ctx, '🔔 BELLWEATHER', 640, 178, 62, GOLD, 900, 'center');
  text(ctx, 'Ring a bell, change the weather, reroute the island.', 640, 220, 23, CREAM, 800, 'center');
  text(ctx, 'Nine parcels. Three districts. Four skies. One very opinionated island.', 640, 252, 17.5, '#cfe3ef', 600, 'center');
  SYSTEMS.forEach(([n, name, sub], i) => {
    const x = 292 + (i % 3) * 248, y = 292 + Math.floor(i / 3) * 96;
    panel(ctx, x, y, 232, 80, 'rgba(255,248,230,0.10)');
    ctx.fillStyle = [GOLD, '#ef6f6c', CORAL, '#4fb3bf', '#9be15d', '#7fe7ff'][i];
    ctx.beginPath(); ctx.arc(x + 34, y + 40, 21, 0, 7); ctx.fill();
    text(ctx, n, x + 34, y + 48, 22, INK, 900, 'center');
    text(ctx, name, x + 66, y + 36, 17, CREAM, 900);
    text(ctx, sub, x + 66, y + 59, 14, '#cfe3ef', 600);
  });
  panel(ctx, 440, 502, 400, 56, CORAL, CREAM);
  text(ctx, '▶  ENTER — start the nine runs', 640, 538, 21, '#ffffff', 900, 'center');
  text(ctx, 'WASD move · click sets route · E talk/ring · F cart · SHIFT sprint/drift · M map', 640, 598, 15.5, '#cfe3ef', 700, 'center');
}

export function drawWon(ctx, state) {
  const [grade, title, score] = gradeFor(state);
  ctx.fillStyle = 'rgba(6,24,38,0.62)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 330, 130, 620, 460, 'rgba(11,34,51,0.95)', GOLD);
  text(ctx, '🔔 THE SUNWHEEL TURNS FOR YOU', 640, 196, 30, GOLD, 900, 'center');
  text(ctx, grade, 640, 330, 130, CORAL, 900, 'center');
  text(ctx, title, 640, 378, 26, CREAM, 900, 'center');
  text(ctx, `9/9 runs · ◆ ${state.shardsFound}/24 shards · 🪙 ${state.coins} · 🔔 ${state.bellsRung} bells · score ${score}`, 640, 428, 18, '#cfe3ef', 700, 'center');
  text(ctx, 'ENTER — keep roaming   ·   R — new day, new weather', 640, 500, 18, CREAM, 800, 'center');
}
