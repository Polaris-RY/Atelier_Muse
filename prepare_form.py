"""Build the offline fitting mannequin from MakeHuman CC0 core assets (NumPy)."""
import json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests
import numpy as np

BASE='https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'
FILES=['3dobjs/base.obj','rigs/default_weights.mhw']+[
    'targets/macrodetails/'+part+'-female-young.target' for part in ('asian','caucasian','african')]

def fetch(name):
    response=requests.get(BASE+name,timeout=40)
    response.raise_for_status()
    if 'CC0' not in response.text[:1200]:
        raise ValueError('Missing CC0 license: '+name)
    return response.text

def source():
    with ThreadPoolExecutor(5) as pool:
        obj,rig,*morphs=pool.map(fetch,FILES)
    groups={};vertices=[]
    for row in obj.splitlines():
        if row.startswith('v '):vertices.append([float(n) for n in row.split()[1:4]])
        elif row.startswith('g '):group=groups.setdefault(row.split()[1],[])
        elif row.startswith('f '):group.append([int(n.split('/')[0])-1 for n in row.split()[1:]])
    vertices=np.array(vertices)
    for morph,amount in zip(morphs,[.46,.38,.16]):
        for row in morph.splitlines():
            if not row or row[0]=='#':continue
            i,*delta=row.split();vertices[int(i)]+=amount*np.array(delta,float)
    return vertices,groups,json.loads(rig)['weights']

def posed(v,g,w):
    # Rotate the A-pose down to a relaxed fashion stance, preserving hand topology.
    from scipy.spatial.transform import Rotation
    def joint(name):return v[np.unique(g['joint-l-'+name])].mean(0)
    def weights(*prefixes):
        out=np.zeros(len(v))
        for key,pairs in w.items():
            if key.startswith(prefixes):
                for i,q in pairs:out[i]+=q
        return out.clip(0,1)
    def rotate(a,b):
        axis=np.cross(a,b);s=np.linalg.norm(axis)
        return Rotation.from_rotvec(axis/s*np.arctan2(s,a@b)).as_matrix()
    arm=weights('upperarm','lowerarm','wrist','finger','metacarpal')
    fore=weights('lowerarm','wrist','finger','metacarpal')
    s,e,h=map(joint,['shoulder','elbow','hand'])
    a=rotate(e-s,np.array([.19,-1,-.04]));b=rotate(h-e,np.array([.09,-1,.18]))
    sign=np.sign(v[:,0]);v[:,0]=abs(v[:,0]);upper=(v-s)@a.T+s
    lower=(v-e)@b.T+(e-s)@a.T+s
    v+=(upper-v)*arm[:,None]+(lower-upper)*fore[:,None]
    v[:,0]*=sign
    # Narrow the standing leg separation, keeping the pelvis continuous.
    v[:,0]-=sign*np.interp(v[:,1],[-8,-4,-.4,.4],[.64,.42,.04,0])
    return arm

if __name__=='__main__':
    v,g,w=source();arm=posed(v,g,w)
    faces=np.asarray(g['body']);n=faces.max()+1
    x,y,z=v[:n].T;arm=arm[:n]
    print(f'Building mannequin: {n} vertices, {len(faces)} quads')
    payload={'v':np.column_stack((x,y,z,arm)).round(4).ravel().tolist(),'f':faces.ravel().tolist()}
    Path('form-data.js').write_text('/* MakeHuman hm08, CC0. See prepare_form.py. */\nconst formMesh='+json.dumps(payload,separators=(',',':'))+';\n',encoding='utf8')
