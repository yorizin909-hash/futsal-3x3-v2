// Narracao ao vivo. Duas cabecas trabalham juntas:
//  1) a IA (Claude) olha a imagem do jogo e escreve comentarios e, com antecedencia, os gritos do que pode acontecer;
//  2) o narrador instantaneo monta na hora a frase do lance a partir do que esta acontecendo, sem espera.
import { pedido, conferir } from './roteiro.js';

const um = l => l[Math.random()*l.length | 0], EXT = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'], num = n => n === 0 ? 'zero' : EXT[n] || String(n);

export function criarNarrador({ state, players, bs, cenas, HX, HZ, tela, dribles }){
  let modo = 'ligada'; try { modo = localStorage.getItem('narracao') || 'ligada'; } catch {}
  let voz = null, ia = null, falando = false, prioAtual = 0, ultimaFala = 0, folga = 2.2, t = 0, jogo = null, bloqueio = 0, fila = null, querFoto = null, pedindo = false, vozLocal = null, semVoz = false;
  const falas = [], eventos = [], recentes = [];
  const nome = p => p.name === 'Você' ? 'o camisa dez' : p.name.replace(/[^\p{L}\p{N} .'-]/gu, ''), Nome = p => { const n = nome(p); return n[0].toUpperCase() + n.slice(1); }, time = l => l === 0 ? state.teamA.name : state.teamB.name;

  // ---------- voz ----------
  async function prepararVoz(){
    if (window.claude?.use){ try { voz = await Promise.race([window.claude.use('tts'), new Promise(r => setTimeout(() => r(null), 12000))]); } catch { voz = null; } }
    if (voz) voz.onState(({ state: s, reason }) => { falando = s !== 'idle'; if (s === 'idle'){ ultimaFala = t; prioAtual = 0; if (reason === 'viewer_stopped') mudar('desligada'); if (reason === 'not_granted' || reason === 'unavailable'){ semVoz = true; botao(); } } });
    else if ('speechSynthesis' in window){ const acha = () => { const v = speechSynthesis.getVoices().filter(x => /^pt/i.test(x.lang)); vozLocal = v.sort((a, b) => nota(b) - nota(a))[0] || null; semVoz = !vozLocal; botao(); }, nota = v => (/br/i.test(v.lang) ? 4 : 0) + (/natural|neural|online|google/i.test(v.name) ? 3 : 0) + (v.localService ? 0 : 1); acha(); speechSynthesis.addEventListener?.('voiceschanged', acha); }
    else semVoz = true; botao();
  }
  function calar(){ fila = null; if (voz) voz.stop().catch(() => {}); else if (vozLocal) speechSynthesis.cancel(); falando = false; }
  // prio: 1 conversa, 2 lance, 3 lance forte, 4 parada importante, 5 gol. So 4 e 5 cortam o que esta sendo dito
  function falar(texto, prio = 1, ritmo = 1.12){
    if (modo === 'desligada' || !texto || t < bloqueio) return false; const chave = texto.slice(0, 26); if (prio < 4 && recentes.includes(chave)) return false; if (falando && (prio < 4 || prio <= prioAtual)){ if (!fila || prio >= fila.prio) fila = { texto, prio, ritmo, t }; return false; }      // espera a vez; se demorar, perde a graca e e descartada
    if (!falando && prio < 3 && t - ultimaFala < (prio === 1 ? folga : folga*0.35)) return false;
    recentes.unshift(chave); recentes.length = Math.min(recentes.length, 14); falas.unshift(texto); falas.length = Math.min(falas.length, 7); fila = null; legenda(texto); falando = true; prioAtual = prio; const dura = texto.length/15/ritmo;
    if (voz && !semVoz) voz.speak(texto, { voice: 'rounded', rate: ritmo, language: 'pt-BR' }).catch(e => { if (e.code === 'rate_limited'){ folga = Math.min(14, folga*1.8); bloqueio = t + Math.min(60, (e.retryAfterMs || 8000)/1000); falando = false; } else if (e.code === 'not_granted' || e.code === 'unavailable'){ semVoz = true; falando = false; botao(); } else if (e.code === 'no_gesture' || e.code === 'busy' || e.code === 'upstream_error' || e.code === 'invalid_argument'){ falando = false; ultimaFala = t; } });
    else if (vozLocal){ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texto); u.voice = vozLocal; u.lang = vozLocal.lang; u.rate = ritmo*1.05; u.pitch = prio >= 5 ? 1.25 : prio >= 3 ? 1.12 : 1; const fim = () => { if (falar.atual === u){ falando = false; ultimaFala = t; prioAtual = 0; } }; falar.atual = u; u.onend = u.onerror = fim; speechSynthesis.speak(u); }
    else { const meu = falar.atual = {}; setTimeout(() => { if (falar.atual === meu){ falando = false; ultimaFala = t; prioAtual = 0; } }, dura*1000); }
    return true;
  }

  // ---------- botao e legenda ----------
  const bt = document.createElement('button'); bt.id = 'narraBtn'; const lg = document.createElement('div'); lg.id = 'narraTexto'; lg.setAttribute('aria-live', 'polite'); document.body.append(bt, lg);
  const ORDEM = ['ligada', 'com legenda', 'desligada']; function botao(){ bt.textContent = '🎙️ Narração: ' + modo; bt.title = semVoz ? 'Este navegador não oferece voz em português: a narração aparece escrita' : ia ? 'Narração por IA, ao vivo' : 'Narração ao vivo'; }
  function mudar(m){ modo = m; try { localStorage.setItem('narracao', m); } catch {} if (m === 'desligada'){ calar(); lg.classList.remove('on'); } botao(); }
  bt.onclick = () => { bt.blur(); mudar(ORDEM[(ORDEM.indexOf(modo) + 1) % 3]); if (modo !== 'desligada') falar(modo === 'ligada' ? 'Estamos de volta com a narração!' : 'Narração com legenda na tela.', 4); };
  let tLeg = 0; function legenda(x){ if (modo !== 'com legenda' && !semVoz) return; lg.textContent = x; lg.classList.add('on'); clearTimeout(tLeg); tLeg = setTimeout(() => lg.classList.remove('on'), 1200 + x.length*62); }
  botao(); prepararVoz();

  // ---------- IA que ve o jogo ----------
  async function prepararIA(){
    if (window.claude?.use){ try { const s = await window.claude.use('sample'); if (s){ const lim = await s.limits().catch(() => null); ia = (tipo, est, img) => s.json(pedido(tipo, est), { cache: false, effort: 'low', ...(img && lim?.images ? { images: [img] } : {}) }); } } catch {} }
    else { try { const r = await fetch('narrar'); if (r.ok && (await r.json()).ativo) ia = async (tipo, est, img) => { const b = img && await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(img); }), q = await fetch('narrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, estado: est, imagem: b }) }); if (!q.ok) throw { code: q.status === 429 ? 'rate_limited' : q.status === 503 ? 'not_granted' : 'upstream_error' }; return q.json(); }; } catch {} }
    botao();
  }
  const pronto = prepararIA(), MAX = 12, mini = document.createElement('canvas'); mini.width = 768; mini.height = 432;
  const zona = p => { const s = p.team === 0 ? -1 : 1, z = p.pos.z*s; return z > 12 ? 'na cara do gol' : z > 4 ? 'no ataque' : z > -4 ? 'no meio' : 'na defesa'; };
  function resumo(){ const lin = players.map(p => ({ nome: nome(p), time: p.team ? 'B' : 'A', funcao: p.idx === 0 ? 'goleiro' : 'linha', onde: p.fora > 0 ? 'expulso, no banco' : zona(p), gols: p.gols || 0, faltas: p.faltas || 0 })); return { timeA: state.teamA.name, timeB: state.teamB.name, placar: `${state.scoreA} a ${state.scoreB}`, segundosRestantes: Math.max(0, Math.round(state.timeLeft)), duracao: 180, posse: jogo && jogo.posse[0] + jogo.posse[1] > 5 ? `A ${Math.round(100*jogo.posse[0]/(jogo.posse[0] + jogo.posse[1]))}%` : 'início', chutes: jogo ? { A: jogo.chutes[0], B: jogo.chutes[1] } : {}, jogadores: lin, ultimosLances: eventos.slice(0, 8), faladas: falas.slice(0, 6) }; }
  function anota(x){ eventos.unshift(`${Math.round(180 - state.timeLeft)}s: ${x}`); eventos.length = Math.min(eventos.length, 12); }
  // chamada so em momentos do jogo (inicio, bola parada, gol, fim), nunca duas ao mesmo tempo e com limite por partida
  async function consultar(tipo, comFoto = true){
    if (modo === 'desligada' || pedindo || !jogo) return; const J = jogo; if (J.pedidos >= MAX) return; pedindo = true; await pronto; if (!ia){ pedindo = false; return; }
    J.pedidos++; J.ultimoPedido = t; try {
      const img = comFoto ? await foto() : null, sa = state.scoreA, sb = state.scoreB, r = conferir(tipo, await ia(tipo, resumo(), img)); if (!r || J !== jogo) return; J.respostas++;
      if (state.scoreA === sa && state.scoreB === sb || tipo === 'gol') for (const k of ['golA', 'golB', 'defesa', 'falta', 'arena', 'entrada', 'hino', 'apito']) if (r[k]) J.pronta[k] = r[k];
      if (r.comentario1 && (state.scoreA === sa && state.scoreB === sb)) J.coment = [r.comentario1, r.comentario2].filter(Boolean).map(x => ({ x, t }));
    } catch (e){ if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e?.code)) ia = null; else if (e?.code === 'rate_limited') J.pedidos = Math.max(J.pedidos, MAX); else if (e?.code === 'images_unavailable') J.semFoto = true; else J.falhas = (J.falhas || 0) + 1, J.falhas > 2 && (J.pedidos = MAX); botao(); }
    finally { pedindo = false; }
  }
  const foto = () => jogo?.semFoto ? null : new Promise(r => { querFoto = r; setTimeout(() => { if (querFoto === r){ querFoto = null; r(null); } }, 1500); });
  function quadro(){ if (!querFoto) return; const r = querFoto; querFoto = null; try { mini.getContext('2d').drawImage(tela, 0, 0, 768, 432); mini.toBlob(r, 'image/jpeg', 0.72); } catch { r(null); } }       // logo depois do desenho do quadro
  const troca = (x, d) => x && x.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '').replace(/\s+([,.!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  const usa = (k, d) => { const x = jogo?.pronta[k]; if (!x) return null; delete jogo.pronta[k]; return troca(x, d); };

  // ---------- narrador instantaneo ----------
  const placar = () => { const a = state.scoreA, b = state.scoreB; return a === b ? `${num(a)} a ${num(b)}` : a > b ? `${num(a)} a ${num(b)} para o ${state.teamA.name}` : `${num(b)} a ${num(a)} para o ${state.teamB.name}`; };
  const Placar = () => { const x = placar(); return x[0].toUpperCase() + x.slice(1); };
  const marcador = p => { let m = null, d = 2.6; for (const q of players) if (q.team !== p.team && q.idx !== 0 && !(q.fora > 0)){ const e = q.pos.distanceTo(p.pos); if (e < d){ d = e; m = q; } } return m; };
  const lado = p => { const s = p.team === 0 ? 1 : -1, x = p.pos.x*s; return Math.abs(x) < 3 ? 'pelo meio' : x > 0 ? 'pela direita' : 'pela esquerda'; };
  function posse(p, de){
    const z = zona(p), m = marcador(p), N = Nome(p), n = nome(p); if (p.idx === 0) return falar(um([`${N} segura firme e procura a saída.`, `Bola nas mãos de ${n}, tranquilo.`, `${N} olha o jogo, quer sair rápido.`]), 1);
    if (de && de.team !== p.team) return falar(um([`${N} rouba a bola ${z}!`, `Perdeu! ${N} toma e já sai jogando.`, `Recuperou o ${time(p.team)}, com ${n} ${lado(p)}.`, `Boa roubada de ${n}!`]), 2, 1.18);
    if (z === 'na cara do gol') return falar(um([`${N} recebe na cara do gol!`, `Olha o ${n} aí, livre, livre!`, `Chegou para ${n}, é perigo!`]), 3, 1.25);
    if (m && Math.random() < 0.6) return falar(um([`${N} ${lado(p)}, encara ${nome(m)}.`, `${nome(m)} aperta a marcação em ${n}.`, `${N} protege, com ${nome(m)} na cola.`]), 1);
    return falar(de ? um([`${Nome(de)} para ${n}, ${lado(p)}.`, `Toca ${nome(de)}, domina ${n}.`, `${N} recebe ${z}.`, `Trabalha o ${time(p.team)}, bola com ${n}.`, `${N} carrega ${lado(p)}.`]) : um([`${N} fica com ela ${z}.`, `Sobrou para ${n}.`]), 1);
  }
  const FALA = {
    chute(p){ jogo.chutes[p.team]++; const d = Math.hypot(p.pos.x, p.pos.z - (p.team ? HZ : -HZ)); anota(`${nome(p)} chutou`); falar(d > 13 ? um([`${Nome(p)} arrisca de longe!`, `Soltou a bomba o ${nome(p)}!`]) : um([`Bateu ${nome(p)}!`, `${Nome(p)} para o gol!`, `Chutou!`, `Olha a pancada de ${nome(p)}!`]), 3, 1.3); },
    defesa(p){ anota(`defesa de ${nome(p)}`); falar(usa('defesa', { goleiro: nome(p) }) || um([`Defendeu ${nome(p)}! Que defesa!`, `Espetacular o ${nome(p)}! Salvou o ${time(p.team)}!`, `Não passa! ${Nome(p)} fecha o gol!`, `Pega tudo esse ${nome(p)}!`]), 4, 1.22); },
    trave(){ anota('bola na trave'); falar(um(['Na trave! Inacreditável!', 'Carimbou a trave! Que perigo!', 'Uh! A trave salvou!']), 4, 1.3); },
    drible(p, D){ if (D.passe) return; if (p.truque?.m && !p.truque.ok) return; anota(`${nome(p)} fez ${D.n.toLowerCase()}`); const m = p.truque?.m && nome(p.truque.m.q), n0 = D.n.replace(/ \(.*/, ''), d = n0 === 'Cruyff' ? n0 : n0[0].toLowerCase() + n0.slice(1); falar(um([`Olha o ${nome(p)}! Que ${d}!`, `${d[0].toUpperCase() + d.slice(1)} de ${nome(p)}! A torcida vai ao delírio!`, m ? `${Nome(p)} deixou ${m} no chão com ${/^\S+a( |$)/.test(d) ? 'uma' : 'um'} ${d}!` : `${Nome(p)} faz graça: ${d}!`, `Que é isso, ${nome(p)}? ${d[0].toUpperCase() + d.slice(1)}!`]), D.ar ? 3 : 2, 1.2); },
    saida({ tipo, time: l }){ anota(tipo.toLowerCase() + ' para o time ' + (l ? 'B' : 'A')); falar(tipo === 'Lateral' ? um([`Saiu. Lateral para o ${time(l)}.`, `É lateral, bola do ${time(l)}.`]) : tipo === 'Escanteio' ? um([`Escanteio para o ${time(l)}! Hora de caprichar.`, `Desviou e saiu: escanteio do ${time(l)}.`]) : um([`Para fora! Tiro de meta.`, `Passou! Sai jogando ${nome(players.find(q => q.team === l && q.idx === 0))}.`]), 2); pausa(); },
    falta(f){ const p = f.p; anota(`${f.titulo.toLowerCase()} de ${nome(p)}${f.cartao ? ', cartão ' + f.cartao : ''}`); const c = f.cartao === 'vermelho' ? ` Cartão vermelho! ${Nome(p)} está fora!` : f.cartao === 'amarelo' ? ` Amarelo para ${nome(p)}.` : ''; falar(f.titulo === 'Pênalti' ? `Pênalti! É pênalti para o ${time(1 - p.team)}!${c}` : (f.cartao !== 'vermelho' && usa('falta', { infrator: nome(p) })) || um([`Falta de ${nome(p)}, carrinho ${f.motivo}!${c}`, `Chegou pesado o ${nome(p)}! Falta marcada.${c}`, `O árbitro viu tudo: falta ${f.motivo}.${c}`]), 4, 1.14); pausa(); },
    gol({ lado: l, autor, nota }){
      const d = { autor: autor ? nome(autor) : time(l), placar: placar() }, k = l ? 'golB' : 'golA'; anota(`gol do time ${l ? 'B' : 'A'}${autor ? ', de ' + nome(autor) : ' contra'}; agora ${state.scoreA} a ${state.scoreB}`); jogo.coment = []; const pronta = autor && usa(k, d); delete jogo.pronta.golA; delete jogo.pronta.golB;
      const grito = nota.nivel >= 3 ? 'Goooooooooool!' : 'Goooooool!', porque = nota.porque.includes('empatou') ? 'Está tudo igual!' : nota.porque.includes('passou na frente') && state.scoreA + state.scoreB > 1 ? 'É a virada no placar!' : nota.porque.includes('três gols dele') ? 'O terceiro dele hoje!' : nota.porque.includes('goleada') ? 'Virou passeio!' : '';
      falar(pronta || (autor ? um([`${grito} Do ${time(l)}! ${Nome(autor)}! ${porque} ${Placar()}!`, `${grito} É dele, é de ${nome(autor)}! ${porque} ${Placar()}!`, `${grito} ${Nome(autor)} balança a rede! ${porque} ${Placar()}!`]) : `${grito} Contra! Que azar! ${Placar()}!`), 5, 1.12); setTimeout(() => consultar('gol'), 900);
    },
    fim(){ const a = state.scoreA, b = state.scoreB, art = [...players].sort((x, y) => (y.gols || 0) - (x.gols || 0))[0]; falar(a === b ? `Acabou! Tudo igual, ${num(a)} a ${num(b)}. Que jogo!` : `Apita o árbitro! Fim de jogo! Vitória do ${time(a > b ? 0 : 1)}, ${num(Math.max(a, b))} a ${num(Math.min(a, b))}!${art.gols > 1 ? ` ${Nome(art)}, com ${num(art.gols)} gols, é o nome da partida!` : ''}`, 5); jogo.acabou = true; jogo.coment = []; setTimeout(() => consultar('final'), 1200); }
  };
  function pausa(){ if (t - jogo.ultimoPedido > 13) setTimeout(() => consultar('jogo'), 350); }
  // abertura: cada cena tem sua hora; durante o hino, silencio
  const ABRE = [
    J => `Boa noite, torcida! A praça está tomada, e hoje tem ${state.teamA.name} contra ${state.teamB.name} no Street Futsal!`,
    J => usa('arena', {}) || um(['E lá dentro, olha isso! Arquibancada lotada, não cabe mais ninguém!', 'Que espetáculo dentro da arena! É festa dos dois lados!']),
    J => usa('entrada', {}) || `Aí vêm os times! ${Nome(players[1])} puxa a fila do ${state.teamA.name}, e ${nome(players[4])} comanda o ${state.teamB.name}!`,
    J => usa('hino', {}) || 'Mão no peito, silêncio na quadra. É a hora do hino.', J => 'Cada um no seu lugar. O árbitro confere o relógio, vai começar!'
  ];
  let cenaAntes = -1, dono = null, tDono = 0, marcos = null;
  return {
    falar, get estado(){ return { modo, ia: !!ia, voz: voz ? 'claude' : vozLocal ? vozLocal.name : 'legenda', jogo, falas, eventos }; }, quadro,
    // chamado no clique em Jogar: e o gesto que libera a voz e o pedido de permissao da IA
    comecar(){ calar(); eventos.length = falas.length = recentes.length = 0; jogo = { pedidos: 0, respostas: 0, ultimoPedido: -99, pronta: {}, coment: [], posse: [0, 0], chutes: [0, 0] }; cenaAntes = -1; dono = null; marcos = { 60: 0, 30: 0, 10: 0 }; consultar('abertura'); },
    evento(tipo, a, b){ if (jogo && !jogo.acabou && !cenas.ativa) FALA[tipo]?.(a, b); },
    apito(){ if (jogo) falar(usa('apito', {}) || um(['Bola rolando! Começou!', 'Apita o árbitro, está valendo!']), 5, 1.18); },
    atualizar(dt){
      t += dt; if (!jogo) return;
      if (!falando && fila){ const f = fila; fila = null; if (t - f.t < (f.prio >= 4 ? 5 : f.prio > 1 ? 1.6 : 0.8)) falar(f.texto, f.prio, f.ritmo); }
      if (cenas.ativa){ const c = cenas.cena; if (c !== cenaAntes){ cenaAntes = c; const x = ABRE[c]?.(); if (x) falar(x, 4, 1.04); } return; }
      if (jogo.coment.length && !falando && t - ultimaFala > 0.9 && (state.paused || !bs.owner || zona(bs.owner) !== 'na cara do gol')){ const c = jogo.coment.shift(); if (t - c.t < 26) falar(c.x, state.paused ? 4 : 2, 1.1); }
      if (state.paused || jogo.acabou) return; const o = bs.owner; if (o) jogo.posse[o.team] += dt;
      if (o !== dono){ if (o){ const de = jogo.ultimo; tDono = 0; if (de !== o && !o.gesto) posse(o, de); jogo.ultimo = o; } dono = o; } else if (o && (tDono += dt) > 3.4){ tDono = 0; const m = marcador(o); falar(um([`${Nome(o)} segura, pensa o jogo.`, `${Nome(o)} conduz ${lado(o)}, ${zona(o)}.`, m ? `${Nome(m)} não dá espaço.` : `Tem campo o ${nome(o)}!`, `Vai o ${time(o.team)}, ${placar().includes('para') ? placar() : 'jogo empatado'}.`]), 1); }
      for (const s of [60, 30, 10]) if (!marcos[s] && state.timeLeft <= s){ marcos[s] = 1; falar(s === 60 ? `Último minuto! ${Placar()}!` : s === 30 ? `Trinta segundos! ${state.scoreA === state.scoreB ? 'Quem fizer leva!' : `O ${time(state.scoreA < state.scoreB ? 0 : 1)} precisa correr!`}` : 'Dez segundos! Haja coração!', 4, 1.16); }
      if (t - jogo.ultimoPedido > 24 && !jogo.coment.length) consultar('jogo');
    },
    silenciar(s){ if (!voz){ if (vozLocal) s ? speechSynthesis.pause() : speechSynthesis.resume(); return; } (s ? voz.pause() : voz.resume()).catch(() => {}); }
  };
}
