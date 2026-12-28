// Models for the plains: built from measurements when the road opens, so
// they cost no download. Local metres, x right, y up, z towards the viewer.
// A vertex painted DYE takes the colour of its instance.
import {Form,MATT,CONCRETE,BRICK,TIN,STEEL,FACADE,LAMP,SIGN,LEAF,WOOD,GLASS,THATCH,STRIPE,TOWER,CLOTH} from './form.js'
import {cell} from './atlas.js'

const {sin,cos,PI,min,max,abs}=Math
const TAU=PI*2
export const DYE=[1,0,1]
const grey=[.55,.54,.52],pale=[.74,.72,.67],dark=[.16,.17,.18],rust=[.42,.24,.15],white=[.84,.83,.79],
  soil=[.36,.29,.21],teak=[.33,.23,.15],leafA=[.19,.30,.09],leafB=[.27,.39,.12]
function rng(seed){let x=seed|0;return ()=>{x=x+0x6d2b79f5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const sheet=(f,name,a,b,c,d)=>{
  const [u0,v0,u1,v1]=cell(name),k=f.kind,col=f.colour
  f.paint([1,1,1],SIGN).quad(a,b,c,d,{uv:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]});f.paint(col,k)
}

// ---- roadside ----------------------------------------------------------
function lamp(arms){
  const f=new Form()
  f.paint([.62,.64,.65],STEEL)
  f.turn(0,0,0,[[.26,0,.6],[.26,.05],[.19,.07],[.17,.7],[.12,.72],[.085,6],[.062,10.2]],8)
  for(const s of arms){
    f.tube([[0,9.6,0,.05],[s*.5,10.5,0,.046],[s*1.6,11.0,0,.042],[s*3.0,11.15,0,.04]],6)
    f.paint([.40,.42,.44],STEEL).box(s*3.35,11.08,0,.95,.12,.30)
    f.paint([1,.95,.82],LAMP).quad([s*3.35-.36,11.07,.11],[s*3.35+.36,11.07,.11],[s*3.35+.36,11.07,-.11],[s*3.35-.36,11.07,-.11])
    f.paint([.62,.64,.65],STEEL)
  }
  return f
}
function kmStone(){
  const f=new Form()
  f.paint([.86,.84,.76],MATT).box(0,-.1,0,.34,.62,.13)
  f.paint([.86,.62,.08],MATT)
  for(let i=0;i<7;i++){
    const a=PI*i/7,b=PI*(i+1)/7,r=.17
    f.quad([cos(b)*r,.52,.065],[cos(a)*r,.52,.065],[cos(a)*r,.52+sin(a)*r,.065],[cos(b)*r,.52+sin(b)*r,.065])
    f.quad([cos(a)*r,.52,-.065],[cos(b)*r,.52,-.065],[cos(b)*r,.52+sin(b)*r,-.065],[cos(a)*r,.52+sin(a)*r,-.065])
    f.quad([cos(a)*r,.52+sin(a)*r,.065],[cos(a)*r,.52+sin(a)*r,-.065],[cos(b)*r,.52+sin(b)*r,-.065],[cos(b)*r,.52+sin(b)*r,.065])
  }
  return f
}
function gantry(names,width=21){
  const f=new Form(),x0=-width/2,x1=width/2
  f.paint([.60,.62,.63],STEEL)
  for(const x of [x0,x1]){
    f.box(x,-.4,0,1.1,.75,1.1)
    for(const z of [-.32,.32])f.tube([[x,.2,z,.13],[x,8.1,z,.11]],7)
    for(let i=0;i<7;i++)f.bar([x,.5+i*1.05,i%2?-.32:.32],[x,1.55+i*1.05,i%2?.32:-.32],.06)
  }
  for(const [y,z] of [[6.4,-.32],[6.4,.32],[7.7,-.32],[7.7,.32]])f.bar([x0,y,z],[x1,y,z],.12)
  const n=14
  for(let i=0;i<n;i++){
    const a=x0+width*i/n,b=x0+width*(i+1)/n
    for(const z of [-.32,.32])f.bar([a,i%2?6.4:7.7,z],[b,i%2?7.7:6.4,z],.055)
    f.bar([a,7.7,-.32],[b,7.7,.32],.05)
  }
  const w=min(6.2,width/names.length-.5),gap=width/names.length
  names.forEach((name,i)=>{
    const c=x0+gap*(i+.5),h=w*.5
    f.paint([.30,.32,.33],STEEL).box(c,7.05-h/2,.50,w+.12,h+.12,.07,{sides:'blrtf'})
    sheet(f,name,[c-w/2,7.11-h/2,.545],[c+w/2,7.11-h/2,.545],[c+w/2,7.11+h/2,.545],[c-w/2,7.11+h/2,.545])
  })
  return f
}
// A wide board over the line, with pennants and two flags.
function arch(name){
  const f=gantry([],20.4)
  f.paint([.30,.32,.33],STEEL).box(0,6.15,.52,17.2,3.5,.1,{sides:'blrtd'})
  sheet(f,name,[-8.5,6.22,.6],[8.5,6.22,.6],[8.5,9.55,.6],[-8.5,9.55,.6])
  for(const x of [-10.2,10.2]){
    f.paint([.75,.76,.77],STEEL).tube([[x,8.1,0,.05],[x,12.4,0,.03]],6)
    f.paint([.02,.36,.24],CLOTH)
    for(let i=0;i<5;i++){const z=t=>.16*sin(t*5)*t;f.quad([x+i*.5,10.6,z(i/5)],[x+(i+1)*.5,10.6,z((i+1)/5)],[x+(i+1)*.5,12.1,z((i+1)/5)],[x+i*.5,12.1,z(i/5)])}
    f.paint([.82,.10,.14],CLOTH).turn(x+1.1,11.35,0,[[.001,0]],3)
  }
  const tones=[[.80,.12,.12],[.95,.72,.10],[.05,.42,.28],[.92,.90,.84],[.10,.34,.62]]
  for(let i=0;i<34;i++){
    const x=-9.9+i*.6,y=6.05-.28*sin((i+.5)/34*PI*4)**2
    f.paint(tones[i%5],CLOTH).tri([x-.2,y,.42],[x+.2,y,.42],[x,y-.52,.44])
  }
  return f
}
function barrier(){
  const f=new Form()
  f.paint([.86,.85,.80],MATT)
  f.sweep?.length
  f.box(0,0,0,2.4,.22,.62);f.box(0,.22,0,2.4,.62,.24)
  f.paint([.80,.13,.10],MATT)
  for(const x of [-.9,-.3,.3,.9])f.box(x,.36,0,.3,.34,.262,{sides:'fb'})
  return f
}
function billboard(name){
  const f=new Form()
  f.paint([.36,.38,.40],STEEL)
  for(const x of [-3.4,3.4]){
    f.bar([x,-1,0],[x,12.2,0],.26);f.bar([x,-1,-2.6],[x,8,0],.18)
    for(let i=0;i<5;i++)f.bar([x,1+i*1.5,0],[x,1.2+i*1.5,-2.6+(1+i*1.5)*.29],.08)
  }
  for(let i=0;i<4;i++)f.bar([-5,6.3+i*1.9,.18],[5,6.3+i*1.9,.18],.12)
  f.paint([.5,.5,.48],STEEL).box(0,5.9,.36,10.6,6.3,.16,{sides:'flrtd'})
  sheet(f,name,[-5.2,6,.45],[5.2,6,.45],[5.2,12.1,.45],[-5.2,12.1,.45])
  return f
}
function pole(){
  const f=new Form()
  f.paint([.60,.58,.54],CONCRETE).box(0,-.6,0,.27,9.6,.22,{taper:.42})
  f.paint([.32,.30,.28],STEEL).bar([-.85,8.35,0],[.85,8.35,0],.09)
  f.bar([-.7,8.35,0],[0,7.6,0],.05);f.bar([.7,8.35,0],[0,7.6,0],.05)
  f.paint([.52,.30,.2],MATT)
  for(const x of [-.78,0,.78])f.turn(x,8.4,0,[[.05,0],[.07,.05],[.04,.09],[.06,.14],[.02,.2]],6)
  return f
}
function pylon(){
  const f=new Form(),H=44
  f.paint([.60,.62,.62],STEEL)
  const half=h=>h<27?4.2-(3.1*h/27):1.1-.5*(h-27)/17
  const c=[[1,1],[-1,1],[-1,-1],[1,-1]]
  const lv=[0,5.5,11,16,20.5,24.5,28,31,34,37,40,H]
  for(let i=1;i<lv.length;i++){
    const a=lv[i-1],b=lv[i],p=half(a),q=half(b),t=.24-.1*a/H
    for(let k=0;k<4;k++){
      const [x,z]=c[k],[X,Z]=c[(k+1)%4]
      f.bar([x*p,a,z*p],[x*q,b,z*q],t)
      f.bar([x*p,a,z*p],[X*q,b,Z*q],t*.5);f.bar([X*p,a,Z*p],[x*q,b,z*q],t*.5)
      f.bar([x*q,b,z*q],[X*q,b,Z*q],t*.5)
    }
  }
  for(const [h,w] of [[29,6.6],[34.6,5.6],[40,4.6]])for(const s of [-1,1]){
    const q=half(h)
    for(const z of [-q,q]){f.bar([s*q,h,z],[s*w,h+.5,0],.12);f.bar([s*q,h+1.9,z],[s*w,h+.55,0],.1)}
    f.paint([.38,.24,.18],MATT).tube([[s*w,h+.4,0,.12],[s*w,h-1.4,0,.12]],5)
    f.paint([.60,.62,.62],STEEL)
  }
  return f
}

// ---- plants ------------------------------------------------------------
// Fronds are real leaflets, no cut-out textures. uv.y is the freedom to
// sway: nothing at the root, everything at the tips.
function frond(f,base,yaw,rise,length,width,pairs,droop,col,sweep=.55){
  const p=t=>{
    const r=length*(t-.12*t*t),h=rise*t*length-droop*t*t*length
    return [base[0]+cos(yaw)*r,base[1]+h,base[2]+sin(yaw)*r]
  }
  const side=[-sin(yaw),0,cos(yaw)]
  f.paint([col[0]*1.25,col[1]*1.05,col[2]*.9],LEAF)
  let last=null
  for(let i=0;i<=6;i++){
    const t=i/6,c=p(t),w=.055*(1-t*.8)
    const ring=[f.vertex([c[0]+side[0]*w,c[1],c[2]+side[2]*w],[side[0]*.4,.9,side[2]*.4],0,t),
      f.vertex([c[0]-side[0]*w,c[1],c[2]-side[2]*w],[-side[0]*.4,.9,-side[2]*.4],0,t)]
    if(last)f.idx.push(last[0],last[1],ring[1],last[0],ring[1],ring[0])
    last=ring
  }
  for(let i=0;i<pairs;i++){
    const t=.13+.86*(i+.5)/pairs,c=p(t),e=p(min(1,t+.05))
    const l=width*(.42+1.9*t*(1-t)+.12)*(1-.35*t*t)
    const dir=[e[0]-c[0],e[1]-c[1],e[2]-c[2]],k=1/Math.hypot(...dir)
    const s0=.93+.16*((i*7)%5)/5
    f.paint([col[0]*s0,col[1]*s0,col[2]*s0],LEAF)
    for(const s of [-1,1]){
      const hang=.22+.42*t
      const tip=[c[0]+side[0]*s*l+dir[0]*k*l*sweep,c[1]-l*hang+dir[1]*k*l*.3,c[2]+side[2]*s*l+dir[2]*k*l*sweep]
      const b=length/pairs*.40,n=[side[0]*s*hang*.8,.92,side[2]*s*hang*.8]
      const A=f.vertex([c[0]-dir[0]*k*b,c[1]-dir[1]*k*b,c[2]-dir[2]*k*b],n,0,t,.72)
      f.vertex([c[0]+dir[0]*k*b,c[1]+dir[1]*k*b,c[2]+dir[2]*k*b],n,1,t,.72)
      f.vertex(tip,n,.5,min(1,t+.25),1)
      f.idx.push(A,A+1,A+2)
    }
  }
}
function palm(seed,H,lite=false){
  const f=new Form(),r=rng(seed),lean=.9+r()*1.4,a=r()*TAU
  const trunk=[]
  for(let i=0;i<=(lite?3:7);i++){
    const t=i/(lite?3:7)
    trunk.push([cos(a)*lean*t*t,-.4+(H+.4)*t,sin(a)*lean*t*t,(.21-.09*t)*(i===0?1.35:1),.55+.45*t])
  }
  f.paint([.44,.39,.32],WOOD).tube(trunk,lite?5:8)
  const top=trunk.at(-1).slice(0,3)
  const n=lite?11:19
  for(let i=0;i<n;i++){
    const t=i/n,yaw=i*2.39996+r()*.3
    const rise=.95-1.12*t+r()*.12
    const c=t>.86?[.46,.36,.17]:t<.25?leafB:leafA
    frond(f,top,yaw,rise,3.5+r()*.9,1.05,lite?7:15,.62+t*.34,c.map(v=>v*(.86+.24*r())))
  }
  if(!lite){
    f.paint([.36,.42,.14],MATT)
    for(let i=0;i<7;i++){
      const y=i*1.1+r(),d=.26+.1*r()
      f.turn(top[0]+cos(y)*d,top[1]-.52-.2*r(),top[2]+sin(y)*d,[[.02,0],[.13,.07],[.15,.17],[.09,.28],[.01,.32]],6)
    }
  }
  return f
}
function betel(seed,H,lite=false){
  const f=new Form(),r=rng(seed)
  f.paint([.50,.49,.42],WOOD).tube([[0,-.4,0,.12,.6],[.05,H*.5,.04,.085],[.12,H-.9,.06,.075]],lite?4:7)
  f.paint([.33,.44,.18],LEAF).tube([[.12,H-.9,.06,.10],[.13,H,.06,.08]],lite?4:7)
  const n=lite?6:9
  for(let i=0;i<n;i++)frond(f,[.13,H,.06],i*2.39996,.98-.9*i/n,1.9+r()*.4,.62,lite?5:11,.62,leafA.map(v=>v*(.9+.3*r())))
  return f
}
function banana(seed,lite=false){
  const f=new Form(),r=rng(seed)
  for(let p=0;p<(lite?2:4);p++){
    const x=(r()-.5)*2.1,z=(r()-.5)*2.1,h=2.1+r()*1.5
    f.paint([.40,.44,.20],LEAF).tube([[x,-.2,z,.14,.6],[x,h,z,.09]],6)
    const n=lite?5:8
    for(let i=0;i<n;i++){
      const yaw=i*2.4+r()*.5,L=1.7+r()*.8,rise=.95-.8*i/n
      const s=[-sin(yaw),cos(yaw)],c=.82+r()*.36,seg=lite?3:5
      f.paint([.25*c,.41*c,.11*c],LEAF)
      let last=null
      for(let k=0;k<=seg;k++){
        const t=k/seg,R=L*t*.86,y=h+L*(rise*t-.92*t*t),w=.32*Math.sqrt(max(0,t*(1-t)*3.4))+.03
        const row=[]
        for(const j of [-1,0,1])row.push(f.vertex([x+cos(yaw)*R+s[0]*w*j,y-(j?w*.38:0),z+sin(yaw)*R+s[1]*w*j],[s[0]*j*.5,.84,s[1]*j*.5],j*.5+.5,t,.72+.28*t))
        if(last)for(let j=0;j<2;j++)f.idx.push(last[j],last[j+1],row[j+1],last[j],row[j+1],row[j])
        last=row
      }
    }
  }
  return f
}
function bamboo(seed,lite=false){
  const f=new Form(),r=rng(seed),n=lite?9:20
  for(let i=0;i<n;i++){
    const a=r()*TAU,d=r()*.9,x=cos(a)*d,z=sin(a)*d,H=7+r()*4.5,out=1.2+r()*2.6
    const p=t=>[x+cos(a)*out*t**2.4,H*(t-.09*t**4),z+sin(a)*out*t**2.4]
    f.paint([.42,.44,.18],WOOD).tube([0,.35,.7,1].map(t=>[...p(t),.045*(1.1-t),.55+.45*t]),lite?3:4)
    const m=lite?7:18
    for(let k=0;k<m;k++){
      const t=.32+.68*(k+r())/m,c=p(t),y=r()*TAU,L=.55+r()*.7,g=.75+r()*.5
      f.paint([.30*g,.38*g,.12*g],LEAF)
      for(const o of [0,.5]){
        const u=y+o,s=[-sin(u)*.13,cos(u)*.13]
        const A=f.vertex([c[0]-s[0],c[1],c[2]-s[1]],[0,.8,.3],0,t*.8,.8)
        f.vertex([c[0]+s[0],c[1],c[2]+s[1]],[0,.8,-.3],1,t*.8,.8)
        f.vertex([c[0]+cos(u)*L,c[1]-L*(.35+.4*r()),c[2]+sin(u)*L],[cos(u)*.3,.9,sin(u)*.3],.5,t,1)
        f.idx.push(A,A+1,A+2)
      }
    }
  }
  return f
}

// ---- village -----------------------------------------------------------
function gable(f,x,y,z,w,l,rise,over,colour,kind){
  const W=w/2+over,L=l/2+over,e=y-over*rise/(w/2)
  f.paint(colour,kind)
  const run=Math.hypot(W,y+rise-e)
  for(const s of [-1,1]){
    const a=[x+s*W,e,z-s*L],b=[x+s*W,e,z+s*L],c=[x,y+rise,z+s*L],d=[x,y+rise,z-s*L]
    f.quad(b,a,d,c,{uv:[[0,0],[2*L,0],[2*L,run],[0,run]],ao:[1,1,1,1]})
  }
}
function tinHouse(seed){
  const f=new Form(),r=rng(seed),w=4.6+r()*1.2,l=7.5+r()*3.5,h=2.5
  const old=r()
  f.paint([.47,.38,.28],CONCRETE).box(0,-.5,0,w+1.9,.95,l+1.6,{ground:.7})
  f.paint(DYE,TIN).box(0,.45,0,w,h,l,{ground:.62,sides:'fblr'})
  for(const s of [-1,1])f.tri([-w/2,.45+h,s*l/2],[w/2,.45+h,s*l/2],[0,.45+h+1.35,s*l/2])
  gable(f,0,.45+h,0,w,l,1.35,.55,old<.5?[.55,.36,.27]:[.56,.58,.58],TIN)
  // Veranda on bamboo posts, a door and two shutters.
  f.paint([.50,.50,.49],TIN).quad([w/2+.4,2.75,l/2],[w/2+.4,2.75,-l/2],[w/2+2,2.15,-l/2],[w/2+2,2.15,l/2])
  f.paint([.45,.36,.2],WOOD)
  for(let i=0;i<5;i++)f.bar([w/2+1.85,.4,-l/2+.2+i*(l-.4)/4],[w/2+1.85,2.2,-l/2+.2+i*(l-.4)/4],.08)
  f.paint([.20,.31,.32],WOOD).box(w/2+.02,.45,0,.06,1.95,.95,{sides:'r'})
  f.paint([.25,.36,.42],WOOD)
  for(const z of [-l*.3,l*.3])f.box(w/2+.02,1.15,z,.06,.95,.85,{sides:'r'})
  return f
}
function thatch(seed){
  const f=new Form(),r=rng(seed),w=3.8,l=5.5+r()*1.5
  f.paint([.52,.41,.29],MATT).box(0,-.4,0,w+1.4,.7,l+1.2,{ground:.7})
  f.paint([.56,.45,.31],THATCH).box(0,.3,0,w,2.1,l,{ground:.6,sides:'fblr'})
  gable(f,0,2.3,0,w,l,1.7,.75,[.47,.40,.26],THATCH)
  for(const s of [-1,1])f.tri([-w/2,2.4,s*l/2],[w/2,2.4,s*l/2],[0,4,s*l/2])
  f.paint([.18,.13,.09],WOOD).box(w/2+.02,.3,.2,.05,1.75,.8,{sides:'r'})
  return f
}
function haystack(){
  const f=new Form()
  f.paint([.60,.47,.25],THATCH).turn(0,-.1,0,[[1.45,0,.5],[1.75,.6],[1.8,1.4],[1.35,2.4],[.7,3.2],[.05,3.7]],12)
  f.paint([.4,.3,.18],WOOD).bar([0,3.3,0],[0,4.5,0],.08)
  return f
}
function kiln(){
  const f=new Form()
  f.paint([.58,.29,.19],BRICK).turn(0,0,0,[[2.5,-.5,.6],[2.3,.4],[1.25,38],[1.42,38.3],[1.42,39.2],[1.2,39.4]],16)
  f.paint([.80,.78,.72],MATT)
  for(const h of [27,33])f.turn(0,h,0,[[2.5-1.25*h/38+.03,0],[2.5-1.25*(h+2.2)/38+.03,2.2]],16)
  f.paint([.50,.30,.21],BRICK)
  f.box(0,-.4,0,64,2.5,15,{ground:.7,taper:.05})
  for(const x of [-24,-12,13,25])f.box(x,2.1,0,8.4,1.2,10.5,{taper:.2})
  for(let i=0;i<7;i++)f.box(-27+i*9,-.3,13.5+((i*5)%3),6.6,2.3,2.4,{ground:.7})
  return f
}
function mosque(){
  const f=new Form()
  const body=[.80,.82,.75],trim=[.22,.47,.38]
  f.paint([.66,.63,.57],CONCRETE).box(0,-.6,0,17,1.3,15,{ground:.7})
  f.paint(body,MATT).box(0,.7,0,14,5.4,11.5,{ground:.75})
  f.paint(trim,MATT).box(0,5.6,0,14.5,.42,12);f.box(0,1,0,14.1,.3,11.6)
  // Pointed arches along the front and the sides.
  const arch=(cx,cy,cz,w,h,turn)=>{
    const p=(u,v)=>turn?[cx,cy+v,cz-u]:[cx+u,cy+v,cz],pts=[[-w/2,0],[-w/2,h*.6]]
    for(let i=1;i<6;i++){const t=i/6;pts.push([-w/2*(1-t),h*(.6+.4*Math.sqrt(1-(1-t)**2)*.96)])}
    pts.push([0,h])
    const all=[...pts,...pts.slice(0,-1).reverse().map(([u,v])=>[-u,v])]
    f.paint([.12,.17,.18],GLASS)
    for(let i=1;i<all.length-1;i++)f.tri(p(...all[0]),p(...all[i]),p(...all[i+1]))
    f.paint(trim,MATT)
    for(let i=1;i<all.length;i++)f.bar(p(...all[i-1]),p(...all[i]),.16)
  }
  for(let i=-2;i<=2;i++)arch(i*2.6,.9,5.8,1.75,i?3.3:4,false)
  for(const s of [-1,1])for(let i=-1;i<=1;i++)arch(s*7.06,1,i*3.3,1.6,3.2,true)
  f.paint(trim,MATT);for(let i=0;i<=20;i++)f.box(-7+i*.7,6,6,.34,.55,.2)
  const dome=(x,z,r,h)=>{
    f.paint(body,MATT).turn(x,h,z,[[r*.92,0,.7],[r*.92,.7]],20)
    f.paint([.30,.55,.46],TILE_)
    f.turn(x,h+.7,z,[[r*.98,0],[r*1.08,r*.28],[r,r*.62],[r*.72,r*.98],[r*.32,r*1.24],[.09,r*1.42]],20)
    f.paint([.80,.62,.22],STEEL).turn(x,h+.7+r*1.4,z,[[.12,0],[.2,.25],[.05,.5],[.1,.7],[.02,1.3]],8)
  }
  dome(0,-.5,3.2,6);dome(-4.8,-.5,1.7,6);dome(4.8,-.5,1.7,6)
  const minaret=(x,z,H)=>{
    f.paint(body,MATT).turn(x,-.4,z,[[1.05,0,.6],[1.05,3],[.86,3.2],[.8,H-5]],8)
    f.paint(trim,MATT).turn(x,H-5.4,z,[[.8,0],[1.35,.45],[1.35,1.2],[.72,1.25]],8)
    f.paint(body,MATT).turn(x,H-4.2,z,[[.66,0],[.6,2.6],[.85,2.8]],8)
    f.paint([.30,.55,.46],MATT).turn(x,H-1.4,z,[[.74,0],[.82,.35],[.55,1],[.06,1.6]],10)
  }
  minaret(-8.2,5.8,21);minaret(8.2,5.8,16)
  return f
}
const TILE_=STEEL

// ---- town --------------------------------------------------------------
// Flats of a Bangladeshi town: a frame of slabs and columns, brick infill,
// verandas with railings, sunshades, tanks and unfinished columns on top.
function flats(seed,floors,w,l,o={}){
  const f=new Form(),r=rng(seed),F=3.15,H=floors*F
  const ground=o.shop?3.6:F
  f.paint(DYE,FACADE)
  const wall=(a,b,y,h,start)=>f.quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0],y+h,b[1]],[a[0],y+h,a[1]],{uv:[[start,0],[start+Math.hypot(b[0]-a[0],b[1]-a[1]),0],[start+Math.hypot(b[0]-a[0],b[1]-a[1]),h],[start,h]]})
  const c=[[-w/2,l/2],[w/2,l/2],[w/2,-l/2],[-w/2,-l/2]]
  for(let i=0;i<4;i++)wall(c[i],c[(i+1)%4],ground,H-F,i*31.7+seed)
  // Ground floor: shops with shutters and boards, or a parking level.
  if(o.shop){
    f.paint([.33,.34,.35],TIN).box(0,-.5,0,w-.3,ground+.5,l-.3,{sides:'fblr',ground:.5})
    const n=Math.max(1,Math.floor(w/3.6))
    for(let i=0;i<n;i++){
      const x=-w/2+w*(i+.5)/n
      for(const s of [-1,1]){
        const z=s*(l/2-.10),q=w/n*.44
        f.paint(i%3===1?[.13,.12,.11]:[.42,.44,.46],i%3===1?GLASS:TIN).quad([x-s*q,0,z],[x+s*q,0,z],[x+s*q,2.5,z],[x-s*q,2.5,z])
        sheet(f,'shop'+(i+seed+(s>0?3:0))%8,[x-s*q*1.08,2.55,z+s*.32],[x+s*q*1.08,2.55,z+s*.32],[x+s*q*1.08,3.45,z+s*.24],[x-s*q*1.08,3.45,z+s*.24])
      }
    }
  }else{
    f.paint([.18,.18,.18],CONCRETE).box(0,-.5,0,w-2.4,ground+.5,l-2.4,{sides:'fblr',ground:.4})
    f.paint(pale,CONCRETE)
    for(let i=0;i<=3;i++)for(const s of [-1,1])f.box(-w/2+.25+(w-.5)*i/3,-.5,s*(l/2-.25),.42,ground+.5,.42,{ground:.6})
  }
  // Slab edges, verandas and sunshades.
  for(let k=1;k<=floors;k++){
    const y=k===1?ground:ground+(k-1)*F
    f.paint([.66,.64,.60],CONCRETE).box(0,y-.14,0,w+.24,.18,l+.24,{sides:'fblr'})
    if(k===floors)break
    for(const s of [-1,1]){
      const n=Math.max(1,Math.round(w/6.5))
      for(let i=0;i<n;i++){
        if((i*3+k+seed)%4===3&&floors>4)continue
        const x=-w/2+w*(i+.5)/n,q=1.55,z=s*(l/2+.55)
        // From across the street a veranda is a slab with a front.
        if(o.lite){f.paint(DYE,MATT).box(x,y-.12,z,q*2,.57,1.15,{sides:s>0?'blrd':'flrd'});r()<.5&&(r(),r());continue}
        f.paint([.70,.68,.64],CONCRETE).box(x,y-.12,z,q*2,.15,1.15,{sides:'fblrtd'})
        f.paint(DYE,MATT).box(x,y+.03,s*(l/2+1.08),q*2,.42,.09)
        f.paint([.20,.20,.21],STEEL)
        f.bar([x-q,y+1.05,s*(l/2+1.08)],[x+q,y+1.05,s*(l/2+1.08)],.06)
        for(let j=0;j<=8;j++)f.bar([x-q+j*q/4,y+.42,s*(l/2+1.08)],[x-q+j*q/4,y+1.05,s*(l/2+1.08)],.025)
        if(r()<.5){
          f.paint([[.62,.20,.18],[.22,.42,.55],[.78,.70,.42],[.30,.52,.34]][Math.floor(r()*4)],CLOTH)
          const e=x-q+.3+r()*1.2
          f.quad([e,y+.35,s*(l/2+1.13)],[e+.95,y+.35,s*(l/2+1.13)],[e+.95,y+1.08,s*(l/2+1.13)],[e,y+1.08,s*(l/2+1.13)])
        }
      }
    }
  }
  const top=ground+(floors-1)*F
  f.paint([.52,.50,.47],CONCRETE).quad([-w/2,top,l/2],[w/2,top,l/2],[w/2,top,-l/2],[-w/2,top,-l/2])
  f.paint(DYE,MATT)
  for(const s of [-1,1]){f.box(0,top,s*l/2,w+.1,.95,.14);f.box(s*w/2,top,0,.14,.95,l)}
  f.paint([.60,.57,.53],CONCRETE).box(w*.18,top,-l*.12,3.6,2.7,4.2)
  f.paint([.12,.13,.14],MATT).turn(-w*.22,top+.4,l*.1,[[.75,0],[.8,.1],[.8,1.25],[.6,1.6],[.2,1.75]],12)
  f.paint([.60,.57,.53],CONCRETE).box(-w*.22,top,l*.1,1.9,.4,1.9)
  if(o.raw&&!o.lite){
    f.paint([.56,.53,.49],CONCRETE)
    for(let i=0;i<=3;i++)for(const s of [-1,1]){
      const x=-w/2+.3+(w-.6)*i/3,z=s*(l/2-.3)
      f.box(x,top,z,.4,2.1,.4)
      f.paint(rust,STEEL);for(const e of [-.12,.12])f.bar([x+e,top+2,z+e],[x+e*1.7,top+3,z+e],.035)
      f.paint([.56,.53,.49],CONCRETE)
    }
  }
  return f
}
function tower(seed,floors,w,l){
  const f=new Form(),F=3.7,H=floors*F
  f.paint([.60,.59,.57],CONCRETE).box(0,-.5,0,w+3,5,l+3,{ground:.6})
  f.paint(DYE,TOWER).box(0,4.5,0,w,H,l,{sides:'fblr'})
  f.paint([.66,.65,.62],CONCRETE)
  for(const s of [-1,1])f.box(s*(w/2-.4),4.5,0,1.1,H+1.2,l+.5)
  f.box(0,4.5+H,0,w,.5,l);f.box(0,5+H,0,w*.45,3.4,l*.4)
  f.paint([.5,.5,.52],STEEL).tube([[0,8.4+H,0,.16],[0,17+H,0,.05]],6)
  f.paint([1,.12,.08],LAMP).box(0,17+H,0,.3,.3,.3)
  return f
}
function shops(seed){
  const f=new Form(),r=rng(seed),n=5,w=3.3
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*w,h=2.6+r()*.25
    f.paint([[.52,.42,.33],[.40,.50,.52],[.60,.56,.48],[.44,.38,.36]][Math.floor(r()*4)],i%2?TIN:MATT).box(x,-.4,0,w-.06,h+.4,4.4,{ground:.6,sides:'fblr'})
    f.paint([.52,.50,.48],TIN).quad([x-w/2,h+.05,3.5],[x+w/2,h+.05,3.5],[x+w/2,h+.75,-2.3],[x-w/2,h+.75,-2.3])
    f.paint(i%2?[.10,.09,.08]:[.45,.46,.47],i%2?GLASS:TIN).quad([x-1.4,0,2.22],[x+1.4,0,2.22],[x+1.4,2.15,2.22],[x-1.4,2.15,2.22])
    sheet(f,'shop'+(i+seed)%8,[x-1.55,2.18,2.5],[x+1.55,2.18,2.5],[x+1.55,3.02,2.42],[x-1.55,3.02,2.42])
    f.paint([.42,.34,.2],WOOD);for(const s of [-1,1])f.bar([x+s*1.5,-.2,3.4],[x+s*1.5,h+.05,3.4],.09)
    f.paint([[.70,.20,.15],[.16,.36,.60],[.85,.66,.16]][i%3],MATT).box(x-.6,0,3,.42,.78,.42)
    f.paint([.40,.30,.19],WOOD).box(x+.55,.36,3.0,1.3,.07,.36);f.box(x+.05,0,3.0,.07,.36,.3);f.box(x+1.05,0,3.0,.07,.36,.3)
  }
  return f
}

// ---- rivers ------------------------------------------------------------
function hull(f,stations,colour,kind=WOOD){
  // stations: [z, half width, gunwale, keel]
  f.paint(colour,kind)
  let last=null
  for(const [z,w,g,k] of stations){
    const row=[[-w,g,z],[-w*.82,k+(g-k)*.42,z],[-w*.3,k,z],[w*.3,k,z],[w*.82,k+(g-k)*.42,z],[w,g,z]]
    if(last)for(let i=0;i<5;i++)f.quad(last[i],last[i+1],row[i+1],row[i],{ao:[i===0||i===4?1:.6,.6,.6,i===0||i===4?1:.6]})
    last=row
  }
}
function nouka(){
  const f=new Form()
  hull(f,[[-5.6,.06,1.5,1.2],[-4.2,.62,.72,.1],[-2,1.02,.42,-.32],[1.2,1.06,.40,-.36],[3.6,.66,.66,0],[5,.05,1.3,1.1]],[.20,.15,.11])
  f.paint([.46,.35,.22],WOOD).quad([-.9,.32,-2.6],[.9,.32,-2.6],[.9,.32,2.8],[-.9,.32,2.8])
  f.paint([.52,.42,.25],THATCH)
  const n=7
  for(let i=0;i<n;i++){
    const a=PI*i/n,b=PI*(i+1)/n,q=t=>[cos(t)*.98,.4+sin(t)*1.15]
    const [x,y]=q(a),[X,Y]=q(b)
    f.quad([x,y,1.9],[X,Y,1.9],[X,Y,-1],[x,y,-1])
  }
  f.paint([.40,.30,.17],WOOD).bar([.3,.6,3.4],[1.4,-.3,6.6],.07)
  man(f,.1,.62,3.7,[.72,.70,.66],[.24,.34,.50]);man(f,-.1,.35,-3.2,[.60,.24,.20],[.30,.30,.28])
  return f
}
function man(f,x,y,z,shirt,lungi){
  f.paint(lungi,CLOTH).turn(x,y,z,[[.17,0],[.19,.35],[.15,.82]],7)
  f.paint(shirt,CLOTH).turn(x,y+.8,z,[[.16,0],[.21,.35],[.18,.55],[.07,.62]],7)
  f.paint([.32,.21,.14],MATT).turn(x,y+1.42,z,[[.05,0],[.1,.08],[.105,.17],[.06,.26],[.01,.28]],7)
  for(const s of [-1,1])f.bar([x+s*.2,y+1.3,z],[x+s*.26,y+.92,z-.16],.07)
}
function trawler(){
  const f=new Form()
  hull(f,[[-8,.1,2.3,1.7],[-6,1.25,1.35,.1],[-2.5,2.0,1.0,-.6],[3,2.05,1.0,-.65],[6.4,1.6,1.3,-.2],[7.6,1.3,1.6,.2]],[.16,.30,.38])
  f.paint([.75,.24,.16],MATT)
  f.box(0,.95,0,0.1,.1,.1)
  f.paint([.48,.37,.24],WOOD).quad([-1.8,.86,-5],[1.8,.86,-5],[1.8,.86,6.6],[-1.8,.86,6.6])
  f.paint([.72,.68,.55],WOOD).box(0,.86,3.9,2.9,1.9,3.2)
  f.paint([.18,.42,.55],MATT).box(0,2.76,3.9,3.5,.12,4)
  f.paint([.10,.13,.15],GLASS).box(0,1.7,2.27,2.3,.6,.04,{sides:'f'})
  f.paint([.55,.42,.26],WOOD).bar([0,.9,-1.5],[0,6,-1.5],.12);f.bar([0,5.4,-1.5],[0,2.1,-6.4],.05)
  f.paint([.12,.44,.24],CLOTH).box(.52,5.2,-1.5,1,.62,.02);f.paint([.80,.10,.12],CLOTH).box(.48,5.36,-1.5,.32,.32,.03)
  man(f,-.8,.86,-3,[.80,.75,.62],[.35,.22,.2]);man(f,.7,.86,.6,[.25,.42,.35],[.28,.28,.30])
  return f
}
function launch(){
  const f=new Form(),L=30
  hull(f,[[-L,.2,4.4,2.8],[-L+5,3.4,3.3,.2],[-L+14,5.2,2.6,-1.1],[10,5.4,2.5,-1.3],[L-6,5,2.7,-1],[L-1,4.2,3,0]],[.83,.82,.78],MATT)
  f.paint([.62,.13,.12],MATT);for(const s of [-1,1])f.box(s*5.35,1.6,-2,.1,.35,44)
  const deck=(y,z0,z1,w)=>{
    const l=z1-z0,c=(z0+z1)/2
    f.paint([.80,.80,.77],MATT).box(0,y,c,w,.18,l,{sides:'fblrtd'})
    f.paint([.70,.78,.80],FACADE).box(0,y+.2,c,w-2,2.5,l-2.5,{sides:'fblr'})
    f.paint([.86,.86,.84],STEEL)
    const n=Math.round(l/2.4)
    for(let i=0;i<=n;i++)for(const s of [-1,1])f.bar([s*(w/2-.1),y+.1,z0+i*l/n],[s*(w/2-.1),y+2.7,z0+i*l/n],.08)
    for(const s of [-1,1])for(const h of [.55,1.05])f.bar([s*(w/2-.1),y+h,z0],[s*(w/2-.1),y+h,z1],.05)
  }
  deck(2.6,-22,25,10.4);deck(5.4,-20,24,10);deck(8.2,-17,20,9.2)
  f.paint([.84,.84,.80],MATT).box(0,10.9,1.5,9.4,.16,38,{sides:'fblrtd'})
  f.box(0,11,-13,6,2.4,4.6);f.paint([.10,.14,.17],GLASS).box(0,11.9,-15.33,5.4,1,.04,{sides:'f'})
  f.paint([.66,.14,.12],MATT).turn(0,11,13,[[1.1,0],[1,4],[1.1,4.2]],12);f.paint(dark,MATT).turn(0,15.1,13,[[1.1,0],[1.05,.8]],12)
  f.paint([1,.93,.75],LAMP);for(let i=0;i<9;i++)for(const s of [-1,1])f.box(s*4.95,5.1,-18+i*5,.12,.12,.5)
  return f
}
function dredger(){
  const f=new Form()
  hull(f,[[-19,3,1.8,.6],[-16,4.6,1.7,-.6],[15,4.6,1.7,-.7],[18,3.6,1.8,.4]],[.22,.24,.26],STEEL)
  f.paint([.60,.51,.38],MATT);let last=null
  for(const [z,w,h] of [[-14,3.4,1.6],[-9,3.6,3.4],[-2,3.6,3.9],[6,3.5,3.0],[9,3.2,1.7]]){
    if(last)f.quad([-last[1],1.6,last[0]],[-w,1.6,z],[0,h,z],[0,last[2],last[0]]),f.quad([w,1.6,z],[last[1],1.6,last[0]],[0,last[2],last[0]],[0,h,z])
    last=[z,w,h]
  }
  f.paint([.78,.76,.70],MATT).box(0,1.6,13,5.4,4.6,4.2);f.paint([.10,.13,.15],GLASS).box(0,4.4,10.88,4.6,1.1,.04,{sides:'f'})
  f.paint([.70,.42,.10],STEEL).bar([0,6,12],[0,12,6],.3)
  return f
}

// ---- toll plaza --------------------------------------------------------
function booth(){
  const f=new Form()
  f.paint([.68,.67,.63],CONCRETE).box(0,-.5,0,1.7,.72,9)
  f.paint([.88,.72,.10],STRIPE).box(0,.02,-4.5,1.72,.22,.14);f.box(0,.02,4.5,1.72,.22,.14)
  f.paint([.86,.86,.82],MATT).box(0,.22,0,1.45,1.05,2.6)
  f.paint([.13,.20,.23],GLASS).box(0,1.27,0,1.4,1.05,2.5,{sides:'fblr'})
  f.paint([.12,.40,.32],MATT).box(0,2.32,0,1.8,.24,3)
  f.paint([1,.95,.8],LAMP).box(0,2.26,0,1.1,.05,2)
  return f
}
function arm(){
  // Hinged at the origin, resting along +x.
  const f=new Form()
  f.paint([.90,.90,.86],STRIPE).box(1.55,-.05,0,3.1,.1,.07)
  f.paint([.86,.10,.08],MATT)
  for(let i=0;i<4;i++)f.box(.4+i*.78,-.055,0,.38,.11,.08)
  return f
}
function post(){
  const f=new Form()
  f.paint([.88,.68,.10],STEEL).box(0,-.05,0,.26,1.02,.3)
  f.paint([.12,.12,.13],MATT).box(0,.97,0,.3,.14,.34)
  f.paint([.1,1,.35],LAMP).box(0,1.11,.1,.14,.14,.05)
  return f
}

// ---- cycle rickshaw stands, people, stalls -------------------------------
function people(seed){
  const f=new Form(),r=rng(seed),n=3+Math.floor(r()*3)
  for(let i=0;i<n;i++){
    const c=[[.72,.70,.66],[.62,.22,.19],[.22,.38,.52],[.30,.46,.26],[.78,.62,.22],[.48,.26,.42]]
    man(f,(r()-.5)*2.6,0,(r()-.5)*2.2,c[Math.floor(r()*6)],c[Math.floor(r()*6)].map(v=>v*.7))
  }
  return f
}
function rickshaw(){
  const f=new Form()
  const wheel=(x,z,s=1)=>{
    f.paint([.09,.09,.09],MATT)
    const n=14
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n,R=.35
      f.bar([x,R+sin(a)*R,z+cos(a)*R],[x,R+sin(b)*R,z+cos(b)*R],.045)
      if(i%2===0){f.paint([.6,.6,.6],STEEL).bar([x,R,z],[x,R+sin(a)*R,z+cos(a)*R],.008);f.paint([.09,.09,.09],MATT)}
    }
  }
  wheel(0,-1.15);wheel(-.45,.55);wheel(.45,.55)
  f.paint([.15,.36,.24],STEEL).bar([0,.36,-1.15],[0,1,-.95],.045);f.bar([0,.95,-.95],[0,.55,.2],.045);f.bar([-.28,1.05,-.98],[.28,1.05,-.98],.03)
  f.paint([.60,.10,.14],CLOTH).box(0,.62,.55,.9,.16,.55);f.box(0,.78,.86,.92,.5,.1)
  f.paint([.12,.22,.50],MATT).box(0,.36,.55,.88,.26,.62)
  f.paint([.70,.16,.32],CLOTH)
  let last=null
  for(let i=0;i<=5;i++){
    const a=.2+i*.42,p=[cos(a)*.62,.9+sin(a)*.78]
    if(last)f.quad([-.5,last[1],.62-last[0]*.9+.1],[.5,last[1],.62-last[0]*.9+.1],[.5,p[1],.62-p[0]*.9+.1],[-.5,p[1],.62-p[0]*.9+.1])
    last=p
  }
  man(f,0,.78,-.42,[.70,.66,.50],[.25,.33,.40])
  return f
}
function chattar(){
  // Our own monument for the middle of the roundabout: seven steps, a pool
  // and white petals opening like the national flower.
  const f=new Form()
  f.paint([.72,.68,.60],PAVED_).turn(0,-.4,0,[[26,0,.7],[26,.75],[24.6,.75]],40)
  f.paint([.60,.56,.50],PAVED_).turn(0,.32,0,[[24.6,.03],[17,.03]],40)
  f.paint([.80,.78,.72],CONCRETE).turn(0,.3,0,[[17,0],[17,.8],[16.3,.8],[16.3,.35]],40)
  f.paint([.10,.27,.31],GLASS).turn(0,.6,0,[[16.3,0],[9,0]],40)
  f.paint([.82,.80,.75],CONCRETE)
  for(let i=0;i<5;i++)f.turn(0,.35+i*.42,0,[[9.4-i*.9,0,.7],[9.4-i*.9,.42],[8.5-i*.9,.42]],32)
  const petal=(yaw,H,out,w,c)=>{
    f.paint(c,MATT)
    const row=t=>{
      const R=1.2+out*sin(t*PI*.62),y=2.3+H*t,q=w*Math.sqrt(max(0,sin(PI*min(1,t*.93+.05))))
      return [-1,-.5,0,.5,1].map(j=>{
        const r=R-(1-j*j)*-.35*w*.5-abs(j)*q*.22,s=j*q
        return [cos(yaw)*r-sin(yaw)*s,y,sin(yaw)*r+cos(yaw)*s]
      })
    }
    let last=row(0)
    for(let i=1;i<=9;i++){
      const next=row(i/9)
      for(let j=0;j<4;j++)f.quad(last[j],last[j+1],next[j+1],next[j])
      last=next
    }
  }
  for(let i=0;i<8;i++)petal(i*TAU/8,8.2,4.2,1.75,[.86,.86,.84])
  for(let i=0;i<8;i++)petal((i+.5)*TAU/8,11.6,2.5,1.45,[.90,.90,.88])
  f.paint([.80,.60,.16],STEEL).turn(0,2.3,0,[[1.1,0],[.8,5],[.35,12],[.5,12.4],[.1,17]],12)
  f.paint([1,.93,.72],LAMP);for(let i=0;i<16;i++)f.box(cos(i*TAU/16)*8.9,.72,sin(i*TAU/16)*8.9,.3,.14,.3)
  return f
}
const PAVED_=16
function flag(){
  const f=new Form()
  f.paint([.75,.76,.77],STEEL).tube([[0,0,0,.07],[0,12,0,.04]],6)
  f.paint([.02,.36,.24],CLOTH)
  const w=3.4,h=2.04,n=8
  const z=t=>.22*sin(t*5.4)*t
  for(let i=0;i<n;i++)f.quad([w*i/n,9.8,z(i/n)],[w*(i+1)/n,9.8,z((i+1)/n)],[w*(i+1)/n,9.8+h,z((i+1)/n)],[w*i/n,9.8+h,z(i/n)])
  f.paint([.82,.10,.14],CLOTH)
  for(let i=0;i<14;i++){
    const a=i*TAU/14,b=(i+1)*TAU/14,R=.68,c=[1.53,10.82]
    const q=(t,s)=>{const x=c[0]+cos(t)*R*s;return [x,c[1]+sin(t)*R*s,z(x/w)+.02]}
    f.tri(q(a,0),q(a,1),q(b,1));f.tri([q(a,0)[0],q(a,0)[1],q(a,0)[2]-.04],[q(b,1)[0],q(b,1)[1],q(b,1)[2]-.04],[q(a,1)[0],q(a,1)[1],q(a,1)[2]-.04])
  }
  return f
}

// name: [builder, radius in metres at which it appears, lite builder, metres where the lite one takes over]
export const basics={
  lampTwin:[()=>lamp([-1,1]),620],
  lampLeft:[()=>lamp([1]),620],
  km:[kmStone,130],
  gantryA:[()=>gantry(['signA1','signA2']),820],
  gantryB:[()=>gantry(['signB1','signB2']),820],
  gantryC:[()=>gantry(['signC1','signC2']),820],
  gantryD:[()=>gantry(['signD1','signD2']),820],
  gantryE:[()=>gantry(['signE1','signE2']),820],
  archStart:[()=>arch('start'),900],
  archEnd:[()=>arch('finish'),1200],
  barrier:[barrier,380],
  boardA:[()=>billboard('adA'),700],
  boardB:[()=>billboard('adB'),700],
  boardC:[()=>billboard('adC'),700],
  pole:[pole,300],
  pylon:[pylon,2600],
  palmA:[()=>palm(3,9.5),700,()=>palm(3,9.5,true),95],
  palmB:[()=>palm(8,12.5),700,()=>palm(8,12.5,true),95],
  betel:[()=>betel(5,10.5),560,()=>betel(5,10.5,true),80],
  banana:[()=>banana(4),330,()=>banana(4,true),70],
  bamboo:[()=>bamboo(6),520,()=>bamboo(6,true),85],
  tinA:[()=>tinHouse(2),800],
  tinB:[()=>tinHouse(11),800],
  thatch:[()=>thatch(4),620],
  hay:[haystack,420],
  kiln:[kiln,2400],
  mosque:[mosque,1500],
  flatsA:[()=>flats(1,6,14,11,{shop:true}),1500,()=>flats(1,6,14,11,{shop:true,lite:true}),105],
  flatsB:[()=>flats(2,9,17,13),1900,()=>flats(2,9,17,13,{lite:true}),105],
  flatsC:[()=>flats(3,4,11,10,{shop:true,raw:true}),1200,()=>flats(3,4,11,10,{shop:true,lite:true}),105],
  flatsD:[()=>flats(6,12,19,15),2300,()=>flats(6,12,19,15,{lite:true}),105],
  flatsE:[()=>flats(5,7,12,16,{raw:true}),1600,()=>flats(5,7,12,16,{lite:true}),105],
  towerA:[()=>tower(1,16,22,18),2600],
  shops:[()=>shops(1),520],
  nouka:[nouka,900],
  trawler:[trawler,1200],
  launch:[launch,2400],
  dredger:[dredger,1900],
  booth:[booth,420],
  armPost:[post,320],
  people:[()=>people(3),260],
  peopleB:[()=>people(9),260],
  rickshaw:[rickshaw,260],
  chattar:[chattar,1500],
  flag:[flag,520]
}
export {arm,man,rng,sheet,gable,gantry,hull,frond,flats,tower,palm,people}
