"""Extract bounded head topology from the CC0 MakeHuman base.obj."""
import json, sys
from pathlib import Path
vertices, faces=[],[]
group=''
for line in Path(sys.argv[1]).read_text().splitlines():
    p=line.split()
    if not p: continue
    if p[0]=='v':vertices.append(tuple(map(float,p[1:4])))
    elif p[0]=='g':group=p[1]
    elif p[0]=='f' and group=='body':
        ids=[int(v.split('/')[0])-1 for v in p[1:]]
        if all(vertices[i][1]>=6.4 and abs(vertices[i][0])<1.0 for i in ids):
            faces.extend((ids[0],ids[j],ids[j+1]) for j in range(1,len(ids)-1))
ids=sorted({i for f in faces for i in f})
# Cluster tiny groups of near-coincident surface points for a mobile LOD.
groups={}
mapping={}
for i in ids:
    key=tuple(round(x/.054) for x in vertices[i])
    if key not in groups: groups[key]=[]
    groups[key].append(i)
xyz=[]
for j,group in enumerate(groups.values()):
    xyz.extend(round(1000*sum(vertices[i][axis] for i in group)/len(group)) for axis in range(3))
    mapping.update((i,j) for i in group)
tris=[]
seen=set()
for f in faces:
    face=tuple(mapping[i] for i in f)
    key=tuple(sorted(face))
    if len(set(face))!=3 or key in seen:continue
    seen.add(key);tris.extend(face)
out=Path(__file__).with_name('makehuman-head.js')
out.write_text('// MakeHuman CC0 derived head; see README.md for pinned source. Quantized 1:1000.\nexport const mhHeadPositions='+json.dumps(xyz,separators=(',',':'))+';\nexport const mhHeadTriangles='+json.dumps(tris,separators=(',',':'))+';\n')
print(len(xyz)//3,len(tris)//3,out.stat().st_size)
