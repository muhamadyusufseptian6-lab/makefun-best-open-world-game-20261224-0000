// Nine chained parcel runs. Each delivery hands you the next parcel.
import { MISSIONS, landmarkById } from './config.js';
import { dist } from './world.js';

export function startRun(state, index) {
  const def = MISSIONS[index];
  state.mission = {
    index, def, phase: 'pickup', timeLeft: def.secs, carrying: false,
    from: landmarkById(def.from), to: landmarkById(def.to),
  };
  state.routeDirty = true;
  state.message = `Run ${index + 1}/9: collect ${def.parcel} at ${state.mission.from.name}.`;
  state.messageT = 5;
}
export function missionTarget(state) {
  if (!state.mission) return state.waypoint;
  return state.mission.phase === 'pickup' ? state.mission.from : state.mission.to;
}
export function tickMission(state, dt, sfx) {
  const m = state.mission;
  if (!m || state.mode !== 'play') return;
  const p = state.player;
  if (m.phase === 'pickup' && dist(p.x, p.y, m.from.x, m.from.y) < 78) {
    m.phase = 'deliver'; m.carrying = true; state.routeDirty = true;
    state.message = `Parcel aboard: ${m.def.parcel}. Deliver to ${m.to.name} — ${Math.ceil(m.timeLeft)}s!`;
    state.messageT = 5; sfx.pickup();
    state.burst(p.x, p.y - 30, '#f2b134', 14);
  } else if (m.phase === 'deliver') {
    m.timeLeft -= dt;
    if (dist(p.x, p.y, m.to.x, m.to.y) < 82) {
      const bonus = Math.max(0, Math.round(m.timeLeft));
      state.coins += m.def.coins + bonus;
      state.runsDone++;
      state.message = `Delivered to ${m.to.name}! +${m.def.coins} coins, +${bonus} time bonus.`;
      state.messageT = 5; sfx.deliver();
      state.burst(p.x, p.y - 34, '#9be15d', 22);
      if (m.index + 1 < MISSIONS.length) startRun(state, m.index + 1);
      else { state.mission = null; state.mode = 'won'; state.waypoint = null; }
    } else if (m.timeLeft <= 0) {
      state.coins = Math.max(0, state.coins - 15);
      m.timeLeft = m.def.secs * 0.7;
      state.message = 'Late! The parcel sulks. −15 coins, clock rewound — ring a bell for +10s.';
      state.messageT = 5; sfx.late();
    }
  }
}
export function gradeFor(state) {
  const score = state.runsDone * 100 + state.shardsFound * 12 + state.coins;
  if (state.runsDone >= 9 && state.shardsFound >= 16) return ['S', 'Bellweather Legend', score];
  if (state.runsDone >= 9) return ['A', 'Keeper of the Nine Runs', score];
  if (state.runsDone >= 6) return ['B', 'Trusted Courier', score];
  if (state.runsDone >= 3) return ['C', 'Weather-Touched Runner', score];
  return ['D', 'Still Learning the Island', score];
}
