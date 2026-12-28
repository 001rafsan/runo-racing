// The toll plaza. Each of our five lanes has a barrier. Stop at the arm and
// it takes your fare; the ETC lane in the middle only wants you slower.
// In a race everybody carries a tag and the arms stay up.
import {land} from './pick.js'
import {isBike} from '../stable.js'
import {LENGTH,clamp} from '../route.js'

const {abs,round}=Math
export const ARM=3.4,ETC=2
export const laneOf=l=>clamp(round(l/3.2),-2,2)+2
export const fare=carId=>isBike(carId)?100:750

export class Toll{
  constructor(){
    this.open=[0,0,0,0,0]
    this.paid=false
    this.warned=false
    this.until=[0,0,0,0,0]
  }
  step(s,event){
    const D=land.toll+ARM,gap=D-s.d
    const free=s.competing||s.racing||!!s.pair
    if(gap>900||gap<-160||s.d>=LENGTH){this.paid=this.warned=false;this.open.fill(free?1:0);return}
    const lift=(i,time)=>{this.until[i]=Math.max(this.until[i],s.time+time)}
    if(free){
      this.open.fill(1)
      if(!this.paid&&gap<0){this.paid=true;event('toll',{kind:'tag',amount:fare(s.carId)})}
      return
    }
    for(const t of s.traffic)if(t.active&&!t.away&&!t.wrecked){
      const g=D-t.d
      if(g<13&&g>-7)lift(laneOf(t.l),.3)
    }
    if(!this.warned&&gap<300&&gap>60&&s.vel>4){this.warned=true;event('toll',{kind:'ahead'})}
    if(!this.paid&&gap<27&&gap>-2){
      const lane=laneOf(s.l),slow=abs(s.vel)
      const kind=s.autopilot||lane===ETC&&slow<17?'tag':gap<20&&slow<5.5?'cash':gap<2.6?'fine':null
      if(kind){
        this.paid=true
        lift(lane,kind==='fine'?3:7)
        event('toll',{kind,amount:fare(s.carId)*(kind==='fine'?2:1)})
      }
    }
    // Keep the arm up until we are clear of it.
    if(this.paid&&gap<27&&gap>-6)lift(laneOf(s.l),.3)
    for(let i=0;i<5;i++)this.open[i]=this.until[i]>s.time?1:0
  }
}
const taka=n=>'৳'+String(n).replace(/\d/g,c=>'০১২৩৪৫৬৭৮৯'[c])
export function tollMessage({kind,amount}){
  if(kind==='ahead')return ['সামনে টোল প্লাজা · গতি কমান · মাঝের লেন ETC',3.4]
  if(kind==='cash')return ['টোল দেওয়া হলো '+taka(amount)+' · শুভ যাত্রা',3]
  if(kind==='fine')return ['টোল না দিয়ে পার! জরিমানাসহ '+taka(amount),3.4]
  return ['ETC থেকে টোল কাটা হলো '+taka(amount),2.6]
}
