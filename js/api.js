// ======================= PAUSA NO ZERO · camada de dados =======================
// A tela só conversa com o objeto API. Ele tem duas versões com as mesmas funções:
//   · "live": o servidor de verdade (Supabase), quando o config.js tem a URL e a chave pública
//   · "demo": tudo no navegador, com jogadores de exemplo, pra testar sem servidor
// O app de celular, no futuro, usa o mesmo servidor e as mesmas funções (start_attempt, finish_attempt...).
const PNZ_CFG = window.PNZ_CONFIG || {};
// o link dos e-mails (confirmar conta, trocar e-mail, senha nova) volta pro site com #access_token=...: guarda antes do Supabase limpar, pra avisar a pessoa
const PNZ_AUTH_HASH = location.hash;
const pnzLevel = xp => Math.floor((1 + Math.sqrt(1 + 8*Math.max(0, xp)/100))/2);
const pnzLevelXp = L => 100*L*(L - 1)/2;   // XP em que o nível L começa
// nomes que viram caminhos do site (pausanozero.com.br/<nome>): ninguém pode usar (igual ao pnz_reserved do banco)
const PNZ_RESERVADOS = ['cards', 'carrossel', 'fonts', 'supabase', 'midia', 'capas', 'index', 'admin', 'pausanozero', 'suporte', 'api', 'www', 'manifest', 'icon', 'perfil', 'album', 'albuns', 'hoje', 'comunidade', 'criar', 'entrar', 'login'];
const PNZ_ERR = {login: 'Entre na sua conta pra jogar.', indisponivel: 'Essa carta ainda não saiu.', encerrada: 'O tempo dessa carta acabou.', esgotada: 'Todas as cópias dessa carta já foram pegas.',
  sem_tentativas: 'Suas tentativas de hoje acabaram. Amanhã tem mais 3.', tentativa: 'Essa tentativa não vale mais.', rede: 'Sem conexão com o servidor. Tente de novo.',
  bio: 'A descrição pode ter até 160 letras.', destaques: 'Escolha até 3 cartas que você tem.', boneco: 'Não deu pra salvar o boneco.', perfil: 'Esse perfil não está disponível.', privacidade: 'Escolha uma opção.',
  usuario: 'Use de 3 a 15 letras minúsculas, números ou _.', usado: 'Esse nome não está disponível.', reservado: 'Esse nome não está disponível.'};

function pnzLiveAPI(){
  // toda chamada ao servidor tem limite de tempo: internet ruim vira "sem conexão" em vez de deixar a tela esperando pra sempre
  const tfetch = (url, o = {}) => { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
    if (o.signal){ if (o.signal.aborted) ac.abort(); else o.signal.addEventListener('abort', () => ac.abort(), {once: true}); }
    return fetch(url, Object.assign({}, o, {signal: ac.signal})).finally(() => clearTimeout(tm)); };
  const sb = window.supabase.createClient(PNZ_CFG.supabaseUrl, PNZ_CFG.supabaseKey, {auth: {persistSession: true, autoRefreshToken: true}, global: {fetch: tfetch}});
  let me = null;   // {id, username}
  // compatibilidade: as cartas da Coleção 1 eram 'ep001' (e a secreta 'ban000') no banco; agora são 'ban001'... e a secreta 'ban022'. O site funciona com os dois enquanto o banco não for atualizado.
  let legacy = false;
  const IN = v => typeof v === 'string' ? (v === 'ban000' ? 'ban022' : v.replace(/^ep(\d{3})$/, 'ban$1')) : Array.isArray(v) ? v.map(IN) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, IN(x)])) : v;
  const OUT = id => !legacy || typeof id !== 'string' ? id : id === 'ban022' ? 'ban000' : /^ban\d{3}$/.test(id) ? 'ep' + id.slice(3) : id;
  const rpc = async (fn, args) => { const {data, error} = await sb.rpc(fn, args || {}); if (error) throw error; return IN(data); };
  const loadMe = async session => { if (!session){ me = null; return null; }
    const {data} = await sb.from('profiles').select('id, username').eq('id', session.user.id).maybeSingle(); me = data || null; return me; };
  const authErr = e => { const m = (e && e.message || '').toLowerCase();
    if (m.includes('not confirmed')) return 'Confirme seu e-mail primeiro: abra o link que mandamos pra você.';
    if (m.includes('invalid login')) return 'E-mail ou senha errados.'; if (m.includes('already registered') || m.includes('already been registered')) return 'Esse e-mail já tem conta. Tente entrar.';
    if (m.includes('password')) return 'A senha precisa ter pelo menos 6 caracteres.'; if (m.includes('email') && m.includes('invalid')) return 'Esse e-mail não parece certo.';
    if (m.includes('database error')) return 'Esse nome de usuário não está disponível.'; if (m.includes('rate')) return 'Muitas tentativas. Espere um pouco.'; if (m.includes('fetch')) return PNZ_ERR.rede; return 'Não deu certo: ' + (e && e.message || 'erro'); };
  return {
    mode: 'live',
    async init(){ const {data} = await sb.auth.getSession(); return loadMe(data.session); },
    onAuth(cb){ sb.auth.onAuthStateChange((ev, session) => { if (ev === 'INITIAL_SESSION' || ev === 'TOKEN_REFRESHED') return; setTimeout(async () => cb(await loadMe(session), ev), 0); }); },
    user: () => me,
    async usernameFree(name){ try { return await rpc('username_free', {p_name: name}); } catch(e){ return null; } },
    async signUp(username, email, password){ const {data, error} = await sb.auth.signUp({email, password, options: {data: {username: username.toLowerCase()}, emailRedirectTo: location.origin + location.pathname}});
      if (error) return {erro: authErr(error)}; if (!data.session) return {ok: true, confirm: true}; await loadMe(data.session); return {ok: true}; },
    async signIn(login, password){ let email = login.trim();
      if (!email.includes('@')){ let r; try { r = await rpc('login_email', {p_login: email.replace(/^@+/, ''), p_password: password}); } catch(e){ return {erro: PNZ_ERR.rede}; }
        if (!r || r.erro) return {erro: r && r.erro === 'espera' ? 'Muitas tentativas erradas. Espere 15 minutos.' : 'Nome de usuário ou senha errados.'}; email = r.email; }
      const {data, error} = await sb.auth.signInWithPassword({email, password}); if (error) return {erro: authErr(error)}; await loadMe(data.session); return {ok: true}; },
    async signOut(){ await sb.auth.signOut(); me = null; },
    async resetPassword(email){ const {error} = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + location.pathname}); return error ? {erro: authErr(error)} : {ok: true}; },
    async newPassword(password){ const {error} = await sb.auth.updateUser({password}); return error ? {erro: authErr(error)} : {ok: true}; },
    // a conta: e-mail (só o dono vê) e quando dá pra trocar o nome de novo
    async account(){ let a = null; try { a = await rpc('my_account'); } catch(e){} const {data} = await sb.auth.getUser(); const u = data && data.user;
      return u ? {email: u.email || '', newEmail: u.new_email || null, libera: a && a.libera || null} : null; },
    async rename(name){ try { const r = await rpc('rename_username', {p_new: name}); if (r && r.ok && me) me.username = r.username; return r; } catch(e){ return {erro: 'rede'}; } },
    async changeEmail(email){ const {data, error} = await sb.auth.updateUser({email}, {emailRedirectTo: location.origin + '/'}); if (error) return {erro: authErr(error)};
      return {ok: true, done: !!(data && data.user && (data.user.email || '').toLowerCase() === email.toLowerCase())}; },
    async catalog(){ const [{data: cards, error}, firsts] = await Promise.all([sb.from('cards').select('id, issued, tiragem, release_at, ends_at'), rpc('discoverers').catch(() => [])]);
      if (error) throw error; legacy = (cards || []).some(c => /^ep\d{3}$/.test(c.id) || c.id === 'ban000'); const f = {}; (firsts || []).forEach(r => f[r.card_id] = r.username); return {cards: IN(cards), firsts: f}; },
    async day(){ return me ? rpc('my_day') : null; },
    async player(name){ return rpc('player', {p_name: name}); },
    async start(card){ try { return await rpc('start_attempt', {p_card: OUT(card)}); } catch(e){ return {erro: 'rede'}; } },
    // o treino (não vale carta) conta pra sequência; banco antigo sem essa função: só não conta
    async practice(){ try { return await rpc('practice_done'); } catch(e){ return {erro: 'rede'}; } },
    async finish(id, ms){ for (let k = 0; k < 3; k++){ try { return await rpc('finish_attempt', {p_id: id, p_ms: ms}); } catch(e){ await new Promise(r => setTimeout(r, 700*(k + 1))); } } return {erro: 'rede'}; },
    async saveProfile(bio, avatar, featured){ try { return await rpc('update_profile', {p_bio: bio, p_avatar: avatar, p_featured: (featured || []).map(OUT)}); } catch(e){ return {erro: 'rede'}; } },
    async feed(scope){ try { return await rpc('feed', {p_limit: 40, p_scope: scope === 'seguindo' ? 'seguindo' : 'todos'}); }
      catch(e){ if (scope === 'seguindo') return []; return rpc('feed', {p_limit: 30}); } },   // banco ainda sem o social: usa o feed antigo
    async ranking(){ return rpc('ranking', {p_limit: 50}); },
    async search(q){ return rpc('search_players', {p_q: q}); },
    // social: seguir (amigos = um segue o outro), listas, curtir uma carta do feed, privacidade do perfil
    async follow(name, on){ try { return await rpc('follow', {p_name: name, p_on: !!on}); } catch(e){ return {erro: 'rede'}; } },
    async followList(name, kind){ return rpc('follow_list', {p_name: name, p_kind: kind}); },
    async like(copyId){ try { return await rpc('toggle_like', {p_copy: copyId}); } catch(e){ return {erro: 'rede'}; } },
    async setPrivacy(v){ try { return await rpc('set_privacy', {p_privacy: v}); } catch(e){ return {erro: 'rede'}; } }
  };
}

// ---------------------------------------------------------------- versão de demonstração (sem servidor): imita as regras do servidor no navegador
function pnzDemoAPI(){
  const KEY = 'pnz-demo-v2', WIN = [60, 50, 40, 30, 22, 15];
  const now = () => Date.now(), dayOf = t => new Date(t - 3*3600e3).toISOString().slice(0, 10);   // dia de Brasília
  const rel = e => Date.parse(e.lanc), fim = e => e.relampago ? rel(e) + PAU_RELAMPAGO_H*3600e3 : e.evento === 'natal26' ? Date.parse('2026-12-26T00:00:00-03:00') : null;
  const ALL = PAU_EPS.concat([PAU_SECRETAS.ban]);
  let D = (() => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 2) return d; } catch(e){} return null; })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch(e){} };
  const BOTS = [['bia_cards', {c: 1, o: 1, b: 0, h: 2, f: 3}, 'colecionando desde o dia 1 🃏'], ['kauan', {c: 3, o: 0, b: 1, h: 1, f: 0}, 'só pego holo'], ['mari.zero'.replace('.', '_'), {c: 6, o: 2, b: 0, h: 4, f: 5}, ''],
    ['joaopedro', {c: 4, o: 3, b: 2, h: 0, f: 2}, 'top 1 em breve'], ['luiza_ms', {c: 2, o: 1, b: 3, h: 3, f: 1}, '0 ms ou nada'], ['ryan_77', {c: 5, o: 4, b: 1, h: 5, f: 4}, ''], ['duda', {c: 7, o: 0, b: 0, h: 6, f: 6}, 'troco? nao kkk'], ['thiago_p', {c: 0, o: 2, b: 4, h: 0, f: 7}, '']];
  function fresh(){ const d = {v: 2, users: {}, session: null, profiles: {}, copies: [], attempts: [], issued: {}};
    // jogadores de exemplo: pegaram cartas que já saíram, em horários espalhados
    BOTS.forEach(([u, av, bio], i) => { d.profiles[u] = {username: u, bio, avatar: av, featured: [], xp: 0, streak: 1 + i % 4, last_day: dayOf(now()), bonus_day: null, created_at: now() - (9 - i)*864e5}; });
    PAU_EPS.filter(e => rel(e) <= now()).forEach((e, k) => BOTS.forEach(([u], i) => { if (pauRr(k + 1, i + 3) < 0.65 - e.cat*0.08){ const n = (d.issued[e.id] || 0) + 1; d.issued[e.id] = n; const ms = Math.round((pauRr(i, k) - 0.5)*2*WIN[e.cat - 1]);
      d.copies.push({card_id: e.id, owner: u, copy_no: n, holo: Math.abs(ms) <= 5, best_ms: Math.abs(ms), created_at: rel(e) + (n*37 + i*11)*60e3}); d.profiles[u].xp += 45 + 20*e.cat + (n === 1 ? 150 : 0); } }));
    BOTS.forEach(([u]) => { const own = d.copies.filter(c => c.owner === u).map(c => c.card_id); d.profiles[u].featured = own.slice(-2); });
    [['bia_cards', 12, 12, 1, 'fogo7', 34], ['kauan', 5, 9, 0, 'holo1', 18], ['mari_zero', 21, 21, 2, 'fogo14', 61], ['joaopedro', 3, 6, 0, 'pioneiro', 12], ['luiza_ms', 8, 8, 1, 'fogo7', 25], ['ryan_77', 2, 4, 0, '', 9], ['duda', 30, 30, 2, 'fogo30', 80], ['thiago_p', 1, 3, 0, '', 4]]
      .forEach(([u, st, best, sh, t, tr]) => { const q = d.profiles[u]; if (!q) return; q.streak = st; q.best_streak = best; q.shields = sh; q.last_day = dayOf(now() - (st % 3 === 0 ? 864e5 : 0)); q.tries0 = tr; if (t) q.avatar = Object.assign({}, q.avatar, {t}); });
    d.follows = [['bia_cards', 'kauan'], ['kauan', 'bia_cards'], ['joaopedro', 'bia_cards'], ['duda', 'luiza_ms']]; d.likes = {}; d.profiles.duda.privacy = 'amigos';
    return d; }
  if (!D) { D = fresh(); save(); }
  const me = () => D.session && D.profiles[D.session] ? D.profiles[D.session] : null;
  // a sequência (igual ao servidor): conta no primeiro jogo do dia (tentativa ou treino); escudo a cada 7 dias (até 2) cobre dia que faltou
  const dnum = d => Math.round(Date.parse(d + 'T12:00:00Z')/864e5);
  const streakNow = p => { if (!p.last_day) return 0; const gap = dnum(dayOf(now())) - dnum(p.last_day); return gap <= 1 + (p.shields || 0) ? p.streak || 0 : 0; };
  const touch = p => { const d = dayOf(now()); if (p.last_day === d) return {streak: p.streak, shields: p.shields || 0, best: p.best_streak || p.streak, first: false, bonus: false, shield_used: 0, shield_got: false};
    const miss = p.last_day ? dnum(d) - dnum(p.last_day) - 1 : null; let used = 0, got = false; p.shields = p.shields || 0;
    if (miss === null) p.streak = 1; else if (miss <= 0) p.streak += 1; else if (miss <= p.shields){ p.shields -= miss; used = miss; p.streak += 1; p.shields_used = (p.shields_used || 0) + 1; } else p.streak = 1;
    if (p.streak % 7 === 0 && p.shields < 2){ p.shields++; got = true; } const bonus = p.streak % 5 === 0; if (bonus) p.bonus_day = d;
    p.last_day = d; p.best_streak = Math.max(p.best_streak || 0, p.streak); p.xp += 10;
    return {streak: p.streak, shields: p.shields, best: p.best_streak, first: true, bonus, shield_used: used, shield_got: got}; };
  const dayInfo = p => { const d = dayOf(now()), used = D.attempts.filter(a => a.user === p.username && a.day === d).length, lim = 3 + (p.bonus_day === d ? 1 : 0);
    return {left: Math.max(0, lim - used), limit: lim, used, streak: streakNow(p), played: p.last_day === d, shields: p.shields || 0, best: Math.max(p.best_streak || 0, p.streak || 0), today: d}; };
  const fol = (a, b) => (D.follows || []).some(f => f[0] === a && f[1] === b);
  // os números dos emblemas (igual ao pnz_emb_stats do servidor)
  const estOf = p => { const u = p.username, cs = D.copies.filter(c => c.owner === u && c.copy_no > 0).map(c => [c, ALL.find(e => e.id === c.card_id)]).filter(x => x[1]), n = cs.filter(([, e]) => e.tipo !== 'secreta');
    const at = D.attempts.filter(a => a.user === u && a.done), byDay = {}; at.forEach(a => { (byDay[a.day] = byDay[a.day] || []).push(a); });
    const firsts = {}; at.slice().sort((a, b) => a.at - b.at).forEach(a => { if (!(a.card in firsts)) firsts[a.card] = !!a.won; }); const F = D.follows || [];
    return {cards: n.length, col1: n.filter(([, e]) => e.set === 'ban').length, secret: cs.filter(([, e]) => e.tipo === 'secreta').length, holo: n.filter(([c]) => c.holo).length, zero: n.filter(([c]) => c.best_ms === 0).length,
      disc: n.filter(([c]) => c.copy_no === 1).length, maxcat: n.reduce((m, [, e]) => Math.max(m, e.cat), 0), cats: new Set(n.map(([, e]) => e.cat)).size, epic: n.filter(([, e]) => e.cat >= 4).length, myth: n.filter(([, e]) => e.cat >= 6).length, col1holo: n.filter(([c, e]) => c.holo && e.set === 'ban').length,
      zap: n.filter(([, e]) => e.relampago).length, xmas: n.filter(([, e]) => e.tipo === 'evento').length, last: n.filter(([c, e]) => c.copy_no === pauTiragem(e)).length, c007: n.filter(([c]) => c.copy_no === 7).length,
      hora: n.filter(([c, e]) => c.created_at < rel(e) + 5*60e3).length, tries: at.length + (p.tries0 || 0), surg: at.filter(a => a.ms != null && Math.abs(a.ms) <= 1).length,
      night: at.filter(a => new Date(a.at - 3*3600e3).getUTCHours() < 5).length, perfect: Object.values(byDay).filter(l => l.length >= 3 && l.every(a => a.won)).length, firsttry: Object.values(firsts).filter(Boolean).length,
      best: Math.max(p.best_streak || 0, p.streak || 0), level: pnzLevel(p.xp), practices: p.practices || 0, shields_used: p.shields_used || 0,
      following: F.filter(f => f[0] === u).length, followers: F.filter(f => f[1] === u).length, friends: F.filter(f => f[0] === u && F.some(g => g[0] === f[1] && g[1] === u)).length,
      likes_in: D.copies.reduce((k, c, i) => k + (c.owner === u ? ((D.likes || {})[i] || []).length : 0), 0), likes_out: Object.values(D.likes || {}).filter(L => L.includes(u)).length,
      day0: p.created_at < Date.parse('2026-12-01T12:00:00-03:00') ? 1 : 0, pioneer: p.created_at < Date.parse('2026-12-22T00:00:00-03:00') ? 1 : 0, cri: p.badge === 'criador' ? 1 : 0}; };
  const canSee = (v, p) => !!p && (v === p.username || (p.privacy || 'publico') === 'publico' || (p.privacy === 'amigos' && !!v && fol(v, p.username) && fol(p.username, v)));
  const playerOf = p => { if (!p) return null; const v = me() && me().username, vis = canSee(v, p);
    return {username: p.username, bio: p.bio, avatar: p.avatar, badge: p.badge || null, privacy: p.privacy || 'publico', locked: !vis, followers: (D.follows || []).filter(f => f[1] === p.username).length,
    following: (D.follows || []).filter(f => f[0] === p.username).length, i_follow: !!v && fol(v, p.username), follows_me: !!v && fol(p.username, v),
    featured: vis ? p.featured : [], xp: vis ? p.xp : 0, level: pnzLevel(p.xp), streak: streakNow(p), played_today: p.last_day === dayOf(now()), best_streak: Math.max(p.best_streak || 0, streakNow(p)),
    est: vis ? estOf(p) : null, shields: v === p.username ? p.shields || 0 : null, tries: vis ? D.attempts.filter(a => a.user === p.username && a.done).length + (p.tries0 || 0) : 0,
    likes_in: vis ? D.copies.reduce((n, c, i) => n + (c.owner === p.username ? ((D.likes || {})[i] || []).length : 0), 0) : 0, since: new Date(p.created_at).toISOString(),
    copies: !vis ? [] : D.copies.filter(c => c.owner === p.username).sort((a, b) => a.card_id < b.card_id ? -1 : 1).map(c => ({card_id: c.card_id, copy_no: c.copy_no, holo: c.holo, best_ms: c.best_ms, at: new Date(c.created_at).toISOString()}))}; };
  const wait = (x, t=120) => new Promise(r => setTimeout(() => r(x), t));
  let cbs = [];
  return {
    mode: 'demo',
    async init(){ return me(); },
    onAuth(cb){ cbs.push(cb); },
    user: () => me(),
    async usernameFree(name){ const n = name.toLowerCase(); return /^[a-z0-9_]{3,15}$/.test(n) && !PNZ_RESERVADOS.includes(n) && !D.profiles[n]; },
    async signUp(username, email, password){ const u = username.toLowerCase(), em = email.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,15}$/.test(u) || D.profiles[u]) return wait({erro: 'Esse nome de usuário não está disponível.'}); if (D.users[em]) return wait({erro: 'Esse e-mail já tem conta. Tente entrar.'});
      if ((password || '').length < 6) return wait({erro: 'A senha precisa ter pelo menos 6 caracteres.'});
      D.users[em] = {password, username: u}; D.profiles[u] = {username: u, bio: '', avatar: {}, featured: [], xp: 0, streak: 0, last_day: null, bonus_day: null, created_at: now()}; D.session = u; save(); cbs.forEach(f => f(me())); return wait({ok: true}); },
    async signIn(login, password){ const l = login.trim().toLowerCase().replace(/^@+/, ''), x = l.includes('@') ? D.users[l] : Object.values(D.users).find(u => u.username === l);
      if (!x || x.password !== password) return wait({erro: l.includes('@') ? 'E-mail ou senha errados.' : 'Nome de usuário ou senha errados.'}); D.session = x.username; save(); cbs.forEach(f => f(me())); return wait({ok: true}); },
    async signOut(){ D.session = null; save(); cbs.forEach(f => f(null)); },
    async resetPassword(){ return wait({erro: 'No modo demonstração não tem e-mail.'}); },
    async newPassword(){ return wait({erro: 'No modo demonstração não tem e-mail.'}); },
    async account(){ const p = me(); if (!p) return null; const em = Object.keys(D.users).find(k => D.users[k].username === p.username) || '';
      return wait({email: em, newEmail: null, libera: p.username_changed_at && now() - p.username_changed_at < 30*864e5 ? new Date(p.username_changed_at + 30*864e5).toISOString() : null}, 40); },
    async rename(name){ const p = me(); if (!p) return wait({erro: 'login'}); const n = (name || '').trim().toLowerCase().replace(/^@+/, ''), o = p.username;
      if (!/^[a-z0-9_]{3,15}$/.test(n)) return wait({erro: 'usuario'}); if (n === o) return wait({ok: true, username: n});
      if (PNZ_RESERVADOS.includes(n)) return wait({erro: 'reservado'});
      if (p.username_changed_at && now() - p.username_changed_at < 30*864e5) return wait({erro: 'cedo', libera: new Date(p.username_changed_at + 30*864e5).toISOString()});
      if (D.profiles[n]) return wait({erro: 'usado'});
      delete D.profiles[o]; p.username = n; p.username_changed_at = now(); D.profiles[n] = p;
      D.copies.forEach(c => { if (c.owner === o) c.owner = n; }); D.attempts.forEach(a => { if (a.user === o) a.user = n; });
      (D.follows || []).forEach(f => { if (f[0] === o) f[0] = n; if (f[1] === o) f[1] = n; }); Object.values(D.likes || {}).forEach(L => { const k = L.indexOf(o); if (k >= 0) L[k] = n; });
      Object.values(D.users).forEach(u => { if (u.username === o) u.username = n; }); D.session = n; save(); return wait({ok: true, username: n, antigo: o}); },
    async changeEmail(){ return wait({erro: 'No modo demonstração não tem e-mail.'}); },
    async catalog(){ const f = {}; D.copies.filter(c => c.copy_no === 1).forEach(c => f[c.card_id] = c.owner);
      return wait({cards: ALL.map(e => ({id: e.id, issued: D.issued[e.id] || 0, tiragem: e.tipo === 'secreta' ? 5 : pauTiragem(e), release_at: e.tipo === 'secreta' ? null : e.lanc, ends_at: e.tipo === 'secreta' ? null : (fim(e) ? new Date(fim(e)).toISOString() : null)})), firsts: f}, 60); },
    async day(){ const p = me(); return p ? wait(dayInfo(p), 40) : null; },
    async player(name){ return wait(playerOf(D.profiles[(name || '').toLowerCase()]) || null); },
    async start(card){ const p = me(); if (!p) return wait({erro: 'login'}); const e = ALL.find(x => x.id === card);
      if (!e || e.tipo === 'secreta' || rel(e) > now()) return wait({erro: 'indisponivel'}); if (fim(e) && now() > fim(e)) return wait({erro: 'encerrada'});
      const own = D.copies.find(c => c.owner === p.username && c.card_id === card); if (!own && (D.issued[card] || 0) >= pauTiragem(e)) return wait({erro: 'esgotada'});
      const d = dayOf(now()), t = touch(p);
      const di = dayInfo(p); if (di.left <= 0){ save(); return wait({erro: 'sem_tentativas', left: 0}); }
      const id = 'a' + now() + Math.random().toString(36).slice(2, 6); D.attempts.push({id, user: p.username, card, day: d, at: now()}); save();
      return wait({id, left: di.left - 1, streak: p.streak, bonus: t.bonus, shields: p.shields, shield_used: t.shield_used, shield_got: t.shield_got, first: t.first}); },
    async practice(){ const p = me(); if (!p) return wait({erro: 'login'}); const t = touch(p); p.practices = (p.practices || 0) + 1; save(); return wait(t, 80); },
    async finish(id, ms){ const p = me(), a = D.attempts.find(x => x.id === id && p && x.user === p.username); if (!a || a.done) return wait({erro: 'tentativa'}); a.done = true;
      const e = ALL.find(x => x.id === a.card), abs = Math.abs(ms); let won = abs <= WIN[e.cat - 1], xpg = 5, isnew = false, sold = false, firstHolo = false, secret = null;
      let cp = D.copies.find(c => c.owner === p.username && c.card_id === e.id);
      if (won){ if (cp){ const was = cp.holo; cp.best_ms = Math.min(cp.best_ms, abs); cp.holo = cp.holo || abs <= 5; if (cp.holo && !was){ xpg += 60; firstHolo = true; } }
        else if ((D.issued[e.id] || 0) < pauTiragem(e)){ const n = (D.issued[e.id] || 0) + 1; D.issued[e.id] = n; cp = {card_id: e.id, owner: p.username, copy_no: n, holo: abs <= 5, best_ms: abs, created_at: now()}; D.copies.push(cp);
          isnew = true; firstHolo = cp.holo; xpg += 40 + 20*e.cat + (cp.holo ? 60 : 0) + (n === 1 ? 150 : 0);
          const s = PAU_SECRETAS.ban, mine = new Set(D.copies.filter(c => c.owner === p.username).map(c => c.card_id));
          if (PAU_EPS.every(x => mine.has(x.id)) && !mine.has(s.id) && (D.issued[s.id] || 0) < 5){ const m = (D.issued[s.id] || 0) + 1; D.issued[s.id] = m; D.copies.push({card_id: s.id, owner: p.username, copy_no: m, holo: true, best_ms: 0, created_at: now()}); secret = s.id; xpg += 500; } }
        else { won = false; sold = true; } }
      p.xp += xpg; a.ms = ms; a.won = won; save();
      return wait({won, ms, new: isnew, sold_out: sold, holo: !!(cp && cp.holo), first_holo: firstHolo, copy_no: cp ? cp.copy_no : null, best_ms: cp ? cp.best_ms : null, tiragem: e.tipo === 'secreta' ? 5 : pauTiragem(e), xp_gain: xpg, xp: p.xp, level: pnzLevel(p.xp), secret}, 250); },
    async saveProfile(bio, avatar, featured){ const p = me(); if (!p) return wait({erro: 'login'}); if ((bio || '').length > 160) return wait({erro: 'bio'});
      const mine = new Set(D.copies.filter(c => c.owner === p.username).map(c => c.card_id)); if ((featured || []).length > 3 || (featured || []).some(f => !mine.has(f))) return wait({erro: 'destaques'});
      p.bio = bio || ''; p.avatar = avatar || {}; p.featured = featured || []; save(); return wait({ok: true}); },
    async feed(scope){ const v = me() && me().username; D.likes = D.likes || {};
      return wait(D.copies.map((c, i) => Object.assign({i}, c)).filter(c => { const p = D.profiles[c.owner]; return c.copy_no > 0 && (scope === 'seguindo' ? !!v && (c.owner === v || fol(v, c.owner)) && canSee(v, p) : (p.privacy || 'publico') === 'publico'); })
        .sort((a, b) => b.created_at - a.created_at).slice(0, 40).map(c => { const L = D.likes[c.i] || []; return {copy_id: c.i, username: c.owner, avatar: D.profiles[c.owner].avatar, badge: D.profiles[c.owner].badge || null, card_id: c.card_id, copy_no: c.copy_no, holo: c.holo, best_ms: c.best_ms,
          created_at: new Date(c.created_at).toISOString(), likes: L.length, liked: !!v && L.includes(v), streak: streakNow(D.profiles[c.owner])}; })); },
    async follow(name, on){ const p = me(), t = D.profiles[(name || '').toLowerCase()]; if (!p) return wait({erro: 'login'}); if (!t || t.username === p.username) return wait({erro: 'perfil'});
      D.follows = (D.follows || []).filter(f => !(f[0] === p.username && f[1] === t.username)); if (on) D.follows.push([p.username, t.username]); save();
      return wait({ok: true, i_follow: !!on, follows_me: fol(t.username, p.username), followers: D.follows.filter(f => f[1] === t.username).length}); },
    async followList(name, kind){ const o = D.profiles[(name || '').toLowerCase()]; if (!o || !canSee(me() && me().username, o)) return wait([]);
      return wait((D.follows || []).filter(f => kind === 'seguindo' ? f[0] === o.username : f[1] === o.username).map(f => D.profiles[kind === 'seguindo' ? f[1] : f[0]]).filter(Boolean)
        .map(q => ({username: q.username, avatar: q.avatar, badge: q.badge || null, level: pnzLevel(q.xp), streak: streakNow(q)}))); },
    async like(copyId){ const p = me(); if (!p) return wait({erro: 'login'}); D.likes = D.likes || {}; const L = D.likes[copyId] = D.likes[copyId] || [], k = L.indexOf(p.username);
      if (k >= 0) L.splice(k, 1); else L.push(p.username); save(); return wait({liked: k < 0, likes: L.length}); },
    async setPrivacy(v){ const p = me(); if (!p) return wait({erro: 'login'}); if (!['publico', 'amigos', 'privado'].includes(v)) return wait({erro: 'privacidade'}); p.privacy = v; save(); return wait({ok: true, privacy: v}); },
    async ranking(){ return wait(Object.values(D.profiles).filter(p => !p.badge && (p.privacy || 'publico') === 'publico').map(p => { const cs = D.copies.filter(c => c.owner === p.username); return {username: p.username, avatar: p.avatar, xp: p.xp, level: pnzLevel(p.xp), cards: cs.length, holos: cs.filter(c => c.holo).length, streak: streakNow(p)}; })
      .sort((a, b) => b.xp - a.xp || b.cards - a.cards).slice(0, 50)); },
    async search(q){ const s = (q || '').toLowerCase(); return wait(Object.values(D.profiles).filter(p => p.username.startsWith(s)).sort((a, b) => b.xp - a.xp).slice(0, 20).map(p => ({username: p.username, avatar: p.avatar, xp: p.xp, level: pnzLevel(p.xp), badge: p.badge || null, streak: streakNow(p)}))); },
    _reset(){ D = fresh(); save(); }
  };
}
const API = PNZ_CFG.supabaseUrl && PNZ_CFG.supabaseKey && window.supabase ? pnzLiveAPI() : pnzDemoAPI();
