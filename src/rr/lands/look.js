// Finishes for the lands. Same light, haze, shadows and grain textures as
// the mountain road; only what they are painted on is new.
import * as T from 'three'
import {common} from '../light.js'
import {soilGLSL} from '../soil-view.js'
import {land} from './pick.js'
import {soils} from './soils.js'

const {abs}=Math
// A cheap sky for anything that mirrors it: horizon haze into blue, a
// little of the sun. The real sky shader is far too heavy to call here.
const skyTint=/*glsl*/`
vec3 skyTint(vec3 r){
  float h=max(0.,r.y);
  vec3 zenith=mix(vec3(.30,.47,.69),vec3(.23,.27,.42),dusk);
  vec3 c=mix(fogTint(r),zenith,(1.-exp(-h*3.1))*(1.-rainCloud));
  float s=sat(dot(r,sun));
  return c+keyLight*(.16*pow(s,24.)+1.1*pow(s,420.))*(1.-rainCloud);
}`

// ---- built things --------------------------------------------------------
const buildVertex=/*glsl*/`
attribute vec4 tint;
attribute vec3 finish;
varying vec3 P,N;
varying vec4 paint;
varying vec2 uvM;
flat varying float kind;
flat varying float seed;
uniform float clock,wind;
void main(){
  vec3 p=position,n=normal;
  kind=finish.z;uvM=finish.xy;paint=tint;
  seed=0.;
  #ifdef USE_INSTANCING
    mat4 frame=instanceMatrix;
    vec3 root=frame[3].xyz;
    seed=fract(dot(floor(root.xz),vec2(.1931,.3717)));
    if(abs(kind-8.)<.5){
      float gust=sin(clock*1.31+root.x*.043+root.z*.031)+.5*sin(clock*2.9+root.z*.21);
      float bend=finish.y*finish.y;
      p.x+=bend*(.11*gust+.05*sin(clock*4.7+p.y*1.9+p.x));
      p.z+=bend*.07*sin(clock*3.6+root.x+p.z*1.4);
    }
    P=(frame*vec4(p,1.)).xyz;
    N=mat3(frame)*(n/max(vec3(1e-4),vec3(dot(frame[0].xyz,frame[0].xyz),dot(frame[1].xyz,frame[1].xyz),dot(frame[2].xyz,frame[2].xyz))));
    #ifdef USE_INSTANCING_COLOR
      if(tint.r>.99&&tint.g<.01&&tint.b>.99)paint.rgb=instanceColor;
    #endif
  #else
    P=p;N=n;
  #endif
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`
const buildFrag=/*glsl*/`
varying vec3 P,N;
varying vec4 paint;
varying vec2 uvM;
flat varying float kind;
flat varying float seed;
uniform sampler2D chip,schist,boards;
uniform float damp,lampsOn;
`+skyTint+/*glsl*/`
float edgeOf(float x,float at,float w){float f=fwidth(x);return smoothstep(w+f,w-f*.2,abs(x-at));}
void main(){
  vec3 n=normalize(N),V=cameraPosition-P;
  float dist=length(V);V/=dist;
  if(dot(n,V)<0.)n=-n;
  int k=int(kind+.5);
  vec3 c=paint.rgb;
  float ao=paint.a,night=sat(dusk*.92+under+rainCloud*.35);
  // The inside of a bore never sees the sun: lamps every eight metres
  // over tiles and paint, and daylight that fades from the mouths.
  if(k==17){
    float bay=.5-.5*cos(uvM.y*.7853981634),u=uvM.x,day=ao*ao;
    float side=step(1.09,u)*step(u,3.95),vault=step(3.95,u);
    vec4 stain=texture2D(schist,vec2(uvM.y*.05,u*.08)),grit=texture2D(chip,vec2(uvM.y,u)*.4);
    vec2 t=vec2(uvM.y/.6,u/.3);float f=fwidth(t.x)+fwidth(t.y);
    vec2 e=abs(fract(t)-.5);
    float joint=smoothstep(.46,.49,max(e.x,e.y))*(1.-smoothstep(.35,1.1,f));
    vec3 tile=mix(vec3(.74,.73,.67),vec3(.13,.34,.36),smoothstep(3.42,3.44,u)*smoothstep(3.80,3.78,u));
    tile*=(1.-.34*joint)*(.90+.14*hash21(floor(t))*(1.-smoothstep(.3,1.,f)));
    vec3 a=mix(mix(vec3(.36,.355,.34),tile,side),vec3(.45,.44,.41),vault);
    a*=.80+.34*stain.b+.12*(grit.z-.5);
    float ring=smoothstep(.10,.02,abs(fract(uvM.y/16.)-.5)*16.);
    a*=1.-.35*ring*vault;
    float falls=mix(.42+.44*bay,.24+.52*bay*bay,vault);
    float shine=side*pow(bay,9.)*smoothstep(4.2,2.,u)*.16;
    vec3 col=a*(paint.rgb*falls+ambientLight(n,P)*day/max(.1,mix(1.,.452,under))*.8)+paint.rgb*shine;
    gl_FragColor=vec4(aerial(col,P),1.);return;
  }
  if(passId>.5){
    if(k==6){gl_FragColor=vec4(aerial(c*(.5+.9*night),P),1.);return;}
    if(k==7)c=texture2D(boards,uvM).rgb;
    c*=ambientLight(n,P)*ao+keyLight*(.10+sat(dot(n,sun)))*surfaceLight(P,n)*.9;
    gl_FragColor=vec4(aerial(c,P),1.);return;
  }
  float near=1.-smoothstep(26.,90.,dist);
  vec3 w=abs(n);
  vec2 wall=w.y>.7?P.xz:vec2(P.x*step(w.x,w.z)+P.z*step(w.z,w.x),P.y);
  vec4 grit=texture2D(chip,wall*.61),cloud=texture2D(fields,wall*.043+seed),streak=texture2D(schist,vec2(wall.x*.31,wall.y*.045)+seed);
  float grain=grit.z-.5,spec=.03,gloss=42.,mirror=0.,glow=0.,wrap=.10;
  if(k==0){c*=1.+grain*.16+(cloud.r-.5)*.13;}
  else if(k==1){
    // Concrete: form boards, rain streaks from the edges, algae low down.
    float lift=edgeOf(fract(uvM.y/1.24),.02,.010)*.4+edgeOf(fract(uvM.x/2.48),.02,.006)*.35;
    c*=.86+.30*cloud.g+grain*.26*near-lift*.16*near;
    c*=mix(1.,.62+.56*streak.b,.62*(1.-w.y*.7));
    c=mix(c,c*vec3(.66,.72,.50),(1.-ao)*.55*smoothstep(.38,.7,cloud.b));
  }else if(k==2){
    vec2 b=uvM/vec2(.25,.077);b.x+=.5*mod(floor(b.y),2.);
    float detail=1.-smoothstep(.25,1.2,max(fwidth(b.x),fwidth(b.y)));
    vec2 f=abs(fract(b)-.5);
    float joint=max(smoothstep(.45,.48,f.x),smoothstep(.39,.44,f.y))*detail;
    c*=.80+.42*mix(.5,hash21(floor(b)),detail)*(.8+.4*cloud.r);
    c=mix(c,vec3(.53,.50,.45),joint*.7);c*=.9+.3*grain;
  }else if(k==3){
    // Corrugated iron: seams, lapped sheets, rust where the water sits.
    float x=uvM.x/.076,fine=1.-smoothstep(.3,1.3,fwidth(x));
    float wave=cos(x*6.28318);
    vec3 side=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
    n=normalize(n+side*wave*.42*fine);
    float sheet=hash21(vec2(floor(uvM.x/.83),floor(uvM.y/2.4))+seed*40.);
    c*=.82+.24*sheet+.10*wave*fine;
    float worn=smoothstep(.52,.80,cloud.r*.5+streak.g*.42+sheet*.20);
    c=mix(c,vec3(.40,.215,.115)*(.7+.6*grit.b),worn*.74);
    spec=.16*(1.-worn);gloss=26.;mirror=.13*(1.-worn);
  }else if(k==4){
    c*=.90+.16*cloud.r+grain*.10*near;spec=.34;gloss=64.;mirror=.15;
    c=mix(c,vec3(.36,.21,.13),.42*smoothstep(.62,.84,streak.b*.5+cloud.g*.45));
  }else if(k==5||k==13){
    bool tall=k==13;
    float F=tall?3.7:3.15,B=tall?1.5:2.86;
    vec2 g=vec2(uvM.x/B,uvM.y/F),id=floor(g),f=fract(g);
    float r=hash21(id+floor(seed*97.)),r2=hash21(id.yx+floor(seed*61.)+7.);
    float fw=max(fwidth(g.x),fwidth(g.y));
    float clear_=1.-smoothstep(.35,1.1,fw);
    vec2 half_=tall?vec2(.47,.40):vec2(r2<.18?.17:.29,.235);
    vec2 q=abs(f-vec2(.5,tall?.5:.50));
    float inside=smoothstep(half_.x+fw*.6,half_.x-fw*.4,q.x)*smoothstep(half_.y+fw*.6,half_.y-fw*.4,q.y);
    inside=mix((half_.x*half_.y)*4.,inside,clear_);
    float bars=tall?0.:max(edgeOf(f.x*B,.5*B,.030),max(edgeOf(fract(f.x*B/.16),.5,.09)*.55,edgeOf(fract(f.y*F/.42),.5,.035)*.5))*near;
    vec3 wallC=c*(.86+.24*cloud.r+grain*.14)*mix(1.,.66+.5*streak.b,.55);
    // Sunshade shadow and the damp line under each sill.
    wallC*=1.-.30*clear_*smoothstep(.80,.74,f.y)*step(.735,f.y)*step(q.x,half_.x+.06)*(1.-rainCloud);
    wallC*=1.-.16*clear_*smoothstep(.27,.02,f.y)*step(q.x,half_.x);
    vec3 R=reflect(-V,n);
    vec3 room=mix(vec3(.085,.095,.10),vec3(.30,.25,.19)*(.5+r),r2*.55);
    float fres=.10+.62*pow(1.-sat(dot(n,V)),3.);
    vec3 pane=mix(room,skyTint(vec3(R.x,abs(R.y)+.04,R.z)),tall?.34+.5*fres:fres);
    if(tall)pane*=mix(vec3(.62,.80,.86),vec3(.86,.83,.70),step(.6,seed));
    float on=step(r,.16+.50*night)*smoothstep(.12,.55,night);
    pane=mix(pane,mix(vec3(1.,.80,.47),vec3(.80,.92,1.),step(.7,r2))*(.72+.4*r2),on*.86);
    c=mix(wallC,pane*(1.-bars*.62),inside);
    glow=on*inside*.62;
    // Split air conditioners below some windows.
    if(!tall&&r2>.72){
      vec2 a=abs(f-vec2(.70,.13))-vec2(.12,.07);
      float unit_=clear_*step(max(a.x,a.y),0.);
      c=mix(c,vec3(.72,.72,.69)*(.7+.5*step(.3,fract(f.x*9.))),unit_);
    }
    if(tall)c*=1.-.32*edgeOf(f.x,.0,.03)*clear_;
    spec=inside*.35;gloss=180.;
  }else if(k==6){
    float level=.72+.95*night;
    gl_FragColor=vec4(aerial(c*level,P),1.);return;
  }else if(k==7){
    c=texture2D(boards,uvM).rgb;
    float face=pow(sat(dot(n,V)),4.);
    glow=.10+face*(.07+.22*night);spec=.10;gloss=90.;
  }else if(k==8){
    wrap=.34;c*=.82+.36*cloud.g+grain*.18;
    float back=pow(sat(dot(-V,sun)),3.);
    c*=1.+.9*back*(1.-rainCloud);spec=.10;gloss=18.;
  }else if(k==9){
    float ring=fract(uvM.y*2.6);
    c*=.74+.42*streak.b+grain*.2-.12*smoothstep(.9,1.,ring)*near;
  }else if(k==10){
    vec3 R=reflect(-V,n);
    float fres=.06+.8*pow(1.-sat(dot(n,V)),4.);
    c=mix(c,skyTint(vec3(R.x,abs(R.y),R.z)),fres);spec=.6;gloss=300.;
  }else if(k==11){
    float straw=texture2D(schist,vec2(uvM.x*1.9,uvM.y*.21)).b;
    c*=.58+.72*straw+grain*.3;c*=.85+.2*fract(uvM.y*2.2);
  }else if(k==12){
    float s=fract(uvM.x/1.),f=fwidth(uvM.x);
    float d=smoothstep(.5-f,.5+f,s)*(1.-smoothstep(1.-f,1.,s));
    c=mix(c,vec3(.075,.075,.08),mix(d,.5,smoothstep(.4,1.,f)));c*=.86+.2*cloud.r+grain*.2;
  }else if(k==14){c*=.86+.26*cloud.r;wrap=.24;}
  else if(k==18){
    // Clipped leaf: dark between the shoots, a bright new flush on top.
    vec2 q=(w.y>.6?P.xz:vec2(P.x+P.z,P.y));
    float a=texture2D(chip,q*1.33).z,b=texture2D(schist,q*2.1+.3).b,m=1.-smoothstep(14.,60.,dist);
    float leaf=sat(.5+(a-.5)*1.5*m+(b-.5)*1.3*m+(cloud.g-.5)*.5);
    n=normalize(n+vec3(a-.5,(b-.5)*.4,cloud.b-.5)*1.1*m);
    c*=mix(.20,1.34,leaf)*(.76+.30*cloud.r);
    c+=vec3(.050,.056,.004)*smoothstep(.55,.95,leaf)*w.y;
    wrap=.30;spec=.10;gloss=20.;
  }else if(k==19){
    // Fired tiles in courses: a rounded rib and the lip of each row.
    vec2 g=uvM/vec2(.29,.27);float f=max(fwidth(g.x),fwidth(g.y)),fine=1.-smoothstep(.28,1.1,f);
    vec3 along=normalize(cross(n,vec3(0.,1.,0.))+1e-5);
    float rib=cos(g.x*6.28318),lip=fract(g.y);
    n=normalize(n+along*sin(g.x*6.28318)*.62*fine+vec3(0.,.22,0.)*(lip-.5)*fine);
    c*=.74+.26*hash21(floor(g))*fine+.13*(1.-fine)+.14*rib*fine;
    c*=1.-.42*smoothstep(.82,1.,lip)*fine;
    c*=.86+.28*cloud.r;c=mix(c,c*vec3(.80,.92,.70),smoothstep(.5,.8,streak.b*.6+cloud.g*.4)*.5);
    spec=.24;gloss=46.;mirror=.06;
  }
  else if(k==16){
    vec2 t=P.xz/.6;vec2 e=abs(fract(t)-.5);float f=fwidth(t.x)+fwidth(t.y);
    float joint=smoothstep(.47-f*.3,.49,max(e.x,e.y))*(1.-smoothstep(.3,1.,f));
    c*=(.84+.26*hash21(floor(t))*(1.-smoothstep(.3,1.,f))+grain*.2)*(1.-.35*joint);
  }
  float sh=surfaceLight(P,n),nl=dot(n,sun);
  float lit=sat(mix(nl,nl*.5+.5,wrap));
  if(k==8)lit=max(lit,sat(-nl)*.55);
  vec3 col=c*(ambientLight(n,P)*ao*(.94+.10*w.y)+keyLight*(lit+.12)*sh*mix(1.,ao,.45));
  vec3 H=normalize(V+sun);
  col+=keyLight*spec*pow(sat(dot(n,H)),gloss)*sh;
  if(mirror>0.){vec3 R=reflect(-V,n);col=mix(col,skyTint(R)*.9,mirror*(.35+.65*pow(1.-sat(dot(n,V)),3.))*ao);}
  float wet=damp*.17*w.y*step(0.,n.y);
  col*=1.-wet;
  col+=c*glow;
  gl_FragColor=vec4(aerial(col,P),1.);
}`

// ---- the plain -----------------------------------------------------------
// Fields are laid out in world metres, so the near ground, the far ground
// and two sheets that overlap at the interchange all show the same plots.
const plainGLSL=skyTint+soils[land?.terrain??'delta']+/*glsl*/`
vec3 floodedField(vec3 c,vec3 p,vec3 V,float wetness,float dist,float sh){
  if(wetness<.02)return c;
  vec2 t=texture2D(fields,p.xz*.31+clock*.011).rg-.5;
  vec3 n=normalize(vec3(t.x*.045,1.,t.y*.045));
  vec3 R=reflect(-V,n);R.y=abs(R.y);
  float fres=.05+.80*pow(1.-sat(dot(n,V)),3.6);
  float stems=smoothstep(.40,.62,texture2D(chip,p.xz*.93).b);
  float open=wetness*(1.-.62*stems*(1.-smoothstep(20.,90.,dist)));
  vec3 surface=mix(c*vec3(.60,.58,.52),skyTint(R),fres)+keyLight*.6*pow(sat(dot(R,sun)),900.)*sh;
  return mix(c,surface,sat(open));
}
`
const groundFrag=soilGLSL+/*glsl*/`
uniform sampler2D schist,chip,slate,groves;
uniform float damp,odometer;
uniform vec2 canopySample,terrainReach;
`+(land?.terrain==='tea'?'#define PLANTED\n':land?.terrain==='city'||land?.terrain==='port'?'#define URBAN\n':'')+plainGLSL+/*glsl*/`
void main(){
  if(P.y<.3)discard;
  vec3 n=normalize(N);
  float home=min(paint.x,1.),canopy=max(0.,paint.x-1.),sand=paint.y,town=paint.z;
  if(passId>.5){
    vec3 g=mix(vec3(.225,.300,.105),vec3(.37,.33,.25),town>1.02?0.:max(sand,town))*(.84+.3*texture2D(fields,P.xz*.05).r);
    g*=ambientLight(n,P)+keyLight*(.079+sat(dot(n,sun)))*surfaceLight(P,n);
    gl_FragColor=vec4(aerial(g,P),1.);return;
  }
  float delta=coord.y-odometer;
  float reach=abs(delta)/(delta>0.?terrainReach.x:terrainReach.y);
  if(reach>.72){
    float phase=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+canopySample.x);
    if(smoothstep(.90,.992,reach)>phase)discard;
  }
  vec3 V=cameraPosition-P;float dist=length(V);V/=dist;
  float sh=surfaceLight(P,n),wetness=0.;
  float off=coord.x;
  vec3 c;
  if(canopy>.02){
    c=mix(plainColour(P,n,V,dist,1.,0.,0.,wetness),crownColour(P,n),smoothstep(.02,.35,canopy));wetness=0.;
  }else if(town>1.02){
    // Clipped lawn with the stripes of the mower and a worn edge.
    vec4 a=texture2D(schist,P.xz*.47),m=texture2D(fields,P.xz*.093);
    float stripe=smoothstep(-.12,.12,sin(P.x*1.15+P.z*.62));
    c=mix(vec3(.170,.262,.068),vec3(.222,.330,.090),stripe)*(.74+.52*a.b)*(.86+.3*m.r);
    c=mix(vec3(.40,.37,.32),c,smoothstep(1.02,1.9,town));
  }else c=plainColour(P,n,V,dist,home,sand,town,wetness);
  // The bank of the road: mown grass, bare patches, a dusty shoulder.
  float side=1.-smoothstep(13.,24.,off);
#ifdef PLANTED
  side*=1.-smoothstep(.2,.6,-sand)*smoothstep(1.6,3.2,off);
#endif
  float slope=sat((1.-n.y)*9.);
  float verge=town>1.02?0.:max(side*slope,1.-smoothstep(.5,3.,off));
  if(verge>.01){
    vec4 a=texture2D(schist,P.xz*.47),b=texture2D(chip,P.xz*.83),m=texture2D(fields,P.xz*.093+P.y*.04);
    float fine=(b.z-.48)*(1.-smoothstep(22.,70.,dist));
    vec3 grass=mix(vec3(.168,.225,.062),vec3(.318,.392,.128),sat(a.b*.8+m.r*.7-.36));
    grass+=fine*.22+(a.b-.5)*.10;
    float bare=smoothstep(.55,.74,m.g*.7+a.a*.34);
    vec3 earth=vec3(.375,.315,.235)*(.82+.4*a.b)+fine*.24;
    grass=mix(grass,earth,bare*.72);
    float dust=1.-smoothstep(.15,1.1,off+.5*(m.r-.5));
    grass=mix(grass,vec3(.42,.385,.33)*(.84+.3*a.b)+fine*.3,dust*step(0.,off)*.9);
    // Between the kerbs of the median everything is turned soil and lawn.
    if(off<0.){grass=mix(vec3(.205,.285,.085),vec3(.33,.26,.18),smoothstep(.56,.70,m.g*.6+a.b*.35))*(.8+.42*a.b)+fine*.2;}
    c=mix(c,grass,verge);wetness*=1.-verge;
  }
#ifdef URBAN
  // A pavement of square flags behind a painted kerb.
  float walk=smoothstep(.3,.6,town)*(1.-step(1.02,town))*step(.0,off)*(1.-smoothstep(5.55,5.7,off))*smoothstep(.93,.985,n.y);
  if(walk>0.){
    vec2 q=vec2(off,coord.y)/.6,id=floor(q),f=abs(q-id-.5);
    vec4 m=texture2D(fields,P.xz*.093);
    float red=step(.5,fract((id.x+id.y)*.5)),fine=1.-smoothstep(14.,46.,dist);
    vec3 flag=mix(vec3(.455,.430,.385),mix(vec3(.47,.44,.39),vec3(.42,.235,.175),red),.35+.65*fine)*(.78+.24*hash21(id)*fine+.30*m.b);
    flag*=1.-.45*fine*smoothstep(.44,.49,max(f.x,f.y));
    float kerb=smoothstep(5.2,5.3,off)+1.-smoothstep(.28,.34,off);
    flag=mix(flag,mix(vec3(.62,.60,.54),vec3(.10,.10,.10),step(.5,fract(coord.y*.5))),min(1.,kerb)*.85);
    c=mix(c,flag,walk);wetness*=1.-walk;
  }
#endif
  vec4 contact=groundContact(P);
  c*=1.-.46*contact.z*contact.w;
  float nl=sat(dot(n,sun));
  c*=1.-damp*.15*(1.-wetness);
  vec3 col=c*(ambientLight(n,P)+keyLight*(nl+.10)*sh);
  col=floodedField(col,P,V,wetness,dist,sh);
  gl_FragColor=vec4(aerial(col,P),1.);
}`

// ---- the far country ------------------------------------------------------
const farVertex=/*glsl*/`
uniform vec2 terrainReach;
uniform float odometer;
attribute vec4 lie;
varying vec3 P,N;
varying float station;
varying vec3 land_;
void main(){
  float along=lie.x-odometer;
  float fade=abs(along)/(along<0.?terrainReach.y:terrainReach.x);
  vec3 p=position;
  float inside=max(lie.y,smoothstep(.70,.88,fade));
  p.y=mix(-9.,p.y-.16*(1.-lie.y),inside);
  P=p;N=normal;station=abs(along);
  land_=vec3(fract(lie.z),floor(lie.z)*.01-1.,lie.w);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(p-cameraPosition),1.);
}`
const farFrag=common+/*glsl*/`
uniform sampler2D schist,chip,groves;
uniform float odometer;
varying vec3 P,N;
varying float station;
varying vec3 land_;
`+plainGLSL+/*glsl*/`
void main(){
  if(P.y<.3)discard;
  vec3 V=cameraPosition-P;float dist=length(V);V/=dist;
  vec3 n=normalize(N);
  float home=land_.x,sand=land_.y,canopy=land_.z,wetness;
  vec3 c=plainColour(P,n,V,dist,home,sand,0.,wetness);
  c=mix(c,crownColour(P,n),smoothstep(.12,.42,canopy));
  wetness*=1.-smoothstep(.1,.3,canopy);
  vec3 col=c*(ambientLight(n,P)+keyLight*(sat(dot(n,sun))+.10));
  col=floodedField(col,P,V,wetness,dist,1.);
  float tail=smoothstep(3300.,3900.,station);
  if(tail>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<tail)discard;
  gl_FragColor=vec4(aerial(col,P),1.);
}`

export function landMaterials(u){
  const works=new T.ShaderMaterial({vertexShader:buildVertex,fragmentShader:common+buildFrag,uniforms:u,side:T.DoubleSide})
  works.name='Built surfaces'
  return {works,far:new T.ShaderMaterial({vertexShader:farVertex,fragmentShader:farFrag,uniforms:u,side:T.DoubleSide})}
}
export const landGround=groundFrag
