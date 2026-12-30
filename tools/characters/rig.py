"""One shared skeleton and one shared animation set for every character."""
import math
from geo import ss
FPS=24
# name: (parent, pivot x, pivot y, tail x, tail y)
BONES={
 'root':(None,650,1850,650,1750),'shadow':('root',790,1853,900,1853),
 'hips':('root',620,1080,620,980),'chest':('hips',620,1040,630,760),'cape':('chest',620,640,600,800),'star':('cape',490,640,480,820),
 'head':('chest',580,600,540,300),'eyes':('head',450,435,450,400),'hat1':('head',745,270,815,200),'hat2':('hat1',815,215,880,160),
 'crest':('head',535,195,535,60),'hair1':('head',700,330,760,560),'hair2':('hair1',760,560,790,800),
 'armB_u':('chest',470,790,412,990),'armB_l':('armB_u',412,990,418,1105),'handB':('armB_l',418,1105,410,1180),
 'armF_u':('chest',785,770,850,1000),'armF_l':('armF_u',850,1000,858,1130),'handF':('armF_l',858,1130,855,1210),'weap':('handF',860,1168,900,1000),
 'thighB':('hips',530,1080,516,1370),'shinB':('thighB',516,1370,525,1655),'thighF':('hips',740,1090,857,1402),'shinF':('thighF',857,1402,985,1680),
 'footB':('root',525,1655,515,1840),'footF':('root',985,1680,1030,1840),
 'sash':('hips',640,1060,640,1250),'slash':('root',480,950,300,950),'fx':('root',180,960,80,960),
}
NAMES=list(BONES)
P={n:(b[1],b[2]) for n,b in BONES.items()}
def proj(p,a,b):
    dx,dy=P[b][0]-P[a][0] if b else 0,0
def along(p,a,b):
    ax,ay=P[a]; bx,by=b; d=math.hypot(bx-ax,by-ay); return ((p[0]-ax)*(bx-ax)+(p[1]-ay)*(by-ay))/d
def norm(w):
    w={k:v for k,v in w.items() if v>.004}; s=sum(w.values()); return {k:v/s for k,v in w.items()}
def w_body(p):
    c=ss(1070,850,p[1]) if False else 1-ss(850,1070,p[1]); return {'chest':c,'hips':1-c}
def w_leg(s):
    ank={'F':(985,1680),'B':(525,1655)}[s]
    def f(p):
        t=ss(-70,150,along(p,'thigh'+s,P['shin'+s])); k=ss(-120,120,along(p,'shin'+s,ank))
        w={b:v*(1-t) for b,v in w_body(p).items()}; w['thigh'+s]=t*(1-k); w['shin'+s]=t*k; return norm(w)
    return f
def w_skirt(p):
    d=ss(1000,1330,p[1])*.62; f=ss(520,820,p[0]); w={b:v*(1-d) for b,v in w_body(p).items()}; w['thighF']=d*f; w['thighB']=d*(1-f); return norm(w)
def w_arm(s):
    wr=P['hand'+s]
    def f(p):
        k=ss(-75,75,along(p,'arm%s_l'%s,wr)); return norm({'arm%s_u'%s:1-k,'arm%s_l'%s:k})
    return f
def w_hood(p):
    k=ss(500,660,p[1]); h=ss(700,830,p[0]-(p[1]-200)*.25)*(1-ss(300,400,p[1])); t=ss(790,880,p[0])*h
    return norm({'cape':k,'head':(1-k)*(1-h),'hat1':(1-k)*(h-t),'hat2':(1-k)*t})
def w_hat(p):
    h=ss(700,830,p[0]-(p[1]-200)*.25)*(1-ss(300,400,p[1])); t=ss(790,880,p[0])*h; return norm({'head':1-h,'hat1':h-t,'hat2':t})
def w_cape(p):
    k=ss(600,760,p[1]); return norm({'chest':1-k,'cape':k})
def w_hair(p):
    k=ss(330,470,p[1]); t=ss(520,680,p[1]); return norm({'head':1-k,'hair1':k*(1-t),'hair2':k*t})
def w_sash(p):
    k=ss(1050,1160,p[1]); return norm({'hips':1-k,'sash':k})
def rigid(b): return lambda p:{b:1.0}

# ---------------- animation: sparse keys (frame, value). Angles in degrees, + swings a hanging limb forward (left).
def cyc(n,vals): return [(round(i*n/len(vals)),v) for i,v in enumerate(vals)]+[(n,vals[0])]
def A_(n,loop,**k): return dict(n=n,loop=loop,keys={a.replace('__','.'):v for a,v in k.items()})
ANIMS={
 'idle':A_(48,True, hips__y=[(0,0),(24,16),(48,0)], hips__x=[(0,0),(24,-5),(48,0)], chest__r=[(0,0),(26,-2.2),(48,0)], head__r=[(0,0),(28,2.6),(48,0)],
   armF_u__r=[(0,0),(26,4),(48,0)], armF_l__r=[(0,0),(28,5),(48,0)], armB_u__r=[(0,0),(26,-4),(48,0)], eyes__sy=[(0,1),(33,1),(35,.08),(37,1),(48,1)]),
 'walk':A_(24,True, hips__y=cyc(24,[62,34,62,34]), hips__r=cyc(24,[-2,2]), chest__r=cyc(24,[-5,-2,-5,-2]), head__r=cyc(24,[3,0,3,0]),
   armF_u__r=cyc(24,[-26,10,42,10]), armF_l__r=cyc(24,[6,22,40,22]), armB_u__r=cyc(24,[42,8,-24,8]), armB_l__r=cyc(24,[34,18,6,18]), eyes__sy=[(0,1),(24,1)],
   footF__x=[(0,-545),(6,-395),(12,-245),(18,-395),(24,-545)], footF__y=[(0,0),(6,0),(12,0),(18,-105),(24,0)], footF__r=[(0,16),(3,18),(9,18),(12,8),(18,-8),(24,16)],
   footB__x=[(0,215),(6,65),(12,-85),(18,65),(24,215)], footB__y=[(0,0),(6,-105),(12,0),(18,0),(24,0)], footB__r=[(0,-12),(6,-26),(12,10),(15,0),(21,0),(24,-12)]),
 'jump':A_(34,False, root__y=[(0,0),(8,0),(18,-330),(28,0),(34,0)], hips__y=[(0,0),(6,120),(10,-6),(18,10),(27,10),(30,105),(34,0)], chest__r=[(0,0),(6,-12),(12,6),(20,-4),(30,-10),(34,0)], head__r=[(0,0),(6,8),(12,-8),(22,5),(30,8),(34,0)],
   armF_u__r=[(0,0),(6,-34),(13,-78),(22,-62),(30,14),(34,0)], armF_l__r=[(0,0),(6,20),(13,-10),(34,0)], armB_u__r=[(0,0),(6,-24),(13,84),(22,70),(30,-6),(34,0)], armB_l__r=[(0,0),(13,18),(34,0)],
   footF__x=[(0,0),(9,0),(17,-190),(27,-10),(34,0)], footF__y=[(0,0),(9,0),(17,-90),(27,0),(34,0)], footF__r=[(0,0),(9,0),(16,26),(27,0),(34,0)],
   footB__x=[(0,0),(9,0),(17,30),(27,0),(34,0)], footB__y=[(0,0),(9,0),(17,-150),(27,0),(34,0)], footB__r=[(0,0),(16,-24),(27,0),(34,0)], eyes__sy=[(0,1),(28,1),(30,.3),(34,1)]),
 'attack':A_(22,False, hips__x=[(0,0),(5,55),(9,-120),(14,-120),(22,0)], hips__y=[(0,0),(5,34),(9,62),(14,58),(22,0)], chest__r=[(0,0),(5,9),(9,-15),(14,-13),(22,0)], head__r=[(0,0),(5,-6),(9,11),(14,9),(22,0)],
   armF_u__r=[(0,0),(5,-58),(9,92),(14,84),(22,0)], armF_l__r=[(0,0),(5,-14),(9,12),(14,14),(22,0)], weap__r=[(0,0),(5,88),(9,-178),(14,-168),(18,-60),(22,0)], armF__z=[(0,0),(6,0),(8,40),(16,40),(19,0),(22,0)], armB_u__r=[(0,0),(5,38),(9,-34),(14,-30),(22,0)], armB_l__r=[(0,0),(5,40),(9,14),(22,0)],
   footB__x=[(0,0),(5,-20),(9,-165),(14,-165),(20,0),(22,0)], footB__y=[(0,0),(5,-30),(9,0),(15,0),(18,-26),(21,0),(22,0)], slash__x=[(0,-250),(22,-250)], slash__y=[(0,70),(22,70)], slash__s=[(0,0),(6,0),(8,1.2),(11,1.3),(13,0),(22,0)], slash__r=[(0,60),(7,60),(9,0),(12,-14),(22,-14)], eyes__sy=[(0,1),(7,.45),(14,.45),(18,1),(22,1)]),
 'special':A_(40,False, hips__y=[(0,0),(12,82),(18,92),(22,20),(32,24),(40,0)], hips__x=[(0,0),(12,40),(18,46),(22,-90),(32,-80),(40,0)], chest__r=[(0,0),(12,10),(18,12),(22,-14),(32,-11),(40,0)], head__r=[(0,0),(14,-8),(22,10),(32,8),(40,0)],
   armF_u__r=[(0,0),(12,-46),(18,-54),(22,96),(32,90),(40,0)], armF_l__r=[(0,0),(12,44),(18,48),(22,4),(32,6),(40,0)], weap__r=[(0,0),(18,24),(22,-80),(32,-76),(40,0)], armF__z=[(0,0),(19,0),(21,40),(34,40),(37,0),(40,0)], armB_u__r=[(0,0),(12,-28),(18,-34),(22,72),(32,66),(40,0)], armB_l__r=[(0,0),(12,36),(22,6),(32,8),(40,0)],
   footB__x=[(0,0),(18,0),(22,-120),(33,-120),(39,0),(40,0)], footB__y=[(0,0),(18,0),(20,-34),(22,0),(34,0),(36,-22),(39,0),(40,0)], fx__s=[(0,0),(6,0),(18,.55),(22,1.1),(30,1.2),(34,0),(40,0)], fx__x=[(0,690),(18,690),(20,480),(23,110),(33,-420),(34,-420),(40,-420)], fx__y=[(0,120),(18,120),(23,0),(40,0)], fx__r=[(0,0),(18,-90),(34,-330),(40,-330)], eyes__sy=[(0,1),(12,.3),(18,.3),(22,1.15),(40,1)]),
 'guard':A_(32,True, hips__y=[(0,58),(16,68),(32,58)], hips__x=[(0,45),(32,45)], chest__r=[(0,5),(16,3.5),(32,5)], head__r=[(0,-5),(16,-3),(32,-5)], armF_u__r=[(0,58),(16,55),(32,58)], armF_l__r=[(0,86),(16,90),(32,86)], weap__r=[(0,-118),(32,-118)], armF__z=[(0,40),(32,40)],
   armB_u__r=[(0,44),(16,47),(32,44)], armB_l__r=[(0,92),(16,88),(32,92)], eyes__sy=[(0,.55),(32,.55)]),
 'hurt':A_(20,False, hips__x=[(0,0),(4,105),(10,85),(20,0)], hips__y=[(0,0),(4,34),(10,46),(20,0)], chest__r=[(0,0),(4,19),(10,12),(20,0)], head__r=[(0,0),(3,-14),(6,20),(11,9),(20,0)], armF_u__r=[(0,0),(4,52),(10,30),(20,0)], armF_l__r=[(0,0),(4,34),(20,0)], armF__z=[(0,0),(20,0)], armB_u__r=[(0,0),(4,62),(10,36),(20,0)], armB_l__r=[(0,0),(4,30),(20,0)],
   footB__x=[(0,0),(4,40),(13,40),(18,0),(20,0)], footB__y=[(0,0),(3,-34),(5,0),(13,0),(15,-18),(18,0),(20,0)], eyes__sy=[(0,1),(3,.1),(11,.1),(15,1),(20,1)]),
 'win':A_(48,True, root__y=[(0,0),(6,0),(13,-120),(20,0),(30,0),(37,-120),(44,0),(48,0)], hips__y=[(0,40),(5,66),(10,0),(16,0),(22,66),(29,66),(34,0),(40,0),(46,60),(48,40)], chest__r=[(0,2),(12,-4),(24,3),(36,-4),(48,2)], head__r=[(0,0),(12,9),(24,-5),(36,9),(48,0)],
   armF_u__r=[(0,-118),(12,-142),(24,-118),(36,-142),(48,-118)], armF_l__r=[(0,-22),(12,-8),(24,-22),(36,-8),(48,-22)], weap__r=[(0,120),(48,120)], armB_u__r=[(0,118),(12,140),(24,118),(36,140),(48,118)], armB_l__r=[(0,24),(12,8),(24,24),(36,8),(48,24)], footF__x=[(0,-60),(48,-60)], footF__r=[(0,4),(48,4)], eyes__sy=[(0,1),(8,.18),(18,.18),(22,1),(30,1),(33,.18),(42,.18),(46,1),(48,1)]),
}
LABEL={'idle':'Idle','walk':'Walk','jump':'Jump','attack':'Attack','special':'Special','guard':'Guard','hurt':'Hurt','win':'Win'}
def ev(keys,f,default=0):
    if not keys: return default
    if f<=keys[0][0]: return keys[0][1]
    for (a,u),(b,v) in zip(keys,keys[1:]):
        if f<=b: t=(f-a)/(b-a); return u+(v-u)*t*t*(3-2*t)
    return keys[-1][1]
def rot(x,y,a): c,s=math.cos(a),math.sin(a); return x*c-y*s,x*s+y*c
CH=('x','y','r','sx','sy')
def pose_at(an,f):
    K=an['keys']; ps={n:{'x':0.,'y':0.,'r':0.,'sx':1.,'sy':1.,'z':0.} for n in NAMES}
    for ch,k in K.items():
        n,c=ch.split('.'); v=ev(k,f)
        if n=='armF' : ps['armF_u']['z']=v
        elif c=='s': ps[n]['sx']=ps[n]['sy']=v
        else: ps[n][c]=v
    for n in('slash','fx'):
        if n+'.s' not in K: ps[n]['sx']=ps[n]['sy']=0
    ps['shadow']['y']=-ps['root']['y']; s=1+ps['root']['y']/900; ps['shadow']['sx']=s; ps['shadow']['x']=(ps['footF']['x']+ps['footB']['x'])/2*.8
    # legs: 2-bone reach so planted feet never slide
    for s in 'FB':
        hx_,hy=P['hips']; tx,ty=P['thigh'+s]; r=math.radians(ps['hips']['r'])
        ox,oy=rot(tx-hx_,ty-hy,r); H=(hx_+ps['hips']['x']+ox,hy+ps['hips']['y']+oy)
        F=P['foot'+s]; T=(F[0]+ps['foot'+s]['x'],F[1]+ps['foot'+s]['y'])
        kn=P['shin'+s]; l1=math.dist(P['thigh'+s],kn); l2=math.dist(kn,F); d=math.dist(H,T); d=min(d,l1+l2-.01)
        base=math.atan2(T[1]-H[1],T[0]-H[0]); a=math.acos(max(-1,min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))))
        th=base+a; kx,ky=H[0]+l1*math.cos(th),H[1]+l1*math.sin(th); sh=math.atan2(T[1]-ky,T[0]-kx)
        r1=th-math.atan2(kn[1]-P['thigh'+s][1],kn[0]-P['thigh'+s][0]); r2=sh-math.atan2(F[1]-kn[1],F[0]-kn[0])
        W=lambda v:(v+180)%360-180
        ps['thigh'+s]['r']=W(math.degrees(r1)-ps['hips']['r']); ps['shin'+s]['r']=W(math.degrees(r2-r1))
    return ps
def world(ps):
    M={}
    for n in NAMES:
        p=ps[n]; b=BONES[n]; r=math.radians(p['r']); c,s=math.cos(r),math.sin(r)
        a,b_,c_,d=c*p['sx'],s*p['sx'],-s*p['sy'],c*p['sy']; px,py=P[n]
        L=(a,b_,c_,d,px+p['x']-a*px-c_*py,py+p['y']-b_*px-d*py)
        if b[0]:
            m=M[b[0]]; L=(m[0]*L[0]+m[2]*L[1],m[1]*L[0]+m[3]*L[1],m[0]*L[2]+m[2]*L[3],m[1]*L[2]+m[3]*L[3],m[0]*L[4]+m[2]*L[5]+m[4],m[1]*L[4]+m[3]*L[5]+m[5])
        M[n]=L
    return M
# follow-through on cloth and hair: damped springs dragged by the body
SPR={'crest':(.24,.72,.05,9),'cape':(.30,.62,.050,7),'star':(.24,.72,.07,12),'hat1':(.22,.74,.07,16),'hat2':(.20,.78,.10,24),'hair1':(.20,.76,.07,18),'hair2':(.16,.80,.09,24),'sash':(.22,.74,.08,20)}
def sample(an):
    n=an['n']; F=[pose_at(an,f) for f in range(n+1)]; st={k:[0.,0.] for k in SPR}; loops=4 if an['loop'] else 1
    for L in range(loops):
        prev=None
        for f in range(n+1):
            if L and f==0: prev=None
            M=world(F[f])
            for k,(kk,dd,g,lim) in SPR.items():
                m=M[BONES[k][0]]; x,y=P[k]; wx,wy=m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]; ang=math.degrees(math.atan2(m[1],m[0]))
                cur=(wx,wy,ang)
                if f>0:
                    q=st[k+'_p'] ; vx,vy,va=cur[0]-q[0],cur[1]-q[1],cur[2]-q[2]
                    up=-1 if k in('hat1','hat2','crest') else 1
                    drive=(vx*up*1.0+(vy*.45 if k in('hat1','hat2','crest') else -vy*.25))*g*3-va*.5
                    st[k][1]=(st[k][1]+drive-kk*st[k][0])*dd; st[k][0]=max(-lim,min(lim,st[k][0]+st[k][1]))
                st[k+'_p']=cur; F[f][k]['r']=st[k][0]
    if not an['loop']:
        for k in SPR:
            for f in range(n+1): F[f][k]['r']*=1-ss(n-7,n,f)
    else:
        for k in SPR:
            d=F[n][k]['r']-F[0][k]['r']
            for f in range(n+1): F[f][k]['r']-=d*ss(n-6,n,f)
    return F
