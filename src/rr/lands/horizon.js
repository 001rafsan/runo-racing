// The distant edge of the world, in place of the mountain panorama.
const SEA=0
export const landSky={
  delta:/*glsl*/`
vec3 mountain(vec3 d,float u,float angle,vec3 sky){
  // Two ranks of far trees standing in the haze, broken by open water.
  float a=atan(d.x,-d.z);
  float t=texture2D(fields,vec2(a*1.9,.31)).r*.62+texture2D(fields,vec2(a*7.3,.77)).g*.38;
  float s=texture2D(fields,vec2(a*3.1+.4,.13)).g*.6+texture2D(fields,vec2(a*13.,.52)).b*.4;
  float w=.0012;
  float back=smoothstep(w,-w,angle-(.0035+.0095*smoothstep(.30,.72,t)));
  float front=smoothstep(w,-w,angle-(.0010+.0085*smoothstep(.40,.74,s)));
  vec3 fog=fogTint(d);
  vec3 c=mix(sky,mix(fog,vec3(.42,.50,.50)*(.7+.3*bounce),.34),back*.8);
  c=mix(c,mix(fog,vec3(.27,.36,.27)*(.72+.4*bounce),.42),front*.86);
  return mix(c,mist,.7*rainCloud*(back+front)*.5);
}`,
  // Blue hills across the border: low at first, a wall with waterfalls by
  // the time the road reaches the stone river.
  tea:/*glsl*/`
uniform float odometer;
float ridge(float a,float seed){
  float r=texture2D(fields,vec2(a*.23+seed,.37)).r*.6+texture2D(fields,vec2(a*.71+seed*2.,.11)).g*.28+texture2D(fields,vec2(a*2.3+seed,.63)).b*.12;
  return r+.035*texture2D(fields,vec2(a*9.,seed)).r;
}
vec3 mountain(vec3 d,float u,float angle,vec3 sky){
  float a=atan(d.x,-d.z),w=.0011;
  float grow=smoothstep(7000.,23000.,odometer),north=.30+.70*smoothstep(-.35,.75,cos(a-.35));
  float r1=ridge(a,.17),r2=ridge(a,.53),r3=ridge(a,.81);
  float h1=(.012+.088*grow*north)*smoothstep(.22,.74,r1)+.004,h2=(.010+.062*grow*north)*smoothstep(.24,.72,r2)+.003,h3=(.008+.022*grow)*smoothstep(.26,.72,r3)+.002;
  vec3 fog=fogTint(d),c=sky;
  float far=smoothstep(w,-w,angle-h1),mid=smoothstep(w,-w,angle-h2),low=smoothstep(w,-w,angle-h3);
  float gully=texture2D(fields,vec2(a*3.1,angle*2.2+.3)).g;
  vec3 blue=mix(vec3(.30,.42,.50),vec3(.24,.37,.40),gully)*(.62+.42*bounce);
  c=mix(c,mix(fog,blue,.40+.18*grow),far);
  // Threads of falling water in the gullies of the back wall.
  float fall=smoothstep(.985,.998,sin(a*37.+1.4*sin(a*11.)))*smoothstep(.25,.6,angle/max(h1,.001))*smoothstep(1.,.86,angle/max(h1,.001));
  c=mix(c,fog*1.12,fall*far*(1.-mid)*.65*grow);
  c=mix(c,mix(fog,vec3(.21,.34,.28)*(.66+.42*bounce)*(.8+.4*gully),.46+.16*grow),mid);
  c=mix(c,mix(fog,vec3(.21,.31,.18)*(.70+.42*bounce)*(.75+.5*gully),.55),low);
  // Valley mist lies between the ranks.
  c=mix(c,fog,.55*exp(-sq((angle-h3-.006)*110.))*(1.-low));
  return mix(c,mist,.75*rainCloud*max(far,max(mid,low))*.8);
}`,
  // Folded blue mountains and, alone behind them, a great snow cone.
  alp:/*glsl*/`
float fold(float a,float seed){
  return texture2D(fields,vec2(a*.31+seed,.37),1.).r*.58+texture2D(fields,vec2(a*.93+seed*2.,.11),1.).g*.30+texture2D(fields,vec2(a*3.1+seed,.63),1.).b*.12;
}
vec3 mountain(vec3 d,float u,float angle,vec3 sky){
  float a=atan(d.x,-d.z),w=.0012;
  vec3 fog=fogTint(d),c=sky;
  // The cone: steep under the crater, sweeping out to the plain.
  float x=(a-.10)/.60,s=1.-abs(x),jag=texture2D(fields,vec2(a*5.,.2)).r-.5;
  float H=.205,h=s>0.?H*min(pow(s,2.35),.86+.016*jag):0.;
  float cone=smoothstep(w,-w,angle-h);
  if(cone>0.){
    // Gullies fan out from the crater; snow lies longest in them.
    float fan=x/max(.12,1.-pow(h/H,.55)+.16);
    float gully=texture2D(fields,vec2(fan*1.7+3.,angle*1.1),.5).g,fine=texture2D(fields,vec2(fan*6.1,angle*4.3),.5).r;
    float snow=smoothstep(.50,.62,angle/H+.30*(gully-.5)+.16*(fine-.5));
    float light_=(sun.x*cos(.1)+sun.z*sin(.1))*1.2,side=sat(.5+light_*smoothstep(-.5,.5,x*2.2)*1.0-light_*.5+(gully-.5)*.9+(fine-.5)*.5);
    vec3 rock=mix(vec3(.15,.21,.32),vec3(.27,.31,.40),gully*.7+fine*.3);
    vec3 white=mix(vec3(.60,.69,.85),vec3(1.,.985,.95),side);
    vec3 body=mix(rock*(.70+.5*side),white,snow)*(bounce*.92+keyLight*(.10+.36*side));
    float veil=.30+.60*exp(-angle*30.);
    c=mix(c,mix(body,fog,veil),cone);
  }
  float r1=fold(a,.17),r2=fold(a,.53),r3=fold(a,.81);
  float h1=.010+.052*smoothstep(.26,.74,r1),h2=.007+.040*smoothstep(.26,.72,r2),h3=.004+.026*smoothstep(.28,.72,r3);
  float gully=texture2D(fields,vec2(a*4.1,angle*3.+.3)).g;
  float A=smoothstep(w,-w,angle-h1),B=smoothstep(w,-w,angle-h2),C=smoothstep(w,-w,angle-h3);
  c=mix(c,mix(fog,vec3(.27,.38,.50)*(.62+.42*bounce),.42),A);
  c=mix(c,mix(fog,vec3(.17,.29,.34)*(.62+.42*bounce)*(.85+.3*gully),.62),B);
  c=mix(c,mix(fog,vec3(.12,.22,.19)*(.66+.42*bounce)*(.75+.5*gully),.74),C);
  c=mix(c,fog,.22*exp(-sq((angle-h3-.005)*120.))*(1.-C));
  return mix(c,mist,.8*rainCloud*max(cone,max(A,max(B,C))));
}`,
  // Low green hills inland; over the bay nothing but haze and the smoke
  // of ships.
  port:/*glsl*/`
vec3 mountain(vec3 d,float u,float angle,vec3 sky){
  float a=atan(d.x,-d.z),w=.0012,inland=smoothstep(-.12,.42,cos(a+1.13));
  float r1=texture2D(fields,vec2(a*.41,.37)).r*.62+texture2D(fields,vec2(a*1.3,.11)).g*.38,r2=texture2D(fields,vec2(a*.83+.4,.71)).r*.6+texture2D(fields,vec2(a*2.9,.23)).b*.4;
  float g=texture2D(fields,vec2(a*5.,angle*4.+.2)).g;
  float back=smoothstep(w,-w,angle-(.002+.034*smoothstep(.28,.74,r1)*inland)),front=smoothstep(w,-w,angle-(.0018+.018*smoothstep(.30,.72,r2)*inland));
  vec3 fog=fogTint(d);
  vec3 c=mix(sky,mix(fog,vec3(.34,.45,.48)*(.68+.36*bounce),.40),back*.9*inland);
  c=mix(c,mix(fog,vec3(.23,.34,.25)*(.68+.42*bounce)*(.8+.4*g),.52),front*inland);
  return mix(c,mist,.7*rainCloud*(back+front)*.5*inland);
}`,
  // Two ranks of mangrove, close and even once the forest begins.
  tide:/*glsl*/`
uniform float odometer;
vec3 mountain(vec3 d,float u,float angle,vec3 sky){
  float a=atan(d.x,-d.z),w=.0011,wood=smoothstep(14600.,16200.,odometer);
  float open=smoothstep(22700.,23500.,odometer)*smoothstep(.10,.55,cos(a-${SEA}));
  float t=texture2D(fields,vec2(a*1.9,.31)).r*.62+texture2D(fields,vec2(a*7.3,.77)).g*.38;
  float s=texture2D(fields,vec2(a*3.1+.4,.13)).g*.55+texture2D(fields,vec2(a*17.,.52)).b*.45;
  float back=smoothstep(w,-w,angle-mix(.0035+.0095*smoothstep(.30,.72,t),.0125+.0050*t,wood)),front=smoothstep(w,-w,angle-mix(.0010+.0085*smoothstep(.40,.74,s),.0060+.0065*s,wood));
  vec3 fog=fogTint(d);
  vec3 c=mix(sky,mix(fog,vec3(.38,.47,.44)*(.7+.3*bounce),.36),back*.8*(1.-open));
  c=mix(c,mix(fog,vec3(.23,.31,.20)*(.70+.4*bounce)*(.8+.4*s),.46),front*.9*(1.-open));
  return mix(c,mist,.7*rainCloud*(back+front)*.5*(1.-open));
}`,
  // Roofs beyond roofs, paler with every rank.
  city:/*glsl*/`
float block(float a,float n,float seed){float i=floor(a*n);return fract(sin(i*12.9898+seed*7.13)*43758.547);}
vec3 mountain(vec3 d,float u,float angle,vec3 sky){
  float a=atan(d.x,-d.z)+3.2,w=.0009;
  float area=smoothstep(.30,.66,texture2D(fields,vec2(a*.35,.2)).r);
  vec3 fog=fogTint(d),c=sky;
  for(int i=0;i<3;i++){
    float k=float(i),n=94.-16.*k,v=block(a,n,k+1.),q=block(a,n*.47,k+5.);
    float h=(.0060+.0035*k)+(.030-.007*k)*v*v*v*(.35+.9*area)+.006*q;
    float in_=smoothstep(w,-w,angle-h);
    float win=step(.45,fract(angle*900.))*step(.4,fract(a*n*6.))*step(.35,block(a,n*6.,floor(angle*900.)));
    vec3 body=mix(vec3(.40,.44,.47),vec3(.47,.43,.38),q)*(.62+.40*bounce)*(1.-.10*k)*(1.-.14*win);
    c=mix(c,mix(fog,body,.26+.13*k),in_*.92);
  }
  return mix(c,mist,.7*rainCloud*smoothstep(.05,.0,angle));
}`
}
