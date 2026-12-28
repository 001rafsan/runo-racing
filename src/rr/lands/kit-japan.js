// Models for the mountain road in Japan: vermilion gates, a five-storey
// pagoda, a white castle, tiled town houses and thatched farms.
import {Form,MATT,CONCRETE,STEEL,LAMP,WOOD,GLASS,THATCH,CLOTH,HEDGE,PAVED,ROOF,FACADE} from './form.js'
import {rng,sheet,man} from './kit.js'

const {sin,cos,PI,min,max,abs,pow,hypot}=Math
const TAU=PI*2
const DYE=[1,0,1],red=[.70,.135,.055],timber=[.19,.135,.095],plaster=[.86,.84,.78],slate=[.22,.25,.29],stone=[.56,.555,.53],gold=[.82,.62,.20]

// A hipped roof whose slope is hollow and whose corners sweep up.
function hip(f,x,y,z,w,l,rise,over,colour,o={}){
  const ex=w/2+over,ez=l/2+over,rx=o.rx??max(.12,(w-l)/2),rz=o.rz??max(.12,(l-w)/2),lift=o.lift??.5,nu=o.nu??6,nv=o.nv??4,power=o.power??1.42
  const at=(side,u,v)=>{
    const s=side<2?(side?-1:1):0,q=side>1?(side===2?1:-1):0
    const a=s?[u*ex*s,s*ez]:[q*ex,-u*ez*q],b=s?[u*rx*s,s*rz]:[q*rx,-u*rz*q]
    return [x+a[0]+(b[0]-a[0])*v,y+rise*pow(v,power)+lift*pow(abs(u),3)*(1-v)*(1-v),z+a[1]+(b[1]-a[1])*v]
  }
  f.paint(colour,ROOF)
  for(let side=0;side<4;side++){
    const wide=side<2?2*ex:2*ez,run=hypot(side<2?ez-rz:ex-rx,rise)
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const u=-1+2*i/nu,U=-1+2*(i+1)/nu,v=j/nv,V=(j+1)/nv
      f.quad(at(side,u,v),at(side,U,v),at(side,U,V),at(side,u,V),{uv:[[u*wide/2,v*run],[U*wide/2,v*run],[U*wide/2,V*run],[u*wide/2,V*run]]})
    }
    // Eave board and the boarded underside.
    f.paint(o.eave??timber,WOOD)
    for(let i=0;i<nu;i++){
      const u=-1+2*i/nu,U=-1+2*(i+1)/nu,a=at(side,u,0),b=at(side,U,0),d=.22
      f.quad([a[0],a[1]-d,a[2]],[b[0],b[1]-d,b[2]],b,a)
      const k=over/(side<2?ez:ex),c=[a[0]+(x-a[0])*k,y-d+.06,a[2]+(z-a[2])*k],e=[b[0]+(x-b[0])*k,y-d+.06,b[2]+(z-b[2])*k]
      f.quad([b[0],b[1]-d,b[2]],[a[0],a[1]-d,a[2]],c,e,{ao:[.75,.75,.45,.45]})
    }
    f.paint(colour,ROOF)
  }
  f.paint(colour.map(v=>v*.8),MATT)
  for(const s of [-1,1])for(const q of [-1,1]){
    let last=null
    for(let j=0;j<=nv;j++){const v=j/nv,p=[x+s*(ex+(rx-ex)*v),y+rise*pow(v,power)+lift*(1-v)*(1-v)+.08,z+q*(ez+(rz-ez)*v)];if(last)f.bar(last,p,.24,.22);last=p}
  }
  f.bar([x-rx,y+rise+.1,z-rz],[x+rx,y+rise+.1,z+rz],.42,.42,{caps:true})
}
const lattice=(f,x,y,z,w,h,s,n=9)=>{
  // Paper screens behind a wooden grid. s: +1 faces z+, -1 faces z-.
  f.paint([.82,.77,.64],MATT).quad([x-s*w/2,y,z],[x+s*w/2,y,z],[x+s*w/2,y+h,z],[x-s*w/2,y+h,z])
  f.paint(timber,WOOD)
  for(let i=0;i<=n;i++)f.box(x-w/2+w*i/n,y,z+s*.03,.05,h,.05,{sides:'fblr'})
  for(const k of [0,.34,.67,1])f.box(x,y+h*k-.025,z+s*.03,w,.05,.05,{sides:'fbt'})
}
const paperLamp=(f,x,y,z,r=.2,tone=[.95,.32,.16])=>{f.paint(tone,LAMP).turn(x,y,z,[[r*.5,0],[r,r*.55],[r,r*1.7],[r*.5,r*2.3]],8);f.paint([.07,.06,.05],MATT).turn(x,y-.03,z,[[r*.5,0],[r*.5,.04]],8);f.turn(x,y+r*2.3,z,[[r*.5,0],[r*.5,.04]],8)}

export function torii(scale=1,plaque=true){
  const f=new Form(),W=2.35*scale,H=5.4*scale,R=.24*scale
  f.paint([.13,.12,.12],MATT)
  for(const s of [-1,1])f.turn(s*W*1.045,-.6,0,[[R*1.5,0,.7],[R*1.5,.9],[R*1.3,1.05]],14)
  f.paint(red,MATT)
  for(const s of [-1,1])f.tube([[s*W*1.045,0,0,R*1.12,.8],[s*W,H*.9,0,R*.94]],14)
  f.box(0,H*.70,0,W*2+R*5.2,R*1.7,R*1.15,{sides:'fblrtd'})
  for(const s of [-1,1])f.box(s*(W+R*.1),H*.70-R*.3,0,R*.8,R*2.3,R*1.7,{sides:'fblrtd'})
  // Two lintels, the upper one black and swept up at its ends.
  const beam=(y,h,d,over,lift,col)=>{
    f.paint(col,MATT);const n=10,X=W+over
    const p=(i,k)=>{const u=-1+2*i/n;return y+lift*u*u*u*u+k*h}
    for(let i=0;i<n;i++){
      const a=-X+2*X*i/n,b=-X+2*X*(i+1)/n
      for(const s of [-1,1])f.quad([s>0?a:b,p(s>0?i:i+1,0),s*d/2],[s>0?b:a,p(s>0?i+1:i,0),s*d/2],[s>0?b:a,p(s>0?i+1:i,1),s*d/2],[s>0?a:b,p(s>0?i:i+1,1),s*d/2])
      f.quad([a,p(i,1),d/2],[b,p(i+1,1),d/2],[b,p(i+1,1),-d/2],[a,p(i,1),-d/2]);f.quad([a,p(i,0),-d/2],[b,p(i+1,0),-d/2],[b,p(i+1,0),d/2],[a,p(i,0),d/2],{ao:[.6,.6,.6,.6]})
    }
    for(const s of [-1,1])f.quad([s*X,p(s>0?n:0,0),-s*-d/2],[s*X,p(s>0?n:0,0),s*-d/2],[s*X,p(s>0?n:0,1),s*-d/2],[s*X,p(s>0?n:0,1),s*d/2])
  }
  beam(H*.885,R*1.7,R*1.8,R*5.4,R*1.1,red);beam(H*.885+R*1.7,R*1.1,R*2.7,R*6.6,R*1.5,[.09,.085,.08])
  if(plaque){f.paint(red,MATT).box(0,H*.70+R*1.7,0,R*1.2,H*.185-R*1.7,R*.9,{sides:'fblr'});f.paint([.10,.09,.08],MATT).box(0,H*.735,R*.85,R*2.8,H*.13,R*.4);f.paint(gold,STEEL).box(0,H*.748,R*1.08,R*1.6,H*.10,R*.05,{sides:'b'})}
  // A rice-straw rope with paper streamers.
  if(scale<2.4){
    f.paint([.72,.60,.34],THATCH);const n=8,y=H*.655
    f.tube(Array.from({length:n+1},(_,i)=>{const u=-1+2*i/n;return [u*(W-.2),y-.35*scale*(1-u*u),R*1.1,.09*scale*(1.4-u*u*.7)]}),7)
    f.paint([.93,.92,.88],CLOTH);for(let i=1;i<5;i++){const u=-1+2*i/5,x=u*(W-.2),y0=y-.35*scale*(1-u*u);for(let k=0;k<3;k++)f.quad([x-.1+k*.05,y0-.18-k*.2,R*1.15],[x+.12+k*.05,y0-.18-k*.2,R*1.15],[x+.09+k*.05,y0+.02-k*.2,R*1.15],[x-.13+k*.05,y0+.02-k*.2,R*1.15])}
  }
  return f
}
export function pagoda(){
  const f=new Form(),tiers=5
  f.paint(stone,PAVED).box(0,-1.8,0,15,2.9,15,{ground:.7,taper:.05})
  f.box(0,-1.8,9,4.4,2.2,4);f.box(0,-1.8,11,4.4,1.3,2.4)
  let y=1.1
  for(let i=0;i<tiers;i++){
    const w=8.6-i*.92,h=i?2.6:3.5
    f.paint(plaster,MATT).box(0,y,0,w-.3,h,w-.3,{sides:'fblr',ground:.8})
    f.paint(red,MATT)
    for(const a of [-1,-.34,.34,1])for(const s of [-1,1]){f.box(a*(w/2-.15),y,s*(w/2-.1),.32,h,.32);f.box(s*(w/2-.1),y,a*(w/2-.15),.32,h,.32)}
    f.box(0,y+h-.5,0,w+.1,.26,w+.1,{sides:'fblr'});f.box(0,y+.1,0,w+.1,.22,w+.1,{sides:'fblr'})
    for(const s of [-1,1]){f.paint([.13,.32,.24],WOOD).box(0,y+.3,s*(w/2-.1),w*.26,h-.9,.12);f.box(s*(w/2-.1),y+.3,0,.12,h-.9,w*.26)}
    // Bracket sets under the eaves.
    f.paint([.56,.13,.06],MATT)
    for(let k=0;k<7;k++)for(const s of [-1,1]){const u=(k/6-.5)*w;f.box(u,y+h-.24,s*(w/2+.35),.2,.42,1.1,{sides:'fblrd'});f.box(s*(w/2+.35),y+h-.24,u,1.1,.42,.2,{sides:'fblrd'})}
    // Balcony rail.
    if(i){f.paint(red,MATT);const q=w/2+.75;for(const s of [-1,1])for(const k of [.35,.75]){f.bar([-q,y+k,s*q],[q,y+k,s*q],.08);f.bar([s*q,y+k,-q],[s*q,y+k,q],.08)}for(let k=0;k<=6;k++)for(const s of [-1,1]){const u=-q+2*q*k/6;f.bar([u,y,s*q],[u,y+.8,s*q],.07);f.bar([s*q,y,u],[s*q,y+.8,u],.07)}f.paint([.48,.12,.06],WOOD).box(0,y-.05,0,2*q+.2,.1,2*q+.2)}
    y+=h
    hip(f,0,y+.05,0,w,w,i===tiers-1?2.7:1.55,2.35-i*.12,slate,{rx:i===tiers-1?.3:(w-.9)/2-.2,rz:i===tiers-1?.3:(w-.9)/2-.2,lift:.72,nu:8,nv:3,eave:[.55,.13,.06]})
    y+=i===tiers-1?2.7:1.5
  }
  f.paint([.40,.44,.34],STEEL).turn(0,y-.1,0,[[.7,0],[.55,.5],[.12,.7],[.12,8.4]],10)
  for(let i=0;i<9;i++)f.turn(0,y+1.1+i*.62,0,[[.1,0],[.68-i*.035,.05],[.68-i*.035,.16],[.1,.2]],12)
  f.paint(gold,STEEL).turn(0,y+7.4,0,[[.05,0],[.34,.35],[.05,1.05]],8)
  return f
}
// The keep of a castle, white over a battered stone base.
export function castle(){
  const f=new Form()
  const base=(w,l,h,y)=>{f.paint([.47,.46,.43],CONCRETE).box(0,y,0,w,h,l,{taper:.16,ground:.7})}
  base(36,30,9,-3)
  let y=6
  const tiers=[[27,21,4.2],[23,17,3.8],[18,13.4,3.6],[13.4,10,3.4],[9.4,7.4,3.3]]
  tiers.forEach(([w,l,h],i)=>{
    f.paint([.92,.91,.87],MATT).box(0,y,0,w,h,l,{sides:'fblr',ground:.9})
    f.paint([.16,.13,.11],WOOD).box(0,y,0,w+.12,.7,l+.12,{sides:'fblr'})
    f.paint([.12,.12,.12],GLASS)
    const n=max(3,(w/3.4)|0)
    for(let k=0;k<n;k++)for(const s of [-1,1]){const x=(k-(n-1)/2)*w/n;f.box(x,y+1.5,s*(l/2+.02),1,1.15,.06,{sides:'fb'});f.paint([.90,.89,.85],MATT);for(const e of [-.25,.05,.3])f.box(x+e,y+1.5,s*(l/2+.05),.1,1.15,.05,{sides:'fb'});f.paint([.12,.12,.12],GLASS)}
    const m=max(2,(l/3.6)|0);for(let k=0;k<m;k++)for(const s of [-1,1])f.box(s*(w/2+.02),y+1.5,(k-(m-1)/2)*l/m,.06,1.15,1,{sides:'lr'})
    y+=h
    const last=i===4
    hip(f,0,y,0,w,l,last?2.9:2.1,1.7,[.27,.31,.33],{rx:last?2.6:tiers[i+1][0]/2-.2,rz:last?.15:tiers[i+1][1]/2-.2,lift:.62,nu:8,nv:3,eave:[.90,.89,.85]})
    // Dormer gables on alternate faces.
    if(!last){
      const side=i%2
      for(const s of [-1,1]){
        const g=side?l*.32:w*.26,a=side?[s*(w/2+.9),0]:[0,s*(l/2+.9)],H=2.6
        const P=(u,v,d)=>side?[a[0]-s*d,y+v,u*s]:[u*s,y+v,a[1]-s*d]
        f.paint([.93,.92,.88],MATT).tri(P(-g/2,.45,0),P(g/2,.45,0),P(0,H-.1,0))
        f.paint([.27,.31,.33],ROOF)
        for(const e of [-1,1])f.quad(P(e*(g/2+.5),.18,-.45),P(0,H+.2,-.45),P(0,H+.2,3.2),P(e*(g/2+.5),.18,3.2),{uv:[[0,0],[0,g*.7],[3.6,g*.7],[3.6,0]]})
        f.paint([.16,.13,.11],WOOD);for(const e of [-1,1])f.bar(P(e*(g/2+.5),.16,-.42),P(0,H+.16,-.42),.12,.3)
      }
    }
    y+=last?2.9:1.7
  })
  f.paint(gold,STEEL);for(const s of [-1,1])f.tube([[s*2.4,y-.1,0,.22],[s*2.7,y+.7,0,.2],[s*2.5,y+1.4,0,.1],[s*2.2,y+1.7,0,.03]],7)
  return f
}
// A row of town houses open to the street with blinds, lanterns and signs.
export function machiya(seed){
  const f=new Form(),r=rng(seed),n=3,W=6.4
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*W,h=5.1+r()*.7,l=10,tone=r()<.5?[.23,.165,.115]:[.30,.22,.15]
    f.paint(stone,CONCRETE).box(x,-1.2,0,W,1.35,l+1.4,{ground:.7})
    f.paint(plaster,MATT).box(x,.15,0,W-.1,h,l,{sides:'fblr',ground:.85})
    for(const q of [-1,1])f.tri([x-q*(W-.1)/2,h+.15,q*l/2],[x+q*(W-.1)/2,h+.15,q*l/2],[x,h+.15,q*l/2])
    f.paint(tone,WOOD).box(x,.15,l/2+.03,W-.1,2.75,.06,{sides:'b'})
    for(const e of [-1,0,1])f.box(x+e*(W/2-.12),.15,l/2+.08,.2,h,.2)
    lattice(f,x-1.45,.55,l/2+.08,2.6,2.0,1);lattice(f,x,3.35,l/2+.08,W-1.4,1.35,1,14)
    // The shop opening with a split curtain.
    f.paint([.10,.075,.055],MATT).quad([x+.2,.15,l/2+.1],[x+2.9,.15,l/2+.1],[x+2.9,2.7,l/2+.1],[x+.2,2.7,l/2+.1])
    f.paint([.98,.78,.45],LAMP).box(x+1.55,2.2,l/2+.12,1.8,.10,.02,{sides:'b'})
    f.paint([[.13,.20,.42],[.60,.12,.10],[.16,.33,.24]][(i+seed)%3],CLOTH);for(let k=0;k<4;k++)f.quad([x+.28+k*.65,1.75,l/2+.24],[x+.88+k*.65,1.75,l/2+.22],[x+.88+k*.65,2.62,l/2+.2],[x+.28+k*.65,2.62,l/2+.2])
    sheet(f,'shop'+((i*3+seed)%8),[x-2.9,2.92,l/2+1.0],[x+2.9,2.92,l/2+1.0],[x+2.9,3.62,l/2+.86],[x-2.9,3.62,l/2+.86])
    // Lean-to over the street and the main roof along the row.
    const y=2.86
    f.paint(slate,ROOF).quad([x-W/2,y-.2,l/2+1.5],[x+W/2,y-.2,l/2+1.5],[x+W/2,y+.45,l/2+.02],[x-W/2,y+.45,l/2+.02])
    f.paint(timber,WOOD).box(x,y-.34,l/2+1.46,W,.14,.08)
    const top=h+.15,e=l/2+1.0,rise=2.2
    for(const q of [-1,1]){f.paint(slate,ROOF);const A=x-q*W/2,B=x+q*W/2;f.quad([A,top-.45,q*e],[B,top-.45,q*e],[B,top+rise,0],[A,top+rise,0]);f.paint(timber,WOOD).quad([B,top-.55,q*e],[A,top-.55,q*e],[A,top-.45,q*e],[B,top-.45,q*e])}
    f.paint(plaster,MATT);for(const s of [-1,1])for(const q of [-1,1])f.tri([x+s*(W/2-.05),top,q*l/2],[x+s*(W/2-.05),top,0],[x+s*(W/2-.05),top+rise*.92,0])
    f.paint(slate.map(v=>v*.75),MATT).box(x,top+rise-.1,0,W,.42,.4)
    for(const s of [-1,1])paperLamp(f,x+s*2.95,1.9,l/2+1.15,.21,s>0?[.95,.30,.14]:[.98,.86,.62])
  }
  // Something to look at on the pavement: a bench, tubs, a bicycle.
  f.paint([.40,.28,.18],WOOD).box(-7,.55,6.6,1.9,.08,.5);for(const s of [-1,1])f.box(-7+s*.8,.12,6.6,.08,.44,.44)
  f.paint([.16,.28,.10],HEDGE);for(const x of [-3.3,3.1,9])f.turn(x,.45,6.3,[[.05,0],[.42,.3],[.36,.75],[.08,1.0]],9)
  f.paint([.34,.22,.16],MATT);for(const x of [-3.3,3.1,9])f.turn(x,.1,6.3,[[.26,0],[.32,.4]],9)
  return f
}
// A steep thatched farmhouse of the mountain valleys.
export function farm(){
  const f=new Form(),w=9,l=14
  f.paint(stone,CONCRETE).box(0,-1.2,0,w+1,1.4,l+1,{ground:.7})
  f.paint(timber,WOOD).box(0,.2,0,w,2.7,l,{sides:'fblr',ground:.7})
  for(const s of [-1,1]){lattice(f,0,.6,s*(l/2+.03),5.6,1.9,s,12);for(let k=0;k<3;k++)f.paint(plaster,MATT).box(s*(w/2+.02),.7,-4+k*4,.05,1.7,2.6,{sides:'lr'})}
  const H=9.6,y=2.7
  f.paint([.42,.36,.25],THATCH)
  for(const s of [-1,1]){f.quad([s*(w/2+1),y,-s*-(l/2+1)],[s*(w/2+1),y,s*-(l/2+1)],[0,H,s*-(l/2+.2)],[0,H,s*(l/2+.2)]);f.quad([s*(w/2+1),y-.55,s*(l/2+1)],[s*(w/2+1),y-.55,-s*(l/2+1)],[s*(w/2+1),y,-s*(l/2+1)],[s*(w/2+1),y,s*(l/2+1)])}
  for(const s of [-1,1]){
    f.paint([.30,.22,.15],WOOD).tri([-s*w/2,y,s*(l/2-.2)],[s*w/2,y,s*(l/2-.2)],[0,H-.7,s*(l/2-.2)])
    f.paint([.84,.80,.68],MATT);for(const [h,q] of [[3.7,3.2],[5.8,1.7]])f.box(0,h,s*(l/2-.16),q,1.1,.05,{sides:s>0?'b':'f'})
    f.paint([.34,.29,.20],THATCH);for(const e of [-1,1])f.bar([e*(w/2+1),y-.25,s*(l/2+1)],[0,H-.2,s*(l/2+.25)],.6,.7)
  }
  f.paint([.36,.30,.20],THATCH).bar([0,H+.05,-l/2-.3],[0,H+.05,l/2+.3],1.1,.6,{caps:true})
  return f
}
// Two-storey family house under glazed tiles.
export function house(seed){
  const f=new Form(),r=rng(seed),w=9.5,l=7.8
  f.paint(stone,CONCRETE).box(0,-1.2,0,w+.6,1.4,l+.6,{ground:.7})
  f.paint(DYE,MATT).box(0,.2,0,w,2.9,l,{sides:'fblr',ground:.85});f.box(-.8,3.1,0,w-2.8,2.6,l-1.4,{sides:'fblr'})
  const roof=[[.20,.24,.31],[.30,.18,.14],[.17,.19,.20]][seed%3]
  hip(f,0,3.05,0,w,l,1.0,.85,roof,{rx:w/2-1.5,rz:l/2-1.3,lift:.05,nu:4,nv:2})
  hip(f,-.8,5.7,0,w-2.8,l-1.4,1.7,.8,roof,{lift:.08,nu:4,nv:2})
  f.paint([.12,.16,.18],GLASS)
  for(const s of [-1,1]){for(const x of [-2.9,2.6])f.box(x,.75,s*(l/2+.02),2,1.7,.06,{sides:'fb'});for(const x of [-2.6,1])f.box(x,3.75,s*(l/2-.68),1.7,1.2,.06,{sides:'fb'})}
  f.paint([.55,.55,.53],STEEL);for(const s of [-1,1])for(const x of [-2.9,2.6]){f.box(x,.7,s*(l/2+.05),2.1,.07,.06,{sides:'fbt'});f.box(x,.75,s*(l/2+.05),.06,1.7,.05,{sides:'fb'})}
  f.paint([.34,.23,.15],WOOD).box(0,.25,l/2+.03,1.1,2.1,.06,{sides:'b'})
  f.paint([.90,.90,.88],MATT).box(w/2+.2,.3,-1.4,.36,.72,.86)
  // Garden wall, gate and clipped pines.
  f.paint([.62,.61,.57],CONCRETE);for(const s of [-1,1]){f.box(s*(w/4+1.6),-1,l/2+3.4,w/2-1.2,2.1,.2)}
  f.paint(roof,ROOF);for(const s of [-1,1])f.box(s*(w/4+1.6),1.1,l/2+3.4,w/2-1.1,.14,.5)
  for(const x of [-w/2+.4,w/2-.6]){
    f.paint([.30,.22,.16],WOOD).tube([[x,-.3,l/2+2.2,.14],[x+.25,1.1,l/2+2.3,.1],[x-.1,2.5,l/2+2.2,.05]],6)
    f.paint([.12,.23,.10],HEDGE);for(const [dx,y,R] of [[.7,1.2,.6],[-.5,1.7,.52],[.1,2.4,.5]])f.turn(x+dx,y,l/2+2.25,[[.05,0],[R,.14],[R*.8,.34],[.05,.46]],9)
  }
  return f
}
// A white block of flats with long balconies, stairs and water tank.
export function mansion(seed,floors){
  const f=new Form(),w=20+seed%3*4,l=11,F=3,H=floors*F
  f.paint(DYE,MATT).box(0,-1,0,w,H+1,l,{ground:.8})
  for(let k=0;k<floors;k++)for(const s of [1]){
    const y=k*F
    f.paint([.13,.17,.19],GLASS).quad([-w/2+.4,y+.1,l/2+.03],[w/2-.4,y+.1,l/2+.03],[w/2-.4,y+2.3,l/2+.03],[-w/2+.4,y+2.3,l/2+.03])
    f.paint([.85,.85,.82],MATT).box(0,y-.1,l/2+.8,w,.16,1.6);f.box(0,y+.05,l/2+1.55,w,1.0,.1)
    const n=(w/4)|0;for(let i=0;i<=n;i++)f.box(-w/2+w*i/n,y,l/2+.75,.12,F,1.5)
    if(k%2===seed%2){f.paint([.80,.82,.86],CLOTH).quad([-w/3,y+.55,l/2+1.64],[-w/3+1.4,y+.55,l/2+1.64],[-w/3+1.4,y+1.3,l/2+1.64],[-w/3,y+1.3,l/2+1.64])}
    f.paint([.13,.17,.19],GLASS);for(let i=0;i<n;i++)f.box(-w/2+w*(i+.5)/n,y+.9,-l/2-.02,1.3,1.1,.05,{sides:'f'})
    f.paint([.70,.70,.68],MATT).box(0,y-.1,-l/2-.7,w,.14,1.4)
  }
  f.paint([.75,.75,.72],CONCRETE).box(-w/2+2.4,H,0,4,3,4.6);f.paint([.80,.78,.66],MATT).box(w/4,H+.6,0,3,2.2,2.4)
  f.paint([.5,.5,.5],STEEL);for(const e of [-1,1])f.bar([w/4+e,H,1],[w/4+e,H+.7,1],.1)
  return f
}
// Offices and arcades of the neon street, signs down the corners.
export function office(seed,floors){
  const f=new Form(),r=rng(seed),w=11+seed%3*2,l=12,F=3.5,H=floors*F
  f.paint(DYE,FACADE).box(0,4,0,w,H-4,l,{sides:'fblr'})
  f.paint([.20,.21,.22],MATT).box(0,-1,0,w-.2,5,l-.2,{sides:'fblr',ground:.7})
  f.paint([.50,.50,.49],CONCRETE).box(0,H,0,w+.3,.9,l+.3);f.box(0,H+.9,0,3.6,2.6,3.6)
  // Shop windows: a lit ceiling, shelves, people-high goods and frames.
  const bays=4,q=(w-1)/bays
  for(let i=0;i<bays;i++){
    const x=-w/2+.5+q*(i+.5),z=l/2-.08
    f.paint([.17,.15,.13],MATT).quad([x-q/2,.2,z],[x+q/2,.2,z],[x+q/2,2.85,z],[x-q/2,2.85,z])
    f.paint([1,.90,.70],LAMP).quad([x-q/2+.1,2.5,z+.03],[x+q/2-.1,2.5,z+.03],[x+q/2-.1,2.72,z+.03],[x-q/2+.1,2.72,z+.03])
    if(i!==1)for(let r0=0;r0<3;r0++)for(let k=0;k<6;k++){f.paint([[.86,.30,.22],[.90,.72,.30],[.28,.52,.62],[.80,.80,.74],[.36,.56,.30]][(k*3+r0+i+seed)%5],LAMP).box(x-q*.38+k*q*.15,.55+r0*.62,z+.05,q*.11,.34,.05,{sides:'b'})}
    else f.paint([.98,.84,.58],LAMP).quad([x-q*.32,.25,z+.04],[x+q*.32,.25,z+.04],[x+q*.32,2.3,z+.04],[x-q*.32,2.3,z+.04])
    f.paint([.30,.31,.32],STEEL);for(const e of [-1,1])f.box(x+e*q/2,.2,l/2+.02,.12,2.7,.12)
  }
  sheet(f,'shop'+seed%8,[-w/2+.2,2.95,l/2+.3],[w/2-.2,2.95,l/2+.3],[w/2-.2,4.3,l/2+.24],[-w/2+.2,4.3,l/2+.24])
  // Stacked boards on both corners, each a tube of light.
  const hues=[[.95,.18,.30],[.18,.62,.98],[.98,.76,.16],[.30,.92,.52],[.86,.30,.95]]
  for(const s of [-1,1]){
    let y=5
    for(let k=0;k<floors-1&&y<H-2;k++){
      const h=1.6+r()*1.8,x=s*(w/2+.2)
      f.paint([.08,.08,.09],MATT).box(x,y,l/2+.9,.34,h,1.5)
      f.paint(hues[(k*2+seed+(s>0?1:0))%5],LAMP)
      for(const q of [-1,1])f.quad([x+q*.18,y+.12,l/2+.9+q*.68],[x+q*.18,y+.12,l/2+.9-q*.68],[x+q*.18,y+h-.12,l/2+.9-q*.68],[x+q*.18,y+h-.12,l/2+.9+q*.68])
      f.paint([.96,.95,.90],LAMP);for(const q of [-1,1])for(let j=0;j<3;j++)f.quad([x+q*.2,y+.3+j*h*.27,l/2+.9+q*.4],[x+q*.2,y+.3+j*h*.27,l/2+.9-q*.4],[x+q*.2,y+.3+j*h*.27+h*.15,l/2+.9-q*.4],[x+q*.2,y+.3+j*h*.27+h*.15,l/2+.9+q*.4])
      y+=h+.25
    }
  }
  if(floors>6)sheet(f,['adA','adB','adC'][seed%3],[-w*.36,H+.9,l/2-.6],[w*.36,H+.9,l/2-.6],[w*.36,H+.9+w*.42,l/2-.6],[-w*.36,H+.9+w*.42,l/2-.6])
  return f
}
export function shrine(){
  const f=new Form(),w=11,l=8
  f.paint(stone,PAVED).box(0,-1.6,0,w+4,2.4,l+4,{ground:.7})
  f.box(0,-1.6,l/2+3,4,1.8,3.2);f.box(0,-1.6,l/2+5,4,.9,2)
  f.paint([.88,.86,.80],MATT).box(0,.8,0,w-1.4,3.3,l-1.2,{sides:'fblr',ground:.8})
  f.paint(red,MATT)
  for(let i=0;i<5;i++)for(const s of [-1,1])f.tube([[(i-2)*(w-.6)/4,.8,s*(l/2-.1),.2],[(i-2)*(w-.6)/4,4.4,s*(l/2-.1),.18]],10)
  for(const s of [-1,1]){f.box(0,3.9,s*(l/2-.1),w,.34,.3);f.box(s*(w/2-.3),3.9,0,.3,.34,l)}
  lattice(f,0,1.1,l/2-.56,4.4,2.5,1,10)
  hip(f,0,4.35,0,w,l,3.6,1.9,[.24,.31,.27],{rx:3.6,rz:.2,lift:.8,nu:8,nv:4})
  f.paint(gold,STEEL);for(const s of [-1,1]){f.bar([s*3.2,7.8,-.1],[s*4.6,9.6,-.5],.16);f.bar([s*3.2,7.8,.1],[s*4.6,9.6,.5],.16)}
  paperLamp(f,-2.6,2.4,l/2+.5,.34,[.96,.90,.74]);paperLamp(f,2.6,2.4,l/2+.5,.34,[.96,.90,.74])
  f.paint([.40,.27,.17],WOOD).box(0,.8,l/2+.7,2.2,.8,.9)
  for(const s of [-1,1])stoneLantern(f,s*4.4,-1.2,l/2+5)
  return f
}
function stoneLantern(f,x,y,z){
  f.paint([.52,.52,.49],CONCRETE).turn(x,y,z,[[.42,0,.7],[.42,.2],[.2,.3],[.17,1.3],[.36,1.45],[.36,1.55]],8)
  f.box(x,y+1.55,z,.5,.5,.5);f.paint([1,.80,.46],LAMP);for(const s of [-1,1]){f.quad([x-s*.15,y+1.65,z+s*.26],[x+s*.15,y+1.65,z+s*.26],[x+s*.15,y+1.95,z+s*.26],[x-s*.15,y+1.95,z+s*.26])}
  f.paint([.46,.47,.44],CONCRETE).turn(x,y+2.05,z,[[.5,0],[.44,.12],[.14,.42],[.1,.6],[.02,.75]],8)
}
export function lantern(){const f=new Form();stoneLantern(f,0,-.2,0);return f}
export function vending(){
  const f=new Form(),tones=[[.80,.10,.10],[.12,.34,.70],[.90,.90,.88]]
  for(let i=0;i<3;i++){
    const x=(i-1)*1.12
    f.paint(tones[i],MATT).box(x,0,0,1.02,1.86,.78)
    f.paint([.93,.96,1],LAMP).quad([x-.42,.86,.40],[x+.42,.86,.40],[x+.42,1.72,.40],[x-.42,1.72,.40])
    const c=[[.78,.16,.12],[.16,.5,.24],[.95,.7,.1],[.15,.3,.65],[.5,.28,.12]]
    for(let r=0;r<3;r++)for(let k=0;k<6;k++){f.paint(c[(r*3+k+i)%5],MATT).box(x-.35+k*.14,.94+r*.27,.42,.08,.18,.05,{sides:'blr'})}
    f.paint([.06,.06,.07],MATT).box(x,.2,.40,.6,.18,.02,{sides:'b'})
  }
  f.paint([.18,.20,.22],MATT).box(1.95,0,.05,.5,1.05,.5)
  return f
}
// Carp streamers on a tall pole.
export function carp(){
  const f=new Form()
  f.paint([.80,.80,.78],STEEL).tube([[0,-.4,0,.09],[0,11.5,0,.05]],7)
  f.paint(gold,STEEL).turn(0,11.5,0,[[.02,0],[.22,.22],[.02,.44]],8)
  const list=[[[.10,.11,.14],10.6,4.6],[[.72,.13,.12],9.3,4],[[.15,.32,.62],8.1,3.4],[[.16,.46,.30],7.0,2.8]]
  for(const [c,y,L] of list){
    const n=7,ring=i=>{const t=i/n,R=(.42-.12*t)*(L/4.6)+.06,w=.22*sin(t*6+y)*t;return [.12+L*t,y-.28*t*t*L*.4+w*.4,w,R]}
    f.paint([.93,.92,.88],CLOTH).tube([[.1,y,0,.44*L/4.6],ring(.5)],9)
    f.paint(c,CLOTH).tube(Array.from({length:n},(_,i)=>ring(i+.5)),9)
    const e=ring(n-.5);f.tri([e[0]-.1,e[1],e[2]],[e[0]+.8,e[1]+.42,e[2]+.1],[e[0]+.35,e[1],e[2]]);f.tri([e[0]-.1,e[1],e[2]],[e[0]+.35,e[1],e[2]],[e[0]+.8,e[1]-.42,e[2]+.1])
    const h=ring(1.2);f.paint([.95,.95,.92],MATT);for(const s of [-1,1])f.turn(h[0],h[1]+.1,h[2]+s*h[3]*.9,[[.01,-.1],[.1,0],[.01,.1]],8);f.paint([.05,.05,.05],MATT);for(const s of [-1,1])f.turn(h[0],h[1]+.1,h[2]+s*h[3]*.97,[[.01,-.05],[.05,0],[.01,.05]],8)
  }
  return f
}
// Tall festival banners in a row.
export function banners(){
  const f=new Form(),c=[[.76,.12,.14],[.14,.24,.52],[.93,.90,.84],[.85,.55,.12],[.20,.42,.28]]
  for(let i=0;i<5;i++){
    const x=(i-2)*2.2
    f.paint([.82,.82,.80],STEEL).tube([[x,-.3,0,.03],[x,4.3,0,.025]],5);f.bar([x,4.2,0],[x+.75,4.2,0],.03)
    for(let k=0;k<6;k++){const a=1+k*.53,z=q=>.08*sin(q*1.9+i);f.paint(k%3===1?[.95,.94,.90]:c[i],CLOTH).quad([x+.03,a,z(a)*.3],[x+.75,a,z(a)],[x+.75,a+.53,z(a+.53)],[x+.03,a+.53,z(a+.53)*.3])}
  }
  return f
}
// People in light summer robes, one with a parasol.
export function strollers(seed){
  const f=new Form(),r=rng(seed),c=[[.68,.20,.30],[.20,.28,.50],[.82,.76,.66],[.30,.44,.36],[.78,.46,.52]]
  for(let i=0;i<4;i++){
    const x=(i-1.5)*1.1+(r()-.5)*.5,z=(r()-.5)*1.8,t=c[(i+seed)%5]
    man(f,x,0,z,t,t.map(v=>v*.86));f.paint([.72,.56,.22],CLOTH).turn(x,.82,z,[[.2,0],[.21,.2]],8);f.paint([.07,.055,.05],MATT).turn(x,1.52,z+.02,[[.11,0],[.125,.1],[.06,.2]],8)
    if(i===seed%4){f.paint([.35,.25,.16],WOOD).bar([x+.22,.95,z],[x+.2,2.05,z],.03);f.paint([.80,.18,.20],CLOTH).turn(x+.2,1.85,z,[[.8,0],[.45,.17],[.02,.27]],12)}
  }
  return f
}
export const japan={
  torii:[()=>torii(1.15),900],
  toriiGreat:[()=>torii(4.9),2600],
  toriiRow:[()=>{const f=new Form();for(let i=0;i<9;i++)f.add(torii(.62,false),p=>[p[0],p[1]+i*.16,p[2]-i*1.7]);return f},520],
  pagoda:[pagoda,2400],
  castle:[castle,2600],
  machiyaA:[()=>machiya(1),700],
  machiyaB:[()=>machiya(5),700],
  farm:[farm,1100],
  houseA:[()=>house(1),900],
  houseB:[()=>house(2),900],
  houseC:[()=>house(3),900],
  mansionA:[()=>mansion(1,6),1600],
  mansionB:[()=>mansion(2,11),2100],
  officeA:[()=>office(1,5),1300],
  officeB:[()=>office(2,8),1700],
  officeC:[()=>office(5,11),2100],
  shrine:[shrine,1100],
  lantern:[lantern,260],
  vending:[vending,220],
  carp:[carp,620],
  banners:[banners,360],
  strollersA:[()=>strollers(1),240],
  strollersB:[()=>strollers(3),240]
}
