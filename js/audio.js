// ======================= PAUSA NO ZERO · som (efeitos de jogo + música chiptune em loop de 4 s, 120 bpm) =======================
// tudo é gerado na hora (sem direitos autorais). Um "rig" = contexto + barramentos; o mesmo código toca a prévia e grava o MP4
const mtof = m => 440*Math.pow(2, (m - 69)/12);
function pauRig(ctx){ const master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.25;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 35; master.connect(hp); hp.connect(comp); comp.connect(ctx.destination);
  const sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(master); const mus = ctx.createGain(); mus.gain.value = 0.5; mus.connect(master);
  const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = nb.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++){ s = (s*16807) % 2147483647; d[i] = s/1073741823.5 - 1; }
  return {ctx, master, sfx, mus, noise: nb, list: [], live: !(ctx instanceof OfflineAudioContext)}; }
function pauStopRig(R){ if (!R) return; R.list.forEach(n => { try { n.stop(); } catch(e){} }); R.list = []; try { R.ctx.close(); } catch(e){} }
// sorteio com semente (o mesmo ciclo soa igual sempre, então o loop do MP4 fecha sem emenda)
let pauSeed = 1; const prnd = () => { pauSeed = (pauSeed*16807) % 2147483647; return (pauSeed - 1)/2147483646; };
const pauLate = (R, w) => R.live && w < R.ctx.currentTime - 0.005;
const pPan = (R, out, pan) => { if (!pan || !R.ctx.createStereoPanner) return out; const p = R.ctx.createStereoPanner(); p.pan.value = pan; p.connect(out); return p; };
function sTone(R, f, w, len, v, type='sine', pan=0, glide=0, bus='sfx'){ if (pauLate(R, w)) return; const c = R.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, w); if (glide) o.frequency.exponentialRampToValueAtTime(glide, w + len);
  g.gain.setValueAtTime(0.0001, w); g.gain.linearRampToValueAtTime(v, w + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, w + len); o.connect(g); g.connect(pPan(R, R[bus], pan)); o.start(w); o.stop(w + len + 0.03); R.list.push(o); }
function sNoise(R, w, len, v, type, f, q=0.8, pan=0, f1=0, att=0.004, bus='sfx'){ if (pauLate(R, w)) return; const c = R.ctx, src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); src.buffer = R.noise; src.loop = true;
  fl.type = type; fl.frequency.setValueAtTime(f, w); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, w + len); fl.Q.value = q;
  g.gain.setValueAtTime(0.0001, w); g.gain.linearRampToValueAtTime(v, w + att); g.gain.exponentialRampToValueAtTime(0.0001, w + len); src.connect(fl); fl.connect(g); g.connect(pPan(R, R[bus], pan)); src.start(w, prnd()*0.5); src.stop(w + len + 0.03); R.list.push(src); }
function sOsc(R, w, len, v, type, f0, f1, pan=0, lp=4000, att=0.02){ if (pauLate(R, w)) return; const c = R.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, w); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), w + len);
  fl.type = 'lowpass'; fl.frequency.value = lp; g.gain.setValueAtTime(0.0001, w); g.gain.linearRampToValueAtTime(v, w + att); g.gain.setValueAtTime(v, w + Math.max(att, len*0.6)); g.gain.exponentialRampToValueAtTime(0.0001, w + len);
  o.connect(fl); fl.connect(g); g.connect(pPan(R, R.sfx, pan)); o.start(w); o.stop(w + len + 0.03); R.list.push(o); }
const sThud = (R, w, v, f=90, pan=0) => { sTone(R, f, w, 0.28, v, 'sine', pan, f*0.5); sNoise(R, w, 0.1, v*0.6, 'lowpass', 500, 0.7, pan); };
const sClick = (R, w, v, f=2200, pan=0) => sNoise(R, w, 0.035, v, 'bandpass', f, 2, pan, 0, 0.001);

// os efeitos de um ciclo (começando em T0)
function pauSfx(R, ep, T0){ const T = pauTimes(ep), A = x => T0 + x, k = ep.obj;
  const squeak = (w, v=0.05, p=0.2) => { sOsc(R, A(w), 0.14, v, 'sawtooth', 900, 1600, p, 2600, 0.01); sOsc(R, A(w + 0.1), 0.1, v*0.8, 'sawtooth', 1400, 800, p, 2600, 0.01); };
  const swoosh = (w, v=0.16, p=0) => sNoise(R, A(w), 0.32, v, 'bandpass', 700, 0.8, p, 3800, 0.06);
  const plim = (w, f=1320, v=0.06) => { sTone(R, f, A(w), 0.12, v, 'triangle'); sTone(R, f*1.5, A(w + 0.06), 0.16, v*0.8, 'triangle'); };
  const blub = (a, b) => { for (let w = a; w < b; w += 0.14 + 0.12*prnd()) sTone(R, 320 + 380*prnd(), A(w), 0.07, 0.04, 'sine', 0.1, 900 + 500*prnd()); };
  const ploft = w => { sThud(R, A(w), 0.5, 85); sNoise(R, A(w), 0.12, 0.5, 'lowpass', 1100, 0.7, 0, 300, 0.002); sNoise(R, A(w + 0.02), 0.7, 0.32, 'bandpass', 1900, 0.8, 0, 650, 0.01);
    for (let q = 0; q < 10; q++) sTone(R, 450 + 900*prnd(), A(w + 0.07 + q*0.045 + 0.02*prnd()), 0.06, 0.045, 'sine', 0.5*(prnd() - 0.5), 280 + 600*prnd());
    for (let q = 0; q < 8; q++) sNoise(R, A(w + 0.2 + q*0.07), 0.05, 0.08, 'bandpass', 2600 + 2000*prnd(), 2, 0.5*(prnd() - 0.5), 0, 0.005);
    sNoise(R, A(w), 0.25, 0.12, 'highpass', 5200, 0.7); };
  // a luva chegando (fim do ciclo anterior / começo deste)
  swoosh(T.Te + 0.02, 0.14, -0.2); squeak(T.Te + 0.36, 0.045); plim(T.Te + 0.44, 1046);
  // o tique-taque enquanto segura (vai acelerando e subindo)
  for (let w = 0.12, q = 0; w < T.Tl - 0.06; q++){ sTone(R, 660 + 60*q, A(w), 0.05, 0.05, 'square', 0.15); w += Math.max(0.1, 0.3 - q*0.035); }
  if (T.D.finta){ swoosh(T.Tl - 0.5, 0.12, 0.2); sTone(R, 300, A(T.Tl - 0.5), 0.12, 0.05, 'sawtooth', 0.2, 170); }
  // solta: estalo + borracha + o assobio da queda
  const w0 = T.K[T.K.length - 2][0];   // o assobio acompanha a última reta da queda
  sClick(R, A(T.Tl), 0.25, 2100, 0.1); squeak(T.Tl + 0.01, 0.035, 0.1); sOsc(R, A(w0 + 0.02), Math.max(0.08, T.Ti - w0 - 0.02), 0.06, 'sine', 1900, 380, 0, 4000, 0.02);
  // os truques
  if (T.D.volta){ const a = T.K[1][0], b = T.K[2][0]; sClick(R, A(a), 0.22, 1600); sOsc(R, A(a), b - a, 0.05, 'sawtooth', 300, 2400, 0, 3000, 0.01); sNoise(R, A(a), b - a, 0.06, 'highpass', 3000, 0.7); sClick(R, A(b), 0.22, 1600); }
  if (T.gw) T.gw.forEach(([s0, e0]) => { for (let q = 0; q < 3; q++) sTone(R, 200 + 1800*prnd(), A(s0 + q*0.025), 0.03, 0.05, 'square'); sNoise(R, A(s0), e0 - s0, 0.08, 'bandpass', 2500, 2); });
  if (T.D.quica){ const a = T.Tl + 0.55*T.tf; sTone(R, 720, A(a), 0.08, 0.12, 'triangle'); sClick(R, A(a), 0.35, 1200); sOsc(R, A(a + 0.02), 0.25, 0.05, 'sine', 300, 900, 0, 3000, 0.01); }
  if (T.D.zigue) for (let q = 0; q < 3; q++) swoosh(T.Tl + (0.15 + q*0.28)*T.L, 0.08, q % 2 ? 0.4 : -0.4);
  if (T.D.zoom) sOsc(R, A(T.Tl), T.L, 0.035, 'sine', 180, 720, 0, 2000, 0.05);
  if (T.D.sosia && T.ud){ sOsc(R, A(T.ud), 0.12, 0.06, 'square', 140, 60, 0, 1500, 0.005); for (let q = 0; q < 4; q++) sTone(R, 900 + 900*prnd(), A(T.ud + q*0.02), 0.03, 0.03, 'square'); }
  if (T.D.freio) sOsc(R, A(T.K[1][0]), 0.3, 0.05, 'sawtooth', 1400, 500, 0, 2600, 0.01);
  if (T.D.apagao) sOsc(R, A(T.Ti - Math.min(0.3, 0.5*T.L)), Math.min(0.28, 0.5*T.L - 0.02), 0.035, 'square', 60, 60, 0, 600, 0.01);
  // o impacto
  ploft(T.Ti);
  if (k === 'patinho') [0.45, 0.7].forEach(d => sOsc(R, A(T.Ti + d), 0.14, 0.07, 'square', 950, 720, 0.1, 2400, 0.01));
  else if (k === 'peixe'){ for (let q = 0; q < 4; q++) sNoise(R, A(T.Ti + 0.35 + q*0.14), 0.08, 0.08, 'bandpass', 1400, 1.5, 0.2*(q % 2 ? 1 : -1), 0, 0.01); }
  else if (k === 'celular'){ for (let q = 0; q < 3; q++) sOsc(R, A(T.Ti + 0.35 + q*0.2), 0.14, 0.05, 'square', 150, 150, -0.2, 380, 0.01); blub(T.Ti + 0.3, T.Tf); }
  else if (k === 'cocoOuro'){ for (let q = 0; q < 12; q++) sTone(R, 2093*Math.pow(1.122, q % 7), A(T.Ti + 0.08 + q*0.05), 0.22, 0.03, 'sine', (q % 2 ? 0.35 : -0.35)); blub(T.Ti + 0.5, T.Tf); }
  else if (k === 'bola'){ [0, 0.12, 0.3].forEach((d, q) => sTone(R, [2637, 3136, 3951][q], A(T.Ti + 0.1 + d), 0.5, 0.035, 'sine', 0.2)); for (let q = 0; q < 10; q++) sNoise(R, A(T.Ti + 0.45 + q*0.06), 0.05, 0.05, 'bandpass', 6000 + 1500*prnd(), 3, 0.3, 0, 0.002); }
  else if (k === 'dentadura'){ for (let q = 0; q < 8; q++) sClick(R, A(T.Ti + 0.3 + q*0.07), 0.12, 2600, 0.1); blub(T.Ti + 0.35, T.Tf); }
  else blub(T.Ti + 0.35, T.Tf);
  // a descarga
  sClick(R, A(T.Tf - 0.06), 0.3, 900, 0.2); sNoise(R, A(T.Tf), 1.0, 0.3, 'lowpass', 1500, 0.7, 0, 260, 0.12); sNoise(R, A(T.Tf + 0.05), 0.7, 0.1, 'bandpass', 2400, 1.2, 0.15, 600, 0.1);
  for (let w = T.Tf + 0.3; w < T.Tf + 0.95; w += 0.09) sTone(R, 260 + 300*prnd(), A(w), 0.08, 0.035, 'sine', 0, 700 + 400*prnd());
}
// a música: dois compassos de 2 s (ré menor · si bemol · dó · lá), some um instante no impacto pra ouvir o PLOFT
function pauMusic(R, ep, T0){ const T = pauTimes(ep), c = R.ctx, A = x => T0 + x, s16 = 0.125, chords = [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]];
  const sq = (f, w, len, v, type='square') => { if (pauLate(R, A(w))) return; const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 3000;
    g.gain.setValueAtTime(0.0001, A(w)); g.gain.linearRampToValueAtTime(v, A(w) + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, A(w) + len); o.connect(fl); fl.connect(g); g.connect(R.mus); o.start(A(w)); o.stop(A(w) + len + 0.03); R.list.push(o); };
  const kick = w => { if (pauLate(R, A(w))) return; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, A(w)); o.frequency.exponentialRampToValueAtTime(48, A(w) + 0.1);
    g.gain.setValueAtTime(0.0001, A(w)); g.gain.linearRampToValueAtTime(0.5, A(w) + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, A(w) + 0.2); o.connect(g); g.connect(R.mus); o.start(A(w)); o.stop(A(w) + 0.23); R.list.push(o); };
  const quiet = w => w > T.Ti - 0.02 && w < T.Ti + 0.34;
  for (let q = 0; q < 32; q++){ const w = q*s16; if (quiet(w)) continue; const ch = chords[Math.floor(q/8)];
    if (q % 4 === 0) kick(w); if (q % 8 === 4) sNoise(R, A(w), 0.12, 0.16, 'bandpass', 1900, 0.9, 0, 0, 0.002, 'mus');
    sNoise(R, A(w), q % 2 ? 0.03 : 0.05, q % 2 ? 0.05 : 0.08, 'highpass', 8000, 0.7, 0, 0, 0.001, 'mus');
    if (q % 2 === 0) sq(mtof(ch[0] - 24), w, 0.22, 0.24, 'triangle');
    sq(mtof(ch[q % 3] + (q % 6 >= 3 ? 24 : 12)), w, 0.1, 0.07); }
}
function pauCycle(R, ep, T0){ pauSeed = 1 + ep.num*7919; pauSfx(R, ep, T0); pauMusic(R, ep, T0); }
// o som do loop pronto pra gravar: mixa 2 ciclos e fica com o segundo (as caudas do ciclo anterior entram no começo, como no loop de verdade)
async function pauRenderLoop(ep, SR=48000){ const n = Math.round(PAU_C*SR), off = new OfflineAudioContext(2, n*2, SR), R = pauRig(off);
  pauCycle(R, ep, 0); pauCycle(R, ep, PAU_C); const buf = await off.startRendering();
  return [0, 1].map(ch => buf.getChannelData(ch).slice(n, 2*n)); }
