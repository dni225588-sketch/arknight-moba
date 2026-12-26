"""《穹光回流》 / Return of Light. Original performance for the home screen.
No samples, MIDI, soundfonts or network requests. Synthesise with NumPy/SciPy.
py score.py <output-folder> <ffmpeg.exe>   (the build consumes return-of-light.ogg)
"""
from pathlib import Path
import sys, subprocess, json, wave
import numpy as np
from scipy import signal, fft
from functools import lru_cache

dest=Path(sys.argv[1]); dest.mkdir(exist_ok=True, parents=True)
ffmpeg=sys.argv[2]
S=44100; Q=S*5//6; N=48*4*Q
rng=np.random.default_rng(901223)
pi=np.pi
sec=lambda t:np.arange(round(t*S),dtype='f')/S
freq=lambda note:440.*2**((note-69)/12.)
def cut(x,f,kind='lowpass',order=2):
    return signal.sosfilt(signal.butter(order,f,btype=kind,fs=S,output='sos'),x).astype('f')
def ease(x):
    y=np.clip(x,0,1)
    return y*y*(3-2*y)
def wrapadd(buf,index,x):
    i=index%N; n=min(len(x),N-i)
    buf[i:i+n]+=x[:n]
    if n<len(x):buf[:len(x)-n]+=x[n:]
def stereo():return np.zeros((2,N),'f')
mix,room,reflections=stereo(),stereo(),stereo()
def send(beat,x,vol,pan=0,wet=.18,echo=0,jitter=.009):
    i=round(beat*Q+S*rng.normal(0,jitter))
    for c in range(2):
        p=(1-2*c)*pan
        y=x*(vol*np.sqrt(.5-.5*p))
        offset=i+round(18*max(p,0))
        wrapadd(mix[c],offset,y)
        if wet:wrapadd(room[c],offset,y*wet)
        if echo:wrapadd(reflections[c],offset,y*echo)
def noise(t):return rng.normal(size=len(t)).astype('f')
@lru_cache(None)
def key(note,mode):
    # Each partial decays independently. Twin unisons, soft hammer and tine.
    f=freq(note); t=sec(7.4 if mode=='felt' else 5.1)
    z=np.zeros_like(t); stiff=.000145*max(1,f/365.)
    if mode=='felt':
        partials=[(1,.94),(2,.47),(3,.235),(4,.12),(5,.105),(6,.054),(7,.038),(8,.018),(10,.016),(12,.012),(14,.008)]
        atk=.0027
    elif mode=='ice':
        partials=[(1,1),(2,.205),(2.996,.15),(4.11,.085),(5.426,.042),(6.85,.033)]
        atk=.006
    else:
        partials=[(1,1),(2,.24),(3.006,.17),(4,.06),(5.01,.022)]
        atk=.009
    phase=rng.uniform(0,2*pi)
    for h,a in partials:
        if h*f>S*.42:continue
        v=2*pi*(f*h*(1+stiff*(h*h-1))**.5)
        damp=(.48+.22*(f/360)**.5)*(1+(h-1)*.53)
        if mode=='ice':damp*=1.1
        if mode=='pluck':damp*=3.5
        e=np.exp(-t*damp)
        osc=v*t+.08*h*(1-np.exp(-t*40))+phase*h
        if mode=='felt':
            wavepart=(.57*np.sin(osc)+.26*np.sin(osc-2*pi*t*h*(.34+.0005*f))+.17*np.sin(osc+2*pi*t*h*.61))
            z+=a*e*wavepart*(.76+.24*np.exp(-t*9))
        else:z+=a*e*np.sin(osc+.34*np.exp(-t*13)*np.sin(2*pi*f*t))
    z+=(.09 if mode=='felt' else .022)*cut(noise(t),[210,3000],'bandpass')*np.exp(-t*33)
    return z*(1-np.exp(-t/atk))*ease((t[-1]-t)/.43)
def piano(b,n,v,hold=2.6,pan=None,mode='felt',echo=.19):
    a=key(n,mode); x=a[:int(min(hold+.62,7.3)*S)]
    x=x*ease((len(x)-np.arange(len(x),dtype='f'))/(.64*S))
    send(b,x,v,(n-61)*.014 if pan is None else pan,.44,echo)
@lru_cache(None)
def air(note,side,voice=0):
    # Two slightly different choirs in motion. Avoid hard attack on chord changes.
    t=sec(7.0);f=freq(note);x=np.zeros_like(t)
    for j in range(4):
        det=rng.uniform(-.0042,.0042)
        phase=2*pi*(t*f*(1+det))+.77*np.sin(2*pi*rng.uniform(.13,.35)*t+j)+rng.uniform(0,6.28)
        osc=np.sin(phase)
        for h,g in enumerate([.32,.21,.115,.082,.064,.045,.022],2):
            osc+=g*np.sin(phase*h+.21*j)
        x+=osc*.35
    x+=.06*cut(noise(t),[f*.7,f*4],'bandpass')
    return x
def pad(b,n,v,hold=4,attack=1.53,tail=1.92):
    t=sec(hold*Q/S+attack*.56+tail);e=ease(t/attack)*ease((t[-1]-t)/tail)
    for c in range(2):
        k=air(n,c)
        i=rng.integers(0,max(1,len(k)-len(t)))
        send(b-attack*.55*S/Q,k[i:i+len(t)]*e,v,-.88 if c==0 else .88,.28,0,.04)
def low(b,n,v,length):
    t=sec(length*Q/S+.7);p=2*pi*freq(n)*t
    x=(np.sin(p)+.235*np.sin(2*p+.3)+.13*np.sin(3*p+.5)+.047*np.sin(5*p))*ease(t/.11)*ease((t[-1]-t)/.8)
    send(b,x,v,0,.03,0,.003)
def bow(b,n,length,v,p):
    t=sec(length*Q/S+1.25);f=freq(n)
    env=ease(t/.86)*ease((t[-1]-t)/1.14)
    phase=2*pi*f*t+.18*np.sin(2*pi*t*4.58)*ease(t/1.4)+.41*np.sin(t*3.7)
    z=.62*np.sin(phase)+.24*np.sin(phase*2)+.085*np.sin(phase*3)+.084*np.sin(phase*4)
    z+=cut(noise(t),[700,2450],'bandpass')*.074
    send(b-.51,z*env,v,p,.55,.2)
def wash(b,n,v,p,dur=2.2):
    x=key(n,'ice')[:round(S*dur)][::-1];t=sec(dur)
    send(b-dur*S/Q,cut(x,2100)*ease(t/.72)*ease((dur-t)/.19),v,p,.68,.28)
def hush(b,v):
    t=sec(4.9);u=2.96
    env=ease(t/u)*ease((4.9-t)/(4.9-u))
    for p in [-.88,.88]:
        x=cut(noise(t),[2800,12300],'bandpass')+.8*cut(noise(t),[300,1700],'bandpass')
        send(b-u*S/Q,x*env,v,p,.27)
def pulse(b,v):
    t=sec(.91); p=2*pi*(50*t+1.25*(1-np.exp(-t*42))+.32*(1-np.exp(-t*237)))
    x=1.15*np.sin(p)*np.exp(-t*6.3)+.18*np.sin(2*p)*np.exp(-t*14)+.16*cut(noise(t),4650)*np.exp(-t*110)
    send(b,x*(1-np.exp(-t*665)),v,0,.062,0,.002)
def rim(b,v):
    t=sec(.5);x=cut(noise(t),[830,7800],'bandpass')*np.exp(-t*18)
    x+=.32*cut(noise(t),[330,1670],'bandpass')*np.exp(-t*9)
    for f,a in [(183,.37),(256,.25),(385,.10),(1045,.048)]:
        x+=a*np.sin(2*pi*t*f)*np.exp(-t*24)
    send(b,x*ease(t/.002),v,-.13,.36,.085)
def dust(b,v,pan,len_=1):
    t=sec(.39);x=cut(noise(t),[5400,13300],'bandpass')*np.exp(-t*48/len_)*ease(t/.005)
    send(b,x,v,pan,.20,.09)

# Bass and open voicings. The bass alternately resolves and stays suspended.
chords={
 'G':(31,47,50,54,57,62), 'D':(38,45,49,54,57,64),
 'F':(30,45,50,54,57,64), 'E':(28,43,50,54,59,62),
 'A':(33,45,52,54,59,61), 'B':(35,45,50,54,57,61),
 'C':(37,45,52,57,59,64), 'T':(31,45,50,55,59,64),
 'S':(33,43,50,52,57,62), 'M':(30,45,49,52,57,61),
 'L':(34,46,50,58,62,65), 'Y':(33,49,52,55,57,64),
 'R':(36,43,47,52,55,62)
}
progression=['GFBAGEBS','GFBCEGSA','BAGFEGDA','ETFBGMSA','GABFEGLS','DGFCETSA']
# A call, a quieter response, a second subject, a register change, a return.
melody=[
 [(0.25,69),(1,76),(1.75,74),(3.5,71)],[(.1,69),(2.5,66)],
 [(1.0,64),(1.5,66),(2.25,69),(3,73)],[(0,71),(2.5,64)],
 [(.5,66),(1.25,71),(2,69),(3.5,62)],[(.25,64),(2,66),(3,67)],
 [(0,66),(1.75,62),(2.5,64)],[(0,62),(2.75,57)],
 [(.25,69),(1,76),(1.75,74),(3.25,71)],[(0,69),(1,66),(2.25,64),(3.5,62)],
 [(0,61),(1,66),(2.5,69),(3,71)],[(0,73),(1.75,76),(3,71)],
 [(0,69),(1.25,66),(2,64),(3.5,59)],[(.25,62),(1,66),(2,71),(3.5,69)],
 [(.1,67),(1.5,64),(2.25,62)],[(.5,61),(2,64),(3.5,69)],
 [(0,73),(1.5,74),(2,78),(3.5,76)],[(0,73),(1,71),(2.5,69)],
 [(.25,71),(1,66),(2,62),(3.5,66)],[(.25,69),(1.5,64),(3,62)],
 [(.5,59),(1.25,64),(2.5,71),(3.5,69)],[(.25,66),(1.5,69),(2.75,74)],
 [(0,73),(1.25,69),(2,66),(3,62)],[(0,64),(2,61)],
 [(1,59),(2,66),(3.5,67)],[(.25,69),(1.75,71),(3,74)],
 [(.5,76),(1.5,69),(2.5,66)],[(1,64),(1.5,62),(3,61)],
 [(.5,59),(1,62),(3,66)],[(.25,64),(2.5,61)],
 [(0,62),(1.5,64),(2,67)],[(.5,69),(2.75,73),(3.5,76)],
 [(0,78),(1,83),(1.75,81),(3,76)],[(.5,73),(1.25,76),(2.5,71),(3.5,69)],
 [(.25,73),(1.5,74),(2,78),(3.5,76)],[(0,74),(1.75,69),(2.5,66)],
 [(.25,71),(1,78),(1.75,76),(3.25,74)],[(.25,71),(1.75,69),(3,66)],
 [(0,65),(1.25,62),(2.5,58)],[(0,62),(1.75,64),(3.25,67)],
 [(.25,69),(1,76),(1.75,74),(3.5,69)],[(0,71),(1.5,66),(3,62)],
 [(.5,64),(1.5,66),(2.25,69)],[(.25,73),(2.5,71)],
 [(.5,66),(1.5,64)],[(.25,62),(2.5,59)],
 [(.5,57),(1.5,62)],[(.25,61),(2.25,64)]
]
for bar,symbol in enumerate(''.join(progression)):
    start=4*bar;phrase=bar//8;shift=bar%8
    bass,*h=chords[symbol]
    intensity=[.67,.88,1.03,.79,1.08,.66][phrase]
    for n,a in zip(h,[.036,.042,.033,.024,.017]):pad(start,n,a*intensity)
    low(start,bass,.106*intensity,3.86)
    if 8<=bar<40 and shift not in (3,7):
        low(start+2.72,bass+12,.032,.76)
    if bar%8 in (0,2,4,6):
        piano(start+.012,bass+12,.112*intensity,3.35,-.26)
    # Rolling left hand. Every second response omits the low beat.
    events=[(.04,1),(.755,2),(1.5,3),(2.75,2),(3.25,4)] if bar%2==0 else [(.04,0),(.5,2),(1.25,3),(2.5,1),(3.5,2)]
    if bar<4 or bar>44:events=events[:3]
    for j,(delay,i) in enumerate(events):
        piano(start+delay,h[i],(.083-.008*j)*intensity*rng.uniform(.86,1.04),2.2,-.39+j*.07,echo=.16)
    # Struck theme; let the longer notes ring into each other.
    for j,(delay,n) in enumerate(melody[bar]):
        weight=[1,.84,.91,.72][j]
        vol=weight*.166*(.93 if n>=75 else 1)*rng.uniform(.93,1.04)
        if phrase==3:vol*=.82
        if bar>44:vol*=.76
        piano(start+delay,n,vol,2.05+.35*(j==0),.10+(n-69)*.013,echo=.237)
        if (j==0 and bar%2==0) or (phrase==4 and j==2):
            piano(start+delay+.014,n+12,.033,2.0,.45,'ice',.35)
        if 32<=bar<=38 and j==0:piano(start+delay+.021,n-12,.07,1.6,-.21)
    if 4<=bar<44:
        pattern=([0,2,3,1,2,4,3,2],[1,2,4,3,2,3,0,2],[3,1,4,2,1,2,3,4])[bar%3]
        for j,i in enumerate(pattern):
            if (phrase in (0,3,5) and j not in (1,4,6)) or (j in (2,5) and bar%3==0):continue
            piano(start+j*.5+.018*(j%2),h[i]+12,.043*intensity*(.76 if j%2 else 1),.55,
                  [-.49,.42,-.24,.59][j%4],'pluck',.36)
    if (bar%4==3 and bar<43):
        n=chords[''.join(progression)[bar+1]][3]+24
        wash(start+4,n,.066,.51 if shift==3 else -.47)
    if bar in (7,15,23,31,39,47):hush(start+4,.013 if bar!=47 else .006)
    if 8<=bar<24 or 28<=bar<40:
        g=.88 if phrase in (2,4) else .64
        if shift!=7:
            pulse(start,.161*g)
            if shift%2==0:pulse(start+2.78,.08*g)
            if shift in (1,5):pulse(start+1.52,.106*g)
            if shift in (3,6):pulse(start+3.5,.091*g)
            rim(start+2.016,.125*g)
            if shift==5:rim(start+3.77,.036*g)
        else:pulse(start,.126*g)
        for j in range(8):
            if j%2==0 and rng.random()<.55:continue
            if shift==7 and j>3:continue
            dust(start+.5*j+.023*(j%2),g*(.044 if j%2 else .021),.32*(-1)**(j//2),1.68 if j==3 else .78)
    if shift in (2,6) and bar<42:
        piano(start+2.71,h[3]+24,.022,2.4,-.66,'ice',.44)
    if bar%8==7:print('Scored',bar+1,flush=True)
for b,notes in [(8,[50,54,57,56,55,54,52,49]),(16,[62,61,59,57,55,54,57,59]),
                (24,[64,62,57,59,62,64,62,61]),(32,[66,64,62,57,59,57,58,55])]:
    for j,n in enumerate(notes):
        bow((b+j)*4,n,3.84,.035 if b<24 else .044,-.31)
        if j in (1,3,5,7):bow((b+j)*4+2,n+12,1.7,.014,.56)
# Signals at the edge of hearing; distant chimes reflect in opposite channels.
for beat,n,pan in [(3.35,81,-.72),(13.2,78,.67),(22.4,83,.4),(30.5,76,-.57),
                   (47.35,85,.73),(58.4,86,-.44),(91.1,81,.6),(98.6,78,-.72),
                   (105.25,81,.65),(109.5,85,-.49),(126.3,88,.55),(156.1,79,.56),
                   (164.6,83,-.63),(173.35,85,.55),(181.75,78,-.52),(188.1,76,.36)]:
    piano(beat,n,.029,2.5,pan,'ice',.46)

# Stereo tape return and a synthetic hall with early reflections. Circular
# convolution means a sustained note can cross the loop point naturally.
def circle(x,kernel):
    imp=np.zeros(N,dtype='f'); imp[:len(kernel)]=kernel
    return fft.irfft(fft.rfft(x)*fft.rfft(imp),n=N)
for c in (0,1):
    for j,d in enumerate((.754,1.493,2.255,3.014)):
        line=cut(reflections[(c+j+1)%2],4200-760*j)
        delay=round(Q*d)+c*613
        mix[c]+=np.roll(line,delay)*(.58**j)
        room[c]+=np.roll(line,delay)*(.49*.58**j)
    t=sec(5.24)
    ir=cut(noise(t),[210,6800],'bandpass')*np.exp(-t*1.57)*ease((t-.028)/.041)
    ir=ir*.68/np.sqrt(np.sum(ir*ir))
    for seconds,amount in [(.037,.31),(.053,.23),(.072,-.17),(.095,.14),(.119,-.125),(.182,.11)]:
        ir[round(S*(seconds+rng.uniform(-.006,.006)))]+=amount
    mix[c]+=circle(room[c]*.77+room[1-c]*.4,ir)
    # Sine crossfade in a low bed of air.
    wind=cut(noise(sec(161)),[400,6900],'bandpass')
    wind[:S]=wind[:S]*ease(sec(1))+wind[N:]*(1-ease(sec(1)))
    mix[c]+=wind[:N]*.0024
    mix[c]=cut(np.r_[mix[c,-S:],mix[c]],28,'highpass')[S:]
mix*=.92/np.max(abs(mix))
mix=np.tanh(mix*1.19)*.99
def put(name,m):
    with wave.open(str(dest/name),'wb') as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(S)
        f.writeframes(np.round(np.clip(m.T,-1,1)*32767).astype('<i2').tobytes())
put('loop.wav',mix)
print('Stereo, length',N/S,'peak',float(abs(mix).max()),'rms',float(np.sqrt(np.mean(mix*mix))),'seam step',mix[:,0]-mix[:,-1],flush=True)
def encode(source,output,*opts):
    subprocess.run([ffmpeg,'-loglevel','error','-y','-i',str(dest/source),*opts,'-metadata','title=穹光回流','-metadata','album=灰烬交汇 · 圣城','-metadata','artist=灰烬交汇',str(dest/output)],check=True)
encode('loop.wav','return-of-light.ogg','-c:a','libvorbis','-q:a','5.5')
mix[:,:S]*=ease(sec(1)*1.85)
mix[:,-6*S:]*=ease((6-sec(6))*.18)
put('listen.wav',mix)
encode('listen.wav','return-of-light.mp3','-c:a','libmp3lame','-b:a','256k')

