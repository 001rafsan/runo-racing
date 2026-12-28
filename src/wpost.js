// The picture of the wild drives on a computer. The world is drawn into a compact HDR picture of adjustable size; one last
// pass brings it to the full size of the screen: sharp upscaling, glow of bright things, pull of speed, film tones.
import * as THREE from 'three';
import { held, jpeg, frameOf } from './photo.js';
const HDR = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function picture(A, { exposure = 1, bloom = [.2, 1, 1], samples = 2, goal = 20.5, low = .8, shadow = 2048, more = 1 } = {}) {
  const r = A.renderer, top = Math.min(devicePixelRatio * more, 1.75 * more), res = new THREE.Vector2(1, 1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = exposure; r.shadowMap.type = THREE.PCFShadowMap; A.sun.shadow.mapSize.setScalar(shadow);
  const rt = new THREE.WebGLRenderTarget(4, 4, { ...HDR, depthBuffer: true, samples }), N = 4, dn = Array.from({ length: N }, () => new THREE.WebGLRenderTarget(4, 4, HDR)), up = Array.from({ length: N - 1 }, () => new THREE.WebGLRenderTarget(4, 4, HDR));
  const cam = new THREE.Camera(), S = new THREE.Scene(), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const quad = new THREE.Mesh(tri); quad.frustumCulled = false; S.add(quad);
  const mat = (u, f, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const on = { value: new THREE.Vector2(1, 1) }; // the part of the picture in use
  const first = mat({ p: { value: null }, d: { value: new THREE.Vector2() }, th: { value: bloom[2] }, on }, 'uniform sampler2D p; uniform vec2 d,on; uniform float th; varying vec2 u; vec3 g(vec2 o){ vec3 c=min(textureLod(p,min(u+o*d,1.-d)*on,0.).rgb,vec3(12.)); float m=max(c.r,max(c.g,c.b)); return c*(max(m-th,0.)/max(m,.001))/(1.+m*.35); } void main(){ gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.40,1.); }');
  const down = mat({ p: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D p; uniform vec2 d; varying vec2 u; vec3 g(vec2 o){ return textureLod(p,u+o*d,0.).rgb; } void main(){ gl_FragColor=vec4(g(vec2(0.))*.2+(g(vec2(-1.5,-.5))+g(vec2(.5,-1.5))+g(vec2(1.5,.5))+g(vec2(-.5,1.5)))*.2,1.); }');
  const join = mat({ p: { value: null }, q: { value: null }, d: { value: new THREE.Vector2() }, k: { value: bloom[1] } }, 'uniform sampler2D p,q; uniform vec2 d; uniform float k; varying vec2 u; vec3 g(vec2 o){ return textureLod(p,u+o*d,0.).rgb; } void main(){ vec3 s=(g(vec2(-1.,0.))+g(vec2(1.,0.))+g(vec2(0.,1.))+g(vec2(0.,-1.)))*.125+(g(vec2(-.7,-.7))+g(vec2(.7,-.7))+g(vec2(-.7,.7))+g(vec2(.7,.7)))*.125; gl_FragColor=vec4(textureLod(q,u,0.).rgb+s*k,1.); }');
  // k: pull of speed, w: under water, sh: sharpness
  const U = { p: { value: rt.texture }, b: { value: up[0].texture }, z: { value: new THREE.Vector2() }, amt: { value: bloom[0] }, on, k: { value: 0 }, w: { value: 0 }, t: { value: 0 }, c: { value: new THREE.Vector2(.5, .54) }, sh: { value: .5 }, sun: { value: new THREE.Vector3(.5, .5, 0) }, sunC: { value: new THREE.Color(1, .9, .75) }, rn: { value: 0 }, ca: { value: 0 }, hz: { value: new THREE.Vector3(.5, .3, 0) } };
  const last = mat(U, `uniform sampler2D p,b; uniform vec2 z,c,on; uniform float amt,k,w,t,sh,rn,ca; uniform vec3 sun,sunC,hz; varying vec2 u;
    float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    // drops on the glass: they sit, grow, some run down
    vec2 lens(vec2 p,float n){ vec2 q=p*n, i=floor(q), f=fract(q)-.5; float r=h1(i), a=fract(r*9.+t*(.10+.22*r)); vec2 o=(vec2(h1(i+3.1),h1(i+7.7))-.5)*.62; o.y+=.25*step(.7,r)*(.5-a*a*1.6); vec2 d=(f-o)*vec2(1.,mix(1.,.72,step(.7,r))); float R=(.04+.11*h1(i+11.3))*step(1.-rn*.5,h1(i+5.9))*smoothstep(0.,.06,a)*smoothstep(1.,.7,a); return R>.001?d/n*smoothstep(R,R*.45,length(d)):vec2(0.); }
    vec3 T(vec2 g){ vec3 x=min(textureLod(p,min(g,1.-.5/z)*on,0.).rgb,vec3(9.)); return x/(1.+max(x.r,max(x.g,x.b))); }
    void main(){ vec2 e=u-c, g=u; float r=dot(e,e), q=k*smoothstep(.03,.42,r); if(w>0.) g+=w*vec2(sin(u.y*21.+t*3.),cos(u.x*17.+t*2.4))*.006; vec3 s; float as=z.x/z.y;
      if(rn>.01){ vec2 p=u*vec2(as,1.); vec2 d=lens(p,6.)+lens(p+3.7,13.); g-=d*vec2(1./as,1.)*2.4; g=clamp(g,.002,.998); }
      if(hz.z>.01){ vec2 d=(u-hz.xy)*vec2(as,1.); float q_=hz.z*exp(-dot(d*vec2(6.5,4.2),d*vec2(6.5,4.2))); g+=q_*vec2(sin(u.y*210.-t*26.)+sin(u.y*121.+u.x*60.+t*19.),cos(u.x*170.+t*23.))*.0017; }
      if(q>.0035){ s=vec3(0.); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); for(int i=0;i<6;i++){ float f=(float(i)+n)/6.; s+=T(g-e*q*f)*mix(vec3(1.),vec3(2.*f,1.,2.-2.*f),ca); } s/=6.; }
      else { // smooth curve through the neighbouring pixels, then a little sharper than it came, never beyond its surroundings
        vec2 px=1./z, a=g*z, o=floor(a-.5)+.5, f=a-o, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), wm=w1+w2, m=(o+w2/wm)*px, l=(o-1.)*px, h=(o+2.)*px;
        vec3 mm=T(m), lm=T(vec2(l.x,m.y)), hm=T(vec2(h.x,m.y)), ml=T(vec2(m.x,l.y)), mh=T(vec2(m.x,h.y)); float a0=wm.x*wm.y,a1=w0.x*wm.y,a2=w3.x*wm.y,a3=wm.x*w0.y,a4=wm.x*w3.y; s=(mm*a0+lm*a1+hm*a2+ml*a3+mh*a4)/(a0+a1+a2+a3+a4);
        vec3 lo=min(mm,min(min(lm,hm),min(ml,mh))), hi=max(mm,max(max(lm,hm),max(ml,mh))); s=clamp(s+(s-(lm+hm+ml+mh)*.25)*sh,lo*.88,hi*1.06+.002); }
      s/=max(1.-max(s.r,max(s.g,s.b)),.09); s+=textureLod(b,g,0.).rgb*amt;
      // light that comes past trees and roofs, and the small ghosts it leaves in the lens
      if(sun.z>.01){ vec2 dv=sun.xy-u; vec3 ra=vec3(0.); float n=h1(gl_FragCoord.xy+t); for(int i=0;i<9;i++){ float f=(float(i)+n)/9.; ra+=min(textureLod(b,u+dv*f*.92,0.).rgb,vec3(3.))*(1.-f*.7); } s+=ra*(1./9.)*sun.z*.30*sunC/(1.+dot(dv,dv)*2.2); float vis=smoothstep(.15,1.2,dot(textureLod(b,sun.xy,0.).rgb,vec3(.34)))*sun.z; if(vis>.01){ vec2 ax=vec2(.5)-sun.xy; for(int i=0;i<4;i++){ float m=float(i), sz=.035+.03*mod(m*2.,3.); vec2 d=(u-sun.xy-ax*(.75+m*.42))*vec2(as,1.); float l=length(d)/sz; s+=vis*(smoothstep(1.,.86,l)*.018+smoothstep(.16,.0,abs(l-.95))*.022)*mix(vec3(1.,.72,.4),vec3(.45,.7,1.),fract(m*.37+.1)); } vec2 d=(u-sun.xy)*vec2(as,1.); s+=vis*sunC*.10*exp(-abs(d.y)*70.)*exp(-abs(d.x)*3.2); } } float v=1.-.34*smoothstep(.16,.62,r); gl_FragColor=vec4(max(s*v,0.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(41.31,289.1)))*43758.5453)-.5)/255.;
    }`, { toneMapped: true });
  // the shaders of these passes are made at once, in the background
  { r.setRenderTarget(rt); for (const m of [first, down, join]) { quad.material = m; r.compile(S, cam); } r.setRenderTarget(null); quad.material = last; r.compile(S, cam); }
  const savers = []; let ratio = Math.min(top, 1.25), slow = 0, fast = 0, avg = 16, hold = false, W = 2, H = 2;
  const pass = (m, to) => { quad.material = m; r.setRenderTarget(to); r.render(S, cam); };
  // a smaller picture uses a corner of the same memory, so nothing has to be made anew when it grows
  let ease = 1, frozen = false; const part = () => { const w = Math.round(rt.width * ease), h = Math.round(rt.height * ease); rt.viewport.set(0, 0, w, h); rt.scissor.set(0, 0, w, h); on.value.set(w / rt.width, h / rt.height); res.set(w, h); U.z.value.set(w, h); };
  const inner = () => { const w = Math.round(W * ratio), h = Math.round(H * ratio); rt.setSize(w, h); part(); let a = w >> 1, b = h >> 1; for (let i = 0; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); dn[i].setSize(a, b); if (i < N - 1) up[i].setSize(a, b); } };
  const size = (w = innerWidth, h = innerHeight) => { W = w; H = h; r.setPixelRatio(top); r.setSize(w, h, false); inner(); };
  // a large still is drawn strip by strip, so that no single job is too long for the graphics card
  const strips = () => { const n = Math.ceil(rt.width * rt.height / 4.2e6), gl = r.getContext(); rt.scissorTest = true; for (let i = 0; i < n; i++) { const y = Math.floor(rt.height * i / n); rt.scissor.set(0, y, rt.width, Math.floor(rt.height * (i + 1) / n) - y); r.setRenderTarget(rt); r.render(A.scene, A.camera); r.shadowMap.autoUpdate = false; gl.flush(); } rt.scissorTest = false; rt.scissor.set(0, 0, rt.width, rt.height); r.setRenderTarget(rt); };
  const drops = k => A.scene.traverse(o => { const u = o.isPoints && o.material.uniforms, h = u && (u.h || u.uH); if (h) h.value *= k; }); // rain, spray and petals keep their size in the picture
  async function shot(side) {
    const gl = r.getContext(), c = r.domElement, old = [W, H, ratio, ease], [w, h] = frameOf(c, side); if (side > r.capabilities.maxTextureSize) return null; gl.getError(); frozen = true;
    try { r.setPixelRatio(1); r.setSize(w, h, false); W = w; H = h; ratio = ease = 1; const k0 = res.y; inner(); drops(res.y / k0); draw(); drops(k0 / res.y); return held(gl, c, w, h) ? { blob: await jpeg(c), w, h } : null; } finally { frozen = false; [, , ratio, ease] = old; size(old[0], old[1]); }
  }
  function draw() {
    const cl = r.autoClear, sh = r.shadowMap.autoUpdate; r.setRenderTarget(rt); if (frozen) strips(); else r.render(A.scene, A.camera); r.autoClear = false; r.shadowMap.autoUpdate = false;
    first.uniforms.p.value = rt.texture; first.uniforms.d.value.set(1 / res.x, 1 / res.y); pass(first, dn[0]); for (let i = 1; i < N; i++) { down.uniforms.p.value = dn[i - 1].texture; down.uniforms.d.value.set(1 / dn[i - 1].width, 1 / dn[i - 1].height); pass(down, dn[i]); }
    for (let i = N - 2; i >= 0; i--) { const s = i === N - 2 ? dn[N - 1] : up[i + 1]; join.uniforms.p.value = s.texture; join.uniforms.q.value = dn[i].texture; join.uniforms.d.value.set(1.4 / s.width, 1.4 / s.height); pass(join, up[i]); }
    pass(last, null); r.autoClear = cl; r.shadowMap.autoUpdate = sh;
  }
  if (import.meta.env?.DEV) globalThis.DR = draw;
  A.setRender(dt => { if (frozen) return; draw(); if (hold || ease < 1) return; avg += (dt * 1000 - avg) * .05; if (avg > goal) { slow += dt; fast = 0; } else if (avg < goal * .84) { fast += dt; slow = 0; } else slow = fast = 0; // fewer inner pixels when slow, more when there is time to spare; the screen itself stays sharp
    if (slow > 1.3) { slow = 0; if (savers.length) savers.shift()(); else if (ratio > low) { ratio = Math.max(low, ratio * .88); inner(); } } if (fast > 9 && ratio < top * .99 && !document.hidden) { fast = 0; ratio = Math.min(top, ratio * 1.07); inner(); } }, size);
  return { touch: false, lite: false, savers, U, res, lock(v) { ratio = v; hold = true; inner(); }, soft(on) { const e = +on === on ? on : on ? .66 : 1; avg = 16; slow = fast = 0; if (e !== ease) { ease = e; part(); } }, still() { avg = 16; slow = fast = 0; }, get ms() { return avg; }, get ratio() { return ratio; }, draw, shot,
    dispose() { for (const x of [rt, ...dn, ...up]) x.dispose(); for (const m of [first, down, join, last]) m.dispose(); tri.dispose(); },
    async prepare(more = []) { r.setRenderTarget(rt); const all = []; try { all.push(r.compileAsync(A.scene, A.camera)); for (const [s, c] of more) all.push(r.compileAsync(s, c)); } finally { r.setRenderTarget(null); } await Promise.race([Promise.all(all).catch(() => {}), new Promise(f => setTimeout(f, 9000))]); A.reveal(); } };
}

// Before a world is shown: every shader is asked for at once and made in the background (also those of the shadows), then a
// few things at a time are really drawn once, seen or not. Whatever turns up later is already known to the graphics card.
export async function rehearse(A, FX, step, MR) {
  const { scene, camera } = A; if (!FX.draw) { await FX.prepare(); return; }
  const sh = new THREE.Scene(), std = new Set(); scene.traverse(o => { if (!o.isMesh || !o.castShadow) return; const m = [].concat(o.material)[0], c = o.customDepthMaterial, k = (o.isInstancedMesh ? 'i' : 'm') + (c ? c.uuid : m.side) + (m.alphaToCoverage ? 'a' : '') + (m.alphaTest ? m.uuid : ''); if (std.has(k)) return; std.add(k); const d = c || new THREE.MeshDepthMaterial(); d.side = m.shadowSide ?? { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide }[m.side]; if (c || m.alphaTest) { d.map = m.map; d.alphaTest = m.alphaToCoverage ? .5 : m.alphaTest; } sh.add(o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, d, 1) : new THREE.Mesh(o.geometry, d)); });
  await FX.prepare([[sh, camera]]); await step(null);
  const seen = new Set(), L = [], mask = camera.layers.mask, old = [], B = 30; scene.traverse(o => { if (o.isLight) { o.layers.enable(B); return; } if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return; const k = [].concat(o.material)[0].uuid + (o.isInstancedMesh ? 'i' : '') + (o.instanceColor ? 'c' : '') + o.receiveShadow + o.castShadow + Object.keys(o.geometry.attributes).join(); if (!seen.has(k)) { seen.add(k); L.push(o); } });
  for (let i = 0; i < L.length; i += 2) { const part = L.slice(i, i + 2); old.length = 0; camera.layers.set(B); for (const o of part) { o.layers.enable(B); old.push([o, 'frustumCulled', o.frustumCulled]); o.frustumCulled = false; if (o.isInstancedMesh) { old.push([o, 'count', o.count]); o.count = Math.min(o.count, 2); } for (let p = o; p; p = p.parent) if (!p.visible) { old.push([p, 'visible', false]); p.visible = true; } } try { FX.draw(); for (const o of part) if (!(o.layers.mask & 1)) o.layers.disable(B); if (part.some(o => o.layers.mask & 1)) MR?.warm(camera, B); } finally { for (const [o, k, v] of old) o[k] = v; for (const o of part) o.layers.disable(B); camera.layers.mask = mask; } await step(null); }
}
