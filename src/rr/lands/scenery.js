// Everything the display thread holds for a land that is not Meghpahar:
// the models along the road, the far country, the interchange and the
// barriers of the toll plaza.
import * as T from 'three'
import {land} from './pick.js'
import {CHUNK,LENGTH,bridges,ranges,roadPoint,heading,bank,grade,clamp,smooth} from '../route.js'
import {asset} from '../asset.js'
import {natural,riverBank,landGround,crop,crowns,grove,passes} from './course.js'
import {arm} from './kit.js'
import {lapStation} from './loop.js'
import {catalogue,kinds} from './stock.js'
import {COACH,coach,liveries} from './kit-rail.js'
import {railPlace} from './structures.js'
import {placements,ROW,townAt} from './plant.js'
import {otherRoads} from './build.js'
import {formGeometry} from './packet.js'

const {abs,max,min,floor,cos,sin,hypot}=Math
const NEAR=168 // beyond this models cast no shadow and take their light form
const SKYLINE=2500 // what stands on the horizon stays there in every mode
export const blank=()=>({root:new T.Group(),update(){}})

export async function boardImage(){
  const t=await new T.TextureLoader().loadAsync(asset('./surface/lands'+(land.id==='mawa'?'':'-'+land.id)+'.webp'))
  t.wrapS=t.wrapT=T.ClampToEdgeWrapping
  t.anisotropy=8
  t.name='lands'
  return t
}
// The far country: rows across the road every 40 m, three kilometres out
// on both sides. Its inner columns sink away where the detailed ground is.
const lateral=[-3300,-2500,-1850,-1400,-1080,-860,-700,-590,-492,-440,-360,-280,-190,-110,-50,-12,12,50,110,190,280,360,440,492,590,700,860,1080,1400,1850,2500,3300]
const PITCH=40,LOW=-1560,HIGH=LENGTH+1560
// Outside a circuit the far rows open like a fan, inside they close in on
// the middle of the ring: no row ever lies across the road on the far side.
const rim=new T.Vector3()
function farPoint(d,l,p){
  if(!land.loop||abs(l)<=492)return roadPoint(d,l,0,p)
  const s=l<0?-1:1,[cx,cz]=land.centre
  roadPoint(d,s*492,0,rim)
  const dx=rim.x-cx,dz=rim.z-cz,r=hypot(dx,dz)||1
  roadPoint(d,l,0,p)
  if(s===(land.hand??1)){
    const t=1-Math.pow(1-(abs(l)-492)/(3300-492),3.4)
    p.x=rim.x-dx*t;p.z=rim.z-dz*t
  }else{const k=(r+abs(l)-492)/r;p.x=cx+dx*k;p.z=cz+dz*k}
  return p
}
function farCountry(material){
  const n=lateral.length,rows=(HIGH-LOW)/PITCH+1
  const pos=new Float32Array(rows*n*3),nor=new Float32Array(rows*n*3),lie=new Float32Array(rows*n*4)
  const idx=new Uint16Array((rows-1)*(n-1)*6),p=new T.Vector3()
  let j=0
  for(let r=0,k=0;r<rows;r++){
    const d=LOW+r*PITCH
    for(let i=0;i<n;i++,k++){
      const l=lateral[i],outer=abs(l)>=492
      farPoint(d,l,p)
      let y=outer?natural(p.x,p.z):landGround(d,l)
      // Never closer to the wheels than a metre: forty metres of chord is
      // too coarse to follow a crest. A row that sweeps round with the
      // interchange must not lay its trees across the road we came by.
      if(abs(l)<=12&&!ranges(d,bridges,2))y-=1.2
      const swept=land.knot&&d>land.knot[0]+500&&abs(l)>190&&passes(p.x,p.z,950)
      if(swept)y-=.4
      const home=smooth(.29,.41,grove(p.x,p.z)),{edge,river}=riverBank(p.x,p.z)
      const canopy=abs(l)>=280&&!swept?home*smooth(.6,1.4,y)*crowns(p.x,p.z):0
      pos[3*k]=p.x;pos[3*k+1]=y+canopy*7.6;pos[3*k+2]=p.z
      nor[3*k+1]=1
      lie[4*k]=d;lie[4*k+1]=outer?1:0
      const wet=river?1-smooth(2,river.sea?60:40,edge):0
      lie[4*k+2]=min(.99,home)+floor(100*(1+(wet>0?wet:-crop(p.x,p.z)*(1-home))))
      lie[4*k+3]=canopy
      if(r&&i){
        const a=k-n-1
        idx[j++]=a;idx[j++]=a+1;idx[j++]=k-1;idx[j++]=a+1;idx[j++]=k;idx[j++]=k-1
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,3))
  g.setAttribute('lie',new T.BufferAttribute(lie,4))
  g.setIndex(new T.BufferAttribute(idx,1))
  const mesh=new T.Mesh(g,material)
  mesh.name='Far country';mesh.layers.set(7);mesh.frustumCulled=false;mesh.renderOrder=9
  mesh.userData.step=(n-1)*6;mesh.userData.rows=rows
  return mesh
}

export class Scenery{
  constructor(u,materials){
    const root=this.root=new T.Group()
    root.name=land.name
    this.reach=u.terrainReach.value
    this.far=farCountry(materials.far)
    root.add(this.far)
    this.sets=kinds.map(name=>{
      const [make,range,lite,change]=catalogue[name]
      const full=formGeometry(make().packet())
      const light=lite?formGeometry(lite().packet()):full
      const mesh=(geometry,layer)=>{
        const m=new T.InstancedMesh(geometry,materials.works,8)
        m.setColorAt(0,new T.Color(1,1,1))
        m.count=0;m.frustumCulled=false;m.name=name;m.layers.set(layer);m.renderOrder=layer?3:1
        m.visible=false
        root.add(m)
        return m
      }
      return {name,range,lean:name.startsWith('hedge'),swap:change??NEAR,near:mesh(full,0),far:mesh(light,7),radius:full.boundingSphere.radius}
    })
    const {asphalt,works}=otherRoads()
    this.knot=new T.Group()
    if(works){
      const m=new T.Mesh(formGeometry(works),materials.works)
      m.frustumCulled=false;this.knot.add(m)
    }
    if(asphalt){
      const g=new T.BufferGeometry()
      for(const [key,size] of [['position',3],['normal',3],['uv',2],['tone',3]])g.setAttribute(key,new T.BufferAttribute(asphalt[key],size))
      g.setIndex(new T.BufferAttribute(asphalt.index,1))
      const m=new T.Mesh(g,materials.road)
      m.layers.set(1);m.renderOrder=-3;m.frustumCulled=false;this.knot.add(m)
    }
    root.add(this.knot)
    if(land.toll){
      this.arms=new T.InstancedMesh(formGeometry(arm().packet()),materials.works,10)
      this.arms.setColorAt(0,new T.Color(1,1,1))
      this.arms.frustumCulled=false;this.arms.layers.set(0)
      this.arms.name='Toll barriers'
      this.lift=new Float32Array(10)
      root.add(this.arms)
    }
    if(land.rail){
      // Two trains share the viaduct, one in each direction.
      const [fast,skin,band,line]=liveries[land.terrain]??liveries.city
      this.trains=[true,false].map(nose=>{
        const m=new T.InstancedMesh(formGeometry(coach(nose,fast,skin,band,line).packet()),materials.works,2*land.rail.cars)
        m.setColorAt(0,new T.Color(1,1,1));m.frustumCulled=false;m.layers.set(0);m.name='Train'
        root.add(m)
        return m
      })
    }
    this.cache=new Map()
    this.mark=-1e9
    this.m=new T.Matrix4();this.q=new T.Quaternion();this.e=new T.Euler();this.p=new T.Vector3();this.s=new T.Vector3()
  }
  // Tall things show long before their stretch of road is built.
  rows(k){
    let rows=this.cache.get(k)
    if(!rows){
      const all=placements(k,true),keep=[]
      for(let i=0;i<all.length;i+=ROW)if(this.sets[all[i]].range>900)for(let j=0;j<ROW;j++)keep.push(all[i+j])
      this.cache.set(k,rows=new Float32Array(keep))
    }
    return rows
  }
  populate(d,chunks,view,around,camera){
    for(const s of this.sets)s.near.n=s.far.n=0
    const eye=camera.position,here=floor(d/CHUNK)
    const dir=camera.getWorldDirection(this.p),fx=dir.x,fz=dir.z
    // The light mode takes the simple form sooner and ends each kind nearer.
    const lean=!!view.lean,swap=lean?.75:1
    const write=(rows,skip)=>{
      for(let i=0;i<rows.length;i+=ROW){
        const set=this.sets[rows[i]]
        if(skip&&set.range<=900)continue
        const x=rows[i+1],y=rows[i+2],z=rows[i+3],dx=x-eye.x,dz=z-eye.z
        const r=hypot(dx,dz)
        if(r>(lean&&set.range<SKYLINE?set.range*.6:set.range)+30)continue
        // Shadows and reflections still need what is just behind.
        if(!around&&dx*fx+dz*fz<-(set.radius+64))continue
        const m=r<set.swap*swap&&r<NEAR?set.near:set.far
        if(m.n>=m.instanceMatrix.count)this.grow(m)
        this.q.setFromEuler(this.e.set(0,-rows[i+4],0))
        this.m.compose(this.at.set(x,y,z),this.q,this.s.set(rows[i+5],rows[i+6],rows[i+7])).toArray(m.instanceMatrix.array,m.n*16)
        if(set.lean)m.instanceMatrix.array[m.n*16+9]=rows[i+11]
        m.instanceColor.array.set([rows[i+8],rows[i+9],rows[i+10]],m.n*3)
        m.n++
      }
    }
    this.at??=new T.Vector3()
    const seen=new Set()
    for(const [k,g] of chunks)if(g.userData.props){write(g.userData.props,false);seen.add(k)}
    for(let k=here-(around?24:3);k<=here+30;k++)if(!seen.has(k)&&this.cache.has(k))write(this.cache.get(k),true)
    for(const s of this.sets)for(const m of [s.near,s.far]){
      m.count=m.n;m.visible=m.n>0
      if(!m.n)continue
      m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.n*16);m.instanceMatrix.needsUpdate=true
      m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,m.n*3);m.instanceColor.needsUpdate=true
    }
  }
  grow(m){
    const size=m.instanceMatrix.count*2
    const a=new Float32Array(size*16),c=new Float32Array(size*3)
    a.set(m.instanceMatrix.array);c.set(m.instanceColor.array)
    m.dispose()
    m.instanceMatrix=new T.InstancedBufferAttribute(a,16);m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.instanceColor=new T.InstancedBufferAttribute(c,3);m.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  update(d,chunks,view,around,camera,force,state){
    this.reach.set(view.ahead,view.back)
    const u=this.far.userData
    const start=clamp(floor((d+(around?(land.loop?-land.loop/2:-3900):.6*view.ahead-500)-LOW)/PITCH),0,u.rows-1),end=clamp(Math.ceil((d+(land.loop?land.loop/2+200:3900)-LOW)/PITCH),0,u.rows-1)
    this.far.geometry.setDrawRange(start*u.step,(end-start)*u.step)
    this.knot.visible=!!land.roads&&abs(d-land.roads[0].d-300)<2400
    // One further section of tall things per frame.
    const here=floor(d/CHUNK)
    for(let k=here-3;k<=here+30;k++)if(!this.cache.has(k)){this.rows(k);this.mark=-1e9;break}
    for(const k of this.cache.keys())if(k<here-40||k>here+44)this.cache.delete(k)
    const heading_=Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10])
    if(force||abs(d-this.mark)>14||this.around!==around||chunks.size!==this.size||abs(heading_-this.angle)>.35){
      this.mark=d;this.around=around;this.size=chunks.size;this.angle=heading_
      this.populate(d,chunks,view,around,camera)
    }
    if(this.arms)this.barriers(state)
    if(this.trains)this.railway(d,state)
  }
  railway(d,state){
    if(land.loop)d=lapStation(land,d)
    const r=land.rail,seen=d>r.from-2600&&d<r.to+2600,n=r.cars,run=r.to-r.from-n*COACH-40,p=this.p,q=this.at??=new T.Vector3()
    let noses=0,rest=0
    if(seen)for(const way of [1,-1]){
      // Out along the line and in again after a pause beyond its end.
      const t=((state.time??0)*r.speed+(way>0?.35:.8)*run)%(run*1.25)
      if(t>run)continue
      const head=way>0?r.from+n*COACH+20+t:r.to-n*COACH-20-t
      for(let i=0;i<n;i++){
        const mid=head-way*(i+.5)*COACH,front=i===0,last=i===n-1
        railPlace(mid-way*7,way>0?1:-1,p);railPlace(mid+way*7,way>0?1:-1,q)
        const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,back=last?-1:1
        this.q.setFromEuler(this.e.set(Math.asin(dy/14)*back,Math.atan2(-dx*back,-dz*back),0,'YXZ'))
        this.m.compose(p.add(q).multiplyScalar(.5),this.q,this.s.set(1,1,1))
        const nose=front||last
        this.m.toArray(this.trains[nose?0:1].instanceMatrix.array,(nose?noses++:rest++)*16)
      }
    }
    for(const [m,k] of [[this.trains[0],noses],[this.trains[1],rest]]){m.count=k;m.visible=k>0;m.instanceMatrix.needsUpdate=true}
  }
  barriers(s){
    const D=land.toll+3.4,near=abs(s.d-D)<900
    this.arms.visible=near
    if(!near)return
    for(let i=0;i<10;i++){
      const other=i>4,lane=(i%5)*3.2-6.4
      const target=other?1:s.toll?.open?.[i]??(s.competing||s.racing||s.pair?1:0)
      const dt=clamp((s.time??0)-(this.time??s.time??0),0,.1)
      this.lift[i]+=clamp(target-this.lift[i],-dt*1.1,dt*2.4)
      const d=other?D-6.8:D,l=(other?22:0)+lane-1.6
      roadPoint(d,l,.96,this.p)
      this.q.setFromEuler(this.e.set(0,-heading(d),this.lift[i]*1.45,'YXZ'))
      this.m.compose(this.p,this.q,this.s.set(1,1,1)).toArray(this.arms.instanceMatrix.array,i*16)
    }
    this.time=s.time
    this.arms.instanceMatrix.needsUpdate=true
  }
}
