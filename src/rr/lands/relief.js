// Natural ground of each kind of country, in world metres. The sea and
// every river surface lie at zero. Nothing here knows about the road.
import {noise,smooth,mix} from '../maths.js'

const {abs,max,min,pow}=Math

// Homesteads stand on raised ground among their own trees, in clusters
// that follow the old levees. One field for the soil, the trees, the
// houses and the far canopy, so a village is the same thing everywhere.
export function homestead(x,z){
  const a=noise(x*.00242+7.3,z*.00242-3.1),b=noise(x*.0081-11.7,z*.0081+5.2)
  return a*.74+b*.52
}
function delta(x,z,riverBank,land){
  const {edge,river,off,run}=riverBank(x,z)
  const h=land.plain+.21*noise(x*.0047,z*.0047)+.06*noise(x*.061,z*.057)
  const home=smooth(.29,.41,homestead(x,z))
  let y=h+home*(.92+.2*noise(x*.041,z*.041))
  // Ponds dug for the soil of the mounds, square-ish and near the houses.
  const pond=noise(x*.0137+61,z*.0137-23)+.24*noise(x*.034,z*.034+8)
  y=mix(y,-1.2,smooth(.585,.64,pond)*(1-.62*home))
  if(!river||edge>70)return y
  const levee=.85*smooth(64,16,edge)*smooth(1,16,edge)
  y=mix(y,land.plain+.4+levee,smooth(60,20,edge))
  if(edge>7)return y
  return mix(y,bed(river,off,run),smooth(7,-13,edge))
}
function bed(river,off,run){
  let deep=-river.depth
  if(river.chars){
    // Sand banks that the monsoon moves about, bare or with kash grass.
    const c=noise(run*.00115+4.7,off*.0027+2.2)+.34*noise(run*.0053,off*.011-6)
    const shoal=smooth(.33,.56,c)*smooth(120,420,river.width*.5-abs(off))
    deep=mix(deep,1.15+.5*noise(run*.012,off*.017),shoal)
  }
  return deep
}
// Basins the survey asks for, in world metres: [x,z,radius,height,how flat].
let hollows=[]
export const setHollows=list=>{hollows=list}
function hollow(x,z,y){
  for(const [X,Z,r,h,flat] of hollows){
    const dx=x-X,dz=z-Z,q=dx*dx+dz*dz
    if(q<r*r)y+=(h+(y-h)*(1-flat)-y)*(1-smooth(r*.5,r,Math.sqrt(q)))
  }
  return y
}
// Hills come down to a river over a flood plain of their own.
function valley(y,{edge,river,off,run},wide,flat){
  if(!river||edge>wide)return y
  y=mix(y,flat+.4*noise(run*.02,off*.02),smooth(wide,wide*.22,edge))
  return edge>7?y:mix(y,bed(river,off,run),smooth(7,-13,edge))
}
// Low round tilas with tea on them, paddy and streams between.
function tea(x,z,riverBank){
  const broad=noise(x*.00071+3.1,z*.00071-8.4)
  const n=noise(x*.0037+1.4,z*.0037)+.34*noise(x*.0089+9,z*.0089-4)
  let y=11+7*broad+25*smooth(-.16,.80,n)
  y+=1.2*noise(x*.027,z*.027)+.2*noise(x*.093,z*.093)
  return valley(y,riverBank(x,z),230,2.6)
}
// Steep wooded mountains: long ridges, side spurs and narrow valleys.
function alp(x,z,riverBank,land){
  const wx=x+90*noise(x*.0011,z*.0011+40),wz=z+90*noise(x*.0011+70,z*.0011)
  const big=noise(wx*.00047+1.7,wz*.00047+6.2),ridge=1-abs(noise(wx*.00125-4,wz*.00125+2.2))*1.9
  const spur=1-abs(noise(wx*.0037+8,wz*.0037-1))*2
  let y=58+44*big+46*max(-.4,ridge)*(.7+.5*big)+15*spur+4.4*noise(x*.0131,z*.0131)+1.1*noise(x*.047,z*.047)
  y=hollow(x,z,max(5+2*noise(x*.01,z*.01),y))
  return valley(y,riverBank(x,z),land.shoreWide??300,3.4)
}
// A plain by the sea with a broken line of green hills behind it.
function port(x,z,riverBank){
  const water=riverBank(x,z),inland=water.river?water.edge:3000
  const n=noise(x*.0029+2.2,z*.0029+7)+.4*noise(x*.0079-3,z*.0079)
  let y=3.1+.35*noise(x*.011,z*.011)+.08*noise(x*.07,z*.07)
  const far=water.river&&!water.river.lake?smooth(420,1100,inland):1
  y+=36*smooth(-.05,.80,n)*far
  y+=.9*noise(x*.031,z*.031)*far
  y=hollow(x,z,y)
  if(water.river?.sea){
    // Sand, then mud, sliding under very shallow water.
    if(water.edge<46)y=mix(y,1.05+.12*noise(x*.05,z*.05),smooth(46,22,water.edge))
    return water.edge>8?y:mix(y,-water.river.depth*smooth(-4,-170,water.edge)-.6,smooth(8,-14,water.edge))
  }
  if(water.river?.quay)return water.edge>30?mix(3.1,y,smooth(30,260,water.edge)):water.edge>1?3.1:mix(-water.river.depth,3.1,smooth(-3,1,water.edge))
  return valley(y,water,water.river?.lake?60:130,2.4)
}
// Tidal forest: mud a metre above the water, cut by creeks that branch.
export function creek(x,z){
  const wx=x+46*noise(x*.0043,z*.0043+9),wz=z+46*noise(x*.0043+31,z*.0043)
  const a=1-abs(noise(wx*.0016+3,wz*.0016-5))*2.1,b=1-abs(noise(wx*.0049-8,wz*.0049+2))*2.4
  return max(smooth(.92,.975,a),smooth(.945,.985,b)*smooth(.45,.8,a))
}
function tide(x,z,riverBank,land){
  let y=land.plain+.22*noise(x*.006,z*.006)+.10*noise(x*.053,z*.053)
  y=mix(y,-2.6,creek(x,z)*(land.creekage??1))
  return valley(y,riverBank(x,z),40,land.plain+.3)
}
// Built-up land with lakes left between the blocks.
function city(x,z,riverBank,land){
  let y=land.plain+.14*noise(x*.006,z*.006)
  const lake=noise(x*.0036+11,z*.0036-27)+.2*noise(x*.011,z*.011)
  y=hollow(x,z,mix(y,-2.2,smooth(.56,.60,lake)))
  const water=riverBank(x,z)
  if(water.river?.quay)return water.edge>30?mix(3.1,y,smooth(30,90,water.edge)):water.edge>1?3.1:mix(-water.river.depth,3.1,smooth(-3,1,water.edge))
  return valley(y,riverBank(x,z),50,land.plain)
}
export const reliefs={delta,tea,alp,port,tide,city}
export const banks={delta:{fill:.5,cut:.8},tea:{fill:.62,cut:1.05},alp:{fill:.95,cut:1.7},port:{fill:.5,cut:.95},tide:{fill:.5,cut:.8},city:{fill:.6,cut:.9}}

// How wooded a place is. Trees stand above .27 to .43.
export const woods={
  delta:homestead,
  tea:(x,z)=>.08+.62*noise(x*.0013+21,z*.0013+3)+.22*noise(x*.0067,z*.0067+13),
  alp:(x,z)=>.50+.34*noise(x*.0019+2,z*.0019-31)+.16*noise(x*.011,z*.011),
  port:(x,z)=>.10+.50*noise(x*.0021+4,z*.0021+18)+.25*noise(x*.0081,z*.0081),
  tide:(x,z)=>.10+.30*noise(x*.0023+14,z*.0023)+.16*noise(x*.0091,z*.0091),
  city:(x,z)=>.02+.42*noise(x*.0043+5,z*.0043)+.2*noise(x*.013,z*.013)
}
// Worked land: tea on the slopes, rice terraces, shrimp ponds.
export const crops={
  delta:null,
  tea:(x,z)=>smooth(-.42,-.22,noise(x*.0011-6,z*.0011+2)+.3*noise(x*.0051,z*.0051)),
  alp:(x,z)=>smooth(.44,.56,noise(x*.0012+31,z*.0012+8)+.12*noise(x*.009,z*.009)),
  port:null,
  tide:null,
  city:null
}
