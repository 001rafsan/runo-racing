import * as T from 'three'
import {attachAero} from './aero.js'
import {attachFlex} from './flex.js'
import {setupArm,moveArm} from './wishbone.js'
import {designFor,gridDesign,liveryShader} from './livery.js'
import {localVehicles} from './fleet.js'
import {lineup,vehicles,kitOf} from './stable.js'
import {LENGTH} from './route.js'
import {binary} from './asset.js'
import {prepareCalipers,attachCalipers} from './calipers.js'
import {attachRolling,rollingVertex,rollingFragment} from './rolling.js'
import {selectRims} from './rim.js'
import {attachCabin,glazing} from './glazing.js'
import {Moto,motoData} from './moto.js'

export {lineup}
export const colours=[
  ['Titanium','#626a76'],['Vermilion','#ab1e0a'],['Giallo','#f2a218'],['Alpine','#0e5148'],
  ['Porcelain','#d6d3cc'],['Midnight','#15191f'],['Riviera','#184e8a'],['Barolo','#6f1223'],
  ['Glacier','#86aeca'],['Slate','#3b3f44'],['Desert','#b99f76'],['Lagoon','#0a8f8f'],
  ['Mango','#e2620c'],['Orchid','#5b2a86'],['Mint','#7fc7a2'],['Rose','#d0587e'],
  ['Lime','#8fb515'],['Cobalt','#1226b0'],['Copper','#8c4a24'],['Snow','#f4f4f2'],
]
export const isHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)
export const hexOf=p=>isHex(p)?p:(colours[p]??colours[0])[1]
export function paint(p){
  return new T.Color(hexOf(p)).convertLinearToSRGB()
}
// A model packet: header, body, wheel, then for the new vehicles a table of
// optional triangle ranges ("TAGS") for the wings and tuning parts.
const packets=new Map()
function packet(id,lite){
  const key=id+(lite?'-lite':'')
  if(packets.has(key))return packets.get(key)
  const job=binary('./models/'+key+'.car').then(async res=>{
    if(!res.ok)throw Error('Vehicle '+id+' unavailable')
    const buf=await res.arrayBuffer()
    if(new Uint32Array(buf,0,1)[0]!==0x31525453)throw Error('Invalid vehicle data')
    return buf
  })
  // Keep the last two tunable shells, so trying on a wing does not
  // download the car again. The original cars have nothing to try on.
  if(vehicles.has(id)){
    packets.set(key,job)
    job.catch(()=>packets.delete(key))
    const full=[...packets.keys()].filter(k=>!k.endsWith('-lite'))
    if(!lite&&full.length>2)packets.delete(full[0])
  }
  return job
}
export const factoryLook=2 // bit 1: the wing the car leaves the factory with
function groupAt(buf,p,skip){
  const [n,i]=new Uint32Array(buf,p,2);p+=8
  const v=new Int16Array(buf,p,n*8);p+=n*16
  let idx=new Uint32Array(buf,p,i);p+=i*4
  // Leave the parts that are not fitted out of both the index and the
  // vertex list. Damage and glass surveys then see just this car.
  let from=null,count=n
  if(skip?.length){
    const keep=[],seen=new Int32Array(n).fill(-1)
    let at=0
    for(const [a,b] of [...skip,[i,i]]){
      for(let k=at;k<a;k++)keep.push(idx[k])
      at=b
    }
    from=[];count=0
    const out=new Uint32Array(keep.length)
    for(let k=0;k<n;k++)seen[k]=-2
    for(const k of keep)seen[k]=-1
    for(let k=0;k<n;k++)if(seen[k]===-1){seen[k]=count++;from.push(k)}
    for(let k=0;k<keep.length;k++)out[k]=seen[keep[k]]
    idx=out
  }
  const g=new T.BufferGeometry()
  const pos=new Float32Array(count*3), normal=new Int16Array(count*3), surface=new Uint8Array(count*2)
  for(let k=0;k<count;k++){
    const q=(from?from[k]:k)*8
    for(let j=0;j<3;j++){
      pos[k*3+j]=v[q+j]/12000
      normal[k*3+j]=v[q+j+3]
    }
    surface[k*2]=v[q+6];surface[k*2+1]=v[q+7]
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  g.setAttribute('finish',new T.BufferAttribute(surface,2))
  g.setIndex(new T.BufferAttribute(idx,1))
  g.computeBoundingSphere()
  return [g,p]
}
function partTable(buf,p){
  if(p+8>buf.byteLength)return []
  const [tag,n]=new Uint32Array(buf,p,2)
  if(tag!==0x53474154)return []
  const t=new Uint32Array(buf,p+8,n*3),out=[]
  for(let i=0;i<n;i++)out.push([t[i*3],t[i*3+1],t[i*3+2]])
  return out
}
function skipGroup(buf,p){
  const [n,i]=new Uint32Array(buf,p,2)
  return p+8+n*16+i*4
}
// Bolt-on wheels share one hub face. Fit them to each axle's rolling
// radius and leave the tread width alone.
const forged=new Map()
export const wheelStyles=['Factory','Mesh ten','Multi spoke','Blade five','Star five','Classic five','Twin seven']
const styleRims=[null,[.262,.150,10],[.285,.153,20],[.245,.118,5],[.272,.150,5],[.238,.116,5],[.273,.147,7]]
const styleRadius=[0,.352,.366,.332,.364,.325,.364]
async function styledWheel(style,lite,radius){
  const key=style+(lite?'-lite':'')
  if(!forged.has(key)){
    const job=binary('./models/rim-'+key+'.bin').then(async res=>{
      if(!res.ok)throw Error('Wheel unavailable')
      return groupAt(await res.arrayBuffer(),0)[0]
    })
    job.catch(()=>forged.delete(key))
    forged.set(key,job)
  }
  const g=(await forged.get(key)).clone(),k=radius/styleRadius[style],p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i),p.getY(i)*k,p.getZ(i)*k)
  g.computeBoundingSphere()
  const [lip,width,spokes]=styleRims[style]
  return {wheel:g,rim:[lip*k,width,spokes]}
}
export async function vehicleData(id,lite=false,look=factoryLook,style=0){
  const buf=await packet(id,lite)
  const [offset,radius,frontRadius,rear,front,tail]=new Float32Array(buf,4,6)
  const spec=vehicles.get(id)
  const last=skipGroup(buf,skipGroup(buf,28))
  const table=spec?.bike?[]:partTable(buf,last)
  const skip=table.filter(([tag])=>tag<32&&!(look>>tag&1)).map(t=>[t[1],t[2]])
  const pieces=table.filter(([tag])=>tag>=100).map(([tag,a,b])=>[tag-100,a,b])
  const [body,next]=groupAt(buf,28,skip)
  let [wheel,end]=groupAt(buf,next),rim=spec?.rim
  const label=localVehicles[id-3]??lineup[id]?.name
  if(spec?.bike)return motoData({id:kitOf(id),variant:id,label,lite,offset:0,radius,frontRadius,rear,front,tail,
    rim,look,style:0,bike:true,body,wheel},buf,end,groupAt)
  if(style&&spec||style&&id<3){
    const custom=await styledWheel(style,lite,radius)
    wheel.dispose()
    wheel=custom.wheel;rim=custom.rim
  }
  return prepareCalipers({id:kitOf(id),variant:id,label,lite,offset,radius,frontRadius,rear,front,tail,
    rim,look,style,pieces:pieces.length?pieces:undefined,body,wheel})
}
const vertexShader=/*glsl*/`
varying vec3 vLocal,vWorld,vNormal,vFace;
varying vec2 vFinish;
attribute vec2 finish;
#ifndef LITE
uniform vec3 playerDir,playerPos;
#endif
${rollingVertex}
void main(){
  vLocal=position;
  vFace=normal;
  vNormal=mat3(modelMatrix)*normal;
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  wheelFrame(vWorld);
  vFinish=finish*vec2(1.,1./255.);
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`
const fragmentShader=/*glsl*/`
${liveryShader}
uniform vec3 paintRGB,tunnelHue;
uniform float odometer,damp,rain;
uniform sampler2D beads;
uniform samplerCube probe;
uniform float brake, lamps, interiorShade, reverse;
#ifdef LITE
uniform vec4 mirrorLamps;
#endif
#ifndef LITE
uniform vec4 coatState;
uniform float surfaceTag;
uniform vec3 sillState;
#endif
varying vec3 vLocal,vWorld,vNormal,vFace;
varying vec2 vFinish;
${rollingFragment}
${glazing}
float pow5(float t){float q=t*t;return q*q*t;}
vec3 finishColor(int m){
  if(m==0)return paintRGB;
  if(m==1)return vec3(.025,.038,.049);
  if(m==2)return vec3(.032,.035,.042);
  if(m==3)return vec3(.021,.022,.026);
  if(m==4)return vec3(.38,.395,.427);
  if(m==5)return vec3(.58,.584,.589);
  if(m==6)return vec3(.072,.071,.074);
  if(m==7)return vec3(.39,.009,.023);
  if(m==8 || m==9)return vec3(.54,.014,.028);
  if(m==10)return vLocal.z< -1.38&&wheelFinish.w<2.5?vec3(.143,.174,.198):vec3(.74,.81,.94);
  if(m==11)return vec3(.91,.891,.813);
  if(m==12)return vec3(.02,.197,.54);
  if(m==13)return vec3(.95,.634,.038);
  if(m==14)return vec3(.053,.056,.064);
  if(m==15)return vWheel.x>=0.&&coachFinish.z>.5?forgedRim(coachFinish.z):vec3(.126,.14,.164);
  if(m==16)return vec3(.74,.053,.015);
  if(m==17)return vec3(.23,.22,.21);
  if(m==18)return vec3(.092,.091,.088);
  if(m==19)return vec3(.018,.021,.023);
  if(m==20)return vec3(.39,.357,.293);
  #ifdef BIKE
  if(m==21)return vec3(.046,.046,.051);
  if(m==22)return vec3(.60,.595,.575);
  if(m==23)return mix(paintRGB,vec3(dot(paintRGB,vec3(.33))),.12)*.82+.018;
  #endif
  return vec3(.11);
}
void main(){
  vec3 P=vWorld,V=normalize(cameraPosition-P);
  vec3 N=normalize(vNormal);
  if(dot(N,V)<0.)N*=-1.;
  float occ=vFinish.y;
  int m=int(vFinish.x+.5);
  #if defined(BIKE)&&!defined(LITE)
  // The rider's parts have their own origins: measure height on the road.
  float tall=vWorld.y-playerPos.y;
  #else
  float tall=vLocal.y;
  #endif
  vec3 base=finishColor(m);
  #ifdef LITE
    // The light forging uses a single strip across the spoke instead
    // of separate machined and painted faces. Keep the steel disc bare.
    if(vWheel.x>=0.&&coachFinish.z>.5&&(m==4||(m==17&&vLocal.x>.1)))
      base=mix(base,forgedRim(coachFinish.z),.59);
  #endif
  if(m==0&&coachFinish.x>.5)base=racingPaint(base,vLocal);
  float satin=float(m==0&&coachFinish.y==1.);
  float nacre=float(m==0&&coachFinish.y==2.);
  float clear=float(m==0||m==1||m==2||m==7||m==14);
  float metal=float(m==4||m==5||m==15||m==17);
#ifndef LITE
  if(vWheel.x>=0.){
    // Keep an anodised finish on the Strale spokes and Falco centre lock.
    // A selected wheel colour also tints the machined flats between the
    // boss and the turned lip, leaving the hardware in its native finish.
    if(m==13||m==16)metal=.59;
    if(coachFinish.z>.5&&(m==13||m==4||(m==17&&vLocal.x>.1))){
      float rr=dot(vLocal.yz,vLocal.yz);
      if(rr>.00436&&rr<sq(wheelFinish.x-.011))
        base=mix(forgedRim(coachFinish.z),vec3(.649,.668,.691),.178);
    }
  }
#endif
  float matte=float(m==3||m==6||m==11||m==12||m>=18);
  float shade=surfaceLight(P,N);
  vec3 H=normalize(V+sun);
  float sparkle=0.,drip=0.,film=0.,streak=0.;
  float varnish=float(m==0);
  float glass=float(m==1);
  vec3 microN=N;
#ifdef LITE
  // The main pass can resolve droplets on a car one lane away. Read
  // the existing capillary field once, fading out before it aliases.
  // Explicit LOD keeps silhouettes and the edges of paint decals stable.
  vec3 range=P-cameraPosition;
  float dist2=dot(range,range);
  if(passId<.5&&dist2<196.&&(m==0||m==1)){
    vec3 axis=abs(vFace);
    vec2 tex=axis.y>max(axis.x,axis.z)?vLocal.xz:axis.x>axis.z?vLocal.zy:vLocal.xy;
    float closeUp=1.-smoothstep(42.,196.,dist2);
    vec4 d=textureLod(beads,tex*.672,.5*log2(max(1.,dist2)));
    float moisture=sat(.78*damp+.54*rain);
    drip=closeUp*moisture*smoothstep(.183,.75,d.b);
    vec3 tangent=cross(N,abs(N.y)<.8?vec3(0,1,0):vec3(0,0,1));
    vec2 slope=(d.rg-.5)*(.762*drip);
    N=normalize(N+tangent*slope.x+cross(N,tangent)*slope.y);
    base*=1.+closeUp*(d.a-.5)*.084-.092*drip;
    sparkle=.026*drip*(.32+.68*shade);
  }
#else
  vec3 axis=abs(normalize(vFace));
  vec2 tex=vLocal.xy;
  if(axis.y>max(axis.x,axis.z))tex=vLocal.xz;
  else if(axis.x>axis.z)tex=vLocal.zy;
  // The capillary field is in metres. Only a few millimetre-size drops
  // should stay resolved when the side panels fill the frame. Let the
  // smaller ones join the varnish at their actual projected pixel size.
  vec4 d=texture2D(beads,tex*.899,-.096);
  vec4 textureGrain=texture2D(fields,tex*vec2(1.82,.74)+.235);
  vec4 splatter=texture2D(fields,tex*vec2(6.94,1.58));
  float noise=d.a-.5;
  float layer=smoothstep(.03,.46,N.y+.16);
  float drops=smoothstep(.082,.637,d.b)*smoothstep(.067,.81,d.b*2.04);
  float buildup=clamp(.188+textureGrain.g+.33*splatter.r,.251,1.);
  float moisture=coatState.x;
  float stream=coatState.w;
  float beadRoof=1.-smoothstep(.76,1.35,vLocal.y)*.276*sillState.z;
  float moving=stream*glass*smoothstep(.193,.747,splatter.g)*smoothstep(.29,.571,textureGrain.r);
  float cling=(.521+.469*layer)*(.862+.138*textureGrain.r)-.089*glass;
  drip=min(.934,drops*moisture*clear*cling*buildup*beadRoof+.115*moving);
  vec3 Tn=normalize(cross(N,abs(N.y)<.8?vec3(0,1,0):vec3(0,0,1)));
  vec3 B=cross(N,Tn);
  vec2 slope=(d.rg-.5);
  vec2 warp=slope*drip*1.574;
  float nlBase=max(0.,dot(H,N));
  microN=normalize(N+warp.x*Tn+warp.y*B);
  vec2 peel=(textureGrain.rb-.5)*.0046+vec2(noise,-noise)*.0071;
  N=normalize(N+(peel.x*Tn+peel.y*B)*varnish);
  float dirtMask=(1.-smoothstep(.15,.83,tall+textureGrain.r*.127))*(.5+.5*axis.z);
  film=smoothstep(.32,.731,textureGrain.b*.46+splatter.g*.64+noise*.741)*dirtMask;
  streak=smoothstep(.348,.76,textureGrain.r*.57+splatter.g*.78)*dirtMask;
  base*=1.+noise*(.068+.12*float(m==6))-.041*drip;
  if(m==14){
    vec2 weave=tex*172.;
    vec2 a=fract(weave),k=floor(weave);
    float strand=mod(k.x+k.y,2.)<.5?a.x:a.y;
    base*=.98+.263*strand-.308*strand*strand*strand;
  }
  sparkle=(.43*pow(nlBase,112.)+.026)*noise*clear;
#endif
  float nv=sat(dot(N,V)),nl=max(0.,dot(N,sun));
  float f=pow5(1.-nv);
  vec3 R=reflect(-V,N);
  float blur=m==6||m==3||m>=18?3.5:m==15?1.64:m==0?.07+3.26*satin:0.;
#ifndef LITE
  if(vWheel.x>=0.&&metal>.5){
    float grain=m==17&&vLocal.x<.051?3.73:.92;
    blur=max(blur,grain+1.41*vWheel.x);
  }
#endif
  // The interference tint of pearl is strongest on grazing panels.
  if(nacre>.5){
    base+=mix(vec3(.016,.004,-.011),vec3(.049,.109,.19),pow(1.-nv,1.56))*(.673+nl*.327);
    sparkle*=2.373;
  }
  // The hero paint sees a parallax-corrected reflection at body height.
  // High angles intersect the canopy, shallow angles meet the verge.
#ifndef LITE
  vec3 pole=playerPos+vec3(0.,1.224,0.);
  vec3 relief=P-pole;
  vec3 shell=vec3(9.2,12.7,14.);
  vec3 reach=(shell-sign(R)*relief)/max(vec3(.003),abs(R));
  float hit=min(min(reach.x,reach.y),reach.z);
  vec3 ref=normalize(relief*.72+R*max(3.,hit));
#else
  vec3 ref=R;
#endif
  vec3 env=textureCube(probe,ref,blur).rgb;
  float envY=dot(env,vec3(.317,.569,.114));
  // Clearcoat reflects light independently from the coloured layer below it.
  float spec=.041+.20*clear+.508*metal;
  if(m==0)spec=.306+.057*damp-.158*satin+.031*nacre;
  if(m==1)spec=.591;
#ifndef LITE
  // Only the four bonded window groups. The headlight lenses and
  // reversing camera use the same material tag beyond these limits.
  #ifdef BIKE
  bool windowPane=false;
  #else
  bool windowPane=m==1&&vLocal.y>.73&&vLocal.z> -1.32&&vLocal.z<1.69;
  float transmission=1.;
  if(windowPane){
    // Measure against the side rail in rest space. Denting the glass
    // changes specular normals while its tint stays with the pane.
    float door=step(cabinRail.x-.102,abs(vLocal.x)+cabinRail.y*(vLocal.y-1.));
    float rear=(1.-door)*step(.30,vLocal.z);
    transmission=.735-.102*door-.082*rear;
    spec=.151+.026*damp+.052*door+.015*rear;
  }
  #endif
#endif
  if(m==5)spec=.836;
  if(m==7)spec=.176;
  float coat=mix(spec,1.-matte*.79,f);
  vec3 ambient=ambientLight(N,P)*(1.-.081*forest);
  float ndh=sat(dot(N,H));
  vec3 lit=base*(ambient+keyLight*nl*shade);
  if(m==0)lit*=.673+.246*nv+.148*nl;
  vec3 reflection=max(vec3(.0),(env-.227)*1.266+.217)*(1.09+.227*f);
  vec3 color=lit*(1.-.59*coat)+reflection*coat;
#ifndef LITE
  #ifndef BIKE
  if(windowPane)color=mix(cabinView(vLocal,V,reflection,shade)*transmission,
                          reflection*vec3(.923,.968,1.),coat);
  #endif
#endif
  color+=sparkle;
  // A highlight narrower than one pixel can flash between the two
  // sides of a low-resolution crease. Broaden it and preserve its energy.
  vec2 focus=vec2(1.);
  #ifdef LITE
    vec3 span=fwidth(N);
    focus=1./(1.+vec2(523.,2450.)*min(.022,.066*dot(span,span)));
  #else
    if(vWheel.x>=0.){
      vec3 span=fwidth(N);
      float spread=.061*dot(span,span)+.0041*vWheel.x;
      focus=1./(1.+vec2(523.,2450.)*min(.029,spread));
    }
  #endif
  float gloss=pow(ndh,523.*focus.x)*1.17*focus.x+pow(ndh,2450.*focus.y)*4.6*focus.y;
  color+=keyLight*shade*spec*(pow(ndh,38.)*(.23+.872*satin)+gloss*(1.-satin*.957));
  if(under>.01){
    // Pairs of ceiling lights above the lane at eight-metre intervals.
    float station=odometer+dot(P-playerPos,playerDir);
    float beam=.5-.5*cos(station*.7853981634);
    vec3 shine=tunnelHue*under;
    float up=sat(N.y*.59+.35);
    color+=shine*base*(.285+.456*beam)*(.37+.72*up);
    float reflY=max(.035,R.y);
    vec3 spot=P+R*((6.28+playerPos.y-P.y)/reflY);
    float x=abs(dot(spot-playerPos,vec3(-playerDir.z,0.,playerDir.x)));
    float t=odometer+dot(spot-playerPos,playerDir);
    float edge=abs(mod(t,8.)-4.);
    float soft=exp(-abs(x-2.42)*2.454-max(0.,edge-1.)*1.477);
    color+=shine*soft*coat*smoothstep(.11,.384,R.y)*1.61;
  }
#ifndef LITE
  vec3 wet=textureLod(probe,reflect(-V,microN),.87).rgb;
  float keySpec=pow(sat(dot(microN,H)),88.)*shade;
  float beadGlint=pow(sat(dot(microN,normalize(vec3(-.69,.67,.316)))),13.);
  // A low-angle bead picks up the sky, but its centre still carries
  // the pigment of the door beneath the water. Use the same key shadow.
  vec3 meniscus=wet*(.237+f*.388)+keyLight*(1.576*keySpec+.154*beadGlint);
  color=mix(color,color*(.654-.152*f)+meniscus,drip);
  float right=smoothstep(-.4,.4,vLocal.x);
  float dirt=mix(coatState.y,coatState.z,right);
  float caked=mix(sillState.x,sillState.y,right);
  float low=1.-smoothstep(.08,.51,tall);
  float flung=1.-smoothstep(.043,.548,abs(abs(vLocal.x)-.866));
  float trail=smoothstep(-1.35,.76,vLocal.z)*flung+.22*low;
  float mineral=smoothstep(.362,.576,.54*textureGrain.g+.57*splatter.r-.14*noise);
  float veil=(.183+.624*dirt)*film+(.064+.469*dirt)*streak;
  float grains=(.411+trail)*(.34*dirt+.829*caked)*mineral*dirtMask;
  float mud=min(.91,veil+grains)*sat(varnish+.322*matte+.123*metal);
  vec3 earth=mix(vec3(.352,.297,.226),vec3(.165,.132,.102),sat(moisture*.87+stream*.33));
  earth*=.497+envY*.54+nl*shade*.68;
  color=mix(color,earth,mud);
#endif
  color*=mix(.088,1.,pow(occ,.907));
  if(vWheel.x>=0.)color=rollingSurface(color,m,ambient,reflection,shade);
  else color*=mix(.59,1.,smoothstep(.0,.47,tall+float(m==6||m==15||m==4)*.3));
#ifndef LITE
  #ifndef BIKE
  if(m==3&&vWheel.x<0.)color=archLiner(color,ambient);
  #endif
#endif
  color*=interiorShade;
  if(m==4||m==5)color+=ambient*.147*occ*(1.-max(vWheel.x,0.)*.83);
  if(m==11)color+=base*.224*occ;
  if(vHeat>.0001){
    float patina=.943+.057*cos(length(vLocal.yz)*989.);
    float t=vHeat*patina;
    color+=vec3(1.48*t,.686*t*t,.113*t*t*t);
  }
  if(m==9)color+=vec3(1.,.139,.074)*(1.34+brake*1.56);
  if(m==8)color+=vec3(1.,.073,.04)*(.16+brake*2.7);
  // The headlamp has a dark convex lens over a reflective cup. Only
  // the small focal image and light pipes are tagged as emitters.
  if(m==1&&wheelFinish.w<2.5&&vLocal.z< -1.54&&abs(vLocal.x)>.38&&vLocal.y>.53){
    // Thin optical coating on the glass, violet at the outer edge.
    // Lens normals are in the original frame, even after panel damage.
    vec3 n=normalize(vFace);
    vec3 axis=normalize(vec3(.076*sign(vLocal.x),wheelFinish.w>1.5?.21:.285,-1.));
    float incidence=sat(dot(n,axis));
    float caustic=smoothstep(.937,.999,incidence)*smoothstep(.59,.98,nv);
    float rim=1.-smoothstep(.73,.88,incidence);
    vec3 tint=wheelFinish.w>1.5?vec3(.219,.185,.126):vec3(.074,.173,.266);
    color=color*(.591+.25*f)+(.061+.219*rim)*vec3(.41,.44,.68)*occ;
    color+=tint*(.48+1.69*lamps)*caustic;
  }
  if(m==10){
    if(vLocal.z< -1.38&&wheelFinish.w<2.5){
      // Narrow forward lobe, a slower roll-off on a raised lamp at
      // oblique angles. Keep the glass edges beneath the white point.
      bool classic=wheelFinish.w>1.5;
      vec3 bulb=classic?vec3(1.,.823,.614):vec3(.766,.891,1.);
      float lobe=nv*nv;
      float flux=(.514+.52*lobe+.452*lobe*lobe)*(.86+lamps*1.89);
      flux*=mix(.67,1.,occ);
      if(vLocal.y<.53)flux*=classic?.533:.762;
      color=.676*min(color,vec3(.53))+bulb*flux/(.89+.604*flux);
    }else{
      color+=vec3(.78,.89,1.)*(vLocal.z>.7?(.08+reverse*1.56):(.76+1.23*lamps));
    }
  }
  // Surface tag in alpha permits a sharp player silhouette in the shutter pass.
  #ifdef LITE
    if(m>=7&&m<=10){
      vec2 pair=vLocal.z<0.?mirrorLamps.xy:mirrorLamps.zw;
      float power=mix(pair.x,pair.y,smoothstep(-.167,.167,vLocal.x));
      color*=mix(.095,1.,power);
    }
    float tag=.78;
  #else
    float tag=surfaceTag;
  #endif
  if(m==9 || (m==8 && brake>.1)) tag+=.116;
  gl_FragColor=vec4(aerial(color,P),tag);
}`
export class Motor extends T.Group{
  constructor(data,common,lib,tint,sharedLayout){
    super()
    this.data=data
    const uniforms=this.params={...common,paintRGB:{value:paint(tint)},brake:{value:0},lamps:{value:0},reverse:{value:0},interiorShade:{value:1}}
    uniforms.coachFinish={value:new T.Vector4(0,0,0,data.id)}
    if(data.lite)uniforms.mirrorLamps={value:new T.Vector4(1,1,1,1)}
    if(!data.lite){
      uniforms.surfaceTag={value:.04}
      uniforms.coatState={value:new T.Vector4(.85,.044,.044,.174)}
      uniforms.sillState={value:new T.Vector3(.018,.018,0)}
      if(!data.bike)this.updateCabin=attachCabin(uniforms,data.id,vehicles.get(data.variant)?.glass)
    }
    this.updateRolling=attachRolling(this)
    this.material=new T.ShaderMaterial({vertexShader,fragmentShader:lib+fragmentShader,uniforms,
      side:T.DoubleSide,defines:{...data.lite&&{LITE:1},...data.bike&&{BIKE:1}}})
    this.shell=new T.Mesh(data.body,this.material)
    this.shell.name=data.label??lineup[data.id].name
    this.add(this.shell)
    if(data.bike){this.moto=new Moto(this);return}
    this.rims=[]
    for(const z of [data.rear,data.front]) for(const s of [-1,1]){
      const r=z>0?data.radius:data.frontRadius
      const obj=new T.Mesh(data.wheel,this.material)
      obj.position.set(s*data.offset,r,z)
      obj.userData.radius=r
      obj.userData.rideOffset=0
      obj.userData.hubShift=0
      obj.scale.set(s,r/data.radius,s*r/data.radius)
      if(data.lite)obj.rotation.order='YXZ'
      else setupArm(obj)
      this.rims.push(obj)
      this.add(obj)
    }
    this.updateCalipers=attachCalipers(this)
    this.updateAero=attachAero(this,sharedLayout)
    this.updateFlex=attachFlex(this)
  }
  setPaint(tint){this.params.paintRGB.value.copy(paint(tint));this.partnerTint=undefined}
  setDesign(order){
    const [livery,clearcoat,rims]=designFor(order)
    this.params.coachFinish.value.set(livery,clearcoat,rims,this.data.id)
  }
  poseTraffic(t,lamps,shutter=false){
    // Pooled cars may have come straight from a race or a different
    // starting slot. Reset the design in place without touching player
    // paint orders, damage uniforms or the common road materials.
    const design=t.remote?t.design:gridDesign(t.grid)
    if(t.remote&&t.tint!==this.partnerTint){
      this.setPaint(t.tint)
      this.partnerTint=t.tint
    }
    if(this.data.lite||t.remote)this.params.coachFinish.value.set(design[0],design[1],design[2],this.data.id)
    if(this.moto)this.moto.ride(t)
    else selectRims(this)
    // Competitors have real axle speeds and suspension, unlike the
    // kinematic village traffic. Beyond the timing line race.js keeps
    // distance moving but stops advancing their wheel phase.
    const coast=t.finished?Math.max(0,t.d-LENGTH):0
    const rear=t.rearWheel==null?t.travel/this.data.radius:t.rearWheel+coast/this.data.radius
    const front=t.frontWheel==null?t.travel/this.data.frontRadius:t.frontWheel+coast/this.data.frontRadius
    this.pose(rear,t.steer||0,t.pitch||0,t.roll||0,t.heave||0,
      t.brakeLight??t.brake??0,lamps,t.reverseLight,front,t.visualRide??t.ride,shutter?t:null)
  }
  pose(rollRad,steer,pitch,roll,heave,brake,light,reverse=0,frontRad=rollRad,ride=null,shutter=null){
    this.updateRolling(ride,shutter)
    this.params.brake.value=brake
    this.params.lamps.value=light
    this.params.reverse.value=reverse?1:0
    if(this.moto){this.moto.pose(rollRad,steer,pitch,heave,frontRad,ride);return}
    const turn=ride?Math.tan(steer):0
    const rack=turn*this.data.offset/(this.data.rear-this.data.front)
    for(let i=0;i<4;i++){
      const wheel=this.rims[i]
      wheel.rotation.x=i>1?-frontRad:-rollRad
      // Wheel models are ordered rear first. Each wheel follows the
      // filtered road contact, independent of any permanently bent upright.
      const hub=wheel.userData,contact=ride?.wheels[(i+2)%4]
      hub.rideOffset=contact?.travel??0
      wheel.position.y=hub.radius+hub.rideOffset+hub.hubShift
      // The inner wheel runs on a tighter circle than the outer one.
      if(i>1)wheel.rotation.y=ride?-Math.atan(turn/(1+(i===2?1:-1)*rack)):-steer
      if(hub.arm)moveArm(wheel,pitch,roll,heave,contact)
    }
    this.updateCalipers?.()
    this.updateFlex?.(ride)
    this.updateCabin?.(steer,pitch,roll)
    this.shell.rotation.set(pitch,0,roll)
    this.shell.position.y=heave+(this.drop||0)
  }
}
