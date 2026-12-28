// Models for the tea hills: clipped hedges, pickers, the factory, the old
// clock house, planters' bungalows and the stone heaps of the river.
import {Form,MATT,CONCRETE,BRICK,TIN,STEEL,LAMP,WOOD,GLASS,THATCH,CLOTH,HEDGE,LEAF,PAVED} from './form.js'
import {rng,sheet,gable,man} from './kit.js'

const {sin,cos,PI,min,max,abs,hypot,sqrt}=Math
const TAU=PI*2
const leaf=[.225,.345,.070]

// Three metres of a clipped tea row. Its slope comes with the instance.
export const HEDGE_LENGTH=3.05
export function hedge(seed,lite=false){
  const f=new Form(),r=rng(seed),L=HEDGE_LENGTH/2+.06
  const cut=lite?[[-.56,-.45],[-.52,.66],[.52,.66],[.56,-.45]]:[[-.46,-.45],[-.62,.24],[-.56,.60],[-.33,.76],[.33,.77],[.56,.61],[.62,.24],[.46,-.45]]
  const n=lite?1:3,wob=[]
  for(let j=0;j<=n;j++)wob.push(cut.map(()=>[(r()-.5)*.09,(r()-.5)*.11]))
  wob[n]=wob[0]
  f.paint(leaf,HEDGE)
  const P=(j,i)=>[cut[i][0]+(lite?0:wob[j][i][0]),cut[i][1]+(lite?0:wob[j][i][1]),-L+2*L*j/n]
  const N=i=>{const a=cut[max(0,i-1)],b=cut[min(cut.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],k=1/hypot(dx,dy);return [-dy*k,dx*k,0]}
  const id=[]
  for(let j=0;j<=n;j++)for(let i=0;i<cut.length;i++){
    const p=P(j,i),t=max(0,min(1,(p[1]+.1)/.8))
    id.push(f.vertex(p,N(i),i*.3,p[2],.30+.70*t))
  }
  for(let j=0;j<n;j++)for(let i=0;i<cut.length-1;i++){
    const a=id[j*cut.length+i],b=a+1,c=a+cut.length,d=c+1
    f.idx.push(a,c,d,a,d,b)
  }
  return f
}
// Women plucking the flush, a basket hung from the forehead.
export function pickers(seed){
  const f=new Form(),r=rng(seed)
  const saris=[[.74,.16,.17],[.86,.52,.10],[.14,.40,.46],[.62,.16,.40],[.86,.80,.70]]
  for(let i=0;i<3;i++){
    const x=(i-1)*1.5+(r()-.5)*.4,z=(r()-.5)*2.4,c=saris[(i+seed)%5]
    f.paint(c.map(v=>v*.8),CLOTH).turn(x,-.1,z,[[.24,0],[.25,.4],[.19,.95]],9)
    f.paint(c,CLOTH).turn(x,.82,z-.02,[[.19,0],[.22,.25],[.21,.48],[.08,.60]],9)
    f.paint([.30,.19,.12],MATT).turn(x,1.40,z-.06,[[.05,0],[.105,.08],[.11,.17],[.06,.27],[.01,.29]],8)
    f.paint(c,CLOTH).turn(x,1.45,z-.03,[[.125,0],[.13,.12],[.09,.24],[.01,.275]],8)
    f.paint([.30,.19,.12],MATT)
    for(const s of [-1,1])f.bar([x+s*.2,1.30,z-.02],[x+s*.27,.98,z-.42],.07)
    f.paint([.62,.47,.26],THATCH).turn(x,.72,z+.32,[[.13,0,.6],[.22,.3],[.27,.62]],10)
    f.paint([.24,.38,.09],HEDGE).turn(x,1.28,z+.32,[[.26,0],[.2,.1],[.01,.16]],9)
    f.paint([.62,.47,.26],CLOTH).bar([x-.11,1.62,z-.1],[x-.2,1.2,z+.25],.03);f.bar([x+.11,1.62,z-.1],[x+.2,1.2,z+.25],.03)
  }
  return f
}
// The leaf house: two long storeys of louvres under tin, a drying hall and
// a chimney, the name of the factory over the gate.
export function factory(){
  const f=new Form(),wall=[.86,.84,.76],roof=[.50,.24,.17]
  f.paint([.56,.53,.47],PAVED).box(0,-1.4,0,34,1.5,70,{ground:.7})
  const hall=(x,z,w,l,h,rise,tone)=>{
    f.paint(wall,CONCRETE).box(x,0,z,w,h,l,{ground:.65,sides:'fblr'})
    for(const s of [-1,1])f.tri([x-s*w/2,h,z+s*l/2],[x+s*w/2,h,z+s*l/2],[x,h+rise,z+s*l/2])
    gable(f,x,h,z,w,l,rise,.9,tone,TIN)
    // Louvred ventilator along the ridge.
    f.paint([.40,.43,.43],TIN).box(x,h+rise-.35,z,2.4,1.1,l*.82);gable(f,x,h+rise+.75,z,2.4,l*.82,.6,.4,tone,TIN)
  }
  hall(0,-4,15,52,8.4,3.4,roof);hall(-12.4,8,9,32,4.6,2.2,[.52,.54,.54])
  const windows=(x,s,z0,z1,y,h)=>{
    for(let z=z0;z<z1;z+=2.6){
      f.paint([.17,.30,.27],WOOD).box(x,y,z,.08,h,1.7,{sides:s>0?'r':'l'})
      f.paint([.80,.78,.70],MATT);for(let k=1;k<5;k++)f.box(x+s*.05,y+h*k/5,z,.05,.05,1.7,{sides:s>0?'rt':'lt'})
      f.box(x+s*.1,y-.14,z,.24,.12,2,{sides:s>0?'rtfb':'ltfb'})
    }
  }
  windows(7.52,1,-28,21,1.2,2.2);windows(7.52,1,-28,21,5.1,2.4)
  windows(-7.52,-1,-28,-9,1.2,2.2);windows(-7.52,-1,-28,21,5.3,2.2);windows(-16.92,-1,-6,23,1.2,2)
  f.paint([.62,.30,.20],BRICK).turn(-13,-.5,-14,[[1.7,0,.6],[1.5,1],[1.0,22],[1.25,22.4],[1.25,23.2]],14)
  // Porch and sign on the road side.
  f.paint(wall,CONCRETE).box(10,3.7,12,5.4,.35,9)
  for(const z of [8,16])f.box(12.3,-.4,z,.45,4.2,.45)
  f.paint([.25,.12,.08],WOOD).box(7.56,0,12,.1,3.3,3.4,{sides:'r'})
  sheet(f,'extra',[12.74,4.1,15.7],[12.74,4.1,8.3],[12.74,7.4,8.3],[12.74,7.4,15.7])
  f.paint([.30,.32,.33],STEEL);for(const z of [8.6,15.4])f.bar([12.6,4,z],[12.6,7.3,z],.14)
  f.box(12.62,4.05,12,.08,3.4,7.5,{sides:'lfb'})
  // Leaf lorry, crates and a low hedge in front.
  f.paint([.16,.34,.52],TIN).box(13,.9,-10,2.2,1.6,4.6);f.paint([.80,.62,.16],MATT).box(13,.7,-13.6,2.1,1.9,1.7);f.paint([.10,.13,.15],GLASS).box(13,1.65,-14.2,1.9,.7,.6)
  f.paint([.07,.07,.07],MATT);for(const z of [-13.4,-8.8])for(const x of [12.1,13.9])f.tube([[x-.14,.42,z,.46],[x+.14,.42,z,.46]],10,{cap:true})
  f.paint([.52,.40,.25],WOOD);for(let i=0;i<9;i++)f.box(10+(i%3)*.9,(i/3|0)*.7,-2+((i*7)%4)*.12,.8,.66,.8)
  f.paint(leaf,HEDGE);for(const z of [-24,-17,22,29])f.box(16,-.1,z,.9,1,6,{taper:.12})
  return f
}
// An old clock house: an iron-clad square tower with four dials.
export function clockHouse(){
  const f=new Form(),iron=[.56,.13,.09],trim=[.84,.80,.70]
  f.paint([.58,.55,.49],CONCRETE).box(0,-1.2,0,9,1.6,9,{ground:.7})
  f.paint([.60,.29,.19],BRICK).box(0,.4,0,6.6,3.4,6.6,{ground:.7})
  f.paint(trim,MATT).box(0,3.7,0,7.1,.35,7.1)
  f.paint(iron,TIN).box(0,4,0,5.6,8.6,5.6,{taper:.07})
  f.paint(trim,MATT)
  for(const x of [-1,1])for(const z of [-1,1])f.bar([x*2.8,4,z*2.8],[x*2.6,12.6,z*2.6],.24)
  f.box(0,8,0,5.7,.22,5.7);f.box(0,12.5,0,6.4,.4,6.4)
  const face=(a)=>{
    const c=cos(a),s=sin(a),q=(u,v,o)=>[s*(2.72+o)+c*u,v,c*(2.72+o)-s*u]
    const disc=(R,o,col,kind=MATT)=>{f.paint(col,kind);for(let i=0;i<24;i++){const p=i*TAU/24,t=p+TAU/24;f.tri(q(0,10.35,o),q(cos(p)*R,10.35+sin(p)*R,o),q(cos(t)*R,10.35+sin(t)*R,o))}}
    disc(1.62,.10,[.24,.20,.15],STEEL);disc(1.46,.14,[.93,.90,.80])
    f.paint([.08,.08,.08],MATT)
    for(let i=0;i<12;i++){const p=i*TAU/12;f.bar(q(cos(p)*1.18,10.35+sin(p)*1.18,.17),q(cos(p)*1.38,10.35+sin(p)*1.38,.17),i%3?.05:.1)}
    f.bar(q(0,10.35,.19),q(-.62,10.72,.19),.10);f.bar(q(0,10.35,.21),q(.62,11.3,.21),.07)
    // A tall louvre and a door below the dial.
    f.paint([.20,.27,.25],WOOD);for(let i=0;i<7;i++)f.quad(q(-.55,5+i*.36,.1),q(.55,5+i*.36,.1),q(.55,5.28+i*.36,.2),q(-.55,5.28+i*.36,.2))
    f.quad(q(-.7,.4,.62),q(.7,.4,.62),q(.7,3,.62),q(-.7,3,.62))
  }
  for(let i=0;i<4;i++)face(i*PI/2)
  // Hipped iron roof, lantern and a vane.
  f.paint([.44,.20,.15],TIN)
  for(let i=0;i<4;i++){
    const a=i*PI/2+PI/4,b=a+PI/2,R=4.7
    f.quad([cos(b)*R,12.9,sin(b)*R],[cos(a)*R,12.9,sin(a)*R],[cos(a)*1.2,15.4,sin(a)*1.2],[cos(b)*1.2,15.4,sin(b)*1.2])
  }
  f.paint(trim,MATT).box(0,15.3,0,1.5,1.1,1.5)
  f.paint([.44,.20,.15],TIN).turn(0,16.4,0,[[1.25,0],[.6,.7],[.05,1.7]],4,{phase:.5})
  f.paint([.80,.62,.22],STEEL).tube([[0,18,0,.05],[0,20,0,.03]],5);f.bar([-.6,19.3,0],[.6,19.3,0],.05)
  return f
}
export function bungalow(seed){
  const f=new Form(),w=15,l=10,white=[.86,.85,.80]
  f.paint([.55,.31,.21],BRICK).box(0,-1.3,0,w+5,1.9,l+5,{ground:.7})
  f.paint(white,MATT).box(0,.6,0,w,3.5,l,{ground:.8,sides:'fblr'})
  for(let i=0;i<6;i++)for(const s of [-1,1])f.turn(-w/2-1.6+i*(w+3.2)/5,.6,s*(l/2+1.9),[[.2,0],[.17,.3],[.15,2.8],[.22,3]],8)
  for(const s of [-1,1])for(const z of [-1.8,1.8])f.turn(s*(w/2+1.6),.6,z,[[.2,0],[.17,.3],[.15,2.8],[.22,3]],8)
  // Hipped thatch or tin sweeping low over the veranda.
  const e=[w/2+2.5,l/2+2.6],t=[w/2-4.4,.02],Y=3.6,H=7.6
  f.paint(seed%2?[.50,.24,.17]:[.47,.40,.27],seed%2?TIN:THATCH)
  f.quad([-e[0],Y,e[1]],[e[0],Y,e[1]],[t[0],H,t[1]],[-t[0],H,t[1]]);f.quad([e[0],Y,-e[1]],[-e[0],Y,-e[1]],[-t[0],H,-t[1]],[t[0],H,-t[1]])
  for(const s of [-1,1])f.tri([s*e[0],Y,s*e[1]],[s*e[0],Y,-s*e[1]],[s*t[0],H,0])
  f.paint([.14,.24,.20],WOOD)
  for(const s of [-1,1])for(const x of [-5.4,-1.8,1.8,5.4])f.box(x,x===1.8&&s>0?.6:1.4,s*(l/2+.02),1.2,x===1.8&&s>0?2.4:1.6,.06,{sides:s>0?'b':'f'})
  f.paint([.52,.48,.42],CONCRETE).box(1.8,-1.2,l/2+3.4,3.4,1.1,2.2);f.box(1.8,-1.2,l/2+4.8,3.4,.6,1.6)
  return f
}
// Rounded river stones in a heap, or scattered along the bank.
export function stones(seed,n,R,size){
  const f=new Form(),r=rng(seed)
  for(let i=0;i<n;i++){
    const a=r()*TAU,d=sqrt(r())*R,k=size*(.45+r()*.9)*(1-.35*d/R),y=max(-.1,(R>3?1:1.7)*size*(1-d/R)*1.1*(i%3)/2)
    const g=.62+r()*.42,tone=r()
    f.paint([g*(tone<.3?.62:.60),g*(tone<.3?.55:.59),g*(tone<.3?.47:.57)],MATT)
    const s=[.9+r()*.5,.55+r()*.35,.8+r()*.5],yaw=r()*TAU,m=5,h=7,first=f.pos.length/3
    for(let j=0;j<=m;j++)for(let u=0;u<=h;u++){
      const p=j/m*PI,q=u/h*TAU,b=1+.13*sin(q*2+i)+.10*sin(p*3+i*2)
      const x=sin(p)*cos(q)*s[0]*k*b,Y=cos(p)*s[1]*k*b,z=sin(p)*sin(q)*s[2]*k*b
      f.vertex([cos(a)*d+x*cos(yaw)-z*sin(yaw),y+s[1]*k*.6+Y,sin(a)*d+x*sin(yaw)+z*cos(yaw)],[sin(p)*cos(q+yaw),cos(p),sin(p)*sin(q+yaw)],q,p,.45+.55*(cos(p)*.5+.5))
    }
    for(let j=0;j<m;j++)for(let u=0;u<h;u++){const A=first+j*(h+1)+u,B=A+h+1;f.idx.push(A,A+1,B+1,A,B+1,B)}
  }
  return f
}
// Sieves, a pump engine and men sorting stone on the bank.
export function stoneYard(){
  const f=stones(5,46,3.6,.62)
  f.paint([.42,.32,.2],WOOD)
  for(const x of [5,7.4]){f.bar([x,0,-1.4],[x,1.7,1.1],.1);f.bar([x+1.6,0,-1.4],[x+1.6,1.7,1.1],.1);f.bar([x,1.7,1.1],[x,0,1.6],.08);f.bar([x+1.6,1.7,1.1],[x+1.6,0,1.6],.08);for(let i=0;i<7;i++)f.bar([x,.2+i*.23,-1.1+i*.34],[x+1.6,.2+i*.23,-1.1+i*.34],.03)}
  man(f,4.2,0,.6,[.62,.22,.19],[.25,.33,.42]);man(f,9.4,0,-.8,[.72,.70,.66],[.40,.24,.20]);man(f,-4.6,0,1.4,[.22,.38,.52],[.30,.30,.28])
  f.paint([.60,.46,.26],THATCH);for(const [x,z] of [[4.4,1.8],[-4,2.4]])f.turn(x,0,z,[[.2,0,.7],[.42,.3]],10)
  return f
}
export const hills={
  hedgeA:[()=>hedge(3),150,()=>hedge(3,true),46],
  hedgeB:[()=>hedge(8),150,()=>hedge(8,true),46],
  pickersA:[()=>pickers(1),240],
  pickersB:[()=>pickers(2),240],
  factory:[factory,1900],
  clock:[clockHouse,1700],
  bungalowA:[()=>bungalow(1),1000],
  bungalowB:[()=>bungalow(2),1000],
  stonesA:[()=>stones(11,34,2.6,.55),320,()=>stones(11,12,2.6,.8),70],
  stonesB:[()=>stones(27,26,5.4,.7),320,()=>stones(27,10,5.4,1),70],
  stoneYard:[stoneYard,340]
}
