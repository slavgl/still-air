// Adapted from Island Passage, dist/game.js
function treeAtlas(){
 const canvas=document.createElement('canvas')
 // Supersample only the shared tree art. The forest still draws a
 // single quad per tree, including in the reflection and photo passes.
 const scale=R.capabilities.maxTextureSize>=4096?2:1
 canvas.width=2048*scale;canvas.height=768*scale
 const g=canvas.getContext('2d')
 g.scale(scale,scale)
 g.lineCap='round'
 function stroke(x,y,u,v,width,color){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 // The second row uses a private generator so atlas additions never
 // move houses, landmarks or other scenery seeded by the first row.
 function paintRow(extra,rand){
 g.save()
 if(extra)g.translate(0,384)
 for(let type=0;type<4;type++){
  g.save();g.beginPath();g.rect(type*256+2,2,252,380);g.clip()
  let cx=type*256+128,lean=rand()*26-13
  // Tapered trunks with fissures and short broken lower limbs.
  stroke(cx,384,cx+lean,12,4,'#423930')
  for(let i=0;i<37;i++){
   const f=i/37,y=384-365*f,x=cx+lean*f
   stroke(x,y,x+lean/37,y-11,9-7*f,'#504438')
   stroke(x-2+f,y,x-1+f,y-8,1.4,i%4?'#72614a':'#392f25')
   if(i>2&&i%3===0)stroke(x,y,x+9*sin(i*3.6),y-4,1.6,'#514235')
  }
  stroke(cx-1,384,cx+lean*.61-1,155,2,'#846348')
  // Older Douglas fir, drooping cedar, open shore pine and grand fir.
  let layers=(extra?[23,36,14,33]:[27,39,16,31])[type]
  let bottom=(extra?[283,341,202,312]:[322,355,243,344])[type]
  for(let j=layers;j>=0;j--){
   let f=j/layers,y=10+f*bottom,root=cx+lean*(1-f)
   for(let branch=0;branch<7;branch++){
    let phase=branch*2.4+j*3.7
    let len=(5+99*Math.pow(f,[.71,.54,.55,.86][type]))*(.43+rand()*.66)
    if(type===2)len*=.86+.19*cos(j*2.3)
    if(type===3)len*=1-.28*f*f
    let dx=cos(phase)*len,dy=(rand()-.46)*22+sin(phase)*len*.16+len*(type===1?.26:.08)
    if(extra){
     const spread=[1.14,.95,1.38,1.03][type]*(.85+.19*cos(j*2.73))
     dx*=spread
     if(type===2)dx+=17*(1-f)
     dy+=[-6,12,-14,-4][type]*f
    }
    // Leave gaps between whorls and break the even outline of the tiers.
    dx*=.9+.16*cos(phase*.48+type)+.11*sin(j*1.23+type)
    dy+=sin(phase*1.62)*len*.094
    let light=.5+rand()*.3-.17*cos(phase)-.24*f
    // Thin forked boughs show through breaks in the outer needles.
    if(branch%2===0){
     const fork=root+dx*.72,elbow=y+dy*.72
     stroke(root,y,fork,elbow,2.3,'#423b29')
     stroke(fork,elbow,fork+.33*dx,elbow-6,1.5,'#4d5734')
     for(let q=0;q<5;q++)stroke(fork+q*.06*dx,elbow-q,fork+q*.06*dx+3,elbow-q-4,1.3,'#486143')
    }
    stroke(root,y,root+dx,y+dy,4,'#192f27')
    for(let k=0;k<42;k++){
     let u=rand(),x=root+dx*u,v=y+dy*u
     let l=(.23+rand())*(4+11*(1-u)+len*.083)
     let tone=light*(.55+rand()*.73)
     const colour=extra?[[55,98,67],[67,101,57],[80,105,57],[53,99,81]][type]:[46,96,69]
     g.fillStyle='rgb('+[colour[0]*tone,colour[1]*tone+15,colour[2]*tone+11].map(Math.round).join(',')+')'
     const tip=x+rand()*14-7+dx*.11
     const droop=extra?[.48,.94,-.48,-.65][type]:type===1?.65:type===2?.32:-.75
     g.beginPath();g.moveTo(x-3.4,v+2);g.lineTo(x+3.4,v+3)
     g.lineTo(tip,v+l*droop);g.fill()
     stroke(x,v,tip+dx*.065,v+l*droop*.79,1.25,g.fillStyle)
    }
   }
  }
  g.restore()
 }
 // Branches carry separate sprays of leaves. Work in a local tile
 // so no fine twigs or highlights bleed into neighbouring species.
 for(let type=4;type<8;type++){
  const scrub=extra&&type>=6,oak=extra&&type===5,arbutus=type<6&&!oak,cx=type*256+128
  g.save();g.translate(cx,0);g.beginPath();g.rect(-125,2,250,382);g.clip()
  const sway=(type%2?1:-1)*(scrub?4:(extra?27:11)+rand()*13),crowns=[]
  function limb(x,y,u,v,w){
   const bend=(rand()-.5)*2
   const dx=u-x,dy=v-y
   const curl=arbutus?min(21,Math.hypot(dx,dy)*.21):oak?14:5
   const a=x+dx*.14+curl*bend,b=y+dy*.47
   const c=u-dx*.06-curl*(bend+.45),d=v-dy*.26
   function curve(offset,width,color){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath()
    g.moveTo(x+offset,y)
    g.bezierCurveTo(a+offset,b,c+offset*.7,d,u+offset*.55,v)
    g.stroke()
   }
   curve(0,w,arbutus?'#503e35':'#554535')
   curve(-w*.09,w*.73,arbutus?'#84543d':'#79654b')
   curve(-w*.24,w*.31,arbutus?'#a77652':'#b4a183')
   if(arbutus){
    // Thin patches of exposed bark follow the same curved trunk.
    g.setLineDash([w*.57,w*1.43,w*1.37,w*.72])
    curve(-w*.21,w*.16,'#ba9167')
    curve(w*.14,w*.23,'#684232')
    g.setLineDash([])
   }
  }
  const forkY=scrub?382:oak?318:arbutus?312:268
  limb(0,390,sway,forkY,arbutus?12:9)
  const heights=type===4?[191,128,91,154,124,198]:[169,201,136,86,113,184]
  for(let j=0;j<6;j++){
   const x=(j-2.5)*(scrub?29:26)
   const y=scrub?127+abs(j-2.5)*46+rand()*53:arbutus?heights[j]+rand()*32:84+abs(j-2.5)*34+rand()*53
   const fork=sway+(x-sway)*.61
   const split=arbutus?(j<2?-.52:j<4?.16:.65):0
   limb(sway+split*5,forkY-abs(split)*6,fork,y+47,arbutus?6.7-abs(j-2.5)*1.04:oak?10:5)
   for(let k=-1;k<=1;k++){
    const u=x+15*k,v=y-38*rand()
    limb(fork,y+47,u,v,arbutus?2.75:3.6)
    crowns.push([u,v,(arbutus?19:24)+rand()*12])
   }
  }
  function leaf(x,y,angle,len,width,color){
   const dx=cos(angle)*len,dy=sin(angle)*len
   const a=-sin(angle)*width,b=cos(angle)*width
   g.fillStyle=color;g.beginPath();g.moveTo(x,y)
   g.quadraticCurveTo(x+dx*.44+a,y+dy*.44+b,x+dx,y+dy)
   g.quadraticCurveTo(x+dx*.6-a,y+dy*.6-b,x,y);g.fill()
  }
  for(const [u,v,r] of crowns.sort((a,b)=>b[1]-a[1])){
   const stretch=scrub?3.82:arbutus?1.56:oak?1.28:1.73
   for(let n=0;n<155;n++){
    const angle=rand()*PI*2,d=Math.sqrt(rand())*r
    const spray=1+.14*sin(5*angle+u)+.12*cos(3*angle+v)
    const dx=d*cos(angle)*spray,dy=d*sin(angle)*stretch*spray
    const light=(.64+rand()*.54-.28*dy/r-.12*dx/r)*(1.21-v/494)
    const size=(scrub?4:3.5)+rand()*(scrub?5:4.3)
    const x=u+dx,y=v+dy
    const tone=scrub?(type===6?[57,98,44]:[92,110,48]):arbutus?[72,103,68]:oak?[89,114,62]:[81,121,68]
    const color=k=>'rgb('+tone.map(q=>Math.round(q*light*k)).join(',')+')'
    if(n<22)stroke(u,v,x,y,.82,arbutus?'#353d24':'#414026')
    const tilt=.73*sin(angle*4+u)+angle
    leaf(x,y,tilt,size*1.42,size*.83,color(.61))
    leaf(x,y,tilt-1.17,size*1.34,size*.51,color(.9))
    leaf(x,y,tilt+.97,size*1.13,size*.43,color(1.18))
    if(n%3===0)leaf(x,y,tilt-1.36,size*.92,size*.14,color(1.52))
   }
  }
  g.restore()
 }
 g.restore()
 }
 paintRow(false,rand)
 let variantSeed=741
 paintRow(true,()=> (variantSeed=variantSeed*16807%2147483647)/2147483647)
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace
 return atlas
}
function floatplane(){
 const body=new T.Group(),orange=0xef5620
 const part=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,body)
 oval(body,white,0,0,0,1.04,1.13,4.6)
 oval(body,orange,0,-.23,1.2,.84,.62,4.75)
 oval(body,orange,0,0,-3.45,1,1,1.13)
 part(0,.58,-2,1.78,.78,.12,navy).rotation.x=-.31
 part(0,1.15,-.6,14.6,.22,2.1,white)
 part(0,.3,5,3.94,.15,1.2,orange)
 part(0,1.1,5,.16,2.45,1.18,orange).rotation.x=.31
 part(0,1.5,5.12,.19,.31,1.14,white)
 for(let s of [-1,1]){
  part(s*7,1.15,-.6,.78,.24,2.12,orange)
  for(let z of [-1.48,-.63,.22])part(.96*s,.36,z,.14,.73,.7,navy)
  part(3*s,.25,-.8,4.9,.1,.1,navy).rotation.z=.37*s
  for(let z of [-1.55,1])part(s,-1.3,z,.14,1.95,.14,navy).rotation.z=.44*s
  oval(body,white,1.43*s,-2.21,-.43,.39,.43,3.74)
  part(1.43*s,-2.28,-.42,.8,.15,5.85,navy)
 }
 const fittings=rig(body)
 for(const s of [-1,1]){
  const u=1.43*s
  for(let z of [-1.54,1]){
   fittings.tube([u,-1.89,z],[0,-.74,z],.066,steel)
   if(z===1)fittings.tube([u,-1.89,z],[u,-1.89,-1.54],.049,steel)
  }
  if(s===1)for(const z of [-1.54,1])fittings.tube([u,-1.91,z],[-u,-1.91,z],.059,steel)
  fittings.tube([u,-1.91,-1.54],[-u,-1.91,1],.033,steel)
  fittings.tube([s*.84,-.42,-1.54],[s*5.56,1.1,-1.54],.067,white)
  fittings.tube([s*.96,-.11,-2.84],[s*1.06,-.11,.33],.088,orange)
  fittings.tube([s*1.05,-.1,.33],[s*.58,.25,3.46],.077,orange)
  fittings.tube([s*.91,-.29,-1.76],[s*.91,-.29,-1.35],.045,navy)
  fittings.tube([s*7.23,1.18,-1.12],[s*7.41,1.18,-1.12],.096,s>0?green:red)
  fittings.tube([s*.92,.96,-1.61],[s*.85,.01,-2.2],.066,white)
  for(let k=0;k<4;k++)fittings.tube([s*.99,-.3,-3.8+.19*k],[s*.99,.26,-3.8+.19*k],.042,navy)
 }
 fittings.tube([0,0,-4.01],[0,0,-4.48],.86,navy,16)
 fittings.tube([0,0,-4.44],[0,0,-4.51],.79,steel,16)
 fittings.tube([0,1.25,.24],[0,2,.6],.044,navy)
 // Pontoon steps, mooring eyes, chines, flap gaps and cockpit seals.
 for(const s of [-1,1]){
  const x=1.43*s
  for(const z of [-2.42,1.43])part(x,-1.91,z,.12,.14,.22,steel)
  fittings.tube([x,-2.56,-3.31],[x,-2.64,1.58],.049,steel)
  for(const z of [-1.57,1])fittings.tube([x,-1.92,z],[s*1.88,-1.46,z],.042,steel)
  fittings.tube([s*1.88,-1.46,-1.57],[s*1.88,-1.46,1],.06,navy)
  fittings.tube([s*2,1.038,.14],[s*6.62,1.038,.14],.021,steel,4)
  for(let j=0;j<9;j++)fittings.tube([s*1.03,-.18,-1.72+j*.29],[s*1.06,-.18,-1.72+j*.29],.026,steel,4)
  fittings.tube([s*.07,.21,-2.19],[s*.07,.99,-1.94],.036,white)
 }
return body
}