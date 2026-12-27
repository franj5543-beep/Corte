import os,json,glob
B='site/models/';D=B+'whisper-base/';o={'model':'whisper-base','files':[],'total':0}
for f in sorted(glob.glob('big/*.onnx')):
    d=open(f,'rb').read();n=os.path.basename(f);ps=[]
    for i in range(0,len(d),20_000_000):
        p=f'whisper-base/{n[:7]}-{i//20_000_000}.bin';open(B+p,'wb').write(d[i:i+20_000_000]);ps.append(p)
    o['whisper-base/onnx/'+n]={'size':len(d),'parts':ps};o['total']+=len(d)
o['files']=['whisper-base/'+f for f in os.listdir(D) if f.endswith('.json')]
json.dump(o,open(B+'parts.json','w'))
