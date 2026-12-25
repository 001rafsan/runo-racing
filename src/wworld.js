// One wild world put together: sky and light, ground, road or water, plants, buildings, fire and weather. No rules in here.
import * as THREE from 'three';
import { tex, together } from './real.js';
import { makeRoute, clamp, mix, step } from './wroute.js';
import { sky } from './wsky.js';
import { mirror, ripples, water, HIDE } from './wwater.js';
import { land, road } from './wland.js';
import { flora } from './wflora.js';
import { buildings } from './wset.js';
import { loadSuper } from './wcar.js';
import { cracks, volcano, bombs, bigWave, lavaField, particles, falling, wake } from './wfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const files = {}; export const get = (key, on) => files[key] ??= together({ sky: tex(`sky_${key}.webp`, { srgb: false }), ground: tex('wsoil.webp', { repeat: 1 }), rock: tex('wrock.webp', { repeat: 1 }), plants: tex('flora.webp'), bark: tex('wbark.webp', { repeat: [1, 5] }), ...(key === 'jungle' ? { mud: tex('wmud.webp', { repeat: 1 }) } : {}), ...(key === 'inferno' ? { asphalt: tex('asphalt.jpg', { repeat: 1 }), car: loadSuper() } : {}) }, on).catch(e => { delete files[key]; throw e; });

export async function world(A, FX, key, tx, { lite, pause = async v => { if (globalThis.WT_) WT_.push([v, performance.now() | 0]); } }) {
  const { scene, renderer: r, camera } = A, T = makeRoute(key), time = { value: 0 }; await pause(.1); const SK = sky(r, key, tx.sky, { size: lite ? 1024 : 2048 }), M = SK.mood; scene.background = SK.map; scene.environment = SK.env; scene.environmentIntensity = M.env; scene.fog = new THREE.Fog(M.fog, M.near, M.far); r.toneMappingExposure = M.exp; camera.layers.enable(HIDE); camera.near = .05; camera.far = 4200;
  A.hemi.color.set(M.hemi[0]); A.hemi.groundColor.set(M.hemi[1]); A.hemi.intensity = M.hemi[2]; const S = A.sun, L = V(...M.dir).normalize(); S.color.set(M.sun); S.intensity = M.sunI; S.castShadow = key !== 'jungle'; const sh = key === 'lake' ? 34 : 16; Object.assign(S.shadow.camera, { left: -sh, right: sh, top: sh, bottom: -sh, near: 1, far: 160 }); S.shadow.bias = -.0006; S.shadow.normalBias = .05; S.shadow.camera.updateProjectionMatrix();
  // lamps that belong to the course: the glow of the lava on everything near it
  await pause(.2); const LD = land(T, { ground: tx.ground, rock: tx.rock }, { lite }); scene.add(LD.group); await pause(.45); const rip = ripples(lite ? 128 : 256), MR = mirror(r, scene, { lite }), W = {}; const boat = key === 'lake';
  if (!boat) { W.road = road(T, { asphalt: tx.asphalt, rock: tx.mud || tx.rock }, { MR, rip, SK, lite }); scene.add(W.road.group); } const WT = water(key, { land: LD, SK, MR, rip, lite }); scene.add(WT.mesh); await pause(.55);
  const FL = flora(T, LD, tx.plants, { lite, bark: tx.bark }); scene.add(FL.group); await pause(.75); const B = buildings(T, LD, tx, time, { lite, SK }); scene.add(B.group); await pause(.85); const P = particles(scene, lite ? 420 : 1100); let vol = null, bomb = null, wave = null, rain = null, ember = null, wk = null; const lavaLight = [];
  if (key === 'inferno') { const crk = cracks(lite ? 256 : 512); vol = volcano(T, crk, time, { lite, rock: tx.rock }); scene.add(vol.group); bomb = bombs(T, crk, time); scene.add(bomb.group); wave = bigWave(T, time); scene.add(wave.mesh); scene.add(lavaField(T, crk, time)); ember = falling(lite ? 160 : 420, { size: 34, speed: -.9, color: [2.6, .8, .14, .9], ember: true }); scene.add(ember.mesh); const a = new THREE.PointLight('#ff5a1a', 0, 60, 1.4); scene.add(a); lavaLight.push(a); }
  if (key === 'jungle') { rain = falling(lite ? 700 : 1900, { size: 22, speed: 15, len: .42 }); scene.add(rain.mesh); }
  if (boat) { wk = wake(lite ? 80 : 130); scene.add(wk.mesh); }
  const e = V(), v = V(), last = V(), base = { fog: new THREE.Color(M.fog), h: M.hemi[2], s: M.sunI, exp: M.exp }, dark = new THREE.Color('#06080a'), under = new THREE.Color('#8f9a4a'); let inT = 0, wet = 0;
  return { T, SK, LD, MR, WT, W, FL, B, P, vol, bomb, wave, rain, ember, wk, time, lavaLight, base, get inside() { return inT; },
    // f: where the light should follow, vel: how fast the eye moves
    tick(dt, t, f, vel) {
      time.value = t; camera.getWorldPosition(e); const h = r.domElement.height; if (W.road) W.road.tick(t, r); WT.tick(t, e, r); P.tick(dt, h); const o = T.locate(e.x, e.z, f.i ?? 0), sub = e.y < T.sea - .02 && boat; inT += ((T.tun(o.i) > .5 && Math.abs(o.d) < 8 ? 1 : 0) - inT) * Math.min(1, dt * 8);
      // tunnels are dark, water is green
      A.hemi.intensity = base.h * (1 - .82 * inT) * (vol ? 1 + vol.flash.v * .9 : 1); S.intensity = base.s * (1 - inT); scene.environmentIntensity = M.env * (1 - .80 * inT) * (vol ? 1 + vol.flash.v * .8 : 1); scene.fog.color.copy(base.fog).lerp(dark, inT * .9); if (boat) { if (sub) { scene.fog.color.copy(under); scene.fog.near = .5; scene.fog.far = 26; scene.background = under; } else { scene.fog.near = M.near; scene.fog.far = M.far; scene.background = SK.map; } }
      S.target.position.set(f.x, f.y, f.z); S.position.copy(S.target.position).addScaledVector(L, 80); FL.tick(t, e, key === 'jungle' ? 190 : 1e4); B.tick(t, (x, z, q) => WT.height(x, z, q));
      if (vol) { vol.tick(dt, e, h); const la = T.lavaAt(o.i); lavaLight[0].position.set(e.x * .3 + f.x * .7, f.y - .4, e.z * .3 + f.z * .7); lavaLight[0].intensity = la * 60; ember.U.on.value = mix(.22, 1, Math.max(la, clamp(vol.pow.value - .5, 0, 1) * .5)) * (1 - inT); ember.tick(t, e, v.set(0, 0, 0), h); wave.tick(dt, wave.want); } if (rain) rain.tick(t, e, vel, h); MR.y = boat ? 0 : T.lerp(T.Y, o.i + (o.f || 0)) + .04; void step; void wet; void last;
    }, mirror() { if (key !== 'jungle' || true) MR.render(camera); }, dispose() { SK.dispose(); MR.dispose(); } };
}
