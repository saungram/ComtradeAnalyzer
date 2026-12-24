# Known-answer records for the Fault Checks (1.65.0): two-source network solved in phase quantities, stages, trips, swings, CT saturation
import numpy as np, math, os, sys
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
fs=4000; f=50; w=2*math.pi*f; a=np.exp(2j*math.pi/3); A=np.array([[1,1,1],[1,a*a,a],[1,a,a*a]]); Ai=np.linalg.inv(A)
seqm=lambda z1,z0: A@np.diag([z0,z1,z1])@Ai
L=100; z1=0.03+0.3j; z0=0.1+1.0j; S1=1+10j; S0=2+20j; R1=2+15j; R0=3+30j; E=132e3/math.sqrt(3)
bal=lambda V: V*np.array([1,a*a,a])
def yf(typ,rf):
    Y=np.zeros((3,3),complex); g=1/max(rf,1e-4); p=['ABC'.index(c) for c in typ.replace('G','')]
    if typ.endswith('G'):
        for i in p: Y[i,i]+=g if len(p)==1 else 0
        if len(p)>1: # phases joined, then rf to earth
            for i in p: Y[i,i]+=1e4
            Y=Y-np.outer(np.diag(Y),np.diag(Y))/(sum(np.diag(Y))+g)
    else:
        for x in range(len(p)):
            for y in range(x+1,len(p)):
                i,j=p[x],p[y]; Y[i,i]+=g;Y[j,j]+=g;Y[i,j]-=g;Y[j,i]-=g
    return Y
def solve(typ,m,rf,ang,s1=S1,s0=S0,r1=R1,r0=R0,rev=False,mag=1.0):
    ES=bal(E); ER=bal(E*mag*np.exp(1j*math.radians(ang))); ZS=seqm(s1,s0); ZL=seqm(z1*L,z0*L); ZR=seqm(r1,r0); ZX=seqm(z1*5,z0*5); I=np.linalg.inv
    if typ is None: i=I(ZS+ZL+ZR)@(ES-ER); return ES-ZS@i,i
    if not rev:
        Za=ZS+m*ZL; Zb=ZR+(1-m)*ZL; VF=np.linalg.solve(I(Za)+I(Zb)+yf(typ,rf), I(Za)@ES+I(Zb)@ER); i=I(Za)@(ES-VF); return ES-ZS@i,i
    # behind the relay: source, fault point, 5 km, relay, line, far source
    Za=ZS; Zb=ZX+ZL+ZR; VF=np.linalg.solve(I(Za)+I(Zb)+yf(typ,rf), I(Za)@ES+I(Zb)@ER); i=I(Zb)@(VF-ER); return VF-ZX@i,i
def record(name,V,I,dig=None,fsr=fs,ct=1200,mod=None,fr=None):
    n=V.shape[0]; dig=dig or {}; sv,si=0.01,0.2 if np.abs(I).max()<6000 else 1.0
    ac=[('VA','A','kV',sv,132000,110),('VB','B','kV',sv,132000,110),('VC','C','kV',sv,132000,110),('IA','A','A',si,ct,1),('IB','B','A',si,ct,1),('IC','C','A',si,ct,1),('IN','N','A',si,ct,1)]
    D=np.column_stack([V/1e3,I,I.sum(1)]);
    if mod: D=mod(D)
    cfg=[f'Sub F,{name},1999',f'{7+len(dig)},7A,{len(dig)}D']+[f'{k+1},{q[0]},{q[1]},,{q[2]},{q[3]},0,0,-32767,32767,{q[4]},{q[5]},P' for k,q in enumerate(ac)]+[f'{k+1},{d},,,0' for k,d in enumerate(dig)]+['50','1',f'{fsr},{n}','01/12/2026,10:00:00.000000','01/12/2026,10:00:00.100000','ASCII','1']
    open(f'{out}/{name}.cfg','w').write('\r\n'.join(cfg)+'\r\n'); sc=np.array([q[3] for q in ac]); Q=np.clip(np.round(D/sc),-32767,32767).astype(int); rows=[]
    for k in range(n):
        t=k/fsr; rows.append(','.join([str(k+1),str(int(round(t*1e6)))]+[str(x) for x in Q[k]]+[str(int(any(p<=t<q for p,q in iv))) for iv in dig.values()]))
    open(f'{out}/{name}.dat','w').write('\r\n'.join(rows)+'\r\n')
inst=lambda P,t: (P*math.sqrt(2)*np.exp(1j*w*t)).real
def fault(name,stages,T1=0.25,ang=-10,tau=0.04,dig=None,n=0.4,T0=0.1,off=False,mod=None,fsr=fs,**k):
    """stages [(start, type, m, rf)], cleared at T1"""
    N=int(n*fsr); V=np.zeros((N,3)); I=np.zeros((N,3)); pv,pi=solve(None,0,0,ang,**{q:v for q,v in k.items() if q!='rev'}); st=[(-1,pv,pi)]+[(t,)+solve(ty,m,rf,ang,**k) for t,ty,m,rf in stages]; dc=np.zeros(3); cur=0; ts=0
    for j in range(N):
        t=j/fsr
        if t>=T1 and T1>0: continue
        while cur+1<len(st) and t>=st[cur+1][0]-1e-12:
            T=st[cur+1][0]; dc=(inst(st[cur][2],T)+dc*math.exp(-(T-ts)/tau))-inst(st[cur+1][2],T); ts=T; cur+=1
        V[j]=inst(st[cur][1],t); I[j]=inst(st[cur][2],t)+(dc*math.exp(-(t-ts)/tau) if cur else 0)
    record(name,V,I,dig,fsr,mod=mod); return st
def swing(name,dfun,T=3.0,fsr=1000,dig=None,flt=None,**k):
    N=int(T*fsr); V=np.zeros((N,3)); I=np.zeros((N,3))
    for j in range(N):
        t=j/fsr; d=dfun(t); v,i=solve(None,0,0,-d,**k) if not(flt and flt[0]<=t<flt[1]) else solve(flt[2],flt[3],0,-d,**k); V[j]=inst(v,t); I[j]=inst(i,t)
    record(name,V,I,dig,fsr)
def ctsat(ip,fsr,R,lk,S=22,sub=20):
    """burden R ohm, knee flux lk (V s), secondary amperes; returns the secondary current"""
    y=np.zeros_like(ip); lam=0.0; dt=1/fsr/sub; prev=ip[0]
    for j in range(len(ip)):
        for q in range(sub):
            x=prev+(ip[j]-prev)*(q+1)/sub; l=lam
            for _ in range(30):   # implicit step
                im=0.05*np.sign(l)*min(1e6,abs(l/lk)**S); d=0.05*S*min(1e9,abs(l/lk)**(S-1))/lk; g=l-lam-dt*R*(x-im); h=1+dt*R*d; s=g/h; l-=max(-0.05*lk,min(0.05*lk,s))
                if abs(s)<1e-9: break
            lam=l
        y[j]=x-0.05*np.sign(lam)*min(1e6,abs(lam/lk)**S); prev=ip[j]
    return y
if __name__=='__main__':
    TR=lambda t,q=0.3: {'TRIP 21':[(t,q)],'Forward':[(0.115,q)],'Reverse':[]}
    for ty in ['AG','BG','CG','AB','BC','CA','ABG','BCG','CAG','ABC']: fault('f_'+ty,[(0.1,ty,0.4,0)],dig=TR(0.13)); fault('v_'+ty,[(0.1,ty,0.2,0)],rev=True,dig={'TRIP':[], 'Rev':[(0.115,.3)]}); fault('r_'+ty,[(0.1,ty,0.6,10)],dig=TR(0.13))
    fault('ev1',[(0.1,'AG',0.4,0),(0.16,'ABG',0.4,0)],T1=0.25,dig=TR(0.125)); fault('ev2',[(0.1,'BC',0.3,0),(0.15,'BCG',0.3,0),(0.2,'ABC',0.3,0)],T1=0.28); fault('ev3',[(0.1,'CG',0.9,0),(0.3,'CAG',0.9,0)],T1=0.6,n=0.8,dig=TR(0.52,.65))
    fault('z2ok',[(0.1,'AG',0.9,0)],T1=0.55,n=0.8,dig=TR(0.53,.7)); fault('late',[(0.1,'AG',0.4,0)],T1=0.55,n=0.8,dig=TR(0.53,.7)); fault('nofail',[(0.1,'AG',0.4,0)],T1=0.9,n=1.1,dig={'TRIP 21':[],'START':[(0.12,1)]}); fault('unw',[(0.1,'AG',1.0,80)],T1=0.25,dig=TR(0.2)); fault('fast2',[(0.1,'AG',0.9,0)],T1=0.25,dig=TR(0.16))
    fault('weakearth',[(0.1,'AG',0.02,0)],s0=8+90j); fault('sir',[(0.1,'BG',0.5,0)],s1=6+60j,s0=8+50j); fault('load',[(0.1,'AG',0.7,20)],ang=-30); fault('loadin',[(0.1,'AG',0.7,20)],ang=25); fault('loadab',[(0.1,'AB',0.7,8)],ang=-30)
    fault('bus',[(0.1,'AG',0.0,0)],s0=8+90j); fault('bus2',[(0.1,'BCG',0.0,0)],s0=8+90j)
    fault('acb',[(0.1,'AG',0.4,0)],mod=lambda D:D[:,[0,2,1,3,5,4,6]]); fault('acbv',[(0.1,'BC',0.4,0)],rev=True,mod=lambda D:D[:,[0,2,1,3,5,4,6]])
    fault('long_tau',[(0.1,'ABC',0.3,0)],tau=0.09,T1=0.3)
    def m1(D): D=D.copy(); D[:,4]*=-1; return D
    fault('q_pol',[(0.1,'AG',0.4,0)],mod=m1)
    fault('q_swap',[(0.1,'AG',0.4,0)],mod=lambda D:D[:,[0,2,1,3,5,4,6]]); fault('q_clip',[(0.1,'AG',0.1,0)],mod=lambda D:np.column_stack([D[:,:3],np.clip(D[:,3],-3500,3500),D[:,4:]])); fault('q_dead',[(0.1,'AG',0.4,0)],mod=lambda D:D*np.array([1,1,0,1,1,1,1])); fault('q_in',[(0.1,'AG',0.4,0)],mod=lambda D:D*np.array([1,1,1,1,1,1,-1])); fault('q_vt',[(0.1,'AG',0.4,0)],mod=lambda D:D*np.array([-1,1,1,1,1,1,1])); fault('q_off',[(0.1,'AG',0.4,0)],mod=lambda D:D+np.array([0,0,0,60,0,0,0]))
    # swings: stable to 130 degrees; two pole slips at 1 Hz; load only; fault during a swing
    st=lambda t:10+ (125 if 0.5<t<1.7 else 0)*math.sin(math.pi*(t-0.5)/1.2)**2; swing('sw_stable',st); sl=lambda t:10 if t<.5 else 10+360*0.5*(t-.5)**2 if t<1.5 else 190+360*(t-1.5); swing('sw_slip',sl,dig={'TRIP Z1':[(1.42,1.6)]}); swing('sw_load',lambda t:20+5*math.sin(2*math.pi*t)); swing('sw_fault',lambda t:20,flt=(1.0,1.15,'ABC',0.3)); swing('sw_end',lambda t:10+max(0,t-.5)*50,T=2.6)
    # CT saturation: true currents known
    import json; tru={}
    for nm,ty,m,tau,R,lk in [('ct1','ABC',0.05,0.08,2.0,0.45),('ct2','AG',0.02,0.06,4,0.25),('ct3','BC',0.15,0.05,2.0,0.30),('ct4','ABC',0.05,0.03,3.0,0.12),('ct5','ABC',.05,.08,2,.15),('ct6','AG',0.02,0.08,4,0.12),('ct7','BC',0.05,0.1,1.0,0.12),('ct8','ABC',.05,.08,4,.08),('ct0','ABC',0.05,0.08,0.2,5.0)]:
        N=int(.4*fs); g={}
        def md(D):
            D=D.copy(); g['t']=D[:,3:6].copy()
            for j in (3,4,5): D[:,j]=ctsat(D[:,j]/1200,fs,R,lk)*1200
            D[:,6]=D[:,3:6].sum(1); g['m']=D[:,3:6].copy(); return D
        s=fault(nm,[(0.1,ty,m,0)],T1=0.26,tau=tau,mod=md); e=np.abs(g['t']-g['m']); tru[nm]={'err':[float(100*e[:,j].max()/np.abs(g['t'][:,j]).max()) for j in range(3)],'I':list(np.abs(s[1][2])),'first':[ (float(np.argmax(e[400:,j]>0.05*np.abs(g['t'][:,j]).max())/fs*1e3) if (e[400:,j]>0.05*np.abs(g['t'][:,j]).max()).any() else None) for j in range(3)]}
    json.dump(tru,open(out+'/ct.json','w'))
