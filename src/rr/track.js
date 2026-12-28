// The road in numbers for the racing logic (src/wdrive.js). Written for RUNO Racing.
import {land,RAIL,PAVE,roadPoint,heading,altitude,curve,grade,tunnelShade} from './route.js'

const {atan2,sin,cos,floor,round}=Math
// The road as the race wants it: points every two metres with the way
// ahead, bends and heights. A circuit is its second lap in the engine, so
// that there is road on both sides of the line; a pass is a piece of road.
export function track({name,from=land?.loop??0,length=land?.loop??8000,at={}}={}){
  const loop=!!land?.loop,ds=2,N=length/ds,F=()=>new Float32Array(N)
  const X=F(),Z=F(),TX=F(),TZ=F(),K=F(),Y=F(),p=roadPoint(0).clone()
  for(let i=0;i<N;i++){
    const d=from+i*ds,a=heading(d)
    roadPoint(d,0,0,p)
    X[i]=p.x;Z[i]=p.z;Y[i]=p.y;TX[i]=sin(a);TZ[i]=-cos(a);K[i]=curve(d)
  }
  const w=loop?i=>((i%N)+N)%N:i=>i<0?0:i>N-1?N-1:i
  const mix=(a,b,t)=>a+(b-a)*t,lerp=(A,k)=>{const i=floor(k);return mix(A[w(i)],A[w(i+1)],k-i)}
  const zones=Object.fromEntries(Object.entries(at).map(([k,v])=>[k,v.map(s=>round(s/ds))]))
  return {name,N,ds,L:N*ds,X,Z,TX,TZ,K,Y,w,lerp,at:zones,gap:null,half:PAVE-.35,sea:-60,soft:true,loop,from,
    pose(k,d=0){
      const i=floor(k),f=k-i,a=w(i),b=w(i+1),tx=mix(TX[a],TX[b],f),tz=mix(TZ[a],TZ[b],f),l=Math.hypot(tx,tz)||1
      return {x:mix(X[a],X[b],f)-tz/l*d,z:mix(Z[a],Z[b],f)+tx/l*d,y:mix(Y[a],Y[b],f),h:atan2(tx,tz),tx:tx/l,tz:tz/l}
    },
    locate(x,z,i){
      for(let k=0;k<40;k++){
        const a=w(i),s=(x-X[a])*TX[a]+(z-Z[a])*TZ[a],m=round(s/ds)
        if(!m||!loop&&w(a+m)===a)return {i:s<0?w(a-1):a,f:Math.max(0,s<0?1+s/ds:s/ds),d:-(x-X[a])*TZ[a]+(z-Z[a])*TX[a]}
        i=w(a+Math.max(-30,Math.min(30,m)))
      }
      const a=w(i);return {i:a,f:0,d:-(x-X[a])*TZ[a]+(z-Z[a])*TX[a]}
    },
    wall:()=>RAIL,shore:()=>RAIL,slopeAt:(i,f)=>grade(from+(i+f)*ds),ground:k=>lerp(Y,k),tun:i=>tunnelShade(from+i*ds)}
}
