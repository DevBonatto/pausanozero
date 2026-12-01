// ======================= PAUSA NO ZERO · emblemas, conquistas e o foguinho da sequência =======================
// Os emblemas saem dos dados que o servidor já confere (cartas, holo, tempos, sequência, seguidores...): aqui só calcula e desenha.
// Cada emblema tem uma raridade, igual às cartas (Comum → Mítica), com cor e animação próprias. O Founder é exclusivo do criador.
const PNZ_TIERS = {1: 'Comum', 2: 'Incomum', 3: 'Raro', 4: 'Épico', 5: 'Lendário', 6: 'Mítico', F: 'Exclusivo'};   // (o emblema)
const PNZ_PIONEIRO_ATE = Date.parse('2026-12-22T00:00:00-03:00');   // fim da Coleção 1
const PNZ_GRUPOS = [['seq', 'Sequência 🔥'], ['cartas', 'Coleção'], ['mira', 'Precisão'], ['raras', 'Raridade'], ['esp', 'Especiais'], ['dedic', 'Dedicação'], ['social', 'Comunidade'], ['exc', 'Exclusivo']];

// desenhos (24×24): estilo adesivo, branco com contorno preto
const PNZ_GLY = (() => { const K = '#07040F', st = (w) => ' stroke="' + K + '" stroke-width="' + (w || 1.8) + '" stroke-linejoin="round"';
  return {
    card: '<rect x="6.5" y="3" width="11" height="16" rx="2" fill="#fff"' + st() + '/><circle cx="12" cy="11" r="3" fill="none"' + st(1.6) + '/>',
    cards: '<rect x="3.5" y="5" width="10" height="14" rx="1.8" transform="rotate(-12 8.5 12)" fill="#fff"' + st(1.7) + '/><rect x="10.5" y="4" width="10" height="14" rx="1.8" transform="rotate(10 15.5 11)" fill="#fff"' + st(1.7) + '/><circle cx="15.5" cy="11" r="2.3" fill="none"' + st(1.4) + '/>',
    trophy: '<path d="M7 3.5h10v4.5a5 5 0 0 1-10 0z" fill="#fff"' + st() + '/><path d="M7 5H4.5a2.5 2.5 0 0 0 2.6 4M17 5h2.5a2.5 2.5 0 0 1-2.6 4" fill="none"' + st(1.7) + ' stroke-linecap="round"/><path d="M12 13v3.5M8.5 19.5h7l-.8-3h-5.4z" fill="#fff"' + st() + '/>',
    crown: '<path d="M3.5 17.5 2.5 7l5 4 4.5-6.5 4.5 6.5 5-4-1 10.5z" fill="#fff"' + st() + '/><path d="M4 20.5h16" fill="none"' + st() + ' stroke-linecap="round"/><circle cx="12" cy="13" r="1.4" fill="#FF3D7F"/>',
    spark: '<path d="M12 2.5c.9 5 3.5 7.6 8.5 8.5-5 .9-7.6 3.5-8.5 8.5-.9-5-3.5-7.6-8.5-8.5 5-.9 7.6-3.5 8.5-8.5z" fill="#fff"' + st(1.7) + '/><path d="M19 2.5v3M17.5 4h3" fill="none"' + st(1.4) + ' stroke-linecap="round"/>',
    zero: '<circle cx="12" cy="11.5" r="8" fill="#FFD21E"' + st(2.4) + '/><circle cx="12" cy="11.5" r="4.6" fill="' + K + '"/><rect x="9.9" y="9.2" width="1.6" height="4.6" rx=".5" fill="#FFD21E"/><rect x="12.5" y="9.2" width="1.6" height="4.6" rx=".5" fill="#FFD21E"/>',
    target: '<circle cx="12" cy="11.5" r="8" fill="#fff"' + st() + '/><circle cx="12" cy="11.5" r="4.3" fill="none"' + st(1.6) + '/><circle cx="12" cy="11.5" r="1.4" fill="' + K + '"/>',
    gem: '<path d="M5.5 8.5 9 4.5h6l3.5 4-6.5 10z" fill="#fff"' + st() + '/><path d="M5.5 8.5h13M9 4.5l3 14 3-14" fill="none"' + st(1.2) + '/>',
    eye: '<path d="M2.5 11.5C5 7 8.3 5 12 5s7 2 9.5 6.5C19 16 15.7 18 12 18s-7-2-9.5-6.5z" fill="#fff"' + st() + '/><circle cx="12" cy="11.5" r="3.4" fill="' + K + '"/><circle cx="13.2" cy="10.3" r="1" fill="#fff"/>',
    flag: '<path d="M6 21V3.5" fill="none"' + st(2) + ' stroke-linecap="round"/><path d="M6.5 4h11l-2.5 4 2.5 4h-11z" fill="#fff"' + st() + '/>',
    compass: '<circle cx="12" cy="11.5" r="8.2" fill="#fff"' + st() + '/><path d="M15.8 7.7 13.1 12.8 8 15.5l2.7-5.1z" fill="#FF3D7F"' + st(1.4) + '/><circle cx="12" cy="11.6" r="1" fill="' + K + '"/>',
    bolt: '<path d="M13.5 2.5 5.5 13h5.5l-1.5 8.5 8-10.5H12z" fill="#fff"' + st() + '/>',
    tree: '<path d="M12 3 6 11h3l-4 6h14l-4-6h3z" fill="#fff"' + st() + '/><path d="M12 17v3.5" fill="none"' + st(2.2) + ' stroke-linecap="round"/><circle cx="10" cy="13.2" r="1.1" fill="#FF3D7F"/><circle cx="14" cy="9.6" r="1.1" fill="#FFD21E"/>',
    flame: '<path d="M12 2.5c.6 3.1 2.8 4.8 4.4 6.8 1.6 2 2.4 3.9 2.2 6.2-.3 3.4-3.1 5.9-6.6 5.9s-6.3-2.5-6.6-5.9c-.2-2.2.6-4 1.9-5.5.3 1.5 1.1 2.5 2.3 3-.3-2.6.5-4.9 1.8-6.9.6-.9 1.1-2.1 1.6-3.6z" fill="#fff"' + st() + '/><path d="M12.2 12c.4 1.6 1.5 2.4 2.2 3.4.6.9.8 1.8.6 2.7-.3 1.4-1.5 2.3-2.9 2.3s-2.7-.9-2.9-2.3c-.2-1 .2-1.9.8-2.6.2.7.6 1.1 1.1 1.4-.1-1.2.3-2.2 1.1-4.9z" fill="#FFD21E"/>',
    star: '<path d="m12 2.8 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="#fff"' + st() + '/>',
    people: '<circle cx="9" cy="8" r="3.2" fill="#fff"' + st(1.7) + '/><path d="M3 18.5c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2z" fill="#fff"' + st(1.7) + '/><circle cx="16.2" cy="7.4" r="2.6" fill="#fff"' + st(1.6) + '/><path d="M15.4 12.4c2.9-.4 5.3 1.3 5.9 4.7h-4.6" fill="#fff"' + st(1.6) + '/>',
    heart: '<path d="M12 19.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 6.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill="#fff"' + st() + '/>',
    pause: '<rect x="4" y="4" width="16" height="15" rx="4" fill="#fff"' + st() + '/><rect x="9" y="7.5" width="2" height="8" rx=".6" fill="' + K + '"/><rect x="13" y="7.5" width="2" height="8" rx=".6" fill="' + K + '"/>',
    mega: '<path d="M4 9.5h3.5l8-4.5v13l-8-4.5H4z" fill="#fff"' + st() + '/><path d="M7.5 14l1.2 5h2.6l-1.1-4.2" fill="#fff"' + st(1.6) + '/><path d="M18.5 9a4 4 0 0 1 0 5" fill="none"' + st(1.7) + ' stroke-linecap="round"/>',
    shield: '<path d="M12 2.8 19.5 5.6v5.6c0 4.7-3.2 8.2-7.5 9.9-4.3-1.7-7.5-5.2-7.5-9.9V5.6z" fill="#BFF4FF"' + st() + '/><path d="M12 7v9M8.2 9.2l7.6 4.6M15.8 9.2l-7.6 4.6" fill="none" stroke="#1C7FA6" stroke-width="1.5" stroke-linecap="round"/>',
    // o Founder: a caveira do boneco do criador, com o 0 e o pause acesos em vermelho
    skull: '<path d="M12 2.8c4.7 0 7.6 3 7.6 7.2 0 2.6-1.2 4.5-3 5.6v2.6c0 .8-.6 1.4-1.4 1.4H8.8c-.8 0-1.4-.6-1.4-1.4v-2.6c-1.8-1.1-3-3-3-5.6 0-4.2 2.9-7.2 7.6-7.2z" fill="#E9E3D2"' + st() + '/>' +
      '<path d="M13.4 3.3l-.6 2 1 1.1-.8 1.8" fill="none" stroke="' + K + '" stroke-width=".9" stroke-linecap="round"/>' +
      '<ellipse cx="8.9" cy="10.4" rx="2.5" ry="2.2" fill="' + K + '"/><ellipse cx="15.1" cy="10.4" rx="2.5" ry="2.2" fill="' + K + '"/>' +
      '<g class="eyes"><ellipse cx="8.9" cy="10.5" rx="1" ry="1.25" fill="none" stroke="#FF1E3C" stroke-width=".85"/><rect x="13.95" y="9.25" width=".8" height="2.5" rx=".25" fill="#FF1E3C"/><rect x="15.45" y="9.25" width=".8" height="2.5" rx=".25" fill="#FF1E3C"/></g>' +
      '<path d="M12 12.6l-1 1.8h2z" fill="' + K + '"/><path d="M8.9 16.4h6.2M10.2 15.6v1.8M12 15.6v1.8M13.8 15.6v1.8" fill="none" stroke="' + K + '" stroke-width=".8" stroke-linecap="round"/>' +
      '<path d="M8.6 12.9c-.4.9-.5 1.8-.1 2.4.4-.6.4-1.5.1-2.4z" fill="#B0001E"/>'
  }; })();

// o catálogo: g = desenho, n = número no selinho, goal(s) = [quanto tem, quanto precisa]
const PNZ_EMB = [
  {id: 'fogo3', nome: 'Aquecendo', tier: 1, g: 'flame', n: '3', grp: 'seq', desc: 'Jogue 3 dias seguidos.', goal: s => [s.best, 3]},
  {id: 'fogo7', nome: 'Em Chamas', tier: 3, g: 'flame', n: '7', grp: 'seq', desc: 'Jogue 7 dias seguidos.', goal: s => [s.best, 7]},
  {id: 'fogo14', nome: 'Pegando Fogo', tier: 4, g: 'flame', n: '14', grp: 'seq', desc: 'Jogue 14 dias seguidos.', goal: s => [s.best, 14]},
  {id: 'fogo30', nome: 'Incêndio', tier: 5, g: 'flame', n: '30', grp: 'seq', desc: 'Jogue 30 dias seguidos.', goal: s => [s.best, 30]},
  {id: 'fogo100', nome: 'Imortal', tier: 6, g: 'flame', n: '100', grp: 'seq', desc: 'Jogue 100 dias seguidos.', goal: s => [s.best, 100]},
  {id: 'primeira', nome: 'Primeira Pausa', tier: 1, g: 'card', grp: 'cartas', desc: 'Pegue sua primeira carta.', goal: s => [s.cards, 1]},
  {id: 'colec5', nome: 'Colecionador', tier: 2, g: 'cards', n: '5', grp: 'cartas', desc: 'Tenha 5 cartas.', goal: s => [s.cards, 5]},
  {id: 'colec10', nome: 'Fichário Cheio', tier: 3, g: 'cards', n: '10', grp: 'cartas', desc: 'Tenha 10 cartas.', goal: s => [s.cards, 10]},
  {id: 'banheiro', nome: 'Banheiro Completo', tier: 5, g: 'trophy', n: '21', grp: 'cartas', desc: 'Complete a Coleção 1: as 21 cartas do Banheiro.', goal: s => [s.col1, 21]},
  {id: 'secreta', nome: 'Rei do Trono', tier: 6, g: 'crown', grp: 'cartas', desc: 'Ganhe a carta secreta Nº 022 (só quem completa a coleção).', goal: s => [s.secret, 1]},
  {id: 'holo1', nome: 'Brilhou', tier: 3, g: 'spark', grp: 'mira', desc: 'Pegue uma carta holográfica: erro de até 5 ms.', goal: s => [s.holo, 1]},
  {id: 'holo5', nome: 'Caçador de Holo', tier: 4, g: 'spark', n: '5', grp: 'mira', desc: 'Tenha 5 cartas holográficas.', goal: s => [s.holo, 5]},
  {id: 'zero', nome: 'Pausa no Zero', tier: 5, g: 'zero', n: '0ms', grp: 'mira', desc: 'Crave 0 ms numa carta. O quadro exato.', goal: s => [s.zero, 1]},
  {id: 'raro', nome: 'Olho Clínico', tier: 2, g: 'eye', grp: 'raras', desc: 'Pegue uma carta Rara ou melhor.', goal: s => [s.maxCat >= 3 ? 1 : 0, 1]},
  {id: 'epico', nome: 'Épico', tier: 4, g: 'gem', grp: 'raras', desc: 'Pegue uma carta Épica ou melhor.', goal: s => [s.maxCat >= 4 ? 1 : 0, 1]},
  {id: 'lenda', nome: 'Lenda', tier: 5, g: 'gem', grp: 'raras', desc: 'Pegue uma carta Lendária ou melhor.', goal: s => [s.maxCat >= 5 ? 1 : 0, 1]},
  {id: 'mitico', nome: 'Mítico', tier: 6, g: 'gem', grp: 'raras', desc: 'Pegue uma carta Mítica. Só existem 5 cópias.', goal: s => [s.maxCat >= 6 ? 1 : 0, 1]},
  {id: 'descobridor', nome: 'Descobridor', tier: 4, g: 'compass', n: '001', grp: 'esp', desc: 'Seja o primeiro a pegar uma carta: a cópia nº 001.', goal: s => [s.disc, 1]},
  {id: 'relampago', nome: 'Relâmpago', tier: 3, g: 'bolt', grp: 'esp', desc: 'Pegue uma carta relâmpago antes de ela sumir.', goal: s => [s.zap, 1]},
  {id: 'natal', nome: 'Espírito de Natal', tier: 3, g: 'tree', grp: 'esp', desc: 'Pegue a carta de evento de Natal.', goal: s => [s.xmas, 1]},
  {id: 'pioneiro', nome: 'Pioneiro', tier: 4, g: 'flag', grp: 'esp', desc: 'Crie sua conta durante a Coleção 1 (até 21/12/2026).', goal: s => [s.pioneer, 1], ate: PNZ_PIONEIRO_ATE},
  {id: 'tent10', nome: 'Persistente', tier: 1, g: 'pause', n: '10', grp: 'dedic', desc: 'Faça 10 tentativas valendo carta.', goal: s => [s.tries, 10]},
  {id: 'tent50', nome: 'Dedo Nervoso', tier: 2, g: 'pause', n: '50', grp: 'dedic', desc: 'Faça 50 tentativas valendo carta.', goal: s => [s.tries, 50]},
  {id: 'tent200', nome: 'Viciado em Pausa', tier: 4, g: 'pause', n: '200', grp: 'dedic', desc: 'Faça 200 tentativas valendo carta.', goal: s => [s.tries, 200]},
  {id: 'nivel5', nome: 'Nível 5', tier: 2, g: 'star', n: '5', grp: 'dedic', desc: 'Chegue ao nível 5.', goal: s => [s.level, 5]},
  {id: 'nivel10', nome: 'Nível 10', tier: 4, g: 'star', n: '10', grp: 'dedic', desc: 'Chegue ao nível 10.', goal: s => [s.level, 10]},
  {id: 'turma', nome: 'Turma', tier: 1, g: 'people', grp: 'social', desc: 'Siga 5 jogadores.', goal: s => [s.following, 5]},
  {id: 'curtido', nome: 'Curtido', tier: 2, g: 'heart', n: '10', grp: 'social', desc: 'Receba 10 curtidas nas suas cartas.', goal: s => [s.likes, 10]},
  {id: 'popular', nome: 'Popular', tier: 3, g: 'people', n: '10', grp: 'social', desc: 'Tenha 10 seguidores.', goal: s => [s.followers, 10]},
  {id: 'famoso', nome: 'Famoso', tier: 5, g: 'mega', n: '100', grp: 'social', desc: 'Tenha 100 seguidores.', goal: s => [s.followers, 100]},
  {id: 'founder', nome: 'Founder', tier: 'F', g: 'skull', grp: 'exc', desc: 'Exclusivo do criador do Pausa no Zero. Ninguém mais tem esse.', goal: s => [s.cri, 1], only: true}
];
const pnzEmbById = id => PNZ_EMB.find(b => b.id === id) || null;

// os números do jogador (as cópias do criador, nº 000, não contam: emblema é de quem joga)
function pnzEmbStats(p){ p = p || {}; const EP = id => PAU_EPS.find(e => e.id === id) || (PAU_SECRETAS.ban.id === id ? PAU_SECRETAS.ban : null);
  const cs = (p.copies || []).filter(c => c.copy_no !== 0).map(c => [c, EP(c.card_id)]).filter(x => x[1]), nor = cs.filter(([, e]) => e.tipo !== 'secreta');
  const since = p.since ? Date.parse(p.since) : NaN, cri = !!(p.badge === 'criador' || (p.avatar && p.avatar.x === 'criador'));
  return {cards: nor.length, holo: nor.filter(([c]) => c.holo).length, zero: nor.some(([c]) => c.best_ms === 0) ? 1 : 0, disc: nor.filter(([c]) => c.copy_no === 1).length,
    maxCat: nor.reduce((m, [, e]) => Math.max(m, e.cat), 0), zap: nor.some(([, e]) => e.relampago) ? 1 : 0, xmas: nor.some(([, e]) => e.tipo === 'evento') ? 1 : 0,
    secret: cs.some(([, e]) => e.tipo === 'secreta') ? 1 : 0, col1: nor.filter(([, e]) => e.set === 'ban').length,
    best: Math.max(p.best_streak || 0, p.streak || 0), level: p.level || 1, tries: p.tries || 0, followers: p.followers || 0, following: p.following || 0, likes: p.likes_in || 0,
    pioneer: !isNaN(since) && since < PNZ_PIONEIRO_ATE ? 1 : 0, cri: cri ? 1 : 0}; }
function pnzEmblems(p){ const s = pnzEmbStats(p);
  return PNZ_EMB.map(b => { const [cur, max] = b.goal(s); return Object.assign({}, b, {cur: Math.min(cur, max), max, ok: cur >= max}); }); }
// o emblema principal (o que aparece do lado do nome). No perfil confere se a pessoa tem mesmo; no feed só tem o que ela escolheu.
function pnzMainEmb(p, list){ if (!p) return null; const t = p.avatar && typeof p.avatar.t === 'string' ? p.avatar.t : null, cri = p.badge === 'criador' || !!(p.avatar && p.avatar.x === 'criador');
  if (t === 'none') return null;   // escolheu não mostrar nenhum
  if (t === 'founder' || (!t && cri)) return cri ? pnzEmbById('founder') : null;
  const b = t && pnzEmbById(t); if (!b || b.only) return cri ? pnzEmbById('founder') : null;
  if (list){ const x = list.find(y => y.id === b.id); if (!x || !x.ok) return cri ? pnzEmbById('founder') : null; }
  return b; }

// ---------------------------------------------------------------- desenho
// hexágono (64×64, centro 32,32) com sombra dura, brilho, raios/estrelinhas conforme a raridade
const PNZ_HEX = '32,10 51.05,21 51.05,43 32,54 12.95,43 12.95,21';
const PNZ_RAYS = Array.from({length: 12}, (_, i) => { const a = i*Math.PI/6, b = 0.11, R = 31.5, p = (t) => (32 + R*Math.cos(t)).toFixed(1) + ' ' + (32 + R*Math.sin(t)).toFixed(1); return 'M32 32L' + p(a - b) + 'L' + p(a + b) + 'Z'; }).join('');
const PNZ_SPK = (x, y, r, d) => '<path class="spk" style="animation-delay:' + d + 's" d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="#fff"/>';
function pnzEmbSVG(b, off){ const T = b.tier, F = T === 'F', fill = off ? 'url(#pe-off)' : 'url(#pe-t' + (F ? 'f' : T) + ')', hi = !off && (F || T >= 3);
  let s = '<svg viewBox="0 0 64 64" aria-hidden="true">';
  if (hi) s += '<circle class="gl" cx="32" cy="32" r="31" fill="url(#pe-gw' + (F ? 'f' : T) + ')"/>';
  if (!off && (F || T >= 5)) s += '<g class="ry"><path d="' + PNZ_RAYS + '" fill="' + (F ? '#FF1E3C' : T === 6 ? '#FFFFFF' : '#FFE680') + '" opacity="' + (F ? '.55' : '.6') + '"/></g>';
  s += '<polygon points="' + PNZ_HEX + '" transform="translate(1.8 2.6)" fill="#07040F" stroke="#07040F" stroke-width="4" stroke-linejoin="round"/>' +
    '<polygon class="hx" points="' + PNZ_HEX + '" fill="' + fill + '" stroke="#07040F" stroke-width="3.6" stroke-linejoin="round"/>';
  // Founder: escorrendo do topo, igual ao boneco do criador
  if (F) s += '<g clip-path="url(#pe-clip)" fill="#7A0018"><rect x="0" y="0" width="64" height="17"/><rect x="17" y="12" width="4.2" height="12" rx="2.1"/><rect x="25.5" y="12" width="4.2" height="8" rx="2.1"/><rect x="34" y="12" width="4.2" height="15" rx="2.1"/><rect x="42.5" y="12" width="4.2" height="9" rx="2.1"/></g>';
  s += '<polygon points="32,12 49.3,22 32,32 14.7,22" fill="#fff" opacity="' + (off ? '.05' : '.16') + '"/>';
  if (!off && (F || T >= 2)) s += '<g clip-path="url(#pe-clip)"><g transform="skewX(-20)"><rect class="sw" x="-6" y="0" width="12" height="64" fill="url(#pe-sweep)"/></g></g>';
  s += '<g transform="translate(18.2 16.6) scale(1.15)"' + (off ? ' opacity=".5"' : '') + '>' + PNZ_GLY[b.g] + '</g>';
  if (b.n){ const w = 8 + 5.6*b.n.length; s += '<rect x="' + (32 - w/2).toFixed(1) + '" y="45" width="' + w.toFixed(1) + '" height="11.5" rx="4" fill="' + (off ? '#3A2E63' : '#07040F') + '"/><text x="32" y="53.6" text-anchor="middle" font-family="PNZ,\'Arial Narrow\',Arial,sans-serif" font-weight="800" font-size="9.2" fill="' + (off ? '#8C82B8' : '#fff') + '">' + b.n + '</text>'; }
  if (off) s += '<g transform="translate(43 40)"><circle r="7.5" fill="#140E26" stroke="#3A2E63" stroke-width="2"/><rect x="-3.4" y="-1.3" width="6.8" height="5.4" rx="1.2" fill="#B3A8DC"/><path d="M-2.1-1.3v-1.6a2.1 2.1 0 0 1 4.2 0v1.6" fill="none" stroke="#B3A8DC" stroke-width="1.5"/></g>';
  if (!off && (F || T >= 4)) s += PNZ_SPK(9, 14, 4, 0) + PNZ_SPK(55, 18, 3.2, 0.7) + PNZ_SPK(53, 50, 3.6, 1.3) + (T === 6 || F ? PNZ_SPK(11, 49, 3, 1.9) : '');
  return s + '</svg>'; }
// o emblema (tamanhos: xs no feed, sm na fileira do perfil, md na lista, lg no detalhe)
function pnzEmbHTML(b, size, off){ if (!b) return ''; return '<span class="emb s-' + (size || 'md') + ' t' + b.tier + (off ? ' off' : '') + '" role="img" aria-label="Emblema ' + b.nome + (off ? ' (ainda não conquistado)' : '') + '">' + pnzEmbSVG(b, off) + '</span>'; }
// a etiqueta (como a tag do Discord): emblema + nome, na cor da raridade
function pnzTagHTML(b){ if (!b) return ''; return '<span class="tagp t' + b.tier + '">' + pnzEmbHTML(b, 'xs') + '<b>' + (b.tier === 'F' ? 'FOUNDER' : b.nome) + '</b></span>'; }

// o foguinho da sequência: aceso quando a pessoa já jogou hoje; apagadinho (cinza) quando ainda falta jogar; sem número quando é 0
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
    '<linearGradient id="pe-t6" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF3D7F"/><stop offset=".25" stop-color="#FFD21E"/><stop offset=".5" stop-color="#2EE86A"/><stop offset=".75" stop-color="#2EE8F0"/><stop offset="1" stop-color="#7B3DFF"/><animateTransform class="pe-anim" attributeName="gradientTransform" type="rotate" values="0 .5 .5;360 .5 .5" dur="6s" repeatCount="indefinite"/></linearGradient>' +
    '<radialGradient id="pe-tf" cx=".5" cy=".55" r=".65"><stop offset="0" stop-color="#8A0022"/><stop offset=".55" stop-color="#3A000F"/><stop offset="1" stop-color="#07040F"/></radialGradient>' +
    lin('pe-off', [[0, '#2E2456'], [1, '#1D1536']]) + lin('pe-sweep', [[0, '#FFFFFF', 0], [0.5, '#FFFFFF', 0.75], [1, '#FFFFFF', 0]], 1, 0) +
    rad('pe-gw3', '#4F8CFF') + rad('pe-gw4', '#C06BFF') + rad('pe-gw5', '#FFB020') + rad('pe-gw6', '#FF3D7F') + rad('pe-gwf', '#FF1E3C') +
    lin('pe-fo', [[0, '#FFD21E'], [0.55, '#FF8A1E'], [1, '#FF3D2E']], 0, 1) + lin('pe-fi', [[0, '#FFFFFF'], [1, '#FFE680']], 0, 1) +
    '<clipPath id="pe-clip"><polygon points="' + PNZ_HEX + '"/></clipPath></defs></svg>';
  document.body.appendChild(d);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) d.querySelectorAll('.pe-anim').forEach(a => a.remove()); })();
