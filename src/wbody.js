// Four road cars out of one open-licence body: every design bends the panels its own way (bonnet, roof, tail, hips) and
// gets its own wheels, lights, wing and livery. The paint also knows about rain, dirt, scratches and dents.
import { GARAGE } from './garage.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './real.js';
import { tube, box } from './car.js';
import { WEATHER } from './wshade.js';
const { PI, sin, cos, abs, min, max, hypot, exp } = Math, clamp = (x, a, b) => min(b, max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bell = (x, c, w) => exp(-(((x - c) / w) ** 2));
// z runs from the tail (-1.92) to the nose (2.32); wheels sit at 1.486 and -1.314, arches must stay round, so length is
// only added or taken where there is no arch: the doors, the nose and the tail
const stretch = (z, { door = 0, nose = 0, tail = 0 }) => z + door * step(-.62, .80, z) + nose * step(1.95, 2.32, z) * (z > 1.95 ? 1 : 0) - tail * step(-1.74, -1.92, z);
export const DESIGNS = {
  // low wedge, golden wheels: the car of the first drive
  shark: { ...GARAGE.shark, color: '#7d0a14', second: '#0b0a0f', rim: '#b0742a', caliper: '#d01208', rims: 'star', light: 'Y', warp: null },
  // wide touring racer: long bonnet, big wing, splitter, stripes and a number
  tiger: { ...GARAGE.tiger, color: '#e4490c', second: '#10131a', rim: '#1b1d21', caliper: '#f2c21a', rims: 'spoke', light: 'bar4', num: '07', stripe: 1, wing: 'gt',
    warp: { door: .16, nose: .05, tail: .04, f: (x, y, z) => [x * (1 + .055 * bell(z, -1.35, .62) * step(1.0, .55, y) + .035 * bell(z, 1.6, .6) * step(.95, .5, y)), y + .035 * step(.80, 1.10, y) * bell(z, -.1, 1.1) + .03 * step(.55, .8, y) * step(.6, 1.7, z), z] } },
  // compact and upright with a round tail: a classic that likes corners
  doyel: { ...GARAGE.doyel, color: '#1d6b52', second: '#e9e4d6', rim: '#d9d6cc', caliper: '#8a1a12', rims: 'classic', light: 'ring', stripe: 2, wing: 'duck',
    warp: { door: -.16, nose: -.06, tail: -.02, f: (x, y, z) => { const up = step(.72, 1.14, y) * (.17 * bell(z, .02, .95) + .05 * step(-.6, -1.6, z)); return [x * (1 - .045 * step(.85, 1.15, y)), y + up + .035 * step(.5, .8, y), z]; } } },
  // long tail, closed wheels and a fin: made for the straight
  chitra: { ...GARAGE.chitra, color: '#c9ced6', second: '#1657c8', rim: '#c8ccd2', caliper: '#1657c8', rims: 'disc', light: 'line', stripe: 3, wing: 'fin',
    warp: { door: .06, nose: .10, tail: .42, f: (x, y, z) => [x * (1 - .06 * step(-1.7, -2.3, z)), y - .045 * step(.8, 1.15, y) * bell(z, .1, 1.3) + .02 * step(-1.5, -2.3, z) * step(.6, .8, y), z] } },
};
const at = (W, x, y, z) => { if (!W) return [x, y, z]; const p = W.f(x, y, z); return [p[0], p[1], stretch(z, W)]; };
// the panel in real metres, bent; the shading follows the bend
function bend(o, W) {
  const s = o.geometry, n = s.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new THREE.Vector3(), q = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), J = new THREE.Matrix3(), e = 1e-3;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(o.matrixWorld); q.fromBufferAttribute(s.attributes.normal, i).applyMatrix3(nm).normalize(); const a = at(W, v.x, v.y, v.z); P.set(a, i * 3); if (W) { const X = at(W, v.x + e, v.y, v.z), Y = at(W, v.x, v.y + e, v.z), Z = at(W, v.x, v.y, v.z + e); J.set((X[0] - a[0]) / e, (Y[0] - a[0]) / e, (Z[0] - a[0]) / e, (X[1] - a[1]) / e, (Y[1] - a[1]) / e, (Z[1] - a[1]) / e, (X[2] - a[2]) / e, (Y[2] - a[2]) / e, (Z[2] - a[2]) / e); q.applyMatrix3(J.invert().transpose()).normalize(); } N.set([q.x, q.y, q.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(s.index); return g;
}

// ------------------------------------------------------------------ paint
export { WEATHER };
export function paintwork({ color, second, stripe = 0, num = '', word = '' }) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: .55, roughness: .30, clearcoat: 1, clearcoatRoughness: .045, envMapIntensity: 1.55 }), U = { c2: { value: new THREE.Color(second) }, dmg: { value: new THREE.Vector4() }, dec: { value: null }, ...WEATHER };
  U.dec.value = paint(512, 256, (g, w, h) => { g.clearRect(0, 0, w, h); if (num) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(20, 28, 200, 200, 26); g.fill(); g.fillStyle = '#0c0d10'; g.font = 'italic 900 150px Arimo, Arial'; g.textAlign = 'center'; g.fillText(num, 116, 182); } g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = 'italic 900 58px Arimo, Arial'; g.fillText('RUNO', 262, 118); g.font = 'italic 700 34px Arimo, Arial'; g.fillText(word, 262, 164); });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP,oN; uniform vec4 dmg;\nfloat dn(vec3 p){ return sin(p.x*7.+p.z*3.)*sin(p.y*9.+p.z*5.)*.5+.5; }').replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position; oN=normal; { float f=smoothstep(1.3,2.3,position.z)*dmg.x+smoothstep(-1.1,-1.9,position.z)*dmg.y, l=smoothstep(.55,.95,position.x)*dmg.z+smoothstep(-.55,-.95,position.x)*dmg.w; float k=dn(position); transformed-=normal*(f*(.02+.085*k)+l*(.008+.045*k)); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 oP,oN; uniform vec3 c2; uniform vec4 dmg; uniform sampler2D dec; uniform float wet,rain,wt; float scr=0., drt=0.;
      float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
      vec2 bead(vec2 p,float n){ vec2 g=p*n, i=floor(g), f=fract(g)-.5; float r=h1(i), a=fract(r*7.+wt*(.05+.12*r)); vec2 o=vec2(r-.5,fract(r*13.)-.5)*.5, d=f-o; float R=(.10+.20*fract(r*31.))*step(.45,r)*smoothstep(0.,.15,a)*smoothstep(1.,.7,a); return d*smoothstep(R,R*.5,length(d))*step(.001,R)*4.; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ float ax=abs(oP.x), side=smoothstep(.45,.8,abs(oN.x)); ${stripe === 1 ? 'float st=smoothstep(.012,.0,abs(ax-.27)-.13)*(1.-side)*smoothstep(.45,.6,oP.y); float lo=smoothstep(.345,.325,oP.y-.10*smoothstep(.4,-1.4,oP.z));' : stripe === 2 ? 'float st=smoothstep(.012,.0,ax-.17)*(1.-side)*smoothstep(.4,.55,oP.y); float lo=side*smoothstep(.012,.0,abs(oP.y-.40)-.03);' : stripe === 3 ? 'float w3=oP.y-.58-.10*sin(oP.z*1.3+.6); float st=side*smoothstep(.012,.0,abs(w3)-.055)+smoothstep(.012,.0,abs(ax-.10)-.05)*(1.-side)*smoothstep(.5,.6,oP.y); float lo=smoothstep(.30,.28,oP.y);' : 'float st=0., lo=0.;'} diffuseColor.rgb=mix(diffuseColor.rgb,c2,clamp(st+lo,0.,1.));
        ${num ? 'if(side>.3){ vec2 q=vec2((oP.x>0.?-1.:1.)*(oP.z+.10)/1.05+.5,(oP.y-.42)/.525); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 t=texture2D(dec,q); diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,t.a*side); } }' : ''}
        float hit=smoothstep(1.2,2.2,oP.z)*dmg.x+smoothstep(-1.,-1.8,oP.z)*dmg.y+smoothstep(.5,.85,oP.x)*dmg.z+smoothstep(-.5,-.85,oP.x)*dmg.w; if(hit>.01){ float a=n1(vec2(oP.z*3.+oP.x*4.,oP.y*70.)), b=n1(vec2(oP.z*7.,oP.y*160.+oP.x*30.)); scr=smoothstep(1.02-hit*.55,1.10-hit*.50,a*.72+b*.5)*smoothstep(.95,.72,oP.y); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05),vec3(.42,.43,.45),b),scr); }
        drt=smoothstep(.62,.22,oP.y+(n1(oP.zy*5.)-.5)*.3)*(.18+.5*wet); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.038,.032),drt*.6); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.75,drt),.55,scr);').replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>\nif(wet>.02){ vec2 p=abs(oN.y)>.55?oP.xz:vec2(oP.z+oP.x,oP.y+wt*.03*rain); vec2 d=(bead(p,46.)+bead(p+3.7,23.)*.8)*wet; clearcoatNormal=normalize(clearcoatNormal+vec3(d.x,d.y,0.)*1.1); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-max(scr,drt*.7);'); };
  m.customProgramCacheKey = () => 'pw' + stripe + (num ? 'n' : ''); m.userData.U = U; return m;
}

// ------------------------------------------------------------------ wheels: outer face towards +x, centre at 0, radius .30
const lathe = (l, n = 48) => new THREE.LatheGeometry(l.map(([r, x]) => new THREE.Vector2(r, x)), n).rotateZ(-PI / 2);
const flat = l => mergeGeometries(l.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; }));
export function rimGeo(kind) {
  const L = [lathe([[.300, -.10], [.292, -.06], [.284, .02], [.288, .080], [.300, .106], [.306, .112], [.300, .118], [.286, .108], [.276, .085], [.272, .0], [.276, -.09]])], spoke = (n, w, r0, r1, x0, x1, d = .022, twist = 0) => { for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(d, r1 - r0, w, 1, 6, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / (r1 - r0) + .5; p.setX(k, p.getX(k) + x0 + (x1 - x0) * t * t); p.setZ(k, p.getZ(k) * (1.25 - .45 * sin(t * PI)) + twist * t); } g.translate(0, (r0 + r1) / 2, 0); g.computeVertexNormals(); g.rotateX(i / n * PI * 2); L.push(g); } };
  if (kind === 'spoke') { spoke(10, .020, .045, .285, .055, .098, .026, .035); spoke(10, .020, .045, .285, .055, .098, .026, -.035); }
  if (kind === 'classic') { spoke(5, .085, .05, .275, .050, .070, .030); L.push(new THREE.TorusGeometry(.215, .010, 8, 48).rotateY(PI / 2).translate(.068, 0, 0)); for (let i = 0; i < 5; i++) L.push(new THREE.CylinderGeometry(.012, .012, .02, 10).rotateZ(PI / 2).translate(.078, cos(i * 1.2566 + .63) * .075, sin(i * 1.2566 + .63) * .075)); }
  if (kind === 'disc') { L.push(lathe([[.0, .098], [.10, .100], [.20, .096], [.262, .088], [.264, .080], [.0, .080]])); for (let i = 0; i < 16; i++) L.push(box(.012, .055, .010, .100, .215, 0).rotateX(i * PI / 8)); }
  L.push(lathe([[.0, .092], [.030, .090], [.046, .078], [.052, .045], [.0, .045]], 24)); return flat(L);
}

// ------------------------------------------------------------------ lights: tubes of light, warped along with the panels
const both = l => l.flatMap(p => [p, p.map(([x, y, z]) => [-x, y, z])]), curve = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const TAIL = x => -1.9095 + .0105 * abs(x) * 0 - (abs(x) < .3 ? 0 : 0) + max(0, abs(x) - .25) ** 2 * .105 + max(0, abs(x) - .66) ** 2 * 3.2, NOSE = (x, y) => 2.292 - max(0, abs(x) - .40) ** 2 * .86 + (y - .59) * -.10;
const SIGN = {
  bar4: { R: { r: .015, l: both([0, 1].flatMap(k => [curve(24, t => { const a = t * PI * 2, x = .40 + k * .25 + cos(a) * .095; return [x, .775 + sin(a) * .042, TAIL(x) - .012]; })])) }, F: { r: .010, l: both([curve(8, t => [.50 + t * .30, .625 + t * .035, NOSE(.50 + t * .30, .625) - t * .05 + .012]), curve(8, t => [.50 + t * .28, .575 + t * .03, NOSE(.50 + t * .28, .575) - t * .05 + .018])]) } },
  ring: { R: { r: .016, l: both([curve(28, t => { const a = t * PI * 2, x = .64 + cos(a) * .070; return [x, .765 + sin(a) * .058, TAIL(x) - .014]; }), curve(28, t => { const a = t * PI * 2, x = .43 + cos(a) * .070; return [x, .765 + sin(a) * .058, TAIL(x) - .012]; })]) }, F: { r: .013, l: both([curve(30, t => { const a = t * PI * 2, x = .66 + cos(a) * .098; return [x, .612 + sin(a) * .066, NOSE(x, .6) + .010 - .02 * max(0, sin(a))]; })]) } },
  line: { R: { r: .016, l: [curve(40, t => { const x = (t * 2 - 1) * .78; return [x, .775 + .03 * abs(x), TAIL(x) - .012]; })] }, F: { r: .009, l: [...both([curve(10, t => [.40 + t * .42, .600 + t * .075, NOSE(.40 + t * .42, .60) - t * .06 + .012])]), curve(18, t => { const x = (t * 2 - 1) * .40; return [x, .600, NOSE(x, .6) + .012]; })] } },
};
export function signature(kind, W) { const s = SIGN[kind]; if (!s) return null; const mk = ({ r, l }) => mergeGeometries(l.map(p => tube(p.map(q => at(W, ...q)), r, p.length * 2, 6))); return { F: mk(s.F), R: mk(s.R) }; }

// ------------------------------------------------------------------ what is bolted on: [painted, black]
function extras(D) {
  const W = D.warp, A = [], B = [], p = (x, y, z) => at(W, x, y, z), T = p(0, .82, -1.86);
  if (D.wing === 'gt') { const y = T[1] + .40, z = T[2] + .06, foil = (w, c, h, a) => { const s = new THREE.Shape(); s.moveTo(-c / 2, 0); s.quadraticCurveTo(-c * .1, h, c / 2, h * .2); s.quadraticCurveTo(0, -h * .5, -c / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -w / 2); g.rotateY(PI / 2); g.rotateX(a); return g; }; B.push(foil(1.86, .34, .045, -.12).translate(0, y, z), foil(1.86, .15, .025, -.42).translate(0, y + .075, z - .20)); for (const s of [-1, 1]) { A.push(box(.018, .25, .50, s * .935, y - .02, z - .03)); B.push(tube([[s * .42, T[1] - .10, z + .20], [s * .42, y - .02, z + .10], [s * .42, y + .035, z - .02]], .020, 14, 6), box(.02, .10, .42, s * 1.015, .30, p(0, 0, 1.86)[2], s * .14)); }
    const z0 = p(0, .2, 2.26)[2]; B.push(box(1.90, .022, .40, 0, .155, z0 - .04), box(1.70, .03, .30, 0, .20, T[2] - .02)); for (let i = -3; i <= 3; i++) B.push(box(.012, .15, .34, i * .20, .235, T[2] - .05)); for (const s of [-1, 1]) { B.push(box(.10, .05, 2.0, s * .99, .175, .08)); for (const k of [0, 1]) B.push(new THREE.CylinderGeometry(.052, .052, .16, 18, 1, true).rotateX(PI / 2).translate(s * (.40 + k * .125), .40, T[2] - .06)); } A.push(box(.34, .10, .50, 0, p(0, 1.14, 0)[1] + .035, .05)); }
  if (D.wing === 'duck') { A.push(tube(curve(24, t => { const x = (t * 2 - 1) * .80; return p(x, .885 + .055 * (1 - (x / .8) ** 4), TAIL(x) + .10); }), .030, 40, 8)); for (const s of [-1, 1]) B.push(new THREE.CylinderGeometry(.048, .048, .16, 18, 1, true).rotateX(PI / 2).translate(s * .16, .33, T[2] - .03)); const z = p(0, .5, 2.28)[2]; for (const s of [-1, 1]) B.push(new THREE.CylinderGeometry(.072, .072, .05, 24).rotateX(PI / 2).translate(s * .24, .44, z + .005)); }
  if (D.wing === 'fin') { const s = new THREE.Shape(), q = [[-.35, 1.10], [-1.1, 1.20], [-2.0, 1.24], [-2.25, 1.23], [-2.18, .80], [-1.2, .86]]; q.forEach(([z, y], i) => { i ? s.lineTo(z, y) : s.moveTo(z, y); }); const g = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .006, bevelThickness: .006 }); g.translate(0, 0, -.01); g.rotateY(-PI / 2); A.push(g); B.push(box(1.70, .025, .26, 0, T[1] + .13, T[2] - .02, 0)); for (const k of [-1, 1]) { A.push(box(.02, .22, .34, k * .86, T[1] + .05, T[2] + .0)); B.push(box(.08, .04, 1.9, k * .98, .17, .1)); } B.push(box(1.80, .02, .32, 0, .16, p(0, .2, 2.26)[2] - .06)); }
  return [A.length ? flat(A) : null, B.length ? flat(B) : null];
}

// all geometry of one design, made once
const made = new WeakMap();
export function bodywork(src, key) {
  let all = made.get(src); if (!all) made.set(src, all = {}); if (all[key]) return all[key]; const D = DESIGNS[key], W = D.warp, part = {}, geo = {}; src.traverse(o => { if (o.isMesh) part[o.material?.name || o.name] = o; }); if (!part.paint) src.traverse(o => { if (o.isMesh) part[o.name] = o; });
  for (const n of ['dark', 'glass', 'inside', 'trim', 'steer', 'paint2', 'paint', 'signal', 'tail', 'head', 'mirror']) if (part[n]) geo[n] = bend(part[n], W);
  const ax = z => stretch(z, W || {}), hip = z => (W ? W.f(1, .4, z)[0] : 1); const [A, B] = extras(D);
  return all[key] = { D, part, geo, A, B, sign: signature(D.light, W), rim: D.rims === 'star' ? null : rimGeo(D.rims), axles: { F: ax(1.486), R: ax(-1.314), wf: .976 * hip(1.486), wr: .983 * hip(-1.314) }, map: (x, y, z) => at(W, x, y, z), pipes: { gt: [[-.525, .40], [-.40, .40], [.40, .40], [.525, .40]], duck: [[-.16, .33], [.16, .33]], fin: [[-.22, .42], [.22, .42]] }[D.wing] || [[-.30, .40], [.30, .40]], tail: at(W, 0, .5, -1.92)[2], nose: at(W, 0, .5, 2.32)[2] };
}
void hypot;
