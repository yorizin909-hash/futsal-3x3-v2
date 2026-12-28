// Ginasio 1: arena moderna. Tudo e gerado no codigo, sem baixar modelos.
// criarArena() monta a cena e devolve { setTimes, placar, festa, atualizar }.
import * as THREE from 'three';
import { concreto as texConcreto, metalEscovado, plastico, tabuas, ruido, cinza } from './texturas.js';
import { fonte, LIGA, MARCAS, marca, liga, escudo, logoLPF, logoGrande, contraste } from './marcas.js';
import { materialTorcida, pessoas, bandeirinhas, bandeirao, sinalizadores, corViva } from './torcida.js';
import { dividir, fundir, congelar } from './otimizar.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

export function criarArena({ scene, renderer, quadra, leve }){
  const { W, L, GOAL_W } = quadra, HX = W/2, HZ = L/2;
  const arena = new THREE.Group(); arena.name = 'arena'; scene.add(arena);
  const uT = { value: 0 }, uFesta = { value: 0 };

  const M = (cor, extra) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.75, ...extra });
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const textura = (c, ex) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return Object.assign(t, ex); };
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); arena.add(m); return m; };
  const tMetal = metalEscovado(), tPlast = plastico(), tConc = texConcreto();


  // ---------- luz: refletores no teto, vindos do lado da camera para nao estourar o brilho do piso ----------
  scene.background = new THREE.Color(0x05070d); 
  const hemi = new THREE.HemisphereLight(0xe6eeff, 0x20293a, leve ? 0.95 : 0.3); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfffaf2, 2.5); key.position.set(9, 28, 12); key.castShadow = true;
  key.shadow.mapSize.setScalar(4096); Object.assign(key.shadow.camera, { left: -13, right: 13, top: 22, bottom: -22, near: 1, far: 60 });
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = leve ? 3 : 5; key.layers.enable(1); scene.add(key);
  const recorte = new THREE.DirectionalLight(0xdce8ff, leve ? 0.8 : 1.15); recorte.position.set(-13, 24, 5); recorte.layers.enable(1); scene.add(recorte);
  if (!leve){                                                // segunda fileira de refletores: sombras cruzadas, como em ginasio de verdade
    recorte.castShadow = true; recorte.shadow.mapSize.setScalar(4096); Object.assign(recorte.shadow.camera, { left: -13, right: 13, top: 22, bottom: -22, near: 1, far: 60 }); recorte.shadow.bias = -0.0003; recorte.shadow.normalBias = 0.02; recorte.shadow.radius = 7;
  }

  // ---------- piso: tabuas de madeira pintadas, com veios, juntas, riscos de tenis e marcas de uso ----------
  const MG = 1, MF = 1.5, MX = 51.2, MY = 76.8, TW = 1024 + MX*2, TH = 1944 + MY*2, PX = Math.min(4, Math.min(8192, renderer.capabilities.maxTextureSize)/TH), c = tela(TW*PX | 0, TH*PX | 0), g = c.getContext('2d'), acaso = (a, b) => a + Math.random()*(b - a), { normalMap: nTab, veio } = tabuas(); g.scale(PX, PX); g.translate(MX, MY);
  const linha = (a, b, f, e) => { g.fillStyle = f; g.fillRect(a, b, 6.1, e); };
  let repintarPiso = null, cR = null, gR = null; const pintarPiso = () => {
  // assoalho de bordo envernizado: cada tabua tem seu tom, com veios compridos, nos e juntas
  const TONS = ['#c99a62', '#d2a56d', '#bd8c54', '#d8ae78', '#c4935a', '#b98650', '#cfa068', '#dab482']; g.fillStyle = TONS[0]; g.fillRect(-MX, -MY, TW, TH);
  for (let i = -8; i < 168; i++) for (let y = -MY - acaso(0, 90); y < 1944 + MY;){ const e = acaso(70, 125), x = i*6.4; linha(x, y, TONS[Math.random()*8 | 0], e); g.save(); g.beginPath(); g.rect(x, y, 6.4, e); g.clip(); for (let k = 0; k < 9; k++){ g.strokeStyle = `rgba(${Math.random() < 0.7 ? '96,56,24' : '240,208,160'},${acaso(0.08, 0.26)})`; g.lineWidth = acaso(0.15, 0.6); const a = x + acaso(0, 6.4), b = acaso(-1.6, 1.6); g.beginPath(); g.moveTo(a, y); g.bezierCurveTo(a + b, y + e*0.3, a - b, y + e*0.7, a + b*0.5, y + e); g.stroke(); } if (Math.random() < 0.035){ const nx = x + acaso(2, 4.4), ny = y + acaso(10, e - 10); for (let k = 4; k > 0; k--){ g.fillStyle = `rgba(82,44,18,${0.16 + (4 - k)*0.1})`; g.beginPath(); g.ellipse(nx, ny, k*0.42, k*0.95, 0, 0, 7); g.fill(); } } g.restore(); g.fillStyle = 'rgba(52,28,10,.6)'; g.fillRect(x, y - 0.35, 6.4, 0.6); y += e; }
  g.fillStyle = 'rgba(236,240,245,.5)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(512, 972); g.rotate(-Math.PI/2); g.globalAlpha = 0.95; g.drawImage(logoGrande, -126, -134, 252, 252); g.restore(); for (const [y, m] of [[500, LIGA.piso[0]], [1444, LIGA.piso[1]]]){ g.save(); g.translate(512, y); g.rotate(-Math.PI/2); g.globalAlpha = 0.55; marca(g, MARCAS[m], 0, 0, 300, 62, { cor: '#4a2a12', ac: '#4a2a12' }); g.restore(); }
  g.strokeStyle = g.fillStyle = '#fbfaf5'; g.lineWidth = 5.5; g.strokeRect(24, 24, 976, 1896);
  g.beginPath(); g.moveTo(24, 972); g.lineTo(1000, 972); g.stroke(); g.beginPath(); g.arc(512, 972, 140, 0, 7); g.stroke();
  for (const [y, a] of [[24, 0], [1920, Math.PI]]){ g.beginPath(); g.arc(512, y, 300, a, a + Math.PI); g.stroke(); }
  for (const y of [312, 1632, 972]){ g.beginPath(); g.arc(512, y, 6, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(52,28,10,.42)'; for (let i = -8; i <= 168; i++) g.fillRect(i*6.4 - 0.2, -MY, 0.4, TH);
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.42; const pv = g.createPattern(veio, 'repeat'); pv.setTransform(new DOMMatrix().scale(0.1)); g.fillStyle = pv; g.fillRect(-MX, -MY, TW, TH); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (!cR){ cR = tela(TW*2 | 0, TH*2 | 0); gR = cR.getContext('2d'); gR.scale(2, 2); gR.translate(MX, MY); } gR.fillStyle = 'rgb(0,66,0)'; gR.fillRect(-MX, -MY, TW, TH);
  g.fillStyle = LIGA.foraPiso; g.beginPath(); g.rect(-MX, -MY, TW, TH); g.rect(24 - 2.7, 24 - 2.7, 981.4, 1901.4); g.fill('evenodd');      // fora das linhas a madeira e mais escura
  const manchas = (q, n, r0, r1, f) => { for (let i = 0; i < n; i++){ const x = acaso(0, 1024), y = acaso(0, 1944), r = acaso(r0, r1), gr = q.createRadialGradient(x, y, 0, x, y, r), [a, b] = f(); gr.addColorStop(0, a); gr.addColorStop(1, b); q.fillStyle = gr; q.fillRect(x - r, y - r, r*2, r*2); } };
  manchas(gR, 260, 20, 130, () => Math.random() < 0.6 ? [`rgba(0,150,0,${acaso(0.08, 0.4)})`, 'rgba(0,150,0,0)'] : [`rgba(0,40,0,${acaso(0.1, 0.4)})`, 'rgba(0,40,0,0)']);
  manchas(g, 90, 30, 150, () => [`rgba(70,38,14,${acaso(0.02, 0.09)})`, 'rgba(70,38,14,0)']);
  for (let i = 0; i < 900; i++){                             // riscos: borracha escura na cor, fosco na rugosidade; mais uso no meio e nas areas
    const x = 512 + (Math.random() + Math.random() - 1)*480, y = Math.random() < 0.5 ? acaso(30, 1914) : (Math.random() < 0.5 ? 180 : 1764) + acaso(-170, 170), a = acaso(0, 7), e = acaso(5, 34), dobra = acaso(-9, 9), f = q => { q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a)*e/2 - Math.sin(a)*dobra, y + Math.sin(a)*e/2 + Math.cos(a)*dobra, x + Math.cos(a)*e, y + Math.sin(a)*e); q.stroke(); };
    if (i % 2){ g.lineWidth = acaso(0.5, 1.9); g.strokeStyle = `rgba(30,20,14,${acaso(0.05, 0.24)})`; f(g); } gR.lineWidth = acaso(0.6, 3); gR.strokeStyle = `rgba(0,190,0,${acaso(0.15, 0.6)})`; f(gR);
  }
  const mAO = g.createLinearGradient(-MX, 0, 1024 + MX, 0); mAO.addColorStop(0, 'rgba(46,24,8,.45)'); mAO.addColorStop(0.03, 'rgba(46,24,8,0)'); mAO.addColorStop(0.97, 'rgba(46,24,8,0)'); mAO.addColorStop(1, 'rgba(46,24,8,.45)'); g.fillStyle = mAO; g.fillRect(-MX, -MY, TW, TH); }; pintarPiso();
  nTab.repeat.set(11, 20.5); nTab.anisotropy = 16; const tR = new THREE.CanvasTexture(cR); tR.anisotropy = 8;
  const piso = add(new THREE.PlaneGeometry(W + MG*2, L + MF*2), new THREE.MeshStandardMaterial({ map: textura(c, { anisotropy: 16 }), normalMap: nTab, normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: tR, roughness: 1, envMapIntensity: leve ? 1 : 0.55 })); piso.rotation.x = -Math.PI/2; piso.receiveShadow = true; repintarPiso = () => { pintarPiso(); piso.material.map.needsUpdate = tR.needsUpdate = true; };
  const met = (t, x, y) => { const k = t.clone(); k.repeat.set(x, y); k.needsUpdate = true; return k; };
  const fora = add(new THREE.PlaneGeometry(W + 16, L + 16), M(0x4a5568, { map: met(tConc.map, 9, 14), normalMap: met(tConc.normalMap, 9, 14), normalScale: new THREE.Vector2(0.35, 0.35), roughnessMap: met(tConc.roughnessMap, 9, 14), roughness: 0.8 }), 0, -0.01); fora.rotation.x = -Math.PI/2; fora.receiveShadow = true;

  // ---------- LED em volta da quadra e no anel da arquibancada ----------
  // uma volta do LED tem 16 paineis de 6 m: os 12 patrocinadores com a liga entre eles
  const MAXT = Math.min(16384, renderer.capabilities.maxTextureSize), M_LED = 96, LEDW = 16*904, cAds = tela(MAXT, Math.round(MAXT/LEDW*128)), gA = cAds.getContext('2d'); gA.scale(MAXT/LEDW, MAXT/LEDW);
  // cada liga distribui suas marcas em duas fitas (placas da quadra e anel da arquibancada); na LPF as duas sao iguais
  function pintarFita(q, fita){
    const N = MARCAS.length, muitas = N > 16, S = muitas ? 24 : 16, L = LEDW/S, marcaLiga = muitas ? (fita ? [5, 17] : [11]) : [3, 7, 11, 15]; let k = fita ? 23 : 0;
    for (let i = 0; i < S; i++){ const x = i*L; if (marcaLiga.includes(i)){ q.fillStyle = LIGA.escura; q.fillRect(x, 0, L, 128); q.fillStyle = LIGA.viva; q.fillRect(x, 0, 14, 128); q.fillStyle = LIGA.extra; q.fillRect(x + L - 14, 0, 14, 128); liga(q, x + (muitas ? 150 : 200), 64, 116); q.fillStyle = '#fff'; q.font = fonte(46); q.textBaseline = 'middle'; q.textAlign = 'left'; q.fillText(LIGA.nome.toUpperCase(), x + (muitas ? 292 : 390), 67, muitas ? 290 : 480); }
      else { const m = MARCAS[(muitas ? k : k*5) % N]; k++; q.fillStyle = m.fundo; q.fillRect(x, 0, L, 128); marca(q, m, x + L/2, 64, L - 90, 92); } }
  }
  pintarFita(gA, 0); const cAnel = tela(cAds.width, cAds.height), gN = cAnel.getContext('2d'); gN.scale(MAXT/LEDW, MAXT/LEDW); pintarFita(gN, 1);
  const cGol = tela(4096, Math.round(4096/3616*128)), gG = cGol.getContext('2d'); gG.scale(4096/3616, 4096/3616);
  const pontos = (q, w) => {                                  // matriz de pontos, emendas dos modulos e alguns LEDs apagados
    q.fillStyle = 'rgba(0,0,0,.26)'; for (let y = 0; y < 128; y += 2.6) q.fillRect(0, y, w, 0.8); for (let x = 0; x < w; x += 2.6) q.fillRect(x, 0, 0.8, 128);
    q.fillStyle = 'rgba(0,0,0,.4)'; for (let x = 0; x < w; x += 113) q.fillRect(x, 0, 1, 128); q.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < w; x += 113) if (Math.random() < 0.35) q.fillRect(x, 0, 113, 128);
    q.fillStyle = '#05070c'; for (let i = 0; i < w/90; i++) q.fillRect(Math.random()*w, Math.random()*128, 2.2, 2.2);
  };
  pontos(gA, LEDW); pontos(gN, LEDW);
  const tAds = textura(cAds, { wrapS: THREE.RepeatWrapping }), tAnel = textura(cAnel, { wrapS: THREE.RepeatWrapping }), tGol = textura(cGol, { wrapS: THREE.RepeatWrapping }); tGol.repeat.x = 4;
  const matLed = new THREE.MeshBasicMaterial({ map: tAds, side: THREE.DoubleSide, color: new THREE.Color().setScalar(1.45) }), matAnel = new THREE.MeshBasicMaterial({ map: tAnel, side: THREE.DoubleSide, color: new THREE.Color().setScalar(1.25) });
  const caixa = M(0x2a303a, { ...tMetal, metalness: 0.75, roughness: 0.9 }), H_LED = 0.95;
  const placa = (comp, x, z, giro) => {
    const geo = new THREE.PlaneGeometry(comp, H_LED - 0.1), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i)*comp/M_LED);
    const p = add(geo, matLed, x, H_LED/2 + 0.02, z); p.rotation.y = giro;
    const b = add(new THREE.BoxGeometry(comp, H_LED, 0.22), caixa, x - Math.sin(giro)*0.12, H_LED/2, z - Math.cos(giro)*0.12); b.rotation.y = giro;
  };
  const XP = HX + MG, LP = L + MF*2; placa(LP, -XP - 0.01, 0, Math.PI/2); const meio = 3.6, ponta = (LP - meio)/2; const antesPerto = arena.children.length; for (const s of [-1, 1]) placa(ponta, XP + 0.01, s*(meio + ponta)/2, -Math.PI/2);
  const antesPortao = arena.children.length; placa(meio, XP + 0.01, 0, -Math.PI/2); const portao = arena.children.slice(antesPortao), placasPerto = arena.children.slice(antesPerto);
  const aberto = v => portao.forEach(o => { o.position.z = v*3.7; o.position.x = XP + 0.01 + (o.geometry.type === 'BoxGeometry' ? 0.12 : 0) + (v > 0.001 ? 0.28 : 0); });
  const pes = []; for (let z = -HZ + 1; z < HZ; z += 2) for (const s of [-1, 1]) if (s < 0 || Math.abs(z) > 2) pes.push([s*(XP + 0.42), z, s]);
  for (const e of [-1, 1]) placa(W + MG*2, 0, e*(HZ + MF + 0.01), e < 0 ? 0 : Math.PI);

  // ---------- anel: caminho arredondado em volta da quadra ----------
  const CX = 8, CZ = 17, R0 = 5.6, canto = Math.PI/2;
  const compr = d => 4*(CX + CZ) + 2*Math.PI*(R0 + d);
  function noAnel(u, d){                                     // u: metros ao longo do caminho; d: distancia para fora
    const r = R0 + d, trechos = [[2*CZ, CX, -CZ, 0], [2*CX, CX, CZ, 1], [2*CZ, -CX, CZ, 2], [2*CX, -CX, -CZ, 3]];
    for (const [reta, x, z, k] of trechos){
      const a = k*canto, nx = Math.cos(a), nz = Math.sin(a);
      if (u < reta) return { x: x + nx*r - nz*u, z: z + nz*r + nx*u, nx, nz };
      u -= reta; const fx = x - nz*reta, fz = z + nx*reta;
      if (u < canto*r){ const b = a + u/r; return { x: fx + Math.cos(b)*r, z: fz + Math.sin(b)*r, nx: Math.cos(b), nz: Math.sin(b) }; }
      u -= canto*r;
    }
    return noAnel(0, d);
  }
  function varrer(perfil, mat, escalaU = 1, metros = false, furo = false){                 // estende um perfil [distancia, altura] pelo anel inteiro
    const N = 22, am = [], pos = [], uv = [], cor = []; let dist = 0;
    [[CX, -CZ, 0], [CX, CZ, 1], [-CX, CZ, 2], [-CX, -CZ, 3]].forEach(([x, z], k) => { for (let i = 0; i <= N; i++){ const a = (k - 1)*canto + i/N*canto; am.push([x, z, Math.cos(a), Math.sin(a)]); } if (!k) for (const z of [-2.2, 2.2]) am.push([CX, z, 1, 0]); });
    am.push(am[0]);
    for (let i = 0; i < am.length - 1; i++){
      const p = (s, [d, y]) => [s[0] + s[2]*(R0 + d), y, s[1] + s[3]*(R0 + d)], A = am[i], B = am[i + 1], q0 = p(A, perfil[0]), q1 = p(B, perfil[0]), passo = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]);
      let sv = 0; if (!(furo && i === N + 1)) for (let j = 0; j < perfil.length - 1; j++){
        const comp = Math.hypot(perfil[j + 1][0] - perfil[j][0], perfil[j + 1][1] - perfil[j][1]), v0 = metros ? sv/escalaU : 0, v1 = metros ? (sv + comp)/escalaU : 1; sv += comp;
        const k0 = perfil[j][2] ?? 1, k1 = perfil[j + 1][2] ?? 1; for (const k of [k0, k1, k0, k0, k1, k1]) cor.push(k, k, k);
        const a = p(A, perfil[j]), b = p(B, perfil[j]), e = p(A, perfil[j + 1]), f = p(B, perfil[j + 1]), u0 = dist/escalaU, u1 = (dist + passo)/escalaU;
        pos.push(...a, ...e, ...b, ...b, ...e, ...f); uv.push(u0, v0, u0, v1, u1, v0, u1, v0, u0, v1, u1, v1);
      }
      dist += passo;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (mat.vertexColors) geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); geo.computeVertexNormals();
    const m = add(geo, mat); m.receiveShadow = false; return m;
  }
  // dois andares: [inicio, altura, fileiras, profundidade, subida]
  const ANDARES = [{ d: 0.4, y: 1.15, n: 9, p: 0.9, s: 0.45 }, { d: 9.1, y: 7.7, n: 8, p: 0.88, s: 0.6 }];
  const degraus = a => { const r = []; for (let i = 0; i < a.n; i++) r.push([a.d + i*a.p, a.y + i*a.s, 1], [a.d + (i + 1)*a.p, a.y + i*a.s, 0.3]); return r; };
  const concreto = M(0x7d8593, { ...tConc, side: THREE.DoubleSide, roughness: 1, vertexColors: true }), escuro = M(0x2b303b, { ...tConc, side: THREE.DoubleSide, roughness: 1, vertexColors: true });
  varrer([[0, 0, 0.35], [0, 0.35, 0.9], [0, 1.15, 1], [0.4, 1.15, 0.8], ...degraus(ANDARES[0])], concreto, 2.4, true, true);
  varrer([[8.5, 4.7, 0.3], [8.5, 6.4, 0.5]], escuro, 2.4, true);
  varrer([[8.5, 6.4], [8.4, 6.4], [8.4, 7.9], [9.1, 7.9], ...degraus(ANDARES[1])], concreto, 2.4, true);
  varrer([[16.2, 11.8, 0.35], [16.2, 13.5, 1], [16.2, 21, 0.45]], escuro, 3.2, true);
  varrer([[8.38, 6.65], [8.38, 7.65]], matAnel, M_LED);      // LED do anel
  const fio = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbfe0ff).multiplyScalar(2.6), side: THREE.DoubleSide });
  varrer([[8.45, 5.95], [8.45, 6.0]], fio); varrer([[16.1, 14], [16.1, 14.06]], fio); varrer([[-0.03, 1.73], [-0.03, 1.79], [0.05, 1.79]], M(0xaab4c2, { ...tMetal, metalness: 0.85, side: THREE.DoubleSide }), 1.5, true, true);
  const digit = ruido(256, 5, 6, 88), vidro = new THREE.MeshStandardMaterial({ color: 0xc8dbe6, transparent: true, opacity: 0.16, metalness: 0.1, roughness: 1, roughnessMap: cinza(i => 0.06 + Math.max(0, digit[i] - 0.48)*1.6, 256), side: THREE.DoubleSide, depthWrite: false }); varrer([[0.03, 1.15], [0.03, 1.75]], vidro, 1.8, true, true); varrer([[8.42, 7.9], [8.42, 8.5]], vidro, 1.8, true);

  // ---------- tunel dos jogadores (lado direito) ----------
  const antesTunel = arena.children.length;
  const TUNEL = { z: 0, meia: 2.35 }, xT = CX + R0 - 0.1, brancoLuz = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xeaf4ff).multiplyScalar(2.4) });
  const parede = M(0x5a6373, { map: met(tConc.map, 3, 1.3), normalMap: met(tConc.normalMap, 3, 1.3) }), azulejo = M(0x1b2740, { ...tPlast, roughness: 0.7 });
  for (const s of [-1, 1]){
    add(new THREE.BoxGeometry(4.6, 3.95, 0.4), parede, xT + 2.3, 1.975, s*2.05); add(new THREE.BoxGeometry(4, 5.5, 0.4), parede, xT + 6.6, 2.75, s*2.05);
    add(new THREE.BoxGeometry(8.6, 1.5, 0.05), azulejo, xT + 4.4, 0.75, s*1.83); add(new THREE.BoxGeometry(8.4, 0.05, 0.05), brancoLuz, xT + 4.4, 1.56, s*1.82); add(new THREE.BoxGeometry(8.4, 0.05, 0.1), brancoLuz, xT + 4.4, 3.02, s*1.7);
  }
  add(new THREE.BoxGeometry(8.6, 0.25, 4.4), parede, xT + 4.3, 3.2, 0); add(new THREE.BoxGeometry(0.3, 0.75, 4.5), parede, xT + 0.15, 3.58, 0); add(new THREE.BoxGeometry(4, 0.2, 4.4), parede, xT + 6.6, 5.4, 0); add(new THREE.BoxGeometry(0.3, 2.3, 4.4), parede, xT + 4.7, 4.4, 0);
  add(new THREE.BoxGeometry(0.2, 3.1, 3.8), azulejo, xT + 8.6, 1.55, 0); for (const s of [-1, 1]) add(new THREE.PlaneGeometry(1.1, 2.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd9a0).multiplyScalar(1.6) }), xT + 8.48, 1.15, s*0.6).rotation.y = -Math.PI/2;
  const borracha = add(new THREE.PlaneGeometry(10.9, 3.4), M(0x0d1626, { normalMap: met(tPlast.normalMap, 20, 6), roughness: 0.75 }), xT + 3.05, 0.004, 0); borracha.rotation.x = -Math.PI/2; borracha.receiveShadow = true;
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.08, 3.05, 0.08), fio, xT - 0.04, 1.52, s*1.84); add(new THREE.BoxGeometry(0.08, 0.08, 3.76), fio, xT - 0.04, 3.06, 0);
  const luzTunel = new THREE.PointLight(0xdcebff, 20, 14, 1.6); luzTunel.position.set(xT + 4.5, 2.7, 0); scene.add(luzTunel);
  const cT = tela(512, 64), gT = cT.getContext('2d'); gT.fillStyle = '#fff'; gT.font = fonte(38); gT.textAlign = 'center'; gT.fillText('VESTIÁRIOS', 256, 46);
  add(new THREE.PlaneGeometry(3, 0.38), new THREE.MeshBasicMaterial({ map: textura(cT), transparent: true, color: new THREE.Color().setScalar(2) }), xT - 0.02, 3.58, 0).rotation.y = -Math.PI/2;

  const pecasTunel = arena.children.slice(antesTunel).filter(o => o !== borracha), tunel = v => { for (const o of pecasTunel) o.visible = v; for (const o of placasPerto) o.visible = v; };

  // ---------- bancos de reservas e mesa (lado esquerdo) ----------
  const bancoCor = [M(0xffffff, { ...tPlast, roughness: 1 }), M(0xffffff, { ...tPlast, roughness: 1 })], ferro = M(0x9aa5b5, { ...tMetal, metalness: 0.85, roughness: 0.8 }), xB = -HX - 2.2;
  [7, -7].forEach((z, k) => {
    for (let i = 0; i < 6; i++){ add(new THREE.BoxGeometry(0.5, 0.1, 0.55), bancoCor[k], xB, 0.48, z + (i - 2.5)*0.65); add(new THREE.BoxGeometry(0.1, 0.6, 0.55), bancoCor[k], xB - 0.27, 0.82, z + (i - 2.5)*0.65); }
    add(new THREE.BoxGeometry(0.4, 0.42, 4), ferro, xB, 0.22, z);
    const teto = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 4.4, 14, 1, true, Math.PI*1.02, Math.PI*0.62), new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, roughness: 0.1 })); teto.rotation.x = Math.PI/2; teto.position.set(xB + 0.35, 0.9, z); arena.add(teto);
  });
  add(new THREE.BoxGeometry(0.7, 0.8, 3.2), M(0x2a3f73, { ...tPlast, roughness: 1 }), xB, 0.4, 0); for (const z of [-0.8, 0, 0.8]) add(new THREE.BoxGeometry(0.06, 0.3, 0.45), new THREE.MeshBasicMaterial({ color: 0x6f8796 }), xB - 0.1, 0.98, z);

  // ---------- cadeiras e torcida (animada na placa de video) ----------
  const lugares = [];
  ANDARES.forEach((a, k) => { for (let r = 0; r < a.n; r++){
    const d = a.d + (r + 0.5)*a.p, y = a.y + r*a.s, total = compr(d), n = Math.floor(total/0.66);
    for (let i = 0; i < n; i++){
      const u = (i + 0.5)*total/n, p = noAnel(u, d);
      if ((Math.atan2(p.z, p.x) + 9) % 0.349 < 0.35/(R0 + d)*0.55) continue;                      // escadas
      if (k === 0 && p.x > 0 && Math.abs(p.z - TUNEL.z) < TUNEL.meia) continue;       // boca do tunel
      lugares.push({ ...p, y, k, perto: k === 0 && r < 7 });
    }
  } });
  const dummy = new THREE.Object3D(), cor = new THREE.Color();
  const cad = [];                                            // assento e encosto inclinado, com bordas arredondadas
  { const e = new THREE.CapsuleGeometry(0.19, 0.1, 1, 6); e.rotateZ(Math.PI/2); e.scale(0.86, 1.02, 0.2); e.rotateX(0.16); cad.push(e); const s = e.clone(); s.rotateX(Math.PI/2 - 0.22); s.translate(0, -0.2, 0.2); cad.push(s); }
  const cadeiras = new THREE.InstancedMesh(mergeGeometries(cad), new THREE.MeshStandardMaterial({ ...tPlast, roughness: 1 }), lugares.length);
  lugares.forEach((p, i) => { dummy.position.set(p.x + p.nx*0.32, p.y + 0.42, p.z + p.nz*0.32); dummy.rotation.set(0, Math.atan2(-p.nx, -p.nz), 0); dummy.updateMatrix(); cadeiras.setMatrixAt(i, dummy.matrix); cadeiras.setColorAt(i, cor.set(p.k ? 0x1b2f55 : 0x234a85).multiplyScalar(0.72 + Math.random()*0.4)); });
  cadeiras.userData.cadeira = true; dividir(cadeiras, arena, 7, 0.8);

  const ocupa = 0.93, fas = lugares.filter(() => Math.random() < ocupa), grupos = [fas.filter(f => f.perto), fas.filter(f => !f.perto)], plateias = [];
  fas.forEach((f, i) => { f.lado = f.z > 0 ? 0 : 1; f.sorte = Math.random(); });   // metade da casa, metade visitante
  const uLado = { value: -1 }, uViva = { value: 0 }, u = { uT, uFesta, uLado }; let pintar = null, viva = 0, bandeiroes = [], enfeites = [], fumo = null;
  const fogos = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffffff, 0, 22, 1.5); l.visible = false; l.layers.enable(1); scene.add(l); return l; });
  function povoar(malhas, texCorpo){
    const mat = materialTorcida(texCorpo, u); for (const f of fas) f.giro = Math.atan2(-f.x, -f.z*0.6);
    grupos.forEach((gr, q) => plateias.push(pessoas(arena, gr, malhas[q ? 'longe' : 'perto'], mat)));
    const fiscais = []; for (const s of [-1, 1]) for (const z of [-13, -4.5, 4.5, 13]) fiscais.push({ x: s*(CX + R0 - 0.75), y: 0, z, giro: s*Math.PI/2 }); pessoas(arena, fiscais, malhas.perto, materialTorcida(texCorpo, u, false, true), '#c8f000');
    enfeites.push(bandeirinhas(arena, fas.filter((_, i) => i % 19 === 4), u));
    // sinalizadores e bandeiroes: aparecem na entrada dos times
    const acha = (x, z, y) => fas.reduce((m, f) => { const d = Math.hypot(f.x - x, f.z - z, (f.y - y)*2); return d < m[0] ? [d, f] : m; }, [99])[1], chamas = [];
    for (const z of [3.2, 6, 9, 12.5, 15.5]) for (const s of [-1, 1]) for (const [x, y] of [[-15.5, 2.2], [-19, 4], [15.5, 2.2]]) if (x < 0 || Math.abs(z) > 5) chamas.push(acha(x, z*s, y)); for (const s of [-1, 1]) for (const x of [-7, -3.5, 3.5, 7]) chamas.push(acha(x, s*25.5, 2.6));
    fumo = sinalizadores(arena, chamas, u, uViva); enfeites.push(fumo);
    const inc = Math.atan2(0.45, 0.9); [[-1, 0, 9.6, 0], [-1, 0, -9.6, 1], [0, 1, 0, 0], [0, -1, 0, 1]].forEach(([nx, nz, z, lado]) => { const b = bandeirao(nx ? 11 : 12, 6.6, u), eixo = new THREE.Group(); eixo.position.set(nx*(CX + R0 + 0.6), 3.1, nz ? nz*(CZ + R0 + 0.6) : z); eixo.rotation.y = Math.atan2(-nx, -nz); b.m.position.set(0, 0, 0); b.m.rotation.x = -(Math.PI/2 - inc); b.eixo = eixo; b.lado = lado; b.inc = inc; eixo.add(b.m); arena.add(eixo); b.m.layers.enable(1); b.m.castShadow = false; bandeiroes.push(b); });
    if (times) pintar();
  }

  // flashes de celular na arquibancada
  const nF = 260, pf = [], ff = []; for (let i = 0; i < nF; i++){ const f = fas[(Math.random()*fas.length)|0]; pf.push(f.x - f.nx*0.3, f.y + 1.45, f.z - f.nz*0.3); ff.push(Math.random()*100); }
  const gF = new THREE.BufferGeometry(); gF.setAttribute('position', new THREE.Float32BufferAttribute(pf, 3)); gF.setAttribute('aF', new THREE.Float32BufferAttribute(ff, 1));
  const flashes = new THREE.Points(gF, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uFesta },
    vertexShader: 'attribute float aF; uniform float uT, uFesta; varying float vA; void main(){ float c = fract(uT*(0.11 + uFesta*0.5) + aF*0.37); vA = smoothstep(0.03, 0.0, c); vec4 p = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*p; gl_PointSize = vA*260.0/-p.z; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (vA < 0.01) discard; gl_FragColor = vec4(vec3(0.9, 0.96, 1.0), smoothstep(0.5, 0.0, d)*vA*2.0); }' })); flashes.frustumCulled = false; arena.add(flashes);

  // ---------- teto: trelicas, refletores e fachos ----------
  // lote: junta muitas pecas do mesmo material em uma malha so
  const lote = mat => { const L = [], o = new THREE.Object3D(); return { p(geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1){ o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(sx, sy, sz); o.updateMatrix(); L.push((geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(o.matrix)); }, barra(a, b, r, n = 6){ const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); o.scale.set(1, 1, 1); o.updateMatrix(); L.push(new THREE.CylinderGeometry(r, r, l, n, 1).toNonIndexed().applyMatrix4(o.matrix)); }, fim(sombra){ const m = add(mergeGeometries(L), mat); m.castShadow = !!sombra; m.receiveShadow = !!sombra; return m; } }; };
  const cx = new THREE.BoxGeometry(1, 1, 1), aco = M(0x7b8696, { ...tMetal, metalness: 0.8, roughness: 0.95 }), preto = M(0x15181e, { ...tPlast, roughness: 1 }), chapa = M(0x3c4656, { ...tMetal, metalness: 0.65, roughness: 1, side: THREE.DoubleSide });
  // cobertura em arco com telha ondulada
  const arcoY = x => 18.4 + 4.6*Math.cos(x/30*canto);
  { const n = 220, pos = [], uv = [], id = []; for (let i = 0; i <= n; i++){ const x = -30 + 60*i/n, y = arcoY(x) + 1.7 + (i % 2)*0.12; for (const z of [-42, 42]){ pos.push(x, y, z); uv.push(x/2, z/2); } if (i < n) id.push(i*2, i*2 + 1, i*2 + 2, i*2 + 1, i*2 + 3, i*2 + 2); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(id); q.computeVertexNormals(); add(q, chapa); }
  // trelicas espaciais em arco, tercas e contraventos
  const tr = lote(aco), nSeg = 22;
  for (let z = -34; z <= 34; z += 8.5) for (let i = 0; i < nSeg; i++){
    const x0 = -29 + 58*i/nSeg, x1 = -29 + 58*(i + 1)/nSeg, xm = (x0 + x1)/2, b0 = [x0, arcoY(x0) - 0.1, z], b1 = [x1, arcoY(x1) - 0.1, z], t = xx => arcoY(xx) + 1.35;
    tr.barra(b0, b1, 0.11, 8); for (const s of [-0.65, 0.65]){ if (i < nSeg - 1) tr.barra([xm, t(xm), z + s], [xm + 58/nSeg, t(xm + 58/nSeg), z + s], 0.08); tr.barra(b0, [xm, t(xm), z + s], 0.045, 5); tr.barra([xm, t(xm), z + s], b1, 0.045, 5); } tr.barra([xm, t(xm), z - 0.65], [xm, t(xm), z + 0.65], 0.045, 5);
  }
  for (let x = -26; x <= 26; x += 5.2) tr.barra([x, arcoY(x) + 1.5, -38], [x, arcoY(x) + 1.5, 38], 0.07);
  // passarelas tecnicas com guarda-corpo
  for (const s of [-1, 1]){ const x = s*11.4, y = 18.3; tr.p(cx, x, y, 0, 0, 0, 0, 1.1, 0.06, 66); for (const q of [-0.55, 0.55]){ tr.barra([x + q, y + 1, -33], [x + q, y + 1, 33], 0.025); tr.barra([x + q, y + 0.5, -33], [x + q, y + 0.5, 33], 0.02); for (let z = -33; z <= 33; z += 2.2) tr.barra([x + q, y, z], [x + q, y + 1, z], 0.022, 5); } for (let z = -34; z <= 34; z += 8.5) tr.barra([x, y, z], [x, arcoY(x), z], 0.03, 5); }
  tr.fim();
  // dutos de ar com aneis e bocais
  const du = lote(M(0xaab3bd, { ...tMetal, metalness: 0.75, roughness: 0.85 })), tubo = new THREE.CylinderGeometry(0.72, 0.72, 64, 28, 1, true), anel = new THREE.TorusGeometry(0.74, 0.035, 6, 28), boca = new THREE.CylinderGeometry(0.2, 0.34, 0.6, 14, 1, true);
  for (const s of [-1, 1]){ const x = s*17.5, y = 17.9; du.p(tubo, x, y, 0, canto); for (let z = -32; z <= 32; z += 1.6) du.p(anel, x, y, z); for (let z = -30; z <= 30; z += 5) du.p(boca, x - s*0.5, y - 0.75, z, 0, 0, -s*0.5); }
  du.fim();
  // caixas de som em curva, canhoes de luz e cabos em volta do telao
  const eq = lote(preto), cb = lote(M(0x0a0b0e));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]){ const x = sx*5.6, z = sz*6.4; let y = 16.2, a = 0.04; for (let i = 0; i < 9; i++){ eq.p(cx, x + sx*Math.sin(a)*0.25, y, z + sz*Math.sin(a)*0.35, sz*a, sx*sz*0.6, 0, 1.15, 0.32, 0.62); y -= 0.335; a += i*0.022; } cb.barra([x, 16.3, z], [x, arcoY(x), z], 0.02, 4); }
  const cabecas = []; for (const s of [-1, 1]) for (let z = -28; z <= 28; z += 3.5){ const x = s*11.4; eq.p(cx, x, 18.05, z, 0, 0, 0, 0.42, 0.18, 0.3); eq.p(new THREE.CylinderGeometry(0.17, 0.21, 0.55, 14), x - s*0.12, 17.65, z, 0, 0, -s*0.45); cabecas.push([x - s*0.24, 17.39, z, s]); }
  eq.fim(); for (let i = 0; i < 26; i++){ const x = acaso(-14, 14), z = acaso(-26, 26); cb.barra([x, arcoY(x), z], [x + acaso(-1.5, 1.5), 18.2, z + acaso(-1.5, 1.5)], 0.018, 4); } cb.fim();
  const olhoLuz = new THREE.InstancedMesh(new THREE.CircleGeometry(0.16, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbcd8ff).multiplyScalar(9), side: THREE.DoubleSide }), cabecas.length); cabecas.forEach(([x, y, z, s], i) => { dummy.position.set(x, y, z); dummy.rotation.set(canto, s*0.45, 0, 'ZXY'); dummy.scale.setScalar(1); dummy.updateMatrix(); olhoLuz.setMatrixAt(i, dummy.matrix); }); olhoLuz.frustumCulled = false; arena.add(olhoLuz);
  // no anel: ripas acusticas, camarotes, portas dos setores, corrimaos e escadas
  const ripa = lote(M(0x6b4a2d, { ...tPlast, color: 0x6f5036, roughness: 1 })), cam = lote(aco), por = lote(M(0xffffff)), poeAnel = (l, geo, u, d, y, sx, sy, sz) => { const p = noAnel(u, d); l.p(geo, p.x, y, p.z, 0, Math.atan2(-p.nx, -p.nz), 0, sx, sy, sz); return p; };
  for (let u = 0, T = compr(16.05); u < T; u += 0.42) poeAnel(ripa, cx, u, 16.05, 18.25, 0.2, 3.5, 0.14 + (Math.round(u/0.42) % 5 === 0 ? 0.16 : 0));
  ripa.fim(); for (let u = 0, T = compr(16), n = Math.round(T/3); u < T - 0.1; u += T/n) poeAnel(cam, cx, u, 15.95, 15.2, 0.12, 2.6, 0.3);
  const cV = tela(1024, 256), gV = cV.getContext('2d'); for (let i = 0; i < 4; i++){ const gr = gV.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#fff0cf'); gr.addColorStop(0.5, '#e2a864'); gr.addColorStop(1, '#4a2c16'); gV.fillStyle = gr; gV.fillRect(i*256, 0, 256, 256); gV.fillStyle = 'rgba(255,250,235,.9)'; for (let k = 0; k < 3; k++) gV.fillRect(i*256 + 40 + k*76, 18, 24, 7); gV.fillStyle = 'rgba(28,16,12,.92)'; for (let k = 0; k < 4; k++){ if (Math.random() < 0.25) continue; const x = i*256 + 30 + k*58 + acaso(-10, 10), h = acaso(100, 128); gV.beginPath(); gV.arc(x, 256 - h, 13, 0, 7); gV.fill(); gV.beginPath(); gV.ellipse(x, 256 - h + 70, 25, 58, 0, 0, 7); gV.fill(); gV.fillRect(x - 25, 256 - h + 70, 50, 90); } }
  varrer([[16.1, 14.15], [16.1, 16.4]], new THREE.MeshBasicMaterial({ map: textura(cV, { wrapS: THREE.RepeatWrapping }), color: new THREE.Color().setScalar(0.95), side: THREE.DoubleSide }), 12);
  varrer([[15.92, 14.12], [15.92, 16.42]], vidro, 1.8, true); varrer([[15.8, 13.95], [15.8, 14.15], [16.15, 14.15]], aco, 2, true); varrer([[15.8, 16.4], [15.8, 16.6], [16.15, 16.6]], aco, 2, true);
  const cS = tela(1024, 128), gS = cS.getContext('2d'); gS.textAlign = 'center'; gS.textBaseline = 'middle'; gS.font = fonte(74); 'ABCDEFGH'.split('').forEach((l, i) => { gS.fillStyle = '#0c2a55'; gS.fillRect(i*128, 0, 128, 128); gS.fillStyle = '#fff'; gS.fillText(l, i*128 + 64, 68); }); const tS = textura(cS), nPor = 16;
  for (let i = 0; i < nPor; i++){ const p = noAnel((i + 0.5)*compr(8.4)/nPor, 8.4), giro = Math.atan2(-p.nx, -p.nz), poe = (geo, mat, dx, y, dz) => { const m = add(geo, mat, p.x - p.nx*dz + p.nz*dx, y, p.z - p.nz*dz - p.nx*dx); m.rotation.y = giro; return m; };
    poe(new THREE.PlaneGeometry(1.7, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc987).multiplyScalar(1.15) }), 0, 5.5, 0.04); for (const s of [-1, 1]) poe(new THREE.BoxGeometry(0.14, 1.7, 0.3), aco, s*0.92, 5.5, 0.1); const q = new THREE.PlaneGeometry(0.62, 0.62), uv = q.attributes.uv; for (let k = 0; k < 4; k++) uv.setX(k, (i % 8 + uv.getX(k))/8); poe(q, new THREE.MeshBasicMaterial({ map: tS, color: new THREE.Color().setScalar(1.7) }), 1.5, 5.6, 0.05); }
  for (const [d, y] of [[8.42, 7.9], [0.03, 1.15]]) for (let u = 0, T = compr(d), n = Math.round(T/1.5); u < T - 0.1; u += T/n){ const p = noAnel(u, d); if (d < 1 && p.x > 0 && Math.abs(p.z) < 2.2) continue; cam.p(cx, p.x, y + 0.31, p.z, 0, Math.atan2(-p.nx, -p.nz), 0, 0.05, 0.64, 0.05); }
  varrer([[8.38, 8.5], [8.38, 8.55], [8.46, 8.55], [8.46, 8.5]], aco, 1.5, true);
  const luzDeg = [], degr = lote(M(0x9aa1ab, { ...tConc, roughness: 1 }));                 // meio-degrau, faixa luminosa e corrimao em cada escada
  for (let k = 0; k < 18; k++){ const ang = k*0.349 - 9 + 0.175*0 + Math.ceil(9/0.349)*0.349; ANDARES.forEach(a => { let ant = null; for (let q = 0; q < a.n; q++){ const d = a.d + (q + 0.5)*a.p, T = compr(d); let melhor = 0, dif = 9; for (let u = 0; u < T; u += 0.4){ const p = noAnel(u, d), e = Math.abs(Math.atan2(Math.sin(Math.atan2(p.z, p.x) - ang), Math.cos(Math.atan2(p.z, p.x) - ang))); if (e < dif){ dif = e; melhor = u; } }
    const p = noAnel(melhor, d), y = a.y + q*a.s, giro = Math.atan2(-p.nx, -p.nz); if (p.x > 0 && Math.abs(p.z) < 2.6 && a.d < 1) continue; degr.p(cx, p.x + p.nx*0.24, y + a.s*0.25, p.z + p.nz*0.24, 0, giro, 0, 0.95, a.s*0.5, 0.42); luzDeg.push([p.x + p.nx*0.02, y + a.s*0.42, p.z + p.nz*0.02, giro]); const t = [p.x, y + 0.95, p.z]; cam.barra([p.x, y, p.z], t, 0.022, 5); if (ant) cam.barra(ant, t, 0.026, 6); ant = t; } }); }
  degr.fim(); cam.fim(); const luzD = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd08a).multiplyScalar(3) }), luzDeg.length); luzDeg.forEach(([x, y, z, g], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, g, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); luzD.setMatrixAt(i, dummy.matrix); }); luzD.frustumCulled = false; arena.add(luzD);
  // beira da quadra: suportes das placas, cameras de TV, garrafas e cones
  const bq = lote(preto), agua = lote(new THREE.MeshPhysicalMaterial({ color: 0xbfe3f5, roughness: 0.12, transparent: true, opacity: 0.55 })), cone = lote(M(0xe8590c, { ...tPlast, roughness: 1 }));
  const bqP = lote(preto); for (const [x, z, s] of pes){ const bq_ = s > 0 ? bqP : bq; bq_.p(cx, x, 0.03, z, 0, 0, 0, 0.62, 0.05, 0.07); bq_.barra([x + s*0.26, 0.04, z], [x - s*0.26, 0.8, z], 0.022, 6); }
  for (const [x, z, g] of [[-11.6, 15.5, 1.2], [-11.6, -15.5, 1.9], [-4.6, -20.9, 0.25], [4.6, -20.9, -0.25], [11.5, -14, -1.9]]){ for (let i = 0; i < 3; i++) bq.barra([x, 1.25, z], [x + Math.sin(i*2.09 + g)*0.5, 0, z + Math.cos(i*2.09 + g)*0.5], 0.025, 6); bq.p(cx, x, 1.45, z, 0, g, 0, 0.26, 0.3, 0.62); bq.p(new THREE.CylinderGeometry(0.1, 0.075, 0.34, 18), x + Math.sin(g)*0.46, 1.47, z + Math.cos(g)*0.46, canto, g, 0); bq.p(cx, x - Math.sin(g)*0.2, 1.68, z - Math.cos(g)*0.2, 0, g, 0, 0.2, 0.13, 0.16); }
  for (const z of [3.9, -3.9]) for (let i = 0; i < 8; i++) agua.p(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), xB + 0.1 + (i % 4)*0.09, 0.12, z + (i/4 | 0)*0.09);
  for (const z of [11, 11.5, -11, -11.5]) cone.p(new THREE.ConeGeometry(0.13, 0.34, 16), -HX - 1.6, 0.17, z);
  bq.fim(true); placasPerto.push(bqP.fim(true)); agua.fim(); cone.fim(true);
  const luzes = []; for (const x of [-9, 9]) for (let z = -25; z <= 25; z += 5) luzes.push([x, z]);
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.16, 0.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff1dc).multiplyScalar(16) }), luzes.length);
  luzes.forEach(([x, z], i) => { dummy.scale.setScalar(1); dummy.position.set(x, 17.5, z); dummy.rotation.set(0, 0, x > 0 ? -0.35 : 0.35); dummy.updateMatrix(); lamp.setMatrixAt(i, dummy.matrix); });
  lamp.frustumCulled = false; arena.add(lamp);

  // ---------- telao central, teloes de fundo e estandartes ----------
  const cP = tela(768, 384), gP = cP.getContext('2d'), tP = textura(cP), matP = new THREE.MeshBasicMaterial({ map: tP, color: new THREE.Color().setScalar(1.35) });
  let times = null;
  function placar(nA, nB, a, b, relogio){
    gP.fillStyle = '#060a14'; gP.fillRect(0, 0, 768, 384); gP.textAlign = 'center'; gP.textBaseline = 'middle';
    [[nA, 0, times?.[0]], [nB, 1, times?.[1]]].forEach(([n, k, t]) => { const x = k*452 + 158; gP.fillStyle = t ? t.c1 : '#1d4ed8'; gP.fillRect(k*468, 0, 300, 16); if (t) gP.drawImage(escudo(t), x - 78, 26, 156, 156); gP.fillStyle = '#fff'; gP.font = fonte(44); gP.fillText(n, x, 206, 220); gP.font = fonte(128); gP.fillText(k ? b : a, x, 296, 230); });
    gP.drawImage(logoLPF, 314, 40, 140, 140); gP.fillStyle = LIGA.viva; gP.font = fonte(58); gP.fillText(relogio, 384, 262, 190); gP.fillStyle = '#9fb2cc'; gP.font = fonte(24); gP.fillText(LIGA.sigla, 384, 204);
    gP.fillStyle = LIGA.id === 'lpf' ? '#38bdf8' : LIGA.extra; gP.fillRect(20, 356, 728, 8); tP.needsUpdate = true;
  }
  const cubo = new THREE.Group(); cubo.position.set(0, 13.2, 0); arena.add(cubo);
  cubo.add(new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.7, 6.6), caixa));
  for (let i = 0; i < 4; i++){ const t = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 3.15), matP); t.position.set(Math.sin(i*canto)*3.32, 0, Math.cos(i*canto)*3.32); t.rotation.y = i*canto; cubo.add(t); }
  for (const y of [-1.95, 1.95]){ const t = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.1, 6.8), fio); t.position.y = y; cubo.add(t); }
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 6.6), caixa); fundo.position.y = -2; cubo.add(fundo);
  for (const x of [-2.5, 2.5]) for (const z of [-2.5, 2.5]){ const t = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4), ferro); t.position.set(x, 3.4, z); cubo.add(t); }
  const zF = CZ + R0 + 16.1; for (const s of [-1, 1]){ const t = add(new THREE.PlaneGeometry(9.6, 4.8), matP, 0, 16.2, s*(zF - 0.75)); if (s > 0) t.rotation.y = Math.PI; const b = add(new THREE.BoxGeometry(10, 5.2, 0.2), caixa, 0, 16.2, s*(zF - 0.62)); b.castShadow = false; }
  const estand = [0, 1].map(() => { const k = tela(256, 640); return { k, t: textura(k) }; });
  for (const s of [-1, 1]) for (const x of [-11, -7.4, 7.4, 11]){ const e = estand[x*s < 0 ? 0 : 1], b = add(new THREE.PlaneGeometry(2.3, 5), new THREE.MeshBasicMaterial({ map: e.t, color: 0xb8b8b8 }), x, 16, s*(zF - (Math.abs(x) > 8 ? 1.35 : 0.8))); if (s > 0) b.rotation.y = Math.PI; }

  // ---------- confete do gol ----------
  const nC = 1400, pc = [], dc = [], cc = new Float32Array(nC*3); for (let i = 0; i < nC; i++){ pc.push((Math.random() - 0.5)*W*1.1, 0, (Math.random() - 0.5)*L); dc.push(Math.random(), Math.random()); }
  const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.Float32BufferAttribute(pc, 3)); gC.setAttribute('aC', new THREE.Float32BufferAttribute(dc, 2)); gC.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const uQ = { value: 9 }, confete = new THREE.Points(gC, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, uniforms: { uQ },
    vertexShader: 'attribute vec2 aC; uniform float uQ; varying vec3 vC; varying float vG; void main(){ vC = color; float t = max(0.0, uQ - aC.x*0.7); vec3 q = position; q.y = 11.0 - t*(3.6 + aC.y*2.0); q.x += sin(t*4.0 + aC.y*30.0)*0.5; vG = abs(sin(t*9.0 + aC.x*20.0)); vec4 p = modelViewMatrix*vec4(q, 1.0); gl_Position = projectionMatrix*p; gl_PointSize = (q.y < 0.05 || t <= 0.0) ? 0.0 : min(15.0, 75.0/-p.z); }',
    fragmentShader: 'varying vec3 vC; varying float vG; void main(){ if (abs(gl_PointCoord.y - 0.5) > 0.12 + vG*0.38) discard; gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n}' })); confete.visible = false; confete.frustumCulled = false; arena.add(confete);

  // ---------- controle ----------
  function setTimes(a, b){
    times = [a, b];
    pintar = () => { for (const p of plateias) p.pintar(times); for (const e of enfeites) e.pintar(times); for (const b of bandeiroes) b.pintar(times[b.lado]); }; pintar();
    times.forEach((t, k) => {
      bancoCor[k].color.set(t.c1); const q = estand[k].k.getContext('2d'); q.fillStyle = t.c1; q.fillRect(0, 0, 256, 640); q.fillStyle = t.c2; q.fillRect(0, 0, 256, 60); q.fillRect(0, 580, 256, 60); q.beginPath(); q.moveTo(0, 380); q.lineTo(256, 250); q.lineTo(256, 330); q.lineTo(0, 460); q.fill();
      q.fillStyle = t.c1; q.fillRect(0, 70, 256, 330); q.drawImage(escudo(t), 13, 84, 230, 230); q.fillStyle = contraste(t.c2); q.font = fonte(48); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t.short, 128, 612, 230); q.drawImage(logoLPF, 63, 440, 130, 130); estand[k].t.needsUpdate = true;
    });
  }
  const pintarLiga = [() => { pintarFita(gA, 0); pontos(gA, LEDW); pintarFita(gN, 1); pontos(gN, LEDW); tAds.needsUpdate = tAnel.needsUpdate = true; }, () => repintarPiso()];      // em partes, para a tela de carregamento respirar
  const viva2 = v => v*v; let tFesta = 0;
  const posFogo = (lista, lados) => fogos.forEach((l, i) => { l.position.set(...lista[i]); if (times) l.color.set(corViva(times[lados[i]])).lerp(new THREE.Color(0xffc080), 0.25); });
  function vibrar(v){ viva = v; if (v) posFogo([[-14.5, 5, 7], [-14.5, 5, -7], [5, 5, 23], [5, 5, -23]], [0, 1, 0, 1]); }
  function fogoFora(pts, v){ posFogo(pts, [0, 1, 0, 1]); fogos.forEach(l => { l.intensity = v; l.visible = v > 0.01; }); }
  const base0 = [key.position.clone(), recorte.position.clone()]; scene.add(key.target, recorte.target);
  function moverLuz(z){ [key, recorte].forEach((l, i) => { l.position.copy(base0[i]); l.position.z += z; l.target.position.set(0, 0, z); l.intensity = z ? (i ? 0.25 : 0.5) : (i ? 1.15 : 2.1); }); }
  function festa(ladoFeliz, seg = 2.4){                      // gol ou fim de jogo: LED, confete e a torcida do time comemorando
    const t = times[ladoFeliz]; uLado.value = ladoFeliz; tFesta = seg; uQ.value = 0; confete.visible = true;
    for (let i = 0; i < 4; i++){ const f = i % 2 ? t.c2 : t.c1, x = i*904; gG.fillStyle = f; gG.fillRect(x, 0, 904, 128); gG.fillStyle = contraste(f); gG.font = fonte(104); gG.textAlign = 'center'; gG.textBaseline = 'middle'; if (i % 2){ gG.drawImage(escudo(t), x + 40, 4, 120, 120); gG.font = fonte(62); gG.fillText(t.name.toUpperCase(), x + 520, 68, 680); } else gG.fillText('GOOOOL!', x + 452, 70); } pontos(gG, 3616); tGol.needsUpdate = true;
    for (let i = 0; i < nC; i++){ cor.set([t.c1, t.c2, '#fde047'][i % 3]); cor.toArray(cc, i*3); } gC.attributes.color.needsUpdate = true;
  }
  function atualizar(dt){
    uT.value += dt; tFesta = Math.max(0, tFesta - dt); const f = tFesta > 0;
    uViva.value += (viva - uViva.value)*Math.min(1, dt*1.4); const v = uViva.value; if (viva > 0 && !f) uLado.value = -1; fumo?.ver(v > 0.02);
    for (const b of bandeiroes){ b.eixo.visible = v > 0.02; b.m.scale.y = 0.05 + v*0.95; b.m.position.set(0, Math.sin(b.inc)*3.3*v, -Math.cos(b.inc)*3.3*v); }
    fogos.forEach((l, i) => { l.intensity = viva2(v)*(26 + 10*Math.sin(uT.value*(13 + i*3)) + 7*Math.sin(uT.value*29 + i)); l.visible = l.intensity > 0.01; });      // luz apagada nao entra na conta de cada pixel
    uFesta.value += ((f ? 1 : viva*0.62) - uFesta.value)*Math.min(1, dt*(f ? 8 : 2)); matLed.map = f ? tGol : tAds; matAnel.map = f ? tGol : tAnel;
    tAnel.offset.x = tAds.offset.x = (tAds.offset.x + dt*0.0065) % 1; tGol.offset.x = (tGol.offset.x + dt*0.3) % 1;
    if (confete.visible && (uQ.value += dt) > 5) confete.visible = false;
  }
  placar('CASA', 'VISIT.', 0, 0, '3:00');
  arena.traverse(o => { if (o.isMesh && o !== piso && o !== fora && !o.userData.cadeira) o.layers.enable(1); });      // aparece no reflexo do piso
  // pecas paradas viram poucas malhas; o portao se move e o tunel e as placas proximas somem conforme a camera
  { const troca = (l, nova) => l.splice(0, l.length, ...nova); for (const o of portao) o.userData.solto = true; piso.userData.solto = true;
    troca(pecasTunel, fundir(pecasTunel, arena)); troca(placasPerto, fundir(placasPerto, arena)); const donos = new Set([...pecasTunel, ...placasPerto]); fundir(arena.children.filter(o => !donos.has(o)), arena); congelar(arena, portao); }
  const ativar = () => { moverLuz(0); key.color.set(0xfffaf2); recorte.color.set(0xdce8ff); hemi.color.set(0xe6eeff); hemi.groundColor.set(0x20293a); hemi.intensity = 0.3; luzTunel.position.set(xT + 4.5, 2.7, 0); luzTunel.color.set(0xdcebff); luzTunel.intensity = 20; luzTunel.distance = 14; };
  return { ativar, base: { key, recorte, hemi, luzTunel, fogos }, piso, fogos, pintarLiga, luzes: [key, recorte], grupo: arena, vibrar, fogoFora, moverLuz, tunel, povoar, aberto, get energia(){ return uFesta.value; }, setTimes, placar, festa, atualizar, fas: fas.length };
}
