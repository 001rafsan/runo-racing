// Turns the arrays of a Form into a mesh, on whichever thread needs one.
import * as T from 'three'

// Distances from the centreline at which the ground beside the road is
// triangulated. The right side of a twin road has its own list.
export const landCuts=[8.485,8.79,9.4,10.1,11.3,13.2,15.8,19,22.5,26.5,31,36.5,43,51,60,71,84,99,117,138,163,190,222,260,305,360,420,492]
export const twinCuts=[8.485,8.79,9.4,10.4,11.8,12.9,13.17,13.35,22,30.6,30.84,31.36,32.2,33.6,35.6,38.2,41.4,45,50,56.5,64,74,86,101,119,140,165,192,224,262,307,362,422,492]

export function formGeometry(packet){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(packet.position,3))
  g.setAttribute('normal',new T.BufferAttribute(packet.normal,4,true))
  g.setAttribute('tint',new T.BufferAttribute(packet.tint,4,true))
  g.setAttribute('finish',new T.BufferAttribute(packet.finish,3))
  g.setIndex(new T.BufferAttribute(packet.index,1))
  g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(packet.center),packet.radius)
  return g
}
export function worksMesh(packet,material){
  const mesh=new T.Mesh(formGeometry(packet),material)
  mesh.name='works'
  mesh.userData.own=true
  mesh.layers.set(0)
  mesh.renderOrder=1
  return mesh
}
