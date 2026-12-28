// What grows and stands beside the road in the plains. Two lists for every
// 80 m: living things for the existing forest renderer, in its own record
// layout, and models from kit.js for the scenery renderer.
import {Matrix4,Quaternion,Euler,Vector3 as V} from 'three'
import {land} from './pick.js'
import {CHUNK,LENGTH,TAU,random,noise,smooth,clamp,mix,roadPoint,heading,grade,bank,ranges,bridges,tunnels} from '../route.js'
import {landGround,crop,grove,island,natural,riverBank,twinAt,leftEdge,rightEdge,sideRoads,TWIN} from './course.js'
import {kindOf} from './stock.js'
import {flora} from './flora.js'
import {country,markets,seasonAt,streetAt,streets} from './country.js'

export const STRIDE=20,ROW=12
const {abs,sin,cos,max,min,floor,ceil,PI,hypot,round,atan2,pow}=Math
const crown=[[17.37,19.37],[18.54,19.09],[16.42,22.58],[11.125,22.224],[3.957,16.827]]

// Where the road winds round on itself a plant beside one stretch could
// stand on the next. Coarse samples of the whole knot settle it.
let samples=null
function knot(){
  if(samples)return samples
  samples=[]
  if(land.knot)for(let d=land.knot[0];d<=land.knot[1];d+=12){
    const p=roadPoint(d);samples.push([p.x,p.z,rightEdge(d),d])
  }
  return samples
}
// Large buildings keep trees and houses off their own ground.
const SPREAD={pinkPalace:35,assembly:74,terminal:66,jet:30,memorial:27,sixtyDomes:33,tanks:27,lighthouse:13,shed:27,gateTiger:7,watchTower:4,rangerHut:7,factory:36,castle:25,pagoda:13}
let plots=null
const sites=()=>plots??=(land.things??[]).filter(t=>SPREAD[t[0]]).map(([name,d,l,,size=1])=>{const p=roadPoint(d,l);return [p.x,p.z,SPREAD[name]*size]})
export function clearOf(x,z,radius,d=-1e6){
  if(island(x,z,4))return false
  for(const [X,Z,R] of sites())if(hypot(x-X,z-Z)<R+radius*.6)return false
  if(land.knot&&d>land.knot[0]-600)for(const [X,Z,w,at] of knot()){
    const r=hypot(x-X,z-Z)
    if(r<min(w,12)+radius+3&&(abs(at-d)>30||r<leftEdge+radius))return false
  }
  for(const r of sideRoads()){
    const dx=x-r.x,dz=z-r.z,s=dx*r.fx+dz*r.fz,t=dx*r.rx+dz*r.rz
    if(s>r.from-20&&s<r.to&&t>-r.left-radius-2&&t<r.right+radius+2)return false
  }
  return true
}
export const townAt=d=>{
  let best=0
  for(const [a,b,w] of land.city??[])best=max(best,w*smooth(a-60,a+90,d)*(1-smooth(b-90,b+60,d)))
  return best
}
// Hard standing without houses: docks, aprons.
export const yardAt=(d,l=0)=>{for(const [a,b,w,side=0] of land.yard??[])if(d>a&&d<b&&l*side>=0)return w*smooth(a,a+60,d)*(1-smooth(b-60,b,d));return 0}
// Sides kept open so the sea can be seen from the road.
const openAt=(d,l)=>{for(const [a,b,s,reach=1e3] of land.clear??[])if(d>a&&d<b&&l*s>0&&l*s<reach)return true;return false}
export const nearEdge=(d,s)=>s<0?leftEdge:rightEdge(d)
// The station and offset of a point in the world, near a first guess.
const probe=new V()
export function locate(x,z,d){
  for(let i=0;i<5;i++){
    roadPoint(d,0,0,probe)
    const a=heading(d),e=(x-probe.x)*sin(a)-(z-probe.z)*cos(a)
    d+=clamp(e,-60,60)
    if(abs(e)<.05)break
  }
  roadPoint(d,0,0,probe)
  const a=heading(d)
  return [d,(x-probe.x)*cos(a)+(z-probe.z)*sin(a)]
}

// On a circuit every lap has the same trees and houses as the first.
const home=index=>{const n=land.loop/CHUNK;return ((index%n)+n)%n}
export function landScatter(index){
  if(!land.loop)return scatterAt(index)
  const first=home(index),list=scatterAt(first),shift=(index-first)*CHUNK
  if(shift)for(let i=0;i<list.length;i+=STRIDE)if(list[i+19]===17)list[i+15]+=shift
  return list
}
export function placements(index,tall=false){return placementsAt(land.loop?home(index):index,tall)}
function scatterAt(index){
  const start=index*CHUNK,end=start+CHUNK
  const rng=random(index*359+7878),u=(a,b)=>a+(b-a)*rng()
  const F=flora[land.terrain],records=new Float32Array((F.jungle?5200:3600)*STRIDE)
  let n=0
  const mat=new Matrix4(),q=new Quaternion(),e=new Euler(),dims=new V()
  function put(id,p,x,y,z,rot,bri=1,tint=1,tilt=0,roll=0,attr=0){
    if(n>=records.length)return
    q.setFromEuler(e.set(tilt,rot,roll,'YXZ'))
    mat.compose(p,q,dims.set(x,y,z)).toArray(records,n)
    records[n+3]=attr
    records[n+16]=bri*tint
    records[n+17]=bri*(1.025-tint*.025)
    records[n+18]=bri*(1.18-.18*tint)
    records[n+19]=id
    n+=STRIDE
  }
  const at=(d,l,h=0)=>{const p=roadPoint(d,l);p.y=landGround(d,l)+h;return p}
  // Leaves are dyed: 1 cherry blossom, 2 maple red, 3 ginkgo gold.
  function leaf(d,v,w){
    const t=F.seasons[seasonAt(d)]
    for(const [k,id,dye] of t)if(v<k)return [id,dye?dye===4?(w<.5?2:3):dye:0]
    return [0,0]
  }
  function tree(d,l,id,h,a,far=false,hue=u(...F.hue),slim=1,girthy=false){
    let dye=0
    if(F.seasons){[id,dye]=leaf(d,rng(),rng());if(id>2){h*=1.24}else if(dye===1){h*=.62;slim*=1.5}else if(dye)h*=.8}
    else if(F.bloom&&id<3){const v=rng();for(const [k,c] of F.bloom)if(v<k){dye=c;h=min(h,c===5?9:12);slim*=1.16;break}}
    if(yardAt(d,l)>.3||openAt(d,l)&&!girthy)return
    const p=at(d,l,far?-.5:-.42)
    if(p.y<.7||!clearOf(p.x,p.z,4,d))return
    const scale=h/[17.37,17.39,20.26,20.5,14.92][id],girth=scale*slim*u(.92,1.24)
    const b=u(.78,1.06),phase=u(-3.7,3.7)
    if(!far)put(id,p,girth,scale,girth,a,b,hue,0,0,phase)
    const [w,H]=crown[id],view=roadPoint(d-60,1.3)
    const viewYaw=atan2(view.x-p.x,view.z-p.z)
    const tile=(round((viewYaw-a)*4/TAU)+32)%4+4*id
    put(17,p,girth*w,scale*H,scale,0,b*.94,hue,0,0,phase)
    if(n<STRIDE)return
    records[n-STRIDE+7]=tile
    records[n-STRIDE+11]=far?1:0
    records[n-STRIDE+15]=d
    if(dye)for(let k=far?1:2;k>0;k--){records[n-k*STRIDE+16]=8*dye+b;records[n-k*STRIDE+17]=b*hue;records[n-k*STRIDE+18]=b}
  }
  // Trunks close to the kerb, crowns over the lanes, ferns below.
  function jungle(s,J){
    for(let d=start+u(0,4);d<end;d+=u(...J.gap)){
      if(ranges(d,bridges,9)||ranges(d,tunnels,16))continue
      const l=s*(nearEdge(d,s)+u(...J.near)),q=roadPoint(d,l)
      if(grove(q.x,q.z)<J.from+rng()*.14)continue
      tree(d,l,J.pick(rng()),u(...J.tall),u(0,TAU))
    }
    for(let j=0;j<J.floor;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+1.6+pow(rng(),1.3)*44),q=roadPoint(d,l)
      if(ranges(d,bridges,5)||ranges(d,tunnels,8)||grove(q.x,q.z)<J.from-.08)continue
      const id=rng()<.46?11:rng()<.7?14:15,h=id===14?u(1,2.7):u(.55,1.15),p=at(d,l,-h*.1)
      if(p.y>.4)put(id,p,h*u(1.1,1.6),h,h*u(1.1,1.6),u(0,TAU),u(.70,1.0),u(.80,.98),u(-.2,.2),u(-.2,.2))
    }
  }
  const town=townAt(start+40)
  if(F.shade){
    const {pitch,tall,species,girth,reach}=F.shade,mid=roadPoint(start+40),n=ceil((reach+60)/pitch)
    const X=round(mid.x/pitch),Z=round(mid.z/pitch)
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
      const r=random((X+i)*7349+(Z+j)*911+17),x=(X+i+(r()-.5)*.55)*pitch,z=(Z+j+(r()-.5)*.55)*pitch,keep=r(),h=r()
      if(keep<.42||crop(x,z)<.5||grove(x,z)>.3)continue
      const [d,l]=locate(x,z,start+40)
      if(d<start||d>=end||abs(l)>reach||abs(l)<rightEdge(d)+5||ranges(d,tunnels,14))continue
      if(natural(x,z)<9.6||townAt(d)>.1)continue
      tree(d,l,species,mix(...tall,h),h*TAU*7,abs(l)>62,u(...F.hue),girth)
    }
  }
  for(const s of [-1,1]){
    // A broken row along the foot of the bank, then groves on the mounds.
    const R=F.row,W=F.wood
    if(R)for(let d=start+u(0,6);d<end;d+=u(...R.gap)){
      const edge=nearEdge(d,s)
      if(ranges(d,bridges,14)||ranges(d,tunnels,14)||s>0&&land.rail&&d>land.rail.from-20&&d<land.rail.to+20)continue
      if(noise(d*.0061,s*17.3)<R.gaps||rng()<R.skip)continue
      if(R.away){const q=roadPoint(d,s*(edge+11));if(R.away(grove(q.x,q.z),crop(q.x,q.z)))continue}
      tree(d,s*(edge+u(...R.near)),R.pick(rng()),u(...R.tall),u(0,TAU))
      if(rng()<R.second)tree(d+u(-3,3),s*(edge+u(17,24)),rng()<.5?0:2,u(8,15),u(0,TAU))
    }
    for(let j=0;j<W.n;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+16+pow(rng(),1.25)*W.reach)
      if(ranges(d,tunnels,10)&&abs(l)<26)continue
      const p=roadPoint(d,l),home=grove(p.x,p.z)
      if(home<.27+rng()*.16&&rng()>(W.loose??.018)+town*.05)continue
      // The groves keep back from the road so the fields can be seen.
      if(!town&&home<W.open&&abs(l)<nearEdge(d,s)+W.back&&rng()<.82)continue
      if(town>.3&&rng()<.55)continue
      if(home<.3&&crop(p.x,p.z)>.4)continue
      const near=abs(l)<70&&rng()<.5
      tree(d,l,W.pick(rng(),rng(),home),u(...W.tall),u(0,TAU),!near)
    }
    if(F.jungle)jungle(s,F.jungle)
    if(F.belt)for(const [a,b,side,thin] of land.belts??[])if(side===s&&end>a&&start<b)for(let k=0;k<F.belt.rows;k++)for(let d=max(a,start)+u(0,3);d<min(b,end);d+=u(...F.belt.gap))if(!ranges(d,bridges,6)&&rng()<.9&&!(thin&&noise(d*.0127,3.3)<thin))tree(d+u(-.8,.8),s*(nearEdge(d,s)+F.belt.near+k*F.belt.pitch+u(-.7,.7)),F.belt.species,u(...F.belt.tall),u(0,TAU),false,u(.92,1.0),F.belt.girth,true)
    // Weeds, sedge and flowers down the bank.
    for(let j=0;j<F.brush;j++){
      const d=u(start,end)
      if(ranges(d,bridges,4)||ranges(d,tunnels,4))continue
      const edge=nearEdge(d,s),a=.25+pow(rng(),1.5)*11
      const l=s*(edge+a),pick=rng()
      const id=a>4&&pick<.28?14:pick<.58?12:pick<.78?13:pick<.9?11:15
      const h=id===14?u(.7,1.7):id===12?u(.24,.7):id===13?u(.4,.8):u(.32,.8)
      const p=at(d,l,-h*.12)
      if(p.y<.4)continue
      const w=h*u(1.02,1.5)
      put(id,p,w,h,w,u(0,TAU),u(.76,1.12),u(.80,1.02),u(-.2,.2),u(-.2,.2))
    }
    for(let i=0;i<F.grass;i++){
      const d=start+CHUNK*(i+rng())/F.grass
      if(ranges(d,bridges,2)||ranges(d,tunnels,4))continue
      const edge=nearEdge(d,s),a=.12+rng()**2*2.6
      const bunch=noise(d*.297,s*28.76+a)
      if(rng()>.84+bunch*.22)continue
      const w=.46+rng()*.56,h=(.16+rng()*.3)*(.91+.16*bunch)
      put(23,at(d,s*(edge+a),-.02-h*.07),w,h,w,rng()*TAU,.72+.42*rng(),.80+.24*rng(),0,0,noise(d*.18,s)>.05?rng():0)
    }
  }
  if(land.chattar&&land.chattar.d>=start&&land.chattar.d<end){
    // Beds in rings on the lawn of the roundabout, blossom inside green.
    const c=roadPoint(land.chattar.d,land.chattar.l)
    for(const [R,step,id,size,tone] of [[41,1.05,14,.8,1.16],[42.3,1.0,14,.62,.84],[58,1.15,14,.95,.84],[59.6,1.1,14,.75,1.2],[78,1.3,14,.7,.86]]){
      const m=round(TAU*R/step)
      for(let i=0;i<m;i++){
        const a=i*TAU/m
        if((a/TAU*8)%1<.09)continue
        const p=new V(c.x+cos(a)*R,0,c.z+sin(a)*R)
        p.y=roadPoint(land.chattar.d).y+.16+.5*smooth(80,20,R)-.08
        put(id,p,size*1.3,size*u(.9,1.1),size*1.3,u(0,TAU),u(.9,1.1),tone)
      }
    }
  }
  // The planted median: clipped shrubs, blossom and grass between kerbs.
  for(let d=start+.8;d<end;d+=1.35){
    if(!twinAt(d)||ranges(d,bridges,1)||land.toll&&abs(d-land.toll)<34)continue
    const block=noise(d*.021,77)
    for(const l of [9.75+u(-.1,.2),12.15+u(-.2,.1)]){
      const h=u(.82,1.24)
      put(14,at(d+u(-.3,.3),l,-.1),h*1.25,h,h*1.25,u(0,TAU),u(.84,1.12),block>.1?u(1.05,1.22):u(.82,.96))
    }
    if(rng()<.6)put(13,at(d,u(10.2,11.8),-.05),.8,.72,.8,u(0,TAU),1.05,1)
    if(rng()<.8)put(23,at(d,u(9.4,12.6),-.03),.7,.3,.7,u(0,TAU),.95,.88,0,0,rng())
    if(round(d/1.35)%7===0)put(1,at(d,11,-.3),.19,.25,.19,u(0,TAU),.95,.9,0,0,0)
  }
  return records.slice(0,n)
}

// kind, x, y, z, yaw, scale x, scale y, scale z, r, g, b, station
function placementsAt(index,tall=false){
  const start=index*CHUNK,end=start+CHUNK
  const rng=random(index*811+4177),u=(a,b)=>a+(b-a)*rng()
  const rows=[],taken=[]
  function put(name,x,y,z,yaw,size=1,tall=size,colour=[1,1,1],d=start){
    if(!(name in kindOf))return
    rows.push(kindOf[name],x,y,z,yaw,size,tall,size,colour[0],colour[1],colour[2],d)
  }
  const on=(name,d,l,h=0,yaw=0,o={})=>{
    const p=roadPoint(d,l)
    put(name,p.x,o.ground?landGround(d,l)+h:p.y+h,p.z,heading(d)+yaw,o.size??1,o.tall??o.size??1,o.colour,d)
  }
  // Keep a footprint free of the road, its neighbours and the water.
  function free(d,l,r,dry=true){
    const p=roadPoint(d,l)
    if(!clearOf(p.x,p.z,r,d))return null
    for(const [x,z,R] of taken)if(hypot(x-p.x,z-p.z)<r+R)return null
    if(dry){
      if(riverBank(p.x,p.z).edge<r+7)return null
      p.y=landGround(d,l)
      if(p.y<.9||min(natural(p.x+r*.7,p.z),natural(p.x-r*.7,p.z),natural(p.x,p.z+r*.7),natural(p.x,p.z-r*.7))<.8)return null
    }
    return p
  }
  const claim=(p,r)=>taken.push([p.x,p.z,r])

  for(let d=start+20;d<end;d+=40){
    if(land.toll&&abs(d-land.toll)<44)continue
    if(ranges(d,tunnels,24)||land.through&&ranges(d,land.through,2))continue
    if(land.lamps&&!ranges(d,land.lamps)&&townAt(d)<.05&&!ranges(d,land.bazaars??[],30))continue
    if(twinAt(d))on('lampTwin',d,11,ranges(d,bridges)?.26:0)
    else on('lampLeft',d,ranges(d,bridges)?-9.24:-9.95,ranges(d,bridges)?.7:-.1)
  }
  for(let d=start;d<end;d+=200)if(d>0&&!(d%1000)&&!ranges(d,bridges,6))on('km',d,-10.1,0,0,{ground:true})
  for(const [d,name] of land.gantries??[])if(d>=start&&d<end)on(name,d,.05,0)
  // The line where the race begins, and the one where it ends.
  if(start<=30&&end>30)on('archStart',30,.0,0)
  if(!land.loop&&start<=LENGTH&&end>LENGTH)on('archEnd',LENGTH,.0,0)
  // No race goes down the side roads: barriers stand across their mouths.
  for(const r of land.roads??[])if(!r.twin&&r.d>=start&&r.d<end)for(let i=0;i<7;i++){
    const t=(i-3)*2.7,s=16,x=r.x??0
    const o=sideRoads().find(q=>q.d===r.d)
    put('barrier',o.x+o.fx*s+o.rx*t,3,o.z+o.fz*s+o.rz*t,o.a,1,1,undefined,r.d)
  }
  for(const [d,s,name] of land.boards??[])if(d>=start&&d<end)on(name,d,s*(nearEdge(d,s)+11),0,-s*.28,{ground:true})
  for(const [d,l] of land.kilns??[])if(d>=start&&d<end){const p=roadPoint(d,l);claim(p,38);on('kiln',d,l,0,.5,{ground:true})}
  for(const [d,l] of land.mosques??[])if(d>=start&&d<end){const p=roadPoint(d,l);claim(p,14);on('mosque',d,l,0,l<0?-PI/2:PI/2,{ground:true})}
  for(const [a,b,step,l] of land.pylons??[])for(let d=Math.ceil(max(a,start)/step)*step;d<min(b,end);d+=step){
    const p=roadPoint(d,l)
    put('pylon',p.x,max(-.4,natural(p.x,p.z)-.3),p.z,heading(d),1,1,undefined,d)
    claim(p,6)
  }
  for(const [name,d,l,yaw=0,size=1,y] of land.things??[])if(d>=start&&d<end){
    const p=roadPoint(d,l);claim(p,name==='factory'?37:name==='castle'?26:name==='pagoda'?14:name==='clock'?6:9)
    if(y!=null)put(name,p.x,y,p.z,heading(d)+yaw,size,size,undefined,d)
    else on(name,d,l,0,yaw,{ground:l!==0,size})
  }
  const paints=[[.74,.68,.55],[.62,.66,.62],[.78,.60,.47],[.58,.66,.72],[.80,.77,.70],[.70,.52,.46],[.66,.70,.55]]
  const tints=[[.60,.62,.62],[.32,.46,.52],[.46,.30,.24],[.34,.48,.36],[.56,.52,.44]]
  const bazaar=ranges(start+40,land.bazaars??[],0)
  if(bazaar&&markets[land.terrain])markets[land.terrain]({start,end,rng,u,put,on,free,claim})
  else if(bazaar){
    // A market road at the foot of the bank with stalls, rickshaws and people.
    for(let d=start+9;d<end;d+=17.4){
      const l=-(leftEdge+17),p=free(d,l,8)
      if(!p)continue
      claim(p,8);put('shops',p.x,p.y+.12,p.z,heading(d)-PI/2,1,1,undefined,d)
      const q=roadPoint(d+u(-5,5),l+6.6);q.y=landGround(d,l+6.6)
      put(rng()<.5?'people':'peopleB',q.x,q.y,q.z,u(0,TAU),1,1,undefined,d)
      if(rng()<.8){const r=roadPoint(d+u(-6,6),l+7.4);r.y=landGround(d,l+7.4);put('rickshaw',r.x,r.y,r.z,heading(d)+(rng()<.5?0:PI),1,1,undefined,d)}
    }
  }
  const town=townAt(start+40)
  const style=streetAt(start+40)
  if(town>.05)for(const s of [-1,1])for(let ring=0;ring<6;ring++){
    // Rows of flats, the first one facing the road, taller behind.
    const step=ring?25:20
    for(let d=start+u(3,step);d<end;d+=step*u(.86,1.25)){
      if(rng()>town*(ring?.86:.94))continue
      const l=s*(nearEdge(d,s)+27+ring*u(27,37)),r=ring<2?8.5:11
      if(openAt(d,l))continue
      const p=free(d,l,r)
      if(!p)continue
      const pick=rng()
      let name=streets[style](ring,pick,town)
      // The towers need a plot twice as wide.
      if(name.startsWith('sky')){const q=free(d,l+s*8,19);if(q){claim(q,20);put(name,q.x,q.y,q.z,heading(d)+(s<0?-PI/2:PI/2),1,u(.8,1.16),undefined,d);continue}name='flatsB'}
      claim(p,r)
      put(name,p.x,p.y,p.z,heading(d)+(s<0?-PI/2:PI/2)+(rng()<.4&&style==='bengal'?PI:0),u(.92,1.1),u(.92,1.08),paints[floor(rng()*paints.length)],d)
    }
  }
  // Small things that only the worker lays out draw from their own seed.
  const dice=random(index*577+91),v=(a,b)=>a+(b-a)*dice()
  country[land.terrain]?.({start,end,rng,u,put,on,free,claim,town,paints,tints,tall,dice,v})
  for(let d=start+12;d<end;d+=48){
    if(town>.05||ranges(d,bridges,30)||bazaar||land.poles===false)continue
    const p=free(d,-(leftEdge+24),1)
    if(p)put('pole',p.x,p.y,p.z,heading(d),1,1,undefined,d)
  }
  boats(start,end,put)
  if(land.toll>=start&&land.toll<end)for(const l of [-10.4,11,TWIN+10.4])on('booth',land.toll,l,.02)
  if(land.toll>=start&&land.toll<end)for(const l of [-8.25,-4.8,-1.6,1.6,4.8,8.25])on('armPost',land.toll+3.4,l,0,0,{size:.9})
  if(land.chattar&&land.chattar.d>=start&&land.chattar.d<end){
    const {d,l}=land.chattar,p=roadPoint(d,l),y=landGround(d,l)
    put('chattar',p.x,y+.3,p.z,heading(d),1.24,1.5,undefined,d)
    for(let i=0;i<14;i++){const a=i*TAU/14;put('flag',p.x+cos(a)*47,y-.3,p.z+sin(a)*47,.6,1,1,undefined,d)}
    for(let i=0;i<20;i++){const a=(i+.5)*TAU/20;put(i%4?'palmA':'palmB',p.x+cos(a)*66,y-.45,p.z+sin(a)*66,i*2.4,.62,.62,undefined,d)}
  }
  return new Float32Array(rows)
}
// Each river has its own boats, in stations along its course.
function boats(start,end,put){
  for(const r of land.rivers??[]){
    const lo=r.d-r.width/2,hi=r.d+r.width/2
    if(hi<start||lo>end)continue
    const rng=random(floor(r.d)*17+floor(start/CHUNK)*131+5),u=(a,b)=>a+(b-a)*rng()
    const wide=r.width>1000,n=wide?5:9
    for(let i=0;i<n;i++){
      const d=u(start,end)
      if(d<lo+22||d>hi-22)continue
      const s=rng()<.5?-1:1,l=s<0?-(leftEdge+16+pow(rng(),1.4)*(wide?620:330)):rightEdge(d)+16+pow(rng(),1.4)*(wide?620:330)
      const p=roadPoint(d,l)
      if(natural(p.x,p.z)>-1.6)continue
      const pick=rng()
      const name=pick<.5?'nouka':pick<.8?'trawler':pick<.92&&r.width>380?'launch':wide?'dredger':'nouka'
      put(name,p.x,name==='launch'?.35:name==='dredger'?-.55:.05,p.z,heading(d)+PI/2+(rng()<.5?0:PI)+u(-.35,.35),1,1,undefined,d)
    }
  }
}
