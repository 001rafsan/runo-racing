// Local road traffic shares the three collision footprints, wheel offsets and
// swept chassis envelopes. Variant determines just the mesh, paint and roof.
// Keep its random stream independent of the traffic and time-trial simulation.
export {localNames as localVehicles} from './stable.js'
import {localNames as localVehicles} from './stable.js'
const localPaint=[
  [0,4,0,5,6,7,3,5], [0,4,4,5,0,6,3,1], [4,4,2,6,1,3,4,4]
]
// The remaining share of the road belongs to our own cars: the classic
// saloon, the Baaz and the new saloon.
export const sports=[11,1,10]
export function variantAt(id,d,direction){
  let x=Math.imul(Math.round(d*8)^(direction>0?0x4ab08325:0x688fd9dd),0x6b43a9b5)
  x=Math.imul(x^x>>>16,0x21f0aaad)
  return (x>>>0)<0xb3333333?id+3:sports[id]
}
export function localTint(id,variant,base){
  return variant<3||variant>5?base:localPaint[id][base]
}
export const fleetKey=t=>t.variant??t.id
// Only the car about to be driven comes first; the rivals follow by name.
export function fetchFleet(load,first=[]){
  return Promise.all(first.map(async i=>[i,await load(i,true)])).then(list=>{
    const fleet=[]
    for(const [i,data] of list)fleet[i]=data
    return fleet
  })
}
