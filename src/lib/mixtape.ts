// Harbour Static — an eight-bar electric piano loop with two alternating parts.
// Each row is the bass, four chord tones, then the melody in MIDI notes.
const bars = [
  [40, 55, 59, 62, 66, 71, 74],
  [38, 54, 57, 59, 64, 69, 66],
  [36, 52, 55, 59, 62, 67, 71],
  [35, 50, 55, 57, 62, 69, 67],
  [33, 48, 55, 59, 64, 64, 67],
  [35, 50, 54, 57, 62, 66, 69],
  [36, 52, 55, 59, 62, 71, 67],
  [38, 54, 57, 59, 64, 69, 64],
];
const beat = 60 / 74;

/** Call directly from the cassette button. Each play owns its audio context. */
export async function playTape(onStop: () => void): Promise<() => void> {
  if (document.hidden) throw new Error("The room is not visible.");
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  let timer: number | undefined;
  let stopped = false;

  function stop(immediate = false) {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", onLeave);
    if (immediate || ctx.state !== "running") {
      void ctx.close();
    } else {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0, now, 0.025);
      window.setTimeout(() => void ctx.close(), 160);
    }
    onStop();
  }
  const onLeave = () => stop(true);
  const onVisibility = () => { if (document.hidden) onLeave(); };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onLeave);

  try {
    await ctx.resume();
    if (stopped) throw new Error("Playback cancelled.");
    const start = ctx.currentTime + 0.04;
    master.gain.setTargetAtTime(0.42, start, 0.09);

    // A quiet, slightly off-centre tape echo behind the dry piano.
    const keys = ctx.createGain();
    const delay = ctx.createDelay();
    const feedback = ctx.createGain();
    const pan = ctx.createStereoPanner();
    delay.delayTime.value = beat * 0.75;
    feedback.gain.value = 0.24;
    pan.pan.value = 0.45;
    keys.connect(master);
    keys.connect(delay).connect(feedback).connect(pan).connect(master);
    feedback.connect(delay);

    const piano = ctx.createPeriodicWave([0, 0, 0, 0, 0, 0], [0, 1, 0.24, 0.08, 0, 0.035]);
    const bass = ctx.createPeriodicWave([0, 0, 0, 0], [0, 1, 0.32, 0.1]);
    function note(time: number, pitch: number, length: number, volume: number, low = false) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.setPeriodicWave(low ? bass : piano);
      osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      osc.detune.value = 3 * Math.sin(time * 2.5 + pitch);
      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(volume, time + 0.016);
      env.gain.exponentialRampToValueAtTime(volume * 0.35, time + length * 0.46);
      env.gain.exponentialRampToValueAtTime(0.0001, time + length);
      osc.connect(env).connect(low ? master : keys);
      osc.start(time);
      osc.stop(time + length);
    }

    // Reuse the same short stereo noise buffer for tape hiss, hats and brushes.
    const noise = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = noise.getChannelData(channel);
      for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
    }
    function rustle(time: number, hz: number, level: number, length?: number) {
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      source.buffer = noise;
      source.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = hz;
      env.gain.setValueAtTime(level, time);
      source.connect(filter).connect(env).connect(master);
      source.start(time, time % noise.duration);
      if (length) {
        env.gain.exponentialRampToValueAtTime(0.0001, time + length);
        source.stop(time + length);
      }
    }
    rustle(start, 1900, 0.012);

    function kick(time: number) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.frequency.setValueAtTime(118, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.09);
      env.gain.setValueAtTime(0.14, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.36);
      osc.connect(env).connect(master);
      osc.start(time);
      osc.stop(time + 0.36);
    }

    let bar = 0;
    let next = start;
    function schedule() {
      // Only queue one bar. After a stalled frame, resume without a burst of missed notes.
      if (next > ctx.currentTime + 0.4) return;
      const t = Math.max(next, ctx.currentTime + 0.01);
      const [root, a, b, c, d, high, reply] = bars[bar % bars.length];
      const secondPass = bar >= bars.length;
      [a, b, c, d].forEach((n, i) => note(t + i * 0.023, n, 4.8 * beat, 0.069));
      note(t, root, 3.6 * beat, 0.12, true);
      if (bar % 2 === 0) {
        note(t + 1.55 * beat, high, 2.5 * beat, 0.078);
        note(t + (secondPass ? 2.55 : 3) * beat, reply, 2.2 * beat, 0.067);
      } else if (secondPass) {
        note(t + 0.55 * beat, high, 2 * beat, 0.057);
        note(t + 2 * beat, d, 2.4 * beat, 0.044);
      }
      if (bar > 0 && bar < 15) {
        kick(t);
        if (bar % 2) kick(t + 2.56 * beat);
        rustle(t + 2.02 * beat, 1250, 0.115, 0.28);
        for (const offset of [0.56, 1.56, 2.56, 3.56]) {
          rustle(t + offset * beat, 5900, 0.031, 0.11);
        }
      }
      next = t + 4 * beat;
      bar = (bar + 1) % (bars.length * 2);
    }
    schedule();
    timer = window.setInterval(schedule, 150);
    return () => stop();
  } catch (error) {
    stop(true);
    throw error;
  }
}
