"""Ajusta os recursos HM08 à escala do jogo. Executar na raiz com um diretório de fontes CC0."""
import sys, json, math, zipfile, base64, array
from pathlib import Path
from math import sin,cos
p=Path(sys.argv[1])
dest=Path("src/app/comunidade")
source=json.loads((dest/"hm08.json").read_text())["v"]
base=[[v/1000 for v in source[i:i+3]] for i in range(0,len(source),3)]
N=len(base)
def packed(rows):
    a=array.array('h',(round(x) for v in rows for x in v))
    if sys.byteorder!='little':a.byteswap()
    return base64.b64encode(a.tobytes()).decode()
def target(nome):
    lines=(p/(nome+'.target')).read_text().splitlines()
    assert any('CC0' in l for l in lines)
    return {int(l.split()[0]):list(map(float,l.split()[1:4])) for l in lines if l and l[0].isdigit() and int(l.split()[0])<N}
def smooth(x,a,b):
    u=max(0,min(1,(x-a)/(b-a)))
    return u*u*(3-2*u)
def blend(a,b,w):
    return [x+(y-x)*w for x,y in zip(a,b)]
rig=json.loads((p/"default_weights.mhw").read_text())
assert rig['license']=='CC0'
# Grupos de influência do braço, antebraço e perna, por vértice.
weights=[[0.,0.,0.] for x in base]
for name,pairs in rig['weights'].items():
    grupo=0 if name.startswith('upperarm') else 1 if name.startswith(('lowerarm','wrist','finger','metacarpal')) else 2 if name.startswith(('upperleg','lowerleg','toe','foot')) else None
    if grupo is not None:
        for i,v in pairs:
            if i<N: weights[i][grupo]+=v
# Agrupar as peças por topologia; só a posição muda com o biotipo.
catalogo={'camiseta':'t_shirt_basic_tucked','solta':'crude_male_shirt','malha':'sweater_fisherman','calca':'pants_wool','bob':'bob_blunt','franja':'bob_blunt_bangs','topete':'hair_05'}
garments={}
def interpolar(row,values):
    ids,coef,offset=row
    return [sum(c*values[i][j] for i,c in zip(ids,coef)) for j in range(3)]
for pack in ['shirts01','pants01','hair01']:
    with zipfile.ZipFile(p/(pack+'.zip')) as ar:
        for name in ar.namelist():
            if not name.endswith('.mhclo'):continue
            lines=ar.read(name).decode(errors='ignore').splitlines()
            file=next((l.split()[1] for l in lines if l.startswith('obj_file ')),None)
            key=next((k for k,t in catalogo.items() if file==t+'.obj'),None)
            if not key: continue
            assert any('CC0' in l.replace('-','') for l in lines),name
            rows=[];faces=[]
            for l in lines:
                parts=l.split()
                if len(parts)==9 and parts[0].isdigit():
                    rows.append((list(map(int,parts[:3])),list(map(float,parts[3:6])),list(map(float,parts[6:]))))
            obj=ar.read(name.rsplit('/',1)[0]+'/'+file).decode().splitlines()
            for l in obj:
                if l.startswith('f '):
                    v=[int(n.split('/')[0])-1 for n in l.split()[1:]]
                    for j in range(2,len(v)):faces.append([v[0],v[j-1],v[j]])
            assert len(rows)==sum(l.startswith('v ') for l in obj)
            garments[key]=(rows,faces,pack=='hair01')
assert len(garments)==len(catalogo)
def proxy(rows,v):
    return [[a+b for a,b in zip(interpolar(row,v),row[2])] for row in rows]
def pose(pt,wt,f,strong):
    x,y,z=pt
    l=1 if x>0 else -1
    x=abs(x)
    arm=max(0,min(1,wt[0]+wt[1]))
    low=max(0,min(1,wt[1]))
    if arm>0:
        # Flexão do cotovelo e adução do braço em torno dos respectivos centros articulares.
        t=.75 if not f else .72
        y,z=blend([y,z],[3.19+(y-3.19)*cos(t)-(z-.19)*sin(t),.19+(y-3.19)*sin(t)+(z-.19)*cos(t)],low)
        t=.468-(.026 if strong else 0)
        x,y=blend([x,y],[1.92+(x-1.92)*cos(t)+(y-5.06)*sin(t),5.06-(x-1.92)*sin(t)+(y-5.06)*cos(t)],arm)
        # Palma voltada para a coxa ao relaxar os dedos.
        t=.99*arm*(1-smooth(y,-.22,2.52))
        cx=2.47 if f else 2.51
        cz=.67 if f else .86
        x,z=cx+(x-cx)*cos(t)+(z-cz)*sin(t),cz-(x-cx)*sin(t)+(z-cz)*cos(t)
        x-=arm*(.18 if not strong else .064)*(1-smooth(y,-.75,2.92))
    if y<0:x-=.083*min(7.4,-y)*smooth(-y,0,2)*(1-arm)
    return [round(x*l*1000),round(y*1000),round(z*1000)]
def skin(w):
    return round(255*max(0,min(1,w[0]+w[1]))),round(255*max(0,min(1,w[2])))
def gerar():
    body=[i for i,(_,y,_) in enumerate(base) if y<6.07]
    result={'base':{'ids':packed([[i]for i in body]),'pesos':packed([skin(weights[i]) for i in body]),'pos':[]}}
    for key,(rows,faces,hair) in garments.items():
        if hair:continue
        result[key]={'i':packed(faces),'pesos':packed([skin(interpolar(row,weights)) for row in rows]),'pos':[]}
    for sex in ['male','female']:
        m=target('caucasian-'+sex+'-young')
        for idx in range(3):
            t={}
            if idx!=1:
                for k,mag in ([('averagemuscle-minweight',.62)] if idx==0 else [('maxmuscle-averageweight',.76),('maxmuscle-maxweight',.21)]):
                    for i,d in target('universal-'+sex+'-young-'+k).items():
                        t[i]=[a+mag*b for a,b in zip(t.get(i,[0]*3),d)]
            f=sex=='female'
            def fit(i):
                x,y,z=[a+b+c for a,b,c in zip(base[i],m.get(i,[0]*3),t.get(i,[0]*3))]
                s=1.042 if f else .947
                new=[x*s,(y+8.18)*s-8.17,z*s+(-.05 if not f else -.1)]
                return blend(new,base[i],smooth(base[i][1],5.45,6.07))
            v=[fit(i) for i in range(N)]
            result['base']['pos'].append(packed([pose(v[i],weights[i],f,idx==2) for i in body]))
            for key,(rows,faces,hair) in garments.items():
                if hair:continue
                positions=[pose(pt,interpolar(row,weights),f,idx==2) for row,pt in zip(rows,proxy(rows,v))]
                result[key]['pos'].append(packed(positions))
                print(sex,idx,key,[(min(c),max(c))for c in zip(*positions)])
    return result
data=gerar()
hair={}
for key,(rows,faces,isHair) in garments.items():
    if isHair:hair[key]={'i':packed(faces),'pos':packed([[x*1000 for x in v]for v in proxy(rows,base)])}
shapes={k:packed([[i]+[1000*x for x in d] for i,d in target('head-'+name).items() if base[i][1]>5.8])for k,name in [('Quadrado','square'),('Redondo','round'),('Oval','oval'),('Coração','invertedtriangular'),('Retangular','rectangular'),('Diamante','diamond'),('Estreito','scale-horiz-decr')]}
for name,values in [('anatomia',data),('penteados',hair),('formatos',shapes)]:
    (dest/(name+'.json')).write_text(json.dumps(values,separators=(',',':'),ensure_ascii=False))
