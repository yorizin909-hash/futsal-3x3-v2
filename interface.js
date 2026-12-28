// Telas do jogo: carregamento, menu, times, salas online, configuracoes, entrada na partida, placares e fim de jogo.
import { meuPersonagem } from './personagem.js';
import { CATEGORIAS } from './som.js';
import { ACOES, nomeTecla, teclaDe, definir, restaurar } from './controles.js';
const $ = id => document.getElementById(id), cria = (tag, texto, classe) => { const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (classe) e.className = classe; return e; };
const GRAFICOS = [['Mínimo', 'Para computador fraco: imagem mais simples, sem reflexo no piso e torcida reduzida.'], ['Baixo', 'Leve, com brilho nas luzes. Sem reflexo e com menos torcida.'], ['Médio', 'Equilíbrio: reflexo no piso e sombras boas.'], ['Alto', 'Quase tudo ligado, com a imagem um pouco menos nítida que no Ultra.'], ['Ultra', 'Tudo no máximo: névoa, sombras em alta resolução e torcida cheia.']];

export function criarInterface({ som, LIGAS, escudo, marca, jogar, sair, qualidade, nivel, congelar, menuDribles, rede, dentro, online, carreira = () => false, sairCarreira }){
  const brasao = (t, n = 256) => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(escudo(t), 0, 0, n, n); return c; };
  const mostra = (id, v) => $(id).classList.toggle('on', v), time = (liga, id) => LIGAS[liga].times.find(t => t.id === id) || LIGAS[liga].times[0];
  const nome = () => $('nome').value.trim().slice(0, 12); try { $('nome').value = localStorage.getItem('nome') || ''; } catch {} $('nome').onchange = () => { try { localStorage.setItem('nome', nome()); } catch {} };

  // ---------- menu e escolha dos times ----------
  const pick = { liga: 'lpf', a: null, b: null, vez: 0, sala: false };
  function menu(){ for (const e of document.querySelectorAll('.tela.on')) if (e.id !== 'abertura') e.classList.remove('on'); $('persNome').textContent = [nome(), meuPersonagem() && 'camisa ' + meuPersonagem().numero].filter(Boolean).join(', ') || 'Personalizar'; mostra('menu', true); return verOnline(); }
  function escolher(liga, sala = false){ if (pick.liga !== liga || !pick.a){ [pick.a, pick.b] = LIGAS[liga].inicial; } pick.liga = liga; pick.sala = sala; pick.vez = 0; const L = LIGAS[liga], m = $('teamMenu'); m.classList.remove('lpf', 'lbf', 'lfspf'); m.classList.add(liga); m.querySelector('header img').src = 'assets/' + liga + '.webp'; $('ligaNome').textContent = L.nome; $('startSolo').textContent = sala ? 'Confirmar times' : 'Jogar'; mostra('menu', false); mostra('salaTela', false); mostra('teamMenu', true); m.scrollTop = 0; grade(); }
  function grade(){
    const L = LIGAS[pick.liga]; ['a', 'b'].forEach((k, i) => { const t = time(pick.liga, pick[k]), b = $('duelo' + k.toUpperCase()), d = cria('div'); d.append(cria('small', i ? 'Adversário' : 'Seu time'), cria('b', t.name), cria('small', t.country)); b.replaceChildren(brasao(t), d); b.style.setProperty('--c1', t.c1); b.classList.toggle('vez', pick.vez === i); b.setAttribute('aria-pressed', pick.vez === i); });
    $('teamGrid').replaceChildren(...L.times.map(t => { const d = cria('button', null, 'time' + (t.id === pick.a ? ' sel' : t.id === pick.b ? ' sel2' : '')); d.style.setProperty('--c1', t.c1); d.append(brasao(t, 160), t.name, cria('small', t.country)); d.onclick = () => { const eu = pick.vez ? 'b' : 'a', ele = pick.vez ? 'a' : 'b'; if (pick[ele] === t.id) pick[ele] = pick[eu]; pick[eu] = t.id; if (!pick.vez) pick.vez = 1; grade(); }; return d; }));
  }
  $('dueloA').onclick = () => { pick.vez = 0; grade(); }; $('dueloB').onclick = () => { pick.vez = 1; grade(); };
  $('toTeams').onclick = () => escolher('lpf'); $('cardLbf').onclick = () => escolher('lbf'); $('cardFavela').onclick = () => escolher('lfspf');
  $('backMenu').onclick = () => { if (pick.sala){ mostra('teamMenu', false); mostra('salaTela', true); } else menu(); };
  $('startSolo').onclick = () => { if (pick.sala){ rede.manda({ t: 'times', a: pick.a, b: pick.b }); mostra('teamMenu', false); mostra('salaTela', true); } else { mostra('teamMenu', false); jogar({ liga: pick.liga, a: pick.a, b: pick.b, nome: nome() }); } };

  // ---------- salas online ----------
  let temServidor = null; const aviso = (t, erro) => { $('avisoOnline').textContent = t; $('avisoOnline').classList.toggle('erro', !!erro); };
  async function verOnline(){ const s = await rede.salas(); temServidor = !!s; for (const id of ['criarSala', 'verSalas', 'jogar']) $(id).disabled = !s; aviso(s ? (s.length ? s.length + (s.length > 1 ? ' salas públicas abertas agora.' : ' sala pública aberta agora.') : 'Crie uma sala e mande o código para os amigos.') : 'O modo online funciona quando o jogo é aberto pelo servidor dele. Aqui dá para jogar contra o computador.'); return s; }
  $('criarSala').onclick = () => { $('salaNome').value = nome() ? 'Sala de ' + nome() : ''; $('salaErro').textContent = ''; mostra('criarTela', true); $('salaNome').focus(); };
  const pedeSenha = () => { $('salaSenha').hidden = !document.querySelector('[name=comSenha][value=sim]').checked; }; document.querySelectorAll('[name=comSenha]').forEach(r => r.onchange = pedeSenha); pedeSenha();
  const val = n => document.querySelector(`[name=${n}]:checked`).value;
  $('formCriar').onsubmit = e => { e.preventDefault(); const senha = val('comSenha') === 'sim' ? $('salaSenha').value.trim() : ''; if (val('comSenha') === 'sim' && !senha){ $('salaErro').textContent = 'Escreva a senha da sala.'; $('salaSenha').focus(); return; } const liga = val('ligaSala'), [a, b] = LIGAS[liga].inicial; pick.a = a; pick.b = b; pick.liga = liga; rede.abrir({ t: 'criar', nome: $('salaNome').value, eu: nome(), liga, a, b, publica: val('visivel') === 'publica', senha, ap: meuPersonagem() }); };
  $('entrar').onsubmit = e => { e.preventDefault(); entrar($('sala').value, $('senha').value); };
  function entrar(codigo, senha){ if (!codigo.trim()){ aviso('Digite o código da sala.', true); $('sala').focus(); return; } aviso('Entrando...'); rede.abrir({ t: 'entrar', codigo, senha, eu: nome(), ap: meuPersonagem() }); }
  $('verSalas').onclick = () => { mostra('salasTela', true); listar(); }; $('atualizaSalas').onclick = listar;
  async function listar(){ const ul = $('listaSalas'); ul.replaceChildren(cria('li', 'Procurando salas...', 'vazio')); const s = await rede.salas(); if (!s?.length){ ul.replaceChildren(cria('li', s ? 'Nenhuma sala pública aberta agora. Que tal criar a primeira?' : 'Não consegui falar com o servidor.', 'vazio')); return; }
    ul.replaceChildren(...s.map(x => { const li = cria('li'), i = cria('img'), d = cria('div'), b = cria('button', 'Entrar', 'bt'); i.src = 'assets/' + x.liga + '.webp'; i.alt = ''; d.append(cria('b', x.nome), cria('small', `${LIGAS[x.liga].sigla}, ${x.gente} de ${x.max} jogadores${x.senha ? ', com senha' : ''}`)); b.onclick = () => { mostra('salasTela', false); $('sala').value = x.codigo; if (x.senha){ aviso('Essa sala tem senha. Digite e clique em Entrar.'); $('senha').value = ''; $('senha').focus(); } else entrar(x.codigo, ''); }; li.append(i, d, b); return li; })); }
  let salaAtual = null;
  function sala(s){
    const nova = !salaAtual; salaAtual = s; pick.liga = s.liga; pick.a = s.a; pick.b = s.b; if (nova || !$('teamMenu').classList.contains('on')){ for (const id of ['criarTela', 'salasTela', 'fim']) mostra(id, false); mostra('menu', true); mostra('salaTela', true); }
    const c = $('salaTela').querySelector('.caixa'); c.classList.remove('lpf', 'lbf', 'lfspf'); c.classList.add(s.liga); $('salaTitulo').textContent = s.nome; $('salaCodigo').textContent = s.codigo; $('salaInfo').textContent = `${LIGAS[s.liga].nome}. Sala ${s.publica ? 'pública' : 'privada'}, ${s.senha ? 'com senha' : 'sem senha'}.`;
    $('vagas').replaceChildren(...[1, 4, 2, 5].map(v => { const g = s.gente.find(x => x.vaga === v), t = time(s.liga, v > 2 ? s.b : s.a), li = cria('li'); li.style.setProperty('--c1', t.c1); const n = cria('span', g ? g.nome + (g.vaga === s.eu ? ', você' : '') : 'Computador', g ? '' : 'bot'); li.append(brasao(t, 72), n); return li; }));
    $('trocaTimes').hidden = $('comecaSala').hidden = !s.dono; $('esperaDono').hidden = s.dono;
  }
  $('copiaCodigo').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(salaAtual.codigo); ok = true; } catch {} $('copiaCodigo').textContent = ok ? 'Copiado' : 'Anote o código'; setTimeout(() => $('copiaCodigo').textContent = 'Copiar', 1600); };
  $('trocaTimes').onclick = () => escolher(salaAtual.liga, true); $('comecaSala').onclick = () => rede.manda({ t: 'comecar' });
  function deixar(msg, erro){ salaAtual = null; rede.fechar(); mostra('salaTela', false); mostra('teamMenu', false); menu().then(() => { if (msg) aviso(msg, erro); }); }
  $('sairSala').onclick = () => deixar();
  for (const b of document.querySelectorAll('[data-fecha]')) b.onclick = () => mostra(b.dataset.fecha, false);

  // ---------- configuracoes ----------
  let capturando = null; const ABAS = ['Graf', 'Som', 'Teclas'];
  function aba(n, foca){ capturando = null; for (const k of ABAS){ const on = k === n, b = $('aba' + k); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('painel' + k).hidden = !on; if (on && foca) b.focus(); } if (n === 'Som') sons(); if (n === 'Teclas') teclas(); $('config').querySelector('.caixa').scrollTop = 0; }
  ABAS.forEach((k, i) => { $('aba' + k).onclick = () => aba(k); $('aba' + k).onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const v = ABAS.filter(q => !$('aba' + q).hidden); aba(v[(v.indexOf(k) + d + v.length) % v.length], true); }; });
  // um controle por categoria; ao soltar, toca uma amostra
  function sons(){ $('listaSom').replaceChildren(...CATEGORIAS.map(([k, n, dica]) => { const d = cria('div', null, 'faixa'), l = cria('label', n), v = cria('output', som.vol[k] + '%'), i = cria('input'), s = cria('small', dica); i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = som.vol[k]; i.id = 'som-' + k; l.htmlFor = i.id; const cor = () => i.style.setProperty('--v', i.value + '%'); cor(); i.oninput = () => { som.volume(k, +i.value); v.textContent = i.value + '%'; cor(); }; i.onchange = () => som.amostra(k); d.append(l, v, i, s); return d; })); }
  $('somPadrao').onclick = () => { som.padrao(); sons(); som.amostra('geral'); };
  function grafico(n){ n = Math.max(0, Math.min(4, n)); qualidade(n); try { localStorage.setItem('grafico', n); } catch {} pintaGrafico(); }
  function pintaGrafico(){ const n = nivel(); document.querySelectorAll('.degraus i').forEach((e, i) => e.classList.toggle('on', i <= n)); $('grafNome').textContent = GRAFICOS[n][0]; $('grafTexto').textContent = GRAFICOS[n][1]; $('grafMenos').disabled = n === 0; $('grafMais').disabled = n === 4; }
  $('grafMenos').onclick = () => grafico(nivel() - 1); $('grafMais').onclick = () => grafico(nivel() + 1);
  function teclas(){ $('listaTeclas').replaceChildren(...ACOES.map(([c, n]) => { const d = cria('div'), b = cria('button', capturando === c ? 'Aperte...' : nomeTecla(teclaDe(c)), 'tecla' + (capturando === c ? ' espera' : '')); b.type = 'button'; b.setAttribute('aria-label', `${n}: tecla ${nomeTecla(teclaDe(c))}. Clique para mudar.`); b.onclick = () => { capturando = c; teclas(); $('teclaAviso').textContent = `Aperte a nova tecla para "${n}".`; }; d.append(cria('span', n), b); return d; })); }
  addEventListener('keydown', e => { if (!capturando) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const c = capturando, troca = definir(c, e.code); capturando = null; $('teclaAviso').textContent = troca ? `Essa tecla era de "${troca}", então as duas trocaram.` : 'Tecla salva.'; teclas(); aoMudarTeclas(); }, true);
  $('teclasPadrao').onclick = () => { restaurar(); capturando = null; teclas(); aoMudarTeclas(); $('teclaAviso').textContent = 'Controles de fábrica restaurados.'; };
  function config(v = !$('config').classList.contains('on')){ if (v === $('config').classList.contains('on')) return; capturando = null; $('teclaAviso').textContent = 'Clique em uma tecla para trocar.'; mostra('config', v); $('config').classList.toggle('dentro', dentro()); if (v){ $('sairJogo').textContent = carreira() ? 'Abandonar a partida' : 'Sair para o menu principal'; pintaGrafico(); $('abaTeclas').hidden = dentro(); aba('Graf'); $('fechaConfig').focus({ preventScroll: true }); } else document.activeElement?.blur(); congelar(v); }
  $('abreConfig').onclick = () => config(true); $('fechaConfig').onclick = () => config(false); $('sairJogo').onclick = () => { config(false); if (carreira()) return sairCarreira(); sairDoJogo(); }; $('abreDrib').onclick = () => menuDribles(true);
  function sairDoJogo(){ const on = online(); sair(); if (on) deixar(); else menu(); }
  let nFps = 0, tFps = 0; const fps = dt => { nFps++; tFps += dt; if (tFps > 0.5){ if ($('config').classList.contains('on')) $('fps').textContent = Math.round(nFps/tFps) + ' quadros por segundo'; nFps = tFps = 0; } };
  const mudancas = []; const aoMudarTeclas = () => { mudancas.forEach(f => f()); ajuda(); };
  function ajuda(){ const n = c => nomeTecla(teclaDe(c)); $('ajuda').textContent = `${n('KeyJ')} passe, ${n('KeyK')} chute e segura para bater forte, ${n('KeyL')} carrinho, ${n('ShiftLeft')} + direção drible, ${n('Space')} corre, ${n('KeyC')} câmera, ${n('Escape')} configurações`; } ajuda();

  // ---------- entrada na partida, com a cara de cada liga ----------
  function entrada(liga, A, B){
    const L = LIGAS[liga], e = $('entrada'); e.classList.remove('lpf', 'lbf', 'lfspf'); e.classList.add(liga); e.querySelector('.liga img').src = 'assets/' + liga + '.webp'; e.querySelector('.arte img').src = 'assets/' + liga + '_g.webp'; e.querySelector('.liga h1').textContent = L.sigla; e.querySelector('.liga p').textContent = L.nome;
    e.querySelector('.jogo').replaceChildren(...[A, null, B].map(t => { if (!t) return cria('span', 'x'); const d = cria('div'); d.append(brasao(t, 512), cria('b', t.name), cria('small', t.country)); return d; }));
    const m = L.marcas[Math.random()*L.marcas.length | 0], c = cria('canvas'); c.width = 620; c.height = 140; const g = c.getContext('2d'); g.fillStyle = m.fundo; g.fillRect(0, 0, 620, 140); marca(g, m, 310, 70, 540, 92); $('oferece').replaceChildren(cria('small', 'Oferecimento'), c); progressoEntrada(0, 'Preparando a quadra'); mostra('entrada', true);
  }
  const progressoEntrada = (v, t) => { $('entrada').querySelector('.barraC i').style.transform = `scaleX(${v})`; if (t) $('entradaTexto').textContent = t; };

  // ---------- placares: LPF no topo, LBF no canto ----------
  let br = false; const pontos = q => '<i></i>'.repeat(q);
  function placar(A, B, liga){ br = liga === 'lbf'; const vz = liga === 'lfspf'; $('hud').classList.toggle('on', liga === 'lpf'); $('hudVz').classList.toggle('on', vz); if (vz) [['A', A], ['B', B]].forEach(([k, t]) => { $('vz' + k).querySelector('span').replaceChildren(brasao(t, 220)); $('vz' + k).querySelector('b').textContent = t.name; $('vz' + k).querySelector('em').innerHTML = '<i></i>'.repeat(4); }); $('hudBr').classList.toggle('on', br); [['A', A], ['B', B]].forEach(([k, t]) => { $('tn' + k).textContent = $('br' + k).querySelector('b').textContent = t.short; const claro = c => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16) > 640; $('lado' + k).querySelector('i').style.background = claro(t.c1) ? t.c2 : t.c1; $('br' + k).querySelector('i').style.background = `linear-gradient(90deg,${t.c1} 0 33%,${t.c2} 33% 67%,${t.c1} 67%)`; $('f' + k).innerHTML = $('bf' + k).innerHTML = pontos(4); }); }
  return {
    mostra, cria, menu, sala, deixar, aviso, config, entrada, progressoEntrada, placar, fps, brasao, mudancas, nome, get salaAtual(){ return salaAtual; }, get configAberta(){ return $('config').classList.contains('on'); },
    erro(msg, senha){ if ($('criarTela').classList.contains('on')) $('salaErro').textContent = msg; else { aviso(msg, true); if (senha) $('senha').focus(); } },
    abertura(v, t){ $('abertura').querySelector('.barraC i').style.transform = `scaleX(${v})`; $('abPorc').textContent = Math.round(v*100) + '%'; if (t) $('abTexto').textContent = t; },
    pronto(){ const a = $('abertura'); if (!a.classList.contains('on')) return; menu(); a.classList.add('sai'); setTimeout(() => a.classList.remove('on', 'sai'), 450); },
    falhou(tentar){ $('abTexto').textContent = 'Não consegui carregar o jogo'; const b = $('tentarDeNovo'); b.style.display = 'block'; b.onclick = () => { b.style.display = 'none'; tentar(); }; },
    fecharEntrada(){ mostra('entrada', false); }, gols(a, b){ $('sa').textContent = $('brA').querySelector('span').textContent = a; $('sb').textContent = $('brB').querySelector('span').textContent = b; $('vzP').querySelector('i').textContent = a; $('vzP').querySelector('b').textContent = b; }, relogio(t){ $('clock').textContent = $('brT').textContent = $('vzT').textContent = t; },
    faltas(f){ ['A', 'B'].forEach((k, i) => { for (const id of ['f', 'bf']) $(id + k).querySelectorAll('i').forEach((q, j) => q.classList.toggle('on', j < f[i])); $('vz' + k).querySelectorAll('em i').forEach((q, j) => q.classList.toggle('on', j < f[i])); }); },
    fim({ A, B, a, b, eu, liga, denovo }){ const c = $('fim').querySelector('.caixa'); c.classList.remove('lpf', 'lbf', 'lfspf'); c.classList.add(liga); const meu = eu ? b - a : a - b; $('fimTitulo').textContent = meu > 0 ? 'Vitória!' : meu < 0 ? 'Fim de jogo: derrota' : 'Fim de jogo: empate'; const lado = t => { const d = cria('div'); d.append(brasao(t), cria('p', t.name)); return d; }; $('fim').querySelector('.res').replaceChildren(lado(A), cria('strong', `${a} x ${b}`), lado(B)); const n = $('denovo'); n.hidden = !denovo; n.textContent = salaAtual ? 'Voltar para a sala' : 'Jogar de novo'; n.onclick = () => { mostra('fim', false); denovo(); }; $('fimSair').onclick = () => { mostra('fim', false); sairDoJogo(); }; mostra('fim', true); }
  };
}
