// Built-in Web Audio API synthesizer (zero external audio files needed)
window.V8Audio = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur = 0.12, type = 'triangle', vol = 0.08, endFreq = null) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => { muted = !muted; return muted; },
    click: () => tone(520, 0.06, 'sine', 0.05, 680),
    coin: () => { tone(880, 0.09, 'triangle', 0.07); setTimeout(() => tone(1320, 0.16, 'triangle', 0.07), 65); },
    drum: () => tone(110, 0.25, 'sine', 0.14, 48),
    slash: () => tone(420, 0.12, 'sawtooth', 0.07, 110),
    cannon: () => tone(95, 0.36, 'sawtooth', 0.12, 32),
    fire: () => { tone(240, 0.28, 'sawtooth', 0.06, 90); tone(380, 0.18, 'triangle', 0.04, 150); },
    heal: () => { tone(523, 0.14, 'sine', 0.06); setTimeout(() => tone(659, 0.16, 'sine', 0.06), 80); setTimeout(() => tone(784, 0.24, 'sine', 0.06), 160); },
    fanfare: () => { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 95)); },
    defeat: () => { [294, 262, 220, 174].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'sawtooth', 0.05), i * 110)); },
  };
})();
