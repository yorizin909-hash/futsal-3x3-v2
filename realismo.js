// Imagem final: reflexo real no piso, luz ambiente medida na propria arena, brilho dos refletores e acabamento de camera.
import * as THREE from 'three';
import { EffectComposer } from './lib/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './lib/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './lib/postprocessing/OutputPass.js';
import { ShaderPass } from './lib/postprocessing/ShaderPass.js';

export const REFLETE = 1;                                     // camada dos objetos que aparecem no reflexo do piso
export const refletir = o => o.traverse(x => { if (x.isMesh) x.layers.enable(REFLETE); });

export function criarRealismo({ renderer, scene, camera, piso, leve }){
  // luz ambiente: fotografa a arena em 360 graus e usa a foto para iluminar e refletir em tudo
  let amb = null;
  function medirAmbiente(){
    const alvo = new THREE.WebGLCubeRenderTarget(leve ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: false }), cubo = new THREE.CubeCamera(0.2, 120, alvo); cubo.position.set(0, 2.4, 0);
    const antigo = scene.environment; scene.environment = null; cubo.update(renderer, scene); const pm = new THREE.PMREMGenerator(renderer), novo = pm.fromCubemap(alvo.texture); pm.dispose(); alvo.dispose();
    scene.environment = novo.texture; amb?.dispose(); amb = novo; if (antigo && antigo !== novo.texture) antigo.dispose?.();
  }
  if (leve) return { medirAmbiente, desenhar: () => renderer.render(scene, camera), tamanho(){} };

  // espelho do piso (plano y = 0)
  const espelho = new THREE.PerspectiveCamera(), rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 2 });
  const uM = { value: new THREE.Matrix4() }, uR = { value: rt.texture }, uF = { value: 1 }, dir = new THREE.Vector3(), cima = new THREE.Vector3();
  piso.material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uM, uR, uF });
    s.vertexShader = 'uniform mat4 uM; varying vec4 vEsp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvEsp = uM*modelMatrix*vec4(position, 1.0);');
    s.fragmentShader = 'uniform sampler2D uR; uniform float uF; varying vec4 vEsp;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 uvE = vEsp.xy/vEsp.w + (normal.xy - nonPerturbedNormal.xy)*0.07;
      float foco = roughnessFactor*6.0, fr = 0.05 + 0.75*pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.2);
      vec3 refl = (textureLod(uR, uvE, foco).rgb*2.0 + textureLod(uR, uvE + vec2(0.0, 0.006), foco + 1.0).rgb + textureLod(uR, uvE - vec2(0.0, 0.006), foco + 1.0).rgb)*0.25;
      outgoingLight += min(refl, vec3(6.0))*fr*(1.0 - roughnessFactor*0.8)*uF;
      #include <opaque_fragment>`);
  };
  piso.material.needsUpdate = true;
  function refletirPiso(){
    camera.updateMatrixWorld(); const e = camera.matrixWorld.elements; dir.set(-e[8], e[9], -e[10]); cima.set(e[4], -e[5], e[6]).negate();
    espelho.position.set(e[12], -e[13], e[14]); espelho.up.copy(cima); espelho.lookAt(dir.add(espelho.position)); espelho.projectionMatrix.copy(camera.projectionMatrix); espelho.projectionMatrixInverse.copy(camera.projectionMatrixInverse); espelho.updateMatrixWorld(); espelho.layers.set(REFLETE);
    uM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(espelho.projectionMatrix).multiply(espelho.matrixWorldInverse);
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, espelho); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto;
  }

  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 }));
  comp.addPass(new RenderPass(scene, camera)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.55, 1.05)); comp.addPass(new OutputPass());
  const lente = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uP: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT; uniform vec2 uP;
      float alea(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT)*43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; vec3 b = (texture2D(tDiffuse, vUv + vec2(uP.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(uP.x, 0.0)).rgb + texture2D(tDiffuse, vUv + vec2(0.0, uP.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uP.y)).rgb)*0.25;
        c += (c - b)*0.22; float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.12); c = mix(c, c*c*(3.0 - 2.0*c), 0.28);
        float d = distance(vUv, vec2(0.5)); c *= 1.0 - smoothstep(0.42, 0.95, d)*0.34; c += (alea(vUv*vec2(913.0, 717.0)) - 0.5)*0.022; gl_FragColor = vec4(c, 1.0); }` });
  comp.addPass(lente);
  function tamanho(){ const w = innerWidth, h = innerHeight, r = renderer.getPixelRatio(); comp.setPixelRatio(r); comp.setSize(w, h); rt.setSize(Math.max(8, w*r/2 | 0), Math.max(8, h*r/2 | 0)); lente.uniforms.uP.value.set(1/(w*r), 1/(h*r)); }
  tamanho();
  // qualidade automatica: se a placa de video nao acompanhar, alivia aos poucos em vez de travar
  let nivel = 0, antes = 0, soma = 0, n = 0;
  function medirRitmo(){
    const t = performance.now(), d = t - antes; antes = t; if (d > 400 || document.hidden){ soma = n = 0; return; }
    soma += d; if (++n < 75) return; const media = soma/n; soma = n = 0; if (media < 27 || nivel >= 3) return;
    nivel++; if (nivel === 1){ renderer.setPixelRatio(Math.min(1, renderer.getPixelRatio())); tamanho(); }
    if (nivel === 2){ uF.value = 0; scene.traverse(o => { if (o.isDirectionalLight && o.shadow.radius === 7) o.castShadow = false; }); }
  }
  return { medirAmbiente, tamanho, get nivel(){ return nivel; }, ritmo: medirRitmo, desenhar(){
    medirRitmo(); if (nivel < 2) refletirPiso();
    if (nivel < 3){ lente.uniforms.uT.value = performance.now() % 1000/100; comp.render(); } else renderer.render(scene, camera);
  } };
}
