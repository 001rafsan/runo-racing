// The line of the road in the other lands: bends listed in the survey,
// and heights that are either listed too or taken from the hills.
import {clamp,mix,noise,smooth} from '../maths.js'
import {bankOf,survey} from './rivers.js'
import {reliefs,setHollows} from './relief.js'
import {loopPath} from './loop.js'

// Heading gained after a fraction t of a bend, with the curvature eased in
// and out over a share e of its length like a transition curve.
export function turned(t,e=.36){
  if(t<=0)return 0
  if(t>=1)return 1
  const total=1-e
  return (t<e?t*t/(2*e):t<=1-e?t-e/2:total-(1-t)**2/(2*e))/total
}
const dry={rivers:[],shore:null}
// Heights from the ground itself: averaged along the way, lifted onto a
// bank, held level over water and never steeper than the limit.
function follow(land,{X,Z,A,Y},pad,size){
  const STEP=8,n=Math.floor((size-1)/STEP)+1,{window=120,lift=1.3,limit=.06}=land.follow
  const wet=survey(land,(d,l)=>{
    const i=clamp(Math.round(d)+pad,0,size-1),a=A[i]
    return {x:X[i]+l*Math.cos(a),z:Z[i]+l*Math.sin(a),a}
  })
  basins(land,{X,Z,A},pad,size)
  const raw=new Float64Array(n)
  for(let k=0;k<n;k++){
    const i=Math.min(size-1,k*STEP),c=Math.cos(A[i]),s=Math.sin(A[i])
    let sum=0
    for(const l of [-14,0,14])sum+=reliefs[land.terrain](X[i]+l*c,Z[i]+l*s,(x,z)=>{const b=bankOf(wet,x,z);return b.river?.sea?b:{edge:1e6,river:null}},land)
    raw[k]=Math.max(.9,sum/3)+lift
  }
  const blur=(from,w)=>{
    const r=Math.max(1,Math.round(w*2.2/STEP)),out=new Float64Array(n)
    for(let k=0;k<n;k++){
      let a=0,b=0
      for(let j=-r;j<=r;j++){
        const q=Math.exp(-.5*(j*STEP/w)**2)
        a+=q*from[clamp(k+j,0,n-1)];b+=q
      }
      out[k]=a/b
    }
    return out
  }
  let y=blur(raw,window)
  // Never steeper than the limit: halfway between the highest road that
  // stays under the ground and the lowest that stays over it. Bridges and
  // bores keep their heights, and the approaches fan out from them.
  const cap=limit*STEP,under=y.slice(),over=y.slice()
  for(let k=1;k<n;k++){under[k]=Math.min(under[k],under[k-1]+cap);over[k]=Math.max(over[k],over[k-1]-cap)}
  for(let k=n-2;k>=0;k--){under[k]=Math.min(under[k],under[k+1]+cap);over[k]=Math.max(over[k],over[k+1]-cap)}
  for(let k=0;k<n;k++)y[k]=(under[k]+over[k])*.5
  for(const [from,to,height] of land.levels??[])for(let k=0;k<n;k++){
    const d=k*STEP-pad,far=Math.max(0,from-d,d-to)*limit
    const h=Array.isArray(height)?mix(height[0],height[1],smooth(from,to,d)):height
    y[k]=clamp(y[k],h-far,h+far)
  }
  y=blur(y,land.follow.ease??46)
  const roll=land.follow.roll??0
  for(let i=0;i<size;i++){
    const f=i/STEP,k=Math.min(n-2,Math.floor(f)),t=f-k
    // Catmull-Rom between the samples keeps the curvature continuous.
    const a=y[Math.max(0,k-1)],b=y[k],c=y[k+1],e=y[Math.min(n-1,k+2)]
    Y[i]=b+.5*t*(c-a+t*(2*a-5*b+4*c-e+t*(3*(b-c)+e-a)))+roll*noise((i-pad)*.013,4.7)
  }
}
function basins(land,{X,Z,A},pad,size){
  setHollows((land.basins??[]).map(([d,l,r,h,flat=.94])=>{
    const i=clamp(Math.round(d)+pad,0,size-1),a=A[i]
    return [X[i]+l*Math.cos(a),Z[i]+l*Math.sin(a),r,h,flat]
  }))
}
export function landPath(land,{X,Y,Z,A,K,S,B},pad,size,spline){
  if(land.loop)return loopPath(land,{X,Y,Z,A,K,S,B},pad,size,spline,follow,basins)
  let hi=0
  const limit=land.bankMax??.065
  for(let i=0;i<size;i++){
    const d=i-pad
    let a=land.start??0
    for(const [from,to,angle,ease] of land.bends)if(d>from)a+=angle*turned((d-from)/(to-from),ease)
    A[i]=a
  }
  const trace=()=>{
    X[0]=Z[0]=0
    for(let i=1;i<size;i++){
      const theta=(A[i-1]+A[i])*.5
      const len=Math.sqrt(1-(Y[i]-Y[i-1])**2)
      X[i]=X[i-1]+Math.sin(theta)*len;Z[i]=Z[i-1]-Math.cos(theta)*len
    }
    const ox=X[pad],oz=Z[pad]
    for(let i=0;i<size;i++){X[i]-=ox;Z[i]-=oz}
  }
  if(land.follow){Y.fill(0);trace();follow(land,{X,Z,A,Y},pad,size)}
  else for(let i=0;i<size;i++){
    const d=i-pad
    while(hi<land.elevation.length-2&&d>land.elevation[hi+1][0])hi++
    Y[i]=spline(land.elevation,d,hi)+(land.roll??0)*(1.55*Math.sin(.019*d+.16)+.8*Math.sin(.0083*d+.51))
  }
  trace()
  if(!land.follow)basins(land,{X,Z,A},pad,size)
  for(let i=1;i<size-1;i++){
    S[i]=(Y[i+1]-Y[i-1])*.5
    K[i]=(A[i+1]-A[i-1])*.5
    B[i]=clamp((A[Math.min(size-1,i+22)]-A[Math.max(0,i-22)])*-.094,-limit,limit)
  }
}
