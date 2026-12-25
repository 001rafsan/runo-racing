// The three skies: round pictures painted beforehand (clouds, far mountains); here the moon or the sun is added in full
// brightness, and the result serves as background, as light and in the mirror pictures.
import * as THREE from 'three';
export const GLSL_NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
export const MOOD = {
  inferno: { fog: '#3f2a48', near: 90, far: 2300, sun: '#cdbcff', sunI: 2.3, dir: [.52, .34, -.78], hemi: ['#a58ac8', '#54303a', 1.9], exp: .80, env: .60 },
  jungle: { fog: '#6f8f82', near: 3, far: 125, sun: '#dcefe4', sunI: 1.1, dir: [.2, .9, .3], hemi: ['#c4dccf', '#26342a', 1.7], exp: .92, env: .55 },
  lake: { fog: '#b4c6cd', near: 30, far: 1100, sun: '#fff2d8', sunI: 3.4, dir: [-.42, .40, .81], hemi: ['#cfe2f0', '#3c4a2c', 1.1], exp: .86, env: .7 },
};
// waits, without holding the page up, until every shader that was asked for is made
export const settle = async (r, max = 7000) => { const t = performance.now(); while (performance.now() - t < max && r.info.programs.some(p => !p.isReady())) await new Promise(f => setTimeout(f, 12)); };
export async function sky(renderer, key, pic, { size = 2048, rest = async () => {} } = {}) {
  const M = MOOD[key], rt = new THREE.WebGLRenderTarget(size, size / 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); rt.texture.mapping = THREE.EquirectangularReflectionMapping; rt.texture.wrapS = THREE.RepeatWrapping;
  const SUN = { inferno: 'c+=vec3(.75,.82,1.)*(smoothstep(.99955,.9997,g)*4.+pow(g,180.)*.30+pow(g,14.)*.08);', jungle: '', lake: 'c+=vec3(1.,.93,.80)*(smoothstep(.9990,.9996,g)*12.+pow(g,240.)*1.6+pow(g,20.)*.34+pow(g,5.)*.14)*step(0.,d.y);' }[key];
  const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { L: { value: new THREE.Vector3(...M.dir).normalize() }, p: { value: pic } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u; uniform vec3 L; uniform sampler2D p; void main(){ float a=(u.x-.5)*6.2831853, e=(u.y-.5)*3.14159265; vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)); float g=max(dot(d,L),0.); vec3 c=pow(texture2D(p,u).rgb,vec3(2.2))*2.; ${SUN} gl_FragColor=vec4(c,1.); }` });
  const s = new THREE.Scene(), cam = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); const pm = await primeEnv(renderer);
  renderer.initTexture(pic); await rest(); renderer.setRenderTarget(rt); renderer.compile(s, cam); renderer.setRenderTarget(null); await settle(renderer); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(s, cam); renderer.setRenderTarget(null); renderer.toneMapping = tm;
  await rest(); const env = pm.fromEquirectangular(rt.texture); pm.dispose(); q.geometry.dispose(); m.dispose(); return { map: rt.texture, env: env.texture, mood: M, dispose() { rt.dispose(); env.dispose(); } };
}

// the shaders of the soft light, made in the background before somebody needs them at once
export async function primeEnv(renderer) { const pm = new THREE.PMREMGenerator(renderer), g = pm._cubeMapGenerator, t = new THREE.DataTexture(new Uint8Array(32), 4, 2); t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true; if (g?.render && g._boxMesh) { const real = g.render; g.render = (rt, lod, mat) => { g._boxMesh.material = mat; renderer.setRenderTarget(rt, 0, lod); renderer.compile(g._boxMesh, g._cubeCamera.children[0]); renderer.setRenderTarget(null); }; try { pm.fromEquirectangular(t).dispose(); } catch { /* another version of three: it will simply be made later */ } finally { g.render = real; } await settle(renderer); } t.dispose(); return pm; }
