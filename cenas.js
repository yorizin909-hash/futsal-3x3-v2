// Cenas de abertura (arena, entrada, hino, posicionamento) e cameras de jogo.
export function criarCenas({ exterior, visual, arbitro, THREE, camera, state, players, bs, arena, HOMES, HZ, animar, reposicionar, aoComecar, tremor }){
  const V = (x, y, z) => new THREE.Vector3(x, y, z), suave = k => { k = Math.min(1, Math.max(0, k)); return k*k*(3 - 2*k); }, pos = V(20, 9, 0), alvo = V(0, 0, 0), foco = V(0, 0, 0);
  const curva = (...p) => new THREE.CatmullRomCurve3(p.map(q => V(...q)));
  const olhar = (p, a, fov) => { pos.copy(p); alvo.copy(a); camera.position.copy(p); camera.lookAt(a);
    arena.tunel(p.x < 17, p);                                   // visto de tras, o tunel taparia a lateral
    const perto = arena.favela ? 0.1 : Math.max(0.1, (p.x - 16.9)*1.2);            // dentro da arquibancada, corta o que ficaria na frente da lente
    if (Math.abs(camera.fov - fov) > 0.01 || Math.abs(camera.near - perto) > 0.01){ camera.fov = fov; camera.near = perto; camera.updateProjectionMatrix(); } };


  // ---------- cameras de jogo ----------
  const MODOS = ['TV', 'Perto', 'Clássica']; let modo = 0, fixo = null, autor = null, tGol = 0; const lembrar = () => { modo = 0; try { modo = +localStorage.getItem('camera') || 0; } catch {} }; lembrar();
  function camJogo(dt, seco){
    const eu = players[state.myId], k = seco ? 1 : 1 - Math.exp(-dt*3.4), v = bs.vel, luva = eu.idx === 0, px = luva ? 0 : 0.3, pz = luva ? 0 : 0.25;
    foco.lerp(V(THREE.MathUtils.lerp(bs.pos.x, eu.pos.x, px) + v.x*0.12, 0, THREE.MathUtils.lerp(bs.pos.z, eu.pos.z, pz) + THREE.MathUtils.clamp(v.z*0.22, -3, 3)), k);
    let p, a, f;
    if (modo === 0){ const z = THREE.MathUtils.clamp(foco.z, -9.5, 9.5); p = V(27.2, 12.7, z*0.94); a = V(0, 0.15, z); f = 26.5; }   // lateral, longe e com zoom: a quadra inteira na altura, so desliza com a bola
    else if (modo === 1 && luva){ const s = eu.team ? -1 : 1; p = V(eu.pos.x*0.45, 4.05, s*(HZ + 3.0)); a = V(eu.pos.x*0.3 + foco.x*0.3, 0.3, s*(HZ - 8)); f = 56; }      // atras do proprio gol
    else if (modo === 1){ const s = eu.team ? -1 : 1; p = V(eu.pos.x*0.86, 3.5, s*Math.min(28.5, s*eu.pos.z + 7.4)); a = V(THREE.MathUtils.lerp(eu.pos.x, foco.x, 0.45), 0.9, THREE.MathUtils.lerp(eu.pos.z - 5.5*s, foco.z - s, 0.4)); f = 52; }
    else { const s = eu.team ? -1 : 1; p = V(foco.x*0.4, 10.4, s*Math.min(29.5, s*foco.z*0.9 + 17.2)); a = V(foco.x*0.45, 0, foco.z*0.9 - 1.2*s); f = 46; }
    if (tGol > 0 && autor){ p = V(THREE.MathUtils.clamp(autor.pos.x + Math.sin(autor.dir)*4.6 + 0.8, -9.4, 9.4), 1.5, THREE.MathUtils.clamp(autor.pos.z + Math.cos(autor.dir)*4.6, -18, 18)); a = V(autor.pos.x, 1.35, autor.pos.z); f = 38; }
    if (fixo && !seco){ if (!fixo.macio) return [fixo.p, fixo.a, fixo.f]; const q = 1 - Math.exp(-dt*fixo.macio*(pos.distanceTo(fixo.p) > 9 ? 40 : 1)); return [pos.clone().lerp(fixo.p, q), alvo.clone().lerp(fixo.a, Math.min(1, q*1.4)), camera.fov + (fixo.f - camera.fov)*q]; }
    const q = seco ? 1 : 1 - Math.exp(-dt*(modo === 1 ? 5.5 : 3.6)); return [pos.clone().lerp(p, q), alvo.clone().lerp(a, q), camera.fov + (f - camera.fov)*q];
  }

  // ---------- caminhada por pontos ----------
  function andar(p, pontos, s, v, dt){                       // s: metros ja percorridos
    let x = pontos[0][0], z = pontos[0][1], dx = 0, dz = 0, andando = s > 0;
    for (let i = 0; i < pontos.length - 1; i++){ const [ax, az] = pontos[i], [bx, bz] = pontos[i + 1], l = Math.hypot(bx - ax, bz - az) || 1e-6; dx = (bx - ax)/l; dz = (bz - az)/l; if (s <= l || i === pontos.length - 2){ const q = Math.min(l, Math.max(0, s)); x = ax + dx*q; z = az + dz*q; if (s >= l) andando = false; break; } s -= l; }
    p.pos.set(x, 0, z); const ve = andando ? v : 0; p.vel.x += (dx*ve - p.vel.x)*Math.min(1, dt*8); p.vel.z += (dz*ve - p.vel.z)*Math.min(1, dt*8); return andando ? Math.atan2(dx, dz) : null;
  }
  const virar = (p, dir, dt, r = 7) => { let d = dir - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir += d*Math.min(1, dt*r); };
  const X_FILA = -0.6, vaga = p => [X_FILA, (p.team ? -1 : 1)*(0.95 + (2 - p.idx)*1.05)], raia = p => (p.team ? -1 : 1)*0.72;
  const mostrar = dt => { for (const p of players){ animar(p, dt); p.obj.position.copy(p.pos); p.obj.rotation.y = p.dir; } };
  const PLANTAO = Math.PI/2;                                  // de frente para a camera principal

  // ---------- roteiro ----------
  const vooF = [curva([-9, 5, 18], [-6, 7.5, 6], [0, 6.5, 9], [5, 4.6, 7]), curva([-4, 3, -14], [-8, 2.5, -9], [2, 3, -5], [13, 1.5, 0])], voo = curva([-15, 7.5, 21], [-12, 10, 6], [-3, 9, 11], [8, 6.5, 10]), vooA = curva([3, 9, -12], [6, 8, -10], [8, 5, -8], [13.5, 1.5, 0]);
  const CENAS = [
    { dur: 9.5, inicio(){ if (arena.favela){ arbitro().ver(false); arena.aberto(1); arena.vibrar(1); for (const p of players) p.obj.visible = false; return; } const e = exterior(); arbitro().ver(false); arena.grupo.visible = false; e.grupo.visible = true; visual().fora(true); arena.moverLuz(e.DZ); arena.fogoFora([[-9, 3.2, e.DZ + 9], [9, 3.2, e.DZ + 2], [-8.5, 3.2, e.DZ - 9], [8.5, 3.2, e.DZ - 13]], 46); for (const p of players) p.obj.visible = false; },
      passo(t, dt){ if (arena.favela){ const k = suave(t/9.4), [a, b] = arena.voo; for (const p of players) p.obj.visible = false; olhar(curva(...a).getPoint(k), curva(...b).getPoint(k), 52); return; } const z = exterior().DZ; exterior().atualizar(dt); for (const p of players) p.obj.visible = false;
        if (t < 4.6){ const k = suave(t/4.6); olhar(V(3.6 - k*2.2, 1.55 + k*0.9, z + 27 - k*10), V(-0.6, 4.4 + k*1.6, z - 20), 48); }                                  // andando no meio da torcida
        else { const k = suave((t - 4.6)/4.9); olhar(V(-10 + k*9, 4.2 + k*8.5, z + 20 - k*1.5), V(0, 7.6 + k*1.8, z - 28), 50); } },                                  // sobe e mostra a fachada
      fim(){ if (arena.favela){ for (const p of players) p.obj.visible = true; return; } const e = exterior(); if (!e || !e.grupo.visible) return; e.grupo.visible = false; arena.grupo.visible = true; visual().fora(false); arena.moverLuz(0); arena.fogoFora([[0, 5, 0], [0, 5, 0], [0, 5, 0], [0, 5, 0]], 0); for (const p of players) p.obj.visible = true; } },
    { dur: 5, inicio(){ arena.aberto(1); arena.vibrar(1); for (const p of players){ p.pos.set(21.2, 0, raia(p)); p.vel.set(0, 0, 0); p.dir = -PLANTAO; } },
      passo(t, dt){ const k = suave(t/5); olhar((arena.favela ? vooF[0] : voo).getPoint(k), (arena.favela ? vooF[1] : vooA).getPoint(k), 50); } },
    { dur: 16, inicio(){ arena.aberto(1); arena.vibrar(1); },
      passo(t, dt){
        const ve = 1.7; for (const p of players){ const [vx, vz] = vaga(p), giro = andar(p, [[21.2, raia(p)], [3.4, raia(p)], [vx, vz]], ve*t - p.idx*1.25 + 3.4, ve, dt); virar(p, giro ?? PLANTAO, dt); }
        if (t < 3.8){ const k = suave(t/3.8); olhar(V(9 - k*1.2, 0.8 + k*0.5, 2.6 - k*0.5), V(15 - k*2.6, 1.25, 0), 40); }                                             // na boca do tunel
        else if (t < 6.8){ const k = (t - 3.8)/3; olhar(V(-3 - k*1.5, 2.2 + k*0.6, 3 + k*2), V(-17, 4.6, 8.8 + k*1.2), 50); }                                       // bandeirao e sinalizadores do time da casa
        else if (t < 9.8){ const k = (t - 6.8)/3; olhar(V(-3 - k*1.5, 2.2 + k*0.6, -3 - k*2), V(-17, 4.6, -8.8 - k*1.2), 50); }                                    // e os do visitante
        else if (t < 13){ const k = (t - 9.8)/3.2; olhar(V(4.4 - k*1.6, 1.3, -5 + k*0.6), V(1.6 - k*2, 1.25, 0.2), 42); }                                          // times chegando ao centro
        else { const k = suave((t - 13)/3); olhar(V(8.6 - k*1.2, 2.6 - k*0.6, 4.5 - k*2.5), V(-0.6, 1.7, 0), 46); }
      } },
    { dur: 13, inicio(){ arena.vibrar(0.75); },
      passo(t, dt){
        const w = suave((t - 0.2)/1.1)*suave((12.9 - t)/0.8); for (const p of players){ const [x, z] = vaga(p); p.pos.set(x, 0, z); p.vel.set(0, 0, 0); virar(p, PLANTAO, dt); p.anim.hino = w; }
        if (t < 4.8){ const k = t/4.8, z = 3.5 - k*3; olhar(V(1.35, 1.72, z + 0.45), V(X_FILA, 1.6, z - 0.1), 34); }                                           // rosto a rosto, time da casa
        else if (t < 9.6){ const k = (t - 4.8)/4.8, z = -0.5 - k*3; olhar(V(1.35, 1.72, z - 0.45), V(X_FILA, 1.6, z + 0.1), 34); }
        else { const k = suave((t - 9.6)/3.4); olhar(V(3.8 + k*5.2, 0.9 + k*1.5, 0), V(X_FILA - 1, 1.3 + k*1.3, 0), 48); }            // abre mostrando os dois times e a torcida
      }, fim(){ players.forEach(p => { p.anim.hino = 0; p.anim.parado = p.anim.basePadrao ?? p.anim.parado; }); } },
    { dur: 6.2, inicio(){ arena.vibrar(0); },
      passo(t, dt){
        arena.aberto(1 - suave((t - 1)/2));
        for (const p of players){ const h = HOMES[p.idx], s = p.team === 0 ? 1 : -1, de = vaga(p), para = [h[0]*s, h[1]*s], l = Math.hypot(para[0] - de[0], para[1] - de[1]), v = Math.max(2.4, l/3.9), g = andar(p, [de, para], v*(t - 0.3 - p.idx*0.12), v, dt); virar(p, g ?? (p.team === 0 ? Math.PI : 0), dt, 6); }
        foco.set(0, 0, 0); const [jp, ja, jf] = camJogoSeco(), k = suave((t - 2.4)/3.6), a = V(12 - t*0.9, 3.4 + t*0.9, 13 - t*2.2); olhar(a.lerp(jp, k), V(0, 0.8, 0).lerp(ja, k), 44 + (jf - 44)*k);
      }, fim(){ arena.aberto(0); } }
  ];
  const camJogoSeco = () => { const g = tGol; tGol = 0; const r = camJogo(0, true); tGol = g; return r; };
  let i = -1, t = 0;
  function entrar(n){ if (i >= 0) CENAS[i].fim?.(); i = n; t = 0; if (n >= CENAS.length) return encerrar(); CENAS[n].inicio(); }
  function encerrar(){ CENAS.forEach(c => c.fim?.()); i = -1; arena.vibrar(0); reposicionar(); foco.set(0, 0, 0); olhar(...camJogoSeco()); aoComecar(); }

  return {
    cancelar(){ CENAS.forEach(c => c.fim?.()); i = -1; fixo = null; tGol = 0; arena.vibrar(0); arena.aberto(0); },
    get ativa(){ return i >= 0; }, get cena(){ return i; }, cenas: CENAS, ir: (n, q) => { if (i !== n) entrar(n); t = q; },
    abrir(){ i = -1; tGol = 0; entrar(0); }, pular(){ if (i > 0 || t > 0.4) encerrar(); }, nome: () => modo === 1 && players[state.myId]?.idx === 0 ? 'Goleiro' : MODOS[modo], definir(m){ modo = m; }, lembrar,
    trocar(){ modo = (modo + 1) % MODOS.length; if (players[state.myId]?.idx !== 0) try { localStorage.setItem('camera', modo); } catch {} },
    direcao: (x, z) => modo === 0 ? [z, -x] : players[state.myId]?.team ? [-x, -z] : [x, z],          // na camera de TV, "direita" e o lado do ataque
    foco(f){ const saiu = fixo && !f; fixo = f; if (saiu){ foco.set(bs.pos.x*0.7, 0, bs.pos.z*0.8); olhar(...camJogo(0, true)); } },
    gol(q){ autor = q; tGol = q ? 2.3 : 0; if (q){ q.dir = Math.atan2(-q.pos.x || 1, -q.pos.z || 1); q.obj.rotation.y = q.dir; } }, get noGol(){ return tGol > 0; },
    atualizar(dt){
      if (i >= 0){ t += dt; if (t >= CENAS[i].dur) return entrar(i + 1); CENAS[i].passo(t, dt); mostrar(dt); return; }
      tGol = Math.max(0, tGol - dt); olhar(...camJogo(dt)); if (tremor.v > 0){ camera.position.x += (Math.random() - 0.5)*tremor.v*0.6; camera.position.y += (Math.random() - 0.5)*tremor.v*0.4; tremor.v = Math.max(0, tremor.v - dt*1.6); }
    }
  };
}
