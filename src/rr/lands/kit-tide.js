// Models for the tidal forest: nipa palms, breathing roots, animals on the
// mud, watch towers, fishing nets, jetties and the old brick mosque.
import {Form,MATT,CONCRETE,BRICK,TIN,STEEL,LAMP,WOOD,GLASS,THATCH,CLOTH,LEAF} from './form.js'
import {rng,sheet,gable,man} from './kit.js'

const {sin,cos,PI,min,max,abs,sqrt,hypot}=Math
const TAU=PI*2
// Nipa: feathered fronds that rise straight from the mud.
export function golpata(seed,lite=false){
  const f=new Form(),r=rng(seed),n=lite?8:15
  for(let i=0;i<n;i++){
    const yaw=i*2.4+r()*.5,L=3.6+r()*1.9,out=.12+r()*.62,s=[-sin(yaw),cos(yaw)],seg=lite?4:9,x0=(r()-.5)*.7,z0=(r()-.5)*.7,g=.8+r()*.35
    const at=t=>[x0+cos(yaw)*L*(out*t*.6+.30*t*t*t),L*(t*.98-.24*t*t*t),z0+sin(yaw)*L*(out*t*.6+.30*t*t*t)]
    f.paint([.36,.40,.14],LEAF);let p=at(0);for(let k=1;k<=(lite?2:4);k++){const q=at(k/(lite?2:4));f.bar(p,q,.07*(1-k*.12));p=q}
    for(let k=0;k<seg;k++){
      const t=.14+.84*(k+.5)/seg,c=at(t),e=at(min(1,t+.05)),w=(1.05*sin(PI*min(1,t*1.05))+.22),hh=L*.84/seg*.42
      f.paint([.152*g,.238*g,.062*g],LEAF)
      for(const q of [-1,1]){
        const T=[c[0]+s[0]*q*w+cos(yaw)*w*.42,c[1]+w*.10,c[2]+s[1]*q*w+sin(yaw)*w*.42]
        const A=f.vertex([c[0],c[1]-hh*.2,c[2]],[s[0]*q*.3,.9,s[1]*q*.3],0,t*.5,.62),B=f.vertex([e[0],c[1]+hh,e[2]],[s[0]*q*.3,.9,s[1]*q*.3],1,t*.5,.8),C=f.vertex(T,[s[0]*q*.5,.8,s[1]*q*.5],.5,t,1),D=f.vertex([T[0]+cos(yaw)*hh*.7,T[1]+hh*.55,T[2]+sin(yaw)*hh*.7],[s[0]*q*.5,.8,s[1]*q*.5],.7,t,1)
        f.idx.push(A,B,D,A,D,C)
      }
    }
  }
  return f
}
// Knee roots and seedlings standing in the mud.
export function roots(seed){
  const f=new Form(),r=rng(seed)
  f.paint([.30,.25,.19],WOOD)
  for(let i=0;i<70;i++){const a=r()*TAU,d=sqrt(r())*3.4,h=.18+r()*.42,x=cos(a)*d,z=sin(a)*d;f.tube([[x,-.1,z,.035,.6],[x+(r()-.5)*.1,h,z,.008]],4)}
  for(let i=0;i<5;i++){const a=r()*TAU,d=1+r()*2,x=cos(a)*d,z=sin(a)*d,h=.7+r()*.8;f.paint([.34,.28,.2],WOOD).tube([[x,-.1,z,.03],[x,h,z,.012]],4);f.paint([.20,.33,.10],LEAF);for(let k=0;k<7;k++){const b=k*2.4,w=.2;f.quad([x,h-.1,z],[x+cos(b)*w,h+.02,z+sin(b)*w],[x+cos(b+.5)*w*1.6,h+.1,z+sin(b+.5)*w*1.6],[x+cos(b+1)*w,h,z+sin(b+1)*w])}}
  return f
}
const legs=(f,list,colour,r0,r1)=>{f.paint(colour,MATT);for(const p of list)f.tube(p.map(([x,y,z],i)=>[x,y,z,r0+(r1-r0)*i/(p.length-1)]),6)}
function deer(f,x,z,yaw,graze,stag,k=1){
  const c=cos(yaw),s=sin(yaw),P=([a,b,d])=>[x+(a*c-d*s)*k,b*k,z+(a*s+d*c)*k],coat=[.50,.27,.12],pale=[.80,.72,.58]
  const old=f.place;f.place=(a,b,d)=>P([a,b,d])
  f.paint(coat,MATT).tube([[0,.78,.62,.05],[0,.84,.52,.17],[0,.86,.2,.215],[0,.83,-.2,.205],[0,.88,-.48,.17],[0,.95,-.62,.08]],9)
  f.paint(pale,MATT).tube([[0,.70,.42,.10],[0,.655,.1,.15],[0,.66,-.3,.13]],7)
  for(let i=0;i<16;i++){const q=i%2?1:-1,d=.42-(i>>1)*.13;f.box(q*.17,.9+(i%3)*.05,d,.035,.035,.05,{sides:q>0?'r':'l'})}
  const n=graze?[[0,.93,-.58],[0,.66,-.86],[0,.38,-1.02]]:[[0,.96,-.56],[0,1.2,-.74],[0,1.42,-.84]]
  f.paint(coat,MATT).tube([[...n[0],.115],[...n[1],.085],[...n[2],.07]],8)
  const h=n[2],g=graze?-.18:-.02
  f.tube([[h[0],h[1]+.02,h[2]+.05,.05],[h[0],h[1]+.03,h[2]-.05,.085],[h[0],h[1]+g*.6,h[2]-.2,.055],[h[0],h[1]+g,h[2]-.3,.035]],8)
  for(const q of [-1,1])f.tri([q*.05,h[1]+.08,h[2]],[q*.19,h[1]+.17,h[2]+.03],[q*.07,h[1]+.02,h[2]+.03])
  if(stag){f.paint([.42,.33,.22],WOOD);for(const q of [-1,1]){f.bar([q*.04,h[1]+.08,h[2]-.02],[q*.2,h[1]+.42,h[2]+.12],.03);f.bar([q*.2,h[1]+.42,h[2]+.12],[q*.16,h[1]+.72,h[2]-.02],.024);f.bar([q*.2,h[1]+.42,h[2]+.12],[q*.3,h[1]+.62,h[2]+.16],.02);f.bar([q*.08,h[1]+.17,h[2]],[q*.1,h[1]+.3,h[2]-.14],.02)}}
  legs(f,[[[.1,.74,-.46],[.1,.4,-.44],[.1,0,-.46]],[[-.1,.74,-.46],[-.1,.4,-.5],[-.1,0,-.46]],[[.1,.74,.42],[.1,.42,.52],[.1,0,.44]],[[-.1,.74,.42],[-.1,.42,.5],[-.1,0,.40]]],coat.map(v=>v*.9),.065,.022)
  f.place=old
}
export function herd(seed){
  const f=new Form(),r=rng(seed)
  for(let i=0;i<6;i++)deer(f,(i%3-1)*2.3+(r()-.5)*1.2,((i/3)|0)*2.6-1.2+(r()-.5),r()*TAU,r()<.55,i===0,.95+r()*.2)
  return f
}
// The tiger walks along the edge of the trees.
export function tiger(){
  const f=new Form(),coat=[.76,.36,.075],pale=[.90,.84,.72],ink=[.045,.035,.03]
  const spine=[[1.18,.80,.06],[1.05,.82,.20],[.72,.84,.29],[.30,.80,.285],[-.15,.80,.28],[-.55,.85,.31],[-.88,.90,.27],[-1.12,.95,.20]]
  f.paint(coat,MATT).tube(spine.map(([z,y,r])=>[0,y,z,r]),14)
  f.paint(pale,MATT).tube([[0,.62,.75,.12],[0,.585,.2,.20],[0,.60,-.4,.21],[0,.70,-.9,.15]],10)
  // Head, ruff, muzzle, ears.
  f.paint(coat,MATT).tube([[0,1.02,-1.08,.17],[0,1.05,-1.26,.215],[0,1.04,-1.42,.185],[0,1.0,-1.52,.10]],12)
  f.paint(pale,MATT).tube([[0,.94,-1.36,.15],[0,.94,-1.53,.105],[0,.94,-1.62,.05]],9);for(const s of [-1,1]){f.turn(s*.15,.92,-1.27,[[.02,-.1],[.12,0],[.02,.14]],8);f.paint(coat,MATT).turn(s*.145,1.2,-1.2,[[.075,0],[.06,.08],[.01,.12]],7);f.paint(pale,MATT)}
  f.paint([.12,.05,.05],MATT).box(0,.985,-1.625,.08,.05,.03);f.paint([.86,.66,.14],MATT);for(const s of [-1,1])f.box(s*.085,1.09,-1.475,.05,.04,.05);f.paint(ink,MATT);for(const s of [-1,1]){f.box(s*.085,1.10,-1.503,.018,.022,.02);f.bar([s*.05,1.16,-1.47],[s*.14,1.19,-1.38],.022);f.bar([s*.17,1.02,-1.4],[s*.205,.92,-1.28],.022);f.bar([s*.19,1.08,-1.32],[s*.2,.98,-1.22],.022)}
  // Stripes wrap over the back and down the flanks.
  f.paint(ink,MATT)
  for(let i=0;i<17;i++){
    const z=1.0-i*.122,k=spine.findIndex(([q],j)=>j&&q<z),A=spine[k-1]??spine[0],B=spine[k]??spine.at(-1),t=(z-A[0])/(B[0]-A[0]),y=A[1]+(B[1]-A[1])*t,R=(A[2]+(B[2]-A[2])*t)*1.012
    for(const s of [-1,1]){let last=null;const n=5,reach=1.15+(i%3)*.38;for(let q=0;q<=n;q++){const a=PI/2-s*(.10+reach*q/n),w=.052*sin(PI*min(1,.18+q/n))*(1-.5*q/n),p=[cos(a)*R,y+sin(a)*R,z+.05*sin(q*1.4+i)-.02*q];if(last)f.quad([last[0],last[1],last[2]-last[3]],[last[0],last[1],last[2]+last[3]],[p[0],p[1],p[2]+w],[p[0],p[1],p[2]-w]);last=[...p,w]}}
  }
  legs(f,[[[.16,.84,-.92],[.17,.48,-.98],[.16,.12,-1.16],[.16,.05,-1.24]],[[-.16,.84,-.90],[-.17,.46,-.80],[-.16,.12,-.70],[-.16,.05,-.80]],[[.16,.80,.78],[.18,.46,.66],[.16,.16,.90],[.16,.05,.80]],[[-.16,.80,.82],[-.18,.44,1.0],[-.16,.16,1.22],[-.16,.05,1.12]]],coat,.155,.075)
  f.paint(ink,MATT);for(const [x,z] of [[.17,-.98],[-.17,-.82],[.18,.70],[-.18,.98]])for(const y of [.36,.5,.64])f.turn(x,y,z,[[.118,0],[.12,.028]],9)
  const tail=[[0,.84,1.14],[0,.72,1.42],[.04,.5,1.6],[.1,.42,1.82],[.12,.52,2.02]];f.paint(coat,MATT).tube(tail.map(p=>[...p,.045]),7);f.paint(ink,MATT);for(let i=1;i<5;i++)f.tube([[...tail[i].map((v,k)=>v*.7+tail[i-1][k]*.3),.05],[...tail[i],.05]],7)
  return f
}
export function crocodile(){
  const f=new Form()
  f.paint([.27,.28,.19],MATT).tube([[0,.16,-2.15,.05],[0,.17,-1.95,.10],[0,.2,-1.45,.14],[0,.27,-1.05,.24],[0,.28,-.4,.33],[0,.27,.5,.31],[0,.22,1.2,.20],[.12,.15,2,.12],[.42,.09,2.9,.04]],10)
  f.paint([.20,.21,.14],MATT);for(let i=0;i<22;i++){const z=-1+i*.17;f.box(min(.42,max(0,(z-1)*.22))+(i%2?.07:-.07),.27+.31*(1-min(1,max(0,(abs(z+.1)-.6)/2.8)))-.03,z,.07,.08,.10)}
  f.paint([.50,.47,.33],MATT);for(const s of [-1,1])for(const z of [-.7,.75]){f.bar([s*.25,.2,z],[s*.55,.1,z-.1],.13);f.bar([s*.55,.1,z-.1],[s*.62,.02,z-.32],.1)}
  f.paint([.85,.70,.2],MATT);for(const s of [-1,1])f.box(s*.12,.36,-1.18,.06,.06,.08)
  return f
}
export function watchTower(){
  const f=new Form(),H=15
  f.paint([.46,.34,.21],WOOD)
  for(const x of [-1,1])for(const z of [-1,1])f.bar([x*2.6,-1,z*2.6],[x*1.9,H,z*1.9],.3)
  for(let k=0;k<4;k++){const y=k*3.6+.8,q=2.6-.7*y/H,Q=2.6-.7*(y+3.4)/H;for(const s of [-1,1]){f.bar([-q,y,s*q],[q,y,s*q],.18);f.bar([s*q,y,-q],[s*q,y,q],.18);f.bar([-q,y,s*q],[Q,y+3.4,s*Q],.12);f.bar([s*q,y,q],[s*Q,y+3.4,-Q],.12)}}
  f.box(0,H,0,5.8,.25,5.8);for(const s of [-1,1])for(const h of [.5,1.05]){f.bar([-2.8,H+h,s*2.8],[2.8,H+h,s*2.8],.1);f.bar([s*2.8,H+h,-2.8],[s*2.8,H+h,2.8],.1)}
  for(const x of [-1,1])for(const z of [-1,1])f.bar([x*2.7,H,z*2.7],[x*2.7,H+3,z*2.7],.16)
  f.paint([.46,.38,.24],THATCH);for(let i=0;i<4;i++){const a=i*PI/2+PI/4,b=a+PI/2,R=5;f.tri([cos(b)*R,H+2.8,sin(b)*R],[cos(a)*R,H+2.8,sin(a)*R],[0,H+5.4,0])}
  // Stairs in flights inside the legs.
  f.paint([.40,.29,.18],WOOD);for(let k=0;k<4;k++){const s=k%2?1:-1;for(let i=0;i<9;i++)f.box(-1.4+i*.35,k*3.7+i*.41,s*1.1,.34,.06,.9);f.bar([-1.6,k*3.7-.1,s*.65],[1.5,k*3.7+3.5,s*.65],.1);f.box(0,k*3.7+3.6,0,3.4,.1,3.4)}
  man(f,-1.2,H+.25,-1.8,[.20,.32,.18],[.28,.28,.22]);man(f,1.1,H+.25,-1.6,[.72,.70,.66],[.3,.3,.42])
  return f
}
// A bamboo lift net, hinged on the bank.
export function liftNet(){
  const f=new Form()
  f.paint([.52,.42,.24],WOOD)
  f.bar([0,-1.4,0],[0,3.2,0],.16);for(const s of [-1,1]){f.bar([s*1.2,-1.4,.8],[0,2.6,0],.12);f.bar([s*.3,2.4,1.6],[s*4.6,5.8,-6.6],.12);f.bar([0,2.8,2.2],[s*2.6,4,-3],.06)}
  f.bar([0,2.4,3.4],[0,6.2,-1.6],.12);f.bar([-4.6,5.8,-6.6],[4.6,5.8,-6.6],.08)
  const n=6;f.paint([.30,.36,.34],CLOTH)
  const P=(i,j)=>{const u=i/n,v=j/n,x=-4.6*(1-v*.86)+2*4.6*(1-v*.86)*u,z=1.2-7.8*(1-v),y=5.8*(1-v)+1.8*v-2.2*sin(PI*u)*sin(PI*min(1,v*1.1))*.8;return [x*(1-.0),y,z]}
  for(let i=0;i<=n;i++)for(let j=0;j<n;j++){f.bar(P(i,j),P(i,j+1),.022);if(i<n)f.bar(P(i,j),P(i+1,j),.022)}
  f.paint([.50,.40,.24],WOOD);for(let i=0;i<9;i++)f.box(0,.7,.6+i*.42,1.3,.06,.34);for(const s of [-1,1])for(const z of [.6,4])f.bar([s*.6,-1.4,z],[s*.6,.7,z],.1)
  man(f,.1,.76,3.1,[.60,.24,.20],[.24,.34,.50])
  return f
}
export function jetty(){
  const f=new Form(),L=26
  f.paint([.50,.39,.25],WOOD);for(let i=0;i<L*2;i++)f.box(0,1.55,-i*.5,2.4,.07,.42,{sides:'fbt'})
  for(let z=0;z<=L;z+=3.2)for(const s of [-1,1]){f.bar([s*1.15,-2.4,-z],[s*1.15,2.7,-z],.16);if(z<L-3)f.bar([s*1.15,2.55,-z],[s*1.15,2.55,-z-3.2],.09)}
  f.box(0,1.55,-L-2,6.4,.12,5);f.paint([.46,.38,.24],THATCH);gable(f,0,4.4,-L-2,5.4,4.6,1.5,.5,[.46,.38,.24],THATCH);f.paint([.50,.39,.25],WOOD);for(const x of [-2.6,2.6])for(const z of [-4,0])f.bar([x,-2.4,-L+z],[x,4.4,-L+z],.16)
  f.paint([.62,.18,.12],MATT);for(const s of [-1,1])f.turn(s*3,1.8,-L-3.6,[[.22,0],[.32,.12],[.22,.24]],10)
  man(f,1.4,1.67,-L-1,[.72,.70,.66],[.3,.36,.5]);man(f,-1.2,1.67,-L-2.6,[.62,.22,.4],[.4,.2,.3])
  return f
}
// Sixty domes of brick, eleven by seven bays, four round corner towers.
export function sixtyDomes(){
  const f=new Form(),W=48,D=32,H=6.6,brick=[.56,.28,.185],old=[.46,.24,.165]
  f.paint([.52,.47,.40],BRICK).box(0,-1,0,W+6,1.4,D+6,{ground:.7})
  f.paint(brick,BRICK).box(0,.4,0,W,H,D,{sides:'fblr',ground:.75});f.paint(old,CONCRETE).box(0,.4+H,0,W-1,.3,D-1)
  f.paint(old,BRICK);for(const s of [-1,1]){f.box(0,H-.2,s*(D/2),W+.5,.34,.5);f.box(0,H+.5,s*(D/2),W+.3,.3,.6);f.box(s*W/2,H-.2,0,.5,.34,D+.5)}
  const door=(x,z,w,h,side,s)=>{
    const p=(u,v,o)=>side?[s*(W/2+o),.4+v,u*-s+z]:[u*s+x,.4+v,s*(D/2+o)]
    const pts=[[-w/2,0]];for(let i=0;i<=8;i++){const a=PI-PI*i/8;pts.push([cos(a)*w/2,h*.62+sin(a)*h*.38])}pts.push([w/2,0])
    f.paint([.075,.05,.04],MATT);for(let i=1;i<pts.length-1;i++)f.tri(p(...pts[0],.03),p(...pts[i+1],.03),p(...pts[i],.03))
    f.paint([.64,.36,.25],BRICK);for(let i=1;i<pts.length;i++)f.bar(p(...pts[i-1],.08),p(...pts[i],.08),.26)
    f.paint(old,BRICK);for(const q of [-1,1])f.bar(p(q*(w/2+.45),0,.05),p(q*(w/2+.45),h+.7,.05),.16);f.bar(p(-w/2-.45,h+.7,.05),p(w/2+.45,h+.7,.05),.16)
  }
  for(let i=0;i<11;i++)for(const s of [-1,1])door((i-5)*W/11.6,0,i===5?2.5:1.75,i===5?4.6:3.5,false,s)
  for(let i=0;i<7;i++)for(const s of [-1,1])door(0,(i-3)*D/7.6,1.7,3.4,true,s)
  for(let i=0;i<11;i++)for(let j=0;j<7;j++){const x=(i-5)*W/11.7,z=(j-3)*D/7.6;f.paint([.42,.225,.16],CONCRETE).turn(x,.6+H,z,[[1.7,0,.7],[1.66,.35],[1.4,.95],[.9,1.42],[.3,1.62],[.02,1.66]],i===5?4:11,{phase:i===5?.5:0})}
  for(const x of [-1,1])for(const z of [-1,1]){f.paint(brick,BRICK).turn(x*(W/2+.5),-.8,z*(D/2+.5),[[2.3,0,.7],[2.1,5],[1.9,10.4]],16);f.paint(old,BRICK);for(const h of [5,9.6])f.turn(x*(W/2+.5),h,z*(D/2+.5),[[2.15,0],[2.25,.15],[2.1,.4]],16);f.paint([.42,.225,.16],CONCRETE).turn(x*(W/2+.5),9.6,z*(D/2+.5),[[2,0],[1.9,.7],[1.2,1.6],[.02,2]],14)}
  return f
}
// The statue that welcomes you: a tiger on a plinth with a board.
export function gateTiger(){
  const f=new Form(),t=tiger()
  f.paint([.60,.57,.50],CONCRETE).box(0,-1,0,5.4,1.5,8,{ground:.7});f.box(0,.5,0,3.4,2.3,6.2);f.box(0,2.8,0,3.8,.3,6.6)
  f.add(t,p=>[p[0]*2.1,p[1]*2.1+3.1,p[2]*2.1])
  sheet(f,'signC1',[1.74,.8,2.6],[1.74,.8,-2.6],[1.74,2.6,-2.6],[1.74,2.6,2.6]);sheet(f,'signC1',[-1.74,.8,-2.6],[-1.74,.8,2.6],[-1.74,2.6,2.6],[-1.74,2.6,-2.6])
  return f
}
export function rangerHut(){
  const f=new Form(),w=7,l=10
  f.paint([.44,.33,.21],WOOD);for(const x of [-3.2,0,3.2])for(const z of [-4.6,0,4.6])f.bar([x,-1.4,z],[x,2.2,z],.26)
  f.box(0,2,0,w+2,.22,l+2);f.paint([.20,.38,.24],WOOD).box(0,2.2,0,w-1,2.7,l-1,{sides:'fblr'})
  gable(f,0,4.9,0,w,l,2,1.1,[.52,.26,.18],TIN);f.paint([.20,.38,.24],WOOD);for(const s of [-1,1])f.tri([-s*(w-1)/2,4.9,s*(l-1)/2],[s*(w-1)/2,4.9,s*(l-1)/2],[0,6.6,s*(l-1)/2])
  f.paint([.85,.82,.72],WOOD);for(const z of [-2.6,2.6])for(const s of [-1,1])f.box(s*(w/2-.48),3.1,z,.06,1.2,1.4,{sides:'lr'});f.box(w/2-.48,2.2,0,.06,2.1,1,{sides:'r'})
  f.paint([.44,.33,.21],WOOD);for(let i=0;i<7;i++)f.box(w/2+1.2+i*.34,1.7-i*.3,0,.36,.1,1.6)
  sheet(f,'extra',[w/2+1.06,4.4,2.6],[w/2+1.06,4.4,-2.6],[w/2+1.06,5.4,-2.6],[w/2+1.06,5.4,2.6])
  return f
}
export const tide={
  golpataA:[()=>golpata(2),330,()=>golpata(2,true),60],
  golpataB:[()=>golpata(9),330,()=>golpata(9,true),60],
  roots:[()=>roots(3),110],
  herd:[()=>herd(4),420],
  tiger:[tiger,420],
  crocodile:[crocodile,260],
  watchTower:[watchTower,1500],
  liftNet:[liftNet,520],
  jetty:[jetty,620],
  sixtyDomes:[sixtyDomes,1800],
  gateTiger:[gateTiger,760],
  rangerHut:[rangerHut,900]
}
