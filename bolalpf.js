// Bola oficial da LPF: ondas nas cores da liga, rosetas de onca, coroa e o logo, sobre couro com microtextura.
import * as THREE from 'three';
import { fonte, logoLPF, LIGA } from './marcas.js';
export const texturaBola = () => LIGA.id === 'lfspf' ? texturaBolaVarzea() : LIGA.id === 'lbf' ? texturaBolaLBF() : texturaBolaLPF();
function texturaBolaLPF(){
  const W = 4096, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), Y = '#ffcf14', V = '#00944a', N = '#062a63', O = '#e0a92c';
  g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, W, H); const onda = (y0, a, f, fase, esp, cor) => { g.fillStyle = cor; g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, H*y0 + Math.sin(x/W*Math.PI*2*f + fase)*H*a); for (let x = W; x >= 0; x -= 8) g.lineTo(x, H*(y0 + esp*(0.55 + 0.45*Math.sin(x/W*Math.PI*2*f + fase*1.7 + 1))) + Math.sin(x/W*Math.PI*2*f + fase)*H*a); g.fill(); };
  for (const [s, y] of [[1, 0.2], [-1, 0.69]]){ onda(y - 0.012, 0.075, 4, s, 0.135, N); onda(y, 0.075, 4, s, 0.1, Y); onda(y + 0.082, 0.07, 4, s + 0.12, 0.045, V); onda(y - 0.032, 0.075, 4, s, 0.01, O); }
  // rosetas de onca dentro da faixa amarela
  const roseta = (x, y, r) => { g.save(); g.translate(x, y); g.rotate(x*0.01); g.fillStyle = N; const n = 3 + (x*7 | 0) % 3; for (let i = 0; i < n; i++){ g.save(); g.rotate(i*6.283/n + 0.3); g.beginPath(); g.ellipse(r*0.72, 0, r*0.3, r*0.44, 0.2, 0, 7); g.fill(); g.restore(); } g.fillStyle = O; g.beginPath(); g.arc(0, 0, r*0.34, 0, 7); g.fill(); g.restore(); };
  for (const [s, y] of [[1, 0.2], [-1, 0.69]]) for (let i = 0; i < 74; i++){ const x = i/74*W, b = Math.sin(x/W*Math.PI*8 + s)*H*0.075, e = 0.1*(0.55 + 0.45*Math.sin(x/W*Math.PI*8 + s*1.7 + 1)); if (e < 0.045) continue; roseta(x, H*(y + e*(i % 2 ? 0.34 : 0.68)) + b, 15 + e*95); }
  // quatro logos no equador, com o nome da liga, e raios nos polos
  for (let i = 0; i < 4; i++){ const x = (i + 0.5)*W/4; g.save(); g.translate(x, H*0.5); g.fillStyle = '#f7f6f1'; g.beginPath(); g.ellipse(0, 0, 330, 205, 0, 0, 7); g.fill(); if (i % 2 === 0){ g.drawImage(logoLPF, -165, -205, 330, 330); g.fillStyle = N; g.font = fonte(84); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LPF', 0, 160); } else { g.fillStyle = N; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = fonte(150); g.fillText('LPF', 0, -34); g.fillStyle = V; g.font = fonte(43); g.fillText('LIGA PREMIER DE FUTSAL', 0, 66, 600); g.fillStyle = O; g.font = fonte(36); g.fillText('BOLA OFICIAL', 0, 122); } g.restore(); }
  for (const p of [0, 1]) for (let i = 0; i < 24; i++){ g.fillStyle = [N, '#f7f6f1', V, '#f7f6f1', Y, '#f7f6f1'][i % 6]; g.fillRect(i*W/24, p ? H*0.925 : 0, W/24, H*0.075); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = THREE.RepeatWrapping; return t;
}
// Bola da LBF, fabricada pela Veloce Quadra: fitas verde e amarela que se cruzam sobre o branco, como no escudo da liga
function texturaBolaLBF(){
  const W = 4096, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), Y = '#ffdf00', V = '#009b3a', N = '#002a6e', A = '#0a5bb5';
  g.fillStyle = '#f8f8f4'; g.fillRect(0, 0, W, H); const fita = (fase, lado, esp, desl, cor) => { g.fillStyle = cor; g.beginPath(); const y = x => H*0.5 + lado*Math.sin(x/W*Math.PI*4 + fase)*H*0.33 + desl; for (let x = 0; x <= W; x += 8) g.lineTo(x, y(x)); for (let x = W; x >= 0; x -= 8) g.lineTo(x, y(x) + esp*(0.6 + 0.4*Math.cos(x/W*Math.PI*8 + fase))); g.fill(); };
  for (const [fase, lado] of [[0, 1], [1.57, 1]]){ fita(fase, lado, 250, -16, N); fita(fase, lado, 212, 0, V); fita(fase, lado, 96, 62, Y); fita(fase, lado, 16, 178, '#ffffff'); }
  for (let i = 0; i < 4; i++){ const x = (i + 0.5)*W/4; g.save(); g.translate(x, H*0.5); g.fillStyle = '#f8f8f4'; g.beginPath(); g.ellipse(0, 0, 318, 215, 0, 0, 7); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; if (i % 2 === 0){ g.drawImage(logoLPF, -150, -205, 300, 300); g.fillStyle = N; g.font = fonte(92); g.fillText('LBF', 0, 150); } else { g.fillStyle = '#e4002b'; g.font = fonte(112); g.fillText('VELOCE', 0, -46, 520); g.fillStyle = N; g.font = fonte(70); g.fillText('QUADRA', 0, 38, 500); g.fillStyle = V; g.font = fonte(36); g.fillText('BOLA OFICIAL LBF', 0, 110); } g.restore(); }
  for (const p of [0, 1]) for (let i = 0; i < 20; i++){ g.fillStyle = [N, A, V, Y][i % 4]; g.fillRect(i*W/20, p ? H*0.93 : 0, W/20, H*0.07); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = THREE.RepeatWrapping; return t;
}
// projeta o desenho pela posicao na esfera; `escuro` escurece os pentagonos para manter o contraste do jogo
export function pintarBola(mat, tex, escuro){
  const b = mat.onBeforeCompile; mat.onBeforeCompile = s => { b?.call(mat, s); s.uniforms.tLpf = tex; s.vertexShader = 'varying vec3 vEsf; uniform mat4 uEsf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEsf = mat3(uEsf)*position;'); s.uniforms.uEsf = mat.userData.uEsf; s.fragmentShader = 'uniform sampler2D tLpf; varying vec3 vEsf;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 n = normalize(vEsf); vec2 uE = vec2(atan(n.x, n.z)*0.15915494 + 0.5, asin(clamp(n.y, -1.0, 1.0))*0.31830989 + 0.5); vec2 dx = dFdx(uE), dy = dFdy(uE); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); vec3 L = textureGrad(tLpf, uE, dx, dy).rgb; float suj = dot(diffuseColor.rgb, vec3(0.333)); diffuseColor.rgb = L*(0.72 + 0.32*min(1.0, suj*1.1))${escuro ? '; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.045, 0.14), 0.0)' : ''}; }`); }; mat.customProgramCacheKey = () => 'bolaLPF'; return mat;
}

// bola de varzea: couro creme ralado, pinceladas nas cores da liga, barro e o escudo da LFSPF
function texturaBolaVarzea(){
  const W = 4096, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), a = (x, y) => x + Math.random()*(y - x); g.fillStyle = '#f1e6cc'; g.fillRect(0, 0, W, H);
  const pinta = (y0, amp, fase, esp, cor) => { for (let k = 0; k < 46; k++){ const d = (k/46 - 0.5)*esp, ini = a(-0.02, 0.05), fim = a(0.93, 1.02); g.strokeStyle = cor; g.globalAlpha = a(0.55, 1); g.lineWidth = esp/46*a(0.8, 2.1); g.beginPath(); for (let x = W*ini; x <= W*fim; x += 16) g.lineTo(x, H*y0 + Math.sin(x/W*Math.PI*4 + fase)*H*amp + d + Math.sin(x*0.01 + k)*3); g.stroke(); } g.globalAlpha = 1; };
  for (const s of [0, 1]){ pinta(s ? 0.8 : 0.2, 0.07, s*1.6, 230, '#17191d'); pinta(s ? 0.785 : 0.215, 0.07, s*1.6, 120, '#1f3f9e'); pinta(s ? 0.86 : 0.14, 0.07, s*1.6, 56, '#e5a52a'); pinta(s ? 0.72 : 0.28, 0.07, s*1.6, 34, '#1f8a4a'); }
  for (let i = 0; i < 4; i++){ g.save(); g.translate((i + 0.5)*W/4, H*0.5); g.textAlign = 'center'; g.textBaseline = 'middle'; if (i % 2 === 0) g.drawImage(logoLPF, -250, -250, 500, 500); else { g.rotate(-0.06); g.fillStyle = '#17191d'; g.font = fonte(210); g.fillText('LFSPF', 0, -20, 720); g.fillStyle = '#c4481a'; g.font = fonte(84); g.fillText('BOLA DE RUA', 0, 120, 620); } g.restore(); }
  for (let i = 0; i < 2600; i++){ g.strokeStyle = Math.random() < 0.6 ? `rgba(92,58,30,${a(0.05, 0.3)})` : `rgba(255,248,230,${a(0.1, 0.5)})`; g.lineWidth = a(1, 5); const x = a(0, W), y = a(0, H), k = a(0, 7), e = a(8, 60); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(k)*e, y + Math.sin(k)*e); g.stroke(); }
  for (let i = 0; i < 60; i++){ const x = a(0, W), y = a(0, H), r = a(50, 260), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(96,60,30,${a(0.08, 0.3)})`); q.addColorStop(1, 'rgba(96,60,30,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r*2, r*2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = THREE.RepeatWrapping; return t;
}
