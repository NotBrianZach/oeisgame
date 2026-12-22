"""Sequencebreaker score. Run python compose.py [output dir for stereo masters]
with numpy, scipy and ffmpeg. MIDI pitches, 16 steps per bar. No samples.
Loops fold the instrument releases and hall tails back over their opening."""
from pathlib import Path
import subprocess as sp, sys, math, tempfile
import numpy as np
from scipy import signal as sg
from scipy.io import wavfile
from concurrent.futures import ProcessPoolExecutor

SR=44100
TAU=math.tau
OUT=Path(__file__).parent/'dist'/'music'
# Root in bass, followed by close-voiced keyboard tones.
harmony={
 'd':[38,53,57,60,64], 'D':[38,50,57,62,65], 'b':[34,53,57,62,65],
 'g':[31,50,53,58,62], 'G':[31,50,55,58,65], 'a':[33,52,57,60,64],
 'A':[33,52,55,61,64], 's':[33,52,57,62,64], 'f':[29,53,57,60,67],
 'c':[36,52,55,60,62], 'C':[36,55,60,64,67], 'e':[40,52,55,58,62],
 'p':[39,51,55,58,65], 'x':[38,54,57,62,64], 'B':[34,50,53,58,60]}
# id, tempo, progression, title. Upper/lower case marks alternate voicings.
cues=[
 ('garden',88,'D b f c d b g s b c d a g b s A','The Rabbit Garden'),
 ('forest',100,'g d b c g d f c b g d a b c g A','Primeval'),
 ('city',116,'d a b g D c b A g b f c d a b s','Mirror Engine'),
 ('rest',76,'b f c d g b s a b c f d g b c s','A Room Between Numbers'),
 ('stars',84,'d c b f g d b s f c d a b g e A','A Staircase of Stars'),
 ('king',128,'D p D A b g e A d b p A g b s A','Crown of Primes'),
 ('meridian',108,'a d g b a d p A b c d g b p s A','The Stolen Hour'),
 ('serpent',136,'D c g b D c b A g b d a b g s A','Tail into Teeth'),
 ('won',88,'b c x x','Q.E.D.'),
 ('lost',80,'g d','Loose Ends')]
# Each group is one bar. Commas sustain silence between phrases.
# The opening seven pitches spell degrees 1 1 2 3 5 8 13 (last folded).
themes={
'garden':[
'0:62 2:62 3:64 4:65 7:69 10:74','0:70 6:69 8:65 12:62',
'2:60 4:65 7:67 10:69 14:72','0:67 8:64 14:60',
'0:62 2:62 3:64 4:65 7:69 10:74','0:70 5:69 7:65 10:74 14:72',
'0:70 4:69 6:67 11:65','0:64 10:57 12:60',
'0:62 3:65 6:69 8:74 12:77','0:76 3:74 6:72 12:67',
'0:69 4:65 7:62 10:69 14:67','0:64 8:60 12:64',
'0:65 2:67 6:70 9:69 12:67','0:65 4:62 10:58',
'0:57 4:62 6:64 8:69 12:74','0:73 10:69'],
'forest':[
'0:67 3:70 6:74 10:77 14:74','2:69 6:65 10:62',
'0:65 2:62 6:58 11:62 14:65','0:67 6:64 12:67',
'0:67 3:70 6:74 10:77 14:79','0:77 3:74 7:72 10:69',
'2:65 5:69 8:72 12:69','0:67 10:64',
'0:70 3:69 6:65 12:62','0:67 6:65 10:62 13:60',
'0:62 3:65 6:69 9:74 12:72','0:69 6:67 11:64',
'2:65 4:69 7:70 10:74','0:76 3:74 6:72 10:67',
'0:70 4:67 6:65 10:62','0:61 8:64 14:69'],
'city':[
'0:74 3:69 6:65 8:69 12:72','0:69 6:64 12:60',
'0:62 3:65 6:69 9:70 12:74','0:67 6:70 10:65',
'0:74 3:69 6:65 8:69 12:77','0:76 3:74 6:72 12:67',
'0:70 3:69 6:65 10:62','0:61 6:64 10:69',
'0:55 3:62 8:67 12:65','0:62 6:58 12:60',
'0:65 6:69 8:67 12:65','0:64 6:60 10:67',
'0:74 3:69 6:65 8:69 12:72','0:76 6:72 12:69',
'0:77 3:74 6:69 10:70 12:74','0:69 8:64 12:62'],
'rest':[
'2:65 5:69 8:74','4:72 10:69','2:67 6:64 9:60','0:62',
'4:58 7:62 10:65','0:69 8:65 12:62','4:57 9:62','0:60 10:64',
'0:65 2:69 5:74 10:77','0:76 5:74 8:72','4:69 10:67','0:65 8:62',
'2:58 5:62 8:67','4:65 10:62','0:60 8:55 11:60','0:57'],
'stars':[
'0:69 7:72 12:74','4:76 10:72','0:70 7:69 10:65','0:60 8:65',
'0:67 5:70 8:74 13:77','0:74 10:69','0:65 5:69 8:70 13:74','0:69',
'2:72 5:77 8:81','0:79 7:76 10:72','0:74 8:69 13:65','0:64 8:60',
'0:62 4:65 7:69 10:74','0:70 7:67 11:65','0:64 6:62 10:58','0:61 10:64'],
'king':[
'0:62 2:62 3:64 5:65 8:69 12:74','0:75 6:70 10:67',
'0:74 4:69 7:65 10:62','0:61 7:64 12:69',
'0:70 3:74 6:77 12:74','0:79 6:77 10:74 13:70',
'0:67 3:70 6:76 11:74','0:73 8:69',
'0:50 3:57 6:62 10:65','0:58 3:65 6:70 10:69',
'0:67 3:63 6:58 12:63','0:64 6:61 10:57',
'0:67 3:70 6:74 10:79','0:77 3:74 6:70 10:77',
'0:76 3:74 6:69 10:74','0:73 6:69 10:61 14:64'],
'meridian':[
'0:69 3:72 6:76 10:72','0:74 6:69 11:65',
'0:67 5:70 8:74 13:77','0:74 8:70 13:65',
'0:69 3:72 6:76 10:79','0:77 5:76 8:74 13:69',
'0:70 3:67 6:63 12:67','0:64 6:61 11:57',
'0:58 3:62 6:65 10:69','0:67 6:64 11:60',
'0:62 5:65 8:69 13:72','0:70 8:67 13:65',
'0:74 3:77 6:81 10:77','0:79 6:75 11:70',
'0:69 3:74 6:76 10:74','0:73 8:69 12:64'],
'serpent':[
'0:62 3:69 5:74 8:77 13:74','0:76 3:72 8:67 13:64',
'0:67 3:70 8:74 13:79','0:77 5:74 8:70',
'0:62 3:69 5:74 8:77 13:81','0:79 3:76 8:72 13:67',
'0:70 3:69 5:65 8:62 13:58','0:61 5:64 8:69',
'0:67 5:70 8:74','0:77 5:74 8:69',
'0:74 3:72 5:69 8:65 13:62','0:64 5:67 8:69',
'0:70 3:74 5:77 8:81 13:77','0:79 3:74 8:70 13:67',
'0:69 3:74 5:76 8:81 13:79','0:76 3:73 8:69 13:61'],
'won':['0:62 2:62 3:64 4:65 7:69 10:74','0:76 4:79 8:84 12:79','0:81 4:78 8:74',''],
'lost':['0:67 4:65 8:58 12:60','0:62']}

def filt(y,hz,kind='low',n=2):
 return sg.sosfilt(sg.butter(n,hz,kind,fs=SR,output='sos'),y).astype('f')

def clock(d):
 return np.arange(round(d*SR),dtype='f')/SR

def make_voice(name,pitch,d,rng):
 f=440*2**((pitch-69)/12)
 rel={'bed':1.1,'bow':.48,'bass':.16,'wire':.54,'flute':.36,'chime':1.7,'harp':.73,'felt':1.23}[name]
 t=clock(d+rel)
 phase=t*(TAU*f)
 end=np.maximum(t-d,0)
 off=np.exp(-6*end/rel)
 if name in ('felt','harp','chime','wire'):
  # A struck tine, two slightly mistuned piano strings, or a plucked string.
  specs={'felt':[(1,1), (2.0005,.41),(3.002,.22),(4.008,.08),(5.016,.086),(6.03,.041)],
   'chime':[(1,1),(2.007,.32),(3.015,.14),(4.15,.072),(6.16,.063),(8.42,.054)],
   'harp':[(1,.9),(2,.48),(3,.42),(4,.09),(5,.18),(6,.08),(7,.055),(9,.045)],
   'wire':[(1,1),(2,.53),(3,.35),(4,.22),(5,.13),(6,.11),(7,.09),(9,.081),(11,.056)]}
  rate={'chime':1.38,'felt':1.55,'harp':3.8,'wire':5.3}[name]
  y=0
  for k,amp in specs[name]:
   if f*k>15100:continue
   ph=k*phase
   y+=amp*np.exp(-t*rate*(k**.76))*np.sin(ph+.24*k)
  if name=='felt':y=.73*y+.29*np.sin(phase*1.002+.1)*np.exp(-1.75*t)
  if name=='chime':y+=.15*np.sin(phase*.997)*np.exp(-1.25*t)
  if name=='wire':y=np.tanh(1.5*y)
  y+=.082*filt(rng.standard_normal(len(t)),3500)*np.exp(-t*42)
  y*=off*(1-np.exp(-t*410))*(330/max(260,f))**.23
 elif name=='bass':
  ph=phase+.45*(1-np.exp(-t*42))
  y=np.sin(ph)+.39*np.sin(ph*2)+.12*np.sin(ph*3)
  y+=np.exp(-t*10)*(.26*np.sin(ph*4)+.23*np.sin(ph*5)+.2*np.sin(ph*7))
  y=np.tanh(y*1.31)*off*(1-np.exp(-t*220))*(.65+.35*np.exp(-t*6))
 elif name=='flute':
  ph=phase-.42*(1-np.exp(-t*48))+.2*np.sin(t*32)*(1-np.exp(-t*3))
  y=np.sin(ph)+.28*np.sin(2*ph)+.19*np.sin(3*ph)+.046*np.sin(5*ph)
  y+=.085*filt(rng.standard_normal(len(t)),[900,4300],'bandpass')
  y*=off*(1-np.exp(-t*21))*(.83+.17*np.cos(32*t))
 else:
  bowed=name=='bow'
  y=0
  for detune in [-.004,0,.0055]:
   ph=phase*(1+detune)+rng.random()*5+.145*np.sin((28+rng.random()*5)*t)
   for i in range(1,13 if bowed else 7):
    if f*i<8000:y+=np.sin(ph*i)*np.exp(-f*i/(3500 if bowed else 1700))/i**(1 if bowed else 1.2)
  y*=.56*(1-np.exp(-t*(16 if bowed else 3.6)))*off
  if bowed:y*=.78+.22*np.exp(-t*5)
 y[-225:]*=np.linspace(1,0,225)
 return y.astype('f')

def drum(name,rng):
 t=clock({'air':2.2,'roll':1.4,'bell':.39,'kick':.67,'tom':.76,'snare':.48,'hat':.19,'rim':.19}[name])
 n=rng.standard_normal(len(t))
 if name=='kick':
  y=np.sin(TAU*(49*t+2.92*(1-np.exp(-t*42))+.17*(1-np.exp(-t*690))))
  y=np.tanh(1.62*y)*np.exp(-t*8.8)+.22*filt(n,4800)*np.exp(-t*290)
 elif name=='tom':
  ph=TAU*(98*t+1.9*(1-np.exp(-t*29)))
  y=(np.sin(ph)+.48*np.sin(1.49*ph)+.29*np.sin(2.08*ph))*np.exp(-t*7)+.64*filt(n,2900)*np.exp(-t*35)
 elif name=='snare':
  y=.85*np.sin(TAU*(181*t+.8*(1-np.exp(-t*65))))*np.exp(-t*24)
  y+=.73*filt(n,[900,8000],'bandpass')*(.62+.38*np.cos(t*190))*np.exp(-t*17)
  y+=.28*filt(n,[400,2400],'bandpass')*np.exp(-t*12)
 elif name=='rim':
  y=(np.sin(t*TAU*732)+.5*np.sin(t*TAU*1190)+.5*filt(n,5000))*np.exp(-t*61)
 elif name=='hat':
  y=filt(n,[5900,13400],'bandpass')*np.exp(-t*49)
 elif name=='bell':
  y=(np.sin(1760*TAU*t)+.55*np.sin(2620*TAU*t)+.32*np.sin(4800*TAU*t))*np.exp(-t*18)
 else:
  y=filt(n,[2800,10500],'bandpass')*(1-np.exp(-t*140))*np.exp(-t*2.8)
  if name=='roll':y=y[::-1]
 y[:74]*=np.linspace(0,1,74);y[-290:]*=np.linspace(1,0,290)
 return y.astype('f')

def recaman(n):
 r=[0]
 for k in range(1,n):
  x=r[-1]-k
  r.append(x if x>0 and x not in r else r[-1]+k)
 return r

def arrange(idx,folder):
 key,bpm,seq,title=cues[idx]
 seq=seq.split()
 loop=idx<8
 rng=np.random.default_rng(8164+idx)
 n=round(SR*len(seq)*240/bpm)
 tick=n/len(seq)/16
 dur=tick/SR
 dry,room,delay=np.zeros((3,2,n+SR*6),dtype='f')
 cache={}
 def emit(y,step,vol,pan,wet,echo=0):
  i=max(0,round(tick*step))
  stop=i+len(y)
  for ch,sign in [(0,-1),(1,1)]:
   z=y*(vol*math.sqrt(.5+sign*pan*.5))
   dry[ch,i:stop]+=z
   if wet:room[ch,i:stop]+=z*wet
   if echo:delay[ch,i:stop]+=z*echo
 def note(name,p,step,length,vol,pan=0,wet=.3,echo=0):
  k=name,p,length
  if k not in cache:cache[k]=make_voice(name,p,length*dur,rng)
  emit(cache[k],step+rng.uniform(-.034,.034),vol*rng.uniform(.94,1.05),pan,wet,echo)
 drums={k:drum(k,rng) for k in ['kick','snare','tom','hat','rim','air','roll','bell']}
 def beat(name,step,vol,pan=0):
  wet={'kick':.04,'snare':.33,'tom':.38,'rim':.5}.get(name,.25)
  emit(drums[name],step,vol*rng.uniform(.95,1.04),pan,wet)
 boss=idx in (5,6,7)
 calm=key in ('rest','lost')
 bright=key in ('city','king','serpent')
 leaps=recaman(128)
 for bar,chord in enumerate(seq):
  st=bar*16
  root,*v=harmony[chord]
  part=bar//4
  high=part in (1,3)
  # A canopy of bowed fifths. Leave space for the lead in the middle eight.
  for i,p in enumerate(v):
   note('bed',p,st,15.5,.087 if high or calm else .069,[-.65,.37,-.29,.68][i],.55)
   if high and i in (1,2) and not bright:note('bed',p+12,st+.4,14,.044,.58-i*.54,.58)
  if key=='won' and bar==3:continue
  if loop and bar in (4,12):
   beat('roll',st-1.4/dur,.078 if calm else .155,.22)
   beat('air',st,.065 if calm else .15,-.24)
  if bar==0 and not calm:beat('air',st,.105,.31)
  if bright and bar not in (8,9):
   for j in ([0,3,6,8,11,14] if key!='serpent' else [0,3,5,8,10,13]):
    note('bass',root+(12 if j in (6,10,14) else 0),st+j,1.66,.34 if j%8==0 else .235,0,.07)
    if boss:note('bow',root+12,st+j,1.19,.123,-.27,.27)
  else:
   note('bass',root,st,13 if calm else 9,.185 if calm else .28,0,.08)
   if loop and not calm:note('bass',root+(12 if bar%2 else 0),st+10,4,.205,0,.08)
  arp=[v[0],v[1],v[2],v[3],v[1]+12,v[2]+12,v[3]+12]
  # Each movement has a different pulse generator.
  if key=='forest':
   for i,j in enumerate((2,3,5,7,11,13)):
    note('harp',arp[[0,2,1,4,3,2][i]],st+j,2.7,.128 if i%2 else .168,(-1)**i*.43,.34,.18)
  elif key=='city':
   for j in range(8):
    parity=(bar*8+j).bit_count()%2
    note('wire',v[j%2+parity*2]+12,st+2*j,1.43,.103+parity*.022,.49 if parity else -.49,.22,.115)
    if high or j%2==0:beat('rim' if parity else 'hat',st+2*j,.065 if parity else .11,.4 if parity else -.4)
  elif key in ('rest','garden','won'):
   order=[0,1,2,3,5,4,3,1] if bar%2==0 else [0,2,3,4,2,3,1,2]
   for i,j in enumerate(order):
    if (calm or part==2) and i in (1,4,6):continue
    note('felt' if calm else 'harp',arp[j],st+2*i,4,.127 if calm else .129,-.45+.11*i,.47,.13)
   if bar in (3,7,11,15) and loop:
    for i,j in enumerate([0,1,1,2,3,5]):note('chime',arp[j]+12,st+8+i,3,.077,.42,.55,.24)
  elif key=='stars':
   for i,j in enumerate((0,1,3,6,10,15)):
    note('chime',arp[[2,3,4,5,3,2][i]]+12,st+j,5,.122 if i in (0,3,5) else .093,math.sin(i*2.1)*.72,.72,.29)
  elif key=='king':
   for i,j in enumerate((2,3,5,7,11,13)):
    beat('tom' if j in (3,7,13) else 'rim',st+j,.205 if j in (3,7,13) else .11,(-1)**i*.32)
    note('wire',arp[[0,1,3,2,5,4][i]],st+j,1.75,.16,.45,.21,.09)
  elif key=='meridian':
   for j,k in enumerate(leaps[bar*8:bar*8+8]):
    note('chime',arp[k%7]+12,st+2*j,4,.108,(-1)**j*.62,.46,.22)
    if k<leaps[bar*8+j-1]:beat('rim',st+2*j,.115,.33)
  elif key=='serpent':
   for i,j in enumerate((0,3,8)):
    beat('tom',st+j,.265,.26*(i-1))
    for k in range((3,5,8)[i]):
     note('wire',arp[(k+i)%4]+12,st+j+k,.78,.104 if k==0 else .061,.44*(-1)**i,.26,.13)
  if key=='lost':
   note('felt',root+12,st,12,.26,-.28,.5)
  phrase=themes[key][bar].split()
  voice=['felt','flute','wire','felt','flute','bow','felt','bow','chime','felt'][idx]
  for i,token in enumerate(phrase):
   pos,p=map(int,token.split(':'))
   span=(int(phrase[i+1].split(':')[0]) if i+1<len(phrase) else 16)-pos
   if key=='won' and bar==2 and pos==8:span=16
   t=st+pos
   level={'bow':.235,'wire':.28,'flute':.21,'felt':.324,'chime':.214}[voice]
   note(voice,p,t,span*.91,level*(1 if i==0 else .92),-.04,.52,.25)
   if voice=='bow':note('wire',p-12,t,span*.84,.178,.28,.29,.12)
   if (high or key=='won') and p<78:note('chime',p+12,t,3,.085,.32,.59,.25)
   if key=='city':note('bow',p-12,t,span*.81,.13,-.12,.45)
   if key=='won':note('felt',p-12,t,span,.29,-.14,.52)
  if part==2 or high:
   for j,p in [(0,v[0]),(8,v[1])]:
    note('bow',p,j+st,6.9,.095 if not calm else .053,-.46,.4)
  if not loop or calm:continue
  if key in ('garden','stars') and bar<4:continue
  if bar in (8,9) and key!='forest':continue
  strong=bright or key=='meridian'
  last=bar%4==3
  if strong:pattern=[0,6,8,11] if bar%2==0 else [0,3,6,10]
  elif key=='forest':pattern=[0,7,10]
  else:pattern=[0,10]
  for j in pattern:beat('kick',st+j,.515 if strong else .36)
  for j in ([4,12] if strong else [8]):
   beat('snare',st+j,.374 if strong else .223,.04)
   if key=='forest':beat('rim',st+j,.22,-.23)
  for j in range(2,16,2):
   beat('hat',st+j+(.075 if j%4 else 0),(.142 if j%4 else .081)*(1 if strong else .67),.39*(-1)**bar)
  if key in ('forest','meridian','stars'):
   for j in ([3,6,13] if not last else [3,6,11,13,14]):
    beat('tom',st+j,.145 if key=='stars' else .202,-.29)
  if last and strong:
   for j in (13,14,15):beat('snare' if j==15 else 'tom',st+j,.14+.044*(j-13),.24*(j-14))
 # Dynamics across the four phrases.
 if loop:
  envelope=np.interp(np.arange(n),np.linspace(0,n,9),[.92,.96,1.03,1.09,.83,.86,1.1,1.14,.92]).astype('f')
  for bus in (dry,delay,room):
   bus[:,:n]*=envelope
   bus[:,n:]*=.92
 # Dotted eighth stereo delay, early reflections and an independent diffuse hall.
 for i in (1,2,3):
  lag=round(3*tick*i)
  dry[:,lag:]+=delay[::-1 if i%2 else 1,:-lag]*.49**(i-1)
 room+=.54*delay
 for chan in (0,1):
  t=clock(3.2)
  ir=filt(rng.normal(size=len(t))*np.exp(-t*2.29),[215,6900],'bandpass')
  ir[:1000]=0
  ir*=.84/np.linalg.norm(ir)
  for dt in (.034,.047,.079,.103):ir[round(SR*(dt+rng.uniform(-.003,.003)))]+=.229
  rev=sg.fftconvolve(.71*room[chan]+.29*room[1-chan],ir)[:dry.shape[1]]
  dry[chan]+=rev
  dry[chan]=filt(dry[chan],30,'high',2)
 # In the listening edition, let the actual tail ring across the next entrance.
 if loop:
  energy=np.mean(dry[:,:n]**2)**.5
  tail=.89*np.tanh(dry[:,:n+SR*3]*(.165/energy))
  wavfile.write(Path(folder)/(key+'-long.wav'),SR,np.round(32766*tail.T).astype('<i2'))
  dry[:,:dry.shape[1]-n]+=dry[:,n:]
  dry=dry[:,:n]
 else:
  dry=dry[:,:n+3*SR];dry[:,-2*SR:]*=np.linspace(1,0,2*SR)
 # Gentle stereo-linked saturation, based on active-bar energy.
 energy=np.mean(dry[:,:n]**2)**.5
 dry=.89*np.tanh(dry*(.165/energy))
 master=Path(folder)/(key+'.wav')
 wavfile.write(master,SR,np.round(32766*dry.T).astype('<i2'))
 print(key,round(n/SR,2),'s',round(float(abs(dry).max()),3),'peak',flush=True)
 encode(master,OUT/(key+'.mp3'),title,'128k')

def encode(source,out,title,rate):
 sp.run(['ffmpeg','-y','-v','error','-i',str(source),'-codec:a','libmp3lame','-b:a',rate,'-metadata','title='+title,'-metadata','album=Sequencebreaker','-metadata','genre=Game Soundtrack',str(out)],check=True)

def album(folder):
 # A defeat between acts leads to the rest theme. The final cadence resolves to D major.
 order=[0,1,2,9,3,4,6,5,7,8]
 level=[.88,.94,.98,.71,.80,.89,.95,1,1.03,.91]
 cursor=0
 mix=np.zeros((SR*400,2),dtype='f')
 for idx,amp in zip(order,level):
  key,bpm,seq,title=cues[idx]
  p=Path(folder)/(key+('-long' if idx<8 else '')+'.wav')
  rate,a=wavfile.read(p)
  y=a.astype('f')/32768
  if idx<8:y[-SR:]*=np.linspace(1,0,SR)[:,None]
  print('%d:%02d'%(cursor//SR//60,cursor//SR%60),title)
  mix[cursor:cursor+len(y)]+=amp*y
  cursor+=len(y)-(3*SR if idx<8 else (SR if key=='lost' else 0))
 mix=mix[:cursor]
 mix*=min(1.13,.855/np.max(np.abs(mix)))
 wavfile.write(Path(folder)/'suite.wav',SR,np.round(mix*32766).astype('<i2'))
 encode(Path(folder)/'suite.wav',Path(folder)/'Sequencebreaker.mp3','Sequencebreaker • The Observatory Suite','256k')

if __name__=='__main__':
 OUT.mkdir(exist_ok=True)
 def render(folder):
  with ProcessPoolExecutor(max_workers=3) as pool:
   list(pool.map(arrange,range(len(cues)),[folder]*len(cues)))
  album(folder)
 if len(sys.argv)>1:
  folder=Path(sys.argv[1])
  folder.mkdir(parents=True,exist_ok=True)
  render(folder)
 else:
  with tempfile.TemporaryDirectory() as folder:render(folder)
