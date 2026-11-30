// as cartas: cada episódio é um loop com UM item e UMA categoria, e vale UMA carta colecionável (nome, número, frase)
// cat = categoria (1 Comum … 6 Mítica: dificuldade e raridade); tipo = normal | especial | evento; set = coleção; hold = quanto a luva segura antes de soltar
const PAU_SETS = {ban: {num: 1, nome: 'BANHEIRO', sigla: 'BAN', fator: 0.5}};   // cada coleção é um cenário; fator: a Coleção 1 (primeira edição) tem metade da tiragem padrão, é a mais rara
const PAU_EVENTS = {natal26: {nome: 'NATAL 2026', cor: '#E8323C', cor2: '#1F9E4A'}};
// tiragem: quantas cópias de cada carta existem na Primeira Edição (por categoria; especiais e eventos têm a sua)
const PAU_TIRAGEM = [500, 300, 150, 80, 30, 10], PAU_TIR_ESP = 50, PAU_TIR_EVT = 200;
const pauTiragem = ep => ep.tiragem || Math.round((ep.tipo === 'especial' ? PAU_TIR_ESP : ep.tipo === 'evento' ? PAU_TIR_EVT : PAU_TIRAGEM[ep.cat - 1])*((PAU_SETS[ep.set] || {}).fator || 1));
// quando o site estiver no ar, os vídeos mandam a pessoa buscar a carta lá (liga no estúdio)
let PAU_SITE = true; const PAU_URL = 'pausanozero.com.br';
const PAU_EPS = [
  // semana 1: aquecimento (Comum e Incomum)
  {num: 1,  cat: 1, obj: 'coco',      art: 'O',  nome: 'COCÔ',             hold: 0.90, conq: 'PRIMEIRO PLOFT',    frase: 'O primeiro de muitos.'},
  {num: 2,  cat: 1, obj: 'escova',    art: 'A',  nome: 'ESCOVA DE DENTES', hold: 0.85, trq: ['zigue'], conq: 'ESCOVOU ERRADO',    frase: 'Amanhã ela volta pro copo.'},
  {num: 3,  cat: 1, obj: 'dentadura', art: 'A',  nome: 'DENTADURA',        hold: 0.95, trq: ['finta'], conq: 'SORRISO AFOGADO',   frase: 'Ela ainda está sorrindo lá embaixo.'},
  {num: 4,  cat: 1, obj: 'sabonete',  art: 'O',  nome: 'SABONETE',         hold: 0.80, trq: ['quica'], conq: 'ESCORREGOU',        frase: 'Fugiu da mão no pior lugar.'},
  {num: 5,  cat: 2, obj: 'patinho',   art: 'O',  nome: 'PATINHO',          hold: 1.05, trq: ['zoom'], conq: 'QUÉÉ CRAVADO',      frase: 'Ele boia. Você crava.'},
  {num: 6,  cat: 2, obj: 'chinelo',   art: 'O',  nome: 'CHINELO',          hold: 0.95, trq: ['sosia'], conq: 'PERDEU O PAR',      frase: 'O outro pé está chorando.'},
  {num: 7,  cat: 2, obj: 'celular',   art: 'O',  nome: 'CELULAR',          hold: 0.85, trq: ['glitch'], conq: 'SEM SINAL',         frase: '21:57. Última mensagem: plof.'},
  // semana 2: esquenta (Incomum, Rara, Épica) + a especial
  {num: 8,  cat: 2, obj: 'papel',     art: 'O',  nome: 'PAPEL HIGIÊNICO',  hold: 1.10, trq: ['freio'], conq: 'ACABOU O PAPEL',    frase: 'E agora?'},
  {num: 9,  cat: 3, obj: 'peixe',     art: 'O',  nome: 'PEIXINHO',         hold: 0.95, trq: ['zigue', 'treme'], conq: 'VOLTOU PRO MAR',    frase: 'Achou o caminho de casa.'},
  {num: 10, cat: 3, obj: 'controle',  art: 'O',  nome: 'CONTROLE',         hold: 1.10, trq: ['volta'], conq: 'SEM CONTROLE',      frase: 'Mudou de canal pra sempre.'},
  {num: 11, cat: 3, obj: 'oculos',    art: 'OS', nome: 'ÓCULOS', plural: true, hold: 0.90, trq: ['zoom', 'apagao'], conq: 'NÃO VI NADA',   frase: 'Agora tudo ficou embaçado.'},
  {num: 12, cat: 3, obj: 'peruca',    art: 'A',  nome: 'PERUCA',           hold: 1.15, trq: ['finta', 'sumico'], conq: 'CARECA REVELADA',   frase: 'O segredo foi descarga abaixo.', relampago: true},
  {num: 13, cat: 4, obj: 'fone',      art: 'O',  nome: 'FONE DE OUVIDO',   hold: 1.00, trq: ['glitch', 'zigue'], conq: 'SEM SOM',           frase: 'Só se ouve: blub.'},
  {num: 14, cat: 5, obj: 'cocoOuro',  art: 'O',  nome: 'COCÔ DE OURO',     hold: 1.15, trq: ['sosia', 'freio', 'finta'], conq: 'OURO PURO',         frase: 'Raro, brilhante e ainda é cocô.', tipo: 'especial'},
  // semana 3: só os bons (Épica, Lendária, evento de Natal e a Mítica no fim)
  {num: 15, cat: 4, obj: 'pizza',     art: 'A',  nome: 'PIZZA',            hold: 1.20, trq: ['quica', 'apagao'], conq: 'PIZZA MOLHADA',     frase: 'Ninguém vai querer a última fatia.'},
  {num: 16, cat: 4, obj: 'chave',     art: 'A',  nome: 'CHAVE DO CARRO',   hold: 0.95, trq: ['sosia', 'treme'], conq: 'TRANCADO PRA FORA', frase: 'Hoje é de ônibus.'},
  {num: 17, cat: 4, obj: 'cueca',     art: 'A',  nome: 'CUECA',            hold: 1.25, trq: ['volta', 'zoom'], conq: 'CUECA DA SORTE',    frase: 'A sorte acabou ali.'},
  {num: 18, cat: 5, obj: 'cocoG',     art: 'O',  nome: 'COCÔ GIGANTE',     hold: 1.10, trq: ['freio', 'treme', 'apagao'], conq: 'ENTUPIU TUDO',      frase: 'Nem o encanador acreditou.'},
  {num: 19, cat: 3, obj: 'bola',      art: 'A',  nome: 'BOLA DE NATAL',    hold: 1.05, trq: ['apagao', 'zigue'], conq: 'NATAL MOLHADO',     frase: 'O enfeite que ninguém pendurou.', tipo: 'evento', evento: 'natal26'},
  {num: 20, cat: 5, obj: 'alianca',   art: 'A',  nome: 'ALIANÇA',          hold: 1.30, trq: ['zoom', 'sosia', 'sumico'], conq: 'ADEUS, ALIANÇA',    frase: 'Como explicar isso em casa?'},
  {num: 21, cat: 6, obj: 'olho',      art: 'O',  nome: 'OLHO DE VIDRO',    hold: 1.20, trq: ['finta', 'volta', 'glitch', 'sumico'], conq: 'DE OLHO EM VOCÊ',   frase: 'Ele viu você errar.'},
];
// o dia em que a Coleção 1 começa (uma carta nova por dia, às 12h, junto com o vídeo): mude aqui quando decidir o relançamento
const PAU_INICIO = '2026-12-01T12:00:00-03:00';
// código interno da carta = sigla da coleção + número (ban001, ban002...); cada coleção recomeça do 001
PAU_EPS.forEach(e => { e.set = e.set || 'ban'; e.id = PAU_SETS[e.set].sigla.toLowerCase() + String(e.num).padStart(3, '0'); e.tipo = e.tipo || 'normal'; e.lanc = new Date(Date.parse(PAU_INICIO) + (e.num - 1)*864e5).toISOString(); });
// a carta secreta de cada coleção: nunca sai em vídeo; é de quem completar a coleção inteira.
// Fica numerada depois da última (ex.: 022/021, como as secretas das coleções de verdade). O 000 é só da cópia do criador.
const PAU_SECRETAS = {ban: {id: '', num: 0, cat: 6, obj: 'cocoOuro', art: 'O', nome: 'TRONO DE OURO', hold: 1.0, conq: 'REI DO TRONO', tipo: 'secreta', set: 'ban', frase: 'Só quem completou a coleção tem essa.', lanc: PAU_INICIO}};
Object.values(PAU_SECRETAS).forEach(s => { s.num = PAU_EPS.filter(e => e.set === s.set).length + 1; s.id = PAU_SETS[s.set].sigla.toLowerCase() + String(s.num).padStart(3, '0'); });
// carta relâmpago: fica só 24 h no site depois que o vídeo sai
const PAU_RELAMPAGO_H = 24;
const PAU_OBJ = {coco: {o: 'o cocô', e: '💩'}, cocoG: {o: 'o cocô gigante', e: '💩'}, cocoOuro: {o: 'o cocô de ouro', e: '💩'}, dentadura: {o: 'a dentadura', e: '🦷'}, celular: {o: 'o celular', e: '📱'},
  patinho: {o: 'o patinho de borracha', e: '🐤'}, peixe: {o: 'o peixinho', e: '🐟'}, bola: {o: 'a bola de Natal', e: '🎄'}, escova: {o: 'a escova de dentes', e: '🪥'}, sabonete: {o: 'o sabonete', e: '🧼'},
  chinelo: {o: 'o chinelo', e: '🩴'}, papel: {o: 'o papel higiênico', e: '🧻'}, controle: {o: 'o controle', e: '📺'}, oculos: {o: 'os óculos', e: '👓'}, peruca: {o: 'a peruca', e: '💇'}, fone: {o: 'o fone de ouvido', e: '🎧'},
  pizza: {o: 'a pizza', e: '🍕'}, chave: {o: 'a chave do carro', e: '🔑'}, cueca: {o: 'a cueca', e: '🩲'}, alianca: {o: 'a aliança', e: '💍'}, olho: {o: 'o olho de vidro', e: '👁️'}};
const PAU_CNM = ['Comum', 'Incomum', 'Rara', 'Épica', 'Lendária', 'Mítica'];
const pauTitleCase = s => s.charAt(0) + s.slice(1).toLowerCase();
// os textos de cada rede (cada uma pausa de um jeito: no Instagram segura o dedo; no TikTok e no YouTube, toca)
function pauTexts(ep){ const T = pauTimes(ep), cn = PAU_CNM[ep.cat - 1], o = PAU_OBJ[ep.obj] || {o: ep.nome.toLowerCase(), e: '🃏'}, tf = pauDec(T.tf), ttl = 'Pause quando ' + o.o + (ep.plural ? ' caírem' : ' cair') + ' na privada';
  const carta = '"' + pauTitleCase(ep.conq) + '"', set = PAU_SETS[ep.set] || {num: 1, nome: ''}, tir = pauTiragem(ep), ed = set.num === 1 ? ' · 1ª edição' : '';
  const tag = (ep.relampago && PAU_SITE ? '⚡ Carta relâmpago: só ' + PAU_RELAMPAGO_H + ' h no site\n' : '') + (ep.tipo === 'especial' ? '✨ Carta especial\n' : ep.tipo === 'evento' ? '🎄 Carta de evento: ' + pauTitleCase(PAU_EVENTS[ep.evento].nome) + '\n' : '');
  const nx = PAU_EPS[PAU_EPS.indexOf(ep) + 1], prox = nx ? 'Nº ' + pauNum(nx.num) + ', categoria ' + PAU_CNM[nx.cat - 1] : 'em breve';
  if (!PAU_SITE) return {
    ig: {name: 'Instagram', tip: 'Poste como Reels, com o som original. Não corte nem acelere o vídeo: o 0 ms precisa ficar no quadro certo. Capa: o primeiro quadro.', fields: [
      ['Legenda', ttl + ' ' + o.e + '⏸️\n' + tag + 'Carta Nº ' + pauNum(ep.num) + ' · ' + cn + ' · ponteiro de ' + tf + ' s\n\nSegura o dedo na tela pra pausar no quadro exato. Cravou 0 ms? A carta ' + carta + ' é sua 🃏 Printa e guarda na sua coleção.\n\n#pausanozero #cartas #colecao #desafio #reflexo'],
      ['Comentário fixado', 'Quantas cartas você já tem? 👇\nPróxima carta: ' + prox]]},
    tt: {name: 'TikTok', tip: 'Não use o editor do app pra cortar ou acelerar. Fixe o comentário logo depois de postar.', fields: [
      ['Legenda', ttl + ' ' + o.e + '⏸️ ' + tag.replace('\n', ' · ') + 'Toca na tela pra pausar no quadro exato. Cravou 0 ms? Ganha a carta ' + carta + ' 🃏 Categoria ' + cn + ' #pausanozero #cartas #desafio #reflexo #fy'],
      ['Comentário fixado', 'Quantas cartas você já cravou? 👇 Manda o print da ' + carta]]},
    yt: {name: 'YouTube Shorts', tip: 'Em Público, marque "Não é conteúdo para crianças".', fields: [
      ['Título', ttl + ' ' + o.e + ' Duvido cravar 0 ms #shorts'],
      ['Descrição', tag + 'Carta colecionável Nº ' + pauNum(ep.num) + ' · categoria ' + cn + ' · ponteiro de ' + tf + ' s até o zero.\nToca na tela pra pausar no quadro exato em que ' + o.o + (ep.plural ? ' encostam' : ' encosta') + ' na água. Se acertar, aparece a carta ' + carta + '. Printa e guarda na sua coleção!\n\n#shorts #cartas #desafio'],
      ['Comentário fixado', 'Quantas cartas você já tem? 👇 Próxima: ' + prox]]} };
  const linha = cn + ' · Coleção ' + set.num + ' (' + pauTitleCase(set.nome) + ')' + ed, nn = 'Nº ' + pauNum(ep.num), trq = T.D.tricks.length ? '⚠️ ' + (T.D.tricks.length > 1 ? 'Truques: ' : 'Truque: ') + T.D.tricks.map(pauTitleCase).join(' + ') + '\n' : '';
  return {
    ig: {name: 'Instagram', tip: 'Poste como Reels (só na aba Reels), com o som original, e fixe o comentário. Não corte nem acelere o vídeo: a carta só aparece no quadro exato.', fields: [
      ['Legenda', '🃏 CARTA ' + nn + ' · ' + ep.conq + ' · só ' + tir + ' cópias\n' + ttl + ' ' + o.e + '⏸️\n' + tag + linha + '\n' + trq + '\n👉 Pegue a sua de verdade em ' + PAU_URL + ' (link na bio): crie sua conta e faça o desafio. 3 tentativas por dia.\nQuando as ' + tir + ' cópias acabarem, acabou.\n⏸️ Treina aqui no vídeo: tenta pausar no 0 ms.\n\n#pausanozero #cartas #colecao #desafio #reflexo'],
      ['Comentário fixado', '🃏 ' + tir + ' cópias da carta ' + nn + ' ' + carta + ' liberadas agora em ' + PAU_URL + ' (link na bio). Quando acabar, acabou 👇 Já pegou a sua?']]},
    tt: {name: 'TikTok', tip: 'Fixe o comentário logo depois de postar. Não use o editor do app pra cortar ou acelerar.', fields: [
      ['Legenda', '🃏 Carta ' + nn + ' ' + carta + ': só ' + tir + ' cópias! ' + ttl + ' ' + o.e + '⏸️ ' + tag.replace(/\n/g, ' · ') + 'Pegue a sua em ' + PAU_URL + ' (link no perfil): 3 tentativas por dia. Quando acabar, acabou 👀 #pausanozero #cartas #desafio #reflexo #fy'],
      ['Comentário fixado', '🃏 ' + tir + ' cópias da carta ' + nn + ' liberadas em ' + PAU_URL + ' (link no perfil). Já pegou a sua? 👇']]},
    yt: {name: 'YouTube Shorts', tip: 'Em Público, marque "Não é conteúdo para crianças". No YouTube o link vai na descrição.', fields: [
      ['Título', 'Carta ' + nn + ': só ' + tir + ' cópias 🃏 ' + ttl + ' ' + o.e + ' #shorts'],
      ['Descrição', '🃏 Carta ' + nn + ' · ' + pauTitleCase(ep.conq) + ' · só ' + tir + ' cópias\n' + tag + linha + '\n' + trq + '\nPegue a sua de verdade em https://' + PAU_URL + ' : crie sua conta e faça o desafio (3 tentativas por dia). Quando acabar, acabou.\nTreina aqui: toca na tela pra pausar no quadro exato em que ' + o.o + (ep.plural ? ' encostam' : ' encosta') + ' na água.\n\n#shorts #cartas #desafio'],
      ['Comentário fixado', '🃏 ' + tir + ' cópias da carta ' + nn + ' em ' + PAU_URL + '. Quando acabar, acabou. Já pegou a sua? 👇']]}
  }; }
const pauColecaoNova = () => Object.values(PAU_SETS).sort((a, b) => b.num - a.num)[0];
const PAU_KIT = {name: 'Pausa no Zero ⏸️ Cartas raras', bio: '🃏 Cartas colecionáveis REAIS · tiragem limitada\n⏸️ Pause na hora H e a carta é sua\n✨ Quase no zero? Vira HOLO\n👇 Jogue grátis e monte seu álbum'};
