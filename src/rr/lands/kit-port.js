// Models for the port city: container stacks and cranes, ships, the stone
// blocks of the sea wall, beach stalls and a lighthouse.
import {Form,MATT,CONCRETE,TIN,STEEL,LAMP,WOOD,GLASS,THATCH,CLOTH,FACADE,STRIPE,PAVED} from './form.js'
import {rng,sheet,man} from './kit.js'

const {sin,cos,PI,min,max,abs}=Math
const TAU=PI*2
const boxTones=[[.62,.17,.12],[.12,.30,.50],[.70,.42,.10],[.16,.42,.32],[.56,.57,.56],[.50,.13,.22],[.10,.42,.52],[.74,.70,.60]]
const container=(f,x,y,z,tone,long=12.19,lite=false)=>{
  f.paint(tone,TIN).box(x,y,z,2.44,2.59,long,{ground:.92})
  if(lite)return
  f.paint(tone.map(v=>v*.7),STEEL)
  for(const s of [-1,1])for(const e of [-1,1])f.box(x+s*1.17,y,z+e*(long/2-.06),.14,2.6,.16,{sides:'fblr'})
  f.paint([.82,.82,.78],MATT).box(x-.55,y+1.7,z+long/2+.02,.7,.34,.02,{sides:'b'})
}
// Six long by five wide by up to four high.
export function stack(seed,rows=4,wide=5,high=4,lite=false){
  const f=new Form(),r=rng(seed)
  for(let i=0;i<rows;i++)for(let k=0;k<wide;k++){
    const h=1+Math.floor(r()*high)
    for(let y=0;y<h;y++)container(f,(k-(wide-1)/2)*2.62,.05+y*2.6,(i-(rows-1)/2)*12.7,boxTones[Math.floor(r()*8)],12.19,lite)
  }
  return f
}
// A quay crane: portal legs, a boom out over the water (+x), machinery.
export function crane(skin){
  const f=new Form(),H=36,W=16,D=13
  f.paint(skin,STEEL)
  for(const x of [-W/2,W/2])for(const z of [-D/2,D/2]){f.bar([x,1.4,z],[x,H,z*.86],1.25);f.paint([.16,.17,.18],MATT).box(x,0,z,1.4,1.4,4.6);f.paint(skin,STEEL)}
  for(const x of [-W/2,W/2]){f.bar([x,3.2,-D/2],[x,3.2,D/2],1.1);f.bar([x,H,-D*.43],[x,H,D*.43],1.2);f.bar([x,12,-D/2],[x,H-2,D/2*.86],.5);f.bar([x,12,D/2],[x,H-2,-D/2*.86],.5)}
  for(const z of [-D/2,D/2]){f.bar([-W/2,14,z],[W/2,14,z],1.1);f.bar([-W/2,14,z],[W/2,H-1,z*.88],.55)}
  // Boom girders and the apex frame with its stays.
  for(const z of [-3,3]){f.bar([-W/2-15,H+.8,z],[W/2+42,H+.8,z],.9,1.5);f.bar([-W/2,H,z],[-1,H+24,z*.35],.7);f.bar([W/2,H,z],[-1,H+24,z*.35],.7)}
  for(const z of [-3,3]){f.bar([-1,H+24,z*.35],[W/2+22,H+1.4,z],.22);f.bar([-1,H+24,z*.35],[W/2+40,H+1.4,z],.22);f.bar([-1,H+24,z*.35],[-W/2-14,H+1.4,z],.22)}
  for(let i=0;i<10;i++)f.bar([-W/2-12+i*7.6,H+.8,-3],[-W/2-12+i*7.6,H+.8,3],.35)
  f.paint([.84,.84,.80],TIN).box(-W/2-8,H+1.6,0,9,3.6,6)
  f.paint([.20,.24,.27],GLASS).box(W/2+14,H-3.4,1.6,2.2,2.6,2.2);f.paint([.86,.70,.12],STEEL).box(W/2+17,H-2,-1,3.4,1.1,3.4)
  f.paint([.12,.12,.12],STEEL);for(const x of [-1,1])for(const z of [-1,1])f.bar([W/2+17+x,H-2,-1+z],[W/2+17+x,20,-1+z],.06)
  f.paint([.86,.70,.12],STEEL).box(W/2+17,19.4,-1,2.6,.5,12.4)
  container(f,W/2+17,16.7,-1,boxTones[1])
  f.paint([1,.95,.8],LAMP);for(const x of [-W/2,W/2,W/2+38])f.box(x,H-.4,0,.6,.24,1.6)
  f.paint([1,.12,.08],LAMP).box(-1,H+24.6,0,.5,.6,.5)
  return f
}
// Rubber-tyred gantry over the stacks.
export function yardCrane(){
  const f=new Form(),H=19,W=20
  f.paint([.86,.66,.10],STEEL)
  for(const x of [-W/2,W/2]){for(const z of [-3.2,3.2])f.bar([x,1.6,z],[x,H,z],.8);f.bar([x,1.8,-4.4],[x,1.8,4.4],.9);f.bar([x,H,-3.6],[x,H,3.6],.8);f.paint([.07,.07,.07],MATT);for(const z of [-3.6,3.6])f.tube([[x-.4,.8,z,.8],[x+.4,.8,z,.8]],12,{cap:true});f.paint([.86,.66,.10],STEEL)}
  for(const z of [-3,3])f.bar([-W/2,H+.5,z],[W/2,H+.5,z],.9,1.4)
  f.paint([.82,.82,.78],TIN).box(3,H+1.2,0,3.4,2,5);f.paint([.18,.22,.25],GLASS).box(3,H-2.4,1.5,1.8,2,1.8)
  f.paint([.12,.12,.12],STEEL);for(const x of [2,4])for(const z of [-2,2])f.bar([x,H,z],[x,12.6,z],.05)
  f.paint([.86,.66,.10],STEEL).box(3,12.2,0,2.5,.4,12.3);container(f,3,9.5,0,boxTones[0])
  return f
}
const plates=(f,list,colour,kind)=>{
  // Hull sections [z, half beam at deck, half beam at waterline, deck height].
  f.paint(colour,kind)
  for(let i=1;i<list.length;i++){
    const [z0,a0,b0,h0]=list[i-1],[z1,a1,b1,h1]=list[i]
    for(const s of [-1,1]){
      const p=s>0?[[b0,-3,z0],[b1,-3,z1],[b1,1.6,z1],[b0,1.6,z0]]:[[-b1,-3,z1],[-b0,-3,z0],[-b0,1.6,z0],[-b1,1.6,z1]]
      f.paint([.46,.10,.09],MATT).quad(...p)
      f.paint(colour,kind)
      if(s>0)f.quad([b0,1.6,z0],[b1,1.6,z1],[a1,h1,z1],[a0,h0,z0]);else f.quad([-b1,1.6,z1],[-b0,1.6,z0],[-a0,h0,z0],[-a1,h1,z1])
    }
    f.paint([.36,.24,.20],STEEL).quad([-a0,h0-1,z0],[a0,h0-1,z0],[a1,h1-1,z1],[-a1,h1-1,z1]);f.paint(colour,kind)
  }
}
function bridgeHouse(f,z,w,floors,y,tone=[.86,.86,.82]){
  f.paint(tone,FACADE).box(0,y,z,w,floors*2.9,10,{sides:'fblr'});f.paint(tone,MATT).box(0,y+floors*2.9,z,w+5,.4,8.4)
  f.paint([.10,.14,.17],GLASS).box(0,y+floors*2.9-2,z-5.04,w-.6,1.3,.05,{sides:'f'})
  f.paint([.80,.44,.10],STEEL).turn(0,y+floors*2.9-1,z+8,[[2.3,-8],[2.1,3.4],[2.2,3.8]],14);f.paint([.09,.09,.10],MATT).turn(0,y+floors*2.9+2.8,z+8,[[2.25,0],[2.2,1]],14)
  f.paint([.70,.70,.68],STEEL).tube([[0,y+floors*2.9,z,.25],[0,y+floors*2.9+9,z,.12]],7);f.bar([-2.4,y+floors*2.9+6,z],[2.4,y+floors*2.9+6,z],.12)
  f.paint([.86,.36,.08],MATT);for(const s of [-1,1])f.tube([[s*(w/2+1.4),y+3,z-3,.2],[s*(w/2+1.4),y+3,z-2.4,1],[s*(w/2+1.4),y+3,z+2.4,1],[s*(w/2+1.4),y+3,z+3,.2]],8)
}
export function boxShip(seed){
  const f=new Form(),r=rng(seed),L=86,tone=seed%2?[.10,.20,.34]:[.12,.32,.26]
  plates(f,[[-L,.4,.2,13.5],[-L+8,7,2.4,13],[-L+22,14,10,11.6],[-L+40,15.6,14.6,10.6],[L-24,15.6,14.6,10.6],[L-6,15,11,11],[L,13,8,11.4]],tone,STEEL)
  bridgeHouse(f,L-22,24,6,10)
  for(let i=0;i<9;i++){
    const z=-L+27+i*13.4,n=i<1?4:5
    if(z>L-34)break
    f.paint([.60,.62,.62],STEEL);for(const s of [-1,1])f.bar([s*14.4,10,z-6.6],[s*14.4,17,z-6.6],.4);f.bar([-14.4,17,z-6.6],[14.4,17,z-6.6],.3)
    for(let k=0;k<11;k++){
      if(i<2&&abs(k-5)>3+i)continue
      const h=2+Math.floor(r()*(n-1))
      // Only the outside of the stow is ever seen.
      for(let y=0;y<h;y++)if(k===0||k===10||y>h-2||abs(k-5)>3)f.paint(boxTones[Math.floor(r()*8)],TIN).box((k-5)*2.6,9.8+y*2.6,z,2.44,2.56,12.2,{sides:k<5?'fblt':'fbrt'})
    }
  }
  for(const s of [-1,1])f.paint([.88,.87,.82],MATT).quad([s*15.65,5,s*-30],[s*15.65,5,s*-30+s*46],[s*15.65,7.6,s*-30+s*46],[s*15.65,7.6,s*-30],{normal:[s,0,0]})
  return f
}
export function bulkShip(seed){
  const f=new Form(),L=70,tone=seed%2?[.42,.12,.10]:[.18,.19,.21]
  plates(f,[[-L,.4,.2,11],[-L+7,6,2.4,10.6],[-L+19,11.6,9,9],[-L+34,13,12.4,8.2],[L-20,13,12.4,8.2],[L-5,12.4,9,8.6],[L,11,6,9]],tone,STEEL)
  bridgeHouse(f,L-15,19,5,8,[.84,.80,.66])
  for(let i=0;i<5;i++){
    const z=-L+30+i*18
    f.paint([.40,.20,.15],STEEL).box(0,7.4,z,17,2.2,13)
    f.paint([.80,.68,.30],STEEL).tube([[0,7,z+9,.9],[0,18,z+9,.7]],8);f.bar([0,16.6,z+9],[0,21,z-4],.5);f.bar([0,19,z+9],[0,21,z-4],.1)
  }
  return f
}
// Fishing boats of the bay, high at both ends, moon shaped.
export function moonBoat(seed){
  const f=new Form(),tone=[[.10,.34,.42],[.62,.18,.12],[.14,.40,.24]][seed%3],n=12
  let last=null
  for(let i=0;i<=n;i++){
    const t=-1+2*i/n,z=t*7.6,w=1.55*Math.pow(max(0,1-t*t),.62)+.05,g=.95+2.5*t*t*t*t+.7*t*t,k=-.5+2.6*t*t*t*t+.5*t*t,row=[[-w,g,z],[-w*.86,k+(g-k)*.4,z],[-w*.25,k,z],[w*.25,k,z],[w*.86,k+(g-k)*.4,z],[w,g,z]]
    if(last)for(let q=0;q<5;q++){f.paint(q===0||q===4?tone:[.09,.08,.07],WOOD).quad(last[q],last[q+1],row[q+1],row[q],{ao:[1,.8,.8,1]})}
    if(last&&abs(t)<.8){f.paint([.46,.35,.22],WOOD).quad([last[0][0]*.9,.55,last[0][2]],[last[5][0]*.9,.55,last[0][2]],[w*.9,.55,z],[-w*.9,.55,z]);f.paint([.86,.76,.40],MATT);for(const s of [-1,1])f.bar([s*Math.abs(last[5][0])*1.02,last[5][1]-.12,last[5][2]],[s*w*1.02,g-.12,z],.06,.16)}
    last=row
  }
  f.paint([.50,.38,.24],WOOD).bar([0,.5,-1],[0,6.4,-.8],.14)
  f.paint([.78,.80,.78],CLOTH);f.tri([.05,5.9,-.8],[.05,1.5,-.9],[.05,1.7,4.4])
  man(f,.4,.55,-3.6,[.72,.70,.66],[.28,.36,.50]);man(f,-.5,.55,3.6,[.62,.22,.19],[.30,.30,.28])
  return f
}
// Eight metres of the sea wall: concrete blocks thrown one over another.
export function blocks(seed){
  const f=new Form(),r=rng(seed)
  for(let i=0;i<30;i++){
    const x=-3.8+(i%10)*.86+(r()-.5)*.5,row=(i/10)|0,z=(row-1)*1.9+(r()-.5)*.8,y=.9-row*.72+(r()-.5)*.25,a=r()*TAU,b=(r()-.5)*.8,g=.50+r()*.2,s=.62+r()*.12
    f.paint([g,g*.98,g*.93],CONCRETE)
    const c=cos(a),d=sin(a),e=cos(b),h=sin(b),P=(u,v,w)=>{const Y=v*e-w*h,Z=v*h+w*e;return [x+(u*c-Z*d)*s,y+Y*s,z+(u*d+Z*c)*s]}
    const q=(A,B,C,D)=>f.quad(P(...A),P(...B),P(...C),P(...D),{ao:[.8,.8,1,1]})
    q([1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]);q([-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]);q([-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]);q([1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]);q([-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1])
  }
  return f
}
// Parasols, plastic chairs, a tea stall and a family by the sea.
export function beachStall(seed){
  const f=new Form(),r=rng(seed),c=[[.80,.16,.14],[.95,.72,.14],[.14,.42,.62],[.20,.52,.30],[.86,.40,.56]]
  for(let i=0;i<4;i++){
    const x=(i-1.5)*3.4+(r()-.5),z=(r()-.5)*2.4
    f.paint([.70,.70,.68],STEEL).tube([[x,-.2,z,.04],[x,2.5,z,.03]],5)
    for(let k=0;k<8;k++){const a=k*TAU/8,b=a+TAU/8;f.paint(k%2?[.93,.92,.88]:c[(i+seed)%5],CLOTH).tri([x+cos(a)*1.45,2.05,z+sin(a)*1.45],[x+cos(b)*1.45,2.05,z+sin(b)*1.45],[x,2.62,z])}
    for(const s of [-1,1]){f.paint(c[(i+seed+1)%5],MATT).box(x+s*.8,.38,z,.46,.06,.46);f.box(x+s*1.02,.42,z,.05,.5,.46);f.paint([.8,.8,.78],MATT);for(const a of [-1,1])for(const b of [-1,1])f.box(x+s*.8+a*.18,-.1,z+b*.18,.04,.5,.04)}
    f.paint([.84,.84,.80],MATT).box(x,.55,z,.7,.05,.7)
  }
  f.paint([.56,.42,.28],WOOD).box(7.4,-.2,.4,2.6,1.2,1.4);f.paint([.62,.52,.32],THATCH).quad([5.7,2.2,1.7],[9.1,2.2,1.7],[9.1,2.9,-1],[5.7,2.9,-1]);f.paint([.45,.36,.2],WOOD);for(const x of [5.9,8.9])for(const z of [1.5,-.8])f.bar([x,-.2,z],[x,2.4,z],.07)
  sheet(f,'shop'+(seed+3)%8,[6,1.02,1.12],[8.8,1.02,1.12],[8.8,1.8,1.14],[6,1.8,1.14])
  man(f,7.4,0,-.4,[.72,.70,.66],[.3,.3,.4]);man(f,3.6,0,2.4,[.62,.22,.40],[.36,.20,.30]);man(f,4.3,0,2.5,[.22,.38,.52],[.2,.22,.28]);man(f,-1.6,0,2.2,[.78,.62,.22],[.4,.3,.2])
  return f
}
export function lighthouse(){
  const f=new Form(),H=34
  f.paint([.58,.56,.51],CONCRETE).turn(0,-2,0,[[7,0,.6],[6.6,2.6],[6.4,2.8]],8)
  const R=h=>3.1-1.25*h/H
  for(let i=0;i<6;i++){f.paint(i%2?[.74,.13,.10]:[.90,.89,.85],MATT).turn(0,.8,0,[[R(i*H/6),i*H/6],[R((i+1)*H/6),(i+1)*H/6]],20)}
  f.paint([.12,.15,.17],GLASS);for(let i=1;i<6;i++)f.box(0,i*5.4,R(i*5.4)+.02,.7,1.2,.1,{sides:'b'})
  f.paint([.88,.87,.83],MATT).turn(0,H+.6,0,[[1.8,0],[2.9,.5],[2.9,.8],[1.5,.85]],20)
  f.paint([.26,.28,.30],STEEL);for(let i=0;i<16;i++){const a=i*TAU/16,b=a+TAU/16;f.bar([cos(a)*2.8,H+1.4,sin(a)*2.8],[cos(a)*2.8,H+2.5,sin(a)*2.8],.05);f.bar([cos(a)*2.8,H+2.5,sin(a)*2.8],[cos(b)*2.8,H+2.5,sin(b)*2.8],.06)}
  f.paint([.16,.24,.28],GLASS).turn(0,H+1.4,0,[[1.4,0],[1.4,2.4]],12);f.paint([1,.93,.66],LAMP).turn(0,H+1.8,0,[[.3,0],[.75,.5],[.75,1.1],[.3,1.6]],10)
  f.paint([.74,.13,.10],MATT).turn(0,H+3.8,0,[[1.8,0],[1.5,.6],[.5,1.4],[.1,1.7],[.08,3.2]],14)
  f.paint([.90,.89,.85],MATT).box(9,-1,4,8,4,6,{ground:.8});f.paint([.62,.20,.14],TIN).quad([4.6,3,7.5],[13.4,3,7.5],[13.4,4.4,4],[4.6,4.4,4]);f.quad([13.4,3,.5],[4.6,3,.5],[4.6,4.4,4],[13.4,4.4,4])
  return f
}
export function tanks(){
  const f=new Form()
  for(const [x,z,R,H] of [[-13,-9,7.6,12],[6,-10,7.6,12],[-12,10,6.2,10],[5,9,8.4,13]]){
    f.paint([.80,.80,.77],STEEL).turn(x,-.6,z,[[R,0,.7],[R,H],[R*.5,H+.9],[.1,H+1.1]],24)
    f.paint([.56,.58,.58],STEEL);for(let i=0;i<14;i++){const a=i*.17,y=i*H/14;f.box(x+cos(a)*(R+.5),y,z+sin(a)*(R+.5),.9,.08,.9)}
    f.paint([.62,.16,.12],MATT).turn(x,H*.62,z,[[R+.02,0],[R+.02,1]],24)
  }
  f.paint([.55,.53,.48],CONCRETE);for(const s of [-1,1]){f.box(-2,-.6,s*21,46,1.9,.4);f.box(-2+s*23,-.6,0,.4,1.9,42)}
  f.paint([.52,.55,.56],STEEL);for(let i=0;i<4;i++)f.bar([-22,1+i*.4,-1+i*.6],[20,1+i*.4,-1+i*.6],.28)
  return f
}
// A row of articulated lorries, some with a box on.
export function lorry(f,x,z,tone,load){
  f.paint(tone,MATT).box(x,.9,z-5.6,2.4,2.4,2.0,{taper:.03});f.paint([.10,.13,.16],GLASS).box(x,2.05,z-6.63,2.1,.85,.04,{sides:'f'})
  f.paint([.22,.22,.23],STEEL).box(x,.85,z+1,1.1,.3,13)
  if(load)container(f,x,1.2,z+1.6,load);else f.paint([.40,.28,.18],WOOD).box(x,1.15,z+1.6,2.4,.12,12.2)
  f.paint([.06,.06,.06],MATT);for(const q of [-5.5,-3.4,4.4,5.6,6.8])for(const s of [-1,1])f.tube([[x+s*1.22-s*.34,.5,z+q,.5],[x+s*1.22,.5,z+q,.5]],10,{cap:true})
  f.paint([1,.95,.8],LAMP);for(const s of [-1,1])f.box(x+s*.9,1.05,z-6.64,.3,.18,.04,{sides:'f'})
}
export function lorries(){
  const f=new Form(),c=[[.80,.50,.10],[.16,.34,.56],[.62,.14,.12],[.80,.80,.76]]
  for(let i=0;i<4;i++)lorry(f,(i-1.5)*4.1,(i%2)*1.4,c[i],i===2?null:boxTones[(i*3+1)%8])
  man(f,-8.6,0,-5,[.86,.42,.10],[.2,.24,.32]);man(f,-9.2,0,-3.6,[.72,.70,.66],[.3,.3,.3])
  return f
}
// Twenty metres of quay: deck, fenders, bollards and piles.
export function quay(){
  const f=new Form()
  f.paint([.58,.565,.52],CONCRETE).box(-14,-9,0,30,12.2,20.02,{sides:'rt'})
  f.paint([.86,.70,.12],STRIPE).box(.7,3.05,0,.5,.3,20)
  for(let i=0;i<5;i++){f.paint([.07,.07,.07],MATT).tube([[1.35,2.4,-8+i*4,.42],[1.35,-.6,-8+i*4,.42]],8);if(i%2===0)f.paint([.24,.24,.25],STEEL).turn(-.4,3.2,-8+i*4,[[.3,0],[.22,.4],[.38,.55],[.3,.7],[.02,.74]],10)}
  f.paint([.30,.26,.23],STEEL);for(const x of [-3.6,-19.6])for(const e of [-.1,.1])f.box(x+e,3.2,0,.07,.14,20)
  return f
}
// A transit shed: ribbed walls, a barrel roof, tall sliding doors.
export function shed(){
  const f=new Form(),W=26,L=46,H=8.4,n=9
  f.paint([.52,.51,.48],CONCRETE).box(0,-1,0,W+3,1.9,L+3,{ground:.7});f.paint([.40,.50,.54],TIN).box(0,.9,0,W,H,L,{sides:'fblr',ground:.8})
  const P=i=>{const a=PI*(1-i/n);return [cos(a)*(W/2+.7),.9+H+sin(a)*4.6]}
  for(let i=0;i<n;i++){const [x,y]=P(i),[X,Y]=P(i+1);f.paint([.60,.62,.61],TIN).quad([x,y,L/2+.8],[X,Y,L/2+.8],[X,Y,-L/2-.8],[x,y,-L/2-.8]);f.paint([.36,.45,.49],TIN);for(const s of [-1,1])f.tri([0,.9+H,s*(L/2)],s>0?[X,Y,s*L/2]:[x,y,s*L/2],s>0?[x,y,s*L/2]:[X,Y,s*L/2])}
  f.paint([.62,.42,.12],TIN);for(const s of [-1,1])for(const z of [-14,0,14]){f.box(s*(W/2+.08),.9,z,.12,5.4,6.4,{sides:'lr'})}
  f.paint([.12,.13,.14],MATT);for(const s of [-1,1])for(const z of [-14,14])f.box(s*(W/2+.16),.9,z+1.9,.04,5.2,2.4,{sides:'lr'})
  f.paint([1,.95,.8],LAMP);for(const s of [-1,1])for(const z of [-7,7])f.box(s*(W/2+.3),7.3,z,.3,.2,1)
  f.paint([.55,.57,.57],STEEL);for(let i=-1;i<2;i++)f.turn(0,.9+H+4.4,i*13,[[.9,0],[.9,.9],[1.3,1],[.1,1.7]],10)
  return f
}
export const port={
  shed:[shed,1300],
  stackA:[()=>stack(3),1300,()=>stack(3,4,5,4,true),170],
  stackB:[()=>stack(9),1300,()=>stack(9,4,5,4,true),170],
  stackC:[()=>stack(14,3,6,5),1500,()=>stack(14,3,6,5,true),170],
  craneA:[()=>crane([.16,.34,.60]),2800],
  craneB:[()=>crane([.66,.17,.12]),2800],
  yardCrane:[yardCrane,1700],
  boxShipA:[()=>boxShip(1),3200],
  boxShipB:[()=>boxShip(4),3200],
  bulkShipA:[()=>bulkShip(1),3200],
  bulkShipB:[()=>bulkShip(2),3200],
  moonBoatA:[()=>moonBoat(0),900],
  moonBoatB:[()=>moonBoat(1),900],
  blocksA:[()=>blocks(2),360],
  blocksB:[()=>blocks(7),360],
  beachStallA:[()=>beachStall(1),380],
  beachStallB:[()=>beachStall(4),380],
  lighthouse:[lighthouse,2800],
  tanks:[tanks,1800],
  lorries:[lorries,520],
  quay:[quay,1300]
}
