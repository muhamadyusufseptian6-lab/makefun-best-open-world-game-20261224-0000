// Four weathers, three bells. Ringing advances the sky and buys mission time.
import { WEATHERS } from './config.js';

export function setWeather(state, index, why) {
  state.weatherIndex = ((index % WEATHERS.length) + WEATHERS.length) % WEATHERS.length;
  state.weather = WEATHERS[state.weatherIndex];
  state.weatherTimer = 80;
  state.routeDirty = true;
  state.banner = `${state.weather.icon} ${state.weather.name} — ${state.weather.note}`;
  state.bannerT = 4.2;
  if (why) state.message = why;
}
export function ringBell(state, bellName) {
  setWeather(state, state.weatherIndex + 1);
  state.bellsRung++;
  if (state.mission && state.mission.phase === 'deliver') state.mission.timeLeft += 10;
  state.message = `🔔 ${bellName} bell rings — sky turns to ${state.weather.name}. +10s on the run.`;
  state.messageT = 4;
  state.shake = Math.max(state.shake, 0.25);
}
export function tickWeather(state, dt) {
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) setWeather(state, state.weatherIndex + 1, 'The sky turns on its own. Bells turn it faster.');
}
export const cartTopSpeed = (state) => (state.weather.id === 'wind' ? 470 : 350);
export const groundGrip = (state, flooded) => (flooded ? 0.42 : state.weather.id === 'rain' ? 0.85 : 1);
