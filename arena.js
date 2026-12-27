// Ginasio 1: arena moderna. Tudo e gerado no codigo, sem baixar modelos.
// criarArena() monta a cena e devolve { setTimes, placar, festa, atualizar }.
import * as THREE from 'three';

export function criarArena({ scene, renderer, quadra, leve }){
  const { W, L, GOAL_W } = quadra, HX = W/2, HZ = L/2;
  const arena = new THREE.Group(); arena.name = 'arena'; scene.add(arena);
  const uT = { value: 0 }, uFesta = { value: 0 };
  const FONTE = '"Arial Black", system-ui, sans-serif';
  const M = (cor, extra) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.75, ...extra });
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const textura = (c, ex) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return Object.assign(t, ex); };
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); arena.add(m); return m; };
  const contraste = cor => { const c = new THREE.Color(cor).convertLinearToSRGB(); return c.r*0.3 + c.g*0.59 + c.b*0.11 > 0.6 ? '#0b1220' : '#ffffff'; };

  // ---------- luz: refletores no teto, vindos do lado da camera para nao estourar o brilho do piso ----------
  scene.background = new THREE.Color(0x05070d); scene.fog = new THREE.Fog(0x05070d, 60, 150);
  scene.add(new THREE.HemisphereLight(0xdbe7ff, 0x1a2438, 0.95));
  const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(9, 28, 12); key.castShadow = true;
  key.shadow.mapSize.setScalar(leve ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -13, right: 13, top: 22, bottom: -22, near: 1, far: 60 });
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 3; scene.add(key);
  const recorte = new THREE.DirectionalLight(0xa9c8ff, 0.8); recorte.position.set(-14, 18, 4); scene.add(recorte);

  // ---------- piso ----------
  const c = tela(1024, 1944), g = c.getContext('2d'), brilho = g.createRadialGradient(512, 972, 100, 512, 972, 1100);
  brilho.addColorStop(0, '#2f86de'); brilho.addColorStop(1, '#1559ad'); g.fillStyle = brilho; g.fillRect(0, 0, 1024, 1944);
  for (let y = 0; y < 1944; y += 27) for (let x = 0; x < 1024; x += 128){ g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,10,40'},${Math.random()*0.045})`; g.fillRect(x + (y % 54 ? 64 : 0), y, 126, 26); }
  g.fillStyle = '#0c2f66'; for (const [y, a] of [[24, 0], [1920, Math.PI]]){ g.beginPath(); g.arc(512, y, 300, a, a + Math.PI); g.fill(); }
  g.fillStyle = 'rgba(12,47,102,.75)'; g.beginPath(); g.arc(512, 972, 140, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.16)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 78px ' + FONTE; g.fillText('3X3', 512, 1022); g.font = '900 40px ' + FONTE; g.fillText('FUTSAL', 512, 922);
  g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.strokeRect(24, 24, 976, 1896);
  g.beginPath(); g.moveTo(24, 972); g.lineTo(1000, 972); g.stroke(); g.beginPath(); g.arc(512, 972, 140, 0, 7); g.stroke();
  for (const [y, a] of [[24, 0], [1920, Math.PI]]){ g.beginPath(); g.arc(512, y, 300, a, a + Math.PI); g.stroke(); }
  for (const y of [312, 1632, 972]){ g.beginPath(); g.arc(512, y, 10, 0, 7); g.fill(); }
  const piso = add(new THREE.PlaneGeometry(W, L), new THREE.MeshPhysicalMaterial({ map: textura(c), roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.8 })); piso.rotation.x = -Math.PI/2; piso.receiveShadow = true;
  const fora = add(new THREE.PlaneGeometry(W + 16, L + 16), M(0x141c2b, { roughness: 0.5 }), 0, -0.01); fora.rotation.x = -Math.PI/2;

  // ---------- LED em volta da quadra e no anel da arquibancada ----------
  const LEDW = 2048, M_LED = 24, anuncios = [['SUPER FUTSAL', '#d61f3c', '#fff'], ['LIGA DOS AMIGOS', '#04b5a0', '#04201d'], ['GUGA CUP', '#6d28f5', '#fff'], ['FUTSAL 3X3', '#ffd21f', '#1a1400']];
  const cAds = tela(LEDW, 96), gA = cAds.getContext('2d'); gA.textAlign = 'center'; gA.textBaseline = 'middle'; gA.font = '900 56px ' + FONTE;
  anuncios.forEach(([t, f, k], i) => { gA.fillStyle = f; gA.fillRect(i*512, 0, 512, 96); gA.fillStyle = k; gA.fillText(t, i*512 + 256, 52, 470); });
  const cGol = tela(LEDW, 96), gG = cGol.getContext('2d');
  const pontos = q => { q.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < 96; y += 6) q.fillRect(0, y, LEDW, 1.5); };
  pontos(gA);
  const tAds = textura(cAds, { wrapS: THREE.RepeatWrapping }), tGol = textura(cGol, { wrapS: THREE.RepeatWrapping });
  const matLed = new THREE.MeshBasicMaterial({ map: tAds, side: THREE.DoubleSide }), matAnel = new THREE.MeshBasicMaterial({ map: tAds, side: THREE.DoubleSide, color: 0xbfbfbf });
  const caixa = M(0x0b0f18), H_LED = 0.95;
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
  function varrer(perfil, mat, escalaU = 1){                 // estende um perfil [distancia, altura] pelo anel inteiro
    const N = leve ? 6 : 10, am = [], pos = [], uv = []; let dist = 0;
    [[CX, -CZ, 0], [CX, CZ, 0], [-CX, CZ, 1], [-CX, -CZ, 2]].forEach(([x, z], k) => { for (let i = 0; i <= N; i++){ const a = (k - 1)*canto + i/N*canto; am.push([x, z, Math.cos(a), Math.sin(a)]); } });
    am.push(am[0]);
    for (let i = 0; i < am.length - 1; i++){
      const p = (s, [d, y]) => [s[0] + s[2]*(R0 + d), y, s[1] + s[3]*(R0 + d)], A = am[i], B = am[i + 1], q0 = p(A, perfil[0]), q1 = p(B, perfil[0]), passo = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]);
      for (let j = 0; j < perfil.length - 1; j++){
        const a = p(A, perfil[j]), b = p(B, perfil[j]), e = p(A, perfil[j + 1]), f = p(B, perfil[j + 1]), u0 = dist/escalaU, u1 = (dist + passo)/escalaU;
        pos.push(...a, ...e, ...b, ...b, ...e, ...f); uv.push(u0, 0, u0, 1, u1, 0, u1, 0, u0, 1, u1, 1);
      }
      dist += passo;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    return add(geo, mat);
  }
  // dois andares: [inicio, altura, fileiras, profundidade, subida]
  const ANDARES = [{ d: 0.4, y: 1.15, n: 9, p: 0.9, s: 0.45 }, { d: 9.1, y: 7.7, n: 8, p: 0.88, s: 0.6 }];
  const degraus = a => { const r = []; for (let i = 0; i < a.n; i++) r.push([a.d + i*a.p, a.y + i*a.s], [a.d + (i + 1)*a.p, a.y + i*a.s]); return r; };
  const concreto = M(0x1c2434, { side: THREE.DoubleSide, roughness: 0.95 }), escuro = M(0x0c111c, { side: THREE.DoubleSide, roughness: 1 });
  varrer([[0, 0], [0, 1.15], [0.4, 1.15], ...degraus(ANDARES[0])], concreto);
  varrer([[8.5, 4.7], [8.5, 6.4]], escuro);
  varrer([[8.5, 6.4], [8.4, 6.4], [8.4, 7.9], [9.1, 7.9], ...degraus(ANDARES[1])], concreto);
  varrer([[16.2, 11.8], [16.2, 21]], escuro);
  varrer([[8.38, 6.65], [8.38, 7.65]], matAnel, M_LED);      // LED do anel
  const fio = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
  varrer([[-0.02, 1.02], [-0.02, 1.12]], fio); varrer([[8.45, 5.9], [8.45, 6.0]], fio); varrer([[16.1, 14], [16.1, 14.12]], fio);
  const vidro = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }); varrer([[0.03, 1.15], [0.03, 1.75]], vidro);

  // ---------- tunel dos jogadores (lado direito) ----------
  const TUNEL = { z: 0, meia: 2.3 }, xT = CX + R0 - 0.1;
  add(new THREE.BoxGeometry(5.4, 3.1, 4.4), M(0x0c1322), xT + 2.7, 1.55, 0);
  add(new THREE.PlaneGeometry(3.4, 2.5), new THREE.MeshBasicMaterial({ color: 0x010307 }), xT - 0.02, 1.25, 0).rotation.y = -Math.PI/2;
  for (const [w, h, y, z] of [[3.7, 0.12, 2.56, 0], [0.12, 2.6, 1.3, -1.8], [0.12, 2.6, 1.3, 1.8]]) add(new THREE.PlaneGeometry(w, h), fio, xT - 0.04, y, z).rotation.y = -Math.PI/2;
  const cT = tela(512, 64), gT = cT.getContext('2d'); gT.fillStyle = '#fff'; gT.font = '900 40px ' + FONTE; gT.textAlign = 'center'; gT.fillText('VESTIÁRIOS', 256, 46);
  add(new THREE.PlaneGeometry(3, 0.38), new THREE.MeshBasicMaterial({ map: textura(cT), transparent: true }), xT - 0.05, 2.84, 0).rotation.y = -Math.PI/2;

  // ---------- bancos de reservas e mesa (lado esquerdo) ----------
  const bancoCor = [M(0xffffff), M(0xffffff)], ferro = M(0x8b98ab, { metalness: 0.7, roughness: 0.35 }), xB = -HX - 2.2;
  [7, -7].forEach((z, k) => {
    for (let i = 0; i < 6; i++){ add(new THREE.BoxGeometry(0.5, 0.1, 0.55), bancoCor[k], xB, 0.48, z + (i - 2.5)*0.65); add(new THREE.BoxGeometry(0.1, 0.6, 0.55), bancoCor[k], xB - 0.27, 0.82, z + (i - 2.5)*0.65); }
    add(new THREE.BoxGeometry(0.4, 0.42, 4), ferro, xB, 0.22, z);
    const teto = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 4.4, 14, 1, true, Math.PI*1.02, Math.PI*0.62), new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, roughness: 0.1 })); teto.rotation.x = Math.PI/2; teto.position.set(xB + 0.35, 0.9, z); arena.add(teto);
  });
  add(new THREE.BoxGeometry(0.7, 0.8, 3.2), M(0x1e3a8a), xB, 0.4, 0); for (const z of [-0.8, 0, 0.8]) add(new THREE.BoxGeometry(0.06, 0.3, 0.45), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }), xB - 0.1, 0.98, z);

  // ---------- cadeiras e torcida (animada na placa de video) ----------
  const lugares = [];
  ANDARES.forEach((a, k) => { for (let r = 0; r < a.n; r++){
    const d = a.d + (r + 0.5)*a.p, y = a.y + r*a.s, total = compr(d), n = Math.floor(total/0.66);
    for (let i = 0; i < n; i++){
      const u = (i + 0.5)*total/n, p = noAnel(u, d);
      if ((Math.atan2(p.z, p.x) + 9) % 0.349 < 0.35/(R0 + d)*0.55) continue;                      // escadas
      if (k === 0 && p.x > 0 && Math.abs(p.z - TUNEL.z) < TUNEL.meia && d < 5.5) continue;       // boca do tunel
      lugares.push({ ...p, y, k });
    }
  } });
  const dummy = new THREE.Object3D(), cor = new THREE.Color();
  const cadeiras = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.42, 0.08), new THREE.MeshLambertMaterial(), lugares.length);
  lugares.forEach((p, i) => { dummy.position.set(p.x + p.nx*0.32, p.y + 0.42, p.z + p.nz*0.32); dummy.rotation.set(0, Math.atan2(-p.nx, -p.nz), 0); dummy.updateMatrix(); cadeiras.setMatrixAt(i, dummy.matrix); cadeiras.setColorAt(i, cor.set(p.k ? 0x16305e : 0x1d4c96)); });
  cadeiras.frustumCulled = false; arena.add(cadeiras);

  const pts = [], nor = [], tipo = [], idx = [];             // um torcedor: tronco, cabeca e dois bracos (tipo 0 roupa, 1 pele, 2 braco, 3 cabelo)
  const junta = (geo, t, x, y, z) => { const b = pts.length/3, P = geo.attributes.position, N = geo.attributes.normal; for (let i = 0; i < P.count; i++){ pts.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); tipo.push(t === 1 && P.getY(i) > 0.05 ? 3 : t); } for (const k of geo.index.array) idx.push(b + k); };
  junta(new THREE.CylinderGeometry(0.23, 0.17, 0.62, 6, 1), 0, 0, 0.62, 0); junta(new THREE.SphereGeometry(0.135, 7, 5), 1, 0, 1.09, 0);
  for (const s of [-1, 1]) junta(new THREE.BoxGeometry(0.09, 0.46, 0.1), 2, s*0.27, 0.64, 0.03);
  const gente = new THREE.BufferGeometry(); gente.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); gente.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); gente.setAttribute('aTipo', new THREE.Float32BufferAttribute(tipo, 1)); gente.setIndex(idx);
  const ocupa = leve ? 0.5 : 0.86, fas = lugares.filter(() => Math.random() < ocupa), extra = new Float32Array(fas.length*3);
  fas.forEach((f, i) => { f.lado = f.z > 0 ? 0 : 1; f.sorte = Math.random(); extra.set([Math.random()*6.28, Math.random(), f.lado], i*3); });   // metade da casa, metade visitante
  gente.setAttribute('aFa', new THREE.InstancedBufferAttribute(extra, 3));
  const uLado = { value: -1 }, matGente = new THREE.MeshLambertMaterial();
  matGente.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT, uFesta, uLado });
    s.vertexShader = 'attribute float aTipo; attribute vec3 aFa; uniform float uT, uFesta, uLado; varying float vTipo; varying float vPele;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vTipo = aTipo; vPele = aFa.y;
      float animo = uLado < 0.0 ? uFesta : uFesta*(abs(aFa.z - uLado) < 0.5 ? 1.0 : 0.08);
      float onda = sin(uT*(2.0 + aFa.y + animo*7.0) + aFa.x);
      if (aTipo > 1.5 && aTipo < 2.5){ float sobe = clamp(animo*1.6 + (aFa.y > 0.9 ? 0.5 + 0.5*onda : 0.0), 0.0, 1.0); transformed.y = mix(transformed.y, 1.7 - transformed.y, sobe); transformed.x += onda*0.06*sobe; }
      transformed.y += max(0.0, onda)*(0.025 + animo*0.34); transformed.x += sin(uT*1.1 + aFa.x)*0.03;`);
    s.fragmentShader = 'varying float vTipo; varying float vPele;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pele = mix(vec3(0.62, 0.36, 0.22), vec3(0.16, 0.07, 0.035), vPele);
      if (vTipo > 2.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.02, 0.015), clamp(vTipo - 2.0, 0.0, 1.0)); else if (vTipo > 0.5 && vTipo < 1.6) diffuseColor.rgb = pele;
      diffuseColor.rgb *= 0.72;`);
  };
  const torcida = new THREE.InstancedMesh(gente, matGente, fas.length); torcida.frustumCulled = false; arena.add(torcida);
  fas.forEach((f, i) => { dummy.position.set(f.x, f.y, f.z); dummy.rotation.set(0, Math.atan2(-f.x, -f.z*0.6), 0); dummy.scale.setScalar(0.9 + f.sorte*0.2); dummy.updateMatrix(); torcida.setMatrixAt(i, dummy.matrix); torcida.setColorAt(i, cor.set('#888')); });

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
  const trel = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M(0x3a465c, { metalness: 0.5, roughness: 0.5 }), barras.length);
  barras.forEach(([x, y, z, w, h, d, rx, ry, rz], i) => { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(w, h, d); dummy.updateMatrix(); trel.setMatrixAt(i, dummy.matrix); }); trel.frustumCulled = false; arena.add(trel);
  const luzes = []; for (const x of [-9, 9]) for (let z = -25; z <= 25; z += 5) luzes.push([x, z]);
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.16, 0.7), new THREE.MeshBasicMaterial({ color: 0xfffaf0 }), luzes.length);
  const matFacho = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0.05 }, uC: { value: new THREE.Color(0xcfe4ff) } },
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
    fragmentShader: 'varying vec3 vC; varying float vG; void main(){ if (abs(gl_PointCoord.y - 0.5) > 0.12 + vG*0.38) discard; gl_FragColor = vec4(vC, 1.0); }' })); confete.visible = false; confete.frustumCulled = false; arena.add(confete);

  // ---------- controle ----------
  const NEUTRAS = ['#e5e7eb', '#111827', '#64748b', '#334155', '#b45309'];
  function setTimes(a, b){
    times = [a, b];
    fas.forEach((f, i) => { const t = times[f.lado], s = f.sorte; torcida.setColorAt(i, cor.set(s < 0.55 ? t.c1 : s < 0.8 ? t.c2 : NEUTRAS[(s*997 | 0) % 5])); }); torcida.instanceColor.needsUpdate = true;
    times.forEach((t, k) => {
      bancoCor[k].color.set(t.c1); const q = estand[k].k.getContext('2d'); q.fillStyle = t.c1; q.fillRect(0, 0, 256, 640); q.fillStyle = t.c2; q.fillRect(0, 0, 256, 60); q.fillRect(0, 580, 256, 60); q.beginPath(); q.moveTo(0, 380); q.lineTo(256, 250); q.lineTo(256, 330); q.lineTo(0, 460); q.fill();
      q.fillStyle = contraste(t.c1); q.font = '900 92px ' + FONTE; q.textAlign = 'center'; q.fillText(t.short, 128, 200, 230); estand[k].t.needsUpdate = true;
    });
  }
  let tFesta = 0;
  function festa(ladoFeliz, seg = 2.4){                      // gol ou fim de jogo: LED, confete e a torcida do time comemorando
    const t = times[ladoFeliz]; uLado.value = ladoFeliz; tFesta = seg; uQ.value = 0; confete.visible = true;
    for (let i = 0; i < 4; i++){ gG.fillStyle = i % 2 ? t.c2 : t.c1; gG.fillRect(i*512, 0, 512, 96); gG.fillStyle = contraste(i % 2 ? t.c2 : t.c1); gG.font = '900 64px ' + FONTE; gG.textAlign = 'center'; gG.textBaseline = 'middle'; gG.fillText(i % 2 ? t.short : 'GOOOOL!', i*512 + 256, 52, 470); } pontos(gG); tGol.needsUpdate = true;
    for (let i = 0; i < nC; i++){ cor.set([t.c1, t.c2, '#fde047'][i % 3]).convertLinearToSRGB(); cor.toArray(cc, i*3); } gC.attributes.color.needsUpdate = true;
  }
  function atualizar(dt){
    uT.value += dt; tFesta = Math.max(0, tFesta - dt); const f = tFesta > 0;
    uFesta.value += ((f ? 1 : 0) - uFesta.value)*Math.min(1, dt*(f ? 8 : 2)); matLed.map = matAnel.map = f ? tGol : tAds;
    tAds.offset.x = (tAds.offset.x + dt*0.02) % 1; tGol.offset.x = (tGol.offset.x + dt*0.12) % 1;
    matFacho.uniforms.uF.value = 0.05 + uFesta.value*0.05; if (confete.visible && (uQ.value += dt) > 5) confete.visible = false;
  }
  placar('CASA', 'VISIT.', 0, 0, '3:00');
  return { setTimes, placar, festa, atualizar, fas: fas.length };
}
