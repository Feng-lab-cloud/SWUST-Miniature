from pathlib import Path
Path('work').mkdir(exist_ok=True)
"""原创短片配乐。合成电钢琴、低音、风声、鸟鸣、雨滴和虫声。"""
import wave, numpy as np
from scipy.signal import butter,sosfilt
from pathlib import Path
import sys
stairs='stairs' in sys.argv
sr=48000; length=60 if stairs else 41; n=length*sr
rng=np.random.default_rng(42073)
t=np.arange(n)/sr; tau=2*np.pi
audio=np.zeros((n,2),dtype=np.float64)
def frequency(note):return 440*2**((note-69)/12)
def add(start,y,gain,pan):
 a=int(sr*start);k=min(n-a,len(y))
 if k<1:return
 audio[a:a+k,:]+=gain*y[:k,None]*np.sqrt([.5-pan*.48,.5+pan*.48])
def key(start,m,dur=1.9,vol=.1,pan=0,typ='piano'):
 f=frequency(m);u=np.arange(int(sr*dur))/sr;z=tau*f*u
 if typ=='pad':
  e=(1-np.exp(-3.2*u))*np.minimum(1,(dur-u)/1.25)**2
  y=e*(np.sin(z)+.34*np.sin(2.002*z)+.54*np.sin(.996*z))*.75
 elif typ=='bass':
  e=(1-np.exp(-51*u))*np.exp(-u*.87)*np.minimum(1,(dur-u)/.53)
  y=e*(np.sin(z+.63*np.exp(-u*21))+.24*np.sin(2*z)+.09*np.sin(3*z))
 elif typ=='bell':
  e=(1-np.exp(-138*u))*np.exp(-u*2.14)*np.minimum(1,(dur-u)/.6)
  y=e*(np.sin(z+.29*np.sin(z*3.004)*np.exp(-u*4))+.18*np.sin(2.005*z)+.11*np.sin(3.998*z))
 else:
  e=(1-np.exp(-96*u))*np.exp(-u*1.62)*np.minimum(1,(dur-u)/.51)
  y=e*(np.sin(z+.76*np.sin(2.001*z)*np.exp(-u*6.2))+.26*np.sin(2*z)*np.exp(-u*1.45)+.15*np.sin(z*3.007)*np.exp(-u*2.55)+.23*np.sin(z*.9988))
 add(start,y,vol,pan)
# 16 小节，从 D 大调六九和弦到 G 大七，末段回到主音。
bars=[
 (38,[54,57,62,64],[69,74,76,78]),
 (45,[52,57,61,64],[76,73,69]),
 (47,[54,59,62,66],[74,78,81,78]),
 (43,[55,59,62,66],[76,74,71]),
 (38,[54,57,62,66],[69,71,74,76]),
 (42,[54,58,61,64],[73,76,78]),
 (47,[54,59,62,66],[78,81,83,81]),
 (45,[52,57,61,64],[76,74,73]),
 (43,[55,59,62,66],[71,74,78]),
 (40,[52,55,59,62],[76,71]),
 (47,[54,59,62,66],[74,78,81]),
 (45,[52,57,61,64],[76,73,69]),
 (43,[55,59,62,66],[71,74,76,78]),
 (42,[54,57,61,64],[81,78,76]),
 (40,[52,55,59,62],[74,71,69]),
 (45,[52,57,61,64],[73,76,78,76]),
 (38,[54,57,62,64],[74,81,86])]
if stairs:
 # 插入八小节给舞池、连廊和换装。上台阶时回到明亮的主旋律。
 bars[12:12]=[
  (43,[55,59,62,66],[71,74,76,78]),
  (38,[54,57,62,64],[81,78,74]),
  (40,[52,55,59,62],[71,74,78,76]),
  (45,[52,57,61,64],[73,76,69]),
  (47,[54,59,62,66],[74,78,81,83]),
  (42,[54,57,61,64],[81,76]),
  (43,[55,59,62,66],[78,76,74]),
  (45,[52,57,61,64],[73,69,76])]
for i,(bass,chord,melody) in enumerate(bars):
 start=.77+2.3*i
 level=.84 if 8<=i<=11 else 1
 key(start,bass,2.61,.103*level,0,'bass')
 for j,pitch in enumerate(chord):key(start+j*.04,pitch,3.25,.019*level,(j-1.5)*.41,'pad')
 for j,k in enumerate([0,2,1,3,2,1]):
  key(start+j*.2875+.018*float(rng.random()),chord[k],1.66,.049*level*(1-j*.035),(.3 if j%2==0 else -.32),'piano')
 timing=[.01,.55,1.15,1.73] if len(melody)==4 else [.04,.87,1.46] if len(melody)==3 else [0,1.14]
 if i==len(bars)-1:timing=[0,.29,.57]
 for j,pitch in enumerate(melody):
  key(start+timing[j],pitch,2.47,.062*level,(-.18+.11*j),'bell' if i in (2,3,10,11,len(bars)-1) else 'piano')
  if j==0:key(start+timing[j]+.012,pitch-12,1.84,.027,.2)
# 模拟早期反射与轻微混响
dry=audio.copy()
for a in range(14):
 d=int(sr*(.058+.042*a+rng.uniform(.002,.029)));audio[d:]+=dry[:-d,::-1]*.136*np.exp(-a*.205)
def window(a,b,e=.45):return np.clip((t-a)/e,0,1)*np.clip((b-t)/e,0,1)
def noise(lo,hi):
 a=sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(n))
 return a/a.std()
for i in range(2):
 audio[:,i]+=noise(180,1100)*.0031*(.92+.26*np.cos(.82*t))
 audio[:,i]+=noise(2000,7500)*.0085*window(19.1,24.46,.66)
 audio[:,i]+=noise(620,4700)*.0041*window(19.1,24.46,.61)
 audio[:,i]+=noise(250,1800)*.0041*window(5.49,10.8,.9)
for at,pan in [(.4,-.42),(2.87,.7),(6.38,.4),(8.73,-.66),(11.44,-.57),(17.61,.55)]:
 f=rng.uniform(1570,2130)
 for j,(a,b) in enumerate([(1,1.62),(1.37,.94),(1.05,1.21)]):
  dur=.18 if j!=2 else .12;u=np.arange(int(sr*dur))/sr
  y=np.sin(tau*f*(a*u+(b-a)*u**2/(2*dur)))*np.sin(u/dur*np.pi)**2
  add(at+j*.164,y,.019*(1-.14*j),pan)
for at in np.arange(54.48 if stairs else 30.4,length-.5,1.69):
 pan=rng.uniform(-.8,.8)
 for j in range(4):
  u=np.arange(int(sr*.058))/sr
  y=np.sin(tau*(3690*u+1800*u*u))*np.sin(np.pi*u/.058)**2
  add(at+j*.101,y,.0053,pan)
for at in rng.uniform(19.5,23.86,43):
 u=np.arange(int(sr*.07))/sr
 f=rng.uniform(700,1800)
 y=np.sin(tau*f*(u-2*u*u))*np.sin(np.pi*u/.07)*np.exp(-u*42)
 add(at,y,.008,rng.uniform(-1,1))
if stairs:
 for at in np.arange(47.23,52.45,.386):
  u=np.arange(int(sr*.11))/sr
  y=(rng.standard_normal(len(u))*np.sin(tau*208*u)*.38+np.sin(tau*(153*u-284*u*u)))*np.exp(-u*53)
  add(at,y,.016,rng.uniform(-.12,.12))
audio*=window(0,length,.65)[:,None]
audio*=np.clip((length-t)/1.63,0,1)[:,None]
audio=np.tanh(audio*2.05)*.88
print('peak',float(abs(audio).max()),'rms',float(np.sqrt(np.mean(audio**2))))
with wave.open('work/stepscore.wav' if stairs else 'work/score.wav','wb') as f:
 f.setparams((2,2,sr,n,'NONE',''))
 f.writeframes((audio*32767).astype('<i2').tobytes())


