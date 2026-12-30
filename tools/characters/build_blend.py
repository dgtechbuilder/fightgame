import sys,json,math; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy, shapely
from mathutils import Vector
import rig
from cast import ALL
OUT=sys.argv[1]; U=200.; DZ=.012
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.name='Fighters'
X=lambda x:x/U-3.25; Z=lambda y:(1850-y)/U
def lin(h):
    r=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in r)+(1.,)
# shared paint material: flat colour + a little paper grain. Change "Grain" once and every character follows.
ng=bpy.data.node_groups.new('Flat paint','ShaderNodeTree'); I=ng.interface
for n,t,d in(('Color','NodeSocketColor',(1,1,1,1)),('Alpha','NodeSocketFloat',1.),('Grain','NodeSocketFloat',.05)): I.new_socket(n,in_out='INPUT',socket_type=t).default_value=d
I.new_socket('Shader',in_out='OUTPUT',socket_type='NodeSocketShader'); N=ng.nodes; L=ng.links
gi,go=N.new('NodeGroupInput'),N.new('NodeGroupOutput'); tc=N.new('ShaderNodeTexCoord'); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=38; no.inputs['Detail'].default_value=2
a=N.new('ShaderNodeMath'); a.operation='SUBTRACT'; a.inputs[1].default_value=.5; m=N.new('ShaderNodeMath'); m.operation='MULTIPLY_ADD'; m.inputs[2].default_value=1.
em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader')
L.new(tc.outputs['Object'],no.inputs['Vector']); L.new(no.outputs[0],a.inputs[0]); L.new(a.outputs[0],m.inputs[0]); L.new(gi.outputs['Grain'],m.inputs[1])
L.new(gi.outputs['Color'],em.inputs['Color']); L.new(m.outputs[0],em.inputs['Strength']); L.new(gi.outputs['Alpha'],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(em.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],go.inputs[0])
for i,n in enumerate((gi,tc,no,a,m,em,tr,mx,go)): n.location=(i*180-800,0)
def mat(name,col,al):
    k=f'{name} {col}' + ('' if al==1 else f' a{al:.2f}')
    if k in bpy.data.materials: return bpy.data.materials[k]
    M=bpy.data.materials.new(k)
    if M.node_tree is None: M.use_nodes=True
    t=M.node_tree; t.nodes.clear(); g=t.nodes.new('ShaderNodeGroup'); g.node_tree=ng; g.inputs['Color'].default_value=lin(col); g.inputs['Alpha'].default_value=al; o=t.nodes.new('ShaderNodeOutputMaterial'); o.location=(250,0); t.links.new(g.outputs[0],o.inputs['Surface']); M.diffuse_color=lin(col)[:3]+(al,); return M
def limb(p,cx):
    g=p['grp']
    if g=='shadow': return 'Shadow'
    if p['z']>=94: return 'Effects'
    if g=='armF': return 'Weapon' if 46<=p['z']<48 else 'Near arm'
    if g=='armB': return 'Far arm'
    b=max(p['w'](cx).items(),key=lambda k:k[1])[0]
    if b[:4] in('head','eyes','hat1','hat2','cres','hair'): return 'Head and hair'
    if b in('star','cape') or p['n'].startswith(('Cape','Hood','Collar','Bead')): return 'Cloak and collar'
    if b.startswith('foot'): return 'Feet'
    return 'Outfit'
root=sc.collection; arms=[]
def add(obj,col): col.objects.link(obj); return obj
nv=0
SP=7.6
for ci,f in enumerate(ALL):
    c=f(); col=bpy.data.collections.new(c.name.title()); root.children.link(col)
    row,k=(0,ci) if ci<5 else (1,ci-5); pos=Vector(((k-2)*SP+(SP/2 if row else 0),0,-row*12.6))
    ad=bpy.data.armatures.new(c.name.title()+' rig'); ao=add(bpy.data.objects.new(c.name.title()+' rig',ad),col); ao.location=pos; ad.display_type='STICK'; ao.show_in_front=True
    bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
    for n,(par,x,y,tx,ty) in rig.BONES.items():
        e=ad.edit_bones.new(n); e.head=(X(x),0,Z(y)); e.tail=(X(tx),0,Z(ty)); e.align_roll(Vector((0,-1,0)))
        if par: e.parent=ad.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in ao.pose.bones: pb.rotation_mode='XYZ'
    ao['title']=c.title; arms.append((c,ao,col))
    groups={}
    for p in sorted(c.parts,key=lambda p:p['z']):
        q=max(p['g'],key=lambda g:g.area).representative_point(); groups.setdefault(limb(p,(q.x,q.y)),[]).append(p)
    for gn,ps in groups.items():
        V=[];F=[];MI=[];W=[];mats=[]
        for i,p in enumerate(ps):
            M=mat(p['n'],p['c'],p['a'])
            if M not in mats: mats.append(M)
            for g in p['g']:
                idx={}
                for tri in shapely.constrained_delaunay_triangles(g).geoms:
                    t=[]
                    for x,y in list(tri.exterior.coords)[:3]:
                        if (x,y) not in idx: idx[(x,y)]=len(V); V.append((X(x),-p['z']*DZ,Z(y))); W.append(p['w']((x,y)))
                        t.append(idx[(x,y)])
                    A,B,C=(V[j] for j in t)
                    if (B[0]-A[0])*(C[2]-A[2])-(B[2]-A[2])*(C[0]-A[0])<0: t.reverse()
                    F.append(t); MI.append(mats.index(M))
        me=bpy.data.meshes.new(f'{c.name.title()} {gn}'); me.from_pydata(V,[],F); nv+=len(V)
        for M in mats: me.materials.append(M)
        me.polygons.foreach_set('material_index',MI); o=add(bpy.data.objects.new(me.name,me),col); o.parent=ao
        vg={}
        for i,w in enumerate(W):
            for b,v in w.items():
                if b not in vg: vg[b]=o.vertex_groups.new(name=b)
                vg[b].add([i],v,'REPLACE')
        md=o.modifiers.new('Rig','ARMATURE'); md.object=ao
    t=bpy.data.curves.new(c.name+' label','FONT'); t.body=c.name; t.size=.62; t.align_x='CENTER'; to=add(bpy.data.objects.new(c.name.title()+' label',t),col); to.location=pos+Vector((.4,-.02,-1.02)); to.rotation_euler=(math.pi/2,0,0); t.materials.append(mat('Label','#4a2a22',1))
    cd=bpy.data.cameras.new('Cam '+c.name.title()); cd.type='ORTHO'; cd.ortho_scale=13; co=add(bpy.data.objects.new(cd.name,cd),col); co.location=pos+Vector((0,-20,4.6)); co.rotation_euler=(math.pi/2,0,0)
# ---- actions, shared by every rig
SPAR=set(rig.SPR)|{'thighF','thighB','shinF','shinB'}
A0=arms[0][1]; acts={}
def lock(b,ch): return abs(rig.BONES[b][3]-rig.BONES[b][1])>abs(rig.BONES[b][4]-rig.BONES[b][2])
for an,a in rig.ANIMS.items():
    act=bpy.data.actions.new(rig.LABEL[an]); act.use_fake_user=True; A0.animation_data_create(); A0.animation_data.action=act
    if act.slots: A0.animation_data.action_slot=act.slots[0]
    S=rig.sample(a); keyed={}
    for ch,ks in a['keys'].items():
        n='armF_u' if ch.startswith('armF.') else ch.split('.')[0]; keyed.setdefault(n,set()).update(f for f,_ in ks)
    for n in rig.NAMES: keyed.setdefault(n,{0})
    for n in SPAR: keyed[n]=set(range(0,a['n']+1,2))|{a['n']}
    keyed['shadow']=set().union(*(keyed[k] for k in('root','footF','footB')))
    if an=='jump': keyed['root']|={13,23}
    for n,fs in keyed.items():
        pb=A0.pose.bones[n]; R3=pb.bone.matrix_local.to_3x3().inverted()
        for f in sorted(fs):
            p=S[f][n]; pb.location=R3@Vector((p['x']/U,-p['z']*DZ,-p['y']/U)); pb.rotation_euler=(0,0,-math.radians(p['r'])); s=(p['sx'],p['sy']); 
            if lock(n,0): s=s[::-1]
            pb.scale=(max(s[0],1e-4),max(s[1],1e-4),1)
            for dp in('location','rotation_euler','scale'): pb.keyframe_insert(dp,frame=f,group=n)
    act.use_frame_range=True; act.frame_start=0; act.frame_end=a['n']; act.use_cyclic=a['loop']
    acts[an]=act
ORDER=[('idle',1),('walk',2),('jump',1),('attack',1),('attack',1),('special',1),('guard',1),('hurt',1),('win',1),('idle',1)]
for c,ao,col in arms:
    ad=ao.animation_data_create(); ad.action=None; tr=ad.nla_tracks.new(); tr.name='All moves'; fr=1
    for k,rep in ORDER:
        s=tr.strips.new(rig.LABEL[k],fr,acts[k]); s.action_slot=acts[k].slots[0]; s.repeat=rep; s.extrapolation='NOTHING'; s.blend_type='REPLACE'
        if c is arms[0][0]: sc.timeline_markers.new(rig.LABEL[k],frame=fr)
        fr+=rig.ANIMS[k]['n']*rep+ (0 if rig.ANIMS[k]['loop'] else 1)
    tr.strips[-1].extrapolation='HOLD_FORWARD'
sc.frame_start=1; sc.frame_end=fr-1; sc.render.fps=24
# backdrop, camera, render
bg=bpy.data.collections.new('Backdrop'); root.children.link(bg); me=bpy.data.meshes.new('Paper'); me.from_pydata([(-80,2,-60),(80,2,-60),(80,2,60),(-80,2,60)],[],[(0,1,2,3)]); me.materials.append(mat('Paper','#b39a8b',1)); add(bpy.data.objects.new('Paper',me),bg)
cd=bpy.data.cameras.new('Cam everyone'); cd.type='ORTHO'; cd.ortho_scale=47; co=add(bpy.data.objects.new('Cam everyone',cd),bg); co.location=(-.1,-30,-1.35); co.rotation_euler=(math.pi/2,0,0); sc.camera=co
r=sc.render; r.resolution_x,r.resolution_y=1920,1080; r.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in r.bl_rna.properties['engine'].enum_items else r.engine
sc.view_settings.view_transform='Standard'; sc.eevee.taa_render_samples=32; sc.cycles.samples=16; sc.cycles.use_denoising=False; sc.cycles.transparent_max_bounces=48; sc.cycles.max_bounces=1; sc.cycles.pixel_filter_type='BLACKMAN_HARRIS'
tx=bpy.data.texts.new('READ ME'); tx.write('''FIGHTERS: 2D characters in Blender
Press Space to play every move in order. Timeline markers name each move.

Characters: one collection each, all on the same skeleton. Pick a rig, go to Pose Mode, and move any bone.
Moves: Idle, Walk, Jump, Attack, Special, Guard, Hurt, Win. They are Actions shared by all nine rigs, so an edit changes everyone. Make an Action single-user to change one character.
To loop one move on one character: mute its NLA track and choose the Action in the Action Editor.
Cameras: "Cam everyone", plus one per character.
Colours: every shape has its own material. The "Flat paint" node group sets the paper grain.

"Nyota" is a placeholder name. That character is redrawn from a reference illustration signed HANI!FO; design credit to the artist.
''')
for s in bpy.data.screens: pass
bpy.context.view_layer.update(); sc.frame_set(1); bpy.ops.wm.save_as_mainfile(filepath=OUT,compress=True)
print('verts',nv,'objs',len(bpy.data.objects),'mats',len(bpy.data.materials),'end',sc.frame_end,r.engine,[ (m.name,m.frame) for m in sc.timeline_markers])
