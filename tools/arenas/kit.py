"""Shared kit for the parallax backgrounds. Board units are game pixels: 1280 x 600 view, y down, feet at y=478."""
import bpy, math, random, shapely
from shapely.geometry import Polygon, box, Point, LineString
from shapely.ops import unary_union as U
from shapely import affinity as A
from geo import path, stroke, ell, curve, mix
PX=100.; W,H,HORIZON,GROUND=1280,600,440,478; PAN=int(__import__('os').environ.get('ARENA_PAN',160)) # how far the camera travels each way: 160, or 1280 for a level three screens wide
# speed: how much of the camera movement the layer follows. Width follows from it, so no pixel is painted that can't be seen.
LAYERS={'1 Sky':dict(speed=.1,depth=3),'2 Landmark':dict(speed=.4,depth=2),'3 Ground':dict(speed=1.,depth=1)}
def span(n): m=PAN*LAYERS[n]['speed']+8; return -m,W+m
def lin(h): r=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in r)+(1.,)
def P(*p): return path(p)
def poly(*p): return Polygon(p).buffer(0)
def blob(x,y,rx,ry,seed=0,n=9,j=.14,flat=0):
    R=random.Random(seed); pts=[]
    for i in range(n):
        a=i/n*math.tau; k=1+R.uniform(-j,j); yy=math.sin(a)*ry*k
        if flat and yy>0: yy*=1-flat
        pts.append((x+math.cos(a)*rx*k,y+yy))
    return path(pts)
def ridge(x0,x1,pts,base,step=9):
    """Hill or range whose top edge runs smoothly through pts, closed down to base."""
    c=curve(pts,step); return Polygon([(x0-6,base+5),(x0-6,float(c[0][1])),*[(float(a),float(b)) for a,b in c],(x1+6,float(c[-1][1])),(x1+6,base+5)]).buffer(0)
class Env:
    def __init__(s,name,title,note):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.sc=bpy.context.scene; s.sc.name=name; s.name=name; s.title=title; s.note=note; s.L={}; s.mats={}; s.nv=0
        cd=bpy.data.cameras.new('Game camera'); cd.type='ORTHO'; cd.ortho_scale=W/PX; s.cam=bpy.data.objects.new('Game camera',cd); s.sc.collection.objects.link(s.cam)
        s.cam.location=(0,-10,0); s.cam.rotation_euler=(math.pi/2,0,0); s.sc.camera=s.cam
        for n,d in LAYERS.items():
            c=bpy.data.collections.new(n); s.sc.collection.children.link(c); e=bpy.data.objects.new(n+' (parallax)',None); e.empty_display_size=.5; e.location=(0,d['depth'],0); c.objects.link(e)
            e['speed']=d['speed']; e.id_properties_ui('speed').update(min=0.,max=1.5,description='0 = fixed to the screen, 1 = moves with the fighters')
            f=e.driver_add('location',0).driver; f.type='SCRIPTED'
            for vn,ob,dp in(('cam',s.cam,'location.x'),('speed',e,'["speed"]')):
                v=f.variables.new(); v.name=vn; v.targets[0].id=ob; v.targets[0].data_path=dp
            f.expression='cam*(1-speed)'; s.L[n]=(c,e,[])
    def mat(s,nm,col,al):
        k=(nm,col,al)
        if k in s.mats: return s.mats[k]
        M=bpy.data.materials.new(nm); M.use_nodes=True; t=M.node_tree; t.nodes.clear(); N=t.nodes.new; o=N('ShaderNodeOutputMaterial'); o.location=(500,0); em=N('ShaderNodeEmission'); em.location=(100,0); out=em.outputs[0]
        if isinstance(col,tuple): # vertical gradient: (y0, colour, y1, colour, ...)
            ys,cs=col[::2],col[1::2]; tc=N('ShaderNodeTexCoord'); se=N('ShaderNodeSeparateXYZ'); mr=N('ShaderNodeMapRange'); cr=N('ShaderNodeValToRGB')
            for i,n in enumerate((tc,se,mr,cr)): n.location=(-900+i*220,0)
            t.links.new(tc.outputs['Object'],se.inputs[0]); t.links.new(se.outputs['Z'],mr.inputs[0]); mr.inputs[1].default_value=(H/2-ys[0])/PX; mr.inputs[2].default_value=(H/2-ys[-1])/PX
            t.links.new(mr.outputs[0],cr.inputs[0]); r=cr.color_ramp
            while len(r.elements)<len(ys): r.elements.new(.5)
            for e,y,c in zip(r.elements,ys,cs): e.position=(y-ys[0])/(ys[-1]-ys[0])
            for e,c in zip(r.elements,cs): e.color=lin(c)
            t.links.new(cr.outputs[0],em.inputs[0]); M.diffuse_color=lin(cs[0])
        else: em.inputs[0].default_value=lin(col); M.diffuse_color=lin(col)[:3]+(al,)
        if al<1:
            tr=N('ShaderNodeBsdfTransparent'); mx=N('ShaderNodeMixShader'); mx.location=(300,0); mx.inputs[0].default_value=al; t.links.new(tr.outputs[0],mx.inputs[1]); t.links.new(out,mx.inputs[2]); out=mx.outputs[0]
        t.links.new(out,o.inputs[0]); s.mats[k]=M; return M
    def add(s,layer,obj,col,*geoms,al=1.,clip=None):
        """Paint shapes on a layer. Later calls sit in front. obj groups shapes into one Blender object."""
        g=U([q for q in geoms if q is not None and not q.is_empty]); x0,x1=span(layer); g=g.intersection(box(x0-4,-12,x1+4,H+12 if layer[0]=='3' else HORIZON+20))
        if clip is not None: g=g.intersection(clip)
        g=g.simplify(.12)
        if g.is_empty: return g
        s.L[layer][2].append((obj,col,al,g)); return g
    def finish(s,out):
        for n,(c,e,items) in s.L.items():
            obs={}
            for i,it in enumerate(items): obs.setdefault(it[0],[]).append((i,)+it[1:])
            x0=y0=1e9; x1=y1=-1e9
            for on,ps in obs.items():
                V=[];F=[];MI=[];ms=[]
                for i,col,al,g in ps:
                    M=s.mat(f'{on}: '+(col if isinstance(col,str) else 'gradient'),col,al)
                    if M not in ms: ms.append(M)
                    b=g.bounds if on!='Floor' else(0,HORIZON,W,H); x0,y0,x1,y1=min(x0,b[0]),min(y0,b[1]),max(x1,b[2]),max(y1,b[3])
                    for q in(g.geoms if hasattr(g,'geoms') else[g]):
                        if q.geom_type!='Polygon' or q.area<.3: continue
                        ix={}
                        for tri in shapely.constrained_delaunay_triangles(q).geoms:
                            t=[]
                            for p in list(tri.exterior.coords)[:3]:
                                if p not in ix: ix[p]=len(V); V.append(((p[0]-W/2)/PX,-i*.004,(H/2-p[1])/PX))
                                t.append(ix[p])
                            a,b_,c_=(V[j] for j in t)
                            if (b_[0]-a[0])*(c_[2]-a[2])-(b_[2]-a[2])*(c_[0]-a[0])<0: t.reverse()
                            F.append(t); MI.append(ms.index(M))
                me=bpy.data.meshes.new(on); me.from_pydata(V,[],F); s.nv+=len(V)
                for M in ms: me.materials.append(M)
                me.polygons.foreach_set('material_index',MI); o=bpy.data.objects.new(on,me); c.objects.link(o); o.parent=e
            a,z=span(n); x0,x1,y0,y1=max(x0,a),min(x1,z),max(y0,-8),min(y1,H+8 if n[0]=='3' else HORIZON+16)
            e['bounds']=[x0,y0,x1,y1]
        # a guide at real fighter size, never rendered
        gc=bpy.data.collections.new('Fighter size guide (not rendered)'); s.sc.collection.children.link(gc); gc.hide_render=True
        for x in(470,810):
            g=U([ell(x,268,44,42),P((x-40,310),(x+40,310),(x+52,400),(x+40,GROUND),(x-40,GROUND),(x-52,400))]); q=list(g.exterior.coords)[:-1]
            me=bpy.data.meshes.new('Fighter'); me.from_pydata([((a-W/2)/PX,0,(H/2-b)/PX) for a,b in q],[],[list(range(len(q)))]); o=bpy.data.objects.new('Fighter',me); o.display_type='WIRE'; gc.objects.link(o)
        c=s.cam
        K=3 if PAN>400 else 1
        for f,x in((1,0),(1+48*K,-PAN/PX),(1+144*K,PAN/PX),(1+192*K,0)): c.location.x=x; c.keyframe_insert('location',index=0,frame=f)
        r=s.sc.render; s.sc.frame_start,s.sc.frame_end=1,192*K; r.fps=24; r.resolution_x,r.resolution_y=W,H; r.film_transparent=True; r.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in r.bl_rna.properties['engine'].enum_items else r.engine
        s.sc.view_settings.view_transform='Standard'; s.sc.cycles.samples=16; s.sc.cycles.use_denoising=False; s.sc.cycles.max_bounces=1; s.sc.cycles.transparent_max_bounces=32
        bpy.data.texts.new('READ ME').write(f'''{s.title}
{s.note}

Press Space: the camera pans across the arena and the three layers slide at their own speeds.
Layers: "1 Sky", "2 Landmark", "3 Ground", one collection each. Select a layer's (parallax) empty to change its "speed".
Shapes are flat meshes with plain colour materials, so there are no textures or lights. Recolour in the Material tab.
The view is the game's 1280 x 600 screen. Fighters stand 1.78 units below centre; the wire guide shows their size.
''')
        for scr in bpy.data.screens: # open looking through the game camera, in full colour
            for ar in scr.areas:
                for sp in ar.spaces:
                    if sp.type=='VIEW_3D':
                        sp.shading.type='MATERIAL'; sp.overlay.show_floor=sp.overlay.show_axis_x=sp.overlay.show_axis_y=False
                        if sp.region_3d: sp.region_3d.view_perspective='CAMERA'
        s.sc.frame_set(1); bpy.context.preferences.filepaths.save_version=0; bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
        print(s.name,'verts',s.nv,'mats',len(bpy.data.materials),{n:[round(v) for v in e['bounds']] for n,(c,e,i) in s.L.items()},flush=True)
def shade(g,dx,dy=0): """The side of g away from the light."""; return g.difference(A.translate(g,dx,dy))
# ---- floor: a flat playing plane, then a front step carrying a woven border
def border(kind,x0,x1,y0,y1):
    m=(y0+y1)/2; h=y1-y0; T=[]; x=x0-60
    def z(x,w,t,lo=y0,hi=y1): return poly((x,hi),(x+w/2,lo),(x+w,hi),(x+w-t,hi),(x+w/2,lo+t*1.3),(x+t,hi))
    def dia(x,r,ry=None): ry=ry or r; return poly((x-r,m),(x,m-ry),(x+r,m),(x,m+ry))
    while x<x1+60:
        if kind=='beads': T+=[poly((x,y1),(x+20,y0),(x+40,y1)).difference(poly((x+12,y1),(x+20,y0+h*.55),(x+28,y1))),ell(x+40,y0+5,4,4)]; x+=40
        elif kind=='basket': T+=[z(x,56,9),z(x+14,28,6,m,y1)]; x+=56
        elif kind=='door': T+=[ell(x,m,h/2,h/2).difference(ell(x,m,h/2-4,h/2-4)),*[A.rotate(ell(x,m-h*.22,3,h*.17),k*60,origin=(x,m)) for k in range(6)],dia(x+h*.95,h*.2,h*.4)]; x+=h*1.9
        elif kind=='kiondo': T+=[box(x,y0,x+72,y0+4),box(x,y1-4,x+72,y1),dia(x+18,13,h*.28),dia(x+54,13,h*.28).difference(dia(x+54,6,h*.13))]; x+=72
        elif kind=='nubia': T+=[poly((x,y1),(x+26,y0),(x+52,y1)).difference(poly((x+9,y1-4),(x+26,y0+9),(x+43,y1-4))),poly((x+18,y1-4),(x+26,m+2),(x+34,y1-4)),poly((x+34,y0),(x+70,y0),(x+52,m-1))]; x+=52
        elif kind=='kuba': d=dia(x,34,h/2); T+=[d.difference(dia(x,25,h/2-6)),dia(x,16,h/2-12).difference(dia(x,7,3)),dia(x+34,8,h*.12),box(x+31,y0,x+37,y0+6),box(x+31,y1-6,x+37,y1)]; x+=68
        elif kind=='chevron': T+=[z(x,44,8,y0,m+3),z(x,44,8,m-3,y1)]; x+=44
    return U(T).intersection(box(x0,y0,x1,y1))
def floor(E,top,line,front,pat,kind,edge=None,y=HORIZON,step=540):
    n='3 Ground'; x0,x1=span(n)
    E.add(n,'Floor',top,edge if edge is not None else box(x0-4,y-4,x1+4,H+12))
    R=random.Random(E.name); f=ridge(x0-80,x1+80,[(x,step+R.uniform(-3,3)) for x in range(int(x0)-80,int(x1)+90,80)],H+12)
    E.add(n,'Front step',line,A.translate(f,0,-6)); E.add(n,'Front step',front,f); E.add(n,'Woven border',pat,border(kind,x0,x1,step+17,step+47))
def dashes(E,col,y0,y1,n,seed,wmin=30,wmax=120,h=3.2,gap=None):
    x0,x1=span('3 Ground'); R=random.Random(seed); T=[]
    for i in range(n):
        y=y0+(y1-y0)*(i+.5)/n; x=R.uniform(x0,x1); w=R.uniform(wmin,wmax); T.append(ell(x,y,w/2,h*(.6+.8*(y-y0)/(y1-y0))/1.4))
    E.add('3 Ground','Floor marks',col,*T)
def tufts(E,col,y,n,seed,hmin=10,hmax=24,xs=None,lay='3 Ground',nm='Grass'):
    R=random.Random(seed); x0,x1=span(lay); T=[]
    for i in range(n):
        x=R.uniform(x0,x1) if xs is None else xs[i%len(xs)]+R.uniform(-26,26); h=R.uniform(hmin,hmax); yy=y
        for a in(-.55,-.2,.15,.5): T.append(poly((x-3+a*4,yy),(x+a*h*1.1,yy-h*(1-abs(a)*.5)),(x+3+a*4,yy)))
    E.add(lay,nm,col,*T)
