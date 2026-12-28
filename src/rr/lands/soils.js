// What the ground of each country is painted with. Everything is laid out
// in world metres, so near ground, far ground and overlapping sheets show
// the same plots. The arguments: how wooded, how sandy (below nought: how
// much of it is worked land) and how built-up a place is.
const fieldsGLSL=/*glsl*/`
struct Field{vec3 colour;float water;float rows;float bund;float tall;};
Field fieldAt(vec2 p,float foot){
  vec4 warp=texture2D(fields,p*.00061);
  vec2 q=mat2(.921,.389,-.389,.921)*p+38.*(warp.rg-.5);
  vec2 size=vec2(58.,31.);
  q.x+=21.*floor(q.y/size.y);
  vec2 id=floor(q/size),f=(q/size-id)*size;
  float h=hash21(id+3.);
  // Some plots are halved again.
  if(h>.55){float cut=size.x*(.36+.3*fract(h*17.));float s=step(cut,f.x);f.x=mix(f.x,f.x-cut,s);size.x=mix(cut,size.x-cut,s);id.x+=s*.37;}
  float e=min(min(f.x,size.x-f.x),min(f.y,size.y-f.y));
  float crop=hash21(id*1.7+11.),age=hash21(id.yx+5.);
  Field o;o.water=0.;o.tall=1.;
  vec3 young=mix(vec3(.268,.405,.098),vec3(.335,.455,.128),age);
  vec3 full=mix(vec3(.180,.305,.082),vec3(.232,.350,.094),age);
  vec3 ripe=mix(vec3(.560,.455,.165),vec3(.615,.520,.225),age);
  vec3 mud=mix(vec3(.262,.222,.170),vec3(.330,.282,.214),age);
  o.colour=crop<.34?young:crop<.60?full:crop<.72?ripe:crop<.80?mud:crop<.90?mix(vec3(.61,.54,.105),vec3(.42,.45,.12),age*.6):mix(vec3(.355,.40,.165),vec3(.43,.41,.215),age);
  if(crop<.34)o.water=smoothstep(.62,.30,age)*.85;
  if(crop>=.72&&crop<.80)o.water=age>.45?1.:.25;
  o.rows=.5+.5*sin((fract(h*7.)>.5?f.x:f.y)*24.);
  o.bund=smoothstep(.62+foot*.7,.22,e);
  return o;
}
`
const signature='vec3 plainColour(vec3 p,vec3 n,vec3 V,float dist,float home,float sand,float town,out float wetness){'
const grain=/*glsl*/`
  vec4 broad=texture2D(fields,p.xz*.0043),mid=texture2D(fields,p.xz*.047),tuft=texture2D(chip,p.xz*.41),blade=texture2D(schist,p.xz*.83);
  float near=1.-smoothstep(30.,120.,dist),speck=(tuft.b-.5)*.62+(blade.b-.5)*.5;
  float worked=max(0.,-sand);sand=max(0.,sand);
  wetness=0.;
`
const street=/*glsl*/`
  vec3 paved=mix(vec3(.385,.360,.325),vec3(.300,.290,.180),smoothstep(.50,.70,mid.g+.2*broad.r));
  c=mix(c,paved*(.82+.36*mid.b+speck*.34),smoothstep(.25,.6,town));
`
// Poured concrete and old asphalt in bays of five metres, with oil, dust
// and weeds in the joints.
const slabs=/*glsl*/`
vec3 slab(vec3 p,vec4 mid,vec4 broad,float speck,float near){
  vec2 q=mat2(.921,.389,-.389,.921)*p.xz,id=floor(q/5.2),f=(q/5.2-id)*5.2;
  float e=min(min(f.x,5.2-f.x),min(f.y,5.2-f.y)),old=hash21(id+17.),tarmac=smoothstep(.46,.56,broad.g+.25*(mid.r-.5));
  vec3 c=mix(vec3(.405,.392,.360),vec3(.300,.292,.275),old*.7);
  c=mix(c,vec3(.185,.183,.178),tarmac*.85)*(.80+.34*mid.b+speck*.30);
  c*=1.-.46*smoothstep(.62,.80,mid.g+.18*speck)*(1.-tarmac*.5);
  c=mix(c,mix(vec3(.17,.20,.08),vec3(.20,.17,.13),mid.r),smoothstep(.13,.03,e)*near*(1.-tarmac)*.85);
  return mix(c,vec3(.43,.385,.31)*(.8+.4*mid.b),.55*smoothstep(.50,.70,broad.r+.2*speck));
}`
const crown=(dark,light)=>/*glsl*/`
vec3 crownColour(vec3 p,vec3 n){
  vec3 g=texture2D(groves,p.xz*.021+p.y*.031).rgb,m=texture2D(fields,p.xz*.0137).rgb;
  vec3 c=mix(vec3(${dark}),vec3(${light}),sat(g.g*.8+.36*m.g));
  return c*(.44+.80*g.r)*(.72+.42*sat(n.y));
}`
const forestCrown=crown('.108,.178,.060','.262,.345,.108')
export const soils={
  delta:fieldsGLSL+/*glsl*/`vec3 plainColour(vec3 p,vec3 n,vec3 V,float dist,float home,float sand,float town,out float wetness){
  float foot=dist*.0016;
  vec4 broad=texture2D(fields,p.xz*.0043),mid=texture2D(fields,p.xz*.047),tuft=texture2D(chip,p.xz*.41),blade=texture2D(schist,p.xz*.83);
  float near=1.-smoothstep(30.,120.,dist);
  Field f=fieldAt(p.xz,foot);
  float rows=mix(.5,f.rows,1.-smoothstep(12.,46.,dist));
  float speck=(tuft.b-.5)*.62+(blade.b-.5)*.5;
  vec3 crop=f.colour*(.80+.40*mid.g)*(1.+speck*.52*near)*mix(1.,.80+.36*rows,.9);
  vec3 bund=mix(vec3(.225,.295,.105),vec3(.40,.34,.24),smoothstep(.50,.72,mid.r+speck*.25));
  wetness=f.water*(1.-f.bund)*(1.-home)*(1.-sand)*(1.-town);
  vec3 c=mix(crop,bund*(1.+speck*.4),f.bund*.92);
  // Swept earth, leaves and shade under the trees of a homestead.
  vec3 yard=mix(vec3(.345,.285,.205),vec3(.205,.235,.095),smoothstep(.38,.66,mid.g+speck*.3));
  c=mix(c,yard*(.78+.42*mid.b)*(1.+speck*.4),smoothstep(.12,.55,home));
  vec3 beach=mix(vec3(.545,.490,.385),vec3(.300,.262,.205),smoothstep(1.25,.42,p.y));
  float reed=smoothstep(.47,.64,mid.r*.6+broad.g*.5)*smoothstep(.75,1.5,p.y);
  beach=mix(beach,vec3(.300,.345,.135),reed*.8);
  c=mix(c,beach*(.86+.28*mid.b+speck*.3),smoothstep(.15,.75,sand));
  vec3 street=mix(vec3(.385,.360,.325),vec3(.300,.290,.180),smoothstep(.50,.70,mid.g+.2*broad.r));
  c=mix(c,street*(.82+.36*mid.b+speck*.34),smoothstep(.25,.6,town));
  c*=.86+.28*broad.r;
  // The last hand of mud above any waterline.
  float shore=smoothstep(.86,.34,p.y);
  c=mix(c,vec3(.205,.172,.128)*(.8+.4*mid.g),shore*.85);
  return c;
}
`+forestCrown,
  // Red hill soil, tea clipped in rows, paddy on the valley floors.
  tea:fieldsGLSL+signature+grain+/*glsl*/`
  float foot=dist*.0016,flat_=smoothstep(.955,.992,n.y);
  Field f=fieldAt(p.xz,foot);
  float rows=mix(.5,f.rows,1.-smoothstep(12.,46.,dist));
  vec3 paddy=f.colour*(.80+.40*mid.g)*(1.+speck*.52*near)*(.80+.36*rows);
  vec3 bund=mix(vec3(.225,.295,.105),vec3(.40,.34,.24),smoothstep(.50,.72,mid.r+speck*.25));
  paddy=mix(paddy,bund*(1.+speck*.4),f.bund*.92);
  vec3 meadow=mix(vec3(.150,.232,.060),vec3(.330,.405,.130),sat(mid.g*.7+broad.g*.6-.18+speck*.22*near));
  float low=smoothstep(9.5,6.6,p.y)*flat_;
  vec3 c=mix(meadow,paddy,low);
  wetness=f.water*(1.-f.bund)*low*(1.-home)*(1.-town)*(1.-worked);
  // Each estate section has its own direction of rows; foot paths divide
  // the sections. The same sums place the bushes beside the road.
  vec2 id=floor(p.xz/vec2(84.,62.)),q=p.xz-id*vec2(84.,62.);
  float a=mod(id.x*3.+id.y*5.,8.)*.392699;
  float t=dot(p.xz,vec2(cos(a),sin(a)))/1.5,w=fwidth(t);
  float row=.5+.5*cos(t*6.28318);
  row=mix(row,.62,smoothstep(.22,.75,w));
  float leaf=sat(.5+speck*1.15+.55*(mid.b-.5));
  vec3 bush=mix(vec3(.040,.078,.020),mix(vec3(.128,.232,.044),vec3(.272,.402,.088),leaf),smoothstep(.06,.62,row));
  bush*=.80+.42*broad.g+.10*(hash21(id+7.)-.5);
  float path=min(min(q.x,84.-q.x),min(q.y,62.-q.y));
  bush=mix(vec3(.47,.31,.20)*(.8+.4*mid.b+speck*.3),bush,smoothstep(.55+foot,1.15+foot*1.6,path));
  c=mix(c,bush,smoothstep(.2,.6,worked)*(1.-low));
  // Under the forest: litter and ferns.
  c=mix(c,mix(vec3(.225,.165,.095),vec3(.105,.160,.050),smoothstep(.36,.64,mid.g+speck*.3))*(.74+.42*mid.b),smoothstep(.12,.55,home));
  vec3 beach=mix(vec3(.560,.530,.470),vec3(.330,.300,.250),smoothstep(1.25,.42,p.y));
  float stone=smoothstep(.10,.34,texture2D(chip,p.xz*.23).b-.38);
  c=mix(c,beach*(.72+.5*stone+.2*mid.b),smoothstep(.15,.75,sand));
  // Cuttings show the red clay.
  float bare=smoothstep(.90,.74,n.y+.16*(mid.r-.5)+speck*.05);
  c=mix(c,mix(vec3(.46,.235,.120),vec3(.60,.36,.20),mid.g)*(.76+.42*blade.b),bare*.88);
`+street+/*glsl*/`
  c*=.88+.24*broad.r;
  c=mix(c,vec3(.205,.172,.128)*(.8+.4*mid.g),smoothstep(.86,.34,p.y)*.8);
  return c;
}`+crown('.070,.142,.040','.205,.318,.078'),
  // Mountain soil: needles under the cedars, bamboo grass on the slopes,
  // rice in small level steps, raked gravel and stone in the towns.
  alp:fieldsGLSL+signature+grain+/*glsl*/`
  float foot=dist*.0016,flat_=smoothstep(.93,.985,n.y);
  float autumn=smoothstep(14800.,15600.,odometer)*smoothstep(20600.,20000.,odometer);
  Field f=fieldAt(p.xz*1.35,foot);
  float rows=mix(.5,f.rows,1.-smoothstep(12.,46.,dist));
  vec3 rice=mix(f.colour,mix(vec3(.62,.50,.15),vec3(.52,.44,.16),mid.g),autumn*.75)*(.80+.40*mid.g)*(1.+speck*.5*near)*(.82+.32*rows);
  rice=mix(rice,mix(vec3(.205,.270,.095),vec3(.36,.33,.26),smoothstep(.5,.72,mid.r+speck*.25)),f.bund*.92);
  vec3 grass=mix(vec3(.120,.195,.058),vec3(.300,.375,.125),sat(mid.g*.7+broad.g*.6-.20+speck*.24*near));
  grass=mix(grass,mix(vec3(.30,.24,.085),vec3(.47,.36,.12),mid.b),autumn*.55);
  vec3 c=mix(grass,rice,flat_*(1.-smoothstep(.3,.6,home))*smoothstep(.36,.52,broad.b+.3*mid.r-.1));
  wetness=f.water*(1.-f.bund)*flat_*(1.-home)*(1.-town)*.6*(1.-autumn)*smoothstep(.45,.60,broad.b+.3*mid.r-.1);
  vec3 litter=mix(vec3(.205,.150,.092),vec3(.095,.140,.052),smoothstep(.36,.64,mid.g+speck*.3));
  litter=mix(litter,mix(vec3(.46,.145,.055),vec3(.56,.34,.075),smoothstep(.4,.6,mid.r)),autumn*smoothstep(.35,.75,mid.b+speck*.4)*.72);
  c=mix(c,litter*(.72+.44*mid.b),smoothstep(.12,.55,home));
  vec3 beach=mix(vec3(.47,.45,.42),vec3(.27,.25,.225),smoothstep(1.25,.42,p.y));
  c=mix(c,beach*(.76+.44*blade.b+speck*.3),smoothstep(.15,.75,sand));
  // Rock comes through where nothing holds.
  float bare=smoothstep(.80,.62,n.y+.14*(mid.r-.5)+speck*.06);
  vec4 rock=texture2D(schist,vec2(p.x+p.z*.7,p.y*1.6)*.09);
  c=mix(c,mix(vec3(.235,.225,.205),vec3(.46,.445,.41),rock.b)*(.72+.5*rock.a),bare*.92);
`+street+/*glsl*/`
  c*=.88+.24*broad.r;
  c=mix(c,vec3(.165,.150,.125)*(.8+.4*mid.g),smoothstep(.86,.34,p.y)*.8);
  return c;
}
vec3 crownColour(vec3 p,vec3 n){
  vec3 g=texture2D(groves,p.xz*.021+p.y*.031).rgb,m=texture2D(fields,p.xz*.0137).rgb,q=texture2D(fields,p.xz*.0061+.4).rgb;
  float autumn=smoothstep(14800.,15600.,odometer)*smoothstep(20600.,20000.,odometer),spring=1.-smoothstep(7600.,8600.,odometer)+smoothstep(20000.,20600.,odometer);
  vec3 c=mix(vec3(.050,.100,.045),vec3(.150,.225,.082),sat(g.g*.8+.36*m.g));
  vec3 red=mix(mix(vec3(.42,.075,.035),vec3(.62,.32,.05),smoothstep(.42,.60,m.b)),c,smoothstep(.56,.44,q.g+.3*(g.g-.5)));
  c=mix(c,red,autumn*.9);
  c=mix(c,vec3(.78,.55,.60),spring*smoothstep(.62,.70,q.b+.3*(m.r-.5))*.7);
  return c*(.44+.80*g.r)*(.72+.42*sat(n.y));
}`,
  // The coast: grass on sandy clay, wide grey beaches, concrete yards.
  port:slabs+signature+grain+/*glsl*/`
  vec3 c=mix(vec3(.140,.215,.058),vec3(.325,.385,.135),sat(mid.g*.7+broad.g*.6-.16+speck*.26*near));
  c=mix(c,vec3(.43,.355,.245)*(.8+.4*mid.b+speck*.3),.62*smoothstep(.55,.72,mid.r+speck*.22));
  c=mix(c,mix(vec3(.245,.185,.110),vec3(.105,.155,.050),smoothstep(.36,.64,mid.g+speck*.3))*(.74+.42*mid.b),smoothstep(.12,.55,home));
  // Cuttings show orange sandy clay in bands.
  float bare=smoothstep(.88,.70,n.y+.16*(mid.r-.5)+speck*.05);
  c=mix(c,mix(vec3(.52,.33,.17),vec3(.66,.49,.30),sat(mid.g+.35*sin(p.y*2.6+mid.r*4.)))*(.76+.42*blade.b),bare*.9);
  // Dry sand, then the wet flat where the tide has just been.
  float wetsand=smoothstep(1.35,.62,p.y);
  vec3 beach=mix(vec3(.600,.535,.420),vec3(.300,.268,.215),wetsand);
  float ripple=.5+.5*sin(p.y*46.+6.*mid.r+3.*broad.g);
  beach*=.90+.22*mid.b+speck*.20*near+.07*(ripple-.5)*near;
  c=mix(c,beach,smoothstep(.10,.60,sand));
  c=mix(c,slab(p,mid,broad,speck,near),smoothstep(.25,.6,town));
  wetness=sand*wetsand*.55*(1.-town);
  c*=.88+.24*broad.r;
  return c;
}`+forestCrown,
  // The delta by the sea: shrimp ponds inside mud walls, and east of the
  // big river the floor of the tidal forest.
  tide:fieldsGLSL+signature+grain+/*glsl*/`
  float foot=dist*.0016,forest=smoothstep(14700.,15300.,odometer),salt=smoothstep(6600.,8200.,odometer);
  Field f=fieldAt(p.xz*mix(1.,.74,salt),foot);
  float rows=mix(.5,f.rows,1.-smoothstep(12.,46.,dist)),pond=smoothstep(.235,.262,f.colour.r)*smoothstep(.462,.445,f.colour.g)*salt;
  vec3 plot=f.colour*(.80+.40*mid.g)*(1.+speck*.52*near)*(.82+.34*rows);
  plot=mix(plot,mix(vec3(.185,.190,.120),vec3(.255,.240,.165),broad.g),pond);
  vec3 bund=mix(vec3(.225,.285,.105),vec3(.365,.325,.250),smoothstep(.46,.70,mid.r+speck*.25));
  vec3 c=mix(plot,bund*(1.+speck*.4),f.bund*.92);
  wetness=max(f.water,pond*.95)*(1.-f.bund)*(1.-home)*(1.-sand)*(1.-town)*(1.-forest);
  vec3 yard=mix(vec3(.335,.290,.220),vec3(.195,.225,.095),smoothstep(.38,.66,mid.g+speck*.3));
  c=mix(c,yard*(.78+.42*mid.b)*(1.+speck*.4),smoothstep(.12,.55,home)*(1.-forest));
  // Grey mud with fallen leaves, thousands of knee roots, and clearings
  // of long yellow grass where the deer come out.
  vec3 mud=mix(vec3(.250,.222,.180),vec3(.355,.320,.262),mid.g)*(.84+.30*mid.b+speck*.34);
  mud=mix(mud,vec3(.30,.225,.115)*(.7+.6*blade.b),smoothstep(.52,.70,mid.r+speck*.35)*.55);
  float knees=smoothstep(.66,.80,texture2D(chip,p.xz*.87).b)*near;
  mud*=1.-.52*knees;
  float grassy=smoothstep(.50,.62,broad.r+.22*(mid.g-.5))*smoothstep(1.25,1.75,p.y);
  mud=mix(mud,mix(vec3(.235,.270,.085),vec3(.445,.420,.170),sat(mid.r+speck*.5))*(.8+.36*mid.b),grassy);
  c=mix(c,mud,forest*(1.-town));
  vec3 beach=mix(vec3(.525,.485,.405),vec3(.262,.236,.192),smoothstep(1.35,.55,p.y))*(.86+.28*mid.b+speck*.26);
  // Inside the forest the banks are bare tidal mud, not sand.
  float tidal=forest*smoothstep(22900.,22500.,odometer);
  beach=mix(beach,mix(vec3(.300,.268,.220),vec3(.205,.182,.148),smoothstep(1.7,.6,p.y))*(.78+.40*mid.b+speck*.30)*(1.-.4*knees),tidal);
  c=mix(c,beach,smoothstep(.15,.75,sand));
`+street+/*glsl*/`
  c*=.86+.28*broad.r;
  float shore=smoothstep(1.02,.42,p.y);
  c=mix(c,vec3(.215,.188,.150)*(.8+.4*mid.g),shore*.85);
  wetness=max(wetness,shore*.42*max(forest,sand));
  return c;
}`+crown('.082,.122,.040','.232,.282,.092'),
  // The capital: paving, dust, parks, brick paths by the lakes.
  city:slabs+signature+grain+/*glsl*/`
  vec3 c=mix(vec3(.145,.215,.062),vec3(.315,.370,.135),sat(mid.g*.7+broad.g*.6-.16+speck*.26*near));
  c=mix(c,vec3(.400,.350,.272)*(.8+.4*mid.b+speck*.3),.8*smoothstep(.47,.64,mid.r+speck*.22));
  c=mix(c,mix(vec3(.300,.250,.178),vec3(.120,.170,.058),smoothstep(.36,.64,mid.g+speck*.3))*(.74+.42*mid.b),smoothstep(.12,.55,home));
  c=mix(c,mix(vec3(.155,.235,.062),vec3(.27,.33,.115),mid.g)*(.8+.4*mid.b+speck*.3),smoothstep(.10,.55,sand)*.8);
  c=mix(c,slab(p,mid,broad,speck,near),smoothstep(.25,.6,town));
  wetness=0.;
  c*=.88+.24*broad.r;
  c=mix(c,vec3(.225,.200,.160)*(.8+.4*mid.g),smoothstep(1.0,.45,p.y)*.85);
  return c;
}`+forestCrown
}
