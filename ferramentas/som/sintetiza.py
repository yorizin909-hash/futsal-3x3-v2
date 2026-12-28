import numpy as np, sys, wave, os
SR=32000; rng=np.random.default_rng(7); parte=sys.argv[1]
V={'o':(470,840,2650),'a':(760,1250,2700),'e':(560,1850,2650),'i':(330,2150,2900),'u':(330,720,2450),'ea':(640,1650,2650)}
def formante(f,v):
    F=np.array(V[v]) if isinstance(v,str) else v; G=(1,.62,.30); B=(95,120,190); r=0
    for a,b,g in zip(F,B,G): r=r+g/(1+((f-a)/b)**2)
    return r+.012
def voz(n,f0,amp,vog,brilho=1.0,H=16):
    # f0 e amp: curvas; vog: lista [(tempo 0..1, vogal)]
    t=np.linspace(0,1,n,dtype=np.float32); fase=np.cumsum(f0)/SR*2*np.pi; s=np.zeros(n,np.float32)
    ks=np.array([k for k,_ in vog]); FF=np.stack([np.interp(t,ks,[V[v][j] for _,v in vog]) for j in range(3)])
    passo=64; idx=np.arange(0,n,passo)
    for h in range(1,H+1):
        f=f0[idx]*h; g=0
        for j,(b,gg) in enumerate(((95,1),(120,.62),(190,.30))): g=g+gg/(1+((f-FF[j][idx])/b)**2)
        g=(g+.012)*h**(-.55/brilho)*(f<SR*.46); s+=np.interp(np.arange(n),idx,g).astype(np.float32)*np.sin(fase*h+rng.uniform(0,6.28)).astype(np.float32)
    return s*amp
def suave(n,taxa):  # ruido lento, periodico
    m=max(4,int(n/SR*taxa)); p=rng.normal(0,1,m); return np.interp(np.arange(n)*m/n,np.arange(m+1),np.append(p,p[0]))
def ruido(n,f0,f1):
    X=np.fft.rfft(rng.normal(0,1,n)); f=np.fft.rfftfreq(n,1/SR); X*=1/(1+(f0/np.maximum(f,1))**4)/(1+(f/f1)**4); r=np.fft.irfft(X,n); return (r/np.abs(r).max()).astype(np.float32)
def sala(x,rt=1.7,mix=.5,circ=True,abafa=4200):  # eco de ginasio, um para cada ouvido
    n=x.shape[1]; m=int(rt*1.3*SR); N=n if circ else n+m; f=np.fft.rfftfreq(N,1/SR); out=[]
    for c in range(2):
        t=np.arange(m)/SR; ir=rng.normal(0,1,m)*np.exp(-6.9*t/rt); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum()); e=np.zeros(N)
        if circ: 
            for i in range(0,m,N): q=ir[i:i+N]; e[:len(q)]+=q
        else: e[:m]=ir
        X=np.fft.rfft(x[c],N); out.append(np.fft.irfft(X*(1-mix)+X*np.fft.rfft(e)*mix*1.5/(1+(f/abafa)**2),N)[:n if circ else N])
    return np.stack(out).astype(np.float32)
def poe(B,s,i,g=1,circ=True):
    p=rng.uniform(.15,.85); n=B.shape[1]; i=int(i)
    if circ: k=(np.arange(len(s))+i)%n; np.add.at(B[0],k,s*g*np.sqrt(1-p)); np.add.at(B[1],k,s*g*np.sqrt(p))
    else: s=s[:max(0,n-i)]; B[0,i:i+len(s)]+=s*g*np.sqrt(1-p); B[1,i:i+len(s)]+=s*g*np.sqrt(p)
def engrossa(B,vezes,circ=True):  # a mesma multidao, deslocada e um tom ao lado: enche a arquibancada
    n=B.shape[1]; o=B.copy()
    for k in range(vezes):
        r=rng.uniform(.93,1.07)
        if circ: L=int(round(n/r)); q=np.stack([np.interp(np.arange(n)*L/n,np.arange(L+1),np.append(c[(np.arange(L)*n//L)],c[0])) for c in B]); q=np.roll(q[::(-1 if k%2 else 1)],rng.integers(n),1)
        else: q=np.stack([np.interp(np.arange(n)*r,np.arange(n),c,right=0) for c in B[::(-1 if k%2 else 1)]]); d=rng.integers(0,int(.09*SR)); q=np.roll(q,d,1); q[:,:d]=0
        o+=q*.8
    return o
def pitch(alto=1): return (rng.uniform(150,235) if rng.random()<.72 else rng.uniform(255,390))*alto
def env(n,a,d): t=np.arange(n)/SR; D=n/SR; return (np.clip(t/a,0,1)*np.clip((D-t)/d,0,1)).astype(np.float32)
def apitoDedo(B,q,circ,ini=0,fim=None):  # assobio de torcedor
    for _ in range(q):
        n=int(rng.uniform(.35,1.1)*SR); t=np.linspace(0,1,n); f=rng.uniform(1700,2700)*(1+.28*np.sin(np.pi*t)*rng.choice([1,-.5])+.02*np.sin(t*60)); s=np.sin(np.cumsum(f)/SR*6.283)*env(n,.03,.12)*.3; poe(B,s.astype(np.float32),rng.uniform(ini,(fim or B.shape[1]/SR))*SR,rng.uniform(.15,.5),circ)
def palmas(B,q,circ,ini=0,fim=None,g=1):
    for _ in range(q):
        n=int(.045*SR); s=ruido(n,700,4200)*np.exp(-np.arange(n)/SR/.009); poe(B,s,rng.uniform(ini,fim or B.shape[1]/SR)*SR,g*rng.uniform(.2,1),circ)
def salva(nome,x,pico=.8,wav=False,mono=False):
    x=x-x.mean(1,keepdims=True); x=np.tanh(x/np.abs(x).max()*1.5)/np.tanh(1.5); x*=pico/np.abs(x).max(); 
    if mono: x=x.mean(0,keepdims=True); x*=pico/np.abs(x).max()
    y=(x.T*32767).astype('<i2'); w=wave.open(nome+'.wav','wb'); w.setnchannels(y.shape[1]); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes()); w.close(); rms=20*np.log10(np.sqrt((x**2).mean())); print(nome,round(x.shape[1]/SR,2),'s rms',round(float(rms),1),'dB')
def laco(x,extra=.4): e=int(extra*SR); return np.concatenate([x[:,-e:],x,x[:,:e]],1)
if parte=='burburinho':
    n=12*SR; B=np.zeros((2,n),np.float32)
    for _ in range(70):
        i=rng.uniform(0,n)
        for frase in range(3):
            d=rng.uniform(1.2,2.8); m=int(d*SR); sil=max(3,int(d*rng.uniform(3.4,5.2))); t=np.linspace(0,1,m); f0=pitch(.82)*(1+.10*np.interp(t,np.linspace(0,1,sil),rng.normal(0,1,sil))-.12*t); a=np.abs(np.sin(np.pi*sil*t+rng.uniform(0,1)))**.7*env(m,.08,.2)*(.55+.45*np.interp(t,np.linspace(0,1,sil),rng.uniform(0,1,sil))); vg=[(k/(sil-1),rng.choice(list('oaeiu'))) for k in range(sil)]; poe(B,voz(m,f0.astype(np.float32),a.astype(np.float32),vg,.9,12),i,rng.uniform(.3,1)); i+=m+rng.uniform(.2,1.4)*SR
    B=engrossa(B,6); B/=np.abs(B).max(); r=ruido(n,180,1400); B+=np.stack([r,np.roll(r,n//3)])*.10*(1+.2*suave(n,.5)); salva('burburinho',laco(sala(B,2.1,.72)),.6)
if parte=='animada':
    n=11*SR; B=np.zeros((2,n),np.float32)
    for _ in range(95):
        d=rng.uniform(.7,2.6); m=int(d*SR); t=np.linspace(0,1,m); f=pitch(1.45); f0=f*(1+.16*np.sin(np.pi*t**.7)-.10*t+.012*np.sin(2*np.pi*5.5*d*t)); v=rng.choice(['e','a','ea','o']); poe(B,voz(m,f0.astype(np.float32),env(m,.09,d*.4),[(0,rng.choice(['e','o'])),(.25,v),(1,v)],1.35),rng.uniform(0,n),rng.uniform(.35,1))
    B=engrossa(B,5); B/=np.abs(B).max(); apitoDedo(B,5,True); C=np.zeros_like(B); palmas(C,900,True); B+=C/np.abs(C).max()*.22; r=ruido(n,350,2600); B+=np.stack([r,np.roll(r,n//2)])*.10; salva('animada',laco(sala(B,1.8,.6)),.75)
BPM=112; beat=60/BPM; COMP=8; LN=int(round(COMP*4*beat*SR))
if parte=='canto':   # melodia propria, oito compassos em "o"
    B=np.zeros((2,LN),np.float32); mel=[(0,1,0),(1,.5,2),(1.5,1.5,4),(3,1,2),(4,1,4),(5,.5,5),(5.5,2,7),(8,1,7),(9,.5,5),(9.5,1.5,4),(11,1,2),(12,1,4),(13,.5,2),(13.5,2.2,0),(16,1,0),(17,.5,2),(17.5,1.5,4),(19,1,2),(20,1,4),(21,.5,5),(21.5,2,9),(24,1,7),(25,.5,5),(25.5,1.5,4),(27,1,2),(28,1,-1),(29,.5,2),(29.5,2.3,0)]
    for q in range(46):
        ton=174*2**(rng.normal(0,.35)/12)*(2 if rng.random()<.28 else 1); g=rng.uniform(.5,1); atr=rng.normal(.02,.035)
        for b,d,s in mel:
            m=int(d*beat*SR*.96); t=np.linspace(0,1,m); f0=ton*2**((s+rng.normal(0,.18))/12)*(1-.05*np.exp(-t*18)+.010*np.sin(2*np.pi*5.2*d*beat*t+q)); poe(B,voz(m,f0.astype(np.float32),env(m,.06,.09),[(0,'u'),(.12,'o'),(1,'o')],1.2,14),(b*beat+atr+rng.normal(0,.012))*SR,g)
    B=engrossa(B,0); C=B.copy()
    for k in range(4): d=int(rng.uniform(.006,.05)*SR); C+=np.roll(B[::-1] if k%2 else B,d,1)*.7
    salva('canto',laco(sala(C,1.9,.6)),.75)
if parte=='bateria':
    B=np.zeros((2,LN),np.float32); st=beat/4
    def surdo(f,d): n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*(f*t+f*.06*(1-np.exp(-t*26))))*np.exp(-t/(d*.32))+.25*ruido(n,60,500)*np.exp(-t/.012)).astype(np.float32)
    def caixa(g): n=int(.16*SR); t=np.arange(n)/SR; return ((ruido(n,900,7000)*np.exp(-t/.045)+.5*np.sin(2*np.pi*205*t)*np.exp(-t/.05))*g).astype(np.float32)
    def tamb(g): n=int(.12*SR); t=np.arange(n)/SR; return ((np.sin(2*np.pi*430*t*(1-.1*t))*np.exp(-t/.03)+.3*ruido(n,1500,6000)*np.exp(-t/.01))*g).astype(np.float32)
    for c in range(COMP):
        for b in range(4):
            for rep in range(3): poe(B,surdo(62 if b%2 else 78,.62),(c*4+b)*beat*SR+rng.normal(0,.006)*SR,.95 if b%2 else .55)
            for s in range(4):
                for rep in range(3): poe(B,caixa(rng.uniform(.8,1)),((c*4+b)*beat+s*st)*SR+rng.normal(0,.007)*SR,[.34,.16,.2,.34][s])
        for p in ([0,3,6,8,11,14] if c%2==0 else [2,4,7,10,12,15]):
            for rep in range(2): poe(B,tamb(1),(c*16+p)*st*SR+rng.normal(0,.005)*SR,.34)
        for b in (1,3):
            for rep in range(60): n=int(.04*SR); poe(B,ruido(n,700,4000)*np.exp(-np.arange(n)/SR/.009),(c*4+b)*beat*SR+rng.normal(0,.016)*SR,.05)
    salva('bateria',laco(sala(B,1.4,.42,True,5200)),.75)
def tiro(nome,D,fazer,rt=2.0,mix=.55,pico=.9): n=int(D*SR); B=np.zeros((2,n),np.float32); B=fazer(B,n); salva(nome,sala(B,rt,mix,False),pico)
if parte=='gol':
    def f(B,n):
        for _ in range(120):
            d=rng.uniform(2.2,6.2); m=int(d*SR); t=np.linspace(0,1,m); ini=abs(rng.normal(0,.13))+.02; p=pitch(1.75); f0=p*(.78+.24*np.clip(t*d/.35,0,1)-.20*t**2+.014*np.sin(2*np.pi*5.6*d*t+rng.uniform(0,6))); v=rng.choice(['o','o','o','a','e']); poe(B,voz(m,f0.astype(np.float32),env(m,.11,d*.55),[(0,'u'),(.05,v),(.8,v),(1,'a')],1.5),ini*SR,rng.uniform(.4,1),False)
        for _ in range(60): d=rng.uniform(.8,2); m=int(d*SR); t=np.linspace(0,1,m); poe(B,voz(m,(pitch(1.5)*(1+.12*np.sin(np.pi*t))).astype(np.float32),env(m,.1,d*.4),[(0,'e'),(1,'a')],1.4),rng.uniform(1.5,6)*SR,rng.uniform(.25,.6),False)
        B=engrossa(B,5,False); B/=np.abs(B).max(); apitoDedo(B,9,False,.8,7); C=np.zeros_like(B); palmas(C,1100,False,1,7.6); B+=C/np.abs(C).max()*.2; r=ruido(n,300,3000)*np.interp(np.arange(n)/SR,[0,.18,3,8.5],[0,1,.6,0]); return (B+np.stack([r,np.roll(r,900)])*.16).astype(np.float32)
    tiro('gol',8.5,f)
if parte=='quase':
    def f(B,n):
        for _ in range(110): d=rng.uniform(1,1.9); m=int(d*SR); t=np.linspace(0,1,m); poe(B,voz(m,(pitch(1.5)*(1.08-.42*t**.8)).astype(np.float32),env(m,.07,d*.7),[(0,rng.choice(['a','o'])),(.2,'u'),(1,'u')],1.15),abs(rng.normal(0,.07))*SR,rng.uniform(.4,1),False)
        return engrossa(B,5,False)
    tiro('quase',2.2,f)
if parte=='vaia':
    def f(B,n):
        for _ in range(85): d=rng.uniform(1.8,3.2); m=int(d*SR); t=np.linspace(0,1,m); poe(B,voz(m,(pitch(.92)*(1.02-.10*t+.01*np.sin(2*np.pi*5*d*t))).astype(np.float32),env(m,.3,d*.4),[(0,'u'),(1,'u')],1.05),rng.uniform(0,.7)*SR,rng.uniform(.4,1),False)
        B=engrossa(B,5,False); B/=np.abs(B).max(); apitoDedo(B,13,False,.1,3); return B
    tiro('vaia',4,f)
if parte=='ole':
    def f(B,n):
        for _ in range(100): d=rng.uniform(.75,.95); m=int(d*SR); t=np.linspace(0,1,m); a=env(m,.05,.35)*(1-.55*np.exp(-((t-.36)/.035)**2)); poe(B,voz(m,(pitch(1.35)*np.interp(t,[0,.34,.45,1],[.92,.98,1.25,1.05])).astype(np.float32),a.astype(np.float32),[(0,'o'),(.33,'o'),(.42,'ea'),(1,'e')],1.3),abs(rng.normal(0,.035))*SR,rng.uniform(.4,1),False)
        return engrossa(B,5,False)
    tiro('ole',1.2,f,1.7,.5)
if parte=='aplauso':
    def f(B,n): 
        for i in range(2600): 
            m=int(.045*SR); u=rng.beta(1.3,2.2); s=ruido(m,650+rng.uniform(0,500),3600)*np.exp(-np.arange(m)/SR/.009); poe(B,s,u*(n-m-10),rng.uniform(.2,1),False)
        return B
    tiro('aplauso',4,f,1.4,.4)
if parte=='efeitos':
    def ef(nome,D,fn,mix=.16,rt=.9,pico=.85): n=int(D*SR); t=np.arange(n)/SR; x=fn(n,t).astype(np.float32); y=sala(np.stack([x,x]),rt,mix,False)[:,:int((D+rt*.55)*SR)]; y*=np.clip((y.shape[1]-np.arange(y.shape[1]))/(.08*SR),0,1); salva(nome,y,pico,mono=True)
    baque=lambda t,f,q,d: np.sin(2*np.pi*(f*t+q*(1-np.exp(-t/.012))*.012*f))*np.exp(-t/d)
    ef('chute',.2,lambda n,t: baque(t,88,5,.045)+.75*ruido(n,500,3800)*np.exp(-t/.010)+.35*baque(t,210,3,.02))
    ef('passe',.13,lambda n,t: baque(t,135,3,.026)*.8+.5*ruido(n,600,3000)*np.exp(-t/.007),.12,.7,.6)
    ef('toque',.08,lambda n,t: baque(t,170,2,.015)*.7+.4*ruido(n,700,2600)*np.exp(-t/.005),.1,.6,.45)
    ef('quique',.16,lambda n,t: baque(t,118,2,.04)+.25*ruido(n,400,2200)*np.exp(-t/.008),.18,.9,.6)
    ef('trave',.9,lambda n,t: sum(a*np.sin(2*np.pi*f*t)*np.exp(-t/d) for f,a,d in ((412,1,.28),(1130,.6,.2),(2210,.35,.12),(3650,.2,.07)))+.5*ruido(n,800,5000)*np.exp(-t/.006),.25,1.2)
    ef('rede',.55,lambda n,t: ruido(n,900,5200)*np.interp(t,[0,.03,.12,.55],[0,1,.5,0])*(1+.6*np.sin(2*np.pi*34*t))*.8,.2,.9,.55)
    ef('luva',.16,lambda n,t: ruido(n,250,2100)*np.exp(-t/.022)+.7*baque(t,105,2,.03),.15,.8,.75)
    ef('carrinho',.6,lambda n,t: ruido(n,700,3400)*np.interp(t,[0,.08,.3,.6],[0,1,.5,0]),.15,.8,.5)
    for i,(f,d) in enumerate(((1350,.13),(1700,.10),(1120,.16))): ef('tenis%d'%(i+1),d,lambda n,t,f=f,d=d: np.sign(np.sin(2*np.pi*np.cumsum(f*(1+.25*t/d+.05*np.sin(2*np.pi*70*t)))/SR))*.3*np.sin(np.pi*t/d)**.6+np.sin(2*np.pi*np.cumsum(f*2.02*(1+.2*t/d))/SR)*.3*np.sin(np.pi*t/d),.22,.9,.4)
    def apito(dur,cortes): 
        def g(n,t): trem=.5+.5*np.sign(np.sin(2*np.pi*31*t))*.75; f=2780+90*np.sin(2*np.pi*31*t); s=np.sin(2*np.pi*np.cumsum(f)/SR)+.5*np.sin(2*np.pi*np.cumsum(f*1.17)/SR)+.18*ruido(n,2000,7000); e=np.zeros(n); 
        def h(n,t):
            f=2780+95*np.sin(2*np.pi*31*t); s=np.sin(2*np.pi*np.cumsum(f)/SR)+.5*np.sin(2*np.pi*np.cumsum(f*1.17)/SR)+.15*ruido(n,2000,7000); e=np.zeros(n)
            for a,b in cortes: e=np.maximum(e,np.clip((t-a)/.012,0,1)*np.clip((b-t)/.03,0,1))
            return s*e*(.72+.28*np.sin(2*np.pi*31*t))
        return h
    ef('apito',.42,apito(.42,[(0,.36)]),.25,1.3,.6); ef('apitoFim',1.75,apito(1.75,[(0,.26),(.38,.64),(.78,1.7)]),.28,1.5,.6)
