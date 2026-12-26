# Adapted from the frozen SPH Step 3 aso_science_numeric.py for the A0 profile.
"""The accepted v2 numerical envelope, with independent parameter/environment checks."""
from decimal import Decimal as D, localcontext, ROUND_CEILING, ROUND_FLOOR
from fractions import Fraction as F
import math
import sys
from .contract import CONDITIONS, require, finite

U=F(1,2**53)
ETA=F(1,2**1074)

def decimal(q,rounding=ROUND_CEILING):
    q=F(q)
    with localcontext() as c:
        c.prec=120;c.rounding=rounding;c.Emin=-999999;c.Emax=999999
        return D(q.numerator)/D(q.denominator)

def gamma(n):
    require(type(n) is int and 1<=n<=2**32-1,'UNSUPPORTED_NUMERICS','summation count')
    k=(n+64)*U
    return k/(1-k)

def upward(x):
    require(x.is_finite() and x>=0,'NUMERICAL_ERROR','invalid tolerance')
    f=float(x);finite(f,'tolerance overflow')
    if D.from_float(f)<x:f=math.nextafter(f,math.inf)
    return finite(f,'tolerance upward overflow')

def tolerance(n,sum_abs,bp,bo,np,no,*,field='G',peak=0):
    """no is the exact rational reciprocal of the oracle's binary64 denominator."""
    require(field in ('G','W'),'SEMANTIC_MISMATCH','field name')
    values=[F(x) for x in (sum_abs,bp,bo,np,no,peak)]
    require(all(x>=0 for x in values) and values[3]>0 and values[4]>0,'NUMERICAL_ERROR','invalid bound scales')
    gq=gamma(n);sq=values[0]/(1-gq)
    with localcontext() as c:
        c.prec=120;c.rounding=ROUND_CEILING;c.Emin=-999999;c.Emax=999999
        g,s,bp,bo,np,no,peak=map(decimal,(gq,sq,*values[1:]))
        factor=6*bp*np+12*bo*no+2*bo+3*np+6*no+4 if field=='G' else bp+3*np+6*no+5
        under=D(n)*decimal(ETA)*(1+g)*factor
        total=(2*g+65536*decimal(U))*s+(65536*decimal(U)*peak if field=='W' else 0)+under
        return dict(bound=upward(total),bound_decimal=str(total),underflow_decimal=str(under),sum_abs_upper=str(s),peak_upper=str(peak))

def compare(actual,expected,budget):
    finite(actual,'comparison actual');finite(expected,'comparison oracle')
    difference=abs(F(actual)-F(expected));limit=F(budget['bound'])
    return dict(pass_numeric=difference<=limit,difference_decimal=str(decimal(difference)),
                difference_to_bound=float(difference/limit) if limit else (0. if difference==0 else None),**budget)

def coefficient(saved,raw,factor=F(27)):
    finite(saved,'coefficient');finite(raw,'raw coefficient')
    expected=F(raw)*factor
    if expected==0:
        return saved==0 and math.copysign(1.,saved)==math.copysign(1.,raw)
    return saved!=0 and abs(F(saved)-expected)<=256*U*abs(expected)+ETA

def pi_interval():
    def atan(m):
        n=160;s=sum((F((-1)**k,(2*k+1)*m**(2*k+1)) for k in range(n)),F(0))
        return s,s+F(1,(2*n+1)*m**(2*n+1))
    a,b=atan(5);c,d=atan(239)
    return 16*a-4*d,16*b-4*c

def parameter_checks(params):
    plo,phi=pi_interval();answer=[]
    for p,(name,v,hs,re) in zip(params,CONDITIONS,strict=True):
        h=F(str(hs));varstar=F(3,10)*h*h
        require(p['condition_id']==name and p['V']==v and p['h']==hs and p['re']==re and p['M0']==1,
                'SEMANTIC_MISMATCH','condition table')
        require(abs(F(p['variance'])-varstar)<=8*U*varstar,'UNSUPPORTED_NUMERICS','variance > 8u')
        with localcontext() as c:
            c.prec=120;c.rounding=ROUND_FLOOR
            lo=decimal(2*plo*varstar,ROUND_FLOOR);dl=lo*lo.sqrt().next_minus()
            c.rounding=ROUND_CEILING
            hi=decimal(2*phi*varstar);dh=hi*hi.sqrt().next_plus();nh=D(1)/dl
            c.rounding=ROUND_FLOOR;nl=D(1)/dh
        denominator=(2*math.pi)**1.5*p['variance']**1.5
        for normal in (F(p['normalizer']),1/F(denominator)):
            require(max(abs(normal-F(nl)),abs(normal-F(nh)))<=256*U*F(nl),'UNSUPPORTED_NUMERICS','normalizer > 256u')
        require(p['normalizer']>=sys.float_info.min and math.isfinite(denominator),'UNSUPPORTED_NUMERICS','normalizer domain')
        answer.append(dict(condition_id=p['condition_id'],variance_8u=True,normalizer_256u=True))
    return answer

def environment_checks():
    eta=math.ulp(0.)
    require(sys.float_info.mant_dig==53 and sys.float_info.rounds==1 and
            eta*1.==eta and eta+eta==2*eta and eta*.5==0 and 3*eta*.5==2*eta and
            sys.float_info.min*.5>0 and 1.+2.**-53==1.,'UNSUPPORTED_NUMERICS','binary64 RN/gradual underflow')
    require(math.fsum([1e300,1.,-1e300])==1. and math.fsum([eta,eta,-eta])==eta,'UNSUPPORTED_NUMERICS','fsum')
    boundary=math.log(eta)-math.log(2.)
    points=[0.,-.125,-1.,-10.,-100.,-700.,-745.,-746.,-750.,math.log(sys.float_info.min),math.log(eta),
            math.nextafter(boundary,-math.inf),boundary,math.nextafter(boundary,math.inf)]
    results=[]
    for x in points:
        with localcontext() as c:
            c.prec=80;a=D.from_float(x).exp();c.prec=160;b=D.from_float(x).exp()
        actual=math.exp(x);reference=float(b)
        require(float(a)==reference and abs(F(actual)-F(reference))<=4*F(math.ulp(reference)),
                'UNSUPPORTED_NUMERICS','selected exp >4 ULP',exponent=x)
        results.append(dict(exponent=x,actual=actual.hex(),reference=reference.hex()))
    for p in ((0.,0.,0.),(1.,2.,3.),(1e-160,2e-160,3e-160),(1e150,-1e150,1e150)):
        with localcontext() as c:
            c.prec=160;want=sum((D.from_float(t)**2 for t in p),D(0)).sqrt()
        got=math.dist(p,(0.,0.,0.))
        require(abs(F(got)-F(want))<=2*U*F(want)+ETA,'UNSUPPORTED_NUMERICS','selected distance')
    for x in (eta,sys.float_info.min,.5,2.,3.888,1e300):
        with localcontext() as c:
            c.prec=160;want=D.from_float(x).sqrt()
        require(abs(F(math.sqrt(x))-F(want))<=U*F(want)+ETA,'UNSUPPORTED_NUMERICS','selected sqrt')
    return dict(binary64_rn=True,gradual_underflow=True,fsum_cancellation=True,selected_exp=results,
                selected_distances=4,selected_sqrts=6,global_proof=False)

def exponent_check(point,position,var,z):
    finite(z,'selected exponent')
    with localcontext() as c:
        c.prec=100
        exact=-sum(((D.from_float(float(a))-D.from_float(float(b)))**2 for a,b in zip(point,position)),D(0))/(2*D(var.numerator)/D(var.denominator))
    require(abs(F(z)-F(exact))<=32*U*max(F(1),abs(F(exact))),'UNSUPPORTED_NUMERICS','selected exponent bound')

def metric_limit(n,scale):
    return upward(decimal((2*gamma(n)+65536*U)*F(abs(scale))+ETA))
