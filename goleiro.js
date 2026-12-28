// Goleiro controlado por uma pessoa: posicionamento, voos, saida nos pes e reposicao com a mao ou no chutao.
export function criarGoleiro({ THREE, state, players, bs, scene, HZ, GOAL_W, R, GRAV, livre, gesto, entregar, maisLivre, jogo, regua = document.getElementById('dicaGol') }){
  const lim = THREE.MathUtils.clamp, AREA = 6.3, SEGURA = 6, gol = p => (p.team === 0 ? 1 : -1);
  // para onde a bola vai no plano do goleiro; null se nao vem nada para o gol
  function chute(p){ if (bs.owner) return null; const g = gol(p), vz = bs.vel.z*g; if (vz < 4.5 || bs.lastTouch === p) return null; const t = (p.pos.z - bs.pos.z)/bs.vel.z; if (t < 0.01 || t > 1.25) return null; const xg = bs.pos.x + bs.vel.x*(HZ*g - bs.pos.z)/bs.vel.z; if (Math.abs(xg) > GOAL_W/2 + 1.2) return null; return { t, x: bs.pos.x + bs.vel.x*t, y: Math.max(R, bs.pos.y + bs.vel.y*t + GRAV*t*t/2) }; }

  function voar(p, I){                                          // lado certo na hora certa quase sempre pega; errou o canto, fica no chao
    const c = chute(p), lado = Math.abs(I.x) > 0.3 ? Math.sign(I.x) : 0, k = 1 + 0.18*jogo.at(p, 'drible'); p.auto = false; p.defT = 0.9;
    const certo = c && (Math.abs(c.x - p.pos.x) < 0.45 || (lado && lado === Math.sign(c.x - p.pos.x))), dx = c ? c.x - p.pos.x : lado*1.4, esq = lado*Math.cos(p.dir) > 0;
    if (!lado || (certo && Math.abs(dx) < 0.45)){                // no lugar: encaixa a bola que vem no corpo
      const y = c ? c.y : 0.9; p.saveT = c ? Math.min(1, c.t + 0.25) : 0.55; p.alcance = 0.8*k; p.vel.set(c ? lim(dx/Math.max(c.t, 0.15), -2.4, 2.4) : 0, 0, 0); p.lockT = 0.55;
      if (y < 0.7) p.anim.tocar('golAgarraBaixo', { de: 0.3, vel: 1.8, entra: 0.06 }); else if (y < 1.6) p.anim.tocar('golAgarraMeio', { de: 0.05, vel: 1.2, entra: 0.06 }); else p.anim.tocar('golAgarraAlto', { de: 0.3, ate: 1.7, vel: 1.4, entra: 0.06 }); return;
    }
    p.saveT = c ? Math.min(1.1, c.t + 0.25) : 0.75; p.alcance = (certo ? 1.02 : 0.45)*k; p.vel.set(certo ? lim(dx/Math.max(c.t, 0.22), -4.6*k, 4.6*k) : lado*3.6*k, 0, 0); p.lockT = 1.3; p.voando = true;
    p.anim.tocar(esq ? 'golVoaEsq' : 'golVoaDir', { de: 0.55, vel: 1.5, acelera: [1.5, 2.4], entra: 0.08 });
  }
  function sair(p){                                             // sai nos pes de quem vem com a bola, ou mergulha na bola solta
    const d = bs.pos.clone().sub(p.pos); d.y = 0; const l = d.length(); if (l > 4.2) return; const k = 1 + 0.2*jogo.at(p, 'desarme'), esq = d.x*Math.cos(p.dir) - d.z*Math.sin(p.dir) > 0; d.normalize(); p.auto = false; p.defT = 1.4; p.lockT = 1.1; p.vel.copy(d.multiplyScalar(Math.min(6.4, 2.6 + l*1.5)*k)); p.blocoT = 0.6; if (!bs.owner){ p.saveT = 0.6; p.alcance = 0.95*k; }
    p.anim.tocar(esq ? 'golFechaEsq' : 'golFechaDir', { de: 0.35, vel: 1.5, acelera: [1.3, 2.2] });
  }
  function comBola(p, dt, I, anda){
    p.holdT += dt; const campo = p.team === 0 ? Math.PI : 0; if (anda) p.miraGol = Math.atan2(I.x, I.z); else p.miraGol ??= campo;
    if (livre(p) && p.holdT > 0.25){
      if (I.pass || p.holdT > SEGURA){ let q = null; if (anda && I.pass){ let m = 0.35; for (const o of players){ if (o.team !== p.team || o === p || o.fora > 0) continue; const x = o.pos.x - p.pos.x, z = o.pos.z - p.pos.z, s = (x*Math.sin(p.miraGol) + z*Math.cos(p.miraGol))/Math.hypot(x, z); if (s > m){ m = s; q = o; } } } q ||= maisLivre(p)[0]; if (q) entregar(p, q, 9); }
      else if (I.kick){                                         // chutao mirado: quanto mais segura, mais longe
        const f = lim(I.charge || 0, 0, 1), d = p.miraGol, k = 1 + 0.12*jogo.at(p, 'chute'); gesto(p, 'golChutao', 1.05, 2.08, 1.75, () => { bs.pos.y = Math.max(R, bs.pos.y); bs.owner = null; bs.lastTouch = p; p.cd = 0.8; state.chutou = { p, t: state.timeLeft }; state.distChute = 30; const v = (12 + f*11)*k; bs.vel.set(Math.sin(d)*v, 4 + f*3, Math.cos(d)*v); }, { ate: 3.1, sai: 0.25, dir: d });
      }
    }
  }
  const limpa = I => { I.pass = I.kick = I.slide = I.drib = false; I.pedido = null; };
  function comandar(p, dt, I){
    const tem = bs.owner === p, anda = Math.hypot(I.x, I.z) > 0.25, k = Math.min(1, dt*10), v = tem ? (p.gesto ? 0 : 3) : (jogo.correr(p, dt, I.sprint, anda) ? 6.3 : 4.7)*(1 + 0.08*jogo.at(p, 'velocidade')); let x = I.x, z = I.z;
    if (anda) p.auto = false; if (I.charging) I.charge = Math.min(1, (I.charge || 0) + dt*1.4);
    if (tem){ p.auto = false; comBola(p, dt, I, anda); if (I.kick) I.charge = 0; }
    else {
      p.miraGol = undefined; const aperta = I.charging && !p.apertou; if (livre(p) && !(p.defT > 0)){ if (aperta || (I.kick && !p.apertou)) voar(p, I); else if (I.slide) sair(p); } if (I.pass) p.auto = !p.auto;      // passe sem a bola: posicao automatica
      if (p.auto){ const g = HZ*gol(p), ax = lim(bs.pos.x*0.42, -1.5, 1.5), az = g*0.9; x = lim((ax - p.pos.x)*2.5, -1, 1); z = lim((az - p.pos.z)*2.5, -1, 1); }
      if (I.kick) I.charge = 0;
    }
    p.apertou = !!I.charging; limpa(I); if (p.lockT > 0) return; p.vel.x += (x*v - p.vel.x)*k; p.vel.z += (z*v - p.vel.z)*k;
  }
  // nao sai da propria area
  function cercar(p){ const g = HZ*gol(p), dz = p.pos.z - g, d = Math.hypot(p.pos.x, dz); if (d > AREA){ p.pos.x *= AREA/d; p.pos.z = g + dz*AREA/d; } }

  // ---------- ajuda na tela: alvo de onde o chute vai passar e a regua de comandos ----------
  const alvo = new THREE.Group(), mAlvo = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, depthTest: false, side: THREE.DoubleSide }); for (const [a, b] of [[0.3, 0.37], [0.05, 0.09]]) alvo.add(new THREE.Mesh(new THREE.RingGeometry(a, b, 32), mAlvo)); alvo.traverse(o => { o.renderOrder = 9; }); alvo.visible = false; scene.add(alvo);
  let texto = null; function ajuda(p, ativo, nome){
    const c = ativo && p ? chute(p) : null; alvo.visible = !!c; if (c){ alvo.position.set(c.x, c.y, p.pos.z - gol(p)*0.35); alvo.scale.setScalar(1 + Math.min(1, c.t)*1.3); mAlvo.color.set(Math.abs(c.x - p.pos.x) < 0.45 ? 0x4dff88 : 0xffd21f); }
    const tem = ativo && bs.owner === p, t = !ativo ? '' : tem ? `tem${Math.max(0, Math.ceil(SEGURA - (p.holdT || 0)))}` : 'sem' + !!p.auto; if (t === texto) return; texto = t; regua.classList.toggle('on', !!ativo); if (!ativo) return;
    const item = (k, d) => { const s = document.createElement('span'), b = document.createElement('kbd'); b.textContent = k; s.append(b, d); return s; }; regua.replaceChildren(...(tem ? [item(nome('J'), 'tocar para o companheiro'), item(nome('K'), 'segurar e soltar: chutão'), item(nome('W') + nome('A') + nome('S') + nome('D'), 'mirar')] : [item(nome('K'), 'voar para o lado que você segura'), item(nome('L'), 'sair nos pés'), item(nome('J'), p.auto ? 'posição automática ligada' : 'posição automática')])); if (tem && p.holdT > SEGURA - 3.05){ const e = document.createElement('strong'); e.textContent = 'Solte em ' + t.slice(3); regua.append(e); }
  }
  return { comandar, cercar, ajuda, chute, limpa };
}
