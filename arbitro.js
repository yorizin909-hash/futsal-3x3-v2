// Arbitro com IA propria: avalia cada contato, decide se foi falta e o cartao, e conduz a cobranca.
export function criarArbitro({ THREE, state, players, bs, scene, novoCorpo, HX, HZ, gravEm, chutar, passar, cenas, painel, livre }){
  const V = (x, y, z) => new THREE.Vector3(x, y, z), sig = x => 1/(1 + Math.exp(-x)), lim = THREE.MathUtils.clamp;
  const juiz = { pos: V(-8.8, 0, 0), vel: V(0, 0, 0), dir: Math.PI/2, obj: null, anim: null };
  let lance = null, bola = null, saida = null; const faltas = [0, 0], LIMITE = 4, historico = [];

  // ---------- a decisao ----------
  // Modelo logistico: cada caracteristica do lance soma ou tira pontos de gravidade.
  const PESOS = { vies: -3.75, velocidade: 2.1, porTras: 1.9, atraso: 2.5, semBola: 1.3, naBola: -2.7, embalo: 0.7, reincidencia: 0.45, chanceClara: 0.55 };
  function avaliar(p, v){
    const f = V(Math.sin(p.dir), 0, Math.cos(p.dir)), fv = V(Math.sin(v.dir), 0, Math.cos(v.dir)), pe = p.pos.clone().addScaledVector(f, 0.95), dBola = Math.hypot(pe.x - bs.pos.x, pe.z - bs.pos.z), gol = p.team === 0 ? HZ : -HZ;
    const x = { vies: 1, velocidade: Math.min(1.3, p.vel.clone().sub(v.vel).length()/11), porTras: Math.max(0, f.dot(fv)), atraso: lim((dBola - 0.45)/1.3, 0, 1), semBola: bs.owner === v ? 0 : 1, naBola: dBola < 0.5 && f.dot(fv) < 0.35 ? 1 : 0, embalo: Math.min(1, v.vel.length()/6.5), reincidencia: Math.min(3, p.faltas || 0), chanceClara: Math.hypot(v.pos.x, v.pos.z - gol) < 9 && bs.owner === v ? 1 : 0 };
    let z = 0; for (const k in PESOS) z += PESOS[k]*x[k];
    const dist = Math.hypot(juiz.pos.x - v.pos.x, juiz.pos.z - v.pos.z), visao = (Math.random() - 0.5)*(0.04 + dist*0.006), g = lim(sig(z) + visao, 0, 1);   // de longe ele ve pior
    const motivo = x.semBola ? 'sem bola' : x.porTras > 0.6 ? 'por trás' : x.atraso > 0.5 ? 'atrasado' : x.velocidade > 0.9 ? 'força excessiva' : 'imprudente';
    return { gravidade: g, x, motivo, decisao: g < 0.55 ? 'segue' : g < 0.76 ? 'falta' : g < 0.92 ? 'amarelo' : 'vermelho' };
  }
  function contato(p, v){                                     // devolve o parecer; a jogada segue por um instante antes do apito
    const r = avaliar(p, v); historico.push(r); if (r.decisao === 'segue' || lance || bola) return r;
    let cartao = r.decisao === 'falta' ? null : r.decisao; p.faltas = (p.faltas || 0) + 1; faltas[p.team]++; if (cartao === 'amarelo'){ p.amarelos = (p.amarelos || 0) + 1; if (p.amarelos >= 2) cartao = 'vermelho'; }
    if (cartao === 'vermelho' && players.some(q => q !== p && q.team === p.team && q.fora > 0)) cartao = 'amarelo';        // nunca dois expulsos do mesmo time ao mesmo tempo
    const golDele = p.team === 0 ? HZ : -HZ, local = v.pos.clone(), penalti = Math.hypot(local.x, local.z - golDele) < 6.2;
    lance = { t: 0, fase: 'lance', p, v, cartao, motivo: r.motivo, gravidade: r.gravidade, local, penalti, livreDireto: !penalti && faltas[p.team] >= LIMITE }; return r;
  }
  function cancelar(){ lance = null; saida = null; if (bola){ bola = null; } juiz.anim && (juiz.anim.alcance = null); cartaoMesh.visible = false; cenas.foco(null); }

  // ---------- corpo do arbitro ----------
  const cartaoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.18, 0.005), new THREE.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.5 })); cartaoMesh.visible = false; cartaoMesh.layers.enable(1);
  function criar(){ if (juiz.obj) return; const { obj, anim } = novoCorpo(); juiz.obj = obj; juiz.anim = anim; scene.add(obj, cartaoMesh); }
  function andar(alvo, dt, vmax, olhar){
    const d = alvo.clone().sub(juiz.pos); d.y = 0; const l = d.length(), v = l > 0.25 ? Math.min(vmax, l*2.2) : 0; juiz.vel.lerp(l > 0.01 ? d.multiplyScalar(v/l) : V(0, 0, 0), Math.min(1, dt*5)); juiz.pos.addScaledVector(juiz.vel, dt);
    const a = Math.atan2(olhar.x - juiz.pos.x, olhar.z - juiz.pos.z), e = Math.atan2(Math.sin(a - juiz.dir), Math.cos(a - juiz.dir)); juiz.dir += e*Math.min(1, dt*7);
    const s = Math.sin(juiz.dir), c = Math.cos(juiz.dir); juiz.anim.atualizar(dt, juiz.vel.x*c - juiz.vel.z*s, juiz.vel.x*s + juiz.vel.z*c); juiz.obj.position.copy(juiz.pos); juiz.obj.rotation.y = juiz.dir;
  }

  // ---------- bola parada ----------
  const emCampo = () => players.filter(q => !(q.fora > 0));
  function armar(){
    const { p, v, cartao, penalti, livreDireto } = lance; cartaoMesh.visible = false; juiz.anim.alcance = null; cenas.foco(null); painel(null);
    if (cartao === 'vermelho'){ p.fora = 30; p.amarelos = 0; p.obj.position.set(-HX - 1.75, 0, p.team === 0 ? 4.6 : -4.6); p.pos.copy(p.obj.position); p.vel.set(0, 0, 0); p.dir = Math.PI/2; if (p === players[state.myId] && !state.online){ state.expulso = p; p.humano = false; state.myId = 2; players[2].humano = true; } }
    const golDele = p.team === 0 ? HZ : -HZ, s = Math.sign(golDele), b = penalti ? V(0, 0, golDele - s*6) : livreDireto ? V(0, 0, golDele - s*10) : V(lim(lance.local.x, -HX + 1.2, HX - 1.2), 0, lim(lance.local.z, -HZ + 1.6, HZ - 1.6));
    const time = emCampo().filter(q => q.team === v.team && q.idx !== 0), eu = time.find(q => q.humano), cob = eu ? eu : time.includes(v) ? v : time[0] || players.find(q => q.team === v.team && q.idx === 0);
    const dir = Math.atan2(-b.x, golDele - b.z); for (const q of players) if (!(q.fora > 0)){ q.anim.limpar(); q.gesto = null; q.stun = q.slideT = q.lockT = q.dribbleT = q.saveT = q.cd = 0; q.vel.set(0, 0, 0); }
    cob.dir = dir; cob.pos.set(b.x - Math.sin(dir)*0.72, 0, b.z - Math.cos(dir)*0.72);
    for (const q of emCampo()){
      if (q === cob) continue; if (q.idx === 0){ q.pos.set(q.team === p.team ? lim(b.x*0.3, -1, 1) : 0, 0, (q.team === 0 ? 1 : -1)*(HZ - (q.team === p.team && penalti ? 0.7 : 2))); q.dir = q.team === 0 ? Math.PI : 0; continue; }
      if (penalti || livreDireto) q.pos.set((q.idx === 1 ? -1 : 1)*(q.team === p.team ? 4.5 : 6.5), 0, b.z - s*(q.team === p.team ? 2.2 : 3)); else if (q.team === p.team){ const k = q.idx === 1 ? -0.45 : 0.45; q.pos.set(b.x + Math.sin(dir + k)*4.6, 0, b.z + Math.cos(dir + k)*4.6); } else q.pos.set(lim(-Math.sign(b.x || 1)*4.5, -8, 8), 0, lim(b.z + s*4, -HZ + 3, HZ - 3));
      q.pos.x = lim(q.pos.x, -HX + 0.7, HX - 0.7); q.dir = Math.atan2(b.x - q.pos.x, b.z - q.pos.z);
    }
    for (const q of emCampo()){ q.obj.position.copy(q.pos); q.obj.rotation.y = q.dir; }
    bs.pos.set(b.x, 0.2, b.z); bs.vel.set(0, 0, 0); bs.owner = cob; bs.lastTouch = cob; bola = { cob, t: 0, b, raio: 4.2, penalti, livreDireto, contra: p.team, s, golDele }; lance = null; state.paused = false;
  }

  // ---------- lateral, escanteio e tiro de meta ----------
  function saiu(){                                            // chamada quando a bola cruza a linha por inteiro
    if (lance || bola || saida) return; const lat = Math.abs(bs.pos.x) > HX, ult = bs.lastTouch ? bs.lastTouch.team : 0, time = 1 - ult, sz = Math.sign(bs.pos.z), dono = sz > 0 ? 0 : 1;     // dono: time que defende aquele gol
    const tipo = lat ? 'Lateral' : ult === dono ? 'Escanteio' : 'Tiro de meta', b = lat ? V(Math.sign(bs.pos.x)*(HX - 0.02), 0, lim(bs.pos.z, -HZ + 1, HZ - 1)) : V((Math.sign(bs.pos.x) || 1)*(HX - 0.15), 0, sz*(HZ - 0.15)); bs.owner = null; saida = { t: 0, tipo, time: tipo === 'Tiro de meta' ? dono : time, b, cob: null }; if (gravEm) gravEm(tipo);
  }
  function conduzirSaida(dt){
    const S = saida; S.t += dt; const eu = players.find(q => q.humano && q.idx !== 0 && q.team === S.time && !(q.fora > 0)); if (S.t < 0.65) return;
    if (S.tipo === 'Tiro de meta'){ const k = players.find(q => q.team === S.time && q.idx === 0); if (S.t > 1.1){ saida = null; bs.pos.set(k.pos.x, 0.9, k.pos.z); bs.vel.set(0, 0, 0); bs.owner = k; bs.lastTouch = k; k.holdT = 0; k.gesto = null; k.anim.limpar(); } return; }
    if (!S.cob){ const l = emCampo().filter(q => q.team === S.time && q.idx !== 0); S.cob = eu ? eu : l.sort((a, c) => a.pos.distanceTo(S.b) - c.pos.distanceTo(S.b))[0]; S.cob.gesto = null; bs.pos.set(S.b.x, 0.2, S.b.z); bs.vel.set(0, 0, 0); const alvo = V(S.tipo === 'Lateral' ? 0 : 0, 0, S.tipo === 'Lateral' ? S.b.z + (S.time === 0 ? -3.5 : 3.5) : S.b.z*0.72); S.dir = Math.atan2(alvo.x - S.b.x, alvo.z - S.b.z); S.ponto = V(S.b.x - Math.sin(S.dir)*0.72, 0, S.b.z - Math.cos(S.dir)*0.72); }
    bs.pos.set(S.b.x, 0.2, S.b.z); bs.vel.set(0, 0, 0); const c = S.cob, d = Math.hypot(c.pos.x - S.ponto.x, c.pos.z - S.ponto.z); if (d < 0.35 || S.t > 4){ c.pos.copy(S.ponto); c.dir = S.dir; c.vel.set(0, 0, 0); c.stun = c.lockT = c.slideT = c.cd = 0; bs.owner = c; bs.lastTouch = c; bola = { cob: c, t: 0, b: S.b, raio: 3.2, contra: 1 - S.time, s: 1, golDele: S.time === 0 ? -HZ : HZ, reposicao: S.tipo, dir0: S.dir }; saida = null; }
  }
  function guiar(p, dt){                                       // leva o cobrador ate a bola; devolve true enquanto conduz
    if (!saida || saida.cob !== p) return false; const S = saida, dx = S.ponto.x - p.pos.x, dz = S.ponto.z - p.pos.z, d = Math.hypot(dx, dz) || 1, v = Math.min(6.6, 1.2 + d*3), k = Math.min(1, dt*8); p.vel.x += (dx/d*v - p.vel.x)*k; p.vel.z += (dz/d*v - p.vel.z)*k; return true;
  }

  return {
    saiu, guiar, get saida(){ return saida; },
    contato, avaliar, historico, faltas, juiz, criar, cancelar, get ativo(){ return !!lance || !!bola || !!saida; }, get parado(){ return !!lance && lance.fase === 'cartao'; }, get cobrador(){ return bola?.cob; }, get lance(){ return lance; }, get bola(){ return bola; },
    zerar(){ cancelar(); painel(null); faltas[0] = faltas[1] = 0; historico.length = 0; juiz.pos.set(-8.8, 0, 0); for (const p of players){ p.faltas = p.amarelos = 0; p.fora = 0; } },
    ver(v){ if (!juiz.obj) return; juiz.obj.visible = v; if (v) andar(juiz.pos.clone(), 0.016, 0, bs.pos); },
    // online: quem assiste recebe a posicao do arbitro e do cartao em vez de decidir
    foto(){ const a = juiz.anim?.alcance; return [juiz.pos.x, juiz.pos.z, juiz.dir, a ? a.w : 0, cartaoMesh.visible ? (cartaoMesh.material.color.g > 0.3 ? 1 : 2) : 0]; },
    seguir([x, z, dir, w, c], dt){ if (!juiz.obj) return; const k = Math.min(1, dt*10), ax = juiz.pos.x, az = juiz.pos.z; juiz.pos.x += (x - ax)*k; juiz.pos.z += (z - az)*k; juiz.dir = dir; juiz.anim.alcance = w > 0 ? { w, alvo: c ? [-0.16, 0.66, 0.12] : [-0.12, 0.05, 0.62], polo: c ? [-1, -0.2, 0.4] : [-0.8, -0.7, 0] } : null; const vx = (juiz.pos.x - ax)/Math.max(dt, 1e-3), vz = (juiz.pos.z - az)/Math.max(dt, 1e-3), s = Math.sin(dir), q = Math.cos(dir); juiz.anim.atualizar(dt, vx*q - vz*s, vx*s + vz*q); juiz.obj.position.copy(juiz.pos); juiz.obj.rotation.y = dir;
      cartaoMesh.visible = c > 0; if (c){ cartaoMesh.material.color.set(c === 1 ? '#ffd500' : '#e3101c'); cartaoMesh.material.emissive.copy(cartaoMesh.material.color); juiz.obj.updateWorldMatrix(true, true); juiz.anim.maoD.getWorldPosition(cartaoMesh.position); cartaoMesh.position.y += 0.2; cartaoMesh.rotation.y = dir + Math.PI/2; } },
    // segura o cobrador no lugar e os adversarios a distancia
    travar(p, dt){
      if (!bola) return; const { cob, b, raio, contra } = bola; if (p === cob){ p.vel.set(0, 0, 0); p.pos.set(b.x - Math.sin(p.dir)*0.72, 0, b.z - Math.cos(p.dir)*0.72); return; }
      let dx = p.pos.x - b.x; const dz = p.pos.z - b.z, l = Math.hypot(dx, dz) || 1; if (p.idx !== 0 && l < raio && p.team === contra){ if (bola.reposicao && b.x*(b.x + dx/l*raio) > 0 && Math.abs(b.x + dx/l*raio) > HX) dx = -Math.sign(b.x)*Math.abs(dx || 0.5); p.pos.x = lim(b.x + dx/l*raio, -HX + 0.5, HX - 0.5); p.pos.z = lim(b.z + dz/l*raio, -HZ + 0.5, HZ - 0.5); }
      if ((bola.penalti || bola.livreDireto) && p.idx !== 0 && (p.pos.z - b.z)*bola.s > -1.5) p.pos.z = b.z - bola.s*1.5;
    },
    bot(p, dt){ if (!bola || bola.cob !== p) return false; if (bola.reposicao){ if (bola.t > 0.9 && livre(p)) passar(p); return true; } if (bola.t > 1.5 && livre(p) && p.cd <= 0){ const d = Math.hypot(p.pos.x, p.pos.z - bola.golDele); if (d < 14){ bola.mira ??= (Math.random() < 0.5 ? -1 : 1)*(0.7 + Math.random()*0.6); p.dir = Math.atan2(bola.mira - p.pos.x, bola.golDele - p.pos.z); chutar(p, 16 + Math.random()*5); } else if (bola.t < 2.6) passar(p); else chutar(p, 15); } return true; },
    atualizar(dt){
      if (!juiz.obj) return; for (const p of players) if (p.fora > 0 && !state.paused){ p.fora -= dt; if (p.fora <= 0){ p.fora = 0; p.pos.set(-HX + 0.8, 0, p.team === 0 ? 4.6 : -4.6); if (p === state.expulso && !state.online){ state.expulso = null; players[2].humano = false; state.myId = 1; p.humano = true; } } }
      if (lance && lance.fase === 'lance'){ lance.t += dt; if (lance.t > 0.75){ lance.fase = 'cartao'; lance.t = 0; state.paused = true; bs.owner = null; bs.vel.set(0, 0, 0); const { p, v } = lance; p.anim.limpar(); p.vel.set(0, 0, 0); const d = V(p.pos.x - v.pos.x, 0, p.pos.z - v.pos.z); if (d.length() < 1.3) p.pos.addScaledVector(d.lengthSq() ? d.normalize() : V(1, 0, 0), 1.2); p.pos.x = lim(p.pos.x, -HX + 1, HX - 1); p.pos.z = lim(p.pos.z, -HZ + 1, HZ - 1);
          juiz.pos.set(lim(p.pos.x - 1.75, -HX + 0.5, HX - 0.5), 0, lim(p.pos.z + 0.3, -HZ + 0.5, HZ - 0.5)); if (Math.abs(juiz.pos.x - p.pos.x) < 1) juiz.pos.x = p.pos.x + 1.75; juiz.dir = Math.atan2(p.pos.x - juiz.pos.x, p.pos.z - juiz.pos.z); juiz.vel.set(0, 0, 0); p.dir = juiz.dir + Math.PI; p.obj.position.copy(p.pos); p.obj.rotation.y = p.dir;
          const m = juiz.pos.clone().lerp(p.pos, 0.5), l = V(Math.cos(juiz.dir), 0, -Math.sin(juiz.dir)); if (l.x*m.x + l.z*m.z > 0) l.negate(); lance.angulo = Math.atan2(l.x, l.z); cenas.foco({ p: m.clone().addScaledVector(l, 3.5).add(V(0, 1.55, 0)), a: m.clone().add(V(0, 1.42, 0)), f: 42 });
          painel({ cartao: lance.cartao, titulo: lance.penalti ? 'Pênalti' : lance.livreDireto ? 'Tiro livre' : 'Falta', nome: p.name, motivo: lance.motivo, faltas }); } }
      else if (lance){ lance.t += dt; const t = lance.t, w = Math.min(1, Math.max(0, (t - 0.35)*3.2))*Math.min(1, Math.max(0, (3.1 - t)*4)); juiz.anim.alcance = lance.cartao ? { w, alvo: [-0.16, 0.66, 0.12], polo: [-1, -0.2, 0.4] } : { w, alvo: [-0.12, 0.05, 0.62], polo: [-0.8, -0.7, 0] }; andar(juiz.pos, dt, 0, lance.p.pos);
        if (lance.cartao){ cartaoMesh.visible = w > 0.3; cartaoMesh.material.color.set(lance.cartao === 'amarelo' ? '#ffd500' : '#e3101c'); cartaoMesh.material.emissive.set(lance.cartao === 'amarelo' ? '#ffd500' : '#e3101c'); juiz.obj.updateWorldMatrix(true, true); const m = juiz.anim.maoD; m.getWorldPosition(cartaoMesh.position); cartaoMesh.position.y += 0.2; cartaoMesh.rotation.y = lance.angulo; } if (t > 3.3) armar(); return; }
      if (bola){ bola.t += dt; if (bs.owner !== bola.cob) bola = null; else if (bola.reposicao ? bola.t > 4 : bola.t > 9) if (livre(bola.cob)) bola.reposicao ? passar(bola.cob) : chutar(bola.cob, 17); }
      if (saida) conduzirSaida(dt);
      const lado = -HX - 0.45, alvo = V(lado, 0, lim(bs.pos.z*0.82, -15, 15)); if (Math.abs(juiz.pos.x - lado) > 8 && Math.abs(bs.pos.z - juiz.pos.z) < 3) alvo.z += 4; andar(alvo, dt, 5.2, bs.pos);
    }
  };
}
