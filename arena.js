// Ginasio 1: arena moderna. Tudo e gerado no codigo, sem baixar modelos.
// criarArena() monta a cena e devolve { setTimes, placar, festa, atualizar }.
import * as THREE from 'three';
import { concreto as texConcreto, metalEscovado, plastico, tabuas, ruido, cinza } from './texturas.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

export function criarArena({ scene, renderer, quadra, leve }){
  const { W, L, GOAL_W } = quadra, HX = W/2, HZ = L/2;
  const arena = new THREE.Group(); arena.name = 'arena'; scene.add(arena);
  const uT = { value: 0 }, uFesta = { value: 0 };
  const FONTE = '"Arial Black", system-ui, sans-serif';
  const M = (cor, extra) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.75, ...extra });
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const textura = (c, ex) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return Object.assign(t, ex); };
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); arena.add(m); return m; };
  const tMetal = metalEscovado(), tPlast = plastico(), tConc = texConcreto();
  const contraste = cor => { const c = new THREE.Color(cor).convertLinearToSRGB(); return c.r*0.3 + c.g*0.59 + c.b*0.11 > 0.6 ? '#0b1220' : '#ffffff'; };

  // ---------- luz: refletores no teto, vindos do lado da camera para nao estourar o brilho do piso ----------
  scene.background = new THREE.Color(0x05070d); scene.fog = new THREE.Fog(0x05070d, 60, 150);
  scene.add(new THREE.HemisphereLight(0xe6eeff, 0x20293a, leve ? 0.95 : 0.3));
  const key = new THREE.DirectionalLight(0xfff3e0, 2.1); key.position.set(9, 28, 12); key.castShadow = true;
  key.shadow.mapSize.setScalar(leve ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -13, right: 13, top: 22, bottom: -22, near: 1, far: 60 });
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = leve ? 3 : 5; key.layers.enable(1); scene.add(key);
  const recorte = new THREE.DirectionalLight(0xdce8ff, leve ? 0.8 : 1.15); recorte.position.set(-13, 24, 5); recorte.layers.enable(1); scene.add(recorte);
  if (!leve){                                                // segunda fileira de refletores: sombras cruzadas, como em ginasio de verdade
    recorte.castShadow = true; recorte.shadow.mapSize.setScalar(2048); Object.assign(recorte.shadow.camera, { left: -13, right: 13, top: 22, bottom: -22, near: 1, far: 60 }); recorte.shadow.bias = -0.0003; recorte.shadow.normalBias = 0.02; recorte.shadow.radius = 7;
  }

  // ---------- piso: tabuas de madeira pintadas, com veios, juntas, riscos de tenis e marcas de uso ----------
  const PX = leve ? 1 : 2, c = tela(1024*PX, 1944*PX), g = c.getContext('2d'), acaso = (a, b) => a + Math.random()*(b - a), { normalMap: nTab, veio } = tabuas(); g.scale(PX, PX);
  const AZUL = '#2566a8', AREA = '#12325f', linha = (a, b, f, e) => { g.fillStyle = f; g.fillRect(a, b, 6.1, e); };
  g.fillStyle = AZUL; g.fillRect(0, 0, 1024, 1944);
  g.fillStyle = AREA; for (const [y, a] of [[24, 0], [1920, Math.PI]]){ g.beginPath(); g.arc(512, y, 300, a, a + Math.PI); g.fill(); }
  g.beginPath(); g.arc(512, 972, 140, 0, 7); g.fill();
  g.fillStyle = 'rgba(236,240,245,.5)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 78px ' + FONTE; g.fillText('3X3', 512, 1022); g.font = '900 40px ' + FONTE; g.fillText('FUTSAL', 512, 922);
  g.strokeStyle = g.fillStyle = '#e9ebe8'; g.lineWidth = 5; g.strokeRect(24, 24, 976, 1896);
  g.beginPath(); g.moveTo(24, 972); g.lineTo(1000, 972); g.stroke(); g.beginPath(); g.arc(512, 972, 140, 0, 7); g.stroke();
  for (const [y, a] of [[24, 0], [1920, Math.PI]]){ g.beginPath(); g.arc(512, y, 300, a, a + Math.PI); g.stroke(); }
  for (const y of [312, 1632, 972]){ g.beginPath(); g.arc(512, y, 6, 0, 7); g.fill(); }
  for (let i = 0; i < 160; i++) for (let y = -acaso(0, 90); y < 1944;){ const e = acaso(70, 125); linha(i*6.4 + 0.15, y, Math.random() < 0.5 ? `rgba(255,255,255,${acaso(0, 0.05)})` : `rgba(4,10,24,${acaso(0, 0.13)})`, e - 0.4); g.fillStyle = 'rgba(3,8,18,.35)'; g.fillRect(i*6.4, y - 0.4, 6.4, 0.6); y += e; }
  g.fillStyle = 'rgba(3,8,18,.28)'; for (let i = 0; i <= 160; i++) g.fillRect(i*6.4 - 0.25, 0, 0.5, 1944);
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.4; const pv = g.createPattern(veio, 'repeat'); pv.setTransform(new DOMMatrix().scale(0.1)); g.fillStyle = pv; g.fillRect(0, 0, 1024, 1944); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const cR = tela(1024, 1944), gR = cR.getContext('2d'); gR.fillStyle = 'rgb(0,74,0)'; gR.fillRect(0, 0, 1024, 1944);
  const manchas = (q, n, r0, r1, f) => { for (let i = 0; i < n; i++){ const x = acaso(0, 1024), y = acaso(0, 1944), r = acaso(r0, r1), gr = q.createRadialGradient(x, y, 0, x, y, r), [a, b] = f(); gr.addColorStop(0, a); gr.addColorStop(1, b); q.fillStyle = gr; q.fillRect(x - r, y - r, r*2, r*2); } };
  manchas(gR, 260, 20, 130, () => Math.random() < 0.6 ? [`rgba(0,150,0,${acaso(0.08, 0.4)})`, 'rgba(0,150,0,0)'] : [`rgba(0,40,0,${acaso(0.1, 0.4)})`, 'rgba(0,40,0,0)']);
  manchas(g, 90, 30, 150, () => [`rgba(5,12,26,${acaso(0.02, 0.1)})`, 'rgba(5,12,26,0)']);
  for (let i = 0; i < 900; i++){                             // riscos: borracha escura na cor, fosco na rugosidade; mais uso no meio e nas areas
    const x = 512 + (Math.random() + Math.random() - 1)*480, y = Math.random() < 0.5 ? acaso(30, 1914) : (Math.random() < 0.5 ? 180 : 1764) + acaso(-170, 170), a = acaso(0, 7), e = acaso(5, 34), dobra = acaso(-9, 9), f = q => { q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a)*e/2 - Math.sin(a)*dobra, y + Math.sin(a)*e/2 + Math.cos(a)*dobra, x + Math.cos(a)*e, y + Math.sin(a)*e); q.stroke(); };
    if (i % 2){ g.lineWidth = acaso(0.5, 1.9); g.strokeStyle = `rgba(10,12,18,${acaso(0.06, 0.3)})`; f(g); } gR.lineWidth = acaso(0.6, 3); gR.strokeStyle = `rgba(0,190,0,${acaso(0.15, 0.6)})`; f(gR);
  }
  const mAO = g.createLinearGradient(0, 0, 1024, 0); mAO.addColorStop(0, 'rgba(0,4,12,.5)'); mAO.addColorStop(0.03, 'rgba(0,4,12,0)'); mAO.addColorStop(0.97, 'rgba(0,4,12,0)'); mAO.addColorStop(1, 'rgba(0,4,12,.5)'); g.fillStyle = mAO; g.fillRect(0, 0, 1024, 1944);
  nTab.repeat.set(10, 19); nTab.anisotropy = 16; const tR = new THREE.CanvasTexture(cR); tR.anisotropy = 8;
  const piso = add(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ map: textura(c, { anisotropy: 16 }), normalMap: nTab, normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: tR, roughness: 1, envMapIntensity: leve ? 1 : 0.55 })); piso.rotation.x = -Math.PI/2; piso.receiveShadow = true;
  const met = (t, x, y) => { const k = t.clone(); k.repeat.set(x, y); k.needsUpdate = true; return k; };
  const fora = add(new THREE.PlaneGeometry(W + 16, L + 16), M(0x4a5568, { map: met(tConc.map, 9, 14), normalMap: met(tConc.normalMap, 9, 14), normalScale: new THREE.Vector2(0.35, 0.35), roughnessMap: met(tConc.roughnessMap, 9, 14), roughness: 0.8 }), 0, -0.01); fora.rotation.x = -Math.PI/2; fora.receiveShadow = true;

  // ---------- LED em volta da quadra e no anel da arquibancada ----------
  const LEDW = 2048, M_LED = 24, anuncios = [['SUPER FUTSAL', '#d61f3c', '#fff'], ['LIGA DOS AMIGOS', '#04b5a0', '#04201d'], ['GUGA CUP', '#6d28f5', '#fff'], ['FUTSAL 3X3', '#ffd21f', '#1a1400']];
  const Q = leve ? 1 : 2, cAds = tela(LEDW*Q, 96*Q), gA = cAds.getContext('2d'); gA.scale(Q, Q); gA.textAlign = 'center'; gA.textBaseline = 'middle'; gA.font = '900 56px ' + FONTE;
  anuncios.forEach(([t, f, k], i) => { gA.fillStyle = f; gA.fillRect(i*512, 0, 512, 96); gA.fillStyle = k; gA.fillText(t, i*512 + 256, 52, 470); });
  const cGol = tela(LEDW*Q, 96*Q), gG = cGol.getContext('2d'); gG.scale(Q, Q);
  const pontos = q => {                                     // matriz de pontos, emendas dos modulos e alguns LEDs apagados
    q.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 0; y < 96; y += 2) q.fillRect(0, y, LEDW, 0.7); for (let x = 0; x < LEDW; x += 2) q.fillRect(x, 0, 0.7, 96);
    q.fillStyle = 'rgba(0,0,0,.5)'; for (let x = 0; x < LEDW; x += 64) q.fillRect(x, 0, 0.8, 96); q.fillStyle = 'rgba(0,0,0,.09)'; for (let x = 0; x < LEDW; x += 64) if (Math.random() < 0.35) q.fillRect(x, 0, 64, 96);
    q.fillStyle = '#05070c'; for (let i = 0; i < 40; i++) q.fillRect((Math.random()*1024 | 0)*2, (Math.random()*48 | 0)*2, 2, 2);
  };
  pontos(gA);
  const tAds = textura(cAds, { wrapS: THREE.RepeatWrapping }), tGol = textura(cGol, { wrapS: THREE.RepeatWrapping });
  const matLed = new THREE.MeshBasicMaterial({ map: tAds, side: THREE.DoubleSide }), matAnel = new THREE.MeshBasicMaterial({ map: tAds, side: THREE.DoubleSide, color: 0xbfbfbf });
  const caixa = M(0x2a303a, { ...tMetal, metalness: 0.75, roughness: 0.9 }), H_LED = 0.95;
  const placa = (comp, x, z, giro) => {
    const geo = new THREE.PlaneGeometry(comp, H_LED - 0.1), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i)*comp/M_LED);
    const p = add(geo, matLed, x, H_LED/2 + 0.02, z); p.rotation.y = giro;
    const b = add(new THREE.BoxGeometry(comp, H_LED, 0.22), caixa, x - Math.sin(giro)*0.12, H_LED/2, z - Math.cos(giro)*0.12); b.rotation.y = giro;
  };
  placa(L, -HX - 0.01, 0, Math.PI/2); placa(L, HX + 0.01, 0, -Math.PI/2);
  const lado = (W - GOAL_W - 0.6)/2; for (const s of [-1, 1]) for (const e of [-1, 1]) placa(lado, s*(GOAL_W/2 + 0.3 + lado/2), e*(HZ + 0.01), e < 0 ? 0 : Math.PI);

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
  function varrer(perfil, mat, escalaU = 1, metros = false){                 // estende um perfil [distancia, altura] pelo anel inteiro
    const N = leve ? 6 : 10, am = [], pos = [], uv = [], cor = []; let dist = 0;
    [[CX, -CZ, 0], [CX, CZ, 0], [-CX, CZ, 1], [-CX, -CZ, 2]].forEach(([x, z], k) => { for (let i = 0; i <= N; i++){ const a = (k - 1)*canto + i/N*canto; am.push([x, z, Math.cos(a), Math.sin(a)]); } });
    am.push(am[0]);
    for (let i = 0; i < am.length - 1; i++){
      const p = (s, [d, y]) => [s[0] + s[2]*(R0 + d), y, s[1] + s[3]*(R0 + d)], A = am[i], B = am[i + 1], q0 = p(A, perfil[0]), q1 = p(B, perfil[0]), passo = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]);
      let sv = 0; for (let j = 0; j < perfil.length - 1; j++){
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
  varrer([[0, 0, 0.35], [0, 0.35, 0.9], [0, 1.15, 1], [0.4, 1.15, 0.8], ...degraus(ANDARES[0])], concreto, 2.4, true);
  varrer([[8.5, 4.7, 0.3], [8.5, 6.4, 0.5]], escuro, 2.4, true);
  varrer([[8.5, 6.4], [8.4, 6.4], [8.4, 7.9], [9.1, 7.9], ...degraus(ANDARES[1])], concreto, 2.4, true);
  varrer([[16.2, 11.8, 0.35], [16.2, 13.5, 1], [16.2, 21, 0.45]], escuro, 3.2, true);
  varrer([[8.38, 6.65], [8.38, 7.65]], matAnel, M_LED);      // LED do anel
  const fio = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbfe0ff).multiplyScalar(leve ? 1 : 1.3), side: THREE.DoubleSide });
  varrer([[8.45, 5.95], [8.45, 6.0]], fio); varrer([[16.1, 14], [16.1, 14.06]], fio); varrer([[-0.03, 1.73], [-0.03, 1.79], [0.05, 1.79]], M(0xaab4c2, { ...tMetal, metalness: 0.85, side: THREE.DoubleSide }), 1.5, true);
  const digit = ruido(256, 5, 6, 88), vidro = new THREE.MeshStandardMaterial({ color: 0xc8dbe6, transparent: true, opacity: 0.16, metalness: 0.1, roughness: 1, roughnessMap: cinza(i => 0.06 + Math.max(0, digit[i] - 0.48)*1.6, 256), side: THREE.DoubleSide, depthWrite: false }); varrer([[0.03, 1.15], [0.03, 1.75]], vidro, 1.8, true);

  // ---------- tunel dos jogadores (lado direito) ----------
  const TUNEL = { z: 0, meia: 2.3 }, xT = CX + R0 - 0.1;
  add(new THREE.BoxGeometry(5.4, 3.1, 4.4), M(0x3b4250, { map: met(tConc.map, 2, 1.3), normalMap: met(tConc.normalMap, 2, 1.3) }), xT + 2.7, 1.55, 0);
  add(new THREE.PlaneGeometry(3.4, 2.5), new THREE.MeshBasicMaterial({ color: 0x010307 }), xT - 0.02, 1.25, 0).rotation.y = -Math.PI/2;
  for (const [w, h, y, z] of [[3.7, 0.12, 2.56, 0], [0.12, 2.6, 1.3, -1.8], [0.12, 2.6, 1.3, 1.8]]) add(new THREE.PlaneGeometry(w, h), fio, xT - 0.04, y, z).rotation.y = -Math.PI/2;
  const cT = tela(512, 64), gT = cT.getContext('2d'); gT.fillStyle = '#fff'; gT.font = '900 40px ' + FONTE; gT.textAlign = 'center'; gT.fillText('VESTIÁRIOS', 256, 46);
  add(new THREE.PlaneGeometry(3, 0.38), new THREE.MeshBasicMaterial({ map: textura(cT), transparent: true }), xT - 0.05, 2.84, 0).rotation.y = -Math.PI/2;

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
      if (k === 0 && p.x > 0 && Math.abs(p.z - TUNEL.z) < TUNEL.meia && d < 5.5) continue;       // boca do tunel
      lugares.push({ ...p, y, k, perto: k === 0 && r < 3 });
    }
  } });
  const dummy = new THREE.Object3D(), cor = new THREE.Color();
  const cad = [];                                            // assento e encosto inclinado, com bordas arredondadas
  { const e = new THREE.CapsuleGeometry(0.19, 0.1, 1, 6); e.rotateZ(Math.PI/2); e.scale(0.86, 1.02, 0.2); e.rotateX(0.16); cad.push(e); const s = e.clone(); s.rotateX(Math.PI/2 - 0.22); s.translate(0, -0.2, 0.2); cad.push(s); }
  const cadeiras = new THREE.InstancedMesh(mergeGeometries(cad), new THREE.MeshStandardMaterial({ ...tPlast, roughness: 1 }), lugares.length);
  lugares.forEach((p, i) => { dummy.position.set(p.x + p.nx*0.32, p.y + 0.42, p.z + p.nz*0.32); dummy.rotation.set(0, Math.atan2(-p.nx, -p.nz), 0); dummy.updateMatrix(); cadeiras.setMatrixAt(i, dummy.matrix); cadeiras.setColorAt(i, cor.set(p.k ? 0x1b2f55 : 0x234a85).multiplyScalar(0.72 + Math.random()*0.4)); });
  cadeiras.frustumCulled = false; arena.add(cadeiras);

  // um torcedor: 0 roupa, 1 pele, 2 braco, 3 cabelo, 4 calca. Versao detalhada nas primeiras fileiras, simples no resto
  function pessoa(det){
    const pts = [], nor = [], tipo = [], idx = [], cap = (r, h) => det ? new THREE.CapsuleGeometry(r, h, 2, 7) : new THREE.CylinderGeometry(r*0.8, r, h + r*1.6, 4, 1, true);
    const junta = (geo, t, x, y, z) => { geo.computeVertexNormals(); const b = pts.length/3, P = geo.attributes.position, N = geo.attributes.normal; for (let i = 0; i < P.count; i++){ pts.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); tipo.push(t); } for (const k of geo.index.array) idx.push(b + k); };
    const corpo = [[0.02, 0.5], [0.15, 0.51], [0.158, 0.6], [0.142, 0.74], [0.168, 0.9], [0.172, 0.98], [0.135, 1.055], [0.06, 1.09], [0.05, 1.1]].filter((_, i) => det || ![0, 3, 5, 8].includes(i));
    junta(new THREE.LatheGeometry(corpo.map(([r, y]) => new THREE.Vector2(r, y)), det ? 12 : 6).scale(1.2, 1, 0.76), 0, 0, 0, 0);
    if (det) junta(new THREE.CylinderGeometry(0.046, 0.056, 0.12, 8, 1, true), 1.01, 0, 1.12, 0); junta(new THREE.SphereGeometry(0.1, det ? 12 : 6, det ? 10 : 4).scale(0.86, 1.22, 1), 1, 0, 1.265, 0.012);
    for (const s of [-1, 1]){
      junta(cap(0.05, 0.2).rotateZ(s*0.2), 2, s*0.225, 0.9, 0); junta(cap(0.037, 0.2).rotateX(-0.95).rotateY(-s*0.45), 2.02, s*0.215, 0.73, 0.11);
      junta(cap(0.07, 0.42), 4, s*0.09, 0.27, 0.01); if (det){ junta(new THREE.SphereGeometry(0.042, 7, 6), 2.02, s*0.165, 0.66, 0.21); junta(new THREE.CapsuleGeometry(0.045, 0.1, 2, 6).rotateX(Math.PI/2), 3, s*0.09, 0.045, 0.06); }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('aTipo', new THREE.Float32BufferAttribute(tipo, 1)); q.setIndex(idx); return q;
  }
  const ocupa = leve ? 0.5 : 0.86, fas = lugares.filter(() => Math.random() < ocupa), grupos = [fas.filter(f => f.perto && !leve), fas.filter(f => !f.perto || leve)];
  fas.forEach((f, i) => { f.lado = f.z > 0 ? 0 : 1; f.sorte = Math.random(); });   // metade da casa, metade visitante
  const uLado = { value: -1 }, matGente = new THREE.MeshStandardMaterial({ roughness: 0.88 });
  matGente.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT, uFesta, uLado });
    s.vertexShader = 'attribute float aTipo; attribute vec3 aFa; uniform float uT, uFesta, uLado; varying float vTipo; varying float vPele; varying vec3 vLoc; varying vec3 vCab;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vTipo = aTipo; vPele = aFa.y; vLoc = position + aFa.x; vCab = position - vec3(0.0, 1.265, 0.012);
      float animo = uLado < 0.0 ? uFesta : uFesta*(abs(aFa.z - uLado) < 0.5 ? 1.0 : 0.08);
      float onda = sin(uT*(2.0 + aFa.y + animo*7.0) + aFa.x);
      if (aTipo > 1.9 && aTipo < 2.1){ float sobe = clamp(animo*1.6 + (aFa.y > 0.9 ? 0.5 + 0.5*onda : 0.0), 0.0, 1.0); transformed.y = mix(transformed.y, 2.02 - transformed.y, sobe); transformed.x += onda*0.06*sobe; }
      transformed.y += max(0.0, onda)*(0.025 + animo*0.34); transformed.x += sin(uT*1.1 + aFa.x)*0.03;`);
    s.fragmentShader = 'varying float vTipo; varying float vPele; varying vec3 vLoc; varying vec3 vCab;\nfloat h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7)))*43758.5); } float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pele = mix(vec3(0.56, 0.33, 0.22), vec3(0.13, 0.065, 0.04), vPele); float dobra = n3(vLoc*vec3(9.0, 5.0, 9.0))*0.6 + n3(vLoc*26.0)*0.4;
      if (vTipo > 3.5) diffuseColor.rgb = mix(vec3(0.03, 0.045, 0.09), vec3(0.09, 0.08, 0.07), fract(vPele*7.0));
      else if (vTipo > 2.5 || (abs(vTipo - 1.0) < 0.004 && vPele > 0.07 && vCab.y > 0.022 + vCab.z*0.85 + (n3(vLoc*60.0) - 0.5)*0.03 - fract(vPele*3.0)*0.02)) diffuseColor.rgb = mix(vec3(0.015, 0.01, 0.008), vec3(0.13, 0.07, 0.03), step(0.7, fract(vPele*13.0))); else if ((vTipo > 0.5 && vTipo < 1.9) || vTipo > 2.01) diffuseColor.rgb = pele;
      else if (vTipo > 1.9 && fract(vPele*5.0) > 0.45 && vLoc.y - 0.0 < 999.0) diffuseColor.rgb = pele;
      diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, 0.86)*(0.55 + dobra*0.5);`);
  };
  const plateias = grupos.map((gr, q) => {
    const geo = pessoa(q === 0), extra = new Float32Array(gr.length*3), m = new THREE.InstancedMesh(geo, matGente, gr.length); m.frustumCulled = false;
    gr.forEach((f, i) => {
      extra.set([Math.random()*6.28, Math.random(), f.lado], i*3); dummy.position.set(f.x + acaso(-0.05, 0.05), f.y, f.z + acaso(-0.05, 0.05)); dummy.rotation.set(0, Math.atan2(-f.x, -f.z*0.6) + acaso(-0.25, 0.25), acaso(-0.03, 0.03)); const t = 0.88 + f.sorte*0.2; dummy.scale.set(t*acaso(0.92, 1.14), t, t*acaso(0.95, 1.15)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, cor.set('#888'));
    });
    geo.setAttribute('aFa', new THREE.InstancedBufferAttribute(extra, 3)); if (gr.length) arena.add(m); return { m, gr };
  });

  // flashes de celular na arquibancada
  const nF = leve ? 60 : 160, pf = [], ff = []; for (let i = 0; i < nF; i++){ const f = fas[(Math.random()*fas.length)|0]; pf.push(f.x - f.nx*0.3, f.y + 1.1, f.z - f.nz*0.3); ff.push(Math.random()*100); }
  const gF = new THREE.BufferGeometry(); gF.setAttribute('position', new THREE.Float32BufferAttribute(pf, 3)); gF.setAttribute('aF', new THREE.Float32BufferAttribute(ff, 1));
  const flashes = new THREE.Points(gF, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uFesta },
    vertexShader: 'attribute float aF; uniform float uT, uFesta; varying float vA; void main(){ float c = fract(uT*(0.11 + uFesta*0.5) + aF*0.37); vA = smoothstep(0.03, 0.0, c); vec4 p = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*p; gl_PointSize = vA*260.0/-p.z; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (vA < 0.01) discard; gl_FragColor = vec4(vec3(0.9, 0.96, 1.0), smoothstep(0.5, 0.0, d)*vA); }' })); flashes.frustumCulled = false; arena.add(flashes);

  // ---------- teto: trelicas, refletores e fachos ----------
  const teto = add(new THREE.PlaneGeometry(70, 90), new THREE.MeshBasicMaterial({ color: 0x070a12 }), 0, 21, 0); teto.rotation.x = Math.PI/2;
  const barras = []; const barra = (x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => barras.push([x, y, z, w, h, d, rx, ry, rz]);
  for (let z = -30; z <= 30; z += 10){ barra(0, 19.6, z, 58, 0.22, 0.22); barra(0, 17.9, z, 58, 0.22, 0.22); for (let x = -27; x < 28; x += 3) barra(x, 18.75, z, 0.12, 2.4, 0.12, 0, 0, (x/3 + 90) % 2 ? 0.9 : -0.9); }
  for (const x of [-9, 0, 9]) barra(x, 17.8, 0, 0.25, 0.25, 74);
  const trel = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M(0x5b6472, { ...tMetal, metalness: 0.7, roughness: 1 }), barras.length);
  barras.forEach(([x, y, z, w, h, d, rx, ry, rz], i) => { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(w, h, d); dummy.updateMatrix(); trel.setMatrixAt(i, dummy.matrix); }); trel.frustumCulled = false; arena.add(trel);
  const luzes = []; for (const x of [-9, 9]) for (let z = -25; z <= 25; z += 5) luzes.push([x, z]);
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.16, 0.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff1dc).multiplyScalar(leve ? 1 : 9) }), luzes.length);
  const matFacho = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0.012 }, uC: { value: new THREE.Color(0xcfe4ff) } },
    vertexShader: 'varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position, 1.0); }', fragmentShader: 'varying float vY; uniform float uF; uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, vY*vY*uF); }' });
  const facho = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 3, 11, 14, 1, true).translate(0, -5.5, 0), matFacho, luzes.length);
  luzes.forEach(([x, z], i) => { dummy.scale.setScalar(1); dummy.position.set(x, 17.5, z); dummy.rotation.set(0, 0, x > 0 ? -0.35 : 0.35); dummy.updateMatrix(); lamp.setMatrixAt(i, dummy.matrix); facho.setMatrixAt(i, dummy.matrix); });
  lamp.frustumCulled = facho.frustumCulled = false; arena.add(lamp, facho);

  // ---------- telao central, teloes de fundo e estandartes ----------
  const cP = tela(768, 384), gP = cP.getContext('2d'), tP = textura(cP), matP = new THREE.MeshBasicMaterial({ map: tP });
  let times = null;
  function placar(nA, nB, a, b, relogio){
    gP.fillStyle = '#060a14'; gP.fillRect(0, 0, 768, 384); gP.textAlign = 'center'; gP.textBaseline = 'middle';
    [[nA, 0, times?.[0]], [nB, 1, times?.[1]]].forEach(([n, k, t]) => { gP.fillStyle = t ? t.c1 : '#1d4ed8'; gP.fillRect(k*484 + 20, 24, 244, 92); gP.fillStyle = t ? contraste(t.c1) : '#fff'; gP.font = '900 62px ' + FONTE; gP.fillText(n, k*484 + 142, 73, 220); });
    gP.fillStyle = '#fff'; gP.font = '900 190px ' + FONTE; gP.fillText(a, 142, 240, 230); gP.fillText(b, 626, 240, 230);
    gP.fillStyle = '#fde047'; gP.font = '900 66px ' + FONTE; gP.fillText(relogio, 384, 73, 200); gP.fillStyle = '#64748b'; gP.fillText('X', 384, 240);
    gP.fillStyle = '#38bdf8'; gP.fillRect(20, 356, 728, 8); tP.needsUpdate = true;
  }
  const cubo = new THREE.Group(); cubo.position.set(0, 13.2, 0); arena.add(cubo);
  cubo.add(new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.7, 6.6), caixa));
  for (let i = 0; i < 4; i++){ const t = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 3.15), matP); t.position.set(Math.sin(i*canto)*3.32, 0, Math.cos(i*canto)*3.32); t.rotation.y = i*canto; cubo.add(t); }
  for (const y of [-1.95, 1.95]){ const t = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.1, 6.8), fio); t.position.y = y; cubo.add(t); }
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 6.6), caixa); fundo.position.y = -2; cubo.add(fundo);
  for (const x of [-2.5, 2.5]) for (const z of [-2.5, 2.5]){ const t = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4), ferro); t.position.set(x, 3.4, z); cubo.add(t); }
  const zF = CZ + R0 + 16.1; for (const s of [-1, 1]){ const t = add(new THREE.PlaneGeometry(9.6, 4.8), matP, 0, 16.2, s*(zF - 0.15)); if (s > 0) t.rotation.y = Math.PI; const b = add(new THREE.BoxGeometry(10, 5.2, 0.2), caixa, 0, 16.2, s*(zF - 0.02)); b.castShadow = false; }
  const estand = [0, 1].map(() => { const k = tela(256, 640); return { k, t: textura(k) }; });
  for (const s of [-1, 1]) for (const x of [-11, -7.4, 7.4, 11]){ const e = estand[x*s < 0 ? 0 : 1], b = add(new THREE.PlaneGeometry(2.3, 5), new THREE.MeshBasicMaterial({ map: e.t, color: 0xb8b8b8 }), x, 16, s*(zF - (Math.abs(x) > 8 ? 0.75 : 0.2))); if (s > 0) b.rotation.y = Math.PI; }

  // ---------- confete do gol ----------
  const nC = leve ? 250 : 700, pc = [], dc = [], cc = new Float32Array(nC*3); for (let i = 0; i < nC; i++){ pc.push((Math.random() - 0.5)*W*1.1, 0, (Math.random() - 0.5)*L); dc.push(Math.random(), Math.random()); }
  const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.Float32BufferAttribute(pc, 3)); gC.setAttribute('aC', new THREE.Float32BufferAttribute(dc, 2)); gC.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const uQ = { value: 9 }, confete = new THREE.Points(gC, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, uniforms: { uQ },
    vertexShader: 'attribute vec2 aC; uniform float uQ; varying vec3 vC; varying float vG; void main(){ vC = color; float t = max(0.0, uQ - aC.x*0.7); vec3 q = position; q.y = 11.0 - t*(3.6 + aC.y*2.0); q.x += sin(t*4.0 + aC.y*30.0)*0.5; vG = abs(sin(t*9.0 + aC.x*20.0)); vec4 p = modelViewMatrix*vec4(q, 1.0); gl_Position = projectionMatrix*p; gl_PointSize = (q.y < 0.05 || t <= 0.0) ? 0.0 : 75.0/-p.z; }',
    fragmentShader: 'varying vec3 vC; varying float vG; void main(){ if (abs(gl_PointCoord.y - 0.5) > 0.12 + vG*0.38) discard; gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n}' })); confete.visible = false; confete.frustumCulled = false; arena.add(confete);

  // ---------- controle ----------
  const NEUTRAS = ['#e5e7eb', '#111827', '#64748b', '#334155', '#b45309'];
  function setTimes(a, b){
    times = [a, b];
    for (const { m, gr } of plateias){ if (!gr.length) continue; gr.forEach((f, i) => { const t = times[f.lado], s = f.sorte; m.setColorAt(i, cor.set(s < 0.5 ? t.c1 : s < 0.7 ? t.c2 : NEUTRAS[(s*997 | 0) % 5]).multiplyScalar(0.6 + (s*31 % 1)*0.35)); }); m.instanceColor.needsUpdate = true; }
    times.forEach((t, k) => {
      bancoCor[k].color.set(t.c1); const q = estand[k].k.getContext('2d'); q.fillStyle = t.c1; q.fillRect(0, 0, 256, 640); q.fillStyle = t.c2; q.fillRect(0, 0, 256, 60); q.fillRect(0, 580, 256, 60); q.beginPath(); q.moveTo(0, 380); q.lineTo(256, 250); q.lineTo(256, 330); q.lineTo(0, 460); q.fill();
      q.fillStyle = contraste(t.c1); q.font = '900 92px ' + FONTE; q.textAlign = 'center'; q.fillText(t.short, 128, 200, 230); estand[k].t.needsUpdate = true;
    });
  }
  let tFesta = 0;
  function festa(ladoFeliz, seg = 2.4){                      // gol ou fim de jogo: LED, confete e a torcida do time comemorando
    const t = times[ladoFeliz]; uLado.value = ladoFeliz; tFesta = seg; uQ.value = 0; confete.visible = true;
    for (let i = 0; i < 4; i++){ gG.fillStyle = i % 2 ? t.c2 : t.c1; gG.fillRect(i*512, 0, 512, 96); gG.fillStyle = contraste(i % 2 ? t.c2 : t.c1); gG.font = '900 64px ' + FONTE; gG.textAlign = 'center'; gG.textBaseline = 'middle'; gG.fillText(i % 2 ? t.short : 'GOOOOL!', i*512 + 256, 52, 470); } pontos(gG); tGol.needsUpdate = true;
    for (let i = 0; i < nC; i++){ cor.set([t.c1, t.c2, '#fde047'][i % 3]); cor.toArray(cc, i*3); } gC.attributes.color.needsUpdate = true;
  }
  function atualizar(dt){
    uT.value += dt; tFesta = Math.max(0, tFesta - dt); const f = tFesta > 0;
    uFesta.value += ((f ? 1 : 0) - uFesta.value)*Math.min(1, dt*(f ? 8 : 2)); matLed.map = matAnel.map = f ? tGol : tAds;
    tAds.offset.x = (tAds.offset.x + dt*0.02) % 1; tGol.offset.x = (tGol.offset.x + dt*0.12) % 1;
    matFacho.uniforms.uF.value = leve ? 0.05 : 0.012 + uFesta.value*0.02; if (confete.visible && (uQ.value += dt) > 5) confete.visible = false;
  }
  placar('CASA', 'VISIT.', 0, 0, '3:00');
  arena.traverse(o => { if (o.isMesh && o !== piso && o !== fora && o !== cadeiras && !plateias.some(p => p.m === o) && o !== facho) o.layers.enable(1); });      // aparece no reflexo do piso
  return { piso, setTimes, placar, festa, atualizar, fas: fas.length };
}
