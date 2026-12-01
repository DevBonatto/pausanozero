// ======================= PAUSA NO ZERO · emblemas, conquistas e o foguinho da sequência =======================
// Mais de 50 emblemas em 8 categorias. Cada um precisa de um número (k ≥ max) que o SERVIDOR calcula (pnz_emb_stats) e confere
// (pnz_emblem_ok / pnz_emb_def: a mesma tabela daqui). Raridade igual às cartas, com moldura e animação próprias:
//   Comum/Incomum: hexágono · Raro/Épico: + anel e brilho · Lendário: + asas douradas · Mítico: + brasão holográfico girando e órbita
// Secretos: o que pede fica escondido até a pessoa ganhar. O Founder é exclusivo do criador e não aparece nas Conquistas.
const PNZ_TIERS = {1: 'Comum', 2: 'Incomum', 3: 'Raro', 4: 'Épico', 5: 'Lendário', 6: 'Mítico', 7: 'Impossível', F: 'Exclusivo'};   // (o emblema)
const PNZ_PIONEIRO_ATE = Date.parse('2026-12-22T00:00:00-03:00');   // fim da Coleção 1
const PNZ_DIA0_ATE = Date.parse('2026-12-01T12:00:00-03:00');       // a primeira carta
const PNZ_GRUPOS = [['seq', 'Sequência', '🔥'], ['cartas', 'Coleção', '🃏'], ['mira', 'Precisão', '🎯'], ['raras', 'Raridade', '💎'], ['esp', 'Especiais', '⚡'], ['sec', 'Secretos', '🕵️'], ['dedic', 'Dedicação', '⏸️'], ['social', 'Comunidade', '👥'], ['hc', 'Hardcore', '💀']];

// desenhos (24×24): estilo adesivo, branco com contorno preto. Classes g-*: partes animadas (só nos conquistados)
const PNZ_GLY = (() => { const K = '#07040F', st = (w) => ' stroke="' + K + '" stroke-width="' + (w || 1.8) + '" stroke-linejoin="round"', F = 'font-family="PNZ,\'Arial Narrow\',Arial,sans-serif" font-weight="800"';
  const flame = '<path d="M12 2.5c.6 3.1 2.8 4.8 4.4 6.8 1.6 2 2.4 3.9 2.2 6.2-.3 3.4-3.1 5.9-6.6 5.9s-6.3-2.5-6.6-5.9c-.2-2.2.6-4 1.9-5.5.3 1.5 1.1 2.5 2.3 3-.3-2.6.5-4.9 1.8-6.9.6-.9 1.1-2.1 1.6-3.6z" fill="#fff"' + st() + '/><path class="g-flick" d="M12.2 12c.4 1.6 1.5 2.4 2.2 3.4.6.9.8 1.8.6 2.7-.3 1.4-1.5 2.3-2.9 2.3s-2.7-.9-2.9-2.3c-.2-1 .2-1.9.8-2.6.2.7.6 1.1 1.1 1.4-.1-1.2.3-2.2 1.1-4.9z" fill="#FFD21E"/>';
  const star = (fill) => '<path d="m12 2.8 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="' + (fill || '#fff') + '"' + st() + '/>';
  const gem = (x, y, s, fill) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-6.5-2 -3-6h6l3.5 4-6.5 10z" fill="' + (fill || '#fff') + '"' + st(1.8/s) + '/><path d="M-6.5-2h13M-3-6l3 14 3-14" fill="none"' + st(1.2/s) + '/></g>';
  const card = '<rect x="6.5" y="3" width="11" height="16" rx="2" fill="#fff"' + st() + '/><circle cx="12" cy="11" r="3" fill="none"' + st(1.6) + '/>';
  return {
    card, flame,
    cards: '<rect x="3.5" y="5" width="10" height="14" rx="1.8" transform="rotate(-12 8.5 12)" fill="#fff"' + st(1.7) + '/><rect x="10.5" y="4" width="10" height="14" rx="1.8" transform="rotate(10 15.5 11)" fill="#fff"' + st(1.7) + '/><circle cx="15.5" cy="11" r="2.3" fill="none"' + st(1.4) + '/>',
    trophy: '<path d="M7 3.5h10v4.5a5 5 0 0 1-10 0z" fill="#fff"' + st() + '/><path d="M7 5H4.5a2.5 2.5 0 0 0 2.6 4M17 5h2.5a2.5 2.5 0 0 1-2.6 4" fill="none"' + st(1.7) + ' stroke-linecap="round"/><path d="M12 13v3.5M8.5 19.5h7l-.8-3h-5.4z" fill="#fff"' + st() + '/><path class="g-tw" d="M12 4.6l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill="#FFD21E"/>',
    crown: '<path d="M3.5 17.5 2.5 7l5 4 4.5-6.5 4.5 6.5 5-4-1 10.5z" fill="#fff"' + st() + '/><path d="M4 20.5h16" fill="none"' + st() + ' stroke-linecap="round"/><circle class="g-tw" cx="12" cy="13" r="1.6" fill="#FF3D7F"/><circle class="g-tw" style="animation-delay:.6s" cx="7.5" cy="14" r="1.1" fill="#2EE8F0"/><circle class="g-tw" style="animation-delay:1.2s" cx="16.5" cy="14" r="1.1" fill="#2EE86A"/>',
    spark: '<path class="g-tw2" d="M12 2.5c.9 5 3.5 7.6 8.5 8.5-5 .9-7.6 3.5-8.5 8.5-.9-5-3.5-7.6-8.5-8.5 5-.9 7.6-3.5 8.5-8.5z" fill="#fff"' + st(1.7) + '/><path d="M19 2.5v3M17.5 4h3" fill="none"' + st(1.4) + ' stroke-linecap="round"/>',
    prism: '<path d="M2 12.5h7" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path class="g-glow" d="M15 11.5 23 7.5M15 12.5h8M15 13.5l8 4" fill="none" stroke-width="2" stroke-linecap="round" stroke="url(#pe-t6)"/><path d="M12 3.5 18.5 18h-13z" fill="#E9F6FF"' + st() + '/><path d="M12 7.5 15.3 15h-6.6z" fill="#fff" opacity=".7"/>',
    zero: '<g class="g-spin"><circle cx="12" cy="11.5" r="8" fill="#FFD21E"' + st(2.4) + '/><circle cx="12" cy="11.5" r="4.6" fill="' + K + '"/><rect x="9.9" y="9.2" width="1.6" height="4.6" rx=".5" fill="#FFD21E"/><rect x="12.5" y="9.2" width="1.6" height="4.6" rx=".5" fill="#FFD21E"/></g>',
    target: '<circle cx="12" cy="11.5" r="8" fill="#fff"' + st() + '/><circle cx="12" cy="11.5" r="4.3" fill="none"' + st(1.6) + '/><circle class="g-beat" cx="12" cy="11.5" r="1.6" fill="#FF3D7F"/>',
    scope: '<circle cx="12" cy="11.5" r="7.6" fill="#fff"' + st() + '/><path d="M12 1.8v5M12 16.2v5M2.3 11.5h5M16.7 11.5h5" fill="none"' + st(2) + ' stroke-linecap="round"/><circle class="g-beat" cx="12" cy="11.5" r="1.8" fill="#FF3D7F"/>',
    checks: '<rect x="1.8" y="6" width="20.4" height="11" rx="3.4" fill="#fff"' + st() + '/>' + [4.2, 9.6, 15].map((x, i) => '<path class="g-pop" style="animation-delay:' + (i*0.35) + 's" d="M' + x + ' 11.7l1.6 1.6 3.2-3.6" fill="none" stroke="#14A84F" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>').join(''),
    gem: gem(12, 11.5, 1, '#fff'),
    gems: gem(6.8, 13.5, 0.62, '#E3B5FF') + gem(17.2, 13.5, 0.62, '#8FB4FF') + gem(12, 8.2, 0.7, '#fff'),
    eye: '<path d="M2.5 11.5C5 7 8.3 5 12 5s7 2 9.5 6.5C19 16 15.7 18 12 18s-7-2-9.5-6.5z" fill="#fff"' + st() + '/><g class="g-blink"><circle cx="12" cy="11.5" r="3.4" fill="' + K + '"/><circle cx="13.2" cy="10.3" r="1" fill="#fff"/></g>',
    flag: '<path d="M6 21V3.5" fill="none"' + st(2) + ' stroke-linecap="round"/><path class="g-wave" d="M6.5 4h11l-2.5 4 2.5 4h-11z" fill="#fff"' + st() + '/>',
    compass: '<circle cx="12" cy="11.5" r="8.2" fill="#fff"' + st() + '/><g class="g-wig"><path d="M15.8 7.7 13.1 12.8 8 15.5l2.7-5.1z" fill="#FF3D7F"' + st(1.4) + '/></g><circle cx="12" cy="11.6" r="1" fill="' + K + '"/>',
    bolt: '<path class="g-flash" d="M13.5 2.5 5.5 13h5.5l-1.5 8.5 8-10.5H12z" fill="#fff"' + st() + '/>',
    tree: '<path d="M12 3 6 11h3l-4 6h14l-4-6h3z" fill="#fff"' + st() + '/><path d="M12 17v3.5" fill="none"' + st(2.2) + ' stroke-linecap="round"/><circle class="g-tw" cx="10" cy="13.2" r="1.1" fill="#FF3D7F"/><circle class="g-tw" style="animation-delay:.8s" cx="14" cy="9.6" r="1.1" fill="#FFD21E"/><circle class="g-tw" style="animation-delay:1.4s" cx="14.6" cy="14.2" r="1" fill="#2EE8F0"/>',
    clock: '<circle cx="12" cy="11.5" r="8.5" fill="#fff"' + st() + '/><path d="M12 4.3v1.6M12 17.1v1.6M4.8 11.5h1.6M17.6 11.5h1.6" stroke="' + K + '" stroke-width="1.4" stroke-linecap="round"/><rect x="11.3" y="7.3" width="1.4" height="4.6" rx=".7" fill="' + K + '"/><rect class="g-hand" x="11.4" y="4.9" width="1.2" height="7" rx=".6" fill="#FF3D7F"/><circle cx="12" cy="11.5" r="1.2" fill="' + K + '"/>',
    cal0: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.6" fill="#fff"' + st() + '/><path d="M3.5 10h17V7.6A2.6 2.6 0 0 0 17.9 5H6.1a2.6 2.6 0 0 0-2.6 2.6z" fill="#FF3D7F"' + st() + '/><path d="M8 3.2v3.6M16 3.2v3.6" stroke="' + K + '" stroke-width="2" stroke-linecap="round"/><text x="12" y="18.6" text-anchor="middle" ' + F + ' font-size="8.6" fill="' + K + '">0</text>',
    owl: '<path d="M4.5 4.5 7 7.4A7.6 7.6 0 0 1 12 6a7.6 7.6 0 0 1 5 1.4l2.5-2.9v9.6a7.5 7.5 0 0 1-15 0z" fill="#C9A27A"' + st() + '/><circle cx="8.8" cy="12" r="3" fill="#fff"' + st(1.4) + '/><circle cx="15.2" cy="12" r="3" fill="#fff"' + st(1.4) + '/><g class="g-blink"><circle cx="8.8" cy="12" r="1.5" fill="' + K + '"/><circle cx="15.2" cy="12" r="1.5" fill="' + K + '"/></g><path d="M11 15.2h2l-1 1.8z" fill="#FFB020"' + st(1) + '/>',
    spy: '<path d="M3.5 11.6c0-1.1 1.7-1.7 3.4-1.9L8.4 4.6h7.2l1.5 5.1c1.7.2 3.4.8 3.4 1.9 0 1.3-3.8 2.2-8.5 2.2s-8.5-.9-8.5-2.2z" fill="#2A1A3A"' + st() + '/><path d="M8 8.6h8" stroke="#FF3D7F" stroke-width="1.6"/><g class="g-glint"><rect x="4.6" y="14.6" width="6.2" height="4" rx="1.6" fill="' + K + '"/><rect x="13.2" y="14.6" width="6.2" height="4" rx="1.6" fill="' + K + '"/><path d="M10.8 16.2h2.4" stroke="' + K + '" stroke-width="1.4"/><path d="M6 15.6l1.4 0" stroke="#fff" stroke-width=".9" stroke-linecap="round"/><path d="M14.6 15.6l1.4 0" stroke="#fff" stroke-width=".9" stroke-linecap="round"/></g>',
    lastcard: card + '<path class="g-tw" d="M18.5 2.2l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="#FFD21E"' + st(1.1) + '/>',
    volcano: '<g class="g-smoke"><circle cx="11" cy="4.6" r="1.9" fill="#B3A8DC"/><circle cx="14" cy="3" r="1.5" fill="#B3A8DC"/></g><path d="M1.8 21 8.6 9.5h6.8L22.2 21z" fill="#8A6A5A"' + st() + '/><path class="g-glow" d="M8.6 9.5c1.2 1.5 2 2 3.4 1.1 1.4.9 2.2.4 3.4-1.1l-1 3.2-1.1-1.4-.9 3.4-1-2.6-1 1.6z" fill="#FF6A1E"/>',
    phoenix: '<g class="g-flap"><path d="M9 13.5C5 13.4 2.4 10.6 1.6 6.4 4 8.6 6.6 9.2 9.2 9.4M15 13.5c4-.1 6.6-2.9 7.4-7.1-2.4 2.2-5 2.8-7.6 3" fill="#FF8A1E"' + st(1.6) + '/></g><path d="M12 21.2c-3 0-5-2.2-5-5 0-2.2 1.4-3.6 2.6-5 .4 1.4 1.2 2.2 2 2.6-.2-2.6.8-4.6 2.2-6.4.4 2.6 3.2 4.6 3.2 8.8 0 2.8-2 5-5 5z" fill="#FFD21E"' + st() + '/><path class="g-flick" d="M12 20c-1.3 0-2.2-.9-2.2-2.1 0-1 .6-1.7 1.2-2.3.2.7.6 1 1 1.2-.1-1.2.4-2.1 1-2.9.2 1.2 1.4 2.1 1.4 4 0 1.2-1 2.1-2.4 2.1z" fill="#fff"/>',
    rainbow: '<g class="g-glow"><path d="M2.6 18a9.4 9.4 0 0 1 18.8 0" fill="none" stroke="#FF3D7F" stroke-width="2.4"/><path d="M5.2 18a6.8 6.8 0 0 1 13.6 0" fill="none" stroke="#FFD21E" stroke-width="2.4"/><path d="M7.8 18a4.2 4.2 0 0 1 8.4 0" fill="none" stroke="#2EE8F0" stroke-width="2.4"/></g><path d="M.8 18.6a2.6 2.6 0 0 1 4.6-1.8 2 2 0 0 1 2.8 1.8z" fill="#fff"' + st(1.4) + '/><path d="M15.8 18.6a2.6 2.6 0 0 1 4.6-1.8 2 2 0 0 1 2.8 1.8z" fill="#fff"' + st(1.4) + '/>',
    dumbbell: '<rect x="2" y="8.3" width="3" height="6.4" rx="1" fill="#fff"' + st(1.5) + '/><rect x="5" y="6.3" width="3.4" height="10.4" rx="1.1" fill="#fff"' + st(1.5) + '/><rect x="15.6" y="6.3" width="3.4" height="10.4" rx="1.1" fill="#fff"' + st(1.5) + '/><rect x="19" y="8.3" width="3" height="6.4" rx="1" fill="#fff"' + st(1.5) + '/><rect x="8.4" y="10.4" width="7.2" height="2.2" fill="#B3A8DC"' + st(1.3) + '/>',
    people: '<circle cx="9" cy="8" r="3.2" fill="#fff"' + st(1.7) + '/><path d="M3 18.5c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2z" fill="#fff"' + st(1.7) + '/><circle cx="16.2" cy="7.4" r="2.6" fill="#fff"' + st(1.6) + '/><path d="M15.4 12.4c2.9-.4 5.3 1.3 5.9 4.7h-4.6" fill="#fff"' + st(1.6) + '/>',
    people3: '<circle cx="6" cy="9" r="2.4" fill="#fff"' + st(1.5) + '/><circle cx="18" cy="9" r="2.4" fill="#fff"' + st(1.5) + '/><path d="M1.6 17.6c.5-2.6 2.2-3.9 4.4-3.9s3.4.8 4 2M22.4 17.6c-.5-2.6-2.2-3.9-4.4-3.9s-3.4.8-4 2" fill="#fff"' + st(1.5) + '/><circle cx="12" cy="7.4" r="3" fill="#FFD21E"' + st(1.6) + '/><path d="M6.6 19.5c.6-3.3 2.8-5 5.4-5s4.8 1.7 5.4 5z" fill="#FFD21E"' + st(1.6) + '/>',
    heart: '<path class="g-beat" d="M12 19.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 6.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill="#fff"' + st() + '/>',
    goldheart: '<path class="g-beat" d="M12 19.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 6.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill="#FFD21E"' + st() + '/><path d="M8.2 9.6a2 2 0 0 1 2-1.6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>',
    pause: '<rect x="4" y="4" width="16" height="15" rx="4" fill="#fff"' + st() + '/><g class="g-press"><rect x="9" y="7.5" width="2" height="8" rx=".6" fill="' + K + '"/><rect x="13" y="7.5" width="2" height="8" rx=".6" fill="' + K + '"/></g>',
    mega: '<path d="M4 9.5h3.5l8-4.5v13l-8-4.5H4z" fill="#fff"' + st() + '/><path d="M7.5 14l1.2 5h2.6l-1.1-4.2" fill="#fff"' + st(1.6) + '/><path class="g-wave2" d="M18.5 9a4 4 0 0 1 0 5" fill="none"' + st(1.7) + ' stroke-linecap="round"/>',
    starmic: '<g class="g-spin2">' + star('#FFD21E') + '</g><rect x="10.4" y="7.6" width="3.2" height="5.4" rx="1.6" fill="#fff"' + st(1.2) + '/><path d="M12 13v2.2" stroke="' + K + '" stroke-width="1.3"/>',
    star: star(),
    shield: '<path d="M12 2.8 19.5 5.6v5.6c0 4.7-3.2 8.2-7.5 9.9-4.3-1.7-7.5-5.2-7.5-9.9V5.6z" fill="#BFF4FF"' + st() + '/><path class="g-tw2" d="M12 7v9M8.2 9.2l7.6 4.6M15.8 9.2l-7.6 4.6" fill="none" stroke="#1C7FA6" stroke-width="1.5" stroke-linecap="round"/>',
    secret: '<circle cx="12" cy="11.5" r="8.5" fill="#2A2150"' + st() + '/><text x="12" y="16" text-anchor="middle" ' + F + ' font-size="12.5" fill="#B3A8DC">?</text>',
    // o Founder: a caveira do boneco do criador, com o 0 e o pause acesos em vermelho
    skull: '<path d="M12 2.8c4.7 0 7.6 3 7.6 7.2 0 2.6-1.2 4.5-3 5.6v2.6c0 .8-.6 1.4-1.4 1.4H8.8c-.8 0-1.4-.6-1.4-1.4v-2.6c-1.8-1.1-3-3-3-5.6 0-4.2 2.9-7.2 7.6-7.2z" fill="#E9E3D2"' + st() + '/>' +
      '<path d="M13.4 3.3l-.6 2 1 1.1-.8 1.8" fill="none" stroke="' + K + '" stroke-width=".9" stroke-linecap="round"/>' +
      '<ellipse cx="8.9" cy="10.4" rx="2.5" ry="2.2" fill="' + K + '"/><ellipse cx="15.1" cy="10.4" rx="2.5" ry="2.2" fill="' + K + '"/>' +
      '<g class="eyes"><ellipse cx="8.9" cy="10.5" rx="1" ry="1.25" fill="none" stroke="#FF1E3C" stroke-width=".85"/><rect x="13.95" y="9.25" width=".8" height="2.5" rx=".25" fill="#FF1E3C"/><rect x="15.45" y="9.25" width=".8" height="2.5" rx=".25" fill="#FF1E3C"/></g>' +
      '<path d="M12 12.6l-1 1.8h2z" fill="' + K + '"/><path d="M8.9 16.4h6.2M10.2 15.6v1.8M12 15.6v1.8M13.8 15.6v1.8" fill="none" stroke="' + K + '" stroke-width=".8" stroke-linecap="round"/>' +
      '<path d="M8.6 12.9c-.4.9-.5 1.8-.1 2.4.4-.6.4-1.5.1-2.4z" fill="#B0001E"/>'
  }; })();

// o catálogo. k = o número que o servidor calcula; max = quanto precisa (igual à pnz_emb_def do banco); n = selinho embaixo
const PNZ_EMB = [
  // 🔥 sequência
  {id: 'fogo3', nome: 'Aquecendo', tier: 1, g: 'flame', n: '3', grp: 'seq', k: 'best', max: 3, desc: 'Jogue 3 dias seguidos.'},
  {id: 'gelo', nome: 'Salvo pelo Gelo', tier: 2, g: 'shield', grp: 'seq', k: 'shields_used', max: 1, desc: 'Falte um dia e deixe um escudo 🧊 salvar sua sequência.'},
  {id: 'fogo7', nome: 'Em Chamas', tier: 3, g: 'flame', n: '7', grp: 'seq', k: 'best', max: 7, desc: 'Jogue 7 dias seguidos.'},
  {id: 'fogo14', nome: 'Pegando Fogo', tier: 4, g: 'flame', n: '14', grp: 'seq', k: 'best', max: 14, desc: 'Jogue 14 dias seguidos.'},
  {id: 'fogo30', nome: 'Incêndio', tier: 5, g: 'flame', n: '30', grp: 'seq', k: 'best', max: 30, desc: 'Jogue 30 dias seguidos.'},
  {id: 'fogo60', nome: 'Vulcão', tier: 5, g: 'volcano', n: '60', grp: 'seq', k: 'best', max: 60, desc: 'Jogue 60 dias seguidos.'},
  {id: 'fogo100', nome: 'Imortal', tier: 6, g: 'phoenix', n: '100', grp: 'seq', k: 'best', max: 100, desc: 'Jogue 100 dias seguidos. Coisa de lenda.'},
  // 🃏 coleção
  {id: 'primeira', nome: 'Primeira Pausa', tier: 1, g: 'card', grp: 'cartas', k: 'cards', max: 1, desc: 'Pegue sua primeira carta.'},
  {id: 'colec5', nome: 'Colecionador', tier: 2, g: 'cards', n: '5', grp: 'cartas', k: 'cards', max: 5, desc: 'Tenha 5 cartas.'},
  {id: 'colec10', nome: 'Fichário Cheio', tier: 3, g: 'cards', n: '10', grp: 'cartas', k: 'cards', max: 10, desc: 'Tenha 10 cartas.'},
  {id: 'colec15', nome: 'Quase Lá', tier: 4, g: 'cards', n: '15', grp: 'cartas', k: 'cards', max: 15, desc: 'Tenha 15 cartas.'},
  {id: 'banheiro', nome: 'Banheiro Completo', tier: 5, g: 'trophy', n: '21', grp: 'cartas', k: 'col1', max: 21, desc: 'Complete a Coleção 1: as 21 cartas do Banheiro.'},
  {id: 'secreta', nome: 'Rei do Trono', tier: 6, g: 'crown', grp: 'cartas', k: 'secret', max: 1, desc: 'Ganhe a carta secreta Nº 022 (só quem completa a coleção).'},
  {id: 'arcoiris', nome: 'Arco-íris', tier: 6, g: 'rainbow', n: '6', grp: 'cartas', k: 'cats', max: 6, desc: 'Tenha uma carta de cada categoria, da Comum à Mítica.'},
  // 🎯 precisão
  {id: 'holo1', nome: 'Brilhou', tier: 3, g: 'spark', grp: 'mira', k: 'holo', max: 1, desc: 'Pegue uma carta holográfica: erro de até 5 ms.'},
  {id: 'holo5', nome: 'Caçador de Holo', tier: 4, g: 'spark', n: '5', grp: 'mira', k: 'holo', max: 5, desc: 'Tenha 5 cartas holográficas.'},
  {id: 'deprimeira', nome: 'De Primeira', tier: 4, g: 'target', n: '5', grp: 'mira', k: 'firsttry', max: 5, desc: 'Ganhe 5 cartas logo na primeira tentativa de cada uma.'},
  {id: 'perfeito', nome: 'Dia Perfeito', tier: 4, g: 'checks', grp: 'mira', k: 'perfect', max: 1, desc: 'Acerte as 3 tentativas de um mesmo dia.'},
  {id: 'zero', nome: 'Pausa no Zero', tier: 5, g: 'zero', n: '0ms', grp: 'mira', k: 'zero', max: 1, desc: 'Crave 0 ms numa carta. O quadro exato.'},
  {id: 'zero3', nome: 'Mestre do Zero', tier: 6, g: 'zero', n: '3×', grp: 'mira', k: 'zero', max: 3, desc: 'Crave 0 ms em 3 cartas diferentes.'},
  {id: 'holo21', nome: 'Tudo Brilha', tier: 6, g: 'prism', n: '21', grp: 'mira', k: 'holo', max: 21, desc: 'Tenha 21 cartas holográficas.'},
  // 💎 raridade
  {id: 'raro', nome: 'Olho Clínico', tier: 2, g: 'eye', grp: 'raras', k: 'maxcat', max: 3, desc: 'Pegue uma carta Rara ou melhor.'},
  {id: 'epico', nome: 'Épico', tier: 4, g: 'gem', grp: 'raras', k: 'maxcat', max: 4, desc: 'Pegue uma carta Épica ou melhor.'},
  {id: 'lenda', nome: 'Lenda', tier: 5, g: 'gem', grp: 'raras', k: 'maxcat', max: 5, desc: 'Pegue uma carta Lendária ou melhor.'},
  {id: 'trinca', nome: 'Trinca Épica', tier: 5, g: 'gems', n: '3', grp: 'raras', k: 'epic', max: 3, desc: 'Tenha 3 cartas Épicas ou melhores.'},
  {id: 'mitico', nome: 'Mítico', tier: 6, g: 'gem', grp: 'raras', k: 'maxcat', max: 6, desc: 'Pegue uma carta Mítica. Só existem 5 cópias.'},
  // ⚡ especiais
  {id: 'relampago', nome: 'Relâmpago', tier: 3, g: 'bolt', grp: 'esp', k: 'zap', max: 1, desc: 'Pegue uma carta relâmpago antes de ela sumir.'},
  {id: 'natal', nome: 'Espírito de Natal', tier: 3, g: 'tree', grp: 'esp', k: 'xmas', max: 1, desc: 'Pegue a carta de evento de Natal.'},
  {id: 'descobridor', nome: 'Descobridor', tier: 4, g: 'compass', n: '001', grp: 'esp', k: 'disc', max: 1, desc: 'Seja o primeiro a pegar uma carta: a cópia nº 001.'},
  {id: 'horah', nome: 'Na Hora H', tier: 4, g: 'clock', grp: 'esp', k: 'hora', max: 1, desc: 'Pegue uma carta nos 5 primeiros minutos depois que ela sai.'},
  {id: 'pioneiro', nome: 'Pioneiro', tier: 4, g: 'flag', grp: 'esp', k: 'pioneer', max: 1, desc: 'Crie sua conta durante a Coleção 1 (até 21/12/2026).', ate: PNZ_PIONEIRO_ATE},
  {id: 'desbravador', nome: 'Desbravador', tier: 6, g: 'compass', n: '3×', grp: 'esp', k: 'disc', max: 3, desc: 'Seja o primeiro a pegar 3 cartas diferentes.'},
  // 🕵️ secretos (o que pede só aparece depois de ganhar)
  {id: 'coruja', nome: 'Coruja', tier: 3, g: 'owl', grp: 'sec', k: 'night', max: 5, secret: true, desc: 'Fez 5 tentativas de madrugada, entre 0h e 5h.'},
  {id: 'agente007', nome: 'Agente 007', tier: 5, g: 'spy', n: '007', grp: 'sec', k: 'c007', max: 1, secret: true, desc: 'Pegou a cópia nº 007 de uma carta.'},
  {id: 'ultima', nome: 'Última Cópia', tier: 5, g: 'lastcard', n: 'ÚLTIMA', grp: 'sec', k: 'last', max: 1, secret: true, desc: 'Pegou a última cópia de uma carta. Depois dela, acabou.'},
  {id: 'cirurgiao', nome: 'Cirurgião', tier: 5, g: 'scope', n: '±1', grp: 'sec', k: 'surg', max: 5, secret: true, desc: 'Fez 5 tentativas com erro de no máximo 1 ms.'},
  // ⏸️ dedicação
  {id: 'tent10', nome: 'Persistente', tier: 1, g: 'pause', n: '10', grp: 'dedic', k: 'tries', max: 10, desc: 'Faça 10 tentativas valendo carta.'},
  {id: 'tent50', nome: 'Dedo Nervoso', tier: 2, g: 'pause', n: '50', grp: 'dedic', k: 'tries', max: 50, desc: 'Faça 50 tentativas valendo carta.'},
  {id: 'treino50', nome: 'Treino Pesado', tier: 2, g: 'dumbbell', n: '50', grp: 'dedic', k: 'practices', max: 50, desc: 'Faça 50 treinos.'},
  {id: 'nivel5', nome: 'Nível 5', tier: 2, g: 'star', n: '5', grp: 'dedic', k: 'level', max: 5, desc: 'Chegue ao nível 5.'},
  {id: 'tent200', nome: 'Viciado em Pausa', tier: 4, g: 'pause', n: '200', grp: 'dedic', k: 'tries', max: 200, desc: 'Faça 200 tentativas valendo carta.'},
  {id: 'nivel10', nome: 'Nível 10', tier: 4, g: 'star', n: '10', grp: 'dedic', k: 'level', max: 10, desc: 'Chegue ao nível 10.'},
  {id: 'tent500', nome: 'Sem Limites', tier: 5, g: 'pause', n: '500', grp: 'dedic', k: 'tries', max: 500, desc: 'Faça 500 tentativas valendo carta.'},
  {id: 'nivel20', nome: 'Nível 20', tier: 6, g: 'star', n: '20', grp: 'dedic', k: 'level', max: 20, desc: 'Chegue ao nível 20.'},
  // 👥 comunidade
  {id: 'turma', nome: 'Turma', tier: 1, g: 'people', grp: 'social', k: 'following', max: 5, desc: 'Siga 5 jogadores.'},
  {id: 'panelinha', nome: 'Panelinha', tier: 2, g: 'people3', n: '3', grp: 'social', k: 'friends', max: 3, desc: 'Tenha 3 amigos (vocês se seguem).'},
  {id: 'curtido', nome: 'Curtido', tier: 2, g: 'heart', n: '10', grp: 'social', k: 'likes_in', max: 10, desc: 'Receba 10 curtidas nas suas cartas.'},
  {id: 'coracao', nome: 'Coração de Ouro', tier: 3, g: 'goldheart', n: '50', grp: 'social', k: 'likes_out', max: 50, desc: 'Curta 50 cartas dos outros jogadores.'},
  {id: 'popular', nome: 'Popular', tier: 3, g: 'people', n: '10', grp: 'social', k: 'followers', max: 10, desc: 'Tenha 10 seguidores.'},
  {id: 'influente', nome: 'Influente', tier: 4, g: 'mega', n: '50', grp: 'social', k: 'followers', max: 50, desc: 'Tenha 50 seguidores.'},
  {id: 'famoso', nome: 'Famoso', tier: 5, g: 'mega', n: '100', grp: 'social', k: 'followers', max: 100, desc: 'Tenha 100 seguidores.'},
  {id: 'celebridade', nome: 'Celebridade', tier: 6, g: 'starmic', n: '500', grp: 'social', k: 'followers', max: 500, desc: 'Tenha 500 seguidores.'},
  // 💀 hardcore: raridade Impossível. Pra pouquíssimos.
  {id: 'supremo', nome: 'Colecionador Supremo', tier: 7, g: 'cards', n: '50', grp: 'hc', k: 'cards', max: 50, desc: 'Tenha 50 cartas.'},
  {id: 'semerrar', nome: 'Sem Errar', tier: 7, g: 'checks', n: '7', grp: 'hc', k: 'perfect', max: 7, desc: 'Tenha 7 dias perfeitos: as 3 tentativas certas no mesmo dia.'},
  {id: 'reimitico', nome: 'Rei das Míticas', tier: 7, g: 'gem', n: '3', grp: 'hc', k: 'myth', max: 3, desc: 'Tenha 3 cartas Míticas.'},
  {id: 'dourado', nome: 'Banheiro Dourado', tier: 7, g: 'trophy', n: 'HOLO', grp: 'hc', k: 'col1holo', max: 21, desc: 'Tenha as 21 cartas da Coleção 1, todas holográficas.'},
  {id: 'zeroabs', nome: 'Zero Absoluto', tier: 7, g: 'zero', n: '10×', grp: 'hc', k: 'zero', max: 10, desc: 'Crave 0 ms em 10 cartas diferentes.'},
  {id: 'maodedeus', nome: 'Mão de Deus', tier: 7, g: 'scope', n: '25', grp: 'hc', k: 'surg', max: 25, desc: 'Faça 25 tentativas com erro de no máximo 1 ms.'},
  {id: 'desclenda', nome: 'Lenda dos Descobridores', tier: 7, g: 'compass', n: '10', grp: 'hc', k: 'disc', max: 10, desc: 'Seja o primeiro a pegar 10 cartas diferentes.'},
  {id: 'mil', nome: 'Mil Pausas', tier: 7, g: 'pause', n: '1000', grp: 'hc', k: 'tries', max: 1000, desc: 'Faça 1000 tentativas valendo carta.'},
  {id: 'nivel50', nome: 'Nível 50', tier: 7, g: 'star', n: '50', grp: 'hc', k: 'level', max: 50, desc: 'Chegue ao nível 50.'},
  {id: 'lendaviva', nome: 'Lenda Viva', tier: 7, g: 'phoenix', n: '365', grp: 'hc', k: 'best', max: 365, desc: 'Jogue 365 dias seguidos. Um ano inteiro sem falhar.'},
  {id: 'icone', nome: 'Ícone', tier: 7, g: 'starmic', n: '1000', grp: 'hc', k: 'followers', max: 1000, desc: 'Tenha 1000 seguidores.'},
  // exclusivo (não aparece nas Conquistas)
  {id: 'founder', nome: 'Founder', tier: 'F', g: 'skull', grp: 'exc', k: 'cri', max: 1, only: true, desc: 'Exclusivo do criador do Pausa no Zero. Ninguém mais tem esse.'}
];
const pnzEmbById = id => PNZ_EMB.find(b => b.id === id) || null;
const PNZ_TORD = t => t === 'F' ? 9 : +t;   // pra ordenar por raridade

// os números do jogador: o servidor manda prontos (est); se o banco ainda não tiver, calcula o que dá com as cartas
function pnzEmbStats(p){ p = p || {}; const EP = id => PAU_EPS.find(e => e.id === id) || (PAU_SECRETAS.ban.id === id ? PAU_SECRETAS.ban : null);
  const cs = (p.copies || []).filter(c => c.copy_no !== 0).map(c => [c, EP(c.card_id)]).filter(x => x[1]), nor = cs.filter(([, e]) => e.tipo !== 'secreta');
  const since = p.since ? Date.parse(p.since) : NaN, cri = !!(p.badge === 'criador' || (p.avatar && p.avatar.x === 'criador'));
  const s = {cards: nor.length, col1: nor.filter(([, e]) => e.set === 'ban').length, secret: cs.some(([, e]) => e.tipo === 'secreta') ? 1 : 0,
    holo: nor.filter(([c]) => c.holo).length, zero: nor.filter(([c]) => c.best_ms === 0).length, disc: nor.filter(([c]) => c.copy_no === 1).length,
    maxcat: nor.reduce((m, [, e]) => Math.max(m, e.cat), 0), cats: new Set(nor.map(([, e]) => e.cat)).size, epic: nor.filter(([, e]) => e.cat >= 4).length,
    myth: nor.filter(([, e]) => e.cat >= 6).length, col1holo: nor.filter(([c, e]) => c.holo && e.set === 'ban').length,
    zap: nor.filter(([, e]) => e.relampago).length, xmas: nor.filter(([, e]) => e.tipo === 'evento').length, c007: nor.filter(([c]) => c.copy_no === 7).length,
    last: 0, hora: 0, surg: 0, night: 0, perfect: 0, firsttry: 0, practices: 0, shields_used: 0, friends: 0, likes_out: 0,
    best: Math.max(p.best_streak || 0, p.streak || 0), level: p.level || 1, tries: p.tries || 0, followers: p.followers || 0, following: p.following || 0, likes_in: p.likes_in || 0,
    day0: !isNaN(since) && since < PNZ_DIA0_ATE ? 1 : 0, pioneer: !isNaN(since) && since < PNZ_PIONEIRO_ATE ? 1 : 0, cri: cri ? 1 : 0};
  if (p.est && typeof p.est === 'object') Object.keys(p.est).forEach(k => { const v = +p.est[k]; if (!isNaN(v)) s[k] = v; });
  return s; }
function pnzEmblems(p){ const s = pnzEmbStats(p);
  return PNZ_EMB.map(b => { const cur = s[b.k] || 0; return Object.assign({}, b, {cur: Math.min(cur, b.max), ok: cur >= b.max}); }); }
// o emblema principal (o do lado do nome). No perfil confere com os números; no feed o servidor já conferiu na hora de salvar.
function pnzMainEmb(p, list){ if (!p) return null; const t = p.avatar && typeof p.avatar.t === 'string' ? p.avatar.t : null, cri = p.badge === 'criador' || !!(p.avatar && p.avatar.x === 'criador');
  if (t === 'none') return null;
  if (t === 'founder' || (!t && cri)) return cri ? pnzEmbById('founder') : null;
  const b = t && pnzEmbById(t); if (!b || b.only) return cri ? pnzEmbById('founder') : null;
  if (list){ const x = list.find(y => y.id === b.id); if (!x || !x.ok) return cri ? pnzEmbById('founder') : null; }
  return b; }
// a vitrine (3 emblemas em destaque no perfil): os escolhidos; quem nunca escolheu mostra os 3 mais raros que tem
function pnzVitrine(p, list){ if (!p || !list) return []; const v = p.avatar && Array.isArray(p.avatar.v) ? p.avatar.v : null, ok = list.filter(b => b.ok && !b.only);
  if (v) return v.map(id => ok.find(b => b.id === id)).filter(Boolean).slice(0, 3);
  const main = pnzMainEmb(p, list); return ok.filter(b => !main || b.id !== main.id).sort((a, b) => PNZ_TORD(b.tier) - PNZ_TORD(a.tier)).slice(0, 3); }
const pnzVitrineSet = p => !!(p && p.avatar && Array.isArray(p.avatar.v));

// ---------------------------------------------------------------- desenho
// hexágono (64×64, centro 32,32) com sombra dura; a moldura cresce com a raridade
const PNZ_HEX = '32,10 51.05,21 51.05,43 32,54 12.95,43 12.95,21';
const PNZ_HEX_IN = '32,14.2 47.4,23.1 47.4,40.9 32,49.8 16.6,40.9 16.6,23.1';
const PNZ_RAYS = Array.from({length: 12}, (_, i) => { const a = i*Math.PI/6, b = 0.11, R = 31.5, p = (t) => (32 + R*Math.cos(t)).toFixed(1) + ' ' + (32 + R*Math.sin(t)).toFixed(1); return 'M32 32L' + p(a - b) + 'L' + p(a + b) + 'Z'; }).join('');
const PNZ_CREST = Array.from({length: 16}, (_, i) => { const a = -Math.PI/2 + i*Math.PI/8, r = i % 2 ? 22.5 : 31; return (32 + r*Math.cos(a)).toFixed(1) + ',' + (32 + r*Math.sin(a)).toFixed(1); }).join(' ');
const PNZ_WING = 'M14 22.5 3.2 16.4l2.6 6.2L.6 23.6l5.6 4.8L1.8 31l6.4 2.4-3 3.4L14 37.5z';
const PNZ_SPK = (x, y, r, d) => '<path class="spk" style="animation-delay:' + d + 's" d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="#fff"/>';
const PNZ_FLAME3 = [0, 120, 240].map(a => '<path transform="rotate(' + a + ' 32 32)" d="M32 .6c.9 1.8 2.4 2.7 2.4 4.6a2.4 2.4 0 0 1-4.8 0c0-1 .5-1.6 1-2.2.1.6.4.9.8 1-.2-1.2.1-2.3.6-3.4z" fill="#FFB020" stroke="#07040F" stroke-width=".9"/>').join('');
function pnzEmbSVG(b, off, hide, small){ const T = b.tier, F = T === 'F', fill = off ? 'url(#pe-off)' : 'url(#pe-t' + (F ? 'f' : T) + ')', on = !off && !small;
  let s = '<svg viewBox="' + (small ? '10.6 8.4 44 49.2' : '0 0 64 64') + '" aria-hidden="true"><g transform="translate(-.9 -1.3)">';
  if (on && (F || T >= 3)) s += '<circle class="gl" cx="32" cy="32" r="31" fill="url(#pe-gw' + (F ? 'f' : T) + ')"/>';
  if (on && T === 7) s += '<g class="cr"><polygon points="' + PNZ_CREST + '" fill="#1A0E12" stroke="#07040F" stroke-width="2.4" stroke-linejoin="round"/></g><g class="cr2"><polygon points="' + PNZ_CREST + '" transform="rotate(11.25 32 32) scale(.86) translate(5.2 5.2)" fill="url(#pe-lava)" stroke="#07040F" stroke-width="2" stroke-linejoin="round"/></g>';
  if (on && T === 6) s += '<g class="cr"><polygon points="' + PNZ_CREST + '" fill="url(#pe-t6)" stroke="#07040F" stroke-width="2.4" stroke-linejoin="round"/></g>';
  if (on && F) s += '<g class="ry"><path d="' + PNZ_RAYS + '" fill="#FF1E3C" opacity=".55"/></g>';
  if (on && T === 5) s += '<g class="wg"><path d="' + PNZ_WING + '" fill="url(#pe-t5)" stroke="#07040F" stroke-width="2" stroke-linejoin="round"/><path d="' + PNZ_WING + '" transform="translate(64 0) scale(-1 1)" fill="url(#pe-t5)" stroke="#07040F" stroke-width="2" stroke-linejoin="round"/></g>';
  s += '<polygon points="' + PNZ_HEX + '" transform="translate(1.8 2.6)" fill="#07040F" stroke="#07040F" stroke-width="4" stroke-linejoin="round"/>' +
    '<polygon class="hx" points="' + PNZ_HEX + '" fill="' + fill + '" stroke="#07040F" stroke-width="3.6" stroke-linejoin="round"/>';
  if (T === 7 && !off) s += '<g clip-path="url(#pe-clip)" class="lava"><path d="M14 30l8 3 4-6 7 4 6-7 5 5 7-2M18 44l6-5 5 3 6-6 5 4 6-3" fill="none" stroke="#FF6A1E" stroke-width="1.6" stroke-linejoin="round"/></g>';
  if (F) s += '<g clip-path="url(#pe-clip)" fill="#7A0018"><rect x="0" y="0" width="64" height="17"/><rect x="17" y="12" width="4.2" height="12" rx="2.1"/><rect x="25.5" y="12" width="4.2" height="8" rx="2.1"/><rect x="34" y="12" width="4.2" height="15" rx="2.1"/><rect x="42.5" y="12" width="4.2" height="9" rx="2.1"/></g>';
  s += '<polygon points="32,12 49.3,22 32,32 14.7,22" fill="#fff" opacity="' + (off ? '.05' : '.16') + '"/>';
  if (!off && T >= 3 && T !== 'F') s += '<polygon points="' + PNZ_HEX_IN + '" fill="none" stroke="' + (T === 7 ? '#FF8A1E' : '#fff') + '" stroke-opacity="' + (T === 7 ? '.8' : '.45') + '" stroke-width="1.3" stroke-linejoin="round"/>';
  if (on && (F || T >= 2)) s += '<g clip-path="url(#pe-clip)"><g transform="skewX(-20)"><rect class="sw" x="-6" y="0" width="12" height="64" fill="url(#pe-sweep)"/></g></g>';
  s += '<g transform="translate(18.2 16.6) scale(1.15)"' + (off ? ' opacity=".5"' : '') + '>' + PNZ_GLY[hide ? 'secret' : b.g] + '</g>';
  if (b.n && !hide){ const w = 8 + 5.6*b.n.length; s += '<rect x="' + (32 - w/2).toFixed(1) + '" y="45" width="' + w.toFixed(1) + '" height="11.5" rx="4" fill="' + (off ? '#3A2E63' : '#07040F') + '"/><text x="32" y="53.6" text-anchor="middle" font-family="PNZ,\'Arial Narrow\',Arial,sans-serif" font-weight="800" font-size="9.2" fill="' + (off ? '#8C82B8' : '#fff') + '">' + b.n + '</text>'; }
  if (off) s += '<g transform="translate(43 40)"><circle r="7.5" fill="#140E26" stroke="#3A2E63" stroke-width="2"/><rect x="-3.4" y="-1.3" width="6.8" height="5.4" rx="1.2" fill="#B3A8DC"/><path d="M-2.1-1.3v-1.6a2.1 2.1 0 0 1 4.2 0v1.6" fill="none" stroke="#B3A8DC" stroke-width="1.5"/></g>';
  if (on && T === 7) s += '<g class="orb">' + PNZ_FLAME3 + '</g>';
  if (on && T === 6) s += '<g class="orb"><circle cx="32" cy="1.6" r="2.4" fill="#fff" stroke="#07040F" stroke-width="1"/><circle cx="32" cy="62.4" r="1.8" fill="#FFD21E" stroke="#07040F" stroke-width="1"/></g>';
  if (on && F) s += '<g class="orb"><circle cx="32" cy="2" r="1.8" fill="#FF1E3C"/><circle cx="4" cy="40" r="1.3" fill="#FF5468"/><circle cx="58" cy="44" r="1.5" fill="#FF1E3C"/></g>';
  if (on && (F || T >= 4)) s += PNZ_SPK(9, 14, 4, 0) + PNZ_SPK(55, 18, 3.2, 0.7) + PNZ_SPK(53, 50, 3.6, 1.3) + (T >= 5 || F ? PNZ_SPK(11, 49, 3, 1.9) : '');
  return s + '</g></svg>'; }
// o emblema (tamanhos: xs no feed, sm, md na lista, lg no detalhe). Secreto que a pessoa não tem: aparece como "?"
function pnzEmbHTML(b, size, off){ if (!b) return ''; const hide = !!(off && b.secret), small = size === 'xs' || size === 'li';
  return '<span class="emb s-' + (size || 'md') + ' t' + b.tier + (off ? ' off' : '') + '" role="img" aria-label="' + (hide ? 'Emblema secreto' : 'Emblema ' + b.nome) + (off ? ' (ainda não conquistado)' : '') + '">' + pnzEmbSVG(b, off, hide, small) + '</span>'; }
// a etiqueta (como a tag do Discord): emblema + nome, na cor da raridade
function pnzTagHTML(b){ if (!b) return ''; return '<span class="tagp t' + b.tier + '">' + pnzEmbHTML(b, 'xs') + '<b>' + (b.tier === 'F' ? 'FOUNDER' : b.nome) + '</b></span>'; }

// o foguinho da sequência: aceso quando a pessoa já jogou hoje; apagadinho (cinza) quando ainda falta jogar
function pnzFlameSVG(on){ return '<svg class="fl' + (on ? '' : ' off') + '" viewBox="0 0 24 24" aria-hidden="true"><path class="fo" d="M12 1.8c.7 3.3 3 5.1 4.8 7.3 1.7 2.1 2.7 4.2 2.4 6.7-.4 3.8-3.4 6.4-7.2 6.4s-6.8-2.6-7.2-6.4c-.2-2.4.6-4.4 2.1-6 .3 1.6 1.2 2.7 2.4 3.3-.3-2.9.5-5.4 2-7.5.6-.9 1.2-2.2 1.7-3.8z"/><path class="fi" d="M12.3 11.4c.5 1.8 1.7 2.8 2.6 4 .7 1 1 2 .8 3.1-.3 1.6-1.8 2.8-3.6 2.8s-3.2-1.1-3.5-2.8c-.2-1.1.2-2.2 1-3 .2.8.7 1.3 1.3 1.6-.1-1.4.4-2.7 1.4-5.7z"/></svg>'; }
function pnzFlameHTML(n, on, cls){ n = n || 0; return '<span class="flm ' + (cls || '') + (n && on ? ' on' : '') + '" title="' + n + (n === 1 ? ' dia seguido' : ' dias seguidos') + '">' + pnzFlameSVG(!!(n && on)) + '<b>' + n + '</b></span>'; }

// as cores e degradês ficam num <svg> só, escondido (sem display:none, que apaga os degradês no Safari)
(function(){ const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const lin = (id, stops, x2, y2) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (x2 == null ? 1 : x2) + '" y2="' + (y2 == null ? 1 : y2) + '">' + stops.map(([o, c, a]) => '<stop offset="' + o + '" stop-color="' + c + '"' + (a != null ? ' stop-opacity="' + a + '"' : '') + '/>').join('') + '</linearGradient>';
  const rad = (id, c) => '<radialGradient id="' + id + '"><stop offset=".35" stop-color="' + c + '" stop-opacity=".7"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>';
  d.innerHTML = '<svg width="0" height="0"><defs>' +
    lin('pe-t1', [[0, '#FFFFFF'], [0.45, '#D4CEF0'], [1, '#7A71A3']]) + lin('pe-t2', [[0, '#C8FFD9'], [0.45, '#2EE86A'], [1, '#0E8A44']]) +
    lin('pe-t3', [[0, '#C9DBFF'], [0.45, '#4F8CFF'], [1, '#1A3FA8']]) + lin('pe-t4', [[0, '#F0D9FF'], [0.45, '#C06BFF'], [1, '#6A1FB0']]) +
    lin('pe-t5', [[0, '#FFF3B0'], [0.45, '#FFB020'], [1, '#C25E00']]) +
    '<radialGradient id="pe-t7" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#4A2A22"/><stop offset=".6" stop-color="#1C1012"/><stop offset="1" stop-color="#07040F"/></radialGradient>' +
    '<linearGradient id="pe-lava" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE680"/><stop offset=".4" stop-color="#FF8A1E"/><stop offset=".75" stop-color="#FF3D2E"/><stop offset="1" stop-color="#7A0018"/><animateTransform class="pe-anim" attributeName="gradientTransform" type="rotate" values="0 .5 .5;360 .5 .5" dur="4s" repeatCount="indefinite"/></linearGradient>' +
    '<linearGradient id="pe-t6" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF3D7F"/><stop offset=".25" stop-color="#FFD21E"/><stop offset=".5" stop-color="#2EE86A"/><stop offset=".75" stop-color="#2EE8F0"/><stop offset="1" stop-color="#7B3DFF"/><animateTransform class="pe-anim" attributeName="gradientTransform" type="rotate" values="0 .5 .5;360 .5 .5" dur="6s" repeatCount="indefinite"/></linearGradient>' +
    '<radialGradient id="pe-tf" cx=".5" cy=".55" r=".65"><stop offset="0" stop-color="#8A0022"/><stop offset=".55" stop-color="#3A000F"/><stop offset="1" stop-color="#07040F"/></radialGradient>' +
    lin('pe-off', [[0, '#2E2456'], [1, '#1D1536']]) + lin('pe-sweep', [[0, '#FFFFFF', 0], [0.5, '#FFFFFF', 0.75], [1, '#FFFFFF', 0]], 1, 0) +
    rad('pe-gw3', '#4F8CFF') + rad('pe-gw4', '#C06BFF') + rad('pe-gw5', '#FFB020') + rad('pe-gw6', '#FF3D7F') + rad('pe-gwf', '#FF1E3C') + rad('pe-gw7', '#FF5A1E') +
    lin('pe-fo', [[0, '#FFD21E'], [0.55, '#FF8A1E'], [1, '#FF3D2E']], 0, 1) + lin('pe-fi', [[0, '#FFFFFF'], [1, '#FFE680']], 0, 1) +
    '<clipPath id="pe-clip"><polygon points="' + PNZ_HEX + '"/></clipPath></defs></svg>';
  document.body.appendChild(d);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) d.querySelectorAll('.pe-anim').forEach(a => a.remove()); })();
