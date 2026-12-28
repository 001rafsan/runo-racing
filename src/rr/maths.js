// The few functions every survey is made of. They depend on nothing, so
// the road table can call them while the other modules are still loading.
import {MathUtils} from 'three'
export const {clamp,lerp}=MathUtils
export const mix=lerp
export function smooth(a,b,x){
  const f=clamp((x-a)/(b-a),0,1)
  return f*f*(3-2*f)
}
function hash(i){
  let k=Math.imul(i^0x51b7028f,0x68e31da4)
  k=Math.imul(k^(k>>>14),0x1b56c4e9)
  return ((k^k>>>13)>>>0)/2147483648-1
}
export function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),fx=smooth(0,1,x-i),fz=smooth(0,1,z-j)
  const k=i+j*9311
  return mix(mix(hash(k),hash(k+1),fx),mix(hash(k+9311),hash(k+9312),fx),fz)
}
export function random(seed){
  let x=seed|0
  return ()=>{
    x=x+0x6d2b79f5|0
    let t=Math.imul(x^x>>>15,1|x)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
// Bends for a stretch of winding road that keeps its general direction.
// turn: usual angle, length: usual run, sharp: the tightest curvature.
export function winding(from,to,{seed=1,turn=.5,length=300,gap=60,sharp=.009,aim=0,wild=.5}={},start=0){
  const rng=random(seed),list=[]
  let d=from,a=start,last=1
  while(d<to-120){
    const size=turn*(1-wild+2*wild*rng())
    // Turn back when the road strays; otherwise swing left and right.
    const side=Math.abs(a-aim)>turn*.75?-Math.sign(a-aim):rng()<.74?-last:last
    const angle=side*size
    const run=Math.max(length*(.65+.8*rng()),Math.abs(angle)/(sharp*.64))
    if(d+run>to)break
    list.push([Math.round(d),Math.round(d+run),+angle.toFixed(3),.36])
    a+=angle;last=side
    d+=run+gap*(.3+1.5*rng())
  }
  return list
}
