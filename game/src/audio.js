// Tiny WebAudio synth: bells, pickups, delivery chimes, cart hum. No files.
let ctx = null, master = null;
function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
    return true;
  } catch { return false; }
}
function tone(freq, dur, type = 'sine', vol = 1, slide = 0, delay = 0) {
  if (!ensure()) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  unlock() { ensure(); },
  bell() { tone(660, 1.4, 'sine', 0.9); tone(990, 1.1, 'sine', 0.5); tone(1320, 0.8, 'triangle', 0.3); },
  pickup() { tone(523, 0.14, 'triangle', 0.7); tone(784, 0.2, 'triangle', 0.7, 0, 0.09); },
  deliver() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.7, 0, i * 0.09)); },
  shard() { tone(1568, 0.25, 'sine', 0.6, 600); },
  late() { tone(220, 0.4, 'sawtooth', 0.35, -80); },
  talk() { tone(440, 0.1, 'triangle', 0.4); tone(554, 0.12, 'triangle', 0.4, 0, 0.07); },
  cart(on) { tone(on ? 180 : 240, 0.25, 'square', 0.25, on ? 160 : -120); },
  drift() { tone(900, 0.18, 'sawtooth', 0.12, -500); },
};
