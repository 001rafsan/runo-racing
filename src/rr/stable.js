// The Rafsan Rider garage. Vehicles 0 to 2 are the original coachwork and
// supply the cockpits, crash structure and glass tables. 3 to 5 are the
// ordinary road traffic built on them. Everything from 6 up is new: each
// entry names the donor ("kit") whose interior and damage tables it uses.
// All shapes are our own. Names, plates and badges are invented.
export const lineup=[
  {name:'Chita 6S', year:'2025', type:'Twin-turbo flat six', power:518, weight:1510, speed:305, grip:1.08, edge:.994, tint:0},
  {name:'Baaz R', year:'2026', type:'Naturally aspirated V10', power:702, weight:1430, speed:335, grip:1.16, edge:1.04, tint:1},
  {name:'Bijli 82', year:'1982', type:'Turbocharged V6', power:362, weight:1150, speed:278, grip:.98, edge:.955, tint:3},
]
export const localNames=['Viaggio Livia Turismo','Viaggio Rocca Q4','Viaggio Borgo Furgone']
localNames.forEach((name,i)=>lineup.push({...lineup[i],name,traffic:true}))

// setup: same units as chassis.js. hub: wheel centre, front z, rear z.
// rim: bead radius, half width, repeated spokes. glass: rail and rake as in
// glazing.js. cap: roof, bumper lip, cowl z, cowl y, roof start, roof end,
// tail height, shoulder, sill for the crash hull. voice: engine sound.
const catalog=[
  {id:6,kit:1,voice:1,winged:true,car:{name:'Toofan V10',year:'2026',type:'Naturally aspirated V10',power:770,weight:1402,speed:331,grip:1.18,edge:1.046,tint:8},
    hub:[.893,-1.330,1.300],rim:[.262,.150,10],
    glass:{rail:[.728,.60,1.150,.835],rake:[.590,1.42,2.129,4.2]},
    cap:[1.166,.47,-1.10,.733,-.30,.62,.90,2.0,.76],
    setup:{wb:2.63,radius:.352,front:.43,height:.42,inertia:1.60,drive:.30,nose:2.315,tail:2.25,redline:8700,
      gears:[86,129,176,224,269,309,346],corner:12.6,aero:.000205,delivery:.062,spring:1.13,brakes:.612,lock:.450,boost:.975,shift:.088}},
  {id:7,kit:1,voice:6,car:{name:'Shahin 16',year:'2026',type:'Quad-turbo W16',power:1479,weight:1995,speed:420,grip:1.15,edge:1.018,tint:4},
    hub:[.872,-1.385,1.330],rim:[.268,.147,5],
    glass:{rail:[.745,.51,1.200,.832],rake:[.735,1.60,2.266,4.0]},
    cap:[1.215,.66,-1.05,.832,-.24,.70,.95,2.0,.79],
    setup:{wb:2.715,radius:.366,front:.43,height:.45,inertia:1.70,drive:.38,nose:2.30,tail:2.235,redline:6900,
      gears:[104,150,205,262,322,385,440],corner:12.0,aero:.00018,delivery:.19,spring:1.06,brakes:.62,lock:.442,boost:.95,shift:.110}},
  {id:8,kit:1,voice:6,winged:true,car:{name:'Shahin GT-W',year:'2026',type:'Quad-turbo W16, wide body',power:1600,weight:1958,speed:402,grip:1.22,edge:1.082,tint:4},
    hub:[.917,-1.385,1.330],rim:[.285,.153,20],
    glass:{rail:[.745,.51,1.200,.832],rake:[.735,1.60,2.266,4.0]},
    cap:[1.215,.66,-1.05,.832,-.24,.70,.95,2.0,.79],
    setup:{wb:2.715,radius:.366,front:.435,height:.44,inertia:1.72,drive:.38,nose:2.32,tail:2.28,redline:7000,
      gears:[101,146,199,254,311,371,424],corner:12.7,aero:.00026,delivery:.18,spring:1.14,brakes:.62,lock:.442,boost:.95,shift:.100}},
  {id:9,kit:1,voice:7,car:{name:'Bajra V12',year:'2025',type:'Hybrid V12, all-wheel drive',power:1001,weight:1772,speed:350,grip:1.185,edge:1.018,tint:9},
    hub:[.868,-1.420,1.360],rim:[.272,.150,5],
    glass:{rail:[.720,.54,1.142,.831],rake:[.640,1.50,2.387,4.2]},
    cap:[1.159,.46,-1.21,.731,-.33,.60,.93,2.0,.76],
    setup:{wb:2.78,radius:.364,front:.44,height:.42,inertia:1.66,drive:.42,nose:2.44,tail:2.34,redline:9400,
      gears:[92,138,188,238,287,330,366],corner:12.5,aero:.00021,delivery:.055,spring:1.12,brakes:.615,lock:.446,boost:.985,shift:.074}},
  {id:10,kit:0,voice:8,car:{name:'Nagorik 25',year:'2025',type:'Turbocharged four, four doors',power:325,weight:1429,speed:275,grip:1.07,edge:.900,tint:4},
    hub:[.784,-1.400,1.340],rim:[.245,.118,5],
    glass:{rail:[.765,.31,1.375,.985],rake:[1.034,2.053,2.193,3.169]},
    cap:[1.402,.74,-1.00,1.021,-.15,1.05,1.05,2.6,1.0],
    setup:{wb:2.74,radius:.332,front:.585,height:.50,inertia:1.52,drive:.80,nose:2.35,tail:2.31,redline:7200,
      gears:[62,104,146,192,238,286],corner:11.0,aero:.00013,delivery:.16,spring:1.0,brakes:.64,lock:.50,boost:.98,shift:.150}},
  {id:11,kit:2,voice:9,car:{name:'Samrat MK2',year:'1996',type:'Twin-turbo straight six',power:345,weight:1476,speed:264,grip:1.01,edge:.874,tint:4},
    hub:[.758,-1.385,1.360],rim:[.238,.116,5],
    glass:{rail:[.738,.27,1.360,.930],rake:[.895,1.826,2.075,2.083]},
    cap:[1.392,.76,-.95,.990,-.10,1.12,1.0,2.6,.95],
    setup:{wb:2.745,radius:.325,front:.535,height:.52,inertia:1.54,drive:0,nose:2.35,tail:2.42,redline:7400,
      gears:[64,108,157,208,266],corner:10.3,aero:.00008,delivery:.22,spring:.90,brakes:.645,lock:.55,boost:.95,shift:.210}},
  // Motorcycles. seat: hip height and depth, grip centre and bar direction,
  // peg, elbow direction, forward tilt of the back, extra tuck and wrist pitch.
  {id:12,kit:0,voice:10,bike:true,car:{name:'Kalo Nagin',year:'2026',type:'Inline four, full fairing',power:203,weight:282,speed:299,grip:1.13,edge:.40,tint:5},
    hub:[.27,-.700,.695],rim:[.216,.092,6],shoulder:.12,cap:[1.14,.72,-.45,1.02,-.15,.30,.86,2.0,.70],
    seat:{hip:[.945,.300],grip:[.291,.876,-.347],bar:[.9347,-.1589,.3178],peg:[.197,.405,.285],elbow:[.75,-.45,.35],back:.86,tuck:.27,wrist:.50},
    setup:{bike:true,wb:1.395,radius:.318,front:.52,height:.60,inertia:.52,drive:0,nose:1.03,tail:1.00,redline:13800,
      gears:[142,182,216,246,274,304],corner:12.2,aero:.00004,delivery:.05,spring:1.12,brakes:.66,lock:.46,boost:.96,shift:.062}},
  {id:13,kit:2,voice:11,bike:true,car:{name:'Nawab Scrambler',year:'2024',type:'Air-cooled, 270° thump',power:52,weight:289,speed:172,grip:.99,edge:.44,tint:5},
    hub:[.27,-.740,.720],rim:[.216,.080,18],shoulder:.12,cap:[1.08,.74,-.45,1.00,-.15,.30,.90,2.0,.70],
    seat:{hip:[.990,.290],grip:[.348,1.127,-.288],bar:[.849,-.0425,.5264],peg:[.190,.345,.170],elbow:[.85,-.42,.30],back:.24,tuck:.14,wrist:.22},
    setup:{bike:true,wb:1.46,radius:.330,front:.48,height:.63,inertia:.56,drive:0,nose:1.09,tail:1.06,redline:7600,
      gears:[62,92,121,146,166,184],corner:10.4,aero:0,delivery:.10,spring:.92,brakes:.64,lock:.52,boost:.97,shift:.130}},
  {id:14,kit:1,voice:12,bike:true,car:{name:'Shikari RR',year:'2025',type:'Parallel twin, crossplane',power:92,weight:263,speed:232,grip:1.09,edge:.40,tint:5},
    hub:[.27,-.700,.690],rim:[.216,.092,5],shoulder:.12,cap:[1.12,.70,-.45,1.00,-.15,.30,.86,2.0,.70],
    seat:{hip:[.935,.300],grip:[.2905,.8655,-.3414],bar:[.9304,-.1489,.3349],peg:[.193,.400,.280],elbow:[.75,-.45,.35],back:.84,tuck:.27,wrist:.50},
    setup:{bike:true,wb:1.39,radius:.318,front:.51,height:.60,inertia:.50,drive:0,nose:1.03,tail:1.00,redline:10400,
      gears:[92,128,160,188,212,238],corner:11.8,aero:.00002,delivery:.06,spring:1.06,brakes:.66,lock:.48,boost:.97,shift:.072}},
  {id:15,kit:1,voice:13,bike:true,car:{name:'Dhumketu 900',year:'2025',type:'Inline three, naked',power:128,weight:268,speed:245,grip:1.10,edge:.44,tint:10},
    hub:[.27,-.715,.715],rim:[.216,.092,5],shoulder:.12,cap:[1.14,.74,-.45,1.00,-.15,.30,.90,2.0,.70],
    seat:{hip:[.965,.325],grip:[.327,1.0946,-.2995],bar:[.8939,-.0358,.4469],peg:[.199,.395,.285],elbow:[.82,-.45,.30],back:.50,tuck:.24,wrist:.34},
    setup:{bike:true,wb:1.43,radius:.318,front:.505,height:.61,inertia:.52,drive:0,nose:1.03,tail:1.00,redline:11200,
      gears:[102,140,174,202,226,252],corner:11.9,aero:0,delivery:.05,spring:1.05,brakes:.66,lock:.50,boost:.98,shift:.066}},
]
export const vehicles=new Map(catalog.map(v=>[v.id,v]))
for(const v of catalog)lineup[v.id]=v.car
export const baseCars=6
export const isNew=id=>vehicles.has(id)
export const kitOf=id=>vehicles.get(id)?.kit??id%3
export const voiceOf=id=>vehicles.get(id)?.voice??id
// The factory car already wears a big wing: its other choice is a low lip.
export const winged=id=>!!vehicles.get(id)?.winged
export const isBike=id=>!!vehicles.get(id)?.bike
// Order on the garage shelf. The first two cars of the old line-up are kept
// only as donors, never offered.
export const garage=[6,9,7,8,10,11,1,...catalog.filter(v=>v.bike).map(v=>v.id)]
export const cars=garage.filter(id=>!isBike(id)),bikes=garage.filter(isBike)
export const defaultVehicle=6
export function shelf(id){return garage.includes(id)?id:defaultVehicle}
export function nextVehicle(id,step){
  const i=garage.indexOf(id)
  return garage[(i+step+garage.length)%garage.length]
}
