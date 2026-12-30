// Texturas PBR geradas no codigo: cor, relevo (normal) e rugosidade, com desgaste e sujeira.
import * as THREE from 'three';

function sorteio(semente){ let s = semente*2654435761 >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s/4294967296; }; }
// ruido em varias escalas que se repete sem emenda; ax/ay esticam (fibras, escovado)
const guardados = new Map();                                  // o mesmo ruido e pedido por varios cenarios; ninguem escreve nele depois de pronto
export function ruido(n, cel, oitavas = 5, semente = 1, ax = 1, ay = 1){
  const k = [n, cel, oitavas, semente, ax, ay].join(); if (guardados.has(k)) return guardados.get(k); const r = gerar(n, cel, oitavas, semente, ax, ay); if (n <= 512) guardados.set(k, r); return r;
}
function gerar(n, cel, oitavas, semente, ax, ay){
  const out = new Float32Array(n*n); let amp = 1, soma = 0;
  for (let o = 0; o < oitavas; o++){
    const cx = Math.min(n, Math.max(1, Math.round(cel*ax)) << o), cy = Math.min(n, Math.max(1, Math.round(cel*ay)) << o), r = sorteio(semente + o*17), g = new Float32Array(cx*cy); for (let i = 0; i < g.length; i++) g[i] = r();
    const X0 = new Int32Array(n), X1 = new Int32Array(n), SX = new Float64Array(n); for (let x = 0; x < n; x++){ const fx = x*cx/n, x0 = fx | 0, tx = fx - x0; X0[x] = x0; X1[x] = (x0 + 1) % cx; SX[x] = tx*tx*(3 - 2*tx); }
    for (let y = 0; y < n; y++){
      const fy = y*cy/n, y0 = fy | 0, ty = fy - y0, sy = ty*ty*(3 - 2*ty), a = y0*cx, b = ((y0 + 1) % cy)*cx;
      for (let x = 0; x < n; x++){ const x0 = X0[x], x1 = X1[x], sx = SX[x], p = g[a + x0] + (g[a + x1] - g[a + x0])*sx, q = g[b + x0] + (g[b + x1] - g[b + x0])*sx; out[y*n + x] += (p + (q - p)*sy)*amp; }
    }
    soma += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= soma; return out;
}
const pronta = (t, rep) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (rep) t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; return t; };
const byte = v => v < 0 ? 0 : v > 1 ? 255 : v*255;
// altura -> mapa de relevo; o canal alfa guarda a propria altura
export function relevo(h, n, forca, rep, m = n){
  const d = new Uint8Array(n*m*4);
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++){
    const i = y*n + x, dx = (h[y*n + (x + 1) % n] - h[y*n + (x + n - 1) % n])*forca, dy = (h[((y + 1) % m)*n + x] - h[((y + m - 1) % m)*n + x])*forca, l = 1/Math.sqrt(dx*dx + dy*dy + 1);
    d[i*4] = byte(-dx*l*0.5 + 0.5); d[i*4 + 1] = byte(-dy*l*0.5 + 0.5); d[i*4 + 2] = byte(l*0.5 + 0.5); d[i*4 + 3] = byte(h[i]);
  }
  return pronta(new THREE.DataTexture(d, n, m), rep);
}
export function cinza(fn, n, rep, srgb, m = n){                // mapa de rugosidade (ou de cor neutra)
  const d = new Uint8Array(n*m*4); for (let i = 0; i < n*m; i++){ const v = fn(i); if (typeof v === 'number') d[i*4] = d[i*4 + 1] = d[i*4 + 2] = byte(v); else { d[i*4] = byte(v[0]); d[i*4 + 1] = byte(v[1]); d[i*4 + 2] = byte(v[2]); } d[i*4 + 3] = 255; }
  const t = pronta(new THREE.DataTexture(d, n, m), rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const mix = (a, b, k) => a + (b - a)*k, passo = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a)/(b - a))); return t*t*(3 - 2*t); };

export function concreto(){                                   // manchas grandes, poros e fissuras finas
  const n = 512, a = ruido(n, 4, 7, 3), b = ruido(n, 60, 3, 9), f = ruido(n, 5, 5, 21), h = new Float32Array(n*n);
  for (let i = 0; i < h.length; i++) h[i] = a[i]*0.6 + b[i]*0.25 - (b[i] > 0.72 ? 0.35 : 0) - passo(0.012, 0, Math.abs(f[i] - 0.5))*0.06;
  return { map: cinza(i => 0.62 + (a[i] - 0.5)*0.34 + (b[i] - 0.5)*0.16 - passo(0.012, 0, Math.abs(f[i] - 0.5))*0.09, n, null, true), normalMap: relevo(h, n, 1.0), roughnessMap: cinza(i => 0.95 - passo(0.5, 0.7, a[i])*0.3, n) };
}
export function metalEscovado(){
  const n = 256, r = ruido(n, 3, 5, 5, 1, 40), s = ruido(n, 6, 4, 8);
  return { normalMap: relevo(r, n, 0.9), roughnessMap: cinza(i => 0.42 + r[i]*0.35 + passo(0.55, 0.75, s[i])*0.25, n), map: cinza(i => 0.92 - passo(0.55, 0.8, s[i])*0.25, n, null, true) };
}
export function plastico(){                                   // casca de laranja leve, riscos e poeira
  const n = 256, a = ruido(n, 40, 3, 4), s = ruido(n, 5, 5, 14);
  return { normalMap: relevo(a, n, 0.8), roughnessMap: cinza(i => 0.42 + (s[i] - 0.5)*0.55, n), map: cinza(i => 0.97 - passo(0.52, 0.8, s[i])*0.22, n, null, true) };
}
export function malha(){                                      // tecido esportivo: colunas de pontos em V com furinhos
  const n = 256, p = 16, fio = ruido(n, 64, 2, 6), h = new Float32Array(n*n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){ const u = (x % p)/p, v = ((y + Math.abs(u - 0.5)*p) % p)/p; h[y*n + x] = Math.sin(u*2*Math.PI - Math.PI/2)*0.25 + 0.25 + Math.sin(v*Math.PI)*0.4 + fio[y*n + x]*0.15 - (Math.hypot(u - 0.02, v - 0.02) < 0.2 ? 0.4 : 0); }
  return relevo(h, n, 1.6);
}
export function poros(){ const n = 256, a = ruido(n, 48, 3, 31), b = ruido(n, 10, 4, 33), h = new Float32Array(n*n); for (let i = 0; i < h.length; i++) h[i] = a[i]*0.6 + b[i]*0.4 - (a[i] < 0.3 ? 0.2 : 0); return relevo(h, n, 1.7); }

// piso: tabuas de madeira pintada. Devolve o relevo de um trecho de 2 m x 2 m e o desenho dos veios
export function tabuas(){
  const n = 1024, larg = n/16, v = ruido(n, 48, 4, 41, 1, 0.06), o = ruido(n, 6, 5, 43), h = new Float32Array(n*n), r = sorteio(99), junta = Array.from({ length: 16 }, () => r()*n | 0);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){
    const t = x/larg | 0, dx = Math.min(x % larg, larg - x % larg), dy = Math.abs(((y - junta[t] + n*1.5) % n) - n/2);
    h[y*n + x] = 0.6 + (v[y*n + x] - 0.5)*0.22 + (o[y*n + x] - 0.5)*0.35 - passo(2.6, 0.4, dx)*0.5 - passo(2.4, 0.4, dy)*0.5;
  }
  const veio = document.createElement('canvas'); veio.width = veio.height = n; const g = veio.getContext('2d'), im = g.createImageData(n, n);
  for (let i = 0; i < n*n; i++){ const t = (i % n)/larg | 0, k = 0.5 + (v[i] - 0.5)*0.55 + (o[i] - 0.5)*0.25 + ((t*7919 % 13)/13 - 0.5)*0.1; im.data[i*4] = im.data[i*4 + 1] = im.data[i*4 + 2] = byte(k); im.data[i*4 + 3] = 255; } g.putImageData(im, 0, 0);
  return { normalMap: relevo(h, n, 1.5), veio };
}

// bola: 12 pentagonos + 20 hexagonos costurados, com microtextura e marcas de uso
export function bolaPBR(){
  const f = (1 + Math.sqrt(5))/2, P = [], H = [], nz = a => { const l = Math.hypot(...a); return a.map(x => x/l); };
  for (const s of [-1, 1]) for (const t of [-f, f]) P.push(nz([0, s, t]), nz([s, t, 0]), nz([t, 0, s]));
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++){ const d = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; if (d(P[i], P[j]) > 0.4 && d(P[j], P[k]) > 0.4 && d(P[i], P[k]) > 0.4) H.push(nz([0, 1, 2].map(q => P[i][q] + P[j][q] + P[k][q]))); }
  const C = [...P.map(p => [...p, 0.0]), ...H.map(p => [...p, 0.0])], kP = 0.9393, kH = 0.9149, W = 1024, A = 512, h = new Float32Array(W*A), gom = new Uint8Array(W*A), suj = ruido(512, 5, 6, 71), mic = ruido(512, 170, 2, 73);
  for (let y = 0; y < A; y++){ const th = (y + 0.5)/A*Math.PI, st = Math.sin(th), cy = Math.cos(th); for (let x = 0; x < W; x++){
    const ph = (x + 0.5)/W*2*Math.PI, dx = -Math.cos(ph)*st, dz = Math.sin(ph)*st; let m1 = -9, m2 = -9, q = 0;
    for (let c = 0; c < 32; c++){ const d = (C[c][0]*dx + C[c][1]*cy + C[c][2]*dz)/(c < 12 ? kP : kH); if (d > m1){ m2 = m1; m1 = d; q = c; } else if (d > m2) m2 = d; }
    const i = (A - 1 - y)*W + x, e = m1 - m2; gom[i] = q < 12 ? 1 : 0; h[i] = passo(0, 0.05, e)*0.8 + mic[(y % 512)*512 + (x % 512)]*0.07;
  } }
  const s = i => suj[((i/W | 0) % 512)*512 + (i % W) % 512];
  return { map: cinza(i => { const k = 1 - passo(0.5, 0.75, s(i))*0.3 - (h[i] < 0.3 ? 0.35 : 0); return gom[i] ? [0.06*k + 0.02, 0.09*k + 0.02, 0.2*k + 0.02] : [0.93*k, 0.92*k, 0.88*k]; }, W, null, true, A), normalMap: relevo(h, W, 3.2, null, A), roughnessMap: cinza(i => 0.36 + (s(i) - 0.5)*0.7 + (h[i] < 0.3 ? 0.3 : 0), W, null, false, A) };
}

// soma uma segunda camada de relevo bem fino (e variacao de brilho) a um material que ja tem normalMap
export function comDetalhe(mat, detalhe, escala, forca, brilho = 0.3){
  mat.onBeforeCompile = s => {
    s.uniforms.tDet = { value: detalhe }; s.uniforms.uDet = { value: new THREE.Vector3(escala, forca, brilho) };
    s.fragmentShader = 'uniform sampler2D tDet; uniform vec3 uDet;\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nvec4 det = texture2D(tDet, vNormalMapUv*uDet.x); float detG = texture2D(tDet, vNormalMapUv*uDet.x*0.07).a;\nroughnessFactor = clamp(roughnessFactor + (detG - 0.5)*uDet.z, 0.08, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + tbn*vec3((det.xy*2.0 - 1.0)*uDet.y, 0.0));');
  };
  mat.customProgramCacheKey = () => 'detalhe'; return mat;
}
