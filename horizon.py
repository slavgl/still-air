import numpy as np,subprocess,concurrent.futures as cf
from PIL import Image
def tile(pair):
 x,y=pair
 file=f'far-{x}-{y}.png'
 subprocess.run(['curl.exe','-fsSL','--retry','2',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/{x}/{y}.png','-o',file],check=True)
 r,g,b=np.array(Image.open(file)).astype(float).transpose(2,0,1)[:3]
 return r*256+g+b/256-32768
with cf.ThreadPoolExecutor(8) as pool:
 a=np.block([list(row) for row in np.array(list(pool.map(tile,[(x,y) for y in range(346,351) for x in range(159,164)]))).reshape(5,5,256,256)])
print(a.min(),a.max())
# 198 m per sample in the background beyond the playable area.
from scipy.ndimage import gaussian_filter
np.maximum(0,gaussian_filter(a,.72)[::2,::2]*1.03).round().astype('<i2').tofile('horizon.bin')
