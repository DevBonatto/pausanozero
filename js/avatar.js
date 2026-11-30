// ======================= PAUSA NO ZERO · o boneco de cada jogador =======================
// desenhado no mesmo estilo adesivo do perfil (contorno grosso, sombra dura). Peças novas liberam conforme o nível.
const PNZ_SKIN = ['#FFD21E', '#FF8FC0', '#2EE86A', '#2EE8F0', '#B9AEE6', '#FF8A1E', '#C98B5B', '#F4F1FF'];
const PNZ_SHIRT = ['#7B3DFF', '#FF3D7F', '#1B1530', '#2EE86A', '#4F8CFF', '#FFD21E'];
const PNZ_BG = ['#2A1F55', '#FF3D7F', '#2EE8F0', '#FFD21E', '#2EE86A', '#FF8A1E', '#B9AEE6', 'holo'];
const PNZ_PARTS = [
  {k: 'c', nome: 'Cor', opts: PNZ_SKIN.map((c, i) => ({nome: 'Cor ' + (i + 1), lv: 1, cor: c}))},
  {k: 'o', nome: 'Olhos', opts: [{nome: 'Bolinha', lv: 1}, {nome: 'Feliz', lv: 1}, {nome: 'Bravo', lv: 1}, {nome: 'Sono', lv: 2}, {nome: 'Estrela', lv: 5}, {nome: 'Óculos escuros', lv: 8}]},
  {k: 'b', nome: 'Boca', opts: [{nome: 'Sorriso', lv: 1}, {nome: 'Uau', lv: 1}, {nome: 'Língua', lv: 3}, {nome: 'Dentuço', lv: 4}, {nome: 'Bigode', lv: 6}]},
  {k: 'h', nome: 'Cabeça', opts: [{nome: 'Nada', lv: 1}, {nome: 'Boné', lv: 1}, {nome: 'Touca de banho', lv: 2}, {nome: 'Topete', lv: 3}, {nome: 'Fone', lv: 4}, {nome: 'Patinho', lv: 7}, {nome: 'Coroa', lv: 10}, {nome: 'Auréola', lv: 12}]},
  {k: 's', nome: 'Camisa', opts: PNZ_SHIRT.map((c, i) => ({nome: 'Camisa ' + (i + 1), lv: 1, cor: c}))},
  {k: 'f', nome: 'Fundo', opts: PNZ_BG.map((c, i) => ({nome: c === 'holo' ? 'Holográfico' : 'Fundo ' + (i + 1), lv: c === 'holo' ? 15 : 1, cor: c}))}
];
// sem boneco salvo: um padrão que muda com o nome (cada jogador começa diferente)
function pnzAvatarCfg(av, name){ const h = [...(name || 'x')].reduce((a, ch) => (a*31 + ch.charCodeAt(0)) >>> 0, 7), a = av || {};
  const pick = (k, n, d) => Number.isInteger(a[k]) && a[k] >= 0 && a[k] < n ? a[k] : d;
  return {c: pick('c', PNZ_SKIN.length, h % PNZ_SKIN.length), o: pick('o', 6, (h >> 3) % 3), b: pick('b', 5, (h >> 5) % 2), h: pick('h', 8, (h >> 7) % 3), s: pick('s', PNZ_SHIRT.length, (h >> 9) % PNZ_SHIRT.length), f: pick('f', PNZ_BG.length - 1, (h >> 11) % (PNZ_BG.length - 1))}; }
// as peças que o nível ainda não libera voltam pro padrão (o boneco nunca mostra peça trancada)
function pnzAvatarAllowed(cfg, level){ const o = Object.assign({}, cfg); PNZ_PARTS.forEach(p => { const op = p.opts[o[p.k]]; if (!op || op.lv > level) o[p.k] = 0; }); return o; }
function pnzDrawAvatar(g0, cfg){ const keep = G; G = g0; const g = G, skin = PNZ_SKIN[cfg.c], bg = PNZ_BG[cfg.f], ink = PAU_INK;
  g.save(); g.clearRect(0, 0, 400, 400);
  if (bg === 'holo'){ const gr = g.createLinearGradient(0, 0, 400, 400); ['#FF3D7F', '#FFD21E', '#2EE86A', '#2EE8F0', '#7B3DFF'].forEach((c, i) => gr.addColorStop(i/4, c)); g.fillStyle = gr; } else g.fillStyle = bg; g.fillRect(0, 0, 400, 400);
  g.globalAlpha = 0.12; g.fillStyle = '#FFFFFF'; for (let k = 0; k < 12; k++){ g.save(); g.translate(200, 230); g.rotate(k*Math.PI/6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -330); g.lineTo(30, -330); g.closePath(); g.fill(); g.restore(); } g.globalAlpha = 1;
  // a camisa (com o logo)
  pStk(() => pEll(200, 452, 165, 130), PNZ_SHIRT[cfg.s], 12, 0); pLogoIcon(200, 372, 26);
  // a cabeça
  if (cfg.h === 7){ g.save(); g.shadowColor = '#FFD21E'; g.shadowBlur = 24; pEll(200, 62, 86, 22); g.lineWidth = 16; g.strokeStyle = ink; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#FFE680'; g.stroke(); g.restore(); }
  if (cfg.h === 4){ g.beginPath(); g.arc(200, 190, 132, Math.PI*1.05, Math.PI*1.95); g.lineWidth = 26; g.strokeStyle = ink; g.stroke(); g.lineWidth = 14; g.strokeStyle = '#FF3D7F'; g.stroke(); }
  pStk(() => pEll(200, 200, 122, 116), skin, 12, 10);
  pEll(128, 236, 22, 13); pFill('rgba(255,61,127,0.35)', 0); pEll(272, 236, 22, 13); pFill('rgba(255,61,127,0.35)', 0);
  // os olhos
  const L = 154, R = 246, Y = 192;
  if (cfg.o === 0 || cfg.o === 2){ [L, R].forEach(x => { pEll(x, Y, 24, 28); pFill('#FFFFFF', 8); pEll(x + 4, Y + 4, 12, 14); pFill(ink, 0); pEll(x + 8, Y - 2, 4, 4); pFill('#FFFFFF', 0); });
    if (cfg.o === 2){ g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = ink; g.beginPath(); g.moveTo(L - 28, Y - 44); g.lineTo(L + 22, Y - 30); g.moveTo(R + 28, Y - 44); g.lineTo(R - 22, Y - 30); g.stroke(); } }
  else if (cfg.o === 1){ g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = ink; [L, R].forEach(x => { g.beginPath(); g.arc(x, Y + 10, 22, Math.PI*1.15, Math.PI*1.85); g.stroke(); }); }
  else if (cfg.o === 3){ g.lineWidth = 11; g.lineCap = 'round'; g.strokeStyle = ink; [L, R].forEach(x => { g.beginPath(); g.arc(x, Y - 6, 22, Math.PI*0.15, Math.PI*0.85); g.stroke(); }); g.font = '800 46px ' + PFONT; g.fillStyle = ink; g.fillText('z', 300, 120); g.font = '800 32px ' + PFONT; g.fillText('z', 330, 92); }
  else if (cfg.o === 4){ [L, R].forEach(x => { pStar(x, Y, 13, 30, 5, -Math.PI/2); pFill('#FFD21E', 7); }); }
  else if (cfg.o === 5){ [L, R].forEach(x => { pRR(x - 38, Y - 26, 76, 50, 18); pFill(ink, 0); g.save(); g.globalAlpha = 0.5; pRR(x - 26, Y - 18, 22, 10, 5); pFill('#FFFFFF', 0); g.restore(); }); g.lineWidth = 10; g.strokeStyle = ink; g.beginPath(); g.moveTo(L + 38, Y - 8); g.lineTo(R - 38, Y - 8); g.stroke(); }
  // a boca
  const M = 262;
  if (cfg.b === 0){ g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = ink; g.beginPath(); g.arc(200, M - 22, 40, Math.PI*0.2, Math.PI*0.8); g.stroke(); }
  else if (cfg.b === 1){ pEll(200, M, 24, 30); pFill(ink, 0); pEll(200, M + 14, 14, 10); pFill('#FF6FA0', 0); }
  else if (cfg.b === 2){ pRR(184, M - 6, 32, 46, 16); pFill('#FF6FA0', 8); g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = ink; g.beginPath(); g.arc(200, M - 30, 44, Math.PI*0.18, Math.PI*0.82); g.stroke(); }
  else if (cfg.b === 3){ g.beginPath(); g.moveTo(152, M - 12); g.quadraticCurveTo(200, M + 52, 248, M - 12); g.closePath(); pFill(ink, 8); pRR(180, M - 12, 19, 26, 4); pFill('#FFFFFF', 4); pRR(201, M - 12, 19, 26, 4); pFill('#FFFFFF', 4); }
  else if (cfg.b === 4){ g.lineWidth = 10; g.lineCap = 'round'; g.strokeStyle = ink; g.beginPath(); g.arc(200, M - 6, 26, Math.PI*0.25, Math.PI*0.75); g.stroke();
    [-1, 1].forEach(d => { g.beginPath(); g.moveTo(200, M - 18); g.quadraticCurveTo(200 + d*40, M - 40, 200 + d*70, M - 8); g.quadraticCurveTo(200 + d*40, M - 22, 200, M - 6); g.closePath(); pFill('#5A3418', 6); }); }
  // o que vai na cabeça
  if (cfg.h === 1){ pStk(() => { g.beginPath(); g.moveTo(84, 150); g.bezierCurveTo(90, 40, 310, 40, 316, 150); g.closePath(); }, '#FF3D7F', 12, 6); pStk(() => pRR(196, 128, 150, 34, 17), '#FF3D7F', 12, 6); pLogoIcon(200, 104, 22); }
  else if (cfg.h === 2){ pStk(() => { g.beginPath(); for (let k = 0; k <= 16; k++){ const a = Math.PI + k*Math.PI/16, r = 136 + (k % 2 ? 10 : 0); g.lineTo(200 + r*Math.cos(a), 168 + r*0.82*Math.sin(a)); } g.closePath(); }, '#9FF3FF', 12, 6);
    [[150, 90], [230, 76], [270, 120], [120, 130], [200, 120]].forEach(([x, y]) => { pEll(x, y, 9, 9); pFill('#FFFFFF', 0); }); }
  else if (cfg.h === 3){ g.beginPath(); g.moveTo(130, 110); g.lineTo(160, 26); g.lineTo(190, 92); g.lineTo(214, 14); g.lineTo(240, 94); g.lineTo(276, 40); g.lineTo(276, 120); g.quadraticCurveTo(200, 70, 130, 110); g.closePath(); pFill(ink, 10); }
  else if (cfg.h === 4){ [76, 324].forEach(x => { pStk(() => pRR(x - 24, 160, 48, 84, 22), '#FF3D7F', 12, 4); }); }
  else if (cfg.h === 5){ g.save(); g.translate(206, 74); pStk(() => pEll(0, 20, 62, 40), '#FFD21E', 11, 6); pStk(() => pEll(34, -22, 36, 34), '#FFD21E', 11, 6); g.beginPath(); g.moveTo(64, -22); g.lineTo(96, -14); g.lineTo(64, -4); g.closePath(); pFill('#FF8A1E', 8); pEll(44, -30, 7, 8); pFill(ink, 0); g.restore(); }
  else if (cfg.h === 6){ pStk(() => { g.beginPath(); g.moveTo(112, 118); g.lineTo(104, 40); g.lineTo(150, 82); g.lineTo(200, 22); g.lineTo(250, 82); g.lineTo(296, 40); g.lineTo(288, 118); g.closePath(); }, '#FFD21E', 12, 6); [[150, 98, '#FF3D7F'], [200, 92, '#2EE8F0'], [250, 98, '#2EE86A']].forEach(([x, y, c]) => { pEll(x, y, 11, 11); pFill(c, 6); }); }
  g.restore(); G = keep; }
// o boneco exclusivo do criador (só quem tem o selo 'criador' no servidor): o "Pausador", encapuzado,
// caveira rachada, um olho com o 0 e o outro com o pause acesos em vermelho, sorriso costurado
function pnzDrawCreator(g0){ const keep = G; G = g0; const g = G, ink = PAU_INK, red = '#FF1E3C';
  g.save(); g.clearRect(0, 0, 400, 400);
  const bg = g.createRadialGradient(200, 210, 20, 200, 210, 300); bg.addColorStop(0, '#5A0016'); bg.addColorStop(0.55, '#24000C'); bg.addColorStop(1, '#07040F'); g.fillStyle = bg; g.fillRect(0, 0, 400, 400);
  g.globalAlpha = 0.16; g.fillStyle = '#FF1E3C'; for (let k = 0; k < 12; k++){ g.save(); g.translate(200, 230); g.rotate(k*Math.PI/6 + 0.26); g.beginPath(); g.moveTo(0, 0); g.lineTo(-22, -340); g.lineTo(22, -340); g.closePath(); g.fill(); g.restore(); } g.globalAlpha = 1;
  // escorrendo do topo
  g.fillStyle = '#7A0018'; g.beginPath(); g.moveTo(0, 0); g.lineTo(400, 0); g.lineTo(400, 22);
  [[372, 22, 54], [330, 26, 30], [286, 20, 78], [236, 24, 40], [168, 22, 66], [118, 26, 34], [64, 20, 88], [24, 24, 44]].forEach(([x, y, h]) => { g.lineTo(x + 10, y); g.lineTo(x + 10, y + h - 10); g.arc(x, y + h - 10, 10, 0, Math.PI); g.lineTo(x - 10, y); });
  g.lineTo(0, 22); g.closePath(); g.fill();
  // capa e capuz
  pStk(() => pEll(200, 452, 172, 132), '#140A22', 12, 0);
  pStk(() => { g.beginPath(); g.moveTo(52, 400); g.bezierCurveTo(40, 220, 70, 58, 200, 52); g.bezierCurveTo(330, 58, 360, 220, 348, 400); g.closePath(); }, '#1E1033', 12, 8);
  g.beginPath(); g.moveTo(84, 330); g.bezierCurveTo(84, 160, 120, 96, 200, 94); g.bezierCurveTo(280, 96, 316, 160, 316, 330); g.closePath(); pFill('#07040F', 0);
  // chifres furando o capuz
  [[-1, 120], [1, 280]].forEach(([d, x]) => { pStk(() => { g.beginPath(); g.moveTo(x - 18*d, 82); g.quadraticCurveTo(x + 6*d, 40, x + 34*d, 14); g.quadraticCurveTo(x + 14*d, 52, x + 16*d, 90); g.closePath(); }, '#2A1A3A', 10, 4); });
  // a caveira
  pStk(() => { g.beginPath(); g.moveTo(200, 108); g.bezierCurveTo(272, 108, 292, 160, 290, 210); g.bezierCurveTo(288, 262, 258, 300, 200, 304); g.bezierCurveTo(142, 300, 112, 262, 110, 210); g.bezierCurveTo(108, 160, 128, 108, 200, 108); g.closePath(); }, '#E9E3D2', 12, 8);
  g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = ink;
  g.beginPath(); g.moveTo(226, 112); g.lineTo(218, 138); g.lineTo(232, 152); g.lineTo(222, 176); g.moveTo(218, 138); g.lineTo(204, 146); g.stroke();
  g.beginPath(); g.moveTo(124, 236); g.lineTo(140, 244); g.lineTo(136, 262); g.stroke();
  // órbitas
  const L = 158, R = 242, Y = 200;
  [L, R].forEach((x, i) => { g.beginPath(); g.ellipse(x, Y, 34, 30, i ? 0.12 : -0.12, 0, Math.PI*2); pFill(ink, 0); });
  g.save(); g.shadowColor = red; g.shadowBlur = 26;
  g.lineWidth = 9; g.strokeStyle = red; g.beginPath(); g.ellipse(L, Y + 2, 12, 15, 0, 0, Math.PI*2); g.stroke();          // olho esquerdo: o 0
  g.fillStyle = red; pRR(R - 13, Y - 13, 9, 28, 3); g.fill(); pRR(R + 4, Y - 13, 9, 28, 3); g.fill();                         // olho direito: o pause
  g.restore();
  // lágrima de sangue saindo do 0
  g.fillStyle = '#B0001E'; g.beginPath(); g.moveTo(L - 4, Y + 30); g.quadraticCurveTo(L - 12, Y + 62, L - 4, Y + 70); g.quadraticCurveTo(L + 4, Y + 62, L - 4, Y + 30); g.fill();
  // nariz
  g.beginPath(); g.moveTo(200, 222); g.lineTo(188, 246); g.lineTo(212, 246); g.closePath(); pFill(ink, 0);
  // sorriso costurado de orelha a orelha
  g.lineWidth = 9; g.strokeStyle = ink; g.beginPath(); g.moveTo(128, 258); g.quadraticCurveTo(200, 296, 272, 258); g.stroke();
  g.lineWidth = 5; for (let k = 0; k <= 8; k++){ const t = k/8, x = 128 + 144*t, y = 258 + 2*(1 - t)*t*38*2 - 0; g.beginPath(); g.moveTo(x - 2, y - 13); g.lineTo(x + 2, y + 13); g.stroke(); }
  g.restore(); G = keep; }
const PNZ_AVCACHE = {};
function pnzAvatarURL(av, name, level){ const cri = !!(av && av.x === 'criador'), cfg = cri ? {x: 'criador'} : pnzAvatarAllowed(pnzAvatarCfg(av, name), level || 99), k = JSON.stringify(cfg); if (PNZ_AVCACHE[k]) return PNZ_AVCACHE[k];
  const c = document.createElement('canvas'); c.width = 400; c.height = 400; if (cri) pnzDrawCreator(c.getContext('2d')); else pnzDrawAvatar(c.getContext('2d'), cfg);
  const s = document.createElement('canvas'); s.width = 160; s.height = 160; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 160, 160);
  return (PNZ_AVCACHE[k] = s.toDataURL('image/png')); }
