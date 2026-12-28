// Som do jogo: musica, torcida que reage ao lance, bola e jogadores, e apito. Cada categoria tem seu volume.
export const CATEGORIAS = [['geral', 'Volume geral', 'Sobe ou desce tudo junto.', 80], ['musica', 'Música do menu', 'Toca nas telas fora da partida.', 45], ['musicaJogo', 'Música na partida', 'Fica ao fundo, junto com a torcida. No zero, só se ouve o jogo.', 45], ['torcida', 'Torcida', 'Canto, bateria, gritos, vaias e a explosão do gol.', 75], ['bola', 'Bola e jogadores', 'Chute, passe, trave, rede e tênis no piso.', 80], ['apito', 'Apito do árbitro', 'Começo, faltas, bola fora e fim de jogo.', 60]];
const ARQ = { burburinho: 1, animada: 1, canto1: 1, canto2: 1, canto3: 1, canto4: 1, canto5: 1, canto6: 1, bateria: 1, gol: 1, quase: 1, vaia: 1, ole: 1, aplauso: 1, chute: 0, passe: 0, toque: 0, quique: 0, trave: 0, rede: 0, luva: 0, carrinho: 0, tenis1: 0, tenis2: 0, tenis3: 0, apito: 0, apitoFim: 0 };
const LACOS = ['burburinho', 'animada', 'bateria'], VOLTA = { burburinho: 12, animada: 11, bateria: 11.6471, canto1: 11.9322, canto2: 11.3343, canto3: 11.9944, canto4: 14.6792, canto5: 11.4032, canto6: 11.6312 }, CANTOS = Object.keys(VOLTA).slice(3), DOJUIZ = /^apito/, curva = v => Math.pow(Math.max(0, Math.min(100, v))/100, 1.8), lim = (x, a, b) => Math.max(a, Math.min(b, x));

export function criarSom(){
  const vol = Object.fromEntries(CATEGORIAS.map(([k, , , v]) => [k, v])); try { const g = JSON.parse(localStorage.getItem('som') || 'null'); if (g) for (const k in vol) if (Number.isFinite(g[k])) vol[k] = lim(g[k], 0, 100); } catch {}
  let ctx = null, G = null, musica = null, buffers = {}, lacos = null, abafa = null, fMusica = 2.5, soltas = 0;

  function ligar(){                                           // o navegador so libera som depois do primeiro clique ou tecla
    if (ctx){ if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C({ latencyHint: 'interactive' }); G = {}; const no = (para, v = 1) => { const g = ctx.createGain(); g.gain.value = v; g.connect(para); return g; };
    const teto = ctx.createDynamicsCompressor(); teto.threshold.value = -9; teto.knee.value = 8; teto.ratio.value = 9; teto.attack.value = 0.004; teto.release.value = 0.22; teto.connect(ctx.destination); G.geral = no(teto, curva(vol.geral)); for (const k of ['musica', 'torcida', 'bola', 'apito']) G[k] = no(G.geral, curva(vol[k]));      // a musica troca de volume entre menu e partida
   
    G.climaMusica = no(G.musica, fMusica); abafa = ctx.createBiquadFilter(); abafa.type = 'lowpass'; abafa.frequency.value = 16000; abafa.connect(G.torcida); tocarMusica(); carregar();
  }
  function tocarMusica(){
    const a = musica = new Audio('assets/musica.mp3'); a.loop = true; let reserva = false; const plano = async () => { if (reserva) return; reserva = true; try { const b = await ctx.decodeAudioData(await (await fetch('assets/musica.mp3')).arrayBuffer()), s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(G.climaMusica); s.start(); musica = null; } catch {} };
    a.onerror = plano; try { ctx.createMediaElementSource(a).connect(G.climaMusica); } catch {} a.play().catch(e => { if (e.name === 'NotSupportedError') plano(); });
  }
  async function carregar(){
    await Promise.all(Object.entries(ARQ).map(async ([n, mp3]) => { try { const r = await fetch(`assets/som/${n}.${mp3 ? 'mp3' : 'wav'}`); if (r.ok) buffers[n] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch {} }));
    lacos = {}; const t = ctx.currentTime + 0.1; for (const n of LACOS){ const b = buffers[n]; if (!b) continue; const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0; s.buffer = b; s.loop = true; s.loopStart = 0.4; s.loopEnd = 0.4 + VOLTA[n]; s.connect(g); g.connect(abafa); s.start(t, 0.4); lacos[n] = g; }
  }
  // um canto por vez: entra aos poucos, repete e some; o proximo e sempre diferente
  let canto = null, ultimoCanto = null;
  function cantar(){ const l = CANTOS.filter(n => buffers[n] && n !== ultimoCanto); if (!l.length) return; const n = ultimoCanto = l[Math.random()*l.length | 0], s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0; s.buffer = buffers[n]; s.loop = true; s.loopStart = 0.4; s.loopEnd = 0.4 + VOLTA[n]; s.connect(g); g.connect(abafa); s.start(ctx.currentTime, 0.4); canto = { n, s, g }; }
  function calarCanto(t = 0.6){ if (!canto) return; const { s, g } = canto; canto = null; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, t); s.stop(ctx.currentTime + t*6); s.onended = () => g.disconnect(); }
  function efeito(n, v = 1, { taxa = 1, lado = 0, atraso = 0 } = {}){
    const b = buffers[n]; if (!ctx || !b || v < 0.02 || ctx.state !== 'running' || soltas > 28) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = taxa; g.gain.value = v; s.connect(g); const bus = DOJUIZ.test(n) ? G.apito : ARQ[n] ? abafa : G.bola; if (lado && ctx.createStereoPanner){ const p = ctx.createStereoPanner(); p.pan.value = lim(lado, -0.8, 0.8); g.connect(p); p.connect(bus); } else g.connect(bus); soltas++; s.onended = () => { soltas--; g.disconnect(); }; s.start(ctx.currentTime + atraso);
  }

  // ---------- a torcida ----------
  // energia: 0 = jogo morno, 1 = explosao. Sobe rapido, desce devagar, como gente de verdade
  let en = 0.25, tAte = 0, cantaAte = 0, proxCanto = 14, relogio = 0; const ultimo = {};
  let naPartida = false; const volMusica = () => curva(vol[naPartida ? 'musicaJogo' : 'musica']);
  const alvo = (g, v, t = 0.25) => g && g.gain.setTargetAtTime(v, ctx.currentTime, t);
  function quadro(dt, { onde, energia = 0, lbf = false }){
    relogio += dt; if (!ctx) return; const E = { menu: 0, carga: 0.12, fora: 0.5, entrada: 0.85, hino: 0.05, posicao: 0.6, jogo: energia, festa: 1, fim: 0.7 }[onde] ?? 0; en += (E - en)*(1 - Math.exp(-dt*(E > en ? 3.2 : 0.75))); if ((tAte -= dt) > 0) return; tAte = 0.1;
    const dentro = onde !== 'menu' && onde !== 'carga'; if (dentro !== naPartida){ naPartida = dentro; alvo(G.musica, volMusica(), 0.5); } fMusica = { menu: 2.5, carga: 2.2, fora: 2.2, entrada: 1.9, hino: 0.05, posicao: 2.3, jogo: 3.1 - 1.5*en, festa: 1.6, fim: 2.8, pausa: 3 }[onde] ?? 1.7; alvo(G.climaMusica, fMusica, 0.5); if (!lacos) return;
    if (canto && (onde === 'menu' || onde === 'hino' || onde === 'carga')) calarCanto(); if (onde === 'pausa'){ if (canto) alvo(canto.g, 0.06, 0.3); for (const n in lacos) alvo(lacos[n], n === 'burburinho' ? 0.22 : 0.06, 0.3); return; } if (onde === 'menu'){ for (const n in lacos) alvo(lacos[n], 0, 0.4); return; }
    if (onde === 'jogo' && relogio > cantaAte && relogio > proxCanto && en < 0.62){ cantaAte = relogio + 16 + Math.random()*14; proxCanto = cantaAte + 12 + Math.random()*22; }      // de tempos em tempos alguem puxa o canto
    const canta = onde === 'fora' || onde === 'entrada' || onde === 'posicao' || relogio < cantaAte, sobe = lim((en - 0.3)/0.6, 0, 1), casa = lbf ? 1 : 0.62;
    abafa.frequency.setTargetAtTime(onde === 'fora' ? 2600 : onde === 'carga' ? 700 : 16000, ctx.currentTime, 0.4);
    alvo(lacos.burburinho, onde === 'hino' ? 0.12 : 0.20 + 0.28*en); alvo(lacos.animada, 0.04*en + 0.86*Math.pow(sobe, 1.35), 0.18); if (canta && onde !== 'hino' && onde !== 'carga'){ if (!canto) cantar(); if (canto) alvo(canto.g, onde === 'jogo' ? 0.25 + 0.17*sobe : 0.4, 0.7); } else calarCanto(0.9);
    alvo(lacos.bateria, canto || onde === 'hino' ? 0 : (lbf ? 0.16 + 0.26*en : 0.16*sobe)*casa*(onde === 'carga' ? 0.5 : 1), 0.6);      // os cantos ja trazem o proprio batuque
  }
  function reage(n, v = 1){                                   // gritos coletivos; o mesmo nao se atropela
    const pausa = { gol: 3, quase: 1.6, vaia: 4, ole: 1.1, aplauso: 3 }[n] || 1; if (relogio - (ultimo[n] ?? -99) < pausa) return; ultimo[n] = relogio; efeito(n, v, { taxa: 0.97 + Math.random()*0.06 }); en = Math.max(en, { gol: 1, quase: 0.8, ole: 0.72, vaia: 0.5, aplauso: 0.55 }[n] || en);
    if (n === 'gol'){ calarCanto(0.25); cantaAte = relogio + 26; proxCanto = cantaAte + 16; }
  }
  const grava = () => { try { localStorage.setItem('som', JSON.stringify(vol)); } catch {} };
  for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, ligar, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden){ ctx.suspend(); musica?.pause(); } else { ctx.resume(); musica?.play().catch(() => {}); } });
  return {
    efeito, reage, quadro, vol, volume(k, v){ vol[k] = lim(v, 0, 100); if (G && /^musica/.test(k)) G.musica.gain.setTargetAtTime(volMusica(), ctx.currentTime, 0.03); else if (G) G[k].gain.setTargetAtTime(curva(vol[k]), ctx.currentTime, 0.03); grava(); }, padrao(){ for (const [k, , , v] of CATEGORIAS) this.volume(k, v); },
    amostra(k){ if (k === 'torcida' || k === 'geral') efeito('ole', 0.9); else if (k === 'bola') efeito('chute', 0.9); else if (k === 'apito') efeito('apito', 0.8); }, get estado(){ return { ligado: ctx?.state || 'esperando', sons: Object.keys(buffers).length, energia: en, canta: canto?.n || null, musica: musica ? !musica.paused : !!ctx, ganhos: lacos && Object.fromEntries(Object.entries(lacos).map(([k, g]) => [k, +g.gain.value.toFixed(2)])) }; }
  };
}
