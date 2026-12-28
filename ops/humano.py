"""Converte somente o grupo body da base HM08 CC0 em topologia indexada."""
import json,sys
vertices=[]
indices=[]
body=False
for line in open(sys.argv[1]):
    words=line.split()
    if line.startswith('g '):body=words[1]=='body'
    if line.startswith('v '):vertices.append([round(1000*float(c)) for c in words[1:4]])
    if body and line.startswith('f '):
        f=[int(x.split('/')[0])-1 for x in words[1:]]
        for i in range(2,len(f)):indices.extend([f[0],f[i-1],f[i]])
assert max(indices)<13380
with open('src/app/comunidade/hm08.json','w') as out:json.dump(dict(v=[a for p in vertices[:13380] for a in p],i=indices),out,separators=(',',':'))
