const T=THREE,V=T.Vector3,{sin,cos,min,max,abs,PI}=Math,rand=Math.random,clamp=T.MathUtils.clamp
const mobile=matchMedia('(pointer:coarse)').matches
const R=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:!mobile}),scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,5,55000)
const white=0xfff5dc,navy=0x152738,steel=0x85939b,green=0x75ff91,red=0xff3355
function mesh(p,g,c,x,y,z){
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);p.add(m);return m
}
function box(x,y,z,w,h,d,c,p){return mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
function oval(p,c,x,y,z,w,h,d){mesh(p,new T.SphereGeometry(1,24,16),c,x,y,z).scale.set(w,h,d)}
function rig(p){return {tube(a,b,r,c,n=7){
 const A=new V(...a),B=new V(...b),m=mesh(p,new T.CylinderGeometry(r,r,A.distanceTo(B),n),c,...A.clone().lerp(B,.5))
 m.quaternion.setFromUnitVectors(new V(0,1,0),B.sub(A).normalize())
}}}
const plane=floatplane()
scene.add(plane,new T.HemisphereLight(0xfff8ec,0xa8c4ef,1.65))
const sun=new T.DirectionalLight(0xffd39b,2.5);sun.position.set(-1,.6,-.4);scene.add(sun)
const step=24.72,unit=i=>(i-768)*step,idx=x=>x/step+768
// Small racing fleet below the approach to the estuary.
for(const [a,b,angle] of [[765,1062,.5],[778,1071,.2],[784,1050,.9],[811,1030,-.6],[842,1026,1]]){
 const boat=new T.Group()
 boat.position.set(unit(a),0,unit(b));boat.rotation.y=angle
 boat.scale.setScalar(2.3);scene.add(boat)
 oval(boat,white,0,1,0,2.5,1.6,8)
 box(0,11,0,.18,22,.18,navy,boat)
 for(const side of [-1,1]){
 const sail=new T.BufferGeometry().setFromPoints([new V(0,3,0),new V(0,side<0?17:22,0),new V(2,3,side*7)])
 sail.computeVertexNormals()
 const cloth=mesh(boat,sail,side<0?0xf35925:white,0,0,0)
 cloth.material.side=T.DoubleSide
 }
}
const time={value:0},mode={value:0},buffer=new T.WebGLRenderTarget(mobile?384:768,mobile?216:432),mirror=camera.clone()
const noise=`
float hash(vec2 p){vec3 h=fract(p.xyx*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
float n(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
`
function paint(geometry,code,uniforms={}){
 const m=new T.Mesh(geometry,new T.ShaderMaterial({uniforms:{time,mode,...uniforms},side:T.DoubleSide,
 vertexShader:`varying vec3 p;varying vec2 st;varying vec4 sc;
 void main(){st=uv;p=(modelMatrix*vec4(position,1.)).xyz;sc=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=sc;}`,
 fragmentShader:`varying vec3 p;varying vec4 sc;varying vec2 st;uniform float time,mode;uniform sampler2D tex,habitat,reflection;uniform float waterLevel,clipLevel;
 ${noise}
 void main(){
 vec3 d=normalize(p-cameraPosition),sun=normalize(vec3(-.08,mix(.21,.49,mode),-1.));
 float dist=length(p-cameraPosition),g=max(0.,dot(d,sun));
 vec3 mist=mix(vec3(.82,.68,.67),vec3(.76,.846,.89),mode);
 vec3 c;
 ${code}
 gl_FragColor=vec4(c,1.);
 }`}))
 scene.add(m);return m
}
const sky=passageSky()
const sea=paint(new T.PlaneGeometry(42000,42000).rotateX(-PI/2),`
 vec2 uv=sc.xy/sc.w*.5+.5;
 vec2 q=p.xz*.038;
 float f=n(q*vec2(1.,4.)+time*.5)*.65+n(q*.29-time*.2)*.35;
 vec2 at=vec2(uv.x,1.-uv.y)+(f-.5)*vec2(.003,.010);
 vec3 ref=texture2D(tex,at).rgb*.4;
 for(int i=1;i<4;i++){
 vec2 off=vec2(.001,.005)*float(i);
 ref+=.1*(texture2D(tex,at+off).rgb+texture2D(tex,at-off).rgb);
 }
 c=mix(vec3(.015,.358,.433)+.078*n(q*.009),ref,.2+.63*pow(1.-abs(d.y),3.));
 c+=.067*(f-.5)+vec3(1.,.81,.53)*pow(max(0.,dot(reflect(d,vec3(0,1,0)),sun)),135.)*smoothstep(.53,.8,f);
 c=mix(c,mist,smoothstep(5000.,16000.,dist));
`,{tex:{value:buffer.texture}})

const lakeTarget=new T.WebGLRenderTarget(mobile?512:800,mobile?288:450),waterLevel={value:-100},clipLevel={value:-999}
const lakes=[[655,514],[768,570],[700,593],[867,281],[1062,522],[1058,476],[1097,430],[793,816],[750,834],[458,990],[505,1092],[256,908],[405,793],[407,848],[425,941],[1295,1351],[556,168],[566,368],[386,464],[466,802],[645,828]]
let heights
function ground(x,z){return heights[Math.round(idx(z))*1536+Math.round(idx(x))]||0}
async function build(){
 heights=new Int16Array(await (await fetch('range.bin?v=5')).arrayBuffer())
 const [tex,habitat]=await Promise.all(['forest.jpg?v=5','habitat.png'].map(url=>new T.TextureLoader().loadAsync(url)))
 tex.anisotropy=4
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
 const w=min(96,767-col*96),h=min(96,767-row*96)
 const g=new T.PlaneGeometry(w*2*step,h*2*step,w,h).rotateX(-PI/2)
 g.translate(unit(1+col*192+w),0,unit(1+row*192+h))
 for(let i=0;i<(w+1)*(h+1);i++){
 const X=1+col*192+i%(w+1)*2,Z=1+row*192+Math.floor(i/(w+1))*2
 g.attributes.position.setY(i,heights[X+Z*1536])
 g.attributes.uv.setXY(i,(X+.5)/1536,1-(Z+.5)/1536)
 }
 paint(g,`
 if(p.y<max(.4,clipLevel))discard; c=texture2D(tex,st).rgb;
 vec3 mask=texture2D(habitat,st).rgb;
 // Granite grain and fine fractures fade with the pixel footprint.
 vec2 q=vec2(p.x+.47*p.z,p.y-.22*p.x+.16*p.z);
 float flakes=n(q*.083)+.52*n(q*.24);
 float detail=n(p.xz*.17)+.52*n(p.xz*.43);
 float attenuation=1.-smoothstep(4.,40.,length(fwidth(p)));
 float facets=n(q*vec2(.027,.009)+n(q*.007)*.8);
 float strata=abs(n(q*vec2(.085,.021)+facets)-.54);
 float rock=1.+.25*(facets-.5)+.22*(strata-.2);
 float crowns=n(p.xz*.071)+.5*n(p.xz*.13);
 c*=mix(rock,.80+.25*crowns,mask.g);

 c*=1.+attenuation*mix((flakes-.76)*.32,(detail-.76)*.41,mask.g);
 c=mix(c,c*vec3(.89,1.04,1.16),mode);
 if(mask.r>.015){
  vec2 at=sc.xy/sc.w*.5+.5;
  float ripple=n(p.xz*vec2(.08,.37)+time*.45)-.5;
  vec3 lake=mix(vec3(.09,.54,.51),vec3(.012,.32,.39),smoothstep(.08,.68,mask.r));
  if(abs(p.y-waterLevel)<4.){
   vec3 ref=texture2D(reflection,vec2(at.x,1.-at.y)+vec2(.002,.011)*ripple).rgb;
   lake=mix(lake,ref,.25+.61*pow(1.-abs(d.y),3.));
  }
  lake+=.028*ripple+vec3(1.,.65,.33)*pow(max(0.,dot(reflect(d,vec3(0,1,0)),sun)),165.)*smoothstep(-.18,.41,ripple);
  c=mix(c,lake,smoothstep(.06,.21,mask.r));
 }
 float haze=1.-exp(-pow(dist*.00010,1.28));
 c+=vec3(.24,.108,.042)*pow(g,7.)*(1.-exp(-dist*.00033))*(1.-mode);
 
 c=mix(c,mix(mix(vec3(.47,.47,.59),vec3(.424,.561,.683),mode),mist,smoothstep(2000.,16700.,dist)),haze);
 c=mix(c,mist,smoothstep(18300.,25400.,dist));
 `,{tex:{value:tex},habitat:{value:habitat},waterLevel,clipLevel,reflection:{value:lakeTarget.texture}})
 }
 const atlas=treeAtlas()
 const map=document.createElement('canvas');map.width=map.height=1536
 const ctx=map.getContext('2d');ctx.drawImage(habitat.image,0,0)
 const data=ctx.getImageData(0,0,1536,1536).data
 // A tapered crown with intersecting sprays. Each tree has a solid center
 // from above, with the original Douglas fir silhouette around the perimeter.
 const quad=new T.BufferGeometry(),verts=[],uvs=[]
 for(let j=0;j<5;j++){
  const a=j*2*PI/5,b=(j+1)*2*PI/5
  verts.push(.165*cos(a),.14,.165*sin(a),0,1,0,.165*cos(b),.14,.165*sin(b))
  uvs.push(.4,.27,.5,.88,.6,.27)
 }
 for(let j=0;j<2;j++){
  const a=PI*.5*j
  for(const [u,v] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
   verts.push((u-.5)*.78*cos(a),v-.06,(u-.5)*.78*sin(a));uvs.push(u,v)
  }
 }
 quad.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 quad.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 const mat=new T.ShaderMaterial({
 uniforms:{atlas:{value:atlas},canopy:{value:tex},mode,clipLevel},side:T.DoubleSide,
 vertexShader:`uniform sampler2D canopy;varying vec4 groundTint;attribute vec4 tree;attribute vec2 style;varying vec2 st;varying vec3 tint;varying float elevation;
 void main(){
 vec3 root=tree.xyz;
 float dist=distance(cameraPosition,root);
 groundTint=vec4(texture2D(canopy,vec2(.5)+root.xz*vec2(1.,-1.)/37969.).rgb,smoothstep(260.,1950.,dist));
 float h=tree.w*(1.-smoothstep(1900.,3300.,dist));
 float a=style.x*3.74;
 vec3 local=position;
 local.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz;
 vec3 p=root+h*local;elevation=p.y;
 st=vec2((uv.x+mod(floor(style.x),4.))/8.,(uv.y+floor(style.x/4.))*.5);
 tint=mix(vec3(.59,.76,.87),vec3(1.61,1.35,.87),style.y)*(.56+.68*uv.y+.33*local.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`varying vec4 groundTint;uniform sampler2D atlas;uniform float mode,clipLevel;varying vec2 st;varying vec3 tint;varying float elevation;
 void main(){
 vec4 t=texture2D(atlas,st);if(t.a<.24||elevation<clipLevel)discard;
 vec3 c=mix(pow(t.rgb,vec3(.4545))*tint,groundTint.rgb,groundTint.w*.83+.17);
 float haze=1.-exp(-pow((gl_FragCoord.z/gl_FragCoord.w)*.00011,1.28));
 gl_FragColor=vec4(mix(c,mix(vec3(.47,.47,.59),vec3(.424,.561,.683),mode),haze),1.);
 }`})
 let seed=91
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 for(let j=0;j<24;j++)for(let i=0;i<24;i++){
 const trees=[],styles=[]
 for(let l=0;l<(mobile?5600:8500);l++){
 const X=i*64+random()*64,Z=j*64+random()*64
 const k=(Math.floor(X)+1536*Math.floor(Z))*4
 if(data[k]||data[k+1]<random()*220||X<1||Z<1||X>=1535||Z>=1535)continue
 const a=Math.floor((X-1)*.5)*2+1,b=Math.floor((Z-1)*.5)*2+1
 const f=(X-a)*.5,g=(Z-b)*.5,o=a+b*1536
 const y=f+g<=1?heights[o]*(1-f-g)+heights[o+2]*f+heights[o+3072]*g:
 heights[o+3074]*(f+g-1)+heights[o+2]*(1-g)+heights[o+3072]*(1-f)
 if(y<6||y>1510)continue
 trees.push(unit(X),y,unit(Z),(16+random()*21)*min(1,(1510-y)/350))
 styles.push(random()*7.999,data[k+2]/255)
 }
 if(!styles.length)continue
 const geo=new T.InstancedBufferGeometry().copy(quad)
 geo.setAttribute('tree',new T.InstancedBufferAttribute(new Float32Array(trees),4))
 geo.setAttribute('style',new T.InstancedBufferAttribute(new Float32Array(styles),2))
 geo.instanceCount=styles.length/2
 geo.boundingSphere=new T.Sphere(new V(unit(i*64+32),700,unit(j*64+32)),1430)
 const m=new T.Mesh(geo,mat)
 m.userData.center=geo.boundingSphere.center;scene.add(m)
 }
 load.hidden=true;requestAnimationFrame(loop)
}
build()
let x=unit(715),z=unit(1120),y=670,yaw=.49,bank=0,pitch=0,photo=false,paused=false,aim=0,tilt=0,fov=50,last=0,keys={},timer
const db=new Promise(resolve=>{
 const req=indexedDB.open('StillAir',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('shots',{autoIncrement:true})
 req.onsuccess=()=>resolve(req.result)
})
async function shots(action='count',arg){
 const store=(await db).transaction('shots','readwrite').objectStore('shots')
 return new Promise((ok,no)=>{const q=arg?store[action](arg):store[action]();q.onsuccess=()=>ok(q.result);q.onerror=no})
}
const refresh=async()=>count.textContent=await shots()
refresh()
let powers=[1,1],choosing=false,selfie=false,magnification=1,portraitAz=0,portraitTilt=0
const cameraLabel=cam.innerHTML
function selectMode(state){
 choosing=state;choose.hidden=!state
 cam.innerHTML=state?'Cancel':cameraLabel
}
function toggle(){
 if(!photo){selectMode(!choosing);return}
 photo=false;finder.hidden=true;hud.hidden=false;fingers.clear()
}
function setPower(n){
 magnification=clamp(n,1,10)
 zoom.textContent=Number(magnification.toFixed(1))+'×'
}
function compose(px,py){
 const pointer=new T.Vector2(px/innerWidth*2-1,1-py/innerHeight*2)
 const ray=new T.Raycaster();ray.setFromCamera(pointer,camera)
 selfie=ray.intersectObject(plane,true).some(hit=>hit.object!==plane.userData.prop)
 const target=selfie?null:ray.intersectObjects(scene.children.filter(m=>m.material?.uniforms?.habitat||m===sea),false).find(h=>h.point.y>=0)
 const dir=target?target.point.clone().sub(plane.position).normalize():ray.ray.direction
 aim=Math.atan2(dir.x,-dir.z);tilt=Math.asin(dir.y)
 portraitAz=yaw+az;portraitTilt=clamp(.298+el,-.21,1.48)
 powers=[1,1];keys={};selectMode(false);photo=true;hud.hidden=true;finder.hidden=false;fingers.clear();setPower(1)
}
flip.onclick=()=>{powers[+selfie]=magnification;selfie=!selfie;setPower(powers[+selfie])}
guide.onclick=()=>grid.hidden=!grid.hidden
zoom.onclick=()=>setPower([1,2,3,5,7,10].find(n=>n>magnification+.01)||1)
cam.onclick=back.onclick=toggle
pause.onclick=()=>{paused=!paused;pause.textContent=paused?'▶':'Ⅱ'}
light.onclick=()=>mode.value=1-mode.value
roll.onclick=async()=>{
 album.hidden=false;photos.replaceChildren()
 for(const a of (await shots('getAll')).reverse()){
 const el=document.createElement('div')
 el.innerHTML='<img src="'+a.src+'"><div class=row>'+a.title+' · '+a.mm+' mm　<a href="'+a.src+'" download="'+a.title+'.jpg">Download ↓</a></div>'
 photos.append(el)
 }
 if(!photos.children.length)photos.textContent='Tap Camera, then pick the scenery or your plane to frame your first shot.'
}
closeRoll.onclick=()=>album.hidden=true
function message(t){toast.hidden=false;toast.textContent=t;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,1700)}
const mm=()=>Math.round(12/(selfie?.22:.425)*magnification)
again.onclick=()=>{proof.hidden=true}
resumeFlight.onclick=()=>{proof.hidden=true;toggle()}
sharePhoto.onclick=async()=>{
 const file=new File([await (await fetch(printPhoto.src)).blob()],savePhoto.download,{type:'image/jpeg'})
 try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')message('Use Download to keep a copy')}
}
snap.onclick=async()=>{
 if(!proof.hidden)return
 const dpr=R.getPixelRatio()
 let src
 try{
  R.setDrawingBufferSize(1800,1200,1)
  draw(true)
  src=canvas.toDataURL('image/jpeg',.96)
 }finally{
  R.setDrawingBufferSize(innerWidth,innerHeight,dpr);draw()
 }
 printPhoto.src=savePhoto.href=src
 savePhoto.download='Still Air - '+place.textContent+' - '+Date.now()+'.jpg'
 where.textContent=place.textContent
 stamp.textContent='SQUAMISH   /   BC\n'+Math.round(y)+' M   '+mm()+' MM'
 sharePhoto.hidden=!navigator.share
 savedStatus.textContent='Saving…';proof.hidden=false
 gate.animate([{background:'#fff9'},{background:'transparent'}],{duration:240})
 try{await shots('add',{src,title:place.textContent+(selfie?" · Floatplane":""),mm:mm()});refresh();savedStatus.textContent='Saved to roll'}catch{savedStatus.textContent='Storage full'}
}
onkeydown=e=>{
 if(e.repeat)return
 const k=e.code;keys[k]=true
 if(!proof.hidden){if(k==='Escape'||k==='Space')again.click();return}
 if(!album.hidden){if(k==='Escape')closeRoll.click();return}
 if(k==='KeyC'||k==='KeyB'||(photo||choosing)&&k==='Escape')toggle()
 if(photo&&k==='KeyF')flip.click()
 if(k==='KeyP'&&!photo)pause.click()
 if(k==='Space'){e.preventDefault();if(photo)snap.click();else if(choosing)compose(innerWidth/2,innerHeight/2);else toggle()}
 if(photo&&k==='KeyG')grid.hidden=!grid.hidden
 if(k==='KeyR'&&!photo){resetView();relocate(0)}
}
onkeyup=e=>keys[e.code]=false
onblur=()=>keys={}

for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys[b.dataset.key]=false
 b.oncontextmenu=e=>e.preventDefault()
}
let tap=null
// Only pointers that start in the scene can participate in a pinch.
const fingers=new Map(),canvas=R.domElement
let orbit=0,elevation=0,scale=1,az=0,el=0,range=1
function resetView(){
 orbit=az=elevation=el=0;scale=range=1;fingers.clear()
}
centerView.onclick=resetView
function zoomBy(factor){
 if(photo)setPower(magnification*factor)
 else scale=clamp(scale*factor,.34,min(2.35,1.68*max(1,camera.aspect)))
}
function span(){
 const [a,b]=fingers.values()
 return max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
canvas.onpointerdown=e=>{
 tap=choosing&&!fingers.size?[e.clientX,e.clientY]:null
 canvas.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
}
canvas.onpointerup=e=>{
 if(tap&&choosing&&fingers.has(e.pointerId))compose(e.clientX,e.clientY)
 tap=null;fingers.delete(e.pointerId)
}
canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
canvas.onpointermove=e=>{
 const pt=fingers.get(e.pointerId)
 if(!pt)return
 if(tap&&Math.hypot(tap[0]-e.clientX,tap[1]-e.clientY)>6)tap=null
 const before=fingers.size===2?span():0
 let dx=e.clientX-pt.x,dy=e.clientY-pt.y
 pt.x=e.clientX;pt.y=e.clientY
 if(before){zoomBy(span()/before);return}
 if(fingers.size!==1)return
 if(photo&&selfie){
  portraitAz+=dx*PI/min(820,innerWidth*.8)
  portraitTilt=clamp(portraitTilt+dy*1.65/min(650,innerHeight*.72),-.26,1.48)
 }else if(photo){
  const speed=.85/(gate.clientHeight*magnification)
  aim-=dx*speed;tilt=clamp(tilt+dy*speed,-1.56,1.45)
 }else{
  if(abs(dy)<abs(dx)*.24)dy=0
  else if(abs(dx)<abs(dy)*.24)dx=0
  orbit+=dx*PI/min(820,innerWidth*.8)
  elevation=clamp(elevation+dy*1.65/min(650,innerHeight*.72),-.51,1.05)
 }
}
canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0015))}
onresize=()=>{R.setSize(innerWidth,innerHeight);R.setPixelRatio(min(devicePixelRatio,mobile?1.1:1.4));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
onresize()
const flights=[
 ['Howe Sound',715,1120,670,.49],
 ['Lake Lovely Water',704,495,1560,-1.88],
 ['Tantalus Range',563,435,2350,-.88],
 ['Forest Lakes',442,1038,1350,.32],
 ['Squamish Estuary',926,978,480,.18]]
let route=0
function relocate(i){
 route=i;resetView();bank=pitch=0
 const [name,X,Z,h,heading]=flights[i]
 x=unit(X);z=unit(Z);y=max(h,ground(x,z)+200);yaw=heading
 message(name)
}
place.onclick=()=>relocate((route+1)%flights.length)
function draw(capture=false){
 sky.userData.update()
 camera.aspect=capture?1.5:innerWidth/innerHeight
 const crop=photo&&!capture?gate.getBoundingClientRect().height/innerHeight:1
 sky.material.uniforms.finderScale.value=1/crop
 camera.fov=photo?2*Math.atan((selfie?.22:.425)/(magnification*crop))*180/PI:51
 camera.updateProjectionMatrix()
 plane.visible=false;sea.visible=false
 mirror.copy(camera);mirror.position.y*=-1;mirror.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ')
 let closest=3600
 waterLevel.value=-100
 for(const [a,b] of lakes){
 const distance=Math.hypot(unit(a)-x,unit(b)-z)
 if(distance<closest){closest=distance;waterLevel.value=ground(unit(a),unit(b))}
 }
 if(waterLevel.value>0){
 mirror.position.y+=2*waterLevel.value
 clipLevel.value=waterLevel.value+3
 for(const m of scene.children)if(m.material?.uniforms?.reflection)m.material.uniforms.reflection.value=null
 R.setRenderTarget(lakeTarget);R.render(scene,mirror)
 for(const m of scene.children)if(m.material?.uniforms?.reflection)m.material.uniforms.reflection.value=lakeTarget.texture
 clipLevel.value=-999
 mirror.position.y=-camera.position.y
 }
 sky.position.copy(mirror.position)
 R.setRenderTarget(buffer);R.render(scene,mirror);R.setRenderTarget(null)
 sky.position.copy(camera.position);sea.visible=true;plane.visible=!photo||selfie;R.render(scene,camera)
}
function loop(now){
 requestAnimationFrame(loop)
 const dt=min(.08,(now-last)/1000);last=now
 if(!album.hidden||!proof.hidden)return
 const turn=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),lift=+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)
 if(!paused||photo)time.value+=dt
 if(!photo&&!paused){
 let dir=turn
 if(max(abs(x),abs(z))>14600 && x*sin(yaw)-z*cos(yaw)>0)dir=x*cos(yaw)+z*sin(yaw)>0?-1:1
 bank+=(dir-bank)*dt*3.6;yaw+=bank*dt*.53
 pitch+=(lift*.55-pitch)*dt*3
 x+=sin(yaw)*dt*108;z-=cos(yaw)*dt*108
 y=clamp(y+sin(pitch)*dt*128,65,3550)
 let floor=0
 for(let i=0;i<=500;i+=25)floor=max(floor,ground(x+i*sin(yaw),z-i*cos(yaw))+128-i*.42)
 y=max(y+(max(y,floor)-y)*dt*3,ground(x,z)+90)
 }
 place.textContent=idx(z)>985?'Howe Sound':idx(x)<810?'Tantalus Range':idx(x)>1010?'Coast Mountains':idx(z)>740?'Squamish Estuary':'Squamish Valley'
 for(const [name,X,Z] of flights.slice(1,4))if(Math.hypot(idx(x)-X,idx(z)-Z)<80)place.textContent=name
 plane.position.set(x,y+(photo?0:sin(time.value*2)*.23),z)
 plane.userData.prop.rotation.z=time.value*27
 plane.rotation.set(pitch,-yaw,-bank*.68,'YXZ')
 const ease=1-Math.exp(-14*dt)
 az+=(orbit-az)*ease;el+=(elevation-el)*ease;range+=(scale-range)*ease
 centerView.hidden=abs(orbit)+abs(elevation)+abs(scale-1)<.001
 const arm=28.46*max(1,.88/camera.aspect)/range
 const dist=arm*cos(.298+el)
 camera.position.set(x-dist*sin(yaw+az),y+arm*sin(.298+el),z+dist*cos(yaw+az))
 if(photo){
  if(selfie){
   portraitAz+=turn*dt;portraitTilt=clamp(portraitTilt+lift*dt,-.26,1.48)
   const d=33*cos(portraitTilt)
   camera.position.set(x-d*sin(portraitAz),y+33*sin(portraitTilt),z+d*cos(portraitAz))
   camera.lookAt(plane.position)
  }else{
   aim+=turn*dt/magnification;tilt=clamp(tilt+lift*dt/magnification,-1.56,1.5)
   camera.position.copy(plane.position);camera.rotation.set(tilt,-aim,0,'YXZ')
  }
  const degrees=Math.round((selfie?portraitAz:aim)*180/PI)
  reading.textContent=(((degrees%360+360)%360)+'').padStart(3,'0')+'°   '+Math.round(y)+' M   '+(selfie?'AIRFRAME':'LANDSCAPE')
  lens.textContent=mm()+' MM   3∶2'
  light.textContent=mode.value?'☀':'◒'
 }else camera.rotation.set(-.121-el-.111*clamp(range-1,0,1),-yaw-az,-bank*.09,'YXZ')
 for(const m of scene.children)if(m.userData.center)m.visible=m.userData.center.distanceTo(plane.position)<4380
 draw()
}




