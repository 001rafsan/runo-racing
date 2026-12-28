// Monsoon Stage: a lap of the tea country turning right, through gardens,
// rain forest, over the red bridge and along the stone river.
export const sylhet={
  id:'sylhet',name:'Monsoon Stage',terrain:'tea',loop:5600,hand:1,origin:[0,0],
  wide:4.25,spare:['slate','aretes.webp'],
  water:'vec3(.045,.165,.150),vec3(.120,.300,.265)',
  sections:['Tea Garden','Rain Forest','Red Bridge','Low Hills','Stone River','Bazaar'].map((name,i)=>({name,label:'',start:i*4000})),
  finish:'Sylhet',road:'Monsoon Stage',bankMax:.05,
  follow:{window:130,lift:1.25,limit:.055,ease:42},
  bends:[
    [180,380,.80],[420,570,-.62],[600,820,1.02],[900,1060,-.70],[1080,1300,.98],[1360,1500,-.56],[1520,1760,.94],
    [1830,1990,-.60],[2010,2200,.86],[2640,2860,.74],[2900,3060,-.62],[3080,3290,.92],[3340,3480,-.52],[3500,3700,.86],
    [3960,4170,.80],[4200,4340,-.60],[4360,4580,.98],[4640,4780,-.50],[4800,5020,.90],[5120,5330,.60]
  ],
  levels:[[2300,2560,13,200],[3760,3930,9.6,200]],
  bridges:[[2310,2550],[3770,3920]],tunnels:[],towns:[],lamps:[[-20,160],[2240,2700],[5100,5610]],
  rivers:[
    {d:2430,width:150,skew:-.12,wander:36,depth:4,reach:460},
    {d:3845,width:110,skew:.2,wander:36,depth:2,reach:460,stones:true}
  ],
  through:[[2340,2520,'red']],
  groves:[[1000,-160,420,.68],[1300,140,420,.7],[1700,-140,420,.7],[2050,120,300,.6],[4600,-150,340,.6],[2430,0,300,-.5]],
  estates:[[300,-160,500,1],[600,140,420,1],[2900,140,420,1],[3300,-150,420,1],[4200,150,420,1]],
  city:[[5000,5560,.45]],bazaars:[[5140,5420]],
  gantries:[[480,'gantryA'],[2230,'gantryB'],[4640,'gantryC']],
  boards:[[140,-1,'boardA'],[2620,1,'boardB'],[5060,-1,'boardC']],
  things:[['factory',760,-124,0],['clock',2640,-34,0],['factory',3560,132,Math.PI]],
  mosques:[[5300,86]],
  fronts:{dry:.7,rain:[[.85,-500,200,9800,10600],[.55,14600,15100,30000,31000]],cover:[[.8,-900,-100,10200,11300],[.6,14000,14800,30000,31000]],damp:[[1,-800,-300,30000,31000]]}
}
