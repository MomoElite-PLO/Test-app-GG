
"""Original seamless, non-directional texture multipliers for the walking block.

This creates only material detail, never a painted sky, building facade, or
scene backdrop. NumPy + Pillow are required to regenerate; runtime needs neither.
"""
from pathlib import Path
import numpy as np
from PIL import Image

N=512
R=Path(__file__).resolve().parents[1]/"assets/textures/walking"
R.mkdir(parents=True, exist_ok=True)
Y,X=np.meshgrid(np.arange(N)/N,np.arange(N)/N,indexing="ij")
rng=np.random.default_rng(4215)

def periodic(size):
    coarse=rng.normal(0,1,(size,size))
    yy,xx=np.meshgrid(Y[:,0]*size,X[0,:]*size,indexing="ij")
    i,j=yy.astype(int),xx.astype(int)
    sy,sx=yy-i,xx-j
    sx=sx*sx*(3-2*sx); sy=sy*sy*(3-2*sy)
    data=(1-sy)*((1-sx)*coarse[i,j]+sx*coarse[i,(j+1)%size])+sy*((1-sx)*coarse[(i+1)%size,j]+sx*coarse[(i+1)%size,(j+1)%size])
    return data

def output(name,a,tint):
    pixels=np.stack([np.clip(a*k,0,255) for k in tint],axis=-1).astype("uint8")
    Image.fromarray(pixels,"RGB").save(R/f"{name}.jpg",quality=87,optimize=True,subsampling=0)

# Fine pores and irregular mineral tone on an otherwise clean coastal plaster.
stone=228+6*periodic(4)+7*periodic(13)+5*periodic(38)+3*periodic(96)+rng.normal(0,2,(N,N))
sand=periodic(145)
stone-=np.maximum(sand-1.27,0)*21
output("stucco",stone,(1.016,1.0,.973))

# Subtle uneven glaze; the model supplies green pigment and explicit grout.
base=236+9*periodic(4)+5*periodic(14)+2*periodic(64)
crazing=np.abs(np.sin(2*np.pi*(12*Y+3*X+.29*periodic(5))))
base-=np.maximum(0,.12-crazing)*45
base-=np.maximum(periodic(90)-1.3,0)*15
output("tile",base,(1.0,.999,.985))

# Woven warp and weft. High frequencies are deliberately low contrast on iPhone.
warp=np.cos(2*np.pi*(64*X)); weft=np.cos(2*np.pi*(78*Y))
fiber=238+4.2*warp+4.2*weft+2.3*warp*weft+3*periodic(11)+2*periodic(91)
output("cloth",fiber,(1.01,.998,.979))
