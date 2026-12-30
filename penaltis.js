// Disputa de penaltis: tres cobrancas para cada time e, se empatar, uma a uma. Quem esta na linha bate e, sozinho contra o computador, tambem defende.
export function criarPenaltis({ THREE, state, players, bs, scene, HZ, GOAL_W, R, input, ler, mover, animar, voar, rede, gesto, livreLuvas, cenas, arb, som, soar, gritar, say, ev, at, rotulo, aoFim }){
  const lim = THREE.MathUtils.clamp, SERIE = 3, PZ = HZ - 6, LINHA = HZ - 0.35, V = (x, y, z) => new THREE.Vector3(x, y, z); let D = null;
  const placar = document.getElementById('penais'), dica = document.getElementById('dicaPen'), alvo = new THREE.Group(), mAlvo = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, depthTest: false, side: THREE.DoubleSide }); for (const [a, b] of [[0.17, 0.23], [0.03, 0.06]]) alvo.add(new THREE.Mesh(new THREE.RingGeometry(a, b, 32), mAlvo)); alvo.traverse(o => { o.renderOrder = 9; }); alvo.visible = false; scene.add(alvo);
  const eu = () => players[state.myId], conta = v => v.filter(Boolean).length, lado = time => (time === 0 ? -1 : 1);      // lado: gol que o time ataca
  // quem comanda cada um: a pessoa daquela vaga; no jogo contra o computador, quem esta na linha tambem assume o goleiro
  const comando = p => p.entrada || (p === eu() ? input : null), comandoGol = g => comando(g) || (!state.online && eu().team === g.team && eu().idx !== 0 ? input : null);
  function batedor(time){ const l = players.filter(p => p.team === time && p.idx !== 0 && !(p.fora > 0)), h = l.filter(p => p.humano), q = h.length ? h : l; return q[D.v[time].length % q.length] || players[time*3 + 1]; }

  function iniciar(){
    D = { v: [[], []], vez: 0, fase: '', t: 0, a: { x: 0, y: 0.8 } }; state.paused = true; bs.owner = null; arb.cancelar(); cenas.definir(1); som.efeito('apito', 1); say('PÊNALTIS!', 1.8); for (const p of players){ p.anim.limpar(); p.gesto = p.truque = p.batido = null; p.stun = p.slideT = p.lockT = p.cd = p.saveT = p.defT = p.blocoT = 0; } preparar();
  }
  function preparar(){
    const s = lado(D.vez), k = D.k = batedor(D.vez), g = D.g = players[(1 - D.vez)*3]; D.fase = 'mira'; D.t = 0; D.gol = D.fora = false; D.solta = false; D.a = { x: 0, y: 0.8 }; D.bot = { x: (Math.random() < 0.5 ? -1 : 1)*(0.45 + Math.random()*0.95), y: 0.2 + Math.random()*1.35, f: 0.3 + Math.random()*0.5, t: 1.7 + Math.random()*0.9 };
    let i = 0; for (const p of players){ if (p.fora > 0) continue; p.vel.set(0, 0, 0); p.anim.limpar(); p.gesto = null; p.lockT = p.saveT = p.defT = p.cd = p.stun = 0; p.auto = false; p.voando = false; if (p === k){ p.pos.set(0, 0, s*(PZ - 2.5)); p.dir = s < 0 ? Math.PI : 0; } else if (p === g){ p.pos.set(0, 0, s*LINHA); p.dir = s < 0 ? 0 : Math.PI; } else { p.pos.set(-3.6 + i++*2.4, 0, -s*0.6); p.dir = s < 0 ? Math.PI : 0; } }
    bs.owner = null; bs.lastTouch = null; bs.pos.set(0, R, s*PZ); bs.vel.set(0, 0, 0); bs.spin.set(0, 0, 0); for (const I of [comando(k), comandoGol(g)]) if (I){ I.kick = I.pass = I.slide = I.drib = false; I.charge = 0; I.alvo = null; } ev('w', 'vez', players.indexOf(k), D.v); mostrar(); camera();
  }
  const espelhado = () => !!D?.espelho, bato = () => !!D && D.k === eu() && !D.solta, defendo = () => !!D && !D.solta && (D.g === eu() || (!state.online && eu().team === D.g.team && eu().idx !== 0));
  function camera(){ const s = lado(D.vez); cenas.foco(eu().team === D.g.team ? { p: V(0, 3.3, s*(HZ + 3.2)), a: V(0, 0.7, s*(HZ - 7)), f: 46, macio: 7 } : { p: V(0.95, 1.95, s*(PZ - 4.7)), a: V(0, 0.9, s*HZ), f: 40, macio: 7 }); }
  function mirar(dt, I){ const s = lado(D.vez), a = D.a; a.x = lim(a.x + I.x*2.3*dt, -GOAL_W/2 - 0.2, GOAL_W/2 + 0.2); a.y = lim(a.y + I.z*s*1.7*dt, 0.12, 2.2); }
  // corrida e batida: forca demais tira a precisao
  function bater(k, f, alvoB){
    D.fase = 'corrida'; D.t = 0; D.solta = true; D.tiro = { f, ...alvoB };
  }
  function chute(){
    const k = D.k, s = lado(D.vez), { f, x, y } = D.tiro, v = 15.5 + f*12.5, erro = (0.05 + Math.max(0, f - 0.68)*2.5)*(1 - 0.35*at(k, 'chute')), ax = x + (Math.random() - 0.5)*2*erro, ay = Math.max(R, y + (Math.random() - 0.35)*2*erro), dz = s*HZ - bs.pos.z, t = Math.hypot(ax - bs.pos.x, dz)/v;
    bs.owner = null; bs.lastTouch = k; state.chutou = { p: k, t: state.timeLeft }; bs.vel.set((ax - bs.pos.x)/t, (ay - R + 9.8*t*t)/t, dz/t); rede.giro(s, f); soar('chute', 0.5 + f*0.5, k.pos.z, 1.1 - f*0.2); D.fase = 'voo'; D.t = 0;
  }
  function resolver(ok){ D.v[D.vez].push(ok); D.fase = 'resultado'; D.t = 0; if (ok){ som.efeito('rede', 0.9); gritar('gol', 0.8); say('GOL!', 1.1); } else { gritar('quase', 0.9); say(bs.owner === D.g || D.pegou ? 'DEFENDEU!' : 'PRA FORA!', 1.1); } ev('w', 'res', D.v); mostrar(); }
  function decidido(){ const [a, b] = D.v, x = conta(a), y = conta(b), n = Math.max(a.length, b.length); if (n <= SERIE && Math.min(a.length, b.length) < SERIE) return x > y + SERIE - b.length || y > x + SERIE - a.length; return a.length === b.length && x !== y; }

  function atualizar(dt){                                      // so quem simula a partida passa por aqui
    if (!D || D.espelho) return; D.t += dt; const { k, g } = D, s = lado(D.vez), Ik = comando(k), Ig = comandoGol(g); for (const I of new Set([Ik, Ig])) if (I === input) ler();
    if (D.fase === 'mira'){
      if (Ig) g.apertou = !!Ig.charging;                        // apertar antes da cobranca nao vale
      if (Ik){ if (Array.isArray(Ik.alvo)){ D.a.x = Ik.alvo[0]; D.a.y = Ik.alvo[1]; } else mirar(dt, Ik); if (Ik.charging) Ik.charge = Math.min(1, (Ik.charge || 0) + dt*0.95); if (D.t > 0.5 && (Ik.kick || D.t > 10)){ const f = Ik.kick ? Ik.charge || 0 : 0.4; bater(k, f, { ...D.a }); Ik.kick = Ik.charging = false; Ik.charge = 0; } else Ik.kick = false; }
      else if (D.t > D.bot.t) bater(k, D.bot.f, { x: D.bot.x, y: D.bot.y });
    }
    if (D.fase === 'corrida'){ const u = Math.min(1, D.t/0.5), z = PZ - 2.5 + 1.78*u; k.vel.set(0, 0, u < 1 ? s*3.56 : 0); k.pos.set(-0.1*s*u*-1, 0, s*z); if (u >= 1 && !k.gesto && !D.armou){ D.armou = true; gesto(k, 'chuteCorrendo', 0.12, 0.425, 1.05, chute, { ate: 1.06, entra: 0.1, sai: 0.24, acelera: [0.36, 1.25], ponto: [-0.17, 0.62], dir: k.dir, freio: 0, toque: { L: 'Right', pos: 0.1, atras: 0.27, alt: 0.17, leva: 5, forca: 0.95, jan: 0.085 } }); } if (Ig) g.apertou = !!Ig.charging; }
    else D.armou = false;
    if (k.gesto && (k.gesto.t -= dt) <= 0){ const e = k.gesto.efeito; k.gesto = null; e(); }
    if (D.fase === 'voo' || D.fase === 'resultado'){ mover(g, dt, !!Ig && D.fase === 'voo'); g.pos.z = s*LINHA; g.pos.x = lim(g.pos.x, -GOAL_W/2, GOAL_W/2); g.obj.position.copy(g.pos); }
    if (D.fase === 'voo'){ rede.bola(dt); if (bs.lastTouch === g || bs.owner === g) D.pegou = true; if (D.gol) resolver(true); else if (bs.owner === g || D.fora || D.t > 1.6 || (D.t > 0.12 && bs.vel.z*s < 0)) resolver(false); }
    else if (D.fase === 'resultado'){ if (D.v[D.vez].at(-1)) rede.naRede(dt); else rede.bola(dt); if (D.t > 1.7){ D.pegou = false; if (decidido()) return acabou(); D.vez = 1 - D.vez; preparar(); } }
    for (const p of players){ if (p.fora > 0) continue; if (p !== g || D.fase === 'mira' || D.fase === 'corrida') animar(p, dt); p.obj.position.copy(p.pos); p.obj.rotation.y = p.dir; } ajudar();
  }
  function assistir(dt){ if (!D) return; if (bato()){ mirar(dt, input); if (input.kick) D.solta = true; } ajudar(); }      // tela de quem entrou na sala
  function receber(tipo, x, v){
    if (tipo === 'vez'){ if (!D){ cenas.definir(1); say('PÊNALTIS!', 1.8); } const k = players[x]; D = { espelho: true, k, g: players[(1 - k.team)*3], vez: k.team, v, a: { x: 0, y: 0.8 }, solta: false }; input.kick = false; input.charge = 0; mostrar(); camera(); }
    else if (tipo === 'res' && D){ D.v = x; D.solta = true; mostrar(); } else if (tipo === 'fim') limpar();
  }
  function acabou(){ const r = [conta(D.v[0]), conta(D.v[1])]; ev('w', 'fim'); limpar(); state.pen = r; aoFim(); }
  function limpar(){ if (!D) return; D = null; alvo.visible = false; placar.classList.remove('on'); dica.classList.remove('on'); livreLuvas(null, false); cenas.foco(null); cenas.lembrar(); }

  // ---------- na tela: bolinhas da disputa, mira e comandos ----------
  let txt = ''; function ajudar(){
    const b = bato() && (espelhado() || D.fase === 'mira'), d = defendo() || (D.solta && !espelhado() && comandoGol(D.g) === input); alvo.visible = b; if (b){ alvo.position.set(D.a.x, D.a.y, lado(D.vez)*(HZ - 0.12)); mAlvo.color.set(input.charging && input.charge > 0.68 ? 0xff5a3c : 0xffd21f); }
    const dd = d && D.fase !== 'resultado'; livreLuvas(dd ? D.g : null, dd); const t = b ? 'b' : ''; if (t === txt) return; txt = t; dica.classList.toggle('on', b); if (b) dica.replaceChildren(...[[rotulo('W') + rotulo('A') + rotulo('S') + rotulo('D'), 'mirar'], [rotulo('K'), 'segurar e soltar: bater. Força demais perde a mira']].map(([k, x]) => { const s = document.createElement('span'), q = document.createElement('kbd'); q.textContent = k; s.append(q, x); return s; }));
  }
  function mostrar(){ placar.classList.add('on'); placar.replaceChildren(...[0, 1].map(t => { const d = document.createElement('div'), n = document.createElement('b'), s = document.createElement('span'); n.textContent = (t ? state.teamB : state.teamA).short; const v = D.v[t], q = Math.max(SERIE, D.v[0].length, D.v[1].length); for (let i = Math.max(0, q - 5); i < q; i++){ const o = document.createElement('i'); o.className = v[i] === undefined ? '' : v[i] ? 'on' : 'nao'; s.append(o); } d.className = D.vez === t && !D.solta ? 'vez' : ''; d.append(n, s); d.setAttribute('aria-label', `${n.textContent}: ${conta(v)} de ${v.length}`); return d; })); }
  return { iniciar, atualizar, assistir, receber, cancelar: limpar, gol(){ if (D) D.gol = true; }, saiu(){ if (D) D.fora = true; }, get on(){ return !!D; }, get dados(){ return D; }, get mira(){ return bato() ? [D.a.x, D.a.y] : null; } };
}
