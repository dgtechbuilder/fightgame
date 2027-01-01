"""Copy finished tiles into assets/arenas and write js/arena-data.js. Run from the repo root: python3 tools/arenas/export_game.py TILES_DIR"""
import json,os,shutil,sys
src=sys.argv[1]; K=['kushaba','maji-falls','pwani-coast','mlima-pass','jangwani','msitu','kilele']
HEAD=open('js/arena-data.js').read().split('const ARENA_TILES = [')[0]; out=HEAD+'const ARENA_TILES = [\n'
for q in('full','lite'): os.makedirs(f'assets/arenas/{q}',exist_ok=True)
for k in K:
    d=json.load(open(f'{src}/{k}-wide.json')); rows=[]
    for n,l in d['layers'].items():
        T=[]
        for t in l['tiles']:
            f=t['f'].replace('-wide','')[:-5]
            for q in('full','lite'): shutil.copy(f"{src}/{q}/{t['f']}",f'assets/arenas/{q}/{f}.webp')
            T.append([f]+[round(t[a],2) for a in 'xywh']+[1 if t['opaque'] else 0])
        rows.append([n,l['speed'],T])
    out+=f'  // {k}\n  ['+',\n   '.join(json.dumps(r) for r in rows)+'],\n'
open('js/arena-data.js','w').write(out+'];\n')
