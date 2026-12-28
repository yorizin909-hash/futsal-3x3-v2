const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/index.html': ['index.html', 'text/html; charset=utf-8'], };
const JS = 'text/javascript; charset=utf-8';
for (const [f, tipo] of [['animacoes.js', JS], ['arena.js', JS], ['cenas.js', JS], ['marcas.js', JS], ['torcida.js', JS], ['exterior.js', JS], ['arbitro.js', JS], ['dribles.js', JS], ['passos.js', JS], ['equipe.js', JS], ['otimizar.js', JS], ['ligabr.js', JS], ['controles.js', JS], ['interface.js', JS], ['rede.js', JS], ['som.js', JS], ['personagem.js', JS], ['carreira.js', JS], ['ligafavela.js', JS], ['quadra.js', JS], ['goleiro.js', JS], ['carreiratela.js', JS], ['jogocarreira.js', JS], ['interface.css', 'text/css; charset=utf-8'], ['carreira.css', 'text/css; charset=utf-8'], ['bolalpf.js', JS], ['comemoracoes.js', JS], ['pessoas3d.js', JS], ['texturas.js', JS], ['realismo.js', JS], ...['EffectComposer', 'RenderPass', 'UnrealBloomPass', 'OutputPass', 'ShaderPass', 'MaskPass', 'Pass'].map(n => ['lib/postprocessing/' + n + '.js', JS]), ...['CopyShader', 'LuminosityHighPassShader', 'OutputShader'].map(n => ['lib/shaders/' + n + '.js', JS]), ['lib/three.module.js', JS], ['lib/GLTFLoader.js', JS], ['lib/BufferGeometryUtils.js', JS], ['lib/SkeletonUtils.js', JS],
  ['assets/jogador.glb', 'model/gltf-binary'], ['assets/rosto.webp', 'image/webp'], ['assets/rosto_relevo.webp', 'image/webp'], ['assets/fonte.woff2', 'font/woff2'], ['assets/lpf.webp', 'image/webp'], ['assets/lbf.webp', 'image/webp'], ['assets/lbf_g.webp', 'image/webp'], ['assets/lfspf.webp', 'image/webp'], ['assets/lfspf_g.webp', 'image/webp'], ['assets/street.webp', 'image/webp'], ['assets/icone.png', 'image/png'], ['assets/lpf_g.webp', 'image/webp'], ['assets/bola.glb', 'model/gltf-binary'], ['assets/torcedor.glb', 'model/gltf-binary'], ['assets/corpo.webp', 'image/webp'], ['assets/cabelo.webp', 'image/webp'], ['assets/relevo.webp', 'image/webp']]) FILES['/' + f] = [f, tipo];
for (const n of ['burburinho', 'animada', 'canto1', 'canto2', 'canto3', 'canto4', 'canto5', 'canto6', 'bateria', 'gol', 'quase', 'vaia', 'ole', 'aplauso']) FILES[`/assets/som/${n}.mp3`] = [`assets/som/${n}.mp3`, 'audio/mpeg'];
for (const n of ['chute', 'passe', 'toque', 'quique', 'trave', 'rede', 'luva', 'carrinho', 'tenis1', 'tenis2', 'tenis3', 'apito', 'apitoFim']) FILES[`/assets/som/${n}.wav`] = [`assets/som/${n}.wav`, 'audio/wav'];
FILES['/assets/fonte-licenca.txt'] = ['assets/fonte-licenca.txt', 'text/plain; charset=utf-8'];
for (const n of ['LICENCA.txt', 'GPL-2.txt']) FILES['/assets/som/' + n] = ['assets/som/' + n, 'text/plain; charset=utf-8'];
FILES['/assets/musica.mp3'] = ['assets/musica.mp3', 'audio/mpeg'];
// arquivos ficam na memoria, comprimidos uma vez; o navegador reaproveita a copia enquanto ela nao mudar
const memoria = new Map();
function servir(req, res, [nome, tipo]){
  const local = path.join(__dirname, nome);
  fs.stat(local, (err, st) => {
    if (err){ res.writeHead(404); return res.end('arquivo ausente'); }
    const tag = '"' + st.size.toString(36) + '-' + Math.round(st.mtimeMs).toString(36) + '"', cab = { 'Content-Type': tipo, ETag: tag, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === tag){ res.writeHead(304, cab); return res.end(); }
    const gz = /text|javascript|gltf/.test(tipo) && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), chave = nome + tag + gz, pronto = d => { if (gz) cab['Content-Encoding'] = 'gzip'; cab['Content-Length'] = d.length; res.writeHead(200, cab); res.end(d); };
    if (memoria.has(chave)) return pronto(memoria.get(chave));
    fs.readFile(local, (e, d) => { if (e){ res.writeHead(404); return res.end('arquivo ausente'); } const guarda = x => { memoria.set(chave, x); pronto(x); }; gz ? zlib.gzip(d, { level: 9 }, (e2, x) => e2 ? (res.writeHead(500), res.end()) : guarda(x)) : guarda(d); });
  });
}
// ---------- salas online ----------
// Quem cria a sala roda a partida no proprio navegador; o servidor so guarda as salas e repassa as mensagens.
const MAX_SALAS = 200, VAGAS = [1, 4, 2, 5, 0, 3], LIGAS = ['lpf', 'lbf', 'lfspf'], LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const salas = new Map();
const limpo = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const novoCodigo = () => { let c; do c = Array.from({ length: 5 }, () => LETRAS[crypto.randomInt(LETRAS.length)]).join(''); while (salas.has(c)); return c; };
const igual = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());
const manda = (ws, o) => { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const aparencia = a => a && typeof a === 'object' && JSON.stringify(a).length < 1500 ? a : null;      // cada navegador confere os valores antes de usar
const lista = s => [...s.gente].map(([ws, g]) => ({ vaga: g.vaga, nome: g.nome, ap: g.ap, dono: ws === s.dono }));
const avisa = s => { for (const [ws, g] of s.gente) manda(ws, { t: 'sala', codigo: s.codigo, nome: s.nome, liga: s.liga, a: s.a, b: s.b, publica: s.publica, senha: !!s.senha, jogando: s.jogando, eu: g.vaga, dono: ws === s.dono, gente: lista(s) }); };
const abertas = () => [...salas.values()].filter(s => s.publica && !s.jogando && s.gente.size < VAGAS.length).slice(0, 50).map(s => ({ codigo: s.codigo, nome: s.nome, liga: s.liga, gente: s.gente.size, max: VAGAS.length, senha: !!s.senha }));

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0]; if (url === '/salas'){ res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ online: true, salas: abertas() })); }
  const f = FILES[url];
  if (!f){ res.writeHead(404); return res.end('nao encontrado'); }
  servir(req, res, f);
});
const wss = new WebSocketServer({ server, maxPayload: 16384 });

function sair(ws){
  const s = ws.sala; if (!s) return; ws.sala = null; const g = s.gente.get(ws); s.gente.delete(ws);
  if (ws === s.dono || !s.gente.size){ for (const o of s.gente.keys()){ o.sala = null; manda(o, { t: 'fechou' }); } salas.delete(s.codigo); return; }
  if (s.jogando) manda(s.dono, { t: 'saiu', vaga: g.vaga }); avisa(s);
}
const ACOES = {
  criar(ws, m){
    if (ws.sala) return; if (salas.size >= MAX_SALAS) return manda(ws, { t: 'erro', msg: 'O servidor está cheio. Tente daqui a pouco.' });
    const nome = limpo(m.eu, 12) || 'Jogador', s = { codigo: novoCodigo(), nome: limpo(m.nome, 24) || 'Sala de ' + nome, liga: LIGAS.includes(m.liga) ? m.liga : 'lpf', a: limpo(m.a, 12), b: limpo(m.b, 12), publica: !!m.publica, senha: limpo(m.senha, 20), dono: ws, gente: new Map([[ws, { vaga: VAGAS[0], nome, ap: aparencia(m.ap) }]]), jogando: false };
    salas.set(s.codigo, s); ws.sala = s; avisa(s);
  },
  entrar(ws, m){
    if (ws.sala) return; if ((ws.erros || 0) >= 6) return manda(ws, { t: 'erro', msg: 'Muitas tentativas. Recarregue a página.' }); const s = salas.get(limpo(m.codigo, 8).toUpperCase());
    if (!s){ ws.erros = (ws.erros || 0) + 1; return manda(ws, { t: 'erro', msg: 'Não achei essa sala. Confira o código.' }); }
    if (s.senha && !igual(s.senha, limpo(m.senha, 20))){ ws.erros = (ws.erros || 0) + 1; return manda(ws, { t: 'erro', msg: m.senha ? 'Senha errada.' : 'Essa sala pede senha.', senha: true }); }
    if (s.jogando) return manda(ws, { t: 'erro', msg: 'A partida dessa sala já começou.' }); const usadas = lista(s).map(g => g.vaga), vaga = VAGAS.find(v => !usadas.includes(v)); if (vaga === undefined) return manda(ws, { t: 'erro', msg: 'A sala está cheia.' });
    let nome = limpo(m.eu, 12) || 'Jogador'; s.gente.set(ws, { vaga, nome, ap: aparencia(m.ap) }); ws.sala = s; avisa(s);
  },
  times(ws, m){ const s = ws.sala; if (!s || s.dono !== ws || s.jogando) return; s.a = limpo(m.a, 12); s.b = limpo(m.b, 12); avisa(s); },
  vaga(ws, m){ const s = ws.sala, v = Number(m.vaga); if (!s || s.jogando || !VAGAS.includes(v) || lista(s).some(g => g.vaga === v)) return; s.gente.get(ws).vaga = v; avisa(s); },      // 0 e 3 sao os goleiros
  comecar(ws){ const s = ws.sala; if (!s || s.dono !== ws || s.jogando) return; s.jogando = true; for (const [o, g] of s.gente) manda(o, { t: 'comecar', liga: s.liga, a: s.a, b: s.b, eu: g.vaga, dono: o === ws, gente: lista(s) }); },
  voltar(ws){ const s = ws.sala; if (!s || s.dono !== ws) return; s.jogando = false; for (const o of s.gente.keys()) if (o !== ws) manda(o, { t: 'voltar' }); avisa(s); },
  sair
};
wss.on('connection', ws => {
  ws.vivo = true; ws.on('pong', () => { ws.vivo = true; }); ws.on('error', () => {}); let conta = 0, seg = 0;
  ws.on('message', raw => {
    const agora = Date.now()/1000 | 0; if (agora !== seg){ seg = agora; conta = 0; } if (++conta > 150) return; const txt = raw.toString(), s = ws.sala;
    if (txt.startsWith('{"t":"q"')){ if (s && s.dono === ws && s.jogando) for (const o of s.gente.keys()) if (o !== ws && o.bufferedAmount < 262144) manda(o, txt); return; }      // foto da partida: repassa sem abrir
    let m; try { m = JSON.parse(txt); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'in' || m.t === 'pronto'){ if (s && s.dono !== ws && s.jogando) manda(s.dono, { ...m, vaga: s.gente.get(ws).vaga }); return; }
    if (m.t === 'vai'){ if (s && s.dono === ws) for (const o of s.gente.keys()) if (o !== ws) manda(o, { t: 'vai' }); return; }
    if (Object.hasOwn(ACOES, m.t)) ACOES[m.t](ws, m);
  });
  ws.on('close', () => sair(ws));
});
setInterval(() => { for (const ws of wss.clients){ if (!ws.vivo){ ws.terminate(); continue; } ws.vivo = false; ws.ping(); } }, 20000).unref();

server.listen(process.env.PORT || 3000, () => console.log('Street Futsal rodando'));
