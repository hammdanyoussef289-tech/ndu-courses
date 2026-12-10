import json, re
from fractions import Fraction as F
from math import floor, ceil
T=48
H={'c01':1,'c02':3,'c03':3,'c06':1,'c07':2,'c08':2,'c09':2,'c10':7,'c11':1,'c12':13,'c13':3,'c04':6,'c05':4}
GR={'A+':('96','100',1),'A':('93','96',1),'A-':('90','93',0),'B+':('86','89.99',1),'B':('83','86',1),'B-':('80','83',0),'C+':('76','79.99',1),'C':('73','76',1),'C-':('70','73',0),'D':('65','69.99',0)}
ORDER=['D','C-','C','C+','B-','B','B+','A-','A','A+']
EN={'A-':'A−','B-':'B−','C-':'C−'}
def cls(v):
    if v>96:return'A+'
    if v>93:return'A'
    if v>=90:return'A-'
    if v>86:return'B+'
    if v>83:return'B'
    if v>=80:return'B-'
    if v>76:return'C+'
    if v>73:return'C'
    if v>=70:return'C-'
    if v>=65:return'D'
    return 'F'
def r2(x): return F(floor(x*100+F(1,2)),100)
def up(x): return F(ceil(x*100),100)
def dn(x): return F(floor(x*100),100)
def nums(s): return [F(t) for t in re.findall(r'-?\d+(?:\.\d+)?', s)]
def line(txt,key):
    L=txt.split('\n')
    return L[L.index(key)+1] if key in L else None
cases=json.load(open('/tmp/gpa-cases.json')); bad=0; checks=0
for i,c in enumerate(cases):
    g=F(str(c['goal']['c'])) if c['goal']['k']=='c' else F({'h1':95,'h2':90}[c['goal']['k']])
    Hs=sLo=sHi=sMid=0; exactAll=True
    for cid,gr in c['sel'].items():
        lo,hi,ex=GR[gr]; lo,hi=F(lo),F(hi); h=H[cid]
        if cid in c['mk']: m=F(c['mk'][cid]); lo=hi=mid=m
        else: mid=(lo+hi)/2; exactAll=False
        Hs+=h; sLo+=h*lo; sHi+=h*hi; sMid+=h*mid
    rem=T-Hs; mid=sMid/Hs; mR=r2(mid); txt=c['txt']; errs=[]
    def chk(name,got,exp):
        global checks; checks+=1
        if got!=exp: errs.append(f'{name}: page {got} expected {exp}')
    now=nums(line(txt,'Your GPA now')); chk('gpa',now[0],mR)
    gap=r2(mR-g)
    if gap!=0: chk('gap',now[1],abs(gap))
    if rem:
        need=up((g*T-sMid)/rem)
        st='ok' if need<=mR else 'up' if need<=100 else 'no'
        nl=line(txt,'Needed in the rest')
        if need>0: chk('need',nums(nl)[0],need)
        else: chk('need<=0','nothing' in nl,True)
        # need is enough, and 0.01 less is not
        if 0<need<=100:
            chk('need suffices', (sMid+need*rem)/T>=g, True)
            chk('need tight', (sMid+(need-F(1,100))*rem)/T<g, True)
        best=r2((sMid+100*rem)/T); chk('best',nums(line(txt,'Best possible'))[0],best)
        chk('keep',nums(line(txt,'If you keep your level'))[0],mR)
        al=line(txt,'As a letter')
        if 0<need<=100:
            safe=None
            for k in ORDER:
                lo,hi,ex=GR[k]; mn=F(lo)+(F(1,100) if ex else 0)
                if mn>=need: safe=(k,mn); break
            if safe:
                chk('safe letter', al.split(' ')[0], EN.get(safe[0],safe[0])); chk('safe min', nums(al)[0], safe[1])
                # guarantee: every remaining course at that min reaches the goal after rounding
                chk('safe guarantees', r2((sMid+safe[1]*rem)/T)>=g, True)
                # and the letter below cannot guarantee it
                j=ORDER.index(safe[0])
                if j>0:
                    lo,hi,ex=GR[ORDER[j-1]]; mn=F(lo)+(F(1,100) if ex else 0)
                    chk('lower letter fails', mn<need, True)
                ng=cls(need)
                if ng!=safe[0] and ng!='F': chk('partial letter', (EN.get(ng,ng)+' is enough') in al , True)
            else:
                chk('no letter', al.startswith('No letter alone'), True); chk('A+ need', nums(al.replace('A+',''))[0], need)
        else: chk('no letter line', al, None)
        rl=line(txt,'Depending on your exact marks')
        nLo=dn((g*T-sHi)/rem); nHi=up((g*T-sLo)/rem)
        if (not exactAll) and nHi-nLo>F(5,100) and 0<need<=100:
            v=nums(rl); chk('rangeLo',v[0],max(F(0),nLo)); chk('rangeHi',v[1],min(F(100),nHi))
        else: chk('no range', rl, None)
        fb=line(txt,'Fallback')
        if st=='no' and g>90:
            n90=up((90*T-sMid)/rem)
            if n90<=0: chk('fb', 'already yours' in fb, True)
            elif n90<=100: chk('fb need', nums(fb)[-1], n90)
            else: chk('fb', 'out of reach' in fb, True)
        else: chk('no fallback', fb, None)
    else:
        st='ok' if mR>=g else 'no'
    verd={'ok':'On track for','up':'Within reach','no':'No longer reachable' if rem else 'Goal not reached'}[st]
    if not rem and mR>=g: verd='You reached your goal'
    chk('verdict', verd in txt.split('\n')[2], True)
    if errs: bad+=1; print(i, c['goal'], errs[:3])
print('cases',len(cases),'checks',checks,'failed cases',bad)
