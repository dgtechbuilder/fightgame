import sys,random,math
from kit import *
S,M,G='1 Sky','2 Landmark','3 Ground'
sx0,sx1=span(S); mx0,mx1=span(M); gx0,gx1=span(G)
def sky(E,*stops): E.sky=stops; E.add(S,'Sky',tuple(stops),box(sx0-4,-12,sx1+4,460))
def tint(E,col,k): """col laid over the sky gradient at strength k, as a solid gradient (no transparency to blend at runtime)."""; return tuple(v if i%2==0 else mix(v,col,k) for i,v in enumerate(E.sky))
def cloud(x,y,w,h,sd=0):
    R=random.Random(sd); n=max(3,int(w/h/.55)); T=[P((x-w/2,y),(x-w*.3,y-h*.3),(x+w*.3,y-h*.3),(x+w/2,y),(x+w*.3,y+h*.1),(x-w*.3,y+h*.1))]
    for i in range(n):
        t=(i+.5)/n; k=math.sin(t*math.pi)**.6; q=h*(.34+.3*k)*R.uniform(.8,1.15); T.append(ell(x-w*.4+w*.8*t,y-q*.55,q*1.25,q))
    g=U(T).intersection(box(x-w,y-h*2,x+w,y+h*.06)); return g.buffer(5).buffer(-10).buffer(5)
def arch(x,b,w,h): """Pointed Swahili arch: half width w, total height h."""; k=w*2.1; y=b-h+math.sqrt(k*k-(k-w)**2); return U([box(x-w,y,x+w,b),Point(x-w+k,y).buffer(k,48).intersection(Point(x+w-k,y).buffer(k,48)).intersection(box(x-w,0,x+w,y+.5))])
def disc(E,x,y,r,col,halo,n=2):
    for i in range(n,0,-1): E.add(S,'Sun or moon',tint(E,halo,1-.78**(n-i+1)),ell(x,y,r+i*r*.42,r+i*r*.42))
    E.add(S,'Sun or moon',col,ell(x,y,r,r))

def kushaba():
    E=Env('Kushaba','KUSHABA: savanna homestead at dusk','Three elements: acacia trees, thatched round houses, far hills.')
    sky(E,0,'#d8584a',190,'#f08a4e',330,'#f9b965',446,'#fde0a0'); disc(E,800,292,104,'#fff0bd','#ffe19a',3)
    E.add(S,'Far hills','#e79a62',ridge(sx0,sx1,[(sx0,372),(140,340),(300,366),(470,384),(640,372),(860,392),(1010,356),(1150,330),(sx1,352)],456))
    h=ridge(sx0,sx1,[(sx0,410),(200,398),(420,412),(700,404),(960,414),(1160,392),(sx1,398)],456); E.add(S,'Far hills','#d27e50',h)
    base=ridge(mx0,mx1,[(mx0,424),(120,420),(330,428),(640,434),(900,430),(1130,420),(mx1,424)],456); E.add(M,'Rise','#a9563c',base)
    def acacia(x,b,h,s,lean=0):
        t='#5a2430'; c='#7c3a34'; hi='#a5563a'; X=lambda v:x+v*s; Y=lambda v:b-h+v*s
        lim=[stroke([(x,b+6),(x+lean*.3,b-h*.35),(x+lean,b-h*.62)],22*s,11*s),stroke([(x+lean*.25,b-h*.3),(X(-60)+lean,b-h*.62),(X(-120)+lean,Y(16))],11*s,4*s),stroke([(x+lean*.8,b-h*.55),(X(30)+lean,b-h*.78),(X(110)+lean,Y(10))],10*s,4*s),stroke([(x+lean,b-h*.6),(X(-20)+lean,b-h*.8),(X(-40)+lean,Y(10))],9*s,4*s)]
        E.add(M,'Acacia trees',t,*lim)
        x+=lean; top=[blob(X(-10),Y(0),205*s,34*s,3,11,.09,.55),blob(X(-118),Y(26),104*s,20*s,5,9,.1,.5),blob(X(120),Y(22),112*s,22*s,8,9,.1,.5)]; u=U(top).buffer(7*s).buffer(-7*s)
        E.add(M,'Acacia trees',c,u); E.add(M,'Acacia trees',hi,shade(A.scale(u,.985,.96),-3*s,9*s),clip=u)
        R=random.Random(int(h)); E.add(M,'Acacia trees','#5f2b30',*[ell(X(R.uniform(-170,170)),Y(R.uniform(2,22)),R.uniform(9,20)*s,2.6*s) for i in range(16)],clip=u)
    def hut(x,b,s):
        X=lambda v:x+v*s; Y=lambda v:b+v*s
        wall=P((X(-52),Y(-58),1),(X(52),Y(-58),1),(X(56),Y(4),1),(X(-56),Y(4),1)); E.add(M,'Round houses','#c9744a',wall); E.add(M,'Round houses','#a5563c',shade(wall,-24*s))
        E.add(M,'Round houses','#f4c98a',*[poly((X(-52+i*13),Y(-22)),(X(-45.5+i*13),Y(-33)),(X(-39+i*13),Y(-22))) for i in range(8)],clip=wall)
        E.add(M,'Round houses','#5a2430',P((X(-15),Y(4),1),(X(-15),Y(-34)),(X(0),Y(-46)),(X(15),Y(-34)),(X(15),Y(4),1)))
        roof=P((X(0),Y(-136),1),(X(34),Y(-104)),(X(84),Y(-46),1),(X(40),Y(-40)),(X(0),Y(-38)),(X(-40),Y(-40)),(X(-84),Y(-46),1),(X(-34),Y(-104))); E.add(M,'Round houses','#e3a457',roof); E.add(M,'Round houses','#c07e45',roof.intersection(poly((X(0),Y(-140)),(X(90),Y(-40)),(X(90),Y(0)),(X(18),Y(-30)))))
        E.add(M,'Round houses','#a5653c',*[stroke([(X(k*4),Y(-120)),(X(k*17),Y(-82)),(X(k*31),Y(-46))],1.4*s,3*s) for k in(-2,-1.1,-.2,.7,1.5,2.2)],clip=roof); E.add(M,'Round houses','#5a2430',stroke([(X(0),Y(-146)),(X(0),Y(-126))],5*s,9*s))
    acacia(196,432,262,1.02,-24); hut(1000,432,1.0); hut(1160,436,1.28); hut(392,434,.62); acacia(1290,430,196,.62,14)
    floor(E,(440,'#e0905a',540,'#c8703f'),'#f1b06c','#8a3b36','#c86a48','beads'); dashes(E,'#d17c4a',452,528,13,4,60,220); dashes(E,'#efae6e',458,532,9,9,30,110); tufts(E,'#a9563c',441,26,2); return E

def maji():
    E=Env('Maji Falls','MAJI FALLS: the smoke that thunders','Three elements: the falls, the gorge cliffs, wild banana leaves.')
    sky(E,0,'#3aa6a8',170,'#7fcfc4',330,'#cdeedd',446,'#eefae8')
    E.add(S,'Mist clouds',tint(E,'#ffffff',.45),cloud(800,92,420,58,3),cloud(330,66,240,36,4)); E.add(S,'Mist clouds',tint(E,'#ffffff',.7),cloud(560,140,520,46,7),cloud(1010,138,260,34,8))
    # the long curtain
    lip=150; cl=ridge(sx0,sx1,[(sx0,lip-6),(180,lip+4),(420,lip-4),(700,lip+6),(980,lip-2),(sx1,lip+4)],456); E.add(S,'The falls','#2f8286',cl); E.add(S,'The falls','#4f9f7c',shade(cl,0,16)); R=random.Random(5)
    fall=[]; x=sx0
    while x<sx1:
        w=R.uniform(60,150); fall.append(P((x,lip+4,1),(x+w,lip+4,1),(x+w+4,300),(x+w-2,456,1),(x+2,456,1),(x-3,300))); x+=w+R.uniform(12,34)
    F=U(fall); E.add(S,'The falls',(150,'#d9f4ee',330,'#a9dedb',446,'#f3fcf4'),F)
    E.add(S,'The falls','#7cc4c6',*[stroke([(x,lip+R.uniform(8,60)),(x+R.uniform(-3,3),R.uniform(250,300)),(x,R.uniform(320,400))],2,1.5,6) for x in [R.uniform(sx0,sx1) for _ in range(44)]],clip=F)
    E.add(S,'The falls','#ffffff',*[stroke([(x,lip+R.uniform(4,40)),(x,R.uniform(220,380))],2,2,7) for x in [R.uniform(sx0,sx1) for _ in range(26)]],clip=F)
    E.add(S,'Spray','#d3efe9',*[ell(x,452,R.uniform(70,100),R.uniform(52,84)) for x in range(-20,1330,105)]); E.add(S,'Spray','#f1fbf4',*[ell(x,458,R.uniform(70,100),R.uniform(34,58)) for x in range(20,1330,95)])
    def cliff(sg,o):
        X=lambda v:o+sg*v
        c=P((X(-90),-20,1),(X(214),-20,1),(X(226),60),(X(188),130),(X(206),220),(X(170),300),(X(196),380),(X(252),456,1),(X(-90),456,1)); E.add(M,'Gorge cliffs','#1f5a63',c); E.add(M,'Gorge cliffs','#2f7576',shade(c,-sg*22,0))
        E.add(M,'Gorge cliffs','#174a55',*[P((X(a),y),(X(a+w*.5),y-7),(X(a+w),y+2),(X(a+w*.5),y+9)) for a,y,w in((-20,70,150),(40,150,120),(-40,236,170),(60,318,90),(-10,392,150))],clip=c)
        E.add(M,'Gorge cliffs','#4f9f6a',*[blob(X(a),y,w,13,int(a+y),flat=.6) for a,y,w in((170,62,58),(150,226,60),(158,384,56))])
    cliff(1,0); cliff(-1,W)
    def leaf(x,b,a,l,w,c,c2):
        d=(math.sin(a),-math.cos(a)); n=(-d[1],d[0]); bend=l*.16*(1 if a>0 else -1); Q=lambda t,o:(x+d[0]*l*t+n[0]*(o+bend*t*t*1.4),b+d[1]*l*t+n[1]*(o+bend*t*t*1.4))
        g=P(Q(0,0)+(1,),Q(.22,-w*.42),Q(.5,-w*.5),Q(.8,-w*.36),Q(1,0)+(1,),Q(.8,w*.36),Q(.5,w*.5),Q(.22,w*.42)); mid=stroke([Q(t,0) for t in(-.05,.35,.7,.98)],7,2)
        cuts=U([stroke([Q(t,s*w*.62),Q(t-.07,s*w*.2)],4,1) for t in(.38,.55,.72) for s in(-1,1)]); g=g.difference(cuts); E.add(M,'Wild banana leaves',c,g); half=Polygon([Q(t,0) for t in(0,.25,.5,.75,1)]+[Q(t,w) for t in(1,.75,.5,.25,0)]).buffer(0)
        E.add(M,'Wild banana leaves',c2,half,clip=g); E.add(M,'Wild banana leaves','#a5d78a',mid)
    for x,sg in((70,1),(1214,-1)):
        for a,l,w in((-.95,170,52),(1.0,186,54),(-.5,226,60),(.52,240,60),(.02,262,62)): leaf(x,448,a*sg,l,w,'#2f8f62','#23765a')
    E.add(M,'Wild banana leaves','#174a55',blob(60,452,120,18,2,flat=.7),blob(1224,452,120,18,4,flat=.7))
    floor(E,(440,'#7fc9c0',540,'#4fa3a4'),'#c9efe2','#1f5a63','#3a8a8a','basket'); dashes(E,'#a9e0d4',450,530,20,3,60,240,3); dashes(E,'#64b5b1',455,532,12,8,50,200,3)
    return E

def palm(E,lay,x,b,h,lean,s,tr='#7a4a4a',c='#2f7d6a',hi='#54a57c',nm='Coconut palms'):
    pts=[(x,b),(x+lean*.2,b-h*.4),(x+lean,b-h)]; t=stroke(pts,20*s,10*s); E.add(lay,nm,tr,t); cv=curve(pts); E.add(lay,nm,mix(tr,'#2a1a2a',.35),*[LineString([(p[0]-9*s,p[1]+2),(p[0]+9*s,p[1]-2)]).buffer(1.2*s) for p in cv[2::2]],clip=t)
    cx,cy=x+lean,b-h
    for i,(a,l) in enumerate(((-2.75,120),(-.4,120),(-2.2,138),(-.95,138),(-1.3,92),(2.75,96),(.36,96))):
        dx,dy=math.cos(a)*l*s,math.sin(a)*l*s; e=(cx+dx,cy+dy+46*s); m=(cx+dx*.55,cy+dy*.85-6*s); q=curve([(cx,cy),m,e],5); up=[];dn=[]
        for j,p in enumerate(q):
            t=j/(len(q)-1); w=math.sin((t*.86+.12)*math.pi)*18*s+1; z=(1 if j%2 else .55); up.append((p[0],p[1]-w*.35)); dn.append((p[0]+(3 if dx>0 else -3)*s,p[1]+w*z*1.5))
        g=Polygon(up+dn[::-1]).buffer(0); E.add(lay,nm,c if i%2 else mix(c,'#123a40',.25),g); E.add(lay,nm,hi,Polygon(up+[(p[0],p[1]+2.4*s) for p in up][::-1]).buffer(0))
    E.add(lay,nm,'#5a3a3c',ell(cx-8*s,cy+8*s,8*s,9*s),ell(cx+8*s,cy+10*s,8*s,9*s))
def pwani():
    E=Env('Pwani Coast','PWANI COAST: Swahili old town at sunset','Three elements: a dhow, coral-stone houses with carved doors, coconut palms.')
    sky(E,0,'#5a4a92',130,'#b0609a',250,'#f08a84',346,'#ffc89a'); disc(E,560,300,74,'#fff0c4','#ffd9a4',3)
    E.add(S,'Clouds',tint(E,'#ffb09a',.6),cloud(200,120,330,40,2),cloud(960,96,380,46,5),cloud(1090,196,230,26,6))
    E.add(S,'Ocean',(346,'#e58c94',456,'#5b86a8'),box(sx0-4,346,sx1+4,460)); R=random.Random(3); E.add(S,'Ocean','#ffd9a8',*[ell(560+R.uniform(-1,1)*(26+i*5),353+i*7,R.uniform(26,60),2.2) for i in range(12)]); E.add(S,'Ocean','#8fa8bf',*[ell(R.uniform(sx0,sx1),R.uniform(372,440),R.uniform(20,60),1.8) for i in range(26)])
    # dhow
    def dhow(x,y,s):
        X=lambda v:x+v*s; Y=lambda v:y+v*s
        E.add(S,'Dhow','#5b3a5c',stroke([(X(-6),Y(0)),(X(4),Y(-128))],5*s,3.5*s),stroke([(X(-74),Y(-34)),(X(66),Y(-176))],4*s,2.5*s))
        sl=P((X(-70),Y(-32),1),(X(0),Y(-104)),(X(64),Y(-170),1),(X(84),Y(-92)),(X(72),Y(-22),1),(X(4),Y(-16))); E.add(S,'Dhow','#fff3dc',sl); E.add(S,'Dhow','#efc9b0',shade(sl,-16*s,3*s)); E.add(S,'Dhow','#e9b9a4',*[stroke([(X(-52+k*26),Y(-26)),(X(-12+k*24),Y(-88-k*18))],1.2*s) for k in range(1,5)],clip=sl)
        hl=P((X(-104),Y(-20),1),(X(-60),Y(-6)),(X(40),Y(-5)),(X(112),Y(-26),1),(X(84),Y(18)),(X(-70),Y(18))).intersection(box(0,0,W,Y(12))); E.add(S,'Dhow','#6b3a4c',hl); E.add(S,'Dhow','#ffd9a8',stroke([(X(-98),Y(-14)),(X(-40),Y(0)),(X(50),Y(0)),(X(106),Y(-20))],3*s),clip=hl); E.add(S,'Dhow','#7a7f9f',ell(X(4),Y(13),118*s,3*s))
    dhow(790,384,.98)
    def house(x0,x1,top,c,sh,door=None,wins=(),b=452,cren=True):
        g=[box(x0,top,x1,b)]
        if cren: n=max(2,round((x1-x0)/26)); w=(x1-x0)/n; g+=[P((x0+i*w+3,top+2,1),(x0+i*w+3,top-9),(x0+(i+.5)*w,top-18),(x0+(i+1)*w-3,top-9),(x0+(i+1)*w-3,top+2,1)) for i in range(n)]
        g=U(g); E.add(M,'Coral-stone houses',c,g); E.add(M,'Coral-stone houses',sh,box(x1-26,top,x1,b),box(x0,top+10,x1,top+15))
        for wx,wy in wins:
            E.add(M,'Coral-stone houses',sh,box(wx-19,wy+36,wx+19,wy+41)); a=arch(wx,wy+36,15,50); E.add(M,'Coral-stone houses','#5b3a5c',a); E.add(M,'Coral-stone houses','#c98a7c',*[box(wx-15,wy+k,wx+15,wy+k+2) for k in(8,20)],box(wx-1,wy-12,wx+1,wy+36),clip=a)
        if door:
            d=door; E.add(M,'Coral-stone houses','#fff0d8',arch(d,b,41,140)); f=arch(d,b,31,122); E.add(M,'Coral-stone houses','#7a3f42',f); E.add(M,'Coral-stone houses','#5a2c3a',box(d-1.6,b-80,d+1.6,b),box(d-31,b-84,d+31,b-79),clip=f); E.add(M,'Coral-stone houses','#e8b070',*[ell(d+sx*15,b-68+k*17,3.2,3.2) for sx in(-1,1) for k in range(4)],*[A.rotate(ell(d,b-104,2.4,6),k*60,origin=(d,b-97)) for k in range(6)])
    house(mx0,46,214,'#e8b49c','#cf9088',wins=((4,250),(4,336))); house(46,214,262,'#fbe2c4','#e6b9a2',door=122,wins=((80,284),(164,284)))
    house(1118,1262,232,'#fbe2c4','#e6b9a2',door=1186,wins=((1150,262),(1222,262))); house(1262,mx1,190,'#e8b49c','#cf9088',wins=((1300,230),(1300,320))); house(214,282,346,'#e8b49c','#cf9088',cren=False); house(1052,1118,336,'#e8b49c','#cf9088',cren=False)
    palm(E,M,268,454,268,34,1.02); palm(E,M,1064,454,222,-30,.86)
    x0,x1=gx0,gx1; floor(E,(440,'#f7cfa0',540,'#e2a077'),'#ffe2b8','#7a4468','#b8708a','door'); dashes(E,'#fbdcb4',452,530,12,6,80,260); dashes(E,'#e3a880',456,534,14,2,40,160); return E

def mlima():
    E=Env('Mlima Pass','MLIMA PASS: moonlight on the high moor','Three elements: the snow peaks, giant groundsels, giant lobelias.')
    sky(E,0,'#1f2f6b',190,'#3f5fa0',340,'#8aa6cf',446,'#cfdcec'); disc(E,960,118,46,'#fdf6da','#a9bfe8',2); R=random.Random(12); E.add(S,'Stars','#f4f0dc',*[ell(R.uniform(sx0,sx1),R.uniform(4,230),r,r) for r in [R.uniform(1,2.3) for _ in range(66)]],clip=box(0,-8,W,240).difference(ell(960,118,100,100)))
    b=456; mt=poly((120,b),(250,330),(330,268),(388,214),(430,150),(462,126),(486,92),(520,128),(556,112),(596,176),(640,216),(700,286),(800,350),(930,b)); E.add(S,'Snow peaks','#6f86bd',mt)
    li=poly((120,b),(250,330),(330,268),(388,214),(430,150),(462,126),(486,92),(498,150),(470,214),(500,290),(440,360),(470,b)); E.add(S,'Snow peaks','#8fa5d2',li)
    sn=poly((330,268),(388,214),(430,150),(462,126),(486,92),(520,128),(556,112),(596,176),(640,216),(664,244),(628,246),(604,218),(588,262),(560,206),(540,250),(512,190),(490,270),(462,214),(436,262),(410,232),(372,274),(356,262)); E.add(S,'Snow peaks','#f7f5ea',sn); E.add(S,'Snow peaks','#c9d6ec',sn.difference(li))
    E.add(S,'Snow peaks','#7f97c8',ridge(sx0,sx1,[(sx0,366),(90,340),(210,372),(420,410),(700,406),(900,372),(1080,322),(1180,344),(sx1,316)],b)); E.add(S,'Snow peaks','#93aad0',ridge(sx0,sx1,[(sx0,408),(240,418),(560,424),(860,418),(1130,390),(sx1,398)],b))
    E.add(M,'Moor','#4b6a94',ridge(mx0,mx1,[(mx0,408),(100,412),(300,430),(640,436),(960,430),(1160,412),(mx1,404)],b))
    def ros(x,y,s,c,hi,n=13):
        T=[];T2=[]
        for i in range(n):
            a=math.pi*(1.08-(i/(n-1))*1.16) ; l=44*s*(1.05 if i%2 else .85); d=(math.cos(a),-math.sin(a)); q=(-d[1],d[0]); g=P((x,y,1),(x+d[0]*l*.55+q[0]*8*s,y+d[1]*l*.55+q[1]*8*s),(x+d[0]*l,y+d[1]*l,1),(x+d[0]*l*.55-q[0]*8*s,y+d[1]*l*.55-q[1]*8*s)); (T2 if i%2 else T).append(g)
        E.add(M,'Giant groundsels',c,*T); E.add(M,'Giant groundsels',hi,*T2)
    def groundsel(x,b,s,arms):
        for ax,ay in arms:
            tr=stroke([(x,b+4),(x+ax*.25*s,b-ay*.45*s),(x+ax*s,b-ay*s)],24*s,17*s); E.add(M,'Giant groundsels','#3d3557',tr); E.add(M,'Giant groundsels','#594b72',shade(tr,-6*s,0))
            skirt=P((x+ax*s-17*s,b-ay*s,1),(x+ax*s+17*s,b-ay*s,1),(x+ax*s+13*s,b-ay*s+44*s),(x+ax*s,b-ay*s+54*s),(x+ax*s-13*s,b-ay*s+44*s)); E.add(M,'Giant groundsels','#6d5a72',skirt)
        for ax,ay in arms: ros(x+ax*s,b-ay*s+4*s,s,'#3f7d7a','#6fae94')
    groundsel(170,446,1.18,((-78,158),(66,196),(-6,250))); groundsel(1130,444,1.05,((-60,176),(70,140),(8,236))); groundsel(1318,450,1.2,((-30,190),(60,240)))
    def lobelia(x,b,s):
        g=P((x-15*s,b,1),(x-19*s,b-60*s),(x-12*s,b-124*s),(x,b-146*s),(x+12*s,b-124*s),(x+19*s,b-60*s),(x+15*s,b,1)); E.add(M,'Giant lobelias','#5a7fae',g); E.add(M,'Giant lobelias','#a9c4dc',*[ell(x+dx*s*(1-k*.05),b-(22+k*15)*s,4.2*s,3.2*s) for k in range(8) for dx in((-11,0,11) if k%2 else (-6,6))],clip=g)
        for a in(-1.25,-.8,-.4,.4,.8,1.25): l=40*s; E.add(M,'Giant lobelias','#4f938a' if abs(a)!=.8 else '#74b39a',P((x-5*s,b+3,1),(x+math.sin(a)*l*.6-4*s,b-math.cos(a)*l*.7),(x+math.sin(a)*l*1.15,b-math.cos(a)*l*.9,1),(x+math.sin(a)*l*.6+6*s,b-math.cos(a)*l*.45),(x+5*s,b+3,1)))
    lobelia(330,448,.8); lobelia(24,452,1.0); lobelia(980,448,.72); lobelia(1236,452,.95)
    floor(E,(440,'#a9bcd6',540,'#7f97bd'),'#dfe7f0','#2f3a6b','#5a6ea6','kiondo'); dashes(E,'#dbe4ef',450,530,15,7,80,260,4.4); dashes(E,'#91a7c9',456,532,12,3,50,180); return E

def jangwani():
    E=Env('Jangwani','JANGWANI: the pyramids of Kush','Three elements: steep Nubian pyramids, dunes, a camel caravan.')
    sky(E,0,'#48a3b5',170,'#8cc7bb',310,'#f3dfab',446,'#fbd08c'); disc(E,360,150,58,'#fff6d6','#fbe9b4',2)
    E.add(S,'Dunes','#efb877',ridge(sx0,sx1,[(sx0,372),(180,346),(360,376),(560,392),(760,352),(930,330),(1100,366),(sx1,350)],456)); d=ridge(sx0,sx1,[(sx0,400),(230,412),(470,386),(640,372),(850,408),(1080,398),(sx1,410)],456); E.add(S,'Dunes','#e5a264',d); E.add(S,'Dunes','#f2bd7c',P((470,386,1),(640,372,1),(560,410),(420,440),(330,456,1),(260,456,1),(400,410)),clip=d)
    def camel(x,y,s):
        X=lambda v:x+v*s; Y=lambda v:y+v*s
        E.add(S,'Camel caravan','#8a4a44',P((X(-30),Y(-26)),(X(-18),Y(-36)),(X(-2),Y(-50)),(X(12),Y(-35)),(X(26),Y(-32)),(X(36),Y(-46)),(X(40),Y(-60)),(X(46),Y(-64)),(X(58),Y(-58)),(X(57),Y(-53)),(X(47),Y(-52)),(X(44),Y(-36)),(X(30),Y(-19)),(X(-10),Y(-18)),(X(-28),Y(-17))),*[stroke([(X(a),Y(-24)),(X(a+k),Y(-10)),(X(a+k*.4),Y(1))],6*s,3*s) for a,k in((-25,-3),(-17,3),(20,-2),(28,4))]); E.add(S,'Camel caravan','#c8483f',P((X(-13),Y(-38),1),(X(-2),Y(-52)),(X(10),Y(-38),1),(X(8),Y(-24),1),(X(-12),Y(-24),1))); E.add(S,'Camel caravan','#ffe0a0',box(X(-12),Y(-30),X(8.4),Y(-27)))
    for i,x in enumerate((560,632,704)): camel(x,(384,379,384)[i],.72)
    def pyr(x,b,w,h,c,sh,cap=True):
        k=.13; a=(x,b-h); L=(x-w/2,b); R_=(x+w/2,b); sp=x+w*.2; tw=w*.07 if cap else w*.12
        f=poly(L,(x-tw,b-h),(x+tw,b-h),R_); E.add(M,'Nubian pyramids',c,f); s_=poly((x+tw*.4,b-h),(x+tw,b-h),R_,(sp,b)); E.add(M,'Nubian pyramids',sh,s_)
        n=int(h/17); E.add(M,'Nubian pyramids',mix(c,sh,.55),*[box(x-w,b-h+i*17,sp,b-h+i*17+1.8) for i in range(1,n)],clip=f.difference(s_)); E.add(M,'Nubian pyramids',mix(sh,'#6a3440',.25),*[box(x,b-h+i*17,x+w,b-h+i*17+1.8) for i in range(1,n)],clip=s_)
        # chapel with pylon gate
        q=w*.17; cx=x-w*.12; g=P((cx-q,b+3,1),(cx-q*.82,b-q*1.25,1),(cx+q*.82,b-q*1.25,1),(cx+q,b+3,1)); E.add(M,'Nubian pyramids',mix(c,'#fff0c0',.35),g); E.add(M,'Nubian pyramids',sh,box(cx-q,b-q*1.0,cx+q,b-q*.92),clip=g); E.add(M,'Nubian pyramids','#7a3f42',P((cx-q*.3,b+3,1),(cx-q*.26,b-q*.72,1),(cx+q*.26,b-q*.72,1),(cx+q*.3,b+3,1)))
    pyr(330,438,126,168,'#d98f58','#b0643f'); pyr(1010,436,130,178,'#d98f58','#b0643f',False); pyr(180,444,190,268,'#e29b5e','#b8663f'); pyr(1160,444,206,296,'#e29b5e','#b8663f'); pyr(14,448,150,196,'#d98f58','#b0643f',False); pyr(1310,448,150,200,'#d98f58','#b0643f')
    dn=ridge(mx0,mx1,[(mx0,428),(80,436),(260,428),(420,440),(660,446),(900,440),(1080,430),(1240,438),(mx1,426)],456); E.add(M,'Near dune','#d98a50',dn); E.add(M,'Near dune','#f0b070',shade(dn,0,5))
    floor(E,(440,'#f0b673',540,'#dc9150'),'#fbd394','#9a4a3a','#d8804f','nubia'); R=random.Random(4)
    E.add(G,'Floor marks','#dd9a5b',*[stroke([(x,y),(x+w*.3,y-5),(x+w*.65,y+4),(x+w,y-1)],1,1,4.4) for x,y,w in[(R.uniform(gx0-60,gx1-60),454+i*5.2,R.uniform(120,320)) for i in range(15)]]); dashes(E,'#f9cd90',456,530,8,8,60,200); return E

def msitu():
    E=Env('Msitu','MSITU: under the great kapok trees','Three elements: buttressed kapok trunks, the canopy with hanging vines, giant ferns.')
    sky(E,0,'#5fa86a',160,'#9ccf7e',320,'#dcefa4',446,'#f3f6c4'); disc(E,650,196,92,'#fbfbd8','#eef6b4',3)
    def far(x,w,c): return P((x-w*.5,-20,1),(x+w*.5,-20,1),(x+w*.42,240),(x+w*.6,380),(x+w*1.5,456,1),(x-w*1.5,456,1),(x-w*.6,380),(x-w*.42,240))
    E.add(S,'Far trunks','#a5cf86',*[far(x,w,0) for x,w in((90,40),(350,30),(470,20),(850,24),(960,34),(1210,44))]); E.add(S,'Far trunks','#86ba78',*[far(x,w,0) for x,w in((220,46),(1080,50))])
    E.add(S,'Undergrowth','#8fc27c',U([blob(x,440,90,34+(x*7)%26,x,flat=.3) for x in range(-20,1330,105)])); E.add(S,'Undergrowth','#73ac72',U([blob(x,456,84,24+(x*5)%16,x+1,flat=.3) for x in range(20,1330,120)]))
    def kapok(x,w,b=456):
        X=lambda v:x+v*w
        t=P((X(-.5),-20,1),(X(.5),-20,1),(X(.44),150),(X(.5),270),(X(.78),370),(X(1.5),b,1),(X(.8),b,1),(X(.45),410),(X(.3),b,1),(X(-.3),b,1),(X(-.45),410),(X(-.8),b,1),(X(-1.5),b,1),(X(-.78),370),(X(-.5),270),(X(-.44),150)); E.add(M,'Kapok trees','#4a6a5a',t); E.add(M,'Kapok trees','#355248',shade(t,-w*.26)); E.add(M,'Kapok trees','#6f9470',shade(t,w*.09))
        E.add(M,'Kapok trees','#2c463f',*[stroke([(X(a),200+k),(X(a*1.2),300+k),(X(a*2.1),420)],1.5,3,4) for a,k in((-.26,30),(.0,0),(.2,50))],clip=t); E.add(M,'Kapok trees','#d99a5a',*[P((X(a),y),(X(a+.2),y-9),(X(a+.38),y),(X(a+.2),y+3)) for a,y in((-.5,300),(-.46,322),(.2,250))])
    kapok(150,112); kapok(1140,128)
    R=random.Random(9); can=[blob(x,-6,120,50+abs(x-640)*.075+R.uniform(-8,8),x,flat=0) for x in range(-60,1360,118)]; 
    vs=[(300,190),(352,120),(420,88),(906,110),(972,176),(1010,130),(30,210),(1290,220)]
    for x,l in vs:
        E.add(M,'Canopy and vines','#3b7a50',stroke([(x,20),(x+10,l*.6),(x-4,l+30)],5,2.5)); E.add(M,'Canopy and vines','#5fa55c',*[A.rotate(ell(x+(9 if k%2 else -8)+5,46+k*22,9,4.4),(28 if k%2 else -28)) for k in range(int(l/22))])
    E.add(M,'Canopy and vines','#2f6a4a',*can); E.add(M,'Canopy and vines','#468a54',*[blob(x+10,-20,100,46+abs(x-640)*.06,x+3) for x in range(-60,1360,118)]); 
    E.add(M,'Canopy and vines','#6db063',*[A.rotate(ell(x,R.uniform(2,24+abs(x-640)*.05),12,5),R.uniform(-40,40)) for x in range(-60,1360,30)])
    def fern(x,b,s,c,hi):
        for i,a in enumerate((-1.15,1.15,-.75,.75,-.35,.35,0)):
            l=128*s*(1-.08*abs(a)); q=curve([(x,b),(x+math.sin(a)*l*.55,b-math.cos(a)*l*.8),(x+math.sin(a)*l*1.12,b-math.cos(a)*l*.86)],9*s); T=[stroke(q[::3].tolist()+[q[-1].tolist()],4*s,1.5*s)]
            for j in range(1,len(q)-1):
                p=q[j]; d=q[j+1]-q[j-1]; an=math.degrees(math.atan2(d[1],d[0])); w=(1-j/len(q))*22*s+5*s
                for sg in(-1,1): T.append(A.rotate(ell(p[0]+w*.8,p[1],w*.85,4.1*s),an+sg*62,origin=(p[0],p[1])))
            E.add(M,'Giant ferns',hi if i%2 else c,*T)
    fern(262,456,.86,'#3b7a50','#5a9e5c'); fern(14,458,1.12,'#2f6a4a','#4c9058'); fern(1018,456,.84,'#3b7a50','#5a9e5c'); fern(1282,458,1.1,'#2f6a4a','#4c9058')
    floor(E,(440,'#b5cf82',540,'#86a862'),'#dbe8a4','#2f5145','#5c8a60','kuba'); dashes(E,'#d3e39c',452,530,11,5,90,280,4.5); dashes(E,'#9cbb72',456,534,13,1,40,160); R=random.Random(2); E.add(G,'Fallen leaves','#d99a5a',*[A.rotate(ell(R.uniform(gx0,gx1),R.uniform(456,528),8,3),R.uniform(-30,30)) for _ in range(20)]); tufts(E,'#6f9a5c',441,22,3,8,18); return E

def kilele():
    E=Env('Kilele','KILELE: the stone city in the storm','Three elements: the great drystone wall, the conical tower, balancing rocks.')
    sky(E,0,'#4a4668',150,'#7d6a8c',300,'#c596a0',446,'#f0c4b0')
    disc(E,640,300,66,'#ffe9cf','#ffd9bd',3)
    E.add(S,'Storm clouds',tint(E,'#ffd2c0',.28),cloud(330,222,380,44,4),cloud(960,196,420,50,6))
    def bank(y,q,col,sd): R=random.Random(sd); g=U([box(sx0-60,-60,sx1+60,y)]+[ell(x,y+R.uniform(-10,8),R.uniform(74,112),q*R.uniform(.7,1.15)) for x in range(-60,1360,112)]); E.add(S,'Storm clouds',col,g.buffer(-6).buffer(12).buffer(-6))
    bank(108,40,'#7b6e92',3); bank(72,38,'#6a5f84',8); bank(30,36,'#584f74',5)
    b=456; E.add(S,'Far hills','#b58398',ridge(sx0,sx1,[(sx0,360),(120,330),(290,366),(520,396),(760,388),(980,350),(1120,322),(sx1,350)],b)); E.add(S,'Far hills','#a0728c',ridge(sx0,sx1,[(sx0,404),(300,412),(600,420),(900,408),(1150,392),(sx1,400)],b))
    def rock(x,y,rx,ry,sd,c='#8a6a80',hi='#b58c94'):
        g=blob(x,y,rx,ry,sd,8,.1); E.add(M,'Balancing rocks','#6a5070',g); E.add(M,'Balancing rocks',c,A.translate(A.scale(g,.93,.9),-rx*.05,-ry*.08),clip=g); E.add(M,'Balancing rocks',hi,A.translate(A.scale(g,.72,.42),-rx*.14,-ry*.48),clip=A.translate(A.scale(g,.93,.9),-rx*.05,-ry*.08))
    for a in((1010,420,64,44,3),(1096,424,56,40,4),(1048,346,46,42,5),(1060,268,72,42,6),(1040,206,34,26,7)): rock(*a)
    def bricks(g,x0,x1,y0,y1,col,sd,h=11,w=26):
        R=random.Random(sd); T=[]; y=y0; k=0
        while y<y1:
            T.append(box(x0,y,x1,y+1.5)); x=x0+(k%2)*w/2
            while x<x1: T.append(box(x,y,x+1.5,y+h)); x+=w*R.uniform(.8,1.2)
            y+=h; k+=1
        E.add(M,'Drystone wall',col,*T,clip=g)
    # conical tower
    tw=P((196,456,1),(208,300),(226,170,1),(290,170,1),(308,300),(320,456,1)); E.add(M,'Conical tower','#c69a8c',tw); bricks(tw,190,330,170,456,'#a87c7e',4); E.add(M,'Conical tower','#a67c84',shade(tw,-34)); E.add(M,'Conical tower','#dcb49c',P((220,172,1),(222,160,1),(294,160,1),(296,172,1)))
    wl=ridge(mx0,430,[(mx0,226),(40,232),(150,262),(270,318),(370,366),(424,392)],456); wl=U([wl,box(424,392,432,456)]); E.add(M,'Drystone wall','#b88a84',wl); bricks(wl,mx0,440,220,456,'#99707a',8)
    top=lambda o:[(mx0,226+o),(40,232+o),(150,262+o),(270,318+o),(370,366+o),(426,392+o)]
    def along(o): return curve(top(o),13)
    E.add(M,'Drystone wall','#e3bda4',stroke(top(2),9))
    q=along(24); z=[]; 
    for i in range(0,len(q)-1): z.append(LineString([(q[i][0],q[i][1]+(7 if i%2 else -7)),(q[i+1][0],q[i+1][1]+(-7 if i%2 else 7))]).buffer(2.6,cap_style=2))
    E.add(M,'Drystone wall','#7a5870',stroke(top(24),24),clip=wl); E.add(M,'Drystone wall','#f0d0b0',*z,clip=wl)
    w2=ridge(1150,mx1,[(1150,330),(1210,316),(1290,296),(mx1,284)],456); E.add(M,'Drystone wall','#b88a84',w2); bricks(w2,1150,mx1,280,456,'#99707a',9); E.add(M,'Drystone wall','#e3bda4',stroke([(1150,332),(1210,318),(1290,298),(mx1,286)],9)); q=curve([(1150,354),(1210,340),(1290,320),(mx1,308)],13); E.add(M,'Drystone wall','#7a5870',stroke([(1150,354),(1210,340),(1290,320),(mx1,308)],24),clip=w2); E.add(M,'Drystone wall','#f0d0b0',*[LineString([(q[i][0],q[i][1]+(7 if i%2 else -7)),(q[i+1][0],q[i+1][1]+(-7 if i%2 else 7))]).buffer(2.6,cap_style=2) for i in range(len(q)-1)],clip=w2)
    # carved stone birds on the wall
    for x,y,s,f in((96,240,.95,1),(1236,310,.95,-1)):
        X=lambda v:x+v*s*f; Y=lambda v:y+v*s
        E.add(M,'Stone birds','#5a4866',P((X(-7),Y(6),1),(X(-6),Y(-60),1),(X(6),Y(-60),1),(X(7),Y(6),1)),P((X(-11),Y(-56),1),(X(-15),Y(-84)),(X(-6),Y(-106)),(X(2),Y(-120)),(X(12),Y(-122)),(X(24),Y(-112),1),(X(13),Y(-108)),(X(12),Y(-92)),(X(9),Y(-56),1))); E.add(M,'Stone birds','#8a7088',P((X(-9),Y(-62)),(X(-11),Y(-84)),(X(-3),Y(-98)),(X(3),Y(-82)),(X(1),Y(-62))))
    floor(E,(440,'#d3a79c',540,'#ac7f86'),'#edcbb4','#4f3f60','#8a6a88','chevron'); dashes(E,'#e3bfae',452,530,13,21,70,240,4); dashes(E,'#bd9092',456,534,15,2,40,170); return E
ALL=dict(kushaba=kushaba,**{'maji-falls':maji,'pwani-coast':pwani,'mlima-pass':mlima},jangwani=jangwani,msitu=msitu,kilele=kilele)
if __name__=='__main__':
    out=sys.argv[1]
    for k in(sys.argv[2:] or ALL): ALL[k]().finish(f'{out}/{k}.blend')
