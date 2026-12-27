// Shade that is worked out once for the whole course: every plant throws its shape along the sun onto a map of the world
// (red), and straight down for the dark foot of the greenery (green). Ground, road and plants read it everywhere.
import * as THREE from 'three';
import { settle } from './wsky.js';
// what the weather is doing, shared by cars, road and houses: how wet, how hard it rains, time, how dark (lamps on)
export const WEATHER = { wet: { value: 0 }, rain: { value: 0 }, wt: { value: 0 }, night: { value: 0 } };
export const SHADE = 'uniform sampler2D shd; uniform vec4 shB; float sunK=1.; vec2 shade(vec2 p){ return texture2D(shd,(p-shB.xy)/shB.zw).rg; }';
// relief out of the brightness of a picture, without another picture
const PAR = '#include <clipping_planes_pars_fragment>'; export const bumpy = s => { s.fragmentShader = s.fragmentShader.replace(PAR, PAR + '\n' + BUMP); };
const BUMP = 'vec3 relief(vec3 N,float h,float k){ vec3 a=dFdx(-vViewPosition), b=dFdy(-vViewPosition), r1=cross(b,N), r2=cross(N,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*k; return normalize(abs(d)*N-g); }';
const hook = 'getDirectionalLightInfo( directionalLight, directLight );'; export const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(hook, hook + '\n\t\tdirectLight.color *= sunK;');
export const white = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
export async function sunMap(r, parts, land, dir, { lite = false, atlas, near, rest = async () => {} } = {}) {
  const B = land.box, n = Math.min(lite ? 1024 : 4096, 2 ** Math.ceil(Math.log2(Math.max(B.z, B.w) / .85))), rt = new THREE.WebGLRenderTarget(n, n, { format: THREE.RGFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: lite ? 2 : 4 });
  const U = { B: { value: B }, L: { value: new THREE.Vector2() }, map: { value: atlas }, c: { value: new THREE.Vector3() }, solid: { value: 0 } }, m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, vertexShader: 'uniform vec4 B; uniform vec2 L; varying vec2 u; void main(){ vec4 p=instanceMatrix*vec4(position,1.); p.xz-=L*(p.y-instanceMatrix[3].y); u=uv; gl_Position=vec4((p.xz-B.xy)/B.zw*2.-1.,0.,1.); }', fragmentShader: 'uniform sampler2D map; uniform vec3 c; uniform float solid; varying vec2 u; void main(){ if(solid<.5&&texture2D(map,u).a<.4) discard; gl_FragColor=vec4(c,1.); }' });
  const S = new THREE.Scene(), cam = new THREE.Camera(), was = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(), au = r.shadowMap.autoUpdate, ac = r.autoClear; for (const p of parts) if (p.userData.far !== 1) { const o = new THREE.InstancedMesh(p.geometry, m, 0); o.instanceMatrix = p.instanceMatrix; o.count = p.count; o.frustumCulled = false; o.userData.k = p.userData.wood ? 1 : p.userData.near ? 2 : 0; S.add(o); }
  r.setRenderTarget(rt); r.compile(S, cam); r.setRenderTarget(null); await settle(r); await rest(); r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.setClearColor(0xffffff, 1); r.clear(); r.autoClear = false;
  for (const down of [0, 1]) for (const k of near ? [0, 1, 2] : [0, 1]) { U.solid.value = k === 1 ? 1 : 0; U.map.value = k === 2 ? near : atlas; if (down) { U.L.value.set(0, 0); U.c.value.set(1, .80, 1); } else { const q = 1 / Math.max(.3, dir.y); U.L.value.set(dir.x * q, dir.z * q); U.c.value.set(k === 1 ? .35 : .58, 1, 1); } for (const o of S.children) o.visible = o.userData.k === k; r.render(S, cam); }
  r.setRenderTarget(null); r.setClearColor(was, al); r.autoClear = ac; r.shadowMap.autoUpdate = au; m.dispose(); return rt;
}
