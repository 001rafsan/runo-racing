// The models a land can call for. Only those on its list are built, in the
// same order on the scenery worker and on the display thread.
import {land} from './pick.js'
import {basics} from './kit.js'
import {hills} from './kit-hills.js'
import {japan} from './kit-japan.js'
import {port} from './kit-port.js'
import {tide} from './kit-tide.js'
import {city} from './kit-city.js'

const all={...basics,...hills,...japan,...port,...tide,...city}
const road=['lampTwin','lampLeft','km','gantryA','gantryB','gantryC','gantryD','gantryE','archStart','archEnd','barrier','boardA','boardB','boardC','pole']
const bengal=['palmA','palmB','betel','banana','bamboo','tinA','tinB','thatch','hay','mosque','shops','nouka','trawler','people','peopleB','rickshaw']
const town=['flatsA','flatsB','flatsC','flatsD','flatsE','towerA']
const lists={
  delta:Object.keys(basics),
  tea:[...road,...bengal,...town,...Object.keys(hills)],
  alp:[...road,'bamboo','towerA',...Object.keys(japan)],
  port:[...road,...bengal,...town,...Object.keys(port),'skyA','skyB','skyC','jet','autos','busesA','busesB'],
  tide:[...road,...bengal,...town,...Object.keys(tide),'launch','boxShipA','bulkShipA','bulkShipB','moonBoatA','moonBoatB','craneB','stackB'],
  city:[...road,...bengal,...town,...Object.keys(city),'launch','dredger','quay','shed']
}
export const kinds=land?lists[land.terrain]:Object.keys(basics)
export const catalogue=Object.fromEntries(kinds.map(k=>[k,all[k]]))
export const kindOf=Object.fromEntries(kinds.map((k,i)=>[k,i]))
