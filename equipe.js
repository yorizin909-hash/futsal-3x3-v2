// Inteligencia coletiva: quem pressiona, quem cobre, e onde o companheiro deve aparecer para receber.
export function criarEquipe({ THREE, players, bs, HX, HZ, eu, arb }){
  const lim = THREE.MathUtils.clamp, plano = new Map(), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const jogam = p => !(p.fora > 0) && p.stun <= 0;
  function livreLinha(a, b, time){ let m = 9; for (const q of players){ if (q.team === time || q.fora > 0) continue; const vx = b.x - a.x, vz = b.z - a.z, l = vx*vx + vz*vz || 1, k = lim(((q.pos.x - a.x)*vx + (q.pos.z - a.z)*vz)/l, 0, 1); m = Math.min(m, Math.hypot(q.pos.x - a.x - vx*k, q.pos.z - a.z - vz*k)); } return m; }
  // apoio: procura um espaco a 5-8 m do dono, com linha de passe aberta, longe dos marcadores e avancando
  function apoio(p, dono, dt){
    let P = plano.get(p); const gol = p.team === 0 ? -HZ : HZ, s = Math.sign(gol), base = dono.pos || dono; if (!P || P.tipo !== 'apoio'){ P = { tipo: 'apoio', t: 0, x: p.pos.x, z: p.pos.z, nota: -9 }; plano.set(p, P); } P.t -= dt;
    const nota = (x, z) => { const o = { x, z }, d = d2(o, base); let marc = 9; for (const q of players) if (q.team !== p.team && !(q.fora > 0)) marc = Math.min(marc, d2(o, q.pos)); const passe = livreLinha(base, o, p.team), frente = (z - base.z)*s;
      return -(d < 7.2 ? 0.2 : 0.07)*(d - 7.2)**2 - (d < 5 ? (5 - d)*2.6 : 0) + 1.5*Math.min(2.2, passe) + 0.75*Math.min(3.6, marc) + 0.16*lim(frente, -4, 8) + 0.05*Math.abs(x - base.x) - 0.045*d2(o, p.pos) - (Math.abs(x) > HX - 1.2 ? 0.8 : 0) - (Math.abs(z - gol) < 3 ? 1 : 0); };
    if (P.t <= 0 || nota(P.x, P.z) < P.nota - 1.6){ let m = { n: nota(P.x, P.z) + 0.35, x: P.x, z: P.z }; for (let i = 0; i < 22; i++){ const a = Math.random()*6.283, r = 5.5 + Math.random()*4.5, x = lim(base.x + Math.sin(a)*r, -HX + 1, HX - 1), z = lim(base.z + Math.cos(a)*r, -HZ + 2.5, HZ - 2.5), n = nota(x, z); if (n > m.n) m = { n, x, z }; } P.x = m.x; P.z = m.z; P.nota = m.n; P.t = 0.55 + Math.random()*0.5; }
    const d = Math.hypot(P.x - p.pos.x, P.z - p.pos.z); const po = Math.hypot(p.pos.x - base.x, p.pos.z - base.z); return { x: P.x, z: P.z, v: po < 4 || d > 2.6 ? 6.3 : d > 1 ? 4.7 : 2.4 };
  }
  function afastar(p, alvo){                                  // nao atropela o proprio companheiro
    for (const q of players){ if (q === p || q.team !== p.team || q.idx === 0 || q.fora > 0) continue; const dx = p.pos.x - q.pos.x, dz = p.pos.z - q.pos.z, d = Math.hypot(dx, dz) || 0.01, R = bs.owner === q ? 4.6 : 2.4; if (d < R){ const f = (R - d)*2.2; alvo.x += dx/d*f; alvo.z += dz/d*f; } } return alvo;
  }
  // decide o que fazer sem a bola
  function pensar(p, dt){
    const D = bs.owner, meuGol = p.team === 0 ? HZ : -HZ; if (D && D.team === p.team) return afastar(p, apoio(p, D, dt));
    const linha = players.filter(q => q.team === p.team && q.idx !== 0 && jogam(q)), humano = eu(); const custo = q => d2(q.pos, bs.pos) + (q === humano ? 0.4 : 0); const perto = linha.reduce((a, b) => custo(b) < custo(a) ? b : a, p);
    if (!D){ if (perto === p) { const t = Math.min(0.7, d2(p.pos, bs.pos)/7); return { x: bs.pos.x + bs.vel.x*t*0.8, z: bs.pos.z + bs.vel.z*t*0.8, v: 6.2 }; } return bs.lastTouch && bs.lastTouch.team === p.team ? afastar(p, apoio(p, perto, dt)) : afastar(p, { x: bs.pos.x*0.3 - Math.sign(perto.pos.x - p.pos.x || 1)*2, z: bs.pos.z + (meuGol - bs.pos.z)*0.38, v: 4.8 }); }
    if (perto === p){ const dz = meuGol - D.pos.z, dx = -D.pos.x, l = Math.hypot(dx, dz) || 1, d = d2(p.pos, D.pos), folga = D.truque ? 1.5 : d < 2.2 ? 0.75 : 1.1; return { x: D.pos.x + dx/l*folga + D.vel.x*0.18, z: D.pos.z + dz/l*folga + D.vel.z*0.18, v: d > 3 ? 6 : 4.9, pressao: true }; }
    const outro = players.filter(q => q.team !== p.team && q.idx !== 0 && q !== D && !(q.fora > 0))[0]; if (!outro) return { x: D.pos.x*0.4, z: D.pos.z + (meuGol - D.pos.z)*0.5, v: 5 };
    return afastar(p, { x: outro.pos.x*0.72 + D.pos.x*0.16, z: outro.pos.z + (meuGol - outro.pos.z)*0.24, v: d2(p.pos, outro.pos) > 4 ? 6 : 4.8 });
  }
  // com a bola: vale a pena tocar?
  function passeBom(p){ const gol = p.team === 0 ? -HZ : HZ; let m = null; for (const q of players){ if (q === p || q.team !== p.team || q.idx === 0 || !jogam(q)) continue; const d = d2(p.pos, q.pos); if (d < 3 || d > 16) continue; const linha = livreLinha(p.pos, q.pos, p.team), av = (Math.abs(p.pos.z - gol) - Math.abs(q.pos.z - gol)); let marc = 9; for (const o of players) if (o.team !== p.team && o.idx !== 0) marc = Math.min(marc, d2(o.pos, q.pos)); const n = Math.min(2, linha) + av*0.16 + Math.min(3, marc)*0.45; if (linha > 0.95 && (!m || n > m.n)) m = { q, n }; } return m; }
  return { pensar, passeBom, apoio, linha: (a, b) => livreLinha(a.pos, b.pos, a.team), limpar(){ plano.clear(); } };
}
