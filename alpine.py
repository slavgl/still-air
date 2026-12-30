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
a=(a-2-8*clip((980-z)/160))*1.03
rng=np.random.default_rng(51)
def noise(n):return np.array(Image.fromarray(rng.standard_normal((n,n)).astype('f')).resize((1536,1536)))
n=noise(110)*.55+noise(510)*.35+noise(1536)*.4
# Draw out high divides at two scales, keeping the original coastline
# and the flattened lake beds. Positive curvature marks exposed crests.
blur=nd.gaussian_filter
rim=a-blur(a,4)
divide=a-blur(a,12)
alpine=clip((a-970)/790)*clip(1-nd.maximum_filter(wet,9))
prominence=clip(.5+divide/125)
a=blur(a,.43)+alpine*(.48*rim+.19*divide+37*prominence**3)
# Jagged outcrops on exposed shoulders, smooth troughs under the ice.
a+=alpine*(.19+.81*prominence)*(noise(240)*13+noise(470)*7+noise(900)*4)

a.round().astype('<i2').tofile('range.bin')
v,u=np.gradient(a/24.7)
s=np.hypot(u,v)
shadow=a.copy()
for i in range(1,340):
 shadow[i:]=np.maximum(shadow[i:],np.roll(a[:-i],round(.08*i),1)-i*5.0)
lit=clip((.08*u+v+.205)/np.sqrt(1+s*s))
sun=lit*clip(1-(shadow-a)/140)
def mix(c,d,t):return np.array(c)+(np.array(d)-c)*clip(t)[...,None]
patch=noise(66)*.58+noise(250)*.33
rock=clip((s-.77)*2.8+n*.27+clip((a-1230+patch*72)/360)*1.5)
# Signed snow margin. Steep rock sheds snow even on the highest summits.
shelter=clip(.5-(a-blur(a,4))/46)
grade=np.hypot(*np.gradient(blur(a,.9)/24.7))
limit=.39+.52*clip((a-1190)/800)+.39*clip((a-1870)/510)+.19*(shelter-.5)
retention=(limit-grade*.53-s*.47)*1.23
cold=(a-1240+patch*58+190*(shelter-.5)+v*65)/290
margin=np.minimum(retention,cold)+n*.115
# Frosted apexes. Seal only the highest strip, leaving the headwalls open.
summit=clip((a-1840)/380)
margin=np.maximum(margin,summit*(a-nd.maximum_filter(a,11))/120+.94*summit-.69+n*.09)
snow=clip(margin*4+.5)
snow[wet>0]=0
# Pack slope, exposure and ice depth for the material shader.
exposure=clip((lit*.26+sun*.94)*.87+.09+rim*.003)
ice=clip((a-1360)/420)*clip((.63-grade)*3)*clip(.7-divide/135)
field=np.stack([clip(.5+margin*.55),exposure,ice],2)
Image.fromarray((field*255).astype('B')).save('snowfield.jpg',quality=97,subsampling=0)
base=mix([29,69,67],[93,123,83],.39+patch*.21+n*.14)
base=mix(base,mix([100,103,117],[180,168,149],.42+patch*.13+n*.2),rock)
# Snow is blended at render resolution. Preserve rock beneath it.
base=mix(base,mix([59,66,80],[117,108,102],.43+patch*.16+n*.19),clip((a-1050)/390)*rock)

base=mix(base,[127,139,74],(8-a)/6)
ao=clip(.91+(a-nd.gaussian_filter(a,5))/190)
col=base*(np.array([.6,.71,.84])+sun[...,None]*[1.55,1.16,.67]+lit[...,None]*[.17,.13,.11])*(1+n[...,None]*.09)*ao[...,None]

Image.fromarray(col.clip(0,255).astype('B')).save('forest.jpg',quality=96)
Image.fromarray(np.stack([clip(wet/12),clip((1-rock)*(1-snow)*(.78+.24*patch))*(wet==0),clip(sun*1.7+.12),],2).__mul__(255).astype('B')).save('habitat.png')
