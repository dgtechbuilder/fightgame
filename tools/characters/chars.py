"""Every character as layered flat shapes. Each part: (z, group bone for depth, weights, colour, alpha, geometry)."""
from geo import *
import rig, random
SKB='#4b2d15'
class Char:
    def __init__(s,id,name,title,el): s.id,s.name,s.title,s.el=id,name,title,el; s.parts=[]
    def add(s,name,z,w,col,g,a=1.0,grp='body',clip=None):
        if clip is not None: g=g.intersection(clip)
        g=g.simplify(.35).buffer(0)
        ps=[q for q in (g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type=='Polygon' and q.area>6]
        if ps: s.parts.append(dict(n=name,z=z,w=w,c=col,a=a,g=ps,grp=grp))
WF,WB=rig.w_leg('F'),rig.w_leg('B')
AF,AB=rig.w_arm('F'),rig.w_arm('B')
R=rig.rigid
SUIT=path([(434,790,1),(800,700,1),(858,900),(930,1130),(1003,1300),(1060,1430),(1098,1535),(1094,1575),(1060,1612),(1010,1655),(945,1690),(880,1668),(822,1634),(803,1585),(785,1500),(755,1410),(722,1330),(690,1270),(650,1195),(600,1135),(540,1085,1),(540,862,1),(440,862,1)])
SUITB=path([(434,820,1),(560,820,1),(700,1040),(706,1250),(690,1370),(672,1500),(650,1575),(605,1630),(520,1662),(455,1650),(402,1610),(388,1550),(391,1450),(402,1300),(415,1130),(438,980)])
PANTB_R=path([(650,1150),(720,1150),(720,1700),(560,1700),(598,1640),(628,1560),(638,1430),(643,1290)])
SLVF=path([(735,735),(800,694),(850,755),(915,868),(985,990),(982,1030),(955,1080),(925,1122),(905,1138),(800,1140),(765,1120),(722,1075),(697,1035),(700,1002),(735,955),(738,850),(722,780)])
SLVB=path([(440,775),(525,765),(515,950),(480,1105),(412,1104),(383,1062),(372,1020),(383,970),(410,910),(425,840)])
HANDF=path([(800,1138),(810,1130),(905,1130),(912,1150),(914,1180),(903,1196),(866,1200),(850,1198),(845,1208),(818,1207),(812,1190),(800,1172),(796,1155)])
HANDB=path([(402,1098),(450,1098),(446,1165),(432,1190),(408,1184),(398,1150)])
FACE=ell(512,403,205,162,2)
BAREF=path([(735,745),(800,698),(850,755),(893,870),(925,985),(926,1050),(908,1138),(808,1140),(796,1060),(772,990),(750,900),(728,810)])
BAREB=path([(440,775),(525,765),(515,950),(478,1105),(410,1104),(398,1040),(398,985),(418,910),(428,840)])
def hands(c,skin):
    dk=mix(skin,'#1a0806',.72)
    c.add('HandB',9,R('handB'),skin,HANDB,grp='armB'); c.add('HandB shade',9.1,R('handB'),mix(skin,'#5a1a10',.3),rim(HANDB,-14),grp='armB')
    c.add('HandF',53,R('handF'),skin,HANDF,grp='armF'); c.add('HandF shade',53.1,R('handF'),mix(skin,'#5a1a10',.22),rim(HANDF,-10,-7),grp='armF')
    c.add('Fingers',53.2,R('handF'),dk,unary_union([stroke([(816,1160),(813,1196)],9,5),stroke([(848,1176),(860,1199)],6,5)]),grp='armF')
def boots(c,main,dk=None,style='boot',sole=None,wrap=None):
    dk=dk or mix(main,'#12060a',.6); mid=mix(main,'#2a0c0c',.35)
    fb=path([(490,1610,1),(562,1610,1),(563,1760),(565,1845,1),(456,1852,1),(458,1832),(474,1808),(488,1782),(491,1740)])
    ff=path([(938,1640,1),(1005,1615,1),(1030,1705),(1055,1795),(1090,1822),(1124,1847,1),(1000,1850,1),(985,1805),(962,1730)])
    if style=='sneaker':
        fb=path([(494,1610,1),(560,1610,1),(561,1780),(572,1815),(572,1850,1),(436,1852,1),(432,1828),(452,1804),(488,1786),(494,1750)])
        ff=path([(938,1640,1),(1005,1615,1),(1028,1700),(1046,1775),(1090,1800),(1136,1828),(1134,1850,1),(994,1852,1),(982,1800),(962,1730)])
    for s,b,z in (('B',fb,20),('F',ff,22)):
        w=R('foot'+s); c.add('Boot'+s,z,w,main,b)
        if style=='boot':
            c.add('Boot shade',z+.1,w,mid,box(400,1700,1200,1860) if s=='B' else path([(970,1720),(1030,1700),(1075,1795),(1130,1850),(1010,1850)]),clip=b,a=.55)
            c.add('Boot toe',z+.2,w,mix(main,'#2a0a0a',.55),(path([(440,1828),(520,1822),(545,1862),(440,1862)]) if s=='B' else path([(1010,1822),(1060,1800),(1140,1852),(1020,1862)])),clip=b)
            c.add('Boot strap',z+.3,w,dk,(unary_union([stroke([(485,1702),(566,1712)],9),stroke([(540,1650),(546,1750),(545,1850)],14,9)]) if s=='B' else unary_union([stroke([(960,1730),(1000,1722),(1036,1700)],12),stroke([(985,1725),(1010,1790),(1022,1850)],12,7)])),clip=b)
        elif style=='wrap':
            c.add('Foot wrap',z+.1,w,wrap,box(400,1600,1200,1795),clip=b)
            ln=[stroke([(480,y),(570,y+16)],7) for y in range(1660,1800,30)] if s=='B' else [stroke([(930,y+20),(1070,y-16)],7) for y in range(1640,1800,30)]
            c.add('Wrap lines',z+.2,w,mix(wrap,'#4a2018',.6),unary_union(ln),clip=b.intersection(box(400,1600,1200,1795)))
            c.add('Foot shade',z+.3,w,'#2a0c0c',rim(b,-16),a=.4)
        else:
            c.add('Sock',z+.1,w,wrap,box(400,1600,1200,1762),clip=b); c.add('Sock shade',z+.15,w,mix(wrap,'#6a4a5a',.45),rim(b,-18),clip=box(400,1600,1200,1762))
            c.add('Sole',z+.2,w,sole,box(400,1832,1200,1870),clip=b)
            c.add('Laces',z+.3,w,sole,(unary_union([stroke([(478,1792),(506,1802)],6),stroke([(462,1806),(490,1817)],6)]) if s=='B' else unary_union([stroke([(1058,1784),(1034,1797)],6),stroke([(1080,1798),(1056,1811)],6)])),clip=b)
        c.add('Boot cuff shadow',z+.4,w,'#120506',(box(470,1600,580,1676) if s=='B' else path([(920,1620,1),(1010,1610,1),(1024,1672,1),(952,1716,1)])),clip=b)
def pants(c,front,back,rimc='#e88a5c',pf=None,pb=None,band=None,bandc=None,torso=True):
    """Front suit half with the near leg, back half with the far leg, as in the reference."""
    fdk=mix(front,'#3a0a10',.42); bdk=mix(back,'#14040a',.45)
    c.add('Suit back',30,WB,back,SUITB)
    if pb: pb(c,SUITB,WB,30.1)
    c.add('Suit back shade',30.5,WB,mix(back,'#0a0206',.8),stroke([(646,1180),(643,1290),(638,1430),(628,1560),(598,1640)],16,8),clip=SUITB); c.add('Suit back inner',30.4,WB,bdk,PANTB_R,clip=SUITB)
    c.add('Suit back rim',30.6,WB,rimc,rim(SUITB,9,1),clip=box(300,1080,480,1600),a=.75)
    c.add('Suit front',40,WF,front,SUIT)
    if pf: pf(c,SUIT,WF,40.1)
    c.add('Leg shade',40.4,WF,fdk,path([(845,1150,1),(960,1150,1),(1200,1500,1),(1120,1560),(1020,1545),(945,1577,1),(925,1500),(900,1400),(868,1290)]),clip=SUIT,a=.82)
    c.add('Cuff shade',40.45,WF,fdk,path([(945,1612,1),(1010,1580),(1120,1500,1),(1130,1720,1),(920,1720,1),(932,1650)]),clip=SUIT,a=.62)
    if band: c.add('Cuff band',40.3,WF,bandc or mix(front,'#ffb060',.3),path([(780,1572,1),(860,1588),(945,1585),(1022,1548),(1110,1480,1),(1120,1545,1),(1010,1585),(940,1622),(860,1628),(780,1618,1)]),clip=SUIT)
    c.add('Suit front rim',40.6,WF,rimc,rim(SUIT,-0.1).union(rim(SUIT,13,-3)),clip=path([(640,1180,1),(700,1180,1),(860,1560,1),(840,1620,1),(780,1600,1)]),a=.9)
def sleeves(c,col,rimc='#e88a5c',pat=None,band=True,line=None,bare=False):
    SF,SB=(BAREF,BAREB) if bare else (SLVF,SLVB)
    dk=mix(col,'#3a0a10',.45); ln=line or mix(col,'#1c0406',.75)
    F,B=SF,SB
    c.add('SleeveB',10,AB,mix(col,'#5a1a10',.12),B,grp='armB'); 
    if pat: pat(c,B,AB,10.1,'armB')
    c.add('SleeveB shade',10.4,AB,dk,rim(B,-16,-6),a=.6,grp='armB'); c.add('SleeveB rim',10.5,AB,rimc,rim(B,11,2),grp='armB',a=.9)
    if not bare: c.add('SleeveF outline',49,AF,ln,A.translate(F,-11,4),grp='armF',clip=box(600,860,760,1200).union(box(700,1100,830,1180)))
    c.add('SleeveF',50,AF,col,F,grp='armF')
    if pat: pat(c,F,AF,50.1,'armF')
    if band: c.add('Sleeve cuff',50.3,AF,mix(col,'#ffb060',.28),path([(690,1040,1),(800,1060),(890,1025),(1000,1000,1),(1000,1065),(885,1090),(800,1100),(720,1090)]).difference(stroke([(700,1066),(800,1080),(890,1062),(990,1020)],7,7)),clip=F,grp='armF')
    c.add('SleeveF shade',50.4,AF,dk,path([(760,690,1),(860,700,1),(1010,980,1),(990,1060),(930,1150,1),(860,1150,1),(893,1080),(885,1000),(850,935),(822,912,1),(860,870),(800,870),(770,790)]),clip=F,a=.72,grp='armF')
    c.add('SleeveF rim',50.5,AF,rimc,rim(F,15,-6),clip=box(600,955,790,1140),grp='armF',a=.95)
    if not bare: c.add('Sleeve folds',50.6,AF,ln,unary_union([stroke([(716,800),(733,850),(737,900),(732,960),(752,958)],13,8),stroke([(766,876),(757,922)],8,6)]),grp='armF',clip=box(600,840,800,1000))
def cape(c,col,pat=None,beads=None,rimc='#cda28d',shape=None,line=None):
    g=shape or path([(400,600),(560,570),(700,540),(775,535),(840,560),(893,622),(872,655),(812,694,1),(700,752),(600,788),(500,796),(400,784),(308,756,1),(305,735),(335,660),(360,615)])
    w=rig.w_cape; dk=mix(col,'#2a0c10',.38)
    c.add('Cape shadow',58,rig.w_body,mix(col,'#1a0406',.85),A.translate(g,6,16),a=.75,clip=SUIT.union(SUITB))
    c.add('Cape',60,w,col,g)
    if pat: pat(c,g,w,60.1)
    c.add('Cape shade',60.4,w,dk,path([(790,480,1),(930,480,1),(930,760,1),(710,760,1),(720,690),(745,600)]),clip=g,a=.6)
    c.add('Cape fold',60.5,w,dk,path([(695,700),(706,715),(700,770),(655,770)]),clip=g,a=.6)
    c.add('Cape rim',60.6,w,rimc,rim(g,13,2),clip=box(280,560,420,760),a=.9)
    return g
def tint(sk): return mix(sk,'#ffd9a0',.38)
def face(c,skin,eye='#54301c',cheek=None,brow=None,mouth=None):
    w=R('head'); g=FACE; warm=mix(skin,'#c4602a',.34)
    c.add('Face',70,w,skin,g); c.add('Face light',70.1,w,tint(skin),rim(g,22,3)); 
    c.add('Face shade',70.2,w,warm,path([(715,250,1),(760,600,1),(560,600,1),(610,535),(660,430),(690,330)]),clip=g,a=.75)
    e=lambda x,y,r:rnd(box(x-r,y-23,x+r,y+23),r*.95)
    c.add('Eyes',74,R('eyes'),eye,unary_union([e(374,431,9),e(527,435,10)]))
    ck=cheek or mix(skin,'#c03a2a',.42)
    c.add('Cheeks',73.9,w,ck,unary_union([stroke([(350,480),(388,477)],10,9),stroke([(524,484),(569,481)],10,9)]),a=.85)
    if brow: c.add('Brows',73.9,w,brow,unary_union([stroke([(352,386),(392,392)],7,10),stroke([(506,392),(550,384)],10,7)]))
    if mouth: c.add('Mouth',73.9,w,mouth,stroke([(425,486),(447,496),(470,487)],5,5,8))
def ear(c,skin):
    c.add('Ear',71,R('head'),mix(skin,'#c4602a',.2),ell(706,430,27,36,8)); c.add('Ear inner',71.1,R('head'),mix(skin,'#3a0a10',.45),ell(711,430,12,20,8))
def neck(c,skin):
    c.add('Neck',56,R('chest'),mix(skin,'#3a0a10',.42),path([(500,520),(640,520),(650,640),(480,640)]))
SKULL=ell(556,372,212,182,4)
def shoulders(c,col,pat=None):
    """Rounded top for characters with no hood."""
    g=path([(436,870,1),(430,760),(452,680),(520,622),(610,606),(700,622),(785,672),(832,760),(850,870,1)]); c.add('Shoulders',41,rig.w_body,col,g); 
    if pat: pat(c,g,rig.w_body,41.1)
    c.add('Shoulders rim',41.5,rig.w_body,mix(col,'#ffd0a0',.5),rim(g,11,3),clip=box(400,600,560,880),a=.8); return g
# --------- cloth patterns: f(char, clip shape, weights, z, group)
def stripes(col,h=26,gap=26,a=1.0,y0=560,bend=30):
    def f(c,g,w,z,grp='body'):
        x0,_,x1,yb=g.bounds; L=[]
        y=y0
        while y<yb+60: L.append(stroke([(x0-20,y),((x0+x1)/2,y+bend),(x1+20,y-bend*.4)],h)); y+=h+gap
        c.add('Stripes',z,w,col,unary_union(L),clip=g,a=a,grp=grp)
    return f
def rings(col,s=74,r=24,a=1.0,dot=True):
    def f(c,g,w,z,grp='body'):
        x0,y0,x1,y1=g.bounds; L=[]; j=0; y=y0+10
        while y<y1+s:
            x=x0-s+(j%2)*s/2
            while x<x1+s: L.append(ell(x,y,r,r).difference(ell(x,y,r-7,r-7))); L.append(ell(x,y,8,8)); x+=s
            y+=s*.72; j+=1
        c.add('Rings',z,w,col,unary_union(L),clip=g,a=a,grp=grp)
    return f
def scales(col,r=36,a=1.0):
    def f(c,g,w,z,grp='body'):
        x0,y0,x1,y1=g.bounds; L=[]; j=0; y=y0-r
        while y<y1+r:
            x=x0-r+(j%2)*r
            while x<x1+2*r: L.append(ell(x,y,r,r).difference(ell(x,y,r-6,r-6)).intersection(box(x-r,y,x+r,y+r))); x+=2*r
            y+=r*.95; j+=1
        c.add('Scales',z,w,col,unary_union(L),clip=g,a=a,grp=grp)
    return f
def kente(cols,s=58,a=1.0):
    def f(c,g,w,z,grp='body'):
        x0,y0,x1,y1=g.bounds; D={k:[] for k in cols}; i=0; y=y0
        while y<y1:
            x=x0-10; j=0
            while x<x1:
                k=cols[(i+j)%len(cols)]
                for t in range(3): D[k].append(box(x+5,y+6+t*17,x+s-7,y+15+t*17) if (i+j)%2 else box(x+6+t*17,y+5,x+15+t*17,y+s-7))
                x+=s; j+=1
            y+=s; i+=1
        for k,v in D.items(): c.add('Kente',z,w,k,unary_union(v),clip=g,a=a,grp=grp)
    return f
def diamonds(col,pts,s=50,a=1.0):
    def f(c,g,w,z,grp='body'): c.add('Diamonds',z,w,col,unary_union([diamond(x,y,s) for x,y in pts]),clip=g,a=a,grp=grp)
    return f
def web(col,cx,cy,a=1.0,R_=520):
    def f(c,g,w,z,grp='body'):
        L=[]; n=14
        an=[2*math.pi*i/n+.15 for i in range(n)]
        for t in an: L.append(stroke([(cx,cy),(cx+R_*math.cos(t),cy+R_*math.sin(t))],5,5))
        for r in range(60,R_,72):
            for t,u in zip(an,an[1:]+[an[0]+2*math.pi]):
                m=(t+u)/2; L.append(stroke([(cx+r*math.cos(t),cy+r*math.sin(t)),(cx+r*.86*math.cos(m),cy+r*.86*math.sin(m)),(cx+r*math.cos(u),cy+r*math.sin(u))],4.5))
        c.add('Web',z,w,col,unary_union(L),clip=g,a=a,grp=grp)
    return f
def spots(col,s=62,a=1.0,seed=3):
    def f(c,g,w,z,grp='body'):
        rr=random.Random(seed); x0,y0,x1,y1=g.bounds; L=[]; j=0; y=y0
        while y<y1:
            x=x0+(j%2)*s/2
            while x<x1:
                px,py=x+rr.uniform(-9,9),y+rr.uniform(-8,8); r=rr.uniform(13,19); L.append(ell(px,py,r,r*.85,rr.uniform(0,90)).difference(ell(px+3,py+2,r*.5,r*.42)).difference(ell(px+r,py-r*.6,8,8))); x+=s
            y+=s*.7; j+=1
        c.add('Spots',z,w,col,unary_union(L),clip=g,a=a,grp=grp)
    return f
def beadline(c,pts,cols,r=9,z=62,w=None,step=26,big=None):
    cv=curve(pts,2); d=0; last=cv[0]; k=0; D={q:[] for q in cols}
    D[cols[0]].append(ell(*cv[0],r,r))
    for p in cv[1:]:
        d+=math.dist(p,last); last=p
        if d>=step: d=0; k+=1; D[cols[k%len(cols)]].append(ell(p[0],p[1],r,r))
    for q,v in D.items(): c.add('Beads',z,w or rig.w_cape,q,unary_union(v))
def hairlines(c,g,col,w,z,a=.5,seed=1,n=8,ang=0):
    rr=random.Random(seed); x0,y0,x1,y1=g.bounds; L=[]
    for i in range(n):
        x=x0+(x1-x0)*(i+.5)/n; L.append(stroke([(x+rr.uniform(-8,8),y0+4),(x+rr.uniform(-14,14)+ang/2,(y0+y1)/2),(x+rr.uniform(-10,10)+ang,y1-4)],3,3,6))
    c.add('Hair strands',z,w,col,unary_union(L),clip=g,a=a)
def shaft(c,p,q,w,col,z=46):
    g=stroke([p,((p[0]+q[0])/2,(p[1]+q[1])/2),q],w,w,w); W=R('weap'); c.add('Shaft',z,W,col,g,grp='armF'); c.add('Shaft light',z+.1,W,mix(col,'#ffc890',.35),rim(g,6,2),grp='armF',a=.8); return g
def on(p,q,t): return (p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)
def fx(c,m,l):
    g=path([(560,520,1),(360,560),(170,720),(95,930),(150,1130),(330,1290),(480,1340,1),(330,1200),(262,1060),(250,920),(300,750),(420,610)])
    c.add('Slash',95,R('slash'),m,g,a=.85); c.add('Slash core',95.1,R('slash'),l,rim(g,34,0),a=.9)
    w=R('fx'); S=star4(180,960,150,150,190,210); c.add('Power glow',94,w,m,ell(180,960,190,190),a=.22); c.add('Power glow',94.1,w,m,ell(180,960,140,140),a=.3)
    c.add('Power star',94.2,w,m,S); c.add('Power star core',94.3,w,l,A.scale(S,.68,.68,origin=(180,960)))
    c.add('Power sparks',94.4,w,l,unary_union([star4(x,y,s,s,s*1.2,s*1.2) for x,y,s in((40,830,26),(330,820,32),(310,1110,24),(60,1110,30))]))
def shadow(c): c.add('Ground shadow',1,R('shadow'),'#5b3f37',A.translate(LineString([(470,1852),(1120,1852)]).buffer(1).envelope.union(ell(795,1852,360,17)),0,0),a=.5,grp='shadow')
def base(id,name,title,el,cols): c=Char(id,name,title,el); shadow(c); fx(c,*cols); return c
