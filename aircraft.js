// High-wing radial floatplane. Model axes are X span, Y up, -Z forward.
function floatplane(){
 const body=new T.Group(),blue=0x0857ab,ink=0x082447,alloy=0xb4c2c9,black=0x151f28,ivory=0xfff8e5
 const paint='#0958ad',dark='#072e68',cream='#fff9e9',cyan='#56d2f7'
 const {tube}=rig(body)
 function ball(c,x,y,z,w,h,d){const m=mesh(body,new T.SphereGeometry(1,14,10),c,x,y,z);m.scale.set(w,h,d);return m}
 // Project paint in model coordinates so rings and panel joints stay aligned.
 function skin(w,h,draw){
  const a=document.createElement('canvas');a.width=w;a.height=h
  const ctx=a.getContext('2d');draw(ctx,w,h)
  const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return new T.MeshPhongMaterial({map:tex,shininess:46,specular:0x454857,side:T.DoubleSide})
 }
 function line(g,c,width,...pts){
  g.beginPath();g.moveTo(...pts[0]);for(const pt of pts.slice(1))g.lineTo(...pt)
  g.strokeStyle=c;g.lineWidth=width;g.stroke()
 }
 function grid(rows,cols,point,material,reverse=false){
  const pos=[],uv=[],faces=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const [x,y,z,u,v]=point(i,j)
   pos.push(x,y,z);uv.push(u,v)
   const k=i*(cols+1)+j,l=k+cols+1
   if(i<rows&&j<cols)faces.push(...(reverse?[k,l,k+1,l,l+1,k+1]:[k,k+1,l,l,k+1,l+1]))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals()
  const m=new T.Mesh(g,material);body.add(m);return m
 }
 function panels(g,w,h,step){
  for(let i=0;i<w;i+=step){
   g.fillStyle='#03162f55';g.fillRect(i,0,1.6,h)
   g.fillStyle='#ffffff65';g.fillRect(i+2,0,1,h)
   for(let j=5;j<h;j+=11)g.fillRect(i+6,j,2,2)
  }
 }
 const hull=skin(2048,512,(g,w,h)=>{
  g.fillStyle=paint;g.fillRect(0,0,w,h)
  g.fillStyle=dark;g.fillRect(0,340,w,172)
  g.fillStyle=paint;g.fillRect(0,0,w,230)
  for(const [c,dy,th] of [[cream,0,90],[cyan,55,12],[dark,-14,12],[cream,84,5]]){
   line(g,c,th,[0,255+dy],[840,265+dy],[1660,194+dy],[2048,161+dy])
  }
  panels(g,w,h,118)
  for(const x of [301,525]){
   g.strokeStyle='#0c223caf';g.lineWidth=3;g.beginPath();g.roundRect(x,67,217,321,16);g.stroke()
   g.fillStyle='#23344a';g.fillRect(x+159,260,41,7)
   g.fillStyle='#ccd6db';g.fillRect(x+160,258,39,4)
  }
  for(const [x,l] of [[301,206],[529,206],[753,153]]){
   g.beginPath();g.roundRect(x+10,87,l-16,139,21)
   const grad=g.createLinearGradient(x,87,x+42,226)
   grad.addColorStop(0,'#071425');grad.addColorStop(.4,'#4885a7');grad.addColorStop(.52,'#24384a');grad.addColorStop(1,'#091627')
   g.fillStyle=grad;g.fill();g.strokeStyle='#122537';g.lineWidth=8;g.stroke()
   g.strokeStyle='#9cabbd';g.lineWidth=2;g.stroke()
  }
  // Registration is printed separately on each side.
 })
 // Station, half beam, keel, crown, rounding exponent.
 const rings=[[-3.4,.68,-.69,.63,1],[-2.62,.74,-.74,.48,.81],[-2.36,.79,-.78,.48,.73],[-2.27,.81,-.8,.51,.68],[-1.75,.84,-.84,1.02,.58],[-1.55,.85,-.86,1.06,.53],[-.5,.85,-.87,1.06,.49],[.47,.82,-.8,1.01,.52],[1.14,.74,-.7,.91,.62],[1.66,.66,-.59,.79,.73],[3.4,.4,-.18,.59,.84],[4.76,.21,.11,.49,.94],[5.46,.086,.24,.43,1],[5.6,.001,.33,.34,1]]
 const pw=(a,b)=>Math.sign(a)*abs(a)**b
 for(const s of [-1,1]){
  const shell=grid(rings.length-1,32,(i,j)=>{
   const [z,r,b,t,k]=rings[i],a=j*PI/32,y=(b+t)/2-(t-b)*pw(cos(a),k)/2
   return [s*r*pw(sin(a),k),y,z,(z+3.4)/9,(y+1.1)/2.4]
  },hull,s<0)
  {
   shell.material=skin(2048,512,g=>{
    g.drawImage(hull.map.image,0,0)
    g.translate(1160,172);g.rotate(-.067);g.scale(-s,1)
    g.font='bold 61px Arial';g.fillStyle=cream;g.textAlign='center';g.fillText('C-IPSG',0,0)
   })
  }
 }
 // Raked split windscreen with narrow aluminum posts.
 const glass=new T.MeshPhongMaterial({color:0x173454,specular:0xbdeaff,shininess:19,side:T.DoubleSide})
 for(const s of [-1,1]){
  const pane=(i,j)=>{
   const t=i/5,u=j/10
   return [s*(.705+.015*t)*u,.444+t*.57-.113*u*u,-2.62+.81*t+.286*u*u,u,t]
  }
  grid(5,10,pane,glass,s>0)
  for(const j of [0,10])tube(pane(0,j).slice(0,3),pane(5,j).slice(0,3),.033,ink)
  for(const i of [0,5])for(let j=0;j<10;j++)tube(pane(i,j).slice(0,3),pane(i,j+1).slice(0,3),.027,alloy)
 }
 // Radial motor and rounded cowling lip.
 const axis=(z1,z2,r,c)=>tube([0,0,z1],[0,0,z2],r,c,48)
 axis(-3.92,-2.82,.828,blue);axis(-3.97,-3.91,.824,alloy)
 axis(-3.982,-3.975,.746,black);axis(-3.29,-3.25,.833,ivory)
 for(let j=0;j<9;j++){
  const a=j*PI*2/9
  tube([.21*cos(a),.21*sin(a),-4.02],[.67*cos(a),.67*sin(a),-4.02],.107,steel,8)
  for(let i=0;i<4;i++){
   const r=.46+i*.057
   tube([r*cos(a),r*sin(a),-4.02],[(r+.024)*cos(a),(r+.024)*sin(a),-4.02],.132,black)
  }
 }
 axis(-4.23,-3.99,.245,alloy);ball(alloy,0,0,-4.25,.212,.212,.32)
 for(const s of [-1,1]){
  for(let i=0;i<6;i++)tube([s*.815,-.19,-3.2+.06*i],[s*.815,.21,-3.2+.06*i],.023,ink)
  tube([s*.47,-.52,-3.03],[s*.74,-.84,-2.35],.105,steel)
  tube([s*.74,-.84,-2.35],[s*.752,-.852,-2.32],.085,black)
 }
 const blur=skin(512,512,g=>{
  g.translate(256,256)
  for(let i=0;i<360;i++){
   g.rotate(PI/180)
   g.fillStyle='rgba(12,25,43,'+(.038+.31*(1-i%120/120)**4)+')';g.fillRect(0,24,4,211)
   g.fillStyle='#fff4c331';g.fillRect(0,235,4,17)
  }
 })
 const prop=new T.Mesh(new T.PlaneGeometry(3.26,3.26),new T.MeshBasicMaterial({map:blur.map,transparent:true,side:T.DoubleSide,depthWrite:false}))
 prop.position.z=-4.26;body.add(prop)
 // Airfoil sections sampled from the rounded leading edge to the thin trailing edge.
 const wing=skin(2048,512,(g,w,h)=>{
  g.fillStyle=paint;g.fillRect(0,0,w,h)
  g.fillStyle=dark;g.fillRect(0,0,w,57)
  g.fillStyle=cyan;g.fillRect(0,57,w,8)
  g.fillStyle=cream;g.fillRect(1550,0,58,h);g.fillRect(1640,0,20,h)
  g.fillStyle=cyan;g.fillRect(1668,0,22,h)
  g.fillStyle=dark;g.fillRect(1825,0,223,h)
  panels(g,w,h,102)
  line(g,'#00102c',5,[160,386],[1890,386])
  line(g,'#00102c',4,[1180,386],[1180,512])
  for(let x=220;x<1880;x+=47)line(g,'#ffffff35',2,[x,393],[x,508])
  for(const x of [300,600]){
   g.beginPath();g.arc(x,175,19,0,2*PI);g.strokeStyle='#14304f';g.lineWidth=4;g.stroke()
   g.fillStyle='#bbc1be';g.fill()
  }
 })
 const tail=skin(512,512,(g,w,h)=>{
  g.fillStyle=paint;g.fillRect(0,0,w,h)
  g.fillStyle=cream;g.fillRect(370,0,45,h)
  g.fillStyle=cyan;g.fillRect(427,0,17,h)
  panels(g,w,h,64);line(g,dark,7,[0,312],[500,312])
 })
 const fin=skin(512,512,(g,w,h)=>{
  g.fillStyle=dark;g.fillRect(0,0,w,h)
  line(g,paint,230,[15,525],[460,0]);line(g,cream,50,[0,410],[535,91]);line(g,cyan,18,[0,466],[535,147])
  panels(g,w,h,107);line(g,'#0b223c',6,[342,501],[390,0])
 })
 function foil(stations,mat,side,vertical=false){
  for(const sign of [-1,1])grid(stations.length-1,24,(i,j)=>{
   const [span,y,z,chord,thick]=stations[i],t=(1-cos(j*PI/24))/2
   const camber=thick*(sign*5*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1036*t**4)+.085*sin(PI*t))
   return vertical?[camber,span,z+t*chord,t,span/2.5]:[span*side,y+camber,z+t*chord,span/stations.at(-1)[0],1-t]
  },mat,vertical?sign>0:side*sign<0)
 }
 foil([[.31,0,3.23,2.44,.2],[.66,0,4.05,1.64,.17],[1.25,0,4.51,1.2,.15],[2.14,0,4.85,.89,.115],[2.36,0,4.96,.72,.09],[2.45,0,5.06,.51,.058],[2.49,0,5.22,.21,0]],fin,1,true)
 ball(red,0,2.49,5.31,.066,.058,.069)
 for(const s of [-1,1]){
  foil([[0,1.04,-1.81,2.39,.36],[.91,1.04,-1.81,2.39,.36],[5.8,1.26,-1.75,2.22,.275],[6.88,1.31,-1.68,2.05,.21],[7.19,1.33,-1.6,1.85,.18],[7.36,1.34,-1.44,1.48,.14],[7.45,1.35,-1.22,1.03,.085],[7.49,1.35,-.88,.39,0]],wing,s)
  foil([[0,.42,3.78,1.72,.18],[1.5,.45,4.07,1.34,.15],[2.04,.46,4.26,1.08,.13],[2.27,.46,4.54,.67,.09],[2.34,.46,4.82,.19,0]],tail,s)
  ball(s>0?green:red,s*7.445,1.36,-1.38,.092,.077,.113)
  tube([s*.66,-.49,-1.24],[s*5.14,1.18,-1.13],.066,ivory)
  tube([s*.69,-.46,.28],[s*4.97,1.15,-1.07],.049,blue)
  for(let j=1;j<7;j++)box(s*j,.97+j*.042,.24,.063,.095,.34,steel,body)
 }
 tube([0,1.16,-.46],[0,1.8,-.19],.028,ink)
 tube([0,1.79,-.19],[0,2.34,5.01],.009,steel)
 // Twin stepped pontoons with spray rails, water rudders, and boarding steps.
 const floatMat=skin(1024,128,(g,w,h)=>{
  g.fillStyle='#d1dae0';g.fillRect(0,0,w,h)
  g.fillStyle=dark;g.fillRect(0,61,w,67)
  g.fillStyle=paint;g.fillRect(0,30,w,24)
  panels(g,w,h,78)
 })
 for(const s of [-1,1]){
  const x=s*1.32
  const sections=[[-4.35,.01,-1.78,-1.8],[-4.13,.22,-1.76,-2.07],[-3.6,.35,-1.81,-2.34],[-2.32,.398,-1.84,-2.53],[-.4,.4,-1.84,-2.59],[.23,.39,-1.84,-2.59],[.24,.39,-1.84,-2.43],[2.4,.299,-1.86,-2.27],[3.15,.195,-1.89,-2.17],[3.16,.001,-2.02,-2.04]]
  const shape=[[0,0],[.82,0],[1,.11],[1,.66],[.95,.71],[0,1],[-.95,.71],[-1,.66],[-1,.11],[-.82,0],[0,0]]
  grid(sections.length-1,10,(i,j)=>{
   const [z,r,t,b]=sections[i], [f,h]=shape[j]
   return [x+r*f,t+(b-t)*h,z,(z+4.35)/7.51,1-h]
  },floatMat,true)
  for(let i=1;i<sections.length-2;i++)for(const sign of [-1,1]){
   const edge=([z,r,t,b])=>[x+sign*r,t+.65*(b-t),z]
   tube(edge(sections[i]),edge(sections[i+1]),.019,alloy)
  }
  for(const z of [-1.61,.95]){
   tube([x,-1.84,z],[s*.55,-.36,z-.12],.081,blue)
   tube([x,-1.87,z],[0,-.77,z],.044,alloy)
   tube([x,-1.88,z],[0,-1.88,z],.055,steel)
   tube([x,-1.8,z],[1.76*s,-1.46,z],.035,alloy)
   box(x,-1.824,z,.35,.09,.29,ink,body)
  }
  tube([x,-1.8,-1.61],[-x,-1.8,.95],.015,steel)
  tube([x,-1.82,.95],[s*.62,-.44,-1.61],.031,steel)
  box(1.76*s,-1.46,-.33,.21,.06,2.64,black,body)
  box(1.11*s,-1.12,-.99,.39,.063,.88,alloy,body)
  for(const z of [-3.1,1.82,2.48])box(x,-1.838,z,.29,.062,.21,steel,body)
  tube([x,-1.87,3.05],[x,-2.38,3.25],.042,black)
  box(x,-2.22,3.37,.054,.46,.38,blue,body).rotation.x=-.23
 }
 // Batch the fixed metalwork and struts into one vertex-painted mesh.
 const positions=[],normals=[],colors=[]
 for(const child of [...body.children]){
  if(!child.material.isMeshStandardMaterial)continue
  child.updateMatrix()
  const g=child.geometry.index?child.geometry.toNonIndexed():child.geometry
  g.applyMatrix4(child.matrix)
  positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array)
  const {r,g:gr,b}=child.material.color
  for(let i=0;i<g.attributes.position.count;i++)colors.push(r,gr,b)
  body.remove(child)
 }
 const g=new T.BufferGeometry()
 for(const [key,a] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(key,new T.Float32BufferAttribute(a,3))
 body.add(new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:49,specular:0x494949})))
 body.userData.prop=prop
 return body
}

