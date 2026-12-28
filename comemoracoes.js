// Comemoracoes: avalia o peso do gol na partida e escolhe da mais contida ate a corrida para a torcida.
const PI = Math.PI, seno = k => Math.sin(Math.min(1, Math.max(0, k))*PI/2), sv = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a)/(b - a))); return t*t*(3 - 2*t); };
export function avaliarGol({ antes, depois, lado, resta, total = 180, golsDoAutor = 1, drible = false, distancia = 0 }){
  const a = antes[lado], b = antes[1 - lado], dif = depois[lado] - depois[1 - lado], fim = 1 - resta/total; let n = 1, porque = [];
  if (a + b === 0){ n += 0.7; porque.push('abriu o placar'); } if (dif === 0){ n += 1.5; porque.push('empatou'); } if (a === b){ n += 1.1; porque.push('passou na frente'); } if (dif <= 1 && dif >= 0){ const k = 3*fim**1.6; n += k; if (fim > 0.75) porque.push('reta final'); }
  if (dif >= 3){ n -= 1.3 + (dif - 3)*0.4; porque.push('goleada'); } if (dif <= -1){ n -= 1.2; porque.push('ainda perde'); } if (golsDoAutor === 3){ n += 1.8; porque.push('três gols dele'); } if (drible){ n += 0.9; porque.push('golaço com drible'); } if (distancia > 13){ n += 0.7; porque.push('de longe'); }
  return { nota: n, nivel: n < 0.8 ? 0 : n < 2.8 ? 1 : n < 4.7 ? 2 : 3, porque };
}
// poses: t em segundos, h = escala da altura do jogador. Pes e maos em metros em relacao ao jogador (x esquerda, y altura, z frente)
const M = (h, x, y, z, p) => [x*h, y*h, z*h, p];
const SOLO = {
  joelhos: { dur: 3, corre: 0.75, vel: t => t < 0.75 ? 7 : Math.max(0, 6.8 - (t - 0.75)*5.2), pose(t, h){ if (t < 0.6) return ACORRE(t, h); const k = sv(0.6, 0.95, t), b = Math.sin(t*7)*0.05; return { alt: -0.5*h*k, incF: -0.16*k, d: [-0.15*h, 0.12*h, -0.42*h*k, 0, 1.15*k], e: [0.15*h, 0.12*h, -0.42*h*k, 0, 1.15*k], me: M(h, 0.68, 1.2 + b - 0.45*(1 - k), 0.12), md: M(h, -0.68, 1.2 + b - 0.45*(1 - k), 0.12), cabeca: [-0.4*k, 0] }; } },
  aviao: { dur: 3.4, vel: () => 5.6, curva: 0.85, pose(t, h){ const k = seno(t*3), b = Math.sin(t*5)*0.12; return { me: M(h, 0.82, 1.42 + b, -0.05), md: M(h, -0.82, 1.42 - b, -0.05), incL: -0.22*k, incF: 0.08 }; } },
  mortal: { dur: 2.6, vel: t => t < 0.85 ? 5.4 : t < 1.7 ? 1.6 : 0, pose(t, h){ if (t < 0.85) return ACORRE(t, h); const k = (t - 0.85)/0.8; if (k < 1){ const e = k < 0.5 ? 2*k*k*0.9 + 0.1*k : 1 - 2*(1 - k)*(1 - k)*0.9 - 0.1*(1 - k); return { volta: -2*PI*Math.min(1, e), alt: Math.sin(k*PI)*0.85*h, encolhe: Math.sin(k*PI) }; } const q = sv(0, 0.3, t - 1.65); return { alt: -0.14*h*(1 - q), me: M(h, 0.55, 1.1 + 0.85*q, 0.1), md: M(h, -0.55, 1.1 + 0.85*q, 0.1), cabeca: [-0.25*q, 0] }; } },
  danca: { dur: 3.6, vel: () => 0, pose(t, h){ const p = t*8.6, s = Math.sin(p), c = Math.cos(p), k = seno(t*4); return { incL: s*0.13*k, alt: (-0.09 - Math.abs(c)*0.06)*h*k, torce: s*0.28*k, d: M(h, -0.16 - Math.max(0, s)*0.1, 0.09 + Math.max(0, s)*0.13, 0.04), e: M(h, 0.16 + Math.max(0, -s)*0.1, 0.09 + Math.max(0, -s)*0.13, 0.04), me: M(h, 0.34, 1.28 + s*0.32, 0.36), md: M(h, -0.34, 1.28 - s*0.32, 0.36), cabeca: [0, s*0.25] }; } },
  coracao: { dur: 2.8, vel: () => 0, pose(t, h){ const k = seno(t*2.6), b = Math.sin(t*4)*0.02; return { me: M(h, 0.09, 1.05 + 0.88*k + b, 0.13, 0), md: M(h, -0.09, 1.05 + 0.88*k + b, 0.13, 0), incL: Math.sin(t*2.6)*0.07, cabeca: [-0.12, 0] }; } },
  silencio: { dur: 2.8, vel: () => 0, pose(t, h){ const k = seno(t*3); return { md: M(h, -0.02, 1.05 + 0.5*k, 0.2, 0.2), me: M(h, 0.42, 0.98, 0.02), incF: 0.05, cabeca: [0.02, Math.sin(t*1.6)*0.35] }; } },
  escudo: { dur: 3, vel: () => 0, pose(t, h){ const b = t < 1.7 ? Math.max(0, Math.sin(t*9))*0.13 : 0, k = sv(1.7, 2.1, t); return { md: k < 0.5 ? M(h, 0.05, 1.33, 0.17 + b, 0) : M(h, -0.6, 1.35, 0.3), me: k < 0.5 ? M(h, 0.36, 0.95, 0.05) : M(h, 0.6, 1.35, 0.3), incF: -0.06 - k*0.06, cabeca: [k ? -0.2 : 0.18, 0] }; } },
  ceu: { dur: 2.8, vel: () => 0, pose(t, h){ const k = seno(t*2); return { me: M(h, 0.24, 1.2 + 0.88*k, 0.08), md: M(h, -0.24, 1.2 + 0.88*k, 0.08), incF: -0.1*k, cabeca: [-0.55*k, 0] }; } },
  arqueiro: { dur: 3, vel: () => 0, pose(t, h){ const p = sv(0.4, 1.5, t), solta = t > 1.75 ? 1 : 0; return { torce: -0.4, me: M(h, 0.24, 1.52, 0.6), md: solta ? M(h, -0.5, 1.6, -0.12) : M(h, 0.14 - 0.28*p, 1.5, 0.5 - 0.42*p, -0.6), incF: solta ? 0.02 : -0.07*p, d: M(h, -0.24, 0.09, -0.22), e: M(h, 0.18, 0.09, 0.2), cabeca: [-0.1, 0.35] }; } },
  bebe: { dur: 3, vel: () => 0, pose(t, h){ const s = Math.sin(t*4.2); return { me: M(h, -0.12 + s*0.09, 1.1, 0.3), md: M(h, 0.12 + s*0.09, 1.12, 0.32), incL: -s*0.12, torce: s*0.12, cabeca: [0.42, 0] }; } },
  soco: { dur: 2.4, vel: t => t < 0.7 ? 5 : 0.5, pose(t, h){ const b = Math.abs(Math.sin(t*6.5)); return { md: M(h, -0.24, 1.25 + b*0.75, 0.25), me: M(h, 0.36, 1.05, 0.2), alt: b*0.16*h, cabeca: [-0.15, 0] }; } }
};
const ACORRE = (t, h) => ({ me: M(h, 0.5, 1.5 + Math.sin(t*9)*0.08, 0.12), md: M(h, -0.5, 1.5 - Math.sin(t*9)*0.08, 0.12), cabeca: [-0.15, 0] });
const OLA = (t, h, f) => { const b = Math.abs(Math.sin(t*5.2 + f)); return { me: M(h, 0.36, 1.75 + b*0.3, 0.12), md: M(h, -0.36, 1.75 + b*0.3, 0.12), alt: b*0.24*h, cabeca: [-0.25, 0] }; };
const TRISTE = [(t, h) => ({ me: M(h, 0.17, 1.66, -0.02, 0.5), md: M(h, -0.17, 1.66, -0.02, 0.5), incF: 0.05, cabeca: [0.3, 0] }), (t, h) => ({ me: M(h, 0.2, 0.62, 0.22, -0.6), md: M(h, -0.2, 0.62, 0.22, -0.6), alt: -0.1*h, incF: 0.12, costas: 0.42, d: M(h, -0.2, 0.09, 0), e: M(h, 0.2, 0.09, 0), cabeca: [0.3, 0] }), (t, h) => { const k = sv(0, 0.7, t); return { alt: -0.52*h*k, incF: 0.12*k, d: [-0.14*h, 0.12*h, -0.4*h*k, 0, 1.15*k], e: [0.14*h, 0.12*h, -0.4*h*k, 0, 1.15*k], me: M(h, 0.09, 1.62 - 0.6*k + 0.45*k, 0.15, 0.3), md: M(h, -0.09, 1.62 - 0.6*k + 0.45*k, 0.15, 0.3), cabeca: [0.5*k, 0] }; }, (t, h) => ({ me: M(h, 0.24, 1.0, 0.02, -0.9), md: M(h, -0.24, 1.0, 0.02, -0.9), cabeca: [0.35, Math.sin(t)*0.3] })];

export function criarComemoracoes({ THREE, state, players, bs, arena, cenas, HX, HZ, animar }){
  let F = null, ultima = []; const lim = THREE.MathUtils.clamp, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const esc = p => p.anim.modelo.scale.y/1.0;
  function sorteia(ops){ const b = ops.filter(o => !ultima.includes(o)); const k = (b.length ? b : ops)[Math.random()*(b.length || ops.length) | 0]; ultima = [k, ...ultima].slice(0, 5); return k; }
  function iniciar({ autor, lado, nivel, final = false }){
    const time = players.filter(p => p.team === lado && !(p.fora > 0)), A = autor && autor.team === lado && !(autor.fora > 0) ? autor : time.find(p => p.idx === 1) || time[0], sg = lado === 0 ? 1 : -1; for (const p of players){ p.anim.limpar(); p.gesto = null; p.vel.set(0, 0, 0); p.stun = p.lockT = p.slideT = 0; }
    bs.owner = null; F = { t: 0, A, lado, nivel, final, papel: new Map(), dur: [2.3, 4.2, 6.2, 9.8][nivel] }; arena.festa(lado, final ? 9 : F.dur); if (nivel === 3) arena.vibrar(1);
    const solo = sorteia(nivel === 0 ? ['soco', 'ceu'] : nivel === 1 ? ['aviao', 'coracao', 'escudo', 'arqueiro', 'danca', 'bebe', 'silencio', 'ceu', 'soco'] : ['joelhos', 'mortal', 'aviao', 'danca', 'joelhos']), preferida = A.comemora && SOLO[A.comemora] ? A.comemora : null, d = Math.atan2(-A.pos.x || 1, 0), dir = A.pos.x > -2 ? -PI/2 - 0.5*sg*Math.sign(1) : PI/2;
    F.papel.set(A, { solo: nivel === 3 ? null : preferida || solo, t0: 0.35, dir: Math.atan2((A.pos.x > 0 ? -1 : 1)*1, sg*0.55), alvo: nivel === 3 ? V(-HX - 0.35, 0, sg*4.2) : null }); F.solo = nivel === 3 ? 'torcida' : preferida || solo; let i = 0;
    for (const p of time) if (p !== A) F.papel.set(p, { junto: true, k: i++, goleiro: p.idx === 0, solo2: sorteia(['danca', 'soco', 'escudo', 'ceu']) });
    let j = Math.random()*4 | 0; for (const p of players) if (p.team !== lado && !(p.fora > 0)) F.papel.set(p, { triste: (j++ + (p.idx === 0 ? 2 : 0)) % 4 }); return F;
  }
  function virar(p, dir, dt, r = 9){ let e = dir - p.dir; e = Math.atan2(Math.sin(e), Math.cos(e)); p.dir += e*Math.min(1, dt*r); }
  function correr(p, x, z, v, dt, para = 0.35){ const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz), vv = d > para ? Math.min(v, d*4) : 0, k = Math.min(1, dt*7); p.vel.x += ((d ? dx/d : 0)*vv - p.vel.x)*k; p.vel.z += ((d ? dz/d : 0)*vv - p.vel.z)*k; p.pos.x += p.vel.x*dt; p.pos.z += p.vel.z*dt; if (vv > 0.6) virar(p, Math.atan2(dx, dz), dt); return d <= para + 0.1; }
  function atualizar(dt){
    if (!F) return; F.t += dt; const A = F.A, PA = F.papel.get(A), sg = F.lado === 0 ? 1 : -1; let altura;
    for (const [p, r] of F.papel){
      const h = esc(p); altura = 0; p.anim.pose = null; p.anim.mov.olhar = null;
      if (r.triste !== undefined){ p.vel.multiplyScalar(Math.pow(0.9, dt*60)); p.pos.addScaledVector(p.vel, dt); if (F.t > 0.5 + r.triste*0.15) p.anim.pose = TRISTE[r.triste](F.t - 0.5 - r.triste*0.15, h); }
      else if (p === A && F.nivel === 3){                       // corre para a torcida, sobe na placa e comemora com ela
        if (!r.sobe && correr(p, r.alvo.x + 0.5, r.alvo.z, 8.2, dt, 0.25)) r.sobe = F.t; if (!r.sobe) p.anim.pose = Math.sin(F.t*2.2) > -0.3 ? ACORRE(F.t, h) : { md: M(h, -0.2, 1.95, 0.25), cabeca: [-0.1, 0] };
        else { const q = F.t - r.sobe, k = sv(0.05, 0.5, q); virar(p, -PI/2, dt, 12); p.vel.set(0, 0, 0); p.pos.x += (-HX - 1.1 - p.pos.x)*Math.min(1, dt*7); p.pos.z += (r.alvo.z - p.pos.z)*Math.min(1, dt*7); altura = 0.95*k + Math.sin(k*PI)*0.38; const c = q % 3.2; p.anim.pose = q < 0.5 ? { alt: -0.12*h*Math.sin(k*PI), me: M(h, 0.45, 1.3 + k*0.5, 0.2), md: M(h, -0.45, 1.3 + k*0.5, 0.2) } : c < 1.5 ? { me: M(h, 0.55 + Math.sin(q*7)*0.1, 1.7 + Math.sin(q*7)*0.12, 0.12), md: M(h, -0.55 - Math.sin(q*7)*0.1, 1.7 + Math.sin(q*7)*0.12, 0.12), incF: -0.05, cabeca: [-0.2, Math.sin(q*2)*0.4] } : SOLO.escudo.pose(c - 1.5, h); if (p.anim.pose && !p.anim.pose.d) Object.assign(p.anim.pose, { d: M(h, -0.12, 0.09, 0), e: M(h, 0.12, 0.09, 0.03) }); }
      } else if (p === A){
        const S = SOLO[r.solo], q = F.t - r.t0; if (q < 0) p.anim.pose = ACORRE(F.t, h); else { const u = F.final ? q % (S.dur + 0.4) : Math.min(q, S.dur), v = S.vel(u); if (S.curva) r.dir += dt*S.curva*2; if (v < 0.4) virar(p, PI/2, dt, 5); else virar(p, r.dir, dt, 6); if (!(p.anim.pose?.volta)) { p.vel.set(Math.sin(p.dir)*v, 0, Math.cos(p.dir)*v); p.pos.addScaledVector(p.vel, dt); } p.anim.pose = S.pose(u, h); if (r.solo === 'joelhos' && u > 0.75) p.vel.set(0, 0, 0); if (Math.abs(p.pos.x) > HX - 1.3 || Math.abs(p.pos.z) > HZ - 1.6) r.dir = Math.atan2(-p.pos.x, -p.pos.z); }
      } else if (r.junto){                                      // companheiros chegam para o abraco
        const longe = r.goleiro && F.nivel < 3, a = (r.k ? 1 : -1)*0.95 + PI, bx = A.pos.x + (F.nivel === 3 ? 1.5 : Math.sin(a)*1.15), bz = A.pos.z + (F.nivel === 3 ? (r.k ? 1.05 : -1.05) : Math.cos(a)*1.15); if (F.nivel === 0 || longe){ p.anim.pose = F.nivel === 0 ? { md: M(h, -0.28, 1.5, 0.35), me: M(h, 0.36, 1.0, 0.05) } : OLA(F.t, h, r.k); virar(p, Math.atan2(A.pos.x - p.pos.x, A.pos.z - p.pos.z), dt); }
        else if (F.t > 0.4 + r.k*0.2 && correr(p, lim(bx, -HX - 0.3, HX - 0.7), lim(bz, -HZ + 0.7, HZ - 0.7), F.nivel === 3 ? 7.4 : 6.2, dt, 0.3)){ virar(p, F.nivel === 3 ? -PI/2 : Math.atan2(A.pos.x - p.pos.x, A.pos.z - p.pos.z), dt); p.anim.pose = F.nivel === 3 || F.t % 4 < 2 ? OLA(F.t, h, r.k*1.7) : SOLO[r.solo2].pose((F.t % 4) - 2, h); } else p.anim.pose = F.t > 0.4 ? { md: M(h, -0.35, 1.75, 0.2) } : ACORRE(F.t, h);
      }
      p.pos.x = lim(p.pos.x, p === A && F.nivel === 3 ? -HX - 1.2 : -HX - 0.35, HX + 0.35); p.pos.z = lim(p.pos.z, -HZ + 0.55, HZ - 0.55); animar(p, dt); p.obj.position.set(p.pos.x, altura || 0, p.pos.z); p.obj.rotation.y = p.dir;
    }
    // camera: acompanha o artilheiro de frente e, na torcida, abre para mostrar a arquibancada
    if (F.nivel === 3){ const s = PA.sobe, c = s ? sv(0, 1, F.t - s) : 0, fx = Math.sin(A.dir), fz = Math.cos(A.dir), q = s ? F.t - s : 0; const pa = V(lim(A.pos.x + fx*4.4 + 0.8, -HX + 0.5, HX - 0.5), 1.5, lim(A.pos.z + fz*4.4, -HZ + 1, HZ - 1)), pb = V(A.pos.x + 5.2 - q*0.12, 1.5 + q*0.13, A.pos.z - sg*(2.6 - q*0.5)); cenas.foco({ p: pa.lerp(pb, c), a: V(A.pos.x, 1.35 + (A.obj.position.y || 0)*0.85 + c*0.35, A.pos.z), f: 40 + c*8, macio: 6 }); }
    else if (F.nivel > 0){ const lon = F.nivel === 2 ? 4.6 : 3.9; F.ang ??= Math.atan2(lim(8 - A.pos.x, 2, 8), -sg*1.5); const cx = lim(A.pos.x + Math.sin(F.ang)*lon, -HX + 0.6, HX - 0.6), cz = lim(A.pos.z + Math.cos(F.ang)*lon, -HZ + 0.8, HZ - 0.8); cenas.foco({ p: V(cx, 1.45, cz), a: V(A.pos.x, 1.12, A.pos.z), f: 40, macio: 5 }); }
    if (!F.final && F.t >= F.dur) terminar();
  }
  let fim = null; function terminar(){ const f = fim; cancelar(); f?.(); }
  function cancelar(){ if (!F) return; F = null; arena.vibrar(0); cenas.foco(null); for (const p of players){ p.anim.pose = null; p.obj.position.y = 0; } }
  return { iniciar, atualizar, cancelar, terminar, aoFim(f){ fim = f; }, SOLO, get ativa(){ return !!F; }, get dados(){ return F; } };
}
