// What people have put into each country, away from the towns: homesteads
// in the plains, tea and its pickers in the hills.
import {land} from './pick.js'
import {TAU,roadPoint,heading,bridges,tunnels,ranges} from '../route.js'
import {crop,grove,landGround,natural,riverBank,riverList,leftEdge,rightEdge} from './course.js'
import {locate,nearEdge,townAt,yardAt} from './plant.js'
import {HEDGE_LENGTH} from './kit-hills.js'

const {abs,sin,cos,PI,floor,ceil,pow,min,max,hypot,atan2}=Math
function delta({start,end,rng,u,put,free,claim,town,paints,tints}){
  for(const s of [-1,1]){
    for(let j=0;j<44;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+17+pow(rng(),1.1)*330)
      const q=roadPoint(d,l),home=grove(q.x,q.z)
      if(home<.33||town>.4)continue
      const p=free(d,l,j<16?6.2:3)
      if(!p)continue
      if(j<16){
        claim(p,6.4)
        const pick=rng()
        put(pick<.46?'tinA':pick<.8?'tinB':pick<.93?'thatch':'flatsC',p.x,p.y,p.z,floor(rng()*4)*PI/2+u(-.14,.14)+grove(q.x*.3,q.z*.3)*2,u(.9,1.08),u(.94,1.06),pick>.93?paints[floor(rng()*7)]:tints[floor(rng()*5)],d)
        if(rng()<.4){const h=free(d+u(-9,9),l+u(-9,9),2.2);if(h){claim(h,2.2);put('hay',h.x,h.y,h.z,u(0,TAU),u(.7,1),u(.7,1),undefined,d)}}
      }else{
        claim(p,2)
        const pick=rng(),k=u(.84,1.18)
        put(pick<.2?'palmA':pick<.34?'palmB':pick<.62?'betel':pick<.82?'banana':'bamboo',p.x,p.y,p.z,u(0,TAU),k,k*u(.9,1.12),undefined,d)
      }
    }
    // Lone palms on the bunds between the fields.
    for(let j=0;j<4;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+u(14,240)),p=free(d,l,2)
      if(p&&rng()<.7){claim(p,2);const k=u(.86,1.2);put(rng()<.6?'palmB':'palmA',p.x,p.y,p.z,u(0,TAU),k,k,undefined,d)}
    }
  }
}
// Tea stands in the rows the ground is painted with: sections of 84 by 62
// metres, each with a direction of its own, a row every metre and a half.
const LEAF=[[.225,.345,.070],[.200,.315,.062],[.255,.365,.080],[.185,.300,.066]]
function tea({start,end,rng,u,put,free,claim,town,tints,tall,dice,v:w}){
  const mid=roadPoint(start+40),reach=52
  if(!tall&&town<.2){
    const ground=(d,l,h,x,z)=>landGround(d+x*sin(h)-z*cos(h),l+x*cos(h)+z*sin(h))
    let near=0
    for(let i=floor((mid.x-104)/84);i<=floor((mid.x+104)/84);i++)for(let j=floor((mid.z-104)/62);j<=floor((mid.z+104)/62);j++){
      const a=((i*3+j*5)%8+8)%8*.392699,c=cos(a),s=sin(a),colour=LEAF[((i*7+j*13)%4+4)%4]
      let t0=1e9,t1=-1e9,v0=1e9,v1=-1e9
      for(const x of [i*84,i*84+84])for(const z of [j*62,j*62+62]){const t=x*c+z*s,v=-x*s+z*c;t0=min(t0,t);t1=max(t1,t);v0=min(v0,v);v1=max(v1,v)}
      for(let k=ceil(t0/1.5);k<=floor(t1/1.5);k++)for(let v=v0+((k%2+2)%2)*1.2;v<v1;v+=HEDGE_LENGTH){
        const x=k*1.5*c-v*s,z=k*1.5*s+v*c,ex=1.0+abs(s)*1.45,ez=1.0+abs(c)*1.45
        if(x<i*84+ex||x>i*84+84-ex||z<j*62+ez||z>j*62+62-ez||hypot(x-mid.x,z-mid.z)>100)continue
        const [d,l]=locate(x,z,start+40)
        if(d<start||d>=end)continue
        const off=l>0?l-rightEdge(d):-l-leftEdge
        if(off<4.2||off>reach||crop(x,z)<.5||grove(x,z)>.3||ranges(d,tunnels,12))continue
        const y=landGround(d,l)
        if(y<8.4||riverBank(x,z).edge<24)continue
        const h=heading(d),slope=(ground(d,l,h,-s*1.4,c*1.4)-ground(d,l,h,s*1.4,-c*1.4))/2.8
        if(abs(slope)>.8)continue
        put(dice()<.5?'hedgeA':'hedgeB',x,y,z,a,1,w(.92,1.1),colour,slope)
        if(++near%70===9&&off<34)put(dice()<.5?'pickersA':'pickersB',x+c*.75,y,z+s*.75,a+PI/2+w(-.5,.5),1,1,undefined,d)
      }
    }
  }
  for(const s of [-1,1]){
    // Labour lines and small farms on the valley floors.
    for(let j=0;j<40;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+15+pow(rng(),1.1)*300),q=roadPoint(d,l)
      const home=.5+.5*sin(q.x*.0131+3)*sin(q.z*.0117+1),y=natural(q.x,q.z)
      if(home<.52||y>10.5||town>.4||crop(q.x,q.z)>.5&&y>9||grove(q.x,q.z)>.40)continue
      const p=free(d,l,j<9?6:3)
      if(!p)continue
      if(j<9){claim(p,6);put(rng()<.5?'tinA':rng()<.6?'tinB':'thatch',p.x,p.y,p.z,floor(rng()*4)*PI/2+u(-.2,.2),u(.86,1.02),u(.9,1),tints[floor(rng()*5)],d)}
      else{claim(p,2);const v=rng(),k=u(.84,1.15);put(v<.4?'betel':v<.7?'banana':v<.88?'bamboo':'palmA',p.x,p.y,p.z,u(0,TAU),k,k*u(.9,1.1),undefined,d)}
    }
    // Bamboo and wild banana where the forest meets the road.
    for(let j=0;j<7;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+u(4,30)),q=roadPoint(d,l)
      if(grove(q.x,q.z)<.40||rng()<.3)continue
      const p=free(d,l,2)
      if(p){claim(p,2);const k=u(.9,1.35);put(rng()<.66?'bamboo':'banana',p.x,p.y,p.z,u(0,TAU),k,k,undefined,d)}
    }
    // A planter's bungalow on a hill now and then.
    if(rng()<.16)for(let j=0;j<6;j++){
      const d=u(start+10,end-10),l=s*(nearEdge(d,s)+u(46,170)),q=roadPoint(d,l)
      if(natural(q.x,q.z)<17||crop(q.x,q.z)<.4)continue
      const p=free(d,l,12)
      if(p&&abs(natural(p.x+7,p.z)-natural(p.x-7,p.z))+abs(natural(p.x,p.z+7)-natural(p.x,p.z-7))<4){claim(p,12);put(rng()<.5?'bungalowA':'bungalowB',p.x,p.y+.2,p.z,heading(d)+(s<0?-PI/2:PI/2),1,1,undefined,d);break}
    }
  }
  riverStones(start,end,rng,u,put,free,claim)
}
// Heaps of washed stone on the bars of a river, and the people who sort it.
function riverStones(start,end,rng,u,put,free,claim){
  for(const r of land.rivers??[]){
    if(!r.stones||r.d+r.width/2+260<start||r.d-r.width/2-260>end)continue
    for(let j=0;j<120;j++){
      const d=u(start,end),s=rng()<.5?-1:1,l=s*(nearEdge(d,s)+5+pow(rng(),1.3)*190),q=roadPoint(d,l),bank=riverBank(q.x,q.z)
      if(bank.river?.stones!==true||bank.edge>38||bank.edge<-16)continue
      const y=natural(q.x,q.z)
      if(y<-.5||y>6)continue
      put(rng()<.5?'stonesA':'stonesB',q.x,y-.12,q.z,u(0,TAU),u(.7,1.5),u(.7,1.3),undefined,d)
    }
    for(let j=0;j<4;j++){
      const d=u(start,end),s=rng()<.5?-1:1,p=free(d,s*(nearEdge(d,s)+u(16,80)),6,false)
      if(!p||riverBank(p.x,p.z).edge>34||riverBank(p.x,p.z).edge<4)continue
      claim(p,8);put('stoneYard',p.x,natural(p.x,p.z),p.z,u(0,TAU),1,1,undefined,d)
    }
  }
}
// Mountain country: farms under thatch in the valleys, houses with clipped
// pines on the plains, lanterns and carp streamers by the road.
function alp({start,end,rng,u,put,on,free,claim,town,tall,dice,v}){
  const season=seasonAt(start+40)
  const walls=[[.86,.84,.78],[.78,.72,.60],[.70,.74,.74],[.90,.89,.85],[.62,.52,.42]]
  for(const s of [-1,1]){
    for(let j=0;j<16;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+20+pow(rng(),1.15)*210),q=roadPoint(d,l)
      if(town>.3||grove(q.x,q.z)>.44||ranges(d,tunnels,60))continue
      const steep=abs(natural(q.x+8,q.z)-natural(q.x-8,q.z))+abs(natural(q.x,q.z+8)-natural(q.x,q.z-8))
      if(steep>5)continue
      const p=free(d,l,season===1?8.5:10)
      if(!p)continue
      claim(p,season===1?9:11)
      const yaw=heading(d)+(s<0?-PI/2:PI/2)+floor(rng()*2)*PI
      if(season===1)put(['houseA','houseB','houseC'][floor(rng()*3)],p.x,p.y,p.z,yaw,1,1,walls[floor(rng()*5)],d)
      else put('farm',p.x,p.y+.3,p.z,yaw+PI/2,u(.86,1.05),u(.86,1.05),undefined,d)
      if(rng()<.3){const h=free(d+u(-14,14),l+u(-14,14),2);if(h){claim(h,2);put('carp',h.x,h.y,h.z,heading(d)+PI/2+u(-.4,.4),1,1,undefined,d)}}
    }
    if(!tall){
      if(dice()<.32&&!ranges(start+40,bridges,30)&&!ranges(start+40,tunnels,40)&&town<.6){const d=start+v(10,70);on('banners',d,s*(nearEdge(d,s)+4.2),0,s<0?-PI/2:PI/2,{ground:true})}
      if(season&&dice()<.5)for(let k=0;k<4;k++){const d=start+10+k*20;if(!ranges(d,bridges,6)&&!ranges(d,tunnels,10))on('lantern',d,s*(nearEdge(d,s)+2.6),0,0,{ground:true})}
    }
    for(let j=0;j<5;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+u(5,40)),q=roadPoint(d,l)
      if(town>.4||grove(q.x,q.z)<.46||season===2&&rng()<.5||ranges(d,tunnels,14)||ranges(d,bridges,12))continue
      const p=free(d,l,2.2)
      if(p){claim(p,2);const k=u(1,1.5);put('bamboo',p.x,p.y,p.z,u(0,TAU),k,k,undefined,d)}
    }
  }
}
export const seasonAt=d=>{for(const [a,b,v] of land.seasons??[])if(d>=a&&d<b)return v;return 0}
// Streets: what stands in the first row and behind it, by the quarter.
const pick=(list,v)=>list[min(list.length-1,floor(v*list.length))]
export const streets={
  bengal:(ring,v,town)=>ring===0?(v<.45?'flatsC':v<.8?'flatsA':'flatsE'):ring<3?(v<.4?'flatsA':v<.7?'flatsB':'flatsE'):v<.45?'flatsD':v<.86?'flatsB':town>.8?'towerA':'flatsD',
  port:(ring,v,town)=>ring===0?(v<.40?'flatsC':v<.72?'flatsA':'flatsE'):town>.7&&v<.26?pick(['skyA','skyC','skyB'],v*3.8):v<.55?'flatsB':v<.8?'flatsD':'towerA',
  capital:(ring,v,town)=>ring===0?(v<.34?'flatsC':v<.62?'flatsA':v<.9?'flatsE':'towerA'):town>.7&&v<.34?pick(['skyB','skyA','skyC'],v*2.9):v<.56?'flatsB':v<.82?'flatsD':'towerA',
  old_dhaka:(ring,v)=>ring<2?pick(['flatsC','flatsA','flatsC','flatsE'],v):pick(['flatsA','flatsE','flatsB'],v),
  sakura:(ring,v)=>ring<4?pick(['houseA','houseB','houseC','houseA','houseB','mansionA'],v):pick(['mansionA','houseC','mansionB'],v),
  old:(ring,v)=>ring<2?pick(['machiyaA','machiyaB'],v):pick(['houseB','houseC','machiyaA'],v),
  neon:(ring,v)=>ring===0?pick(['officeA','officeB','officeC'],v):ring<3?pick(['officeB','officeC','mansionB'],v):pick(['mansionB','towerA','officeC'],v)
}
export const streetAt=d=>{for(const [a,b,,style] of land.city??[])if(style&&d>=a-70&&d<=b+70)return style;return 'bengal'}
// Rows of shops along a market stretch.
export const markets={
  alp({start,end,rng,u,put,free,claim}){
    for(const s of [-1,1])for(let d=start+10;d<end;d+=20){
      const l=s*(nearEdge(d,s)+17),p=free(d,l,9)
      if(!p)continue
      claim(p,10);put(rng()<.5?'machiyaA':'machiyaB',p.x,p.y+.25,p.z,heading(d)+(s<0?-PI/2:PI/2),1,1,undefined,d)
      const q=roadPoint(d+u(-7,7),s*(nearEdge(d,s)+u(5,7.5)));q.y=landGround(d,s*(nearEdge(d,s)+6))
      if(rng()<.75)put(rng()<.5?'strollersA':'strollersB',q.x,q.y,q.z,u(0,TAU),1,1,undefined,d)
      if(rng()<.3){const e=roadPoint(d+8,s*(nearEdge(d,s)+8.6));put('vending',e.x,landGround(d+8,s*(nearEdge(d,s)+8.6)),e.z,heading(d)+(s<0?-PI/2:PI/2),1,1,undefined,d)}
    }
  }
}
// Stations along a straight quay: at(s,o) is a point o metres inland from
// its edge, facing(…) the heading along it.
function alongQuay(start,end,step,from,offset,make){
  for(const r of riverList()){
    if(!r.quay||r.d+r.reach+400<start||r.d-r.reach-400>end)continue
    const side=r.l<0?1:-1,a=atan2(r.ux,-r.uz)
    let i=0
    for(let s=-r.reach+from;s<r.reach-6;s+=step,i++){
      if(abs(r.d+s-start)>520)continue
      const o=side*(r.width/2+offset),x=r.x+r.ux*s+r.vx*o,z=r.z+r.uz*s+r.vz*o,[d]=locate(x,z,r.d+s)
      if(d>=start&&d<end)make(x,z,d,i,a,side,r)
    }
  }
}
// The offset at which a line beside the road meets the sea.
function seaLine(d,s,edge,reach=260){
  let last=null
  for(let l=nearEdge(d,s)+4;l<reach;l+=5){
    const p=roadPoint(d,s*l),b=riverBank(p.x,p.z)
    if(b.edge<edge)return b.river?.sea?last===null?l:l-5*(edge-b.edge)/(last-b.edge||1):null
    last=b.edge
  }
  return null
}
const seaSide=()=>land.coast.side
function port(o){
  const {start,end,rng,u,put,on,free,claim,town}=o
  const yard=yardAt(start+40)
  if(yard<.1)delta(o)
  else{
    alongQuay(start,end,20,10,0,(x,z,d,i,a,side)=>put('quay',x,0,z,a+(side>0?PI:0),1,1,undefined,d))
    alongQuay(start,end,92,58,11.6,(x,z,d,i,a,side)=>put(i%3===1?'craneB':'craneA',x,3.2,z,a+(side>0?PI:0),1,1,undefined,d))
    alongQuay(start,end,212,150,-18.8,(x,z,d,i,a)=>put(['boxShipA','bulkShipB','boxShipB','bulkShipA','boxShipA'][i%5],x,0,z,a+(i%2?PI:0),1,1,undefined,d))
    // Boxes in rows of blocks with lanes for the lorries between.
    for(const [at,gap] of [[41,57],[62,57],[95,57],[116,57],[-352,64]])alongQuay(start,end,gap,34,at,(x,z,d,i,a)=>{if((i*7+floor(at))%6!==2)put(['stackA','stackB','stackC'][(i*5+floor(at))%3],x,3.1,z,a+(i%2?PI:0),1,1,undefined,d)})
    alongQuay(start,end,171,70,95,(x,z,d,i,a)=>put('yardCrane',x,3.1,z,a,1,1,undefined,d))
    alongQuay(start,end,171,130,41,(x,z,d,i,a)=>put('yardCrane',x,3.1,z,a,1,1,undefined,d))
    alongQuay(start,end,66,20,78,(x,z,d,i,a)=>{if(i%3)put('lorries',x,3.1,z,a+(i%2?PI:0),1,1,undefined,d)})
    alongQuay(start,end,74,40,146,(x,z,d,i,a)=>{if(i%4!==3)put(i%4===1?'shed':'lorries',x,3.1,z,a+(i%4===1?0:i%2?PI:0),1,1,undefined,d)})
    // Sheds, tanks and more boxes across the road.
    for(let d=start+rng()*20;d<end;d+=52){
      const q=rng(),l=nearEdge(d,1)+u(26,40),p=free(d,l,18)
      if(!p)continue
      claim(p,20)
      const h=heading(d)
      if(q<.34)put('shed',p.x,p.y,p.z,h,1,1,undefined,d)
      else if(q<.72){put(q<.55?'stackA':'stackC',p.x,p.y,p.z,h,1,1,undefined,d);const e=roadPoint(d,l+24);if(natural(e.x,e.z)<5)put('stackB',e.x,natural(e.x,e.z),e.z,h,1,1,undefined,d)}
      else if(q<.86)put('lorries',p.x,p.y,p.z,h+(rng()<.5?PI:0),1,1,undefined,d)
      else put('flatsD',p.x,p.y,p.z,h+PI/2,1,1,[.70,.72,.70],d)
    }
  }
  if(town>.3)pavement(o,{bus:.42,auto:.45,folk:.9,rick:.4})
  if(!land.coast||end<land.coast.from+300)return
  const s=seaSide(),resort=start>19900
  if(!resort&&start>12080&&end<16250)for(let d=start+4;d<end;d+=8.1){
    // The sea wall of thrown blocks along Patenga.
    const l=seaLine(d,s,13);if(l===null)continue
    const p=roadPoint(d,s*l);put(rng()<.5?'blocksA':'blocksB',p.x,natural(p.x,p.z)+.5,p.z,heading(d)-s*PI/2+u(-.08,.08),1.12,1.25,undefined,d)
  }
  if(start>12300&&end<15900||resort)for(let j=0;j<(resort?2:3);j++){
    const d=u(start,end),l=seaLine(d,s,resort?21:30);if(l===null||l<nearEdge(d,s)+9)continue
    const p=free(d,s*(l-u(0,4)),7,false)
    if(p){claim(p,7);put(rng()<.5?'beachStallA':'beachStallB',p.x,natural(p.x,p.z),p.z,heading(d)-s*PI/2+u(-.2,.2),1,1,undefined,d)}
  }
  for(let j=0;j<(resort?3:2);j++){
    // Boats pulled up on the sand or riding just off it.
    const d=u(start,end),l=seaLine(d,s,0);if(l===null)continue
    const out=resort&&rng()<.55?-u(4,11):u(26,230),p=roadPoint(d,s*(l+out)),y=natural(p.x,p.z)
    if(out<0?y>.3&&y<2.2:y<-1)put(rng()<.5?'moonBoatA':'moonBoatB',p.x,out<0?y+.45:.12,p.z,out<0?heading(d)+PI/2+u(-.7,.7):u(0,TAU),1,1,undefined,d)
  }
  if(floor(start/80)%6===2){
    // Ships at anchor, waiting for the tide.
    const d=u(start,end),l=seaLine(d,s,0,600)
    if(l!==null){const p=roadPoint(d,s*(l+u(420,1300)));if(riverBank(p.x,p.z).edge<-200)put(['boxShipB','bulkShipA','bulkShipB'][floor(rng()*3)],p.x,0,p.z,heading(d)+u(-.7,.7)+(rng()<.5?PI:0),1,1,undefined,d)}
  }
}
// What waits and walks beside a city road.
function pavement({start,end,rng,u,on,town},{bus,auto,folk,rick,stalls=0}){
  for(const s of [-1,1])for(let d=start+u(4,14);d<end;d+=u(17,25)){
    if(ranges(d,bridges,6)&&landGround(d,s*(nearEdge(d,s)+5))>roadPoint(d).y-3||ranges(d,tunnels,20)||townAt(d)<.3)continue
    const e=nearEdge(d,s),v=rng(),yaw=s<0?0:PI,o={ground:true}
    if(v<bus*.5)on(['busesA','busesB','busesC'][floor(rng()*3)],d,s*(e+7.6),.02,yaw,o)
    else if(v<bus*.5+auto*.5)on('autos',d,s*(e+7.2),.02,yaw,o)
    else if(v<bus*.5+auto*.5+rick*.4)on('rickshaw',d,s*(e+7.2),.02,yaw,o)
    else if(v<bus*.5+auto*.5+rick*.4+stalls)on('flowerStalls',d,s*(e+8.4),.02,s<0?PI/2:-PI/2,o)
    if(rng()<folk)on(rng()<.5?'people':'peopleB',d+u(-7,7),s*(e+u(2.6,4.8)),.02,u(0,TAU),o)
  }
}
function city(o){
  const {start,end,rng,u,put,on,free,claim,town}=o,style=streetAt(start+40)
  if(town>.3)pavement(o,style==='old_dhaka'?{bus:.10,auto:.30,folk:1,rick:1.3}:{bus:.62,auto:.55,folk:.95,rick:.2,stalls:start>16050&&start<17100?.5:.04})
  // The ghat: launches nose to the quay, small boats between them.
  alongQuay(start,end,20,10,0,(x,z,d,i,a,side)=>put('quay',x,0,z,a+(side>0?PI:0),1,1,undefined,d))
  alongQuay(start,end,17,30,-36,(x,z,d,i,a,side)=>{if(i%7!==5&&i%11!==3){const g=[1,.9,1.06,.95][i%4];put('launch',x,.35,z,a+(side>0?PI/2:-PI/2)+(i%3-1)*.03,g,g,undefined,d)}})
  alongQuay(start,end,29,16,-u(80,240),(x,z,d,i)=>put(i%4?'nouka':'trawler',x,.05,z,u(0,TAU),1,1,undefined,d))
  alongQuay(start,end,260,190,-150,(x,z,d,i,a)=>put('launch',x,.35,z,a+(i%2?PI:0)+.1,1,1,undefined,d))
  alongQuay(start,end,31,20,7,(x,z,d,i)=>put(i%2?'people':'peopleB',x,3.2,z,u(0,TAU),1,1,undefined,d))
}
// Khulna, its ponds and, past the big river, the forest.
function tide(o){
  const {start,end,rng,u,put,on,free,claim,town}=o
  if(town>.3)pavement(o,{bus:0,auto:0,folk:.9,rick:1.2})
  if(start<15300){delta(o);return}
  for(const s of [-1,1]){
    // Along the channels it makes a wall on the far bank.
    for(const c of land.canals??[])if(c.l*s>0&&end>c.from+20&&start<c.to-20)for(const [side,gap] of [[1,1.7],[-1,6.4]])for(let d=start+u(0,gap);d<end;d+=gap*u(.6,1.5)){
      if(d<c.from+8||d>c.to-8)continue
      for(let k=0;k<12;k++){
        const q=roadPoint(d,c.l+s*side*(c.width/2-5+k*1.1)),y=natural(q.x,q.z)
        if(y<-.45)continue
        const g=side>0?u(.95,1.4):u(.45,.72);put(rng()<.5?'golpataA':'golpataB',q.x,y-.15,q.z,u(0,TAU),g,g,undefined,d);break
      }
    }
    for(let j=0;j<150;j++){
      // Nipa stands where the bank of a creek is still wet.
      const d=u(start,end),l=s*(nearEdge(d,s)+2.5+pow(rng(),1.35)*120),q=roadPoint(d,l)
      if(ranges(d,bridges,-2))continue
      const y=natural(q.x,q.z)
      if(y<-.8||y>1.02||riverBank(q.x,q.z).river?.sea)continue
      const k=u(.8,1.25);put(rng()<.5?'golpataA':'golpataB',q.x,max(-.15,y)-.12,q.z,u(0,TAU),k,k,undefined,d)
    }
    for(let j=0;j<34;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+3+rng()*34),q=roadPoint(d,l),y=landGround(d,l)
      if(ranges(d,bridges,3)||y>2.2||y<.5||grove(q.x,q.z)<.35)continue
      put('roots',q.x,y,q.z,u(0,TAU),u(.8,1.3),u(.8,1.2),undefined,d)
    }
    // Deer come down to drink where the bank is open.
    for(const c of land.canals??[])if(c.l*s>0&&start>c.from&&end<c.to&&floor(start/80)%3===1){
      const d=u(start+10,end-10),l=s*(nearEdge(d,s)+5.6),q=roadPoint(d,l)
      put('herd',q.x,landGround(d,l),q.z,u(0,TAU),1,1,undefined,d)
    }
    if(rng()<.42)for(let j=0;j<8;j++){
      const d=u(start+8,end-8),p=free(d,s*(nearEdge(d,s)+u(7,30)),4)
      if(p&&!ranges(d,bridges,20)){claim(p,4);put('herd',p.x,p.y,p.z,u(0,TAU),1,1,undefined,d);break}
    }
    if(rng()<.34)for(let j=0;j<50;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+u(5,60)),q=roadPoint(d,l),y=natural(q.x,q.z)
      if(y<.25||y>.75||ranges(d,bridges,-1))continue
      put('crocodile',q.x,y-.04,q.z,u(0,TAU),1,1,undefined,d);break
    }
    if(rng()<.42)for(let j=0;j<40;j++){
      const d=u(start,end),l=s*(nearEdge(d,s)+u(8,150)),q=roadPoint(d,l)
      if(natural(q.x,q.z)>-1.7||ranges(d,bridges,-1))continue
      put(rng()<.7?'nouka':'moonBoatA',q.x,.05,q.z,u(0,TAU),1,1,undefined,d);break
    }
  }
  // Fishers at the mouths of the creeks.
  for(const r of land.rivers??[])if(r.width<200&&r.d+r.width<end+200&&r.d>=start&&r.d<end)for(const [e,s] of [[-1,-1],[1,1],[-1,1]]){
    const d=r.d+e*(r.width/2+3),l=s*(nearEdge(d,s)+u(16,40)),q=roadPoint(d,l)
    put('liftNet',q.x,.6,q.z,heading(d)+(e<0?0:PI)+u(-.3,.3),1,1,undefined,d)
  }
  if(!land.coast||start<land.coast.from+300)return
  const s=seaSide()
  for(let j=0;j<2;j++){
    const d=u(start,end),l=seaLine(d,s,0);if(l===null)continue
    const p=roadPoint(d,s*(l-u(3,12))),y=natural(p.x,p.z)
    if(y>.3&&y<2.4)put(rng()<.4?'herd':'moonBoatB',p.x,y+(0),p.z,u(0,TAU),1,1,undefined,d)
  }
  if(floor(start/80)%7===3){const d=u(start,end),l=seaLine(d,s,0,600);if(l!==null){const p=roadPoint(d,s*(l+u(60,300)));put('trawler',p.x,.05,p.z,u(0,TAU),1,1,undefined,d)}}
}
export const country={delta,tea,alp,port,tide,city}
