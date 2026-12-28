// Buildings that stand apart from the road. Their meshes were modelled for
// another valley, so each keeps its distance from the road here: metres along
// it, metres aside, and the heading of the road its front was turned to.
import {heading,roadPoint} from './route.js'
const stand=(d,l,was)=>{
  const p=roadPoint(d),a=heading(d)
  return {x:p.x+l*Math.cos(a),z:p.z+l*Math.sin(a),turn:was-a}
}
export const fort=stand(3283.8,-127.9,0.134736)
export const quay=stand(8919,-108.7,0.295700)
export const dome=stand(18234,-20.4,0.317231)
export const lift=stand(17242,0,-0.255806)
// Across the rope: trees keep out of the gondolas' way.
const across=.279279-lift.turn
export const besideRope=p=>Math.abs((p.x-lift.x)*Math.cos(across)+(p.z-lift.z)*Math.sin(across))
