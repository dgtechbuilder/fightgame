from chars import *
CREAM='#f4ead8'
def star_kid():
    c=base('nyota','NYOTA','The Star Hood','star',('#ffd36a','#fffbe6')); sk='#e8b691'; org='#b14a34'
    def plaid(c,g,w,z,grp='body'):
        c.add('Check',z,w,'#c9623c',rnd(box(588,813,692,918),26),clip=g); c.add('Chest band',z+.05,w,'#c65c3d',box(540,878,760,889),clip=g)
        c.add('Leg line',z+.4,w,'#a8492f',stroke([(925,1250),(985,1400),(1040,1520)],7,12),clip=g,a=.8)
    pants(c,org,'#611a1e',pf=plaid,band=True,bandc='#cb643e',pb=diamonds('#6a3634',[(480,1180),(465,1375),(570,1455),(625,1365),(395,1270),(398,1475),(650,1560),(420,1620),(540,1650)],46,.85))
    c.add('Stitches',40.7,WF,'#a8626a',unary_union([stroke([(524,919),(541,919)],10,8),stroke([(520,953),(541,953)],8,8)]))
    def slv(c,g,w,z,grp='body'):
        if grp=='armF': c.add('Sleeve plaid',z+.35,w,'#a5452f',unary_union([stroke([(730,884),(860,882),(960,840)],13),stroke([(790,690),(880,860),(960,1010)],11)]),clip=g,grp=grp,a=.8)
    sleeves(c,org,pat=slv); hands(c,'#ecc09a'); boots(c,'#74402f')
    hood=path([(356,592),(345,400),(372,242),(440,178),(545,148),(700,130),(810,128),(862,136),(886,170),(880,215),(850,295),(806,376,1),(850,455),(905,555),(900,590),(860,648),(810,694,1),(700,752),(600,788),(500,797),(400,784),(308,756,1),(303,738),(328,668)])
    H=rig.w_hood; dk='#84665b'
    c.add('Hood shadow',58,rig.w_body,'#5a1a10',A.translate(hood,6,14),a=.85,clip=SUIT.union(SUITB))
    c.add('Hood',60,H,'#a08278',hood)
    c.add('Hood shade',60.2,H,dk,path([(806,376,1),(950,500,1),(930,700,1),(712,770,1),(722,690),(745,600),(775,545),(780,370)]),clip=hood,a=.95)
    c.add('Hood tip shade',60.2,H,dk,path([(890,170,1),(800,390,1),(790,330),(760,300),(758,270),(800,235),(845,200)]),clip=hood,a=.75)
    c.add('Hood fold',60.3,H,dk,path([(697,702),(706,715),(700,770),(655,772)]),clip=hood,a=.7)
    for r,a in [(200-i*9,.03) for i in range(18)]: c.add('Star glow',60.4,H,'#ffd9a8',ell(490,700,r,r),clip=hood,a=a)
    c.add('Hood lines',60.6,H,'#43201a',unary_union([stroke([(552,152),(640,163),(740,205),(795,270),(812,360)],5,10,9),stroke([(700,133),(770,142),(830,180),(862,240)],4,10,9),stroke([(815,133),(850,150),(880,205)],4,9,8),path([(768,304),(778,306),(808,362),(800,374),(782,346)]),path([(838,240),(852,250),(856,268),(826,334),(832,280)])]),clip=hood)
    c.add('Hood rim',60.7,H,'#cda28d',rim(hood,13,3),clip=box(290,570,420,770).union(box(360,130,460,250)),a=.9)
    big=[(355,581,11,15),(420,597,21,11),(577,588,27,13),(650,566,21,15),(719,535,18,16),(782,499,18,16),(838,468,17,17)]
    c.add('Pearls',61,H,'#e6dfe3',unary_union([ell(x,y,a,b,-18) for x,y,a,b in big]),clip=hood)
    c.add('Pearls small',61,H,'#f0cfc4',unary_union([ell(x,y,6,6) for x,y in((383,593),(459,600),(532,597),(614,582),(683,554),(751,521),(810,486))]))
    c.add('Collar dark',69,R('head'),'#3e2310',path([(362,526),(460,565),(420,575),(362,558)]),clip=hood)
    face(c,sk,cheek='#cf8570')
    h1=path([(379,300),(395,262),(425,240),(455,235),(482,248),(560,252),(592,265),(597,290),(585,320),(570,335),(530,346),(480,353),(445,350),(430,357),(408,350),(392,330)]); h2=path([(717,372),(715,420),(700,468,1),(672,452),(652,418),(638,396),(660,362),(690,343),(706,345)])
    c.add('Hair',72,R('head'),'#5a3420',h1); hairlines(c,h1,'#3c1f14',R('head'),72.1,.6,2,9); c.add('Side hair',72,R('head'),'#52301e',h2); hairlines(c,h2,'#3a1c12',R('head'),72.1,.7,4,3)
    c.add('Hair wisps',72.2,R('head'),'#4a2818',unary_union([stroke([(384,310),(364,316)],8,3),stroke([(388,322),(368,332)],8,3),stroke([(560,335),(572,346)],7,3),stroke([(570,326),(583,336)],7,3),stroke([(650,388),(637,398)],7,3),stroke([(652,402),(641,412)],7,3)]))
    s=star4(490,692,98,106,88,146); c.add('Star shadow',79,R('star'),'#6a4a3c',A.translate(s,5,5),a=.7); c.add('Star',80,R('star'),'#fdfbe8',s); return c
def mekatilili():
    c=base('mekatilili','MEKATILILI','Lioness of Giriama','wind',('#5fd69a','#e2fff0')); sk='#8a5536'; red='#c8362a'
    pants(c,red,'#2a1c1c',rimc='#ee8a66',band=True,pb=stripes('#d8c9ae',24,40,.85,1000,24))
    sleeves(c,'#35262a',rimc='#a8705c',band=False,pat=stripes('#e4d8c0',20,34,.95,760,16)); hands(c,sk); boots(c,'#7a4a34','#3a1a12','wrap',wrap='#e8dcc4')
    cape(c,'#e9dcc2',stripes('#2c2024',26,28,1,560,34),rimc='#fff4dc'); neck(c,sk)
    c.add('Cape brooch',62,R('star'),'#2f6fb8',ell(490,668,34,34)); c.add('Cape brooch gem',62.1,R('star'),'#f2c14e',star4(490,668,22,22,24,24))
    sash=path([(434,1022),(560,1050),(720,1050),(905,1000),(925,1056),(720,1108),(560,1106),(430,1078)]); c.add('Sash',41,rig.w_body,'#2f6fb8',sash); c.add('Sash shade',41.1,rig.w_body,'#1c3f78',rim(sash,0,-20),a=.7)
    t=path([(640,1070),(700,1070),(722,1180),(704,1290),(655,1300),(640,1180)]); c.add('Sash tail',42,rig.w_sash,'#2a62a6',t); c.add('Sash tail end',42.1,rig.w_sash,'#f2c14e',box(600,1262,760,1276),clip=t)
    c.add('Head back',66,R('head'),mix(sk,'#3a0a10',.3),SKULL); c.add('Hairline',66.5,R('head'),'#1a1210',path([(420,250),(600,215),(745,300),(735,420),(690,400),(650,310),(520,270)]))
    face(c,sk,'#1e0d0a',brow='#2a140e',mouth='#4a1a14'); ear(c,sk); c.add('Earring',72,R('head'),'#f2c14e',ell(712,482,19,19).difference(ell(712,482,11,11)))
    g=path([(352,302),(385,215),(470,150),(590,112),(700,98),(790,108),(850,150),(862,215),(820,275),(760,330),(705,372),(640,312),(540,282),(440,284)]); w=rig.w_hat
    k=path([(770,120),(850,40),(925,60),(930,130),(870,190),(945,220),(930,290),(850,280),(790,220)]); c.add('Gele knot',67,w,mix(red,'#3a0a10',.25),k); c.add('Gele knot folds',67.1,w,'#7a1a18',unary_union([stroke([(800,190),(860,120),(900,80)],4,8),stroke([(810,205),(870,225),(915,260)],4,8)]))
    c.add('Gele',75,w,red,g); c.add('Gele shade',75.1,w,'#7d1c1c',path([(700,372),(720,280),(780,200),(850,130),(900,200),(800,330)]),clip=g,a=.6)
    c.add('Gele folds',75.2,w,'#6e1717',unary_union([stroke([(392,268),(500,205),(640,185),(780,215)],4,8,9),stroke([(420,215),(540,160),(690,140),(830,165)],4,8,8),stroke([(480,280),(600,245),(700,265),(760,320)],3,7,8)]),clip=g)
    c.add('Gele band',75.3,w,'#f2c14e',stroke([(360,293),(440,277),(545,276),(645,306),(705,362)],12,12,14),clip=g.buffer(4)); c.add('Gele rim',75.4,w,'#ee7a5c',rim(g,14,8),clip=box(300,90,640,300),a=.8)
    p,q=(792,1500),(986,560); shaft(c,p,q,24,'#7a4a2a'); c.add('Staff head',46.3,R('weap'),'#8a5a34',ell(*q,38,40),grp='armF'); c.add('Staff light',46.4,R('weap'),'#c08a58',rim(ell(*q,38,40),12,5),grp='armF')
    c.add('Staff bands',46.4,R('weap'),CREAM,unary_union([ell(*on(p,q,t),17,26,12) for t in(.72,.86)]),grp='armF'); return c
def nzinga():
    c=base('nzinga','NZINGA','Queen of Ndongo','sun',('#ffb627','#fff0b8')); sk='#7c4830'; mar='#8a2440'; gold='#f2c14e'
    pants(c,'#d79a3a','#5a1830',rimc='#ffd890',band=True,bandc='#f4c766',pb=diamonds('#8a3a48',[(480,1180),(465,1375),(570,1455),(625,1365),(398,1475),(420,1620),(540,1640)],46,.9))
    sk1=path([(434,860,1),(855,860,1),(930,1120),(1002,1330,1),(880,1392),(700,1410),(520,1392),(384,1340,1),(412,1120)]); c.add('Robe',44,rig.w_skirt,mar,sk1); rings(gold,96,30,.95)(c,sk1,rig.w_skirt,44.1)
    c.add('Robe shade',44.3,rig.w_skirt,'#3a0a1c',path([(790,860,1),(1010,860,1),(1010,1420,1),(850,1420,1),(840,1150)]),clip=sk1,a=.5); c.add('Robe hem',44.4,rig.w_skirt,gold,sk1.difference(A.translate(sk1,0,-24)),clip=box(300,1200,1100,1500)); c.add('Robe rim',44.5,rig.w_skirt,'#e07a7a',rim(sk1,11,0),clip=box(300,900,520,1320),a=.8)
    sleeves(c,mar,rimc='#e07a7a',band=False); hands(c,sk); boots(c,'#6a3a2a',style='boot')
    b=path([(690,330),(790,380),(835,560),(838,760),(820,880),(770,890),(740,860),(700,700),(660,500)]); c.add('Braids',55,rig.w_hair,'#1e1414',b); c.add('Braid lines',55.1,rig.w_hair,'#4a3030',unary_union([stroke([(720+i*28,400+i*14),(742+i*26,640),(752+i*22,870)],5) for i in range(4)]),clip=b); 
    c.add('Braid beads',55.2,rig.w_hair,gold,unary_union([ell(754+i*24,872-i*3,12,16) for i in range(4)])); c.add('Braid beads 2',55.2,rig.w_hair,CREAM,unary_union([ell(753+i*24,842-i*3,11,10) for i in range(4)]))
    g=cape(c,'#f0dcae',None,rimc='#fff4d4'); neck(c,sk); c.add('Collar rings',60.3,rig.w_cape,mar,unary_union([stroke([(330,690),(480,728),(640,712),(790,640),(870,570)],16),stroke([(355,640),(490,676),(640,660),(770,590),(830,520)],8)]),clip=g)
    beadline(c,[(322,722),(480,764),(640,748),(800,672),(885,600)],[gold,mar],10,61,step=32); c.add('Royal jewel',62,R('star'),gold,star4(490,690,56,56,62,82)); c.add('Royal jewel core',62.1,R('star'),mar,ell(490,694,16,18))
    c.add('Head back',66,R('head'),'#1e1414',SKULL); face(c,sk,'#1c0c0a',brow='#241210',mouth='#5a1a1c')
    h=path([(322,345),(345,270),(420,215),(540,188),(660,205),(745,280),(765,400),(722,505),(690,440),(690,360),(640,300),(520,280),(410,298)]); c.add('Hair cap',72,R('head'),'#1e1414',h); hairlines(c,h,'#4a3030',R('head'),72.1,.8,5,9,20); c.add('Earring',73,R('head'),gold,ell(706,512,15,20))
    k=path([(388,262,1),(362,110,1),(446,176,1),(520,62,1),(590,160,1),(704,92,1),(690,268,1),(600,236),(480,234)]); c.add('Crown',76,R('head'),gold,k); c.add('Crown shade',76.1,R('head'),'#b87a24',path([(610,140,1),(720,80,1),(700,280,1),(600,250,1)]),clip=k,a=.7); c.add('Crown band',76.2,R('head'),'#c98a2a',k.difference(A.translate(k,0,-24)),clip=box(370,200,720,290)); c.add('Crown light',76.3,R('head'),'#fff0b0',rim(k,9,3),clip=box(350,60,520,260),a=.9)
    c.add('Crown gems',76.4,R('head'),'#b3263a',unary_union([ell(446,216,13,15),ell(632,212,13,15)])); c.add('Crown gem',76.4,R('head'),'#2f8a5a',ell(538,200,16,19))
    p,q=(800,1420),(975,790); shaft(c,p,q,24,'#5a3018'); bl=path([(955,800,1),(1000,870,1),(1078,900),(1120,830),(1110,740),(1050,690),(985,745,1)]); c.add('Axe blade',46.5,R('weap'),'#cfcdc4',bl,grp='armF'); c.add('Axe edge',46.6,R('weap'),'#f8f6ec',rim(bl,-18,0),grp='armF'); return c
def shaka():
    c=base('shaka','SHAKA','King of the Zulu','fire',('#ff6a2a','#ffd8a0')); sk='#6e4129'; hide='#a8743f'
    pants(c,hide,'#6a4022',rimc='#e8b070',pf=spots('#5a3418',74),pb=spots('#3e2212',74)); 
    top=SUIT.union(SUITB).intersection(box(0,0,2000,1012)); c.add('Torso',41,rig.w_body,sk,top); shoulders(c,sk); c.add('Torso shade',41.6,rig.w_body,mix(sk,'#2a0808',.5),path([(720,600,1),(900,700,1),(940,1020,1),(700,1020,1),(735,880)]),clip=top.union(box(700,650,850,870)).intersection(path([(436,1012,1),(430,760),(452,680),(610,606),(785,672),(850,870),(890,1012,1)])),a=.55)
    c.add('Chest lines',41.7,rig.w_body,mix(sk,'#1a0606',.65),unary_union([stroke([(470,905),(540,925),(600,900)],4,4,8),stroke([(560,960),(562,1000)],5,3)])); 
    sleeves(c,sk,rimc='#b8774c',band=False,line=mix(sk,'#1a0606',.7),bare=True); hands(c,sk); boots(c,'#6e4129','#3a1a12','wrap',wrap='#e8dcc4')
    c.add('Arm band',52,AF,CREAM,path([(735,868),(870,810),(900,862),(740,930)]),clip=BAREF,grp='armF'); c.add('Arm fringe',52.1,AF,'#d8c8a8',unary_union([stroke([(745+i*21,915-i*8),(742+i*21,962-i*8)],11,4) for i in range(8)]),grp='armF',clip=BAREF.buffer(12))
    belt=path([(430,985),(560,1010),(720,1008),(890,975),(905,1030),(720,1066),(560,1066),(424,1040)]); c.add('Belt',43,rig.w_body,CREAM,belt); c.add('Belt shade',43.1,rig.w_body,'#a08a6a',rim(belt,0,-16),a=.7)
    for i,x in enumerate((560,628,696)): c.add('Hide tail',42+i*.1,rig.w_sash,('#8a5a30','#c89a5a','#7a4a24')[i],path([(x-34,1040),(x+36,1040),(x+44,1200),(x+4,1330,1),(x-40,1200)]))
    g=path([(420,640),(540,600),(660,590),(780,620),(850,700),(800,770),(660,812),(520,812),(410,770),(388,700)]); c.add('Bead collar shadow',57,rig.w_body,'#1a0606',A.translate(g,4,14),a=.5); c.add('Bead collar',60,rig.w_cape,CREAM,g)
    for i,(col) in enumerate(('#2f6fb8','#d9322a','#f2c14e','#2f8a5a','#d9322a','#2f6fb8')): 
        y=640+i*28; e=(i-2)*9; c.add('Collar row',60.1+i*.01,rig.w_cape,col,stroke([(370-e,y),(500,y+42),(660,y+40),(870+e,y-30)],15),clip=g)
    c.add('Collar shade',60.4,rig.w_cape,'#2a0c10',path([(735,560,1),(900,600,1),(900,800,1),(700,840,1)]),clip=g,a=.35); neck(c,sk)
    c.add('Head back',66,R('head'),mix(sk,'#2a0808',.35),SKULL); face(c,sk,'#160806',brow='#1c0c08',mouth='#3a120e'); ear(c,sk)
    h=path([(330,330),(360,258),(440,208),(560,188),(670,212),(750,290),(765,385),(730,400),(690,372),(640,320),(520,296),(410,306)]); c.add('Hair',72,R('head'),'#1c1210',h); 
    for x,y,r,col,n in((640,215,24,'#2a1c1c',0),(600,205,2,CREAM,1),(560,205,-20,'#2a1c1c',2)): 
        f=A.rotate(path([(x-10,y+30),(x-30,y-90),(x-4,y-205,1),(x+28,y-90),(x+10,y+30)]),r,origin=(x,y+30)); c.add('Feather',67+n,R('crest'),col,f); c.add('Feather quill',67.1+n,R('crest'),'#8a6a4a',A.rotate(stroke([(x,y+20),(x-2,y-190)],6,2),r,origin=(x,y+30)))
    b=path([(326,338),(410,300),(520,288),(640,312),(700,362),(768,392),(772,340),(700,300),(640,256),(520,232),(410,246),(340,290)]); c.add('Headband',74,R('head'),hide,b); spots('#4a2a14',50)(c,b,R('head'),74.1); c.add('Headband rim',74.3,R('head'),'#e0b070',rim(b,8,8),a=.7,clip=box(300,200,600,340))
    p,q=(772,1560),(1000,500); shaft(c,p,q,20,'#6a4422'); bl=path([(976,520,1),(958,420),(1018,300,1),(1050,430),(1018,528,1)]); c.add('Spear blade',46.5,R('weap'),'#d0d4d8',bl,grp='armF'); c.add('Spear blade light',46.6,R('weap'),'#ffffff',rim(bl,30,0),grp='armF',a=.8); c.add('Spear binding',46.7,R('weap'),CREAM,stroke([(980,525),(1012,532)],24),grp='armF'); return c
def sango():
    c=base('sango','SANGO','Thunder King of Oyo','thunder',('#ffd23a','#fff7c2')); sk='#64402c'; red='#b8301f'
    pants(c,red,'#3e1614',rimc='#f08a5c',band=True,bandc='#f2c14e',pb=diamonds('#8a3a24',[(480,1180),(465,1375),(570,1455),(625,1365),(398,1475),(420,1620),(540,1640)],46,.9))
    kn=path([(434,860,1),(855,860,1),(930,1110),(955,1215,1),(820,1270),(640,1282),(500,1268),(400,1228,1),(416,1110)]); c.add('Tunic',44,rig.w_skirt,red,kn); kente(['#f4ead8','#2f7a44','#f2c14e'],66)(c,kn,rig.w_skirt,44.1); c.add('Tunic shade',44.3,rig.w_skirt,'#3a0a10',path([(780,860,1),(980,860,1),(980,1300,1),(815,1300,1),(815,1100)]),clip=kn,a=.45)
    belt=path([(424,1000),(560,1026),(720,1024),(905,985),(918,1036),(720,1078),(560,1078),(420,1050)]); c.add('Belt',45,rig.w_body,CREAM,belt); c.add('Belt shade',45.1,rig.w_body,'#b09a7a',rim(belt,0,-16),a=.7)
    sleeves(c,red,rimc='#f08a5c'); hands(c,sk); boots(c,'#5a3022','#2a120c','wrap',wrap=CREAM)
    cape(c,red,kente(['#f4ead8','#f2c14e','#2f7a44'],58),rimc='#ffc08a'); neck(c,sk); beadline(c,[(330,705),(480,760),(640,745),(800,665),(880,595)],['#f4ead8','#d9322a'],13,61,step=30)
    bolt=path([(505,600,1),(440,702,1),(486,702,1),(462,806,1),(548,678,1),(500,678,1),(540,600,1)]).buffer(5); c.add('Bolt shadow',79,R('star'),'#4a1410',A.translate(bolt,6,6),a=.7); c.add('Bolt',80,R('star'),'#ffe27a',bolt); c.add('Bolt light',80.1,R('star'),'#fffbe0',rim(bolt,10,2))
    c.add('Head back',66,R('head'),'#1a1210',SKULL)
    for i in range(5):
        x=700+i*27; l=path([(x-24-i*6,330),(x+18-i*4,330),(x+24,520),(x+20,700-i*14),(x-2,730-i*14),(x-24,700-i*14),(x-20,520)]); c.add('Loc',62+i*.3,rig.w_hair,('#241815','#1a1210')[i%2],l); c.add('Loc lines',62.1+i*.3,rig.w_hair,'#4a342a',unary_union([stroke([(x-20,y),(x+18,y+12)],4) for y in range(440,690,36)]),clip=l); c.add('Loc bead',62.2+i*.3,rig.w_hair,'#f2c14e' if i%2 else '#d9322a',ell(x-1,684-i*14,20,13))
    face(c,sk,'#140806',brow='#160a08',mouth='#36120e'); c.add('Beard',73,R('head'),'#1a1210',path([(400,520),(450,512),(520,522),(600,505),(680,440),(712,440),(690,500),(620,556),(520,586),(430,565)]))
    h=path([(322,345),(345,262),(420,205),(540,180),(660,198),(745,275),(765,400),(722,470),(694,420),(686,360),(640,308),(520,286),(410,302)]); c.add('Hair cap',74,R('head'),'#1a1210',h); hairlines(c,h,'#4a342a',R('head'),74.1,.8,7,10,30)
    for y,cc in((0,['#d9322a',CREAM]),(-34,['#f2c14e','#d9322a'])): beadline(c,[(338,318+y),(420,286+y),(530,272+y),(640,294+y),(706,344+y),(752,410+y)],cc,14,76,R('head'),27)
    cr=path([(470,190,1),(452,96),(520,20,1),(592,92),(588,184,1)]); c.add('Crest',65,R('crest'),red,cr); c.add('Crest bead',65.1,R('crest'),'#f2c14e',unary_union([ell(520,98,18,24),ell(520,16,15,15)])); 
    p,q=(800,1420),(982,770); shaft(c,p,q,26,'#5a2a10'); u=star4(990,745,10,10,10,10); L=path([(972,740,1),(890,660,1),(862,740),(880,830),(958,800,1)]); Rr=path([(1000,800,1),(1070,880,1),(1118,800),(1096,700),(1012,742,1)]); g=L.union(Rr); c.add('Oshe blades',46.5,R('weap'),'#e8d8a8',g,grp='armF'); c.add('Oshe edge',46.6,R('weap'),'#fffbe6',rim(L,14,0).union(rim(Rr,-14,0)),grp='armF'); c.add('Oshe core',46.7,R('weap'),'#8a4a20',ell(986,770,26,32,15),grp='armF'); return c
def mamiwata():
    c=base('mamiwata','MAMI WATA','Spirit of the Waters','water',('#3fb6ff','#c8f1ff')); sk='#6a4a3a'; teal='#17707e'
    pants(c,teal,'#0e3a48',rimc='#8ae0e0',pf=scales('#4fb8c0',40,.8),pb=scales('#2a7a88',40,.8),band=True,bandc='#f2c14e')
    g=path([(434,860,1),(855,860,1),(935,1120),(1015,1330),(1030,1410,1),(930,1395),(860,1450),(770,1410),(680,1462),(590,1412),(510,1450),(440,1400),(366,1420,1),(398,1200)]); c.add('Tail skirt',44,rig.w_skirt,'#1c8290',g); scales('#7fe0e8',42,.9)(c,g,rig.w_skirt,44.1); c.add('Tail shade',44.3,rig.w_skirt,'#062a3a',path([(790,860,1),(1050,860,1),(1050,1470,1),(860,1470,1),(840,1150)]),clip=g,a=.45); c.add('Tail rim',44.4,rig.w_skirt,'#b8f4f0',rim(g,11,0),clip=box(300,900,520,1420),a=.8)
    belt=path([(424,1000),(560,1026),(720,1024),(905,985),(914,1022),(720,1062),(560,1062),(420,1036)]); c.add('Gold belt',45,rig.w_body,'#f2c14e',belt); beadline(c,[(430,1040),(560,1068),(720,1066),(910,1024)],[CREAM],10,45.2,rig.w_body,34)
    sleeves(c,teal,rimc='#8ae0e0',band=True); hands(c,sk); boots(c,'#2a5a62','#0a2228')
    b=path([(640,300),(800,330),(880,480),(905,700),(930,880),(915,1010),(870,970),(845,1020),(800,960),(770,1000),(735,900),(700,700)]); c.add('Long hair',55,rig.w_hair,'#132228',b); c.add('Long hair waves',55.1,rig.w_hair,'#2f5560',unary_union([stroke([(730+i*30,380+i*20),(765+i*30,600),(760+i*28,780),(785+i*28,960)],4,4,8) for i in range(4)]),clip=b)
    f=path([(330,380),(372,470),(368,620),(388,740),(360,860,1),(322,770),(300,640),(300,470)]); c.add('Front lock',62,R('head'),'#132228',f)
    cape(c,'#e8f6f4',scales('#7fd0d4',34,.9),rimc='#ffffff'); neck(c,sk); sh=path([(490,626),(540,660),(548,720),(490,772),(432,720),(440,660)]); c.add('Shell',80,R('star'),'#ffe6cc',sh); c.add('Shell lines',80.1,R('star'),'#d88a6a',unary_union([stroke([(490,768),(490+d*1.2,700),(490+d,650)],3,6) for d in(-38,-19,0,19,38)]),clip=sh)
    c.add('Head back',66,R('head'),'#132228',SKULL); face(c,sk,'#0c1a20',cheek='#b8584a',mouth='#5a1a1c')
    h=path([(318,370),(335,270),(420,205),(540,180),(660,198),(745,275),(775,400),(740,540),(700,470),(690,380),(650,310),(540,262),(440,300),(350,350)]); c.add('Hair cap',74,R('head'),'#132228',h); hairlines(c,h,'#2f5560',R('head'),74.1,.8,8,9,30)
    P_=[(345,305),(400,264),(465,240),(535,231),(605,240),(668,268),(718,312)]; c.add('Cowries',76,R('head'),CREAM,unary_union([ell(x,y,25,17,r) for (x,y),r in zip(P_,(-42,-28,-14,0,14,30,48))])); c.add('Cowrie slots',76.1,R('head'),'#8a5a4a',unary_union([A.rotate(stroke([(x-14,y),(x+14,y)],5),r,origin=(x,y)) for (x,y),r in zip(P_,(-42,-28,-14,0,14,30,48))]))
    p,q=(792,1500),(986,590); shaft(c,p,q,22,'#8a6a3a'); o=ell(990,560,46,46); cr=path([(940,640),(925,540),(960,490,1),(958,560),(990,612),(1024,560),(1024,490,1),(1056,545),(1036,640),(988,664)]); c.add('Orb glow',46.2,R('weap'),'#3fd0b8',ell(990,556,74,74),a=.28,grp='armF'); c.add('Orb',46.5,R('weap'),'#2fbfa0',o,grp='armF'); c.add('Orb light',46.6,R('weap'),'#d0fff0',ell(974,542,13,17,30),grp='armF'); c.add('Orb holder',46.7,R('weap'),'#f2c14e',cr.difference(ell(990,556,42,44)),grp='armF'); return c
def anansi():
    c=base('anansi','ANANSI','The Spider Trickster','shadow',('#a46bff','#e6d6ff')); sk='#5c3c34'; pur='#5a4090'
    pants(c,pur,'#2a1c3e',rimc='#b89ae8',band=True,bandc='#8a68c8',pb=web('#7a66a8',520,1340,.8,420))
    sleeves(c,pur,rimc='#b89ae8',band=True); hands(c,sk); boots(c,'#46325a','#160c22')
    for i,(a,b,d) in enumerate((((760,820),(1010,640),(1110,800)),((780,880),(1080,800),(1170,1010)),((770,940),(1070,980),(1150,1230)))): c.add('Spider leg',6+i*.1,R('cape'),'#33224c',unary_union([stroke([a,((a[0]+b[0])/2,(a[1]+b[1])/2-14),b],30,20),stroke([b,((b[0]+d[0])/2+14,(b[1]+d[1])/2),d],20,5)])); c.add('Spider leg light',6.05+i*.1,R('cape'),'#8a68c8',stroke([b,((b[0]+d[0])/2+18,(b[1]+d[1])/2),d],7,2))
    cape(c,'#3a2a5a',web('#c8b8f0',490,690,.9),rimc='#9a7ed0'); neck(c,sk)
    s=ell(490,690,30,38); lg=[stroke([(490,690+dy),(490+sx*46,690+dy*1.6-14),(490+sx*62,690+dy*2.4+18)],6,4) for sx in(-1,1) for dy in(-20,-4,12)]; c.add('Spider pin legs',79,R('star'),'#f2c14e',unary_union(lg)); c.add('Spider pin',80,R('star'),'#f2c14e',s.union(ell(490,646,18,18))); c.add('Spider pin light',80.1,R('star'),'#fff0b0',rim(s,9,4))
    af=unary_union([ell(560,300,250,215)]+[ell(560+250*math.cos(t),300+212*math.sin(t),52,52) for t in np.linspace(0,2*math.pi,19)[:-1]]); w=lambda p:rig.norm({'head':1-.45*ss(330,60,p[1]),'crest':.45*ss(330,60,p[1])}); c.add('Afro',64,w,'#1e1420',af); c.add('Afro rim',64.1,w,'#4a3460',rim(af,16,10),a=.9)
    rr=random.Random(4); c.add('Afro curls',64.2,w,'#3a2846',unary_union([(lambda x,y:ell(x,y,17,17).difference(ell(x+3,y+3,11,11)).intersection(box(x-20,y-20,x+20,y+4)))(rr.uniform(350,800),rr.uniform(110,270)) for _ in range(26)]),clip=af)
    face(c,sk,'#e6d6ff',cheek='#a04a5a',mouth='#e6d6ff'); h=path([(315,350),(345,262),(450,205),(600,200),(720,270),(760,400),(720,500),(694,420),(680,360),(630,325),(585,340),(540,312),(490,332),(440,308),(395,330),(355,322)]); c.add('Afro front',72,R('head'),'#1e1420',h); ear(c,sk)
    ey=[(392,268,15),(440,240,18),(497,228,20),(556,236,18),(604,262,15)]; c.add('Spider eyes',76,R('head'),'#c8a0ff',unary_union([ell(x,y,r,r) for x,y,r in ey])); c.add('Spider eye light',76.1,R('head'),'#ffffff',unary_union([ell(x-4,y-5,r*.35,r*.35) for x,y,r in ey]))
    cl=[path([(x-9,1188),(x+9,1188),(x+4+d,1262),(x-34+d,1330,1),(x-16+d,1250)]) for x,d in((826,-6),(857,0),(889,6))]; c.add('Claws',52,R('handF'),'#e8dcff',unary_union(cl),grp='armF'); c.add('Claw shade',52.1,R('handF'),'#9a84c8',unary_union([rim(k,-6,0) for k in cl]),grp='armF'); return c
def tee(c,shirt,bottom,sk,collar=None):
    t=SUIT.union(SUITB).intersection(box(0,0,2000,1052)); t=t.union(box(436,850,860,900).intersection(SUIT.convex_hull)); c.add('Shirt',42,rig.w_body,shirt,t); s=shoulders(c,shirt); 
    allg=t.union(s); c.add('Shirt shade',42.4,rig.w_body,mix(shirt,'#5a1020',.35),path([(700,600,1),(960,600,1),(960,1100,1),(690,1100,1),(728,860)]),clip=allg,a=.6); c.add('Shirt hem',42.5,rig.w_body,mix(shirt,'#5a1020',.45),stroke([(400,1034),(640,1038),(930,1034)],6),clip=t); c.add('Shirt rim',42.6,rig.w_body,mix(shirt,'#fff0c0',.55),rim(allg,12,0),clip=box(300,640,480,1052),a=.85)
    c.add('Shirt folds',42.7,rig.w_body,mix(shirt,'#5a1020',.4),unary_union([stroke([(690,960),(620,985),(560,980)],4,3,9),stroke([(470,1000),(520,975)],4,3,8)]))
    neck(c,sk); co=stroke([(474,632),(560,672),(650,634)],18,18,20); c.add('Collar',56.5,R('chest'),collar or mix(shirt,'#5a1020',.35),co)
def amani():
    c=base('amani','AMANI','Puff Power','fire',('#ff9a3a','#fff0c0')); sk='#a8683f'; den='#3f5f92'; sh='#f0953a'
    pants(c,den,'#2c4470',rimc='#9ab8dc',band=True,bandc='#9ab8dc'); c.add('Pocket',40.7,WF,'#24375c',unary_union([stroke([(600,1075),(640,1130),(720,1130)],5,5,7),stroke([(560,1085),(556,1130)],5)]),clip=SUIT); c.add('Knee patch',30.3,WB,sh,rnd(diamond(490,1370,44),10)); c.add('Knee stitch',30.35,WB,'#fff0c0',star4(490,1370,26,26,28,28))
    tee(c,sh,den,sk); sleeves(c,sk,rimc='#d89a68',band=False,line=mix(sk,'#2a0a08',.6),bare=True); k=[(q['g'],q) for q in c.parts]
    for s,z,S,w,gr in(('F',51,BAREF,AF,'armF'),('B',11,BAREB,AB,'armB')): g=S.buffer(12).intersection(box(0,0,2000,922)); c.add('Tee sleeve'+s,z,w,sh,g,grp=gr); c.add('Tee sleeve shade',z+.1,w,'#b85a24',(path([(790,680,1),(1000,680,1),(1000,940,1),(850,940,1),(850,850)]) if s=='F' else rim(g,-14,0)),clip=g,a=.6,grp=gr); c.add('Tee cuff',z+.2,w,'#b85a24',box(0,896,2000,904),clip=g,grp=gr)
    hands(c,sk); boots(c,'#b8382a',style='sneaker',sole='#f6efe2',wrap='#f6efe2')
    def puff(x,y,r,w,z,n): 
        g=unary_union([ell(x,y,r,r)]+[ell(x+r*math.cos(t),y+r*math.sin(t),r*.3,r*.3) for t in np.linspace(0,2*math.pi,13)[:-1]]); c.add(n,z,w,'#331a20',g); c.add(n+' rim',z+.1,w,'#6a3a3c',rim(g,12,9),a=.9); rr=random.Random(int(x)); c.add(n+' curls',z+.2,w,'#51303a',unary_union([(lambda a,b:ell(a,b,15,15).difference(ell(a+3,b+3,10,10)).intersection(box(a-20,b-20,a+20,b+3)))(x+rr.uniform(-.7,.7)*r,y+rr.uniform(-.7,.7)*r) for _ in range(12)]),clip=g)
    puff(372,150,92,R('crest'),64,'Puff left'); puff(800,190,112,R('crest'),65,'Puff right')
    c.add('Head back',66,R('head'),'#331a20',SKULL); face(c,sk,'#2a120e',mouth='#6a2418'); ear(c,sk)
    h=path([(322,340),(350,258),(430,205),(545,185),(660,202),(745,280),(768,400),(735,430),(692,385),(660,320),(600,285),(540,240),(470,280),(390,300)]); c.add('Hair cap',72,R('head'),'#331a20',h); c.add('Hair parting',72.1,R('head'),'#6a3a3c',unary_union([stroke([(540,190),(538,240)],5),stroke([(560,200),(640,225),(700,270)],4,3,7),stroke([(500,205),(430,235),(390,275)],4,3,7)]),clip=h)
    c.add('Hair ties',73,R('head'),'#ffd04a',unary_union([stroke([(384,250),(436,196)],24,24),stroke([(700,214),(752,276)],24,24)])); c.add('Sun badge',62,R('chest'),'#fff0b0',star4(560,820,50,50,56,60)); return c
def jabari():
    c=base('jabari','JABARI','Swift Runner','water',('#3fb6ff','#c8f1ff')); sk='#94593a'; gr='#5c7a48'; sh='#2f6fd8'
    def st(c,g,w,z,grp='body'): c.add('Side stripe',z,w,'#f2b632',stroke([(905,1080),(975,1260),(1040,1420),(1090,1560)],22),clip=g)
    pants(c,gr,'#3e5638',rimc='#b8cc8a',band=True,bandc='#94b070'); st(c,SUIT,WF,40.55)
    tee(c,sh,gr,sk); sleeves(c,sk,rimc='#c98a5c',band=False,line=mix(sk,'#2a0a08',.6),bare=True)
    for s,z,S,w,g_ in(('F',51,BAREF,AF,'armF'),('B',11,BAREB,AB,'armB')): g=S.buffer(12).intersection(box(0,0,2000,922)); c.add('Tee sleeve'+s,z,w,sh,g,grp=g_); c.add('Tee sleeve shade',z+.1,w,'#1c3f98',(path([(790,680,1),(1000,680,1),(1000,940,1),(850,940,1),(850,850)]) if s=='F' else rim(g,-14,0)),clip=g,a=.6,grp=g_); c.add('Tee cuff',z+.2,w,'#1c3f98',box(0,896,2000,904),clip=g,grp=g_)
    hands(c,sk); boots(c,'#2f7a44',style='sneaker',sole='#f6efe2',wrap='#f6efe2')
    af=unary_union([ell(565,245,215,130)]+[ell(565+215*math.cos(t),245+128*math.sin(t),42,42) for t in np.linspace(math.pi*.92,math.pi*2.12,13)]); w=lambda p:rig.norm({'head':1-.35*ss(260,90,p[1]),'crest':.35*ss(260,90,p[1])}); c.add('Afro',64,w,'#1c1216',af); c.add('Afro rim',64.1,w,'#4a3038',rim(af,14,10),a=.9)
    rr=random.Random(9); c.add('Afro curls',64.2,w,'#382430',unary_union([(lambda x,y:ell(x,y,15,15).difference(ell(x+3,y+3,10,10)).intersection(box(x-20,y-20,x+20,y+3)))(rr.uniform(390,750),rr.uniform(120,220)) for _ in range(20)]),clip=af)
    c.add('Head back',66,R('head'),'#1c1216',SKULL); face(c,sk,'#1e0e0a',brow='#1c1216',mouth='#54201a'); ear(c,sk)
    h=path([(322,340),(345,255),(430,195),(560,175),(690,200),(765,290),(772,400),(735,425),(694,390),(676,325),(630,296),(560,300),(480,288),(400,305)]); c.add('Hair front',72,R('head'),'#1c1216',h)
    c.add('Wave badge',62,R('chest'),'#c8f1ff',unary_union([stroke([(500,800+i*34),(535,782+i*34),(570,802+i*34),(605,784+i*34),(635,800+i*34)],5,5,13) for i in range(2)])); return c
ALL=[star_kid,mekatilili,nzinga,shaka,sango,mamiwata,anansi,amani,jabari]
