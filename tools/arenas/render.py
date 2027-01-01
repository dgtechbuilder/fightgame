"""python3 render.py file.blend out_dir name mode   mode: view (1280x600 frame) or layers (cropped png per layer at given px per unit)"""
import bpy,sys,json,math,time
f,out,name,mode=sys.argv[1:5]; bpy.ops.wm.open_mainfile(filepath=f); sc=bpy.context.scene; r=sc.render; r.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.use_adaptive_sampling=False; sc.cycles.pixel_filter_type='BLACKMAN_HARRIS'; sc.cycles.filter_width=1.3; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.dither_intensity=0
if mode=='view':
    sc.cycles.samples=24; sc.frame_set(int(sys.argv[5]) if len(sys.argv)>5 else 1); r.filepath=f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
else:
    s=float(sys.argv[5]); sc.cycles.samples=32; sc.frame_set(1); meta={}; cam=sc.camera; cam.animation_data_clear(); cam.location.x=0; cam.data.sensor_fit='HORIZONTAL'
    L=['1 Sky','2 Landmark','3 Ground']
    for n in L:
        for m in L: bpy.data.collections[m].hide_render=m!=n
        e=bpy.data.objects[n+' (parallax)']; x0,y0,x1,y1=e['bounds']; x0,y0=math.floor(x0/4)*4,math.floor(y0/4)*4; w,h=math.ceil((x1-x0)/4)*4,math.ceil((y1-y0)/4)*4
        r.resolution_x,r.resolution_y=round(w*s),round(h*s); cam.data.ortho_scale=max(w,h)/100 if w>=h else w/100
        bpy.context.view_layer.update(); e.animation_data_clear(); e.location.x=0; cam.location.x=(x0+w/2-640)/100; cam.location.z=(300-y0-h/2)/100
        k=n[2:].lower(); r.filepath=f'{out}/{name}-{k}.png'; bpy.ops.render.render(write_still=True); meta[k]=dict(x=x0,y=y0,w=w,h=h,speed=e['speed'])
    json.dump(meta,open(f'{out}/{name}.json','w'))
