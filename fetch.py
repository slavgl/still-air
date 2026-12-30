import numpy as np,subprocess,concurrent.futures as cf
from PIL import Image
def tile(pair):
 x,y=pair
 file=f'{x}-{y}.png'
 subprocess.run(['curl.exe','-fsSL','--retry','2',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png','-o',file],check=True)
 r,g,b=np.array(Image.open(file)).astype(float).transpose(2,0,1)[:3]
 return r*256+g+b/256-32768
with cf.ThreadPoolExecutor(8) as pool:
 a=np.block([list(row) for row in np.array(list(pool.map(tile,[(x,y) for y in range(1391,1397) for x in range(643,649)]))).reshape(6,6,256,256)])
print(a.min(),a.max())
a.astype('f').tofile('raw')
