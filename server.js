const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/index.html': ['index.html', 'text/html; charset=utf-8'], };
const JS = 'text/javascript; charset=utf-8';
for (const [f, tipo] of [['animacoes.js', JS], ['arena.js', JS], ['cenas.js', JS], ['marcas.js', JS], ['torcida.js', JS], ['exterior.js', JS], ['arbitro.js', JS], ['dribles.js', JS], ['passos.js', JS], ['equipe.js', JS], ['otimizar.js', JS], ['ligabr.js', JS], ['controles.js', JS], ['interface.js', JS], ['rede.js', JS], ['direto.js', JS], ['amigos.js', JS], ['som.js', JS], ['personagem.js', JS], ['carreira.js', JS], ['ligafavela.js', JS], ['quadra.js', JS], ['goleiro.js', JS], ['penaltis.js', JS], ['carreiratela.js', JS], ['jogocarreira.js', JS], ['interface.css', 'text/css; charset=utf-8'], ['carreira.css', 'text/css; charset=utf-8'], ['bolalpf.js', JS], ['comemoracoes.js', JS], ['pessoas3d.js', JS], ['texturas.js', JS], ['realismo.js', JS], ...['EffectComposer', 'RenderPass', 'UnrealBloomPass', 'OutputPass', 'ShaderPass', 'MaskPass', 'Pass'].map(n => ['lib/postprocessing/' + n + '.js', JS]), ...['CopyShader', 'LuminosityHighPassShader', 'OutputShader'].map(n => ['lib/shaders/' + n + '.js', JS]), ['lib/three.module.js', JS], ['lib/GLTFLoader.js', JS], ['lib/BufferGeometryUtils.js', JS], ['lib/SkeletonUtils.js', JS],
  ['assets/jogador.glb', 'model/gltf-binary'], ['assets/rosto.webp', 'image/webp'], ['assets/rosto_relevo.webp', 'image/webp'], ['assets/fonte.woff2', 'font/woff2'], ['assets/lpf.webp', 'image/webp'], ['assets/lbf.webp', 'image/webp'], ['assets/lbf_g.webp', 'image/webp'], ['assets/lfspf.webp', 'image/webp'], ['assets/lfspf_g.webp', 'image/webp'], ['assets/street.webp', 'image/webp'], ['assets/icone.png', 'image/png'], ['assets/lpf_g.webp', 'image/webp'], ['assets/bola.glb', 'model/gltf-binary'], ['assets/torcedor.glb', 'model/gltf-binary'], ['assets/corpo.webp', 'image/webp'], ['assets/cabelo.webp', 'image/webp'], ['assets/relevo.webp', 'image/webp']]) FILES['/' + f] = [f, tipo];
for (const n of ['burburinho', 'animada', 'canto1', 'canto2', 'canto3', 'canto4', 'canto5', 'canto6', 'bateria', 'gol', 'quase', 'vaia', 'ole', 'aplauso']) FILES[`/assets/som/${n}.mp3`] = [`assets/som/${n}.mp3`, 'audio/mpeg'];
for (const n of ['chute', 'passe', 'toque', 'quique', 'trave', 'rede', 'luva', 'carrinho', 'tenis1', 'tenis2', 'tenis3', 'apito', 'apitoFim']) FILES[`/assets/som/${n}.wav`] = [`assets/som/${n}.wav`, 'audio/wav'];
FILES['/assets/fonte-licenca.txt'] = ['assets/fonte-licenca.txt', 'text/plain; charset=utf-8'];
for (const n of ['LICENCA.txt', 'GPL-2.txt']) FILES['/assets/som/' + n] = ['assets/som/' + n, 'text/plain; charset=utf-8'];
FILES['/assets/musica.mp3'] = ['assets/musica.mp3', 'audio/mpeg'];
// arquivos ficam na memoria, comprimidos uma vez. A etiqueta sai do conteudo: depois de uma atualizacao, o navegador so baixa de novo o que mudou
const memoria = new Map(), ler = nome => { if (!memoria.has(nome)){ const p = fs.promises.readFile(path.join(__dirname, nome)).then(cru => ({ cru, gz: null, tag: crypto.createHash('sha256').update(cru).digest('base64url').slice(0, 22) })); memoria.set(nome, p); p.catch(() => memoria.delete(nome)); } return memoria.get(nome); };
const comprimir = a => a.gz ||= new Promise((ok, erro) => zlib.gzip(a.cru, { level: 9 }, (e, x) => e ? erro(e) : ok(x)));
async function servir(req, res, [nome, tipo]){
  let a; try { a = await ler(nome); } catch { res.writeHead(404); return res.end('arquivo ausente'); }
  const gz = /text|javascript|gltf/.test(tipo) && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), tag = `"${a.tag}${gz ? '-g' : ''}"`, cab = { 'Content-Type': tipo, ETag: tag, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
  if ((req.headers['if-none-match'] || '').split(/,\s*/).some(t => t.replace(/^W\//, '') === tag)){ res.writeHead(304, cab); return res.end(); }
  const audio = tipo.startsWith('audio/'); if (audio) cab['Accept-Ranges'] = 'bytes'; const r = audio && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');      // o Safari so toca musica se puder pedir pedacos
  if (r && (r[1] || r[2])){ const n = a.cru.length, de = r[1] ? +r[1] : Math.max(0, n - +r[2]), ate = r[1] && r[2] ? Math.min(n - 1, +r[2]) : n - 1; if (de > ate){ res.writeHead(416, { 'Content-Range': 'bytes */' + n }); return res.end(); } res.writeHead(206, { ...cab, 'Content-Range': `bytes ${de}-${ate}/${n}`, 'Content-Length': ate - de + 1 }); return res.end(a.cru.subarray(de, ate + 1)); }
  const d = gz ? await comprimir(a) : a.cru; if (gz) cab['Content-Encoding'] = 'gzip'; cab['Content-Length'] = d.length; res.writeHead(200, cab); res.end(d);
}
// ---------- salas online ----------
// Quem cria a sala roda a partida no proprio navegador; o servidor so guarda as salas e repassa as mensagens.
const MAX_SALAS = 500, SALAS_POR_REDE = 40, CONEXOES_POR_REDE = 300, VAGAS = [1, 4, 2, 5, 0, 3], LIGAS = ['lpf', 'lbf', 'lfspf'], LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const salas = new Map();
const limpo = (t, n) => (typeof t === 'string' || typeof t === 'number' ? String(t) : '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const novoCodigo = () => { let c; do c = Array.from({ length: 5 }, () => LETRAS[crypto.randomInt(LETRAS.length)]).join(''); while (salas.has(c)); return c; };
const igual = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());
const manda = (ws, o) => { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const aparencia = a => a && typeof a === 'object' && JSON.stringify(a).length < 1500 ? a : null;      // cada navegador confere os valores antes de usar
const lista = s => [...s.gente].map(([ws, g]) => ({ vaga: g.vaga, nome: g.nome, ap: g.ap, quem: g.quem, dono: ws === s.dono }));
const avisa = s => { for (const [ws, g] of s.gente) manda(ws, { t: 'sala', codigo: s.codigo, nome: s.nome, liga: s.liga, a: s.a, b: s.b, publica: s.publica, senha: !!s.senha, jogando: s.jogando, eu: g.vaga, dono: ws === s.dono, gente: lista(s) }); };
const abertas = () => [...salas.values()].filter(s => s.publica && !s.jogando && s.gente.size < VAGAS.length).slice(0, 50).map(s => ({ codigo: s.codigo, nome: s.nome, liga: s.liga, gente: s.gente.size, max: VAGAS.length, senha: !!s.senha }));

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0]; if (url === '/salas'){ res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ online: true, salas: abertas() })); }
  const f = FILES[url];
  if (!f){ res.writeHead(404); return res.end('nao encontrado'); }
  servir(req, res, f).catch(() => { if (!res.headersSent) res.writeHead(500); res.end(); });
});
const wss = new WebSocketServer({ server, maxPayload: 16384 });

function sair(ws){
  const s = ws.sala; if (!s) return; ws.sala = null; const g = s.gente.get(ws); s.gente.delete(ws);
  if (ws === s.dono || !s.gente.size){ for (const o of s.gente.keys()){ o.sala = null; manda(o, { t: 'fechou' }); } salas.delete(s.codigo); return; }
  if (s.jogando) manda(s.dono, { t: 'saiu', vaga: g.vaga }); avisa(s);
}
// ---------- amigos ----------
// O codigo sai da chave secreta de cada navegador, entao ninguem se passa por outra pessoa e o servidor nao guarda cadastro.
const presentes = new Map();                                  // codigo -> conexoes abertas
const codigoDe = k => typeof k === 'string' && /^[0-9a-f]{32}$/.test(k) ? [...crypto.createHash('sha256').update('sf:' + k).digest()].slice(0, 10).map(b => LETRAS[b & 31]).join('') : null;
const codigos = l => new Set((Array.isArray(l) ? l : []).slice(0, 100).filter(c => typeof c === 'string' && /^[A-Z2-9]{10}$/.test(c))), ESTADOS = ['menu', 'sala', 'jogando'], amigosDe = (a, b) => a.amigos.has(b.quem) && b.amigos.has(a.quem);
const conexoes = c => presentes.get(c) || [], pode = (ws, custo = 1) => { const t = Date.now(); ws.folego = Math.min(20, (ws.folego ?? 20) + (t - (ws.folegoT || t))/500); ws.folegoT = t; if (ws.folego < custo) return false; ws.folego -= custo; return true; };
function cruzar(x, y){                                        // entrega pedidos e aceites; so mostra presenca quando os dois se tem na lista
  if (x.quem === y.quem) return; for (const [a, b] of [[x, y], [y, x]]) if (a.enviados.has(b.quem) && !a.amigos.has(b.quem)) manda(...(b.amigos.has(a.quem) || b.enviados.has(a.quem) ? [a, { t: 'aceitou', de: b.quem, nome: b.nome }] : [b, { t: 'pedido', de: a.quem, nome: a.nome }]));
  if (amigosDe(x, y)) for (const [a, b] of [[x, y], [y, x]]) manda(a, { t: 'ele', de: b.quem, nome: b.nome, estado: b.estado });
}
const contar = (ws, estado) => { for (const c of ws.amigos) for (const o of conexoes(c)) if (o.amigos.has(ws.quem)) manda(o, { t: 'ele', de: ws.quem, nome: ws.nome, estado }); };
function sumir(ws){ if (!ws.quem) return; const s = presentes.get(ws.quem); s?.delete(ws); if (!s?.size){ presentes.delete(ws.quem); contar(ws, 'fora'); } }
const ACOES = {
  ola(ws, m){ const c = codigoDe(m.chave); if (!c || ws.quem || ws.sala || conexoes(c).size >= 6) return; ws.quem = c; ws.nome = limpo(m.nome, 12) || 'Jogador'; ws.amigos = codigos(m.amigos); ws.enviados = codigos(m.enviados); ws.estado = ESTADOS.includes(m.estado) ? m.estado : 'menu'; if (!presentes.has(c)) presentes.set(c, new Set()); presentes.get(c).add(ws); manda(ws, { t: 'ola', codigo: c }); for (const l of presentes.values()) for (const o of l) cruzar(ws, o); },
  lista(ws, m){ if (!ws.quem || !pode(ws)) return; const antes = ws.amigos; ws.amigos = codigos(m.amigos); ws.enviados = codigos(m.enviados); for (const c of antes) if (!ws.amigos.has(c)) for (const o of conexoes(c)) if (o.amigos.has(ws.quem)) manda(o, { t: 'ele', de: ws.quem, nome: ws.nome, estado: 'fora' }); for (const c of new Set([...ws.amigos, ...ws.enviados])) for (const o of conexoes(c)) cruzar(ws, o); },
  estado(ws, m){ if (!ws.quem || !pode(ws)) return; ws.nome = limpo(m.nome, 12) || 'Jogador'; if (ESTADOS.includes(m.estado)) ws.estado = m.estado; contar(ws, ws.estado); },
  convidar(ws, m){ if (!ws.quem || !pode(ws, 3)) return; const s = salas.get(limpo(m.sala, 8)), para = limpo(m.para, 10), l = [...conexoes(para)].filter(o => amigosDe(ws, o)), ok = !!s && !s.jogando && l.length > 0 && s.convidados.size < 50 && [...s.gente.values()].some(g => g.quem === ws.quem); if (ok){ s.convidados.add(para); for (const o of l) manda(o, { t: 'convite', de: ws.quem, sala: s.codigo, liga: s.liga }); } manda(ws, { t: 'convidado', de: para, ok }); },
  criar(ws, m){
    if (ws.sala) return; if (salas.size >= MAX_SALAS) return manda(ws, { t: 'erro', msg: 'O servidor está cheio. Tente daqui a pouco.' });
    if (ws.rede && [...salas.values()].filter(s => s.dono.rede === ws.rede).length >= SALAS_POR_REDE) return manda(ws, { t: 'erro', msg: 'Há salas demais abertas na sua rede. Tente daqui a pouco.' });
    const nome = limpo(m.eu, 12) || 'Jogador', s = { codigo: novoCodigo(), nome: limpo(m.nome, 24) || 'Sala de ' + nome, liga: LIGAS.includes(m.liga) ? m.liga : 'lpf', a: limpo(m.a, 12), b: limpo(m.b, 12), publica: !!m.publica, senha: limpo(m.senha, 20), dono: ws, gente: new Map([[ws, { vaga: VAGAS[0], nome, ap: aparencia(m.ap), quem: codigoDe(m.chave) }]]), jogando: false, convidados: new Set() };
    salas.set(s.codigo, s); ws.sala = s; avisa(s);
  },
  entrar(ws, m){
    if (ws.sala) return; if ((ws.erros || 0) >= 6) return manda(ws, { t: 'erro', msg: 'Muitas tentativas. Recarregue a página.' }); const s = salas.get(limpo(m.codigo, 8).toUpperCase());
    if (!s){ ws.erros = (ws.erros || 0) + 1; return manda(ws, { t: 'erro', msg: 'Não achei essa sala. Confira o código.' }); }
    const quem = codigoDe(m.chave); if (s.senha && !(quem && s.convidados.has(quem)) && !igual(s.senha, limpo(m.senha, 20))){ ws.erros = (ws.erros || 0) + 1; return manda(ws, { t: 'erro', msg: m.senha ? 'Senha errada.' : 'Essa sala pede senha.', senha: true }); }
    if (s.jogando) return manda(ws, { t: 'erro', msg: 'A partida dessa sala já começou.' }); const usadas = lista(s).map(g => g.vaga), vaga = VAGAS.find(v => !usadas.includes(v)); if (vaga === undefined) return manda(ws, { t: 'erro', msg: 'A sala está cheia.' });
    let nome = limpo(m.eu, 12) || 'Jogador'; s.gente.set(ws, { vaga, nome, ap: aparencia(m.ap), quem }); ws.sala = s; avisa(s);
  },
  times(ws, m){ const s = ws.sala; if (!s || s.dono !== ws || s.jogando) return; s.a = limpo(m.a, 12); s.b = limpo(m.b, 12); avisa(s); },
  vaga(ws, m){ const s = ws.sala, v = Number(m.vaga); if (!s || s.jogando || !VAGAS.includes(v) || lista(s).some(g => g.vaga === v)) return; s.gente.get(ws).vaga = v; avisa(s); },      // 0 e 3 sao os goleiros
  comecar(ws){ const s = ws.sala; if (!s || s.dono !== ws || s.jogando) return; s.jogando = true; for (const [o, g] of s.gente) manda(o, { t: 'comecar', liga: s.liga, a: s.a, b: s.b, eu: g.vaga, dono: o === ws, gente: lista(s) }); },
  voltar(ws){ const s = ws.sala; if (!s || s.dono !== ws) return; s.jogando = false; for (const o of s.gente.keys()) if (o !== ws) manda(o, { t: 'voltar' }); avisa(s); },
  sair
};
wss.on('connection', (ws, req) => {
  ws.rede = req.headers['x-real-ip'] || ''; ws.on('error', () => {}); if (ws.rede){ let n = 0; for (const o of wss.clients) if (o.rede === ws.rede) n++; if (n > CONEXOES_POR_REDE) return ws.terminate(); }      // um computador sozinho nao ocupa o servidor todo
  ws.vivo = true; ws.on('pong', () => { ws.vivo = true; }); let conta = 0, seg = 0;
  ws.on('message', raw => { try { receber(raw); } catch (e){ console.error('mensagem recusada:', e.message); } });      // mensagem malformada nunca derruba o servidor
  const receber = raw => {
    const agora = Date.now()/1000 | 0; if (agora !== seg){ seg = agora; conta = 0; } if (++conta > 150) return; const txt = raw.toString(), s = ws.sala;
    if (txt.startsWith('{"t":"q"')){ if (s && s.dono === ws && s.jogando) for (const o of s.gente.keys()) if (o !== ws && o.bufferedAmount < 262144) manda(o, txt); return; }      // foto da partida: repassa sem abrir
    let m; try { m = JSON.parse(txt); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'in' || m.t === 'pronto'){ if (s && s.dono !== ws && s.jogando) manda(s.dono, { ...m, vaga: s.gente.get(ws).vaga }); return; }
    if (m.t === 'vai'){ if (s && s.dono === ws) for (const o of s.gente.keys()) if (o !== ws) manda(o, { t: 'vai' }); return; }
    if (typeof m.t === 'string' && Object.hasOwn(ACOES, m.t)) ACOES[m.t](ws, m);
  };
  ws.on('close', () => { sair(ws); sumir(ws); });
});
setInterval(() => { for (const ws of wss.clients){ if (!ws.vivo){ ws.terminate(); continue; } ws.vivo = false; ws.ping(); } }, 20000).unref();

process.on('uncaughtException', e => console.error('erro inesperado:', e)); process.on('unhandledRejection', e => console.error('erro inesperado:', e));
server.on('error', e => { console.error('o servidor nao abriu:', e.message); process.exit(1); });
server.listen(process.env.PORT || 3000, () => console.log('Street Futsal rodando'));
