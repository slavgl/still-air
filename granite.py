"""Periodic procedural material. One tile covers 224 m of alpine terrain."""
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image
r=np.random.default_rng(8049)
N=1024
y,x=np.indices((N,N),dtype='f')/N
def field(u,v,h,w):
    return map_coordinates(r.standard_normal((h,w)).astype('f'),[v*h,u*w],order=3,mode='grid-wrap')
def f(n):return field(x,y,n,n)
def clip(a):return np.clip(a,0,1)
# Large fracture planes with smaller displaced faults and broken quartz seams.
warp=f(5)*.009+f(17)*.002+f(55)*.0007+f(177)*.0003
u=x+y+warp
v=y+warp*.44
block=field(u,v,9,19)
fine=field(u,v,46,73)
grain=f(384)
breccia=np.tanh(block*2+fine*.44)+.39*f(64)+.3*grain
ledge=v*31-u*5+.25*block+.1*f(39)+.025*grain
dyke=u*14-v*11+.11*block+.044*f(58)
def seam(t,width):
    d=abs((t+.5)%1-.5)
    return clip(1-d/width)
cracks=seam(ledge,.09)*.7+seam(dyke,.056)*.83
offset=np.roll(cracks,-2,0)-np.roll(cracks,2,0)
height=breccia*.18-cracks*.48+offset*.23+grain*.09
light=clip(.52+height*.69+np.diff(gaussian_filter(height,1.7),axis=0,append=height[:1])*.84)
broken=clip(.52+.19*f(12)+.12*block+.115*breccia+.1*grain-.16*cracks)
# Uneven, tapering fractures run across curved ice flows.
flow=y+warp*.53+.023*field(x,y,3,3)
rifts=flow*38+x*6+.31*field(x,y,41,8)+grain*.039
ice=seam(rifts,.092)*clip(.24+field(x,y,21,9)*.7)
depth=clip(.51-.44*ice+.2*np.roll(ice,3,0)+.026*grain+.05*f(18))
Image.fromarray((np.stack([light,broken,depth],2)*255).astype('B')).save('granite.jpg',quality=96,subsampling=0)
