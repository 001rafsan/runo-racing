// Which road is being built. The page sets globalThis.riderMap before it
// loads the engine; a scenery worker is started under the name of the road.
// Changed for RUNO Racing: circuits of our own, unrolled lap by lap.
import {unroll} from './loop.js'
import {dhaka} from './ring-dhaka.js'
import {japan} from './ring-japan.js'
import {sylhet} from './ring-sylhet.js'

const rings=[dhaka,japan,sylhet]
// The build replaces this word: every road has its own copy of the engine.
const fixed=/*road*/null
function wanted(){
  if(fixed)return fixed
  if(globalThis.riderMap)return globalThis.riderMap
  const name=typeof document!=='undefined'||typeof self==='undefined'?'':self.name
  return typeof name==='string'&&name.startsWith('rider:')?name.slice(6):null
}
const chosen=rings.find(v=>v.id===wanted())
export const land=chosen?unroll(chosen):null
