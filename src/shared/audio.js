/* Общее аудио-ядро (компрессор, лимитер, реверб, буфер шума, unlock и watchdog для iOS) */
function makeAudioImpulse(ctx, sec, decay){
  const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++){
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return b;
}
function makeAudioNoise(ctx, sec){
  const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function createAudioEnv(ctx, t, {a = .005, d = .15, peak = .3, sus = 0, hold = 0, r = .08} = {}){
  const g = ctx.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  if (sus > 0){
    g.gain.setTargetAtTime(peak * sus, t + a, d / 3);
    g.gain.setTargetAtTime(.0001, t + a + d + hold, r / 4);
  } else {
    g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
  }
  return g;
}
const audioEndTime = (t, o) => t + (o.a ?? .005) + (o.d ?? .15) + (o.hold ?? 0) + (o.r ?? .08) + .05;
function initAudioGraph(ACtor, {masterGain = .85, impulseSec = 1.8, impulseDecay = 2.5, audioSession = false} = {}){
  if (!ACtor) return null;
  const ctx = new ACtor({latencyHint: "interactive"});
  if (audioSession){ try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch(e){} }
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -18; glue.knee.value = 12; glue.ratio.value = 3; glue.attack.value = .005; glue.release.value = .15;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
  const master = ctx.createGain(); master.gain.value = masterGain;
  glue.connect(lim).connect(master).connect(ctx.destination);
  const sfxBus = ctx.createGain(); sfxBus.gain.value = .9; sfxBus.connect(glue);
  const conv = ctx.createConvolver(); conv.buffer = makeAudioImpulse(ctx, impulseSec, impulseDecay);
  const wetLP = ctx.createBiquadFilter(); wetLP.type = "lowpass"; wetLP.frequency.value = 5000;
  const revSend = ctx.createGain(); revSend.connect(conv).connect(wetLP).connect(glue);
  const noiseBuf = makeAudioNoise(ctx, 1);
  return {ctx, glue, master, sfxBus, revSend, noiseBuf};
}
function installAudioLifecycle(ensureCtx){
  let primed = false, lastT = -1;
  const unlock = () => {
    const c = ensureCtx(); if (!c) return;
    if (primed && c.state === "running") return;
    if (c.state !== "running") c.resume().catch(() => {});
    const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(0);
    primed = true;
  };
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(ev => addEventListener(ev, unlock, {capture: true, passive: true}));
  document.addEventListener("visibilitychange", () => {
    const c = ensureCtx(true); if (!c) return;
    if (document.hidden) c.suspend().catch(() => {}); else c.resume().catch(() => {});
  });
  setInterval(() => {
    const c = ensureCtx(true);
    if (!c || document.hidden || c.state !== "running") return;
    if (c.currentTime === lastT){ setTimeout(() => c.suspend().catch(() => {}), 250); setTimeout(() => c.resume().catch(() => {}), 500); }
    lastT = c.currentTime;
  }, 2000);
  return unlock;
}
