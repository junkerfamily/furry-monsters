"""Cut assets/source-sheet.jpg into a transparent atlas (assets/atlas.png) + js/atlas.js.
Needs: pillow numpy scipy.   Run from the project root: python3 tools/cut_sprites.py"""
import json, numpy as np
from PIL import Image
from scipy import ndimage as nd
A = np.asarray(Image.open('assets/source-sheet.jpg').convert('RGB')).astype(float)
out = {}                                   # name -> (rgba, anchorX, anchorY)

def cut(box, keep='all', minsize=40, holes=True, halo=True, shade=True, gap=False):
    x0,y0,x1,y1 = box
    c = A[y0:y1, x0:x1]; L = c.mean(2)
    bg = np.median(c[L > 200], axis=0) if (L > 200).sum() > 50 else np.array([214,219,223.])
    d = np.sqrt(((c-bg)**2).sum(2))
    chroma = c.max(2)-c.min(2)
    bgish = d < 24
    shadow = (chroma < 30) & (c[...,2] >= c[...,0]-2) & (L > 140) & (L <= bg.mean()+4)
    if not shade: shadow[:] = False
    bright = (chroma < 34) & (L > bg.mean()-14)   # JPEG ringing, brighter than the paper
    if halo: bgish |= bright
    lab,_ = nd.label(bgish | shadow)
    edge = set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); edge.discard(0)
    out_ = np.isin(lab, list(edge))
    if holes:                              # enclosed background (fence gaps, lantern handles)
        hl,n = nd.label(d < 16)
        for i in range(1,n+1):
            m = hl==i
            if m.sum() >= 12: out_ |= m
        if gap:                            # sliver of paper between head and raised tool
            hl,n = nd.label((L > 188) & (chroma < 34))
            for i in range(1,n+1):
                m = hl==i
                if m.sum() >= 8 and np.where(m)[1].mean() > c.shape[1]*.6 and np.where(m)[0].mean() < c.shape[0]*.6: out_ |= m
        if halo: out_ |= bright & nd.binary_dilation(out_, iterations=2)
    solid = ~out_
    sl,n = nd.label(solid, np.ones((3,3)))
    sizes = nd.sum(solid, sl, range(1,n+1))
    ok = [int(np.argmax(sizes))+1] if keep=='largest' else [i+1 for i,s in enumerate(sizes) if s>=minsize]
    solid = np.isin(sl, ok)
    alpha = solid.astype(float); rgb = c.copy()
    # un-mix the light halo JPEG leaves on outline pixels
    rim = solid & nd.binary_dilation(~solid)
    for y,x in zip(*np.where(rim)):
        ys,xs = slice(max(y-1,0),y+2), slice(max(x-1,0),x+2)
        m = solid[ys,xs]; cand = c[ys,xs][m]; dd = d[ys,xs][m]
        k = int(np.argmax(dd))
        if dd[k] > 1:
            a = min(1, d[y,x]/dd[k]); alpha[y,x] = a
            if a < .9: rgb[y,x] = cand[k]
    # blue-grey ground shadow -> translucent dark
    ys = np.where(solid.any(1))[0]; yb = ys.max(); yt = ys.min()
    sh = np.clip((bg.mean()-L)/bg.mean(), 0, .5)*1.5
    sh[sh < .09] = 0
    rows = np.arange(c.shape[0])[:,None]
    near = nd.binary_dilation(solid, iterations=16)
    sh = np.where((~solid) & near & (rows > yb-(yb-yt)*.3) & shadow & (chroma<30), sh, 0)
    sh = nd.median_filter(sh, 3)
    sm = sh > 0; alpha = np.where(solid, alpha, sh)
    rgb[sm & ~solid] = (24,32,30)
    return np.dstack([rgb, alpha*255]).clip(0,255).astype('uint8'), solid

def add(name, box, ax=None, **k):
    im, solid = cut(box, **k)
    ys,xs = np.where(im[...,3] > 8); X0,X1,Y0,Y1 = xs.min(),xs.max()+1,ys.min(),ys.max()+1
    base = np.where(solid.any(1))[0].max()+1
    sx = np.where(solid.any(0))[0]
    cx = (sx.min()+sx.max()+1)/2 if ax is None else ax-box[0]
    out[name] = (im[Y0:Y1,X0:X1], cx-X0, base-Y0)

XS=[200,270,340,410,480]
for g,(who,gy) in enumerate([('ember',91),('moss',309),('honey',527)]):
    add(who+'_big', (53,gy+3,184,gy+190))
    for r,(pose,a,b) in enumerate([('idle',1,64),('walk',67,130),('act',133,191)]):
        for i in range(4):
            x0,x1 = XS[i]+2, XS[i+1]-2
            if pose=='act': x1 = XS[i+1]+(4 if i==3 else -1)
            add(f'{who}_{pose}{i}', (x0,gy+a,x1,gy+b), ax=(XS[i]+XS[i+1])/2, keep='largest', gap=who=='ember' and pose=='act')
TX=[564,637,710,781]; TY=[92,161,231,300,372,442,511,580,650,718]
T={'pick':(0,0),'mound':(0,1),'pick_rust':(2,2),'shovel':(2,0),'shovel_dug':(2,1),'shovel_rust':(3,2),
   'axe':(4,0),'logs':(4,1),'axe_rust':(5,2),'hammer':(6,0),'hammer_rust':(6,2),'lantern':(8,0),'lantern_off':(8,2)}
for n,(r,c) in T.items(): add(n,(TX[c]+2,TY[r]+1,TX[c+1]-2,TY[r+1]-2), shade=n in('mound','logs','shovel_dug'), halo='lantern' not in n)
for n,b in {'pine_s':(1084,425,1138,512),'pine_m':(1142,398,1216,512),'pine_l':(1219,370,1300,512),
  'rock1':(855,530,916,578),'rock2':(926,522,992,578),'rock3':(1001,510,1071,578),'rock4':(1076,516,1147,578),'rock5':(1155,526,1218,578),
  'tuft1':(1225,522,1292,578),'tuft2':(1156,665,1213,722),'tuft3':(1225,658,1294,722),
  'fl1':(853,590,916,653),'fl2':(930,590,992,653),'fl3':(1003,590,1068,653),'fl4':(1078,586,1144,653),'fl5':(1153,586,1218,653),'fl6':(1227,586,1292,653),
  'fence1':(851,662,920,722),'fence2':(926,662,994,722),'rail':(1001,662,1070,722),'log':(1074,662,1148,722)}.items(): add(n,b, keep='largest' if 'pine' in n else 'all', halo=n not in('fl4','fl5'), shade=n not in('fl4','fl5'))
for r in range(5):
    for c in range(6):
        if (r==3 and c>4) or (r==4 and c>2): continue
        x,y = 853+75*c, 94+75*r
        im = np.dstack([A[y:y+64,x:x+64], np.full((64,64),255.)])
        if c>=3 and r>0:                   # knock out the see-through chasm
            d = np.sqrt(((im[...,:3]-[216,222,228])**2).sum(2)); l,n = nd.label(d<30)
            if n:
                s = nd.sum(d<30,l,range(1,n+1)); m = l==int(np.argmax(s))+1
                if s.max()>60: im[nd.binary_dilation(m),3]=0
        out[f't{r}{c}'] = (im.clip(0,255).astype('uint8'),0,0)
# full trail autotile: 16 pieces (bits: 1 N, 2 E, 4 S, 8 W) assembled from the sheet's straight and crossing tiles
v,hz,cr = (out[k][0] for k in ('t01','t10','t11'))
for b in range(16):
    p = v.copy()
    for vy,bv in ((0,1),(32,4)):
        for hx,bh in ((0,8),(32,2)):
            q = (slice(vy,vy+32),slice(hx,hx+32)); V,Hh = b&bv, b&bh
            if V and Hh: p[q] = cr[q]
            elif V: p[q] = v[q]
            elif Hh: p[q] = hz[q]
            else:
                g = hz[q].astype(int); m = g[...,1] > g[...,0]+4; w = v[q].copy(); w[m] = hz[q][m]; p[q] = w
    out[f'p{b}'] = (p,0,0)
W=1024; x=y=h=0; pos={}
for n,(im,ax,ay) in sorted(out.items(), key=lambda t:-t[1][0].shape[0]):
    H,w=im.shape[:2]
    if x+w+2>W: x=0; y+=h+2; h=0
    pos[n]=(x,y); x+=w+2; h=max(h,H)
atlas=Image.new('RGBA',(W,y+h)); meta={}
for n,(im,ax,ay) in out.items():
    atlas.paste(Image.fromarray(im),pos[n]); meta[n]=[*pos[n],im.shape[1],im.shape[0],round(float(ax),1),round(float(ay),1)]
atlas.save('assets/atlas.png',optimize=True)
open('js/atlas.js','w').write('// generated by tools/cut_sprites.py: name -> [x, y, w, h, anchorX, anchorY]\nwindow.ATLAS='+json.dumps(meta)+';\n')
print(atlas.size,len(meta))
