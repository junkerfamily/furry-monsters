"""Furry wordmark in the monsters' own palette -> assets/title.png"""
import numpy as np, random
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
random.seed(4); rng=np.random.default_rng(4)
F=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf',66)
PAL=[[(122,44,34),(176,70,42),(212,98,58),(236,140,92)],[(44,82,48),(82,128,58),(122,164,72),(170,200,104)],[(150,84,26),(206,136,44),(238,178,70),(252,214,124)]]
W,H=400,166; img=np.zeros((H,W,4)); k=0; eyes=[]
for text,y in (('FURRY',6),('MONSTERS',84)):
    ws=[F.getlength(c)-(1 if c!='R' else 3) for c in text]; x=(W-sum(ws))/2
    for ch,w in zip(text,ws):
        m=Image.new('L',(W,H)); dy=random.choice((-2,0,2,3)); ImageDraw.Draw(m).text((x,y+dy),ch,font=F,fill=255,stroke_width=3,stroke_fill=255)
        a=np.asarray(m)>128; gy,gx=np.gradient(nd.gaussian_filter(a.astype(float),2)); edge=a&~nd.binary_erosion(a); fur=a.copy()
        for ey,ex in zip(*np.where(edge)):
            if rng.random()>.42: continue
            nrm=np.hypot(gy[ey,ex],gx[ey,ex])+1e-6; vy,vx=-gy[ey,ex]/nrm+.35,-gx[ey,ex]/nrm
            for t in range(rng.integers(2,5)):
                yy,xx=int(round(ey+vy*t)),int(round(ex+vx*t))
                if 0<=yy<H and 0<=xx<W: fur[yy,xx]=True
        ys,xs=np.where(fur); top,bot=ys.min(),ys.max()
        streak=nd.gaussian_filter(rng.random((H,W)),(2.2,.6)); streak=(streak-streak.mean())/streak.std()
        tone=2.55-2.3*(np.arange(H)[:,None]-top)/(bot-top)+streak*.42
        inner=nd.distance_transform_edt(fur); tone-= (inner<2.5)*.6
        tone=np.clip(np.round(tone),0,3).astype(int); tone[(tone==0)&(inner>3)]=1
        o=nd.binary_dilation(fur,iterations=2)&~fur
        img[o]=(*[c*.38 for c in PAL[k%3][0]],255); img[fur]=np.dstack([np.array(PAL[k%3])[tone],np.full((H,W),255)])[fur]
        if ch=='O': eyes.append(((xs.min()+xs.max())/2,(top+bot)/2))
        x+=w; k+=1
im=Image.fromarray(img.astype('uint8')); d=ImageDraw.Draw(im)
for cx,cy in eyes:                         # something is looking out of the O
    d.ellipse((cx-13,cy-13,cx+13,cy+14),fill=(40,24,24,255))
    for s in (-6,6):
        d.ellipse((cx+s-5,cy-6,cx+s+5,cy+5),fill=(250,238,214,255)); d.ellipse((cx+s-3,cy-4,cx+s+4,cy+4),fill=(58,30,28,255)); d.rectangle((cx+s-1,cy-3,cx+s,cy-2),fill=(255,255,255,255))
im=im.crop(im.getbbox()); im=im.resize((im.width*3,im.height*3),0); im.quantize(64).save('assets/title.png'); print(im.size)
