// Desempenho sem mudar a imagem: nao desenhar o que esta fora da camera e juntar pecas paradas em menos chamadas.
import * as THREE from 'three';
import { mergeGeometries, deinterleaveAttribute } from './lib/BufferGeometryUtils.js';

const TORCIDA = []; let fator = 1;
export function densidade(f){ fator = f; for (const m of TORCIDA) m.count = Math.ceil(m.userData.cheio*f); }
// Divide uma multidao instanciada em blocos por regiao; cada bloco fora da camera e descartado inteiro.
export function dividir(mestre, pai, celula = 7, folga = 2.2){
  const M = mestre.instanceMatrix.array, G = mestre.geometry, blocos = new Map(), nomes = Object.keys(G.attributes), porInst = nomes.filter(n => G.attributes[n].isInstancedBufferAttribute), partes = [];
  for (let i = 0; i < mestre.count; i++){ const k = [12, 13, 14].map((q, j) => Math.floor(M[i*16 + q]/(j === 1 ? 5 : celula))).join(); if (!blocos.has(k)) blocos.set(k, []); blocos.get(k).push(i); }
  for (const ids of blocos.values()){ if (!mestre.userData.cadeira) ids.sort((a, b) => (a*7919 % 1009) - (b*7919 % 1009));      // ordem embaralhada: ao reduzir a torcida, somem pessoas espalhadas
    const g = new THREE.BufferGeometry(); g.setIndex(G.index); for (const n of nomes) if (!porInst.includes(n)) g.setAttribute(n, G.attributes[n]);      // os vertices sao compartilhados, nao copiados
    for (const n of porInst) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(ids.length*G.attributes[n].itemSize), G.attributes[n].itemSize));
    const m = new THREE.InstancedMesh(g, mestre.material, ids.length), cx = new THREE.Box3(), v = new THREE.Vector3(); if (mestre.instanceColor) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ids.length*3), 3);
    ids.forEach((i, j) => { for (let q = 0; q < 16; q++) m.instanceMatrix.array[j*16 + q] = M[i*16 + q]; cx.expandByPoint(v.set(M[i*16 + 12], M[i*16 + 13] + 1, M[i*16 + 14])); });
    m.boundingSphere = cx.getBoundingSphere(new THREE.Sphere()); m.boundingSphere.radius += folga; m.castShadow = mestre.castShadow; m.receiveShadow = mestre.receiveShadow; m.layers.mask = mestre.layers.mask; Object.assign(m.userData, mestre.userData); m.matrixAutoUpdate = false; pai.add(m); partes.push({ m, ids }); if (!mestre.userData.cadeira){ TORCIDA.push(m); m.userData.cheio = ids.length; m.count = Math.ceil(ids.length*fator); }
  }
  function sincronizar(){                                     // leva cores e dados do mestre para os blocos
    for (const { m, ids } of partes){ const copia = (de, para, n) => { ids.forEach((i, j) => { for (let q = 0; q < n; q++) para.array[j*n + q] = de.array[i*n + q]; }); para.needsUpdate = true; }; if (mestre.instanceColor) copia(mestre.instanceColor, m.instanceColor, 3); for (const n of porInst) copia(G.attributes[n], m.geometry.attributes[n], G.attributes[n].itemSize); }
  }
  sincronizar(); return { sincronizar, partes };
}

// Junta malhas paradas de mesmo material em uma so. Devolve a lista resultante.
export function fundir(lista, pai){
  const grupos = new Map(), fica = [];
  for (const o of lista){
    const mt = o.material; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(mt) || mt.transparent || o.children.length || !o.visible || o.renderOrder || o.parent !== pai || o.userData.solto){ fica.push(o); continue; }
    o.updateMatrix(); if (o.matrix.determinant() < 0){ fica.push(o); continue; } const k = [mt.uuid, o.castShadow, o.receiveShadow, o.layers.mask, !!o.geometry.index, Object.keys(o.geometry.attributes).sort().join()].join('|'); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(o);
  }
  for (const g of grupos.values()){
    if (g.length < 2){ fica.push(...g); continue; } const geo = mergeGeometries(g.map(o => o.geometry.clone().applyMatrix4(o.matrix))); if (!geo){ fica.push(...g); continue; }
    const m = new THREE.Mesh(geo, g[0].material); m.castShadow = g[0].castShadow; m.receiveShadow = g[0].receiveShadow; m.layers.mask = g[0].layers.mask; for (const o of g) pai.remove(o); pai.add(m); fica.push(m);
  }
  return fica;
}
// Sombra do corpo: as cinco pecas viram uma malha so, visivel apenas para as luzes (camada 3).
export const SO_SOMBRA = 3; let profundidade = null;      // material de sombra so dos corpos: nao fica alternando com o das pecas paradas
export function sombraUnica(modelo, nomes){
  const p = []; modelo.traverse(o => { if (o.isSkinnedMesh && nomes.includes(o.name) && o.castShadow) p.push(o); }); if (p.length < 2) return null;
  const g = mergeGeometries(p.map(o => { const n = new THREE.BufferGeometry(); n.setIndex(o.geometry.index); for (const a of ['position', 'skinIndex', 'skinWeight']) { const t = o.geometry.attributes[a]; n.setAttribute(a, t.isInterleavedBufferAttribute ? deinterleaveAttribute(t) : t); } return n; })); if (!g) return null;
  const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()); m.name = 'Sombra'; m.bind(p[0].skeleton, p[0].bindMatrix); m.boundingSphere = p[0].boundingSphere; m.castShadow = true; m.customDepthMaterial = profundidade ||= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.layers.set(SO_SOMBRA); p[0].parent.add(m); for (const o of p) o.castShadow = false; return m;
}
export function sombrasPorCamada(renderer){ const S = renderer.shadowMap, r = S.render; S.render = (luzes, cena, camera) => { camera.layers.enable(SO_SOMBRA); r.call(S, luzes, cena, camera); camera.layers.disable(SO_SOMBRA); }; }
export function congelar(raiz, menos = []){ raiz.traverse(o => { if (menos.includes(o)) return; o.updateMatrix(); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; }); }

// ruido 3D pronto em textura: a nevoa consulta em vez de recalcular dezenas de vezes por pixel
export function texturaRuido3D(){ const n = 64, d = new Uint8Array(n*n*n); let s = 987654321; for (let i = 0; i < d.length; i++){ s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = s >>> 24; } const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
