import subprocess,numpy as np
f='test/out-sync.mp4'
v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-vf','scale=2:2,fps=120','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout,np.uint8).reshape(-1,4).mean(1)
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
e=np.abs(a[:len(a)//240*240]).reshape(-1,240).max(1)
on=lambda x,t:np.flatnonzero((x[1:]>t)&(x[:-1]<=t))+1
V=on(v,128)/120;A=on(e,.08)/200;print('video',V);print('audio',A)
for t in V:print('desfase ms',round((A[np.argmin(abs(A-t))]-t)*1000))
