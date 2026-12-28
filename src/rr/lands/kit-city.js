// Models for the capital: buses, three-wheelers, footbridges, glass towers,
// the assembly in its lake, the martyrs' memorial, an airliner, the pink
// palace by the river.
import {Form,MATT,CONCRETE,BRICK,TIN,STEEL,LAMP,SIGN,WOOD,GLASS,CLOTH,FACADE,TOWER,PAVED} from './form.js'
import {rng,sheet,man} from './kit.js'

const {sin,cos,PI,min,max,abs}=Math
const TAU=PI*2
const DYE=[1,0,1]
const wheel=(f,x,y,z,r,w=.28)=>{f.paint([.06,.06,.06],MATT).tube([[x-w/2,y,z,r],[x+w/2,y,z,r]],12,{cap:true});f.paint([.55,.56,.56],STEEL).tube([[x-w/2-.01,y,z,r*.55],[x+w/2+.01,y,z,r*.55]],10,{cap:true})}
function bus(f,x,z,tone,double,seed,back=1){
  const old=f.place;f.place=(a,b,c)=>[x+a*back,b,z+c*back]
  const w=2.5,l=double?10.6:9.4,h=double?4.3:2.9
  f.paint(tone,MATT).box(0,.42,0,w,h-.1,l,{sides:'fblr'});f.paint([.80,.80,.77],MATT).box(0,.32+h,0,w-.12,.14,l-.14,{sides:'fblrt'})
  f.paint(tone.map(v=>v*.6+.32),MATT);for(const s of [-1,1])f.box(s*(w/2+.005),.95,0,.02,.2,l,{sides:'lr'})
  f.paint([.08,.11,.13],GLASS)
  for(const y of double?[1.6,3.25]:[1.65]){for(const s of [-1,1])for(let i=0;i<7;i++)f.box(s*(w/2+.012),y,-l/2+1.0+i*(l-1.4)/7+.3,.02,.92,(l-1.4)/7-.2,{sides:'lr'});f.box(0,y-.1,-l/2-.012,w-.3,1.15,.02,{sides:'f'});f.box(0,y,l/2+.012,w-.7,.8,.02,{sides:'b'})}
  f.paint([.94,.86,.30],LAMP).box(0,double?2.92:2.82,-l/2-.03,1.6,.26,.02,{sides:'f'});f.paint([1,.95,.82],LAMP);for(const s of [-1,1])f.box(s*.9,.78,-l/2-.03,.36,.2,.02,{sides:'f'});f.paint([1,.12,.06],LAMP);for(const s of [-1,1])f.box(s*1,.9,l/2+.03,.2,.3,.02,{sides:'b'})
  f.place=old
  for(const q of [-l*.33,l*.29])for(const s of [-1,1])wheel(f,x+s*1.12,.5,z+q*back,.5)
}
export function buses(seed){
  const f=new Form(),c=[[.70,.10,.09],[.10,.40,.28],[.12,.30,.62],[.86,.62,.12],[.72,.72,.70],[.42,.16,.42]]
  bus(f,0,-6,c[seed%6],seed%2===1,seed);bus(f,.3,6.4,c[(seed+2)%6],false,seed+1)
  for(let i=0;i<5;i++)man(f,2.3+((i*7)%3)*.4,0,-8+i*2.2,[[.72,.70,.66],[.22,.38,.52],[.62,.22,.19],[.30,.46,.26],[.78,.62,.22]][i],[.26,.28,.34])
  return f
}
// Green three-wheelers waiting in a line.
export function autos(){
  const f=new Form(),green=[.045,.36,.17]
  for(let i=0;i<4;i++){
    const z=(i-1.5)*3.0,x=(i%2)*.25
    f.paint(green,MATT).quad([x-.64,.4,z+1.2],[x+.64,.4,z+1.2],[x+.64,1.0,z+1.2],[x-.64,1.0,z+1.2])
    for(const s of [-1,1]){f.quad(...(s>0?[[x+.64,.35,z+1.2],[x+.64,.35,z-.6],[x+.64,.86,z-.6],[x+.64,1.0,z+1.2]]:[[x-.64,.35,z-.6],[x-.64,.35,z+1.2],[x-.64,1.0,z+1.2],[x-.64,.86,z-.6]]));f.quad(...(s>0?[[x+.64,.35,z-.6],[x+.2,.45,z-1.42],[x+.24,.95,z-1.2],[x+.64,.86,z-.6]]:[[x-.2,.45,z-1.42],[x-.64,.35,z-.6],[x-.64,.86,z-.6],[x-.24,.95,z-1.2]]));f.bar([x+s*.62,.9,z-.7],[x+s*.56,1.72,z-.42],.05);f.bar([x+s*.62,.95,z+.2],[x+s*.58,1.75,z+.2],.05);f.bar([x+s*.62,.95,z+1.15],[x+s*.56,1.7,z+1.1],.05)}
    f.quad([x+.22,.45,z-1.42],[x-.22,.45,z-1.42],[x-.24,.95,z-1.2],[x+.24,.95,z-1.2])
    f.paint([.05,.31,.15],CLOTH).box(x,1.70,z+.32,1.24,.12,1.66,{taper:.12});f.box(x,.95,z+1.12,1.2,.78,.05,{sides:'fb'})
    f.paint([.10,.13,.15],GLASS).quad([x+.5,.98,z-.74],[x-.5,.98,z-.74],[x-.48,1.62,z-.5],[x+.48,1.62,z-.5])
    f.paint([.14,.12,.11],CLOTH).box(x,.5,z+.72,1.1,.24,.5);f.box(x,.72,z+.98,1.1,.5,.1);f.paint([.5,.52,.52],STEEL);for(let k=0;k<6;k++)for(const s of [-1,1])f.bar([x+s*.645,.9,z-.4+k*.26],[x+s*.60,1.7,z-.3+k*.26],.018)
    f.paint([1,.95,.8],LAMP).box(x,.78,z-1.36,.18,.16,.05,{sides:'f'})
    wheel(f,x,.24,z-1.12,.24,.12);for(const s of [-1,1])wheel(f,x+s*.55,.24,z+.78,.24,.12)
    man(f,x,.55,z-.05,[.20,.30,.52],[.24,.26,.3])
  }
  return f
}
// A steel footbridge over all five lanes with stairs on both pavements.
export function footbridge(){
  const f=new Form(),H=6.9,X=13.4
  f.paint([.18,.40,.34],STEEL)
  for(const z of [-1.3,1.3]){for(const y of [H,H+2.6])f.bar([-X,y,z],[X,y,z],.22,.28);for(let i=0;i<12;i++){const a=-X+2*X*i/12,b=a+2*X/12;f.bar([a,H,z],[a,H+2.6,z],.12);f.bar([a,i%2?H+2.6:H,z],[b,i%2?H:H+2.6,z],.09);f.bar([a,H+1.1,z],[b,H+1.1,z],.06)}f.bar([X,H,z],[X,H+2.6,z],.12)}
  f.paint([.45,.45,.43],PAVED).box(0,H-.12,0,2*X,.16,2.6,{sides:'fblrtd'})
  f.paint([.62,.64,.63],TIN).box(0,H+2.75,0,2*X+.6,.1,3.3,{sides:'fblrtd'})
  for(const s of [-1,1]){
    f.paint([.60,.58,.53],CONCRETE);for(const z of [-1.1,1.1])f.tube([[s*12.4,-1.4,z,.34],[s*12.4,H,z,.34]],12);f.box(s*12.4,H-.5,0,.9,.5,3.2,{sides:'fblrd'})
    for(let i=0;i<20;i++){const t=i/20;f.paint([.45,.45,.43],PAVED).box(s*(X-1.1),H-.35-t*(H+.7),-s*(1.6+t*11),1.9,.12,.6)}
    f.paint([.18,.40,.34],STEEL);for(const q of [-1,1]){const x=s*(X-1.1)+q*.98;f.bar([x,H,-s*1.6],[x,-.6,-s*12.6],.12,.34);f.bar([x,H+1,-s*1.6],[x,.4,-s*12.6],.07);for(let i=0;i<8;i++){const t=i/8;f.bar([x,H-t*(H+.6),-s*(1.6+t*11)],[x,H+1-t*(H+.6),-s*(1.6+t*11)],.05)}}
  }
  // Boards on the side that faces the traffic.
  for(const [k,name] of [[-1,'adA'],[0,'adC'],[1,'adB']]){const c=k*8.2;f.paint([.2,.21,.22],STEEL).box(c,H+.1,1.5,7.5,2.3,.1);sheet(f,name,[c-3.6,H+.18,1.57],[c+3.6,H+.18,1.57],[c+3.6,H+2.34,1.57],[c-3.6,H+2.34,1.57])}
  for(let i=0;i<4;i++)man(f,-9+i*6,H+.04,((i*5)%3-1)*.5,[[.72,.70,.66],[.62,.22,.40],[.22,.38,.52],[.30,.46,.26]][i],[.26,.28,.34])
  return f
}
// Towers: curtain walls with a podium, fins and a lit crown.
export function skyscraper(seed,floors,w,l){
  const f=new Form(),F=3.7,H=floors*F,style=seed%3
  f.paint([.40,.40,.39],CONCRETE).box(0,-1,0,w+7,9.4,l+7,{sides:'fblrt',ground:.6});f.paint([1,.88,.66],LAMP);for(const s of [-1,1])f.box(0,.4,s*(l/2+3.52),w+4,2.6,.05,{sides:'fb'})
  sheet(f,'shop'+seed%8,[-w*.32,4.2,l/2+3.62],[w*.32,4.2,l/2+3.62],[w*.32,6.6,l/2+3.62],[-w*.32,6.6,l/2+3.62])
  if(style===0){
    f.paint(DYE,TOWER).box(0,8.4,0,w,H,l,{sides:'fblr'});f.paint([.70,.72,.73],STEEL);for(let i=0;i<=5;i++)for(const s of [-1,1]){f.box(-w/2+w*i/5,8.4,s*(l/2+.2),.24,H+2.6,.5);f.box(s*(w/2+.2),8.4,-l/2+l*i/5,.5,H+2.6,.24)}
  }else if(style===1){
    // Two interlocking slabs of different height.
    f.paint(DYE,TOWER).box(-w*.16,8.4,0,w*.68,H,l,{sides:'fblr'});f.box(w*.3,8.4,-l*.1,w*.5,H*.8,l*.86,{sides:'fblr'});f.paint([.84,.84,.81],CONCRETE).box(-w*.5,8.4,0,.9,H+3,l*1.04);f.box(w*.3,8.4+H*.8,-l*.1,w*.5,.6,l*.86);f.box(w*.18,8.4,l*.36,1.2,H+1.4,1.2)
  }else{
    // A rounded shaft.
    const n=20;f.paint(DYE,TOWER);for(let i=0;i<n;i++){const a=i*TAU/n,b=a+TAU/n,P=t=>[Math.sign(cos(t))*Math.pow(abs(cos(t)),.62)*w/2,Math.sign(sin(t))*Math.pow(abs(sin(t)),.62)*l/2],p=P(a),q=P(b),u=i*2.9;f.quad([q[0],8.4,q[1]],[p[0],8.4,p[1]],[p[0],8.4+H,p[1]],[q[0],8.4+H,q[1]],{uv:[[u+2.9,0],[u,0],[u,H],[u+2.9,H]]});f.paint([.80,.80,.78],CONCRETE).tri([0,8.4+H,0],[q[0],8.4+H,q[1]],[p[0],8.4+H,p[1]]);f.paint(DYE,TOWER)}
  }
  f.paint([.62,.62,.60],CONCRETE).box(0,8.4+H,0,w*.8,1.2,l*.8);f.box(0,9.6+H,0,w*.4,4,l*.4)
  f.paint([.70,.88,1],LAMP);for(const s of [-1,1]){f.box(0,8.4+H+.1,s*(l*.4+.05),w*.8,.5,.06,{sides:'fb'});f.box(s*(w*.4+.05),8.4+H+.1,0,.06,.5,l*.8,{sides:'lr'})}
  f.paint([.55,.56,.57],STEEL).tube([[0,13.6+H,0,.2],[0,26+H,0,.05]],6);f.paint([1,.12,.08],LAMP).box(0,26+H,0,.45,.45,.45)
  return f
}
// The assembly: a great octagon of raw concrete with marble lines and cut
// circles and triangles, standing in water.
export function assembly(){
  const f=new Form(),grey=[.60,.595,.57],line=[.84,.83,.80]
  const block=(x,z,r,H,sides,phase,cuts)=>{
    for(let i=0;i<sides;i++){
      const a=(i+phase)*TAU/sides,b=a+TAU/sides,p=[x+cos(a)*r,z+sin(a)*r],q=[x+cos(b)*r,z+sin(b)*r],w=Math.hypot(q[0]-p[0],q[1]-p[1]),n=[(q[1]-p[1])/w,-(q[0]-p[0])/w],P=(u,v,o=0)=>[q[0]+(p[0]-q[0])*u+n[0]*o,v,q[1]+(p[1]-q[1])*u+n[1]*o]
      f.paint(grey,CONCRETE).quad(P(0,-1),P(1,-1),P(1,H),P(0,H),{ao:[.75,.75,1,1]})
      f.paint(line,MATT);for(let y=3;y<H;y+=3)f.quad(P(0,y,.06),P(1,y,.06),P(1,y+.16,.06),P(0,y+.16,.06))
      f.quad(P(.495,0,.06),P(.505,0,.06),P(.505,H,.06),P(.495,H,.06))
      if(cuts){f.paint([.10,.10,.105],MATT);const R=min(w*.30,H*.24),disc=(cy)=>{for(let k=0;k<20;k++){const c=k*TAU/20,d=c+TAU/20;f.tri(P(.5,cy,.10),P(.5+cos(c)*R/w,cy+sin(c)*R,.10),P(.5+cos(d)*R/w,cy+sin(d)*R,.10))}}
        if(i%2===0){disc(H*.62);f.quad(P(.36,2,.1),P(.64,2,.1),P(.64,H*.28,.1),P(.36,H*.28,.1))}else f.tri(P(.22,H*.18,.1),P(.78,H*.18,.1),P(.5,H*.82,.1))}
      f.paint([.50,.50,.48],CONCRETE).tri([x,H,z],P(0,H),P(1,H))
    }
  }
  f.paint([.50,.28,.19],BRICK).box(0,-2.6,0,128,2.2,96,{ground:.6});f.paint([.055,.15,.17],GLASS);for(const s of [-1,1]){f.quad([-62,-.3,s*32-14],[-62,-.3,s*32+14],[62,-.3,s*32+14],[62,-.3,s*32-14].map(v=>v),{normal:[0,1,0]})}
  block(0,0,23,33,8,.5,false)
  for(let i=0;i<8;i++){const a=i*TAU/8,R=32;if(i%2)block(cos(a)*R,sin(a)*R,10.5,27,4,.5+i/2,true);else block(cos(a)*(R+1),sin(a)*(R+1),11,24,i%4?12:4,.5,true)}
  f.paint([.66,.655,.63],CONCRETE).turn(0,33,0,[[17,0],[15,4.6],[13,4.8],[.1,5.4]],8,{phase:.5})
  for(const s of [-1,1]){f.paint([.52,.30,.21],BRICK).box(s*52,-.6,0,13,6.6,78,{sides:'fblrt'});f.paint([.09,.08,.08],MATT);for(let i=0;i<8;i++){const z=-34+i*9.7;for(const e of [-1,1])for(let k=0;k<14;k++){const c=k*TAU/14,d=c+TAU/14,x=s*52+e*6.56;f.tri(...(e>0?[[x,2.6,z],[x,2.6+sin(d)*2,z+cos(d)*2],[x,2.6+sin(c)*2,z+cos(c)*2]]:[[x,2.6,z],[x,2.6+sin(c)*2,z+cos(c)*2],[x,2.6+sin(d)*2,z+cos(d)*2]]))}}}
  return f
}
// Five leaning frames with the red disc behind the middle one.
export function memorial(){
  const f=new Form(),white=[.90,.895,.87]
  f.paint([.60,.16,.12],BRICK).box(0,-1.2,0,46,2.0,26,{ground:.7});f.box(0,.8,-2,40,.9,18);f.box(0,1.7,-3,34,.8,14)
  const frame=(x,z,w,h,lean,yaw)=>{
    const c=cos(yaw),s=sin(yaw),P=(u,v)=>{const y=min(v,h*.72),o=v>h*.72?(v-h*.72)*lean:0;return [x+u*c-o*s,2.5+y+(v-y)*.84,z+u*s+o*c]}
    f.paint(white,MATT);for(const q of [-1,1]){f.bar(P(q*w/2,0),P(q*w/2,h*.72),.62,.62);f.bar(P(q*w/2,h*.72),P(q*w/2,h),.62,.62)}f.bar(P(-w/2,h),P(w/2,h),.62,.62)
    f.paint([.70,.70,.68],STEEL);const n=max(2,Math.round(w/.9));for(let i=1;i<n;i++){const u=-w/2+w*i/n;f.bar(P(u,0),P(u,h*.72),.10);f.bar(P(u,h*.72),P(u,h),.10)}for(const v of [.2,.4,.6])f.bar(P(-w/2,h*v),P(w/2,h*v),.08)
  }
  frame(0,-4,7.4,14,1.05,0);frame(-8,-2.8,4.4,10,.25,-.2);frame(8,-2.8,4.4,10,.25,.2);frame(-13.6,-.8,3.8,8,.2,-.42);frame(13.6,-.8,3.8,8,.2,.42)
  f.paint([.80,.06,.06],CLOTH);for(let i=0;i<32;i++){const a=i*TAU/32,b=a+TAU/32;f.tri([0,11.2,-5.2],[cos(a)*3.9,11.2+sin(a)*3.9,-5.2],[cos(b)*3.9,11.2+sin(b)*3.9,-5.2])}
  const r=rng(5),petal=[[.86,.20,.24],[.94,.70,.20],[.94,.92,.88],[.86,.44,.56]];for(let i=0;i<70;i++){f.paint(petal[i%4],CLOTH).box((r()-.5)*26,1.7+(i%3?0:.8),4.2+r()*3-(i%3?0:2.4),.5,.28,.5)}
  return f
}
// An airliner in our own green and red.
export function jet(){
  const f=new Form(),skin=[.90,.905,.91]
  const body=[[-27,3.9,.05],[-26,3.8,.85],[-24.4,3.85,1.45],[-22,4,1.88],[-18,4.1,2.0],[14,4.1,2.0],[20,4.5,1.6],[25,5.1,.85],[28.4,5.6,.2]]
  f.paint(skin,STEEL).tube(body.map(([z,y,r])=>[0,y,z,r]),18)
  f.paint([.06,.08,.10],GLASS);for(const s of [-1,1]){for(let z=-19;z<17;z+=.95)f.box(s*1.985,4.45,z,.03,.42,.3,{sides:'lr'});f.quad(...(s>0?[[.1,4.9,-25.1],[1.05,4.7,-24.5],[1.15,5.2,-23.7],[.1,5.42,-24.1]]:[[-1.05,4.7,-24.5],[-.1,4.9,-25.1],[-.1,5.42,-24.1],[-1.15,5.2,-23.7]]))}
  f.paint([.02,.36,.22],MATT);for(const s of [-1,1])f.box(s*1.99,3.6,-1,.03,.26,36,{sides:'lr'});f.paint([.78,.08,.12],MATT);for(const s of [-1,1])f.box(s*1.99,3.3,-1,.03,.14,36,{sides:'lr'})
  const slab=(a,b,c,d,t)=>{const up=p=>[p[0],p[1]+t,p[2]];f.quad(up(a),up(b),up(c),up(d));f.quad(d,c,b,a);f.quad(a,b,up(b),up(a));f.quad(c,d,up(d),up(c))}
  f.paint(skin,STEEL);for(const s of [-1,1]){const q=(...p)=>s>0?p:p.reverse();slab(...q([s*1.7,3.2,4.5],[s*24,4.9,10.6],[s*24,4.9,8.7],[s*1.7,3.2,-4.6]),.42);slab(...q([s*.5,5.6,26.6],[s*8.6,6,28],[s*8.6,6,26.4],[s*.5,5.6,22.4]),.24);f.paint([.02,.36,.22],MATT).bar([s*23.9,5,9.7],[s*24.5,7,10.8],.18,1.5);f.paint(skin,STEEL)
    f.paint([.76,.77,.78],STEEL).tube([[s*8,2.2,-4.8,.95],[s*8,2.2,-4.2,1.18],[s*8,2.25,-1.4,1.12],[s*8,2.35,.6,.62]],16);f.paint([.05,.05,.06],MATT).tube([[s*8,2.2,-4.75,.9],[s*8,2.2,-4.74,.02]],14);f.paint(skin,STEEL).bar([s*8,3,-2.4],[s*8,3.7,0],.3,1)
    f.paint([.4,.41,.42],STEEL).bar([s*3,3,3],[s*3,.6,3],.28);for(const z of [2.4,3.6])wheel(f,s*3,.62,z,.62,.9)}
  f.paint([.02,.36,.22],MATT);for(const s of [-1,1]){const x=s*.17,q=[[x,6.2,20],[x,5.9,27.8],[x,12.6,29.6],[x,12.6,26.8]];f.quad(...(s>0?q.slice().reverse():q));f.paint([.78,.08,.12],MATT);for(let i=0;i<18;i++){const a=i*TAU/18,b=a+TAU/18,X=s*.19,c=[X,9.3,26.3];f.tri(c,[X,9.3+sin(s>0?b:a)*1.4,26.3+cos(s>0?b:a)*1.4],[X,9.3+sin(s>0?a:b)*1.4,26.3+cos(s>0?a:b)*1.4])}f.paint([.02,.36,.22],MATT)}
  f.quad([-.17,12.6,26.8],[-.17,12.6,29.6],[.17,12.6,29.6],[.17,12.6,26.8]);f.quad([-.17,6.2,20],[-.17,12.6,26.8],[.17,12.6,26.8],[.17,6.2,20])
  f.paint([.4,.41,.42],STEEL).bar([0,2.6,-20],[0,.5,-20],.24);wheel(f,-.24,.45,-20,.45,.3);wheel(f,.24,.45,-20,.45,.3)
  f.paint([1,.95,.85],LAMP);for(const s of [-1,1])f.box(s*2.2,3.5,-4.8,.5,.3,.1,{sides:'f'});f.paint([1,.15,.1],LAMP).box(0,6.1,0,.3,.24,.3);f.box(-24.4,5,9,.24,.2,.5);f.paint([.1,1,.3],LAMP).box(24.4,5,9,.24,.2,.5)
  return f
}
export function terminal(){
  const f=new Form(),L=120
  f.paint([.62,.62,.60],CONCRETE).box(0,-1,0,30,5,L,{sides:'fblr'});f.paint([.16,.26,.32],GLASS).box(0,4,0,28,8,L-4,{sides:'fblr'})
  f.paint([.78,.80,.80],STEEL);for(let i=0;i<=20;i++){const z=-L/2+2+(L-4)*i/20;for(const s of [-1,1])f.bar([s*14.1,-.5,z],[s*17,12.4,z],.42)}
  const n=16;f.paint([.82,.83,.82],TIN);for(let i=0;i<n;i++){const y=q=>12.2+2.6*sin(q/n*PI*4)**2,a=-L/2-4+(L+8)*i/n,b=-L/2-4+(L+8)*(i+1)/n;f.quad([-21,y(i),a],[-21,y(i+1),b],[21,y(i+1)+1,b],[21,y(i)+1,a]);f.quad([21,y(i)+.4,a],[21,y(i+1)+.4,b],[-21,y(i+1)-.6,b],[-21,y(i)-.6,a]);for(const s of [-1,1])f.quad([s*21,y(i)-.6+(s>0?1:0),a],[s*21,y(i+1)-.6+(s>0?1:0),b],[s*21,y(i+1)+(s>0?1:0),b],[s*21,y(i)+(s>0?1:0),a])}
  sheet(f,'signA1',[17.4,7,9],[17.4,7,-9],[17.4,11.4,-9],[17.4,11.4,9]);sheet(f,'signA1',[-17.4,7,-9],[-17.4,7,9],[-17.4,11.4,9],[-17.4,11.4,-9])
  f.paint([.84,.84,.81],MATT).turn(-24,-1,-42,[[3.4,0,.7],[2.5,8],[2.3,30],[4.6,34],[5.2,38]],16);f.paint([.12,.18,.22],GLASS).turn(-24,37,-42,[[5.2,0],[5.8,3]],16);f.paint([.84,.84,.81],MATT).turn(-24,40,-42,[[6.2,0],[5.4,1.2],[.2,2.2]],16);f.paint([.8,.12,.1],STEEL).tube([[-24,42,-42,.2],[-24,51,-42,.05]],6)
  return f
}
// The pink palace on the river with its dome and broad stair.
export function pinkPalace(){
  const f=new Form(),pink=[.80,.36,.36],white=[.90,.87,.80]
  f.paint(white,CONCRETE).box(0,-1.4,0,58,2.4,26,{ground:.7});f.paint(pink,MATT).box(0,1,0,54,11.6,21,{sides:'fblr',ground:.85});f.paint(white,MATT)
  for(const y of [6.6,12.4])f.box(0,y,0,54.8,.45,21.8);f.box(0,12.8,0,54.4,1.0,21.4,{sides:'fblr'})
  const arch=(x,y,w,h,s,depth)=>{const z=s*(10.55+depth),pts=[[-w/2,0]];for(let i=0;i<=8;i++){const a=PI-PI*i/8;pts.push([cos(a)*w/2,h-w/2+sin(a)*w/2])}pts.push([w/2,0]);const P=([u,v],o)=>[x+u*s,y+v,z+s*o];f.paint([.14,.19,.18],GLASS);for(let i=1;i<pts.length-1;i++)f.tri(P(pts[0],0),P(pts[i+1],0),P(pts[i],0));f.paint(white,MATT);for(let i=1;i<pts.length;i++)f.bar(P(pts[i-1],.05),P(pts[i],.05),.22)}
  for(let i=0;i<15;i++)for(const s of [-1,1]){const x=(i-7)*3.5;if(abs(i-7)<2)continue;arch(x,1.4,1.9,4.2,s,0);arch(x,7.3,1.9,4.2,s,0);f.paint(white,MATT).box(x+1.75,1,s*10.6,.36,11.6,.3)}
  // Central bay, stair to the lawn, drum and dome.
  for(const s of [-1,1]){f.paint(pink,MATT).box(0,1,s*12,12.6,14,4,{sides:'fblr'});f.paint(white,MATT).box(0,14.8,s*12,13.4,.6,4.6);for(const e of [-1,1])f.box(e*5.9,1,s*14.05,.7,14,.3);for(const e of [-1,0,1])arch(e*3.6,7.6,2.4,5.6,s,3.5)}
  f.paint([.72,.70,.64],CONCRETE);for(let i=0;i<14;i++)f.box(0,6.6-i*.55,14.4+i*.62,8+i*.5,.6,.66);
  f.paint(pink,MATT).turn(0,13.6,0,[[6.2,0],[6.2,5.6]],8,{phase:.5});f.paint(white,MATT).turn(0,19.2,0,[[6.7,0],[6.7,.6],[5.9,.62]],24);f.paint(pink.map(v=>v*1.04),MATT).turn(0,19.8,0,[[5.9,0],[5.7,2.2],[4.8,4.4],[3.1,6.2],[1.2,7.1],[.3,7.3]],24);f.paint([.82,.62,.20],STEEL).turn(0,27,0,[[.5,0],[.2,.6],[.35,1],[.05,2.6]],8)
  for(const x of [-1,1])for(const z of [-1,1]){f.paint(pink,MATT).box(x*25.6,13.6,z*9,2.6,3,2.6);f.paint(white,MATT).box(x*25.6,16.6,z*9,3,.3,3);f.paint(pink,MATT).turn(x*25.6,16.9,z*9,[[1.3,0],[1,1],[.06,1.9]],10)}
  return f
}
// Stalls of flowers, books and tea along a pavement.
export function flowerStalls(){
  const f=new Form(),r=rng(8),c=[[.86,.16,.22],[.96,.74,.16],[.95,.93,.88],[.84,.42,.62],[.56,.22,.56]]
  for(let i=0;i<5;i++){const x=(i-2)*3.1;f.paint([.44,.34,.22],WOOD).box(x,-.2,0,2.7,1.0,1.5);for(const s of [-1,1])f.bar([x+s*1.3,-.2,1.1],[x+s*1.3,2.5,1.1],.07);f.paint([[.18,.42,.30],[.70,.16,.14],[.16,.32,.60]][i%3],CLOTH).quad([x-1.6,2.3,1.6],[x+1.6,2.3,1.6],[x+1.6,2.9,-.9],[x-1.6,2.9,-.9]);for(let k=0;k<26;k++){f.paint(c[(i+(k>>2))%5],CLOTH).box(x-1.15+(k%9)*.29,.82+((k/9)|0)*.12,.5-((k/9)|0)*.42,.22,.24+r()*.16,.22)}man(f,x+.4,0,-1.2,[.72,.70,.66],[.3,.32,.4])}
  man(f,-3,0,2.2,[.86,.70,.24],[.62,.2,.3]);man(f,2.2,0,2.3,[.30,.46,.26],[.26,.28,.34])
  return f
}
export const city={
  busesA:[()=>buses(1),520],
  busesB:[()=>buses(2),520],
  busesC:[()=>buses(3),520],
  autos:[autos,300],
  footbridge:[footbridge,900],
  skyA:[()=>skyscraper(3,24,26,24),3000],
  skyB:[()=>skyscraper(4,30,32,24),3200],
  skyC:[()=>skyscraper(5,27,27,27),3100],
  assembly:[assembly,2600],
  memorial:[memorial,900],
  jet:[jet,1900],
  terminal:[terminal,2400],
  pinkPalace:[pinkPalace,1900],
  flowerStalls:[flowerStalls,300]
}
