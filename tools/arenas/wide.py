"""Wide levels: three screens across. Run: python3 wide.py out_dir"""
import os,sys; os.environ['ARENA_PAN']='1280'
import kit; kit.LAYERS['1 Sky']['speed']=.1; kit.LAYERS['2 Landmark']['speed']=.45
import envs; from envs import *
def maji():
    E=Env('Maji Falls wide','MAJI FALLS: the smoke that thunders, three screens wide','Three elements: the falls, the gorge cliffs, wild banana leaves. The level is 3840 units wide, the view stays 1280 x 600.')
    sky(E,0,'#3aa6a8',170,'#7fcfc4',330,'#cdeedd',446,'#eefae8')
    E.add(S,'Mist clouds',tint(E,'#ffffff',.45),cloud(860,84,420,56,3),cloud(300,60,260,38,4),cloud(1300,70,260,40,9),cloud(-20,96,260,36,12)); E.add(S,'Mist clouds',tint(E,'#ffffff',.7),cloud(560,138,500,44,7),cloud(1080,136,300,36,8))
    R=random.Random(5); lp=[(sx0,150),(120,156),(330,144),(560,160),(800,146),(1040,158),(1250,146),(sx1,152)]; Y=lambda x:float(__import__('numpy').interp(x,[p[0] for p in lp],[p[1] for p in lp]))
    cl=ridge(sx0,sx1,lp,456); E.add(S,'The falls','#2f8286',cl); E.add(S,'The falls','#4f9f7c',shade(cl,0,16)); fall=[]; x=sx0-10
    while x<sx1:
        w=R.uniform(60,170); a,b=Y(x)+4,Y(x+w)+4; fall.append(P((x,a,1),(x+w,b,1),(x+w+4,300),(x+w-2,456,1),(x+2,456,1),(x-3,300))); x+=w+R.uniform(12,38)
    F=U(fall); E.add(S,'The falls',(150,'#d9f4ee',330,'#a9dedb',446,'#f3fcf4'),F)
    for c,n,w in(('#7cc4c6',56,6),('#ffffff',36,7)): E.add(S,'The falls',c,*[stroke([(x,Y(x)+R.uniform(8,60)),(x+R.uniform(-3,3),R.uniform(250,300)),(x,R.uniform(320,400))],2,1.5,w) for x in [R.uniform(sx0,sx1) for _ in range(n)]],clip=F)
    E.add(S,'Spray','#d3efe9',*[ell(x,452,R.uniform(70,100),R.uniform(52,84)) for x in range(int(sx0),int(sx1)+100,105)]); E.add(S,'Spray','#f1fbf4',*[ell(x,458,R.uniform(70,100),R.uniform(34,58)) for x in range(int(sx0)+40,int(sx1)+100,95)])
    N='Gorge cliffs'
    def paint(c,sg,marks,moss):
        E.add(M,N,'#1f5a63',c); E.add(M,N,'#2f7576',shade(c,-sg*24,0)); E.add(M,N,'#174a55',*[P((a,y),(a+w*.5,y-7),(a+w,y+2),(a+w*.5,y+9)) for a,y,w in marks],clip=c); E.add(M,N,'#4f9f6a',*[blob(a,y,w,13,int(abs(a)+y),flat=.6) for a,y,w in moss])
    def wall(sg,o):
        X=lambda v:o+sg*v
        paint(P((X(-90),-20,1),(X(300),-20,1),(X(316),70),(X(262),140),(X(284),226),(X(232),306),(X(262),384),(X(330),456,1),(X(-90),456,1)),sg,[(X(a)-(w if sg<0 else 0),y,w) for a,y,w in((20,70,170),(110,150,130),(10,236,180),(120,318,90),(30,392,170))],[(X(a),y,w) for a,y,w in((258,66,60),(232,230,62),(222,388,58))])
    def spire(x,top,w,sd):
        R=random.Random(sd); j=lambda:R.uniform(-.09,.09)*w; h=456-top
        c=P((x-w*.34+j(),top+16),(x-w*.05,top),(x+w*.3+j(),top+10),(x+w*.42+j(),top+h*.25),(x+w*.34+j(),top+h*.5),(x+w*.46+j(),top+h*.75),(x+w*.62,460,1),(x-w*.62,460,1),(x-w*.44+j(),top+h*.72),(x-w*.35+j(),top+h*.48),(x-w*.45+j(),top+h*.24))
        paint(c,1 if x>640 else -1,[(x-w*.3+R.uniform(0,.2)*w,top+h*k,w*R.uniform(.3,.45)) for k in(.24,.42,.6,.78)],[(x+w*.36*(1 if k%2 else -1),top+h*t,w*.2) for k,t in((0,.36),(1,.64))])
        cap=blob(x-w*.02,top+12,w*.42,15,sd,flat=.5); E.add(M,N,'#4f9f6a',cap); E.add(M,N,'#6db884',shade(cap,0,7))
    m0,m1=mx0+8,mx1-8
    wall(1,m0); wall(-1,m1); spire(-20,214,150,3); spire(150,120,176,7); spire(1090,160,190,5); spire(1290,268,140,11)
    def leaf(L,x,b,a,l,w,c='#2f8f62',c2='#23765a'):
        d=(math.sin(a),-math.cos(a)); n=(-d[1],d[0]); bend=l*.16*(1 if a>0 else -1); Q=lambda t,o:(x+d[0]*l*t+n[0]*(o+bend*t*t*1.4),b+d[1]*l*t+n[1]*(o+bend*t*t*1.4)); nm='Wild banana leaves'
        g=P(Q(0,0)+(1,),Q(.22,-w*.42),Q(.5,-w*.5),Q(.8,-w*.36),Q(1,0)+(1,),Q(.8,w*.36),Q(.5,w*.5),Q(.22,w*.42)); g=g.difference(U([stroke([Q(t,s*w*.62),Q(t-.07,s*w*.2)],4,1) for t in(.38,.55,.72) for s in(-1,1)])); E.add(L,nm,c,g)
        E.add(L,nm,c2,Polygon([Q(t,0) for t in(0,.25,.5,.75,1)]+[Q(t,w) for t in(1,.75,.5,.25,0)]).buffer(0),clip=g); E.add(L,nm,'#a5d78a',stroke([Q(t,0) for t in(.0,.35,.7,.98)],7,2))
    def clump(L,x,b,k,sg=1):
        for a,l,w in((-.95,170,52),(1.0,186,54),(-.5,226,60),(.52,240,60),(.02,262,62)): leaf(L,x,b,a*sg,l*k,w*k)
        E.add(L,'Wild banana leaves','#174a55',blob(x,b+4,110*k,17*k,int(abs(x)),flat=.7))
    clump(M,m0+330,450,.92); clump(M,m1-340,450,.96,-1); clump(M,262,452,.6,-1); clump(M,980,452,.66)
    x0,x1=gx0,gx1
    # the ground layer carries things at fighter scale, so a walk across the level passes real landmarks
    def stone(x,b,w,h,sd):
        g=blob(x,b-h*.42,w,h*.62,sd,8,.1).intersection(box(x-w*2,b-h*3,x+w*2,b)); E.add(G,'Mossy stones','#1f5a63',g); E.add(G,'Mossy stones','#34797c',A.translate(A.scale(g,.86,.84),-w*.06,-h*.02),clip=g); E.add(G,'Mossy stones','#5fae76',A.translate(g,0,-h*.62).buffer(-1),clip=g)
    floor(E,(440,'#7fc9c0',540,'#4fa3a4'),'#c9efe2','#1f5a63','#3a8a8a','basket')
    dashes(E,'#a9e0d4',450,530,52,3,60,260,3); dashes(E,'#64b5b1',455,532,34,8,50,220,3)
    clump(G,x0+90,456,1.12); clump(G,x1-90,456,1.12,-1)
    for a in((x0+300,456,74,54,3),(x0+390,460,44,30,4),(-420,456,58,40,6),(-330,460,34,22,8),(500,456,40,24,9),(1560,456,62,44,12),(1650,460,38,26,13),(x1-330,458,84,60,15),(x1-430,461,42,28,16)): stone(*a)
    # stay within three elements: rock and leaves repeat at fighter scale to mark the way across
    clump(G,-560,455,.5); clump(G,1000,455,.42,-1); clump(G,2030,455,.54,-1); stone(-470,458,40,26,21); stone(1086,459,34,22,22); stone(1940,459,44,28,23)
    return E

# ---- the other six reuse the single-screen painters (trees, houses, pyramids...) at any place, size and layer
import ast,inspect
class Brush:
    """Painters nested in an envs.py function, drawn through a layer and scale of our choosing."""
    def __init__(s,E,fn):
        s.E=E; s.at('2 Landmark'); ns=dict(vars(envs)); ns['E']=s
        t=ast.parse(inspect.getsource(fn)).body[0]; exec(compile(ast.Module([f for f in t.body if isinstance(f,ast.FunctionDef)],[]),fn.__name__,'exec'),ns); s.ns=ns
    def __getattr__(s,k):
        if k=='ns' or k not in s.ns: raise AttributeError(k)
        return s.ns[k]
    def at(s,layer,k=1,x=0,b=456,flip=1,cut=None):
        """cut: trim everything below this line, so trunks meet the ground flat."""
        s.l,s.k,s.x,s.b,s.f,s.cut=layer,k,x,b,flip,cut; return s
    def add(s,_,obj,col,*g,clip=None):
        t=lambda q:q if q is None or (s.k==1 and s.f==1) else A.scale(q,s.k*s.f,s.k,origin=(s.x,s.b))
        c=t(clip)
        if s.cut: f=box(-3000,-99,5000,s.cut); c=f if c is None else c.intersection(f)
        return s.E.add(s.l,obj,col,*[t(q) for q in g if q is not None and not q.is_empty],clip=c)
WN='three screens wide'; WT='The level is 3840 units wide, the view stays 1280 x 600.'
x0,x1=gx0,gx1; m0,m1=mx0,mx1

def kushaba():
    E=Env('Kushaba wide','KUSHABA: savanna homestead at dusk, '+WN,'Three elements: acacia trees, thatched round houses, far hills. '+WT); B=Brush(E,envs.kushaba)
    sky(E,0,'#d8584a',190,'#f08a4e',330,'#f9b965',446,'#fde0a0'); disc(E,800,292,104,'#fff0bd','#ffe19a',3)
    E.add(S,'Far hills','#e79a62',ridge(sx0,sx1,[(sx0,356),(20,338),(180,350),(330,372),(500,384),(660,372),(860,392),(1010,356),(1150,330),(1290,346),(sx1,366)],456))
    E.add(S,'Far hills','#d27e50',ridge(sx0,sx1,[(sx0,404),(200,398),(420,412),(700,404),(960,414),(1160,392),(sx1,404)],456))
    E.add(M,'Rise','#a9563c',ridge(m0,m1,[(m0,418),(-380,426),(-120,418),(120,424),(330,428),(640,434),(900,430),(1130,420),(1400,427),(1640,419),(m1,424)],456))
    for a in((-452,430,236,.86,18),(188,432,262,1.02,-24),(1290,430,214,.74,14),(1706,430,250,.94,-16)): B.acacia(*a)
    for a in((-250,433,.9),(-98,436,1.18),(392,434,.62),(1000,432,.96),(1146,436,1.22),(1496,434,.84)): B.hut(*a)
    floor(E,(440,'#e0905a',540,'#c8703f'),'#f1b06c','#8a3b36','#c86a48','beads'); dashes(E,'#d17c4a',452,528,36,4,60,240); dashes(E,'#efae6e',458,532,24,9,30,130); tufts(E,'#a9563c',441,64,2)
    B.at(G,cut=457); B.acacia(x0+96,456,392,1.34,30); B.acacia(x1-96,456,392,1.34,-30)
    B.hut(x0+420,456,1.86); B.hut(x1-430,456,1.86); B.hut(-352,455,1.5); B.hut(1690,455,1.56)
    return E

def pwani():
    E=Env('Pwani Coast wide','PWANI COAST: Swahili old town at sunset, '+WN,'Three elements: dhows, coral-stone houses with carved doors, coconut palms. '+WT); B=Brush(E,envs.pwani)
    sky(E,0,'#5a4a92',130,'#b0609a',250,'#f08a84',346,'#ffc89a'); disc(E,560,300,74,'#fff0c4','#ffd9a4',3)
    E.add(S,'Clouds',tint(E,'#ffb09a',.6),cloud(140,120,330,40,2),cloud(930,96,380,46,5),cloud(1090,196,230,26,6),cloud(1350,140,240,32,8),cloud(-60,206,220,26,9))
    E.add(S,'Ocean',(346,'#e58c94',456,'#5b86a8'),box(sx0-4,346,sx1+4,460)); R=random.Random(3); E.add(S,'Ocean','#ffd9a8',*[ell(560+R.uniform(-1,1)*(26+i*5),353+i*7,R.uniform(26,60),2.2) for i in range(12)]); E.add(S,'Ocean','#8fa8bf',*[ell(R.uniform(sx0,sx1),R.uniform(372,440),R.uniform(20,60),1.8) for i in range(34)])
    B.at(S); B.dhow(800,384,.98); B.dhow(218,366,.5); B.dhow(1210,372,.66); B.at(M); H_=B.house; a,z='#fbe2c4','#e6b9a2'; c,d='#e8b49c','#cf9088'
    H_(m0,-420,196,c,d,wins=((-540,236),(-470,236),(-540,330),(-470,330))); H_(-420,-236,262,a,z,door=-328,wins=((-378,284),(-278,284))); H_(-236,-150,346,c,d,cren=False)
    H_(20,120,290,c,d,wins=((66,320),)); H_(120,282,240,a,z,door=200,wins=((152,264),(248,264)))
    H_(1010,1168,252,a,z,door=1090,wins=((1044,276),(1136,276))); H_(1168,1268,200,c,d,wins=((1216,236),(1216,326)))
    H_(1430,1510,346,c,d,cren=False); H_(1510,1690,256,a,z,door=1600,wins=((1550,280),(1650,280))); H_(1690,m1,190,c,d,wins=((1736,230),(1812,230),(1736,324),(1812,324)))
    for p in((-120,454,250,34,.94),(344,454,232,-28,.84),(952,454,262,30,.96),(1346,454,236,-26,.88)): palm(E,M,*p)
    floor(E,(440,'#f7cfa0',540,'#e2a077'),'#ffe2b8','#7a4468','#b8708a','door'); dashes(E,'#fbdcb4',452,530,34,6,80,280); dashes(E,'#e3a880',456,534,38,2,40,180)
    for o,f in((x0,1),(x1,-1)): # a full-size house closes each end of the street
        B.at(G,1.62,o,456,f); X=o; H_(X-10,X+96,190,c,d,b=456,wins=((X+44,226),(X+44,320))); H_(X+96,X+236,256,a,z,door=X+160,b=456,wins=((X+124,278),(X+198,278)))
    B.at(G,cut=458)
    for p in((x0+470,458,350,44,1.36),(x1-470,458,350,-44,1.36),(-430,458,300,-36,1.16),(1730,458,310,36,1.2)): palm(B,G,*p)
    return E

def mlima():
    E=Env('Mlima Pass wide','MLIMA PASS: moonlight on the high moor, '+WN,'Three elements: the snow peaks, giant groundsels, giant lobelias. '+WT); B=Brush(E,envs.mlima)
    sky(E,0,'#1f2f6b',190,'#3f5fa0',340,'#8aa6cf',446,'#cfdcec'); disc(E,960,118,46,'#fdf6da','#a9bfe8',2); R=random.Random(12); E.add(S,'Stars','#f4f0dc',*[ell(R.uniform(sx0,sx1),R.uniform(4,230),r,r) for r in [R.uniform(1,2.3) for _ in range(84)]],clip=box(sx0,-8,sx1,240).difference(ell(960,118,100,100)))
    b=456
    def peak(t):
        q=lambda *p:t(poly(*p)); mt=q((120,b),(250,330),(330,268),(388,214),(430,150),(462,126),(486,92),(520,128),(556,112),(596,176),(640,216),(700,286),(800,350),(930,b)); E.add(S,'Snow peaks','#6f86bd',mt)
        li=q((120,b),(250,330),(330,268),(388,214),(430,150),(462,126),(486,92),(498,150),(470,214),(500,290),(440,360),(470,b)); E.add(S,'Snow peaks','#8fa5d2',li)
        sn=q((330,268),(388,214),(430,150),(462,126),(486,92),(520,128),(556,112),(596,176),(640,216),(664,244),(628,246),(604,218),(588,262),(560,206),(540,250),(512,190),(490,270),(462,214),(436,262),(410,232),(372,274),(356,262)); E.add(S,'Snow peaks','#f7f5ea',sn); E.add(S,'Snow peaks','#c9d6ec',sn.difference(li))
    peak(lambda g:A.translate(A.scale(g,.62,.6,origin=(486,b)),700,0)); peak(lambda g:g)
    E.add(S,'Snow peaks','#7f97c8',ridge(sx0,sx1,[(sx0,350),(0,372),(110,344),(230,374),(420,410),(700,406),(900,384),(1080,360),(1240,372),(sx1,336)],b)); E.add(S,'Snow peaks','#93aad0',ridge(sx0,sx1,[(sx0,400),(240,418),(560,424),(860,418),(1130,402),(sx1,408)],b))
    E.add(M,'Moor','#4b6a94',ridge(m0,m1,[(m0,404),(-420,412),(-160,426),(100,416),(300,430),(640,436),(960,430),(1160,412),(1420,428),(1650,412),(m1,404)],b))
    for g in((-430,446,1.12,((-74,170),(60,206),(-6,256))),(96,446,1.14,((-78,158),(66,196),(-6,250))),(1136,444,1.05,((-60,176),(70,140),(8,236))),(1560,448,1.16,((-66,164),(68,214),(0,262)))): B.groundsel(*g)
    for l in((-560,450,.9),(-270,448,.8),(-196,451,1.0),(300,448,.8),(980,448,.72),(1286,451,.95),(1400,448,.76),(1764,450,1.0)): B.lobelia(*l)
    floor(E,(440,'#a9bcd6',540,'#7f97bd'),'#dfe7f0','#2f3a6b','#5a6ea6','kiondo'); dashes(E,'#dbe4ef',450,530,40,7,80,280,4.4); dashes(E,'#91a7c9',456,532,32,3,50,200)
    B.at(G,cut=458); B.groundsel(x0+150,456,1.55,((-70,180),(76,222),(4,272))); B.groundsel(x1-150,456,1.55,((-76,222),(70,180),(-4,272)))
    for l in((x0+360,457,1.42),(x0+442,459,1.1),(-520,457,1.3),(-446,459,.96),(1730,457,1.28),(1806,459,1.0),(x1-366,457,1.42),(x1-448,459,1.1)): B.at(G); B.lobelia(*l)
    return E

def jangwani():
    E=Env('Jangwani wide','JANGWANI: the pyramids of Kush, '+WN,'Three elements: steep Nubian pyramids, dunes, a camel caravan. '+WT); B=Brush(E,envs.jangwani)
    sky(E,0,'#48a3b5',170,'#8cc7bb',310,'#f3dfab',446,'#fbd08c'); disc(E,360,150,58,'#fff6d6','#fbe9b4',2)
    E.add(S,'Dunes','#efb877',ridge(sx0,sx1,[(sx0,352),(40,372),(200,346),(360,376),(560,392),(760,352),(930,330),(1100,366),(1270,346),(sx1,362)],456)); d=ridge(sx0,sx1,[(sx0,406),(230,412),(470,386),(640,372),(850,408),(1080,398),(sx1,410)],456); E.add(S,'Dunes','#e5a264',d); E.add(S,'Dunes','#f2bd7c',P((470,386,1),(640,372,1),(560,410),(420,440),(330,456,1),(260,456,1),(400,410)),clip=d)
    B.at(S)
    for i,x in enumerate((560,632,704)): B.camel(x,(384,379,384)[i],.72)
    B.at(M); c,h='#d98f58','#b0643f'; C,H_='#e29b5e','#b8663f'
    for p in((-250,438,130,174,c,h),(-400,444,200,286,C,H_),(-560,448,150,200,c,h,False),(330,438,126,168,c,h),(60,440,130,180,c,h,False),(186,444,190,268,C,H_),(1010,436,130,178,c,h,False),(1160,444,206,296,C,H_),(1310,446,140,190,c,h),(1560,438,128,172,c,h),(1716,444,196,276,C,H_),(1862,448,150,196,c,h,False)): B.pyr(*p)
    dn=ridge(m0,m1,[(m0,428),(-420,437),(-180,428),(80,436),(260,428),(420,440),(660,446),(900,440),(1080,430),(1240,438),(1450,444),(1650,432),(m1,430)],456); E.add(M,'Near dune','#d98a50',dn); E.add(M,'Near dune','#f0b070',shade(dn,0,5))
    floor(E,(440,'#f0b673',540,'#dc9150'),'#fbd394','#9a4a3a','#d8804f','nubia'); R=random.Random(4)
    E.add(G,'Floor marks','#dd9a5b',*[stroke([(x,y),(x+w*.3,y-5),(x+w*.65,y+4),(x+w,y-1)],1,1,4.4) for x,y,w in[(R.uniform(gx0-60,gx1-60),454+(i%15)*5.2,R.uniform(120,320)) for i in range(42)]]); dashes(E,'#f9cd90',456,530,24,8,60,220)
    B.at(G); B.pyr(x0+150,458,330,428,C,H_); B.pyr(x1-150,458,330,428,C,H_)
    for x,s in((x0+480,2.5),(-440,2.3),(1420,2.3),(1710,2.5)): B.camel(x,462,s)
    B.at(G,1,x1-470,462,-1); B.camel(x1-470,462,2.5)
    return E

def msitu():
    E=Env('Msitu wide','MSITU: under the great kapok trees, '+WN,'Three elements: buttressed kapok trunks, the canopy with hanging vines, giant ferns. '+WT); B=Brush(E,envs.msitu); F=B.far
    sky(E,0,'#5fa86a',160,'#9ccf7e',320,'#dcefa4',446,'#f3f6c4'); disc(E,650,196,92,'#fbfbd8','#eef6b4',3)
    E.add(S,'Far trunks','#a5cf86',*[F(x,w,0) for x,w in((-90,34),(90,40),(350,30),(470,20),(850,24),(960,34),(1210,44),(1370,30))]); E.add(S,'Far trunks','#86ba78',*[F(x,w,0) for x,w in((0,44),(220,46),(1080,50),(1300,46))])
    E.add(S,'Undergrowth','#8fc27c',U([blob(x,440,90,34+(x*7)%26,x+500,flat=.3) for x in range(-125,1440,105)])); E.add(S,'Undergrowth','#73ac72',U([blob(x,456,84,24+(x*5)%16,x+501,flat=.3) for x in range(-100,1440,120)]))
    for k in((-500,126),(-150,96),(170,112),(1110,120),(1420,96),(1770,128)): B.kapok(*k)
    R=random.Random(9)
    def canopy(L,a,z,vines,k=1):
        E.add(L,'Canopy and vines','#3b7a50',*[stroke([(x,20),(x+10,l*.6),(x-4,l+30)],5,2.5) for x,l in vines]); E.add(L,'Canopy and vines','#5fa55c',*[A.rotate(ell(x+(9 if i%2 else -8)+5,46+i*22,9,4.4),(28 if i%2 else -28)) for x,l in vines for i in range(int(l/22))])
        xs=range(int(a)-60,int(z)+80,118); E.add(L,'Canopy and vines','#2f6a4a',*[blob(x,-6,120,(72+R.uniform(-16,20))*k,x+900) for x in xs]); E.add(L,'Canopy and vines','#468a54',*[blob(x+10,-20,100,(60+R.uniform(-12,12))*k,x+903) for x in xs]); E.add(L,'Canopy and vines','#6db063',*[A.rotate(ell(x,R.uniform(2,40)*k,12,5),R.uniform(-40,40)) for x in range(int(a)-60,int(z)+60,30)])
    canopy(M,m0,m1,[(-380,180),(-330,110),(-40,200),(20,120),(300,190),(352,120),(420,88),(700,96),(906,110),(972,176),(1240,200),(1290,130),(1560,190),(1620,120)])
    for f in((-370,456,.9,0),(-20,456,.8,0),(290,456,.86,0),(990,456,.84,0),(1250,458,1.0,0),(1560,456,.86,0),(1640,458,1.05,1)): B.fern(*f[:3],*(('#2f6a4a','#4c9058') if f[3] else ('#3b7a50','#5a9e5c')))
    floor(E,(440,'#b5cf82',540,'#86a862'),'#dbe8a4','#2f5145','#5c8a60','kuba'); dashes(E,'#d3e39c',452,530,30,5,90,300,4.5); dashes(E,'#9cbb72',456,534,36,1,40,180); R=random.Random(2); E.add(G,'Fallen leaves','#d99a5a',*[A.rotate(ell(R.uniform(gx0,gx1),R.uniform(456,528),8,3),R.uniform(-30,30)) for _ in range(56)]); tufts(E,'#6f9a5c',441,60,3,8,18)
    B.at(G); B.kapok(x0+130,190,460); B.kapok(x1-130,190,460); canopy(G,x0,x0+330,[(x0+350,210),(x0+400,120)],1.15); canopy(G,x1-330,x1,[(x1-350,210),(x1-400,120)],1.15)
    for f in((x0+400,459,1.45),(x1-400,459,1.45),(-420,458,1.16),(1660,458,1.2),(x0+30,462,1.3),(x1-30,462,1.3)): B.fern(*f,'#2f6a4a','#4c9058')
    return E

def kilele():
    E=Env('Kilele wide','KILELE: the stone city in the storm, '+WN,'Three elements: the great drystone wall with its stone birds, the conical tower, balancing rocks. '+WT); B=Brush(E,envs.kilele); b=456
    sky(E,0,'#4a4668',150,'#7d6a8c',300,'#c596a0',446,'#f0c4b0'); disc(E,640,300,66,'#ffe9cf','#ffd9bd',3)
    E.add(S,'Storm clouds',tint(E,'#ffd2c0',.28),cloud(330,222,380,44,4),cloud(960,196,420,50,6),cloud(1330,236,260,34,7),cloud(-40,210,260,34,9))
    def bank(y,q,col,sd): R=random.Random(sd); g=U([box(sx0-60,-60,sx1+60,y)]+[ell(x,y+R.uniform(-10,8),R.uniform(74,112),q*R.uniform(.7,1.15)) for x in range(-180,1500,112)]); E.add(S,'Storm clouds',col,g.buffer(-6).buffer(12).buffer(-6))
    bank(108,40,'#7b6e92',3); bank(72,38,'#6a5f84',8); bank(30,36,'#584f74',5)
    E.add(S,'Far hills','#b58398',ridge(sx0,sx1,[(sx0,340),(0,362),(130,332),(290,366),(520,396),(760,388),(980,350),(1120,322),(1280,352),(sx1,330)],b)); E.add(S,'Far hills','#a0728c',ridge(sx0,sx1,[(sx0,400),(300,412),(600,420),(900,408),(1150,392),(sx1,402)],b))
    def wall(B,pts,sd):
        """A stretch of drystone wall with a pale coping and the zigzag course; pts is its top edge."""
        a,z=pts[0][0],pts[-1][0]; n='Drystone wall'; w=ridge(a,z,pts,b).intersection(box(a,0,z,b)); o=lambda d:[(x,y+d) for x,y in pts]; B.add(M,n,'#b88a84',w); B.bricks(w,a,z,min(y for _,y in pts)-8,b,'#99707a',sd)
        B.add(M,n,'#e3bda4',stroke(o(2),9)); q=curve(o(24),13); B.add(M,n,'#7a5870',stroke(o(24),24),clip=w); B.add(M,n,'#f0d0b0',*[LineString([(q[i][0],q[i][1]+(7 if i%2 else -7)),(q[i+1][0],q[i+1][1]+(-7 if i%2 else 7))]).buffer(2.6,cap_style=2) for i in range(len(q)-1)],clip=w)
    def tower(B,x,k=1):
        d=x-258; T=lambda *p:P(*[(q[0]+d,)+q[1:] for q in p]); n='Conical tower'; t=T((196,456,1),(208,300),(226,170,1),(290,170,1),(308,300),(320,456,1)); B.add(M,n,'#c69a8c',t); B.bricks(t,190+d,330+d,170,456,'#a87c7e',4); B.add(M,n,'#a67c84',shade(t,-34)); B.add(M,n,'#dcb49c',T((220,172,1),(222,160,1),(294,160,1),(296,172,1)))
    def bird(B,x,y,s,f=1):
        X=lambda v:x+v*s*f; Y=lambda v:y+v*s; n='Stone birds'
        B.add(M,n,'#5a4866',P((X(-7),Y(6),1),(X(-6),Y(-60),1),(X(6),Y(-60),1),(X(7),Y(6),1)),P((X(-11),Y(-56),1),(X(-15),Y(-84)),(X(-6),Y(-106)),(X(2),Y(-120)),(X(12),Y(-122)),(X(24),Y(-112),1),(X(13),Y(-108)),(X(12),Y(-92)),(X(9),Y(-56),1))); B.add(M,n,'#8a7088',P((X(-9),Y(-62)),(X(-11),Y(-84)),(X(-3),Y(-98)),(X(3),Y(-82)),(X(1),Y(-62))))
    def stack(B,x,s=1):
        for a in((-44,420,64,44,3),(42,424,56,40,4),(-6,346,46,42,5),(6,268,72,42,6),(-14,206,34,26,7)): B.rock(x+a[0]*s,b-(b-a[1])*s,a[2]*s,a[3]*s,a[4])
    tower(B,-250); wall(B,[(m0,226),(-500,232),(-390,262),(-270,318),(-170,366),(-112,392)],8); bird(B,-470,240,.95)
    stack(B,150,.8); wall(B,[(250,398),(330,380),(420,392)],12); stack(B,1000,.92); wall(B,[(1110,336),(1200,318),(1310,312),(1420,334)],9); bird(B,1250,318,.9,-1)
    tower(B,1560); wall(B,[(1440,392),(1540,350),(1650,296),(1760,250),(m1,230)],11); bird(B,1740,262,.95,-1)
    floor(E,(440,'#d3a79c',540,'#ac7f86'),'#edcbb4','#4f3f60','#8a6a88','chevron'); dashes(E,'#e3bfae',452,530,36,21,70,260,4); dashes(E,'#bd9092',456,534,40,2,40,190)
    for o,f in((x0,1),(x1,-1)):
        B.at(G,1.3,o,458,f); wall(B,[(o-6,232),(o+80,240),(o+176,282),(o+250,340),(o+282,378)],14); bird(B,o+74,246,.9)
        B.at(G)
    stack(B,x0+500,1.16); stack(B,x1-510,1.16)
    for a in((-430,424,58,36,13),(-352,436,34,23,15),(-424,366,40,26,16),(1640,424,60,37,17),(1724,437,34,22,18),(1634,364,42,27,19)): B.rock(*a)
    return E
WIDE=dict(kushaba=kushaba,**{'maji-falls':maji,'pwani-coast':pwani,'mlima-pass':mlima},jangwani=jangwani,msitu=msitu,kilele=kilele)
if __name__=='__main__':
    for k in(sys.argv[2:] or WIDE): WIDE[k]().finish(f'{sys.argv[1]}/{k}-wide.blend')
