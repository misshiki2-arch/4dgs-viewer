# Adapted from the frozen SPH Step 3 aso_science_oracle.py for the A0 profile.
"""Independent scalar field oracle: raw CSV values, separate distance/kernel/order."""
from array import array
from fractions import Fraction as F
import math

from .contract import CONDITIONS,finite,require
from .numeric import tolerance,compare,exponent_check,decimal

def independent_moments(h,re):
    h=F(str(h)); t=min(F(2),2*F(str(re))/h)
    def inner0(x): return x**3/3-3*x**5/10+x**6/8
    def inner2(x): return x**5/5-3*x**7/14+3*x**8/32
    def outer0(x): return 2*x**3/3-3*x**4/4+3*x**5/10-x**6/24
    def outer2(x): return 2*x**5/5-x**6/2+3*x**7/14-x**8/32
    if t<=1: return float(4*inner0(t)),float(4*h*h*inner2(t))
    return float(4*(inner0(F(1))+outer0(t)-outer0(F(1)))),float(4*h*h*(inner2(F(1))+outer2(t)-outer2(F(1))))


def parameters():
    rows=[]
    for name,v,h,re in CONDITIONS:
        m0,m2=independent_moments(h,re);var=m2/(3*m0)
        rows.append(dict(condition_id=name,V=v,h=h,re=re,M0=m0,M2=m2,variance=var,
                         normalizer=1/((2*math.pi)**1.5*var**1.5)))
    return rows

def point(raw,saved,xyz,p,producer_param):
    n=len(raw)//7;w=[array('d') for _ in range(4)];g=[array('d') for _ in range(4)];sg=[array('d') for _ in range(4)]
    peaks=[array('d') for _ in range(4)];bo=[0.]*4;bp=[0.]*4;bw=[0.]*4
    h=p['h'];var=p['variance'];v=p['V'];den=(2*math.pi)**1.5*var**1.5;dw=math.pi*h*h*h
    no=1/F(den);nw=1/F(dw);support=exp_zero=density_zero=0
    for i in range(n):
        k=7*i;pos=tuple(raw[k:k+3]);r=finite(math.dist(xyz,pos),'oracle distance',source_row=i)
        z=r/h;inside=r<2*p['re'] and z<2
        shape=(((2-z)**3-4*(1-z)**3)/4 if z<=1 else (2-z)**3/4) if inside else 0.
        require(0<=shape<=2,'UNSUPPORTED_NUMERICS','oracle shape')
        exponent=finite(-.5*(r/math.sqrt(var))**2,'oracle exponent',source_row=i)
        if i in (0,n//2,n-1):exponent_check(xyz,pos,F(3,10)*F(str(h))**2,exponent)
        e=math.exp(exponent);require(math.isfinite(e) and 0<=e<=2,'UNSUPPORTED_NUMERICS','oracle exp')
        density=finite(e/den,'oracle density',source_row=i);exp_zero+=e==0;density_zero+=e!=0 and density==0;support+=inside
        # Independent peak over the union of the two support predicates.
        ds=[xyz[a]-pos[a] for a in range(3)];r2=(ds[0]*ds[0]+ds[1]*ds[1])+ds[2]*ds[2]
        peak_member=inside or r2<min(2*producer_param['h'],2*producer_param['re'])**2
        for a in range(4):
            attr=raw[k+3+a];b=(p['M0']*v)*attr;sb=saved[k+3+a]
            bo[a]=max(bo[a],abs(b));bp[a]=max(bp[a],abs(sb));bw[a]=max(bw[a],abs(v*attr))
            term=finite((v*attr*shape)/dw,'oracle W',source_row=i)
            w[a].append(term);g[a].append(finite(b*density,'oracle G',source_row=i));sg[a].append(finite(sb*density,'oracle saved G',source_row=i))
            if peak_member:peaks[a].append(abs(v*attr)/dw)
    values=dict(W=[finite(math.fsum(a),'oracle W sum') for a in w],G=[finite(math.fsum(a),'oracle G sum') for a in g],
                saved_G=[finite(math.fsum(a),'oracle saved G sum') for a in sg])
    absolute=dict(W=[math.fsum(map(abs,a)) for a in w],G=[math.fsum(map(abs,a)) for a in g],saved_G=[math.fsum(map(abs,a)) for a in sg])
    # Each peak summand's floating division is expanded to a safe real upper bound.
    from .numeric import U,ETA,gamma
    peak=[(F(math.fsum(a))/(1-gamma(n))+n*ETA)/(1-8*U) for a in peaks]
    budgets={field:[] for field in ('W','G','saved_G')}
    for a in range(4):
        budgets['W'].append(tolerance(n,absolute['W'][a],bw[a],bw[a],1/(math.pi*producer_param['h']**3),nw,field='W',peak=peak[a]))
        budgets['G'].append(tolerance(n,absolute['G'][a],bp[a],bo[a],producer_param['normalizer'],no))
        budgets['saved_G'].append(tolerance(n,absolute['saved_G'][a],bp[a],bp[a],producer_param['normalizer'],no))
    return dict(values=values,budgets=budgets,sum_abs=absolute,diagnostics=dict(support=support,exp_zero=exp_zero,density_zero=density_zero))

def check_point(raw,saved,xyz,p,producer_param,result):
    ref=point(raw,saved,xyz,p,producer_param);comparisons=[]
    for field in ('W','G','saved_G'):
        actual=result['W' if field=='W' else 'G']
        for a in range(4):
            check=compare(actual[a],ref['values'][field][a],ref['budgets'][field][a])
            comparisons.append(dict(field=field,component=a,actual=actual[a],oracle=ref['values'][field][a],**check))
    return dict(comparisons=comparisons,oracle_diagnostics=ref['diagnostics'],status='PASS' if all(c['pass_numeric'] for c in comparisons) else 'FAIL')
