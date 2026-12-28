import * as T from 'three'
import {binary} from './asset.js'
import {common} from './light.js'
import {vehicles} from './stable.js'
import {bank,clamp,mix,smooth} from './route.js'

const {abs,asin,atan,atan2,cos,exp,max,min,sin,sqrt}=Math
const V=T.Vector3
// Every fork is raked by the same angle. The axis points up and back.
const rake=.428,column=new V(0,cos(rake),sin(rake))
const G=9.81

// "PART" table of a motorcycle packet and "RIDE" file of the rider: a name,
// the pivot, then an ordinary vertex group. Parts of the machine keep their
// place on the bike, so paint and dirt read the same height everywhere.
export function namedParts(buf,p,group){
  const [,n]=new Uint32Array(buf,p,2),parts={}
  p+=8
  for(let i=0;i<n;i++){
    const name=String.fromCharCode(...new Uint8Array(buf,p,4)).trim()
    const pivot=[...new Float32Array(buf,p+4,3)]
    const [geometry,next]=group(buf,p+16)
    parts[name]={pivot,geometry};p=next
  }
  return [parts,p]
}
function settle({pivot:[x,y,z],geometry}){
  const p=geometry.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z)
  geometry.computeBoundingSphere()
}
const figures=new Map()
function figure(lite,group){
  const key=lite?'-lite':''
  if(!figures.has(key)){
    const job=binary('./models/rider'+key+'.car').then(async res=>{
      if(!res.ok)throw Error('Rider unavailable')
      const buf=await res.arrayBuffer()
      if(new Uint32Array(buf,0,1)[0]!==0x45444952)throw Error('Invalid rider data')
      return namedParts(buf,0,group)[0]
    })
    job.catch(()=>figures.delete(key))
    figures.set(key,job)
  }
  return figures.get(key)
}

// ---------------------------------------------------------------- the rider
const bones={thigh:.43,shin:.42,upper:.29,fore:.25}
const X=new V(),Y=new V(),Z=new V(),D=new V(),M=new T.Matrix4()
const swap=new T.Matrix4().makeScale(-1,1,1)
function aim(mesh,from,to,front){
  Y.subVectors(from,to).normalize()
  Z.copy(front).negate().addScaledVector(Y,front.dot(Y)).normalize()
  X.crossVectors(Y,Z)
  mesh.position.copy(from)
  mesh.quaternion.setFromRotationMatrix(M.makeBasis(X,Y,Z))
}
function bend(a,c,l1,l2,pole,out){
  D.subVectors(c,a)
  let L=D.length()
  D.multiplyScalar(1/max(1e-5,L))
  if(L>l1+l2-.003){L=l1+l2-.003;c.copy(a).addScaledVector(D,L)}
  const x=(l1*l1-l2*l2+L*L)/(2*L),h=sqrt(max(0,l1*l1-x*x))
  Z.copy(pole).addScaledVector(D,-pole.dot(D)).normalize()
  out.copy(a).addScaledVector(D,x).addScaledVector(Z,h)
}
class Rider{
  constructor(parts,material,seat,steer){
    this.seat=seat
    this.root=new T.Group()
    this.root.name='Rider'
    const part=(name,parent)=>{
      const m=new T.Mesh(parts[name].geometry,material)
      m.name='Rider '+name
      parent.add(m)
      return m
    }
    this.pelvis=part('pelv',this.root)
    this.torso=part('tors',this.root)
    this.head=part('helm',this.root)
    this.eye=new V()
    // The figure has right-hand limbs only. The left side is a reflection,
    // solved in its own mirrored space with mirrored targets.
    this.sides=[1,-1].map(s=>{
      const g=new T.Group(),h=new T.Group()
      g.scale.x=h.scale.x=s
      this.root.add(g);steer.add(h)
      const hand=part('hand',h)
      const [x,y,z]=seat.grip,[dx,dy,dz]=seat.bar
      hand.position.set(x-steer.position.x,y-steer.position.y,z-steer.position.z)
      Z.set(0,sin(seat.wrist),cos(seat.wrist))
      X.set(dx,dy,dz).normalize()
      Z.addScaledVector(X,-Z.dot(X)).normalize()
      Y.crossVectors(Z,X)
      hand.quaternion.setFromRotationMatrix(M.makeBasis(X,Y,Z))
      hand.updateMatrix()
      return {s,hand,reach:new V(0,.030,.085).applyMatrix4(hand.matrix),
        upper:part('uarm',g),fore:part('farm',g),thigh:part('thig',g),shin:part('shin',g),boot:part('boot',g)}
    })
    this.hands=this.sides.map(v=>v.hand)
    this.steer=steer
  }
  // tuck: 0 to 1 behind the screen, lean in radians to the right, ground: a
  // foot down at a standstill, tilt: how far the machine then rests to the left.
  pose(tuck,lean,brake,ground,tilt=0){
    const {seat}=this,back=seat.back+tuck*seat.tuck-brake*.10,side=clamp(lean*.115,-.075,.075)-ground*.045
    const hip=this.pelvis.position.set(side,seat.hip[0],seat.hip[1]+tuck*.035)
    this.pelvis.rotation.set(-back*.42,0,-lean*.10+ground*.10)
    this.torso.position.copy(hip)
    this.steer.updateMatrix()
    // Bend forward a little further whenever the bar turns out of reach.
    for(let i=0,more=0;i<4;i++){
      this.torso.rotation.set(-back-more,lean*-.06,-lean*.16-ground*.04,'YXZ')
      this.torso.updateMatrix()
      let gap=0
      for(const {s,reach} of this.sides){
        X.set(s*.182,.420,.012).applyMatrix4(this.torso.matrix)
        Y.set(s*reach.x,reach.y,reach.z).applyMatrix4(this.steer.matrix)
        gap=max(gap,X.distanceTo(Y)-bones.upper-bones.fore+.006)
      }
      if(gap<=0)break
      more+=gap*2.6
    }
    this.pelvis.updateMatrix()
    const neck=this.head.position.set(0,.505,-.012).applyMatrix4(this.torso.matrix)
    this.head.rotation.set(-.05-back*.10+brake*.03,-lean*.42,lean*.42,'YXZ')
    this.head.updateMatrix()
    this.eye.set(0,.165,.045).applyMatrix4(this.head.matrix)
    for(const v of this.sides){
      const {s}=v,inner=max(0,lean*s)
      const shoulder=v.shoulder??=new V(),wrist=v.wrist??=new V(),elbow=v.elbow??=new V(),pole=v.pole??=new V()
      shoulder.set(s*.182,.420,.012).applyMatrix4(this.torso.matrix);shoulder.x*=s
      wrist.copy(v.reach);wrist.x*=s
      wrist.applyMatrix4(this.steer.matrix);wrist.x*=s
      pole.set(seat.elbow[0]+inner*.3,seat.elbow[1],seat.elbow[2])
      bend(shoulder,wrist,bones.upper,bones.fore,pole,elbow)
      pole.negate()
      aim(v.upper,shoulder,elbow,pole);aim(v.fore,elbow,wrist,pole)
      const joint=shoulder.set(s*.088,-.012,0).applyMatrix4(this.pelvis.matrix);joint.x*=s
      const down=s<0?ground:0,[px,py,pz]=seat.peg
      const ankle=wrist.set(mix(px,.300,down),mix(py+.092,.094+.300*tilt,down),mix(pz+.072,seat.hip[1]-.07,down))
      pole.set(mix(.22,.42,down)+inner*1.05,.62,-.8)
      bend(joint,ankle,bones.thigh,bones.shin,pole,elbow)
      aim(v.thigh,joint,elbow,pole);aim(v.shin,elbow,ankle,pole)
      v.boot.position.copy(ankle)
      v.boot.rotation.set(mix(-.16,0,down),mix(-.10,-.22,down)-inner*.25,down*tilt)
    }
  }
  pov(on){
    this.head.visible=this.torso.visible=this.pelvis.visible=!on
    for(const v of this.sides)v.thigh.visible=v.upper.visible=!on
  }
}

// A smoked screen: thin, reflective towards its edges, clear in the middle.
const screens=new WeakMap()
function screenMaterial(uniforms){
  const make=()=>new T.ShaderMaterial({
    name:'Bike screen',uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:'varying vec3 vSurface,vPoint;void main(){vec4 p=modelMatrix*vec4(position,1.);vPoint=p.xyz;vSurface=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:common+/*glsl*/`
uniform samplerCube probe;
varying vec3 vSurface,vPoint;
void main(){
  vec3 V=normalize(cameraPosition-vPoint),N=normalize(vSurface);
  if(dot(N,V)<0.)N=-N;
  float nv=sat(dot(N,V)),f=pow(1.-nv,4.);
  vec3 env=textureCube(probe,reflect(-V,N),.4).rgb;
  vec3 light=max(vec3(0.),(env-.21)*1.24+.2);
  float glint=pow(sat(dot(N,safeNorm(V+sun))),420.)*surfaceLight(vPoint,N);
  float coat=.075+.62*f,shade=.30+.42*f;
  gl_FragColor=vec4(light*coat+keyLight*glint*1.9+vec3(.012,.014,.017)*shade,shade);
}`})
  if(!screens.has(uniforms))screens.set(uniforms,make())
  return screens.get(uniforms)
}

export async function motoData(data,buf,p,group){
  const [[parts],people]=await Promise.all([namedParts(buf,p,group),figure(data.lite,group)])
  for(const part of Object.values(parts))if(part!==parts.fron)settle(part)
  data.parts=parts
  data.rider=people
  if(data.lite)bakeRider(data)
  return data
}

// The small model wears its rider as part of the body: one draw for both.
function bakeRider(data){
  const seat=vehicles.get(data.variant).seat,steer=new T.Group()
  steer.position.fromArray(data.parts.stee.pivot)
  const rider=new Rider(data.rider,null,seat,steer)
  rider.pose(.35,0,0,0)
  const base=new T.Group()
  base.add(rider.root,steer);base.updateMatrixWorld(true)
  const list=[[data.body,null]]
  if(data.parts.scre)list.push([data.parts.scre.geometry,null])
  const solid=list.reduce((n,[g])=>n+g.index.count,0)
  base.traverse(o=>{if(o.isMesh)list.push([o.geometry,o.matrixWorld])})
  let n=0,m=0
  for(const [g] of list){n+=g.attributes.position.count;m+=g.index.count}
  const position=new Float32Array(n*3),normal=new Int16Array(n*3),finish=new Uint8Array(n*2),index=new Uint32Array(m)
  const q=new V(),turn=new T.Matrix3()
  let a=0,b=0
  for(const [g,matrix] of list){
    const {position:P,normal:N,finish:F}=g.attributes
    if(matrix)turn.getNormalMatrix(matrix)
    for(let i=0;i<P.count;i++){
      q.fromBufferAttribute(P,i);if(matrix)q.applyMatrix4(matrix)
      q.toArray(position,(a+i)*3)
      q.set(N.array[i*3],N.array[i*3+1],N.array[i*3+2]);if(matrix)q.applyMatrix3(turn).setLength(32000)
      q.toArray(normal,(a+i)*3)
    }
    finish.set(F.array,a*2)
    for(let i=0;i<g.index.count;i++)index[b+i]=g.index.array[i]+a
    a+=P.count;b+=g.index.count
  }
  const body=new T.BufferGeometry()
  body.setAttribute('position',new T.BufferAttribute(position,3))
  body.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  body.setAttribute('finish',new T.BufferAttribute(finish,2))
  body.setIndex(new T.BufferAttribute(index,1))
  body.computeBoundingSphere()
  body.userData.solid=solid
  data.body.dispose()
  data.body=body
}

// ---------------------------------------------------------------- the machine
// Tree: road position > lean about the tyre line > sprung frame > steering,
// swingarm, screen and rider. The rear wheel hangs on the lean group and the
// front wheel on the fork, so both stay on the road as the frame dives.
export class Moto{
  constructor(car){
    const {data,material}=car,{parts}=data
    this.car=car
    this.seat=vehicles.get(data.variant).seat
    this.lean=new T.Group()
    this.lean.name='Lean'
    car.add(this.lean)
    this.lean.add(car.shell)
    const mesh=(geometry,m=material)=>new T.Mesh(geometry,m)
    const hinge=(pivot,...list)=>{
      const g=new T.Group()
      g.position.fromArray(pivot)
      for(const m of list){m.position.set(-pivot[0],-pivot[1],-pivot[2]);g.add(m)}
      car.shell.add(g)
      return g
    }
    this.fork=parts.lowr&&mesh(parts.lowr.geometry)
    this.steer=hinge(parts.stee.pivot,mesh(parts.stee.geometry),...this.fork?[this.fork]:[])
    this.steer.name='Steering'
    this.front=mesh(parts.fron.geometry)
    this.steer.add(this.front)
    this.rear=mesh(data.wheel)
    this.lean.add(this.rear)
    if(parts.swng)this.swing=hinge(this.arm=parts.swng.pivot,mesh(parts.swng.geometry))
    else this.arm=[0,.43,.18]
    const y=data.radius-this.arm[1],z=data.rear-this.arm[2]
    this.reach=Math.hypot(y,z);this.rest=atan2(y,z)
    if(!data.lite){
      if(parts.scre){
        this.screen=mesh(parts.scre.geometry,screenMaterial(car.params))
        car.shell.add(this.screen)
      }
      this.rider=new Rider(data.rider,material,this.seat,this.steer)
      car.shell.add(this.rider.root)
      this.screen&&(this.screen.renderOrder=2)
    }
    car.meshes=[]
    car.traverse(o=>{if(o.isMesh&&o!==this.screen)car.meshes.push(o)})
    // Crash effects look up four hubs in the road frame of the vehicle.
    car.rims=[data.rear,data.rear,data.front,data.front].map((z,i)=>{
      const hub=new T.Object3D(),r=i>1?data.frontRadius:data.radius
      hub.position.set(i%2?.04:-.04,r,z)
      Object.assign(hub.userData,{radius:r,rideOffset:0,hubShift:0})
      return hub
    })
    // The taller the seat, the further it leans on the foot at a halt.
    this.prop=.055+max(0,this.seat.hip[0]-.935)*1.7
    this.angle=this.fall=this.tuck=this.stop=0
    this.stand=1
  }
  // Lean follows the lateral force the rider has to balance. All smoothing
  // runs on simulation time, so photo mode and pause hold the pose.
  ride(s){
    const v=s.vel??s.speed??0,t=s.time??0,dt=t-(this.time??-9)
    this.time=t
    const target=clamp(atan(v*(s.rot||0)/G)+atan(bank(s.d))*(s.sign??1),-.93,.93)
    const speed=abs(v),stand=1-smooth(.4,2.3,speed)
    const jump=dt<0||dt>.4
    const ease=(k,from,to)=>jump?to:from+(to-from)*(1-exp(-k*dt))
    if(!s.wrecked)this.angle=ease(6.8,this.angle,mix(target,0,stand))
    this.tuck=ease(2.4,this.tuck,smooth(24,58,speed)*(1-.8*min(1,abs(this.angle)*1.7)))
    this.stop=ease(7,this.stop,smooth(2,14,speed)*(s.brakeLight??s.brake??0))
    this.stand=ease(7,this.stand,s.wrecked?0:stand)
    if(s.wrecked){
      if(!this.side)this.side=this.angle<-.02||(s.lastImpact??s.contact)?.point?.[0]>0?-1:1
      this.fall=ease(3.1,this.fall,1.42)
    }else{this.fall=0;this.side=0}
  }
  pose(rollRad,steer,pitch,heave,frontRad,ride){
    const {car,lean,front,rear,steer:head}=this,{shell,data}=car
    const angle=this.side?mix(this.angle,this.side*1.42,this.fall/1.42):this.angle-this.stand*this.prop
    const tilt=abs(angle),crown=data.frontRadius*.3
    lean.rotation.z=-angle
    lean.position.y=crown*(1-cos(angle))+.215*smooth(.75,1.4,tilt)
    pitch*=1.3
    const drop=heave+(car.drop||0)
    shell.rotation.set(pitch,0,0)
    shell.position.y=drop
    const c=cos(pitch),s=sin(pitch)
    const {wheels}=ride??{},bump=(i)=>wheels?(wheels[i].travel+wheels[i+1].travel)*.5:0
    // Fork: slide the lower half until the axle is back at its own height.
    const travel=clamp((data.frontRadius+bump(0)-drop-data.frontRadius*c+data.front*s)/(column.y*c-column.z*s),-.08,.08)
    head.quaternion.setFromAxisAngle(column,-steer*mix(1,.7,smooth(.3,.9,tilt)))
    const [x,y,z]=[head.position.x,head.position.y,head.position.z]
    front.position.set(-x,data.frontRadius-y,data.front-z).addScaledVector(column,travel)
    this.fork?.position.set(-x,-y,-z).addScaledVector(column,travel)
    front.rotation.x=-frontRad
    // Swingarm: turn about its pivot so the rear axle meets the road.
    const py=this.arm[1]*c-this.arm[2]*s+drop,pz=this.arm[1]*s+this.arm[2]*c
    const hub=data.radius+bump(2),phi=asin(clamp((hub-py)/this.reach,-.9,.9))
    if(this.swing)this.swing.rotation.x=this.rest-pitch-phi
    rear.position.set(0,hub,pz+this.reach*cos(phi))
    rear.rotation.x=-rollRad
    for(let i=0;i<4;i++)car.rims[i].rotation.x=i>1?-frontRad:-rollRad
    this.rider?.pose(this.tuck,this.side?angle*.4:this.angle,this.stop,this.stand,this.stand*this.prop)
  }
  // Rider's eye in world space, for the helmet camera.
  eye(out){return out.copy(this.rider.eye).applyMatrix4(this.car.shell.matrixWorld)}
  view(pov,riding){
    if(!this.rider){
      const {body}=this.car.data
      body.setDrawRange(0,riding?Infinity:body.userData.solid)
      return
    }
    this.rider.root.visible=riding
    for(const h of this.rider.hands)h.visible=riding
    this.rider.pov(pov)
  }
}
