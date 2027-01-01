"""Cut rendered layers into tiles, cropped to what is painted. python3 tiles.py name out"""
import sys,json,os
from PIL import Image
k,out=sys.argv[1:3]; T=640; J={'width':3840,'layers':{}}
for q,s in(('full',1.5),('lite',.8)):
    os.makedirs(f'{out}/{q}',exist_ok=True); d=json.load(open(f'png/{q}/{k}.json')); mem=kb=0
    for l,b in d.items():
        im=Image.open(f'png/{q}/{k}-{l}.png').convert('RGBA'); o=[]; w=round(T*s)
        for i,x in enumerate(range(0,im.width,w)):
            t=im.crop((x,0,min(x+w,im.width),im.height)); bb=t.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox()
            if not bb: continue
            y=int(bb[1]/s/5)*5; y=440-b['y'] if abs(b['y']+bb[1]/s-440)<4 else y;  t=t.crop((0,round(y*s),t.width,t.height)); op=t.getchannel('A').getextrema()[0]>250; t=t.convert('RGB') if op else t
            f=f'{k}-{l}-{i}.webp'; t.save(f'{out}/{q}/{f}',quality=90,method=6,alpha_quality=95); kb+=os.path.getsize(f'{out}/{q}/{f}')/1024; mem+=t.width*t.height*4/1e6; o.append(dict(f=f,x=b['x']+i*T,y=b['y']+y,w=t.width/s,h=t.height/s,opaque=op))
        J['layers'][l]=dict(speed=b['speed'],tiles=o)
    J[q]=dict(kb=round(kb),mb=round(mem,1)); print(q,J[q],{l:len(v['tiles']) for l,v in J['layers'].items()})
json.dump(J,open(f'{out}/{k}.json','w'))
