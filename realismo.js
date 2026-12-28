// Imagem final: reflexo real no piso, luz ambiente medida na propria arena, brilho dos refletores e acabamento de camera.
import * as THREE from 'three';
import { EffectComposer } from './lib/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './lib/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './lib/postprocessing/OutputPass.js';
import { ShaderPass } from './lib/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from './lib/postprocessing/Pass.js';

export const REFLETE = 1;                                     // camada dos objetos que aparecem no reflexo do piso
export const refletir = o => o.traverse(x => { if (x.isMesh) x.layers.enable(REFLETE); });

// ---------- atmosfera: luz dos refletores espalhada na nevoa do ginasio (raio a raio) + sombra de contato entre superficies ----------
class Atmosfera extends Pass {
  constructor(camera){
    super(); this.camera = camera; this.meia = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType });
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.u = { tProf: { value: null }, uIP: { value: new THREE.Matrix4() }, uCM: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uT: { value: 0 }, uE: { value: 0 }, uFora: { value: 0 }, uTam: { value: new THREE.Vector2() } };
    this.marcha = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tProf; uniform mat4 uIP, uCM, uP; uniform float uT, uE, uFora; uniform vec2 uTam;
      vec3 vista(vec2 uv){ vec4 q = uIP*vec4(vec3(uv, texture2D(tProf, uv).r)*2.0 - 1.0, 1.0); return q.xyz/q.w; }
      float h(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
      float ruido(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float alea(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      vec3 facho(vec3 p, vec3 rd, float lado, float z){                         // um refletor: cone, queda com a distancia e fase de Mie
        vec3 l = p - vec3(lado*9.0, 17.5, z); float d = length(l); vec3 n = l/max(d, 0.001); float c = dot(n, vec3(-lado*0.343, -0.939, 0.0));
        float g = 0.62, mu = dot(-n, rd), fase = (1.0 - g*g)/pow(1.0 + g*g + 2.0*g*mu, 1.5)*0.25; return vec3(1.0, 0.93, 0.82)*smoothstep(0.86, 0.985, c)*fase/(1.0 + d*d*0.018);
      }
      void main(){
        vec3 pv = vista(vUv); float dist = min(length(pv), 95.0); vec3 ro = uCM[3].xyz, rd = normalize(mat3(uCM)*pv);
        const int N = 44; float passo = dist/float(N), t = passo*alea(gl_FragCoord.xy + fract(uT)*61.0); vec3 soma = vec3(0.0), T = vec3(1.0);
        vec3 bR = vec3(0.0011, 0.0019, 0.0036); float bM = 0.0042;              // Rayleigh (azulado) e Mie (poeira)
        for (int i = 0; i < N; i++){
          vec3 p = ro + rd*t; t += passo; if (p.y > 21.0) continue;
          float dens = (0.45 + 0.9*ruido(p*vec3(0.22, 0.3, 0.22) + vec3(uT*0.12, -uT*0.03, uT*0.07)) + 0.35*ruido(p*0.9 + uT*0.15))*mix(1.25, 0.75, clamp(p.y/20.0, 0.0, 1.0));
          float k = clamp(floor((p.z + 25.0)/5.0), 0.0, 9.0)*5.0 - 25.0; vec3 L = facho(p, rd, 1.0, k) + facho(p, rd, 1.0, k + 5.0) + facho(p, rd, -1.0, k) + facho(p, rd, -1.0, k + 5.0);
          vec3 amb = vec3(0.10, 0.14, 0.21) + vec3(0.16, 0.2, 0.3)*exp(-abs(p.y - 7.2)*0.6)*0.4;
          amb = mix(amb, vec3(0.17, 0.13, 0.12)*exp(-p.y*0.09), uFora); vec3 S = (L*(1.0 - uFora)*(34.0 + 30.0*uE)*(bM + bR) + amb*(bM + bR*1.6)*1.5)*dens; soma += T*S*passo*0.055; T *= exp(-(bM*0.5 + bR)*dens*passo);
        }
        float ao = 1.0;                                                        // oclusao: 14 amostras no hemisferio da superficie
        if (-pv.z < 60.0){ vec3 dx = dFdx(pv), dy = dFdy(pv), nn = normalize(cross(dx, dy)); float raio = 0.55, a0 = alea(gl_FragCoord.yx)*6.283, soma2 = 0.0;
          for (int i = 0; i < 14; i++){ float f = (float(i) + 0.5)/14.0, a = a0 + float(i)*2.399, z = 1.0 - f*0.9, r = sqrt(1.0 - z*z); vec3 s = vec3(cos(a)*r, sin(a)*r, z); vec3 tg = normalize(abs(nn.y) < 0.9 ? cross(nn, vec3(0,1,0)) : cross(nn, vec3(1,0,0))), bt = cross(nn, tg);
            vec3 q = pv + nn*0.03 + (tg*s.x + bt*s.y + nn*s.z)*raio*mix(0.15, 1.0, f*f); vec4 c = uP*vec4(q, 1.0); vec2 uvS = c.xy/c.w*0.5 + 0.5; float zR = vista(uvS).z, dz = zR - q.z; soma2 += step(0.02, dz)*smoothstep(1.0, 0.0, dz/raio*0.7); }
          ao = 1.0 - soma2/14.0; ao = mix(ao*ao, 1.0, smoothstep(35.0, 60.0, -pv.z)); }
        gl_FragColor = vec4(soma, ao);
      }` }));
    this.junta = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tCor: { value: null }, tMeia: { value: this.meia.texture }, tProf: this.u.tProf, uTam: this.u.uTam, uIP: this.u.uIP }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tCor, tMeia, tProf; uniform vec2 uTam; uniform mat4 uIP;
      float z(vec2 uv){ vec4 q = uIP*vec4(vec3(uv, texture2D(tProf, uv).r)*2.0 - 1.0, 1.0); return q.z/q.w; }
      void main(){ float z0 = z(vUv), pt = 0.0; vec4 s = vec4(0.0); for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++){ vec2 u = vUv + vec2(i, j)/uTam; float p = exp(-float(i*i + j*j)*0.22)/(0.03 + abs(z(u) - z0)/max(1.0, -z0*0.05)); s += texture2D(tMeia, u)*p; pt += p; } s /= pt;
        vec4 c = texture2D(tCor, vUv); float d = min(-z0, 95.0); vec3 T = exp(-vec3(0.0010, 0.0013, 0.0020)*d); float claro = smoothstep(1.0, 2.0, max(c.r, max(c.g, c.b))); gl_FragColor = vec4(c.rgb*mix(s.a, 1.0, claro)*T + s.rgb, 1.0); }` }));
  }
  setSize(w, h){ const a = Math.max(4, w/2 | 0), b = Math.max(4, h/2 | 0); this.meia.setSize(a, b); this.u.uTam.value.set(a, b); }
  render(renderer, escreve, le){
    const c = this.camera, u = this.u; u.tProf.value = le.depthTexture; u.uIP.value.copy(c.projectionMatrixInverse); u.uCM.value.copy(c.matrixWorld); u.uP.value.copy(c.projectionMatrix); u.uT.value = performance.now()/1000 % 1000;
    renderer.setRenderTarget(this.meia); this.marcha.render(renderer); this.junta.material.uniforms.tCor.value = le.texture; renderer.setRenderTarget(this.renderToScreen ? null : escreve); this.junta.render(renderer);
  }
}

export function criarRealismo({ renderer, scene, camera, piso, energia = () => 0, leve }){
  // luz ambiente: fotografa a arena em 360 graus e usa a foto para iluminar e refletir em tudo
  const fotos = {}; let usado = null;
  const usarAmbiente = nome => { if (fotos[nome]){ usado = nome; scene.environment = fotos[nome].texture; } };
  function medirAmbiente(nome = 'dentro', z = 0){
    const alvo = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }), cubo = new THREE.CubeCamera(0.2, 120, alvo); cubo.position.set(0, 2.4, z);
    scene.environment = null; cubo.update(renderer, scene); const pm = new THREE.PMREMGenerator(renderer), novo = pm.fromCubemap(alvo.texture); pm.dispose(); alvo.dispose();
    fotos[nome]?.dispose(); fotos[nome] = novo; usarAmbiente(nome);
  }
  if (leve) return { medirAmbiente, desenhar: () => renderer.render(scene, camera), tamanho(){} };

  // espelho do piso (plano y = 0)
  const espelho = new THREE.PerspectiveCamera(), rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 2 });
  const uM = { value: new THREE.Matrix4() }, uR = { value: rt.texture }, uF = { value: 1 }, dir = new THREE.Vector3(), cima = new THREE.Vector3();
  const comReflexo = mat => { mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uM, uR, uF });
    s.vertexShader = 'uniform mat4 uM; varying vec4 vEsp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvEsp = uM*modelMatrix*vec4(position, 1.0);');
    s.fragmentShader = 'uniform sampler2D uR; uniform float uF; varying vec4 vEsp;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 uvE = vEsp.xy/vEsp.w + (normal.xy - nonPerturbedNormal.xy)*0.07;
      float foco = roughnessFactor*6.0, fr = 0.05 + 0.75*pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.2);
      vec3 refl = (textureLod(uR, uvE, foco).rgb*2.0 + textureLod(uR, uvE + vec2(0.0, 0.006), foco + 1.0).rgb + textureLod(uR, uvE - vec2(0.0, 0.006), foco + 1.0).rgb)*0.25;
      outgoingLight += min(refl, vec3(6.0))*fr*(1.0 - roughnessFactor*0.8)*uF;
      #include <opaque_fragment>`);
  }; mat.customProgramCacheKey = () => 'espelho'; mat.needsUpdate = true; return mat; };
  comReflexo(piso.material);
  function refletirPiso(){
    camera.updateMatrixWorld(); const e = camera.matrixWorld.elements; dir.set(-e[8], e[9], -e[10]); cima.set(e[4], -e[5], e[6]).negate();
    espelho.position.set(e[12], -e[13], e[14]); espelho.up.copy(cima); espelho.lookAt(dir.add(espelho.position)); espelho.projectionMatrix.copy(camera.projectionMatrix); espelho.projectionMatrixInverse.copy(camera.projectionMatrixInverse); espelho.updateMatrixWorld(); espelho.layers.set(REFLETE);
    uM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(espelho.projectionMatrix).multiply(espelho.matrixWorldInverse);
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, espelho); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto;
  }

  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 8, depthTexture: new THREE.DepthTexture(16, 16, THREE.UnsignedIntType) }));
  const atm = new Atmosfera(camera), brilho = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.34, 0.72, 1.0);
  comp.addPass(new RenderPass(scene, camera)); comp.addPass(atm); comp.addPass(brilho); comp.addPass(new OutputPass());
  const lente = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uP: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT; uniform vec2 uP;
      float alea(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT)*43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; vec3 b = (texture2D(tDiffuse, vUv + vec2(uP.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(uP.x, 0.0)).rgb + texture2D(tDiffuse, vUv + vec2(0.0, uP.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uP.y)).rgb)*0.25;
        c += (c - b)*0.22; float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.16)*vec3(0.965, 1.0, 1.045); c = mix(c, c*c*(3.0 - 2.0*c), 0.55);
        float d = distance(vUv, vec2(0.5)); c *= 1.0 - smoothstep(0.42, 0.95, d)*0.34; c += (alea(vUv*vec2(913.0, 717.0)) - 0.5)*0.022; gl_FragColor = vec4(c, 1.0); }` });
  comp.addPass(lente);
  function tamanho(){ const w = innerWidth, h = innerHeight, r = renderer.getPixelRatio(); comp.setPixelRatio(r); comp.setSize(w, h); rt.setSize(Math.max(8, w*r/2 | 0), Math.max(8, h*r/2 | 0)); lente.uniforms.uP.value.set(1/(w*r), 1/(h*r)); }
  tamanho();
  return { medirAmbiente, usarAmbiente, comReflexo, fora(v){ atm.u.uFora.value = v ? 1 : 0; usarAmbiente(v ? 'fora' : 'dentro'); }, tamanho, desenhar(){ const e = energia(); atm.u.uE.value = e; brilho.strength = 0.34 + e*0.16; lente.uniforms.uT.value = performance.now() % 1000/100; refletirPiso(); comp.render(); } };
}
