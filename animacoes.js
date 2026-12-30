// Personagem 3D e animacoes: carregamento, uniforme e mistura dos movimentos.
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { clone } from './lib/SkeletonUtils.js';
import { sombraUnica } from './otimizar.js';
import { carregarRostos, pessoaNoModelo } from './pessoas3d.js';
import { pintarCamisa, fonte, contraste, marca, MARCAS, escudo } from './marcas.js';
import { malha, poros, comDetalhe } from './texturas.js';

export const ESCALA = 1.12;
let base = null, clips = {}, texCorpo, texCabelo, texRelevo;

// Tamanho aproximado de cada arquivo, usado na barra quando o servidor nao informa o total.
const GLB = 'assets/jogador.glb', GLB_BYTES = 2880284;
export async function carregarAnimacoes(progresso, semRelevo){
  const parte = [0, 0, 0, 0], peso = [0.68, 0.03, 0.27, 0.02];
  const avisa = (i, v) => { parte[i] = Math.max(parte[i], Math.min(1, v)); progresso(parte.reduce((s, p, k) => s + p*peso[k], 0)); };
  const tex = async (i, url, cor) => { const t = await new THREE.TextureLoader().loadAsync(url); t.flipY = false; if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; avisa(i, 1); return t; };
  const [gltf, corpo, cabelo, relevo] = await Promise.all([
    new GLTFLoader().loadAsync(GLB, e => avisa(0, e.loaded/(e.lengthComputable ? e.total : GLB_BYTES)*0.98)).then(g => { avisa(0, 1); return g; }),
    tex(1, 'assets/corpo.webp', true), tex(2, 'assets/cabelo.webp', true),
    semRelevo ? (avisa(3, 1), null) : tex(3, 'assets/relevo.webp', false), carregarRostos()
  ]);
  for (const c of gltf.animations) clips[c.name] = c;
  clips.dribleEsq = clips.correEsq?.clone(); clips.dribleDir = clips.correDir?.clone();   // cópias: a corrida lateral usa as originais ao mesmo tempo
  const falta = [...LOCO.map(l => l.c), ...LOCO_GOL.map(l => l.c), 'parado', 'golParado', ...ACOES].filter(n => !clips[n]);
  if (falta.length) throw new Error('animacoes ausentes: ' + falta.join(', '));
  texCorpo = corpo; texCabelo = cabelo; texRelevo = relevo; base = gltf.scene;
}
export const animacoesProntas = () => !!base;
export const texturaCorpo = () => texCorpo;
const emenda = (mat, chave, f) => { const antes = mat.onBeforeCompile; mat.onBeforeCompile = s => { antes?.call(mat, s); f(s); }; mat.customProgramCacheKey = () => chave; return mat; };
// a altura (ou posicao) original de cada ponto veio gravada no atributo de cor do modelo
const meiaCom = (mat, viv) => emenda(mat, 'meia', s => { s.uniforms.uViv = { value: new THREE.Color(viv) }; s.vertexShader = 'attribute vec3 aRep; varying float vYm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvYm = aRep.y;'); s.fragmentShader = 'uniform vec3 uViv; varying float vYm;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ float f = step(0.325, vYm)*step(vYm, 0.337) + step(0.345, vYm)*step(vYm, 0.351); diffuseColor.rgb = mix(diffuseColor.rgb, uViv, min(1.0, f)); diffuseColor.rgb *= 0.93 + 0.07*step(0.5, fract(vYm*260.0)); }'); });
const calcaoCom = (mat, dec, viv) => emenda(mat, 'calcao', s => { s.uniforms.tDec = { value: dec }; s.uniforms.uViv = { value: new THREE.Color(viv) }; s.vertexShader = 'attribute vec4 color; varying vec3 vPos0;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos0 = color.xyz;'); s.fragmentShader = 'uniform sampler2D tDec; uniform vec3 uViv; varying vec3 vPos0;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (vPos0.z > 0.5){ vec4 dc = texture2D(tDec, vPos0.xy); diffuseColor.rgb = mix(diffuseColor.rgb, dc.rgb*0.9, dc.a); }\n{ float xr = abs(vPos0.x*0.6 - 0.3), yr = vPos0.y*0.6 + 0.45; float fl = 0.0; float ba = step(yr, 0.603)*step(0.592, yr); diffuseColor.rgb = mix(diffuseColor.rgb, uViv, max(fl, ba)*0.92); }'); });
// chuteira de futsal: sola de borracha caramelo, faixa branca e cabedal colorido
const tenisFutsal = (mat, cor) => emenda(mat, 'tenis2', s => { s.uniforms.uCor = { value: new THREE.Color(cor) }; s.vertexShader = 'attribute vec3 aRep; varying vec3 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = vec3(aRep.x, position.y, aRep.z);'); s.fragmentShader = 'uniform vec3 uCor; varying vec3 vT;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  // cabedal em couro, biqueira de camurca, tres faixas laterais, contraforte, cadarco, entressola branca e sola de borracha
  float lz = dot(diffuseColor.rgb, vec3(0.333)), y = vT.y, z = vT.z, xl = abs(vT.x) - 0.105; float gr = fract(sin(dot(floor(vMapUv*1400.0), vec2(12.9, 78.2)))*43758.5); vec3 esc = uCor*0.32 + 0.012, cla = mix(vec3(0.86), uCor, 0.06);
  vec3 cab = uCor*(0.8 + lz*0.9); float bico = smoothstep(0.104, 0.107, z + y*0.25); cab = mix(cab, uCor*0.62*(0.85 + gr*0.3), bico); float costB = 1.0 - smoothstep(0.0008, 0.0016, abs(z + y*0.25 - 0.1005)); cab = mix(cab, esc, costB*0.8);
  float lat = smoothstep(0.022, 0.03, abs(xl)), fx = fract((z + y*0.55)/0.021); cab = mix(cab, cla, lat*step(0.0, z)*step(z, 0.062)*step(0.028, y)*step(y, 0.078)*smoothstep(0.42, 0.46, fx)); float calc = 1.0 - smoothstep(-0.058, -0.055, z - y*0.12); cab = mix(cab, esc, calc);
  float ling = step(abs(xl), 0.02)*step(0.0, z)*step(z, 0.098)*step(0.05, y); cab = mix(cab, esc*1.3, ling); float cad = ling*smoothstep(0.55, 0.62, fract(z/0.0135)); cab = mix(cab, vec3(0.88), cad); if (y > 0.094) cab = mix(esc*1.4, vec3(0.05), 0.5)*(0.8 + gr*0.4);
  vec3 sola = vec3(0.36, 0.17, 0.06), ent = vec3(0.9)*(0.94 + 0.06*step(0.5, fract(z*170.0))); diffuseColor.rgb = y < 0.0095 ? sola : y < 0.026 ? ent : mix(ent, cab, smoothstep(0.026, 0.0275, y)); if (y > 0.0155 && y < 0.0185) diffuseColor.rgb = uCor*0.8;`); });

// ---------- uniforme ----------
let texMalha = null, texPoros = null, baseLimpa = null, rascunho = null;
function baseEmPe(){                                          // textura original em pe, sem o numero, o escudo e as marcas que vinham pintados
  if (baseLimpa) return baseLimpa; const n = texCorpo.image.width, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.scale(n/1024, n/1024); g.save(); g.translate(0, 1024); g.scale(1, -1); g.drawImage(texCorpo.image, 0, 0, 1024, 1024); g.restore();
  const k = n/1024, copia = (sx, sy, w, h, dx, dy) => g.drawImage(c, sx*k, sy*k, w*k, h*k, dx, dy, w, h); copia(478, 715, 50, 125, 535, 715); copia(478, 715, 20, 125, 580, 715); copia(238, 245, 40, 56, 198, 245); copia(362, 372, 46, 34, 360, 414); copia(900, 560, 44, 36, 900, 597); return baseLimpa = c;
}
const emTextura = (c) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
function texturaCamisa(op){
  const n = 3072, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); if (!rascunho){ rascunho = document.createElement('canvas'); rascunho.width = rascunho.height = n; } const e = rascunho, q = e.getContext('2d'); q.save(); q.setTransform(n/1024, 0, 0, n/1024, 0, 0); pintarCamisa(q, baseEmPe(), op); q.restore(); g.translate(0, n); g.scale(1, -1); g.drawImage(e, 0, 0);
  const t = emTextura(c); t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 1; }; return t;      // ja esta na placa de video: devolve os 36 MB da tela de desenho
}
function decalqueCalcao({ time, numero, goleiro, semMarcas }){              // numero em uma coxa e patrocinador na outra, projetados de frente
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), base = goleiro ? '#1f2937' : time.c2, tinta = contraste(base), x = v => (v + 0.3)/0.6*1024, y = v => 1024 - (v - 0.45)/0.6*1024;
  if (semMarcas) return new THREE.CanvasTexture(c); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = tinta; g.font = fonte(120); g.fillText(numero, x(0.115), y(0.7)); g.drawImage(escudo(time), x(0.115) - 42, y(0.79) - 42, 84, 84); marca(g, MARCAS[time.calcao], x(-0.115), y(0.69), 210, 60, { cor: tinta, ac: tinta }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function criarModelo({ camisa, calcao, meia, pele, numero, time, nome, goleiro, alterna, tenis = '#ff5a1f', semMarcas, quem, reuso }){      // reuso: guarda camisa e rosto entre uma montagem e outra (editor)
  const arte = { time, numero, nome, goleiro: goleiro ? camisa : null, alterna, semMarcas };
  const m = clone(base); m.scale.setScalar(ESCALA*(quem?.altura ?? 1));
  texMalha ||= malha(); texPoros ||= poros(); const fino = (mat, ...a) => texRelevo ? comDetalhe(mat, ...a) : mat;
  // tecido: trama fina, brilho aveludado na borda e dobras do relevo original
  const pano = (cor, map, escala = 46) => { const c = new THREE.Color(cor); return fino(new THREE.MeshPhysicalMaterial({ map: map || texCorpo, normalMap: texRelevo, normalScale: new THREE.Vector2(1.35, 1.35), color: c.clone().multiplyScalar(1.22), roughness: 0.78, sheen: 0.35, sheenRoughness: 0.5, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.4) }), texMalha, escala, 0.42, 0.25); };
  const gente = pessoaNoModelo(m, quem, { fino, texCorpo, texRelevo, texPoros, luva: goleiro && !semMarcas ? tenis : null, reuso });
  let tCamisa; if (reuso){ const k = [time.id, time.c1, time.c2, numero, nome].join(); if (reuso.chaveC !== k){ reuso.camisa?.dispose(); reuso.camisa = texturaCamisa(arte); reuso.chaveC = k; } tCamisa = reuso.camisa; } else tCamisa = texturaCamisa(arte);
  const mats = { Shirt: gente.mangas(pano('#ffffff', tCamisa), camisa), Shorts: calcaoCom(pano(calcao), decalqueCalcao(arte), goleiro ? camisa : time.c1), Socks: meiaCom(pano(meia, null, 70), goleiro ? '#ffffff' : time.c2),
    Body: gente.body,
    Shoes: tenisFutsal(fino(new THREE.MeshPhysicalMaterial({ map: texCorpo, normalMap: texRelevo, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 }), texPoros, 60, 0.25, 0.4), tenis),
    Hair: gente.mHair(texCabelo) }; mats.Eyelashes = mats.Hair;
  let esqueleto = null;                                       // todas as pecas do corpo usam o mesmo esqueleto: uma atualizacao em vez de nove
  m.traverse(o => { if (!o.isMesh) return; if (o.isSkinnedMesh){ o.skeleton = esqueleto ||= o.skeleton; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); } o.frustumCulled = true; o.castShadow = !/Eyelash|Pelo/.test(o.name) || (o.name === 'Pelo' && !o.isSkinnedMesh); o.receiveShadow = !!texRelevo; o.layers.enable(1); if (o.name !== 'Pelo') o.material = mats[o.name] || mats.Body; });
  const sombra = sombraUnica(m, ['Body', 'Shirt', 'Shorts', 'Socks', 'Shoes']);
  m.userData.descartar = () => { if (sombra){ sombra.geometry.dispose(); sombra.material.dispose(); } if (!reuso) mats.Shirt.map.dispose(); gente.descartar(); for (const k in mats) mats[k].dispose(); m.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); };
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
const RITMO_MAX = 1.85, SEM_CHAO = /carrinho|queda|levantar|golVoa|golFecha|vibrar/, sv = x => x*x*(3 - 2*x);
const E1 = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), Q4 = new THREE.Quaternion(), M1 = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0);
const AMPLOS = ['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'];
let medias = null;                                            // pose media da corrida: serve para abrir a passada no pique
function poseMedia(){ if (medias) return medias; medias = {}; for (const t of clips.correFrente.tracks){ const o = t.name.split('.')[0]; if (!AMPLOS.includes(o)) continue; const q = new THREE.Quaternion(t.values[0], t.values[1], t.values[2], t.values[3]); let n = 1; for (let i = 4; i < t.values.length; i += 4){ Q1.set(t.values[i], t.values[i + 1], t.values[i + 2], t.values[i + 3]); q.slerp(Q1, 1/++n); } medias[o] = q; } return medias; }
const alem = (a, b, k, out) => { if (a.dot(b) < 0) out.set(-b.x, -b.y, -b.z, -b.w); else out.copy(b); return out.set(a.x + (out.x - a.x)*k, a.y + (out.y - a.y)*k, a.z + (out.z - a.z)*k, a.w + (out.w - a.w)*k).normalize(); };

export class Animador {
  constructor(modelo, goleiro){
    this.modelo = modelo; this.mixer = new THREE.AnimationMixer(modelo); this.acoes = {}; this.pilha = []; this.fase = Math.random(); this.tParado = Math.random()*4; this.andar = 0; this.ang = 0;
    this.loco = goleiro ? LOCO_GOL : LOCO; this.parado = goleiro ? 'golParado' : 'parado'; this.sentido = 1;
    this.osso = n => modelo.getObjectByName(n); this.ossos = {}; modelo.traverse(o => { if (o.isBone) this.ossos[o.name] = o; }); this.osso = n => this.ossos[n]; this.mov = { frente: 0, lado: 0, giro: 0, olhar: null, bola: false }; this.incF = this.incL = 0; this.cabeca = new THREE.Quaternion(); this.pose = null; this.wPose = 0; this.antes = null; this.maos = { alvo: new THREE.Vector3(), w: 0 }; this.maoE = this.osso('LeftHand'); this.maoD = this.osso('RightHand'); this.peD = this.osso('RightToeBase');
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
  limpar(){ this.pilha.length = 0; this.pose = null; this.toque = null; this.pes3 = null; if (this.maos) this.maos.w = 0; }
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
    this.fase = (this.fase + dt*Math.min(RITMO_MAX, Math.max(0.5, v/nat))/dur) % 1; if (this.parado === 'parado' && !this.mov.bola){ this.tParado += dt*this.sentido*0.8; if (this.tParado > 1.2){ this.sentido = -1; if (this.tParado > 1.4) this.tParado = 1.2; } if (this.tParado < 0.05) this.sentido = 1; this.tParado = Math.max(0, this.tParado); } else this.tParado = (this.tParado + dt) % clips[this.parado].duration;   // sem a bola nos pes, so balanca o corpo
    const poe = (l, w) => { if (w < 0.001) return; const a = this.acao(l.c); a.time = ((this.fase + l.f) % 1)*a.getClip().duration; a.peso = w; };
    poe(L[i0], resto*this.andar*(1 - k)); poe(L[i1], resto*this.andar*k);
    const p = this.acao(this.parado); p.time = this.tParado; p.peso = resto*(1 - this.andar);
    for (const n in this.acoes) this.acoes[n].setEffectiveWeight(this.acoes[n].peso);
    this.mixer.update(0); this.natural(dt, v, resto); this.pernas(dt, vx, vz, v, resto, nat); if (this.hino > 0) this.poseHino(this.hino); else if (this.alcance) this.poseHino(0);
    this.aplicarPose(dt);
  }
  // o que faz o movimento parecer vivo: passada que abre no pique, corpo que inclina na curva e na arrancada, cabeca que procura a bola, respiracao
  natural(dt, v, resto){
    const m = this.mov, O = this.ossos, pique = Math.max(0, Math.min(1, (v - 3)/3.6))*this.andar*resto; if (pique > 0.02){ const M = poseMedia(); for (const n of AMPLOS){ const k = 1 + pique*(n.includes('UpLeg') ? 0.12 : n.includes('Leg') ? 0.14 : n.includes('Fore') ? 0.35 : 0.8); O[n].quaternion.copy(alem(M[n], O[n].quaternion, k, Q2)); } }
    // no pique os cotovelos fecham e os bracos bombeiam
    if (pique > 0.02) for (const [n, s] of [['LeftForeArm', 1], ['RightForeArm', -1]]){ O[n].updateWorldMatrix(true, true); const ombro = V1.setFromMatrixPosition(O[n.replace('Fore', '')].matrixWorld).clone(), cot = V2.setFromMatrixPosition(O[n].matrixWorld).clone(), mao = V3.setFromMatrixPosition(O[n.replace('ForeArm', 'Hand')].matrixWorld).clone(), H = this.modelo.parent || this.modelo, sobe = new THREE.Vector3(-s*0.22, 0.55, 0.85).applyQuaternion(H.getWorldQuaternion(Q3)).normalize(), dir = mao.sub(cot).normalize().lerp(sobe, 0.42*pique).normalize(); this.mirar(n, n.replace('ForeArm', 'Hand'), dir.clone(), 1); }
    const s = 1 - Math.exp(-dt*7), solto = this.pose ? 0.25 : resto; this.incF += (Math.max(-0.2, Math.min(0.27, m.frente*0.021 + pique*0.09))*solto - this.incF)*s; this.incL += (Math.max(-0.3, Math.min(0.3, -m.lado*0.026))*solto - this.incL)*s;
    this.modelo.rotation.set(this.incF, 0, this.incL); this.modelo.position.y = 0; this.resp = (this.resp || Math.random()*6) + dt*(1.5 + v*0.35); const r = Math.sin(this.resp)*0.018; Q1.setFromAxisAngle(V1.set(1, 0, 0), r - this.incF*0.35); O.Spine1.quaternion.multiply(Q1); Q1.setFromAxisAngle(V1.set(0, 0, 1), -this.incL*0.45); O.Spine2.quaternion.multiply(Q1);
    // cabeca: mira a bola ate 70 graus para cada lado
    let ax = 0, ay = 0; if (this.semOlhar > 0) this.semOlhar -= dt; if (m.olhar && resto > 0.3){ const H = this.modelo.parent || this.modelo; H.updateWorldMatrix(true, false); V1.copy(m.olhar); H.worldToLocal(V1); const h = 1.72*this.modelo.scale.y; ay = Math.atan2(V1.x, V1.z); ax = -Math.atan2(V1.y - h, Math.max(0.6, Math.hypot(V1.x, V1.z))); if (Math.abs(ay) > 2.2) ay = ax = 0; ay = Math.max(-1.15, Math.min(1.15, ay)); ax = Math.max(-0.35, Math.min(0.6, ax)); if (this.semOlhar > 0){ ay = ay > 0 ? -1.1 : 1.1; ax = -0.1; } }
    Q1.setFromEuler(E1.set(ax*0.45*resto, ay*0.62*resto, 0, 'YXZ')); this.cabeca.slerp(Q1, 1 - Math.exp(-dt*9)); O.Neck.quaternion.multiply(Q2.identity().slerp(this.cabeca, 0.4)); O.Head.quaternion.multiply(Q2.identity().slerp(this.cabeca, 0.6));
    // suaviza trancos entre animacoes e nao deixa o pe entrar no chao
    if (!this.antes){ this.antes = {}; for (const n in O) this.antes[n] = O[n].quaternion.clone(); } else { const k = 1 - Math.exp(-dt*48); for (const n in O){ this.antes[n].slerp(O[n].quaternion, dt ? k : 1); O[n].quaternion.copy(this.antes[n]); } }
    this.modelo.updateMatrixWorld(true); const base = this.modelo.parent ? this.modelo.parent.getWorldPosition(V3).y : 0; let mn = 9; for (const n of ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot']) mn = Math.min(mn, V2.setFromMatrixPosition(O[n].matrixWorld).y - base - (n.includes('Toe') ? 0.035 : 0.08)); if (mn < 0) this.modelo.position.y -= mn;
  }
  // Pernas: a passada estica ate cobrir a velocidade real, o pe de apoio fica cravado no chao e o pe livre vai ate a bola.
  // toque: { L, bola: Vector3, dir: [x, z], pre, pos, abre, atras, alt }  pre/pos: segundos antes e depois do contato
  pernas(dt, vx, vz, v, resto, nat){
    const O = this.ossos, m = this.modelo, H = m.parent || m, k0 = m.scale.y/ESCALA, at = this.atual; if (!dt){ return; } this.pes3 ??= { Right: { off: new THREE.Vector3(), lock: new THREE.Vector3() }, Left: { off: new THREE.Vector3(), lock: new THREE.Vector3() } };
    const livre = at && SEM_CHAO.test(at.nome) ? 0 : 1, W = this.wChao = (this.wChao ?? 1) + (livre*(1 - this.wPose) - (this.wChao ?? 1))*Math.min(1, dt*16); if (W < 0.02){ for (const L in this.pes3){ this.pes3[L].preso = false; this.pes3[L].off.set(0, 0, 0); } this.toque = null; return; }
    // corpo mais baixo para marcar, proteger a bola, frear e cortar
    const pede = Math.max(this.agachaPede || 0, Math.min(0.085, Math.max(0, Math.abs(this.mov.lado) - 3)*0.008 + Math.max(0, -this.mov.frente - 3)*0.009)); this.agacha = (this.agacha || 0) + (pede - (this.agacha || 0))*Math.min(1, dt*8);
    H.updateWorldMatrix(true, true); const base = V1.setFromMatrixPosition(H.matrixWorld).clone(), qh = H.getWorldQuaternion(new THREE.Quaternion()), u = new THREE.Vector3(vx, 0, vz).applyQuaternion(qh); if (v > 0.2) u.divideScalar(v); else u.set(0, 0, 0);
    const passo = v > 0.2 ? 1 + (THREE.MathUtils.clamp(v/(nat*Math.min(RITMO_MAX, Math.max(0.5, v/nat))), 0.3, 1.5) - 1)*this.andar*resto : 1, T = this.toque, metas = []; let desce = 0;
    if (T){ T.t = (T.t ?? 0) + dt; if (T.t > T.pre + T.pos) this.toque = null; }
    for (const L of ['Right', 'Left']){
      const P3 = this.pes3[L], pe = O[L + 'Foot'], A = new THREE.Vector3().setFromMatrixPosition(pe.matrixWorld), dedo = V2.setFromMatrixPosition(O[L + 'ToeBase'].matrixWorld).y - base.y, chao = dedo < 0.085*k0 && A.y - base.y < 0.24*k0, q0 = pe.getWorldQuaternion(new THREE.Quaternion());
      A.addScaledVector(u, ((A.x - base.x)*u.x + (A.z - base.z)*u.z)*(passo - 1)); const adi = (A.x - base.x)*u.x + (A.z - base.z)*u.z, vPe = v + (adi - (P3.adi ?? adi))/dt, firme = v < 0.6 || vPe < v*0.5 + 0.3; P3.adi = adi; let toca = 0;      // pe que ainda balanca para a frente nao trava
      if (T && T.L === L) toca = T.t < T.pre ? sv(Math.max(0, 1 - (T.pre - T.t)/Math.min(T.pre, T.jan ?? 1))) : 1 - sv(Math.min(1, (T.t - T.pre)/T.pos));
      if (chao && toca < 0.05 && !P3.pula && (P3.preso || firme)){ if (!P3.preso){ P3.preso = true; P3.lock.copy(A).add(P3.off); } const ex = P3.lock.x - A.x, ez = P3.lock.z - A.z, e = Math.hypot(ex, ez), max = at ? 0.4 : v > 0.6 ? 0.2 + v*0.02 + Math.min(0.16, (Math.abs(this.mov.lado) + Math.max(0, -this.mov.frente))*0.013) : 0.17; if (e > max){ P3.preso = false; P3.pula = v > 0.6 && Math.abs(this.mov.lado) < 5; P3.off.set(ex, 0, ez); } else P3.off.set(ex, 0, ez); }
      else { P3.preso = false; if (!chao) P3.pula = false; } if (!P3.preso) P3.off.multiplyScalar(Math.exp(-dt*(v > 0.6 ? 16 : 11)));
      A.x += P3.off.x*W; A.z += P3.off.z*W; if (!P3.preso) A.y += Math.min(0.07, Math.hypot(P3.off.x, P3.off.z)*0.4)*W;
      if (toca > 0){ const c = T.t < T.pre ? T.bola : T.fim ||= T.bola.clone(), seg = T.t < T.pre ? 0 : (T.t - T.pre)*(T.leva ?? 1.6), at0 = T.atras ?? 0.25; V4.set(c.x + T.dir[0]*(seg - at0), base.y + (T.alt ?? 0.13)*k0 + Math.max(0, c.y - 0.2)*0.9 + seg*0.35, c.z + T.dir[1]*(seg - at0)); A.lerp(V4, toca*(T.forca ?? 1)); }
      metas.push({ L, A, q0, toca, preso: P3.preso });
    }
    // quadril desce o que for preciso para o pe de apoio alcancar o chao
    m.position.y -= this.agacha*W; m.updateMatrixWorld(true);
    for (const M of metas){ const S = V3.setFromMatrixPosition(O[M.L + 'UpLeg'].matrixWorld), l = 0.905*k0, d = Math.hypot(M.A.x - S.x, M.A.z - S.z); if (M.preso || M.toca > 0.5) desce = Math.min(desce, Math.sqrt(Math.max(0.2, l*l - Math.min(d, 0.62)**2)) + M.A.y - S.y); }
    this.desce = (this.desce || 0) + (Math.max(-0.13, desce) - (this.desce || 0))*Math.min(1, dt*18); m.position.y += this.desce*W; m.updateMatrixWorld(true);
    for (const M of metas){ const a = M.L + 'UpLeg', b = M.L + 'Leg', c = M.L + 'Foot', S = V3.setFromMatrixPosition(O[a].matrixWorld).clone(), K = V4.setFromMatrixPosition(O[b].matrixWorld).clone(), F = new THREE.Vector3().setFromMatrixPosition(O[c].matrixWorld), polo = K.sub(S.clone().add(F).multiplyScalar(0.5)); polo.addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(qh), 0.06); if (M.toca && T.abre) polo.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(qh), (M.L === 'Left' ? 0.16 : -0.16)*M.toca*T.abre);
      this.alcancar(a, b, c, M.A, polo, 1); const f = O[c]; if (M.toca && T.abre) M.q0.premultiply(Q1.setFromAxisAngle(Y, (M.L === 'Left' ? 1 : -1)*1.15*M.toca*T.abre)); f.parent.getWorldQuaternion(Q2).invert(); f.quaternion.copy(Q2.multiply(M.q0)); f.updateMatrixWorld(true); }
    // goleiro: as maos vao na bola
    const G = this.maos; if (G && G.w > 0.01){ const lado = new THREE.Vector3(1, 0, 0).applyQuaternion(qh); for (const L of ['Right', 'Left']) this.alcancar(L + 'Arm', L + 'ForeArm', L + 'Hand', G.alvo.clone().addScaledVector(lado, L === 'Left' ? 0.1 : -0.1), new THREE.Vector3(0, -0.6, 0).addScaledVector(lado, L === 'Left' ? 0.6 : -0.6), G.w*W); }
  }
  // ---------- poses comandadas (dribles e comemoracoes): pes e maos vao ate um ponto, o corpo gira, inclina e pula ----------
  mirar(osso, filho, para, w){ const b = this.ossos[osso], f = this.ossos[filho]; V1.setFromMatrixPosition(f.matrixWorld).sub(V2.setFromMatrixPosition(b.matrixWorld)).normalize(); Q1.setFromUnitVectors(V1, para); b.getWorldQuaternion(Q2); Q1.multiply(Q2); b.parent.getWorldQuaternion(Q2).invert(); b.quaternion.slerp(Q2.multiply(Q1), w); b.updateMatrixWorld(true); }
  alcancar(a, b, c, alvo, polo, w){                            // dois ossos ate o alvo (mundo)
    const O = this.ossos, S = V3.setFromMatrixPosition(O[a].matrixWorld).clone(), E = V4.setFromMatrixPosition(O[b].matrixWorld).clone(), H = new THREE.Vector3().setFromMatrixPosition(O[c].matrixWorld), l1 = S.distanceTo(E), l2 = E.distanceTo(H), d = alvo.clone().sub(S), l = Math.max(0.12, Math.min(d.length(), (l1 + l2)*0.998)); d.normalize(); const x = (l1*l1 - l2*l2 + l*l)/(2*l), y = Math.sqrt(Math.max(0, l1*l1 - x*x)), p = polo.clone().addScaledVector(d, -polo.dot(d)).normalize();
    this.mirar(a, b, d.clone().multiplyScalar(x).addScaledVector(p, y).normalize(), w); this.mirar(b, c, S.addScaledVector(d, l).sub(new THREE.Vector3().setFromMatrixPosition(O[b].matrixWorld)).normalize(), w);
  }
  aplicarPose(dt){
    const alvoW = this.pose ? 1 : 0; this.wPose += (alvoW - this.wPose)*(1 - Math.exp(-dt*(this.pose ? 26 : 14))); if (this.pose) this.ultima = this.pose; const p = this.ultima; if (!p || this.wPose < 0.01){ if (!this.pose) this.ultima = null; this.modelo.position.x = 0; return; }
    const w = this.wPose, m = this.modelo, O = this.ossos, H = m.parent || m, k = m.scale.y;
    m.rotation.set(m.rotation.x + (p.incF || 0)*w, (p.giro || 0)*w, m.rotation.z + (p.incL || 0)*w, 'YXZ'); if (p.volta){ const c = 0.95*k; m.rotation.x += p.volta*w; m.position.y += (c - Math.cos(p.volta)*c)*w; m.position.z = -Math.sin(p.volta)*c*w; } else m.position.z = 0; m.position.y += (p.alt || 0)*w; m.position.x = p.desl ? p.desl[0]*w : 0; if (p.desl) m.position.z = p.desl[1]*w; m.updateMatrixWorld(true);
    const guia = H.getWorldQuaternion(new THREE.Quaternion()), local = a => H.localToWorld(new THREE.Vector3(a[0], a[1], a[2])), eixo = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(guia); if (p.giro) guia.multiply(Q1.setFromAxisAngle(Y, p.giro*w));
    if (p.encolhe){ for (const [n, a] of [['LeftUpLeg', -1.5], ['RightUpLeg', -1.5], ['LeftLeg', 1.9], ['RightLeg', 1.9]]){ Q1.setFromAxisAngle(V1.set(1, 0, 0), a*p.encolhe*w); O[n].quaternion.multiply(Q1); } }
    if (p.costas) { Q1.setFromAxisAngle(V1.set(1, 0, 0), p.costas*w); O.Spine1.quaternion.multiply(Q1); } if (p.torce){ Q1.setFromAxisAngle(V1.set(0, 1, 0), p.torce*w); O.Spine1.quaternion.multiply(Q1); O.Spine2.quaternion.multiply(Q1); } if (p.incL){ Q1.setFromAxisAngle(V1.set(0, 0, 1), -p.incL*0.3*w); O.Spine1.quaternion.multiply(Q1); Q1.setFromAxisAngle(V1.set(1, 0, 0), p.incL*0); } if (p.cabeca){ Q1.setFromEuler(E1.set(p.cabeca[0]*w, p.cabeca[1]*w, 0, 'YXZ')); O.Head.quaternion.multiply(Q1); } m.updateMatrixWorld(true);
    for (const [L, pe] of [['Right', p.d], ['Left', p.e]]) if (pe){ const f = O[L + 'Foot'], q = f.getWorldQuaternion(new THREE.Quaternion()), pol = pe[3] ?? 0; this.alcancar(L + 'UpLeg', L + 'Leg', L + 'Foot', local(pe), eixo((L === 'Left' ? 0.18 : -0.18) + pol, 0.15, 1), w); f.parent.getWorldQuaternion(Q2).invert(); Q3.setFromAxisAngle(eixo(1, 0, 0), pe[4] ?? 0); f.quaternion.slerp(Q2.multiply(Q3.multiply(q)), w*0.85); f.updateMatrixWorld(true); }
    for (const [L, mao] of [['Right', p.md], ['Left', p.me]]) if (mao) this.alcancar(L + 'Arm', L + 'ForeArm', L + 'Hand', local(mao), eixo((L === 'Left' ? 0.7 : -0.7), -0.6, mao[3] ?? -0.35), w);
  }
  // hino: mao direita no peito e braco esquerdo esticado ao lado do corpo
  poseHino(w){
    if (w > 0){ this.basePadrao ??= this.parado; this.parado = 'parado'; this.tParado = 0.2; }
    const m = this.modelo, o = this.osso; m.updateWorldMatrix(true, true);
    const v = n => new THREE.Vector3().setFromMatrixPosition(o(n).matrixWorld), qm = m.getWorldQuaternion(new THREE.Quaternion()), eixo = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(qm);
    const forca = this.alcance && !w ? this.alcance.w : w; const mira = (osso, filho, para) => { const b = o(osso), d0 = v(filho).sub(v(osso)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d0, para.clone().normalize()).multiply(b.getWorldQuaternion(new THREE.Quaternion())); q.premultiply(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert()); b.quaternion.slerp(q, forca); b.updateWorldMatrix(false, true); };
    if (w > 0) mira('Neck', 'Head', eixo(0, 1, 0.12)); if (w > 0) { const h = o('Head'), q = qm.clone().premultiply(h.parent.getWorldQuaternion(new THREE.Quaternion()).invert()); h.quaternion.slerp(q, w*0.9); }
    const braco = (L, alvo, polo) => { const S = v(L + 'Arm'), E = v(L + 'ForeArm'), H = v(L + 'Hand'), a = S.distanceTo(E), b = E.distanceTo(H), d = alvo.clone().sub(S), l = Math.min(d.length(), (a + b)*0.995); d.normalize(); const x = (a*a - b*b + l*l)/(2*l), y = Math.sqrt(Math.max(0, a*a - x*x)), p = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(); mira(L + 'Arm', L + 'ForeArm', d.clone().multiplyScalar(x).addScaledVector(p, y)); mira(L + 'ForeArm', L + 'Hand', alvo.clone().sub(v(L + 'ForeArm'))); };
    if (!w){ const a = this.alcance; braco('Right', v('RightArm').add(eixo(...a.alvo)), eixo(...a.polo)); return; }
    braco('Right', v('Spine2').add(eixo(-0.045, -0.03, 0.2)), eixo(-0.7, -0.75, 0.1)); braco('Left', v('LeftArm').add(eixo(0.1, -0.62, 0.02)), eixo(0.3, 0, -1));
  }
  descartar(){ this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.modelo); this.modelo.userData.descartar?.(); }
}
