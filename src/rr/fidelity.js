// Budgets expressed in world space. Only pixel density responds to frame
// time: the view of a hillside must not change when the GPU gets busy.
function preset(label,scale,pixels,mirror,probe,air,shadow,density,ahead,back,forest,crown,limbs,stone,verge){
  const road=Math.ceil(ahead/80)
  const rear=Math.ceil(back/80)
  const sight=Math.round(ahead*.908)
  return Object.freeze({label,scale,pixels,mirror,probe,air,shadow,density,ahead,back,forest,crown,limbs,stone,verge,road,rear,sight})
}
export const profiles=Object.freeze([
  //             size   pixel cap  road  cube air   sun   near    road rear wood 3D  forks rock plant
  preset('Auto',   0,    4020000, 0,     384,0,    0,     1.12,   1120,560, 960, 86,26.0,240,  1.45),
  preset('Low',    .74,  1630000, .344,  192,.72,  1280,  .68,    774,467, 568, 43,13.2,127,   .81),
  preset('Medium', .935, 2560000, .52,   256,.95,  2048,  .96,    960,480, 780, 68,19.5,196,  1.22),
  // High delivers full native resolution, crisp shadows and rich reflections.
  preset('High',   1,    4480000, .70,   384,1.06, 2560,  1.08,  1120,560, 960, 86,26.0,240,  1.45),
  preset('X-High', 1.08, 5600000, .80,   448,1.18, 3200,  1.24,  1280,640,1110,108,33.0,295,  1.66),
  preset('Ultra',  1.17, 7200000, .92,   512,1.32, 4096,  1.44,  1440,720,1260,132,40.0,350,  1.92)
])
// For phones and laptops that cannot hold Low: the same world with a nearer
// horizon, fewer plants away from the road and smaller light maps. It is a
// switch of its own, below the five presets.
export const LIGHT=-1
export const ULTRA=profiles.length-1
export const light=Object.freeze({...preset('Light',1,900000,.25,128,.5,1024,.45,640,390,330,25,6.4,70,.5),lean:true})
// Which budget the settings ask for. Light: 0 leaves it to the game, 1 on, 2 off.
export const chosen=prefs=>prefs.lite===1?LIGHT:prefs.quality
// Auto has already given up every pixel it may and the road still stutters:
// count such stretches. Four in a row are the machine, not a busy corner.
export function strain(count,fps,target,scale,floor){
  return scale<=floor+.001&&fps>0&&fps<target*.62?count+1:0
}
export const TIRED=4
export const viewAt=index=>index===LIGHT?light:profiles[index]||profiles[0]
export const qualityNames=profiles.map(q=>q.label)
export function pixelBudget(index,adaptive,parked,dynamic=index===0){
  const view=viewAt(index)
  const ceiling=view.scale||1
  const driving=dynamic&&!parked
  const scale=driving?Math.min(ceiling,adaptive):ceiling
  let mirrorScale=view.mirror||(scale>.93?.68:.50)
  if(parked&&index!==1&&index!==LIGHT)mirrorScale=Math.max(mirrorScale,.78)
  // A wet road only samples the low frequencies of the reflection.
  // Scale this pass separately while protecting the finest preset at rest.
  if(driving&&scale<1)mirrorScale=Math.min(mirrorScale,.32+scale*.42)
  return {view,scale,mirrorScale,driving}
}

// Limit the offscreen buffers on high-DPI handsets, independently of photo export.
export function renderPixelCap(view,handheld){
  if(handheld&&view===profiles[0])return 1280000
  if(handheld&&view===profiles[1])return 960000
  if(handheld&&view===light)return 600000
  return view.pixels
}

// Preserve automatic scaling when a dense display is already pixel-capped.
// Fixed oversampling stops at the GPU budget even on a large monitor.
export function screenScale(width,height,dpr,scale,maxPixels){
  const limit=Math.sqrt(maxPixels/(width*height))
  return Math.min(dpr*scale,limit*Math.min(1,scale))
}

// World placement, coverage and lens are independent of off-screen buffers.
// The light can cover 76 m with a 30 mm texel while the moving view is
// sub-HD. Changes are amortized at the next complete shadow publication.
export function effectPlan(view,scale,adaptive,exportPixels=0){
  const driven=adaptive&&!exportPixels
  const air=view.air||scale
  const detail=driven?Math.min(air,.545+scale*.471):air
  const atlas=driven&&scale<.88?Math.min(view.shadow,scale<.673?2560:3072):view.shadow
  const paint=driven&&scale<.896?Math.min(view.probe,scale<.673?224:288):view.probe
  return {detail,atlas,paint}
}

// A puddle projects a fixed patch of the world. Distance and rotation
// invalidate that projection ahead of the normal multi-frame cadence.
// Refresh one face of the body probe on a different frame. A shadow
// refresh can borrow the spare slot, unless motion forces a refresh.
export function reflectionSchedule(frame,skip,moving,busy,roadTravel,headingChange,paintTravel,roadAge,paintAge){
  if(!moving)return (Number(!skip||frame%2===0||roadTravel>1.636||headingChange>.072))|
    (Number(paintTravel>.38&&(!skip||frame%2===1||paintTravel>1.795))<<1)
  const road=roadTravel>3.1||headingChange>.052||roadAge>=4||roadAge>=3&&!busy
  const paint=paintTravel>3.77||paintTravel>.62&&(paintAge>=4||paintAge>=2&&!road&&!busy)
  return Number(road)|(Number(paint)<<1)
}
