// Water that crosses or accompanies a road, in world metres. Each river is
// fixed by the station at which it passes, so a bridge always stands over
// its own water. A coast follows the road at a distance of its own.
import {mix,noise,smooth} from '../maths.js'

const {abs,sin,cos,floor,min,max}=Math
// at(d,l) gives {x,z,a}: a point beside the road and the heading there.
export function survey(land,at){
  const rivers=(land.rivers??[]).map((r,i)=>{
    // A dock or a lake can lie along the road, to one side of it.
    const c=at(r.d,r.l??0),a=c.a+(r.along?0:Math.PI/2)+(r.skew??0)
    return {...r,x:c.x,z:c.z,ux:sin(a),uz:-cos(a),vx:cos(a),vz:sin(a),seed:i*37.7+3.1}
  })
  // Channels that keep beside the road through every bend.
  const canals=(land.canals??[]).map(({from,to,l,width,depth=3,wander=5},i)=>{
    const line=[],step=16,n=Math.ceil((to-from)/step)
    for(let k=0;k<=n;k++){const p=at(from+(to-from)*k/n,l+wander*noise(k*.31,i*9.1+2));line.push([p.x,p.z])}
    const m=line[n>>1],r=Math.max(...line.map(p=>Math.hypot(p[0]-m[0],p[1]-m[1])))
    return {line,step,width,depth,canal:true,from,to,l,seed:i*21.3+70,x:m[0],z:m[1],r}
  })
  let shore=null
  if(land.coast){
    // The shoreline as offsets from one straight axis, every 20 metres.
    const {from,to,offsets,side,axis}=land.coast,step=20
    const a=axis??at((from+to)/2,0).a,o=at(from,0),fx=sin(a),fz=-cos(a),rx=cos(a),rz=sin(a)
    const raw=[]
    for(let d=from;d<=to;d+=step){
      let i=0
      while(i<offsets.length-2&&d>offsets[i+1][0])i++
      const [d0,q]=offsets[i],[d1,r]=offsets[i+1]
      const p=at(d,side*mix(q,r,smooth(d0,d1,d))),dx=p.x-o.x,dz=p.z-o.z
      raw.push([dx*fx+dz*fz,dx*rx+dz*rz])
    }
    const s0=raw[0][0],n=max(2,floor((raw.at(-1)[0]-s0)/step)),t=new Float32Array(n)
    for(let i=0,j=0;i<n;i++){
      const s=s0+i*step
      while(j<raw.length-2&&raw[j+1][0]<s)j++
      const [a0,b0]=raw[j],[a1,b1]=raw[j+1]
      t[i]=mix(b0,b1,min(1,max(0,(s-a0)/(a1-a0||1))))
    }
    shore={x:o.x,z:o.z,fx,fz,rx,rz,s0,step,t,n,side,open:land.coast.open??.8,depth:land.coast.depth??9,sea:true}
  }
  return {rivers,canals,shore}
}
const bend=(r,s)=>r.wander*(noise(s*.0021,r.seed)-noise(0,r.seed)+.42*noise(s*.0067,r.seed+9)-.42*noise(0,r.seed+9))
export function bankOf({rivers,canals,shore},x,z){
  // Signed distance to the nearest waterline: negative in the water.
  let best=1e6,hit=null,off=0,run=0
  for(const r of rivers){
    const dx=x-r.x,dz=z-r.z
    const t=dx*r.vx+dz*r.vz
    if(abs(t)>r.width*.5+r.wander*2.4+260)continue
    const s=dx*r.ux+dz*r.uz
    if(r.reach&&abs(s)>r.reach+40)continue
    const w=t-bend(r,s)
    let edge=abs(w)-r.width*.5
    if(!r.quay)edge-=9*noise(s*.013,r.seed+w*.004)+3*noise(s*.051,r.seed+5)
    // Closed waters end in a shore of their own.
    if(r.reach)edge=r.quay?max(edge,abs(s)-r.reach):max(edge,(abs(s)-r.reach)*.7+r.width*.5*(1-Math.sqrt(max(0,1-(max(0,abs(s)-r.reach+r.width*.5)/(r.width*.5))**2)))-r.width*.12)
    if(edge<best){best=edge;hit=r;off=w;run=s}
  }
  for(const c of canals){
    if(Math.hypot(x-c.x,z-c.z)>c.r+c.width+90)continue
    let near=1e9,side=0,at=0
    for(let k=1;k<c.line.length;k++){
      const [ax,az]=c.line[k-1],[bx,bz]=c.line[k],ux=bx-ax,uz=bz-az,t=min(1,max(0,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz)))
      const dx=x-ax-ux*t,dz=z-az-uz*t,q=dx*dx+dz*dz
      if(q<near){near=q;side=ux*dz-uz*dx<0?-1:1;at=(k-1+t)*c.step}
    }
    near=Math.sqrt(near)
    const edge=near-c.width*.5+2.6*noise(at*.037,c.seed+side)+1.1*noise(at*.13,c.seed-side)
    if(edge<best){best=edge;hit=c;off=near*side;run=at}
  }
  if(shore){
    const q=shore,dx=x-q.x,dz=z-q.z,s=dx*q.fx+dz*q.fz,t=dx*q.rx+dz*q.rz
    const i=(s-q.s0)/q.step,k=min(q.n-2,max(0,floor(i)))
    let line=mix(q.t[k],q.t[k+1],min(1,max(0,i-k)))
    // Beyond both ends the land closes round the bay.
    const past=max(0,-i,i-q.n+1)*q.step
    line+=q.side*past*q.open
    const edge=-q.side*(t-line)+7*noise(s*.0071,91.7)+2.4*noise(s*.034,17.3)
    if(edge<best){best=edge;hit=q;off=t-line;run=s}
  }
  return {edge:best,river:hit,off,run}
}
export function outlines({rivers,canals,shore}){
  const all=rivers.map(r=>{
    const left=[],right=[],reach=min(1500,r.reach??1500)
    for(let s=-reach;s<=reach;s+=40){
      for(const [list,k] of [[left,-1],[right,1]]){
        const t=bend(r,s)+k*(r.width*.5+9*noise(s*.013,r.seed+k*r.width*.002))
        list.push([r.x+r.ux*s+r.vx*t,r.z+r.uz*s+r.vz*t])
      }
    }
    return left.concat(right.reverse())
  })
  for(const c of canals){
    const left=[],right=[]
    for(let k=0;k<c.line.length;k+=2){
      const [ax,az]=c.line[max(0,k-1)],[bx,bz]=c.line[min(c.line.length-1,k+1)],m=Math.hypot(bx-ax,bz-az)||1,nx=-(bz-az)/m*c.width/2,nz=(bx-ax)/m*c.width/2,[x,z]=c.line[k]
      left.push([x+nx,z+nz]);right.push([x-nx,z-nz])
    }
    all.push(left.concat(right.reverse()))
  }
  if(shore){
    const q=shore,line=[]
    const p=(s,t)=>[q.x+q.fx*s+q.rx*t,q.z+q.fz*s+q.rz*t]
    for(let i=0;i<q.n;i+=2)line.push(p(q.s0+i*q.step,q.t[i]))
    const s1=q.s0+(q.n-1)*q.step,far=2400
    line.unshift(p(q.s0-far,q.t[0]+q.side*far*q.open));line.push(p(s1+far,q.t[q.n-1]+q.side*far*q.open))
    // Close the outline well beyond the farthest point of the shore.
    let end=far*q.open;for(const t of q.t)end=max(end,q.side*t+far*q.open)
    end=q.side*(end+2600);line.push(p(s1+far,end),p(q.s0-far,end))
    all.push(line)
  }
  return all
}
