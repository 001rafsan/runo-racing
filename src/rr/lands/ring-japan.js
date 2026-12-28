// Sakura Pass: one lap turning right. A cherry-lined river town, the old
// quarter with its pagoda, two tunnels through the cedars, the bridge over
// the lake, a valley of red maples and a street of neon before the line.
export const japan={
  id:'japan',name:'Sakura Pass',terrain:'alp',loop:5600,hand:1,origin:[0,0],
  wide:4.25,spare:['slate','aretes.webp'],
  water:'vec3(.028,.110,.165),vec3(.070,.225,.285)',
  sections:['Cherry Town','Old Capital','Cedar Tunnel','Long Bridge','Red Valley','Neon Street'].map((name,i)=>({name,label:'',start:i*4000})),
  finish:'Sakura',road:'Sakura Pass',bankMax:.055,shoreWide:200,
  follow:{window:110,lift:1.3,limit:.056,ease:44},
  bends:[
    [220,460,.70],[520,680,-.50],[700,980,1.05],[1080,1240,-.62],[1260,1480,.98],[1560,1790,.62],
    [1880,2160,-.46],[2210,2440,.80],[2480,2700,-.58],[2720,2990,1.20],[3120,3400,.36],[3700,3920,1.02],
    [3960,4120,-.70],[4140,4380,1.12],[4420,4560,-.52],[4620,4850,.88],[5060,5320,.66]
  ],
  basins:[[0,0,820,9],[620,0,760,9],[1240,0,620,12],[3420,0,620,6,.9],[4800,0,700,9],[5300,0,760,9]],
  levels:[[1880,2250,[21,30]],[2400,2620,[34,34]],[2760,2960,[31,27]],[3230,3620,13.5]],
  bridges:[[2410,2610],[3240,3610]],tunnels:[[1890,2240],[2770,2950]],
  rivers:[{d:3425,width:300,skew:-.2,wander:40,depth:10,reach:430,lake:true}],
  seasons:[[-10,1700,1],[1700,3640,0],[3640,4560,2],[4560,5610,1]],
  city:[[60,1000,.5,'sakura'],[1000,1640,.42,'old'],[4600,5560,.95,'neon']],
  bazaars:[[240,560],[1080,1420]],lamps:[[-20,1700],[3640,4000],[4560,5610]],poles:true,
  gantries:[[600,'gantryA'],[1760,'gantryB'],[3140,'gantryC'],[4570,'gantryE']],
  boards:[[160,-1,'boardB'],[3060,-1,'boardA'],[3680,1,'boardC'],[5500,-1,'boardA']],
  things:[['toriiGreat',1010,0,0],['toriiGreat',1660,0,0],['pagoda',1180,74,-.3],['castle',900,170,-.7],['shrine',2330,-52,1.2],['shrine',4080,58,-1.4],
    ['torii',3380,-62,-1.1,2.0,-.7],['toriiRow',4480,-40,1.57]],
  rail:{from:4640,to:5540,l:-19.6,h:9.6,low:8.2,cars:6,speed:26,tone:[.68,.68,.66],stations:[5080]},
  fronts:{dry:.30,rain:[[.5,12600,13100,15200,15900]],cover:[[.55,12200,12900,15600,16400]],damp:[[.7,12700,13200,21000,22000]]}
}
