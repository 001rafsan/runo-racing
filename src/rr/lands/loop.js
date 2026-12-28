// RUNO Racing: a closed circuit for an engine that was built for one long
// road. The lap is laid out once, closed exactly, and then repeated along
// the station axis: for the engine a road of several laps, for the player
// the same corner every time round. All lists of a land are written for
// the first lap and unrolled here.
import {clamp,mix,smooth} from '../maths.js'

export const FULL=24000
// Heading gained after a fraction t of a bend, eased in and out.
function turned(t,e=.36){
  if(t<=0)return 0
  if(t>=1)return 1
  const total=1-e
  return (t<e?t*t/(2*e):t<=1-e?t-e/2:total-(1-t)**2/(2*e))/total
}
// Change the listed angles as little as possible so that the road turns
// once round and ends where it began: least squares, repeated a few times.
export function close(bends,L,sign=1){
  const list=bends.map(b=>b.slice()),n=list.length,step=4,N=L/step
  const shape=list.map(([a,b,,e])=>{const s=new Float64Array(N);for(let i=0;i<N;i++)s[i]=turned(((i+.5)*step-a)/(b-a),e);return s})
  for(let round=0;round<9;round++){
    let ex=0,ez=0,et=-sign*Math.PI*2
    for(const b of list)et+=b[2]
    const h=new Float64Array(N)
    for(let i=0;i<N;i++){for(let k=0;k<n;k++)h[i]+=list[k][2]*shape[k][i];ex+=Math.sin(h[i])*step;ez-=Math.cos(h[i])*step}
    const J=[new Float64Array(n),new Float64Array(n),new Float64Array(n)]
    for(let k=0;k<n;k++){
      for(let i=0;i<N;i++){J[0][k]+=Math.cos(h[i])*shape[k][i]*step/300;J[1][k]+=Math.sin(h[i])*shape[k][i]*step/300}
      J[2][k]=1
    }
    const M=J.map(r=>J.map(q=>r.reduce((t,v,i)=>t+v*q[i],0))),e=[ex/300,ez/300,et]
    // Three equations, solved with Cramer's rule.
    const det=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0])
    const D=det(M),y=[0,1,2].map(c=>det(M.map((r,i)=>r.map((v,j)=>j===c?e[i]:v)))/D)
    for(let k=0;k<n;k++)list[k][2]-=J[0][k]*y[0]+J[1][k]*y[1]+J[2][k]*y[2]
  }
  return list
}
// Lists whose entries begin with two stations, and with one.
const spans=['bridges','tunnels','towns','trench','through','city','bazaars','lamps','yard','clear','seasons','belts','kerb']
const spots=['gantries','boards','things','mosques','places']
export function unroll(land){
  const L=land.loop,laps=Math.ceil((FULL+1600)/L)
  const out={...land}
  const each=(list,move)=>{const all=[];for(let k=-1;k<=laps;k++)for(const v of list)all.push(move(v,k*L));return all}
  for(const key of spans)if(land[key])out[key]=each(land[key],(v,o)=>[v[0]+o,v[1]+o,...v.slice(2)]).filter(v=>v[1]>-1590&&v[0]<FULL+1590)
  for(const key of spots)if(land[key])out[key]=each(land[key],(v,o)=>key==='things'||key==='mosques'||key==='places'||key==='boards'||key==='gantries'?place(v,o):v).filter(v=>v[at(v)]>-1590&&v[at(v)]<FULL+1590)
  if(land.fronts)out.fronts=land.fronts // the weather belongs to the race, not to the lap
  out.closed=close(land.bends,L,land.hand??1)
  return out
}
const at=v=>typeof v[0]==='number'?0:1
const place=(v,o)=>{const c=v.slice();c[at(v)]+=o;return c}
export const lapStation=(land,d)=>land?.loop?((d%land.loop)+land.loop)%land.loop:d

export function loopPath(land,{X,Y,Z,A,K,S,B},pad,size,spline,follow,basins){
  const L=land.loop,limit=land.bankMax??.05,turn=(land.hand??1)*Math.PI*2
  const a=new Float64Array(L+1),x=new Float64Array(L+1),z=new Float64Array(L+1),y=new Float64Array(L+1)
  for(let s=0;s<=L;s++){
    a[s]=0
    for(const [from,to,angle,ease] of land.closed)if(s>from)a[s]+=angle*turned((s-from)/(to-from),ease)
  }
  a[L]=turn
  const [ox,oz]=land.origin??[0,0]
  const trace=()=>{
    x[0]=z[0]=0
    for(let s=1;s<=L;s++){
      const h=(a[s-1]+a[s])*.5,len=Math.sqrt(1-(y[s]-y[s-1])**2)
      x[s]=x[s-1]+Math.sin(h)*len;z[s]=z[s-1]-Math.cos(h)*len
    }
    const ex=x[L],ez=z[L]
    for(let s=0;s<=L;s++){x[s]-=ex*s/L;z[s]-=ez*s/L}
    for(let i=0;i<size;i++){
      const d=i-pad,k=Math.floor(d/L),s=d-k*L
      A[i]=a[s]+k*turn+(land.start??0)*0;X[i]=x[s]+ox;Z[i]=z[s]+oz;Y[i]=y[s]
    }
  }
  trace()
  if(land.follow){
    follow(land,{X,Z,A,Y},pad,size)
    const fix=Y[pad+L]-Y[pad+2*L]
    for(let s=0;s<=L;s++)y[s]=Y[pad+L+s]+fix*smooth(L-240,L,s)
  }else{
    const list=[-1,0,1].flatMap(k=>land.elevation.map(([d,h])=>[d+k*L,h]))
    for(let s=0,i=0;s<=L;s++){
      while(i<list.length-2&&s>list[i+1][0])i++
      const w=2*Math.PI*s/L
      y[s]=spline(list,s,i)+(land.roll??0)*(1.55*Math.sin(17*w+.16)+.8*Math.sin(7*w+.51))
    }
  }
  trace()
  if(!land.follow)basins(land,{X,Z,A},pad,size)
  for(let i=1;i<size-1;i++){
    S[i]=(Y[i+1]-Y[i-1])*.5
    K[i]=(A[i+1]-A[i-1])*.5
    B[i]=clamp((A[Math.min(size-1,i+22)]-A[Math.max(0,i-22)])*-.094,-limit,limit)
  }
  // Middle of the ring, where the far country of the inside comes together.
  let cx=0,cz=0
  for(let s=0;s<L;s++){cx+=x[s];cz+=z[s]}
  land.centre=[ox+cx/L,oz+cz/L]
  void mix
}
