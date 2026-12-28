const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { WebSocketServer } = require('ws');

const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/index.html': ['index.html', 'text/html; charset=utf-8'], '/musica.mp3': ['musica.mp3', 'audio/mpeg'] };
const JS = 'text/javascript; charset=utf-8';
for (const [f, tipo] of [['animacoes.js', JS], ['arena.js', JS], ['cenas.js', JS], ['marcas.js', JS], ['torcida.js', JS], ['exterior.js', JS], ['arbitro.js', JS], ['dribles.js', JS], ['passos.js', JS], ['equipe.js', JS], ['narrador.js', JS], ['roteiro.js', JS], ['otimizar.js', JS], ['bolalpf.js', JS], ['comemoracoes.js', JS], ['pessoas3d.js', JS], ['texturas.js', JS], ['realismo.js', JS], ...['EffectComposer', 'RenderPass', 'UnrealBloomPass', 'OutputPass', 'ShaderPass', 'MaskPass', 'Pass'].map(n => ['lib/postprocessing/' + n + '.js', JS]), ...['CopyShader', 'LuminosityHighPassShader', 'OutputShader'].map(n => ['lib/shaders/' + n + '.js', JS]), ['lib/three.module.js', JS], ['lib/GLTFLoader.js', JS], ['lib/BufferGeometryUtils.js', JS], ['lib/SkeletonUtils.js', JS],
  ['assets/jogador.glb', 'model/gltf-binary'], ['assets/rosto.webp', 'image/webp'], ['assets/rosto_relevo.webp', 'image/webp'], ['assets/fonte.woff2', 'font/woff2'], ['assets/lpf.webp', 'image/webp'], ['assets/street.webp', 'image/webp'], ['assets/icone.png', 'image/png'], ['assets/lpf_g.webp', 'image/webp'], ['assets/bola.glb', 'model/gltf-binary'], ['assets/torcedor.glb', 'model/gltf-binary'], ['assets/corpo.webp', 'image/webp'], ['assets/cabelo.webp', 'image/webp'], ['assets/relevo.webp', 'image/webp']]) FILES['/' + f] = [f, tipo];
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
// ---------- narracao por IA (opcional): NARRACAO_IA=1 e uma credencial da Anthropic no ambiente ----------
let narra = null;
if (process.env.NARRACAO_IA === '1') (async () => {
  const Anthropic = require('@anthropic-ai/sdk'), cliente = new (Anthropic.default || Anthropic)({ timeout: 25000, maxRetries: 0 });
  const R = await import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, 'roteiro.js')).toString('base64')); narra = { cliente, R, ativo: true, porIp: new Map(), hora: 0, total: 0 };
})().catch(e => console.error('Narração por IA indisponível:', e.message));
const LIMITE_IP = 40, LIMITE_HORA = +process.env.NARRACAO_LIMITE_HORA || 400;      // chamadas por hora: protege a sua conta
function narrar(req, res){
  const manda = (c, o) => { res.writeHead(c, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  if (req.method === 'GET') return manda(200, { ativo: !!narra?.ativo }); if (req.method !== 'POST') return manda(405, {}); if (!narra?.ativo) return manda(503, {});
  const h = Math.floor(Date.now()/3600e3), ip = req.socket.remoteAddress; if (narra.hora !== h){ narra.hora = h; narra.total = 0; narra.porIp.clear(); } const n = (narra.porIp.get(ip) || 0) + 1; if (n > LIMITE_IP || narra.total >= LIMITE_HORA) return manda(429, {}); narra.porIp.set(ip, n); narra.total++;
  let corpo = '', grande = false; req.setEncoding('utf8'); req.on('data', d => { if (grande) return; corpo += d; if (corpo.length > 700000){ grande = true; manda(413, {}); req.destroy(); } });
  req.on('end', async () => {
    if (grande) return; let m; try { m = JSON.parse(corpo); } catch { return manda(400, {}); } const { R, cliente } = narra; if (!m || !Object.hasOwn(R.CAMPOS, m.tipo) || !m.estado || JSON.stringify(m.estado).length > 9000) return manda(400, {});
    const img = typeof m.imagem === 'string' && /^[A-Za-z0-9+/=]+$/.test(m.imagem) ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: m.imagem } }] : [];
    try {
      const r = await cliente.beta.messages.create({ model: 'claude-opus-5-6', max_tokens: 4000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: 'low', format: { type: 'json_schema', schema: R.esquema(m.tipo) } }, messages: [{ role: 'user', content: [...img, { type: 'text', text: R.pedido(m.tipo, m.estado) }] }] });
      if (r.stop_reason !== 'end_turn') return manda(502, {}); const o = R.conferir(m.tipo, JSON.parse(r.content.filter(b => b.type === 'text').map(b => b.text).join(''))); manda(o ? 200 : 502, o || {});
    } catch (e){
      const A = require('@anthropic-ai/sdk'); if (e instanceof A.AuthenticationError || e instanceof A.PermissionDeniedError){ narra.ativo = false; console.error('Narração por IA desligada: credencial recusada.'); return manda(503, {}); }
      if (e instanceof A.RateLimitError) return manda(429, {}); console.error('Narração por IA:', e instanceof A.APIError ? e.status : e.name); manda(502, {});
    }
  });
}
const server = http.createServer((req, res) => {
  if (req.url.split('?')[0] === '/narrar') return narrar(req, res);
  const f = FILES[req.url.split('?')[0]];
  if (!f){ res.writeHead(404); return res.end('nao encontrado'); }
  servir(req, res, f);
});
const wss = new WebSocketServer({ server });

const W = 20, L = 38, HX = W/2, HZ = L/2, GOAL_W = 3, GOAL_H = 2, R = 0.2;
const HOMES = [[0,14],[-5,6],[5,6]];
const rooms = new Map();
const fwd = p => ({ x: Math.sin(p.dir), z: Math.cos(p.dir) });

function newRoom(code, pass, teams){
  const room = { code, pass, teams, clients: new Map(), score: [0,0], timeLeft: 180, pause: 0, empty: 0, events: [], ball: { x:0, y:R, z:0, vx:0, vy:0, vz:0, owner:-1 }, players: [] };
  for (let t = 0; t < 2; t++) for (let i = 0; i < 3; i++)
    room.players.push({ id: t*3+i, team: t, idx: i, name: i === 0 ? 'Goleiro' : 'Bot', x:0, z:0, vx:0, vz:0, dir:0, cd:0, dr:0, sl:0, st:0, human:false, spin:1, inp:{x:0,z:0,sprint:false,pass:false,kick:0,slide:false,drib:false,charge:0,charging:false} });
  resetRoom(room); rooms.set(code, room); return room;
}
function resetRoom(room){
  for (const p of room.players){ const h = HOMES[p.idx], s = p.team === 0 ? 1 : -1; p.x = h[0]*s; p.z = h[1]*s; p.vx = p.vz = 0; p.dir = p.team === 0 ? Math.PI : 0; p.sl = p.st = p.dr = p.cd = 0; }
  Object.assign(room.ball, { x:0, y:R, z:0, vx:0, vy:0, vz:0, owner:-1 });
}

function doKick(room, p, power){ const b = room.ball; if (b.owner !== p.id) return; const f = fwd(p); b.owner = -1; p.cd = 0.4; b.vx = f.x*power; b.vz = f.z*power; b.vy = 1.6 + power*0.15; }
function doPass(room, p){
  const b = room.ball; if (b.owner !== p.id) return; const f = fwd(p); let best = null, score = -1e9;
  for (const q of room.players){ if (q.team !== p.team || q === p) continue; const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 1) continue; const s = (dx/l*f.x + dz/l*f.z)*10 - l*0.15; if (s > score){ score = s; best = q; } }
  if (!best) return;
  const tx = best.x + best.vx*0.4 - p.x, tz = best.z + best.vz*0.4 - p.z, l = Math.hypot(tx, tz) || 1, sp = Math.min(21, 8 + l*0.95);
  b.owner = -1; p.cd = 0.35; b.vx = tx/l*sp; b.vz = tz/l*sp; b.vy = 0.3;
}
function doDrib(room, p){ const b = room.ball; if (b.owner !== p.id || p.dr > 0) return; p.dr = 0.55; const sg = Math.random() < 0.5 ? -1 : 1; p.vx += Math.cos(p.dir)*6*sg; p.vz += -Math.sin(p.dir)*6*sg; p.spin = sg; }
function doSlide(p){ if (p.sl > 0 || p.cd > 0 || p.st > 0) return; p.sl = 0.65; const f = fwd(p); p.vx = f.x*9.5; p.vz = f.z*9.5; }

function nearestBot(room, team){
  let best = null, bd = 1e9;
  for (const q of room.players){ if (q.team !== team || q.idx === 0 || q.human) continue; const d = Math.hypot(q.x - room.ball.x, q.z - room.ball.z); if (d < bd){ bd = d; best = q; } }
  return best;
}
function botInput(room, p){
  const b = room.ball, myGoal = p.team === 0 ? HZ : -HZ, foeGoal = -myGoal; let tx = p.x, tz = p.z;
  if (b.owner === p.id){
    tx = 0; tz = foeGoal; const dGoal = Math.hypot(p.x, p.z - foeGoal);
    let pd = 1e9; for (const q of room.players) if (q.team !== p.team) pd = Math.min(pd, Math.hypot(q.x - p.x, q.z - p.z));
    if (dGoal < 9 && p.cd <= 0) doKick(room, p, 14 + Math.random()*5);
    else if (pd < 2.2 && p.cd <= 0 && Math.random() < 0.05) doPass(room, p);
    else if (pd < 2.2 && Math.random() < 0.06) doDrib(room, p);
  } else if (p.idx === 0){
    tx = Math.max(-2, Math.min(2, b.x)); tz = myGoal*0.78;
    if (b.owner >= 0 && room.players[b.owner].team !== p.team){ const o = room.players[b.owner]; if (Math.hypot(o.x - p.x, o.z - p.z) < 3.2){ tx = o.x; tz = o.z; } }
  } else if (nearestBot(room, p.team) === p){
    tx = b.x; tz = b.z;
    if (b.owner >= 0 && room.players[b.owner].team !== p.team){ const o = room.players[b.owner]; if (Math.hypot(o.x - p.x, o.z - p.z) < 2.4 && p.cd <= 0 && Math.random() < 0.012) doSlide(p); }
  } else { const h = HOMES[p.idx], s = p.team === 0 ? 1 : -1; tx = h[0]*s + b.x*0.35; tz = h[1]*s + (b.z - h[1]*s)*0.25; }
  const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz); return l > 0.35 ? { x: dx/l, z: dz/l } : { x: 0, z: 0 };
}

function step(room, dt){
  if (room.pause > 0){ room.pause -= dt; if (room.pause <= 0) resetRoom(room); return; }
  room.timeLeft = Math.max(0, room.timeLeft - dt);
  const b = room.ball;
  for (const p of room.players){
    p.cd = Math.max(0, p.cd - dt); p.dr = Math.max(0, p.dr - dt); p.sl = Math.max(0, p.sl - dt); p.st = Math.max(0, p.st - dt);
    let v = { x: 0, z: 0 }, sp = p.human ? 5.4 : 4.9;
    if (p.st > 0){ p.vx *= 0.9; p.vz *= 0.9; }
    else if (p.sl > 0){ p.vx *= 0.96; p.vz *= 0.96; }
    else {
      if (p.human){ const i = p.inp; v = i; sp = p.dr > 0 ? 7.2 : (i.sprint ? 6.8 : 5.4);
        if (i.charging) i.charge = Math.min(1, i.charge + dt*1.4);
        if (i.kick){ doKick(room, p, 11 + i.charge*12); i.kick = 0; i.charge = 0; }
        if (i.pass){ doPass(room, p); i.pass = false; } if (i.drib){ doDrib(room, p); i.drib = false; } if (i.slide){ doSlide(p); i.slide = false; }
      } else v = botInput(room, p);
      const k = Math.min(1, dt*(p.human ? 10 : 6)); p.vx += (v.x*sp - p.vx)*k; p.vz += (v.z*sp - p.vz)*k;
    }
    p.x = Math.max(-HX+0.5, Math.min(HX-0.5, p.x + p.vx*dt)); p.z = Math.max(-HZ+0.5, Math.min(HZ-0.5, p.z + p.vz*dt));
    if (Math.hypot(p.vx, p.vz) > 0.4 && p.st <= 0 && p.sl <= 0){ const t = Math.atan2(p.vx, p.vz); let d = t - p.dir; while (d > Math.PI) d -= Math.PI*2; while (d < -Math.PI) d += Math.PI*2; p.dir += d*Math.min(1, dt*12); }
    if (p.st > 0) continue;
    if (b.owner === -1 && p.cd <= 0 && b.y < 0.9 && Math.hypot(b.x - p.x, b.z - p.z) < 0.95) b.owner = p.id;
    else if (b.owner >= 0 && b.owner !== p.id){
      const o = room.players[b.owner]; if (o.team !== p.team && o.st <= 0){ const d = Math.hypot(o.x - p.x, o.z - p.z);
        if (p.sl > 0 && d < 1.3){ o.st = 0.9; o.cd = 0.5; b.owner = -1; const f = fwd(p); b.vx = f.x*6; b.vz = f.z*6; b.vy = 1.5; p.sl = Math.min(p.sl, 0.25); room.events.push('carrinho'); }
        else if (d < 0.85 && o.dr <= 0 && Math.random() < 0.025){ o.cd = 0.5; b.owner = p.id; } }
    }
  }
  if (b.owner >= 0){ const o = room.players[b.owner], f = fwd(o); b.x = o.x + f.x*0.75; b.z = o.z + f.z*0.75; b.y = R; b.vx = o.vx; b.vz = o.vz; b.vy = 0; }
  else {
    b.vy += -19.6*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt;
    if (b.y < R){ b.y = R; if (b.vy < -1.2){ b.vy *= -0.64; b.vx *= 0.94; b.vz *= 0.94; } else b.vy = 0; }
    if (b.y <= R + 0.01){ const hs = Math.hypot(b.vx, b.vz); if (hs > 0){ const dec = Math.min(hs, (0.55 + 0.35*hs*0.12)*dt*9.8*0.35 + 0.4*dt); b.vx -= b.vx/hs*dec; b.vz -= b.vz/hs*dec; } }
    if (Math.abs(b.x) > HX - R){ b.x = Math.sign(b.x)*(HX - R); b.vx *= -0.7; }
    if (Math.abs(b.z) > HZ - R){
      if (Math.abs(b.x) < GOAL_W/2 - 0.06 && b.y < GOAL_H - 0.06){ room.score[b.z > 0 ? 1 : 0]++; room.pause = 2.4; room.events.push('gol'); }
      else { b.z = Math.sign(b.z)*(HZ - R); b.vz *= -0.72; }
    }
  }
}

function snapshot(room){
  const r = n => Math.round(n*100)/100, b = room.ball;
  const msg = JSON.stringify({ t: 's', score: room.score, time: Math.ceil(room.timeLeft), ev: room.events,
    ball: [r(b.x), r(b.y), r(b.z), b.owner],
    p: room.players.map(p => [r(p.x), r(p.z), r(p.dir), r(p.vx), r(p.vz), p.dr > 0 ? 1 : 0, p.sl > 0 ? 1 : 0, p.st > 0 ? 1 : 0, p.spin]) });
  room.events = []; return msg;
}

setInterval(() => {
  for (const room of rooms.values()){
    step(room, 1/60); step(room, 1/60); step(room, 1/60);
    const msg = snapshot(room); for (const ws of room.clients.keys()) if (ws.readyState === 1) ws.send(msg);
    if (room.clients.size === 0){ if (++room.empty > 1200) rooms.delete(room.code); } else room.empty = 0;
  }
}, 50);

wss.on('connection', ws => {
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'join'){
      const code = String(m.room || 'sala').slice(0, 12), pass = String(m.pass || '').slice(0, 12), name = String(m.name || 'Jogador').slice(0, 12);
      let room = rooms.get(code); if (!room) room = newRoom(code, pass, [String(m.teamA || 'rma'), String(m.teamB || 'bar')]);
      if (room.pass !== pass){ ws.send(JSON.stringify({ t: 'err', msg: 'Senha errada' })); return; }
      const taken = new Set(room.clients.values());
      const free = room.players.find(p => !p.human && p.idx !== 0 && !taken.has(p.id));
      if (!free){ ws.send(JSON.stringify({ t: 'err', msg: 'Sala cheia' })); return; }
      free.human = true; free.name = name; room.clients.set(ws, free.id); ws.room = room;
      ws.send(JSON.stringify({ t: 'joined', id: free.id, team: free.team, teams: room.teams, names: room.players.map(p => p.name) }));
    }
    if (m.t === 'in' && ws.room){
      const id = ws.room.clients.get(ws); if (id === undefined) return; const i = ws.room.players[id].inp;
      i.x = Math.max(-1, Math.min(1, +m.x || 0)); i.z = Math.max(-1, Math.min(1, +m.z || 0)); i.sprint = !!m.sprint;
      if (m.pass) i.pass = true; if (m.slide) i.slide = true; if (m.drib) i.drib = true; i.charging = !!m.charging;
      if (m.kick){ i.kick = 1; if (!m.charging) i.charge = Math.max(i.charge, +m.charge || 0); }
    }
  });
  ws.on('close', () => { const room = ws.room; if (!room) return; const id = room.clients.get(ws); room.clients.delete(ws); if (id !== undefined){ room.players[id].human = false; room.players[id].name = 'Bot'; } });
});

server.listen(process.env.PORT || 3000, () => console.log('Futsal rodando'));
