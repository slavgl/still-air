// Sky and generated textures adapted from Island Passage game.js and encounters.js.
function passageSky(){
 let seed=712
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const enhanced={value:1},cloudBank={value:null}
 const lunarMap=null,skyPlan=new T.Vector4(.4,.1,.46,0)
 const S={fog:{color:new T.Color()},add:m=>scene.add(m)}
const pixels=new Uint8Array(256*256*4)
for(let i=0;i<pixels.length;i++)pixels[i]=rand()*256
const grain=new T.DataTexture(pixels,256,256)
grain.wrapS=grain.wrapT=T.RepeatWrapping
grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
grain.generateMipmaps=grain.needsUpdate=true

function cloudVolume(){
 const width=128,height=32,data=new Uint8Array(width*width*height)
 let seed=7521
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 function puff(x,z,y,r,d,h){
  for(let j=max(1,Math.floor(y-h));j<=min(height-2,y+h);j++){
   const v=((j-y)/h)**2
   for(let k=Math.floor(z-d);k<=z+d;k++){
    const q=v+((k-z)/d)**2
    if(q>1)continue
    const row=(j*width+(k&127))*width
    for(let i=Math.floor(x-r);i<=x+r;i++){
     const f=1-q-((i-x)/r)**2
     if(f<=0)continue
     const index=row+(i&127)
     data[index]=min(255,max(data[index],f*305))
    }
   }
  }
 }
 for(let i=0;i<21;i++){
  const x=128*random(),z=128*random(),r=7+random()*11
  puff(x,z,5,r*1.3,r*.83,4)
  for(let j=0;j<15;j++){
   const a=random()*6.283,b=random(),w=r*(.18+random()*.36)
   const rise=3+w*(1.1-.56*b)
   const u=x+Math.cos(a)*b*r,v=z+Math.sin(a)*b*r*.72
   puff(u,v,rise,w,w*.84,rise*.86)
   for(let k=0;k<4;k++)puff(u+w*(random()-.5)*1.7,v+w*(random()-.5)*1.6,
    rise*(1.1+.59*random()),w*.47,w*.44,rise*.44)
  }
 }
 // Lift pockets within the common condensation level. Bake the relief
 // into density so shadow rays follow the same folds as the visible base.
 const layer=width*width
 function relief(n){
  const grid=Float32Array.from({length:n*n},()=>random()-.5)
  const ease=t=>t*t*(3-2*t)
  return (x,z)=>{
   const u=x*n/width,v=z*n/width,i=Math.floor(u),j=Math.floor(v)
   const a=ease(u-i),b=ease(v-j),k=(i+1)%n
   const row=r=>grid[r*n+i]*(1-a)+grid[r*n+k]*a
   return row(j)*(1-b)+row((j+1)%n)*b
  }
 }
 const rolling=relief(11),fold=relief(23),wisp=relief(41)
 for(let z=0;z<width;z++)for(let x=0;x<width;x++){
  const lift=2.5+3.1*rolling(x,z)+1.88*fold(x,z)+.84*wisp(x,z)
  // Read downwards in place, leaving the upper billows untouched.
  for(let j=15;j>0;j--){
   const y=max(0,j-lift*(1-j/16)**2),lo=Math.floor(y),p=z*width+x
   data[p+j*layer]=Math.round(data[p+lo*layer]*(1-y+lo)+data[p+(lo+1)*layer]*(y-lo))
  }
 }
 return {data,width,height}
}
  const bank=cloudVolume()
  const field=new T.Data3DTexture(bank.data,bank.width,bank.width,bank.height)
  field.format=T.RedFormat
  field.wrapS=field.wrapT=T.RepeatWrapping
  field.generateMipmaps=true
  field.minFilter=T.LinearMipmapLinearFilter;field.magFilter=T.LinearFilter
  field.needsUpdate=true

 cloudBank.value=field
const weather={
 enhanced,

 skyPlan:{value:skyPlan},sunsetStyle:{value:new T.Vector4()},
 stormCell:{value:new V()},sheetLight:{value:0},aurora:{value:0},rainbow:{value:0},
 haze:{value:S.fog.color},density:{value:.000127},breeze:{value:.3},
 night:{value:0},rainfall:{value:0},dusk:{value:0},clouds:{value:.3},lightDir:{value:new V()},
 gustDir:{value:new T.Vector2()},weatherTime:{value:0},rainTravel:{value:new T.Vector2()},mistLevel:{value:0}
}
// Angular tracks fixed in the sky once a shower begins. The voyage clock
// freezes in menus, so a photo or chart check cannot skip the display.
const meteors=Array.from({length:4},()=>new T.Vector4(0,0,0,0))
const trails=meteors.map(()=>new V())
const cloudField=`
 float cloudCover(vec2 world,float seconds){
  // Slow banks and a thinner, faster trailing layer. All passes use the
  // same world coordinates so a clearing travels across the shoreline.
  vec2 q=world-vec2(28.,-13.)*seconds;
  float fold=sin(q.y*.0034+sin(q.x*.0015)*1.7);
  float curl=sin(q.x*.006-q.y*.004+1.2*fold);
  float fringe=sin(.014*q.x+.008*q.y+2.3*curl-.093*seconds);
  float mass=.48*fold+.39*sin(q.x*.0023+q.y*.0016)+.23*curl+.1*fringe;
  return smoothstep(-.31,.54,mass);
 }
 vec3 patchLight(float shade,float night,float rain,float mist,float dusk){
  float sun=(1.-night)*(1.-.68*rain)*(1.-.76*mist);
  vec3 warm=vec3(1.12,1.09,1.04)+vec3(.09,.027,0.)*dusk;
  return mix(vec3(1.),mix(warm,vec3(.60,.68,.79),shade),sun);
 }
`
const galacticPole=new V(.87,-.49,-.045).normalize()
// A distant ridge and the rain behind it must converge to the same
// colour along the same sightline, including in the reflected camera.
const stormAirGLSL=`
 vec3 stormAir(vec3 haze,float elevation,float rain){
  float layer=smoothstep(.005,.23,elevation)*smoothstep(.05,.72,rain);
  return haze*mix(vec3(1.),vec3(.53,.59,.66),layer);
 }
`
const sky=new T.Mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
 uniforms:{...weather,eyeHeight:{value:0},cloudBank,finderScale:{value:1},grain:{value:grain},lunarMap:{value:lunarMap},galacticPole:{value:galacticPole},meteors:{value:meteors},trails:{value:trails}},side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 skyDir;varying float lens;uniform float finderScale;
 void main(){
  skyDir=position;
  lens=smoothstep(3.,13.,projectionMatrix[1][1]*finderScale);
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=p.xyww;
 }`,
 fragmentShader:stormAirGLSL+cloudField+`varying vec3 skyDir;varying float lens;uniform sampler2D grain,lunarMap;uniform vec4 skyPlan,sunsetStyle;
 uniform float eyeHeight;uniform float enhanced,rainfall,dusk,clouds,mistLevel,weatherTime,breeze,night,aurora,rainbow,sheetLight;
 uniform vec3 galacticPole,stormCell;
 uniform vec4 meteors[4];uniform vec3 trails[4];
 uniform vec3 lightDir,haze;
 uniform highp sampler3D cloudBank;
 // Integrate along the eye ray, with short probes toward the actual sun.
 // Texture Z is height. Horizontal travel is limited near the horizon.
 vec3 throughCloud(vec3 skyColor,vec3 ray,float alt,float facing,float marine){
  float fade=smoothstep(.064,.22,alt)*(1.-.75*marine)*(1.-night);
  vec2 anchor=cameraPosition.xz-vec2(28.,-13.)*weatherTime;
  float slope=inversesqrt(alt*alt+.014);
  vec2 start=(anchor+ray.xz*slope*max(230.,4500.-eyeHeight))/12800.+skyPlan.zx;
  vec2 span=ray.xz*(slope*.098);
  // Estimate the pixel footprint before any neighbouring ray exits.
  // Near the horizon a single pixel can cover several noise texels.
  vec2 flow=start+span*.42;
  vec2 dx=dFdx(flow),dy=dFdy(flow);
  if(fade<.001)return skyColor;
  // Sample toward the sun in cloud-space units. At dusk light travels
  // farther through the sides of the bank than through its roof.
  vec3 sunStep=lightDir.xzy*vec3(.025,.025,.25)*(1.+.55*dusk);
  float solarSide=pow(facing,4.);
  float skyFill=.5+.5*ray.y;
  vec3 base=mix(vec3(.29,.36,.48),vec3(.103,.077,.149),dusk);
  vec3 light=mix(vec3(.98,.96,.9),vec3(1.,.46,.22),dusk);
  base=mix(base,vec3(.042,.062,.094),rainfall);
  light=mix(light,vec3(.39,.47,.54),rainfall);
  vec3 sum=vec3(0.);
  float trans=1.;
  // Interleave samples spatially. Never change the pattern with frame time:
  // stills, slow pans and the reflected sky must not sparkle.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float forwardGlow=pow(facing,9.);
  // A grazing ray can cross 90 horizontal voxels. Keep the projected
  // distance per sample smooth as the lens tilts across the horizon.
  float travel=length(span)*128.;
  float steps=${mobile?"clamp(9.+.22*travel,10.,20.)":"clamp(17.+.44*travel,20.,42.)"};
  // Distort the bank as one continuous field. Keep wisps anchored to
  // the moving deck instead of stamping them on each sampled slice.
  vec3 billow=textureGrad(grain,flow*.39,dx*.54,dy*.54).rgb-.5;
  vec3 fray=textureGrad(grain,flow*1.09+billow.xy*.003,dx*1.65,dy*1.65).rgb-.5;
  vec3 thread=textureGrad(grain,flow*2.63+fray.xy*.001,dx*4.,dy*4.).rgb-.5;
  vec3 warp=billow+.35*fray+.095*thread;
  vec2 shear=vec2(.009,-.004)*(.35+.65*rainfall)*(.6+warp.z);
  start+=warp.xy*.009;
  float stride=1./steps;
  float lod=clamp(log2(max(1.,travel*stride*1.12)),0.,1.4);
  float extinction=(.29+.18*rainfall)*slope*20.*stride;
  for(int i=0;i<42;i++){
   float h=(float(i)+.5+.085*(jitter-.5))*stride;
   if(h>=1.)break;
   vec3 p=vec3(start+(span+shear*h)*h,h+warp.z*.055);
   float core=textureLod(cloudBank,p,lod).r;
   if(core<.016)continue;
   float shade=textureLod(cloudBank,p+sunStep*.54,max(.75,lod)).r;
   float farShade=textureLod(cloudBank,p+sunStep*1.76,1.65).r;
   // Filter detail along the ray. Unfiltered texels repeat in stripes
   // where successive depth slices project to the same curl.
   float erosion=textureLod(grain,p.xy*.44+vec2(h*.016,-h*.023)+weatherTime*.00013,lod*.68).g;
   float curl=warp.x+.45*warp.z;
   float edge=smoothstep(.016,.21,core)*(1.-core);
   float density=smoothstep(.035,.72,core+(.20*(erosion-.5)+.12*curl)*edge);
   float optical=2.86*shade+1.64*farShade+.52*density;
   float direct=exp(-optical);
   // One wider scattering lobe lets skylight leak into thick shoulders.
   float bounce=.32*exp(-.38*optical);
   float scatter=.035+.38*h+.59*direct+bounce;
   vec3 lit=mix(base,light,min(1.,scatter*scatter));
   // Let light wrap around low lobes and deepen the recesses between them.
   float underside=1.-smoothstep(.14,.46,h);
   float shelter=smoothstep(.09,.8,.65*shade+.35*farShade);
   float folds=clamp(.58*(core-shade)+.39*(shade-farShade)+.25*curl+.27*(erosion-.5),-.48,.48);
   lit*=1.+underside*(.09-.47*shelter)+folds*(.39+.31*underside);
   // Blue skylight in recesses, soft copper beneath the lower lobes.
   lit+=vec3(.018,.033,.063)*shelter*skyFill*(1.-rainfall*.58);
   lit+=dusk*vec3(.29,.074,.014)*underside*(.28+.72*solarSide)*(1.-shelter*.74);
   lit+=light*edge*direct*(.13+.44*forwardGlow)*(1.-rainfall*.68);
   lit+=light*underside*max(0.,core-shade)*.32;
   lit+=base*(.12+.26*h)*density;
   lit+=light*(.1+.59*forwardGlow)*direct*(1.-density*.64)*(1.-rainfall);
   float opacity=1.-exp(-density*extinction);
   sum+=trans*opacity*lit;
   trans*=1.-opacity;
   if(trans<.018)break;
  }
  // Thin haze separates high banks from nearby fragments.
  sum=mix(sum,skyColor*(1.-trans),(.07+.21*marine)*(1.-smoothstep(.09,.47,alt)));
  float weight=fade*mix(.48,.97,smoothstep(.19,.44,clouds));
  return mix(skyColor,skyColor*trans+sum,weight);
 }
 void main(){
  vec3 dir=normalize(skyDir);
  float alt=max(0.,dir.y);
  float facing=max(0.,dot(dir,lightDir));
  vec3 top=mix(vec3(.072,.36,.69),vec3(.078,.092,.15),rainfall);
  top=mix(top,vec3(.135,.075,.24),dusk);
  vec3 color=mix(haze,top,1.-exp(-alt*4.5));
  vec3 glow=mix(vec3(1.,.88,.68),vec3(1.,.35,.072),dusk);
  color+=glow*(.5*pow(facing,13.)+.78*pow(facing,125.))*(1.-rainfall);
  // Two altitudes share the same grain texture. Rotate octaves
  // to break up the square noise grid and shear the high cloud layer.
  vec2 sky=dir.xz/(alt+.195);
  vec2 drift=vec2(.00048,.00018)*weatherTime+vec2(.083,.071)*skyPlan.z;
  vec2 uv=sky*.009+cameraPosition.xz*.000003-drift;
  mat2 spin=mat2(.8,.6,-.6,.8);
  vec2 warp=texture2D(grain,spin*uv*.64+weatherTime*vec2(.000061,-.000085)).gb-.5;
  uv+=warp*.0024;
  vec2 mid=spin*uv*2.13;
  float bank=texture2D(grain,uv).r*.58+texture2D(grain,mid).g*.42;
  float curls=texture2D(grain,spin*mid*2.12).b*.67+texture2D(grain,mid*4.72).r*.23+texture2D(grain,spin*mid*10.1).g*.10;
  // Taller, slower towers behind a wind-sheared lower deck. Sample
  // along the sun vector to shadow hollows without marching a volume.
  vec2 sunUV=normalize(lightDir.xz);
  vec2 highUV=spin*uv*.73+drift*.39+.0016*warp;
  vec2 curlUV=spin*mid*2.12;
  float tower=texture2D(grain,highUV).r;
  float billows=texture2D(grain,curlUV*2.8+.003*warp+weatherTime*vec2(-.00041,.00032)).g;
  // Resolve wispy edges gradually with focal length, including reflections.
  float lace=0.;
  if(lens>.001){
   vec2 detail=spin*curlUV*13.+warp*.023;
   lace=lens*(.68*texture2D(grain,detail).b+.32*texture2D(grain,spin*detail*3.17).r-.5);
   billows+=.55*lace;
  }
  // Project the moving shadow field back onto a low cloud deck.
  vec2 deck=cameraPosition.xz+sky*max(130.,4500.-eyeHeight);
  float front=cloudCover(deck,weatherTime);
  float mass=bank*.58+curls*.19+tower*.16+billows*.07;
  float upSun=texture2D(grain,uv+.0016*sunUV).r*.58+
     texture2D(grain,mid+spin*sunUV*.0034).g*.42;
  float relief=clamp(.48+2.4*(bank-upSun)+.62*(billows-.5),0.,1.);
  float shadow=smoothstep(.42,.76,texture2D(grain,highUV+spin*sunUV*.003).r);
  float cotton=smoothstep(.525,.70,tower*.65+bank*.20+billows*.15);
  mass+=.075*cotton*smoothstep(.07,.32,alt);
  // Sample three heights along the sightline. Wind shear separates
  // the top of a billow from its darker, flatter base.
  float towerDepth=0.,sunDepth=0.;
  if(alt>.015&&night<.999){
   for(int j=0;j<3;j++){
    float h=float(j)*.5;
    vec2 level=uv+sky*(.00091*h)+h*vec2(.00052,-.00026)+.0017*warp;
    float lump=texture2D(grain,level).r;
    float edgeDetail=texture2D(grain,spin*level*4.34+.002*warp).g;
    float field=.54*lump+.18*edgeDetail+.28*tower-.13*(h-.34)*(h-.34)+.026*lace;
    float filled=smoothstep(.51,.66,field+.058*rainfall);
    towerDepth+=filled*(1.-towerDepth)*.68;
    sunDepth+=filled*smoothstep(.38,.73,texture2D(grain,level+sunUV*.0024).r)*.33;
   }
  }
  towerDepth*=smoothstep(.015,.17,alt);
  mass+=towerDepth*.108+(.083+.052*rainfall)*(front-.5)+.035*lace;
  float threshold=.64-clouds*.39;
  float cover=smoothstep(threshold,threshold+.155,mass);
  // Thin, wind-combed ice cloud with broken ends and crosswind shear.
  vec2 high=spin*sky*vec2(.006,.018+.004*skyPlan.y)-drift*vec2(.24,-.46);
  high+=.0032*warp.yx+.0021*(texture2D(grain,high*.61).gr-.5);
  float veil=.61*texture2D(grain,high).g+.39*texture2D(grain,spin*high*2.07+.004*warp).r;
  float wisps=smoothstep(.4,.85,veil*.64+.36*curls+.12*lace);
  vec2 edge=vec2(.0006,-.0011);
  float lit=texture2D(grain,uv+edge).r*.58+texture2D(grain,mid+spin*edge*2.13).g*.42;
  float contour=clamp(.53+1.85*(bank-lit)+.46*(curls-.5),0.,1.);
  float rim=4.*cover*(1.-cover);
  vec3 shade=mix(vec3(.29,.37,.49),vec3(.102,.048,.116),dusk);
  vec3 bright=mix(vec3(1.,.97,.89),vec3(1.,.36,.126),dusk);
  shade=mix(shade,vec3(.028,.045,.079),rainfall);
  bright=mix(bright,vec3(.29,.36,.42),rainfall);
  color=mix(color,bright,wisps*.31);
  vec3 lining=mix(shade,bright,contour*contour);
  lining+=glow*(.22+rim*.64)*pow(facing,21.)*(1.-rainfall);
  lining*=.76+.56*relief-.19*shadow;
  lining=mix(lining,mix(shade,bright,smoothstep(.26,.94,.47+.6*relief-.68*sunDepth)),towerDepth*.67);
  lining+=glow*rim*(.06+.28*relief)*(.21+.79*facing)*(1.-rainfall);
  color=mix(color,mix(shade,bright,.23+.53*relief),cotton*.55);
  if(enhanced>.5){
   // Soft self-shadowing inside tall banks, with a sun-facing rim.
   float pocket=towerDepth*sunDepth;
   lining*=1.-.43*pocket;
   lining+=bright*rim*(.14+.27*facing)*smoothstep(.28,.8,relief)*(1.-sunDepth);
  }
  color=mix(color,lining,cover);
  float diffusion=smoothstep(.04,.72,mistLevel);
  float disc=(1.-smoothstep(.019-.012*diffusion,.0215+.028*diffusion,length(dir-lightDir)));
  disc*=(1.-smoothstep(.23,.62,rainfall))*(1.-.97*diffusion);
  color+=vec3(1.,.93,.59)*disc*1.7*(1.-.75*cover)*(1.-rainfall);
  float marine=min(1.,mistLevel);
  color=mix(haze,color,smoothstep(.0,.108+.058*rainfall,alt)*(1.-marine*(.76-.43*smoothstep(.07,.44,alt))));
  if(marine>.001){
   float opening=(1.-front)*(1.-cover)*smoothstep(.11,.48,alt);
   color=mix(color,vec3(.38,.63,.86),.52*opening*marine);
   color=mix(color,haze*1.12,marine*.56*pow(facing,16.)*smoothstep(.0,.085,alt));
  }
  if(rainfall>.001){
   float shelf=smoothstep(.05,.22,alt)*(1.-smoothstep(.29,.65,alt));
   float depth=smoothstep(.34,.78,mass+.08*front);
   color*=1.-rainfall*shelf*(.16+.31*front)*depth;
   if(enhanced>.5){
    // A distant shower shears sideways below the cloud base.
    vec2 bearing=normalize(dir.xz+vec2(.0001))+.13*alt*vec2(.88,.48);
    vec2 track=bearing*.021+weatherTime*vec2(.00011,-.00006);
    float shower=smoothstep(.39,.73,texture2D(grain,track).r);
    float streak=texture2D(grain,track*9.+alt*.002).g;
    float sheet=shower*(1.-smoothstep(.045,.24+.11*shower,alt))*smoothstep(.0,.047,alt);
    color=mix(color,haze*vec3(.69,.76,.83),rainfall*sheet*(.3+.44*streak));
   }
   float gap=pow(facing,6.)*(1.-.79*front)*(1.-.73*depth);
   color+=rainfall*vec3(.39,.42,.44)*gap*smoothstep(.01,.21,alt);
  }
  if(dusk>.001){
   // Peach near the sun, rose on the opposite horizon, indigo overhead.
   // The second bank runs across the wind, leaving a gap at the disc.
   float distanceSun=length(dir-lightDir);
   // Wind-sheared scattering breaks up the colour above a backlit ridge.
   float amber=exp(-6.6*length((dir-lightDir)*vec3(.84,1.28,.84)));
   // Distort the scatter with the same moving cloud field as the sky.
   float scatter=clamp(.55*bank+.31*curls+.14*billows,0.,1.);
   float aureole=exp(-(22.+18.*scatter)*distanceSun);
   float low=smoothstep(.0,.16,alt);
   vec3 horizon=mix(vec3(.53,.324,.313),vec3(.99,.468,.189),facing*facing);
   vec3 twilight=mix(horizon,vec3(.22,.213,.326),smoothstep(.04,.37,alt));
   twilight=mix(twilight,vec3(.042,.092,.214),smoothstep(.18,.69,alt));
   twilight+=vec3(1.,.40,.085)*(amber*.52+aureole*.49);
   // The antisolar side keeps a cool band below the pink afterglow.
   float eastGlow=smoothstep(.03,.15,alt)*(1.-smoothstep(.16,.35,alt))*(1.-facing);
   twilight+=vec3(.086,.019,.034)*eastGlow;
   twilight=mix(twilight,vec3(.137,.142,.242),.25*(1.-facing)*(1.-smoothstep(.036,.15,alt)));
   vec3 grade=vec3(.075,-.008,-.103)*sunsetStyle.y+vec3(.026,-.049,.086)*sunsetStyle.z;
   twilight+=grade*(.36+.64*exp(-4.2*alt));
   vec2 band=mat2(.96,.28,-.28,.96)*sky*vec2(.006,.012)+vec2(alt*.007,.017*alt)-drift*.29;
   band+=vec2(.006,.007)*warp+.0032*(texture2D(grain,spin*uv*1.79).gr-.5);
   vec2 stratus=texture2D(grain,band).rg;
   vec2 ribbons=spin*band*vec2(2.7,3.8)+.004*warp;
   float silk=mix(texture2D(grain,ribbons).b,texture2D(grain,ribbons*2.16+curlUV*.24).r,.32);
   float streak=smoothstep(.46,.74,.55*stratus.x+.21*silk+.24*curls);
   float flame=smoothstep(.39,.77,.64*veil+.36*silk+.11*lace);
   float back=exp(-4.2*alt);
   twilight=mix(twilight,mix(vec3(.88,.237,.188),vec3(1.,.563,.23),amber)+grade,(.17*flame+.14*streak)*(.36+.64*back)*sunsetStyle.w);
   float billow=.47*mass+.25*stratus.y+.19*bank+.09*silk;
   vec2 scud=texture2D(grain,band*vec2(5.6,8.9)+.004*warp).rb-.5;
   billow+=.067*scud.x+.028*scud.y+.041*(curls-.5);
   float massed=smoothstep(.494,.611,billow+.065*towerDepth-.13*aureole+sunsetStyle.x+.024*lace);
   float edgeLight=4.*massed*(1.-massed);
   vec3 bankShade=mix(vec3(.172,.118,.16),vec3(.071,.082,.148),low);
   vec3 underside=mix(vec3(.56,.273,.207),vec3(1.,.46,.142),facing*facing);
   float warmth=clamp(.46*contour*contour+.42*back+.23*amber+.14*scud.y,0.,1.);
   bankShade+=vec3(.024,.007,.069)*sunsetStyle.z;
   underside+=grade*.85;
   float hollow=towerDepth*sunDepth;
   vec3 bankLight=mix(bankShade,underside,clamp(warmth+.13*towerDepth-.38*hollow+.12*lace,0.,1.));
   bankLight+=vec3(.91,.37,.132)*edgeLight*(.105+.29*amber+.15*contour);
   bankLight*=.79+.47*relief-.14*shadow;
   bankLight+=towerDepth*(underside*.19*(1.-sunDepth)-bankLight*.27*sunDepth);
   bankLight+=underside*(.16+.21*amber)*edgeLight*relief;
   bankLight+=vec3(1.,.61,.24)*edgeLight*pow(facing,8.)*(.12+.26*relief)*(1.-sunDepth);
   twilight=mix(twilight,mix(bankShade,underside,.24+.39*relief),cotton*.32*sunsetStyle.w);
   if(enhanced>.5){
    vec2 offset=vec2(dot(dir.xz,vec2(lightDir.z,-lightDir.x)),alt-lightDir.y);
    vec2 rays=offset/max(.025,length(offset));
    vec2 aperture=rays*.014+weatherTime*vec2(.00018,-.00012);
    float shaft=smoothstep(.38,.72,texture2D(grain,aperture).r+.18*(texture2D(grain,aperture*3.).g-.5));
    twilight+=vec3(.195,.102,.032)*shaft*pow(facing,9.)*smoothstep(.03,.13,distanceSun)*(1.-massed);
    bankLight*=1.-.32*hollow;
    bankLight+=vec3(.43,.235,.097)*edgeLight*(1.-sunDepth)*pow(facing,4.);
   }
   twilight=mix(twilight,bankLight,massed*(enhanced>.5?.29:.81));
   float wisps=smoothstep(.29,.69,silk*.39+stratus.x*.37+veil*.24);
   twilight+=vec3(.96,.57,.21)*aureole*(.68+.32*wisps)*(1.-.77*massed);
   twilight+=vec3(.22,.093,.038)*(wisps-.46)*exp(-3.8*distanceSun)*(1.-massed);
   float radius=length((dir-lightDir)*vec3(1.,1.08,1.));
   float sunFace=1.-smoothstep(.0205,.0235,radius);
   twilight+=vec3(.16,.092,.033)*exp(-62.*abs(radius-.021))*(1.-massed);
   twilight=mix(twilight,vec3(1.,.96,.68),sunFace*(1.-.76*massed));
   // Enrich the sky and its reflection before the horizon haze blends in.
   float luminance=dot(twilight,vec3(.2126,.7152,.0722));
   twilight=max(vec3(0.),mix(vec3(luminance),twilight,1.10));
   color=mix(color,mix(haze,twilight,smoothstep(-.062,.085,dir.y)),dusk);
  }
  if(enhanced>.5){
   float solar=length(dir-lightDir);
   color=mix(color,throughCloud(color,dir,alt,facing,marine),smoothstep(.018,.18,solar));
   color+=vec3(.5,.235,.069)*exp(-19.*solar);
   color=mix(color,vec3(1.,.98,.78),1.-smoothstep(.017,.019,solar));
  }
  if(rainfall>.001){
   // Ragged scud drifts under the shelf, dissolving into the same mist
   // as the ridges. The opaque horizon hides the far terrain boundary.
   float shelfHeight=.213+.086*warp.g+.033*(curls-.5);
   float rainVeil=smoothstep(.05,.72,rainfall)*(1.-smoothstep(.09,shelfHeight,alt));
   float hanging=smoothstep(.46,.71,bank*.48+curls*.24+veil*.28);
   float lowBank=1.-smoothstep(.18,.47,alt);
   float throat=smoothstep(.32,.68,.46*mass+.32*bank+.22*curls);
   float opening=smoothstep(.18,.81,facing)*(1.-throat);
   color*=1.-rainfall*(hanging*.23+throat*.16)*lowBank;
   color+=vec3(.125,.147,.169)*rainfall*opening*lowBank*(1.-.64*hanging);
   // Fall streaks dissolve into the horizon before the ridge line.
   vec2 windswept=normalize(dir.xz+vec2(.0001))+.29*alt*vec2(.9,-.43);
   vec2 showerUV=windswept*.045+weatherTime*vec2(.00019,-.00008);
   float shafts=texture2D(grain,showerUV+warp*.0016).b;
   float rainLayer=smoothstep(.35,.73,.59*shafts+.26*bank+.15*curls);
   color=mix(color,haze*vec3(.62,.73,.81),rainfall*lowBank*rainLayer*.54);
   color=mix(color,stormAir(haze,alt,rainfall),rainVeil);
  }
  if(sheetLight>.001){
   vec3 source=normalize(vec3(stormCell.x,.17,stormCell.z));
   float facingCell=max(0.,dot(dir,source));
   color+=vec3(.28,.34,.46)*sheetLight*pow(facingCell,11.)*(.46+.54*cover)*smoothstep(.01,.15,alt);
   // A fixed, crooked channel with a short fork below the cloud base.
   if(facingCell>.94&&stormCell.y<.28){
    float u=dot(dir.xz,vec2(-stormCell.z,stormCell.x)),h=alt+.31*stormCell.x;
    float bend=texture2D(grain,vec2(h*.21,.64)).r-.5;
    float fine=texture2D(grain,vec2(h*.91,.27)).g-.5;
    float channel=u+.13*(alt-.12)+bend*.029+fine*.009;
    float fork=channel+.54*(.113-alt)+.012*fine;
    float d=min(abs(channel),abs(fork)*1.9+.4*max(0.,alt-.113));
    float width=clamp(fwidth(u),.00065,.005);
    float bolt=(1.-smoothstep(.0,width*1.3,d))*min(1.,.0017/width)+.22*exp(-d*172.);
    float veil=smoothstep(.027,.085,alt)*(1.-smoothstep(.128,.205,alt));
    color+=vec3(.68,.79,1.)*bolt*veil*sheetLight*(1.-smoothstep(.035,.28,stormCell.y));
   }
  }
  // Broken rays fan out from the solar disc. Attenuate the halo as
  // the view turns away, and let foreground terrain mask it naturally.
  if(facing>.84&&night<1.){
   vec3 east=normalize(cross(lightDir,vec3(0.,1.,0.)));
   vec2 offset=vec2(dot(dir,east),dot(dir,cross(east,lightDir)));
   float radius=length(offset);
   // Follow a full circle around the sun without folding the lower half
   // of the sky onto the upper half. The drifting gaps modulate each ray.
   vec2 path=offset*(.015/max(.001,radius))+vec2(.0018,.00064)*weatherTime;
   vec2 gaps=texture2D(grain,path).rg;
   float ray=.64*gaps.x+.36*texture2D(grain,path*2.3-drift).g;
   float shaft=smoothstep(.35,.82,ray)*smoothstep(.055,.16,radius)*(1.-smoothstep(.17,.48,radius));
   float flare=pow(max(0.,-(mat3(viewMatrix)*lightDir).z),32.);
   float veil=mix(1.-.64*marine,.81*(1.-front),rainfall)*(1.-night)*(.95-.68*cover)*smoothstep(.0,.085,alt);
   float filterLight=(1.-.69*cover)*(.63+.54*gaps.y);
   color+=glow*veil*((.044+.061*dusk*filterLight)*shaft+.128*flare*exp(-10.*radius));
  }
  if(rainbow>.001){
   float radius=dot(dir,-lightDir);
   vec3 band=(vec3(.734,.744,.754)-radius)*125.;
   color+=rainbow*smoothstep(.0,.13,alt)*(.24*exp(-band*band));
  }
  if(night>0.){
   float r=length(dir-lightDir);
   float pixel=max(.00001,length(dFdy(dir)));
   vec3 dark=mix(vec3(.021,.067,.137),vec3(.001,.005,.023),smoothstep(0.,.32,alt));
   vec3 east=normalize(cross(lightDir,vec3(0.,1.,0.)));
   float phaseGlow=.61+.39*cos(skyPlan.w);
   float litSide=dot(dir,east)*sin(skyPlan.w)/max(.0215,r);
   float haloDistance=max(.0215,r);
   dark+=phaseGlow*vec3(.62,.8,1.)*(.10*exp(-12.*haloDistance)+.23*exp(-66.*haloDistance))*(1.+.65*litSide);
   // Directional coordinates avoid a seam at the meridian. The dust
   // filaments and star clouds stay fixed as atmospheric layers drift.
   float latitude=dot(dir,galacticPole);
   if(abs(latitude)<.44){
    // Follow the same great circle as the star clusters. Put the
    // longitude seam below the horizon so neither end stretches.
    vec3 along=normalize(cross(vec3(0.,1.,0.),galacticPole));
    vec3 up=cross(galacticPole,along);
    float longitude=atan(dot(dir,along),dot(dir,up));
    float centre=longitude-1.03;
    float bulge=exp(-5.2*centre*centre);
    vec2 field=vec2(-longitude,latitude)*vec2(.046,.071)+vec2(.02,.31);
    vec2 basin=textureLod(grain,field,0.).rg-.5;
    vec2 whorl=textureLod(grain,spin*field*3.2+basin*.003,0.).gb-.5;
    float dust=textureLod(grain,field*9.6+whorl*.002,0.).b-.5;
    float lane=latitude+.083*basin.r+.031*whorl.y+.014*dust;
    // Broken, branching dust lanes and cool knots around the warmer core.
    vec2 fine=textureLod(grain,spin*field*29.+whorl*.013,0.).rb-.5;
    float spur=lane+.049+.07*basin.g+.024*whorl.x+.012*fine.r;
    float width=clamp(1.+1.2*basin.y+.84*whorl.r,.43,1.65);
    float split=(1.-.79*exp(-1330.*lane*lane/width))*(1.-.55*exp(-6300.*spur*spur));
    float clouds=clamp(.56+.55*basin.g+.38*whorl.x+.3*dust,.05,1.);
    float band=(.24*exp(-29.*lane*lane)+.76*exp(-109.*lane*lane))*split;
    float core=smoothstep(.29,.87,clouds+.25*whorl.y+.19*fine.g);
    vec3 tint=mix(vec3(.016,.038,.098),vec3(.068,.054,.105),core);
    tint=mix(tint,vec3(.114,.071,.048),core*smoothstep(-.11,.29,basin.r+.4*dust));
    float knots=smoothstep(.15,.45,fine.y+.49*dust+.42*whorl.y);
    tint+=vec3(.034,.016,.032)*knots;
    // Resolve a pale core and mottled dust lanes without brightening the horizon.
    float filaments=clamp(.89+.88*whorl.y+.63*dust+.53*fine.x,.27,1.68);
    // Warm central bulge behind the rift, fading to bluer outer arms.
    float windowLight=smoothstep(.03,.22,alt)*(1.-smoothstep(.30,.44,abs(latitude)));
    windowLight*=smoothstep(.028,.23,r+.08*(1.-phaseGlow));
    float gas=exp(-44.*lane*lane)*bulge*split;
    float dustLight=smoothstep(.37,.83,clouds+.36*fine.x);
    vec3 coreLight=vec3(.069,.045,.023)*gas*(.25+.75*dustLight);
    vec3 armLight=mix(tint*vec3(.65,.87,1.09),tint,bulge);
    float grains=textureLod(grain,field*96.+fine*.003,clamp(log2(pixel*1200.),0.,3.)).g;
    float starscape=.88+.36*grains*grains;
    dark+=windowLight*(coreLight+armLight*band*clouds*(1.35+1.02*bulge))*filaments*starscape;
   }
   for(int i=0;i<4;i++){
    if(meteors[i].w>0.){
     vec3 head=normalize(meteors[i].xyz);
     vec3 line=normalize(meteors[i].xyz-trails[i])-head;
     float f=clamp(dot(dir-head,line)/max(dot(line,line),.000001),0.,1.);
     float d=length(dir-normalize(head+line*f));
     float tail=1.-f;
     float age=meteors[i].w;
     float ignition=smoothstep(0.,.14,age);
     float burn=ignition*(1.-smoothstep(.54,.75,age));
     float flare=1.+.85*exp(-430.*(age-.54)*(age-.54));
     float train=ignition*(1.-smoothstep(.58,1.,age));
     float width=.00014+.00043*tail;
     float feather=width+.56*pixel;
     float streak=exp(-d*d/(feather*feather))*width/feather;
     float spark=length(dir-head);
     vec3 trailTint=mix(vec3(.31,.56,.95),vec3(1.,.94,.77),tail*burn);
     dark+=trailTint*(1.45*streak+.04*exp(-415.*d))*tail*train*(.32+.68*burn*tail);
     dark+=vec3(1.,.93,.83)*burn*flare*(1.16*exp(-spark/(.00086+.29*pixel))+.061*exp(-190.*spark));
    }
   }
   if(aurora>.001&&dir.z<0.){
    // Two curtains at different distances. Folds travel along the
    // lower rim while the vertical rays drift more slowly above it.
    float time=weatherTime*.14;
    float bearing=atan(dir.x,-dir.z);
    vec3 curtains=vec3(0.);
    for(int layer=0;layer<2;layer++){
     float far=float(layer);
     float u=bearing+far*.76+alt*(.14-.23*far);
     float fold=sin(u*4.7+time*.53)+.36*sin(11.*u-time*.82);
     float arc=u+.087*fold+.021*sin(u*18.+time);
     vec2 ripple=texture2D(grain,vec2(arc*.057+time*.0016,.34+far*.27)).rg-.5;
     float edge=.184-.065*far+.058*fold+.024*sin(arc*17.-time)+.031*ripple.x;
     float h=alt-edge;
     float rayUV=arc+.035*h*fold+.018*ripple.y;
     vec2 strands=texture2D(grain,vec2(.31*rayUV+.003*time,.21+.006*h+far*.31)).rg;
     float silk=texture2D(grain,vec2(rayUV*.93-time*.006,.57+far*.15)).b;
     float ray=.25+.46*strands.x+.29*silk;
     float activity=smoothstep(.09,.86,.49+.54*ripple.y+.31*sin(arc*7.+time));
     float height=.078+.15*activity+.075*strands.y;
     float curtain=smoothstep(-.024,.008,h)*exp(-max(0.,h)*2.1/height);
     float seam=exp(-abs(h)*85.);
     vec3 tint=mix(vec3(.013,.46,.21),vec3(.043,.23,.31),smoothstep(.005,.092,h));
     tint=mix(tint,vec3(.32,.055,.29),smoothstep(.069,.22,h));
     curtains+=(tint*curtain*ray+vec3(.031,.096,.051)*seam)*(.14+.89*activity)*(1.-.48*far);
    }
    dark+=curtains*aurora*(.52+.48*smoothstep(.02,.13,r))*smoothstep(0.,.79,-dir.z)*smoothstep(.019,.11,alt);
   }
   // Diffuse harbour glow stays low over the settlements.
   vec2 coastDir=normalize(dir.xz+vec2(.00001));
   vec2 town=vec2(-4490.,11950.)-cameraPosition.xz;
   float glowTown=pow(max(0.,dot(coastDir,normalize(town+.01))),10.)*(1.-smoothstep(3000.,11800.,length(town)));
   dark+=vec3(.053,.021,.005)*glowTown*exp(-alt*11.);
   // A distant aircraft beacon moves continuously across the sky.
   float flight=weatherTime*.011+skyPlan.x*6.;
   vec3 plane=normalize(vec3(sin(flight),.215+.043*cos(flight*4.),-cos(flight)));
   float signal=pow(max(0.,cos(4.1*weatherTime)),22.);
   dark+=vec3(1.,.21,.064)*(.07+.57*signal)*exp(-length(dir-plane)/max(.00041,pixel*.65));
   float cirrus=smoothstep(.47,.74,.37*mass+.43*veil+.2*wisps+.06*lace)*smoothstep(.012,.14,alt);
   float fringe=smoothstep(.047,.19,alt)*(1.-smoothstep(.22,.41,alt));
   dark+=vec3(.005,.011,.02)*fringe*(.27+.73*curls);
   dark+=vec3(.008,.015,.024)*fringe*cirrus*(.29+.71*phaseGlow);
   dark+=vec3(.008,.015,.032)*phaseGlow*exp(-7.*r)*smoothstep(.028,.13,alt);
   float silver=4.*cirrus*(1.-cirrus)*exp(-5.4*r);
   dark*=1.-.39*cirrus*smoothstep(.03,.16,r);
   dark+=phaseGlow*vec3(.016,.025,.042)*wisps*cirrus*exp(-2.9*r)*smoothstep(.015,.17,alt);
   dark+=vec3(.42,.64,1.)*(.03*silver+.004*cirrus)*smoothstep(.026,.09,r)*smoothstep(.01,.12,alt);
   // Anchor lunar north to the sky, independent of orbit, zoom and roll.
   // Composite the opaque disc over stars and halo to retain contrast.
   float radius=.0215;
   float aa=max(.00001,.62*fwidth(r));
   if(r<radius+aa){
    vec3 north=cross(east,lightDir);
    vec2 face=vec2(dot(dir,east),dot(dir,north))/radius;
    face=mat2(.966,.259,-.259,.966)*face;
    float z=sqrt(max(0.,1.-dot(face,face)));
    vec2 mapUV=.5+vec2(atan(face.x,z)*.159155,asin(clamp(face.y,-1.,1.))*.31831);
    float lod=max(.5,log2(max(1.,aa*205./radius))+.16);
    vec3 rock=textureLod(lunarMap,mapUV,lod).rgb;
    float relief=clamp(.76+(dot(rock,vec3(.25,.65,.10))-.49)*1.18,.48,.94);
    float limb=.81+.19*z;
    // Side light picks out relief along the terminator. Filter it out
    // when the lunar disc is only a few pixels across.
    vec2 stepUV=vec2(.0028,0.)*sign(sin(skyPlan.w));
    float ridge=rock.g-textureLod(lunarMap,mapUV+stepUV,lod).g;
    float lit=face.x*sin(skyPlan.w)+z*cos(skyPlan.w);
    float grazing=(1.-smoothstep(.0,.48,abs(lit)))*abs(sin(skyPlan.w));
    relief=clamp(relief+ridge*grazing*1.7,.34,1.);
    limb*=.69+.31*smoothstep(.0,.51,lit);
    vec3 moon=mix(vec3(.69,.78,.93),vec3(1.,.975,.895),relief)*relief*limb;
    float terminator=max(.026,aa/radius);
    lit+=.048*ridge*grazing;
    vec3 earthshine=dark*.82+vec3(.009,.016,.026)*relief*(.77+.23*z);
    moon=mix(earthshine,moon,smoothstep(-terminator,terminator,lit));
    dark=mix(dark,moon,1.-smoothstep(radius-aa,radius+aa,r));
   }
   color=mix(color,dark,night);
  }
  gl_FragColor=vec4(color,1.);
  gl_FragColor=LinearTosRGB(gl_FragColor);
 }`
}))
sky.frustumCulled=false;sky.renderOrder=5
if(R)S.add(sky)


 weather.sunsetStyle.value.set(-.07,.27,.15,.7)
 sky.userData.update=()=>{
   sky.material.uniforms.eyeHeight.value=camera.position.y
   weather.weatherTime.value=time.value
   weather.dusk.value=1-mode.value
   weather.clouds.value=.39
   weather.breeze.value=.125
   weather.haze.value.setHex(mode.value?0xc4e4ed:0xbcbcc7)
   weather.lightDir.value.set(-.08,mode.value?.49:.21,-1).normalize()
   sun.position.copy(weather.lightDir.value)
   sun.color.setHex(mode.value?0xffedce:0xffb16c)
 }
 return sky
}
