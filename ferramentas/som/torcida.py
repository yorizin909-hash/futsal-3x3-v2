import numpy as np, wave, subprocess, sys, os
exec(open('sintetiza.py').read().split("if parte=='burburinho':")[0].replace("parte=sys.argv[1]","parte=''"))
R='originais/'; rng=np.random.default_rng(11)
def le(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; x=np.frombuffer(b,'<f4').astype(np.float32).copy(); x-=x.mean(); X=np.fft.rfft(x); fr=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(70/np.maximum(fr,1))**4); x=np.fft.irfft(X,len(x)).astype(np.float32); return x/np.sqrt((x**2).mean())*.12
def leS(n):
    w=wave.open(n+'.wav'); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,w.getnchannels()).T/32768; return x.astype(np.float32)/np.sqrt((x**2).mean())*.12
C={k:le(R+k+'.flac') for k in ['crowd%02d'%i for i in range(1,18)]+['snd','rave','tux_crowdcheer','tux_crowdboo','tux_crowdooh']}
def tom(x,r): return np.interp(np.arange(int(len(x)/r))*r,np.arange(len(x)),x).astype(np.float32)
def graos(n,fontes,pesos,q,dmin=1.2,dmax=2.6):   # tapete continuo feito de pedacos sobrepostos das gravacoes
    B=np.zeros((2,n),np.float32); pesos=np.array(pesos)/sum(pesos)
    for i in range(q):
        x=C[fontes[rng.choice(len(fontes),p=pesos)]]; x=tom(x,rng.uniform(.93,1.07)); d=int(min(rng.uniform(dmin,dmax)*SR,len(x)*.9)); a=rng.integers(0,len(x)-d); g=x[a:a+d]*np.hanning(d); poe(B,g.astype(np.float32),(i+rng.uniform(0,1))*n/q,1)
    return B
nor=lambda B: B/np.sqrt((B**2).mean())*.12
def mistura(nome,B,rt,mix,pico,circ=True): salva(nome,laco(sala(B,rt,mix)) if circ else sala(B,rt,mix,False),pico)
# tapete e agitacao
n=12*SR; mistura('burburinho',nor(graos(n,['rave','snd','crowd12','crowd11','tux_crowdcheer'],[5,2,2,1,1],90))+.22*leS('s_burb')[:,int(.4*SR):int(.4*SR)+n],1.6,.45,.6)
n=11*SR; mistura('animada',nor(graos(n,['snd','tux_crowdcheer','crowd11','crowd12','rave'],[5,5,3,2,1],110))+.38*leS('s_anim')[:,int(.4*SR):int(.4*SR)+n],1.5,.4,.8)
# cantos e bateria: a gravacao inteira em repeticao, com emenda curta e uma segunda fileira de vozes ao lado
def canto(nome,k,vol=1):
    x=C[k]; c=int(.03*SR); L=len(x)-c; y=x[:L].copy(); f=np.linspace(0,1,c); y[:c]=x[:c]*np.sqrt(f)+x[L:]*np.sqrt(1-f); B=np.stack([y,y])*.9
    for ch in (0,1): B[ch]+=.55*np.roll(y,int(rng.uniform(.011,.034)*SR)); B[ch]+=.3*np.roll(y,int(rng.uniform(.04,.06)*SR))
    rep=1
    while B.shape[1]*rep<9*SR: rep+=1
    B=np.tile(B,(1,rep)); mistura(nome,B,1.5,.34,.8); print('   laco',B.shape[1]/SR)
for i,k in enumerate(['crowd05','crowd14','crowd08','crowd09','crowd16','crowd13']): canto('canto%d'%(i+1),k)
canto('bateria','crowd07')
# gritos
def env2(n,p): return np.interp(np.arange(n)/SR,*zip(*p)).astype(np.float32)
def reac(nome,D,camadas,rt,mix,pico=.9):
    n=int(D*SR); B=np.zeros((2,n),np.float32)
    for x,ini,g,e in camadas:
        x=np.stack([x,np.roll(x,400)]) if x.ndim==1 else x; m=min(x.shape[1],n-int(ini*SR)); s=x[:,:m]*g
        if e is not None: s=s*env2(m,e)
        B[:,int(ini*SR):int(ini*SR)+m]+=s
    mistura(nome,B,rt,mix,pico,False)
ex=[(0,0),(.12,1.3),(1.5,1),(9,1)]; cheer=C['tux_crowdcheer']; snd=C['snd']; mult=nor(graos(9*SR,['snd','tux_crowdcheer','crowd11'],[4,5,2],120,1,2.2))
reac('gol',8.6,[(mult,0,1.25,[(0,0),(.10,1.25),(2.5,1.05),(5.5,.7),(8.6,0)]),(cheer,.02,1.0,[(0,.6),(.1,1),(5,.8),(6.2,0)]),(tom(snd,.94),.0,1.1,[(0,0),(.08,1),(3,0)]),(tom(snd,1.06),1.1,.8,[(0,0),(.4,1),(3,0)]),(leS('s_gol'),0,.62,None)],1.7,.38)
ooh=C['tux_crowdooh']; reac('quase',2.6,[(tom(ooh,1.0),0,1.0,None),(tom(ooh,.93),.05,.85,None),(tom(ooh,1.08),.03,.7,None),(tom(ooh,.86),.09,.6,None),(tom(snd,.9),0,.45,[(0,0),(.15,1),(1,.5),(2.4,0)]),(leS('s_quase'),0,.75,None)],1.7,.42)
boo=C['tux_crowdboo']; reac('vaia',5,[(boo,0,1.1,[(0,.7),(.3,1),(3.4,.9),(5,0)]),(tom(boo[int(2*SR):],.92),.2,.8,[(0,0),(.3,1),(3,.7),(4.6,0)]),(leS('s_vaia'),0,.35,None)],1.5,.36)
reac('ole',1.6,[(leS('s_ole'),0,1,None),(tom(snd,1.02),.12,.5,[(0,0),(.2,1),(.7,.6),(1.4,0)]),(tom(ooh,1.2),.22,.35,None)],1.5,.36)
reac('aplauso',4.5,[(leS('s_apl'),0,.8,None),(cheer,0,.8,[(0,0),(.25,1),(2,.8),(4.5,0)]),(snd,.1,.5,[(0,0),(.4,1),(3,0)])],1.4,.3)
