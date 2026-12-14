#!/usr/bin/env python3
"""Generate transparent-free original artwork for the iPhone target (Pillow)."""
from pathlib import Path
from random import Random
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / "ios/App/App/Assets.xcassets"
BEBAS = "/usr/share/fonts/truetype/artifacts/bebas-neue/BebasNeue_400Regular.ttf"
MONO = "/usr/share/fonts/truetype/artifacts/dm-mono/DMMono_400Regular.ttf"

def lerp(a,b,t):
    return tuple(round(x+(y-x)*t) for x,y in zip(a,b))

def city(w,h):
    rng=Random(411)
    image=Image.new("RGB",(w,h))
    d=ImageDraw.Draw(image)
    sky=[(0,(10,14,37)),(.37,(28,22,56)),(.64,(101,47,75)),(.82,(22,32,60)),(1,(9,15,28))]
    for y in range(h):
        t=y/(h-1)
        i=next(i for i in range(1,len(sky)) if sky[i][0]>=t)
        a,b=sky[i-1],sky[i]
        d.line((0,y,w,y),fill=lerp(a[1],b[1],(t-a[0])/(b[0]-a[0])))
    for _ in range(115):
        x,y=rng.randrange(w),rng.randrange(int(h*.51))
        color=rng.choice([(124,139,173),(216,181,184),(160,140,170),(79,107,138)])
        d.point((x,y),fill=color)
    cx,cy,r=w*.5,h*.49,h*.265
    mask=Image.new("L",(w,h))
    m=ImageDraw.Draw(mask);m.ellipse((cx-r,cy-r,cx+r,cy+r),fill=255)
    sun=Image.new("RGB",(w,h));sd=ImageDraw.Draw(sun)
    for y in range(max(0,round(cy-r)),min(h,round(cy+r)+1)):
        t=max(0,min(1,(y-(cy-r))/(2*r)))
        sd.line((0,y,w,y),fill=lerp((255,210,145),(235,106,122),t))
        if t>.38 and y%max(5,h//64)<max(2,h//115):m.line((0,y,w,y),fill=0)
    image.paste(sun,(0,0),mask);d=ImageDraw.Draw(image)
    hz=round(h*.7)
    for layer in range(2):
        x=-8
        while x<w:
            bw=rng.randint(max(8,w//85),max(15,w//22))
            bh=rng.randint(round(h*.025),round(h*(.14 if layer==0 else .19)))
            base=hz+round(layer*h*.031)
            top=base-bh
            d.rectangle((x,top,x+bw,base),fill=((37,31,61) if layer==0 else (16,23,43)))
            d.line((x,top,x+bw,top),fill=((103,63,96) if layer==0 else (65,91,113)))
            for wx in range(x+4,x+bw-2,max(4,w//170)):
                for wy in range(top+5,base-3,max(6,h//125)):
                    if rng.random()<.62:
                        c=rng.choice([(194,131,106),(238,184,124),(103,173,173),(74,123,153)])
                        d.rectangle((wx,wy,wx+1,wy+1),fill=c)
            x+=bw+rng.randint(2,max(3,w//80))
    base=round(h*.735)
    d.rectangle((0,base,w,h),fill=(10,18,35))
    for f in [-.4,0,.22,.39,.5,.61,.78,1,1.4]:
        d.line((w*.5+(f-.5)*w*.12,base,w*f,h),fill=(34,65,90),width=max(1,w//650))
    for k in range(1,13):
        y=base+round((h-base)*(k/12)**2)
        d.line((0,y,w,y),fill=(24+2*k,38+2*k,65+3*k),width=max(1,h//440))
    d.line((0,base,w,base),fill=(91,217,205),width=max(1,h//350))
    return image

def centered(draw,txt,font,y,fill,w,spacing=0,stroke_width=0,stroke_fill=None):
    if spacing:
        widths=[draw.textlength(c,font=font) for c in txt]
        x=(w-sum(widths)-spacing*(len(txt)-1))/2
        for c,a in zip(txt,widths):
            draw.text((x,y),c,font=font,fill=fill,anchor="lt")
            x+=a+spacing
    else:
        draw.text((w/2,y),txt,font=font,fill=fill,anchor="mt",stroke_width=stroke_width,stroke_fill=stroke_fill)

def save(img,p):
    img.quantize(colors=224,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert("RGB").save(p,optimize=True)

w=h=1024
im=city(w,h);d=ImageDraw.Draw(im)
d.rounded_rectangle((83,83,941,941),radius=104,outline=(50,87,112),width=3)
d.rounded_rectangle((102,102,922,922),radius=92,outline=(106,202,192),width=2)
# A wide angular badge uses only the original wordmark, not a borrowed logo.
d.polygon([(180,399),(234,349),(855,349),(855,620),(799,682),(180,682)],fill=(12,20,43))
d.line([(180,399),(234,349),(855,349)],fill=(115,240,221),width=6)
d.line([(855,620),(799,682),(180,682)],fill=(244,132,138),width=5)
centered(d,"VICE GRID",ImageFont.truetype(BEBAS,182),385,(247,237,210),w,8)
centered(d,"VI",ImageFont.truetype(BEBAS,125),545,(115,240,221),w,7)
centered(d,"COASTAL  /  SANDBOX",ImageFont.truetype(MONO,29),827,(149,198,206),w,2)
save(im,ASSETS / "AppIcon.appiconset/AppIcon-512@2x.png")

w,h=1260,560
im=city(w,h);d=ImageDraw.Draw(im)
d.rounded_rectangle((28,28,w-29,h-29),radius=28,outline=(59,103,125),width=2)
d.rectangle((0,0,w,12),fill=(9,13,27))
d.polygon([(260,208),(301,173),(1000,173),(1000,349),(960,388),(260,388)],fill=(12,20,43))
d.line([(260,208),(301,173),(1000,173)],fill=(115,240,221),width=4)
d.line([(1000,349),(960,388),(260,388)],fill=(244,132,138),width=4)
centered(d,"VICE GRID VI",ImageFont.truetype(BEBAS,121),214,(250,237,216),w,6)
centered(d,"A  COASTAL  CITY  SANDBOX",ImageFont.truetype(MONO,18),333,(134,235,217),w,2)
centered(d,"3D   /   IPHONE EDITION",ImageFont.truetype(MONO,16),485,(159,192,211),w,3)
save(im,ASSETS / "Splash.imageset/ViceGridLaunch.png")
