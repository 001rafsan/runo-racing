// What a road needs in hills, towns and under a river: lined bores with
// their portals, the walls of an underpass, overhead steel bridges and a
// railway on a viaduct beside the carriageway.
import {land} from './pick.js'
import {roadPoint,heading,ranges,tunnels,smooth,clamp,mix} from '../route.js'
import {tunnelLampColors} from '../tunnels-light.js'
import {CONCRETE,STEEL,LAMP,SIGN,MATT,TIN,GLASS,LINING} from './form.js'
import {cell} from './atlas.js'
import {lapStation} from './loop.js'
import {landGround,natural} from './course.js'

const {abs,min,max,cos,sin,PI,ceil,floor,hypot}=Math
const world=(l,h,z)=>{const p=roadPoint(-z,l,h);return [p.x,p.y,p.z]}
const around=d=>(x,y,z)=>{const p=roadPoint(d-z,x,y);return [p.x,p.y,p.z]}
const board=(f,name,a,b,c,d)=>{
  const [u0,v0,u1,v1]=cell(name)
  f.paint([1,1,1],SIGN).quad(a,b,c,d,{uv:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]})
}

// ---- bores ---------------------------------------------------------------
const HALF=9.42
// Tiled walls to head height, painted vault above. x, y.
const lining=[[-8.6,-.05],[-8.62,.24],[-HALF,.24],[-HALF,3.1],[-9.2,4.25],[-8.55,5.3],[-7.4,6.2],[-5.7,6.95],[-3.5,7.42],[0,7.62],
  [3.5,7.42],[5.7,6.95],[7.4,6.2],[8.55,5.3],[9.2,4.25],[HALF,3.1],[HALF,.24],[8.62,.24],[8.6,-.05]]
const arch=lining.slice(3,16)
export function bore(f,span,start,end){
  const [a,b]=span,from=max(start,a),to=min(end,b)
  const tone=tunnelLampColors[tunnels.indexOf(span)%tunnelLampColors.length]
  if(to>from){
    f.place=null
    const steps=ceil((to-from)/4),n=lining.length
    let run=0
    const total=lining.reduce((t,p,i)=>i?t+hypot(p[0]-lining[i-1][0],p[1]-lining[i-1][1]):0,0)
    f.paint(tone,LINING)
    for(let i=1;i<n;i++){
      const p=lining[i-1],q=lining[i],w=hypot(q[0]-p[0],q[1]-p[1])
      // Smooth over the vault, sharp at the kerb and the wall.
      const smoothed=i>=4&&i<=15
      const nrm=(k)=>{
        const u=lining[max(3,min(15,k-1))],v=lining[max(3,min(15,k+1))]
        const dx=v[0]-u[0],dy=v[1]-u[1],m=hypot(dx,dy)||1
        return [dy/m,-dx/m]
      }
      const flat=[(q[1]-p[1])/w,-(q[0]-p[0])/w]
      const n0=smoothed?nrm(i-1):flat,n1=smoothed?nrm(i):flat
      const first=f.pos.length/3
      for(let j=0;j<=steps;j++){
        const d=mix(from,to,j/steps),h=heading(d),c=cos(h),s=sin(h)
        const day=max(1-(d-a)/34,1-(b-d)/34,0)
        for(const [P,N,u] of [[p,n0,run],[q,n1,run+w]]){
          const o=roadPoint(d,P[0],P[1])
          f.vertex([o.x,o.y,o.z],[N[0]*c,N[1],N[0]*s],min(u,total-u),d,max(.004,day))
        }
        if(j){const k=first+2*j;f.idx.push(k-2,k-1,k+1,k-2,k+1,k)}
      }
      run+=w
    }
    for(let d=8*ceil((from-4)/8)+4;d<to;d+=8){
      if(d<from)continue
      f.place=around(d)
      for(const x of [-2.42,2.42]){
        f.paint([.34,.35,.36],MATT).box(x,6.36,0,.46,.12,2.5,{sides:'fblr'})
        f.bar([x,6.5,-.8],[x,7.5,-.8],.05);f.bar([x,6.5,.8],[x,7.5,.8],.05)
        f.paint(tone,LAMP).quad([x-.18,6.35,-1.18],[x+.18,6.35,-1.18],[x+.18,6.35,1.18],[x-.18,6.35,1.18])
      }
      // Exit lights low on the wall, a niche with a telephone every 160 m.
      if(floor(d/8)%4===0)for(const s of [-1,1]){
        f.paint([.10,.95,.42],LAMP).quad([s*9.38,1.25,-.32],[s*9.38,1.25,.32],[s*9.38,1.62,.32],[s*9.38,1.62,-.32])
      }
      if(floor(d/8)%20===5){
        f.paint([.95,.55,.10],LAMP).box(-9.3,2.7,0,.1,.5,1.1)
        f.paint([.62,.10,.08],MATT).box(-9.33,.7,0,.12,1.5,1.1)
      }
      // Jet fans in pairs under the crown.
      if(floor(d/8)%12===6){
        for(const x of [-.75,.75]){
          f.paint([.52,.54,.55],STEEL).tube([[x,6.72,-1.9,.46],[x,6.72,-1.6,.52],[x,6.72,1.6,.52],[x,6.72,1.9,.46]],12)
          f.paint([.08,.08,.09],MATT)
          for(const z of [-1.88,1.88])for(let i=0;i<8;i++){const p=i*PI/4,q=p+PI/4;f.tri([x,6.72,z],[x+cos(p)*.44,6.72+sin(p)*.44,z],[x+cos(q)*.44,6.72+sin(q)*.44,z])}
        }
      }
      f.place=world
    }
  }
  for(const [d,s] of [[a,1],[b,-1]])if(d>=start&&d<end)portal(f,d,s)
  f.place=world
}
// The face of a bore: a wall with the arch cut out, a coping, wing walls
// that hold the hill back, and the name over the crown. s=1 faces us.
function portal(f,d,s){
  f.place=(x,y,z)=>{const p=roadPoint(d-s*z,x,y);return [p.x,p.y,p.z]}
  const top=10.6,W=14.2,stone=land.portal??[.60,.58,.53]
  f.paint(stone,CONCRETE)
  const Z=1.6
  // Panels from the arch to the outline of the wall.
  const outer=arch.map(([x,y],i)=>{
    if(i===0)return [-W,y];if(i===arch.length-1)return [W,y]
    const t=i/(arch.length-1)
    return [clamp(-W+2*W*smooth(.06,.94,t),-W,W),top]
  })
  f.quad([-W,-1.4,Z],[-HALF,-1.4,Z],[-HALF,3.1,Z],[-W,3.1,Z],{ao:[.6,.6,1,1]})
  f.quad([HALF,-1.4,Z],[W,-1.4,Z],[W,3.1,Z],[HALF,3.1,Z],{ao:[.6,.6,1,1]})
  f.tri([-W,3.1,Z],[...outer[1],Z],[-W,top,Z]);f.tri([W,3.1,Z],[W,top,Z],[...outer.at(-2),Z])
  for(let i=1;i<arch.length;i++)f.quad([...arch[i-1],Z],[...arch[i],Z],[...outer[i],Z],[...outer[i-1],Z],{ao:[.82,.82,1,1]})
  // Reveal of the arch, a proud ring of voussoirs, the coping.
  for(let i=1;i<arch.length;i++)f.quad([...arch[i-1],Z],[...arch[i-1],-.2],[...arch[i],-.2],[...arch[i],Z],{ao:[1,.55,.55,1]})
  for(const x of [-HALF,HALF])f.quad([x,-.2,Z],[x,-.2,-.2],[x,3.1,-.2],[x,3.1,Z],{ao:[.8,.5,.55,1]})
  f.paint(stone.map(v=>v*1.16),CONCRETE)
  const ring=k=>arch.map(([x,y])=>[x*(1+.052*k),y>4?y+.42*k:y])
  const R=ring(1)
  for(let i=1;i<arch.length;i++){
    f.quad([...arch[i-1],Z+.16],[...arch[i],Z+.16],[...R[i],Z+.16],[...R[i-1],Z+.16])
    f.quad([...R[i-1],Z+.16],[...R[i],Z+.16],[...R[i],Z],[...R[i-1],Z])
  }
  f.box(0,top,Z-.7,2*W+.6,.5,2.2)
  // The crest wall reaches back over the bore so no soil shows its edge.
  f.quad([-W,top,Z-1.4],[W,top,Z-1.4],[W,top,-3.5],[-W,top,-3.5])
  for(const x of [-W,W])f.quad([x,-1.4,Z],[x,top,Z],[x,top,-3.5],[x,-1.4,-3.5])
  f.paint(stone,CONCRETE)
  for(const e of [-1,1]){
    const x=e*W,y=13
    for(let i=0;i<4;i++){
      const z0=Z+i*y/4,z1=Z+(i+1)*y/4,h0=top-i*2.35,h1=top-(i+1)*2.35,X0=x-e*i*.62,X1=x-e*(i+1)*.62
      f.quad([X0,-1.6,z0],[X1,-1.6,z1],[X1,h1,z1],[X0,h0,z0],{ao:[.6,.6,1,1]})
      f.bar([X0,h0+.16,z0],[X1,h1+.16,z1],.7,.34)
    }
  }
  if(s>0){
    f.paint([.2,.21,.21],MATT).box(0,8.32,Z+.22,8.5,2.02,.1,{sides:'fblrtd'})
    board(f,'tunnel',[-4.1,8.42,Z+.3],[4.1,8.42,Z+.3],[4.1,10.24,Z+.3],[-4.1,10.24,Z+.3])
    // Lane signals.
    for(let i=0;i<5;i++){f.paint([.10,.10,.11],MATT).box(-6.4+i*3.2,6.05,Z-.1,.62,.62,.16);f.paint([.12,1,.36],LAMP).box(-6.4+i*3.2,6.2,Z,.32,.32,.04,{sides:'b'})}
  }
  f.place=world
}

// ---- underpass -----------------------------------------------------------
// Walls on both sides up to the ground outside, with a parapet and a rail.
export function trench(f,[a,b],start,end){
  const from=max(start,a),to=min(end,b)
  if(to<=from)return
  f.place=null
  const steps=ceil((to-from)/4)
  for(const s of [-1,1]){
    const L=s*9.42
    let last=null
    for(let j=0;j<=steps;j++){
      const d=mix(from,to,j/steps),y=roadPoint(d,0).y
      const g=max(natural(roadPoint(d,s*11).x,roadPoint(d,s*11).z),.9)-y
      const h=max(.75,g+.95),row=[world(L,-.4,-d),world(L,h,-d),world(L+s*.5,h,-d),world(L+s*.5,min(h-.2,g-.6),-d)]
      if(last){
        const v=[[d-4,0],[d,0],[d,h],[d-4,h]]
        f.paint([.60,.585,.54],CONCRETE)
        f.quad(last[0],row[0],row[1],last[1],{uv:v,ao:[.6,.6,1,1]})
        f.quad(last[1],row[1],row[2],last[2],{uv:[[d-4,0],[d,0],[d,.5],[d-4,.5]]})
        f.quad(last[2],row[2],row[3],last[3],{uv:v})
      }
      last=row
    }
    f.paint([.52,.55,.57],STEEL)
    f.place=world
    f.place=null
  }
  // Struts across the deep part keep the walls apart.
  f.place=world
}

// ---- overhead steel --------------------------------------------------------
// Bays of a riveted bowstring bridge standing over the deck.
export function through(f,[a,b,tone],start,end){
  const BAY=60,PANEL=7.5,X=10.05
  const skin=tone==='red'?[.52,.105,.075]:tone==='green'?[.13,.33,.26]:[.50,.53,.55]
  const p=(d,l,h)=>world(l,h,-d)
  const rise=t=>3.1+7.4*Math.sqrt(max(0,sin(PI*clamp(t,.0,1))))
  f.place=null
  for(let k=0;a+k*BAY<b-1;k++){
    const d0=a+k*BAY,n=BAY/PANEL
    for(let i=0;i<n;i++){
      const d=d0+i*PANEL,e=d+PANEL
      if(d<start||d>=end)continue
      const h=rise(i/n),H=rise((i+1)/n)
      f.paint(skin,STEEL)
      for(const s of [-1,1]){
        const x=s*X
        // Twin angles laced together make every chord.
        for(const o of [-.24,.24])f.bar(p(d,x+o,h),p(e,x+o,H),.16,.52)
        f.bar(p(d,x,h+.29),p(e,x,H+.29),.76,.06)
        f.bar(p(d,x,-.35),p(e,x,-.35),.5,.8)
        if(i||true)f.bar(p(d,x,-.35),p(d,x,h),i?.30:.62,i?.42:.62)
        if(i<n/2)f.bar(p(d,x,h),p(e,x,-.2),.10,.34);else f.bar(p(d,x,-.2),p(e,x,H),.10,.34)
        if(i>=n/2-1&&i<=n/2)f.bar(p(d,x,-.2),p(e,x,H),.08,.26)
        // Lacing and rivet plates seen from the lanes.
        f.bar(p(d+.2,x,h-.1),p(e-.2,x,H+.1),.08,.10)
        f.bar(p(d-.55,x-s*.33,h),p(d+.55,x-s*.33,h),.05,1.0)
        f.paint([.72,.70,.62],STEEL).bar(p(d,x-s*.38,1.15),p(e,x-s*.38,1.15),.07);f.paint(skin,STEEL)
      }
      if(h>7){
        f.bar(p(d,-X,h),p(d,X,h),.30,.46);f.bar(p(d,-X,h-1.15),p(d,X,h-1.15),.18,.20)
        for(let q=0;q<8;q++){const u=-X+2*X*q/8,v=u+X/4;f.bar(p(d,u,q%2?h:h-1.15),p(d,v,q%2?h-1.15:h),.08)}
        if(H>7){f.bar(p(d,-X,h),p(e,X,H),.10,.18);f.bar(p(d,X,h),p(e,-X,H),.10,.18)}
      }
    }
    // Portal frame and name at the first and last bay.
    if(d0>=start&&d0<end){
      for(const s of [-1,1]){f.paint([.60,.57,.51],CONCRETE);f.place=around(d0);f.box(s*(X+.05),-1.6,0,1.5,5.4,1.7);f.box(s*(X+.05),3.8,0,1.8,.35,2);f.paint([1,.9,.7],LAMP).box(s*(X+.05),4.15,0,.5,.6,.5);f.place=null}
      f.paint(skin,STEEL)
    }
  }
  f.place=world
}

// ---- a railway on a viaduct ------------------------------------------------
// land.rail={from,to,l,h,tone,stations:[d]}: deck at height h over our road.
export const railHeight=d=>{
  const r=land.rail,k=smooth(r.from,r.from+260,d)*(1-smooth(r.to-260,r.to,d))
  return mix(r.low??r.h,r.h,k)
}
export function railDeck(f,start,end){
  if(land.loop){const o=start-lapStation(land,start);start-=o;end-=o}
  const r=land.rail,from=max(start,r.from),to=min(end,r.to)
  if(to<=from)return
  const x=r.l,H=railHeight((from+to)/2)
  f.place=world
  f.paint(r.tone??[.66,.65,.61],CONCRETE)
  // Box girder with a parapet, plinths and rails.
  const W=4.9
  f.sweep([[x-W,H+1.0],[x-W,H-.1],[x-W+.9,H-.45,.8],[x-2.5,H-.75,.6],[x-1.9,H-2.25,.55],[x+1.9,H-2.25,.45],[x+2.5,H-.75,.55],[x+W-.9,H-.45,.6],[x+W,H-.1,.8],[x+W,H+1.0],[x+W-.22,H+1.0],[x+W-.22,H,.7],[x-W+.22,H,.7],[x-W+.22,H+1.0],[x-W,H+1.0]],from,to,10)
  f.paint([.35,.30,.26],STEEL)
  for(const c of [x-2.35,x+2.35])for(const e of [-.72,.72])f.sweep([[c+e-.05,H+.02],[c+e-.05,H+.2],[c+e+.05,H+.2],[c+e+.05,H+.02]],from,to,10)
  for(let d=ceil(from/32)*32;d<to;d+=32){
    if((r.skip??[]).some(([p,q])=>d>p&&d<q))continue
    f.place=around(d);f.paint(r.tone??[.66,.65,.61],CONCRETE)
    const g=landGround(d,x)-roadPoint(d,x).y-.8,T=H-2.25
    if(T-g>2){
      f.tube([[x,g,0,1.12,.6],[x,g+3,0,1.12],[x,T-2.2,0,1.12]],14)
      f.quad([x-1.2,T-2.2,1],[x+1.2,T-2.2,1],[x+3.3,T,1],[x-3.3,T,1],{ao:[.8,.8,.6,.6]});f.quad([x+1.2,T-2.2,-1],[x-1.2,T-2.2,-1],[x-3.3,T,-1],[x+3.3,T,-1],{ao:[.8,.8,.6,.6]})
      f.quad([x-1.2,T-2.2,-1],[x-1.2,T-2.2,1],[x-3.3,T,1],[x-3.3,T,-1],{ao:[.7,.7,.5,.5]});f.quad([x+1.2,T-2.2,1],[x+1.2,T-2.2,-1],[x+3.3,T,-1],[x+3.3,T,1],{ao:[.7,.7,.5,.5]})
    }
    // Masts for the wire.
    f.paint([.48,.51,.53],STEEL)
    for(const s of [-1,1]){f.box(x+s*(W-.4),H,0,.16,5.9,.16);f.bar([x+s*(W-.4),H+5.6,0],[x+s*1.9,H+5.3,0],.07);f.bar([x+s*(W-.4),H+4.8,0],[x+s*1.9,H+5.3,0],.05)}
    f.place=world
  }
  for(const at of r.stations??[])station(f,at,from,to,x)
  f.paint([.16,.16,.17],MATT)
  for(const s of [-1,1])f.sweep([[x+s*2.35-.02,H+5.0],[x+s*2.35+.02,H+5.03]],from,to,16)
}
export const railPlace=(d,side,p)=>roadPoint(d,land.rail.l+side*2.35,railHeight(d)+.2,p)
// Platforms outside the tracks under a light roof, stairs down to the road.
const HALL=66
function station(f,at,start,end,x){
  const from=max(start,at-HALL),to=min(end,at+HALL)
  if(to<=from)return
  const H=railHeight(at)
  f.place=world
  for(const s of [-1,1]){
    f.paint([.60,.59,.56],CONCRETE).sweep([[x+s*4.1,H+.1],[x+s*4.1,H+1.12],[x+s*7.6,H+1.12],[x+s*7.6,H-.7],[x+s*4.1,H-.9]],from,to,6)
    f.paint([.86,.70,.12],MATT).sweep([[x+s*4.35,H+1.135],[x+s*4.65,H+1.135]],from,to,6)
    f.paint([.72,.74,.74],STEEL).sweep([[x+s*7.7,H-.6],[x+s*7.7,H+2.3]],from,to,6)
  }
  f.paint([.76,.77,.76],TIN).sweep([[x-8.6,H+5.1],[x-4.4,H+6.3],[x,H+6.9],[x+4.4,H+6.3],[x+8.6,H+5.1]],from,to,6)
  f.paint([.60,.62,.62],TIN).sweep([[x+8.6,H+5.0],[x+4.4,H+6.2],[x,H+6.8],[x-4.4,H+6.2],[x-8.6,H+5.0]],from,to,6)
  for(let d=ceil(from/12)*12;d<to;d+=12){
    f.place=around(d)
    for(const s of [-1,1]){
      f.paint([.62,.64,.65],STEEL).bar([x+s*7.2,H+1,0],[x+s*7.2,H+5.4,0],.24);f.bar([x+s*7.2,H+5.2,0],[x+s*2.6,H+6.5,0],.16)
      f.paint([1,.97,.90],LAMP).box(x+s*5.8,H+5.2,0,.24,.07,4.5,{sides:'fblrtd'})
    }
    f.place=world
  }
  if(at>=start&&at<end){
    f.place=around(at)
    for(const s of [-1,1]){f.paint([.2,.21,.22],MATT).box(x+s*8.0,H+2.4,0,.16,2.3,9);f.place=around(at);board(f,'extra',[x+s*8.1,H+2.5,s*4.4],[x+s*8.1,H+2.5,-s*4.4],[x+s*8.1,H+4.6,-s*4.4],[x+s*8.1,H+4.6,s*4.4])}
    // Ticket hall below and two flights of stairs.
    f.paint([.70,.69,.65],CONCRETE).box(x,H-6.6,0,9.4,4.2,34,{sides:'fblrtd'})
    f.paint([.30,.42,.48],GLASS);for(const s of [-1,1])f.quad([x+s*4.75,H-5.9,s*16],[x+s*4.75,H-5.9,-s*16],[x+s*4.75,H-3.1,-s*16],[x+s*4.75,H-3.1,s*16])
    const g=landGround(at,x)-roadPoint(at,x).y
    f.paint([.58,.57,.53],CONCRETE)
    for(const e of [-1,1])for(let i=0;i<12;i++){const t=(i+.5)/12,z=e*(17+t*13);f.box(x+2.6,mix(H-6.6,g,t)-.5,z,2.6,.5,1.3)}
    f.place=world
  }
}
