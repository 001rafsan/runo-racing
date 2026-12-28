// Dhaka Night Run: one lap of the capital, turning left. The avenue past the
// airport, the elevated expressway, the lake bridges, the metro overhead
// and the old town by the river, where the lap ends.
export const dhaka={
  id:'dhaka',name:'Dhaka Night Run',terrain:'city',loop:5600,hand:-1,
  plain:3.6,wide:4.25,spare:['slate','aretes.webp'],dyes:true,
  water:'vec3(.055,.110,.100),vec3(.150,.225,.190)',
  sections:['Airport Road','Expressway','Lake Road','Metro Line','Old Town','River Ghat'].map((name,i)=>({name,label:'',start:i*4000})),
  finish:'Dhaka',road:'Dhaka Night Run',bankMax:.05,
  bends:[
    [230,470,-.62],[500,720,.42],[900,1220,-1.05],[1330,1560,.62],[1620,1900,-1.30],[2060,2300,-.62],
    [2440,2660,.50],[2740,2990,-.92],[3060,3230,.55],[3250,3470,-.86],[3700,3990,-1.10],[4080,4260,.60],
    [4300,4500,-.92],[4600,4740,.52],[4760,4930,-.74],[5060,5190,.44],[5210,5400,-.82]
  ],
  elevation:[[0,4.9],[540,4.9],[700,6.4],[1040,15.6],[1300,17],[1880,17],[2060,14.8],[2400,5.6],[2560,5],[2830,8.6],[3040,5.6],[3330,8.6],[3560,5],[4400,5],[5100,5],[5599,4.9]],
  bridges:[[770,2270],[2700,2960],[3200,3460]],tunnels:[],
  rivers:[
    {d:2830,width:200,skew:.2,wander:36,depth:3,reach:420},
    {d:3330,width:200,skew:-.2,wander:36,depth:3,reach:420},
    {d:5080,l:236,along:true,width:330,wander:0,depth:7,reach:640,quay:true}
  ],
  yard:[[-60,720,.9,-1]],clear:[[-120,720,-1,200],[3540,3860,-1,112],[4640,5560,1,190]],
  basins:[[300,-120,700,3.7,1],[3700,-120,380,3.6,1]],
  groves:[[2560,-120,240,.45],[3100,120,260,.45],[3480,-170,200,.42],[80,150,300,.42],[4260,120,240,.5]],
  city:[[40,720,.7,'capital'],[720,2330,1,'capital'],[2380,2680,.8,'capital'],[2980,3180,.6,'capital'],[3480,4540,1,'capital'],[4540,5540,.95,'old_dhaka']],
  bazaars:[[4600,5020]],poles:false,
  rail:{from:3500,to:4640,l:19.8,h:16.4,low:12.4,cars:6,speed:22,tone:[.67,.665,.64],stations:[4060]},
  gantries:[[560,'gantryA'],[2620,'gantryB'],[3490,'gantryC'],[4560,'gantryE']],
  boards:[[160,1,'boardA'],[3000,1,'boardB'],[5480,1,'boardC'],[680,1,'boardC']],
  things:[['terminal',330,-132,0],['jet',90,-60,1.4],['jet',215,-62,1.7],['jet',500,-66,1.6],['jet',620,-120,1.75],
    ['assembly',3690,-112,Math.PI/2],['memorial',4210,-58,-Math.PI/2],['pinkPalace',5130,-60,-Math.PI/2],
    ['footbridge',420,0,0],['footbridge',3900,0,0],['footbridge',4780,0,0]],
  mosques:[[2520,84],[5400,-74]],
  fronts:{dry:.42,rain:[[.75,10100,10700,13300,14100]],cover:[[.8,9500,10300,13900,14900]],damp:[[.7,10200,10700,22000,23000]]}
}
