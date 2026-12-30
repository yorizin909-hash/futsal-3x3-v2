// Dentro da partida da carreira: nota do jogador, folego, avisos do tecnico e a hora de sair de quadra.
export function criarJogoCarreira({ state, players, bs, arb, sair, recado }){
  let op = null, s = null; const $ = id => document.getElementById(id), lim = (v, a, b) => Math.max(a, Math.min(b, v)), eu = () => players[op?.pos === 'gol' ? 0 : 1], goleiro = () => op?.pos === 'gol';
  const GRITOS_GOL = ['Atenção no gol!', 'Fecha o ângulo!', 'Fala com a defesa!', 'Assim eu troco de goleiro!'], GRITOS = ['Acorda para o jogo!', 'Pede a bola, participa!', 'Joga simples, toca e aparece!', 'Desse jeito eu vou mexer no time!'];
  function iniciar(o){ op = o; s = { nota: 6, gols: 0, assist: 0, passes: 0, roubos: 0, perdas: 0, dribles: 0, chutes: 0, lances: [], amarelos: 0, faltas: 0, vermelho: false, folego: 1, defesas: 0, sofridos: 0, dono: null, toqueT: 0, truque: null, ult: null, baixo: 0, avisado: -99, avisos: 0, fora: null, t: 0, saiu: null }; $('carHud').classList.add('on'); $('carNome').textContent = o.nome; pinta(true); }
  function parar(){ op = null; $('carHud').classList.remove('on'); recado(null); }
  const soma = v => { if (s) s.nota = lim(s.nota + v, 0, 10); };
  let pn = '', pf = -1; function pinta(tudo){ const n = s.nota.toFixed(1).replace('.', ','), f = Math.round(s.folego*50); if (n !== pn || tudo){ pn = n; $('carNota').textContent = n; $('carNota').className = s.nota >= 7 ? 'boa' : s.nota < limite() + 0.6 ? 'ruim' : ''; } if (f !== pf || tudo){ pf = f; $('carFolego').style.transform = `scaleX(${f/50})`; $('carFolego').classList.toggle('baixo', f < 12); } }
  const limite = () => op ? lim(5.15 - (op.conf - 50)*0.018 + s.amarelos*0.25, 4, 5.8) : 0;      // quanto menos o tecnico gosta, mais cedo ele troca
  function atualizar(dt){                                      // chamada a cada quadro com a bola rolando ou parada
    if (!op || s.saiu) return; const p = eu(); if (!p) return; if (s.vermelho){ if (!arb.lance || arb.lance.fase !== 'cartao') tirar('vermelho'); return; } if (state.paused || state.fimT > 0) return; s.t += dt;
    const d = bs.owner; if (d && d !== s.dono){ const a = s.dono; if (a && !arb.ativo){ if (a === p && d.team === 0 && d !== p){ soma(0.12*0.92**s.passes++); } else if (a === p && d.team === 1){ if (s.t - s.posse > 0.6){ s.perdas++; soma(-0.17); } s.rouba = 0; } else if (d === p && a.team === 1) s.rouba = s.t; } if (d === p) s.posse = s.t; if (d === p) s.toqueT = s.t; if (d.team === 0){ if (d !== a) s.ult = a && a.team === 0 ? { de: a, para: d, t: s.t } : null; } else s.ult = null; s.dono = d; }
    if (s.rouba && s.t - s.rouba > 0.9){ s.rouba = 0; soma(0.2*0.9**s.roubos++); }      // so vale o desarme que fica com o time; os primeiros pesam mais
    if (d === p) s.toqueT = s.t; if (p.truque && p.truque !== s.truque){ s.truque = p.truque; s.contou = false; } if (s.truque && s.truque.ok && !s.contou){ s.contou = true; soma(0.16*0.9**s.dribles++); }
    if (state.chutou && state.chutou !== s.chute){ s.chute = state.chutou; if (s.chute.p === p){ s.chutes++; soma(0.05); } }
    if (!goleiro() && s.t - s.toqueT > 14) soma(-dt*0.03);                  // sumido do jogo
    // tecnico: primeiro grita, depois troca
    const falta = state.timeLeft; if (s.nota < limite() + 0.5 && s.t - s.avisado > 22 && s.t > 25 && falta > 15){ s.avisado = s.t; recado(op.tecnico, (goleiro() ? GRITOS_GOL : GRITOS)[s.avisos++ % 4]); } else if (s.nota >= 8 && !s.elogio){ s.elogio = true; recado(op.tecnico, 'É isso! Continua assim!'); }
    s.baixo = s.nota < limite() ? s.baixo + dt : 0; if (s.baixo > 8 && s.t > 55 && s.avisos > 0 && s.t - s.avisado > 6 && falta > 20 && !arb.ativo && bs.owner !== p) tirar('tecnico'); pinta();
  }
  function correr(p, dt, quer, andando){                       // folego: devolve se ainda da para correr
    if (!op || p !== eu()) return quer; const a = (op.atr.folego - 60)/40; if (quer && andando && !s.cansado){ s.folego = Math.max(0, s.folego - dt/(8 + a*6)); if (s.folego === 0) s.cansado = true; return true; } s.folego = Math.min(1, s.folego + dt/(9 - a*4)); if (s.folego > 0.22) s.cansado = false; return false;
  }
  function gol(lado, A){ if (!op) return; const p = eu(); if (A && A !== p) s.lances.push({ tipo: 'gol', lado, quem: A.name, t: 0 }); if (lado === 0){ if (A === p){ s.gols++; soma(1.2); } else if (A && s.ult && s.ult.de === p && s.ult.para === A && s.t - s.ult.t < 9){ s.assist++; soma(0.95); recado('Assistência', `${op.nome} deu o passe para o gol`); } else soma(0.12); } else { s.sofridos++; soma(goleiro() ? -0.62 : -0.22); } s.dono = s.ult = null; pinta(); }
  function defesa(p){ if (op && s && goleiro() && p === eu()){ soma(0.62*0.9**s.defesas++); s.toqueT = s.t; pinta(); } }
  function cartao(f){ if (!op || !f) return; const L = arb.lance; if (L?.p !== eu()) return; s.faltas++; if (f.cartao === 'amarelo'){ s.amarelos++; soma(-0.7); } else if (f.cartao === 'vermelho'){ s.vermelho = true; soma(-2.5); } else soma(-0.2); pinta(); }
  function tirar(motivo){ if (!op || s.saiu) return; s.saiu = motivo; state.paused = true; recado(null); sair(motivo, resultado()); }
  const resultado = () => ({ ga: state.scoreA, gb: state.scoreB, jogou: true, saiu: s.saiu, gols: s.gols, assist: s.assist, nota: +lim(s.nota + (goleiro() && !s.saiu && !s.sofridos ? 0.8 : 0) + (s.saiu ? 0 : state.scoreA > state.scoreB ? 0.4 : state.scoreA < state.scoreB ? -0.3 : 0), 1, 10).toFixed(1), amarelos: s.amarelos, vermelho: s.vermelho, resta: Math.max(0, state.timeLeft), passes: s.passes, roubos: s.roubos, perdas: s.perdas, dribles: s.dribles, chutes: s.chutes, lances: s.lances, defesas: s.defesas, sofridos: s.sofridos, ...(state.pen && !s.saiu ? { pa: state.pen[0], pb: state.pen[1] } : {}) });
  // o quanto cada atributo pesa: 0 no nivel 60, 1 no nivel 100
  const at = (p, k) => op && p === eu() ? (op.atr[k] - 60)/40 : 0, time = p => op ? lim((op.forcas[p.team] - 76)/14, -1, 1) : 0;
  return { defesa, get eu(){ return op ? eu() : null; }, iniciar, parar, atualizar, correr, gol, cartao, resultado, tirar, at, time, get on(){ return !!op; }, get op(){ return op; }, get s(){ return s; } };
}
