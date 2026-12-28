// Driving on five lanes: the traffic that shares the road, the autopilot
// and the racing drivers' choice of lane. Everything that moves a car is
// still the ordinary chassis; this only decides where it wants to be.
import {setup} from '../chassis.js'
import {LENGTH,clamp,curve,random,smooth,ranges} from '../route.js'
import {land} from './pick.js'
import {TWIN,twinAt} from './course.js'

const {abs,sin,min,max,sign,sqrt,round}=Math
export const lanes=[-6.4,-3.2,0,3.2,6.4]
const nearest=l=>clamp(round(l/3.2),-2,2)

// Slow traffic keeps left, as the road signs ask; the right lanes are fast.
export function laneSpeed(i,r){return 14.4+i*2.35+r*4.6}
export const spacing=(rng,dir)=>dir>0?78+rng()*132:210+rng()*240
export function enlist(car,rng){
  if(car.sign>0){
    const i=min(4,Math.floor(rng()*5))
    car.home=i;car.l=lanes[i]+(rng()-.5)*.3
    car.speed=car.desired=car.targetSpeed=laneSpeed(i,rng())
  }else{
    const i=min(4,Math.floor(rng()*5))
    car.home=i;car.away=true
    car.l=TWIN-lanes[i];car.speed=car.desired=car.targetSpeed=laneSpeed(i,rng())
    car.active=!!twinAt(car.d)
  }
  car.rot=car.sign*car.speed*curve(car.d)
  car.targetLane=car.l
  return car
}
// Room beside a car: how far ahead and behind the next body in a lane is.
function room(bodies,self,l){
  let ahead=200,behind=200,lead=null
  for(const b of bodies){
    if(b===self||b.active===false||b.finished)continue
    if(abs(b.l-l)>2.1+abs(sin(b.yaw||0))*1.3)continue
    const gap=b.d-self.d
    if(gap>=0&&gap<ahead){ahead=gap;lead=b}
    if(gap<0&&-gap<behind)behind=-gap
  }
  return {ahead,behind,lead}
}
const pace=b=>b.vel??b.speed
function follow(gap,v,u){
  return max(0,min(u+(gap-8.4-.74*max(0,v))*.6,sqrt(max(0,(gap-6)*12.6+max(0,u)**2))))
}
export function planTraffic(s){
  const bodies=[...s.traffic,s]
  for(const t of s.traffic){
    if(!t.active||t.wrecked)continue
    const bend=sqrt(6.6/max(.001,abs(curve(t.d+t.sign*24))))
    let target=min(t.desired+1.4*sin(t.phase+t.d*.0063),bend)
    if(t.away){
      if(!twinAt(t.d-60)){t.active=false;continue}
      for(const b of s.traffic)if(b!==t&&b.away&&b.active&&b.d<t.d&&t.d-b.d<70&&abs(b.l-t.l)<2)target=min(target,follow(t.d-b.d,t.speed,b.speed))
      t.targetSpeed=target;continue
    }
    const here=room(bodies,t,t.targetLane)
    if(here.lead&&here.ahead<70&&pace(here.lead)<target-1.4&&s.time>(t.settle??0)){
      const i=nearest(t.targetLane)
      let best=0,choice=null
      for(const k of [i-1,i+1]){
        if(abs(k)>2)continue
        const r=room(bodies,t,k*3.2)
        if(r.behind<15||r.ahead<26)continue
        const score=min(120,r.ahead)-here.ahead+(k>i?6:0)
        if(score>max(14,best)){best=score;choice=k*3.2}
      }
      if(choice!==null){t.targetLane=choice;t.settle=s.time+4.5}
    }
    const look=room(bodies,t,t.targetLane),old=room(bodies,t,t.l)
    for(const r of [look,old])if(r.lead&&r.ahead<92)target=min(target,follow(r.ahead,t.speed,pace(r.lead)))
    if(toll(t.d,s))target=min(target,toll(t.d,s))
    t.targetSpeed=target
  }
}
// Everybody rolls through the booths.
const gate=land?.toll??null
function toll(d){
  if(gate===null)return 0
  const gap=gate-d
  if(gap>190||gap<-26)return 0
  return gap>14?sqrt(56+gap*4.2):7.6
}
export function planCruise(s,limit){
  let target=min(33,limit)
  const bodies=s.nearby,gap=toll(s.d)
  if(gap)target=min(target,gap)
  const i=nearest(s.cruiseLane)
  const here=room(bodies,s,i*3.2)
  if(here.lead&&here.ahead<78&&pace(here.lead)<target-1&&s.time>(s.cruiseHold??0)){
    let best=here.ahead+16,choice=i
    for(const k of [i+1,i-1,i+2,i-2]){
      if(abs(k)>2)continue
      const r=room(bodies,s,k*3.2),mid=abs(k-i)>1?room(bodies,s,(k+i)*1.6):r
      if(r.behind<13||mid.ahead<20||mid.behind<11)continue
      if(r.ahead-abs(k-i)*9>best){best=r.ahead-abs(k-i)*9;choice=k}
    }
    if(choice!==i){s.cruiseWish=choice*3.2;s.cruiseHold=s.time+3}
  }
  const lead=room(bodies,s,s.cruiseWish??i*3.2),side=room(bodies,s,s.l)
  for(const r of [lead,side])if(r.lead&&r.ahead<96)target=min(target,follow(r.ahead,s.vel,pace(r.lead)))
  s.cruiseTarget=target
  return s.cruiseWish??clamp(nearest(s.l),-1,1)*3.2
}
// Racing: pick the lane with the best mix of racing line and open road.
export function planRacer(s,t,free){
  const race=s.race,u=max(0,t.speed),bodies=race.order.map(row=>row.car||s)
  const apex=clamp(curve(t.d+16)*170-curve(t.d+90)*92,-1,1)*6.2
  const line=t.d<90?t.start:clamp(apex+t.side*1.1,-6.7,6.7)
  let best=1e9,lane=t.targetLane,lead=null,gap=1e9
  const options=[line,...lanes]
  for(const l of options){
    let cost=abs(l-line)*.16+abs(l-t.l)*.12+abs(l-t.targetLane)*.10,front=null,distance=1e9
    for(const b of bodies){
      if(b===t||b.finished)continue
      const dz=b.d-t.d,dx=abs(b.l-l),wide=2.25+min(.9,1.6*abs(sin(b.yaw||0)))
      if(dx>wide)continue
      if(dz>-6.4&&dz<6.4){cost+=9;if(dz>0&&dz<distance){front=b;distance=dz}continue}
      if(dz>0&&dz<130){
        const slow=max(0,free-pace(b))
        cost+=max(0,1-dz/130)*(1.2+slow*.55)
        if(dz<distance){front=b;distance=dz}
      }else if(dz<0&&-dz<11+max(0,pace(b)-u)*1.1)cost+=2.6
      // Do not cut across a car that is alongside on the way there.
    }
    for(const b of bodies)if(b!==t&&!b.finished&&abs(b.d-t.d)<6.2&&(b.l-t.l)*(l-t.l)>0&&abs(b.l-t.l)<abs(l-t.l)+1.4)cost+=8
    if(cost<best){best=cost;lane=l;lead=front;gap=distance}
  }
  let target=free
  const beside=bodies.filter(b=>b!==t&&!b.finished&&b.d>t.d&&b.d-t.d<139&&abs(b.l-t.l)<2.3)
  for(const b of lead?[lead,...beside]:beside){
    const dz=b.d-t.d,v=pace(b),parked=1-smooth(1.6,6,v),delta=dz-5.7-7.4*parked
    const stop=sqrt(max(0,max(0,v)**2+15.2*max(0,delta-u*.28))),close=max(0,v+(delta-.27*u)*.99)
    const clear=abs(lane-b.l)>2.3
    target=min(target,max(clear&&parked?clamp((dz-5.2)*.9,0,4.4)*parked:0,min(stop,close)))
  }
  t.targetLane=clamp(lane,-6.8,6.8)
  t.targetSpeed=target
}
// Six on the grid: a front row of three, then the player between two.
export const gridSlot=i=>i<3?{d:15,l:[-3.6,0,3.6][i]}:{d:0,l:i===3?-3.6:3.6}
