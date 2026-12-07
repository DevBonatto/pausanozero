// ======================= PAUSA NO ZERO (@pausanozero) · motor 2D do loop =======================
// cada vídeo é UM loop de 4 s (120 quadros a 30 fps), com UM item e UMA categoria. O impacto cai cravado num quadro:
// é o único quadro com "0 ms" e, nele, a tela vira a CARTA colecionável do episódio (pra printar e guardar na coleção)
const CW = 1080, CH = 1920, FPS = 30, PAU_C = 4, PAU_NF = PAU_C*FPS;
const HF = '"Arial Narrow", Arial, sans-serif', PFONT = '"PNZ", ' + HF;
const PAU_INK = '#1B1530', PAU_Y = '#FFD21E', PAU_PINK = '#FF3D7F', PAU_CY = '#2EE8F0', PAU_GRN = '#2EE86A', PAU_ORA = '#FF8A1E', PAU_PUR = '#7B3DFF', PAU_LIL = '#B9AEE6';
const PAU_SHD = 'rgba(14,8,32,0.55)';
// as 6 categorias (dificuldade = raridade da carta): nome, cor, cor escura, texto escuro por cima?
const PAU_CATS = [['COMUM', '#D4CEF0', '#7A71A3', true], ['INCOMUM', '#2EE86A', '#0E8A44', true], ['RARA', '#4F8CFF', '#1A3FA8', false],
  ['ÉPICA', '#C06BFF', '#6A1FB0', false], ['LENDÁRIA', '#FFB020', '#C25E00', true], ['MÍTICA', '#FF3D7F', '#A3123C', false]];
const PAU_NCAT = PAU_CATS.length;
// os truques: cada carta tem a SUA combinação (ep.trq), pra nunca ficar no mesmo padrão. Os de "rota" mudam o caminho da queda (no máximo um por carta)
const PAU_TRQ = {finta: {nome: 'FINTA'}, treme: {nome: 'TREMIDA'}, apagao: {nome: 'APAGÃO'}, freio: {nome: 'FREIO', rota: 1}, sumico: {nome: 'SUMIÇO'},
  volta: {nome: 'VAI E VOLTA', rota: 1}, glitch: {nome: 'GLITCH'}, quica: {nome: 'QUICA', rota: 1}, zigue: {nome: 'ZIGUE-ZAGUE'}, zoom: {nome: 'ZOOM'}, sosia: {nome: 'SÓSIA'}};
// o caminho da queda: [tempo (em "ponteiros" da categoria), progresso 0..1]; progresso 1 = encostou na água. A última reta sempre anda na velocidade da categoria
const PAU_PATH = {base: [[0, 0], [1, 1]], freio: [[0, 0], [0.45, 0.45], [0.8, 0.5], [1.25, 1]], volta: [[0, 0], [0.85, 0.85], [1.1, 0.12], [1.98, 1]], quica: [[0, 0], [0.55, 0.62], [0.95, 0.42], [1.35, 1]]};
// a categoria define a velocidade: o "ponteiro" vai de 0,90 s na Comum a 0,30 s na Mítica (3x mais rápido)
function pauDiff(C){ const tf = Math.round(90*Math.pow(1/3, (C - 1)/(PAU_NCAT - 1)))/100; return {tf, vel: 0.9/tf}; }
// o ciclo: segura → solta (Tl) → impacto (Ti, num quadro) → descarga (Tf) → a luva volta com outro (Te) e o loop fecha sem emenda
function pauTimes(ep){ const B = pauDiff(ep.cat), trq = (ep.trq || []).filter(k => PAU_TRQ[k]), rota = trq.find(k => PAU_TRQ[k].rota) || 'base', P = PAU_PATH[rota], L = B.tf*P[P.length - 1][0];
  const hold = Math.max(0.6, Math.min(ep.hold, 1.85 - L)), fi = Math.round((hold + L)*FPS), Ti = fi/FPS, Tl = Ti - L;
  const D = Object.assign({}, B, {trq, rota, tricks: trq.map(k => PAU_TRQ[k].nome)}); trq.forEach(k => D[k] = true);
  const T = {D, fi, Ti, Tl, tf: B.tf, L, K: P.map(([t, p]) => [Tl + t*B.tf, p]), Tf: Ti + 0.95, Te: PAU_C - 0.62};
  // glitch: 3 falhas rápidas na queda (a última pertinho do zero), nenhuma no quadro do impacto
  if (D.glitch) T.gw = [0.3, 0.6, 0.84].map((f, i) => { const c = Tl + f*L; return [c - 0.05, Math.min(c + 0.05, Ti - 1/FPS - 0.001), [0.16, -0.22, -0.12][i]*L]; }).filter(w => w[1] > w[0] + 0.01);
  // sósia: o falso chega antes e se desfaz antes de tocar a água
  if (D.sosia){ for (let u = Tl; u < Ti; u += 1/240) if (pauProg(u, T) >= 0.8){ T.ud = u; break; } if (T.ud) T.udur = Math.max(0.04, Math.min(0.14, Ti - T.ud - 1/FPS)); }
  return T; }
function pauProg(u, T){ const K = T.K; if (u <= K[0][0]) return 0; for (let i = 1; i < K.length; i++) if (u <= K[i][0]){ const [t0, p0] = K[i - 1], [t1, p1] = K[i]; return p0 + (p1 - p0)*(u - t0)/(t1 - t0); } return 1; }
const pauGlitch = (u, T) => T.gw ? T.gw.find(w => u >= w[0] && u < w[1]) || null : null;
const pauGU = (u, T) => { const w = pauGlitch(u, T); return w ? Math.min(T.Ti - 0.001, Math.max(T.Tl, u + w[2])) : u; };
const pauU = t => { const u = t - Math.floor(t/PAU_C + 1e-9)*PAU_C; return u < 0 ? 0 : u; };
function pauMs(u, T){ let o = u - T.Ti; if (o > PAU_C/2) o -= PAU_C; return Math.round(o*1000); }
// o ponteiro acompanha a queda (no vai e volta ele volta junto; no glitch ele pula junto); depois do zero segue na velocidade da categoria
function pauPtr(u, T){ if (u >= T.Te) return 1 - pauSm((u - T.Te)/0.5); if (u < T.Tl) return 0; if (u < T.Ti) return 0.5*pauProg(pauGU(u, T), T); return Math.min(1, 0.5 + (u - T.Ti)/(2*T.tf)); }
const pauTitle = ep => ['PAUSE QUANDO ' + ep.art + ' ' + ep.nome, (ep.plural ? 'CAÍREM' : 'CAIR') + ' ' + (ep.cena && typeof PAU_CENAS !== 'undefined' && PAU_CENAS[ep.cena] ? PAU_CENAS[ep.cena].onde : 'NA PRIVADA')];
const pauNum = n => String(n).padStart(3, '0'), pauDec = (x, d=2) => x.toFixed(d).replace('.', ',');
const pauCl = x => Math.max(0, Math.min(1, x)), pauSm = x => { x = pauCl(x); return x*x*(3 - 2*x); }, pauRr = (a, b) => { const s = Math.sin(a*127.1 + b*311.7)*43758.5453; return s - Math.floor(s); };
const pauBack = x => { x = pauCl(x); const c = 1.7; return 1 + (c + 1)*Math.pow(x - 1, 3) + c*Math.pow(x - 1, 2); };

// ---------------------------------------------------------------- desenho: ajudantes (G = o contexto 2D da vez)
let G = null; const PX = () => G;
function pRR(x, y, w, h, r){ const g = PX(); r = Math.min(r, w/2, h/2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pFill(fill, lw=9, ink=PAU_INK){ const g = PX(); g.fillStyle = fill; g.fill(); if (lw){ g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); } }
// "adesivo": a sombra dura (sem desfoque) deslocada pra baixo, depois a forma com contorno — a cara do perfil
function pStk(path, fill, lw=8, sd=10, shd=PAU_SHD){ const g = PX(); g.save(); g.translate(sd*0.5, sd); path(); g.fillStyle = shd; g.fill(); g.restore(); path(); pFill(fill, lw); }
function pEll(x, y, rx, ry, rot=0){ const g = PX(); g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI*2); }
function pFont(size, w='800'){ return w + ' ' + size + 'px ' + PFONT; }
function pW(s, size, w='800'){ const g = PX(); g.save(); g.font = pFont(size, w); const r = g.measureText(s).width; g.restore(); return r; }
function pFit(s, size, maxW, w='800'){ while (size > 12 && pW(s, size, w) > maxW) size -= 2; return size; }
function pTxt(s, x, y, size, col, o={}){ const g = PX(); g.save(); g.font = pFont(size, o.w || '800'); g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; if (o.a !== undefined) g.globalAlpha *= o.a;
  if (o.ls){ try { g.letterSpacing = o.ls + 'px'; } catch(e){} }
  if (o.sk){ g.translate(x, y); g.rotate(o.sk); x = 0; y = 0; }
  if (o.sh){ g.fillStyle = o.sh; g.fillText(s, x + size*0.04, y + size*0.08); }
  if (o.st){ g.lineJoin = 'round'; g.lineWidth = o.st; g.strokeStyle = o.sc || PAU_INK; g.strokeText(s, x, y); }
  if (o.glow){ g.shadowColor = o.gc || col; g.shadowBlur = o.glow; } g.fillStyle = col; g.fillText(s, x, y); g.restore(); }
function pGrad(y0, y1, stops, x0=0, x1=0){ const gr = PX().createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, c]) => gr.addColorStop(p, c)); return gr; }
function pStar(x, y, r0, r1, n, rot=0){ const g = PX(); g.beginPath(); for (let k = 0; k < n*2; k++){ const a = rot + k*Math.PI/n, r = k % 2 ? r0 : r1; g.lineTo(x + r*Math.cos(a), y + r*Math.sin(a)); } g.closePath(); }
// a gema da categoria (cor da categoria, lapidada)
function pGem(x, y, r, C, a=1){ const g = PX(), [nm, c, c2] = PAU_CATS[C - 1]; g.save(); g.globalAlpha *= a;
  const path = () => { g.beginPath(); g.moveTo(x - r, y - r*0.22); g.lineTo(x - r*0.55, y - r*0.78); g.lineTo(x + r*0.55, y - r*0.78); g.lineTo(x + r, y - r*0.22); g.lineTo(x, y + r*0.95); g.closePath(); };
  path(); const gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.25, c); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill();
  g.save(); path(); g.clip(); g.strokeStyle = 'rgba(27,21,48,0.45)'; g.lineWidth = Math.max(1.5, r*0.07);
  g.beginPath(); g.moveTo(x - r, y - r*0.22); g.lineTo(x + r, y - r*0.22); g.moveTo(x - r*0.55, y - r*0.78); g.lineTo(x - r*0.3, y - r*0.22); g.lineTo(x, y + r*0.95); g.lineTo(x + r*0.3, y - r*0.22); g.lineTo(x + r*0.55, y - r*0.78);
  g.moveTo(x - r*0.3, y - r*0.22); g.lineTo(x, y - r*0.78); g.lineTo(x + r*0.3, y - r*0.22); g.stroke();
  g.beginPath(); g.moveTo(x - r*0.5, y - r*0.7); g.lineTo(x - r*0.12, y - r*0.7); g.lineTo(x - r*0.32, y - r*0.3); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill(); g.restore();
  path(); g.lineWidth = Math.max(2, r*0.16); g.strokeStyle = PAU_INK; g.lineJoin = 'round'; g.stroke(); g.restore(); }
// a marca: um "0" amarelo com o pause dentro
function pLogoIcon(x, y, r, glow=0){ const g = PX(); g.save(); if (glow){ g.shadowColor = PAU_Y; g.shadowBlur = glow; } pEll(x, y, r, r); pFill(PAU_Y, r*0.16); g.restore(); pEll(x, y, r*0.62, r*0.62); pFill(PAU_INK, 0);
  g.fillStyle = PAU_Y; pRR(x - r*0.3, y - r*0.32, r*0.2, r*0.64, r*0.06); g.fill(); pRR(x + r*0.1, y - r*0.32, r*0.2, r*0.64, r*0.06); g.fill(); }
// o troféu na cor da categoria, com a gema dela
function pTrophy(x, y, s, C){ const g = PX(), [nm, c, c2] = PAU_CATS[C - 1]; g.save(); g.translate(x, y); g.scale(s, s);
  const glow = g.createRadialGradient(0, -30, 10, 0, -30, 230); glow.addColorStop(0, 'rgba(255,210,30,0.42)'); glow.addColorStop(0.55, 'rgba(255,210,30,0.12)'); glow.addColorStop(1, 'rgba(255,210,30,0)');
  g.fillStyle = glow; for (let k = 0; k < 12; k++){ g.save(); g.translate(0, -30); g.rotate(k*Math.PI/6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, -230); g.lineTo(34, -230); g.closePath(); g.fill(); g.restore(); }
  const metal = () => { const gr = g.createLinearGradient(-100, 0, 100, 0); gr.addColorStop(0, c2); gr.addColorStop(0.35, c); gr.addColorStop(0.55, '#FFFFFF'); gr.addColorStop(0.7, c); gr.addColorStop(1, c2); return gr; };
  const cup = () => { g.beginPath(); g.moveTo(-96, -120); g.lineTo(96, -120); g.bezierCurveTo(96, -10, 62, 40, 0, 52); g.bezierCurveTo(-62, 40, -96, -10, -96, -120); g.closePath(); };
  [-1, 1].forEach(d => { g.beginPath(); g.ellipse(d*96, -62, 50, 44, 0, d < 0 ? Math.PI*0.5 : -Math.PI*0.5, d < 0 ? Math.PI*1.5 : Math.PI*0.5); g.lineWidth = 34; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 18; g.strokeStyle = c; g.stroke(); });
  pStk(() => { g.beginPath(); g.rect(-20, 46, 40, 58); }, metal(), 8, 8);
  pStk(() => pRR(-92, 100, 184, 54, 14), PAU_INK, 0, 10); pRR(-70, 112, 140, 30, 8); pFill(c, 0);
  pStk(cup, metal(), 10, 12);
  pRR(-96, -128, 192, 22, 11); pFill(c2, 8);
  g.save(); cup(); g.clip(); g.globalAlpha = 0.5; pEll(-48, -70, 16, 48, 0.1); pFill('#FFFFFF', 0); g.restore();
  g.restore();
  pGem(x, y - 46*s, 40*s, C);
  [[-150, -150, 22], [150, -120, 16], [-120, 60, 12], [140, 40, 18]].forEach(([dx, dy, r]) => { pStar(x + dx*s, y + dy*s, r*0.3*s, r*s, 4, 0); pFill('#FFFFFF', 0); });
}

// ---------------------------------------------------------------- o cenário "privada": parede de azulejo, piso, a privada, a água
const PAU_WX = 540, PAU_WY = 1000, PAU_WRX = 168, PAU_WRY = 60;   // a superfície da água (onde o impacto acontece)
function pauDrawBathroom(){ const g = PX();
  g.fillStyle = pGrad(0, CH, [[0, '#56E8C9'], [0.55, '#25B8DA'], [1, '#2A86E8']]); g.fillRect(-60, -160, CW + 120, CH + 220);
  g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 5; for (let x = -60; x < CW + 60; x += 110){ g.beginPath(); g.moveTo(x, -160); g.lineTo(x, 1150); g.stroke(); } for (let y = -70; y < 1150; y += 110){ g.beginPath(); g.moveTo(-60, y); g.lineTo(CW + 60, y); g.stroke(); }
  g.save(); g.globalAlpha = 0.12; g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(80, -160); g.lineTo(260, -160); g.lineTo(-40, 1150); g.lineTo(-220, 1150); g.fill(); g.restore();
  const rg = g.createRadialGradient(540, 820, 40, 540, 820, 620); rg.addColorStop(0, 'rgba(255,255,255,0.42)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 200, CW, 1100);
  g.fillStyle = pGrad(1150, CH, [[0, '#FF7BB5'], [1, '#B84BE0']]); g.fillRect(-60, 1150, CW + 120, CH);
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 5; for (let k = -8; k <= 8; k++){ g.beginPath(); g.moveTo(540 + k*70, 1150); g.lineTo(540 + k*260, CH); g.stroke(); } for (let y = 1150, d = 40; y < CH; y += d, d *= 1.35){ g.beginPath(); g.moveTo(-60, y); g.lineTo(CW + 60, y); g.stroke(); }
  g.fillStyle = PAU_INK; g.fillRect(-60, 1144, CW + 120, 12);
  pRR(860, 830, 120, 16, 8); pFill('#C8D2DC', 6); pRR(878, 800, 84, 120, 30); pFill('#FFFFFF', 8); pEll(920, 860, 24, 52); pFill('#E8EEF2', 6); g.fillStyle = '#FFFFFF'; g.fillRect(880, 900, 80, 70); g.strokeStyle = PAU_INK; g.lineWidth = 6; g.strokeRect(880, 900, 80, 70);
  pRR(70, 1010, 120, 135, 18); pFill('#FF8A3D', 8); [[-40, -70, -0.5], [0, -95, 0], [40, -70, 0.5], [-20, -45, -0.25], [22, -48, 0.3]].forEach(([dx, dy, a]) => { pEll(130 + dx*0.8, 1010 + dy*0.75, 22, 48, a); pFill('#3FD26A', 7); });
}
function pauDrawDecor(ep){ if (ep.evento !== 'natal26') return; const g = PX();
  g.beginPath(); g.moveTo(-40, 470); for (let x = -40; x <= CW + 40; x += 20) g.lineTo(x, 470 + 60*Math.sin(Math.PI*((x + 40) % 380)/380)); g.lineWidth = 5; g.strokeStyle = '#1F5E2E'; g.stroke();
  const cols = ['#FF3B30', PAU_Y, '#2EE86A', PAU_CY, PAU_PINK];
  for (let k = 0, x = -20; x <= CW + 40; x += 76, k++){ const y = 470 + 60*Math.sin(Math.PI*((x + 40) % 380)/380); g.save(); g.translate(x, y + 6); g.rotate(0.2*Math.sin(k)); g.shadowColor = cols[k % 5]; g.shadowBlur = 24; pEll(0, 16, 13, 19); pFill(cols[k % 5], 5); g.restore(); pRR(x - 8, y - 4, 16, 14, 4); pFill('#8A8FA0', 4); } }
function pauDrawHat(ep){ if (ep.evento !== 'natal26') return; const g = PX(); g.save(); g.translate(920, 808); g.scale(0.62, 0.62); g.rotate(0.18);
  g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(-10, -150, 70, -120); g.quadraticCurveTo(40, -60, 70, 0); g.closePath(); pFill('#E8323C', 8);
  pRR(-84, -16, 168, 36, 18); pFill('#FFFFFF', 8); pEll(76, -124, 22, 22); pFill('#FFFFFF', 8); g.restore(); }
function pauDrawToiletBack(){ const g = PX(), x = PAU_WX;
  pRR(x - 175, 555, 350, 120, 28); pFill('#FFFFFF'); pRR(x - 185, 540, 370, 34, 16); pFill('#F2F4FF'); pEll(x + 90, 557, 26, 10); pFill('#C8D2E8', 6);
  pEll(x, 790, 205, 205); pFill('#FFFFFF'); pEll(x, 800, 160, 168); pFill('#F0F2FA', 6);
  g.beginPath(); g.moveTo(x - 228, PAU_WY); g.bezierCurveTo(x - 228, PAU_WY + 120, x - 120, PAU_WY + 150, x - 95, PAU_WY + 175); g.lineTo(x + 95, PAU_WY + 175); g.bezierCurveTo(x + 120, PAU_WY + 150, x + 228, PAU_WY + 120, x + 228, PAU_WY); g.closePath(); pFill('#FFFFFF');
  g.save(); g.globalAlpha = 0.5; g.beginPath(); g.moveTo(x + 120, PAU_WY + 40); g.bezierCurveTo(x + 190, PAU_WY + 60, x + 170, PAU_WY + 120, x + 95, PAU_WY + 160); g.lineWidth = 14; g.strokeStyle = '#D8DEF0'; g.stroke(); g.restore();
  pEll(x, PAU_WY, 245, 98); pFill('#FF8FC0'); pEll(x, PAU_WY - 6, 225, 82); pFill('#FFB3D6', 0);
  pEll(x, PAU_WY + 6, PAU_WRX + 14, PAU_WRY + 12); pFill('#FFFFFF', 8);
  pEll(x, PAU_WY + 4, PAU_WRX, PAU_WRY); const wg = g.createLinearGradient(0, PAU_WY - PAU_WRY, 0, PAU_WY + PAU_WRY); wg.addColorStop(0, '#9FF3FF'); wg.addColorStop(1, '#1FA6E8'); pFill(wg, 6); }
function pauDrawWaterShine(u){ const g = PX(), ph = u*Math.PI*2/PAU_C*2; g.save(); pEll(PAU_WX, PAU_WY + 4, PAU_WRX, PAU_WRY); g.clip(); g.globalAlpha = 0.55; g.strokeStyle = '#FFFFFF'; g.lineWidth = 7; g.lineCap = 'round';
  [[-90, -18, 60], [30, -30, 40], [80, 10, 30]].forEach(([dx, dy, w]) => { const s = 6*Math.sin(ph + dx); g.beginPath(); g.moveTo(PAU_WX + dx - w/2 + s, PAU_WY + dy); g.lineTo(PAU_WX + dx + w/2 + s, PAU_WY + dy); g.stroke(); }); g.restore(); }

// ---------------------------------------------------------------- os objetos (desenhados com a "base" em (x, y), tamanho s)
function pauDrawObj(k, x, y, s, rot, u, st={}){ const g = PX(); g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s*(st.sx || 1), s*(st.sy || 1));
  if (k === 'coco' || k === 'cocoG' || k === 'cocoOuro'){ const gold = k === 'cocoOuro', br = gold ? '#F0B400' : '#8E4B1F', hi = gold ? '#FFF1A8' : '#C0702F';
    [[0, -38, 78, 40], [0, -88, 60, 34], [4, -130, 40, 28]].forEach(([dx, dy, rx, ry]) => { pEll(dx, dy, rx, ry); pFill(br); g.save(); g.globalAlpha = 0.7; pEll(dx - rx*0.35, dy - ry*0.35, rx*0.35, ry*0.28, -0.3); pFill(hi, 0); g.restore(); });
    g.beginPath(); g.moveTo(-8, -150); g.quadraticCurveTo(10, -185, 26, -172); g.quadraticCurveTo(16, -158, 18, -142); g.closePath(); pFill(br);
    [-24, 22].forEach(dx => { pEll(dx, -92, 15, 19); pFill('#FFFFFF', 6); pEll(dx + 3, -88, 7, 9); pFill(PAU_INK, 0); pEll(dx + 6, -94, 3, 3); pFill('#FFFFFF', 0); });
    g.beginPath(); g.arc(0, -66, 20, 0.15*Math.PI, 0.85*Math.PI); g.lineWidth = 7; g.strokeStyle = PAU_INK; g.lineCap = 'round'; g.stroke();
    if (gold){ [[-92, -150, 16], [96, -120, 12], [70, -196, 10], [-70, -40, 9]].forEach(([dx, dy, r]) => { pStar(dx, dy, r*0.3, r, 4, 0); pFill('#FFFFFF', 3); }); }
    if (k === 'cocoG'){ g.save(); g.strokeStyle = 'rgba(70,160,40,0.7)'; g.lineWidth = 6; g.lineCap = 'round'; [[-50, -175], [0, -205], [50, -178]].forEach(([dx, dy], i) => { g.beginPath(); g.moveTo(dx, dy); g.bezierCurveTo(dx - 14, dy - 20, dx + 14, dy - 34, dx, dy - 54); g.stroke(); }); g.restore(); } }
  else if (k === 'bola'){ g.beginPath(); g.arc(0, -178, 14, Math.PI*0.9, Math.PI*2.1); g.lineWidth = 6; g.strokeStyle = '#C9A227'; g.stroke();
    const bg2 = g.createRadialGradient(-24, -100, 8, 0, -72, 76); bg2.addColorStop(0, '#FF8A8A'); bg2.addColorStop(0.5, '#E8323C'); bg2.addColorStop(1, '#9A1020'); pEll(0, -72, 72, 72); pFill(bg2);
    g.save(); pEll(0, -72, 72, 72); g.clip(); g.fillStyle = PAU_Y; g.fillRect(-80, -86, 160, 26); g.fillStyle = '#FFFFFF'; for (let q = -3; q <= 3; q++){ pEll(q*22, -73, 5, 5); g.fill(); } g.restore();
    pEll(0, -72, 72, 72); g.lineWidth = 8; g.strokeStyle = PAU_INK; g.stroke(); pRR(-20, -160, 40, 22, 6); pFill('#E0B83A', 6); pEll(-30, -104, 14, 22, 0.6); pFill('rgba(255,255,255,0.65)', 0); }
  else if (k === 'escova'){ g.save(); g.rotate(0.25); pRR(-14, -210, 28, 200, 14); pFill('#2EE8F0'); pRR(-8, -200, 8, 150, 4); pFill('rgba(255,255,255,0.5)', 0);
    pRR(-22, -262, 44, 64, 12); pFill('#FFFFFF'); for (let q = 0; q < 4; q++){ pRR(-18 + q*10, -296, 7, 36, 3); pFill('#7FB8FF', 3); }
    g.beginPath(); g.moveTo(-26, -300); g.bezierCurveTo(-10, -330, 20, -320, 28, -300); g.bezierCurveTo(10, -310, -6, -296, -26, -300); pFill('#FFFFFF', 6); g.restore(); }
  else if (k === 'sabonete'){ pRR(-72, -76, 144, 76, 30); pFill('#FF9EC7'); pRR(-58, -66, 116, 18, 9); pFill('rgba(255,255,255,0.55)', 0); pEll(0, -38, 34, 14); g.lineWidth = 4; g.strokeStyle = 'rgba(27,21,48,0.25)'; g.stroke();
    [[-50, -100, 16], [10, -112, 22], [52, -96, 12], [-14, -138, 10]].forEach(([dx, dy, r]) => { pEll(dx, dy, r, r); pFill('rgba(220,245,255,0.85)', 4); pEll(dx - r*0.35, dy - r*0.35, r*0.25, r*0.25); pFill('#FFFFFF', 0); }); }
  else if (k === 'peruca'){ const hc = '#FF8A1E'; [[0, -150, 46], [-50, -128, 40], [50, -128, 40], [-72, -84, 34], [72, -84, 34], [-34, -100, 38], [34, -100, 38], [0, -108, 40], [-66, -44, 28], [66, -44, 28]].forEach(([dx, dy, r]) => { pEll(dx, dy, r, r); pFill(hc, 7); });
    g.strokeStyle = 'rgba(255,230,160,0.8)'; g.lineWidth = 5; g.lineCap = 'round'; [[-20, -170, 10, -140], [30, -150, 46, -126], [-56, -120, -40, -96]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c)/2 + 10, (b + d)/2, c, d); g.stroke(); }); }
  else if (k === 'chinelo'){ g.save(); g.rotate(-0.3); pEll(0, -96, 52, 98); pFill('#FFD21E'); pEll(0, -100, 44, 88); pFill('#2E8BFF', 0); pEll(-8, -130, 16, 34, -0.2); pFill('rgba(255,255,255,0.35)', 0);
    g.lineCap = 'round'; [[-40, -60], [40, -60]].forEach(([x2, y2]) => { g.beginPath(); g.moveTo(0, -160); g.lineTo(x2, y2); g.lineWidth = 20; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 11; g.strokeStyle = '#2EE86A'; g.stroke(); }); pEll(0, -160, 9, 9); pFill('#2EE86A', 5); g.restore(); }
  else if (k === 'controle'){ g.save(); g.rotate(0.15); pRR(-36, -210, 72, 210, 20); pFill('#2A2A35'); pEll(0, -180, 12, 12); pFill('#FF3B30', 4);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++){ pEll(-20 + c*20, -140 + r*24, 7, 7); pFill('#8A8FA0', 3); }
    [['#2EE86A', -18], ['#FFD21E', 0], ['#2E8BFF', 18]].forEach(([cc, dx]) => { pRR(dx - 7, -36, 14, 10, 4); pFill(cc, 3); }); g.restore(); }
  else if (k === 'oculos'){ [-48, 48].forEach(dx => { pEll(dx, -70, 40, 34); pFill('rgba(170,230,255,0.55)', 11); g.save(); pEll(dx, -70, 40, 34); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(dx - 20, -86); g.lineTo(dx - 4, -100); g.stroke(); g.restore(); });
    g.beginPath(); g.arc(0, -66, 14, Math.PI*1.1, Math.PI*1.9); g.lineWidth = 10; g.strokeStyle = PAU_INK; g.stroke(); [-1, 1].forEach(d => { g.beginPath(); g.moveTo(d*88, -76); g.lineTo(d*112, -96); g.lineWidth = 10; g.stroke(); });
    if (st.crack){ g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, -96); g.lineTo(50, -70); g.lineTo(36, -56); g.moveTo(50, -70); g.lineTo(68, -64); g.stroke(); } }
  else if (k === 'chave'){ g.save(); g.rotate(-0.2); pRR(-12, -120, 24, 120, 6); pFill('#C8D2DC'); g.fillStyle = PAU_INK; [[-12, -96], [-12, -70], [-12, -40]].forEach(([x0, y0]) => { g.fillRect(x0, y0, 9, 10); });
    pRR(-44, -214, 88, 100, 30); pFill('#20222A'); pEll(0, -164, 20, 20); pFill('#C8D2DC', 5); pRR(-26, -134, 52, 10, 5); pFill('#3A3F4C', 0); g.restore(); }
  else if (k === 'alianca'){ g.beginPath(); g.ellipse(0, -66, 56, 60, 0, 0, Math.PI*2); g.lineWidth = 34; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 22; g.strokeStyle = '#FFD21E'; g.stroke();
    g.beginPath(); g.ellipse(-6, -70, 50, 54, 0, Math.PI*1.1, Math.PI*1.5); g.lineWidth = 6; g.strokeStyle = '#FFF6C8'; g.stroke(); pGemSm(0, -142, 24, '#9BF2FF'); }
  else if (k === 'fone'){ g.save(); g.rotate(0.35); pRR(-15, -120, 30, 120, 15); pFill('#FFFFFF'); pEll(0, -134, 44, 40); pFill('#FFFFFF'); pEll(10, -134, 20, 18); pFill('#3A3F4C', 5); pEll(-18, -148, 8, 12, -0.4); pFill('rgba(200,210,230,0.9)', 0); pRR(-8, -18, 16, 12, 4); pFill('#C8D2DC', 3); g.restore(); }
  else if (k === 'papel'){ const wet = st.wet || 0; pRR(-74, -100, 148, 100, 28); pFill(wet > 0.5 ? '#D8DCE6' : '#FFFFFF'); pEll(-54, -50, 22, 48); pFill('#F0F2F6', 6); pEll(-54, -50, 10, 20); pFill('#B08A5A', 5);
    g.strokeStyle = 'rgba(27,21,48,0.2)'; g.lineWidth = 4; [-6, 26, 56].forEach(xx => { g.beginPath(); g.moveTo(xx, -94); g.lineTo(xx, -6); g.stroke(); }); g.beginPath(); g.moveTo(74, -30); g.quadraticCurveTo(100, -10, 90, 10); g.lineTo(60, 4); g.closePath(); pFill('#FFFFFF', 6); }
  else if (k === 'pizza'){ g.beginPath(); g.moveTo(-86, -52); g.lineTo(86, -52); g.lineTo(0, -230); g.closePath(); pFill('#FFC85A'); pRR(-96, -62, 192, 44, 22); pFill('#D9944F');
    [[-30, -94, 16], [26, -110, 15], [0, -160, 13], [-12, -76, 10]].forEach(([dx, dy, r]) => { pEll(dx, dy, r, r); pFill('#E8323C', 5); }); g.beginPath(); g.moveTo(40, -60); g.quadraticCurveTo(48, -20, 36, -6); g.lineWidth = 9; g.strokeStyle = '#FFC85A'; g.lineCap = 'round'; g.stroke(); }
  else if (k === 'cueca'){ g.beginPath(); g.moveTo(-84, -128); g.lineTo(84, -128); g.lineTo(76, -62); g.quadraticCurveTo(40, -48, 20, -24); g.lineTo(-20, -24); g.quadraticCurveTo(-40, -48, -76, -62); g.closePath(); pFill('#4F8CFF');
    pRR(-88, -154, 176, 30, 12); pFill('#FFFFFF'); g.fillStyle = '#FF3D7F'; g.fillRect(-84, -142, 168, 6);
    [[-44, -96], [0, -84], [44, -96], [-20, -56], [24, -60]].forEach(([dx, dy]) => { g.save(); g.translate(dx, dy); g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-14, -6, -8, -16, 0, -8); g.bezierCurveTo(8, -16, 14, -6, 0, 6); g.fillStyle = '#FF3D7F'; g.fill(); g.restore(); }); }
  else if (k === 'olho'){ const eg = g.createRadialGradient(-20, -104, 10, 0, -80, 80); eg.addColorStop(0, '#FFFFFF'); eg.addColorStop(1, '#E6E0F0'); pEll(0, -80, 74, 74); pFill(eg);
    g.strokeStyle = 'rgba(232,50,60,0.55)'; g.lineWidth = 3; [[-70, -70, -40, -76], [-64, -110, -42, -96], [66, -50, 40, -66]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c)/2, (b + d)/2 + 8, c, d); g.stroke(); });
    pEll(14, -78, 34, 34); pFill('#2EE86A', 6); pEll(16, -78, 16, 16); pFill(PAU_INK, 0); pEll(6, -90, 7, 7); pFill('#FFFFFF', 0); }
  else if (k === 'celular'){ pRR(-52, -180, 104, 180, 20); pFill('#20222A'); pRR(-42, -170, 84, 160, 12); const sg = g.createLinearGradient(0, -170, 0, -10); sg.addColorStop(0, '#7B3DFF'); sg.addColorStop(1, '#FF3D7F'); pFill(sg, 0);
    pRR(-16, -166, 32, 8, 4); pFill('#0A0A0E', 0); pTxt('21:57', 0, -122, 34, '#FFFFFF'); pRR(-26, -40, 52, 10, 5); pFill('rgba(255,255,255,0.7)', 0);
    if (st.crack){ g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; for (let q = 0; q < 9; q++){ let px = 10, py = -110; g.beginPath(); g.moveTo(px, py); for (let w = 0; w < 4; w++){ px += Math.cos(q*0.7 + w*0.3)*16; py += Math.sin(q*0.7 + w*0.4)*20; g.lineTo(px, py); } g.stroke(); } } }
  else if (k === 'dentadura'){ const op = st.open || 0;
    [[-1, -70 - 18*op], [1, -40]].forEach(([d, yy]) => { g.save(); g.translate(0, yy); if (d < 0) g.scale(1, -1);
      g.beginPath(); g.ellipse(0, 0, 80, 34, 0, 0, Math.PI); g.lineTo(-80, 0); g.closePath(); pFill('#FF7A9A');
      for (let q = 0; q < 7; q++){ const xx = -66 + q*22; pRR(xx - 10, -26, 20, 30, 6); pFill('#FFFFFF', 5); } g.restore(); }); }
  else if (k === 'patinho'){ pEll(0, -50, 70, 48); pFill('#FFD21E'); pEll(-8, -60, 34, 18, -0.3); pFill('#FFE680', 0); pEll(34, -112, 40, 38); pFill('#FFD21E');
    g.beginPath(); g.moveTo(66, -112); g.quadraticCurveTo(104, -110, 96, -96); g.quadraticCurveTo(80, -92, 64, -100); g.closePath(); pFill(PAU_ORA, 7); pEll(44, -122, 9, 11); pFill(PAU_INK, 0); pEll(47, -126, 3, 3); pFill('#FFFFFF', 0);
    g.beginPath(); g.moveTo(-70, -60); g.quadraticCurveTo(-100, -84, -78, -98); g.quadraticCurveTo(-74, -76, -56, -74); pFill('#FFD21E', 7); }
  else if (k === 'peixe'){ const w = st.wig || 0; g.beginPath(); g.moveTo(-60, -40); g.lineTo(-104, -70 + 12*w); g.lineTo(-100, -12 + 12*w); g.closePath(); pFill('#FF7A1A');
    pEll(0, -40, 66, 40); pFill('#FF8A2A'); pEll(-6, -54, 30, 12, -0.2); pFill('#FFB066', 0); g.beginPath(); g.moveTo(-10, -78); g.quadraticCurveTo(10, -104, 30, -78); pFill('#FF7A1A', 7);
    pEll(32, -48, 13, 13); pFill('#FFFFFF', 6); pEll(35, -48, 6, 7); pFill(PAU_INK, 0); g.beginPath(); g.arc(52, -30, 8, 0.2, 2.6); g.lineWidth = 5; g.strokeStyle = PAU_INK; g.stroke(); }
  else if (typeof PAU_XOBJ !== 'undefined' && PAU_XOBJ[k]) PAU_XOBJ[k](g, st, u);
  g.restore(); }
// a luva amarela de borracha (desce de cima, segura, solta)
function pauDrawGlove(x, y, open){ const g = PX(); g.save(); g.translate(x, y);
  pRR(-46, -900, 92, 840, 30); pFill('#FFD21E'); pRR(-56, -120, 112, 44, 18); pFill('#FFB800');
  pRR(-58, -88, 116, 90, 34); pFill('#FFD21E');
  [[-1, -0.28 - 0.5*open], [1, 0.28 + 0.5*open]].forEach(([d, a]) => { g.save(); g.translate(d*32, -6); g.rotate(a); pRR(-14, -4, 28, 64, 14); pFill('#FFD21E'); g.restore(); });
  g.save(); g.globalAlpha = 0.6; pRR(-30, -76, 18, 60, 9); pFill('#FFF2A6', 0); g.restore(); g.restore(); }
const pauSize = k => k === 'cocoG' ? 1.12 : k === 'bola' ? 0.86 : k === 'escova' || k === 'controle' ? 0.74 : 0.82;
const PAU_BOIA = ['patinho', 'peixe', 'bola', 'papel', 'peruca', 'chinelo', 'cueca', 'pizza'];
const pauFloats = k => PAU_BOIA.includes(k);

// ---------------------------------------------------------------- um ciclo: a luva segura, solta, o item cai, PLOFT, descarga, a luva volta com outro
function pauDrawCycle(u, ep, T){ const g = PX(), D = T.D, k = ep.obj, yh = 560, yw = PAU_WY + 4, sz = pauSize(k), W = Math.PI*2/PAU_C;
  const amp = 1 + 0.9*(u < T.Tl ? pauSm((u - (T.Tl - 0.5))/0.5) : 0);
  const held = u < T.Tl || u >= T.Te, wob = held ? 8*amp*Math.sin(u*W*5) : 0;
  let fake = 0, fakeOpen = 0; if (D.finta){ const fk = T.Tl - 0.5; if (u > fk && u < fk + 0.32){ const p = Math.sin(Math.PI*(u - fk)/0.32); fake = 90*p; fakeOpen = 0.35*p; } }
  let gy; if (u >= T.Te) gy = yh - (1 - pauBack((u - T.Te)/0.5))*900; else if (u < T.Tl) gy = yh; else gy = yh - pauSm((u - T.Tl - 0.18)/0.45)*950;
  const open = !held ? pauSm((u - T.Tl)/0.08) : fakeOpen;
  if (held){ pauDrawObj(k, PAU_WX + wob, gy + 150 + fake, sz, wob*0.004, u); }
  else if (u < T.Ti){ const F = pauFall(u, ep, T); if (F.dec) pauDrawFaller(k, F.dec, sz, u); if (F.vis) pauDrawFaller(k, F, sz, u); if (F.rim) pauDrawRimHit(F.rim); }
  else pauDrawInWater(u, ep, T, sz);
  g.save(); if (!(typeof PAU_NOCLIP !== 'undefined' && PAU_NOCLIP)){ g.beginPath(); g.rect(-200, 512, CW + 400, 2400); g.clip(); } pauDrawGlove(PAU_WX + wob*0.6, gy + 150 + fake - 190*sz - 8, open); g.restore();   // no vídeo, a luva sai de trás do quadro do título; no jogo (sem título), ela vem lá de cima
}
// onde o item está durante a queda (e o sósia, se tiver)
function pauFall(u, ep, T){ const D = T.D, uu = pauGU(u, T), p = pauProg(uu, T), y0 = 710, yw = PAU_WY + 4, side = ep.num % 2 ? 1 : -1;
  const o = {p, x: PAU_WX, y: y0 + (yw - y0)*p*p, rot: 0.15*p, s: p, vis: !(D.sumico && T.Ti - u < 0.15)};
  if (D.quica){ const a = T.Tl + 0.55*T.tf, x1 = PAU_WX + side*196, yr = PAU_WY - 16;
    if (uu < a){ const q = (uu - T.Tl)/(0.55*T.tf); o.x = x1; o.y = y0 + (yr - y0)*q*q; o.rot = side*0.35*q; o.s = q; }
    else { const s = pauCl((uu - a)/(0.8*T.tf)), h = 210; o.x = x1 + (PAU_WX - x1)*s; o.y = yr + (yw - yr)*s - 4*h*s*(1 - s); o.rot = side*(0.35 + (Math.PI*2 - 0.35)*s); o.s = s > 0.5 ? (s - 0.5)*2 : 0; if (uu - a < 0.18) o.rim = {x: x1, y: yr, t: (uu - a)/0.18}; } }
  if (D.zigue){ const a = 1 - p, ph = p*Math.PI*3.2 + ep.num; o.x += 170*a*Math.sin(ph); o.rot += 0.5*a*Math.cos(ph); }
  if (D.treme) o.x += 12*Math.sin(u*70);
  if (D.sosia && T.ud){ o.x -= side*90*(1 - p); const pd = Math.min(1, pauProg(uu, T)/0.8), dis = u >= T.ud ? (u - T.ud)/T.udur : 0;
    if (dis < 1) o.dec = {x: PAU_WX + side*(90 + 60*pd), y: y0 + (yw - y0)*pd*pd, rot: -0.15*pd, s: pd, vis: true, dis}; }
  return o; }
function pauDrawFaller(k, o, sz, u){ const g = PX(), p = pauCl(o.s);
  if (o.dis){ g.save(); g.globalAlpha = 1 - o.dis; pauDrawObj(k, o.x, o.y, sz*(1 - 0.3*o.dis), o.rot, u, {}); g.restore();
    for (let q = 0; q < 16; q++){ const a = pauRr(q, 5)*Math.PI*2, r = 40 + 160*o.dis*pauRr(q, 6), s2 = 10 + 14*pauRr(q, 7); g.save(); g.globalAlpha = 1 - o.dis; g.fillStyle = q % 3 ? PAU_CY : PAU_PINK; g.fillRect(o.x + r*Math.cos(a) - s2/2, o.y - 90*sz + r*Math.sin(a) - s2/2, s2, s2); g.restore(); } return; }
  g.save(); g.globalAlpha = 0.6; g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.lineCap = 'round';
  [-40, 0, 40].forEach(dx => { g.beginPath(); g.moveTo(o.x + dx, o.y - 200*sz - 30 - 60*p); g.lineTo(o.x + dx, o.y - 200*sz - 30 - 60*p - 90*p); g.stroke(); }); g.restore();
  pauDrawObj(k, o.x, o.y, sz, o.rot, u, {sy: 1 + 0.18*p, sx: 1 - 0.08*p}); }
// quica: o tranco na borda (sem respingo: não é a água!)
function pauDrawRimHit(r){ const g = PX(); g.save(); g.globalAlpha = 1 - r.t; g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.lineCap = 'round';
  for (let q = 0; q < 6; q++){ const a = Math.PI*(1.05 + q*0.18), r0 = 40 + 50*r.t, r1 = r0 + 40; g.beginPath(); g.moveTo(r.x + r0*Math.cos(a), r.y + r0*Math.sin(a)*0.6); g.lineTo(r.x + r1*Math.cos(a), r.y + r1*Math.sin(a)*0.6); g.stroke(); } g.restore(); }
// vai e volta: a fita rebobinando
function pauRewindFx(u, T){ if (!T.D.volta) return; const a = T.K[1][0], b = T.K[2][0]; if (u < a || u >= b) return; const g = PX(), f = (u - a)/(b - a);
  g.save(); g.globalAlpha = 0.16; g.fillStyle = PAU_CY; g.fillRect(-60, 520, CW + 120, 760); g.globalAlpha = 0.32; g.fillStyle = '#FFFFFF'; for (let q = 0; q < 7; q++){ const y = 540 + ((q*112 + f*900) % 740); g.fillRect(-60, y, CW + 120, 7); } g.restore();
  g.save(); g.translate(230, 800); pStk(() => pRR(-96, -54, 192, 108, 26), PAU_INK, 6, 8); g.fillStyle = '#FFFFFF'; [-44, 8].forEach(dx => { g.beginPath(); g.moveTo(dx + 44, -30); g.lineTo(dx + 44, 30); g.lineTo(dx, 0); g.closePath(); g.fill(); }); g.restore(); }
// zoom: a câmera fecha na privada até o zero e abre depois
function pauZoom(u, T){ if (!T.D.zoom || u < T.Tl) return 1; if (u <= T.Ti) return 1 + 0.42*pauSm((u - T.Tl)/T.L); return 1 + 0.42*(1 - pauSm((u - T.Ti)/0.5)); }
// glitch: a imagem rasga em faixas e duplica (pós-efeito na tela inteira da cena)
let PAU_GTMP = null;
function pauGlitchFx(u, T){ if (!pauGlitch(u, T) || typeof document === 'undefined') return; const g = PX(), cv = g.canvas, W = cv.width, H = cv.height;
  if (!PAU_GTMP) PAU_GTMP = document.createElement('canvas'); if (PAU_GTMP.width !== W || PAU_GTMP.height !== H){ PAU_GTMP.width = W; PAU_GTMP.height = H; }
  const t = PAU_GTMP.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H); t.drawImage(cv, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const sd = Math.floor(u*FPS);
  for (let q = 0; q < 9; q++){ const y = H*(0.22 + 0.5*pauRr(sd, q)), h = H*(0.01 + 0.05*pauRr(q, sd + 3)), dx = W*0.09*(pauRr(sd + q, 7) - 0.5)*2; g.drawImage(PAU_GTMP, 0, y, W, h, dx, y, W, h); }
  g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.35; g.drawImage(PAU_GTMP, W*0.014, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.55;
  for (let q = 0; q < 6; q++){ g.fillStyle = q % 2 ? PAU_CY : PAU_PINK; g.fillRect(W*pauRr(sd, q + 20), H*(0.25 + 0.45*pauRr(q + 40, sd)), W*0.06*(1 + pauRr(q, sd)), H*0.008); }
  g.restore(); }
function pauDrawInWater(u, ep, T, sz){ const g = PX(), k = ep.obj, v = u - T.Ti, yw = PAU_WY + 4, ease = 1 - Math.exp(-v*10);   // no quadro do impacto (v = 0) a base do item está exatamente na linha d'água
  const f = u >= T.Tf ? pauCl((u - T.Tf)/0.55) : 0; if (f >= 1) return;
  let x = PAU_WX, y = yw, rot = 0, st = {}, s2 = sz;
  if (pauFloats(k) && k !== 'peixe' && k !== 'sapo'){ x = PAU_WX + 10*Math.sin(v*2); st = {wet: pauCl(v/1.0)}; y = yw + 46*ease + 14*Math.sin(v*7)*Math.exp(-v*1.8); rot = 0.12*Math.sin(v*3)*Math.exp(-v*0.6); }
  else if (k === 'peixe' || k === 'sapo'){ const a = v*2.4; x = PAU_WX + 70*Math.sin(a)*ease; y = yw + 50*ease + 10*Math.cos(a)*ease; st = {wig: Math.sin(u*18)}; s2 = sz*0.9; }
  else { y = yw + 60*ease + 120*(1 - Math.exp(-v*1.5)); rot = 0.3*Math.sin(v*2)*Math.exp(-v); st = {crack: (k === 'celular' || k === 'oculos') && v > 0.02, open: k === 'dentadura' ? 0.5 + 0.5*Math.sin(v*22) : 0}; }
  if (f > 0){ const fe = pauSm(f), m = pauSm(f*2.5), ang = f*f*14; x = x*(1 - m) + (PAU_WX + 80*(1 - fe)*Math.cos(ang))*m; y += 80*fe; rot += ang*0.6; s2 *= 1 - 0.8*fe; }
  g.save(); g.beginPath(); g.rect(-200, -400, CW + 400, yw + 400); g.clip(); pauDrawObj(k, x, y, s2, rot, u, st); g.restore();
  g.save(); pEll(PAU_WX, yw, PAU_WRX, PAU_WRY); g.clip(); g.beginPath(); g.rect(-200, yw, CW + 400, 600); g.clip(); pauDrawObj(k, x, y, s2, rot, u, st);
  if (!pauFloats(k)) for (let q = 0; q < 8; q++){ const ph = (v*1.2 + pauRr(q, 3)) % 1; pEll(PAU_WX + 60*(pauRr(q, 1) - 0.5), y - 64*ph - 20, 7 + 5*pauRr(q, 2), 7 + 5*pauRr(q, 2)); pFill('rgba(255,255,255,0.7)', 3); }
  const lq = pauLiq(ep); g.globalAlpha = lq.oa; g.fillStyle = lq.ov; g.fillRect(PAU_WX - PAU_WRX, yw, PAU_WRX*2, 200); g.restore();
  pauDrawWaterShine(u);
}
// a descarga: um redemoinho na água
function pauDrawSwirl(u, T){ const f = (u - T.Tf)/0.8; if (f <= 0 || f >= 1) return; const g = PX(), yw = PAU_WY + 4, a0 = f*f*18;
  g.save(); pEll(PAU_WX, yw, PAU_WRX, PAU_WRY); g.clip(); g.globalAlpha = 0.75*Math.sin(Math.PI*f); g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.lineCap = 'round';
  for (let j = 0; j < 3; j++){ g.beginPath(); for (let a = 0; a < Math.PI*3; a += 0.12){ const r = PAU_WRX*(1 - a/(Math.PI*3.2)), aa = a + a0 + j*Math.PI*2/3; g.lineTo(PAU_WX + r*Math.cos(aa), yw + r*0.36*Math.sin(aa)); } g.stroke(); }
  g.restore(); }
// o splash: os anéis, a coroa de gotas, o letreiro do som
const PAU_SPLASH = {escova: 'SPLISH!', sabonete: 'PLOC!', peruca: 'FLOP!', chinelo: 'PLAFT!', controle: 'TCHUM!', oculos: 'CRAC!', chave: 'CLINK!', alianca: 'PLIM!', fone: 'BLUB!', papel: 'SPLOSH!', pizza: 'SPLAT!', cueca: 'FLOP!', olho: 'BLOP!', coco: 'PLOFT!', cocoG: 'BLOFT!', cocoOuro: 'PLIM!', bola: 'PLOC!', patinho: 'QUÉÉ!', celular: 'TCHIBUM!', dentadura: 'NHAC!', peixe: 'SPLASH!'};
function pauDrawSplash(u, ep, T){ const g = PX(), v = u - T.Ti; if (v < 0 || v > 1.2) return; const yw = PAU_WY + 4, seed = ep.num;
  for (let k = 0; k < 3; k++){ const w = v - k*0.12; if (w < 0) continue; const s = 0.15 + 0.85*(1 - Math.exp(-w*3.5)); g.save(); g.globalAlpha = 0.9*Math.exp(-w*2.4); pEll(PAU_WX, yw, PAU_WRX*s, PAU_WRY*s); g.lineWidth = 7; g.strokeStyle = '#FFFFFF'; g.stroke(); g.restore(); }
  if (v > 0.02) for (let k = 0; k < 22; k++){ const a = Math.PI*(0.08 + 0.84*pauRr(k, seed)), sp = 380 + 520*pauRr(seed, k), vx = Math.cos(a)*sp*(k % 2 ? 1 : -1)*0.8, vy = -Math.sin(a)*sp*1.6;
    const x = PAU_WX + vx*v, y = yw - 10 + vy*v + 0.5*2600*v*v; if (y > yw + 20) continue; const rr = (9 + 12*pauRr(k, 7))*(1 - 0.5*v);
    g.save(); g.translate(x, y); g.rotate(Math.atan2(vy + 2600*v, vx) + Math.PI/2); pEll(0, 0, rr, rr*1.6); pFill(k % 3 ? pauLiq(ep).drop : '#FFFFFF', 5); g.restore(); }
  if (v < 0.05) return;
  const p = pauBack(v/0.22)*(v > 0.85 ? Math.max(0, 1 - (v - 0.85)/0.3) : 1); if (p <= 0) return; const bx = PAU_WX + 250, by = PAU_WY - 250;
  g.save(); g.translate(bx, by); g.rotate(-0.12); g.scale(p, p); pStar(0, 0, 105, 160, 12, 0.1); pFill(PAU_Y, 10); pStar(0, 0, 80, 120, 12, 0.3); pFill(PAU_PINK, 0);
  const lab = PAU_SPLASH[ep.obj] || 'PLOFT!'; pTxt(lab, 0, 4, pFit(lab, 76, 200), '#FFFFFF', {st: 14}); g.restore();
}
// a cena inteira (fundo, privada, o ciclo, o splash), com o tranco da tela no impacto
function pauDrawScene(u, ep, T){ const g = PX(), ui = u - T.Ti, sh = ui >= 0 && ui < 0.4 ? 22*Math.exp(-ui*9) : 0;
  const z = pauZoom(u, T); g.save(); g.translate(sh*Math.sin(u*93), 90 + sh*Math.cos(u*71)); if (z !== 1){ g.translate(PAU_WX, PAU_WY); g.scale(z, z); g.translate(-PAU_WX, -PAU_WY); }
  const cena = ep.cena && typeof PAU_CENAS !== 'undefined' && PAU_CENAS[ep.cena];
  if (cena) cena.draw(u, ep); else { pauDrawBathroom(); pauDrawDecor(ep); pauDrawToiletBack(); pauDrawHat(ep); } pauDrawWaterShine(u);
  pauDrawCycle(u, ep, T); pauDrawSwirl(u, T); pauDrawSplash(u, ep, T); pauRewindFx(u, T);
  g.restore();
  if (T.D.apagao && u < T.Ti && T.Ti - u < Math.min(0.3, 0.5*T.L)){ g.save(); g.globalAlpha = Math.sin(u*90) > 0 ? 0.92 : 0.6; g.fillStyle = '#05030C'; g.fillRect(0, 600, CW, 600); g.restore(); }
  if (ui > 0 && ui < 0.15){ g.save(); g.globalAlpha = 0.28*(1 - ui/0.15); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, CW, CH); g.restore(); }
  pauGlitchFx(u, T);
}

// ---------------------------------------------------------------- a cara do perfil: topo (marca + categoria), o desafio, a régua do zero, o rodapé
function pauDrawTop(ep){ const g = PX(), C = ep.cat, [nm, c, c2, dark] = PAU_CATS[C - 1];
  pStk(() => pRR(48, 232, 452, 84, 42), PAU_Y, 7, 9); pLogoIcon(94, 274, 28); pTxt('PAUSA NO ZERO', 138, 276, 48, PAU_INK, {al: 'left'});
  if (ep.livre){ const lw = 352, lx = CW - 48 - lw, nv = PAU_NIV[C - 1]; pStk(() => pRR(lx, 232, lw, 84, 42), pGrad(0, 0, [[0, c], [1, c2]], lx, lx + lw), 7, 9);
    pTxt('NÍVEL ' + C, lx + 34, 258, 26, dark ? 'rgba(27,21,48,0.75)' : 'rgba(255,255,255,0.85)', {al: 'left', w: '700', ls: 2});
    pTxt(nv, lx + 34, 293, pFit(nv, 40, lw - 60), dark ? PAU_INK : '#FFFFFF', {al: 'left', st: dark ? 0 : 6}); return; }
  const lw = 352, lx = CW - 48 - lw; pStk(() => pRR(lx, 232, lw, 84, 42), pGrad(0, 0, [[0, c], [1, c2]], lx, lx + lw), 7, 9);
  pGem(lx + 50, 276, 30, C);
  pTxt('CATEGORIA', lx + 94, 258, 26, dark ? 'rgba(27,21,48,0.75)' : 'rgba(255,255,255,0.85)', {al: 'left', w: '700', ls: 2});
  pTxt(nm, lx + 94, 293, pFit(nm, 40, lw - 116), dark ? PAU_INK : '#FFFFFF', {al: 'left', st: dark ? 0 : 6}); }
// o tipo da carta (especial ou de evento) num selo à direita, em cima do cenário
function pauCardCols(ep){ const [nm, c, c2] = PAU_CATS[ep.cat - 1];
  if (ep.tipo === 'especial') return {frame: [[0, '#FF3D7F'], [0.25, '#FFD21E'], [0.5, '#2EE86A'], [0.75, '#2EE8F0'], [1, '#7B3DFF']], acc: PAU_Y, label: 'ESPECIAL'};
  if (ep.tipo === 'secreta') return {frame: [[0, '#2A1F00'], [0.3, '#FFD21E'], [0.5, '#FFF6C8'], [0.7, '#FFD21E'], [1, '#2A1F00']], acc: PAU_Y, label: 'SECRETA'};
  if (ep.tipo === 'evento'){ const ev = (typeof PAU_EVENTS !== 'undefined' && PAU_EVENTS[ep.evento]) || {nome: 'EVENTO', cor: '#E8323C', cor2: '#1F9E4A'}; return {frame: [[0, ev.cor], [1, ev.cor2]], acc: ev.cor, label: 'EVENTO · ' + ev.nome}; }
  return {frame: [[0, c], [1, c2]], acc: PAU_Y, label: 'NORMAL'}; }
function pauDrawType(ep){ if (ep.livre) return 0; const site = typeof PAU_SITE !== 'undefined' && PAU_SITE, normal = !ep.tipo || ep.tipo === 'normal'; if (normal && !site) return 0;
  const g = PX(), col = pauCardCols(ep), tir = site && typeof pauTiragem === 'function' ? pauTiragem(ep) + ' CÓPIAS' : '';
  const s = ep.relampago && site ? 'RELÂMPAGO · 24 H · ' + tir : normal ? '1ª EDIÇÃO · ' + tir : (ep.tipo === 'especial' ? (site ? 'ESPECIAL · ' + tir : 'CARTA ESPECIAL') : (site ? 'EVENTO · ' + tir : col.label)), w = pW(s, 34) + 50, x1 = CW - 56;
  const fl = ep.relampago && site ? PAU_PINK : normal ? PAU_Y : pGrad(0, 0, col.frame, x1 - w, x1), dk = normal && !(ep.relampago && site);
  pStk(() => pRR(x1 - w, 650, w, 60, 30), fl, 6, 6); pTxt(s, x1 - w/2, 681, 34, dk ? PAU_INK : '#FFFFFF', {st: dk ? 0 : 7}); return w; }
function pauDrawTitle(ep){ const g = PX(), [l1, l2] = pauTitle(ep), hl = ep.nome;
  const line = (s, y) => { const size = pFit(s, 92, CW - 150), parts = s.includes(hl) ? s.split(hl) : [s], W = pW(s, size); let x = CW/2 - W/2;
    parts.forEach((p, i) => { if (p){ pTxt(p, x, y, size, '#FFFFFF', {al: 'left', st: 18}); x += pW(p, size); }
      if (i < parts.length - 1){ pTxt(hl, x, y, size, PAU_Y, {al: 'left', st: 18}); x += pW(hl, size); } }); };
  pStk(() => pRR(40, 340, CW - 80, 262, 40), PAU_INK, 0, 12);
  line(l1, 408); line(l2, 494);
  const sub = 'DUVIDO VOCÊ CRAVAR 0 ms', w = pW(sub, 50) + 60;
  g.save(); g.translate(CW/2, 588); g.rotate(-0.02); pStk(() => pRR(-w/2, -38, w, 76, 22), PAU_PINK, 7, 7); pTxt(sub, 0, 2, 50, '#FFFFFF'); g.restore(); }
// os truques desta carta (só aparece quando ela tem)
function pauDrawTricks(ep, T, room=760){ const tr = T.D.tricks; if (!tr.length) return; const g = PX(), s = (tr.length > 1 ? 'TRUQUES: ' : 'TRUQUE: ') + tr.join(' + '), size = pFit(s, 34, room, '700'), w = pW(s, size, '700') + 92;
  pStk(() => pRR(56, 650, w, 60, 30), PAU_INK, 5, 6); g.beginPath(); g.moveTo(92, 664); g.lineTo(110, 696); g.lineTo(74, 696); g.closePath(); pFill(PAU_Y, 4); pTxt('!', 92, 686, 22, PAU_INK);
  pTxt(s, 124, 681, size, PAU_Y, {al: 'left', w: '700'}); }
function pauVerdict(ms){ const a = Math.abs(ms); if (a <= 34) return ['QUASE!', PAU_Y]; if (a <= 100) return ['PERTINHO', '#FFE680'];
  if (ms < 0) return a <= 400 ? ['CEDO', PAU_ORA] : ['MUITO CEDO', PAU_PINK]; return a <= 400 ? ['TARDE', PAU_ORA] : ['MUITO TARDE', PAU_PINK]; }
const pauMsTxt = ms => (ms > 0 ? '+' : ms < 0 ? '-' : '') + Math.abs(ms) + ' ms';
// a régua do zero: um tique por quadro (33 ms), o "0" da marca no meio, o ponteiro rosa andando na velocidade da liga
function pauDrawRuler(x0, x1, y, u, T, ms){ const g = PX(), w = x1 - x0, cx = (x0 + x1)/2, hw = w/2 - 30, p = pauPtr(u, T), nx = cx - hw + p*hw*2, K = Math.floor(T.tf*FPS + 1e-6);
  pStk(() => pRR(x0, y - 26, w, 52, 26), '#120C24', 6, 6);
  // o rastro do ponteiro (rosa → amarelo até o zero; laranja depois)
  if (p > 0){ g.save(); pRR(x0 + 6, y - 20, w - 12, 40, 20); g.clip(); const gr = g.createLinearGradient(cx - hw, 0, cx + hw, 0); gr.addColorStop(0, 'rgba(255,61,127,0.15)'); gr.addColorStop(0.5, 'rgba(255,210,30,0.85)'); gr.addColorStop(0.5001, 'rgba(255,138,30,0.85)'); gr.addColorStop(1, 'rgba(255,61,127,0.6)');
    g.fillStyle = gr; g.fillRect(cx - hw - 30, y - 20, nx - (cx - hw - 30), 40); g.restore(); }
  for (let k = -K; k <= K; k++){ if (k === 0) continue; const x = cx + (k/FPS)/T.tf*hw, big = k % 5 === 0; g.fillStyle = big ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.4)'; g.fillRect(x - 2, y - (big ? 15 : 9), 4, big ? 30 : 18); }
  pLogoIcon(cx, y, 34, Math.abs(ms) <= 34 ? 30 : 0);
  g.save(); g.translate(nx, y); pStk(() => { g.beginPath(); g.moveTo(-17, -54); g.lineTo(17, -54); g.lineTo(0, -28); g.closePath(); }, PAU_PINK, 5, 4);
  pRR(-5, -30, 10, 60, 5); pFill('#FFFFFF', 4); g.restore();
  pTxt('-' + Math.round(T.tf*1000) + ' ms', x0 + 14, y + 44, 22, PAU_LIL, {al: 'left', w: '700'}); pTxt('+' + Math.round(T.tf*1000) + ' ms', x1 - 14, y + 44, 22, PAU_LIL, {al: 'right', w: '700'}); }
function pauDrawPanel(u, ep, T, ms){ const g = PX(), C = ep.cat, [nm, c] = PAU_CATS[C - 1], x0 = 56, x1 = 900, y0 = 1176, y1 = 1450, near = Math.abs(ms) <= 34;
  pStk(() => pRR(x0, y0, x1 - x0, y1 - y0, 34), PAU_INK, 0, 12); pRR(x0, y0, x1 - x0, y1 - y0, 34); g.lineWidth = 6; g.strokeStyle = near ? PAU_Y : c; g.stroke();
  const [lab, col] = ep.livre && ms === 0 ? ['CRAVOU!', PAU_GRN] : pauVerdict(ms), mst = pauMsTxt(ms);
  pTxt(mst, x0 + 34, y0 + 62, pFit(mst, 96, 470), col, {al: 'left'}); pTxt(lab, x1 - 34, y0 + 66, pFit(lab, 54, 300), col, {al: 'right', w: '800'});
  pauDrawRuler(x0 + 30, x1 - 30, y0 + 140, u, T, ms);
  // os números da liga: o tempo do ponteiro, a velocidade, a dificuldade
  const yl = y0 + 218, yv = y0 + 249;
  pTxt('PONTEIRO', x0 + 36, yl, 24, PAU_LIL, {al: 'left', w: '700', ls: 2}); pTxt(pauDec(T.tf) + ' s', x0 + 36, yv, 36, '#FFFFFF', {al: 'left'});
  pTxt('VELOCIDADE', x0 + 250, yl, 24, PAU_LIL, {al: 'left', w: '700', ls: 2}); pTxt('×' + pauDec(T.D.vel, 1), x0 + 250, yv, 36, '#FFFFFF', {al: 'left'});
  pTxt((ep.livre ? 'NÍVEL ' : 'CATEGORIA ') + C + '/' + PAU_NCAT, x0 + 470, yl, 24, PAU_LIL, {al: 'left', w: '700', ls: 2});
  if (ep.livre){ for (let k = 0; k < PAU_NCAT; k++){ pRR(x0 + 472 + k*52, yv - 14, 40, 26, 13); pFill(k < C ? PAU_CATS[k][1] : 'rgba(255,255,255,0.12)', 4); } return; }
  for (let k = 0; k < PAU_NCAT; k++) pGem(x0 + 488 + k*52, yv - 2, 19, k + 1, k < C ? 1 : 0.22); }
function pauDrawFooter(ep){ pTxt('@pausanozero', 60, 1490, 34, '#FFFFFF', {al: 'left', st: 8}); if (ep.livre){ pTxt(ep.rodape || 'CARTA NOVA TODO DIA 12H', 900, 1490, 34, PAU_Y, {al: 'right', st: 8}); return; } pTxt((typeof PAU_SITE !== 'undefined' && PAU_SITE ? 'CARTA Nº ' + pauNum(ep.num) + ' NO SITE' : 'VALE A CARTA Nº ' + pauNum(ep.num)), 900, 1490, 34, pauCardCols(ep).acc, {al: 'right', st: 8}); }
function pauDrawHud(u, ep, T, ms){ pauDrawTitle(ep); pauDrawTop(ep); const tw = pauDrawType(ep); pauDrawTricks(ep, T, tw ? Math.max(260, 860 - tw - 140) : 760); pauDrawPanel(u, ep, T, ms); pauDrawFooter(ep); }

// ---------------------------------------------------------------- a carta colecionável (só no quadro do 0 ms): a imagem cravada, a categoria, o troféu, os números
// tipos: normal (moldura da categoria), especial (holográfica, arco-íris) e evento (cores do evento). Código da carta: SIGLA-NÚMERO (ex.: BAN-001)
const PAU_CW = 840, PAU_CH = 1170;
const pauSet = ep => (typeof PAU_SETS !== 'undefined' && PAU_SETS[ep.set]) || {num: 1, nome: 'PAUSA NO ZERO', sigla: 'PNZ'};
const pauCode = ep => pauSet(ep).sigla + '-' + pauNum(ep.num);
function pGemSm(x, y, r, col){ const g = PX(); g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r*0.8, y); g.lineTo(x, y + r); g.lineTo(x - r*0.8, y); g.closePath(); pFill(col, Math.max(2, r*0.28)); }
function pauDrawCard(ep, T, snap){ const g = PX(), W = PAU_CW, H = PAU_CH, C = ep.cat, [cn, cc, cc2, dark] = PAU_CATS[C - 1], col = pauCardCols(ep), set = pauSet(ep);
  const card = () => pRR(0, 0, W, H, 44);
  pStk(card, pGrad(0, H, col.frame, 0, W), 10, 16, 'rgba(8,4,20,0.6)');
  pRR(22, 22, W - 44, H - 44, 30); pFill('#1B1433', 0);
  // o nome da carta e as gemas da categoria (1 a 6)
  const gw = C*34 + 10; pTxt(ep.conq, 52, 92, pFit(ep.conq, 66, W - 104 - gw), '#FFFFFF', {al: 'left', st: 12});
  for (let k = 0; k < C; k++) pGemSm(W - 66 - k*34, 90, 15, cc);
  // a categoria e o tipo
  const cs = 'CATEGORIA ' + cn, cw = pW(cs, 28, '800') + 40; pRR(46, 140, cw, 50, 25); pFill(pGrad(0, 0, [[0, cc], [1, cc2]], 46, 46 + cw), 5); pTxt(cs, 46 + cw/2, 166, 28, dark ? PAU_INK : '#FFFFFF');
  const cri = ep._copia === 0, tirC = cri ? 0 : typeof pauTiragem === 'function' ? pauTiragem(ep) : 0, ts = (cri ? 'CRIADOR · ' : '') + (ep._holo ? 'HOLO · ' : '') + (ep.relampago ? 'RELÂMPAGO' + (tirC ? ' · ' + tirC : '') : (!ep.tipo || ep.tipo === 'normal') ? (set.num === 1 ? '1ª EDIÇÃO' : 'NORMAL') + (tirC ? ' · ' + tirC : '') : ep.tipo === 'especial' ? 'ESPECIAL' + (tirC ? ' · ' + tirC : '') : col.label), tw = pW(ts, 28) + 40; pRR(W - 46 - tw, 140, tw, 50, 25);
  if (ep.tipo === 'especial' || ep.tipo === 'evento' || ep.tipo === 'secreta' || ep._holo) pFill(pGrad(0, 0, ep._holo && ep.tipo !== 'secreta' ? [[0, '#FF3D7F'], [0.5, '#FFD21E'], [1, '#2EE8F0']] : col.frame, W - 46 - tw, W - 46), 5); else if (ep.relampago) pFill(PAU_PINK, 5); else pFill('#2A2045', 5);
  pTxt(ts, W - 46 - tw/2, 166, 28, '#FFFFFF', {st: (ep.tipo && ep.tipo !== 'normal') || ep._holo ? 6 : 0});
  // a arte: o quadro cravado (o item tocando a água)
  const ax = 46, ay = 210, aw = W - 92, ah = 410, sw = 640, sh = sw*ah/aw;
  g.save(); pRR(ax, ay, aw, ah, 20); g.clip(); g.drawImage(snap, 540 - sw/2, 1010 - sh/2, sw, sh, ax, ay, aw, ah); g.restore();
  pRR(ax, ay, aw, ah, 20); g.lineWidth = 8; g.strokeStyle = '#FFFFFF'; g.stroke();
  pRR(ax + 16, ay + ah - 56, 250, 40, 20); pFill('rgba(27,21,48,0.82)', 0); pTxt('QUADRO ' + pauNum(T.fi + 1) + ' DE ' + PAU_NF, ax + 141, ay + ah - 35, 25, '#FFFFFF', {w: '700', ls: 1});
  // o selo: sem dono é o desafio (0 ms); com dono é o tempo que essa pessoa fez (verde quando cravou 0)
  { const own = ep._ms != null && ep.tipo !== 'secreta', v = own ? Math.abs(Math.round(ep._ms)) : 0, st = v + ' ms';
    g.save(); g.translate(ax + aw - 66, ay + 66); g.rotate(0.16); pStk(() => pEll(0, 0, 66, 66), v === 0 ? PAU_GRN : PAU_Y, 7, 6); pTxt(st, 0, 4, pFit(st, 40, 112), PAU_INK); g.restore(); }
  // a linha do tipo: "carta de reflexo · item" + o código
  pRR(46, 642, W - 92, 54, 27); pFill('#2A2045', 0); pLogoIcon(80, 669, 17);
  pTxt('CARTA DE REFLEXO · ' + ep.nome, 108, 670, pFit('CARTA DE REFLEXO · ' + ep.nome, 28, W - 330, '700'), '#FFFFFF', {al: 'left', w: '700', ls: 1});
  pTxt(pauCode(ep), W - 70, 670, 28, col.acc, {al: 'right'});
  // o troféu e os números
  pTrophy(168, 868, 0.6, C);
  const sx = 312, sx1 = W - 56, row = (y, a, b) => { pTxt(a, sx, y, 25, PAU_LIL, {al: 'left', w: '700', ls: 2}); pTxt(b, sx1, y, 32, '#FFFFFF', {al: 'right'}); };
  row(744, 'PONTEIRO', pauDec(T.tf) + ' s'); pRR(sx, 766, sx1 - sx, 8, 4); pFill('rgba(255,255,255,0.12)', 0); pRR(sx, 766, (sx1 - sx)*(0.3/T.tf), 8, 4); pFill(cc, 0);
  row(812, 'VELOCIDADE', '×' + pauDec(T.D.vel, 1)); pRR(sx, 834, sx1 - sx, 8, 4); pFill('rgba(255,255,255,0.12)', 0); pRR(sx, 834, (sx1 - sx)*(T.D.vel/3), 8, 4); pFill(cc, 0);
  row(880, 'TRUQUES', T.D.tricks.length ? String(T.D.tricks.length) : 'NENHUM');
  row(938, 'ACERTO', '1 QUADRO EM ' + PAU_NF);
  // a frase da carta
  if (ep.frase) pTxt('"' + ep.frase + '"', W/2, 1024, pFit('"' + ep.frase + '"', 32, W - 120, '700'), '#E6E0FF', {w: '700'});
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(46, 1066, W - 92, 3);
  pTxt('Nº ' + pauNum(ep.num) + (ep.tipo === 'secreta' ? '/' + pauNum(ep.num - 1) : ''), 52, 1106, 30, col.acc, {al: 'left'}); { const ft = ep._dono ? (ep._copia === 1 ? 'DESCOBERTA POR @' : ep._copia === 0 ? 'CÓPIA 000 · CRIADOR · @' : 'CÓPIA ' + pauNum(ep._copia || 1) + ' · @') + ep._dono : '@pausanozero'; pTxt(ft, W/2, 1106, pFit(ft, 26, 300, '700'), ep._dono ? PAU_Y : PAU_LIL, {w: '700'}); }
  pTxt('COLEÇÃO ' + set.num + ' · ' + set.nome, W - 52, 1106, pFit('COLEÇÃO ' + set.num + ' · ' + set.nome, 26, 280, '700'), PAU_LIL, {al: 'right', w: '700'});
  // especial: o brilho holográfico por cima da carta inteira
  if (ep.tipo === 'especial' || ep.tipo === 'secreta' || ep._holo){ g.save(); card(); g.clip(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.22; g.fillStyle = pGrad(0, H, [[0, '#FF3D7F'], [0.2, '#FFD21E'], [0.4, '#2EE86A'], [0.6, '#2EE8F0'], [0.8, '#7B3DFF'], [1, '#FF3D7F']], 0, W); g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.16; g.fillStyle = '#FFFFFF'; [[-200, 160], [220, 90], [520, 200]].forEach(([x, w]) => { g.beginPath(); g.moveTo(x, H); g.lineTo(x + w, H); g.lineTo(x + w + 700, 0); g.lineTo(x + 700, 0); g.closePath(); g.fill(); });
    g.restore(); for (let k = 0; k < 18; k++){ const q = pauRr(k, 41)*2*(W + H), r = 8 + 12*pauRr(k, 43); let x, y; if (q < W){ x = q; y = 11; } else if (q < W + H){ x = W - 11; y = q - W; } else if (q < 2*W + H){ x = q - W - H; y = H - 11; } else { x = 11; y = q - 2*W - H; }
      pStar(x, y, r*0.28, r, 4, 0); pFill('rgba(255,255,255,0.95)', 0); } }
}
// a tela da carta: o fundo comemorando, a marca e a categoria no topo, a carta, o convite pra guardar
function pauDrawCardScreen(ep, T, snap){ const g = PX(), col = pauCardCols(ep), [cn, cc] = PAU_CATS[ep.cat - 1], hot = ep.tipo === 'evento' ? col.acc : ep.tipo === 'especial' ? PAU_Y : cc;
  const bg = g.createRadialGradient(540, 980, 60, 540, 980, 1300); bg.addColorStop(0, hot); bg.addColorStop(0.4, PAU_PUR); bg.addColorStop(1, '#140C2A'); g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
  g.save(); g.translate(540, 980); for (let k = 0; k < 28; k++){ g.rotate(Math.PI/14); g.fillStyle = k % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(255,210,30,0.06)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-110, -1500); g.lineTo(110, -1500); g.closePath(); g.fill(); } g.restore();
  const cols = [PAU_Y, PAU_PINK, PAU_CY, PAU_GRN, '#FFFFFF', cc];
  for (let k = 0; k < 110; k++){ const x = 20 + 1040*pauRr(k, 11), y = 330 + 1500*pauRr(k, 12); if (x > 100 && x < 980 && y > 350 && y < 1600) continue; g.save(); g.translate(x, y); g.rotate(pauRr(k, 13)*6);
    if (ep.evento === 'natal26' && k % 3 === 0){ g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; for (let j = 0; j < 3; j++){ g.rotate(Math.PI/3); g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke(); } }
    else { g.fillStyle = cols[k % 6]; g.fillRect(-12, -6, 24, 12); } g.restore(); }
  pauDrawTop(ep);
  g.save(); g.translate(120, 400); pauDrawCard(ep, T, snap); g.restore();
  const bt = ep.tipo === 'especial' ? 'CARTA ESPECIAL!' : ep.tipo === 'evento' ? 'CARTA DE EVENTO!' : 'NOVA CARTA!', bw = pW(bt, 52) + 80;
  g.save(); g.translate(540, 398); g.rotate(-0.025); pStk(() => pRR(-bw/2, -42, bw, 84, 42), PAU_Y, 8, 9); pTxt(bt, 0, 3, 52, PAU_INK); g.restore();
  const site = typeof PAU_SITE !== 'undefined' && PAU_SITE;
  if (!site){ pTxt('PRINTA E GUARDA NA SUA COLEÇÃO', 540, 1652, 46, PAU_Y, {st: 11}); return; }
  // com o site no ar: a carta de verdade está lá (tiragem limitada)
  sticker2('PEGUE ESSA CARTA NO SITE', 540, 1636, 46, PAU_Y, PAU_INK);
  pTxt(typeof PAU_URL !== 'undefined' ? PAU_URL : 'pausanozero.com.br', 540, 1722, 56, '#FFFFFF', {st: 11});
  const tr = 'TIRAGEM: ' + (typeof pauTiragem === 'function' ? pauTiragem(ep) : '—') + ' CÓPIAS', tw2 = pW(tr, 40) + 60; pStk(() => pRR(540 - tw2/2, 1762, tw2, 64, 32), PAU_PINK, 6, 6); pTxt(tr, 540, 1795, 40, '#FFFFFF', {ls: 2});
  pTxt('quando acabar, acabou · link na bio', 540, 1862, 30, '#E6E0FF', {w: '700', st: 7});
}
function sticker2(t, x, y, size, fill, col){ const g = PX(), w = pW(t, size) + size*1.3; g.save(); g.translate(x, y); g.rotate(-0.02); pStk(() => pRR(-w/2, -size*0.82, w, size*1.64, size*0.82), fill, 7, 8); pTxt(t, 0, 2, size, col); g.restore(); }
// ---------------------------------------------------------------- o quadro inteiro
let PAU_SNAP = null;
function pauSnapCanvas(){ if (!PAU_SNAP){ PAU_SNAP = document.createElement('canvas'); PAU_SNAP.width = CW; PAU_SNAP.height = CH; } return PAU_SNAP; }
function pauSnap(ep, T){ const sn = pauSnapCanvas(), keep = G; G = sn.getContext('2d'); G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, CW, CH); pauDrawScene(T.Ti, ep, T); G = keep; return sn; }
function pauDraw(ctx, ep, t){ const T = pauTimes(ep), u = pauU(t), ms = pauMs(u, T);
  if (ms === 0 && ep.livre){ G = ctx; G.setTransform(1, 0, 0, 1, 0, 0); pauDrawZeroLivre(ep, T); return {ms, T}; }
  if (ms === 0){ const sn = pauSnap(ep, T); G = ctx; G.setTransform(1, 0, 0, 1, 0, 0); pauDrawCardScreen(ep, T, sn); return {ms, T}; }
  G = ctx; G.setTransform(1, 0, 0, 1, 0, 0); pauDrawScene(u, ep, T); pauDrawHud(u, ep, T, ms); return {ms, T}; }
// só a carta (fundo transparente), pra coleção e pro jogo
function pauCardImage(ep, scale=1){ const T = pauTimes(ep), sn = pauSnap(ep, T), c = document.createElement('canvas'); c.width = Math.round((PAU_CW + 24)*scale); c.height = Math.round((PAU_CH + 24)*scale);
  const keep = G; G = c.getContext('2d'); G.setTransform(scale, 0, 0, scale, 0, 0); pauDrawCard(ep, T, sn); G = keep; return c; }

// ======================= MODO LIVRE: os vídeos extras (sem carta, sem selo): cenários e itens novos, só o desafio da régua
const PAU_NIV = ['FÁCIL', 'MÉDIO', 'DIFÍCIL', 'MUITO DIFÍCIL', 'INSANO', 'IMPOSSÍVEL'];
const PAU_LIQ0 = {ov: '#1FA6E8', oa: 0.42, drop: '#B8F6FF'};
function pauLiq(ep){ const c = ep && ep.cena && PAU_CENAS[ep.cena]; return (c && c.liq) || PAU_LIQ0; }
function pauSteam(u, xs, y0, a=0.5){ const g = PX(); g.save(); g.strokeStyle = 'rgba(255,255,255,' + a + ')'; g.lineWidth = 12; g.lineCap = 'round';
  xs.forEach((x, i) => { const ph = u*2.2 + i*1.7; g.beginPath(); for (let k = 0; k <= 20; k++){ const t = k/20, yy = y0 - t*230, xx = x + 22*Math.sin(ph + t*6); k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.globalAlpha = 0.9; g.stroke(); }); g.restore(); }
const PAU_CENAS = {
  cafe: {onde: 'NO CAFÉ', liq: {ov: '#4A2812', oa: 0.85, drop: '#C9905A'}, draw(u, ep){ const g = PX(), x = PAU_WX, y = PAU_WY;
    g.fillStyle = pGrad(0, CH, [[0, '#FFC36B'], [0.6, '#FF8A4C'], [1, '#E8603C']]); g.fillRect(-60, -160, CW + 120, CH + 220);
    g.fillStyle = 'rgba(255,255,255,0.13)'; for (let xx = -60; xx < CW + 60; xx += 140) g.fillRect(xx, -160, 70, 1310);
    const rg = g.createRadialGradient(540, 820, 40, 540, 820, 620); rg.addColorStop(0, 'rgba(255,255,255,0.4)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 200, CW, 1100);
    // o quadro do cardápio e a prateleira com xícaras
    pStk(() => pRR(52, 610, 250, 290, 18), '#8A5530', 7, 10); pRR(70, 628, 214, 254, 10); pFill('#24352D', 0);
    pTxt('CARDÁPIO', 177, 666, 32, '#FFFFFF', {w: '800'}); [['CAFÉ', '5'], ['COXINHA', '8'], ['PÃO DE QUEIJO', '6'], ['BOLO', '9']].forEach(([a, b], i) => { pTxt(a, 86, 716 + i*42, 22, '#DDEBE2', {al: 'left', w: '700'}); pTxt(b, 268, 716 + i*42, 22, PAU_Y, {al: 'right', w: '700'}); });
    pRR(790, 820, 240, 18, 9); pFill('#8A5530', 6); [[830, '#2EE8F0'], [910, PAU_Y], [990, '#FF3D7F']].forEach(([cx, c]) => { pRR(cx - 30, 770, 60, 50, 12); pFill(c, 6); g.beginPath(); g.arc(cx + 34, 794, 14, -1.2, 1.2); g.lineWidth = 7; g.strokeStyle = PAU_INK; g.stroke(); });
    // a mesa
    g.fillStyle = pGrad(1150, CH, [[0, '#B5703F'], [1, '#6E3A1C']]); g.fillRect(-60, 1150, CW + 120, CH);
    g.strokeStyle = 'rgba(40,16,4,0.3)'; g.lineWidth = 5; for (let yy = 1190, d = 50; yy < CH; yy += d, d *= 1.3){ g.beginPath(); g.moveTo(-60, yy); g.lineTo(CW + 60, yy); g.stroke(); }
    g.fillStyle = PAU_INK; g.fillRect(-60, 1144, CW + 120, 12);
    // o pires e a caneca gigante (com a marca)
    pEll(x, y + 236, 340, 70); pFill('#FFFFFF'); pEll(x, y + 230, 250, 44); pFill('#E9E4F4', 6);
    g.beginPath(); g.ellipse(x + 250, y + 100, 86, 74, 0, -Math.PI/2, Math.PI/2); g.lineWidth = 52; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 34; g.strokeStyle = '#FF3D7F'; g.stroke();
    g.beginPath(); g.moveTo(x - 245, y); g.lineTo(x - 224, y + 190); g.quadraticCurveTo(x - 216, y + 232, x - 170, y + 234); g.lineTo(x + 170, y + 234); g.quadraticCurveTo(x + 216, y + 232, x + 224, y + 190); g.lineTo(x + 245, y); g.closePath();
    pFill(pGrad(0, 0, [[0, '#C21E5A'], [0.3, '#FF3D7F'], [0.55, '#FF7AA8'], [1, '#C21E5A']], x - 245, x + 245));
    pLogoIcon(x - 120, y + 140, 40);
    pEll(x, y, 245, 98); pFill('#FF5C92'); pEll(x, y + 2, 228, 84); pFill('#FFF4F8', 6);
    pEll(x, y + 8, 214, 74); pFill(pGrad(y - 66, y + 82, [[0, '#B8794A'], [1, '#4A2812']]), 6);
    g.save(); g.globalAlpha = 0.55; pEll(x, y + 8, 196, 64); g.lineWidth = 12; g.strokeStyle = '#E0AA70'; g.stroke(); g.restore();
    pauSteam(u, [x - 120, x + 130], y - 90, 0.45); } },
  sopa: {onde: 'NA SOPA', liq: {ov: '#B8401A', oa: 0.82, drop: '#FFB25A'}, draw(u, ep){ const g = PX(), x = PAU_WX, y = PAU_WY;
    g.fillStyle = pGrad(0, CH, [[0, '#8FF0D2'], [0.6, '#3CC4A8'], [1, '#249C86']]); g.fillRect(-60, -160, CW + 120, CH + 220);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 5; for (let yy = -100, r = 0; yy < 1150; yy += 70, r++){ g.beginPath(); g.moveTo(-60, yy); g.lineTo(CW + 60, yy); g.stroke(); for (let xx = (r % 2)*70 - 60; xx < CW + 60; xx += 140){ g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 70); g.stroke(); } }
    const rg = g.createRadialGradient(540, 820, 40, 540, 820, 620); rg.addColorStop(0, 'rgba(255,255,255,0.4)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 200, CW, 1100);
    // a barra com a concha e a espátula
    pRR(700, 700, 330, 16, 8); pFill('#C8D2DC', 6);
    g.save(); g.translate(790, 712); g.rotate(0.06); pRR(-9, 0, 18, 190, 9); pFill('#E8323C', 6); pEll(0, 214, 46, 34); pFill('#C8D2DC', 7); g.restore();
    g.save(); g.translate(930, 712); g.rotate(-0.05); pRR(-9, 0, 18, 170, 9); pFill('#FFD21E', 6); pRR(-34, 168, 68, 84, 14); pFill('#3A3F4C', 7); g.restore();
    // o fogão
    g.fillStyle = pGrad(1150, CH, [[0, '#3A3F4C'], [1, '#20222A']]); g.fillRect(-60, 1150, CW + 120, CH); g.fillStyle = PAU_INK; g.fillRect(-60, 1144, CW + 120, 12);
    g.save(); g.globalAlpha = 0.8; const fg = g.createRadialGradient(x, 1240, 20, x, 1240, 330); fg.addColorStop(0, 'rgba(255,140,40,0.9)'); fg.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = fg; g.fillRect(x - 360, 1130, 720, 240); g.restore();
    // a panela
    [-1, 1].forEach(d => { pRR(x + d*250 - (d > 0 ? 0 : 90), y + 40, 90, 34, 17); pFill('#20222A', 7); });
    g.beginPath(); g.rect(x - 250, y, 500, 230); pFill(pGrad(0, 0, [[0, '#7A8496'], [0.3, '#D8DEE8'], [0.5, '#FFFFFF'], [0.7, '#C8D0DC'], [1, '#6A7486']], x - 250, x + 250));
    pEll(x, y, 250, 96); pFill('#E8ECF2'); pEll(x, y + 2, 232, 84); pFill('#8A93A4', 6);
    pEll(x, y + 8, 218, 76); pFill(pGrad(y - 68, y + 84, [[0, '#FFB04A'], [1, '#D9561E']]), 6);
    for (let q = 0; q < 9; q++){ const a = q*2.4 + 0.5, r = 0.35 + 0.5*pauRr(q, 9), bx = x + Math.cos(a)*190*r, by = y + 8 + Math.sin(a)*62*r + 3*Math.sin(u*4 + q); if (Math.abs(bx - x) < 70 && Math.abs(by - y) < 30) continue;
      if (q % 3) { pRR(bx - 11, by - 9, 22, 18, 4); pFill(q % 2 ? '#FF7A1A' : '#FFE14D', 4); } else { pEll(bx, by, 14, 7, 0.5); pFill('#3FD26A', 4); } }
    pauSteam(u, [x - 140, x + 10, x + 150], y - 90, 0.5); } },
  piscina: {onde: 'NA PISCININHA', draw(u, ep){ const g = PX(), x = PAU_WX, y = PAU_WY;
    g.fillStyle = pGrad(-160, 1000, [[0, '#4FC3FF'], [1, '#BDF0FF']]); g.fillRect(-60, -160, CW + 120, 1200);
    g.save(); g.translate(890, 640); g.rotate(u*0.4); g.fillStyle = 'rgba(255,210,30,0.35)'; for (let k = 0; k < 12; k++){ g.rotate(Math.PI/6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -200); g.lineTo(30, -200); g.closePath(); g.fill(); } g.restore();
    pEll(890, 640, 80, 80); pFill(PAU_Y, 8);
    [[180, 620, 1], [430, 560, 0.7]].forEach(([cx, cy, sc]) => { [[-60, 10, 50], [0, -10, 62], [60, 12, 48]].forEach(([dx, dy, r]) => { pEll(cx + dx*sc, cy + dy*sc, r*sc, r*sc*0.8); pFill('#FFFFFF', 0); }); });
    g.fillStyle = pGrad(880, CH, [[0, '#6EE06A'], [1, '#2E9E4A']]); g.fillRect(-60, 880, CW + 120, CH); g.fillStyle = PAU_INK; g.fillRect(-60, 876, CW + 120, 9);
    g.strokeStyle = 'rgba(20,90,30,0.45)'; g.lineWidth = 6; g.lineCap = 'round'; for (let q = 0; q < 40; q++){ const gx = 30*q + 10*pauRr(q, 1), gy = 930 + 220*pauRr(q, 2); g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx - 8, gy - 22); g.moveTo(gx, gy); g.lineTo(gx + 8, gy - 20); g.stroke(); }
    [[110, 1010, '#FF3D7F'], [960, 980, '#FFD21E']].forEach(([fx, fy, c]) => { for (let k = 0; k < 5; k++){ pEll(fx + 20*Math.cos(k*1.26), fy + 20*Math.sin(k*1.26), 14, 14); pFill(c, 4); } pEll(fx, fy, 11, 11); pFill('#FFFFFF', 4); });
    // a piscina inflável (três boias empilhadas)
    [[y + 150, '#2E8BFF'], [y + 75, '#FFFFFF']].forEach(([yy, c]) => { g.beginPath(); g.ellipse(x, yy, 240, 92, 0, 0, Math.PI); g.lineWidth = 64; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 50; g.strokeStyle = c; g.stroke(); });
    g.beginPath(); g.ellipse(x, y + 4, 238, 90, 0, 0, Math.PI*2); g.lineWidth = 66; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 52; g.strokeStyle = '#FF5C92'; g.stroke();
    g.save(); g.lineWidth = 12; g.strokeStyle = 'rgba(255,255,255,0.65)'; g.beginPath(); g.ellipse(x, y - 8, 238, 90, 0, Math.PI*1.1, Math.PI*1.45); g.stroke(); g.beginPath(); g.ellipse(x, y - 8, 238, 90, 0, Math.PI*1.6, Math.PI*1.85); g.stroke(); g.restore();
    pEll(x, y + 6, 212, 72); pFill(pGrad(y - 66, y + 78, [[0, '#9FF3FF'], [1, '#1FA6E8']]), 6);
    g.save(); pEll(x, y + 6, 212, 72); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 5; for (let q = 0; q < 6; q++){ g.beginPath(); for (let k = 0; k <= 16; k++){ const xx = x - 220 + k*28, yy = y - 50 + q*24 + 6*Math.sin(k*0.9 + u*3 + q); k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } g.restore(); } },
  aquario: {onde: 'NO AQUÁRIO', liq: {ov: '#2EB8E8', oa: 0.35, drop: '#C8F8FF'}, draw(u, ep){ const g = PX(), x = PAU_WX, y = PAU_WY;
    g.fillStyle = pGrad(0, CH, [[0, '#9C7BFF'], [0.6, '#6A4BE0'], [1, '#4A2FB8']]); g.fillRect(-60, -160, CW + 120, CH + 220);
    g.fillStyle = 'rgba(255,255,255,0.08)'; for (let q = 0; q < 30; q++){ pEll(60 + 36*q % 1080, -100 + 140*Math.floor(q/10)*4 + 60*(q % 3), 22, 22); g.fill(); }
    const rg = g.createRadialGradient(540, 820, 40, 540, 820, 620); rg.addColorStop(0, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 200, CW, 1100);
    // a luminária e o porta-retrato
    pRR(120, 940, 24, 210, 10); pFill('#3A3F4C', 6); g.beginPath(); g.moveTo(60, 940); g.lineTo(204, 940); g.lineTo(170, 830); g.lineTo(94, 830); g.closePath(); pFill(PAU_Y); g.save(); g.globalAlpha = 0.25; g.fillStyle = PAU_Y; g.beginPath(); g.moveTo(60, 940); g.lineTo(204, 940); g.lineTo(260, 1150); g.lineTo(4, 1150); g.fill(); g.restore();
    pStk(() => pRR(860, 960, 150, 190, 12), '#FF8A1E', 7, 8); pRR(878, 978, 114, 154, 6); pFill('#BDF0FF', 0); pEll(935, 1040, 26, 26); pFill(PAU_Y, 5); pRR(890, 1080, 90, 40, 6); pFill('#3FD26A', 0);
    // a mesa
    g.fillStyle = pGrad(1150, CH, [[0, '#C98A5A'], [1, '#7A4A2A']]); g.fillRect(-60, 1150, CW + 120, CH); g.fillStyle = PAU_INK; g.fillRect(-60, 1144, CW + 120, 12);
    // o aquário redondo
    const bowl = () => { g.beginPath(); g.moveTo(x - 236, y); g.bezierCurveTo(x - 300, y + 30, x - 340, y + 110, x - 320, y + 190); g.bezierCurveTo(x - 300, y + 250, x - 220, y + 262, x, y + 264); g.bezierCurveTo(x + 220, y + 262, x + 300, y + 250, x + 320, y + 190); g.bezierCurveTo(x + 340, y + 110, x + 300, y + 30, x + 236, y); g.closePath(); };
    bowl(); pFill('rgba(150,235,255,0.75)');
    g.save(); bowl(); g.clip(); g.fillStyle = 'rgba(31,166,232,0.35)'; g.fillRect(x - 360, y, 720, 300);
    for (let q = 0; q < 3; q++){ const ph = u*Math.PI*2/PAU_C + q*2.1, fx = x + 240*Math.sin(ph), fy = y + 70 + 26*q + 10*Math.sin(ph*2), d = Math.cos(ph) > 0 ? 1 : -1; g.save(); g.translate(fx, fy); g.scale(d*0.5, 0.5); pauDrawObj('peixe', 0, 40, 1, 0, u, {wig: Math.sin(u*14 + q)}); g.restore(); }
    for (let q = 0; q < 6; q++){ const ph = (u*0.5 + pauRr(q, 1)) % 1; pEll(x - 200 + 400*pauRr(q, 2), y + 250 - 230*ph, 8, 8); pFill('rgba(255,255,255,0.7)', 3); }
    g.restore();
    g.save(); g.globalAlpha = 0.55; g.beginPath(); g.moveTo(x - 270, y + 60); g.bezierCurveTo(x - 300, y + 120, x - 296, y + 170, x - 270, y + 210); g.lineWidth = 16; g.strokeStyle = '#FFFFFF'; g.lineCap = 'round'; g.stroke(); g.restore();
    pEll(x, y + 4, 236, 90); g.lineWidth = 30; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 18; g.strokeStyle = '#D8F8FF'; g.stroke();
    pEll(x, y + 8, 218, 76); pFill(pGrad(y - 68, y + 84, [[0, '#B8F6FF'], [1, '#3CC0F0']]), 6); } },
  caldeirao: {onde: 'NO CALDEIRÃO', liq: {ov: '#1E7A12', oa: 0.78, drop: '#B6FF7A'}, draw(u, ep){ const g = PX(), x = PAU_WX, y = PAU_WY;
    g.fillStyle = pGrad(0, CH, [[0, '#2A1650'], [0.6, '#4A1F7A'], [1, '#1A0E33']]); g.fillRect(-60, -160, CW + 120, CH + 220);
    for (let q = 0; q < 40; q++){ const sx = 1080*pauRr(q, 31), sy = 500 + 600*pauRr(q, 32), tw = 0.5 + 0.5*Math.sin(u*3 + q); pStar(sx, sy, 2, 7 + 4*tw, 4, 0); pFill('rgba(255,255,255,' + (0.4 + 0.5*tw) + ')', 0); }
    const mg = g.createRadialGradient(860, 680, 60, 860, 680, 260); mg.addColorStop(0, 'rgba(255,240,170,0.5)'); mg.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = mg; g.fillRect(560, 400, 600, 600);
    pEll(860, 680, 110, 110); pFill('#FFF1A8', 8); [[830, 650, 18], [890, 710, 12], [880, 640, 9]].forEach(([cx, cy, r]) => { pEll(cx, cy, r, r); pFill('#EAD68A', 0); });
    [[200, 640, 0], [330, 720, 1], [700, 600, 2]].forEach(([bx, by, q]) => { const f = Math.sin(u*12 + q*2)*0.5; g.save(); g.translate(bx + 14*Math.sin(u*2 + q), by); g.fillStyle = '#0E0820'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-30, -26 - 20*f, -64, -4); g.quadraticCurveTo(-40, -8, -30, 6); g.quadraticCurveTo(-14, 0, 0, 10); g.quadraticCurveTo(14, 0, 30, 6); g.quadraticCurveTo(40, -8, 64, -4); g.quadraticCurveTo(30, -26 - 20*f, 0, 0); g.fill(); g.restore(); });
    g.fillStyle = pGrad(1150, CH, [[0, '#3A2A5A'], [1, '#1A1030']]); g.fillRect(-60, 1150, CW + 120, CH); g.fillStyle = PAU_INK; g.fillRect(-60, 1144, CW + 120, 12);
    const gl = g.createRadialGradient(x, y, 40, x, y, 420); gl.addColorStop(0, 'rgba(120,255,80,0.45)'); gl.addColorStop(1, 'rgba(120,255,80,0)'); g.fillStyle = gl; g.fillRect(x - 440, y - 440, 880, 700);
    pEll(x, y + 170, 330, 230); pFill(pGrad(0, 0, [[0, '#120C22'], [0.35, '#3A3150'], [0.5, '#4E4468'], [1, '#120C22']], x - 330, x + 330));
    g.save(); g.globalAlpha = 0.35; pEll(x - 180, y + 120, 40, 90, 0.3); pFill('#FFFFFF', 0); g.restore();
    pEll(x, y + 4, 240, 92); g.lineWidth = 48; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 34; g.strokeStyle = '#4E4468'; g.stroke();
    pEll(x, y + 8, 218, 76); pFill(pGrad(y - 68, y + 84, [[0, '#B6FF7A'], [1, '#2E9E1F']]), 6);
    g.save(); pEll(x, y + 8, 218, 76); g.clip(); for (let q = 0; q < 9; q++){ const ph = (u*0.7 + pauRr(q, 41)) % 1, bx = x - 180 + 360*pauRr(q, 42), by = y + 8 + 60*(pauRr(q, 43) - 0.5), r = 6 + 22*ph; if (ph > 0.9) continue; pEll(bx, by, r, r*0.8); pFill('rgba(220,255,180,0.7)', 4); } g.restore();
    for (let q = 0; q < 4; q++){ const ph = (u*0.6 + q*0.25) % 1; pEll(x - 120 + 80*q, y - 40 - 260*ph, 10 + 8*ph, 10 + 8*ph); pFill('rgba(182,255,122,' + (0.8*(1 - ph)) + ')', 0); } } },
  cereal: {onde: 'NO CEREAL', liq: {ov: '#F6F3EC', oa: 0.92, drop: '#FFFFFF'}, draw(u, ep){ const g = PX(), x = PAU_WX, y = PAU_WY;
    g.fillStyle = pGrad(0, CH, [[0, '#FFF07A'], [0.6, '#FFC23B'], [1, '#FF9A1E']]); g.fillRect(-60, -160, CW + 120, CH + 220);
    g.fillStyle = 'rgba(255,255,255,0.22)'; for (let q = 0; q < 24; q++){ pEll(45 + (q % 6)*190 + (Math.floor(q/6) % 2)*95, 520 + Math.floor(q/6)*170, 28, 28); g.fill(); }
    const rg = g.createRadialGradient(540, 820, 40, 540, 820, 620); rg.addColorStop(0, 'rgba(255,255,255,0.4)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 200, CW, 1100);
    // a caixa de cereal (marca inventada) e a colher
    g.save(); g.translate(165, 1150); g.rotate(-0.04); pStk(() => pRR(-110, -420, 220, 420, 16), '#E8323C', 8, 10); pRR(-90, -400, 180, 100, 12); pFill(PAU_Y, 6); pTxt('CROC', 0, -364, 54, PAU_INK); pTxt('LOOPS', 0, -318, 34, '#FFFFFF', {st: 7});
    for (let q = 0; q < 5; q++){ g.beginPath(); g.ellipse(-50 + 50*(q % 3), -230 + 60*Math.floor(q/3), 26, 26, 0, 0, Math.PI*2); g.lineWidth = 18; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 11; g.strokeStyle = ['#FFD21E', '#2EE86A', '#FF8A1E', '#2EE8F0', '#FF3D7F'][q]; g.stroke(); } g.restore();
    g.save(); g.translate(930, 1150); g.rotate(0.35); pRR(-14, -330, 28, 260, 14); pFill('#C8D2DC', 6); pEll(0, -360, 40, 56); pFill('#E8ECF2', 7); g.restore();
    // a toalha xadrez
    g.fillStyle = '#FFFFFF'; g.fillRect(-60, 1150, CW + 120, CH); g.fillStyle = 'rgba(232,50,60,0.55)'; for (let k = -1; k < 14; k++){ g.fillRect(k*90, 1150, 45, CH); } for (let yy = 1150, d = 45; yy < CH; yy += d*2, d *= 1.15) g.fillRect(-60, yy, CW + 120, d);
    g.fillStyle = PAU_INK; g.fillRect(-60, 1144, CW + 120, 12);
    // a tigela
    g.beginPath(); g.moveTo(x - 250, y); g.bezierCurveTo(x - 240, y + 150, x - 140, y + 230, x, y + 232); g.bezierCurveTo(x + 140, y + 230, x + 240, y + 150, x + 250, y); g.closePath(); pFill(pGrad(0, 0, [[0, '#1A3FA8'], [0.35, '#4F8CFF'], [0.55, '#8AB4FF'], [1, '#1A3FA8']], x - 250, x + 250));
    for (let q = 0; q < 7; q++){ pEll(x - 180 + q*60, y + 120 + 40*Math.sin(q*0.5)*0 + (Math.abs(q - 3) * 14), 12, 12); pFill('#FFFFFF', 0); }
    pEll(x, y, 250, 96); pFill('#8AB4FF'); pEll(x, y + 2, 232, 84); pFill('#EAF2FF', 6);
    pEll(x, y + 8, 218, 76); pFill(pGrad(y - 68, y + 84, [[0, '#FFFFFF'], [1, '#E6E8F0']]), 6);
    const cc = ['#FFD21E', '#2EE86A', '#FF8A1E', '#2EE8F0', '#FF3D7F', '#B97BFF'];
    for (let q = 0; q < 14; q++){ const a = q*2.39, r = 0.3 + 0.62*pauRr(q, 51), bx = x + Math.cos(a)*196*r, by = y + 8 + Math.sin(a)*64*r + 3*Math.sin(u*3 + q); if (Math.abs(bx - x) < 60 && Math.abs(by - y) < 26) continue;
      g.beginPath(); g.ellipse(bx, by, 17, 9, 0, 0, Math.PI*2); g.lineWidth = 14; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = cc[q % 6]; g.stroke(); } } },
};
const PAU_XOBJ = {
  coxinha(g){ const path = () => { g.beginPath(); g.moveTo(0, -205); g.bezierCurveTo(20, -172, 86, -112, 82, -58); g.bezierCurveTo(78, -10, 38, 0, 0, 0); g.bezierCurveTo(-38, 0, -78, -10, -82, -58); g.bezierCurveTo(-86, -112, -20, -172, 0, -205); g.closePath(); };
    const gr = g.createRadialGradient(-24, -96, 10, 0, -70, 120); gr.addColorStop(0, '#FFD27A'); gr.addColorStop(0.6, '#EA9A3C'); gr.addColorStop(1, '#B5621F'); path(); pFill(gr);
    g.save(); path(); g.clip(); for (let q = 0; q < 34; q++){ pEll(-76 + 152*pauRr(q, 3), -196 + 190*pauRr(q, 4), 4 + 3*pauRr(q, 5), 3 + 2*pauRr(q, 6)); g.fillStyle = q % 2 ? 'rgba(130,60,14,0.55)' : 'rgba(255,235,170,0.7)'; g.fill(); } g.restore();
    path(); g.lineWidth = 9; g.strokeStyle = PAU_INK; g.stroke(); pEll(-34, -98, 13, 34, 0.3); pFill('rgba(255,255,255,0.35)', 0); },
  ovo(g){ const gr = g.createRadialGradient(-22, -116, 8, 0, -84, 100); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#F0DDBA');
    g.beginPath(); g.moveTo(0, -176); g.bezierCurveTo(54, -176, 74, -84, 68, -52); g.bezierCurveTo(62, -12, 32, 0, 0, 0); g.bezierCurveTo(-32, 0, -62, -12, -68, -52); g.bezierCurveTo(-74, -84, -54, -176, 0, -176); g.closePath(); pFill(gr);
    pEll(-26, -116, 12, 26, 0.3); pFill('rgba(255,255,255,0.9)', 0); },
  biscoito(g){ pEll(0, -82, 82, 80); pFill(pGrad(-160, 0, [[0, '#F0C27A'], [1, '#C9873E']])); pEll(0, -82, 66, 64); g.lineWidth = 4; g.strokeStyle = 'rgba(140,80,30,0.35)'; g.stroke();
    [[-30, -110, 13], [22, -128, 11], [36, -70, 14], [-18, -54, 12], [-46, -78, 9], [8, -90, 8], [52, -104, 8]].forEach(([dx, dy, r]) => { pEll(dx, dy, r, r*0.85, 0.4); pFill('#4A2812', 4); }); },
  rosquinha(g){ pEll(0, -80, 86, 80); pFill('#E8A860'); g.beginPath(); for (let k = 0; k <= 24; k++){ const a = Math.PI + k*Math.PI/24*2, r = 74 + (k % 2 ? 6 : -4); g.lineTo(r*Math.cos(a), -84 + r*0.92*Math.sin(a)); } g.closePath(); pFill('#FF7AB6', 6);
    const cs = ['#FFD21E', '#2EE8F0', '#FFFFFF', '#2EE86A', '#7B3DFF']; for (let q = 0; q < 16; q++){ const a = q*2.4, r = 42 + 22*pauRr(q, 8); g.save(); g.translate(r*Math.cos(a), -84 + r*0.9*Math.sin(a)); g.rotate(q); g.fillStyle = cs[q % 5]; g.fillRect(-8, -3, 16, 6); g.restore(); }
    pEll(0, -84, 26, 22); pFill('#C98A4A', 6); },
  gelo(g){ g.save(); g.rotate(0.12); pRR(-70, -150, 140, 140, 26); pFill('rgba(205,246,255,0.92)'); g.beginPath(); g.moveTo(-70, -120); g.lineTo(-40, -150); g.lineTo(70, -150); g.lineTo(70, -40); g.lineWidth = 0; pRR(-50, -134, 100, 100, 18); pFill('rgba(255,255,255,0.45)', 0);
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-46, -122); g.lineTo(-20, -122); g.moveTo(-46, -122); g.lineTo(-46, -96); g.stroke(); g.restore(); },
  melancia(g){ g.beginPath(); g.moveTo(0, -4); g.lineTo(-104, -150); g.quadraticCurveTo(0, -210, 104, -150); g.closePath(); pFill('#FF4F5E');
    g.beginPath(); g.moveTo(-104, -150); g.quadraticCurveTo(0, -210, 104, -150); g.lineWidth = 34; g.strokeStyle = PAU_INK; g.stroke(); g.lineWidth = 22; g.strokeStyle = '#2E9E4A'; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-90, -138); g.quadraticCurveTo(0, -190, 90, -138); g.stroke();
    [[-40, -120], [0, -130], [40, -118], [-20, -82], [20, -80], [0, -44]].forEach(([dx, dy]) => { pEll(dx, dy, 6, 10, 0.2); pFill(PAU_INK, 0); }); },
  banana(g){ g.save(); g.rotate(-0.2); g.beginPath(); g.moveTo(-96, -150); g.bezierCurveTo(-110, -40, -20, 10, 96, -40); g.bezierCurveTo(40, -46, -40, -60, -70, -150); g.closePath(); pFill(pGrad(-160, 0, [[0, '#FFE680'], [1, '#FFC21E']]));
    pRR(-104, -168, 24, 26, 6); pFill('#6A4A20', 6); pEll(96, -40, 8, 8); pFill('#4A3418', 0); g.save(); g.globalAlpha = 0.5; g.beginPath(); g.moveTo(-80, -130); g.bezierCurveTo(-84, -60, -30, -26, 40, -36); g.lineWidth = 8; g.strokeStyle = '#FFF6C8'; g.stroke(); g.restore(); g.restore(); },
  morango(g){ g.beginPath(); g.moveTo(0, -2); g.bezierCurveTo(-56, -40, -86, -110, -66, -150); g.bezierCurveTo(-40, -184, 40, -184, 66, -150); g.bezierCurveTo(86, -110, 56, -40, 0, -2); g.closePath(); pFill(pGrad(-180, 0, [[0, '#FF6A6A'], [1, '#D21E3A']]));
    for (let q = 0; q < 14; q++){ const sx = -48 + 96*pauRr(q, 61), sy = -150 + 120*pauRr(q, 62); if (Math.abs(sx) > 60 - (sy + 150)*0.35) continue; pEll(sx, sy, 4, 6); pFill('#FFE680', 0); }
    [-1, 0, 1].forEach(d => { g.save(); g.translate(0, -166); g.rotate(d*0.8); pEll(0, -20, 14, 30); pFill('#3FD26A', 6); g.restore(); }); pEll(-30, -128, 10, 20, 0.4); pFill('rgba(255,255,255,0.45)', 0); },
  dado(g){ g.save(); g.rotate(0.1); g.beginPath(); g.moveTo(-70, -150); g.lineTo(-40, -178); g.lineTo(100, -178); g.lineTo(100, -40); g.lineTo(70, -10); g.lineTo(70, -150); g.closePath(); pFill('#D8D2F0');
    pRR(-70, -150, 140, 140, 22); pFill('#FFFFFF'); [[-36, -116], [36, -116], [0, -80], [-36, -44], [36, -44]].forEach(([dx, dy]) => { pEll(dx, dy, 13, 13); pFill('#E8323C', 0); }); g.restore(); },
  moeda(g){ pEll(0, -84, 82, 82); pFill(pGrad(-170, 0, [[0, '#FFF1A8'], [0.5, '#F0B400'], [1, '#B07A00']])); pEll(0, -84, 62, 62); g.lineWidth = 7; g.strokeStyle = '#B07A00'; g.stroke(); pStar(0, -84, 18, 40, 5, -Math.PI/2); pFill('#FFF1A8', 5);
    pEll(-36, -120, 10, 20, 0.6); pFill('rgba(255,255,255,0.6)', 0); },
  sapo(g, st){ const w = st.wig || 0;
    [-1, 1].forEach(d => { g.save(); g.translate(d*52, -30); g.rotate(d*(0.5 + 0.3*w)); pEll(d*26, 0, 34, 16); pFill('#2FB84A', 6); g.restore(); });
    pEll(0, -64, 82, 60); pFill(pGrad(-130, 0, [[0, '#7CF07A'], [1, '#2FB84A']])); pEll(0, -44, 50, 26); pFill('#C8F7A8', 0);
    [-1, 1].forEach(d => { pEll(d*40, -122, 28, 28); pFill('#5FDC5A'); pEll(d*40, -124, 18, 18); pFill('#FFFFFF', 5); pEll(d*40 + 3, -122, 8, 10); pFill(PAU_INK, 0); });
    g.beginPath(); g.arc(0, -82, 36, 0.2*Math.PI, 0.8*Math.PI); g.lineWidth = 7; g.strokeStyle = PAU_INK; g.lineCap = 'round'; g.stroke(); [-1, 1].forEach(d => { pEll(d*56, -76, 10, 6); pFill('rgba(255,120,150,0.6)', 0); }); },
  paodequeijo(g){ g.beginPath(); g.moveTo(-86, -10); g.bezierCurveTo(-98, -90, -60, -150, 0, -150); g.bezierCurveTo(60, -150, 98, -90, 86, -10); g.quadraticCurveTo(0, 6, -86, -10); g.closePath(); pFill(pGrad(-160, 0, [[0, '#FFD98A'], [1, '#E0A040']]));
    g.strokeStyle = 'rgba(160,100,30,0.45)'; g.lineWidth = 6; g.lineCap = 'round'; [[-40, -120, -10, -100], [14, -126, 40, -108], [-56, -70, -30, -58], [30, -70, 56, -56]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c)/2, b - 8, c, d); g.stroke(); });
    pEll(-30, -112, 16, 10, -0.4); pFill('rgba(255,255,255,0.45)', 0); },
  picole(g){ pRR(-14, -60, 28, 70, 10); pFill('#E8B070'); g.beginPath(); g.moveTo(-62, -60); g.lineTo(-62, -200); g.quadraticCurveTo(-62, -246, 0, -246); g.quadraticCurveTo(62, -246, 62, -200); g.lineTo(62, -60); g.closePath(); pFill(pGrad(-246, -60, [[0, '#FF7AB6'], [0.5, '#FF3D7F'], [1, '#B97BFF']]));
    g.save(); g.globalAlpha = 0.5; pRR(-44, -220, 16, 130, 8); pFill('#FFFFFF', 0); g.restore(); pEll(62, -200, 16, 20); pFill('#FFFFFF', 0); },
  brigadeiro(g){ g.beginPath(); g.moveTo(-74, -60); g.lineTo(-60, 0); g.lineTo(60, 0); g.lineTo(74, -60); g.closePath(); pFill('#8A4FD0'); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 5; for (let q = -3; q <= 3; q++){ g.beginPath(); g.moveTo(q*20, -58); g.lineTo(q*17, -4); g.stroke(); }
    pEll(0, -100, 70, 66); pFill(pGrad(-170, -30, [[0, '#6A3A1C'], [1, '#2A1408']]));
    for (let q = 0; q < 40; q++){ const a = q*2.4, r = 60*Math.sqrt(pauRr(q, 71)); g.save(); g.translate(r*Math.cos(a), -100 + r*0.95*Math.sin(a)); g.rotate(q); g.fillStyle = q % 3 ? '#1A0A04' : '#8A5A3A'; g.fillRect(-6, -2.5, 12, 5); g.restore(); }
    pEll(-24, -128, 12, 8, -0.4); pFill('rgba(255,255,255,0.4)', 0); },
};
PAU_BOIA.push('rosquinha', 'gelo', 'melancia', 'banana', 'picole');
Object.assign(PAU_SPLASH, {coxinha: 'TCHOF!', ovo: 'CREC!', biscoito: 'CROC!', rosquinha: 'PLOFT!', gelo: 'TINC!', melancia: 'SPLASH!', banana: 'FLOP!', morango: 'PLIC!', dado: 'TOC!', moeda: 'PLIM!', sapo: 'CROAC!', paodequeijo: 'PLOF!', picole: 'SPLISH!', brigadeiro: 'BLOP!'});
// o quadro do 0 ms no modo livre: a cena congelada no impacto + a comemoração (sem carta)
function pauDrawZeroLivre(ep, T){ const g = PX(); pauDrawScene(T.Ti, ep, T);
  g.save(); g.globalAlpha = 0.3; g.fillStyle = '#140C2A'; g.fillRect(0, 0, CW, CH); g.restore();
  g.save(); g.translate(540, 900); for (let k = 0; k < 24; k++){ g.rotate(Math.PI/12); g.fillStyle = k % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(255,210,30,0.14)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-120, -1500); g.lineTo(120, -1500); g.closePath(); g.fill(); } g.restore();
  const cols = [PAU_Y, PAU_PINK, PAU_CY, PAU_GRN, '#FFFFFF'];
  for (let k = 0; k < 90; k++){ const cx = 20 + 1040*pauRr(k, 21), cy = 330 + 1500*pauRr(k, 22); if (cx > 150 && cx < 930 && cy > 620 && cy < 1460) continue; g.save(); g.translate(cx, cy); g.rotate(pauRr(k, 23)*6); g.fillStyle = cols[k % 5]; g.fillRect(-12, -6, 24, 12); g.restore(); }
  pauDrawTop(ep);
  pStk(() => pRR(40, 340, CW - 80, 262, 40), PAU_INK, 0, 12);
  pTxt('VOCÊ PAUSOU NO', 540, 408, pFit('VOCÊ PAUSOU NO', 92, CW - 150), '#FFFFFF', {st: 18}); pTxt('QUADRO EXATO!', 540, 494, pFit('QUADRO EXATO!', 92, CW - 150), PAU_Y, {st: 18});
  const sub = 'NINGUÉM VAI ACREDITAR: PRINTA!', w = pW(sub, 46) + 60; g.save(); g.translate(CW/2, 588); g.rotate(-0.02); pStk(() => pRR(-w/2, -36, w, 72, 22), PAU_PINK, 7, 7); pTxt(sub, 0, 2, 46, '#FFFFFF'); g.restore();
  g.save(); g.translate(812, 790); g.rotate(0.1); pStar(0, 0, 120, 170, 14, 0.1); pFill(PAU_GRN, 10); pStar(0, 0, 98, 136, 14, 0.3); pFill(PAU_Y, 0); pTxt('0 ms', 0, 6, 92, PAU_INK); g.restore();
  pauDrawPanel(T.Ti, ep, T, 0); pauDrawFooter(ep);
  sticker2('COMENTA "CRAVEI" SE PAUSOU AQUI', 540, 1640, 42, PAU_Y, PAU_INK);
  pTxt('CARTA NOVA TODO DIA 12H · pausanozero.com.br', 540, 1730, 34, '#FFFFFF', {st: 9}); }
