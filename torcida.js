// Torcida compartilhada pelo ginasio e pela area externa: pessoas, bandeirinhas, bandeiroes e sinalizadores.
import * as THREE from 'three';
import { dividir } from './otimizar.js';
import { escudo, fonte, contraste, logoLPF } from './marcas.js';

const acaso = (a, b) => a + Math.random()*(b - a), o = new THREE.Object3D(), cor = new THREE.Color();
const RUIDO = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*45758.5); } float r1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h1(i), h1(i + vec2(1,0)), f.x), mix(h1(i + vec2(0,1)), h1(i + vec2(1,1)), f.x), f.y); } float fb(vec2 p){ return r1(p)*0.5 + r1(p*2.1)*0.27 + r1(p*4.3)*0.15 + r1(p*8.7)*0.08; }';
// cor mais viva do clube, para fumaca e fogo
export function corViva(t){ const s = c => { const h = {}; new THREE.Color(c).getHSL(h); return h.s*(1 - Math.abs(h.l*2 - 1)); }; return s(t.c1) >= s(t.c2) - 0.15 ? t.c1 : t.c2; }

// pessoas a partir do modelo do jogador: poses gravadas e misturadas na placa de video. u = { uT, uFesta, uLado }
export function materialTorcida(texCorpo, u, andar = false, calmo = false){
  const mat = new THREE.MeshStandardMaterial({ map: texCorpo, roughness: 0.85 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float _tipo; attribute vec3 aFa, _p1, _p2, _p3, _n1; uniform float uT, uFesta, uLado; varying float vTipo, vR; varying vec3 vRep;\nfloat gB, gC, gO, gA;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', andar ? 'vec3 objectNormal = normal;' : `gA = uLado < -0.5 ? uFesta : uFesta*(abs(aFa.z - uLado) < 0.5 ? 1.0 : 0.0);
        float humor = sin(uT*(0.13 + aFa.y*0.1) + aFa.x*3.0); gO = sin(uT*(2.4 + aFa.y + gA*6.5) + aFa.x);
        gB = clamp(smoothstep(0.86, 0.97, humor)*0.8 + gA*(0.75 + 0.35*gO), 0.0, 1.0); gC = smoothstep(0.1, 0.35, humor)*(1.0 - smoothstep(0.6, 0.8, humor))*(1.0 - gB);
        ${calmo ? 'gB = gC = gA = 0.0;' : ''} vec3 objectNormal = normalize(mix(normal, _n1, gB));`)
      .replace('#include <begin_vertex>', andar ? `float vAnd = 1.15 + aFa.y*0.5, ciclo = fract(uT*vAnd/1.55 + aFa.x)*4.0, fq = fract(ciclo); int q = int(floor(ciclo));
        vec3 a0 = q == 0 ? position : q == 1 ? _p1 : q == 2 ? _p2 : _p3, a1 = q == 0 ? _p1 : q == 1 ? _p2 : q == 2 ? _p3 : position; vec3 transformed = mix(a0, a1, fq); transformed.z += mod(uT*vAnd + aFa.x*37.0, 58.0); vTipo = _tipo; vR = aFa.y; vRep = position;`
      : `float palma = 0.5 + 0.5*sin(uT*(9.0 + aFa.y*3.0) + aFa.x*5.0);
        vec3 transformed = mix(mix(position, mix(_p2, _p3, palma), gC), _p1, gB);
        transformed.y += max(0.0, gO)*gA*0.32; transformed.x += sin(uT*0.9 + aFa.x)*0.035*smoothstep(0.2, 1.4, position.y); vTipo = _tipo; vR = aFa.y; vRep = position;`);
    s.fragmentShader = 'varying float vTipo, vR; varying vec3 vRep;\n' + s.fragmentShader.replace('#include <color_fragment>', `
        vec3 tx = diffuseColor.rgb; vec3 calca = vR < 0.45 ? vec3(0.035, 0.055, 0.12) : vR < 0.75 ? vec3(0.025) : vec3(0.2, 0.16, 0.11);
        if (vTipo < 0.5) diffuseColor.rgb = vColor*(0.35 + max(tx.g, 0.42)*1.1);
        else if (vTipo > 2.5) diffuseColor.rgb = fract(vR*9.0) > 0.5 ? vec3(0.5) : vec3(0.03);
        else if (vTipo > 1.5 || vRep.y < 0.62) diffuseColor.rgb = calca*(0.6 + tx.g*0.6);
        else { vec3 tom = mix(vec3(1.05, 0.95, 0.88), vec3(0.3, 0.2, 0.15), pow(fract(vR*5.7), 1.6)); diffuseColor.rgb = tx*tom; if (vRep.y > 1.6 && tx.r < 0.03) diffuseColor.rgb = fract(vR*3.3) > 0.7 ? vec3(0.12, 0.06, 0.025) : tx; }
        diffuseColor.rgb *= 0.5 + 0.5*smoothstep(0.0, 1.0, vRep.y);`);
  };
  mat.customProgramCacheKey = () => 'torcida' + andar + calmo; mat.userData.andar = andar; return mat;
}
const NEUTRAS = ['#e5e7eb', '#111827', '#64748b', '#334155', '#b45309'];
export function pessoas(pai, lista, geo0, mat, corFixa){      // lista: { x, y, z, giro, lado, sorte }
  const geo = geo0.clone(), extra = new Float32Array(lista.length*3), m = new THREE.InstancedMesh(geo, mat, lista.length); m.frustumCulled = false;
  lista.forEach((f, i) => { f.sorte ??= Math.random(); extra.set([Math.random()*6.28, Math.random(), f.lado ?? 9], i*3); o.position.set(f.x + acaso(-0.05, 0.05), f.y, f.z + acaso(-0.05, 0.05)); o.rotation.set(0, f.giro + acaso(-0.25, 0.25)*(f.reto ? 0.2 : 1), 0); const t = acaso(0.9, 1.05); o.scale.set(t*acaso(0.94, 1.12), t, t*acaso(0.94, 1.15)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, cor.set(corFixa || '#888')); });
  geo.setAttribute('aFa', new THREE.InstancedBufferAttribute(extra, 3)); const blocos = mat.userData.andar || lista.length < 40 ? null : dividir(m, pai); if (!blocos) pai.add(m);
  return { m, pintar(times){ lista.forEach((f, i) => { const t = times[f.lado], s = f.sorte; m.setColorAt(i, cor.set(s < 0.55 ? t.c1 : s < 0.75 ? t.c2 : NEUTRAS[(s*997 | 0) % 5]).multiplyScalar(0.6 + (s*31 % 1)*0.35)); }); m.instanceColor.needsUpdate = true; blocos?.sincronizar(); } };
}

const ONDA = (amp, ini) => `float k = ${ini}; vec3 transformed = position; float w = sin(uv.x*7.0 - uT*5.5 + fas)*0.6 + sin(uv.x*13.0 + uv.y*4.0 - uT*8.0 + fas*2.0)*0.25 + sin(uv.y*6.0 + uT*3.0 + fas)*0.2; transformed.z += w*${amp}*k; vOnda = w*k;`;
export function bandeirinhas(pai, lista, u){                  // bandeiras de mao nas cores dos times, tremulando
  const N = lista.length, geo = new THREE.PlaneGeometry(1.25, 0.8, 14, 6).translate(0.625, 0, 0), fase = new Float32Array(N), mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 });
  mat.onBeforeCompile = s => { s.uniforms.uT = u.uT; s.vertexShader = 'attribute float fas; attribute vec3 cor2; uniform float uT; varying float vOnda; varying vec3 vC2; varying vec2 vBd;\n' + s.vertexShader.replace('#include <begin_vertex>', ONDA('0.16', 'uv.x') + ' vC2 = cor2; vBd = uv;'); s.fragmentShader = 'varying float vOnda; varying vec3 vC2; varying vec2 vBd;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = (abs(vBd.y - 0.5) < 0.17 ? vC2 : vColor)*(0.82 + vOnda*0.3);'); };
  const m = new THREE.InstancedMesh(geo, mat, N), c2 = new Float32Array(N*3), haste = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, 1.7, 5), new THREE.MeshStandardMaterial({ color: 0xcfd6df, roughness: 0.5 }), N); m.frustumCulled = haste.frustumCulled = false;
  lista.forEach((f, i) => { fase[i] = Math.random()*9; const g = f.giro + acaso(-0.5, 0.5); o.scale.setScalar(1); o.rotation.set(0, g, acaso(-0.2, 0.2)); o.position.set(f.x, f.y + 2.75, f.z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, cor.set('#fff')); o.translateY(-0.45); o.updateMatrix(); haste.setMatrixAt(i, o.matrix); });
  geo.setAttribute('fas', new THREE.InstancedBufferAttribute(fase, 1)); geo.setAttribute('cor2', new THREE.InstancedBufferAttribute(c2, 3)); pai.add(m, haste);
  return { pintar(times){ lista.forEach((f, i) => { const t = times[f.lado]; m.setColorAt(i, cor.set(t.c1)); cor.set(t.c2).toArray(c2, i*3); }); m.instanceColor.needsUpdate = true; geo.attributes.cor2.needsUpdate = true; } };
}

export function bandeirao(larg, alt, u){                      // bandeira gigante, passada por cima da arquibancada
  const c = document.createElement('canvas'); c.width = 1536; c.height = Math.round(1536*alt/larg); const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(larg, alt, 70, 40), mat = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.78 }), fas = { value: Math.random()*9 };
  mat.onBeforeCompile = s => { s.uniforms.uT = u.uT; s.uniforms.fas = fas; s.vertexShader = 'uniform float uT, fas; varying float vOnda;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; float w = sin(position.x*0.9 - uT*2.1 + fas)*0.5 + sin(position.y*1.3 + position.x*0.5 + uT*1.6)*0.35 + sin(position.x*2.3 + position.y*1.9 - uT*3.4)*0.15; transformed.z += w*0.5; vOnda = w;`); s.fragmentShader = 'varying float vOnda;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 0.86 + vOnda*0.26;'); };
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false;
  return { m, pintar(time){
    const W = c.width, H = c.height; g.fillStyle = time.c1; g.fillRect(0, 0, W, H); g.fillStyle = time.c2; for (let i = 0; i < 9; i++) if (i % 2) { g.globalAlpha = 0.9; g.fillRect(i*W/9, 0, W/9, H); } g.globalAlpha = 1;
    g.fillStyle = time.c1; g.beginPath(); g.arc(W/2, H*0.46, H*0.4, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = contraste(time.c1); g.stroke(); g.drawImage(escudo(time), W/2 - H*0.33, H*0.13, H*0.66, H*0.66);
    g.fillStyle = '#0b1220'; g.fillRect(0, H*0.85, W, H*0.15); g.fillStyle = '#fff'; g.font = fonte(H*0.105); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(time.name.toUpperCase(), W/2, H*0.93, W*0.94); t.needsUpdate = true;
  } };
}

export function sinalizadores(pai, lista, u, nivel){           // fogo, fagulhas e fumaca colorida; nivel = uniform de 0 a 1
  const P = 54, N = lista.length*P, pos = new Float32Array(N*3), dado = new Float32Array(N*3), cr = new Float32Array(N*3); lista.forEach((f, i) => { for (let k = 0; k < P; k++){ const j = i*P + k; pos.set([f.x, f.y + 2.15, f.z], j*3); dado.set([k/P, Math.random(), i*1.7], j*3); } });
  const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gf.setAttribute('aD', new THREE.BufferAttribute(dado, 3)); gf.setAttribute('aC', new THREE.BufferAttribute(cr, 3));
  const fumaca = new THREE.Points(gf, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: u.uT, uN: nivel, uH: { value: 900 } },
    vertexShader: 'attribute vec3 aD, aC; uniform float uT, uN, uH; varying vec3 vC; varying float vA, vG; void main(){ float v = fract(uT*0.17 + aD.x + aD.y*0.02); vec3 p = position; p.y += v*(3.2 + aD.y*1.6); p.x += sin(uT*0.5 + aD.z + v*3.0)*v*1.5 + (aD.y - 0.5)*v*2.4; p.z += cos(uT*0.4 + aD.z*2.0 + v*2.0)*v*1.3 + (fract(aD.y*7.0) - 0.5)*v*2.2; vC = mix(aC*2.2, aC*0.75 + 0.07, smoothstep(0.0, 0.3, v)); vA = smoothstep(0.0, 0.04, v)*pow(1.0 - v, 1.5)*0.34*uN; vG = aD.y*6.28 + v*2.0; vec4 m = modelViewMatrix*vec4(p, 1.0); gl_Position = projectionMatrix*m; gl_PointSize = min(700.0, uH*(0.25 + v*2.3)*projectionMatrix[1][1]*0.5/max(0.4, -m.z)); }',
    fragmentShader: RUIDO + 'varying vec3 vC; varying float vA, vG; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); q = mat2(cos(vG), -sin(vG), sin(vG), cos(vG))*q; float a = smoothstep(0.5, 0.08, d)*smoothstep(0.25, 0.75, fb(q*5.0 + vG)); if (a*vA < 0.003) discard; gl_FragColor = vec4(vC*(0.75 + 0.5*fb(q*3.0 + 9.0)), a*vA); }' }));
  const pf = [], df = [], F = 22; lista.forEach((f, i) => { for (let k = 0; k < F; k++){ pf.push(f.x, f.y + 2.1, f.z); df.push(k/F, Math.random(), i); } }); const cf = new Float32Array(pf.length), gq = new THREE.BufferGeometry(); gq.setAttribute('position', new THREE.Float32BufferAttribute(pf, 3)); gq.setAttribute('aD', new THREE.Float32BufferAttribute(df, 3)); gq.setAttribute('aC', new THREE.BufferAttribute(cf, 3));
  const fogo = new THREE.Points(gq, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: u.uT, uN: nivel, uH: { value: 900 } },
    vertexShader: 'attribute vec3 aD, aC; uniform float uT, uN, uH; varying vec3 vC; void main(){ float nucleo = step(aD.x, 0.05), v = fract(uT*(1.6 + aD.y) + aD.x*3.0); vec3 p = position; float a = aD.y*40.0; p += (1.0 - nucleo)*vec3(sin(a)*v*0.55, 0.15 + v*0.75 - v*v*0.9, cos(a)*v*0.55); float t = 0.75 + 0.25*sin(uT*31.0 + aD.z*9.0)*sin(uT*17.0); vC = mix(vec3(1.0, 0.75, 0.45), aC*1.6 + 0.25, nucleo)*uN*mix(3.0*(1.0 - v), 7.0*t, nucleo); vec4 m = modelViewMatrix*vec4(p, 1.0); gl_Position = projectionMatrix*m; gl_PointSize = uN*uH*mix(0.05, 0.62*t, nucleo)*projectionMatrix[1][1]*0.5/max(0.4, -m.z); }',
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC, 1.0)*pow(max(0.0, 1.0 - d*2.0), 2.2); }' }));
  fumaca.frustumCulled = fogo.frustumCulled = false; fumaca.renderOrder = 5; fogo.renderOrder = 6; pai.add(fumaca, fogo);
  return { ver(v){ fumaca.visible = fogo.visible = v; }, pintar(times){ lista.forEach((f, i) => { cor.set(corViva(times[f.lado])); for (let k = 0; k < P; k++) cor.toArray(cr, (i*P + k)*3); for (let k = 0; k < F; k++) cor.toArray(cf, (i*F + k)*3); }); gf.attributes.aC.needsUpdate = gq.attributes.aC.needsUpdate = true; } };
}
