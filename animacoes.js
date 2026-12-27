// Personagem 3D e animacoes: carregamento, uniforme e mistura dos movimentos.
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { clone } from './lib/SkeletonUtils.js';
import { malha, poros, comDetalhe } from './texturas.js';

export const ESCALA = 1.12;
let base = null, clips = {}, texCorpo, texCabelo, texRelevo;

// Tamanho aproximado de cada arquivo, usado na barra quando o servidor nao informa o total.
const GLB = 'assets/jogador.glb', GLB_BYTES = 1516416;
export async function carregarAnimacoes(progresso, semRelevo){
  const parte = [0, 0, 0, 0], peso = [0.68, 0.03, 0.27, 0.02];
  const avisa = (i, v) => { parte[i] = Math.max(parte[i], Math.min(1, v)); progresso(parte.reduce((s, p, k) => s + p*peso[k], 0)); };
  const tex = async (i, url, cor) => { const t = await new THREE.TextureLoader().loadAsync(url); t.flipY = false; if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; avisa(i, 1); return t; };
  const [gltf, corpo, cabelo, relevo] = await Promise.all([
    new GLTFLoader().loadAsync(GLB, e => avisa(0, e.loaded/(e.lengthComputable ? e.total : GLB_BYTES)*0.98)).then(g => { avisa(0, 1); return g; }),
    tex(1, 'assets/corpo.webp', true), tex(2, 'assets/cabelo.webp', true),
    semRelevo ? (avisa(3, 1), null) : tex(3, 'assets/relevo.webp', false)
  ]);
  for (const c of gltf.animations) clips[c.name] = c;
  clips.dribleEsq = clips.correEsq?.clone(); clips.dribleDir = clips.correDir?.clone();   // cópias: a corrida lateral usa as originais ao mesmo tempo
  const falta = [...LOCO.map(l => l.c), ...LOCO_GOL.map(l => l.c), 'parado', 'golParado', ...ACOES].filter(n => !clips[n]);
  if (falta.length) throw new Error('animacoes ausentes: ' + falta.join(', '));
  texCorpo = corpo; texCabelo = cabelo; texRelevo = relevo; base = gltf.scene;
}
export const animacoesProntas = () => !!base;
export const texturaCorpo = () => texCorpo;

// ---------- uniforme ----------
const cacheCamisa = new Map(); let texMalha = null, texPoros = null;
function texturaCamisa(numero){           // o modelo vem com o numero 7 pintado: troca pelo numero do jogador
  if (cacheCamisa.has(numero)) return cacheCamisa.get(numero);
  const c = document.createElement('canvas'); c.width = c.height = texCorpo.image.width;
  const g = c.getContext('2d'), img = texCorpo.image; g.scale(c.width/1024, c.width/1024); g.drawImage(img, 0, 0, 1024, 1024);
  const k = img.width/1024; g.drawImage(img, 478*k, 184*k, 50*k, 125*k, 528, 184, 82, 125); g.translate(0, 1024); g.scale(1, -1);   // a textura do modelo e guardada de ponta-cabeca
  g.fillStyle = '#3a3a3a'; g.font = '800 118px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(numero, 566, 782);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  cacheCamisa.set(numero, t); return t;
}
export function criarModelo({ camisa, calcao, meia, pele, numero }){
  const m = clone(base); m.scale.setScalar(ESCALA);
  texMalha ||= malha(); texPoros ||= poros(); const fino = (mat, ...a) => texRelevo ? comDetalhe(mat, ...a) : mat;
  // tecido: trama fina, brilho aveludado na borda e dobras do relevo original
  const pano = (cor, map, escala = 46) => { const c = new THREE.Color(cor); return fino(new THREE.MeshPhysicalMaterial({ map: map || texCorpo, normalMap: texRelevo, normalScale: new THREE.Vector2(1.35, 1.35), color: c.clone().multiplyScalar(1.22), roughness: 0.78, sheen: 0.35, sheenRoughness: 0.5, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.4) }), texMalha, escala, 0.42, 0.25); };
  const mats = { Shirt: pano(camisa, texturaCamisa(numero)), Shorts: pano(calcao), Socks: pano(meia, null, 70),
    Body: fino(new THREE.MeshPhysicalMaterial({ map: texCorpo, normalMap: texRelevo, normalScale: new THREE.Vector2(1.2, 1.2), color: pele, roughness: 0.52, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xff8a66), specularIntensity: 0.75 }), texPoros, 34, 0.3, 0.45),        // pele: poros, suor irregular e leve luz avermelhada nas bordas
    Shoes: fino(new THREE.MeshStandardMaterial({ map: texCorpo, normalMap: texRelevo, roughness: 0.45 }), texPoros, 60, 0.25, 0.6),
    Hair: new THREE.MeshStandardMaterial({ map: texCabelo, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }) };
  m.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.name !== 'Hair'; o.receiveShadow = !!texRelevo; o.layers.enable(1); o.material = mats[o.name] || mats.Body; });
  m.userData.descartar = () => { for (const k in mats) mats[k].dispose(); m.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); };
  return m;
}

// ---------- corrida em 8 direcoes ----------
// ang: direcao do movimento em relacao ao corpo (0 = frente, + = esquerda); v: velocidade natural (m/s); f: ajuste para as passadas baterem
const P = Math.PI;
const LOCO = [
  { c: 'correFrente', ang: 0, v: 2.33, f: 0 }, { c: 'correFrenteEsq', ang: P/4, v: 2.46, f: 0.5 }, { c: 'correEsq', ang: P/2, v: 2.69, f: 0 }, { c: 'correTrasEsq', ang: 3*P/4, v: 2.3, f: 0 },
  { c: 'correTras', ang: P, v: 2.13, f: 0 }, { c: 'correTrasDir', ang: -3*P/4, v: 2.06, f: 0.5 }, { c: 'correDir', ang: -P/2, v: 2.15, f: 0.5 }, { c: 'correFrenteDir', ang: -P/4, v: 2.6, f: 0.5 }
];
const LOCO_GOL = LOCO.map(l => l.c === 'correEsq' ? { ...l, c: 'golEsq', v: 2.1 } : l.c === 'correDir' ? { ...l, c: 'golDir', v: 2.8 } : l);
const ACOES = ['dribleEsq', 'dribleDir', 'chuteCorrendo', 'chuteParado', 'passeEsq', 'passeDir', 'dominio', 'joelhada', 'carrinho', 'queda', 'levantar', 'vibrar', 'golAgarraBaixo', 'golAgarraMeio', 'golAgarraAlto',
  'golVoaEsq', 'golVoaDir', 'golFechaEsq', 'golFechaDir', 'golLanca', 'golRola', 'golChutao', 'golOrienta', 'lamentar'];
const RITMO_MAX = 1.95;

export class Animador {
  constructor(modelo, goleiro){
    this.modelo = modelo; this.mixer = new THREE.AnimationMixer(modelo); this.acoes = {}; this.pilha = []; this.fase = Math.random(); this.tParado = Math.random()*4; this.andar = 0; this.ang = 0;
    this.loco = goleiro ? LOCO_GOL : LOCO; this.parado = goleiro ? 'golParado' : 'parado';
    this.osso = n => modelo.getObjectByName(n); this.maoE = this.osso('LeftHand'); this.maoD = this.osso('RightHand'); this.peD = this.osso('RightToeBase');
  }
  acao(nome){
    let a = this.acoes[nome]; if (!a){ a = this.acoes[nome] = this.mixer.clipAction(clips[nome]); a.play(); a.setEffectiveWeight(0); } return a;
  }
  // toca um trecho [de, ate] da animacao. fim: 'sai' volta para a corrida, 'segura' congela na ultima pose, 'repete' recomeca, 'vaivem' vai e volta
  tocar(nome, { de = 0, ate = null, vel = 1, entra = 0.08, sai = 0.16, fim = 'sai', depois = null, acelera = null } = {}){
    this.pilha = this.pilha.filter(x => x.nome !== nome);
    this.pilha.push({ nome, de, ate: Math.min(ate ?? 1e9, clips[nome].duration - 0.002), vel, entra, sai, fim, depois, acelera, t: de, w: 0, saindo: false, dir: 1 });
  }
  parar(){ for (const x of this.pilha) x.saindo = true; }
  limpar(){ this.pilha.length = 0; }
  get atual(){ const x = this.pilha[this.pilha.length - 1]; return x && !x.saindo ? x : null; }
  // vx, vz: velocidade no espaco do corpo (x = esquerda, z = frente)
  atualizar(dt, vx, vz){
    const v = Math.hypot(vx, vz);
    for (const n in this.acoes) this.acoes[n].peso = 0;
    // acoes: a mais nova fica por cima
    for (const x of [...this.pilha]){
      const vel = x.acelera && x.t >= x.acelera[0] ? x.acelera[1] : x.vel; x.t += dt*vel*x.dir;
      if (x.fim === 'vaivem'){ if (x.t > x.ate){ x.t = x.ate; x.dir = -1; } if (x.t < x.de){ x.t = x.de; x.dir = 1; } }
      else if (x.t >= x.ate){
        if (x.fim === 'repete') x.t = x.de; else { x.t = x.ate; if (x.fim === 'sai' && !x.saindo){ if (x.depois){ const d = x.depois; x.depois = null; x.fim = 'segura'; d(); } else x.saindo = true; } }
      }
      x.w = x.saindo ? x.w - dt/x.sai : Math.min(1, x.w + dt/x.entra);
    }
    this.pilha = this.pilha.filter(x => !x.saindo || x.w > 0);
    let resto = 1;
    for (let i = this.pilha.length - 1; i >= 0; i--){
      const x = this.pilha[i]; if (resto <= 0.001){ this.pilha.splice(i, 1); continue; }
      const a = this.acao(x.nome); a.time = x.t; a.peso = resto*x.w; resto *= 1 - x.w;
    }
    // base: parado + as duas direcoes de corrida mais proximas do movimento
    this.andar += (Math.min(1, v/1.6) - this.andar)*Math.min(1, dt*12);
    if (v > 0.3){ let d = Math.atan2(vx, vz) - this.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); this.ang += d*Math.min(1, dt*14); }
    const L = this.loco, u = (((this.ang/(P/4)) % 8) + 8) % 8, i0 = Math.floor(u) % 8, i1 = (i0 + 1) % 8, k = u - Math.floor(u);
    const nat = (L[i0].v*(1 - k) + L[i1].v*k)*ESCALA, dur = clips[L[i0].c].duration*(1 - k) + clips[L[i1].c].duration*k;
    this.fase = (this.fase + dt*Math.min(RITMO_MAX, Math.max(0.5, v/nat))/dur) % 1; this.tParado = (this.tParado + dt) % clips[this.parado].duration;
    const poe = (l, w) => { if (w < 0.001) return; const a = this.acao(l.c); a.time = ((this.fase + l.f) % 1)*a.getClip().duration; a.peso = w; };
    poe(L[i0], resto*this.andar*(1 - k)); poe(L[i1], resto*this.andar*k);
    const p = this.acao(this.parado); p.time = this.tParado; p.peso = resto*(1 - this.andar);
    for (const n in this.acoes) this.acoes[n].setEffectiveWeight(this.acoes[n].peso);
    this.mixer.update(0); if (this.hino > 0) this.poseHino(this.hino);
  }
  // hino: mao direita no peito e braco esquerdo esticado ao lado do corpo
  poseHino(w){
    this.basePadrao ??= this.parado; this.parado = 'parado'; this.tParado = 0.2;
    const m = this.modelo, o = this.osso; m.updateWorldMatrix(true, true);
    const v = n => new THREE.Vector3().setFromMatrixPosition(o(n).matrixWorld), qm = m.getWorldQuaternion(new THREE.Quaternion()), eixo = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(qm);
    const mira = (osso, filho, para) => { const b = o(osso), d0 = v(filho).sub(v(osso)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d0, para.clone().normalize()).multiply(b.getWorldQuaternion(new THREE.Quaternion())); q.premultiply(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert()); b.quaternion.slerp(q, w); b.updateWorldMatrix(false, true); };
    mira('Neck', 'Head', eixo(0, 1, 0.12)); { const h = o('Head'), q = qm.clone().premultiply(h.parent.getWorldQuaternion(new THREE.Quaternion()).invert()); h.quaternion.slerp(q, w*0.9); }
    const braco = (L, alvo, polo) => { const S = v(L + 'Arm'), E = v(L + 'ForeArm'), H = v(L + 'Hand'), a = S.distanceTo(E), b = E.distanceTo(H), d = alvo.clone().sub(S), l = Math.min(d.length(), (a + b)*0.995); d.normalize(); const x = (a*a - b*b + l*l)/(2*l), y = Math.sqrt(Math.max(0, a*a - x*x)), p = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(); mira(L + 'Arm', L + 'ForeArm', d.clone().multiplyScalar(x).addScaledVector(p, y)); mira(L + 'ForeArm', L + 'Hand', alvo.clone().sub(v(L + 'ForeArm'))); };
    braco('Right', v('Spine2').add(eixo(-0.045, -0.03, 0.2)), eixo(-0.7, -0.75, 0.1)); braco('Left', v('LeftArm').add(eixo(0.1, -0.62, 0.02)), eixo(0.3, 0, -1));
  }
  descartar(){ this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.modelo); this.modelo.userData.descartar?.(); }
}
