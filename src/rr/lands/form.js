// A small mesh builder for everything that is built rather than grown. The
// same calls make a model in its own metres or a bridge that follows the
// road: place() maps local x (right), y (up), z (back) into the world.
// Vertices carry a colour, their own ambient occlusion and a finish.
export const MATT=0,CONCRETE=1,BRICK=2,TIN=3,STEEL=4,FACADE=5,LAMP=6,SIGN=7,LEAF=8,WOOD=9,GLASS=10,
  THATCH=11,STRIPE=12,TOWER=13,CLOTH=14,TILE=15,PAVED=16,LINING=17,HEDGE=18,ROOF=19

const {abs,cos,sin,hypot,PI}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=v=>{const k=1/(hypot(...v)||1);return [v[0]*k,v[1]*k,v[2]*k]}

export class Form{
  constructor(place=null){
    this.pos=[];this.nor=[];this.tint=[];this.mat=[];this.idx=[]
    this.place=place
    this.colour=[.6,.6,.6];this.kind=MATT;this.ao=1
  }
  paint(colour,kind=this.kind){this.colour=colour;this.kind=kind;return this}
  vertex(p,n,u,v,ao=1){
    this.pos.push(p[0],p[1],p[2]);this.nor.push(n[0],n[1],n[2])
    this.tint.push(this.colour[0],this.colour[1],this.colour[2],ao*this.ao)
    this.mat.push(u,v,this.kind)
    return this.pos.length/3-1
  }
  // Four corners in local metres. uv is taken from the edge lengths unless
  // it is given, so brick and cladding keep their true size.
  quad(a,b,c,d,o={}){
    const m=this.place,[A,B,C,D]=m?[m(...a),m(...b),m(...c),m(...d)]:[a,b,c,d]
    const n=o.normal??unit(cross(sub(B,A),sub(D,A)))
    const w=hypot(...sub(b,a)),h=hypot(...sub(d,a))
    const uv=o.uv??[[0,0],[w,0],[w,h],[0,h]],s=o.shift??[0,0],k=o.ao??[1,1,1,1]
    const i=this.vertex(A,n,uv[0][0]+s[0],uv[0][1]+s[1],k[0])
    this.vertex(B,n,uv[1][0]+s[0],uv[1][1]+s[1],k[1])
    this.vertex(C,n,uv[2][0]+s[0],uv[2][1]+s[1],k[2])
    this.vertex(D,n,uv[3][0]+s[0],uv[3][1]+s[1],k[3])
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  tri(a,b,c,ao=[1,1,1]){
    const m=this.place,[A,B,C]=m?[m(...a),m(...b),m(...c)]:[a,b,c]
    const n=unit(cross(sub(B,A),sub(C,A)))
    const i=this.vertex(A,n,0,0,ao[0])
    this.vertex(B,n,1,0,ao[1]);this.vertex(C,n,.5,1,ao[2])
    this.idx.push(i,i+1,i+2)
  }
  // x, y, z is the middle of the foot. ground darkens the lowest edge.
  box(x,y,z,w,h,l,o={}){
    const a=o.yaw??0,c=cos(a),s=sin(a),t=o.top??1,k=o.taper??0
    const p=(u,v,r)=>{
      const g=v?1-k:1,X=u*w*.5*g,Z=r*l*.5*g
      return [x+X*c-Z*s,y+v*h,z+X*s+Z*c]
    }
    const low=o.ground??1,ao=[low,low,1,1],sides=o.sides??'fblrt'
    if(sides.includes('f'))this.quad(p(1,0,-1),p(-1,0,-1),p(-1,1,-1),p(1,1,-1),{ao})
    if(sides.includes('b'))this.quad(p(-1,0,1),p(1,0,1),p(1,1,1),p(-1,1,1),{ao})
    if(sides.includes('l'))this.quad(p(-1,0,-1),p(-1,0,1),p(-1,1,1),p(-1,1,-1),{ao})
    if(sides.includes('r'))this.quad(p(1,0,1),p(1,0,-1),p(1,1,-1),p(1,1,1),{ao})
    if(sides.includes('t'))this.quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),{ao:[t,t,t,t]})
    if(sides.includes('d'))this.quad(p(-1,0,-1),p(1,0,-1),p(1,0,1),p(-1,0,1),{ao:[.5,.5,.5,.5]})
  }
  // A straight member between two points, square or w by h in section.
  bar(a,b,w,h=w,o={}){
    const d=unit(sub(b,a)),up=abs(d[1])>.94?[0,0,1]:[0,1,0]
    const r=unit(cross(d,up)),q=cross(r,d)
    const p=(e,i,j)=>[0,1,2].map(k=>e[k]+r[k]*i*w*.5+q[k]*j*h*.5)
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]]
    for(let i=0;i<4;i++){
      const [i0,j0]=ring[i],[i1,j1]=ring[(i+1)%4]
      this.quad(p(a,i0,j0),p(a,i1,j1),p(b,i1,j1),p(b,i0,j0),{ao:o.ao})
    }
    if(o.caps){
      this.quad(p(a,-1,-1),p(a,-1,1),p(a,1,1),p(a,1,-1))
      this.quad(p(b,-1,-1),p(b,1,-1),p(b,1,1),p(b,-1,1))
    }
  }
  // Smooth tube through rings [x,y,z,radius,ao?]. n sides.
  tube(rings,n=8,o={}){
    const m=this.place
    let last=-1
    let run=0
    for(let j=0;j<rings.length;j++){
      const a=rings[Math.max(0,j-1)],b=rings[Math.min(rings.length-1,j+1)],e=rings[j]
      const d=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]])
      const up=abs(d[1])>.8?[0,0,1]:[0,1,0],r=unit(cross(d,up)),q=cross(r,d)
      if(j)run+=hypot(e[0]-rings[j-1][0],e[1]-rings[j-1][1],e[2]-rings[j-1][2])
      const first=this.pos.length/3
      for(let i=0;i<=n;i++){
        const t=i*2*PI/n,c=cos(t),s=sin(t),w=[0,1,2].map(k=>r[k]*c+q[k]*s)
        const p=[0,1,2].map(k=>e[k]+w[k]*e[3])
        if(m){
          const P=m(...p),C=m(e[0],e[1],e[2])
          this.vertex(P,unit(sub(P,C)),i/n*2*PI*e[3],run,e[4]??1)
        }else this.vertex(p,w,i/n*2*PI*e[3],run,e[4]??1)
      }
      if(last>=0)for(let i=0;i<n;i++)this.idx.push(last+i,last+i+1,first+i+1,last+i,first+i+1,first+i)
      last=first
    }
    if(o.cap){
      const e=rings.at(-1),c=m?m(e[0],e[1],e[2]):e,first=last
      const k=this.vertex([c[0],c[1],c[2]],[0,1,0],0,0,1)
      for(let i=0;i<n;i++)this.idx.push(first+i,first+i+1,k)
    }
  }
  // Turned about the vertical: profile of [radius,height,ao?].
  turn(x,y,z,profile,n=16,o={}){
    const m=this.place
    let last=-1
    for(let j=0;j<profile.length;j++){
      const [r,h,ao=1]=profile[j],p=profile[Math.max(0,j-1)],q=profile[Math.min(profile.length-1,j+1)]
      const dr=q[0]-p[0],dh=q[1]-p[1],k=1/(hypot(dr,dh)||1)
      const first=this.pos.length/3
      for(let i=0;i<=n;i++){
        const t=(i+(o.phase??0))*2*PI/n,c=cos(t),s=sin(t)
        const P=[x+c*r,y+h,z+s*r],nn=[c*dh*k,-dr*k,s*dh*k]
        this.vertex(m?m(...P):P,nn,i/n*2*PI*Math.max(.3,r),h,ao)
      }
      if(last>=0)for(let i=0;i<n;i++)this.idx.push(last+i,first+i,first+i+1,last+i,first+i+1,last+i+1)
      last=first
    }
  }
  // Extrude a cross-section of [l,h,ao] along the road between stations.
  // Edges stay sharp across and smooth along the bend.
  sweep(profile,from,to,step,o={}){
    const m=this.place,n=Math.max(1,Math.ceil((to-from)/step-1e-6))
    let run=0
    for(let i=1;i<profile.length;i++){
      const [l0,h0,a0=1]=profile[i-1],[l1,h1,a1=1]=profile[i]
      const w=hypot(l1-l0,h1-h0)
      if(profile[i].colour)this.paint(profile[i].colour,profile[i].kind??this.kind)
      const first=this.pos.length/3
      for(let j=0;j<=n;j++){
        const d=from+(to-from)*j/n
        const A=m(l0,h0,-d),B=m(l1,h1,-d)
        const F=sub(m(l0,h0,-(d+.5)),m(l0,h0,-(d-.5)))
        const normal=unit(cross(F,sub(B,A)))
        this.vertex(A,normal,o.across?run:d,o.across?d:run,a0)
        this.vertex(B,normal,o.across?run+w:d,o.across?d:run+w,a1)
        if(j){
          const k=first+2*j
          this.idx.push(k-2,k-1,k+1,k-2,k+1,k)
        }
      }
      run+=w
    }
  }
  // Join another model, moved by a function or an offset.
  add(form,move=p=>p,turn=n=>n){
    const base=this.pos.length/3
    for(let i=0;i<form.pos.length;i+=3){
      this.pos.push(...move([form.pos[i],form.pos[i+1],form.pos[i+2]]))
      this.nor.push(...turn([form.nor[i],form.nor[i+1],form.nor[i+2]]))
    }
    for(const v of form.tint)this.tint.push(v)
    for(const v of form.mat)this.mat.push(v)
    for(const i of form.idx)this.idx.push(base+i)
  }
  packet(){
    const count=this.pos.length/3
    if(!count)return null
    const position=new Float32Array(this.pos),normal=new Int8Array(count*4),tint=new Uint8Array(count*4),finish=new Float32Array(this.mat)
    let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9
    for(let i=0;i<count;i++){
      for(let k=0;k<3;k++)normal[i*4+k]=Math.round(127*Math.max(-1,Math.min(1,this.nor[i*3+k])))
      for(let k=0;k<4;k++)tint[i*4+k]=Math.round(255*Math.max(0,Math.min(1,this.tint[i*4+k])))
      const x=position[i*3],y=position[i*3+1],z=position[i*3+2]
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z)
    }
    const center=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2]
    return {position,normal,tint,finish,index:count<65536?new Uint16Array(this.idx):new Uint32Array(this.idx),
      center,radius:hypot(x1-x0,y1-y0,z1-z0)/2,height:y1}
  }
}
