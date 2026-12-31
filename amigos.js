// Amigos: cada pessoa tem um codigo que sai de uma chave secreta guardada no navegador. A lista fica com cada um; o servidor so apresenta quem esta online.
import { conectar as tomada } from './rede.js';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', TAM = 10, MAX = 100;
const $ = id => document.getElementById(id), cria = (tag, texto, classe) => { const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (classe) e.className = classe; return e; };
const limpa = t => String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), valido = c => typeof c === 'string' && c.length === TAM && [...c].every(x => LETRAS.includes(x)), bonito = c => c.slice(0, 5) + '-' + c.slice(5), curto = n => String(n ?? '').slice(0, 12);
export function criarAmigos({ nome, sala, chamarParaSala, entrar, abrir }){
  let D = { chave: '', amigos: [], enviados: [], recebidos: [], recusados: [] }; try { const g = JSON.parse(localStorage.getItem('amigos') || 'null'); if (g && /^[0-9a-f]{32}$/.test(g.chave)){ const l = v => (Array.isArray(v) ? v : []).filter(x => valido(x?.c)).slice(0, MAX).map(x => ({ c: x.c, nome: curto(x.nome) })); D = { chave: g.chave, amigos: l(g.amigos), enviados: l(g.enviados), recebidos: l(g.recebidos), recusados: (Array.isArray(g.recusados) ? g.recusados : []).filter(valido).slice(-MAX) }; } } catch {}
  if (!D.chave) D.chave = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  let ws = null, meu = '', ligado = false, espera = 4000, volta = 0, estado = '', nomeEnv = '', convite = null, tira = null; const online = new Map();
  const grava = () => { try { localStorage.setItem('amigos', JSON.stringify(D)); } catch {} }, manda = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); }, so = l => l.map(x => x.c), tem = (l, c) => l.some(x => x.c === c), sem = (l, c) => l.filter(x => x.c !== c);
  grava(); const mudou = () => { grava(); manda({ t: 'lista', amigos: so(D.amigos), enviados: so(D.enviados) }); pinta(); }, diz = (t, erro) => { $('amAviso').textContent = t; $('amAviso').classList.toggle('erro', !!erro); };
  // o mesmo calculo do servidor, para mostrar o codigo mesmo sem conexao
  crypto.subtle?.digest('SHA-256', new TextEncoder().encode('sf:' + D.chave)).then(h => { meu ||= [...new Uint8Array(h)].slice(0, TAM).map(b => LETRAS[b & 31]).join(''); pinta(); }).catch(() => {});
  const agora = () => document.body.classList.contains('playing') ? 'jogando' : sala() ? 'sala' : 'menu';

  const CHEGA = {
    ola(m){ meu = m.codigo; espera = 4000; pinta(); },
    pedido(m){ if (tem(D.amigos, m.de) || D.recusados.includes(m.de) || tem(D.recebidos, m.de) || D.recebidos.length >= 30) return; D.recebidos.push({ c: m.de, nome: curto(m.nome) }); grava(); pinta(); },
    aceitou(m){ if (!tem(D.enviados, m.de)) return; D.enviados = sem(D.enviados, m.de); D.recebidos = sem(D.recebidos, m.de); if (!tem(D.amigos, m.de)) D.amigos.push({ c: m.de, nome: curto(m.nome) }); mudou(); diz(`${curto(m.nome)} agora é seu amigo.`); },
    ele(m){ const a = D.amigos.find(x => x.c === m.de); if (!a) return; if (m.estado === 'fora') online.delete(m.de); else online.set(m.de, m.estado); if (m.nome && m.nome !== a.nome){ a.nome = curto(m.nome); grava(); } pinta(); },
    convite(m){ const a = D.amigos.find(x => x.c === m.de); if (!a) return; convite = { sala: String(m.sala), nome: a.nome, liga: String(m.liga).toUpperCase(), ate: Date.now() + 120000 }; mostraConvite(); },
    convidado(m){ const a = D.amigos.find(x => x.c === m.de); diz(m.ok ? `Convite enviado para ${a?.nome || 'seu amigo'}.` : 'Não deu para enviar o convite agora.', !m.ok); }
  };
  function conectar(){
    if (ws || !ligado) return; clearTimeout(volta); let este; try { este = ws = tomada(() => $('amigosTela').classList.contains('on') || convite ? 4000 : D.amigos.length || D.enviados.length ? 15000 : 30000); } catch { return; }
    este.onopen = () => { estado = agora(); nomeEnv = nome(); manda({ t: 'ola', chave: D.chave, nome: nomeEnv, amigos: so(D.amigos), enviados: so(D.enviados), estado }); pinta(); };
    este.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (este === ws && m && Object.hasOwn(CHEGA, m.t)) CHEGA[m.t](m); };
    este.onclose = () => { if (este !== ws) return; ws = null; online.clear(); pinta(); if (ligado) volta = setTimeout(conectar, espera); espera = Math.min(60000, espera*2); };
  }
  setInterval(() => { if (ws?.readyState === 1){ const e = agora(), n = nome(); if (e !== estado || n !== nomeEnv){ estado = e; nomeEnv = n; manda({ t: 'estado', estado: e, nome: n }); pinta(); } } mostraConvite(); }, 1200);

  function pedir(c, quem = ''){
    c = limpa(c); if (!valido(c)) return diz('Esse código não existe. Ele tem 10 letras e números.', true); if (c === meu) return diz('Esse é o seu próprio código.', true); if (tem(D.amigos, c)) return diz('Vocês já são amigos.');
    if (tem(D.recebidos, c)) return aceitar(c); if (tem(D.enviados, c)) return diz('Você já mandou um pedido para essa pessoa.'); if (D.amigos.length + D.enviados.length >= MAX) return diz('Sua lista está cheia.', true);
    D.recusados = D.recusados.filter(x => x !== c); D.enviados.push({ c, nome: curto(quem) }); $('amCodigo').value = ''; diz(ws?.readyState === 1 ? 'Pedido enviado. Se a pessoa estiver fora, ele chega quando vocês dois estiverem online.' : 'Pedido guardado. Ele será enviado quando o online estiver disponível.'); mudou();
  }
  function aceitar(c){ const p = D.recebidos.find(x => x.c === c); if (!p) return; D.recebidos = sem(D.recebidos, c); D.enviados = sem(D.enviados, c); if (!tem(D.amigos, c)) D.amigos.push(p); mudou(); diz(`${p.nome} agora é seu amigo.`); }
  function recusar(c){ D.recebidos = sem(D.recebidos, c); D.recusados.push(c); mudou(); }
  function remover(c){ if (tira !== c){ tira = c; pinta(); setTimeout(() => { if (tira === c){ tira = null; pinta(); } }, 4000); return; } tira = null; online.delete(c); D.amigos = sem(D.amigos, c); mudou(); diz('Amigo removido.'); }
  const convidar = c => { if (sala()) manda({ t: 'convidar', para: c, sala: sala().codigo }); else { diz('Criando a sala...'); chamarParaSala(cod => manda({ t: 'convidar', para: c, sala: cod })); } };

  const botao = (t, f, cls = 'fraco', rot) => { const b = cria('button', t, 'bt ' + cls); b.type = 'button'; b.onclick = f; if (rot) b.setAttribute('aria-label', rot); return b; }, linha = (x, txt, on, ...bs) => { const li = cria('li', null, on ? 'on' : ''), d = cria('div'); d.append(cria('b', x.nome || bonito(x.c)), cria('small', txt)); li.append(cria('i'), d, ...bs); return li; };
  const TXT = { menu: 'Online', sala: 'Em uma sala', jogando: 'Jogando agora' };
  function pinta(){
    const n = D.recebidos.length, on = D.amigos.filter(a => online.has(a.c)).length, b = $('abreAmigos'); b.replaceChildren('Amigos', ...(n ? [cria('i', String(n), 'novo')] : on ? [cria('i', String(on))] : [])); b.setAttribute('aria-label', `Amigos: ${on} online${n ? `, ${n} ${n > 1 ? 'pedidos' : 'pedido'}` : ''}`);
    if (!$('amigosTela').classList.contains('on')) return; const vivo = ws?.readyState === 1; $('amMeu').textContent = meu ? bonito(meu) : '...'; $('amEstado').textContent = vivo ? 'Mande esse código para os amigos.' : 'O online não está disponível aqui. Você pode guardar códigos, e os pedidos saem quando ele voltar.';
    const foco = document.activeElement?.getAttribute?.('aria-label'); $('amPedidos').replaceChildren(...D.recebidos.map(x => linha(x, 'Quer ser seu amigo', false, botao('Aceitar', () => aceitar(x.c), '', `Aceitar ${x.nome}`), botao('Recusar', () => recusar(x.c), 'fraco', `Recusar ${x.nome}`)))); $('amPedidosT').hidden = !n;
    const l = [...D.amigos].sort((a, c) => online.has(c.c) - online.has(a.c) || a.nome.localeCompare(c.nome)); $('amLista').replaceChildren(...l.map(x => { const e = online.get(x.c); return linha(x, e ? TXT[e] || 'Online' : 'Fora do jogo', !!e, e && e !== 'jogando' ? botao(sala() ? 'Chamar' : 'Jogar junto', () => convidar(x.c), '', `Chamar ${x.nome}`) : '', botao(tira === x.c ? 'Remover mesmo?' : 'Remover', () => remover(x.c), tira === x.c ? 'sai' : 'fraco', `Remover ${x.nome}`)); }), ...D.enviados.map(x => linha(x, 'Pedido enviado', false, botao('Cancelar', () => { D.enviados = sem(D.enviados, x.c); mudou(); }, 'fraco', `Cancelar pedido ${bonito(x.c)}`))));
    if (!l.length && !D.enviados.length) $('amLista').append(cria('li', 'Sua lista está vazia. Peça o código de um amigo e adicione acima.', 'vazio')); if (foco) [...$('amigosTela').querySelectorAll('button')].find(q => q.getAttribute('aria-label') === foco)?.focus({ preventScroll: true });
  }
  function mostraConvite(){ if (convite && Date.now() > convite.ate) convite = null; const v = !!convite && agora() !== 'jogando' && !document.querySelector('#entrada.on,#abertura.on'); $('convite').classList.toggle('on', v); if (v) $('conviteTxt').textContent = `${convite.nome} chamou você para uma sala da ${convite.liga}`; }
  $('conviteSim').onclick = () => { const c = convite; convite = null; mostraConvite(); if (c){ $('amigosTela').classList.remove('on'); entrar(c.sala); } }; $('conviteNao').onclick = () => { convite = null; mostraConvite(); };
  function mostra(v = true){ $('amigosTela').classList.toggle('on', v); if (v){ abrir?.(); diz(''); pinta(); $('amCodigo').focus({ preventScroll: true }); } }
  $('abreAmigos').onclick = $('salaAmigos').onclick = () => mostra(); $('formAmigo').onsubmit = e => { e.preventDefault(); pedir($('amCodigo').value); };
  $('amCopia').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(bonito(meu)); ok = true; } catch {} $('amCopia').textContent = ok ? 'Copiado' : 'Anote o código'; setTimeout(() => $('amCopia').textContent = 'Copiar', 1600); }; pinta();
  return { chave: D.chave, pedir(c, n){ mostra(); pedir(c, n); }, conhece: c => c === meu || tem(D.amigos, c) || tem(D.enviados, c), pinta, ligar(v){ ligado = v; if (v) conectar(); } };
}
