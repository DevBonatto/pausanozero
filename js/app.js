// ======================= PAUSA NO ZERO · o site (pausanozero.com.br) =======================
// Abas: Hoje (a carta do dia e o desafio), Álbuns (um fichário por coleção), Comunidade (feed, ranking, busca), Perfil (boneco, nível, destaques, inventário).
// Toda regra que vale carta (tentativas, tiragem, número da cópia, holo, XP) é decidida no servidor; aqui é só a tela.
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const WIN = [60, 50, 40, 30, 22, 15], SEC = PAU_SECRETAS.ban, ALL = PAU_EPS.concat([SEC]);
const E = id => ALL.find(e => e.id === id);
const ST = {user: null, me: null, day: null, cat: {}, firsts: {}, other: null, view: 'hoje', feedTab: 'seg', invF: 'todas'};
const VIEWS = {hoje: 'vHoje', albuns: 'vAlbuns', conquistas: 'vConq', comunidade: 'vComu', perfil: 'vPerfil'};

// ---------------------------------------------------------------- as cartas: datas e cópias vêm do servidor
const relAt = e => { const c = ST.cat[e.id]; if (c) return c.release_at ? Date.parse(c.release_at) : null; return e.tipo === 'secreta' ? null : Date.parse(e.lanc); };
const endAt = e => { const c = ST.cat[e.id]; return c && c.ends_at ? Date.parse(c.ends_at) : null; };
const released = e => { const r = relAt(e); return r !== null && Date.now() >= r; };
const expired = e => { const f = endAt(e); return !!f && Date.now() > f; };
const tir = e => (ST.cat[e.id] || {}).tiragem || pauTiragem(e);
const issued = e => (ST.cat[e.id] || {}).issued || 0;
const copiesLeft = e => Math.max(0, tir(e) - issued(e));
// cópia nº 000 = cópia do criador: fica fora da tiragem e não conta como "descoberta"
const cpNo = c => '#' + pauNum(c.copy_no);   // a cópia do criador é a #000
const winOf = e => WIN[e.cat - 1];
const myCopy = e => ST.me && ST.me.copies ? ST.me.copies.find(c => c.card_id === e.id) || null : null;
const playable = e => e.tipo !== 'secreta' && released(e) && !expired(e) && (copiesLeft(e) > 0 || !!myCopy(e));
const todayCard = () => { const l = PAU_EPS.filter(e => released(e) && !expired(e)); return l[l.length - 1] || PAU_EPS.filter(released).slice(-1)[0] || null; };
const nextCard = () => PAU_EPS.filter(e => !released(e) && relAt(e) !== null).sort((a, b) => relAt(a) - relAt(b))[0] || null;
const setOf = id => PAU_SETS[id] || {num: 1, nome: ''};
const titleOf = e => 'Pause quando ' + (PAU_OBJ[e.obj] ? PAU_OBJ[e.obj].o : e.nome.toLowerCase()) + (e.plural ? ' caírem' : ' cair') + ' na privada';
const thumb = e => 'cards/' + e.id + '.webp';
const within = (pr, ms) => Promise.race([Promise.resolve(pr).catch(() => null), new Promise(r => setTimeout(() => r(null), ms))]);
// as escolhas de emblema guardadas no boneco: t (do lado do nome), v (vitrine) e e (o que o perfil mostra)
const embKeep = av => { const o = {}; ['t', 'v', 'e'].forEach(k => { if (av && av[k] !== undefined) o[k] = av[k]; }); return o; };
const gem = C => { const [nm, c, c2] = PAU_CATS[C - 1]; return '<i class="gem" style="background:linear-gradient(135deg,#fff,' + c + ' 30%,' + c2 + ')"></i>'; };
// a miniatura: a imagem pronta da carta; se a carta tem dono, o selo de "0 ms" é coberto pelo tempo que a pessoa fez (mesmo lugar e tamanho do desenho da carta)
const tmsSVG = (e, ms) => { if (ms == null || e.tipo === 'secreta') return ''; const v = Math.abs(Math.round(ms)), t = v + ' ms', fs = t.length > 6 ? 32 : t.length > 5 ? 36 : 40;
  return '<svg class="tms" viewBox="0 0 864 1194" aria-hidden="true"><g transform="translate(728 276) rotate(9.17)"><circle cx="3" cy="6" r="66" fill="rgba(14,8,32,.55)"/><circle r="66" fill="' + (v ? '#FFD21E' : '#2EE86A') + '" stroke="#1B1530" stroke-width="7"/><text y="4" text-anchor="middle" dominant-baseline="central" font-family="PNZ, Arial Narrow, Arial, sans-serif" font-weight="800" font-size="' + fs + '" fill="#1B1530">' + t + '</text></g></svg>'; };
const tile = (e, o={}) => '<span class="tile' + (o.lock ? ' lock' : '') + (o.holo ? ' h' : '') + '"><img loading="lazy" decoding="async" src="' + thumb(e) + '" alt="' + (o.lock ? 'Carta ainda não conquistada' : 'Carta ' + esc(e.conq)) + (o.ms != null && !o.lock ? ', ' + Math.abs(Math.round(o.ms)) + ' ms' : '') + '">' + (o.lock ? '<em>?</em>' : tmsSVG(e, o.ms)) + '</span>';
const avURL = p => pnzAvatarURL(p && p.avatar, p && p.username, p && p.level !== undefined ? p.level : pnzLevel((p && p.xp) || 0));
// selo de verificado (o criador do jogo)
const isCri = p => !!(p && (p.badge === 'criador' || (p.avatar && p.avatar.x === 'criador')));
const VB_PTS = Array.from({length: 32}, (_, i) => { const a = -Math.PI/2 + i*Math.PI/16, r = i % 2 ? 9.6 : 11.6; return (12 + r*Math.cos(a)).toFixed(2) + ',' + (12 + r*Math.sin(a)).toFixed(2); }).join(' ');
const vb = p => isCri(p) ? '<svg class="vb" viewBox="0 0 24 24" role="img" aria-label="verificado"><polygon points="' + VB_PTS + '" fill="#FFD21E" stroke="#07040F" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.4 12.4l3.1 3.1 6.1-6.6" fill="none" stroke="#07040F" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '';
const profileURL = u => location.origin + '/' + encodeURIComponent(u);
// emblema principal (pequeno) e foguinho da sequência ao lado do nome, nas listas
const embMini = r => { const b = pnzMainEmb(r); return b ? pnzEmbHTML(b, 'li') : ''; };
const flameMini = n => pnzFlameHTML(n || 0, (n || 0) > 0);
// a linha do nome nas listas: @nome, selo, emblema, foguinho e nível, alinhados
const nameRow = (r, lvl) => '<span class="nmr"><b>@' + esc(r.username) + '</b>' + vb(r) + embMini(r) + flameMini(r.streak) + (lvl != null ? '<span class="lvl">NÍV ' + lvl + '</span>' : '') + '</span>';
// a minha sequência: o servidor diz se já joguei hoje (banco antigo: não diz, aí mostra aceso)
const myStreak = () => ST.day && ST.day.streak != null ? ST.day.streak : ST.me ? ST.me.streak || 0 : 0;
const myPlayed = () => ST.day && ST.day.played != null ? !!ST.day.played : ST.me && ST.me.played_today != null ? !!ST.me.played_today : true;
const hh = d => String(d.getHours()).padStart(2, '0') + 'h' + (d.getMinutes() ? String(d.getMinutes()).padStart(2, '0') : '');
function when(t){ const d = new Date(t), n = new Date(), tm = new Date(n); tm.setDate(n.getDate() + 1); const same = (a, b) => a.toDateString() === b.toDateString();
  return same(d, n) ? 'hoje às ' + hh(d) : same(d, tm) ? 'amanhã às ' + hh(d) : String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' às ' + hh(d); }
const dm = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
function ago(t){ const s = (Date.now() - Date.parse(t))/1000; if (s < 60) return 'agora'; if (s < 3600) return 'há ' + Math.floor(s/60) + ' min'; if (s < 86400) return 'há ' + Math.floor(s/3600) + ' h'; const d = Math.floor(s/86400); return 'há ' + d + (d === 1 ? ' dia' : ' dias'); }
// a contagem regressiva da próxima carta: fica pendurada em cima da carta, balançando, com os segundos
const CD = {at: null};
function cdText(t){ let s = Math.max(0, Math.floor((t - Date.now())/1000)); const d = Math.floor(s/86400); s %= 86400; const p2 = n => String(n).padStart(2, '0');
  return (d ? d + 'd ' : '') + p2(Math.floor(s/3600)) + ':' + p2(Math.floor(s/60) % 60) + ':' + p2(s % 60); }
const cdHTML = (t, label) => t ? '<span class="cdown' + (t - Date.now() < 3600e3 ? ' hot' : '') + '" id="hCd" role="timer" aria-live="off"><i class="pin"></i><small>' + label + '</small><b>' + cdText(t) + '</b></span>' : '';
setInterval(() => { const el = document.getElementById('hCd'); if (!el || !CD.at) return; el.querySelector('b').textContent = cdText(CD.at); el.classList.toggle('hot', CD.at - Date.now() < 3600e3);
  if (CD.at <= Date.now() && !CD.fired){ CD.fired = true; loadCatalog().catch(() => {}).then(() => { CD.fired = false; if ($('#game').hidden && ST.view === 'hoje') renderHoje(); }); } }, 1000);
function left(t){ const m = Math.max(0, Math.round((t - Date.now())/60000)); return m >= 60 ? Math.floor(m/60) + 'h' + String(m % 60).padStart(2, '0') : m + ' min'; }
function toast(s, ms=2600){ const t = $('#toast'); t.textContent = s; t.hidden = false; clearTimeout(toast.k); toast.k = setTimeout(() => t.hidden = true, ms); }
const soundOn = () => { try { return localStorage.getItem('pnz-som') !== '0'; } catch(e){ return true; } };
// ---------------------------------------------------------------- som: o navegador só libera áudio depois de um toque. Um contexto só, destravado no
// primeiro toque e reaproveitado; no iPhone, o áudio vai pro canal de "mídia" pra tocar mesmo com a chave do silencioso ligada.
const SND = {ctx: null, el: null};
function sndCtx(){ try { if (!SND.ctx){ const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; SND.ctx = new AC(); }
  if (SND.ctx.state !== 'running') SND.ctx.resume().catch(() => {}); return SND.ctx; } catch(e){ return null; } }
function sndSilentWav(){ const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0));
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); let s = ''; b.forEach(x => s += String.fromCharCode(x)); return 'data:audio/wav;base64,' + btoa(s); }
// chamado dentro de um toque: liga o contexto e (durante o desafio) um áudio mudo em loop que tira o iPhone do modo silencioso pro jogo
function sndUnlock(media){ if (!soundOn()) return; sndCtx();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch(e){}
  if (media){ try { if (!SND.el){ SND.el = new Audio(sndSilentWav()); SND.el.loop = true; SND.el.setAttribute('playsinline', ''); } SND.el.play().catch(() => {}); } catch(e){} } }
function sndMediaOff(){ try { if (SND.el) SND.el.pause(); } catch(e){} }
['pointerdown', 'touchend', 'keydown'].forEach(t => document.addEventListener(t, () => sndUnlock(false), {capture: true, passive: true}));
const rigNew = () => { const c = soundOn() ? sndCtx() : null; return c ? pauRig(c) : null; };
function rigEnd(R){ if (!R) return; R.list.forEach(n => { try { n.stop(); } catch(e){} }); R.list = []; try { R.master.disconnect(); } catch(e){} }

// ---------------------------------------------------------------- dados
async function loadCatalog(){ const c = await API.catalog(); ST.cat = {}; c.cards.forEach(r => { ST.cat[r.id] = r; const e = E(r.id); if (e) e.tiragem = r.tiragem; }); ST.firsts = c.firsts || {}; }
async function loadMe(){ if (!ST.user){ ST.me = null; ST.day = null; return; } try { const [p, d] = await Promise.all([API.player(ST.user.username), API.day()]); ST.me = p; ST.day = d; } catch(e){ toast(PNZ_ERR.rede); } }
const triesLeft = () => ST.day ? ST.day.left : 0;

// ---------------------------------------------------------------- navegação (o endereço guarda a tela: #hoje, #albuns, #u/nome, #album/ban...)
function go(h){ if (location.hash === h) route(); else location.hash = h; }
function showView(v){ ST.view = v; Object.entries(VIEWS).forEach(([k, id]) => $('#' + id).hidden = k !== v); document.body.classList.toggle('hojefit', v === 'hoje');
  const other = v === 'perfil' && ST.other && !(ST.user && ST.other === ST.user.username);
  document.querySelectorAll('#nav a').forEach(a => { if (a.dataset.v === v && !other) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
function route(){ const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')); $('#auth').hidden = true; $('#edit').hidden = true; $('#embm').hidden = true; $('#howm').hidden = true; $('#embl').hidden = true; $('#embp').hidden = true;
  if (h.startsWith('album/')){ const [, col, who] = h.split('/'); if (!['albuns', 'perfil'].includes(ST.view)){ showView('albuns'); renderAlbuns(); } openBinder(col, who || null); return; }
  closeBinder();
  if (h === 'entrar' || h === 'criar'){ if ($('#game').hidden){ showView(ST.view); render(ST.view); } openAuth(h); return; }
  if (h.startsWith('u/')){ ST.other = h.slice(2).toLowerCase(); showView('perfil'); renderPerfil(); window.scrollTo(0, 0); return; }
  ST.other = null; const v = VIEWS[h] ? h : 'hoje'; showView(v); render(v); window.scrollTo(0, 0); }
function render(v){ renderWho(); if (v === 'hoje') renderHoje(); else if (v === 'albuns') renderAlbuns(); else if (v === 'conquistas') renderConq(); else if (v === 'comunidade') renderComu(); else if (v === 'perfil') renderPerfil(); }
window.addEventListener('hashchange', route);

// ---------------------------------------------------------------- topo: tentativas + seu boneco (ou "Entrar")
function renderWho(){ const w = $('#who');
  if (!ST.user){ w.innerHTML = '<a class="btn sm" href="#entrar">Entrar</a>'; return; }
  const n = triesLeft(), me = ST.me || ST.user;
  const s = myStreak();
  w.innerHTML = '<span class="dots" aria-hidden="true">' + [0, 1, 2].map(i => '<i class="' + (i < Math.min(n, 3) ? 'on' : '') + '"></i>').join('') + '</span><b>' + n + '</b><span class="tw">' + (n === 1 ? ' tentativa' : ' tentativas') + '</span>' +
    '<a class="wf" href="#conquistas" aria-label="Sequência: ' + s + (s === 1 ? ' dia' : ' dias') + '">' + pnzFlameHTML(s, myPlayed()) + '</a>' +
    '<a class="mini' + (isCri(me) ? ' cri' : '') + '" href="#perfil" aria-label="Seu perfil"><img alt="" src="' + avURL(me) + '"></a>'; }

// ---------------------------------------------------------------- HOJE
// a faixa da sequência na Hoje (leva pra aba Conquistas)
function renderHStreak(){ const h = $('#hStreak'); if (!ST.user){ h.hidden = true; return; } const s = myStreak(), on = myPlayed(); h.hidden = false;
  h.innerHTML = '<a href="#conquistas" class="' + (s && !on ? 'warn' : '') + '" aria-label="Sua sequência: ' + s + ' dias">' + pnzFlameHTML(s, on) + (s && on ? '<span>✓</span>' : s ? '<span>jogue hoje</span>' : '') + '</a>'; }
// a Hoje cabe numa tela: a coluna vai do topo até a barra de abas, e a carta encolhe pra caber
function fitHoje(){ const t = $('#hToday'); if (!t || $('#vHoje').hidden || !$('#game').hidden) return;
  const nav = $('#nav').getBoundingClientRect().top, top = t.getBoundingClientRect().top + window.scrollY, vh = window.innerHeight;
  t.style.height = Math.max(390, Math.floor(nav - top - 10)) + 'px'; t.style.marginBottom = Math.max(0, Math.ceil(vh - nav)) + 'px'; }
window.addEventListener('resize', fitHoje);
$('#hHowB').onclick = () => { $('#howm').hidden = false; }; $('#howX').onclick = () => $('#howm').hidden = true; $('#howm').addEventListener('click', ev => { if (ev.target.id === 'howm') $('#howm').hidden = true; });
function renderHoje(){ const d = todayCard(), nx = nextCard(), hc = $('#hCard'), b = $('#hPlay'), tr = $('#hTrain');
  tr.hidden = true; renderHStreak(); requestAnimationFrame(fitHoje);
  if (!d){ const f = PAU_EPS[0]; $('#hEye').textContent = 'A primeira carta';
    CD.at = relAt(f); hc.innerHTML = '<span class="slot0"><b>Nº 001</b><small>sai ' + (relAt(f) ? when(relAt(f)) : 'em breve') + '</small></span>' + cdHTML(CD.at, 'A PRIMEIRA CARTA SAI EM'); hc.onclick = null;
    $('#hDisc').innerHTML = ''; $('#hTitle').textContent = 'A Coleção 1 começa logo'; $('#hChips').innerHTML = '<span class="chip hot">1ª edição · tiragem limitada</span><span class="chip">' + PAU_EPS.length + ' cartas</span>';
    b.disabled = !!ST.user; b.textContent = ST.user ? 'SAI ' + (relAt(f) ? when(relAt(f)).toUpperCase() : 'EM BREVE') : 'CRIAR CONTA'; b.onclick = () => go('#criar');
    $('#hSub').textContent = ST.user ? 'Sua conta está pronta. Volte quando a carta sair: cada carta tem cópias limitadas.' : 'Crie sua conta agora pra estar pronto quando a primeira carta sair.';
    $('#hNext').textContent = ''; $('#hEye').hidden = !!CD.at; return; }
  const mine = myCopy(d), lc = copiesLeft(d), set = setOf(d.set), fst = ST.firsts[d.id];
  $('#hEye').textContent = released(d) && Date.now() - relAt(d) < 864e5 ? 'Carta de hoje' : 'Última carta';
  CD.at = nx ? relAt(nx) : null; hc.innerHTML = tile(d, {lock: !mine, holo: mine && mine.holo, ms: mine ? mine.best_ms : null}) + cdHTML(CD.at, 'PRÓXIMA CARTA EM'); hc.onclick = () => openViewer(d, mine, mine ? ST.user.username : null);
  // "descoberta por" fica por cima da carta, embaixo (economiza espaço pra carta ficar maior)
  $('#hDisc').innerHTML = ''; if (fst){ hc.insertAdjacentHTML('beforeend', '<span class="disc ov" data-u="' + esc(fst) + '" role="link" tabindex="0"><img alt="" src="' + pnzAvatarURL(null, fst, 1) + '">Descoberta por <b>@' + esc(fst) + '</b></span>');
    const dv = hc.querySelector('.disc.ov'); dv.onclick = ev => { ev.stopPropagation(); go('#u/' + encodeURIComponent(fst)); }; }
  $('#hTitle').textContent = titleOf(d);
  $('#hChips').innerHTML = '<span class="chip">' + gem(d.cat) + PAU_CNM[d.cat - 1] + '</span><span class="chip hot">' + (lc ? 'restam ' + lc + ' de ' + tir(d) : 'esgotada') + '</span><span class="chip">Nº ' + pauNum(d.num) + '</span>' +
    (d.relampago && endAt(d) ? '<span class="chip zap">⚡ some em ' + left(endAt(d)) + '</span>' : d.tipo === 'evento' && endAt(d) ? '<span class="chip zap">🎄 até ' + dm(endAt(d) - 1) + '</span>' : d.tipo === 'especial' ? '<span class="chip zap">✨ especial</span>' : '');
  const trq = pauTimes(d).D.tricks; if (trq.length) $('#hChips').innerHTML += '<span class="chip">⚠️ ' + trq.map(pauTitleCase).join(' + ') + '</span>';
  const n = triesLeft();
  // o treino: não vale carta, não gasta tentativa, mas conta pra sequência (e existe todo dia, até sem carta nova)
  if (ST.user){ tr.hidden = false; tr.textContent = '🎯 Treinar'; tr.onclick = () => openGame(d, true); }
  if (!ST.user){ b.disabled = false; b.textContent = 'TREINAR'; b.onclick = () => openGame(d, true); $('#hSub').innerHTML = 'Pra pegar a carta de verdade, <a href="#criar">crie sua conta</a>: 3 tentativas por dia e o seu nome impresso na carta.'; }
  else if (!lc && !mine){ b.disabled = true; b.textContent = 'ESGOTADA'; $('#hSub').textContent = 'Todas as ' + tir(d) + ' cópias já têm dono. Fica de olho na próxima.'; }
  else if (mine && mine.copy_no === 0){ b.disabled = true; b.textContent = 'CÓPIA DO CRIADOR'; $('#hSub').textContent = 'Essa é sua: cópia nº 000, a do criador, holográfica, 0 ms. Fora da tiragem: as ' + tir(d) + ' cópias ficam pros jogadores.'; }
  else if (!n){ b.disabled = true; b.textContent = 'VOLTE AMANHÃ'; $('#hSub').textContent = 'Suas tentativas de hoje acabaram. Amanhã tem mais 3.'; }
  else { b.disabled = false; b.textContent = mine ? 'MELHORAR MEU TEMPO' : 'FAZER O DESAFIO'; b.onclick = () => openGame(d);
    $('#hSub').textContent = mine ? 'Essa é sua: cópia nº ' + pauNum(mine.copy_no) + (mine.copy_no === 0 ? ' (do criador)' : '') + (mine.holo ? ', holográfica' : '') + '. Melhor tempo: ' + mine.best_ms + ' ms.' + (mine.holo ? '' : ' Errou por até 5 ms, ela vira holo.') : 'Toque na tela quando o item encostar na água. Erro de até ' + winOf(d) + ' ms e a carta é sua.'; }
  $('#hNext').textContent = nx ? '' : 'Todas as cartas da Coleção ' + set.num + ' já saíram.'; $('#hEye').hidden = !!CD.at; }

// ---------------------------------------------------------------- ÁLBUNS: a estante (uma linha por coleção)
function renderAlbuns(){ const html = Object.entries(PAU_SETS).map(([id, st]) => { const cards = PAU_EPS.filter(e => e.set === id), own = cards.filter(myCopy), ho = own.filter(e => myCopy(e).holo).length;
    return '<button class="srow" data-col="' + id + '"><span class="cover"><svg class="mk" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#FFD21E" stroke="#07040F" stroke-width="4"/><circle cx="20" cy="20" r="10" fill="#07040F"/><rect x="15.5" y="15" width="3" height="10" rx="1" fill="#FFD21E"/><rect x="21.5" y="15" width="3" height="10" rx="1" fill="#FFD21E"/></svg><b>COLEÇÃO ' + st.num + '</b><strong>' + esc(st.nome) + '</strong></span>' +
      '<span class="sinfo"><h4>Coleção ' + st.num + ' · ' + esc(pauTitleCase(st.nome)) + '</h4><p>' + own.length + ' de ' + cards.length + ' cartas' + (ho ? ' · ' + ho + ' holo' : '') + (st.num === 1 ? ' · 1ª edição' : '') + '</p><span class="bar" style="display:block"><i style="width:' + Math.round(100*own.length/cards.length) + '%"></i></span>' +
      '<span class="strip">' + cards.map(e => { const c = myCopy(e); return '<span class="' + (c ? (c.holo ? 'on ho' : 'on') : '') + '"></span>'; }).join('') + '</span></span></button>'; }).join('') +
    '<div class="srow off" aria-disabled="true"><span class="cover soon"><b>COLEÇÃO 2</b><strong>?</strong></span><span class="sinfo"><h4>Coleção 2</h4><p>Um cenário novo. Em breve.</p></span></div>';
  $('#shelf').innerHTML = html; $('#shelf').querySelectorAll('button.srow').forEach(b => b.onclick = () => go('#album/' + b.dataset.col)); }

// o fichário: páginas de 9 bolsos (3×3), vira pro lado; abre com a capa girando
let BIND = null;
async function openBinder(col, who){ const st = PAU_SETS[col]; if (!st){ go('#albuns'); return; }
  let p = null; if (who){ try { p = await API.player(who); } catch(e){} if (!p){ toast('Jogador não encontrado.'); go('#comunidade'); return; } }
  else if (ST.me) p = ST.me;
  const owner = who || (ST.user && ST.user.username), cps = {}; (p ? p.copies : []).forEach(c => cps[c.card_id] = c);
  const cards = PAU_EPS.filter(e => e.set === col).sort((a, b) => a.num - b.num).concat([SEC]), own = cards.filter(e => cps[e.id] && e.tipo !== 'secreta').length;
  $('#bTitle').innerHTML = (who ? '@' + esc(who) + ' · ' : '') + 'Coleção ' + st.num + ' · ' + esc(pauTitleCase(st.nome)) + '<small>' + own + ' de ' + (cards.length - 1) + ' cartas' + (cps[SEC.id] ? ' + a secreta' : '') + '</small>';
  const pocket = e => { const c = cps[e.id], r = released(e);
    if (c) return '<div class="pocket"><button class="cardbtn" data-id="' + e.id + '">' + tile(e, {holo: c.holo || e.tipo === 'secreta', ms: c.best_ms}) + '</button><span class="tag">' + cpNo(c) + (c.holo ? ' · HOLO' : '') + '</span></div>';
    if (e.tipo === 'secreta') return '<div class="pocket"><span class="slot0 sec"><b>Nº ' + pauNum(e.num) + '</b><small>secreta<br>complete a coleção</small></span></div>';
    if (!r) return '<div class="pocket"><span class="slot0"><b>Nº ' + pauNum(e.num) + '</b><small>' + (relAt(e) ? 'sai ' + dm(relAt(e)) : 'em breve') + '</small></span></div>';
    if (expired(e)) return '<div class="pocket"><span class="slot0 gone"><b>Nº ' + pauNum(e.num) + '</b><small>' + (e.relampago ? 'relâmpago<br>' : 'evento<br>') + 'acabou</small></span></div>';
    if (!copiesLeft(e)) return '<div class="pocket"><span class="slot0 gone"><b>Nº ' + pauNum(e.num) + '</b><small>esgotada</small></span></div>';
    return '<div class="pocket"><button class="cardbtn" data-id="' + e.id + '">' + tile(e, {lock: true}) + '</button><span class="tag">Nº ' + pauNum(e.num) + '</span></div>'; };
  const pages = []; for (let i = 0; i < cards.length; i += 9) pages.push(cards.slice(i, i + 9));
  $('#bPages').innerHTML = pages.map(pg => '<div class="bpage"><div class="sheet3">' + pg.map(pocket).join('') + '<div class="pocket"></div>'.repeat(9 - pg.length) + '</div></div>').join('');
  $('#bDots').innerHTML = pages.map((_, i) => '<i class="' + (i ? '' : 'on') + '"></i>').join('');
  $('#bPages').querySelectorAll('.cardbtn').forEach(b => b.onclick = () => { const e = E(b.dataset.id); openViewer(e, cps[e.id] || null, cps[e.id] ? owner : null); });
  BIND = {col, who, pages: pages.length}; fitSheets();
  const first = $('#binder').hidden; $('#binder').hidden = false; document.body.style.overflow = 'hidden'; fitSheets(); $('#bPages').scrollLeft = 0;
  const cv = $('#bCover'); if (first){ cv.innerHTML = '<svg class="mk" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#FFD21E" stroke="#07040F" stroke-width="4"/><circle cx="20" cy="20" r="10" fill="#07040F"/><rect x="15.5" y="15" width="3" height="10" rx="1" fill="#FFD21E"/><rect x="21.5" y="15" width="3" height="10" rx="1" fill="#FFD21E"/></svg><b>COLEÇÃO ' + st.num + '</b><strong>' + esc(st.nome) + '</strong>';
    cv.hidden = false; cv.classList.remove('open'); void cv.offsetWidth; setTimeout(() => cv.classList.add('open'), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350); setTimeout(() => cv.hidden = true, 1300); }
  $('#bBack').focus({preventScroll: true}); }
// a folha do fichário mantém a proporção e cabe inteira na tela (3 colunas sempre visíveis)
function fitSheets(){ const bk = document.querySelector('.bbook'); if (!bk || $('#binder').hidden) return; const W = bk.clientWidth - 8, H = bk.clientHeight - 10, r = 3.25/4.25, w = Math.floor(Math.min(W, H*r)), h = Math.floor(w/r);
  document.querySelectorAll('.sheet3').forEach(s => { s.style.width = w + 'px'; s.style.height = h + 'px'; }); }
window.addEventListener('resize', fitSheets);
function closeBinder(){ if ($('#binder').hidden) return; $('#binder').hidden = true; document.body.style.overflow = ''; BIND = null; }
$('#bBack').onclick = () => { if (BIND && BIND.who) go('#u/' + BIND.who); else go(ST.view === 'perfil' ? '#perfil' : '#albuns'); };
const bpg = () => Math.round($('#bPages').scrollLeft / Math.max(1, $('#bPages').clientWidth));
$('#bPages').addEventListener('scroll', () => { const k = bpg(); $('#bDots').querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === k)); }, {passive: true});
const bturn = d => { const el = $('#bPages'); el.scrollTo({left: (bpg() + d)*el.clientWidth, behavior: 'smooth'}); };
$('#bPrev').onclick = () => bturn(-1); $('#bNext').onclick = () => bturn(1);
document.addEventListener('keydown', ev => { if ($('#binder').hidden || !$('#viewer').hidden) return; if (ev.key === 'ArrowRight') bturn(1); else if (ev.key === 'ArrowLeft') bturn(-1); else if (ev.key === 'Escape') $('#bBack').click(); });

// ---------------------------------------------------------------- CONQUISTAS: a sequência, a vitrine, as missões e os emblemas (por categoria)
const SHIELD = on => '<svg viewBox="0 0 24 24" class="' + (on ? '' : 'no') + '" aria-hidden="true">' + PNZ_GLY.shield + '</svg>';
const embName = b => b.secret && !b.ok ? '???' : b.nome;
const embDesc = b => b.secret && !b.ok ? 'Emblema secreto. Continue jogando pra descobrir como ganhar.' : b.desc;
const embClosed = b => !!(b.ate && Date.now() >= b.ate && !b.ok);
// um quadradinho do emblema (lista e vitrine)
function embCell(b, o){ o = o || {}; const off = !b.ok, pc = Math.round(100*b.cur/b.max);
  return '<button class="eitem' + (b.ok ? ' ok' : '') + (o.main ? ' main' : '') + (o.vit ? ' vit' : '') + ' t' + b.tier + '" data-id="' + b.id + '">' + pnzEmbHTML(b, 'md', off) + '<b>' + esc(embName(b)) + '</b>' +
    (b.ok ? '<small class="tl t' + b.tier + '">' + PNZ_TIERS[b.tier] + '</small>' : embClosed(b) ? '<small>encerrado</small>' : b.secret ? '<small>secreto</small>'
      : '<small>' + b.cur + '/' + b.max + '</small>' + (b.max > 1 ? '<span class="bar" style="display:block"><i style="width:' + pc + '%"></i></span>' : '')) + '</button>'; }
function renderConq(){ const p = ST.user ? ST.me : null, list = pnzEmblems(p || {});
  // a sequência
  const n = p ? myStreak() : 0, on = p ? myPlayed() : false, best = Math.max(n, (ST.day && ST.day.best) || (p && p.best_streak) || 0);
  const sh = ST.day && ST.day.shields != null ? ST.day.shields : p && p.shields != null ? p.shields : null;
  $('#qStreak').innerHTML = '<div class="streak' + (n && on ? '' : ' cold') + '">' + pnzFlameHTML(n, n && on) + '<div class="st"><h4>' + (n ? n + (n === 1 ? ' dia seguido' : ' dias seguidos') : 'Sua sequência') + '</h4>' +
    '<p>' + (!p ? 'Crie sua conta e jogue pra começar a sua sequência.' : on && n ? 'Hoje já conta ✓ Volte amanhã pra ir pra <b>' + (n + 1) + '</b>.' : n ? 'Jogue hoje (uma tentativa ou um treino) pra não perder.' : 'Jogue hoje (uma tentativa ou um treino) e comece.') +
    (best > 1 ? ' Recorde: <b>' + best + '</b>.' : '') + '</p>' +
    (sh != null ? '<div class="shl">' + SHIELD(sh >= 1) + SHIELD(sh >= 2) + '<span>' + sh + (sh === 1 ? ' escudo' : ' escudos') + ' · ganha 1 a cada 7 dias</span></div>' : '') + '</div></div>' +
    (!p ? '<p style="text-align:center;margin:0 0 6px"><a class="btn sm" href="#criar">Criar conta</a> <a class="btn sm" href="#entrar">Entrar</a></p>' : '');
  // as abas: Emblemas (o catálogo), Vitrine (os 3 do perfil) e Do lado do nome
  const tab = p ? (ST.conqTab || 'emb') : 'emb', mine = p ? pnzMainEmb(p, list) : null, vit = p ? pnzVitrine(p, list) : [];
  $('#qTabs').hidden = !p;
  $('#qTabs').innerHTML = [['emb', 'Emblemas'], ['vit', 'Vitrine'], ['nome', 'Do lado do nome']].map(([k, t]) => '<button role="tab" data-t="' + k + '" aria-selected="' + (k === tab) + '">' + t + '</button>').join('');
  $('#qTabs').querySelectorAll('button').forEach(x => x.onclick = () => { ST.conqTab = x.dataset.t; renderConq(); });
  const shown = list.filter(b => !b.only), got = shown.filter(b => b.ok).length, Q = $('#qList');
  if (tab === 'vit'){ Q.innerHTML = conqVitrine(p, list, vit); return; }
  if (tab === 'nome'){ Q.innerHTML = conqNome(p, list, mine); return; }
  // os emblemas: resumo, legenda das raridades e as abas por categoria
  const cat = ST.conqCat || 'todos';
  const tabs = [['todos', 'Todos', '✨', shown]].concat(PNZ_GRUPOS.map(([g, nome, ic]) => [g, nome, ic, shown.filter(b => b.grp === g)]));
  const grid = bs => '<div class="egrid">' + bs.slice().sort((a, b) => a.tier - b.tier).map(b => embCell(b, {main: mine && mine.id === b.id, vit: vit.some(v => v.id === b.id)})).join('') + '</div>';
  Q.innerHTML = '<div class="qsum"><b>' + got + ' de ' + shown.length + ' emblemas</b><span>toque pra ver como ganhar</span></div><span class="bar" style="display:block"><i style="width:' + Math.round(100*got/Math.max(1, shown.length)) + '%"></i></span>' +
    '<div class="tlegend">' + [1, 2, 3, 4, 5, 6, 7].map(t => '<span class="tl t' + t + '"><i></i>' + PNZ_TIERS[t] + '</span>').join('') + '</div>' +
    '<div class="ctabs" role="tablist">' + tabs.map(([g, nome, ic, bs]) => '<button role="tab" data-c="' + g + '" aria-selected="' + (g === cat) + '">' + ic + ' ' + nome + ' <small>' + bs.filter(b => b.ok).length + '/' + bs.length + '</small></button>').join('') + '</div>' +
    (cat === 'todos' ? PNZ_GRUPOS.map(([g, nome, ic]) => { const bs = shown.filter(b => b.grp === g); return bs.length ? '<h3 class="s">' + ic + ' ' + nome + ' <small class="gc">' + bs.filter(b => b.ok).length + '/' + bs.length + '</small></h3>' + (g === 'hc' ? '<p class="vhint" style="margin:-4px 0 10px">Os mais difíceis do jogo. Quase ninguém vai ter.</p>' : '') + grid(bs) : ''; }).join('')
      : (cat === 'sec' ? '<p class="vhint" style="margin:12px 0 0">Os secretos só mostram o que pedem depois que alguém conquista. Boa sorte.</p>' : cat === 'hc' ? '<p class="vhint" style="margin:12px 0 0">Os mais difíceis do jogo. Quase ninguém vai ter.</p>' : '') + '<div style="height:12px"></div>' + grid(shown.filter(b => b.grp === cat)));
  Q.querySelectorAll('.ctabs button').forEach(b => b.onclick = () => { ST.conqCat = b.dataset.c; renderConq(); const t = $('#qList .ctabs'); if (t) t.scrollIntoView({block: 'start', behavior: 'smooth'}); });
  const sel = $('#qList .ctabs [aria-selected="true"]'); if (sel) sel.scrollIntoView({block: 'nearest', inline: 'center'});
  Q.querySelectorAll('.eitem').forEach(b => b.onclick = () => openEmb(b.dataset.id, p || {}, !!p)); }
// o que aparece no perfil: a vitrine (3), todos os emblemas ou nada
const embMode = p => { const e = p && p.avatar && p.avatar.e; return e === 'a' || e === 'n' ? e : 'v'; };
// aba Vitrine: onde aparece, o que mostrar e os 3 espaços (tocar num espaço abre os seus emblemas)
function conqVitrine(p, list, vit){ const m = embMode(p), ok = list.filter(b => b.ok && !b.only);
  const html = '<p class="vexp">A vitrine aparece no seu <b>perfil</b>, na seção <b>Emblemas</b>, logo abaixo da descrição e dos botões. Quem visita o seu perfil vê.</p>' +
    '<div class="vmode"><b>O que mostrar no perfil</b><div class="priv" id="qMode">' + [['v', 'Vitrine (3)'], ['a', 'Todos'], ['n', 'Esconder']].map(([k, t]) => '<button data-m="' + k + '" aria-pressed="' + (k === m) + '">' + t + '</button>').join('') + '</div>' +
    '<p class="privtx" style="margin:8px 0 0">' + (m === 'v' ? 'Mostra os 3 que você escolher aqui embaixo.' : m === 'a' ? 'Mostra todos os emblemas que você já ganhou (' + ok.length + ').' : 'Ninguém vê os seus emblemas no perfil. O do lado do nome continua (se tiver).') + '</p></div>' +
    (m === 'v' ? '<h4 class="qh">Seus 3 em destaque</h4><div class="vgrid">' + [0, 1, 2].map(i => vit[i] ? embCell(vit[i], {vit: true}).replace('<button class="eitem', '<button data-s="' + i + '" class="eitem') : '<button class="vslotb" data-s="' + i + '"><span>+</span><small>escolher</small></button>').join('') + '</div>' +
      '<p class="vhint">Toque num espaço pra escolher entre os emblemas que você já tem.' + (ok.length ? '' : ' Você ainda não tem nenhum: jogue pra ganhar o primeiro.') + '</p>' : '');
  setTimeout(() => { document.querySelectorAll('#qMode button').forEach(x => x.onclick = () => setEmbMode(x.dataset.m)); document.querySelectorAll('#qList [data-s]').forEach(x => x.onclick = () => openPicker(+x.dataset.s)); });
  return html; }
// aba Do lado do nome: ligar/desligar, prévia com e sem, e escolher qual
function conqNome(p, list, mine){ const ok = list.filter(b => b.ok).sort((a, b) => PNZ_TORD(b.tier) - PNZ_TORD(a.tier)), cand = mine || ok[0] || null, on = !!mine;
  const av = '<img alt="" src="' + avURL(p) + '">', r = Object.assign({}, p);
  const prev = (withB, label) => { const rr = Object.assign({}, r, {avatar: Object.assign({}, p.avatar || {}, {t: withB && cand ? cand.id : 'none'})}), b = withB ? cand : null, cur = withB === on;
    return '<div class="npc' + (cur ? ' on' : '') + '"><small>' + label + (cur ? ' · AGORA' : '') + '</small><div class="nh">' + av + '<div><b>@' + esc(p.username) + '</b>' + (b ? pnzTagHTML(b) : '') + '</div></div>' +
      '<div class="nf">' + nameRow(Object.assign(rr, {streak: p.streak || 0})) + '</div></div>'; };
  const html = '<p class="vexp">Esse emblema fica <b>colado no seu nome</b>: no topo do perfil, no ranking, no feed e na busca. É o primeiro que as pessoas veem.</p>' +
    '<div class="nmsw"><div><b>Emblema do lado do nome</b><small>' + (on ? 'Ligado: ' + esc(mine.tier === 'F' ? 'Founder' : mine.nome) : 'Desligado: só o seu nome') + '</small></div><button class="sw2" id="qSw" role="switch" aria-checked="' + on + '" aria-label="Emblema do lado do nome"' + (cand ? '' : ' disabled') + '></button></div>' +
    (cand ? '<div class="nprev">' + prev(false, 'SEM EMBLEMA') + prev(true, 'COM EMBLEMA') + '</div>' : '') +
    '<h4 class="qh">Escolha qual</h4>' + (ok.length ? '<div class="egrid' + (on ? '' : ' dim') + '">' + ok.map(b => embCell(b).replace('class="eitem', 'class="eitem' + (on && mine.id === b.id ? ' sel' : ''))).join('') + '</div>' : '<p class="pembh">Você ainda não tem emblemas. Jogue pra ganhar o primeiro.</p>');
  setTimeout(() => { const sw = $('#qSw'); if (sw) sw.onclick = () => setMainEmb(on ? null : cand.id); document.querySelectorAll('#qList .egrid .eitem').forEach(x => x.onclick = () => { if (on && mine.id === x.dataset.id) openEmb(x.dataset.id, p, true); else setMainEmb(x.dataset.id); }); });
  return html; }
// o seletor: toca num espaço da vitrine e escolhe entre os emblemas que já tem
function openPicker(slot){ const p = ST.me; if (!p) return; const list = pnzEmblems(p), vit = pnzVitrine(p, list), ok = list.filter(b => b.ok && !b.only).sort((a, b) => PNZ_TORD(b.tier) - PNZ_TORD(a.tier)), cur = vit[slot];
  $('#epTitle').textContent = cur ? 'Trocar o emblema ' + (slot + 1) : 'Escolha o emblema ' + (Math.min(slot, vit.length) + 1);
  $('#epBody').innerHTML = (cur ? '<button class="btn" id="epOut">Tirar ' + esc(cur.nome) + ' da vitrine</button>' : '') +
    (ok.length ? '<div class="egrid">' + ok.map(b => { const at = vit.findIndex(v => v.id === b.id); return embCell(b, {vit: at >= 0}).replace('class="eitem', 'class="eitem' + (at === slot ? ' sel' : '')).replace('</button>', (at >= 0 && at !== slot ? '<em class="vk">na vitrine</em>' : '') + '</button>'); }).join('') + '</div>'
      : '<p class="pembh">Você ainda não tem emblemas. Jogue pra ganhar o primeiro e ele aparece aqui.</p>');
  const o = $('#epOut'); if (o) o.onclick = () => setVitrine(vit.filter((v, i) => i !== slot).map(v => v.id));
  $('#epBody').querySelectorAll('.eitem').forEach(x => x.onclick = () => { const id = x.dataset.id, ids = vit.map(v => v.id), j = ids.indexOf(id);
    if (j === slot){ $('#embp').hidden = true; return; }
    if (j >= 0){ if (ids[slot]) ids[j] = ids[slot]; else ids.splice(j, 1); }
    if (slot < ids.length) ids[slot] = id; else ids.push(id);
    setVitrine(ids.filter(Boolean).slice(0, 3), id); });
  $('#embp').hidden = false; }
$('#epClose').onclick = () => $('#embp').hidden = true; $('#embp').addEventListener('click', ev => { if (ev.target.id === 'embp') $('#embp').hidden = true; });
async function setEmbMode(m){ const r = await saveEmbs({e: m}); if (!r) return; CACHE = {}; await loadMe(); toast(m === 'v' ? 'Pronto: o perfil mostra a sua vitrine.' : m === 'a' ? 'Pronto: o perfil mostra todos os seus emblemas.' : 'Pronto: seus emblemas não aparecem no perfil.'); render(ST.view); }
// o detalhe do emblema: como ganhar, progresso, "usar do lado do nome" e "pôr na vitrine"
function openEmb(id, p, own){ const list = pnzEmblems(p), b = list.find(x => x.id === id); if (!b) return;
  const main = own ? pnzMainEmb(p, list) : null, isMain = !!(main && main.id === b.id), vit = own ? pnzVitrine(p, list) : [], inVit = vit.some(v => v.id === b.id);
  $('#ebTier').className = 'tl t' + b.tier; $('#ebTier').textContent = b.tier === 'F' ? 'Exclusivo' : (b.secret ? 'Secreto · ' : 'Emblema ') + PNZ_TIERS[b.tier];
  $('#ebBody').innerHTML = pnzEmbHTML(b, 'lg', !b.ok) + '<h3 id="ebName">' + esc(embName(b)) + '</h3><p>' + esc(embDesc(b)) + '</p>' +
    (b.only || (b.secret && !b.ok) ? '' : '<span class="bar" style="display:block"><i style="width:' + Math.round(100*b.cur/b.max) + '%"></i></span><small>' + (b.ok ? 'Conquistado ✓' : embClosed(b) ? 'Encerrado: não dá mais pra conquistar.' : b.cur + ' de ' + b.max) + '</small>') +
    (own && b.ok ? '<div class="ebacts"><button class="btn' + (isMain ? '' : ' fol') + '" id="ebUse">' + (isMain ? 'Tirar do lado do nome' : 'Usar do lado do nome') + '</button>' +
      (b.only ? '' : '<button class="btn' + (inVit ? '' : ' fol') + '" id="ebVit">' + (inVit ? 'Tirar da vitrine' : 'Pôr na vitrine (' + vit.length + '/3)') + '</button>') + '</div>' : '') +
    (!own && b.ok && p.username ? '<small style="display:block;margin-top:10px">@' + esc(p.username) + ' tem esse emblema.</small>' : '');
  $('#embm').hidden = false; const u = $('#ebUse'); if (u) u.onclick = () => setMainEmb(isMain ? null : b.id);
  const v = $('#ebVit'); if (v) v.onclick = () => { if (inVit) setVitrine(vit.filter(x => x.id !== b.id).map(x => x.id)); else if (vit.length >= 3) toast('A vitrine já tem 3. Tire um emblema dela primeiro.', 3200); else setVitrine(vit.map(x => x.id).concat([b.id]), b.id); }; }
async function saveEmbs(patch){ const p = ST.me; if (!p) return null; const av = Object.assign({}, p.avatar || {}, patch);
  const bt = document.querySelectorAll('#ebBody .btn, #epBody button, #qList button'); bt.forEach(x => x.disabled = true);
  const r = await API.saveProfile(p.bio || '', av, p.featured || []); bt.forEach(x => x.disabled = false);
  if (!r || !r.ok){ toast(PNZ_ERR[r && r.erro] || PNZ_ERR.rede); return null; } return r; }
async function setMainEmb(id){ const r = await saveEmbs({t: id || 'none'}); if (!r) return;
  // o servidor confere: emblema que a pessoa não tem não é salvo
  if (id && r.emblema !== undefined && r.emblema !== id){ $('#embm').hidden = true; $('#embp').hidden = true; await loadMe(); toast('Não deu: esse emblema ainda não é seu.'); render(ST.view); return; }
  CACHE = {}; $('#embm').hidden = true; $('#embp').hidden = true; await loadMe(); toast(id ? 'Pronto: ' + (id === 'founder' ? 'FOUNDER' : pnzEmbById(id).nome) + ' aparece do lado do seu nome.' : 'Pronto: nenhum emblema do lado do nome.'); render(ST.view); }
async function setVitrine(ids, added){ const r = await saveEmbs({v: ids}); if (!r) return;
  if (added && Array.isArray(r.vitrine) && !r.vitrine.includes(added)){ $('#embm').hidden = true; $('#embp').hidden = true; await loadMe(); toast('Não deu: esse emblema ainda não é seu.'); render(ST.view); return; }
  CACHE = {}; $('#embm').hidden = true; $('#embp').hidden = true; await loadMe(); toast(added ? 'Pronto: ' + pnzEmbById(added).nome + ' está na sua vitrine.' : 'Pronto: vitrine atualizada.'); render(ST.view); }
// todos os emblemas de um jogador (no perfil dele)
function openEmbList(p, own){ const list = pnzEmblems(p), got = list.filter(b => b.ok).sort((a, b) => PNZ_TORD(b.tier) - PNZ_TORD(a.tier));
  $('#elTitle').textContent = (own ? 'Seus emblemas' : 'Emblemas de @' + p.username) + ' (' + got.length + ')';
  $('#elBody').innerHTML = got.length ? '<div class="egrid">' + got.map(b => embCell(b)).join('') + '</div>' : '<p class="empty">Nenhum emblema ainda.</p>';
  $('#elBody').querySelectorAll('.eitem').forEach(x => x.onclick = () => { $('#embl').hidden = true; openEmb(x.dataset.id, p, own); }); $('#embl').hidden = false; }
$('#elClose').onclick = () => $('#embl').hidden = true; $('#embl').addEventListener('click', ev => { if (ev.target.id === 'embl') $('#embl').hidden = true; });
$('#ebClose').onclick = () => $('#embm').hidden = true; $('#embm').addEventListener('click', ev => { if (ev.target.id === 'embm') $('#embm').hidden = true; });

// ---------------------------------------------------------------- COMUNIDADE: o que está acontecendo, o ranking e a busca
let CACHE = {};
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill="currentColor"/></svg>';
function feedItem(r){ const e = E(r.card_id); if (!e) return ''; const first = r.copy_no === 1;
  return '<div class="item' + (first ? ' first' : '') + '"><a class="ilink" href="#u/' + encodeURIComponent(r.username) + '"><img class="av" alt="" src="' + pnzAvatarURL(r.avatar, r.username, 99) + '"><span class="tx">' + nameRow(r) +
    (first ? '<b style="color:var(--yellow)">descobriu</b>' : 'pegou a cópia ' + pauNum(r.copy_no) + ' de') + ' <b>' + esc(pauTitleCase(e.conq)) + '</b>' + (r.holo ? ' <i class="holo">HOLO</i>' : '') +
    '<small>' + gem(e.cat) + PAU_CNM[e.cat - 1] + (r.best_ms != null ? ' · ' + r.best_ms + ' ms' : '') + ' · ' + ago(r.created_at) + '</small></span></a><span class="th">' + tile(e, {holo: r.holo, ms: r.best_ms}) + '</span>' +
    (r.copy_id != null ? '<button class="like" data-id="' + r.copy_id + '" aria-pressed="' + !!r.liked + '" aria-label="Curtir">' + HEART + '<span>' + (r.likes || 0) + '</span></button>' : '') + '</div>'; }
async function renderComu(){ const L = $('#cList'); [['#cSeg', 'seg'], ['#cFeed', 'feed'], ['#cRank', 'rank']].forEach(([id, k]) => $(id).setAttribute('aria-selected', ST.feedTab === k));
  const key = ST.feedTab + (ST.user ? ':' + ST.user.username : ''), tab = ST.feedTab;
  if (tab === 'seg' && !ST.user){ L.innerHTML = '<p class="empty">Entre na sua conta pra seguir jogadores e ver aqui as cartas que os seus amigos pegam.<br><br><a class="btn sm" href="#criar">Criar conta</a> <a class="btn sm" href="#entrar">Entrar</a></p>'; return; }
  const fresh = CACHE[key] && Date.now() - CACHE[key].t < 30000;
  if (!fresh) L.innerHTML = '<p class="empty"><span class="spin"></span></p>';
  try { const rows = fresh ? CACHE[key].rows : (tab === 'rank' ? await API.ranking() : await API.feed(tab === 'seg' ? 'seguindo' : 'todos')); CACHE[key] = {t: fresh ? CACHE[key].t : Date.now(), rows}; if (ST.feedTab !== tab) return;
    if (!rows.length){ L.innerHTML = '<p class="empty">' + (tab === 'seg' ? 'Nada por aqui ainda. Siga jogadores (procure pelo nome acima ou veja a aba Todos) e as cartas que eles pegarem aparecem aqui.' : tab === 'feed' ? 'Ninguém pegou carta ainda. Seja o primeiro e o seu nome fica como "descoberta por".' : 'O ranking começa quando a primeira carta sair.') + '</p>'; return; }
    L.innerHTML = tab !== 'rank' ? rows.map(feedItem).join('')
      : rows.map((r, i) => '<a class="item" href="#u/' + encodeURIComponent(r.username) + '"><span class="pos' + (i < 3 ? ' p' + (i + 1) : '') + '">' + (i + 1) + '</span><img class="av" alt="" src="' + pnzAvatarURL(r.avatar, r.username, r.level) + '"><span class="tx">' + nameRow(r, r.level) + '<small>' + r.cards + (r.cards === 1 ? ' carta' : ' cartas') + (r.holos ? ' · ' + r.holos + ' holo' : '') + '</small></span><span class="num">' + r.xp + '<small>XP</small></span></a>').join('');
  } catch(e){ L.innerHTML = '<p class="empty">' + PNZ_ERR.rede + '</p>'; } }
// curtir (o coração do feed)
$('#cList').addEventListener('click', async ev => { const b = ev.target.closest('.like'); if (!b) return; ev.preventDefault();
  if (!ST.user){ go('#criar'); return; } b.disabled = true; const r = await API.like(+b.dataset.id); b.disabled = false;
  if (!r || r.erro){ toast(PNZ_ERR[r && r.erro] || PNZ_ERR.rede); return; } b.setAttribute('aria-pressed', !!r.liked); b.querySelector('span').textContent = r.likes;
  Object.values(CACHE).forEach(c => (c.rows || []).forEach(x => { if (x.copy_id === +b.dataset.id){ x.liked = r.liked; x.likes = r.likes; } })); });
$('#cSeg').onclick = () => { ST.feedTab = 'seg'; renderComu(); }; $('#cFeed').onclick = () => { ST.feedTab = 'feed'; renderComu(); }; $('#cRank').onclick = () => { ST.feedTab = 'rank'; renderComu(); };
$('#sForm').onsubmit = async ev => { ev.preventDefault(); const q = $('#sQ').value.trim().replace(/^@+/, '').toLowerCase(); if (q.length < 1) return; const L = $('#cList'); L.innerHTML = '<p class="empty"><span class="spin"></span></p>';
  try { const rows = await API.search(q); L.innerHTML = rows.length ? rows.map(r => '<a class="item" href="#u/' + encodeURIComponent(r.username) + '"><img class="av" alt="" src="' + pnzAvatarURL(r.avatar, r.username, r.level) + '"><span class="tx">' + nameRow(r, r.level) + '</span><span class="num">' + r.xp + '<small>XP</small></span></a>').join('') : '<p class="empty">Ninguém com esse nome.</p>'; } catch(e){ L.innerHTML = '<p class="empty">' + PNZ_ERR.rede + '</p>'; } };

// ---------------------------------------------------------------- PERFIL (o seu ou de outro jogador): boneco, nível, descrição, destaques, inventário
let SHOWN = null;
async function renderPerfil(){ const own = !ST.other || (ST.user && ST.other === ST.user.username);
  if (own && !ST.user){ $('#pGuest').hidden = false; $('#pBox').hidden = true; return; }
  $('#pGuest').hidden = true; let p = own ? ST.me : null;
  if (!p){ $('#pBox').hidden = false; $('#pName').textContent = '…'; try { p = await API.player(own ? ST.user.username : ST.other); } catch(e){} if (!p){ $('#pBox').hidden = true; $('#pGuest').hidden = true; toast('Jogador não encontrado.'); return; } if (own) ST.me = p; }
  SHOWN = p; $('#pBox').hidden = false; $('#pOwn').hidden = !own;
  const L = p.level, x0 = pnzLevelXp(L), x1 = pnzLevelXp(L + 1);
  $('#pAva').src = avURL(p); $('#pAva').alt = 'Boneco de @' + p.username; $('#pAvw').classList.toggle('cri', isCri(p)); $('#pName').innerHTML = '@' + esc(p.username) + vb(p);
  const lock0 = !own && p.locked, embs = lock0 ? null : pnzEmblems(p), mainB = pnzMainEmb(p, embs);
  $('#pTag').innerHTML = mainB ? '<button class="tagb" type="button" aria-label="Ver o emblema ' + esc(mainB.nome) + '">' + pnzTagHTML(mainB) + '</button>' : ''; $('#pTag').hidden = !mainB;
  if (mainB) $('#pTag button').onclick = () => openEmb(mainB.id, p, own);
  const fr = p.i_follow && p.follows_me;
  $('#pSoc').innerHTML = '<button class="sc" data-k="seguidores"><b>' + (p.followers || 0) + '</b>' + (p.followers === 1 ? 'seguidor' : 'seguidores') + '</button><button class="sc" data-k="seguindo"><b>' + (p.following || 0) + '</b>seguindo</button>' +
    '<a class="scf" href="' + (own ? '#conquistas' : '#u/' + encodeURIComponent(p.username)) + '" title="Sequência: ' + (p.streak || 0) + ' dias seguidos">' + pnzFlameHTML(p.streak || 0, !own || p.played_today !== false) + '<small>' + ((p.streak || 0) === 1 ? 'dia' : 'dias') + '</small></a>' + (!own && fr ? '<span class="pill fr">amigos</span>' : !own && p.follows_me ? '<span class="pill">segue você</span>' : '');
  $('#pSoc').querySelectorAll('.sc').forEach(b => b.onclick = () => openFollowList(p.username, b.dataset.k));
  const lock = !own && p.locked; $('#pMain').hidden = lock; $('#pLock').hidden = !lock;
  // a seção Emblemas: a vitrine (3), todos os emblemas ou nada (a pessoa escolhe nas Conquistas)
  const got = embs ? embs.filter(b => b.ok) : [], gotS = got.filter(b => !b.only), vit = embs ? pnzVitrine(p, embs) : [], pe = $('#pEmb'), mode = !own && embMode(p) === 'v' && !vit.length ? 'a' : embMode(p);   // visitante não vê vitrine vazia: vê todos
  $('#pEmbS').hidden = lock0 || (!own && (!gotS.length || mode === 'n'));
  const pvb = b => '<button type="button" class="pv t' + b.tier + '" data-id="' + b.id + '">' + pnzEmbHTML(b, 'md') + '<b>' + esc(b.nome) + '</b><small class="tl t' + b.tier + '">' + PNZ_TIERS[b.tier] + '</small></button>';
  pe.innerHTML = mode === 'n' ? '<a class="pembh" href="#conquistas" style="display:block">Seus emblemas estão escondidos do perfil. Só você vê este aviso. Mudar →</a>'
    : mode === 'a' ? (gotS.length ? '<div class="pallg">' + gotS.slice().sort((a, b) => PNZ_TORD(b.tier) - PNZ_TORD(a.tier)).map(b => '<button type="button" data-id="' + b.id + '">' + pnzEmbHTML(b, 'md') + '<b>' + esc(b.nome) + '</b></button>').join('') + '</div>' : '<a class="pembh" href="#conquistas" style="display:block">Nenhum emblema ainda. Ver como ganhar →</a>')
    : '<div class="pvit">' + [0, 1, 2].map(i => vit[i] ? pvb(vit[i]) : (own ? '<button type="button" class="pv empty" data-s="' + i + '"><span>+</span><small>escolher</small></button>' : '')).join('') + '</div>' +
      '<button type="button" class="pall">' + (own && !gotS.length ? 'Ver como ganhar emblemas →' : 'Todos os emblemas (' + gotS.length + ') →') + '</button>';
  pe.querySelectorAll('[data-id]').forEach(b => b.onclick = () => openEmb(b.dataset.id, p, own));
  pe.querySelectorAll('[data-s]').forEach(b => b.onclick = () => openPicker(+b.dataset.s));
  const pa = pe.querySelector('.pall'); if (pa) pa.onclick = () => { if (own){ ST.conqTab = 'emb'; go('#conquistas'); } else openEmbList(p, own); };
  $('#sEmb').textContent = got.length;
  if (lock) $('#pLock').innerHTML = p.privacy === 'privado' ? '<b>🔒 Perfil privado</b>As cartas de @' + esc(p.username) + ' não aparecem pra ninguém.' : '<b>🔒 Só para amigos</b>As cartas de @' + esc(p.username) + ' aparecem só pra amigos. Quando vocês dois se seguirem, aparece tudo aqui.';
  $('#pLvl').innerHTML = '<span class="lvl">NÍVEL ' + L + '</span>'; $('#pXp').textContent = p.xp + ' / ' + x1 + ' XP'; $('#pXpBar').style.width = Math.round(100*(p.xp - x0)/(x1 - x0)) + '%';
  $('#pBio').textContent = p.bio || (own ? 'Sem descrição ainda. Toque em "Editar perfil".' : 'Sem descrição.'); $('#pBio').classList.toggle('none', !p.bio);
  const url = profileURL(p.username), fl = p.i_follow ? (fr ? 'Amigos ✓' : 'Seguindo') : p.follows_me ? 'Seguir de volta' : 'Seguir';
  $('#pActs').innerHTML = (own ? '<button class="btn" id="pEdit">Editar perfil</button>' : '<button class="btn fol' + (p.i_follow ? ' on' : '') + '" id="pFol">' + fl + '</button>') + (lock ? '' : '<a class="btn" href="#album/ban' + (own ? '' : '/' + encodeURIComponent(p.username)) + '">Ver álbum</a>') + '<button class="btn" id="pShare">Compartilhar</button>';
  if (own) $('#pEdit').onclick = openEdit; else $('#pFol').onclick = () => doFollow(p);
  $('#pShare').onclick = async () => { try { if (navigator.share){ await navigator.share({title: '@' + p.username + ' no Pausa no Zero', url}); return; } } catch(e){ if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('Link do perfil copiado.'); } catch(e){ toast(url, 5000); } };
  const cs = p.copies, normal = cs.filter(c => E(c.card_id) && E(c.card_id).tipo !== 'secreta'), bests = normal.map(c => c.best_ms);
  $('#sCards').textContent = cs.length; $('#sHolo').textContent = cs.filter(c => c.holo).length; $('#sBest').textContent = bests.length ? Math.min(...bests) : '—';
  const byId = {}; cs.forEach(c => byId[c.card_id] = c); const feat = (p.featured || []).filter(id => byId[id] && E(id)).slice(0, 3);
  $('#pFeat').innerHTML = [0, 1, 2].map(i => feat[i] ? '<button class="cardbtn" data-id="' + feat[i] + '">' + tile(E(feat[i]), {holo: byId[feat[i]].holo, ms: byId[feat[i]].best_ms}) + '</button>' : (own ? '<button class="ph phb" type="button">' + (normal.length ? '<b>+</b>Toque pra<br>escolher' : 'Sua carta<br>aparece aqui') + '</button>' : '<span class="ph">—</span>')).join('');
  $('#pFeat').querySelectorAll('.cardbtn').forEach(b => b.onclick = () => openViewer(E(b.dataset.id), byId[b.dataset.id], p.username));
  $('#pFeat').querySelectorAll('.phb').forEach(b => b.onclick = () => { if (!normal.length){ toast('Quando você pegar cartas, escolhe aqui as 3 favoritas pra mostrar no perfil.', 4000); return; } openEdit(); setTimeout(() => { const f = $('#ePick'); if (f) f.closest('.field').scrollIntoView({behavior: 'smooth', block: 'center'}); }, 60); });
  if (own) privRender(); renderInv(); }
// seguir / deixar de seguir
async function doFollow(p){ if (!ST.user){ go('#criar'); toast('Crie sua conta pra seguir jogadores.'); return; } const b = $('#pFol'); if (b) b.disabled = true;
  const r = await API.follow(p.username, !p.i_follow); if (b) b.disabled = false; if (!r || r.erro){ toast(PNZ_ERR[r && r.erro] || PNZ_ERR.rede); return; }
  toast(r.i_follow ? (r.follows_me ? 'Agora vocês são amigos!' : 'Seguindo @' + p.username + '.') : 'Você deixou de seguir @' + p.username + '.'); CACHE = {}; if (ST.me) loadMe(); renderPerfil(); }
// lista de seguidores / seguindo
async function openFollowList(name, kind){ $('#fTitle').textContent = kind === 'seguindo' ? 'Seguindo' : 'Seguidores'; const L = $('#fItems'); L.innerHTML = '<p class="empty"><span class="spin"></span></p>'; $('#flist').hidden = false;
  try { const rows = await API.followList(name, kind); L.innerHTML = rows.length ? rows.map(r => '<a class="item" href="#u/' + encodeURIComponent(r.username) + '"><img class="av" alt="" src="' + pnzAvatarURL(r.avatar, r.username, r.level) + '"><span class="tx">' + nameRow(r, r.level) + '</span></a>').join('')
    : '<p class="empty">' + (SHOWN && SHOWN.locked ? 'Essa lista é privada.' : kind === 'seguindo' ? 'Não segue ninguém ainda.' : 'Ninguém segue ainda.') + '</p>'; } catch(e){ L.innerHTML = '<p class="empty">' + PNZ_ERR.rede + '</p>'; } }
$('#fClose').onclick = () => $('#flist').hidden = true; $('#flist').addEventListener('click', ev => { if (ev.target.id === 'flist' || ev.target.closest('a.item')) $('#flist').hidden = true; });
// quem vê o seu perfil
const PRIV_TX = {publico: 'Qualquer pessoa vê as suas cartas e aparece no ranking.', amigos: 'Só amigos (vocês dois se seguem) veem as suas cartas. Você sai do ranking e do feed "Todos".', privado: 'Ninguém vê as suas cartas. Você sai do ranking e dos feeds.'};
function privRender(){ const v = (ST.me && ST.me.privacy) || 'publico'; document.querySelectorAll('#pPriv button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('#pPrivTx').textContent = PRIV_TX[v]; }
document.querySelectorAll('#pPriv button').forEach(b => b.onclick = async () => { if (!ST.me || b.getAttribute('aria-pressed') === 'true') return; const r = await API.setPrivacy(b.dataset.v);
  if (!r || r.erro){ toast(PNZ_ERR[r && r.erro] || PNZ_ERR.rede); return; } ST.me.privacy = r.privacy; CACHE = {}; privRender(); toast('Pronto: ' + b.textContent.toLowerCase() + '.'); });
function renderInv(){ const p = SHOWN; if (!p) return; document.querySelectorAll('#pFilt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === ST.invF));
  let cs = p.copies.filter(c => E(c.card_id)); if (ST.invF === 'holo') cs = cs.filter(c => c.holo); else if (ST.invF === 'raras') cs = cs.filter(c => E(c.card_id).cat >= 3); else if (ST.invF === 'desc') cs = cs.filter(c => c.copy_no === 1);
  cs.sort((a, b) => E(b.card_id).cat - E(a.card_id).cat || E(a.card_id).num - E(b.card_id).num);
  const own = ST.user && p.username === ST.user.username;
  $('#pInv').innerHTML = cs.length ? cs.map(c => { const e = E(c.card_id); return '<button class="cardbtn" data-id="' + e.id + '">' + tile(e, {holo: c.holo || e.tipo === 'secreta', ms: c.best_ms}) + '<span class="cap">Nº ' + pauNum(e.num) + ' · ' + cpNo(c) + '</span></button>'; }).join('')
    : '<p class="empty" style="grid-column:1/-1">' + (p.copies.length ? 'Nenhuma carta com esse filtro.' : own ? 'Seu inventário está vazio. A carta de hoje está esperando você na aba Hoje.' : 'Ainda sem cartas.') + '</p>';
  const byId = {}; p.copies.forEach(c => byId[c.card_id] = c);
  $('#pInv').querySelectorAll('.cardbtn').forEach(b => b.onclick = () => openViewer(E(b.dataset.id), byId[b.dataset.id], p.username)); }
document.querySelectorAll('#pFilt button').forEach(b => b.onclick = () => { ST.invF = b.dataset.f; renderInv(); });
$('#pJoin').onclick = () => go('#criar'); $('#pLogin').onclick = () => go('#entrar');
$('#pOut').onclick = async () => { await API.signOut(); ST.user = null; ST.me = null; ST.day = null; toast('Você saiu da conta.'); CACHE = {}; ST.feedTab = 'feed'; go('#hoje'); };
const sndBtn = () => { const on = soundOn(); $('#snd').setAttribute('aria-pressed', on); $('#snd').textContent = on ? 'Ligado' : 'Desligado'; };
$('#snd').onclick = () => { try { localStorage.setItem('pnz-som', soundOn() ? '0' : '1'); } catch(e){} sndBtn(); }; sndBtn();

// ---------------------------------------------------------------- editar o perfil: boneco (peças por nível), descrição, 3 destaques
let ED = null;
function openEdit(){ const p = ST.me; if (!p) return; ED = {cfg: pnzAvatarAllowed(pnzAvatarCfg(p.avatar, p.username), p.level), part: 'c', feat: (p.featured || []).filter(id => p.copies.some(c => c.card_id === id)).slice(0, 3)};
  $('#eBio').value = p.bio || ''; $('#eMsg').textContent = ''; edRender(); acctRender(); $('#edit').hidden = false; }
function edRender(){ const p = ST.me, L = p.level, cri = isCri(p);
  $('#eParts').hidden = cri; $('#eOpts').hidden = cri;
  $('#eAva').src = cri ? avURL(p) : pnzAvatarURL(ED.cfg, p.username, 99);
  const nxt = PNZ_PARTS.flatMap(pt => pt.opts.map(o => [o.lv, o.nome])).filter(([lv]) => lv > L).sort((a, b) => a[0] - b[0])[0];
  $('#eUnlock').innerHTML = cri ? '<b>Boneco exclusivo do criador.</b> Ninguém mais tem esse.' : 'Nível ' + L + '. ' + (nxt ? 'No nível <b>' + nxt[0] + '</b> você libera: <b>' + esc(nxt[1]) + '</b>.' : 'Você liberou todas as peças!');
  $('#eParts').innerHTML = PNZ_PARTS.map(pt => '<button role="tab" data-k="' + pt.k + '" aria-selected="' + (pt.k === ED.part) + '">' + pt.nome + '</button>').join('');
  $('#eParts').querySelectorAll('button').forEach(b => b.onclick = () => { ED.part = b.dataset.k; edRender(); });
  const pt = PNZ_PARTS.find(x => x.k === ED.part);
  $('#eOpts').innerHTML = pt.opts.map((o, i) => { const cfg = Object.assign({}, ED.cfg, {[pt.k]: i}), lock = o.lv > L;
    return '<button class="opt" data-i="' + i + '" aria-pressed="' + (ED.cfg[pt.k] === i) + '"' + (lock ? ' disabled' : '') + ' aria-label="' + esc(o.nome) + (lock ? ', libera no nível ' + o.lv : '') + '"><img alt="" src="' + pnzAvatarURL(cfg, p.username, 99) + '">' + (lock ? '<span class="lk">NÍV ' + o.lv + '</span>' : '') + '<span>' + esc(o.nome) + '</span></button>'; }).join('');
  $('#eOpts').querySelectorAll('.opt:not(:disabled)').forEach(b => b.onclick = () => { ED.cfg[pt.k] = +b.dataset.i; edRender(); });
  $('#eBioN').textContent = $('#eBio').value.length + '/160';
  const own = p.copies.filter(c => E(c.card_id)).sort((a, b) => E(b.card_id).cat - E(a.card_id).cat || E(a.card_id).num - E(b.card_id).num);
  $('#ePick').innerHTML = own.length ? own.map(c => '<button data-id="' + c.card_id + '" aria-pressed="' + ED.feat.includes(c.card_id) + '" aria-label="' + esc(E(c.card_id).conq) + '">' + tile(E(c.card_id), {holo: c.holo, ms: c.best_ms}) + '</button>').join('') : '';
  $('#ePick').hidden = !own.length; $('#ePickMsg').textContent = own.length ? 'Toque pra escolher até 3. Elas aparecem no topo do seu perfil.' : 'Você ainda não tem cartas. Quando pegar a primeira, ela aparece aqui pra você escolher.';
  $('#eFeatN').textContent = ED.feat.length + '/3';
  $('#ePick').querySelectorAll('button').forEach(b => b.onclick = () => { const id = b.dataset.id; if (ED.feat.includes(id)) ED.feat = ED.feat.filter(x => x !== id); else if (ED.feat.length < 3) ED.feat.push(id); else { toast('Máximo de 3 destaques.'); return; } edRender(); }); }
$('#eBio').addEventListener('input', () => $('#eBioN').textContent = $('#eBio').value.length + '/160');
// a conta: trocar o nome (1 vez a cada 30 dias, com confirmação) e o e-mail (vale depois de confirmar pelo link)
let ACC = {confirm: null, a: null};
const ddmm = iso => new Date(iso).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'});
const accMsg = (id, txt, cls) => { const m = $(id); m.className = cls || ''; m.textContent = txt; };
async function acctRender(){ const p = ST.me; if (!p) return; ACC = {confirm: null, a: null};
  $('#cUser').value = p.username; $('#cUser').disabled = false; $('#cUserGo').disabled = false; $('#cUserGo').textContent = 'Trocar';
  accMsg('#cUserMsg', 'Dá pra trocar 1 vez por mês. Seu link muda junto.'); $('#cMail').value = ''; $('#cMail').placeholder = 'carregando…'; accMsg('#cMailMsg', '');
  const a = await API.account().catch(() => null); if ($('#edit').hidden) return; ACC.a = a;
  if (!a){ $('#cMail').placeholder = 'seu@email.com'; return; }
  $('#cMail').value = a.email || ''; $('#cMail').placeholder = 'seu@email.com';
  accMsg('#cMailMsg', a.newEmail ? 'Falta confirmar o e-mail novo: abra o link que mandamos pra ' + a.newEmail + '.' : 'Só você vê seu e-mail.');
  if (a.libera){ $('#cUser').disabled = true; $('#cUserGo').disabled = true; accMsg('#cUserMsg', 'Você trocou de nome há pouco. A próxima troca libera em ' + ddmm(a.libera) + '.'); } }
$('#cUser').addEventListener('input', () => { ACC.confirm = null; $('#cUserGo').textContent = 'Trocar'; accMsg('#cUserMsg', 'Dá pra trocar 1 vez por mês. Seu link muda junto.'); });
$('#cUserGo').onclick = async () => { const p = ST.me, b = $('#cUserGo'), n = $('#cUser').value.trim().toLowerCase().replace(/^@+/, ''); if (!p) return;
  if (n === p.username){ accMsg('#cUserMsg', 'Esse já é o seu nome. Escreva o novo.', 'bad'); return; }
  if (!/^[a-z0-9_]{3,15}$/.test(n)){ accMsg('#cUserMsg', PNZ_ERR.usuario, 'bad'); return; }
  if (ACC.confirm !== n){ b.disabled = true; const free = await API.usernameFree(n); b.disabled = false;
    if (free === false){ accMsg('#cUserMsg', PNZ_ERR.usado, 'bad'); return; }
    ACC.confirm = n; b.textContent = 'Confirmar'; $('#cUserMsg').className = '';
    $('#cUserMsg').innerHTML = 'Virar <b>@' + esc(n) + '</b>? Seu link passa a ser pausanozero.com.br/' + esc(n) + ' e a próxima troca só daqui a 30 dias. Toque em <b>Confirmar</b>.'; return; }
  b.disabled = true; const old = p.username;
  // o boneco padrão nasce do nome: antes de trocar, guarda o boneco de hoje pra ele não mudar
  const av = p.avatar || {}; if (av.x !== 'criador' && ['c', 'o', 'b', 'h', 's', 'f'].some(k => !Number.isInteger(av[k]))) await API.saveProfile(p.bio || '', Object.assign(pnzAvatarAllowed(pnzAvatarCfg(av, old), p.level || 1), embKeep(av)), p.featured || []);
  const r = await API.rename(n); b.disabled = false;
  if (!r || r.erro){ ACC.confirm = null; b.textContent = 'Trocar'; accMsg('#cUserMsg', r && r.erro === 'cedo' ? 'Você já trocou este mês. A próxima troca libera em ' + ddmm(r.libera) + '.' : (PNZ_ERR[r && r.erro] || PNZ_ERR.rede), 'bad'); return; }
  if (ST.user) ST.user.username = r.username; CACHE = {}; await loadMe(); acctRender(); renderWho(); toast('Pronto! Agora você é @' + r.username + '.');
  if (location.hash === '#u/' + old) history.replaceState(null, '', '#u/' + r.username); render(ST.view); };
$('#cMailGo').onclick = async () => { const b = $('#cMailGo'), em = $('#cMail').value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){ accMsg('#cMailMsg', 'Esse e-mail não parece certo.', 'bad'); return; }
  if (ACC.a && em === (ACC.a.email || '').toLowerCase()){ accMsg('#cMailMsg', 'Esse já é o seu e-mail. Escreva o novo.', 'bad'); return; }
  b.disabled = true; const r = await API.changeEmail(em); b.disabled = false;
  if (!r || r.erro){ accMsg('#cMailMsg', (r && r.erro) || PNZ_ERR.rede, 'bad'); return; }
  if (r.done){ accMsg('#cMailMsg', 'E-mail trocado.', 'good'); if (ACC.a) ACC.a.email = em; return; }
  accMsg('#cMailMsg', 'Quase lá: mandamos um link pro e-mail novo (e um aviso pro atual). A troca vale quando você abrir o link.', 'good'); };
$('#eClose').onclick = () => $('#edit').hidden = true; $('#edit').addEventListener('click', ev => { if (ev.target.id === 'edit') $('#edit').hidden = true; });
$('#eSave').onclick = async () => { const b = $('#eSave'); b.disabled = true; $('#eMsg').textContent = '';
  const r = await API.saveProfile($('#eBio').value.trim().slice(0, 160), Object.assign({}, ED.cfg, embKeep(ST.me && ST.me.avatar)), ED.feat); b.disabled = false;
  if (r && r.ok){ $('#edit').hidden = true; await loadMe(); toast('Perfil salvo.'); renderWho(); renderPerfil(); } else $('#eMsg').textContent = PNZ_ERR[r && r.erro] || PNZ_ERR.rede; };

// ---------------------------------------------------------------- entrar / criar conta / nova senha
function openAuth(mode, full){ const m = mode === 'entrar' ? 'login' : mode === 'nova' ? 'new' : 'join'; $('#auth').hidden = false; $('#auth').classList.toggle('full', !!full); if (full) window.scrollTo(0, 0);
  $('#aTabJoin').setAttribute('aria-selected', m === 'join'); $('#aTabLogin').setAttribute('aria-selected', m === 'login'); document.querySelector('#auth .tabs2').hidden = m === 'new';
  $('#aJoin').hidden = m !== 'join'; $('#aLogin').hidden = m !== 'login'; $('#aNew').hidden = m !== 'new'; $('#aTitle').textContent = m === 'new' ? 'Nova senha' : m === 'login' ? 'Entrar' : 'Criar conta';
  ['#jMsg', '#lMsg', '#nMsg'].forEach(s => { $(s).textContent = ''; $(s).classList.remove('good'); }); setTimeout(() => { const f = m === 'join' ? '#jUser' : m === 'login' ? '#lMail' : '#nPass'; try { $(f).focus(); } catch(e){} }, 60); }
function closeAuth(){ $('#auth').hidden = true; $('#auth').classList.remove('full'); if (/^#(entrar|criar)$/.test(location.hash)) history.replaceState(null, '', '#' + ST.view); }
$('#aSkip').onclick = () => { try { sessionStorage.setItem('pnz-olhar', '1'); } catch(e){} closeAuth(); };
const hadAccount = () => { try { return localStorage.getItem('pnz-conta') === '1'; } catch(e){ return false; } };
// quem chega sem estar logado cai direto na tela de entrar / criar conta (menos quando abre o link do perfil ou do álbum de alguém)
function landing(){ if (ST.user) return; let skip = false; try { skip = sessionStorage.getItem('pnz-olhar') === '1'; } catch(e){} if (skip) return;
  const h = location.hash.replace(/^#\/?/, ''); if (h.startsWith('u/') || /^album\/[^/]+\/./.test(h) || h === 'nova') return; openAuth(hadAccount() ? 'entrar' : 'criar', true); }
$('#aClose').onclick = closeAuth; $('#auth').addEventListener('click', ev => { if (ev.target.id === 'auth') closeAuth(); });
$('#aTabJoin').onclick = () => openAuth('criar', $('#auth').classList.contains('full')); $('#aTabLogin').onclick = () => openAuth('entrar', $('#auth').classList.contains('full'));
let UQ = 0; $('#jUser').addEventListener('input', () => { const i = $('#jUser'), v = i.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 15); if (v !== i.value) i.value = v; const m = $('#jUserMsg'), k = ++UQ; m.className = '';
  if (v.length < 3){ m.textContent = '3 a 15 letras, números ou _. Vai aparecer nas suas cartas.'; return; }
  m.textContent = 'Conferindo…'; setTimeout(async () => { if (k !== UQ) return; const ok = await API.usernameFree(v); if (k !== UQ) return; m.className = ok ? 'good' : 'bad'; m.textContent = ok === null ? '' : ok ? '@' + v + ' está livre.' : '@' + v + ' já tem dono. Tente outro.'; }, 350); });
$('#aJoin').onsubmit = async ev => { ev.preventDefault(); const u = $('#jUser').value, em = $('#jMail').value.trim(), pw = $('#jPass').value, msg = $('#jMsg');
  if (!/^[a-z0-9_]{3,15}$/.test(u)){ msg.textContent = 'O nome de usuário precisa ter de 3 a 15 letras, números ou _.'; return; } if (!/^\S+@\S+\.\S+$/.test(em)){ msg.textContent = 'Esse e-mail não parece certo.'; return; } if (pw.length < 6){ msg.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
  $('#jGo').disabled = true; msg.textContent = ''; const r = await API.signUp(u, em, pw); $('#jGo').disabled = false;
  if (r.erro){ msg.textContent = r.erro; return; } if (r.confirm){ msg.classList.add('good'); msg.textContent = 'Conta criada! Abra o link que mandamos pro seu e-mail pra entrar.'; return; }
  await afterLogin(); toast('Bem-vindo, @' + u + '!'); closeAuth(); render(ST.view); };
$('#aLogin').onsubmit = async ev => { ev.preventDefault(); const em = $('#lMail').value.trim(), pw = $('#lPass').value, msg = $('#lMsg'); if (!em || !pw){ msg.textContent = 'Preencha o e-mail (ou nome de usuário) e a senha.'; return; }
  $('#lGo').disabled = true; msg.textContent = ''; const r = await API.signIn(em, pw); $('#lGo').disabled = false; if (r.erro){ msg.textContent = r.erro; return; }
  await afterLogin(); toast('Oi de novo, @' + (ST.user ? ST.user.username : '') + '!'); closeAuth(); render(ST.view); };
$('#lForgot').onclick = async () => { const em = $('#lMail').value.trim(), msg = $('#lMsg'); if (!/^\S+@\S+\.\S+$/.test(em)){ msg.textContent = 'Pra trocar a senha, escreva o seu e-mail (não o nome de usuário) acima e toque de novo.'; return; }
  const r = await API.resetPassword(em); msg.classList.toggle('good', !!r.ok); msg.textContent = r.ok ? 'Se esse e-mail tiver conta, chega um link pra criar uma senha nova.' : r.erro; };
$('#aNew').onsubmit = async ev => { ev.preventDefault(); const pw = $('#nPass').value, msg = $('#nMsg'); if (pw.length < 6){ msg.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
  const r = await API.newPassword(pw); if (r.erro){ msg.textContent = r.erro; return; } toast('Senha nova salva.'); closeAuth(); };
async function afterLogin(){ ST.user = API.user(); ST.feedTab = 'seg'; CACHE = {}; try { localStorage.setItem('pnz-conta', '1'); } catch(e){} await loadMe(); }

// ---------------------------------------------------------------- ver a carta: inclina com o dedo, reflexo, holo, vira pra ver o verso
function cardBack(e, c, owner){ const cv = document.createElement('canvas'); cv.width = PAU_CW + 24; cv.height = PAU_CH + 24; const keep = G; G = cv.getContext('2d'); const g = G, W = PAU_CW, H = PAU_CH, col = pauCardCols(e), st = setOf(e.set);
  pStk(() => pRR(0, 0, W, H, 44), pGrad(0, H, col.frame, 0, W), 10, 16, 'rgba(8,4,20,0.6)'); pRR(22, 22, W - 44, H - 44, 30); pFill('#1B1433', 0);
  g.save(); pRR(22, 22, W - 44, H - 44, 30); g.clip(); g.globalAlpha = 0.07; for (let y = 70, r = 0; y < H; y += 96, r++) for (let x = (r % 2)*48 + 50; x < W; x += 96) pLogoIcon(x, y, 20); g.restore();
  pLogoIcon(W/2, 230, 110, 30); pTxt('PAUSA NO ZERO', W/2, 410, 72, '#FFFFFF', {st: 12});
  const t = 'Nº ' + pauNum(e.num) + ' · ' + e.conq; pTxt(t, W/2, 488, pFit(t, 44, W - 120), PAU_Y, {st: 8});
  const rows = [['CATEGORIA', PAU_CNM[e.cat - 1].toUpperCase()], ['TIRAGEM', e.tipo === 'secreta' ? 'SÓ QUEM COMPLETA' : expired(e) ? issued(e) + ' CÓPIAS · FINAL' : tir(e) + ' CÓPIAS'], ['CÓPIA', c ? 'Nº ' + pauNum(c.copy_no) + (c.copy_no === 1 ? ' · DESCOBERTA' : c.copy_no === 0 ? ' · CRIADOR' : '') : '—'],
    ['DONO', owner ? '@' + owner.toUpperCase() : '—'], ['CONQUISTADA EM', c ? new Date(c.at).toLocaleDateString('pt-BR') : '—'], ['MELHOR TEMPO', c && e.tipo !== 'secreta' ? c.best_ms + ' ms' : '—'], ['HOLOGRÁFICA', c && (c.holo || e.tipo === 'secreta') ? 'SIM' : 'NÃO']];
  rows.forEach(([a, b], i) => { const y = 580 + i*66; g.fillStyle = 'rgba(255,255,255,0.06)'; if (i % 2 === 0) g.fillRect(60, y - 30, W - 120, 60); pTxt(a, 90, y, 28, PAU_LIL, {al: 'left', w: '700', ls: 2}); pTxt(b, W - 90, y, pFit(b, 34, 400), '#FFFFFF', {al: 'right'}); });
  pTxt('COLEÇÃO ' + st.num + ' · ' + st.nome, W/2, H - 70, 28, PAU_LIL, {w: '700', ls: 3});
  G = keep; return cv; }
const withOwner = (e, c, owner) => c ? Object.assign({}, e, {_holo: !!c.holo && e.tipo !== 'secreta', _dono: owner, _copia: c.copy_no, _ms: c.best_ms}) : e;
let VW = null;
function openViewer(e, c, owner){ if (!e || (!c && !released(e))) return; const v = $('#viewer'), mine = !!(c && ST.user && owner === ST.user.username);
  $('#vFront').src = pauCardImage(withOwner(e, c, owner), 0.8).toDataURL('image/png'); $('#vFront').alt = c ? 'Carta ' + e.conq : 'Carta ainda não conquistada';
  $('#vBack').src = c ? cardBack(e, c, owner).toDataURL('image/png') : ''; $('#card3d').classList.toggle('locked', !c); $('#card3d').classList.toggle('holo', !!(c && (c.holo || e.tipo === 'especial' || e.tipo === 'secreta')));
  $('#vTitle').textContent = c ? e.conq : 'Nº ' + pauNum(e.num) + ' · ???';
  $('#vSub').textContent = c ? (owner && !mine ? '@' + owner + ' · ' : '') + (c.holo && e.tipo !== 'secreta' ? 'holográfica · ' : '') + (c.copy_no === 0 ? 'cópia nº 000, do criador, fora da tiragem' : 'cópia nº ' + pauNum(c.copy_no) + ' de ' + (expired(e) ? issued(e) : tir(e))) + ' · toque pra virar'
    : expired(e) ? 'O tempo dessa carta acabou: só ' + issued(e) + ' cópias existem.' : !copiesLeft(e) ? 'Todas as cópias já têm dono.' : 'Você ainda não tem essa carta. Restam ' + copiesLeft(e) + ' cópias.';
  const canPlay = playable(e) && (!c || (mine && c.copy_no !== 0)), b = $('#vPlay'); b.hidden = !canPlay; b.textContent = !ST.user ? 'TREINAR' : mine ? 'MELHORAR MEU TEMPO' : 'FAZER O DESAFIO';
  b.onclick = () => { closeViewer(); openGame(e, !ST.user); };
  $('#vShare').hidden = !mine; $('#vShare').onclick = () => shareCard(e, c, s => { $('#vSub').textContent = s; });
  VW = {e, c, flip: false}; v.hidden = false; document.body.style.overflow = 'hidden'; tilt(0.5, 0.35, true); $('#vClose').focus(); }
function closeViewer(){ $('#viewer').hidden = true; if ($('#binder').hidden) document.body.style.overflow = ''; VW = null; }
function tilt(px, py, soft){ const c = $('#card3d'); if (!VW) return; const ry = (px - 0.5)*28, rx = (0.5 - py)*24;
  c.style.transition = soft ? 'transform .5s cubic-bezier(.2,.8,.2,1)' : 'transform .08s linear'; c.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ((VW.flip ? 180 : 0) + ry).toFixed(2) + 'deg)';
  ['--gx', '--hx'].forEach(k => c.style.setProperty(k, (px*100).toFixed(1) + '%')); ['--gy', '--hy'].forEach(k => c.style.setProperty(k, (py*100).toFixed(1) + '%')); }
(() => { const sc = $('#scene3d'); let down = null; const pos = ev => { const r = sc.getBoundingClientRect(); return [Math.max(0, Math.min(1, (ev.clientX - r.left)/r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top)/r.height))]; };
  const flip = () => { if (VW && VW.c){ VW.flip = !VW.flip; tilt(0.5, 0.4, true); } };
  sc.addEventListener('pointerdown', ev => { down = {x: ev.clientX, y: ev.clientY}; try { sc.setPointerCapture(ev.pointerId); } catch(e){} const [x, y] = pos(ev); tilt(x, y); });
  sc.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' || down){ const [x, y] = pos(ev); tilt(x, y); } });
  sc.addEventListener('pointerup', ev => { const moved = down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 8; const was = down; down = null; if (was && !moved) flip(); else tilt(0.5, 0.4, true); });
  sc.addEventListener('pointerleave', () => { if (!down) tilt(0.5, 0.4, true); });
  sc.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); flip(); } });
  $('#vClose').onclick = closeViewer; $('#viewer').addEventListener('click', ev => { if (ev.target.id === 'viewer') closeViewer(); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && VW) closeViewer(); }); })();
// compartilhar: a tela da carta do vídeo, com o seu nome
async function shareCard(e, c, say){ const cv = document.createElement('canvas'), keep = PAU_SITE; cv.width = CW; cv.height = CH; PAU_SITE = false; pauDraw(cv.getContext('2d'), withOwner(e, c, ST.user.username), pauTimes(e).fi/FPS); PAU_SITE = keep;
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), name = 'pausanozero-carta-' + pauNum(e.num) + '.png';
  try { const f = new File([blob], name, {type: 'image/png'}); if (navigator.canShare && navigator.canShare({files: [f]})){ await navigator.share({files: [f], text: 'Peguei a carta ' + pauTitleCase(e.conq) + ' no @pausanozero 🃏 ' + PAU_URL}); return; } } catch(err){ if (err && err.name === 'AbortError') return; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); say('Carta salva. Posta no story e marca o @pausanozero!'); } catch(err){ say('Não deu pra salvar a carta aqui.'); } }

// ---------------------------------------------------------------- O DESAFIO: uma queda por tentativa; o servidor confere e entrega a cópia
const cv = $('#cv'), gx = cv.getContext('2d');
let run = null, rig = null, base = 0, actx = null, aw = null, GK = 1;
const clock = () => actx ? actx.currentTime : performance.now()/1000;
function clockGuard(){ if (!actx) return; const ct = actx.currentTime, pt = performance.now();
  if (ct !== aw.ct){ aw.ct = ct; aw.pt = pt; return; }
  if (pt - aw.pt > 250 || actx.state !== 'running'){ const r0 = aw.ct - base + (pt - aw.pt)/1000; actx = null; rigEnd(rig); rig = null; base = pt/1000 - r0; } }
// a tela do jogo desenha no tamanho que o celular mostra (no máximo 1080 de largura): celular mais simples desenha menos e não engasga
function gameScale(){ const w = cv.getBoundingClientRect().width || 0, d = Math.min(window.devicePixelRatio || 1, 3), k = w ? Math.max(0.5, Math.min(1, Math.round(w*d/1080*20)/20)) : 1;
  if (k !== GK || cv.width !== Math.round(1080*k)){ GK = k; cv.width = Math.round(1080*k); cv.height = Math.round(1920*k); } }
var PAU_NOCLIP = false;
function frame(u){ const ep = run.ep, T = run.T; G = gx; G.setTransform(GK, 0, 0, GK, 0, 0); PAU_NOCLIP = true; G.save(); G.translate(540, 960); G.scale(1.3, 1.3); G.translate(-540, -920); pauDrawScene(u, ep, T); G.restore(); PAU_NOCLIP = false;
  const vg = G.createRadialGradient(540, 960, 520, 540, 960, 1300); vg.addColorStop(0, 'rgba(20,14,38,0)'); vg.addColorStop(1, 'rgba(20,14,38,0.6)'); G.fillStyle = vg; G.fillRect(0, 0, CW, CH); }
function openGame(ep, practice){ if (!ep) return; closeViewer(); closeBinder(); run = {ep, T: pauTimes(ep), state: 'ready', practice: !!practice || !ST.user, logged: !!ST.user};
  Object.values(VIEWS).forEach(id => $('#' + id).hidden = true); document.body.classList.add('playing'); $('#game').hidden = false; window.scrollTo(0, 0);
  $('#gWin').textContent = 'ERRO MÁXIMO ±' + winOf(ep) + ' ms'; $('#gTag').innerHTML = gem(ep.cat) + 'Nº ' + pauNum(ep.num) + ' · ' + PAU_CNM[ep.cat - 1]; gameScale(); frame(0); ready(); }
function ready(){ if (run.practice){ $('#res').hidden = true; $('#count3').hidden = true; $('#gTries').textContent = 'TREINO'; $('#ghint').classList.remove('on'); $('#ready').hidden = false; const trq = run.T.D.tricks;
    $('#rTitle').textContent = 'TREINO'; $('#rText').textContent = 'Toque na tela no instante em que o item encostar na água.' + (trq.length ? ' Cuidado: ' + trq.map(pauTitleCase).join(' + ').toLowerCase() + '.' : '') +
      (run.logged ? ' O treino não vale carta e não gasta tentativa, mas conta pra sua sequência 🔥.' : ' Isso é só um treino: pra valer a carta, crie sua conta.');
    $('#rGo').hidden = false; $('#rGo').disabled = false; $('#rNote').textContent = run.logged ? 'não gasta tentativa' : 'não precisa de conta'; frame(0); return; }
  const n = triesLeft(); $('#res').hidden = true; $('#count3').hidden = true; dotsGame(); $('#ghint').classList.remove('on'); $('#ready').hidden = false;
  const trq = run.T.D.tricks; $('#rTitle').textContent = n ? 'PRONTO?' : 'SEM TENTATIVAS'; $('#rText').textContent = n ? 'Toque na tela no instante em que o item encostar na água.' + (trq.length ? ' Cuidado: ' + trq.map(pauTitleCase).join(' + ').toLowerCase() + '.' : '') : 'Suas tentativas de hoje acabaram. Amanhã tem mais 3.';
  $('#rGo').hidden = !n; $('#rGo').disabled = false; $('#rNote').textContent = n ? 'usa 1 das suas ' + n + (n === 1 ? ' tentativa' : ' tentativas') + ' de hoje' : ''; frame(0); }
function dotsGame(){ const n = triesLeft(); $('#gTries').textContent = n + (n === 1 ? ' TENTATIVA' : ' TENTATIVAS'); }
$('#rGo').onclick = async () => { sndUnlock(true); if (run && run.practice){ $('#ready').hidden = true; countdown(3); return; } const b = $('#rGo'); b.disabled = true; $('#rNote').innerHTML = '<span class="spin"></span>';
  const r = await API.start(run.ep.id); b.disabled = false;
  if (!r || r.erro){ $('#rNote').textContent = PNZ_ERR[r && r.erro] || PNZ_ERR.rede; if (r && r.erro === 'sem_tentativas' && ST.day){ ST.day.left = 0; dotsGame(); renderWho(); b.hidden = true; } else if (r && ['esgotada', 'encerrada', 'indisponivel'].includes(r.erro)){ b.hidden = true; loadCatalog().catch(() => {}); } return; }
  run.att = r.id; if (ST.day){ ST.day.left = r.left; ST.day.played = true; if (r.streak) ST.day.streak = r.streak; } dotsGame(); renderWho();
  const tm = [r.shield_used ? '🧊 Seu escudo salvou a sequência!' : '', r.shield_got ? '🧊 7 dias seguidos: ganhou um escudo!' : '', r.bonus ? '🔥 5 dias seguidos: +1 tentativa hoje!' : ''].filter(Boolean); if (tm.length) toast(tm.join(' '), 4200);
  $('#ready').hidden = true; countdown(3); };
function countdown(k){ const el = $('#count3'); el.hidden = false; el.textContent = k; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); tick(k);
  if (k > 1) setTimeout(() => countdown(k - 1), 600); else setTimeout(() => { el.hidden = true; play(); }, 600); }
function tick(k){ try { const R = rigNew(); if (!R) return; sTone(R, k === 1 ? 1320 : 880, R.ctx.currentTime + 0.01, 0.12, 0.08, 'square'); setTimeout(() => rigEnd(R), 600); } catch(e){} }
function play(){ rigEnd(rig); rig = null; try { rig = rigNew(); if (rig && rig.ctx.state !== 'running'){ rigEnd(rig); rig = null; } } catch(e){ rig = null; }   // sem áudio liberado, o relógio do jogo usa o do navegador
  actx = rig ? rig.ctx : null; aw = actx ? {ct: actx.currentTime, pt: performance.now()} : null;
  base = clock() + 0.05; if (rig) pauCycle(rig, run.ep, base); run.state = 'run'; $('#ghint').classList.add('on');
  const loop = () => { if (!run || run.state !== 'run') return; clockGuard(); const r = Math.max(0, clock() - base), u = Math.min(r, PAU_C - 0.001); if (r > run.T.Ti + 0.7){ finish(r, true); return; } frame(u); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
async function finish(r, none){ if (!run || run.state !== 'run') return; run.state = 'done'; rigEnd(rig); rig = null; actx = null; setTimeout(sndMediaOff, 2500); const rd = run.k = (run.k || 0) + 1; run.res = null;
  const ep = run.ep, T = run.T, u = Math.min(r, PAU_C - 0.001), ms = Math.round((u - T.Ti)*1000), lvl0 = ST.me ? ST.me.level : 1;
  frame(u); $('#ghint').classList.remove('on');
  // mostra o tempo na hora; o servidor confere e responde se a cópia é sua
  $('#rMs').textContent = none ? 'não tocou' : pauMsTxt(ms); $('#rMs').style.color = 'var(--text)'; $('#rLab').innerHTML = '<span class="spin"></span>'; $('#rLab').style.color = 'var(--muted)';
  $('#rCard').hidden = true; $('#rErr').hidden = true; $('#rText2').textContent = 'Conferindo com o servidor…'; $('#rXp').innerHTML = ''; ['#rAgain', '#rShare', '#rHome', '#rJoin'].forEach(s => $(s).hidden = true); $('#res').hidden = false;
  if (run.practice){ const w = winOf(ep), won = !none && Math.abs(ms) <= w, [lab, col] = none ? ['PASSOU!', 'var(--pink)'] : won ? ['CRAVOU!', 'var(--mint)'] : pauVerdict(ms);
    $('#rMs').style.color = col; $('#rLab').textContent = lab; $('#rLab').style.color = col;
    const R = 300, m = none ? R : Math.max(-R, Math.min(R, ms)); $('#rErr').hidden = !!none; $('#rZone').style.left = (50 - 50*w/R) + '%'; $('#rZone').style.width = (100*w/R) + '%'; $('#rMark').style.left = (50 + 50*m/R) + '%'; $('#rMark').style.background = won ? 'var(--mint)' : 'var(--pink)'; $('#rWinTxt').textContent = 'zona da carta ±' + w + ' ms';
    blip(won); if (won) confetti(false); else shake();
    const said = won ? (run.logged ? 'Cravou! No desafio valendo, essa carta seria sua.' : 'Se fosse pra valer, essa carta seria sua!') : none ? 'O item caiu e você não tocou.' : 'Pra ganhar, o erro tem que ser de até ' + w + ' ms.';
    if (!run.logged){ $('#rText2').textContent = said + ' Crie sua conta pra pegar a carta de verdade, com o seu nome impresso.'; $('#rJoin').hidden = false; $('#rAgain').hidden = false; $('#rHome').hidden = false; return; }
    // treino de quem tem conta: conta pra sequência (o servidor sobe 1 no primeiro jogo do dia)
    const me0 = run; let note = ''; $('#rText2').textContent = said; $('#rAgain').hidden = false; $('#rHome').hidden = false;
    const t = await within(API.practice(), 12000);
    if (t && !t.erro){ await within(loadMe(), 8000); renderWho();
      note = t.first ? '🔥 Sequência: ' + t.streak + (t.streak === 1 ? ' dia!' : ' dias!') + (t.shield_used ? ' Seu escudo 🧊 cobriu o dia que faltou.' : '') + (t.shield_got ? ' Ganhou um escudo 🧊!' : '') + (t.bonus ? ' E hoje você tem +1 tentativa.' : '') : 'Sua sequência de hoje já está garantida 🔥.';
      if (t.first && run === me0 && run.k === rd) $('#rXp').innerHTML = '<span class="chip ok">+10 XP</span><span class="chip">' + pnzFlameHTML(t.streak, true) + '</span>'; }
    if (run !== me0 || run.k !== rd) return;
    $('#rText2').textContent = said + (note ? ' ' + note : ''); $('#rAgain').hidden = false; $('#rHome').hidden = false; return; }
  const me1 = run, slow = setTimeout(() => { if (run === me1 && !run.res) $('#rHome').hidden = false; }, 7000);
  const res = await within(API.finish(run.att, none ? 5000 : ms), 20000); clearTimeout(slow); if (run !== me1) return; run.res = res;
  if (!res || res.erro){ $('#rLab').textContent = 'SEM CONEXÃO'; $('#rLab').style.color = 'var(--pink)'; $('#rText2').textContent = 'Não deu pra confirmar com o servidor. Confira seu álbum daqui a pouco.'; $('#rHome').hidden = false; shake(); return; }
  const won = res.won, w = winOf(ep), [lab, col] = none ? ['PASSOU!', 'var(--pink)'] : won ? [res.first_holo ? 'HOLO!' : 'CRAVOU!', 'var(--mint)'] : res.sold_out ? ['ESGOTOU', 'var(--pink)'] : pauVerdict(ms);
  $('#rMs').style.color = won ? 'var(--mint)' : col; $('#rLab').textContent = lab; $('#rLab').style.color = won ? 'var(--mint)' : col;
  if (won){ const c = {copy_no: res.copy_no, holo: res.holo, best_ms: res.best_ms, at: new Date().toISOString()}; $('#rCard').innerHTML = '<button class="cardbtn" aria-label="Ver a carta"><img alt="Carta ' + esc(ep.conq) + '" src="' + pauCardImage(withOwner(ep, c, ST.user.username), 0.5).toDataURL('image/png') + '"></button>';
    $('#rCard').hidden = false; $('#rCard button').onclick = () => openViewer(ep, c, ST.user.username); }
  await within(Promise.all([loadMe(), loadCatalog().catch(() => {})]), 8000); if (run !== me1) return; const n = triesLeft();
  $('#rText2').textContent = won ? (res.new ? 'A carta é sua! Cópia nº ' + pauNum(res.copy_no) + ' de ' + res.tiragem + ', guardada no seu álbum.' + (res.copy_no === 1 ? ' Você foi o primeiro: o seu nome fica como "descoberta por" nessa carta.' : '') : 'Você já tem essa carta. Seu melhor tempo: ' + res.best_ms + ' ms.') + (res.first_holo ? (res.new ? ' E saiu HOLOGRÁFICA!' : ' Ela virou HOLOGRÁFICA!') : '') + (res.secret ? ' E você completou a coleção: ganhou a carta secreta Nº ' + pauNum(SEC.num) + '!' : '')
    : (res.sold_out ? 'Você acertou, mas as cópias dessa carta acabaram agora. ' : none ? 'O item caiu e você não tocou. ' : 'Pra ganhar, o erro tem que ser de até ' + w + ' ms. ') + (n ? 'Restam ' + n + (n === 1 ? ' tentativa' : ' tentativas') + ' hoje.' : 'Suas tentativas de hoje acabaram.');
  $('#rXp').innerHTML = '<span class="chip ok">+' + res.xp_gain + ' XP</span>' + (res.level > lvl0 ? '<span class="chip hot">NÍVEL ' + res.level + '!</span>' : '');
  const R = 300, m = none ? R : Math.max(-R, Math.min(R, ms)); $('#rErr').hidden = !!none || res.sold_out;
  $('#rZone').style.left = (50 - 50*w/R) + '%'; $('#rZone').style.width = (100*w/R) + '%'; $('#rMark').style.left = (50 + 50*m/R) + '%'; $('#rMark').style.background = won ? 'var(--mint)' : 'var(--pink)'; $('#rWinTxt').textContent = 'zona da carta ±' + w + ' ms';
  $('#rAgain').hidden = !n || (won && res.new) || res.sold_out; $('#rShare').hidden = !won; $('#rHome').hidden = false; dotsGame(); renderWho();
  blip(won); if (won) confetti(res.holo); else shake(); }
cv.addEventListener('pointerdown', ev => { ev.preventDefault(); if (run && run.state === 'run'){ const t = Math.max(0, clock() - base); ripple(ev); finish(t, false); } });
document.addEventListener('keydown', ev => { if ($('#game').hidden) return; if (ev.key === ' ' || ev.key === 'Enter'){ if (run && run.state === 'run'){ ev.preventDefault(); finish(Math.max(0, clock() - base), false); } } else if (ev.key === 'Escape' && (!run || run.state !== 'run')) home(); });
function home(){ if (run && run.state === 'run') return; rigEnd(rig); rig = null; sndMediaOff(); run = null; $('#game').hidden = true; document.body.classList.remove('playing'); showView(ST.view); render(ST.view); }
$('#gBack').onclick = () => { if (run && run.state === 'run'){ run.state = 'done'; } home(); }; $('#rHome').onclick = home; $('#rAgain').onclick = ready; $('#rJoin').onclick = () => { home(); go('#criar'); };
$('#rShare').onclick = () => run && run.res && shareCard(run.ep, {copy_no: run.res.copy_no, holo: run.res.holo, best_ms: run.res.best_ms, at: new Date().toISOString()}, s => { $('#rText2').textContent = s; });
function ripple(ev){ const st = $('.stage').getBoundingClientRect(), r = document.createElement('span'); r.className = 'ripple'; r.style.left = (ev.clientX - st.left) + 'px'; r.style.top = (ev.clientY - st.top) + 'px'; $('.stage').appendChild(r); setTimeout(() => r.remove(), 600); }
function shake(){ const st = $('.stage'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake'); }
function confetti(holo){ const c = $('#fx'), x = c.getContext('2d'), W = c.width = c.clientWidth*2, H = c.height = c.clientHeight*2, cols = holo ? ['#FF3D7F', '#FFD21E', '#2EE86A', '#2EE8F0', '#7B3DFF', '#FFFFFF'] : ['#FFD21E', '#FF3D7F', '#2EE86A', '#FFFFFF'];
  const P = Array.from({length: holo ? 160 : 110}, (_, i) => ({x: W/2, y: H*0.42, vx: (Math.random() - 0.5)*W*0.03, vy: -H*(0.012 + Math.random()*0.022), r: Math.random()*6, s: 6 + Math.random()*10, c: cols[i % cols.length]}));
  const t0 = performance.now(), step = t => { const k = (t - t0)/1000; x.clearRect(0, 0, W, H); if (k > 2.2) return; P.forEach(p => { p.vy += H*0.0009; p.x += p.vx; p.y += p.vy; p.r += 0.15; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.max(0, 1 - k/2.2); x.fillStyle = p.c; x.fillRect(-p.s/2, -p.s/4, p.s, p.s/2); x.restore(); }); requestAnimationFrame(step); };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(step); }
function blip(won){ try { const R = rigNew(); if (!R) return; const t = R.ctx.currentTime + 0.02;
  if (won) [72, 76, 79, 84].forEach((m, i) => { sTone(R, mtof(m), t + i*0.09, 0.3, 0.07, 'square'); sTone(R, mtof(m + 12), t + i*0.09, 0.3, 0.03, 'triangle'); });
  else { sTone(R, 220, t, 0.25, 0.08, 'sawtooth', 0, 110); sTone(R, 165, t + 0.12, 0.3, 0.06, 'sawtooth', 0, 80); }
  setTimeout(() => rigEnd(R), 1500); } catch(e){} }

// ---------------------------------------------------------------- começo
(async () => {
  if (API.mode === 'demo'){ $('#demoBar').hidden = false; $('#demoReset').onclick = () => { API._reset(); location.reload(); }; }
  // pausanozero.com.br/nome abre o perfil (o GitHub Pages entrega o 404.html, que é este mesmo site)
  if (window.PNZ_404){ const m = location.pathname.match(/^\/@?([a-z0-9_]{3,15})\/?$/i); history.replaceState(null, '', '/' + (m ? '#u/' + m[1].toLowerCase() : location.hash || '#hoje')); }
  await Promise.all([document.fonts.load('800 40px PNZ'), document.fonts.load('700 40px PNZ'),
    API.init().then(u => { ST.user = u; }, () => { ST.user = null; }), loadCatalog().catch(() => toast(PNZ_ERR.rede, 4000))]).catch(() => {});
  if (/access_token=|error_description=|message=/.test(location.hash)) history.replaceState(null, '', '/#hoje');
  await loadMe(); ST.feedTab = ST.user ? 'seg' : 'feed'; route(); window.__pnzReady = true;
  { const ah = PNZ_AUTH_HASH || '';   // voltou de um link de e-mail
    if (/error_description=/.test(ah)) toast('Esse link não vale mais (expirou ou já foi usado). Peça outro.', 6000);
    else if (/type=signup/.test(ah)) toast('E-mail confirmado! Sua conta está pronta.', 4500);
    else if (/type=email_change/.test(ah)) toast('E-mail novo confirmado.', 4500);
    else if (/message=/.test(ah)) toast('Falta só abrir o link que chegou no outro e-mail.', 6000); }
  const sp = $('#splash'); if (sp){ sp.classList.add('out'); setTimeout(() => sp.remove(), 450); }
  API.onAuth(async (u, ev) => { if (ev === 'PASSWORD_RECOVERY'){ openAuth('nova'); return; } const was = ST.user && ST.user.username; ST.user = u; if ((u && u.username) !== was){ CACHE = {}; await loadMe(); if ($('#game').hidden) render(ST.view); } });
  // quando chega a hora de uma carta nova (ou acaba uma relâmpago), a tela se atualiza sozinha
  let lastToday = todayCard() && todayCard().id;
  setInterval(async () => { const t = todayCard(); if ((t && t.id) !== lastToday){ lastToday = t && t.id; try { await loadCatalog(); } catch(e){} if ($('#game').hidden && ST.view === 'hoje') renderHoje(); } else if ($('#game').hidden && ST.view === 'hoje') renderHoje(); }, 30000);
  document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && $('#game').hidden){ try { await loadCatalog(); } catch(e){} await loadMe(); render(ST.view); } });
})();
