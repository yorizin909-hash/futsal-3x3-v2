// Corpo inteiro com fisica simples: pe de apoio cravado no chao, passos dados quando o corpo pede, quadril sobre o apoio,
// tronco e bracos com inercia. Usado nos dribles e nas quebras de equilibrio do marcador.
import * as THREE from 'three';
const sv = u => u*u*(3 - 2*u), lim = (x, a, b) => Math.max(a, Math.min(b, x));
class Mola { constructor(w, z, x = 0){ this.w = w; this.z = z; this.x = x; this.v = 0; } ir(alvo, dt){ const n = Math.max(1, Math.ceil(dt/0.008)), h = dt/n; for (let i = 0; i < n; i++){ this.v += (this.w*this.w*(alvo - this.x) - 2*this.z*this.w*this.v)*h; this.x += this.v*h; } return this.x; } }
export class Passos {
  constructor(p){
    this.p = p; this.h = p.anim.modelo.scale.y/1.12; this.Y = 0.098*this.h*1.12; this.t = 0; const O = p.anim.ossos; p.obj.updateMatrixWorld(true);
    this.pes = ['Right', 'Left'].map((L, i) => { const w = new THREE.Vector3().setFromMatrixPosition(O[L + 'Foot'].matrixWorld), solto = w.y > this.Y + 0.07; return { L, lado: i ? 1 : -1, w, modo: solto ? 'passo' : 'chao', de: w.clone(), para: w.clone(), t: 0, dur: 0.2, alt: 0.06, pit: 0, peso: 0, vel: new THREE.Vector3(), ant: w.clone() }; });
    this.incF = new Mola(13, 0.72); this.incL = new Mola(13, 0.7); this.alt = new Mola(15, 0.85); this.tor = new Mola(12, 0.65); this.dx = new Mola(12, 0.9); this.dz = new Mola(12, 0.9); this.giro = 0;
    this.br = ['md', 'me'].map((n, i) => ({ n, s: i ? 1 : -1, x: new Mola(10.5, 0.62, (i ? 1 : -1)*0.34), y: new Mola(10.5, 0.62, 1.0), z: new Mola(10.5, 0.62, 0.12) })); { const c = Math.cos(p.dir), s = Math.sin(p.dir); for (const b of this.br){ const w = new THREE.Vector3().setFromMatrixPosition(O[b.s < 0 ? 'RightHand' : 'LeftHand'].matrixWorld).sub(p.pos); b.x.x = w.x*c - w.z*s; b.y.x = w.y; b.z.x = w.x*s + w.z*c; } }
    this.a = new THREE.Vector3(); this.vAnt = p.vel.clone();
  }
  // o: { d, e: alvo no mundo (ou null), incF, incL, alt, torce, giro, braco, cab }
  atualizar(dt, o){
    const p = this.p, h = this.h, yaw = p.dir + (o.giro || 0), fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw), v = p.vel, vel = Math.hypot(v.x, v.z), giroV = Math.abs((o.giro || 0) - this.giro)/Math.max(dt, 1e-3); this.giro = o.giro || 0; this.t += dt; if (dt <= 0) return this.pose;
    this.a.lerp(new THREE.Vector3((v.x - this.vAnt.x)/dt, 0, (v.z - this.vAnt.z)/dt).clampLength(0, 22), Math.min(1, dt*10)); this.vAnt.copy(v);
    const ideal = (q, lead) => new THREE.Vector3(p.pos.x + lx*q.lado*0.135*h + fx*0.03 + v.x*lead, this.Y, p.pos.z + lz*q.lado*0.135*h + fz*0.03 + v.z*lead);
    this.pes.forEach((q, i) => { q.ant.copy(q.w); const alvo = i ? o.e : o.d, outro = this.pes[1 - i];
      if (alvo){ if (q.modo !== 'livre'){ q.modo = 'livre'; q.t = 0; q.de.copy(q.w); } q.t += dt; const u = sv(Math.min(1, q.t/0.11)); q.w.lerpVectors(q.de, alvo, u); q.pit += ((alvo.y > this.Y + 0.05 ? 0.35 : 0.05) - q.pit)*Math.min(1, dt*14); return; }
      if (q.modo === 'livre'){ q.modo = 'passo'; q.de.copy(q.w); q.t = 0; q.dur = 0.17; q.alt = 0.02; }
      if (q.modo === 'chao'){
        const id = ideal(q, 0.1), d = Math.hypot(q.w.x - id.x, q.w.z - id.z), lim1 = 0.17 + vel*0.05, apoio = outro.modo === 'chao', estica = Math.hypot(q.w.x - p.pos.x, q.w.z - p.pos.z) > 0.52*h; const pior = !apoio || d >= Math.hypot(outro.w.x - ideal(outro, 0.1).x, outro.w.z - ideal(outro, 0.1).z) - 0.01;
        if ((d > lim1 && apoio && pior) || (estica && (outro.modo !== 'passo' || outro.t > outro.dur*0.55))){ q.modo = 'passo'; q.de.copy(q.w); q.t = 0; q.dur = lim(0.27 - vel*0.022 - Math.min(0.05, giroV*0.008), 0.15, 0.27); q.alt = (0.055 + Math.min(0.09, vel*0.022))*h; }
        const tras = -((q.w.x - p.pos.x)*fx + (q.w.z - p.pos.z)*fz); const pt = lim((tras - 0.16)*2.4, 0, 0.75); q.pit += (pt - q.pit)*Math.min(1, dt*16); q.w.y = this.Y + q.pit*0.075*h; }
      if (q.modo === 'passo'){ q.t += dt; const u = Math.min(1, q.t/q.dur); q.para.copy(ideal(q, 0.13 + (1 - u)*q.dur)); const s = sv(u); q.w.x = q.de.x + (q.para.x - q.de.x)*s; q.w.z = q.de.z + (q.para.z - q.de.z)*s; q.w.y = q.de.y + (this.Y - q.de.y)*s + Math.sin(Math.PI*Math.pow(u, 0.85))*q.alt; q.pit += ((u < 0.45 ? 0.55 : -0.22) - q.pit)*Math.min(1, dt*15); if (u >= 1){ q.modo = 'chao'; q.w.y = this.Y; } } });
    for (const q of this.pes) q.vel.lerp(new THREE.Vector3().copy(q.w).sub(q.ant).divideScalar(dt), Math.min(1, dt*14));
    // quadril: fica sobre os pes que apoiam e desce quando a perna estica
    let sx = 0, sz = 0, n = 0; for (const q of this.pes) if (q.modo === 'chao'){ sx += q.w.x - p.pos.x; sz += q.w.z - p.pos.z; n++; } const so = n === 1 ? 0.42 : 0.22, bx = n ? lim(sx/n*so, -0.13, 0.13) : 0, bz = n ? lim(sz/n*so, -0.1, 0.1) : 0; const px = this.dx.ir(bx, dt), pz = this.dz.ir(bz, dt);
    const Hq = 1.02*h, P = 0.905*h; let teto = 0; for (const q of this.pes) if (q.modo !== 'passo'){ const d = Math.hypot(q.w.x - p.pos.x - px, q.w.z - p.pos.z - pz) - 0.05; teto = Math.min(teto, Math.sqrt(Math.max(0.12, P*P - Math.max(0, d)**2)) + q.w.y - Hq + 0.03); }
    const alt = this.alt.ir(Math.min(teto, (o.alt || 0)*h - 0.045*h), dt), af = (this.a.x*fx + this.a.z*fz)*0.013, al = -(this.a.x*lx + this.a.z*lz)*0.014, iF = this.incF.ir(lim((o.incF || 0) + af + 0.05, -0.4, 0.5), dt), iL = this.incL.ir(lim((o.incL || 0)*0.85 + al, -0.45, 0.45), dt);
    // ombros giram contra o quadril; bracos buscam o equilibrio com atraso
    const R = this.pes[0], E = this.pes[1], tz = ((R.w.x - E.w.x)*fx + (R.w.z - E.w.z)*fz), tor = this.tor.ir(lim((o.torce || 0) + tz*0.34, -0.5, 0.5), dt), c = Math.cos(p.dir), s = Math.sin(p.dir), loc = w => { const X = w.x - p.pos.x, Z = w.z - p.pos.z; return [X*c - Z*s, w.y, X*s + Z*c]; };
    const pose = this.pose = { incF: iF, incL: iL, alt, giro: o.giro || 0, torce: tor*0.5, desl: [px*c - pz*s, px*s + pz*c], cabeca: o.cab || null };
    for (const [q, k] of [[R, 'd'], [E, 'e']]){ const l = loc(q.w); pose[k] = [l[0], l[1], l[2], 0, q.pit]; }
    const g = o.giro || 0, cg = Math.cos(g), sg = Math.sin(g), abre = (o.braco || 0)*0.24 + Math.min(0.2, Math.abs(iL)*0.6 + giroV*0.012); for (const b of this.br){ const pe = b.s < 0 ? E : R, vf = (pe.vel.x*fx + pe.vel.z*fz)*0.05, lado = Math.max(0, -iL*b.s); const X = b.x.ir(b.s*(0.33 + abre + lado*0.35)*h, dt), Yb = b.y.ir((1.0 + abre*0.75 + lado*0.75 - alt*0.3)*h, dt), Z = b.z.ir((0.13 + lim(vf, -0.22, 0.28))*h, dt); pose[b.n] = [X*cg + Z*sg, Yb + alt*0.8, -X*sg + Z*cg, -0.5]; }
    return pose;
  }
}
