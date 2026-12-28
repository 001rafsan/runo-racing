// The road itself in the other lands, 80 m at a time, on the scenery
// worker: five lanes of asphalt and the other carriageway, the ground,
// guard rails, decks, piers, the steel of the long bridge and the toll.
import {Vector3 as V} from 'three'
import {land} from './pick.js'
import {Batch,guardrail} from '../road.js'
import {finishWorks} from '../roadworks.js'
import {railKind} from '../rails.js'
import {nearestJoint} from '../bays.js'
import {tunnelLampColors} from '../tunnels-light.js'
import {CHUNK,LENGTH,RAIL,roadCuts,roadPoint,heading,bank,grade,ranges,bridges,tunnels,smooth,mix,clamp} from '../route.js'
import {landGround,crowns,crop,grove,island,natural,riverBank,twinAt,leftEdge,rightEdge,sideRoads,profileAt,TWIN} from './course.js'
import {landCuts,twinCuts} from './packet.js'
import {townAt,yardAt,placements} from './plant.js'
import {Form,CONCRETE,STEEL,LAMP,SIGN,GLASS,MATT,STRIPE,TIN,PAVED} from './form.js'
import {cell} from './atlas.js'
import {bore,trench,through,railDeck} from './structures.js'

const {abs,min,max,cos,sin,PI,ceil,floor,hypot}=Math
const black=[.071,.068,.064]
const world=(l,h,z)=>{const p=roadPoint(-z,l,h);return [p.x,p.y,p.z]}
// Local metres round one station: x right, y up, z back along the road.
const around=d=>(x,y,z)=>{const p=roadPoint(d-z,x,y);return [p.x,p.y,p.z]}

function asphalt(start,end){
  const road=new Batch(),n=roadCuts.length,normals=[]
  const lane=(from,to,centre)=>{
    const edge=new V(),along=new V(),p=new V()
    for(let d=from;d<=to;d+=2){
      const t=ranges(d,tunnels,3),span=ranges(d,bridges)
      const seam=span&&nearestJoint(span,d)===d
      const rgb=t?tunnelLampColors[tunnels.indexOf(t)%tunnelLampColors.length]:black
      const weight=t?smooth(-3,4,min(d-t[0],t[1]-d)):0
      const a=heading(d)
      for(let i=0;i<n;i++){
        const l=roadCuts[i],q=roadPoint(d,l+centre,-.00117*l*l)
        const index=road.vertex(q,l,d,[seam?-1:rgb[0]*weight,rgb[1]*weight,rgb[2]*weight])
        roadPoint(d+1,l+centre,0,along).sub(roadPoint(d-1,l+centre,0,p))
        edge.set(cos(a),bank(d)-.00234*l,sin(a)).cross(along).normalize()
        normals.push(edge.x,edge.y,edge.z)
        if(i&&d>from)road.quad(index-n-1,index-n,index,index-1)
      }
    }
  }
  lane(start,end,0)
  const twin=twinAt(start)||twinAt(end)
  if(twin){
    const a=max(start,2*ceil(twin[0]/2)),b=min(end,2*floor(twin[1]/2))
    if(b>a)lane(a,b,TWIN)
  }
  const packet=road.packet()
  packet.normal.set(normals)
  return packet
}

// Neighbouring sections share their edge normals: the grid carries one
// extra row at each end and every normal is a central difference.
function ground(start,end){
  const hill=new Batch(),normals=[],a=new V(),b=new V()
  const twin=!!twinAt((start+end)/2)
  for(const s of [-1,1]){
    const cuts=(s>0&&twin?twinCuts:landCuts).slice()
    if(s<0)cuts.reverse()
    const n=cuts.length,rows=[]
    for(let d=start-2;d<=end+2;d+=2)rows.push(cuts.map(c=>{
      const p=roadPoint(d,s*c);p.y=landGround(d,s*c);return p
    }))
    for(let r=1;r<rows.length-1;r++){
      const d=start+(r-1)*2,built=townAt(d)
      for(let i=0;i<n;i++){
        const p=rows[r][i],l=s*cuts[i]
        const off=l>0?l-rightEdge(d):-l-leftEdge
        const lawn=island(p.x,p.z),town=max(built,yardAt(d,l))
        const home=smooth(.27,.42,grove(p.x,p.z))*(1-town)*(1-lawn)
        const {edge,river}=riverBank(p.x,p.z)
        let sand=river?1-smooth(2,river.sea?52:26,edge):0
        // Below nought the same channel says how much of it is worked.
        if(sand<=0&&!lawn)sand=-crop(p.x,p.z)*(1-home)*(1-town)
        // Beyond the reach of single trees the crowns become the surface.
        const canopy=home*smooth(228,276,abs(l))*smooth(.6,1.4,p.y)*crowns(p.x,p.z)
        const index=hill.vertex(canopy?p.clone().setY(p.y+canopy*7.4):p,off,d,[canopy>.02?1+canopy:home,sand,lawn?1+lawn:town])
        a.subVectors(rows[r][min(n-1,i+1)],rows[r][max(0,i-1)])
        b.subVectors(rows[r+1][i],rows[r-1][i])
        a.cross(b).normalize()
        if(a.y<0)a.negate()
        if(!(a.lengthSq()>.5))a.set(0,1,0)
        normals.push(a.x,a.y,a.z)
        // At the mouth of a bore the slope must not close the road.
        const mouth=abs(l)<9.41&&!ranges(d,tunnels)!==!ranges(d-2,tunnels)
        if(i&&r>1&&!mouth)hill.quad(index-n-1,index-n,index,index-1)
      }
    }
  }
  // The strip of hillside over the crown of a tunnel.
  for(const [from,to] of tunnels){
    const p0=max(start,from),p1=min(end,to)
    if(p1<=p0)continue
    const cols=[-8.485,-4.2,0,4.2,8.485]
    for(let d=2*ceil(p0/2);d<=p1;d+=2){
      for(const [i,l] of cols.entries()){
        const p=roadPoint(d,l);p.y=landGround(d,l)
        const home=smooth(.27,.42,grove(p.x,p.z))
        const index=hill.vertex(p,30,d,[home,0,0])
        a.set(landGround(d,l-3)-landGround(d,l+3),6,0)
        const c=cos(heading(d)),s=sin(heading(d)),g=(landGround(min(to,d+3),l)-landGround(max(from,d-3),l))/6
        normals.push(a.x/6*c-g*s,1,a.x/6*s+g*c)
        if(i&&d>p0+1.9)hill.quad(index-6,index-5,index,index-1)
      }
    }
  }
  const packet=hill.packet()
  packet.normal.set(normals)
  return packet
}

// ---- barriers ----------------------------------------------------------
const cement=[.62,.60,.56],steel=[.52,.55,.57],lead=[.40,.42,.44]
// Section of a concrete parapet seen along the road; s is the outer side.
const parapet=(x,s)=>[[x,-.06],[x,.10],[x+s*.13,.33],[x+s*.20,.90],[x+s*.42,.90],[x+s*.46,-.2]]
function railing(f,l,from,to){
  f.paint(steel,STEEL)
  f.sweep([[l-.045,1.24],[l-.045,1.33],[l+.045,1.33],[l+.045,1.24],[l-.045,1.24]],from,to,4)
  for(let d=ceil(from/2.5)*2.5;d<to;d+=2.5){
    f.place=around(d);f.box(l,.88,0,.07,.38,.09,{sides:'fblr'});f.place=world
  }
}
// The far carriageway carries its own light W-beam.
function plainRail(f,l,s,from,to){
  f.paint([.50,.53,.55],STEEL)
  f.sweep([[l+s*.04,.45,.6],[l-s*.03,.50],[l+s*.03,.60,.7],[l-s*.03,.70],[l+s*.04,.77,.8]],from,to,4)
  for(let d=ceil(from/4)*4;d<to;d+=4){f.place=around(d);f.box(l+s*.11,-.4,0,.10,1.16,.09,{sides:'fblrt',ground:.6});f.place=world}
}

// ---- bridges -----------------------------------------------------------
function deck(f,from,to,span){
  const twin=!!twinAt((from+to)/2),main=land.truss&&from>=land.truss[0]-1&&to<=land.truss[1]+1
  const L=-8.6,R=twin?TWIN+8.6:8.6
  f.paint(cement,CONCRETE)
  const depth=main?1.55:.82
  const fascia=[[L-.46,-.2],[L-.82,-.24],[L-.82,-.55,.9],[L+1.0,-depth,.55]]
  f.sweep([...parapet(L,-1),...fascia],from,to,4)
  if(twin){
    f.sweep([[8.6,-.06],[8.6,.10],[8.73,.33],[8.80,.86],[8.98,.86],[9.02,.27],[12.98,.27],[13.02,.86],[13.20,.86],[13.27,.33],[13.40,.10],[13.40,-.06]],from,to,4)
    f.sweep([...parapet(R,1),[R+.82,-.24],[R+.82,-.55,.9],[R-1.0,-depth,.55]],from,to,4)
    railing(f,R+.31,from,to)
  }else f.sweep([...parapet(R,1),[R+.82,-.24],[R+.82,-.55,.9],[R-1.0,-depth,.55]],from,to,4)
  railing(f,L-.31,from,to)
  if(!twin)railing(f,R+.31,from,to)
  f.paint([.50,.49,.46],CONCRETE).sweep([[L+1.0,-depth,.42],[R-1.0,-depth,.42]],from,to,8)
  if(!main){
    // Girders.
    const width=R-L,n=Math.round(width/2.9)
    for(let i=0;i<n;i++){
      const x=L+1.4+(width-2.8)*i/(n-1)
      f.sweep([[x-.22,-.8,.45],[x-.22,-1.75,.7],[x-.38,-1.95,.7],[x+.38,-1.95,.6],[x+.22,-1.75,.7],[x+.22,-.8,.45]],from,to,8)
    }
  }
  // Drains on the outer face and joints across the deck.
  for(let d=ceil(from/20)*20;d<to;d+=20){
    f.place=around(d)
    f.paint([.20,.21,.21],MATT);f.box(L-.95,-1.5,0,.13,1.1,.13);f.box(R+.95,-1.5,0,.13,1.1,.13)
    f.place=world
  }
}
function wall(f,d,s,twin){
  // The face of an abutment, with short wings holding back the bank.
  const L=-9.42,R=twin?TWIN+9.42:9.42
  f.place=around(d);f.paint([.58,.56,.51],CONCRETE)
  const z=s*.02
  f.quad([L,-7.5,z],[R,-7.5,z],[R,-.4,z],[L,-.4,z],{ao:[.5,.5,.8,.8]})
  for(const x of [L,R]){
    f.quad([x,-7.5,z],[x,-7.5,z+s*11],[x,-.15,z+s*11],[x,-.15,z],{ao:[.7,.8,1,1]})
    f.box(x,-.4,z+s*5.5,.5,.52,11)
  }
  f.place=world
}
function pier(f,d,twin,ramp){
  const decks=twin?[0,TWIN]:[0],local=around(d)
  for(const c of decks){
    const base=roadPoint(d,c),y=natural(base.x,base.z)
    const foot=max(y,-3.2)-base.y-.5,top=-1.96
    if(top-foot<1.2)continue
    f.place=local;f.paint([.60,.58,.54],CONCRETE)
    // Hammerhead beam with haunched ends.
    const w=8.7,h=1.5
    for(const s of [-1,1]){
      f.quad([-w+c,top-.6,s*.95],[w+c,top-.6,s*.95],[w+c,top,s*.95],[-w+c,top,s*.95],{ao:[.8,.8,.5,.5]})
      f.quad([-w*.62+c,top-h,s*.95],[w*.62+c,top-h,s*.95],[w+c,top-.6,s*.95],[-w+c,top-.6,s*.95],{ao:[.8,.8,.8,.8]})
      f.quad([s*w+c,top-.6,-.95],[s*w+c,top-.6,.95],[s*w+c,top,.95],[s*w+c,top,-.95])
      f.quad([s*w*.62+c,top-h,-.95],[s*w*.62+c,top-h,.95],[s*w+c,top-.6,.95],[s*w+c,top-.6,-.95],{ao:[.5,.5,.6,.6]})
    }
    f.quad([-w*.62+c,top-h,-.95],[w*.62+c,top-h,-.95],[w*.62+c,top-h,.95],[-w*.62+c,top-h,.95],{ao:[.4,.4,.4,.4]})
    for(const x of [-3.9,3.9]){
      f.tube([[c+x,foot,0,.92,.6],[c+x,foot+2,0,.92,.95],[c+x,top-h+.05,0,.92,.7]],12)
      f.paint([.80,.66,.14],STRIPE);if(y>.5)f.tube([[c+x,max(foot,y-base.y),0,.94],[c+x,max(foot,y-base.y)+1.5,0,.94]],12);f.paint([.60,.58,.54],CONCRETE)
    }
    if(y<.4)f.box(c,-base.y-.9,0,13,2.1,4.4,{ground:.6})
    f.place=world
  }
}
// ---- the long bridge ---------------------------------------------------
const PANEL=18.75,BAY=150,grille=[.55,.58,.60]
function truss(f,start,end){
  const [a,b]=land.truss,first=ceil((start-a)/PANEL-1e-6),count=Math.round((b-a)/PANEL)
  const X=[-3.4,TWIN+3.4],top=-2.1,low=-12.8,skin=[.46,.50,.53]
  const p=(d,l,h)=>world(l,h,-d)
  f.place=null
  for(let k=max(0,first);a+k*PANEL<min(end,b)-1e-6;k++){
    const d=a+k*PANEL,e=d+PANEL
    f.paint(skin,STEEL)
    for(const x of X){
      f.bar(p(d,x,top),p(e,x,top),1.05,1.15);f.bar(p(d,x,low),p(e,x,low),1.05,1.25)
      const up=k%2===0
      f.bar(p(d,x,up?low:top),p(e,x,up?top:low),.92,.80)
      // Gusset at the working points.
      f.place=around(d);f.box(x,(up?low:top)-1.2,0,1.12,2.4,2.8,{sides:'lr'});f.place=null
    }
    for(const h of [top,low])f.bar(p(d,X[0],h),p(d,X[1],h),.62,h===low?1.1:.8)
    f.bar(p(d,X[0],low),p(e,X[1],low),.36);f.bar(p(d,X[1],low),p(e,X[0],low),.36)
    // The railway on the lower deck.
    f.paint([.42,.43,.43],CONCRETE)
    f.place=world
    f.sweep([[4.2,low+.95,.7],[4.2,low+1.25],[17.8,low+1.25,.8],[17.8,low+.95,.7],[4.2,low+.95,.5]],d,e,PANEL/2)
    f.paint([.33,.25,.20],STEEL)
    for(const x of [9.6,11.3])f.sweep([[x-.07,low+1.26],[x-.07,low+1.42],[x+.07,low+1.42],[x+.07,low+1.26]],d,e,PANEL/2)
    f.place=null
  }
  f.place=world
  for(let k=0;a+k*BAY<=b+1;k++){
    const d=a+k*BAY
    if(d<start||d>=end)continue
    f.place=around(d)
    const water=-roadPoint(d,11).y
    f.paint([.63,.62,.58],CONCRETE)
    // Cap, bearings, a wide tapering stem and a six-sided pile cap.
    for(const x of X){f.box(x,low-1.6,0,2.2,.9,2.2);f.paint([.2,.2,.21],MATT).box(x,low-.72,0,1.5,.2,1.5);f.paint([.63,.62,.58],CONCRETE)}
    f.box(11,low-3.4,0,34,1.9,5.2,{sides:'fblrtd'})
    const y0=low-3.4,stem=(h,w,t)=>[[11-w,h,-t*.55],[11-w*.86,h,-t],[11+w*.86,h,-t],[11+w,h,-t*.55],[11+w,h,t*.55],[11+w*.86,h,t],[11-w*.86,h,t],[11-w,h,t*.55]]
    const A=stem(water+3,9.4,1.9),B=stem(water+3+(y0-water-3)*.62,9.4,1.9),C=stem(y0,14.6,2.2)
    for(const [P,Q,s,t] of [[A,B,.75,1],[B,C,1,.7]])for(let i=0;i<8;i++)f.quad(P[i],P[(i+1)%8],Q[(i+1)%8],Q[i],{ao:[s,s,t,t]})
    f.paint([.56,.55,.51],CONCRETE)
    const cap=r=>[0,1,2,3,4,5].map(i=>[11+cos(i*PI/3)*r*1.55,sin(i*PI/3)*r])
    const c=cap(8)
    for(let i=0;i<6;i++){
      const [x,z]=c[i],[X2,Z2]=c[(i+1)%6]
      f.quad([x,water-1,z],[X2,water-1,Z2],[X2,water+3.1,Z2],[x,water+3.1,z],{ao:[.5,.5,1,1]})
      f.tri([11,water+3.1,0],[x,water+3.1,z],[X2,water+3.1,Z2])
    }
    f.paint([.82,.66,.12],STRIPE);for(let i=0;i<6;i++){const [x,z]=c[i],[X2,Z2]=c[(i+1)%6];f.quad([x*1.001-.011,water+2,z*1.002],[X2*1.001-.011,water+2,Z2*1.002],[X2*1.001-.011,water+2.8,Z2*1.002],[x*1.001-.011,water+2.8,z*1.002])}
    f.place=world
  }
}

// ---- toll --------------------------------------------------------------
function plaza(f,d){
  const p=around(d)
  f.place=p
  const x0=-13.4,x1=TWIN+13.4,mid=(x0+x1)/2,w=x1-x0
  f.paint([.70,.71,.70],STEEL)
  for(const x of [-11.6,11,TWIN+11.6])for(const z of [-5.4,5.4]){
    f.turn(x,-.6,z,[[.55,0,.6],[.55,1.2],[.36,1.3],[.30,7.2]],12)
    f.bar([x,5.4,z],[x-2.6,7.35,z],.2);f.bar([x,5.4,z],[x+2.6,7.35,z],.2)
  }
  // A shallow double-curved roof on two trusses, bright soffit below.
  const n=14,h=u=>7.7+1.5*(1-(2*u-1)**2)
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,X=x0+w*a,Y=x0+w*b
    f.paint([.83,.84,.82],STEEL).quad([X,h(a),8],[Y,h(b),8],[Y,h(b)+.5,0],[X,h(a)+.5,0])
    f.quad([Y,h(b),-8],[X,h(a),-8],[X,h(a)+.5,0],[Y,h(b)+.5,0])
    f.paint([.72,.74,.73],TIN).quad([X,h(a)-.25,-8],[Y,h(b)-.25,-8],[Y,h(b)-.25,8],[X,h(a)-.25,8],{ao:[.8,.8,.8,.8]})
    f.paint([.11,.42,.36],MATT)
    for(const s of [-1,1])f.quad([X,h(a)-.5,s*8.02],[Y,h(b)-.5,s*8.02],[Y,h(b)+.28,s*8.02],[X,h(a)+.28,s*8.02])
    f.paint([1,.96,.86],LAMP).quad([X+.5,h(a)-.28,-3.4],[Y-.5,h(b)-.28,-3.4],[Y-.5,h(b)-.28,-3.1],[X+.5,h(a)-.28,-3.1])
    f.quad([X+.5,h(a)-.28,3.1],[Y-.5,h(b)-.28,3.1],[Y-.5,h(b)-.28,3.4],[X+.5,h(a)-.28,3.4])
  }
  f.paint([.55,.58,.60],STEEL)
  for(const z of [-5.4,5.4]){
    f.bar([x0+1,7.35,z],[x1-1,7.35,z],.24)
    for(let i=0;i<24;i++){const a=x0+1+(w-2)*i/24,b=x0+1+(w-2)*(i+1)/24;f.bar([a,7.35,z],[(a+b)/2,h(((a+b)/2-x0)/w)-.3,z],.09);f.bar([(a+b)/2,h(((a+b)/2-x0)/w)-.3,z],[b,7.35,z],.09)}
  }
  const board=(name,cx,y,bw,bh,z,back)=>{
    const [u0,v0,u1,v1]=cell(name),s=back?-1:1
    f.paint([1,1,1],SIGN).quad([cx-s*bw/2,y,z],[cx+s*bw/2,y,z],[cx+s*bw/2,y+bh,z],[cx-s*bw/2,y+bh,z],{uv:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]})
    f.paint([.25,.27,.28],MATT).quad([cx+s*(bw/2+.08),y-.08,z-s*.06],[cx-s*(bw/2+.08),y-.08,z-s*.06],[cx-s*(bw/2+.08),y+bh+.08,z-s*.06],[cx+s*(bw/2+.08),y+bh+.08,z-s*.06])
  }
  board('tollBoard',0,9.2,13.6,3.4,8.15,false)
  board('tollBoard',TWIN,9.2,13.6,3.4,-8.15,true)
  const lanes=['cash','cash','etc','cash','cash']
  for(let i=0;i<5;i++){
    board(lanes[i],-6.4+i*3.2,6.05,2.5,.98,5.65,false)
    board(lanes[i],TWIN-6.4+i*3.2,6.05,2.5,.98,-5.65,true)
    f.paint(i===5?[1,.1,.05]:[.12,1,.38],LAMP).box(-6.4+i*3.2,5.6,5.6,.34,.34,.08)
  }
  f.place=world
}

// ---- other roads of the interchange -------------------------------------
function sideDeck(f,road,r){
  // Local: x across, z = -s. Height comes from its own profile.
  const y=s=>profileAt(r.profile,s)
  const at=(x,h,z)=>[r.x+r.fx*-z+r.rx*x,y(-z)+h,r.z+r.fz*-z+r.rz*x]
  f.place=at
  const lanes=r.twin?[[0,8.835],[TWIN,8.835]]:[[0,8.835]]
  // Where our own slip road peels away its right edge trims the first lane.
  const trim=[]
  if(r.twin)for(let d=r.d;d<r.d+320;d+=5){
    const p=roadPoint(d,9.7),dx=p.x-r.x,dz=p.z-r.z
    trim.push([dx*r.fx+dz*r.fz,dx*r.rx+dz*r.rz])
  }
  const left=s=>{
    if(!r.twin)return -8.835
    for(let i=1;i<trim.length;i++)if(trim[i][0]>=s){
      const [a,p]=trim[i-1],[b,q]=trim[i];return clamp(mix(p,q,(s-a)/(b-a)),-8.835,8.6)
    }
    return -8.835
  }
  const n=roadCuts.length,step=10
  for(const [k,[c]] of lanes.entries()){
    let last=-1
    for(let s=r.from;s<=r.to;s+=step){
      const lo=k?-8.835:left(s),slope=(y(s+2)-y(s-2))/4
      let first=-1
      for(let i=0;i<n;i++){
        const l=max(lo,roadCuts[i])
        const [px,py,pz]=at(c+l,-.00117*l*l+.0,-s)
        const q=road.vertex({x:px,y:py,z:pz},l,s+3,black.map(()=>0))
        if(first<0)first=q
        const N=new V(r.fx*-slope+r.rx*.00234*l,1,r.fz*-slope+r.rz*.00234*l).normalize()
        road.normals.push(N.x,N.y,N.z)
        if(i&&last>=0&&(max(lo,roadCuts[i-1])<l||lo<roadCuts[i]))road.quad(last+i-1,last+i,first+i,first+i-1)
      }
      last=first
    }
  }
  const b=r.bridge
  for(let s=r.from;s<r.to;s+=40){
    const e=min(r.to,s+40),up=b&&s<b[1]
    f.paint(cement,CONCRETE)
    if(up){
      const R=r.right-.82
      if(left(s+20)<=-8.8)f.sweep([...parapet(-8.6,-1),[-9.06,-.2],[-9.42,-.24],[-9.42,-.55],[-7.6,-.82,.6]],s,e,20)
      f.sweep([...parapet(R,1),[R+.46,-.2],[R+.82,-.24],[R+.82,-.55],[R-1,-.82,.6]],s,e,20)
      if(r.twin)f.sweep([[8.6,-.06],[8.73,.33],[8.8,.86],[8.98,.86],[9.02,.27],[12.98,.27],[13.02,.86],[13.2,.86],[13.27,.33],[13.4,-.06]],s,e,20)
      f.paint([.50,.49,.46],CONCRETE).sweep([[max(-7.6,left(s)),-.82,.45],[R-1,-.82,.45]],s,e,20)
      for(let i=0;i<13;i++){const x=-7+i*3;if(x<left(s)+.6||x>R-1)continue;f.sweep([[x-.24,-.8,.45],[x-.24,-1.9,.7],[x+.24,-1.9,.6],[x+.24,-.8,.45]],s,e,40)}
      if(s>10)for(const c of r.twin?[0,TWIN]:[0]){
        if(c===0&&left(s)>-8)continue
        const [px,,pz]=at(c,0,-s),foot=max(-3,natural(px,pz))-y(s)-.5
        // Leave the way below open where our own road passes through.
        let open=false
        for(let d=land.knot[0]+900;d<land.knot[1];d+=6){const q=roadPoint(d);if(q.y<y(s)-3&&hypot(q.x-px,q.z-pz)<15){open=true;break}}
        if(open||foot>-3)continue
        f.paint([.60,.58,.54],CONCRETE).box(c,-3.5,-s,17,1.55,1.9,{sides:'fblrd'})
        for(const x of [-3.9,3.9])f.tube([[c+x,foot,-s,.92,.6],[c+x,-3.4,-s,.92]],12)
      }
    }else{
      f.paint([.5,.53,.55],STEEL)
      const q=(l,o)=>f.sweep([[l+o*.04,.45,.6],[l-o*.03,.5],[l+o*.03,.6,.7],[l-o*.03,.7],[l+o*.04,.77]],s,e,20)
      q(-8.93,-1);q(r.right-.5,1)
      if(r.twin){q(8.93,1);q(13.07,-1)}
    }
  }
  f.place=world
}

export function landRoad(start){
  const end=start+CHUNK,data=[]
  const f=new Form(world),b=new Batch()
  b.contour=[]
  for(let d=start;d<end;d+=2)for(const side of [-1,1]){
    const kind=railKind(d,side)
    if(!kind)continue
    const first=b.pos.length/3
    guardrail(b,d,side)
    b.rails??=[];b.endNodes??=[]
    b.rails.push(d,side,first,b.pos.length/3);b.endNodes.push(b.pos.length/3)
  }
  const twin=twinAt(start+1)
  for(const span of bridges){
    const from=max(start,span[0]),to=min(end,span[1])
    if(to>from){
      // The second deck ends where the slip road leaves.
      const cut=land.twin?.map(v=>v[1]).find(v=>v>from&&v<to)
      if(cut){deck(f,from,cut,span);deck(f,cut,to,span)}else deck(f,from,to,span)
    }
    for(const [d,s] of [[span[0],1],[span[1],-1]])if(d>=start&&d<end)wall(f,d,s,!!twinAt(d-s*2))
    for(let d=span[0]+20;d<span[1]-10;d+=40){
      if(d<start||d>=end||land.truss&&d>land.truss[0]-16&&d<land.truss[1]+16)continue
      pier(f,d,!!twinAt(d))
    }
  }
  if(twin&&!ranges(start+40,bridges,40)){
    plainRail(f,13.07,-1,start,end);plainRail(f,TWIN+RAIL,1,start,end)
  }else if(twin)for(let d=start;d<end;d+=8)if(!ranges(d,bridges)&&!ranges(d+7,bridges)){
    plainRail(f,13.07,-1,d,d+8);plainRail(f,TWIN+RAIL,1,d,d+8)
  }
  if(land.truss&&end>land.truss[0]&&start<=land.truss[1])truss(f,start,end)
  if(land.toll>=start&&land.toll<end)plaza(f,land.toll)
  for(const v of tunnels)if(end>v[0]-40&&start<v[1]+40)bore(f,v,start,end)
  for(const v of land.trench??[])trench(f,v,start,end)
  for(const v of land.through??[])through(f,v,start,end)
  if(land.rail)railDeck(f,start,end)
  const packets={road:asphalt(start,end),hill:ground(start,end),hard:finishWorks(b)}
  for(const [name,packet] of Object.entries(packets))if(packet)data.push({name,packet})
  const works=f.packet()
  if(works)data.push({name:'works',packet:works})
  data.push({name:'props',packet:placements(start/CHUNK)})
  return data
}
// Everything of the interchange that is not on our own line, once.
export function otherRoads(){
  const f=new Form(world),road=new Batch()
  road.normals=[]
  for(const r of sideRoads())sideDeck(f,road,r)
  const asphalt=road.packet()
  asphalt?.normal.set(road.normals)
  return {asphalt,works:f.packet()}
}
