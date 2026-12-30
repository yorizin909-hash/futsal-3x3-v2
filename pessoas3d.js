// Cada jogador e uma pessoa diferente: o modelo base e remodelado (rosto, corpo, bracos) e ganha pele, cabelo, barba e detalhes proprios.
import * as THREE from 'three';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

const CX = 0.49805, CL = 0.50195, AL = 0.30273;              // retangulo do rosto dentro da textura do corpo (u inicial, largura, altura, a partir do topo)
let rostoImg, rostoRel, corpoImg, luma = null, corMao = null; const cache = {};
export async function carregarRostos(){ const im = async u => { const i = new Image(); i.src = u; await i.decode(); return i; }; [rostoImg, rostoRel] = await Promise.all([im('assets/rosto.webp'), im('assets/rosto_relevo.webp')]); }
function sorteio(n){ let s = (n*2654435761 + 12345) >>> 0; return () => { s = Math.imul(s ^ s >>> 15, s | 1); s ^= s + Math.imul(s ^ s >>> 7, s | 61); return ((s ^ s >>> 14) >>> 0)/4294967296; }; }

export const CABELOS = ['original', 'raspado', 'crespo', 'moicano', 'platinado', 'careca', 'degrade', 'afro', 'dreads', 'faixa', 'topete', 'coque'];
const TONS = ['#fff1e6', '#f3d3ba', '#ffe0c9', '#dcab86', '#c48f68', '#bd8d69', '#a67551', '#906247', '#7c5140', '#e8bf9e'], FIOS = ['#0b0908', '#1a110b', '#2e1c10', '#4a2d17', '#7a5328', '#a87c3f', '#7a2e12'];
export function pessoa(time, idx){                             // sempre a mesma pessoa para o mesmo clube e posicao
  const n = time*3 + idx, r = sorteio(n*7 + 3), f = (a, b) => a + r()*(b - a), g = () => (r() + r() + r())/1.5 - 1, estilo = CABELOS[(time*5 + idx*4 + (time/12 | 0)*2) % 12], tom = (time*3 + idx*(3 + time % 4) + (idx ? 1 : 0)) % 10, escuro = tom >= 5 && tom <= 8;
  return { n, estilo, pele: TONS[tom], escuro, fio: estilo === 'platinado' ? '#d9c79a' : escuro ? FIOS[r()*2 | 0] : FIOS[r()*7 | 0], barba: ['nada', 'rala', 'cheia', 'cavanhaque', 'nada', 'bigode', 'rala', 'media'][(n*3 + (time % 5)) % 8],
    altura: idx === 0 ? f(1.0, 1.06) : f(0.93, 1.045), corpo: g()*0.9, barriga: Math.max(0, g())*0.6, perna: g(), rosto: { mand: g(), queixo: g(), nariz: g(), narizL: g() + (escuro ? 0.5 : 0), testa: g(), maca: g(), labio: g() + (escuro ? 0.6 : 0), orelha: g(), hx: g(), hy: g(), hz: g(), olho: g() },
    manga: idx === 0 ? 'longa' : r() < 0.62 ? 'curta' : 'longa', tatuagem: r() < 0.5 ? 1 + (r()*3 | 0) : 0, pulseira: r() < 0.4, capitao: idx === 1, sardas: !escuro && r() < 0.3, sobr: f(0.2, 1), iris: escuro ? '#2a160c' : ['#3a2213', '#3f5d3a', '#3f6688', '#4a2f1a', '#6b4a22'][r()*5 | 0], fase: r() };
}

// ---------- leitura das texturas ----------
function lerCorpo(tex){                                       // luminancia da textura do corpo (em pe) e cor media da mao
  if (luma) return; corpoImg = tex.image; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }); g.translate(0, 512); g.scale(1, -1); g.drawImage(corpoImg, 0, 0, 512, 512); const d = g.getImageData(0, 0, 512, 512).data; luma = new Float32Array(512*512); for (let i = 0; i < luma.length; i++) luma[i] = (d[i*4]*0.3 + d[i*4 + 1]*0.59 + d[i*4 + 2]*0.11)/255;
  const m = [0, 0, 0]; let q = 0; for (let y = 172; y < 190; y++) for (let x = 300; x < 330; x++){ const i = (y*512 + x)*4; m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; q++; } corMao = new THREE.Color().setRGB(m[0]/q/255, m[1]/q/255, m[2]/q/255, THREE.SRGBColorSpace);
}
const lum = (u, v) => luma[Math.min(511, Math.max(0, v*512 | 0))*512 + Math.min(511, Math.max(0, u*512 | 0))];

// ---------- escultura ----------
const sino = (x, c, r) => Math.exp(-(((x - c)/r)**2)), perto = (x, y, z, a, b, c, r) => Math.exp(-((x - a)**2 + (y - b)**2 + (z - c)**2)/(r*r)), sv = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a)/(b - a))); return t*t*(3 - 2*t); };
function rosto(v, f){
  let [x, y, z] = v; const s = Math.sign(x), cab = sv(1.5, 1.545, y); if (cab <= 0) return v;
  x *= 1 + cab*(f.hx*0.035 + f.mand*0.075*sino(y, 1.552, 0.04)*sv(-0.05, 0.03, z)); x += s*f.maca*0.0045*perto(Math.abs(x), y, z, 0.056, 1.612, 0.075, 0.032); x += s*Math.max(-0.4, f.orelha)*0.007*perto(Math.abs(x), y, z, 0.082, 1.64, 0.005, 0.03);
  z += f.queixo*0.0075*perto(x, y, z, 0, 1.535, 0.1, 0.034) + f.testa*0.005*perto(x*0.5, y, z, 0, 1.678, 0.11, 0.028) + f.labio*0.0035*perto(x*0.7, y, z, 0, 1.578, 0.125, 0.016) + f.maca*0.004*perto(Math.abs(x), y, z, 0.05, 1.61, 0.09, 0.03);
  const nz = perto(x, y, z, 0, 1.62, 0.135, 0.026); z += f.nariz*0.0075*nz; x *= 1 + f.narizL*0.2*perto(x, y, z, 0, 1.608, 0.13, 0.017); y += f.nariz*-0.0025*nz - f.queixo*0.004*perto(x, y, z, 0, 1.53, 0.09, 0.03);
  y = 1.53 + (y - 1.53)*(1 + cab*f.hy*0.03); z *= 1 + cab*f.hz*0.03; return [x, y, z];
}
function corpo(v, p){
  let [x, y, z] = v; const a = Math.abs(x), s = Math.sign(x);
  if (y > 0.86 && y < 1.56){ const L = 1 + p.corpo*0.055*sino(y, 1.32, 0.16) + p.barriga*0.07*sino(y, 1.0, 0.12); x = s*(Math.min(a, 0.2)*L + Math.max(0, a - 0.2)); if (a < 0.24) z = -0.005 + (z + 0.005)*(1 + p.corpo*0.07*sino(y, 1.3, 0.17)) + p.barriga*0.035*sino(y, 1.03, 0.1)*sv(0, 0.08, z); }
  if (y < 0.86){ const k = 1 + p.perna*0.085*(sino(y, 0.33, 0.12) + sino(y, 0.68, 0.17)), c = s*0.1; x = c + (x - c)*k; z *= k; } return [x, y, z];
}
const EIXO = { ombro: 0.17, cot: 0.452, punho: 0.715, y: 1.448, z: -0.028 };
function moldar(geo, nome, p, ossos){
  const fR = Object.fromEntries(Object.entries(p.rosto).map(([k, v]) => [k, v*(k[0] === 'h' ? 1.5 : 1.75)]));
  const g = geo.clone(), P = g.attributes.position, N = P.count, rep = new Float32Array(N*3), br = new Float32Array(N*2), curta = p.manga === 'curta', v = [0, 0, 0];
  for (let i = 0; i < N; i++){
    v[0] = P.getX(i); v[1] = P.getY(i); v[2] = P.getZ(i); rep.set(v, i*3); const a = Math.abs(v[0]); let q = v;
    if (nome === 'Shirt' && a > 0.3){                          // braco: angulo em volta do osso, para tatuagem, e afinamento quando a manga e curta
      const L = v[0] > 0 ? 'Left' : 'Right', A = ossos[L + 'ForeArm'], B = ossos[L + 'Hand'], C = ossos[L + 'Arm'], t = (a - Math.abs(A.x))/(Math.abs(B.x) - Math.abs(A.x)), y0 = t > 0 ? A.y + (B.y - A.y)*t : C.y + (A.y - C.y)*(a - Math.abs(C.x))/(Math.abs(A.x) - Math.abs(C.x)), z0 = t > 0 ? A.z + (B.z - A.z)*t : C.z + (A.z - C.z)*(a - Math.abs(C.x))/(Math.abs(A.x) - Math.abs(C.x)), ang = Math.atan2(v[1] - y0, v[2] - z0);
      br[i*2] = ang/6.2832 + 0.5; br[i*2 + 1] = (a - 0.35)/0.37;
      if (curta){ const w = sv(0.352, 0.362, a), forte = 1 + p.corpo*0.09, r = (0.0405 + 0.0065*sino(a, 0.53, 0.07) - 0.0145*sv(0.55, 0.72, a) + 0.0045*sino(a, 0.4, 0.05))*forte, r0 = Math.hypot(v[1] - y0, v[2] - z0); const R = r0 + (Math.min(r*(1 + 0.1*Math.cos(ang*2)), r0*0.98) - r0)*w + 0.004*sino(a, 0.345, 0.008); q = [v[0], y0 + Math.sin(ang)*R, z0 + Math.cos(ang)*R]; }
    } else if (nome === 'Body' && p.luva && a > 0.7){ const k = 1.1, y0 = 1.44; q = [v[0]*1.012, y0 + (v[1] - y0)*k, -0.02 + (v[2] + 0.02)*k*1.05]; }
    if (nome === 'Shoes'){ if (v[1] < 0.07){ q = [v[0], v[1] < 0.04 ? 0.004 : 0.004 + (v[1] - 0.04)/0.03*0.066, v[2]]; } }
    if (nome === 'Body' || nome === 'Hair' || nome === 'Eyelashes') q = rosto(q, fR); q = corpo(q, p); P.setXYZ(i, q[0], q[1], q[2]);
  }
  if (nome === 'Shoes') g.computeVertexNormals();
  g.setAttribute('aRep', new THREE.BufferAttribute(rep, 3)); if (nome === 'Shirt'){ g.setAttribute('aBr', new THREE.BufferAttribute(br, 2)); if (curta){ const n0 = g.attributes.normal.clone(); g.computeVertexNormals(); const n1 = g.attributes.normal; for (let i = 0; i < N; i++) if (Math.abs(rep[i*3]) < 0.34) n1.setXYZ(i, n0.getX(i), n0.getY(i), n0.getZ(i)); } } return g;
}

// ---------- pelos em camadas: cabelo curto, crespo, afro, moicano e barba ----------
const MASCARA = {};
function mascaraBarba(tipo){                                   // desenhada sobre o mapa do rosto (948 x 940, a partir de u = 550/1024)
  if (MASCARA[tipo]) return MASCARA[tipo]; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(0.25, 0.25); g.translate(1100, 0); g.filter = 'blur(7px)'; g.fillStyle = '#fff';
  const poli = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }, fora = f => { g.globalCompositeOperation = 'destination-out'; f(); g.globalCompositeOperation = 'source-over'; };
  if (tipo === 'cheia' || tipo === 'media') { poli([[205, 300], [238, 300], [262, 385], [330, 398], [372, 362], [440, 352], [508, 362], [550, 398], [618, 385], [642, 300], [675, 300], [668, 430], [610, 505], [520, 548], [440, 560], [360, 548], [270, 505], [212, 430]]); }
  if (tipo === 'cavanhaque') poli([[372, 366], [440, 354], [508, 366], [520, 430], [490, 520], [440, 540], [390, 520], [360, 430]]); if (tipo === 'bigode') poli([[366, 384], [390, 362], [440, 353], [490, 362], [514, 384], [440, 374]]);
  if (tipo !== 'bigode') fora(() => { g.beginPath(); g.ellipse(440, 399, 74, 31, 0, 0, 7); g.fill(); });
  const d = g.getImageData(0, 0, 512, 512).data, m = new Float32Array(512*512); for (let i = 0; i < m.length; i++) m[i] = d[i*4 + 3]/255; return MASCARA[tipo] = m;
}
const quatro = (a, i, k) => k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i);
function pelos(corpoGeo, p, comp, dens, camadas){              // comp(x, y, z) em metros; dens(u, v) de 0 a 1
  const G = corpoGeo, P = G.attributes.position, N = G.attributes.normal, R = G.attributes.aRep, U = G.attributes.uv, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight, I = G.index.array, tri = [], usa = new Map(), lista = [];
  for (let i = 0; i < I.length; i += 3){ let d = 0; for (let k = 0; k < 3; k++) d = Math.max(d, R.getY(I[i + k]) > 1.5 ? dens(U.getX(I[i + k]), 1 - U.getY(I[i + k]), R.getY(I[i + k]), R.getZ(I[i + k])) : 0); if (d > 0.08) for (let k = 0; k < 3; k++){ const q = I[i + k]; if (!usa.has(q)){ usa.set(q, lista.length); lista.push(q); } tri.push(usa.get(q)); } }
  const n = lista.length, T = n*camadas, pos = new Float32Array(T*3), nor = new Float32Array(T*3), uv = new Float32Array(T*2), si = new Uint16Array(T*4), sw = new Float32Array(T*4), cam = new Float32Array(T*2), idx = new Uint32Array(tri.length*camadas);
  for (let c = 0; c < camadas; c++){ const k = c/(camadas - 1); lista.forEach((q, j) => { const i = c*n + j, x = R.getX(q), y = R.getY(q), z = R.getZ(q), dq = dens(U.getX(q), 1 - U.getY(q), y, z), l = comp(x, y, z)*k*(0.3 + 0.7*dq) + 0.0006, nx = N.getX(q), ny = N.getY(q), nz = N.getZ(q); pos.set([P.getX(q) + nx*l, P.getY(q) + ny*l - l*k*0.12, P.getZ(q) + nz*l], i*3); nor.set([nx, ny, nz], i*3); uv.set([U.getX(q), U.getY(q)], i*2); for (let b = 0; b < 4; b++){ si[i*4 + b] = quatro(SI, q, b); sw[i*4 + b] = quatro(SW, q, b); } cam.set([k, dq], i*2); }); for (let t = 0; t < tri.length; t++) idx[c*tri.length + t] = tri[t] + c*n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('aCam', new THREE.BufferAttribute(cam, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
function matPelo(cor, escala, cacho){
  const m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.92, envMapIntensity: 0.45, side: THREE.DoubleSide, map: cache.branco ||= (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })() });
  m.onBeforeCompile = s => { s.uniforms.uEs = { value: new THREE.Vector2(escala, cacho) }; s.vertexShader = 'attribute vec2 aCam; varying vec2 vCam;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCam = aCam;');
    s.fragmentShader = `varying vec2 vCam; uniform vec2 uEs; float hp(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); } float np(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(hp(i), hp(i + vec2(1,0)), f.x), mix(hp(i + vec2(0,1)), hp(i + vec2(1,1)), f.x), f.y); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q = vMapUv*uEs.x; q += uEs.y*vec2(sin(vCam.x*9.0 + np(q*0.25)*12.0), cos(vCam.x*9.0 + np(q*0.25 + 7.0)*12.0)); float fio = np(q)*0.6 + np(q*2.3 + 3.0)*0.4, topo = np(vMapUv*uEs.x*0.11)*0.35;
      if (vCam.y < 0.35 || (vCam.x > 0.02 && fio < 0.22 + vCam.x*(0.5 + topo) + (1.0 - vCam.y)*0.4)) discard; diffuseColor.rgb *= (0.32 + 0.85*vCam.x)*(0.7 + 0.6*fio);`); };
  m.customProgramCacheKey = () => 'pelo'; return m;
}

// ---------- pele ----------
const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function telaRosto(p){
  const W = 2048, H = 1235, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), k = W/1024*0.996, X = x => (x + 1100/2 - 510)*0 + ((550 + x/2) - 510)/514*W, Y = y => y/2/310*H, r = sorteio(p.n + 900); g.drawImage(rostoImg, 0, 0);
  // couro cabeludo: raspado mostra pontinhos; careca vira pele
  if (p.clareia || p.estilo === 'platinado' || p.estilo === 'careca' || p.estilo === 'raspado' || p.estilo === 'moicano' || p.estilo === 'degrade'){ const im = g.getImageData(0, 0, W, H), d = im.data, f = p.estilo === 'careca' ? 1 : p.estilo === 'raspado' ? 0.4 : 0.62; for (let i = 0; i < d.length; i += 4){ const l = (d[i] + d[i + 1] + d[i + 2])/3; const xx = (i/4) % W, yy = i/4/W | 0, topo = yy < Y(205) - Math.abs(xx - X(440))*0.12 || xx < X(225) || xx > X(655); const lm = topo && f === 1 ? 172 : 95; if (l < lm){ const a = Math.min(1, (lm - l)/(lm === 95 ? 60 : 42))*f, n = 0.93 + r()*0.12; const x = (i/4) % W, y = i/4/W | 0, olho = Math.abs(y - Y(272)) < 70 && (Math.abs(x - X(361)) < 75 || Math.abs(x - X(516)) < 75) || (Math.abs(x - X(438)) < 120 && y > Y(330) && y < Y(415)) || y > Y(560); if (olho) continue; d[i] += (196*n - d[i])*a; d[i + 1] += (155*n - d[i + 1])*a; d[i + 2] += (134*n - d[i + 2])*a; } } g.putImageData(im, 0, 0); }
  if (p.sardas){ for (let i = 0; i < 420; i++){ const a = r()*6.28, q = Math.sqrt(r()); g.fillStyle = `rgba(120,62,34,${0.12 + r()*0.3})`; g.beginPath(); g.arc(X(438 + Math.cos(a)*q*190), Y(325 + Math.sin(a)*q*55), 1 + r()*2.2, 0, 7); g.fill(); } }
  for (let i = 0; i < 9; i++){ g.fillStyle = `rgba(70,35,22,${0.3 + r()*0.35})`; g.beginPath(); g.arc(X(240 + r()*400), Y(130 + r()*400), 1.5 + r()*2.5, 0, 7); g.fill(); }
  const bl = (x, y, rx, ry, cor) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, cor); q.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)')); g.save(); g.translate(X(x), Y(y)); g.scale(rx*k, ry*k); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  bl(290, 350, 90, 60, 'rgba(190,60,45,.16)'); bl(590, 350, 90, 60, 'rgba(190,60,45,.16)'); bl(440, 335, 40, 26, 'rgba(190,60,45,.18)'); bl(361, 296, 48, 20, 'rgba(60,20,30,.2)'); bl(516, 296, 48, 20, 'rgba(60,20,30,.2)');
  // sobrancelhas fio a fio
  for (const s of [-1, 1]) for (let i = 0; i < 90*p.sobr; i++){ const t = r(), x = 438 + s*(32 + t*92), y = 231 + t*15 - Math.sin(t*3.1)*8 + (r() - 0.5)*(13 - t*8); g.strokeStyle = `rgba(${hexRGB(p.fio).map(v => v*0.7 | 0)},${0.35 + r()*0.4})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + s*(7 + r()*6)), Y(y - 3 + t*7)); g.stroke(); }
  if (p.barba !== 'nada'){ const m = mascaraBarba(p.barba === 'rala' ? 'media' : p.barba), q = hexRGB(p.corBarba || (p.estilo === 'platinado' ? '#3a2616' : p.fio)); for (let i = 0; i < 15000; i++){ const x = 200 + r()*480, y = 295 + r()*275, a = m[Math.min(511, y*0.25 | 0)*512 + Math.min(511, (1100 + x)*0.25 | 0)]; if (r() > a) continue; g.strokeStyle = `rgba(${q},${0.25 + r()*0.35})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + (r() - 0.5)*5), Y(y + 4 + r()*4)); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function tatuagens(p){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), r = sorteio(p.n + 77); if (!p.tatuagem) return c; g.strokeStyle = g.fillStyle = 'rgba(16,22,34,.88)'; g.lineCap = 'round';
  for (let y = 30; y < 900;){ const tipo = r()*6 | 0, h = 60 + r()*70; if (tipo === 0){ for (const [o, w] of [[0, 14], [24, 4], [36, 4]]) g.fillRect(0, y + o, 1024, w); } else if (tipo === 1){ g.lineWidth = 7; for (let x = 0; x < 1024; x += 64){ g.beginPath(); g.moveTo(x, y + h*0.8); g.lineTo(x + 32, y + 8); g.lineTo(x + 64, y + h*0.8); g.stroke(); } } else if (tipo === 2){ for (let x = 40; x < 1024; x += 128){ g.beginPath(); for (let i = 0; i < 10; i++){ const R = i % 2 ? h*0.17 : h*0.42, a = i*0.6283 - 1.57; g.lineTo(x + Math.cos(a)*R, y + h/2 + Math.sin(a)*R); } g.fill(); } } else if (tipo === 3){ g.lineWidth = 5; for (let x = 60; x < 1024; x += 170) for (let k = 1; k < 6; k++){ g.beginPath(); g.arc(x + k*3, y + h/2, k*8, k, k + 4.6); g.stroke(); } } else if (tipo === 4){ g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= 1024; x += 8) g.lineTo(x, y + h/2 + Math.sin(x*0.03)*h*0.3); g.stroke(); for (let x = 0; x < 1024; x += 52){ g.beginPath(); g.ellipse(x + 20, y + h/2 + Math.sin(x*0.03)*h*0.3 - 14, 14, 6, 0.7, 0, 7); g.fill(); } } else { g.lineWidth = 6; for (let i = 0; i < 22; i++){ g.beginPath(); const x = r()*1024; g.moveTo(x, y); g.bezierCurveTo(x + 60, y + h*0.3, x - 60, y + h*0.6, x + 20, y + h); g.stroke(); } } y += h + 16; if (p.tatuagem === 1 && y > 360) break; } return c;
}
const PELE_GLSL = `// luz que atravessa a pele: tom avermelhado na passagem da luz para a sombra
  #if NUM_DIR_LIGHTS > 0
  float eP = 0.0; { float w = dot(normal, directionalLights[0].direction); eP = smoothstep(-0.35, 0.05, w)*(1.0 - smoothstep(0.05, 0.5, w)); } outgoingLight += diffuseColor.rgb*vec3(0.55, 0.12, 0.05)*eP*0.22*vPl;
  #endif`;
export function pessoaNoModelo(m, p, { fino, texCorpo, texRelevo, texPoros, luva, reuso }){
  lerCorpo(texCorpo); p.luva = luva; const ossos = {}, geos = {}; m.updateMatrixWorld(true); const inv = m.matrixWorld.clone().invert(); let esq = null;
  m.traverse(o => { if (o.isBone) ossos[o.name] = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv); if (o.isSkinnedMesh) esq ||= o.skeleton; });
  const lixo = [], malhas = []; m.traverse(o => { if (o.isSkinnedMesh) malhas.push(o); }); for (const o of malhas){ o.geometry = geos[o.name] = moldar(o.geometry, o.name, p, ossos); lixo.push(o.geometry); }
  const pele = new THREE.Color(p.pele), chaveF = [p.n, p.estilo, p.clareia, p.sardas, p.sobr, p.fio, p.barba, p.corBarba].join(); let tFace; if (reuso){ if (reuso.chaveF !== chaveF){ reuso.face?.dispose(); reuso.face = telaRosto(p); reuso.chaveF = chaveF; } tFace = reuso.face; } else { tFace = telaRosto(p); lixo.push(tFace); } const nFace = cache.nFace ||= (() => { const t = new THREE.Texture(rostoRel); t.needsUpdate = true; t.anisotropy = 8; return t; })();
  const RET = `vec2 uF = vec2((vMapUv.x - ${CX})/${CL}, 1.0 - (1.0 - vMapUv.y)/${AL}); bool emF = uF.x > 0.0 && uF.x < 1.0 && uF.y > 0.0 && uF.y < 1.0;`;
  const body = fino(new THREE.MeshPhysicalMaterial({ map: texCorpo, normalMap: texRelevo, normalScale: new THREE.Vector2(1.15, 1.15), color: pele, roughness: 0.47, envMapIntensity: 1.35, sheen: 0.12, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffd9c8), specularIntensity: 0.9 }), texPoros, 34, 0.26, 0.4), base = body.onBeforeCompile;
  body.onBeforeCompile = s => { base.call(body, s); Object.assign(s.uniforms, { tFace: { value: tFace }, nFace: { value: nFace }, uLuva: { value: new THREE.Color(luva || '#000') }, uTemL: { value: luva ? 1 : 0 }, uIris: { value: new THREE.Color(p.iris) } });
    s.vertexShader = 'attribute vec3 aRep; varying vec3 vRe;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRe = aRep;');
    s.fragmentShader = 'uniform sampler2D tFace, nFace; uniform vec3 uLuva, uIris; uniform float uTemL; varying vec3 vRe;\n' + s.fragmentShader.replace('#include <map_fragment>', `${RET} float vPl = 1.0; vec4 cB = emF ? texture2D(tFace, uF) : texture2D(map, vMapUv); vec2 uO = vec2(vMapUv.x, 1.0 - vMapUv.y)*1024.0;
        bool olho = uO.y > 440.0 && uO.y < 545.0 && uO.x > 840.0; if (olho){ vec2 c = vec2(uO.x < 928.0 ? 886.0 : 970.0, 494.0); float d = length(uO - c); vec3 br = vec3(0.33, 0.305, 0.29)*(1.0 - smoothstep(18.0, 40.0, d)*0.45); vec3 ir = uIris*(0.35 + 0.6*smoothstep(4.0, 11.0, d)); cB.rgb = mix(br, ir, 1.0 - smoothstep(11.2, 12.8, d)); cB.rgb = mix(cB.rgb, vec3(0.004), 1.0 - smoothstep(4.2, 5.4, d)); cB.rgb /= max(diffuse, vec3(0.05)); vPl = 0.0; }
        { float q1 = fract(sin(dot(floor(vMapUv*900.0), vec2(12.9, 78.2)))*43758.5); if (!olho){ float cz = dot(cB.rgb, vec3(0.333)); cB.rgb = mix(cB.rgb, vec3(cz)*vec3(1.1, 0.98, 0.9), emF ? 0.34 : 0.55); cB.rgb *= 1.06 + (q1 - 0.5)*0.05; } } diffuseColor *= cB; float lv = uTemL*smoothstep(0.708, 0.716, abs(vRe.x)); if (lv > 0.0){ float lg = dot(cB.rgb, vec3(0.333)); float ax = abs(vRe.x), fx = max(1.0 - step(0.755, ax), step(0.8, ax)*step(ax, 0.83)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.78), uLuva, fx)*(0.6 + lg*1.1), lv); vPl *= 1.0 - lv; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>').replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz', '(emF ? texture2D(nFace, uF) : texture2D(normalMap, vNormalMapUv)).xyz'))
      .replace('#include <lights_physical_fragment>', 'if (olho){ roughnessFactor = 0.06; normal = nonPerturbedNormal; } else roughnessFactor = clamp(roughnessFactor - (vRe.y > 1.5 ? 0.09 : 0.0)*smoothstep(0.35, 0.7, detG) + lv*0.25, 0.1, 1.0); bool fosco = emF && !olho && lv < 0.5 && dot(cB.rgb, vec3(0.333)) < 0.03; if (fosco) roughnessFactor = 1.0;\n#include <lights_physical_fragment>\nif (fosco){ material.specularColor *= 0.15; material.sheenColor *= 0.0; }').replace('#include <opaque_fragment>', PELE_GLSL + '\n#include <opaque_fragment>'); };
  body.customProgramCacheKey = () => 'pele3';
  // manga curta: a pele do braco e pintada na propria malha da camisa
  const tTat = new THREE.CanvasTexture(tatuagens(p)); tTat.colorSpace = THREE.SRGBColorSpace; tTat.wrapS = THREE.RepeatWrapping; tTat.anisotropy = 4; lixo.push(tTat); const corBraco = corMao.clone().multiply(pele).multiplyScalar(1.12).lerp(new THREE.Color(0.32, 0.25, 0.21).multiply(pele), 0.3);
  const mangas = (mat, faixa) => { const b = mat.onBeforeCompile; mat.onBeforeCompile = s => { b?.call(mat, s); Object.assign(s.uniforms, { tTat: { value: tTat }, uPele: { value: corBraco }, uMg: { value: new THREE.Vector4(p.manga === 'curta' ? 1 : 0, p.pulseira ? 1 : 0, p.capitao ? 1 : 0, p.tatuagem) }, uFx: { value: new THREE.Color(faixa) }, uPul: { value: new THREE.Color(p.corPulseira || '#eeeeee') } });
      s.vertexShader = 'attribute vec3 aRep; attribute vec2 aBr; varying vec3 vRe; varying vec2 vBr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRe = aRep; vBr = aBr;');
      s.fragmentShader = 'uniform sampler2D tTat; uniform vec3 uPele, uFx, uPul; uniform vec4 uMg; varying vec3 vRe; varying vec2 vBr;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          float ax = abs(vRe.x), nu = uMg.x*smoothstep(0.3495, 0.3515, ax), vPl = nu; vec2 uB = vec2(vBr.x*1.0, 1.0 - vBr.y); if (nu > 0.0){ vec3 pl = uPele*(0.9 + 0.2*sin(vBr.x*6.28 + 1.0)*0.5 + 0.12*(fract(sin(dot(floor(uB*vec2(180.0, 220.0)), vec2(12.9, 78.2)))*43758.5) - 0.5)); pl *= mix(1.0, 0.62, uMg.x*(1.0 - smoothstep(0.35, 0.372, ax))); vec4 tt = texture2D(tTat, uB); if ((uMg.w > 0.5 && vRe.x > 0.0) || uMg.w > 2.5) pl = mix(pl, tt.rgb*pl*1.6 + 0.004, tt.a*0.8); diffuseColor.rgb = mix(diffuseColor.rgb, pl, nu); }
          float pu = uMg.y*step(0.662, ax)*step(ax, 0.7)*step(vRe.x, 0.0); if (pu > 0.0){ diffuseColor.rgb = uPul; vPl = 0.0; nu = 0.0; } float cp = uMg.z*step(0.268, vRe.x)*step(vRe.x, 0.318); if (cp > 0.0) diffuseColor.rgb = mix(vec3(1.0, 0.72, 0.0), vec3(0.02), step(abs(vRe.x - 0.293), 0.004));`)
        .replace('#include <lights_physical_fragment>', 'roughnessFactor = mix(roughnessFactor, 0.5, nu); normal = normalize(mix(normal, nonPerturbedNormal, nu*0.75));\n#include <lights_physical_fragment>\nmaterial.sheenColor *= 1.0 - nu;').replace('#include <opaque_fragment>', PELE_GLSL + '\n#include <opaque_fragment>'); }; mat.customProgramCacheKey = () => 'mangas2'; return mat; };

  // cabelo e barba
  const corBarba = p.corBarba || (p.estilo === 'platinado' ? '#3a2616' : p.fio);
  const extras = [], liga = (g, mat) => { const s = new THREE.SkinnedMesh(g, mat); s.name = 'Pelo'; s.frustumCulled = false; const irmao = malhas.find(o => o.name === 'Body'); s.bind(irmao.skeleton, irmao.bindMatrix); irmao.parent.add(s); extras.push(s); lixo.push(g, mat); return s; }, B = geos.Body, e = p.estilo;
  const couro = (u, v, y = 9, z = -9) => Math.max(0, Math.min(1, (0.2 - lum(u, v))/0.12))*(z > 0.03 ? sv(1.683, 1.692, y) : y > 1.585 ? 1 : 0), alt = y => (y - 1.62)/0.14, COMP = { crespo: () => 0.013, afro: (x, y, z) => 0.05*sv(1.6, 1.66, y) + 0.012, moicano: x => Math.abs(x) < 0.03 ? 0.046*(1 - (Math.abs(x)/0.03)**3) + 0.002 : 0.0018, degrade: (x, y) => 0.002 + 0.028*sv(1.665, 1.72, y), topete: (x, y, z) => 0.004 + 0.05*sv(1.69, 1.75, y)*sv(-0.09, 0.06, z), raspado: () => 0.0028 };
  if (COMP[e]){ const crespo = e === 'afro' || e === 'crespo' || (p.escuro && e !== 'raspado'); liga(pelos(B, p, COMP[e], couro, e === 'raspado' ? 6 : e === 'afro' ? 30 : 20), matPelo(p.fio, crespo ? (e === 'afro' ? 210 : 260) : 420, crespo ? 0.7 : 0.18)).castShadow = e === 'afro'; }
  const usaFios = ['original', 'platinado', 'faixa', 'coque'].includes(e);
  if (e === 'dreads' || e === 'coque'){                        // trancas soltas e coque presos ao osso da cabeca
    const cab = []; m.traverse(o => { if (o.isBone && o.name === 'Head') cab.push(o); }); const H = ossos.Head, gs = [], r = sorteio(p.n + 5), mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.fio).multiplyScalar(1.1), roughness: 0.9 });
    if (e === 'dreads'){ liga(pelos(B, p, () => 0.006, couro, 8), matPelo(p.fio, 300, 0.4)); const R = B.attributes, ks = []; for (let i = 0; i < R.position.count; i += 3) if (R.aRep.getY(i) > 1.64 && couro(R.uv.getX(i), 1 - R.uv.getY(i)) > 0.8) ks.push(i); for (let k = 0; k < 190; k++){ const i = ks[r()*ks.length | 0], P0 = new THREE.Vector3().fromBufferAttribute(R.position, i), N0 = new THREE.Vector3().fromBufferAttribute(R.normal, i); if (N0.z > 0.1 || P0.z > 0.05) continue; const L = 0.05 + r()*0.05, d = new THREE.Vector3(N0.x*0.28, -1, N0.z*0.22 - 0.1), c = new THREE.CatmullRomCurve3([P0, P0.clone().addScaledVector(N0, 0.01).add(new THREE.Vector3(N0.x*0.01, 0, N0.z*0.01)), P0.clone().addScaledVector(N0, 0.012).add(new THREE.Vector3(N0.x*0.02, 0, N0.z*0.02)).addScaledVector(d, L*0.5), P0.clone().addScaledVector(N0, 0.01).add(new THREE.Vector3(N0.x*0.022, 0, N0.z*0.022)).addScaledVector(d, L)]); gs.push(new THREE.TubeGeometry(c, 9, 0.0036 + r()*0.0012, 6)); } }
    else { const g = new THREE.IcosahedronGeometry(0.036, 5), P = g.attributes.position; for (let i = 0; i < P.count; i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.07*Math.sin(Math.atan2(x, z)*9 + y*160); P.setXYZ(i, x*k, y*k*0.85, z*k); } g.computeVertexNormals(); g.translate(0, 1.775, -0.075); gs.push(g); }
    const uma = gs.length > 1 ? mergeGeometries(gs) : gs[0]; if (gs.length > 1) gs.forEach(g => g.dispose());      // as tranças formam uma peca so: uma chamada de desenho em vez de dezenas
    for (const g of [uma]){ g.translate(-H.x, -H.y, -H.z); const q = new THREE.Mesh(g, mt); q.name = 'Pelo'; q.castShadow = true; cab[0].add(q); extras.push(q); lixo.push(g); } lixo.push(mt); const wq = new THREE.Quaternion(); cab[0].getWorldQuaternion(wq); const mq = m.getWorldQuaternion(new THREE.Quaternion()); wq.invert().multiply(mq); for (const q of extras) if (!q.isSkinnedMesh) q.quaternion.copy(wq);
  }
  if (e === 'faixa' || p.faixa){ const R = usaFios ? 1 : e === 'afro' || e === 'topete' || e === 'crespo' ? 0.93 : 0.875, g = new THREE.CylinderGeometry(1, 1, 0.022, 40, 1, true), P = g.attributes.position; for (let i = 0; i < P.count; i++){ const a = Math.atan2(P.getX(i), P.getZ(i)), k = P.getY(i); P.setXYZ(i, Math.sin(a)*0.1015*R*(1 + p.rosto.hx*0.05), k + Math.cos(a)*0.014, 0.004 + Math.cos(a)*0.1185*(R*0.7 + 0.3)); } g.computeVertexNormals(); const H = ossos.Head; let c = null; m.traverse(o => { if (o.isBone && o.name === 'Head') c = o; }); const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: p.faixa || '#f5f5f5', roughness: 0.85, side: 2 })); q.name = 'Pelo'; q.position.set(0, 1.7 + p.rosto.hy*0.005 - H.y, -H.z); c.add(q); extras.push(q); lixo.push(g, q.material); }
  if (p.barba === 'cheia' || p.barba === 'media' || p.barba === 'cavanhaque' || p.barba === 'bigode'){ const mk = mascaraBarba(p.barba), d = (u, v) => mk[Math.min(511, v*512 | 0)*512 + Math.min(511, u*512 | 0)]; liga(pelos(B, p, () => p.barba === 'cheia' ? 0.0085 : 0.0042, d, p.barba === 'cheia' ? 16 : 10), matPelo(corBarba, 380, 0.35)); }
  const mHair = tex => { const mt = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.55 }); mt.onBeforeCompile = s => { s.uniforms.uFio = { value: new THREE.Color(p.fio) }; s.fragmentShader = 'uniform vec3 uFio;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat lf = dot(diffuseColor.rgb, vec3(0.333)); diffuseColor.rgb = uFio*(0.55 + lf*16.0);'); }; mt.customProgramCacheKey = () => 'fios'; lixo.push(mt); return mt; };
  for (const o of malhas) if (o.name === 'Hair') o.visible = usaFios;
  return { body, mangas, mHair, extras, descartar(){ lixo.forEach(x => x.dispose()); } };
}
