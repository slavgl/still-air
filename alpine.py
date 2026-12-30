import numpy as np
from PIL import Image
from scipy import ndimage as nd
a=np.fromfile('raw','f').reshape(1536,-1)
z,x=np.indices(a.shape)
wet=np.zeros_like(a)
for X,Z,h in [(655,514,1148),(768,570,990),(700,593,1331),(867,281,403),(1062,522,191),(1058,476,218),(1097,430,317),(793,816,899),(750,834,1050),(458,990,848),(505,1092,884),(256,908,1184),(405,793,1104),(407,848,1177),(425,941,1256),(1295,1351,1047),(556,168,1279),(566,368,1199),(386,464,879),(466,802,1179),(645,828,1286)]:
 cells,ct=nd.label(abs(a-h)<2.2)
 ids,sizes=np.unique(cells[Z-9:Z+10,X-9:X+10],return_counts=True)
 if not np.any(ids):continue
 area=cells==ids[np.argmax(sizes*(ids>0))]
 if area.sum()>4000:continue
 area=nd.binary_fill_holes(nd.binary_closing(area,iterations=2))
 area=nd.binary_dilation(area,iterations=2)
 wet[area]=nd.distance_transform_edt(area)[area]
 a[nd.binary_dilation(area,iterations=3)]=h
 print(X,Z,area.sum())
clip=lambda t:np.clip(t,0,1)
a=(a-2-8*clip((980-z)/160))*1.23
rng=np.random.default_rng(51)
def noise(n):return np.array(Image.fromarray(rng.standard_normal((n,n)).astype('f')).resize((1536,1536)))
n=noise(110)*.55+noise(510)*.35+noise(1536)*.4
a+=clip((a-950)/800)*clip(1-nd.maximum_filter(wet,7))*((a-nd.gaussian_filter(a,4))*.22+noise(1280)*3)
a.round().astype('<i2').tofile('range.bin')
v,u=np.gradient(a/24.7)
s=np.hypot(u,v)
shadow=a.copy()
for i in range(1,340):
 shadow[i:]=np.maximum(shadow[i:],np.roll(a[:-i],round(.46*i),1)-i*6.1)
lit=clip((.46*u+v+.265)/np.sqrt(1+s*s))
sun=lit*clip(1-(shadow-a)/75)
def mix(c,d,t):return np.array(c)+(np.array(d)-c)*clip(t)[...,None]
patch=noise(66)*.58+noise(250)*.33
rock=clip((s-.77)*2.8+n*.51+clip((a-1380+patch*130)/360)*1.5)
snow=clip((a-1540-s*450+v*95+patch*85)/135+n*.79)
base=mix([24,64,61],[95,122,69],.37+patch*.37+n*.22)
base=mix(base,mix([109,105,110],[179,157,135],.44+patch*.26+n*.37),rock)
base=mix(base,[249,244,241],snow)
base=mix(base,[127,139,74],(8-a)/6)
ao=clip(.91+(a-nd.gaussian_filter(a,5))/190)
col=base*(np.array([.56,.68,.85])+sun[...,None]*[1.66,1.28,.79]+lit[...,None]*[.17,.13,.11])*(1+n[...,None]*.18)*ao[...,None]
col+=snow[...,None]*[19,21,22]
Image.fromarray(col.clip(0,255).astype('B')).save('forest.jpg',quality=96)
Image.fromarray(np.stack([clip(wet/12),clip((1-rock)*(1-snow)*(.78+.24*patch))*(wet==0),clip(sun*1.7+.12),],2).__mul__(255).astype('B')).save('habitat.png')
