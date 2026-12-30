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
for(let s of [-1,1]){
 box(5.86*s,1.27,-.6,.23,.03,2.1,0xe03d14,plane)
 box(6.24*s,1.27,-.6,.09,.03,2.1,0xe03d14,plane)
}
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
 fragmentShader:`varying vec3 p;varying vec4 sc;varying vec2 st;uniform float time,mode;uniform sampler2D tex;
 ${noise}
 void main(){
 vec3 d=normalize(p-cameraPosition),sun=normalize(vec3(-.46,mix(.245,.57,mode),-1.));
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
 vec2 at=vec2(1.-uv.x,uv.y)+(f-.5)*vec2(.003,.010);
 vec3 ref=texture2D(tex,at).rgb*.4;
 for(int i=1;i<4;i++){
 vec2 off=vec2(.001,.005)*float(i);
 ref+=.1*(texture2D(tex,at+off).rgb+texture2D(tex,at-off).rgb);
 }
 c=mix(vec3(.015,.358,.433)+.078*n(q*.009),ref,.18+.48*pow(1.-abs(d.y),3.));
 c+=.067*(f-.5)+vec3(1.,.81,.53)*pow(max(0.,dot(reflect(d,vec3(0,1,0)),sun)),34.)*smoothstep(.53,.8,f);
 c=mix(c,mist,smoothstep(5000.,16000.,dist));
`,{tex:{value:buffer.texture}})

let heights
function ground(x,z){return heights[Math.round(idx(z))*1536+Math.round(idx(x))]||0}
async function build(){
 heights=new Int16Array(await (await fetch('range.bin')).arrayBuffer())
 const tex=await new T.TextureLoader().loadAsync('forest.jpg')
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
 if(p.y<.4)discard; c=texture2D(tex,st).rgb;
 float r=n(p.xz*.17)+.5*n(p.xz*.52);
 c*=.81+.25*r;
 c=mix(c,c*vec3(.89,1.04,1.16),mode);
 float haze=1.-exp(-pow(dist*.000089,1.45));
 c=mix(c,mix(vec3(.424,.561,.683),mist,smoothstep(2400.,24000.,dist)),haze);
 c=mix(c,mist,smoothstep(18300.,25400.,dist));
 `,{tex:{value:tex}})
 }
 const atlas=treeAtlas();atlas.repeat.set(1/8,.5);atlas.offset.y=.5
 const mat=new T.MeshBasicMaterial({map:atlas,alphaTest:.22,side:T.DoubleSide})
 scene.fog=new T.FogExp2(0x607d90,.00027)
 const obj=new T.Object3D(),quad=new T.PlaneGeometry(1,1).translate(0,.42,0)
 for(let j=0;j<24;j++)for(let i=0;i<24;i++){
 const density=mobile?1450:3600,m=new T.InstancedMesh(quad,mat,density)
 let k=0
 for(let l=0;l<density;l++){
 const x=unit(i*64+rand()*64),z=unit(j*64+rand()*64),y=ground(x,z)
 if(y<4||y>1250+rand()*220||abs(ground(x+25,z)-y)>21||abs(ground(x,z+25)-y)>21)continue
 const h=21+rand()*27
 obj.position.set(x,y,z);obj.rotation.y=rand()*PI;obj.scale.set(h*.76,h,1);obj.updateMatrix();m.setMatrixAt(k++,obj.matrix)
 }
 m.count=k;if(k){m.userData.center=new V(unit(i*64+32),0,unit(j*64+32));scene.add(m)}
 }
 load.hidden=true;requestAnimationFrame(loop)
}
build()
let x=unit(715),z=unit(1120),y=670,yaw=.66,bank=0,pitch=0,photo=false,paused=false,aim=0,tilt=0,fov=50,last=0,keys={},timer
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
function toggle(){
 zoom.value=39;photo=!photo;hud.hidden=photo;finder.hidden=!photo;aim=yaw+az;tilt=-.157-el;fov=50;fingers.clear()
}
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
 if(!photos.children.length)photos.textContent='Press C to compose your first picture, then Space to take it.'
}
closeRoll.onclick=()=>album.hidden=true
function message(t){toast.hidden=false;toast.textContent=t;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,1700)}
const mm=()=>Math.round(12/Math.tan(fov*PI/360))
snap.onclick=async()=>{
 draw()
 const src=R.domElement.toDataURL('image/jpeg',.96)
 try{await shots('add',{src,title:place.textContent,mm:mm()});refresh();message('Saved to film roll')}catch{message('Could not save • Check browser storage')}
}
onkeydown=e=>{
 if(e.repeat)return
 const k=e.code;keys[k]=true
 if(!album.hidden){if(k==='Escape')closeRoll.click();return}
 if(k==='KeyC'||photo&&k==='Escape')toggle()
 if(k==='KeyP'&&!photo)pause.click()
 if(k==='Space'){e.preventDefault();if(photo)snap.click();else toggle()}
 if(photo&&k==='KeyG')grid.hidden=!grid.hidden
 if(k==='KeyR'&&!photo){resetView();x=unit(715);z=unit(1120);yaw=.66;y=670;pitch=bank=0}
}
onkeyup=e=>keys[e.code]=false
onblur=()=>keys={}

for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys[b.dataset.key]=false
 b.oncontextmenu=e=>e.preventDefault()
}
zoom.oninput=()=>fov=89-Number(zoom.value)
// Only pointers that start in the scene can participate in a pinch.
const fingers=new Map(),canvas=R.domElement
let orbit=0,elevation=0,scale=1,az=0,el=0,range=1
function resetView(){
 orbit=az=elevation=el=0;scale=range=1;fingers.clear()
}
centerView.onclick=resetView
function zoomBy(factor){
 if(photo){fov=clamp(fov/factor,9,80);zoom.value=89-fov}
 else scale=clamp(scale*factor,.34,1.62)
}
function span(){
 const [a,b]=fingers.values()
 return max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
canvas.onpointermove=e=>{
 const pt=fingers.get(e.pointerId)
 if(!pt)return
 const before=fingers.size===2?span():0
 let dx=e.clientX-pt.x,dy=e.clientY-pt.y
 pt.x=e.clientX;pt.y=e.clientY
 if(before){zoomBy(span()/before);return}
 if(fingers.size!==1)return
 if(photo){
  const speed=fov*.01745/innerHeight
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
function draw(){
 sky.userData.update()
 camera.fov=photo?fov:51;camera.updateProjectionMatrix()
 plane.visible=false;sea.visible=false
 mirror.copy(camera);mirror.position.y*=-1;mirror.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ')
 sky.position.copy(mirror.position)
 R.setRenderTarget(buffer);R.render(scene,mirror);R.setRenderTarget(null)
 sky.position.copy(camera.position);sea.visible=true;plane.visible=!photo;R.render(scene,camera)
}
function loop(now){
 requestAnimationFrame(loop)
 const dt=min(.08,(now-last)/1000);last=now
 if(!album.hidden)return
 const turn=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),lift=+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)
 if(!photo&&!paused){
 time.value+=dt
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
 place.textContent=idx(z)>945?'Howe Sound':idx(x)<810?'Tantalus Range':idx(x)>1010?'Coast Mountains':idx(z)>740?'Squamish Estuary':'Squamish Valley'
 plane.position.set(x,y+sin(time.value*2)*.23,z)
 plane.rotation.set(pitch,-yaw,-bank*.68,'YXZ')
 const ease=1-Math.exp(-14*dt)
 az+=(orbit-az)*ease;el+=(elevation-el)*ease;range+=(scale-range)*ease
 centerView.hidden=abs(orbit)+abs(elevation)+abs(scale-1)<.001
 const arm=28.46*max(1,.88/camera.aspect)/range
 const dist=arm*cos(.322+el)
 camera.position.set(x-dist*sin(yaw+az),y+arm*sin(.322+el),z+dist*cos(yaw+az))
 if(photo){
 aim+=turn*dt;tilt=clamp(tilt+lift*dt,-1.56,1.45)
 camera.position.copy(plane.position)
 lens.textContent=mm()+' mm';light.textContent=mode.value?'Daylight':'Golden hour'
 }
 camera.rotation.set(photo?tilt:-.157-el,photo?-aim:-yaw-az,photo?0:-bank*.09,'YXZ')
 for(const m of scene.children)if(m.userData.center)m.visible=m.userData.center.distanceTo(plane.position)<4400
 draw()
}


