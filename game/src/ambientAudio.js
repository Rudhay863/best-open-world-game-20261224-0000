// ambientAudio.js — the vale heard, not sampled: wind through pines,
// river hush near water, market chatter, dawn birds, the harbour bell
// and soft chimes for quests. All WebAudio, all generated, no files.

export function createAmbience() {
  let ctx = null, master = null, windGain = null, waterGain = null, started = false;

  function ensure() {
    if (ctx) return true;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    windGain = loopNoise(420, 0.05);
    waterGain = loopNoise(900, 0.0);
    started = true;
    return true;
  }

  function loopNoise(cutoff, level) {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.94 + white * 0.06; // brown-ish, soft
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = cutoff;
    const gain = ctx.createGain(); gain.gain.value = level;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    return gain;
  }

  function tone(freq, at, dur, level, type = 'sine') {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(master);
    osc.start(at); osc.stop(at + dur + 0.05);
  }

  return {
    start() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    get started() { return started; },
    // Called each frame with where the traveller stands.
    update({ nearWater, inMarket, night, rain }) {
      if (!ctx) return;
      const t = ctx.currentTime;
      windGain.gain.setTargetAtTime(0.035 + rain * 0.05, t, 0.6);
      waterGain.gain.setTargetAtTime(nearWater ? 0.10 : 0.012, t, 0.6);
      if (inMarket && Math.random() < 0.012) {
        tone(300 + Math.random() * 500, t, 0.14, 0.016, 'triangle');
      }
      if (night < 0.2 && Math.random() < 0.006) {
        const base = 2200 + Math.random() * 900;
        tone(base, t, 0.12, 0.02);
        tone(base * 1.25, t + 0.13, 0.1, 0.016);
      }
    },
    chime() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      [880, 1174.7, 1568].forEach((f, i) => tone(f, t + i * 0.11, 0.7, 0.07));
    },
    pickup() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      tone(1318.5, t, 0.35, 0.06);
      tone(1760, t + 0.09, 0.45, 0.05);
    },
    bell() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      for (const [f, level] of [[196, 0.20], [392, 0.10], [587, 0.05], [784, 0.03]]) {
        tone(f, t, 3.4, level);
      }
    },
    swing() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(720, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.16);
      gain.gain.setValueAtTime(0.035, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(gain).connect(master);
      osc.start(t); osc.stop(t + 0.2);
    },
    thud() {
      if (!ensure()) return;
      tone(90, ctx.currentTime, 0.25, 0.12, 'triangle');
    },
  };
}
